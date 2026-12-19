import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, Eclipse, Globe, Moon, Orbit, Sun, Waypoints } from 'lucide-react';
import type { OrbitalEngine } from './engine/orbitalEngine';
import type { TourDestination } from './engine/tourCatalog';
import './screensaver.css';

const distance = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });

type Explore = (subject: TourDestination) => void;

export function DestinationInfo({ subject: d }: { subject: TourDestination }) {
  const local = d.system === 'Solar System';
  const Icon = d.multiple
    ? Eclipse
    : d.kind === 'star'
      ? Sun
      : d.kind === 'moon'
        ? Moon
        : d.solarIndex === 3
          ? Globe
          : d.kind === 'belt'
            ? Waypoints
            : Orbit;
  const location = local
    ? 'Solar System'
    : d.distanceLy
      ? distance.format(d.distanceLy) + ' light-years'
      : undefined;
  const impression = !local || (d.solarIndex === undefined && d.title !== 'Pluto' && d.title !== 'Charon');
  return (
    <div className="tour-category" style={{ color: accent(d) }}>
      <Icon aria-hidden="true" />
      <span>
        {[d.category, location, impression ? 'Artist’s impression' : ''].filter(Boolean).join('  ·  ')}
      </span>
    </div>
  );
}

function accent(d: TourDestination) {
  return (
    d.kind === 'star' || d.solarIndex === 6
      ? '#ffcf93'
      : d.kind === 'moon'
        ? '#dbdaef'
        : d.kind === 'belt'
          ? '#ecd0af'
          : '#93deff'
  );
}

function Caption({ subject: d, explore }: { subject: TourDestination; explore: Explore }) {
  return (
    <section className="tour-caption" aria-label="Current destination">
      <DestinationInfo subject={d} />
      <h1 className={d.title.length > 18 ? 'tour-long' : ''}>
        <button
          key={d.id}
          className="tour-explore"
          aria-label={'Explore ' + d.title}
          onClick={() => explore(d)}
        >
          <span>{d.title}</span>
          <ChevronRight aria-hidden="true" style={{ color: accent(d) }} />
        </button>
      </h1>
      <div className="tour-fact">{d.fact}</div>
    </section>
  );
}

export function Screensaver({
  engine,
  details,
  explore,
  pressed,
}: {
  engine: OrbitalEngine;
  details: boolean;
  explore: Explore;
  pressed: () => boolean;
}) {
  const [subject, caption] = useState<TourDestination>();
  const mask = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const hideCursor = useRef(0);
  useLayoutEffect(() => {
    engine.startTour({
      caption,
      pressed,
      frame(fade, opacity, point) {
        mask.current!.style.opacity = String(fade);
        if (info.current) {
          info.current.style.opacity = String(opacity);
          info.current.inert = opacity < 0.1 || fade > 0.9;
        }
        if (marker.current && point) {
          const mark = marker.current;
          mark.style.left = (point.x + 1) * 50 + '%';
          mark.style.top = (1 - point.y) * 50 + '%';
          mark.hidden = point.y > 0.36 || point.x > 0.73 || point.x < -0.88 || point.y < -0.33;
        }
      },
    });
    return () => {
      clearTimeout(hideCursor.current);
      engine.endTour();
    };
  }, [engine, pressed]);
  return (
    <div
      className="screensaver"
      role="region"
      aria-label="Screensaver. Use left and right arrow keys to change objects. Press Escape to return."
    >
      {details && (
        <div
          className="tour-info"
          ref={info}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return;
            event.currentTarget.classList.add('tour-pointing');
            clearTimeout(hideCursor.current);
            hideCursor.current = window.setTimeout(
              () => info.current?.classList.remove('tour-pointing'),
              2500,
            );
          }}
        >
          {subject && <Caption subject={subject} explore={explore} />}
          {subject?.solarIndex === 6 && (
            <div className="tour-mark" ref={marker} hidden>
              <i />
              <span>Cassini Division</span>
            </div>
          )}
        </div>
      )}
      <div className="tour-fade" ref={mask} />
    </div>
  );
}
