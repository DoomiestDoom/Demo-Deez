import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Sparkles } from 'lucide-react';
import { favoriteIds, galleryFilters, galleryStops, previewPosition, type GalleryFilter } from './engine/discoveryGallery';
import { readPreference, writePreference } from './engine/preferences';
import type { TourDestination } from './engine/tourCatalog';
import './discoveryGallery.css';

// The app retains this selection between visits even if storage is blocked.
export function useFavoriteFlybys() {
  const [ids, setIds] = useState(() => favoriteIds(readPreference('favoriteFlybys')));
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'orbitona.favoriteFlybys' || event.key === null) setIds(favoriteIds(event.newValue));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const toggle = (id: string) => {
    const next = new Set(ids);
    if (!next.delete(id)) next.add(id);
    setIds(next);
    writePreference('favoriteFlybys', JSON.stringify([...next]));
  };
  return { ids, toggle };
}

export type Favorites = ReturnType<typeof useFavoriteFlybys>;

export function FavoriteButton({ stop, favorites, beforeToggle, tabIndex }: {
  stop: TourDestination;
  favorites: Favorites;
  beforeToggle?: () => void;
  tabIndex?: number;
}) {
  const saved = favorites.ids.has(stop.id);
  return (
    <button
      className="icon flyby-heart"
      aria-label={'Favorite ' + stop.title}
      aria-pressed={saved}
      title={saved ? 'Remove from favorites' : 'Add to favorites'}
      tabIndex={tabIndex}
      onClick={() => {
        beforeToggle?.();
        favorites.toggle(stop.id);
      }}
    >
      <Heart aria-hidden="true" />
    </button>
  );
}

export function DiscoveryGallery({ stops, current, favorites, filter, setFilter, visit, back }: {
  stops: TourDestination[];
  current: TourDestination;
  favorites: Favorites;
  filter: GalleryFilter;
  setFilter: (filter: GalleryFilter) => void;
  visit: (index: number) => void;
  back: () => void;
}) {
  const [active, setActive] = useState(current);
  const grid = useRef<HTMLDivElement>(null);
  const removed = useRef<number | null>(null);
  const showAll = useRef<HTMLButtonElement>(null);
  const focusCurrent = useRef(true);
  const visible = galleryStops(stops, filter, favorites.ids);
  const selected = visible.includes(active) ? active : visible[0];

  useLayoutEffect(() => {
    if (focusCurrent.current) {
      grid.current?.querySelector<HTMLButtonElement>('[aria-current=true]')?.focus();
      focusCurrent.current = false;
    }
  }, [filter]);
  useLayoutEffect(() => {
    if (removed.current === null) return;
    const buttons = grid.current!.querySelectorAll<HTMLButtonElement>('.flyby-heart');
    const next = buttons[Math.min(removed.current, buttons.length - 1)] ?? showAll.current;
    removed.current = null;
    next?.focus({ preventScroll: true });
  }, [favorites.ids]);

  return (
    <div className="flyby-gallery">
      <div className="gallery-heading">
        <button className="icon" aria-label="Back to flyby" title="Back to flyby" onClick={back}>
          <ArrowLeft />
        </button>
        <h1>Flyby gallery</h1>
        <span role="status">{visible.length} {visible.length === 1 ? 'flyby' : 'flybys'}</span>
        <div className="segments" role="group" aria-label="Filter flybys">
          {galleryFilters.map((item) => (
            <button
              key={item}
              aria-pressed={item === filter}
              onClick={() => {
                setFilter(item);
                setActive(current);
                grid.current!.scrollTop = 0;
              }}
            >
              {item === 'Favorites' && <Heart aria-hidden="true" />}{item}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={grid}
        className="gallery-grid"
        role="group"
        aria-label="Flybys"
        aria-description="Use arrow keys to move between flybys. Tab to reach the favorite button."
        onKeyDown={(e) => {
          const columns = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length;
          const i = visible.indexOf(selected);
          const moves: Record<string, number> = {
            ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - columns, ArrowDown: i + columns,
            Home: 0, End: visible.length - 1,
          };
          if (!Object.hasOwn(moves, e.key)) return;
          e.preventDefault();
          const selector = (e.target as Element).closest('.flyby-heart') ? '.flyby-heart' : '.flyby-open';
          e.currentTarget.querySelectorAll<HTMLButtonElement>(selector)[moves[e.key]]?.focus();
        }}
      >
        {visible.map((stop, i) => {
          const tabIndex = selected === stop ? 0 : -1;
          const today = stop === stops[0];
          return (
            <div key={stop.id} className="flyby-tile" onFocus={() => setActive(stop)}>
              <button
                className="flyby-open"
                tabIndex={tabIndex}
                aria-current={current === stop || undefined}
                aria-label={'View ' + stop.title + ' flyby'}
                aria-describedby={'flyby-kind-' + i}
                onClick={() => visit(stops.indexOf(stop))}
              >
                <span className="flyby-art" style={{ backgroundPosition: previewPosition(stop.id) }} />
                <strong>{stop.title}</strong>
                <small id={'flyby-kind-' + i}>
                  {stop.parentName ? 'Moon of ' + stop.parentName : stop.category}
                  {today && <span><Sparkles aria-hidden="true" />Today</span>}
                </small>
              </button>
              <FavoriteButton
                stop={stop} favorites={favorites} tabIndex={tabIndex}
                beforeToggle={() => { if (filter === 'Favorites') removed.current = i; }}
              />
            </div>
          );
        })}
        {!visible.length && (
          <div className="gallery-empty">
            <Heart aria-hidden="true" />
            <h2>No favorites yet</h2>
            <p>Tap the heart on a flyby to keep it here on this device.</p>
            <button className="secondary" ref={showAll} onClick={() => {
              focusCurrent.current = true;
              setActive(current);
              setFilter('All');
            }}>Show all flybys</button>
          </div>
        )}
      </div>
    </div>
  );
}
