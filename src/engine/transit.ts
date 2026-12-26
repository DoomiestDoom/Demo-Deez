import type { Host, Planet } from './exoplanets.ts';
import { multipleFor } from './multipleSystems.ts';
import { SOLAR_DATA } from './solarData.ts';

export const transitStops = { Center: 0, Grazing: 140, Miss: 200 };
type TransitPath = keyof typeof transitStops;

/** Use the archive's radius units and avoid attributing a binary's light to one star. */
export function transitRatio(host: Host, planet: Planet) {
  if (
    planet.method !== 'Transit' || planet.controversial || planet.circumbinary ||
    host.stars !== 1 || multipleFor(host.name) ||
    !host.radius || host.radius <= 0 || !Number.isFinite(host.radius) ||
    !planet.radius || planet.radius <= 0 || !Number.isFinite(planet.radius)
  ) return null;
  return (planet.radius * 6378.1) / (host.radius * SOLAR_DATA[0].radiusKm);
}

/** Overlap of two disks divided by the area of a uniformly bright unit star. */
export function blockedLight(r: number, d: number) {
  if (d >= 1 + r) return 0;
  const maximum = Math.min(1, r * r);
  if (d <= Math.abs(1 - r)) return maximum;

  // The common chord divides the overlap into two circular segments.
  // atan2 handles a segment larger than a semicircle near internal contact.
  const a = (1 - r * r + d * d) / (2 * d);
  const halfChord = Math.sqrt(Math.max(0, 1 - a * a));
  const area = Math.atan2(halfChord, a) + r * r * Math.atan2(halfChord, d - a) - d * halfChord;
  return Math.max(0, Math.min(maximum, area / Math.PI));
}

/** Height above the star's center in stellar radii. Give partial overlap
 * 80 slider steps even when the planet is tiny. Either disk can be larger. */
export function transitHeight(r: number, step: number) {
  const inner = Math.abs(1 - r);
  const outer = 1 + r;
  if (step <= 100) return inner * (step / 100);
  if (step < 180) return Math.max(1, r) + Math.min(1, r) * ((step - transitStops.Grazing) / 40);
  return outer * (1 + 0.16 * ((step - 180) / 20));
}

/** At constant projected speed, first-to-last contact time scales with
 * the length of the chord traced by the planet's center at radius 1 + r. */
export function transitDurationRatio(r: number, height: number) {
  return Math.sqrt(Math.max(0, 1 - (height / (1 + r)) ** 2));
}

/** Straight illustrative tracks at a preset or a height in stellar radii. */
export function transitSample(r: number, path: TransitPath | number, progress: number) {
  const x = (progress * 2 - 1) * (2.35 + 4 * r);
  const y = typeof path === 'number' ? path : transitHeight(r, transitStops[path]);
  return { x, y, blocked: blockedLight(r, Math.hypot(x, y)) };
}
