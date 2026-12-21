import { Vector3 } from 'three';
import {
  catalogEntries,
  centerOffset,
  futureMoonOrbit,
  orbitAt,
  primaryGm,
  satellitePosition,
  type CatalogEntry,
} from './catalog.ts';
import { MAX_DAY } from './calendar.ts';
import { SOLAR_DATA } from './solarData.ts';
import { BASE_G, KM_PER_UNIT } from './solar.ts';
import { solarFrame } from './solarRotation.ts';
import { majorMoonVelocity } from './majorMoons.ts';
import type { MoonPlanet, CatalogFocus, CenterStats } from '../types.ts';

type Body = { solarIndex?: number; mass: number; radius: number; pos: Vector3; vel: Vector3 };

const contributors = new Map<MoonPlanet, CatalogEntry[]>();
export function massiveMoons(group: MoonPlanet) {
  let list = contributors.get(group);
  if (!list) {
    list = catalogEntries(group)
      .filter((m) => m.massFraction > 0)
      .sort((a, b) => b.massFraction * b.axisKm - a.massFraction * a.axisKm);
    contributors.set(group, list);
  }
  return list;
}

export function pairFraction(group: MoonPlanet, moon: CatalogEntry) {
  const gm = moon.massFraction * SOLAR_DATA[group].gm;
  return gm / (primaryGm[group] + gm);
}

// Project each term of the mass balance onto the line from the planet to
// the shared center. The transverse parts cancel. Keep the whole system's
// mass in the denominator, even when showing just one moon's contribution.
export function moonBalance(group: Exclude<MoonPlanet, 3>, day: number) {
  const direction = new Vector3();
  let alignedKm = 0;
  let largestKm = 0;
  const terms = massiveMoons(group).map((moon) => {
    const offset = satellitePosition(moon, day).multiplyScalar(moon.massFraction * KM_PER_UNIT);
    direction.add(offset);
    const length = offset.length();
    alignedKm += length;
    largestKm = Math.max(largestKm, length);
    return { name: moon.name, offset };
  });
  direction.normalize();
  const contributions = terms.map(({ name, offset }) => ({ name, km: offset.dot(direction) }));
  return { alignedKm, largestKm, contributions };
}

// Use the modeled position and its derivative for a guide through the current
// satellite. A fixed 2026 orbital plane can be far from a precessing orbit.
export function moonState(group: MoonPlanet, moon: CatalogEntry, day: number) {
  if (day > MAX_DAY) {
    const orbit = futureMoonOrbit(moon);
    if (!orbit) return null;
    const v = new Vector3();
    const r = orbitAt(orbit, day - MAX_DAY, new Vector3(), v);
    // Match the guide to the fixed ellipse and catalog period. This
    // effective GM is for drawing only and never enters the mass balance.
    const mu = ((2 * Math.PI) / (orbit.periodDays * 86400)) ** 2 * orbit.axisKm ** 3;
    return { r: r.multiplyScalar(KM_PER_UNIT), v: v.multiplyScalar(KM_PER_UNIT / 86400), mu };
  }
  const r = satellitePosition(moon, day);
  const v = moon.moonId ? majorMoonVelocity(moon.moonId, day) : null;
  if (!v) return null;
  return {
    r: r.multiplyScalar(KM_PER_UNIT),
    v: v.divideScalar(86400),
    mu: primaryGm[group] + moon.massFraction * SOLAR_DATA[group].gm,
  };
}

export interface PlanetCenter {
  group: MoonPlanet;
  center: Vector3;
  // Planet center relative to the chosen barycenter, in scene units. Keep
  // this small vector local to resolve even the centimetre-scale Mars motion.
  offset: Vector3;
  pole: Vector3;
  fraction: number;
  stats: CenterStats;
  lunar?: { r: Vector3; v: Vector3; mu: number };
  pair?: CatalogEntry;
}

function readings(
  offset: Vector3,
  periodDays: number,
  magnification: number,
  relative?: Vector3,
  fraction = 0,
): CenterStats {
  const separationKm = relative && relative.length() * KM_PER_UNIT;
  return {
    offsetKm: offset.length() * KM_PER_UNIT,
    periodDays,
    magnification,
    separationKm,
    moonOffsetKm: separationKm !== undefined ? separationKm * (1 - fraction) : undefined,
  };
}

export function planetaryCenter(
  focus: CatalogFocus,
  bodies: readonly Body[],
  day: number,
): PlanetCenter | null {
  const { group, name } = focus;
  if (typeof group !== 'number' || group === 0) return null;
  const planet = bodies.find((b) => b.solarIndex === group);
  if (!planet) return null;
  if (group === 3) {
    const moon = bodies.find((b) => b.solarIndex === 9);
    if (!moon || name || planet.mass + moon.mass <= 0) return null;
    const fraction = moon.mass / (planet.mass + moon.mass);
    const r = moon.pos.clone().sub(planet.pos);
    const v = moon.vel.clone().sub(planet.vel);
    const offset = r.clone().multiplyScalar(-fraction);
    return {
      group,
      center: planet.pos.clone().sub(offset),
      offset,
      pole: r.clone().cross(v).normalize(),
      fraction,
      lunar: { r, v, mu: BASE_G * (planet.mass + moon.mass) },
      stats: readings(offset, 27.321661, 1, r, fraction),
    };
  }
  const list = massiveMoons(group);
  const pair = name ? list.find((m) => m.name === name) : undefined;
  if (name && !pair) return null;
  const fraction = pair ? pairFraction(group, pair) : 0;
  const correction = centerOffset(group, day);
  const relative = pair ? satellitePosition(pair, day) : undefined;
  const offset = relative ? relative.clone().multiplyScalar(-fraction) : correction;
  // The integrator carries the entire system GM. Only a specific pair
  // needs a translation away from the integrated barycenter.
  const center = planet.pos.clone();
  if (pair) center.add(correction).sub(offset);
  const state = pair && moonState(group, pair, day);
  const pole = state
    ? state.r.cross(state.v).normalize()
    : pair
      ? pair.p.clone().cross(pair.q).normalize()
      : solarFrame(group).axis;
  const maximum = pair
    ? fraction * pair.axisKm * (1 + pair.eccentricity)
    : list.reduce((sum, m) => sum + m.massFraction * m.axisKm * (1 + m.eccentricity), 0);
  // Fixed for each system. Magnify the diagnostic trace only. The actual
  // planet and all satellite meshes always retain their physical positions.
  const magnification = Math.max(1, Number(((0.72 * planet.radius * KM_PER_UNIT) / maximum).toPrecision(2)));
  return {
    group,
    center,
    offset,
    pole,
    fraction,
    pair,
    stats: readings(offset, (pair ?? list[0]).periodDays, magnification, relative, fraction),
  };
}
