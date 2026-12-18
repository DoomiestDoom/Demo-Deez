import { BASE_G, DAYS_PER_SECOND, DAYS_PER_UNIT, KM_PER_UNIT, SPEED_KMS, wholeDay } from './solar.ts';
import { SOLAR_EPOCH } from './solarData.ts';
import { gravity, integrateSolar, SOLAR_STEP, type Particle } from './physics.ts';

const DAY_MS = 86_400_000;
const epoch = Date.parse(SOLAR_EPOCH);
export const START_DATE = '1850-01-01';
export const END_DATE = '2149-12-31';
export const MIN_DAY = dayOf(START_DATE);
export const MAX_DAY = dayOf(END_DATE) + 1 - 1 / 86400;
export const REAL_TIME = 1 / (DAYS_PER_SECOND * 86400);
export const ONE_HOUR = 1 / (DAYS_PER_SECOND * 24);
export const ONE_YEAR = 365.25 / DAYS_PER_SECOND;

export function dayOf(iso: string) {
  return (Date.parse(iso) - epoch) / DAY_MS;
}

export function isoDay(day: number) {
  return new Date(epoch + wholeDay(day) * DAY_MS).toISOString().slice(0, 10);
}

// The calendar uses the same TDB time scale as Horizons. For a present-day
// clock, TT is UTC + 37 s (TAI−UTC) + 32.184 s. TDB differs by < 2 ms.
export function todayTDB() {
  return (Date.now() + 69184 - epoch) / DAY_MS;
}

export function solarClock(day: number) {
  const t = Math.floor((day + 1e-10 - wholeDay(day)) * 86400);
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

// Anchor the unedited system to the nearest precomputed JPL DE440s state,
// then advance (or reverse) by at most about a month using the live model.
export class PlanetCalendar {
  readonly data: DataView;
  private first: number;
  private last: number;
  private stride: number;
  private count: number;

  constructor(data: Uint8Array) {
    this.data = new DataView(data.buffer, data.byteOffset, data.byteLength);
    this.first = this.data.getInt32(0, true);
    this.last = this.data.getInt32(4, true);
    this.stride = this.data.getInt32(8, true);
    this.count = this.data.getInt32(12, true);
    if (
      this.count !== 10 ||
      this.data.byteLength !== 16 + ((this.last - this.first) / this.stride + 1) * this.count * 48
    )
      throw new Error('Invalid planetary ephemeris');
  }

  anchor(day: number) {
    return Math.max(this.first, Math.min(this.last, Math.round(day / this.stride) * this.stride));
  }

  set(bodies: Particle[], day: number) {
    if (!Number.isFinite(day) || day < MIN_DAY || day > MAX_DAY || bodies.length !== this.count)
      throw new Error('Invalid Solar System date or body count');
    const anchor = this.anchor(day);
    const row = 16 + ((anchor - this.first) / this.stride) * this.count * 48;
    for (const body of bodies) {
      const index = body.solarIndex;
      if (index === undefined || index < 0 || index >= this.count) throw new Error('Unknown planet');
      const read = (k: number) => this.data.getFloat64(row + index * 48 + k * 8, true);
      body.pos.set(read(0), read(2), -read(1)).divideScalar(KM_PER_UNIT);
      body.vel.set(read(3), read(5), -read(4)).divideScalar(SPEED_KMS);
    }
    const dt = (day - anchor) / DAYS_PER_UNIT;
    const steps = Math.ceil(Math.abs(dt) / SOLAR_STEP);
    const refresh = () => gravity(bodies, BASE_G);
    refresh();
    for (let i = 0; i < steps; i++) integrateSolar(bodies, dt / steps, refresh, BASE_G);
  }
}
