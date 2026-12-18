import type { BodyClass, CatalogFocus, MoonPlanet } from '../types.ts';
import { starForHost, type Planet } from './exoplanets.ts';
import { fromStar, multipleDestination, type Destination } from './stellarTravel.ts';
import { hasPath, systemFor, type Member } from './tnoSystems.ts';
import type { TourDestination } from './tourCatalog.ts';

export type SceneBody = Readonly<{ id: number; name: string; bodyClass: BodyClass; solarIndex?: number }>;

export type TourTarget =
  | { kind: 'scene'; body: SceneBody }
  | { kind: 'body'; index: number }
  | { kind: 'catalog'; focus: CatalogFocus | null; detail?: { host: string; moon: Member } }
  | { kind: 'visit'; destination: Destination; focus: Planet | string | null };

// The same name can identify a moon and an asteroid. Keep the catalog
// group, the primary and the exact member even for an unnamed companion.
export function tourTarget(subject: TourDestination): TourTarget {
  const { solarIndex, companion, belt, parentIndex, title, radiusKm } = subject;
  if (solarIndex !== undefined) return { kind: 'body', index: solarIndex };
  if (companion) {
    const { host, moon } = companion;
    if (!hasPath(moon)) return { kind: 'catalog', focus: null, detail: companion };
    return {
      kind: 'catalog',
      focus: {
        group: 'kuiper',
        name: host,
        system: true,
        satellite: moon.name,
        closeUp: !!moon.radiusKm,
        wide: host === 'Pluto' && moon.name !== 'Charon',
      },
    };
  }
  if (belt || parentIndex !== undefined) {
    const group = belt ?? (parentIndex as MoonPlanet);
    const focus: CatalogFocus = { group, name: title, closeUp: !!radiusKm };
    if (belt === 'kuiper' && systemFor(title)?.moons.some(hasPath)) focus.system = true;
    return { kind: 'catalog', focus };
  }

  // ExoScene identifies planets by reference, individual members of a
  // multiple by component name and a single star by the literal 'star'.
  const { host, star, planet, component, multiple } = subject;
  const destination = host
    ? { host, star: star ?? starForHost(host), planet }
    : multiple
      ? multipleDestination(multiple)
      : fromStar(star!);
  return { kind: 'visit', destination, focus: planet ?? component?.name ?? 'star' };
}
