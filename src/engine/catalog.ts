import { Vector3 } from 'three';
import { hasMajorOrbit, majorMoonPosition, majorMoonVelocity } from './majorMoons.ts';
import { MAX_DAY } from './calendar.ts';
import companions from './tnoSatellites.json' with { type: 'json' };
import type { CatalogGroup } from '../types.ts';
import { DISTANT_TNOS, MAIN_BELT, KUIPER_BELT, SATELLITE_HOSTS, type BeltOrbit } from './beltData.ts';
import { MOON_DATA, type MoonData } from './moonData.ts';
import { SOLAR_DATA, AU_KM } from './solarData.ts';
import { KM_PER_UNIT, UNITS_PER_AU } from './solar.ts';

const TAU = Math.PI * 2;
export interface CatalogEntry {
  name: string;
  moonId?: number;
  radiusKm: number | null;
  estimatedRadius: boolean;
  axisKm: number;
  periodDays: number;
  retrograde: boolean;
  source: string;
  eccentricity: number;
  massFraction: number;
  // Ellipse axes point towards periapsis and 90° ahead in the orbital plane.
  p: Vector3;
  q: Vector3;
  phase: number;
}

export function fromElements(row: BeltOrbit, source: string, estimatedRadius: boolean): CatalogEntry {
  const [name, diameter, axis, e, i, node, arg, M, n] = row;
  // Rz(node) Rx(i) Rz(arg), followed by the ecliptic to Y-up rotation.
  const dir = (a: number) =>
    new Vector3(
      Math.cos(node) * Math.cos(a) - Math.sin(node) * Math.sin(a) * Math.cos(i),
      Math.sin(a) * Math.sin(i),
      -Math.sin(node) * Math.cos(a) - Math.cos(node) * Math.sin(a) * Math.cos(i),
    );
  return {
    name,
    radiusKm: diameter ? diameter / 2 : null,
    estimatedRadius,
    axisKm: axis * AU_KM,
    eccentricity: e,
    periodDays: TAU / n,
    retrograde: i > Math.PI / 2,
    p: dir(arg).multiplyScalar(axis * UNITS_PER_AU),
    q: dir(arg + Math.PI / 2).multiplyScalar(axis * UNITS_PER_AU * Math.sqrt(1 - e * e)),
    phase: M,
    massFraction: 0,
    source,
  };
}

// The outer planet GMs already contain the satellite masses. Earth's
// listed GM is for Earth alone, since its Moon is integrated separately.
export const primaryGm = SOLAR_DATA.map(
  (planet, i) => planet.gm - MOON_DATA.filter((m) => m.planet === i).reduce((sum, m) => sum + m.gm, 0),
);

// Relative position in km, velocity in km/s, GM in km³/s².
export function osculatingElements(r: Vector3, v: Vector3, mu: number) {
  const h = r.clone().cross(v);
  const evec = v.clone().cross(h).divideScalar(mu).sub(r.clone().normalize());
  const e = evec.length();
  const axis = h.lengthSq() / (mu * (1 - e * e));
  const p = e < 1e-10 ? r.clone().normalize() : evec.normalize();
  const q = h.normalize().cross(p);
  const beta = Math.sqrt(1 - e * e);
  const E = Math.atan2(r.dot(q) / beta, r.dot(p) + axis * e);
  return {
    axisKm: axis,
    eccentricity: e,
    p: p.multiplyScalar(axis / KM_PER_UNIT),
    q: q.multiplyScalar((axis * beta) / KM_PER_UNIT),
    phase: E - e * Math.sin(E),
  };
}

function fromState(m: MoonData): CatalogEntry {
  const [x, y, z] = m.position,
    [vx, vy, vz] = m.velocity;
  const r = new Vector3(x, z, -y).multiplyScalar(AU_KM);
  const v = new Vector3(vx, vz, -vy).multiplyScalar(AU_KM / 86400);
  return {
    name: m.name,
    moonId: m.id,
    radiusKm: m.radiusKm,
    estimatedRadius: m.estimatedRadius,
    ...osculatingElements(r, v, primaryGm[m.planet] + m.gm),
    periodDays: Math.abs(m.periodDays),
    retrograde: m.retrograde,
    massFraction: m.gm / SOLAR_DATA[m.planet].gm,
    source: m.source === 'Estimate' ? 'Estimated orbit' : 'JPL ' + m.source,
  };
}

export const groups = ['main', 'kuiper', 4, 5, 6, 7, 8] as const;
const lists = new Map<CatalogGroup, CatalogEntry[]>();
export function catalogEntries(group: CatalogGroup): readonly CatalogEntry[] {
  let list = lists.get(group);
  if (!list) {
    if (typeof group === 'number') {
      list = MOON_DATA.filter((m) => m.planet === group)
        .map(fromState)
        .sort((a, b) => (b.radiusKm ?? 0) - (a.radiusKm ?? 0) || a.axisKm - b.axisKm);
    } else {
      // The four belt landmarks stay first for the overview labels. Keep
      // the more distant worlds alongside them on the first page of results.
      const belt = group === 'main' ? MAIN_BELT : KUIPER_BELT;
      list = [
        ...belt.slice(0, 4).map((row) => fromElements(row, 'JPL Horizons', false)),
        ...(group === 'kuiper' ? DISTANT_TNOS.map((row) => fromElements(row, 'JPL Horizons', true)) : []),
        ...belt
          .slice(4)
          .concat(group === 'kuiper' ? SATELLITE_HOSTS : [])
          .map((row) => fromElements(row, 'JPL SBDB', true)),
      ];
    }
    if (group === 'kuiper') {
      // Prefer component diameters to unresolved binary diameters.
      const sizes = new Map(companions.map((m) => [m.host, m.primaryDiameterKm]));
      for (const row of list) {
        const diameter = sizes.get(row.name);
        if (diameter && row.source === 'JPL SBDB') row.radiusKm = diameter / 2;
      }
    }
    lists.set(group, list);
  }
  return list;
}
export function catalogTitle(group: CatalogGroup) {
  return group === 'main'
    ? 'Asteroid belt'
    : group === 'kuiper'
      ? 'Kuiper belt & TNOs'
      : SOLAR_DATA[group].name + ' moons';
}

export const periodOrders = ['Catalog order', 'Shortest period', 'Longest period'] as const;
export type PeriodOrder = (typeof periodOrders)[number];
export const orbitOrders = [...periodOrders, 'Most eccentric', 'Most circular'] as const;
export type OrbitOrder = (typeof orbitOrders)[number];

export function orderOrbits(entries: readonly CatalogEntry[], order: OrbitOrder) {
  if (order === 'Catalog order') return entries;
  const field = order === 'Shortest period' || order === 'Longest period' ? 'periodDays' : 'eccentricity';
  const direction = order === 'Shortest period' || order === 'Most circular' ? 1 : -1;
  // Sorting a copy preserves the scene's landmark indices and breaks ties in catalog order.
  // Solar mass loss multiplies every belt period by the same factor.
  return entries.slice().sort((a, b) => direction * (a[field] - b[field]));
}

export function orbitShape({ axisKm, eccentricity: e }: CatalogEntry, scale = 1) {
  const a = axisKm * scale;
  return {
    // Draw face-on with unit semimajor axis and the host at the left focus.
    minorRatio: Math.sqrt(1 - e * e),
    focus: -e,
    nearestKm: a * (1 - e),
    farthestKm: a * (1 + e),
  };
}

// Evaluate relative to the moving host. The catalog is kinematic: its GM is
// already accounted for in the system mass, and no extra force is applied.
export function orbitAt(row: CatalogEntry, days: number, out = new Vector3(), velocity?: Vector3) {
  const e = row.eccentricity;
  const m = row.phase + TAU * ((days % row.periodDays) / row.periodDays);
  let E = m + e * Math.sin(m);
  for (let i = 0; i < 10; i++) {
    const delta = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= delta;
    if (Math.abs(delta) < 1e-11) break;
  }
  const c = Math.cos(E),
    s = Math.sin(E);
  // Derivative in scene units per day, for the local orbit guide.
  if (velocity)
    velocity
      .copy(row.p)
      .multiplyScalar(-s)
      .addScaledVector(row.q, c)
      .multiplyScalar(TAU / (row.periodDays * (1 - e * c)));
  return out
    .copy(row.p)
    .multiplyScalar(c - e)
    .addScaledVector(row.q, s);
}

// Preserve each fitted moon's final plane, phase and ellipse. Advance at
// its catalog mean period rather than restarting from the 2026 elements.
const continued = new Map<number, CatalogEntry>();
export function futureMoonOrbit(row: CatalogEntry) {
  const id = row.moonId;
  if (!id || !hasMajorOrbit(id)) return;
  let orbit = continued.get(id);
  if (!orbit) {
    const moon = MOON_DATA.find((m) => m.id === id)!;
    const r = majorMoonPosition(id, MAX_DAY)!;
    const v = majorMoonVelocity(id, MAX_DAY)!.divideScalar(86400);
    orbit = { ...row, ...osculatingElements(r, v, primaryGm[moon.planet] + moon.gm) };
    continued.set(id, orbit);
  }
  return orbit;
}

// All scene positions and mass-weighted offsets use the same evaluation.
// Keep the osculating ellipse available as a fallback and for epoch tests.
export function satellitePosition(row: CatalogEntry, days: number, out = new Vector3()) {
  if (row.moonId) {
    if (days > MAX_DAY) {
      const orbit = futureMoonOrbit(row);
      if (orbit) return orbitAt(orbit, days - MAX_DAY, out);
    } else if (majorMoonPosition(row.moonId, days, out)) return out.divideScalar(KM_PER_UNIT);
  }
  return orbitAt(row, days, out);
}

export function centerOffset(planet: CatalogGroup, days: number) {
  const offset = new Vector3(),
    p = new Vector3();
  if (typeof planet === 'number')
    for (const m of catalogEntries(planet)) {
      if (m.massFraction) offset.addScaledVector(satellitePosition(m, days, p), -m.massFraction);
    }
  return offset;
}
