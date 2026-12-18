import type { Host } from './exoplanets.ts';
import { multipleFor } from './multipleSystems.ts';
import type { Component } from './multipleTypes.ts';
import data from './stellarParameters.json' with { type: 'json' };
import { STARS } from './stars.ts';

// Present-day inputs, independent of the theoretical single-star tracks.
// Radii and masses in solar units, temperatures in K, ages and both
// (positive) age error magnitudes in Gyr. See docs/stellar-parameters.md.
export type StellarParameters = {
  name: string;
  mass: number;
  massSource: string;
  /** True for a generic spectral-type proxy rather than a fit for this star. */
  estimatedMass: boolean;
  radius: number | null;
  temperature: number | null;
  ageGyr: number | null;
  ageMinusGyr: number | null;
  agePlusGyr: number | null;
  ageSource: string | null;
  /** Hint for choosing a track when the catalog age and radius disagree. */
  evolved: boolean;
};

type Age = [age: number, minus: number | null, plus: number | null, source: string];
type Field = [mass: number, radius: number | null, temperature: number | null, source: string, age?: Age];
type GaiaRow = [number, number, number, number, number | null, number | null, number | null, number];
type HostRow = [string, number, number | null, number | null, number];
const gaia = new Map((data.hip as GaiaRow[]).map((r) => [r[0], r]));
const sky = new Map(STARS.map((s) => [s.name, s]));
const hostAges = new Map<string, Age>();
for (const [name, age, minus, plus, ref] of data.hosts as HostRow[]) {
  hostAges.set(name, [age, minus, plus, data.references[ref]]);
}

// The brightest stars often lack Gaia FLAME estimates. Do not apply
// dwarf masses to giants, or to rapidly rotating stars like Vega.
const bright = new Map<string, Field>([
  ['Vega', [2.15, null, null, 'Monnier et al. 2012', [0.7, 0.075, 0.15, 'Monnier et al. 2012']]],
  ['Altair', [1.86, null, null, 'Bouchaud et al. 2020', [0.1, null, null, 'Bouchaud et al. 2020']]],
  ['Fomalhaut', [1.92, null, null, 'Mamajek 2012', [0.44, 0.04, 0.04, 'Mamajek 2012']]],
  [
    'Arcturus',
    [1.08, 25.4, 4286, 'Ramírez & Allende Prieto 2011', [7.1, 1.2, 1.5, 'Ramírez & Allende Prieto 2011']],
  ],
  ['Betelgeuse', [18, 764, null, 'Joyce et al. 2020 (16.5–19 solar masses)']],
  [
    'Antares',
    [13, 680, 3660, 'Ohnaka et al. 2013 (11–14.3 solar masses)', [0.013, 0.002, 0.002, 'Ohnaka et al. 2013']],
  ],
  ['Deneb', [19, 203, 8525, 'Schiller & Przybilla 2008']],
  ['Rigel', [23, 78.9, 12100, 'Moravveji et al. 2012']],
  ['Canopus', [9.5, 73.2, null, 'Domiciano de Souza et al. 2021']],
  ['Polaris', [5.13, 46.27, null, 'Evans et al. 2024']],
]);

function systemAge(name: string): Age | undefined {
  switch (name) {
    case 'Alpha Centauri A':
    case 'Alpha Centauri B':
      return [5.3, 0.3, 0.3, 'Sanghi et al. 2025'];
    case 'Proxima Centauri':
    case 'Proxima Cen':
      return [5.3, 0.3, 0.3, 'Assuming the age of Alpha Centauri AB'];
    case 'Sirius A':
      return [0.242, 0.015, 0.015, 'Bond et al. 2017'];
    case 'Procyon A':
      return [2.7, null, null, 'Bond et al. 2015'];
  }
}

// Only interpolate the Pecaut & Mamajek sequence for an explicit dwarf or
// a star consistent with that luminosity class in absolute V magnitude.
function dwarfMass(spectral: string, absoluteV: number | null) {
  const match = /^(d?)([OBAFGKM])(\d(?:\.\d+)?)(V)?[a-z:.]*$/.exec(spectral);
  if (!match) return null;
  const index = 'OBAFGKM'.indexOf(match[2]) * 10 + Number(match[3]);
  const i = data.dwarfs.findIndex(([subtype]) => subtype >= index);
  if (i < 0 || index < data.dwarfs[0][0]) return null;
  const [x, mass, mv] = data.dwarfs[i];
  const [x0, m0, mv0] = data.dwarfs[Math.max(0, i - 1)];
  const fraction = x === x0 ? 1 : (index - x0) / (x - x0);
  if (absoluteV === null) {
    if (!match[1] && !match[4]) return null;
  } else if (Math.abs(absoluteV - (mv0 + (mv - mv0) * fraction)) > 1.25) return null;
  return Number((m0 + (mass - m0) * fraction).toPrecision(2));
}

function fieldStar(host: Host): Field | undefined {
  const star = sky.get(host.name);
  if (!star) return;
  const published = bright.get(host.name);
  if (published) return published;
  if (/\+|comp|\bSB/i.test(star.spectral ?? '')) return;
  const row = star.hip && gaia.get(star.hip);
  if (!row) return;
  const [, mass, radius, temp, age, minus, plus, giant] = row;
  const source = giant ? 'Gaia DR3 FLAME (uncertain giant mass)' : 'Gaia DR3 FLAME';
  return [mass, radius, temp, source, age ? [age, minus, plus, source] : undefined];
}

export function stellarParameters(host?: Host, component?: Component): StellarParameters | null {
  if (!host && !component) {
    return {
      name: 'Sun',
      mass: 1,
      massSource: 'Solar reference',
      estimatedMass: false,
      radius: 1,
      temperature: 5772,
      ageGyr: 4.57,
      ageMinusGyr: null,
      agePlusGyr: null,
      ageSource: 'Solar reference',
      evolved: false,
    };
  }
  const system = host && multipleFor(host.name);
  if (!component && system && host) {
    const target = system.hosts[host.name] ?? host.name;
    component = system.stars.find((s) => s.name === target) ?? system.stars[0];
  }
  const entry = (component ?? host)!;
  const name = entry.name;
  const spectral = (entry.spectral ?? '').replace(/\s/g, '');
  // Exclude remnants, substellar and stripped stars. Some compact
  // binaries report the systemic mass or the temperature of a companion.
  if (/^(?:WD|D|L|T|Y|sd|PSR|NS|BH)/.test(spectral) || /^(?:PSR |WD |MOA-2010-BLG-477L$)/.test(name))
    return null;
  if (
    !component &&
    host?.planets.some((p) => ['Pulsar Timing', 'Eclipse Timing Variations'].includes(p.method))
  )
    return null;
  const field = !component && host && !host.mass && !host.planets.length ? fieldStar(host) : undefined;
  const temperature = entry.temperature ?? field?.[2] ?? null;
  const radius = entry.radius ?? field?.[1] ?? null;
  if ((radius && radius < 0.07) || (temperature && temperature > 15000 && (entry.mass ?? 1) < 1)) return null;
  if (!component && !spectral && !temperature && !radius) return null;
  const apparent = sky.get(name)?.magnitude;
  const absoluteV =
    apparent != null && host?.distanceLy ? apparent - 5 * Math.log10(host.distanceLy / 32.6156) : null;
  const measured = entry.mass ?? field?.[0];
  const mass = measured ?? dwarfMass(spectral, absoluteV);
  if (!mass || mass < 0.075) return null;
  const catalogSource = host?.sources?.mass ?? host?.reference ?? 'NASA Exoplanet Archive';
  const massSource = component
    ? 'Binary orbit'
    : (field?.[3] ?? (measured ? catalogSource : 'Dwarf spectral type (Pecaut & Mamajek)'));
  // In a resolved pair both stars can have separate published ages.
  // For a circumbinary fit the same system age applies to either star.
  const own = system && Object.keys(system.hosts).find((key) => system.hosts[key] === name);
  const archive =
    host && (!component || system?.stars.some((s) => s.name === name))
      ? hostAges.get(own ?? host.name)
      : undefined;
  const age = systemAge(name) ?? field?.[4] ?? archive;
  // A gravity below log g ~3.9 suggests an expanded photosphere, except
  // for young contracting stars. The track fit should use the radius.
  const giant = /[OBAFGKM]\d.*I/.test(spectral);
  const lowGravity = radius !== null && mass / radius ** 2 < 0.29;
  return {
    name,
    mass,
    massSource,
    estimatedMass: !measured,
    radius,
    temperature,
    ageGyr: age?.[0] ?? null,
    ageMinusGyr: age?.[1] ?? null,
    agePlusGyr: age?.[2] ?? null,
    ageSource: age?.[3] ?? null,
    evolved: giant || (lowGravity && (!age || age[0] > 0.05)),
  };
}
