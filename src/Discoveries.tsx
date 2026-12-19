import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { discoveries, type TourDestination } from './engine/tourCatalog';
import type { OrbitalEngine } from './engine/orbitalEngine';
import type { DiscoveryScene } from './engine/tourScene';
import { DestinationInfo } from './Screensaver';
import './discoveries.css';
import { Postcard } from './Postcard';

export function Discoveries({
  engine,
  close,
  explore,
}: {
  engine: OrbitalEngine;
  close: () => void;
  explore: (subject: TourDestination) => void;
}) {
  // Keep the current selection if midnight passes while someone is reading.
  const [stops] = useState(() => discoveries(new Date()));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [postcard, edit] = useState<DiscoveryScene>();
  const camera = useRef<HTMLButtonElement>(null);
  const back = () => {
    edit(undefined);
    requestAnimationFrame(() => camera.current?.focus({ preventScroll: true }));
  };
  const subject = stops[index];
  const dialog = useRef<HTMLDialogElement>(null);
  const scene = useRef<DiscoveryScene | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const step = (delta: number) => setIndex((i) => (i + delta + stops.length) % stops.length);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector<HTMLButtonElement>('.discovery-explore')?.focus({ preventScroll: true });
    scene.current = engine.startDiscovery();
    return () => {
      engine.endTour();
      el.close();
    };
  }, [engine]);

  useLayoutEffect(() => {
    scene.current!.paused = paused;
    scene.current!.editing = !!postcard;
    scene.current!.show(subject);
  }, [engine, subject, paused, postcard]);

  return (
    <dialog
      ref={dialog}
      className={postcard ? 'discoveries editing' : 'discoveries'}
      aria-label={postcard ? 'Make a postcard' : 'Discoveries'}
      onCancel={(event) => {
        if (postcard) {
          event.preventDefault();
          back();
        } else close();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (postcard || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          if (!e.repeat) step(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onPointerDown={(e) => {
        swipe.current = !postcard && e.isPrimary && e.button === 0 && !(e.target as Element).closest('button')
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
      {postcard ? (
        <Postcard subject={subject} scene={postcard} back={back} />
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
              ref={camera}
              className="icon discovery-camera"
              aria-label="Make a postcard"
              title="Make a postcard"
              onClick={() => {
                swipe.current = null;
                if (scene.current) edit(scene.current);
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
            <h1>{subject.title}</h1>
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
              <span>{index + 1} / {stops.length}</span>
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
