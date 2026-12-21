import { searchObjects } from './objectSearch.ts';
import { discoveryIds, tourDestination, type TourDestination } from './tourCatalog.ts';

export const galleryFilters = ['All', 'Solar System', 'Beyond', 'Favorites'] as const;
export type GalleryFilter = typeof galleryFilters[number];
export const galleryPageSize = 24;

// Reuse the object finder's alias and category matching. System overviews
// have no flyby of their own, even when named after a featured star.
export function searchFlybys(query: string) {
  return searchObjects(query).flatMap(({ subject }) => 'id' in subject ? [subject] : []);
}

export function galleryStops(
  stops: readonly TourDestination[], filter: GalleryFilter, favorites: ReadonlySet<string>,
) {
  if (filter === 'All') return stops;
  if (filter === 'Favorites') return stops.filter((stop) => favorites.has(stop.id));
  return stops.filter((stop) => (stop.system === 'Solar System') === (filter === 'Solar System'));
}

// The daily order rotates. Both thumbnails and favorites follow the ID
// even when today's first flyby moves to the end of tomorrow's list.
export function previewPosition(id: string) {
  const tile = discoveryIds.indexOf(id);
  if (tile < 0) return undefined;
  return ((tile % 4) * 100) / 3 + '% ' + Math.floor(tile / 4) * 20 + '%';
}

export function favoriteIds(value: string | null): Set<string> {
  try {
    const ids = value && JSON.parse(value);
    if (Array.isArray(ids)) return new Set(ids.filter((id) => typeof id === 'string' && tourDestination(id)));
  } catch {
    // An unreadable preference shouldn't prevent opening the gallery.
  }
  return new Set();
}
