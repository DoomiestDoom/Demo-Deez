import { Euler, Vector3 } from 'three';
import { wellSofteningSq } from './gravityWell.ts';
import { BASE_G } from './solar.ts';

// Two extended, prograde disks in sandbox units. R and V are relative
// coordinates. Splitting both by the opposite mass fixes the barycenter.
export const disks = [
  { mass: 420, radius: 22, tilt: new Euler(0.31, 0, -0.27), phase: 2.84, pitch: 0.314 },
  { mass: 380, radius: 19, tilt: new Euler(-0.18, 0, 0.44), phase: 0.72, pitch: 0.353 },
] as const;

export const haloSq = 10.5 ** 2;
export const perDisk = 2048;
export const tracerCount = perDisk * disks.length;

export function nucleus(index: 0 | 1, G: number) {
  const fraction = (index ? disks[0].mass : -disks[1].mass) / (disks[0].mass + disks[1].mass);
  return {
    pos: new Vector3(46, -4, 19).multiplyScalar(fraction),
    vel: new Vector3(-13, 0.8, 9).multiplyScalar(fraction * Math.sqrt(G / BASE_G)),
    mass: disks[index].mass,
  };
}

// In the disk's XZ plane, positive angular velocity points from +X to +Z.
// Following either arm OUTWARD must turn the other way. A small core radius
// rounds off the logarithmic spiral instead of winding it to a singularity.
export function armAngle(index: 0 | 1, radius: number, arm: number) {
  const disk = disks[index];
  return disk.phase + arm * Math.PI - (0.5 * Math.log1p((radius / 2.5) ** 2)) / Math.tan(disk.pitch);
}

export function randomStream(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

interface Source {
  pos: Vector3;
  vel: Vector3;
  mass: number;
  galaxyIndex?: 0 | 1;
}

// A fixed ruler just outside both initial disks. Measure each group's
// center in 3D, even if its original nucleus is gone or the view hides it.
export const outerDistance = 30;

export function distantGroups(
  state: Float32Array,
  bodies: readonly Pick<Source, 'pos' | 'galaxyIndex'>[],
): [number, number] | null {
  const cores = bodies.filter((body) => body.galaxyIndex !== undefined);
  if (!cores.length) return null;
  const counts: [number, number] = [0, 0];
  const center = new Vector3();
  for (let i = 0; i < tracerCount; i++) {
    center.fromArray(state, 6 * i);
    if (cores.every((core) => center.distanceToSquared(core.pos) > outerDistance ** 2))
      counts[i < perDisk ? 0 : 1]++;
  }
  return counts;
}

// Each sample represents a small stellar association. Its luminosity and
// substructure are seeded separately so restoring motion also restores detail.
export function seedDisk(
  index: 0 | 1,
  G: number,
  state: Float32Array,
  light: (i: number, radius: number, arm: boolean, lane: number) => void,
) {
  const rand = randomStream(1819 + index * 7927);
  const normal = () => rand() + rand() + rand() - 1.5;
  const disk = disks[index];
  const center = nucleus(index, G);
  for (let n = 0; n < perDisk; n++) {
    const i = index * perDisk + n;
    const arm = n % 10 < 6;
    let r;
    if (arm) {
      r = disk.radius * (0.09 + 0.93 * (0.83 * rand() + 0.17 * rand()));
    } else {
      // Exponential surface density, including the area element r dr.
      do {
        r = -Math.log(Math.max(1e-8, rand() * rand())) * disk.radius * 0.27;
      } while (r > disk.radius * 1.16);
    }
    const branch = rand();
    const strand = branch < 0.55 ? 0 : branch < 0.78 ? 1 : -1;
    const lane = strand + 0.43 * normal();
    // Keep both arms populated equally. Spurs peel off the main ridge
    // and individual associations scatter around each strand.
    const side = Math.floor(n / 10) % 2;
    const ripple = 0.055 * Math.sin(1.64 * r + side) + 0.11 * Math.sin(0.66 * r + 2 * index + side);
    const split = strand * (0.39 + 0.18 * Math.sin(0.84 * r + index + side));
    const theta = arm
      ? armAngle(index, r, side) + ripple + split + 0.1 * lane + 0.18 * normal()
      : rand() * Math.PI * 2;
    const c = Math.cos(theta),
      s = Math.sin(theta);
    const height = normal() * (arm ? 0.32 : 1.1);
    const pos = new Vector3(r * c, height, r * s);
    // Circular velocity in the same Plummer potential used by the live forces.
    const omega = Math.sqrt((G * disk.mass) / (r * r + haloSq) ** 1.5);
    const vel = new Vector3(-r * s, normal() * (arm ? 0.36 : 1.2), r * c).multiplyScalar(omega);
    pos
      .applyEuler(disk.tilt)
      .add(center.pos)
      .toArray(state, 6 * i);
    vel
      .applyEuler(disk.tilt)
      .add(center.vel)
      .toArray(state, 6 * i + 3);
    light(i, r, arm, lane);
  }
}

// Restricted gravity. The stars respond to both moving nuclei without
// feeding their mass back into the already massive halos. Drift-kick-drift
// samples each source halfway along the same step as the main integrator.
export function advanceDisk(
  state: Float32Array,
  bodies: readonly Source[],
  h: number,
  G: number,
  well?: Vector3,
  strength = 0,
) {
  const half = 0.5 * h;
  function kick(x: number, y: number, z: number, mu: number, soft: number) {
    for (let i = 0; i < state.length; i += 6) {
      const dx = x - state[i],
        dy = y - state[i + 1],
        dz = z - state[i + 2];
      const d2 = dx * dx + dy * dy + dz * dz + soft;
      const f = (h * mu) / (d2 * Math.sqrt(d2));
      state[i + 3] += dx * f;
      state[i + 4] += dy * f;
      state[i + 5] += dz * f;
    }
  }
  function drift() {
    for (let i = 0; i < state.length; i += 6) {
      state[i] += half * state[i + 3];
      state[i + 1] += half * state[i + 4];
      state[i + 2] += half * state[i + 5];
    }
  }
  drift();
  if (G)
    for (const b of bodies) {
      // Include sandbox giants, stars and black holes. Small debris cannot
      // appreciably deflect the field and can be numerous after a shatter.
      if (b.galaxyIndex === undefined && b.mass < 20) continue;
      const { pos, vel } = b;
      kick(
        pos.x + vel.x * half,
        pos.y + vel.y * half,
        pos.z + vel.z * half,
        G * b.mass,
        b.galaxyIndex === undefined ? 0.06 : haloSq,
      );
    }
  if (well) kick(well.x, well.y, well.z, strength, wellSofteningSq);
  drift();
}

// 128 KiB in a save, independent of the number of rendered stars. Keep the
// exact float values so a paused scene resumes without re-running the flyby.
export function encodeGalaxyState(data: Float32Array) {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export function decodeGalaxyState(input: string) {
  if (typeof input !== 'string' || input.length !== tracerCount * 32) throw new Error('Invalid disk size');
  const bytes = Uint8Array.from(atob(input), (c) => c.charCodeAt(0));
  const state = new Float32Array(bytes.buffer);
  if (state.length !== tracerCount * 6 || !state.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e10))
    throw new Error('Invalid disk motion');
  return state;
}
