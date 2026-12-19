import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { MIN_DAY, MAX_DAY } from './engine/calendar';
import type { MoonDay, MoonPhase } from './engine/moonPhase';
import type { OrbitalEngine } from './engine/orbitalEngine';
import { calendarParts, solarDate, DAYS_PER_UNIT } from './engine/solar';
import { MoonDisc, MoonPortrait } from './MoonPortrait';
import './moonCalendar.css';

const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const dateLabel = (day: number) => solarDate(day / DAYS_PER_UNIT);
const lit = (phase: MoonPhase) => (phase.illuminated * 100).toFixed(1) + '% lit';
export const phaseLabel = (phase: MoonPhase) => phase.name + ' · ' + lit(phase);

// The date form and calendar preview reference positions, even in an
// edited system. Only the explicit Go to date action changes the simulation.
function useMonth(engine: OrbitalEngine, day: number) {
  const first = day - calendarParts(day).day + 1;
  return useMemo(() => engine.moonMonth(first), [engine, first]);
}

type CalendarProps = { engine: OrbitalEngine; day: number };

export const MoonLink = memo(function MoonLink({
  engine, day, open, returning,
}: CalendarProps & { open: (day: number) => void; returning: boolean }) {
  const month = useMonth(engine, day);
  const phase = month[day - month[0].day];
  return (
    <button type="button" className="moon-link" autoFocus={returning} onClick={() => open(day)}>
      <MoonPortrait phase={phase} />
      <span>Moon phases<small>{phaseLabel(phase)}</small></span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
});

export function MoonCalendar({
  engine, day, back, jump, reference,
}: CalendarProps & {
  back: (day: number) => void;
  jump: (day: number) => void;
  reference: boolean;
}) {
  const [selected, select] = useState(day);
  const month = useMonth(engine, selected);
  const first = month[0].day;
  const current = month[selected - first];
  return (
    <>
      <div className="moon-preview" role="status" aria-atomic="true">
        <MoonPortrait phase={current} />
        <div>
          <time>{dateLabel(selected)} · 00:00 TDB</time>
          <strong>{current.name}</strong>
          <small>{lit(current)} · {Math.round(current.distanceKm).toLocaleString('en-US')} km</small>
        </div>
      </div>
      <MonthGrid month={month} selected={selected} select={select} />
      <p className="note">Viewed from Earth. Waxing moons are lit on the right. Eclipse shadows are omitted.</p>
      {!reference && <p className="note">Go to date restores the original system. Rewind returns to your edits.</p>}
      <div className="row">
        <button className="secondary" onClick={() => back(selected)}><ArrowLeft /> Date entry</button>
        <button className="primary" onClick={() => jump(selected)}><CalendarDays /> Go to date</button>
      </div>
    </>
  );
}

const MonthGrid = memo(function MonthGrid({
  month, selected, select,
}: {
  month: MoonDay[];
  selected: number;
  select: (day: number) => void;
}) {
  const first = month[0].day;
  const { year, month: monthNumber } = calendarParts(first);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const previous = first - 1;
  const next = first + month.length;
  const days = useRef<HTMLDivElement>(null);

  const focusDay = () => days.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
  useLayoutEffect(() => { focusDay(); }, []);

  const turn = (date: number) => {
    // Keep the day of month when possible, clamping the 29th–31st.
    const { year, month, day } = calendarParts(date);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    select(date - day + Math.min(selected - first + 1, last));
  };
  return (
    <>
      <div className="moon-nav">
        <button aria-label="Previous month" disabled={previous < MIN_DAY} onClick={() => turn(previous)}>
          <ChevronLeft />
        </button>
        <strong>{monthName.format(start)}</strong>
        <button aria-label="Next month" disabled={next > MAX_DAY} onClick={() => turn(next)}>
          <ChevronRight />
        </button>
      </div>
      <div
        role="group"
        aria-label="Moon phases by date"
        className="moon-days"
        ref={days}
        onKeyDown={(event) => {
          const keys: Record<string, number> = {
            ArrowUp: selected - 7, ArrowDown: selected + 7,
            ArrowLeft: selected - 1, ArrowRight: selected + 1,
            Home: first, End: next - 1,
          };
          if (!Object.hasOwn(keys, event.key)) return;
          event.preventDefault();
          const target = keys[event.key];
          if (target < MIN_DAY || target > MAX_DAY) return;
          select(target);
          requestAnimationFrame(focusDay);
        }}
      >
        {weekdays.map((name) => <span key={name} aria-hidden="true">{name}</span>)}
        {month.map((sample, index) => (
          <button
            key={sample.day}
            style={index === 0 ? { gridColumnStart: start.getUTCDay() + 1 } : undefined}
            aria-pressed={sample.day === selected}
            tabIndex={sample.day === selected ? 0 : -1}
            aria-label={dateLabel(sample.day) + ' · ' + phaseLabel(sample)}
            onClick={() => select(sample.day)}
          >
            <MoonDisc phase={sample} />
            {index + 1}
          </button>
        ))}
      </div>
    </>
  );
});
