import {
  BASE_G,
  DAYS_PER_SECOND,
  DAYS_PER_UNIT,
  KM_PER_UNIT,
  SPEED_KMS,
  wholeDay,
  calendarParts,
  GREGORIAN_CYCLE,
} from './solar.ts';
import { SOLAR_EPOCH } from './solarData.ts';
import { gravity, integrateSolar, SOLAR_STEP, type Particle } from './physics.ts';

const DAY_MS = 86_400_000;
const epoch = Date.parse(SOLAR_EPOCH);
export const START_DATE = '1850-01-01';
export const END_DATE = '2149-12-31';
export const LAST_DAY = Number.MAX_SAFE_INTEGER;
export const MIN_DAY = dayOf(START_DATE);
export const MAX_DAY = dayOf(END_DATE) + 1 - 1 / 86400;
export const REAL_TIME = 1 / (DAYS_PER_SECOND * 86400);
export const ONE_HOUR = 1 / (DAYS_PER_SECOND * 24);
export const ONE_YEAR = 365.25 / DAYS_PER_SECOND;
export const YEAR_RATES = [1, 10, 100, 1000, 10000];
export const DEEP_RATES = [1e5, 1e6, 1e7, 1e8, 1e9];
export const regularSpeeds = [0.1, 0.25, 0.5, 1, 2, 3, 5];
export const solarSpeeds = [REAL_TIME, ONE_HOUR, ...regularSpeeds];
// The 80 d/s step bridges the gap between 20 d/s and a year per second.
export const allSpeeds = [...solarSpeeds, 20, ...[...YEAR_RATES, ...DEEP_RATES].map((y) => y * ONE_YEAR)];
export const yearRateLabel = (years: number, compact = false) =>
  (years >= 1e9
    ? years / 1e9 + 'B'
    : years >= 1e6
      ? years / 1e6 + 'M'
      : compact && years >= 1000
        ? years / 1000 + 'k'
        : years.toLocaleString('en-US')) + ' yr/s';

// Carry sub-frame increments at epochs where a tick is smaller than one
// representable interval. A date jump starts a new clock.
export class PlaybackClock {
  private error = 0;
  private last = NaN;
  advance(value: number, step: number) {
    const delta = step + (this.last === value ? this.error : 0);
    this.last = value + delta;
    this.error = delta - (this.last - value);
    return this.last;
  }
}

// MAX_DAY only bounds the original DE440s table. The playback clock
// continues while consecutive integer days are representable.
export function validDay(day: number) {
  return day >= MIN_DAY && day <= LAST_DAY;
}

export function dayOf(iso: string) {
  const match = /^(\d{4,14})-(\d{2}-\d{2})(T.*)?$/.exec(iso);
  if (!match) return NaN;
  const year = Number(match[1]);
  const cycles = Math.floor((year - 2026) / 400);
  const local = String(year - 400 * cycles) + '-' + match[2];
  const midnight = Date.parse(local);
  if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0, 10) !== local) return NaN;
  const day =
    cycles * GREGORIAN_CYCLE + ((match[3] ? Date.parse(local + match[3]) : midnight) - epoch) / DAY_MS;
  return day <= LAST_DAY ? day : NaN;
}

// A TDB day always has 86,400 seconds, even when the local clock skips
// or repeats an hour. Keep year-only dates valid beyond browser Date limits.
export function atTime(midnight: number, seconds: number) {
  if (!validDay(midnight) || !Number.isInteger(midnight) ||
      !Number.isInteger(seconds) || seconds < 0 || seconds >= 86400) return NaN;
  const day = midnight + seconds / 86400;
  // At very large years a second can disappear or round into the next day.
  return wholeDay(day) === midnight && Math.round((day - midnight) * 86400) === seconds ? day : NaN;
}

export function yearAt(days: number) {
  return calendarParts(days).year;
}

export function isoDay(days: number) {
  const { year, month, day } = calendarParts(days);
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

// The calendar uses the same TDB time scale as Horizons. For a present-day
// clock, TT is UTC + 37 s (TAI−UTC) + 32.184 s. TDB differs by < 2 ms.
export function todayTDB() {
  return (Date.now() + 69184 - epoch) / DAY_MS;
}

export function solarClock(day: number) {
  const midnight = wholeDay(day);
  const fraction = Math.max(0, day - midnight);
  const elapsed = (fraction + 1e-10) * 86400;
  // At distant dates a whole second can round down, either directly or
  // on the trip through simulation units. Only snap to those exact values.
  const nearest = Math.round(elapsed);
  const boundary = midnight + nearest / 86400;
  const onBoundary = day === boundary || day === (boundary / DAYS_PER_UNIT) * DAYS_PER_UNIT;
  const t = Math.min(86399, onBoundary ? nearest : Math.floor(elapsed));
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
