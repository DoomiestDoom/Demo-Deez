import { Vector3 } from 'three';
import { MIN_DAY } from './calendar.ts';
import { galacticVelocity, translation } from './galactic.ts';
import type { PlanetPaths } from './planetPaths.ts';
import type { Star } from './stars.ts';
import { UNITS_PER_AU } from './solar.ts';

export type FlightScope = 'inner' | 'outer' | 'all' | number;
export type FlightOptions = {
  tab: 'paths' | 'orbit' | 'sky' | 'nearby';
  star?: Star;
  /** First star held fixed while comparing catalog positions. */
  reference?: Star;
  starArea?: { top: number; bottom: number; right: number };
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

export function flightSpan(scope: FlightScope, day = 0) {
  const planet = typeof scope === 'number';
  const days = planet ? periods[scope] : 365.25 * (scope === 'inner' ? 1 : scope === 'all' ? 2 : 12);
  const radius = UNITS_PER_AU * extent[planet ? scope : scope === 'inner' ? 4 : 8];
  const length = translation(-days, day).length();
  return { days, radius, length };
}

export function inFlight(scope: FlightScope, index: number) {
  if (index === 0) return true;
  if (index < 1 || index > 8) return false;
  return typeof scope === 'number'
    ? scope === index
    : scope === 'all' || (scope === 'inner' ? index < 5 : index >= 5);
}

// A floating origin at the current simulation day's Solar System barycenter
// avoids subtracting two ~10^10-AU GPU coordinates.
export function sampleTrack(
  paths: PlanetPaths,
  index: number,
  day: number,
  span: number,
  out: Float32Array,
  head: Vector3,
) {
  const current = Math.max(MIN_DAY, day);
  const interval = Math.min(span, current - MIN_DAY);
  const last = out.length / 3 - 1;
  const r = new Vector3(),
    drift = new Vector3();
  for (let i = 0; i < last; i++) {
    const time = current - interval * (1 - i / last);
    paths
      .positionAt(index, time, r)
      .add(translation(time - current, current, drift))
      .toArray(out, 3 * i);
  }
  head.toArray(out, 3 * last);
}

// Look nearly down the flight path to see the orbital motion, or turn
// broadside to reveal how far the system travels in a single revolution.
export function flightFraming(scope: FlightScope, angle: FlightOptions['angle'], aspect: number, day = 0) {
  const { length, radius } = flightSpan(scope, day);
  const direction = galacticVelocity(day).normalize();
  const side = new Vector3(0, 1, 0).cross(direction).normalize();
  const tilt =
    angle === 'side'
      ? Math.PI / 2
      : angle === 'along'
        ? Math.PI
        : Math.asin(Math.min(0.75, (2.8 * radius) / length));
  const normal = direction.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt));
  const up = side.clone().cross(direction);
  const right = up.clone().cross(normal);
  const vertical = aspect < 1;
  up.multiplyScalar(vertical ? 0.12 : 1)
    .addScaledVector(right, vertical ? 1 : 0.18)
    .normalize();
  // sampleTrack already follows the current barycenter. Keep the controls
  // centered there even when the history extends far to one side. Frame
  // the two ends of the trail as spheres enclosing the selected orbits.
  const target = new Vector3();
  right.crossVectors(up, normal);
  const margin = radius * 1.04;
  const extent = (offset: number) =>
    2 *
    Math.max(
      (margin + offset * Math.abs(direction.dot(right))) / (aspect * 0.85),
      (margin + offset * Math.abs(direction.dot(up))) / (vertical ? 0.59 : 0.56),
    );
  const head = extent(0);
  const past = extent(length);
  const distance = Math.max(past * 2.15, length * (angle === 'along' ? 4.5 : 1.6));
  // The far end recedes in Perspective, but is closer in Along motion.
  const available =
    distance *
    Math.max(head / (distance - margin), past / (distance + length * direction.dot(normal) - margin));
  const fov = (Math.atan(available / (2 * distance)) * 360) / Math.PI;
  // Long broadside tracks can span hundreds of orbital radii. Let the
  // user still zoom in to see the present-day system at that scale.
  const minDistance = distance * Math.min(0.05, (0.5 * radius) / available);
  return { target, up, fov, position: normal.multiplyScalar(distance), distance, minDistance };
}
