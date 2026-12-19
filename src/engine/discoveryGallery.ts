import { discoveryIds, type TourDestination } from './tourCatalog.ts';

export const galleryFilters = ['All', 'Solar System', 'Beyond', 'Favorites'] as const;
export type GalleryFilter = typeof galleryFilters[number];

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
  return ((tile % 4) * 100) / 3 + '% ' + Math.floor(tile / 4) * 20 + '%';
}

export function favoriteIds(value: string | null): Set<string> {
  try {
    const ids = value && JSON.parse(value);
    if (Array.isArray(ids)) return new Set(discoveryIds.filter((id) => ids.includes(id)));
  } catch {
    // An unreadable preference shouldn't prevent opening the gallery.
  }
  return new Set();
}
