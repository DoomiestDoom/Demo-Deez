import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY, type PlanetCalendar } from './calendar.ts';
import { gravity, integrateSolar, SOLAR_STEP } from './physics.ts';
import { BASE_G, calendarParts, DAYS_PER_UNIT, KM_PER_UNIT, solarBodies, wholeDay } from './solar.ts';

export interface MoonPhase {
  name: string;
  illuminated: number;
  waxing: boolean;
  distanceKm: number;
}

export interface MoonDay extends MoonPhase {
  day: number;
}

// The principal phases are instants. A midnight sample within 7° of a
// principal longitude difference gets a "near" label, never an event time.
function phaseName(degrees: number, waxing: boolean) {
  if (degrees <= 7) return 'Near new Moon';
  if (180 - degrees <= 7) return 'Near full Moon';
  if (Math.abs(degrees - 90) <= 7) return waxing ? 'Near first quarter' : 'Near last quarter';
  return (waxing ? 'Waxing' : 'Waning') + (degrees < 90 ? ' crescent' : ' gibbous');
}

export function moonPhase(sun: Vector3, earth: Vector3, moon: Vector3): MoonPhase {
  // Only the phase name and waxing direction use geocentric ecliptic
  // longitudes. In the scene's Y-up frame, ecliptic (x, y) maps to (x, -z).
  const s = sun.clone().sub(earth);
  const m = moon.clone().sub(earth);
  const angle = Math.atan2(s.z * m.x - s.x * m.z, s.x * m.x + s.z * m.z);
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
