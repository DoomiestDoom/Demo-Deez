import type { Host, Planet } from './exoplanets.ts';
import { multipleFor } from './multipleSystems.ts';
import { SOLAR_DATA } from './solarData.ts';

export const transitPaths = ['Center', 'Grazing', 'Miss'] as const;
export type TransitPath = (typeof transitPaths)[number];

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

/** Straight illustrative tracks in stellar radii, at constant projected speed.
 * For a grazing pass the smaller disk's center reaches the larger one's rim. */
export function transitSample(r: number, path: TransitPath, progress: number) {
  const x = (progress * 2 - 1) * (2.35 + 4 * r);
  const y = path === 'Center' ? 0 : path === 'Grazing' ? Math.max(1, r) : 1.16 * (1 + r);
  return { x, y, blocked: blockedLight(r, Math.hypot(x, y)) };
}
