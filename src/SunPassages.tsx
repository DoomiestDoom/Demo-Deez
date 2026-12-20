import { useEffect, useMemo, useState, type Ref } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { MIN_DAY, yearAt } from './engine/calendar';
import { DAYS_PER_UNIT, KM_PER_UNIT, solarDate } from './engine/solar';
import { nextCrossing, passageIndex, sunPassages, type SunPassage } from './engine/solarCenter';
import { SOLAR_DATA } from './engine/solarData';
import { sunState } from './engine/sunEphemeris';

const count = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const date = (day: number) => solarDate(day / DAYS_PER_UNIT);
const years = ({ start, end }: SunPassage) => yearAt(start) + '–' + yearAt(end);
const offset = (day: number) => sunState(day)!.pos.length() * KM_PER_UNIT;
const depth = (km: number) => 100 * (1 - km / SOLAR_DATA[0].radiusKm);

// Time runs left to right. The vertical scale always spans one solar
// radius. Include the precise minimum even when it falls between samples.
function profile({ start, closest, end }: SunPassage) {
  const x = (day: number) => 100 * (day - start) / (end - start);
  const samples = Array.from({ length: 121 }, (_, i) => start + (end - start) * i / 120);
  samples.push(closest);
  const points = samples.sort((a, b) => a - b).map((day) =>
    x(day).toFixed(3) + ',' + depth(offset(day)).toFixed(3)
  );
  return { points: points.join(' '), x, minimum: offset(closest) };
}

export function SunPassages({ day, offsetKm, paused, jump, ref }: {
  day: number;
  offsetKm: number;
  paused: boolean;
  jump: (day: number) => void;
  ref: Ref<HTMLElement>;
}) {
  const list = sunPassages();
  const [preview, browse] = useState<number>();
  const current = passageIndex(day);
  const index = preview ?? current;
  // Follow playback again once the engine reaches the selected passage.
  // Until then, keep the preview in place across the async clock update.
  useEffect(() => {
    if (preview === current) browse(undefined);
  }, [preview, current]);
  const selected = list[index];
  const { start, closest, end } = selected;
  const { points, x, minimum } = useMemo(() => profile(selected), [selected]);
  const partial = start === MIN_DAY;
  const crossing = nextCrossing(day);
  const visit = (instant: number) => {
    if (paused && Math.abs(day - instant) < 1e-9) return;
    browse(passageIndex(instant));
    jump(instant);
  };
  const stop = (label: string, instant: number) => (
    <button
      aria-current={Math.abs(day - instant) < 1e-9 ? 'date' : undefined}
      onClick={() => visit(instant)}
    >
      {label}
      <time>{date(instant)}</time>
    </button>
  );

  return (
    <>
      <button
        className={crossing === undefined ? 'last-crossing' : 'choice crossing'}
        aria-disabled={crossing === undefined}
        onClick={() => { if (crossing !== undefined) visit(crossing); }}
      >
        {crossing === undefined ? 'No later crossing through 2149' : (
          <>
            Next crossing <span className="catalog-stat">{date(crossing)}</span>
            <ChevronRight />
          </>
        )}
      </button>
      <section ref={ref} className="sun-passages" aria-label="Inside the Sun">
        <div className="passage-picker">
          <h3>Inside the Sun</h3>
          <button
            aria-label="Previous passage" aria-disabled={index === 0}
            onClick={() => { if (index > 0) browse(index - 1); }}
          >
            <ChevronLeft />
          </button>
          <label>
            {years(selected)} <ChevronDown aria-hidden="true" />
            <select
              aria-label="Passage inside the Sun"
              value={index}
              onChange={(event) => browse(Number(event.target.value))}
              onKeyDown={(event) => { if (event.key !== 'Escape') event.stopPropagation(); }}
            >
              {list.map((item, i) => (
                <option key={item.start} value={i}>
                  {years(item)} · {count.format(item.end - item.start)} days{item.start === MIN_DAY && ' shown'}
                </option>
              ))}
            </select>
          </label>
          <button
            aria-label="Next passage" aria-disabled={index === list.length - 1}
            onClick={() => { if (index < list.length - 1) browse(index + 1); }}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="passage-plot" aria-hidden="true">
          <div><span>Surface</span><span>Center</span></div>
          <div className="passage-curve">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={points} vectorEffect="non-scaling-stroke" />
            </svg>
            <i style={{ left: x(closest) + '%', top: depth(minimum) + '%' }} />
            {day >= start - 1e-9 && day <= end + 1e-9 && (
              <i className="passage-now" style={{ left: x(day) + '%', top: depth(offsetKm) + '%' }} />
            )}
          </div>
        </div>
        <div className="passage-summary" role="status" aria-atomic="true">
          <span className="passage-years">{years(selected)}</span>
          <span>{count.format(end - start)} days{partial && ' shown'}</span>
          <span>Closest to center <b>{count.format(minimum)} km</b></span>
        </div>
        <div className="passage-jumps" role="group" aria-label="Pause at a passage date">
          {stop(partial ? 'Data start' : 'Entry', start)}
          {stop('Closest', closest)}
          {stop('Exit', end)}
        </div>
      </section>
      {partial && <p className="note">The barycenter was already inside the Sun when the record began in 1850.</p>}
    </>
  );
}
