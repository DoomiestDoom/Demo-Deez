import { Vector3 } from 'three';
import { LAST_DAY, MAX_DAY, MIN_DAY, type PlanetCalendar } from './calendar.ts';
import { gravity, integrateSolar } from './physics.ts';
import { BASE_G, DAYS_PER_UNIT, KM_PER_UNIT, solarBodies } from './solar.ts';
import { futureState } from './solarFuture.ts';
import { sunState } from './sunEphemeris.ts';

// Compose one day of Newtonian motion from seven fourth-order steps. The
// weights sum to 1 and their fifth powers sum to 0. See docs/planet-paths.md.
const w = 1 / (6 - 6 ** (1 / 5));
const steps = [w, w, w, 1 - 6 * w, w, w, w].map((s) => s / DAYS_PER_UNIT);
const rowSize = 9 * 9; // Nine tracked bodies, each with three Cartesian state vectors.

// These samples are for drawing tracks. They never mutate the live system.
// All coordinates are relative to the Solar System barycenter in scene units,
// using the calendar's body order and the same J2000 ecliptic axes.
export class PlanetPaths {
  private calendar: PlanetCalendar;
  private first: number;
  private last: number;
  private stride: number;
  private blocks = new Map<number, Float64Array>();
  private velocity = new Vector3();

  constructor(calendar: PlanetCalendar) {
    this.calendar = calendar;
    this.first = calendar.data.getInt32(0, true);
    this.last = calendar.data.getInt32(4, true);
    this.stride = calendar.data.getInt32(8, true);
  }

  positionAt(index: number, day: number, out = new Vector3()): Vector3 {
    if (!Number.isInteger(index) || index < 0 || index > 9 || !(day >= MIN_DAY - 1e-9 && day <= LAST_DAY))
      throw new RangeError('Invalid planetary track index or day');
    if (day > MAX_DAY) return futureState(index, day, out, this.velocity).pos;
    day = Math.max(MIN_DAY, day);
    if (index === 0) return sunState(day, out)!.pos;
    if (index >= 5 && index <= 8 && day >= this.first && day <= this.last) return this.giant(index, day, out);

    // The first and final anchors are slightly inside the supported dates.
    const start = Math.floor(day / this.stride) * this.stride;
    let block = this.blocks.get(start);
    if (!block) {
      block = this.integrate(start);
      // Bound storage during calendar jumps to about 2.1 MB.
      if (this.blocks.size >= 48) this.blocks.delete(this.blocks.keys().next().value!);
      this.blocks.set(start, block);
    }
    const t = day - start;
    const i = Math.min(this.stride - 1, Math.floor(t));
    const offset = rowSize * i + 9 * (index - 1);
    const u = t - i,
      v = 1 - u;
    // Quintic Hermite interpolation of position, velocity and acceleration.
    const p0 = v ** 3 * (1 + 3 * u + 6 * u * u);
    const p1 = u ** 3 * (1 + 3 * v + 6 * v * v);
    const v0 = v ** 3 * u * (1 + 3 * u);
    const v1 = -(u ** 3) * v * (1 + 3 * v);
    const a0 = (v ** 3 * u * u) / 2;
    const a1 = (u ** 3 * v * v) / 2;
    const at = (j: number) =>
      p0 * block[j] +
      v0 * block[j + 3] +
      a0 * block[j + 6] +
      p1 * block[j + rowSize] +
      v1 * block[j + rowSize + 3] +
      a1 * block[j + rowSize + 6];
    return out.set(at(offset), at(offset + 1), at(offset + 2));
  }

  // The giant planets move slowly enough for a degree-seven Hermite
  // polynomial through four neighboring DE440s positions and velocities.
  private giant(index: number, day: number, out: Vector3) {
    const { first, last, stride } = this;
    const start = Math.max(first, Math.min(last - 3 * stride, (Math.floor(day / stride) - 1) * stride));
    const t = (day - start) / stride;
    const data = this.calendar.data;
    out.set(0, 0, 0);
    for (let j = 0; j < 4; j++) {
      let basis = 1,
        slope = 0;
      for (let k = 0; k < 4; k++) {
        if (k === j) continue;
        basis *= (t - k) / (j - k);
        slope += 1 / (j - k);
      }
      const r = (1 - 2 * slope * (t - j)) * basis * basis;
      const v = (t - j) * stride * 86400 * basis * basis;
      const pos = 16 + (10 * ((start - first) / stride + j) + index) * 48;
      const at = (offset: number) =>
        r * data.getFloat64(pos + offset, true) + v * data.getFloat64(pos + offset + 24, true);
      out.x += at(0);
      out.y += at(16);
      out.z -= at(8);
    }
    return out.divideScalar(KM_PER_UNIT);
  }

  private integrate(start: number) {
    const bodies = solarBodies().map((b) => ({ ...b, acc: new Vector3() }));
    const refresh = () => gravity(bodies, BASE_G);
    const block = new Float64Array((this.stride + 1) * rowSize);
    const center = this.stride / 2;
    // Integrate inward from the nearest anchor, meeting at a single shared
    // midpoint instead of switching between two independently drawn arcs.
    const fill = (direction: number, length: number) => {
      const origin = direction > 0 ? 0 : this.stride;
      this.calendar.set(bodies, start + origin);
      for (let i = 0; i <= length; i++) {
        if (i) for (const h of steps) integrateSolar(bodies, direction * h, refresh, BASE_G);
        const dayIndex = origin + direction * i;
        let j = dayIndex * rowSize;
        for (let index = 1; index <= 9; index++) {
          const b = bodies[index];
          for (let k = 0; k < 3; k++) {
            block[j + k] += b.pos.getComponent(k);
            block[j + 3 + k] += b.vel.getComponent(k) / DAYS_PER_UNIT;
            block[j + 6 + k] += b.acc.getComponent(k) / DAYS_PER_UNIT ** 2;
          }
          j += 9;
        }
      }
    };
    if (start < this.first) fill(-1, this.stride);
    else if (start >= this.last) fill(1, this.stride);
    else {
      fill(1, center);
      fill(-1, center);
      for (let k = 0; k < rowSize; k++) block[center * rowSize + k] *= 0.5;
    }
    return block;
  }
}
