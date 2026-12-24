import type { BodyClass } from '../types';
import { describeOrbit, touching, type Particle } from './physics.ts';

type Body = Particle & { id: number; name: string; bodyClass: BodyClass; age: number };
export type Mission = {
  target: number | null;
  angle: number;
  previousAngle: number | null;
  duration?: number;
};

const turn = 2 * Math.PI;
const sunOf = (bodies: readonly Body[]) => bodies.find((b) => b.id === 1 && b.bodyClass === 'star');
const planetOf = (bodies: readonly Body[], id: number | null) =>
  bodies.find((b) => b.id === id && b.bodyClass === 'planet');
const bearing = (sun: Body, planet: Body) =>
  Math.atan2(planet.pos.z - sun.pos.z, planet.pos.x - sun.pos.x);

export const completed = (mission: Mission) => Math.abs(mission.angle) >= turn;

// Older paused saves could have planets but no target until the first playing frame.
export function startMission(bodies: readonly Body[], planet = bodies.find((b) => b.bodyClass === 'planet')): Mission {
  const sun = sunOf(bodies);
  return {
    target: planet?.id ?? null,
    angle: 0,
    previousAngle: sun && planet ? bearing(sun, planet) : null,
  };
}

// Measure signed winding in the launch plane around the moving Sun. Reversing
// direction unwinds progress. Never transfer a lost planet's arc to another.
export function advanceMission(mission: Mission, bodies: readonly Body[], offset: number, step: number) {
  if (mission.target === null || completed(mission)) return false;
  const sun = sunOf(bodies);
  const planet = planetOf(bodies, mission.target);
  if (!sun || !planet) return false;
  const angle = bearing(sun, planet);
  const delta = angle - (mission.previousAngle ?? angle);
  const sweep = Math.atan2(Math.sin(delta), Math.cos(delta));
  const next = mission.angle + sweep;
  if (Math.abs(next) < turn) {
    mission.angle = next;
    mission.previousAngle = angle;
    return false;
  }

  // Body ages advance once per frame. Interpolate the crossing within the
  // winning substep so playing at 5× doesn't add the rest of the frame.
  const finish = Math.sign(next) * turn;
  const fraction = (finish - mission.angle) / sweep;
  mission.duration = planet.age + offset + step * fraction;
  mission.angle = finish;
  mission.previousAngle = angle - sweep * (1 - fraction);
  return true;
}

export type MissionReading = {
  state: 'ready' | 'noSun' | 'lost' | 'complete' | 'contact' | 'drift' | 'escape' | 'circular' | 'bound';
  angle: number;
  previousAngle: number | null;
  name?: string;
  time?: number;
};

export function missionReading(mission: Mission, bodies: readonly Body[], G: number): MissionReading {
  const sun = sunOf(bodies);
  const planet = planetOf(bodies, mission.target);
  const arc = { angle: mission.angle, previousAngle: mission.previousAngle };
  if (completed(mission)) return { ...arc, state: 'complete', name: planet?.name, time: mission.duration };
  if (!sun) return { ...arc, state: 'noSun' };
  if (!planet) return { ...arc, state: mission.target === null ? 'ready' : 'lost' };
  const flight = { ...arc, name: planet.name, time: planet.age };
  if (bodies.some((b) => b !== planet && touching(planet, b))) return { ...flight, state: 'contact' };
  const orbit = describeOrbit(planet.pos, planet.vel, planet.mass, sun, G);
  const state = !orbit ? 'drift' : orbit.state === 'elliptical' ? 'bound' : orbit.state;
  return { ...flight, state };
}
