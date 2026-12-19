import { dayOf, MAX_DAY, MIN_DAY } from './calendar.ts';
import type { PlanetPaths } from './planetPaths.ts';
import { KM_PER_UNIT } from './solar.ts';

export type Approach = { index: number; day: number; km: number };

// Simultaneous geometric distance from Earth's center. As in PlanetPaths,
// Mars and the giant planets use their planet–moon system barycenters.
export function distanceKm(paths: PlanetPaths, index: number, day: number) {
  if (!(day >= MIN_DAY && day <= MAX_DAY)) throw new RangeError('Outside the DE440s calendar');
  return paths.positionAt(3, day).distanceTo(paths.positionAt(index, day)) * KM_PER_UNIT;
}

export function closestApproaches(paths: PlanetPaths, year: number): Approach[] {
  if (!Number.isInteger(year) || year < 1850 || year > 2149) return [];
  const start = dayOf(year + '-01-01');
  const end = dayOf(year + 1 + '-01-01');
  const events: Approach[] = [];

  // Bracket every local minimum at one-day intervals. Include both January
  // firsts, then assign each refined instant to its year, even on Dec 31.
  const first = Math.max(MIN_DAY + 1, start);
  const last = Math.min(MAX_DAY - 1, end);
  for (const index of [1, 2, 4, 5, 6, 7, 8]) {
    const at = (day: number) => distanceKm(paths, index, day);
    let before = at(first - 1);
    let current = at(first);
    for (let t = first; t <= last; t++) {
      const after = at(t + 1);
      if (current <= before && current < after) {
        let lo = t - 1;
        let hi = t + 1;
        // Narrow the bracket to under one second without rounding the
        // distance or converting the TDB clock to a local time zone.
        while (hi - lo > 1 / 86400) {
          const third = (hi - lo) / 3;
          if (at(lo + third) < at(hi - third)) hi -= third;
          else lo += third;
        }
        const day = (lo + hi) / 2;
        if (day >= start && day < end) events.push({ index, day, km: at(day) });
      }
      before = current;
      current = after;
    }
  }
  return events.sort((a, b) => a.day - b.day);
}
