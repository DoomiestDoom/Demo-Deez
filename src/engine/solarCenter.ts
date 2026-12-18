import { Vector3 } from 'three';
import { dayOf, isoDay, MAX_DAY, MIN_DAY } from './calendar.ts';
import { KM_PER_UNIT, SPEED_KMS } from './solar.ts';
import { sunState } from './sunEphemeris.ts';
import { SOLAR_DATA } from './solarData.ts';
import type { SunStats, SunYears } from '../types.ts';

type Body = { solarIndex?: number; mass: number; radius: number; pos: Vector3; vel: Vector3 };

export function massCenter(bodies: readonly Body[], key: 'pos' | 'vel' = 'pos') {
  const sum = new Vector3();
  let mass = 0;
  for (const body of bodies) {
    sum.addScaledVector(body[key], body.mass);
    mass += body.mass;
  }
  return mass > 0 ? sum.divideScalar(mass) : new Vector3();
}

// The ten simulated bodies omit some of the mass in JPL's reference frame.
// Apply one common translation and velocity correction. No pairwise separation,
// relative velocity or gravitational acceleration changes in this operation.
export function alignSolarFrame(bodies: readonly Body[], day: number) {
  const sun = bodies.find((body) => body.solarIndex === 0);
  if (!sun) return;
  // Converting simTime back to days can round past the last supported second.
  const state = sunState(Math.max(MIN_DAY, Math.min(MAX_DAY, day)));
  if (!state) return;
  const dp = state.pos.sub(sun.pos);
  const dv = state.vel.sub(sun.vel);
  for (const body of bodies) {
    body.pos.add(dp);
    body.vel.add(dv);
  }
}

export function solarCenter(bodies: readonly Body[], reference: boolean) {
  const sun = bodies.find((b) => b.solarIndex === 0);
  if (!sun) return null;
  const center = reference ? new Vector3() : massCenter(bodies);
  const velocity = reference ? new Vector3() : massCenter(bodies, 'vel');
  const offset = sun.pos.clone().sub(center);
  const stats: SunStats = {
    offsetKm: offset.length() * KM_PER_UNIT,
    radiusKm: sun.radius * KM_PER_UNIT,
    speedMps: sun.vel.distanceTo(velocity) * SPEED_KMS * 1000,
    reference,
  };
  return { center, offset, stats };
}

export type SolarCenter = NonNullable<ReturnType<typeof solarCenter>>;
export type SunPoint = { day: number; pos: Vector3; year?: number };

// The curve is open. Sample at intervals of about a month, with year markers
// at January 1 TDB. Only the drawn line uses interpolation between samples.
const samples = new Map<number, SunPoint[]>();
function yearPoints(year: number) {
  let points = samples.get(year);
  if (!points) {
    const start = dayOf(year + '-01-01');
    const end = dayOf(year + 1 + '-01-01');
    points = Array.from({ length: 12 }, (_, i) => {
      const day = start + ((end - start) * i) / 12;
      return { day, pos: sunState(day)!.pos, year: i === 0 ? year : undefined };
    });
    samples.set(year, points);
  }
  return points;
}

export function sunArc(day: number, years: SunYears) {
  day = Math.max(MIN_DAY, Math.min(MAX_DAY, day));
  const span = years * 365.25;
  const start = Math.max(MIN_DAY, Math.min(day - span / 2, MAX_DAY - span));
  const end = Math.min(MAX_DAY, start + span);
  const first = Number(isoDay(start).slice(0, 4));
  const last = Number(isoDay(end).slice(0, 4));
  const past: SunPoint[] = [{ day: start, pos: sunState(start)!.pos }];
  const future: SunPoint[] = [];
  for (let y = first; y <= last; y++) {
    for (const p of yearPoints(y)) {
      if (p.day <= start || p.day >= end || p.day === day) continue;
      (p.day < day ? past : future).push(p);
    }
  }
  future.push({ day: end, pos: sunState(end)!.pos });
  return { past, future };
}

let crossings: number[] | undefined;

// A crossing compares the full 3D distance with the nominal solar radius.
// Independent daily checks put the shortest interval above 530 days.
export function nextCrossing(day: number) {
  if (!crossings) {
    const radius = SOLAR_DATA[0].radiusKm / KM_PER_UNIT;
    const pos = new Vector3(),
      vel = new Vector3();
    const inside = (t: number) => sunState(t, pos, vel)!.pos.lengthSq() < radius * radius;
    crossings = [];
    for (let start = MIN_DAY; start < MAX_DAY; start += 16) {
      let lo = start,
        hi = Math.min(MAX_DAY, start + 16);
      const wasInside = inside(lo);
      if (inside(hi) === wasInside) continue;
      while (hi - lo > 1e-9) {
        const middle = (lo + hi) / 2;
        if (inside(middle) === wasInside) lo = middle;
        else hi = middle;
      }
      crossings.push(hi);
    }
  }
  return crossings.find((instant) => instant > day + 1e-9);
}
