import { getTourCatalog, tourDestination, type TourDestination } from './tourCatalog.ts';
import { TourQueue } from './tourQueue.ts';
import type { PreferenceStore, TourProgressKey } from './preferences.ts';

export const tourLabels = {
  all: 'Full catalog',
  discoveries: 'Discoveries',
  favorites: 'Favorites',
  solar: 'Solar System',
  major: 'Sun, planets & Moon',
  moons: 'Moons',
  belts: 'Belts & TNOs',
  stars: 'Stars',
  exoplanets: 'Exoplanets',
};
export type TourCollection = keyof typeof tourLabels;

export function tourCollection(value: unknown, favorites: ReadonlySet<string>): TourCollection {
  if (typeof value !== 'string' || !Object.hasOwn(tourLabels, value)) return 'all';
  if (value === 'favorites') {
    for (const id of favorites) if (tourDestination(id)) return 'favorites';
    return 'all';
  }
  return value as TourCollection;
}

// Keep the original highlights and all saved shuffles in catalog order,
// independent of the daily rotation in the gallery.
function groups() {
  const all = getTourCatalog();
  const solar = all.filter((d) => d.system === 'Solar System');
  return {
    all,
    discoveries: all.filter((d) => d.featured),
    solar,
    major: solar.filter((d) => d.solarIndex !== undefined),
    moons: solar.filter((d) => d.kind === 'moon'),
    belts: solar.filter((d) => d.kind === 'belt'),
    stars: all.filter((d) => d.kind === 'star'),
    exoplanets: all.filter((d) => d.planet),
  };
}

let catalog: ReturnType<typeof groups> | undefined;
export function tourCollections(favorites: ReadonlySet<string>) {
  catalog ??= groups();
  return { ...catalog, favorites: favorites.size ? catalog.all.filter((d) => favorites.has(d.id)) : [] };
}

// Retain each shuffle and its back history even when storage is blocked.
export class TourQueues {
  private queues = new Map<TourCollection, TourQueue>();
  private storage?: PreferenceStore | null;

  constructor(storage?: PreferenceStore | null) {
    this.storage = storage;
  }

  get(requested: TourCollection, favorites: ReadonlySet<string>) {
    const groups = tourCollections(favorites);
    const collection = groups[requested].length ? requested : 'all';
    const stops = groups[collection];
    const saved = this.queues.get(collection);
    if (saved && (saved.subjects === stops || sameStops(saved.subjects, stops))) return saved;
    const key: TourProgressKey = collection === 'all' ? 'tour.v1' : `tour.v1.${collection}`;
    const queue = new TourQueue(stops, this.storage, Math.random, key);
    this.queues.set(collection, queue);
    return queue;
  }
}

function sameStops(a: readonly TourDestination[], b: readonly TourDestination[]) {
  return a.length === b.length && a.every((stop, i) => stop === b[i]);
}
