import { catalogEntries, type CatalogEntry } from './catalog.ts';
import { HOSTS, starForHost, type Host, type Planet } from './exoplanets.ts';
import { MOON_DATA, type MoonData } from './moonData.ts';
import { anchorFor, multipleFor, MULTIPLES, planetHosts } from './multipleSystems.ts';
import type { Component, Multiple } from './multipleTypes.ts';
import { AU_KM, SOLAR_DATA } from './solarData.ts';
import { STARS, type Star } from './stars.ts';
import { companionList, type Member } from './tnoSystems.ts';
import { tourOrder } from './tourQueue.ts';

export interface TourDestination {
  id: string;
  system: string;
  title: string;
  category: string;
  fact: string;
  distanceLy?: number;
  kind: 'star' | 'planet' | 'moon' | 'belt';
  featured?: boolean;
  solarIndex?: number;
  parentIndex?: number;
  parentName?: string;
  belt?: 'main' | 'kuiper';
  companion?: { host: string; moon: Member };
  radiusKm?: number;
  axisKm?: number;
  planet?: Planet;
  host?: Host;
  star?: Star;
  multiple?: Multiple;
  component?: Component;
}

const fmt = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 }).format;

// Keep the same provenance on the live caption and the downloaded image.
export function destinationLabel(d: TourDestination) {
  const local = d.system === 'Solar System';
  const location = local ? 'Solar System' : d.distanceLy ? fmt(d.distanceLy) + ' light-years' : undefined;
  const impression = !local || (d.solarIndex === undefined && d.title !== 'Pluto' && d.title !== 'Charon');
  return [d.category, location, impression ? 'Artist’s impression' : ''].filter(Boolean).join('  ·  ');
}

function compare(ratio: number, reference: string) {
  return ratio >= 2 ? `${fmt(ratio)} times ${reference}` : `${fmt(100 * ratio)}% of ${reference}`;
}

function period(days: number) {
  const [value, unit] =
    days < 1 ? [days * 24, 'hour'] : days < 730.5 ? [days, 'day'] : [days / 365.25, 'year'];
  const n = fmt(value);
  return n + ' ' + unit + (n === '1' ? '' : 's');
}

// Original highlights with dedicated postcard pages and baked previews.
// This is the tile order in maps/discoveries.webp, independent of the daily
// rotation. Regenerate with scripts/discovery-previews.mjs if it changes.
export const discoveryIds: readonly string[] = [
  'solar/Saturn', 'planet/TRAPPIST-1 e',
  'moon/Ganymede', 'component/Sirius A',
  'solar/Mars', 'planet/Kepler-47 d',
  'belt/Pluto', 'planet/51 Peg b',
  'solar/Neptune', 'component/Alpha Centauri B',
  'solar/Moon', 'planet/HR 8799 e',
  'solar/Jupiter', 'component/Kepler-16 A',
  'moon/Pluto/Charon', 'planet/Proxima Cen b',
  'solar/Uranus', 'planet/TOI-1338 b',
  'moon/Titan', 'component/Proxima Centauri',
  'solar/Earth', 'planet/Kepler-16 b',
];

let cycle: TourDestination[] | undefined;

export function discoveries(date: Date): TourDestination[] {
  if (!cycle) {
    // Mix the entire catalog once, independently of anyone's screensaver
    // progress. Keep Saturn on launch day and the same order on every device.
    const all = getTourCatalog();
    const order = tourOrder(all, 20261219).map((i) => all[i]);
    const start = order.findIndex((d) => d.id === 'solar/Saturn');
    cycle = order.slice(start).concat(order.slice(0, start));
  }

  // Count local calendar days from launch, even across 23- and 25-hour days.
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = ((day - Date.UTC(2026, 11, 19)) / 86400000) % cycle.length;
  return cycle.slice(offset).concat(cycle.slice(0, offset));
}

// Radii, rotation rates and orbital geometry from solarData and solarRotation.
// https://science.nasa.gov/saturn/facts/ and https://science.nasa.gov/moon/facts/
const solarFacts = [
  ['Star', 'A line across the Sun could fit about 109 Earths side by side.'],
  ['Rocky planet', 'Mercury takes nearly 59 Earth days to spin once relative to the stars.'],
  ['Rocky planet', 'Venus spins in the opposite direction to Earth, taking about 243 Earth days per turn.'],
  ['Rocky planet', 'Earth’s 23.4° tilt changes how sunlight falls on each hemisphere through the year.'],
  ['Rocky planet', 'Mars takes about 24 hours and 37 minutes to spin once relative to the stars.'],
  ['Gas giant', 'Jupiter spins once in just under ten hours, faster than any other planet around the Sun.'],
  ['Gas giant', 'The Cassini Division is a gap about 4,700 km wide between Saturn’s A and B rings.'],
  ['Ice giant', 'Uranus spins nearly on its side, with an axial tilt of about 98°.'],
  ['Ice giant', 'Neptune measures almost four Earths across, yet turns once in about 16 hours.'],
  ['Moon', 'Light takes about 1.3 seconds to travel from the Moon to Earth.'],
];

function moonFact(moon: MoonData, parent: string) {
  const cycle = period(Math.abs(moon.periodDays));
  const diameter = moon.radiusKm && 2 * moon.radiusKm;
  if (diameter && diameter > 2 * SOLAR_DATA[1].radiusKm)
    return `This moon of ${parent} is wider than Mercury, about ${fmt(diameter)} km across.`;
  if (moon.retrograde && moon.id % 2 === 0)
    return `It circles ${parent} against the planet’s spin, once every ${cycle}.`;
  if (diameter) return `Roughly ${fmt(diameter)} km across, it circles ${parent} in ${cycle}.`;
  return `One trip around ${parent} takes about ${cycle}.`;
}

function beltFact({ name, radiusKm, axisKm, periodDays, eccentricity }: CatalogEntry, index: number) {
  if (name === 'Pluto') return 'Pluto and Charon orbit a shared center of mass that lies outside Pluto.';
  if (index % 4 === 0) return `One orbit around the Sun takes about ${period(periodDays)}.`;
  const near = axisKm * (1 - eccentricity);
  if (index % 4 === 1) {
    const far = axisKm * (1 + eccentricity);
    return `Its distance from the Sun ranges from about ${fmt(near / AU_KM)} to ${fmt(far / AU_KM)} AU.`;
  }
  if (index % 4 === 2 && radiusKm)
    return `About ${fmt(2 * radiusKm)} km across, it circles the Sun in ${period(periodDays)}.`;
  const lightMinutes = near / 299792.458 / 60;
  const delay = lightMinutes > 60 ? fmt(lightMinutes / 60) + ' hours' : fmt(lightMinutes) + ' minutes';
  return `Sunlight takes about ${delay} to reach it at the closest point in its orbit.`;
}

function companionFact({ name, periodDays, radiusKm }: Member, host: string) {
  if (name === 'Charon') return 'Charon is just over half as wide as Pluto.';
  if (periodDays) return `One orbit in the ${host} system takes about ${period(periodDays)}.`;
  if (radiusKm) return `The estimated diameter of this companion to ${host} is ${fmt(radiusKm * 2)} km.`;
  return `This companion to ${host} has no published orbital period in the catalog.`;
}

function solarDestinations(add: (entry: TourDestination) => void) {
  const system = 'Solar System';
  SOLAR_DATA.forEach(({ name, radiusKm }, solarIndex) => {
    const [category, fact] = solarFacts[solarIndex];
    add({
      id: 'solar/' + name,
      system,
      title: name,
      category,
      fact,
      radiusKm,
      solarIndex,
      kind: solarIndex === 0 ? 'star' : solarIndex === 9 ? 'moon' : 'planet',
      ...(solarIndex === 9 && { parentIndex: 3, parentName: 'Earth', axisKm: 384400 }),
    });
  });

  for (const m of MOON_DATA) {
    const parentName = SOLAR_DATA[m.planet].name;
    add({
      id: 'moon/' + m.name,
      system,
      title: m.name,
      kind: 'moon',
      category: 'Moon',
      parentIndex: m.planet,
      parentName,
      radiusKm: m.radiusKm ?? undefined,
      axisKm: m.semiMajorKm,
      fact: moonFact(m, parentName),
    });
  }

  const dwarfs = new Set(['Ceres', 'Pluto', 'Haumea', 'Makemake', 'Eris']);
  for (const group of ['main', 'kuiper'] as const) {
    catalogEntries(group).forEach((entry, i) => {
      const { name, radiusKm, axisKm } = entry;
      add({
        id: 'belt/' + name,
        system,
        title: name,
        kind: 'belt',
        belt: group,
        axisKm,
        radiusKm: radiusKm ?? undefined,
        category: dwarfs.has(name)
          ? 'Dwarf planet'
          : group === 'main'
            ? 'Asteroid'
            : axisKm < 30 * AU_KM
              ? 'Centaur'
              : 'Trans-Neptunian object',
        fact: beltFact(entry, i),
      });
    });
  }

  for (const companion of companionList()) {
    const { host, moon } = companion;
    const { name, radiusKm, axisKm, record } = moon;
    add({
      id: `moon/${host}/${name}`,
      system,
      title: name === 'Companion' ? host + ' companion' : name,
      kind: 'moon',
      companion,
      category: record?.status === 'probable' ? 'Probable moon' : 'Moon',
      parentName: host,
      radiusKm: radiusKm ?? undefined,
      axisKm: axisKm ?? undefined,
      fact: companionFact(moon, host),
    });
  }
}

function planetFact(p: Planet, index: number) {
  if (p.controversial)
    return `The NASA Exoplanet Archive flags this discovery from ${p.year} as controversial.`;
  if (p.circumbinary && p.period)
    return `It completes an orbit around both stars in about ${period(p.period)}.`;
  if (p.name === 'TRAPPIST-1 e')
    return 'One of seven planets around this star, it completes a year in just over six Earth days.';
  if (p.radius && index % 3 === 0) {
    const earthRadiusKm = 6378.1; // Nominal equatorial radius, as in exoScene.
    return `Its diameter is about ${fmt(p.radius * earthRadiusKm * 2)} km, or ${compare(p.radius, 'Earth’s')}.`;
  }
  if (p.mass && p.massType === 'Mass' && index % 3 === 1)
    return `Its estimated mass is ${compare(p.mass, 'Earth’s')}.`;
  if (p.period) return `A year on this world lasts about ${period(p.period)}.`;
  return `Astronomers reported this world in ${p.year} using ${p.method.toLowerCase()}.`;
}

function hostFact(host: Host, index: number) {
  const n = host.planets.length;
  if (n > 1 && host.planets.every((p) => p.period && !p.controversial)) {
    const shortest = Math.min(...host.planets.map((p) => p.period!));
    return `The shortest year among its ${n} cataloged planets lasts about ${period(shortest)}.`;
  }
  if (host.radius && index % 3 === 0) return `Its radius is about ${compare(host.radius, 'the Sun’s')}.`;
  if (host.temperature && index % 3 === 1)
    return `Its estimated effective temperature is ${fmt(host.temperature)} K.`;
  if (host.mass) return `Its estimated mass is ${compare(host.mass, 'the Sun’s')}.`;
  return `Its planet was reported in ${host.planets[0].year}.`;
}

function skyFact(star: Star, index: number) {
  const { constellation, distanceLy, magnitude, decDeg } = star;
  if (index % 3 === 0 && distanceLy)
    return `The light we see in ${constellation} left this star about ${fmt(distanceLy)} years ago.`;
  if (index % 3 === 1 && magnitude != null)
    return `It shines at apparent magnitude ${magnitude} in the constellation ${constellation}.`;
  const pole = decDeg > 0 ? 'north' : 'south';
  return `Look in ${constellation}, about ${fmt(Math.abs(decDeg))}° ${pole} of the celestial equator.`;
}

function stellarDestinations(add: (entry: TourDestination) => void) {
  // The host of a circumbinary orbit can name the *pair*. Feature each
  // physical star once, even when it also has a separate sky catalog entry.
  for (const multiple of MULTIPLES) {
    const hosts = planetHosts(multiple);
    for (const component of multiple.stars) {
      const title = component.name;
      const host = hosts.find((h) => multiple.hosts[h.name] === title);
      const pair = multiple.pairs.find((p) => p.primary === title || p.secondary === title)!;
      const partner = pair.primary === title ? pair.secondary : pair.primary;
      add({
        id: 'component/' + title,
        system: multiple.name,
        title,
        kind: 'star',
        component,
        multiple,
        host,
        category: multiple.stars.length === 2 ? 'Binary star' : 'Triple star',
        distanceLy: host?.distanceLy ?? anchorFor(multiple).distanceLy ?? undefined,
        fact: `It orbits a shared center of mass with ${partner} in about ${period(pair.orbit.period)}.`,
      });
    }
  }

  const covered = new Set<Star>();
  const byHip = new Map(STARS.filter((s) => s.hip).map((s) => [`HIP ${s.hip}`, s]));
  let index = 0;
  HOSTS.forEach((host, i) => {
    const multiple = multipleFor(host.name);
    const system = multiple?.name ?? host.name;
    // High proper motion can put a host outside the sky match threshold.
    // Require BOTH matching HIP and HD identifiers in that case (Nu2 Lupi).
    const hip = host.aliases.find((a) => a.startsWith('HIP '));
    const match = hip && byHip.get(hip);
    const star =
      starForHost(host) ??
      (match && host.name.startsWith('HD ') && match.aliases.includes(host.name) ? match : undefined);
    if (star) covered.add(star);
    const distanceLy = host.distanceLy ?? star?.distanceLy ?? undefined;
    if (!multiple)
      add({
        id: 'host/' + host.name,
        system,
        title: host.name,
        kind: 'star',
        host,
        star,
        distanceLy,
        category: 'Planet host',
        fact: hostFact(host, i),
      });
    for (const planet of host.planets)
      add({
        id: 'planet/' + planet.name,
        system,
        title: planet.name,
        kind: 'planet',
        host,
        planet,
        multiple,
        distanceLy,
        category: planet.circumbinary ? 'Circumbinary planet' : 'Exoplanet',
        fact: planetFact(planet, index++),
      });
  });

  STARS.forEach((star, i) => {
    if (covered.has(star) || multipleFor(star.name)) return;
    const type = star.spectral?.match(/^[OBAFGKM]/)?.[0];
    add({
      id: 'star/' + star.id,
      system: star.name,
      title: star.name,
      kind: 'star',
      star,
      distanceLy: star.distanceLy ?? undefined,
      category: type ? type + '-type star' : 'Star',
      fact: skyFact(star, i),
    });
  });
}

let catalog: TourDestination[] | undefined;
let byId: Map<string, TourDestination> | undefined;
export function tourDestination(id: string) {
  byId ??= new Map(getTourCatalog().map((d) => [d.id, d]));
  return byId.get(id);
}

export function getTourCatalog(): TourDestination[] {
  if (!catalog) {
    const entries: TourDestination[] = [];
    const add = (entry: TourDestination) => {
      if (discoveryIds.includes(entry.id)) entry.featured = true;
      entries.push(entry);
    };
    solarDestinations(add);
    stellarDestinations(add);
    catalog = entries;
  }
  return catalog;
}
