import { useLayoutEffect, useRef, useState } from 'react';
import { Eclipse, Globe, Moon, Orbit, Sun, Waypoints } from 'lucide-react';
import type { OrbitalEngine } from './engine/orbitalEngine';
import type { TourDestination } from './engine/tourCatalog';
import './screensaver.css';

const distance = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });

function Caption({ subject: d }: { subject: TourDestination }) {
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
  const accent =
    d.kind === 'star' || d.solarIndex === 6
      ? '#ffcf93'
      : d.kind === 'moon'
        ? '#dbdaef'
        : d.kind === 'belt'
          ? '#ecd0af'
          : '#93deff';
  return (
    <section className="tour-caption" aria-label="Current destination">
      <div className="tour-category" style={{ color: accent }}>
        <Icon aria-hidden="true" />
        <span>
          {[d.category, location, impression ? 'Artist’s impression' : ''].filter(Boolean).join('  ·  ')}
        </span>
      </div>
      <h1 className={d.title.length > 18 ? 'tour-long' : ''}>{d.title}</h1>
      <div className="tour-fact">{d.fact}</div>
    </section>
  );
}

export function Screensaver({ engine, details }: { engine: OrbitalEngine; details: boolean }) {
  const [subject, caption] = useState<TourDestination>();
  const mask = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    engine.startTour({
      caption,
      frame(fade, opacity, point) {
        mask.current!.style.opacity = String(fade);
        if (info.current) info.current.style.opacity = String(opacity);
        if (marker.current && point) {
          const mark = marker.current;
          mark.style.left = (point.x + 1) * 50 + '%';
          mark.style.top = (1 - point.y) * 50 + '%';
          mark.hidden = point.y > 0.36 || point.x > 0.73 || point.x < -0.88 || point.y < -0.33;
        }
      },
    });
    return () => engine.endTour();
  }, [engine]);
  return (
    <div className="screensaver" role="region" aria-label="Screensaver. Tap or press a key to return.">
      {details && (
        <div className="tour-info" ref={info}>
          {subject && <Caption subject={subject} />}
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
