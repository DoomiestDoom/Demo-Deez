import { Vector3 } from 'three';
import { distanceKm } from './approaches.ts';
import { MAX_DAY, MIN_DAY, type PlanetCalendar } from './calendar.ts';
import { gravity, integrateSolar, SOLAR_STEP } from './physics.ts';
import type { PlanetPaths } from './planetPaths.ts';
import { BASE_G, calendarParts, DAYS_PER_UNIT, KM_PER_UNIT, solarBodies, wholeDay } from './solar.ts';
import { SOLAR_DATA } from './solarData.ts';

export interface MoonPhase {
  name: string;
  illuminated: number;
  waxing: boolean;
  distanceKm: number;
}

export interface MoonDay extends MoonPhase {
  day: number;
}

// Geometric angular diameter of a mean-radius sphere from Earth's center.
export function moonArcminutes(km: number) {
  return 2 * Math.asin(SOLAR_DATA[9].radiusKm / km) * (180 * 60 / Math.PI);
}

// Keep partial illumination distinct from an exactly dark or fully lit disk.
export function formatMoonIllumination(illuminated: number) {
  const percent = illuminated * 100;
  if (percent > 0 && percent < 0.05) return 'under 0.1% lit';
  if (percent >= 99.95 && percent < 100) return 'over 99.9% lit';
  return percent.toFixed(1) + '% lit';
}

// The principal phases are instants. A midnight sample within 7° of a
// principal longitude difference gets a "near" label, never an event time.
function phaseName(degrees: number, waxing: boolean) {
  if (degrees <= 7) return 'Near new Moon';
  if (180 - degrees <= 7) return 'Near full Moon';
  if (Math.abs(degrees - 90) <= 7) return waxing ? 'Near first quarter' : 'Near last quarter';
  return (waxing ? 'Waxing' : 'Waning') + (degrees < 90 ? ' crescent' : ' gibbous');
}

// Geocentric longitude of the Moon minus the Sun, in the scene's Y-up
// frame where ecliptic (x, y) maps to (x, -z).
function longitudeDifference(s: Vector3, m: Vector3) {
  return Math.atan2(s.z * m.x - s.x * m.z, s.x * m.x + s.z * m.z);
}

export function moonPhase(sun: Vector3, earth: Vector3, moon: Vector3): MoonPhase {
  const m = moon.clone().sub(earth);
  const angle = longitudeDifference(sun.clone().sub(earth), m);
  const waxing = angle > 0;

  // Use the full 3D angle at the Moon for the visible sunlit fraction.
  const toEarth = earth.clone().sub(moon).normalize();
  const toSun = sun.clone().sub(moon).normalize();
  const illuminated = (1 + toEarth.dot(toSun)) / 2;
  return {
    name: phaseName((Math.abs(angle) * 180) / Math.PI, waxing),
    illuminated: Math.max(0, Math.min(1, illuminated)),
    waxing,
    distanceKm: m.length() * KM_PER_UNIT,
  };
}

const phaseNames = ['New Moon', 'First quarter', 'Full Moon', 'Last quarter'];

// Match a direct jump at the chosen second, without moving the live bodies
// or constructing a whole month for each movement of the time slider.
export function moonAt(calendar: PlanetCalendar, day: number): MoonDay {
  const bodies = solarBodies().map((body) => ({ ...body, acc: new Vector3() }));
  calendar.set(bodies, day);
  return { day, ...moonPhase(bodies[0].pos, bodies[3].pos, bodies[9].pos) };
}

// Plot the whole month, including the hours after the final midnight.
// Check a sample on either side so a turn near a month boundary is counted
// exactly once, in the month of its displayed TDB minute.
export function moonDistances(paths: PlanetPaths, first: number, days: number) {
  const end = first + days;
  const at = (day: number) => distanceKm(paths, 9, day);
  const samples = Array.from({ length: days * 4 + 1 }, (_, i) => {
    const day = Math.min(first + i / 4, end - 1 / 86400);
    return { day, km: at(day) };
  });
  const events: { day: number; kind: 'Perigee' | 'Apogee' }[] = [];
  for (let i = 0; i < samples.length; i++) {
    const { day, km } = samples[i];
    const before = samples[i - 1]?.km ?? (first > MIN_DAY ? at(first - 0.25) : undefined);
    const after = samples[i + 1]?.km ?? (end <= MAX_DAY ? at(end + 0.25) : undefined);
    if (before === undefined || after === undefined) continue;
    const near = km <= before && km < after;
    if (!near && !(km >= before && km > after)) continue;

    // Find the nearest or farthest whole minute between the two neighbors.
    // Comparing adjacent minutes also works for negative dates before 2026.
    let lo = Math.round(day * 1440) - 360;
    let hi = Math.min(Math.round(day * 1440) + 360, Math.floor(MAX_DAY * 1440));
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if ((at(mid / 1440) < at((mid + 1) / 1440)) === near) hi = mid;
      else lo = mid + 1;
    }
    const time = lo / 1440;
    if (time >= first && time < end) {
      events.push({ day: time, kind: near ? 'Perigee' : 'Apogee' });
    }
  }
  return { samples, events };
}

// Find geometric phase crossings on the same offline tracks as the approach
// calendar. Almanacs use apparent longitudes, so these are model estimates.
export function moonEvents(paths: PlanetPaths, day: number): MoonDay[] {
  if (!(day >= MIN_DAY && day <= MAX_DAY)) return [];
  const date = calendarParts(day);
  const first = wholeDay(day) - date.day + 1;
  const events: MoonDay[] = [];
  const quadrant = (t: number) => {
    const earth = paths.positionAt(3, t);
    const angle = longitudeDifference(paths.positionAt(0, t).sub(earth), paths.positionAt(9, t).sub(earth));
    return Math.floor((angle / (Math.PI / 2) + 4) % 4);
  };

  // A day contains at most one crossing. Start each search half a minute
  // before midnight so even 00:00 belongs to its displayed day and month.
  let before = quadrant(Math.max(MIN_DAY, first - 0.5 / 1440));
  for (let d = first; d <= MAX_DAY && calendarParts(d).month === date.month; d++) {
    const after = quadrant(d + 1 - 0.5 / 1440);
    if (before !== after) {
      let lo = 0, hi = 1439;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (quadrant(d + (mid + 0.5) / 1440) === before) lo = mid + 1;
        else hi = mid;
      }
      const time = d + lo / 1440;
      const phase = moonPhase(paths.positionAt(0, time), paths.positionAt(3, time), paths.positionAt(9, time));
      events.push({ ...phase, day: time, name: phaseNames[after] });
    }
    before = after;
  }
  return events;
}

// Sample each midnight TDB on a private system. Step forward between
// consecutive dates and reload the nearest DE440s state as the live clock does.
export function moonMonth(calendar: PlanetCalendar, day: number): MoonDay[] {
  if (!(day >= MIN_DAY && day <= MAX_DAY)) return [];
  const date = calendarParts(day);
  const first = wholeDay(day) - date.day + 1;
  const bodies = solarBodies().map((body) => ({ ...body, acc: new Vector3() }));
  const refresh = () => gravity(bodies, BASE_G);
  const steps = Math.ceil(1 / DAYS_PER_UNIT / SOLAR_STEP);
  const result: MoonDay[] = [];
  for (let d = first; d <= MAX_DAY && calendarParts(d).month === date.month; d++) {
    if (d === first || calendar.anchor(d) !== calendar.anchor(d - 1)) calendar.set(bodies, d);
    else {
      for (let i = 0; i < steps; i++) integrateSolar(bodies, 1 / DAYS_PER_UNIT / steps, refresh, BASE_G);
    }
    result.push({ day: d, ...moonPhase(bodies[0].pos, bodies[3].pos, bodies[9].pos) });
  }
  return result;
}
