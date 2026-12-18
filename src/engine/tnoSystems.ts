import { Vector3 } from 'three';
import { fromElements, orbitAt, satellitePosition, catalogEntries, type CatalogEntry } from './catalog.ts';
import { AU_KM } from './solarData.ts';
import { KM_PER_UNIT } from './solar.ts';
import { CHARON_GM, PLUTO_GM, plutoPosition, plutoBarycenter, isPlutoDate } from './pluto.ts';
import catalog from './tnoSatellites.json' with { type: 'json' };
import solutions from './tnoOrbits.json' with { type: 'json' };

type Companion = (typeof catalog)[number];
export interface Member {
  name: string;
  radiusKm: number | null;
  axisKm: number | null;
  periodDays: number | null;
  id?: number;
  orbit?: CatalogEntry;
  ambiguous?: boolean;
  relativeToInnerPair?: boolean;
  record?: Companion;
}

export interface MoonSystem {
  host: CatalogEntry;
  primary: Member;
  moons: Member[];
}

// Mean distances and periods from PLU060. They describe the paths in the
// inspector only. The animation evaluates the full position series instead.
const pluto: Member[] = [
  { name: 'Pluto', id: 999, radiusKm: 1188.3, axisKm: 2131.51, periodDays: 6.38722211 },
  { name: 'Charon', id: 901, radiusKm: 606, axisKm: 17464.25, periodDays: 6.38722211 },
  { name: 'Styx', id: 905, radiusKm: 5.2, axisKm: 42409.58, periodDays: 20.16188663 },
  { name: 'Nix', id: 902, radiusKm: 18, axisKm: 48689.08, periodDays: 24.85472238 },
  { name: 'Kerberos', id: 904, radiusKm: 6, axisKm: 57747.65, periodDays: 32.16799272 },
  { name: 'Hydra', id: 903, radiusKm: 18.5, axisKm: 64719.93, periodDays: 38.20202466 },
];

const systems = new Map<string, MoonSystem>();
export function systemFor(name?: string) {
  if (!name) return;
  if (!systems.size) {
    for (const host of catalogEntries('kuiper')) {
      if (host.name === 'Pluto') {
        systems.set(host.name, { host, primary: pluto[0], moons: pluto.slice(1) });
        continue;
      }
      const rows = byHost.get(host.name);
      if (!rows) continue;
      const primary = { name: host.name, radiusKm: host.radiusKm, axisKm: null, periodDays: null };
      systems.set(host.name, { host, primary, moons: rows.map(member) });
    }
  }
  return systems.get(name);
}

const byHost = new Map<string, Companion[]>();
for (const row of catalog) {
  if (!byHost.has(row.host)) byHost.set(row.host, []);
  byHost.get(row.host)!.push(row);
}

function member(record: Companion): Member {
  const { moon: name, diameterKm } = record;
  const fit = solutions.find((row) => row.host === record.host && row.moon === name);
  const result: Member = {
    name,
    radiusKm: diameterKm && diameterKm / 2,
    record,
    axisKm: fit?.axisKm ?? record.axisKm,
    periodDays: fit?.periodDays ?? record.periodDays,
  };
  if (fit) {
    result.orbit = fromElements(
      [
        name,
        diameterKm,
        fit.axisKm / AU_KM,
        fit.eccentricity,
        fit.inclination,
        fit.node,
        fit.argument,
        fit.phase,
        (2 * Math.PI) / fit.periodDays,
      ],
      fit.source,
      true,
    );
    result.orbit.massFraction = fit.massFraction ?? 0;
    result.ambiguous = fit.ambiguous;
    result.relativeToInnerPair = fit.relativeToInnerPair;
  }
  return result;
}

export function hasPath(m: Member) {
  return !!(m.id || m.orbit);
}

export function companionList() {
  const rows = systemFor('Pluto')!.moons.map((moon) => ({ host: 'Pluto', moon }));
  for (const record of catalog) {
    const moon = systemFor(record.host)?.moons.find((m) => m.record === record) ?? member(record);
    rows.push({ host: record.host, moon });
  }
  return rows;
}

// In system views the ephemeris origin is the six-body center of mass. In a
// wide view the marker also follows that center, at the selected calendar date.
export function catalogPosition(entry: CatalogEntry, day: number, out = new Vector3()) {
  if (entry.name === 'Pluto' && isPlutoDate(day)) return plutoBarycenter(day, out).divideScalar(KM_PER_UNIT);
  return satellitePosition(entry, day, out);
}

export function pairCenter(day: number) {
  return plutoPosition(999, day).lerp(plutoPosition(901, day), CHARON_GM / (PLUTO_GM + CHARON_GM));
}

// Orbital fits describe the companion relative to the primary. Shift both
// only where the mass ratio is constrained. Never infer mass from brightness.
export function localKm(system: MoonSystem, member: Member, day: number) {
  if (member.id) return plutoPosition(member.id, day);
  if (member !== system.primary && !member.orbit) throw new Error('Missing mutual orbit');
  const point = member.orbit ? orbitAt(member.orbit, day) : new Vector3();
  // The outer Lempo fit is already relative to the inner barycenter.
  if (member.relativeToInnerPair) return point.multiplyScalar(KM_PER_UNIT);
  for (const moon of system.moons) {
    if (moon.orbit?.massFraction) point.addScaledVector(orbitAt(moon.orbit, day), -moon.orbit.massFraction);
  }
  return point.multiplyScalar(KM_PER_UNIT);
}
