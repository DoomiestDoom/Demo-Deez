import { Vector3 } from 'three';
import {
  FUTURE_ANCHOR_END,
  isEngulfed,
  solarAge,
  solarHistory,
  solarSample,
  solarWindTrack,
  watchDay,
  watchStart,
  watchTrack,
} from './liveSun.ts';
import { gravity, type Particle } from './physics.ts';
import { BASE_G, KM_PER_UNIT, SPEED_KMS, SUN_MASS } from './solar.ts';
import { SOLAR_DATA } from './solarData.ts';
import { solarFrame } from './solarRotation.ts';
import { windOrbit } from './windOrbit.ts';
import anchors from './futureAnchors.json' with { type: 'json' };

const { first, stride, count } = anchors;
export { FUTURE_ANCHOR_END };
const seconds = 86400;
const size = 60; // 10 × [position in km, velocity in km/s], in scene axes
const gm = SOLAR_DATA.map((s) => s.gm);
const j2 = 1.5 * 1.08263e-3 * 6378.1366 ** 2;
const solarPole = solarFrame(0).axis;
const solarJ2 = 1.5 * 2.1961391516529825e-7 * 695700 ** 2;
const light2 = 299792.458 ** 2;

export function futureModel(day: number) {
  return day <= FUTURE_ANCHOR_END ? 'JPL + gravity' : 'Kepler estimate';
}

// Each 300-byte record starts on a base64 triplet boundary. Decode only
// the endpoints needed for a particular jump, including on mobile.
function anchor(index: number) {
  if (!index) return new Float64Array(anchors.seed);
  const length = size * 5;
  const data = atob(anchors.data.slice((index - 1) * 400, index * 400));
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) bytes[i] = data.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const out = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const bits = (i % 6 < 3 ? anchors.pos : anchors.vel)[Math.floor(i / 6)];
    const signed = view.getInt8(5 * i + 4) * 2 ** 32 + view.getUint32(5 * i, true);
    out[i] = signed / 2 ** bits;
    if (i >= 54) out[i] += out[i - 36]; // Moon is stored relative to Earth
  }
  return out;
}

// Symmetric eighth-order composition of drift-kick-drift. Earth and the
// Moon interact separately. Use the same solar correction and terrestrial
// quadrupole as physics.ts. Flat arrays keep the inner loop allocation free.
const half = [
  0.741670364350613, -0.409100825800032, 0.190754710296239, -0.573862471116082, 0.299064181303656,
  0.334624918245298, 0.315293092396767,
];
const weights = [...half, 1 - 2 * half.reduce((a, b) => a + b), ...half.slice().reverse()];

function drift(s: Float64Array, h: number) {
  for (let i = 0; i < size; i += 6) {
    s[i] += s[i + 3] * h;
    s[i + 1] += s[i + 4] * h;
    s[i + 2] += s[i + 5] * h;
  }
}

function kick(s: Float64Array, h: number, muSun: number, earthPole: Vector3) {
  for (let a = 0; a < 9; a++) {
    const i = 6 * a;
    const mu = a === 0 ? muSun : gm[a];
    for (let b = a + 1; b < 10; b++) {
      const j = 6 * b;
      const x = s[j] - s[i],
        y = s[j + 1] - s[i + 1],
        z = s[j + 2] - s[i + 2];
      const d2 = x * x + y * y + z * z;
      const f = h / (d2 * Math.sqrt(d2));
      let dx = f * x,
        dy = f * y,
        dz = f * z;
      if (a === 0 || (a === 3 && b === 9)) {
        const pole = a === 0 ? solarPole : earthPole;
        const t = x * pole.x + y * pole.y + z * pole.z;
        const k = (5 * t * t) / d2 - 1;
        const c = (-f * (a === 0 ? solarJ2 : j2)) / d2;
        dx += c * (x * k - 2 * t * pole.x);
        dy += c * (y * k - 2 * t * pole.y);
        dz += c * (z * k - 2 * t * pole.z);
      }
      s[i + 3] += dx * gm[b];
      s[i + 4] += dy * gm[b];
      s[i + 5] += dz * gm[b];
      s[j + 3] -= dx * mu;
      s[j + 4] -= dy * mu;
      s[j + 5] -= dz * mu;
    }
  }
}

function relativity(s: Float64Array, h: number) {
  for (let i = 6; i < size; i += 6) {
    const x = s[i] - s[0],
      y = s[i + 1] - s[1],
      z = s[i + 2] - s[2];
    const u = s[i + 3] - s[3],
      v = s[i + 4] - s[4],
      w = s[i + 5] - s[5];
    const d2 = x * x + y * y + z * z,
      r = Math.sqrt(d2);
    const k = (h * gm[0]) / (light2 * d2 * r);
    const a = k * ((4 * gm[0]) / r - u * u - v * v - w * w);
    const b = 4 * k * (x * u + y * v + z * w);
    s[i + 3] += a * x + b * u;
    s[i + 4] += a * y + b * v;
    s[i + 5] += a * z + b * w;
  }
}

function advance(s: Float64Array, h: number, muSun: number, earthPole: Vector3) {
  relativity(s, h / 2);
  let previous = 0;
  for (let i = 0; i < weights.length; i++) {
    const next = weights[i] * h;
    drift(s, (previous + next) / 2);
    kick(s, next, muSun, earthPole);
    previous = next;
  }
  drift(s, previous / 2);
  relativity(s, h / 2);
}

// Step from both JPL endpoints toward the middle. Blend the overlapping
// arcs with a smooth weight, including its derivative in the velocity.
const step = 2;
const steps = stride / step,
  overlap = 40 / step;
const blocks = new Map<number, Float64Array>();
function block(index: number) {
  const cached = blocks.get(index);
  if (cached) return cached;
  const data = new Float64Array(size * (steps + 1));
  const start = steps / 2 - overlap,
    end = steps / 2 + overlap;
  const middle = first + (index + 0.5) * stride;
  const muSun = gm[0] * (1 - (9e-14 * (middle + 9496.5)) / 365.25);
  const earthPole = solarFrame(3).axis.applyAxisAngle(
    new Vector3(0, 1, 0),
    (2 * Math.PI * middle) / (365.25 * 25772),
  );
  for (const sign of [1, -1]) {
    const s = anchor(sign === 1 ? index : index + 1);
    for (let k = 0; k <= end; k++) {
      if (k) advance(s, sign * step * seconds, muSun, earthPole);
      const i = sign === 1 ? k : steps - k;
      const j = i * size;
      if (sign === 1 || i > end) data.set(s, j);
      else {
        const x = (i - start) / (end - start);
        const weight = x * x * (3 - 2 * x);
        const rate = (6 * x * (1 - x)) / ((end - start) * step * seconds);
        for (let a = 0; a < size; a += 6)
          for (let b = a; b < a + 3; b++) {
            const delta = s[b] - data[j + b];
            data[j + b + 3] += weight * (s[b + 3] - data[j + b + 3]) + rate * delta;
            data[j + b] += weight * delta;
          }
      }
    }
  }
  // Hold even a complete Neptune trail, without growing across date jumps.
  if (blocks.size >= 42) blocks.delete(blocks.keys().next().value!);
  blocks.set(index, data);
  return data;
}

// Seventh-degree Hermite interpolant through four positions and velocities.
// Its derivative gives the velocity without a separate orbit integration.
function read(index: number, day: number, pos: Vector3, vel: Vector3) {
  const dt = day - first;
  const segment = Math.min(count - 2, Math.floor(dt / stride));
  const data = block(segment);
  const scaled = (dt - segment * stride) / step;
  const base = Math.max(0, Math.min(steps - 3, Math.floor(scaled) - 1));
  const x = scaled - base;
  pos.set(0, 0, 0);
  vel.set(0, 0, 0);
  for (let i = 0; i < 4; i++) {
    let f = 1,
      df = 0,
      slope = 0;
    for (let j = 0; j < 4; j++)
      if (j !== i) {
        df = (df * (x - j) + f) / (i - j);
        f *= (x - j) / (i - j);
        slope += 1 / (i - j);
      }
    const t = x - i,
      D = step * seconds;
    const p = f * f * (1 - 2 * t * slope),
      v = f * f * t * D;
    const dp = (2 * f * df * (1 - 2 * t * slope) - 2 * slope * f * f) / D,
      dv = f * f + 2 * f * df * t;
    const a = (base + i) * size + index * 6;
    for (let k = 0; k < 3; k++) {
      const r = data[a + k],
        u = data[a + k + 3];
      pos.setComponent(k, pos.getComponent(k) + p * r + v * u);
      vel.setComponent(k, vel.getComponent(k) + dp * r + dv * u);
    }
  }
}

// Start from the final JPL osculating elements. Each planet orbits the
// interior system's mass center. The Earth-Moon inner binary keeps its own
// gravitational parameter and does not expand with the Sun's mass loss.
function ellipse(r: Vector3, v: Vector3, mu: number, index: number) {
  const a = 1 / (2 / r.length() - v.lengthSq() / mu);
  const h = r.clone().cross(v).normalize();
  const axis = v.clone().cross(r.clone().cross(v)).divideScalar(mu).sub(r.clone().normalize());
  const e = axis.length(),
    p = axis.normalize(),
    q = h.cross(p);
  const b = a * Math.sqrt(1 - e * e);
  const E = Math.atan2(r.dot(q) / b, r.dot(p) / a + e);
  const mean = E - e * Math.sin(E);
  const n = Math.sqrt(mu / a ** 3);
  const cycle = (2 * Math.PI) / (n * seconds);
  p.multiplyScalar(a);
  q.multiplyScalar(b);
  // Engulfed material remains inside the outer orbits. Its separate
  // contribution to the Sun's reflex motion ends on contact (below).
  const restMass = (mu - gm[0]) / gm[0];
  const evolve = index === 9 ? null : windOrbit(solarWindTrack, solarWindTrack.points[0], restMass, cycle);
  const preview = index === 9 ? null : windOrbit(watchTrack, watchTrack.points[0], restMass, cycle);
  const contact = solarHistory.planets[index - 1]?.engulfed;
  // Put the inner planet at perihelion as the photosphere reaches it.
  const watchMean =
    preview && Number.isFinite(contact)
      ? -preview(watchDay(contact) - watchStart).phaseDays * n * seconds
      : mean;
  return (days: number, watch: number | undefined, pos: Vector3, vel: Vector3) => {
    const state = evolve?.(days);
    const scale = state?.scale ?? 1;
    const phase =
      watch === undefined
        ? (state?.phaseDays ?? days % cycle)
        : (preview?.(watch).phaseDays ?? watch % cycle);
    const M = (watch === undefined ? mean : watchMean) + phase * n * seconds;
    let u = M;
    for (let i = 0; i < 6; i++) u -= (u - e * Math.sin(u) - M) / (1 - e * Math.cos(u));
    const c = Math.cos(u),
      s = Math.sin(u),
      rate = n / (scale * (1 - e * c));
    pos
      .copy(p)
      .multiplyScalar(c - e)
      .addScaledVector(q, s)
      .multiplyScalar(scale);
    vel
      .copy(p)
      .multiplyScalar(-s * rate)
      .addScaledVector(q, c * rate)
      .addScaledVector(pos, (state?.expansionPerDay ?? 0) / seconds);
  };
}

function evolvingSystem() {
  const data = anchor(count - 1);
  const p = gm.map((_, i) => new Vector3().fromArray(data, 6 * i));
  const v = gm.map((_, i) => new Vector3().fromArray(data, 6 * i + 3));
  const masses = gm.slice();
  const order = [9, 1, 2, 3, 4, 5, 6, 7, 8];
  const links = order
    .map((i) => {
      const j = i === 9 ? 3 : 0;
      const r = p[i].clone().sub(p[j]),
        u = v[i].clone().sub(v[j]);
      masses[j] += masses[i];
      const fraction = masses[i] / masses[j];
      p[j].addScaledVector(r, fraction);
      v[j].addScaledVector(u, fraction);
      return { i, j, solve: ellipse(r, u, masses[j], i) };
    })
    .reverse();
  const center = p[0].clone(),
    velocity = v[0].clone();
  let last = NaN,
    lastWatch = false;
  return (index: number, day: number, pos: Vector3, vel: Vector3, illustrative: boolean) => {
    if (last !== day || lastWatch !== illustrative) {
      const dt = day - FUTURE_ANCHOR_END;
      const watch = illustrative ? watchDay(solarAge(day)) - watchStart : undefined;
      // Smooth away the residual from unmodeled masses over the first year.
      const duration = 365.25 * seconds,
        x = Math.min(1, dt / 365.25);
      p[0]
        .copy(center)
        .multiplyScalar((1 + 2 * x) * (1 - x) ** 2)
        .addScaledVector(velocity, duration * x * (1 - x) ** 2);
      v[0]
        .copy(center)
        .multiplyScalar((6 * x * (x - 1)) / duration)
        .addScaledVector(velocity, (1 - x) * (1 - 3 * x));
      // Rebuild Jacobi weights from the surviving bodies. Unpack the
      // outermost link first, leaving a progressively smaller inner system.
      const active: number[] = gm.map((m, i) => (isEngulfed(i, day) ? 0 : m));
      active[0] = gm[0] * solarSample(day).mass;
      active[3] += active[9];
      for (let i = 1; i <= 8; i++) active[0] += active[i];
      for (const { i, j, solve } of links) {
        if (!active[i]) {
          p[i].copy(p[j]);
          v[i].copy(v[j]);
          continue;
        }
        const fraction = active[i] / active[j];
        active[j] -= active[i];
        solve(dt, watch, p[i], v[i]);
        p[j].addScaledVector(p[i], -fraction);
        v[j].addScaledVector(v[i], -fraction);
        p[i].add(p[j]);
        v[i].add(v[j]);
      }
      last = day;
      lastWatch = illustrative;
    }
    pos.copy(p[index]);
    vel.copy(v[index]);
  };
}
let fallback: ReturnType<typeof evolvingSystem> | undefined;

export function futureState(
  index: number,
  day: number,
  pos = new Vector3(),
  vel = new Vector3(),
  illustrative = false,
) {
  if (!Number.isFinite(day) || day < first || !Number.isInteger(index) || index < 0 || index > 9)
    throw new RangeError('Invalid future Solar System state');
  if (day <= FUTURE_ANCHOR_END) read(index, day, pos, vel);
  else (fallback ??= evolvingSystem())(index, day, pos, vel, illustrative);
  pos.divideScalar(KM_PER_UNIT);
  vel.divideScalar(SPEED_KMS);
  return { pos, vel };
}

export function setFuture(bodies: Particle[], day: number, illustrative = false) {
  if (bodies.length !== 10) throw new RangeError('Expected the ten Solar System bodies');
  const active: Particle[] = [];
  for (const body of bodies) {
    const i = body.solarIndex!;
    futureState(i, day, body.pos, body.vel, illustrative);
    if (i === 0) body.mass = SUN_MASS * solarSample(day).mass;
    if (isEngulfed(i, day)) body.acc.set(0, 0, 0);
    else active.push(body);
  }
  gravity(active, BASE_G);
}
