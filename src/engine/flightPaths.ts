import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY } from './calendar.ts';
import { galacticVelocity, translation } from './galactic.ts';
import type { PlanetPaths } from './planetPaths.ts';
import type { Star } from './stars.ts';
import { UNITS_PER_AU } from './solar.ts';

export type FlightScope = 'inner' | 'outer' | 'all' | number;
export type FlightOptions = {
  tab: 'paths' | 'orbit' | 'sky' | 'nearby';
  star?: Star;
  pick?: (ray: Vector3, tolerance: number) => void;
  scope: FlightScope;
  angle: 'perspective' | 'side' | 'along';
  sky: 'center' | 'motion' | 'opposite' | 'north';
  labels: boolean;
  trueSize: boolean;
};

export const flightDefaults: FlightOptions = {
  tab: 'paths',
  scope: 'inner',
  angle: 'perspective',
  sky: 'center',
  labels: true,
  trueSize: false,
};

export const trackColors = [
  '#ffbd61',
  '#e6d6c8',
  '#ffe394',
  '#60d9ff',
  '#ff8662',
  '#ffb181',
  '#f5d690',
  '#6dedd8',
  '#769fff',
];
const periods = [0, 87.969, 224.701, 365.256, 686.98, 4332.59, 10759.22, 30688.5, 60182];
const extent = [0, 0.47, 0.73, 1.02, 1.67, 5.47, 10.13, 20.1, 30.4];

export function flightSpan(scope: FlightScope) {
  const planet = typeof scope === 'number';
  const days = planet ? periods[scope] : 365.25 * (scope === 'inner' ? 1 : scope === 'all' ? 2 : 12);
  const radius = UNITS_PER_AU * extent[planet ? scope : scope === 'inner' ? 4 : 8];
  const length = translation(days).length();
  return { days, radius, length };
}

export function inFlight(scope: FlightScope, index: number) {
  if (index === 0) return true;
  if (index < 1 || index > 8) return false;
  return typeof scope === 'number'
    ? scope === index
    : scope === 'all' || (scope === 'inner' ? index < 5 : index >= 5);
}

// A floating origin at today's SSB avoids subtracting two ~10^10-AU GPU
// coordinates. Only the sampling time changes the galactic displacement.
export function sampleTrack(
  paths: PlanetPaths,
  index: number,
  day: number,
  span: number,
  out: Float32Array,
  head: Vector3,
) {
  const current = Math.min(MAX_DAY, Math.max(MIN_DAY, day));
  const interval = Math.min(span, current - MIN_DAY);
  const last = out.length / 3 - 1;
  const r = new Vector3(),
    drift = new Vector3();
  for (let i = 0; i < last; i++) {
    const dt = -interval * (1 - i / last);
    paths
      .positionAt(index, current + dt, r)
      .add(translation(dt, current, drift))
      .toArray(out, 3 * i);
  }
  head.toArray(out, 3 * last);
}

// Look nearly down the flight path to see the orbital motion, or turn
// broadside to reveal how far the system travels in a single revolution.
export function flightFraming(scope: FlightScope, angle: FlightOptions['angle'], aspect: number) {
  const { length, radius } = flightSpan(scope);
  const direction = galacticVelocity().normalize();
  const side = new Vector3(0, 1, 0).cross(direction).normalize();
  const tilt =
    angle === 'side'
      ? Math.PI / 2
      : angle === 'along'
        ? Math.PI
        : Math.asin(Math.min(0.75, (4.6 * radius) / length));
  const normal = direction.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt));
  const up = side.clone().cross(direction);
  const right = up.clone().cross(normal);
  const vertical = aspect < 1;
  up.multiplyScalar(vertical ? 0.12 : 1)
    .addScaledVector(right, vertical ? 1 : 0.18)
    .normalize();
  const width = length * Math.sin(tilt) + radius * 2.25;
  const height = radius * 2.5 + width * 0.16;
  const available = vertical
    ? Math.max(width / 0.59, height / (aspect * 0.85))
    : Math.max(width / (aspect * 0.82), height / 0.56);
  const target = direction
    .clone()
    .multiplyScalar(angle === 'along' ? 0 : -length * (angle === 'side' ? 0.49 : 0.4));
  const distance = Math.max(available * 2.15, length * (angle === 'along' ? 4.5 : 1.6));
  const fov = (Math.atan(available / (2 * distance)) * 360) / Math.PI;
  return { target, up, fov, position: normal.multiplyScalar(distance).add(target), distance };
}
