import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, ChevronLeft, ChevronRight, LayoutGrid, Pause, Play, Sparkles, X } from 'lucide-react';
import { discoveries, type TourDestination } from './engine/tourCatalog';
import { galleryStops, type GalleryFilter } from './engine/discoveryGallery';
import type { OrbitalEngine } from './engine/orbitalEngine';
import type { DiscoveryScene } from './engine/tourScene';
import { DestinationInfo } from './Screensaver';
import './discoveries.css';
import { Postcard } from './Postcard';
import { DiscoveryGallery, FavoriteButton, type Favorites } from './DiscoveryGallery';

export function Discoveries({
  engine,
  favorites,
  close,
  explore,
}: {
  engine: OrbitalEngine;
  favorites: Favorites;
  close: () => void;
  explore: (subject: TourDestination) => void;
}) {
  // Keep the current selection if midnight passes while someone is reading.
  const [stops] = useState(() => discoveries(new Date()));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [view, setView] = useState<'flyby' | 'gallery' | 'postcard'>('flyby');
  const [filter, setFilter] = useState<GalleryFilter>('All');
  const returnTo = useRef('.discovery-explore');
  const back = () => {
    returnTo.current = view === 'postcard' ? '.discovery-camera' : '.gallery-trigger';
    setView('flyby');
  };
  const subject = stops[index];
  const dialog = useRef<HTMLDialogElement>(null);
  const scene = useRef<DiscoveryScene | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const step = (delta: number) => setIndex((i) => (i + delta + stops.length) % stops.length);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    scene.current = engine.startDiscovery();
    return () => {
      engine.endTour();
      el.close();
    };
  }, [engine]);

  useLayoutEffect(() => {
    if (view === 'flyby') {
      dialog.current?.querySelector<HTMLButtonElement>(returnTo.current)?.focus({ preventScroll: true });
    }
  }, [view]);

  useLayoutEffect(() => {
    scene.current!.paused = paused;
    scene.current!.covered = view !== 'flyby';
    scene.current!.show(subject);
  }, [engine, subject, paused, view]);

  return (
    <dialog
      ref={dialog}
      className={'discoveries ' + (view === 'postcard' ? 'editing' : view)}
      aria-label={view === 'postcard' ? 'Make a postcard' : view === 'gallery' ? 'Flyby gallery' : 'Discoveries'}
      onCancel={(event) => {
        if (view !== 'flyby') {
          event.preventDefault();
          back();
        } else close();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (view !== 'flyby' || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          if (!e.repeat) step(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onPointerDown={(e) => {
        swipe.current = view === 'flyby' && e.isPrimary && e.button === 0 && !(e.target as Element).closest('button')
          ? { x: e.clientX, y: e.clientY }
          : null;
        if (swipe.current) e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerCancel={() => (swipe.current = null)}
      onPointerUp={(e) => {
        if (!swipe.current) return;
        const dx = e.clientX - swipe.current.x;
        const dy = e.clientY - swipe.current.y;
        swipe.current = null;
        if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
      }}
    >
      {view === 'postcard' ? (
        <Postcard subject={subject} scene={scene.current!} back={back} />
      ) : view === 'gallery' ? (
        <DiscoveryGallery
          stops={stops}
          current={subject}
          favorites={favorites}
          filter={filter}
          setFilter={setFilter}
          back={back}
          visit={(next) => {
            setIndex(next);
            returnTo.current = '.discovery-explore';
            setView('flyby');
          }}
        />
      ) : (
        <>
          <div className="discovery-bar">
            <button
              className="discovery-today"
              aria-disabled={index === 0}
              onClick={() => setIndex(0)}
            >
              <Sparkles />
              {index === 0 ? 'Today’s discovery' : 'Back to today'}
            </button>
            <button
              className="icon discovery-camera"
              aria-label="Make a postcard"
              title="Make a postcard"
              onClick={() => {
                swipe.current = null;
                setView('postcard');
              }}
            >
              <Camera /><span>Postcard</span>
            </button>
            <button
              className="icon"
              aria-label={paused ? 'Play flyby' : 'Pause flyby'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button className="icon" aria-label="Close discoveries" onClick={close}>
              <X />
            </button>
          </div>
          <div className="discovery-copy" aria-live="polite" aria-atomic="true">
            <DestinationInfo subject={subject} />
            <div className="discovery-title">
              <h1>{subject.title}</h1>
              <FavoriteButton stop={subject} favorites={favorites} />
            </div>
            <div className="tour-fact">{subject.fact}</div>
          </div>
          <div className="discovery-actions">
            <button className="discovery-explore" aria-label={'Explore ' + subject.title} onClick={() => explore(subject)}>
              Explore <ArrowRight />
            </button>
            <nav aria-label="Browse discoveries">
              <button className="icon" aria-label="Previous discovery" onClick={() => step(-1)}>
                <ChevronLeft />
              </button>
              <button
                className="gallery-trigger"
                aria-label="Flyby gallery"
                aria-description={'Flyby ' + (index + 1) + ' of ' + stops.length}
                onClick={() => {
                  swipe.current = null;
                  if (!galleryStops(stops, filter, favorites.ids).includes(subject)) setFilter('All');
                  setView('gallery');
                }}
              >
                <b><LayoutGrid aria-hidden="true" />Gallery</b>
                <span>{index + 1} / {stops.length}</span>
              </button>
              <button className="icon" aria-label="Next discovery" onClick={() => step(1)}>
                <ChevronRight />
              </button>
            </nav>
          </div>
        </>
      )}
    </dialog>
  );
}
