import { MathUtils, Vector3 } from 'three';
import { AU_KM, SOLAR_DATA, SOLAR_EPOCH } from './solarData.ts';

export const BASE_G = 28;
export const UNITS_PER_AU = 20;
export const SUN_MASS = 460;
const SECONDS_PER_DAY = 86400;
const KM_PER_UNIT = AU_KM / UNITS_PER_AU;
// Equate GM in scene units to JPL's solar GM in km³/s². Every planet uses
// this same length, mass and time conversion, including the moving Sun.
const SECONDS_PER_UNIT = Math.sqrt((BASE_G * SUN_MASS * KM_PER_UNIT ** 3) / SOLAR_DATA[0].gm);
export const DAYS_PER_UNIT = SECONDS_PER_UNIT / SECONDS_PER_DAY;
export const DAYS_PER_SECOND = 4;
export const SPEED_KMS = KM_PER_UNIT / SECONDS_PER_UNIT;
export const ACCELERATION_MS2 = (1000 * KM_PER_UNIT) / SECONDS_PER_UNIT ** 2;
export const MASS_KG = SOLAR_DATA[0].gm / SUN_MASS / 6.6743e-20;
export { KM_PER_UNIT };

export const GREGORIAN_CYCLE = 146097;
const epoch = Date.parse(SOLAR_EPOCH);

// The Gregorian pattern repeats every 400 years. Keep Date inside one
// representative cycle, including when the real year has more than 6 digits.
export function wholeDay(days: number) {
  const nearest = Math.round(days);
  return Math.abs(days - nearest) <= Math.max(1e-10, Math.abs(days) * Number.EPSILON)
    ? nearest
    : Math.floor(days);
}

export function calendarParts(days: number) {
  const d = wholeDay(days);
  const cycles = Math.floor(d / GREGORIAN_CYCLE);
  const date = new Date(epoch + (d - cycles * GREGORIAN_CYCLE) * 86_400_000);
  return {
    year: date.getUTCFullYear() + 400 * cycles,
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function solarDate(time: number) {
  const { day, month, year } = calendarParts(time * DAYS_PER_UNIT);
  return String(day).padStart(2, '0') + ' ' + months[month - 1] + ' ' + year;
}

// Rotate the right-handed J2000 ecliptic into Three's Y-up coordinates.
function ecliptic([x, y, z]: readonly number[], scale: number) {
  return new Vector3(x, z, -y).multiplyScalar(scale);
}

export function solarBodies() {
  return SOLAR_DATA.map((data, solarIndex) => ({
    name: data.name,
    solarIndex,
    mass: (SUN_MASS * data.gm) / SOLAR_DATA[0].gm,
    radius: data.radiusKm / KM_PER_UNIT,
    pos: ecliptic(data.position, UNITS_PER_AU),
    vel: ecliptic(data.velocity, UNITS_PER_AU * DAYS_PER_UNIT),
  }));
}

// Only the drawn disks grow with distance. Positions and collision radii
// always stay in the same units. Cap the inner disks to avoid hiding orbits.
const enlarged = [3.1, 0.58, 1.05, 1.12, 0.78, 19, 16, 12, 11, 0.002];
export function solarRadius(index: number, radius: number, distance: number, aspect = 1) {
  let cap = index === 0 && distance > 200 ? Math.min(7, 3.1 * Math.sqrt(distance / 200)) : enlarged[index];
  if (index === 9) return Math.max(radius, Math.min(cap, distance * 0.008));
  // The upright overview needs more camera distance on a phone. Keep the
  // enlarged Sun and outer planets legible there without affecting close-ups.
  if (aspect < 1 && (index === 0 || index >= 5)) {
    cap *= 1 + 0.5 * (1 - MathUtils.smoothstep(aspect, 0.5, 1)) * MathUtils.smoothstep(distance, 1500, 4000);
  }
  const factor = index < 5 ? 120 : 1400;
  const magnified = Math.min(cap, cap * (distance / factor) ** 0.78, distance * 0.055);
  // Ease into physical size at close range, including when looking at the rings.
  const blend = Math.min(1, Math.max(0, (distance / radius - 55) / 90));
  return radius + Math.max(0, magnified - radius) * blend;
}
