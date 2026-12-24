import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, ChartSpline, ChevronLeft, ChevronRight } from 'lucide-react';
import { Panel } from './controls';
import { DistancePlot } from './DistancePlot';
import { MIN_DAY, MAX_DAY, solarClock } from './engine/calendar';
import {
  formatMoonIllumination, moonArcminutes, moonDistances, moonEvents, type MoonDay, type MoonPhase,
} from './engine/moonPhase';
import type { OrbitalEngine } from './engine/orbitalEngine';
import type { PlanetPaths } from './engine/planetPaths';
import { calendarParts, solarDate, wholeDay, DAYS_PER_UNIT } from './engine/solar';
import { MoonDisc, MoonPortrait } from './MoonPortrait';
import './moonCalendar.css';

const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const dateLabel = (day: number) => solarDate(day / DAYS_PER_UNIT);
const eventTime = (day: number) => solarClock(day).slice(0, 5);
const distanceLabel = (km: number) => Math.round(km).toLocaleString('en-US') + ' km';
const diameter = (km: number) => moonArcminutes(km).toFixed(2);
export const phaseLabel = (phase: MoonPhase) => phase.name + ' · ' + formatMoonIllumination(phase.illuminated);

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
  const phase = useMemo(() => engine.previewMoon(day), [engine, day]);
  return (
    <button type="button" className="moon-link" autoFocus={returning} onClick={() => open(day)}>
      <MoonPortrait phase={phase} />
      <span>Moon phases<small aria-live="polite">{phaseLabel(phase)}</small></span>
      <ChevronRight aria-hidden="true" />
    </button>
  );
});

export function MoonCalendar({
  engine, day, back, jump, reference, close,
}: CalendarProps & {
  back: (day: number) => void;
  jump: (day: number) => void;
  reference: boolean;
  close: () => void;
}) {
  const [distance, showDistance] = useState(false);
  // Keep the event distinct from its date, even when it rounds to midnight.
  const [choice, select] = useState<number | MoonDay>(day);
  const selected = wholeDay(typeof choice === 'number' ? choice : choice.day);
  const month = useMonth(engine, selected);
  const first = month[0].day;
  const current = useMemo(() => {
    if (typeof choice !== 'number') return choice;
    return choice === selected ? month[selected - first] : engine.previewMoon(choice);
  }, [choice, selected, month, first, engine]);
  const [paths] = useState(() => engine.previewPaths());
  const events = useMemo(() => moonEvents(paths, first), [paths, first]);
  const time = typeof choice === 'number' && choice !== selected ? solarClock(choice) : eventTime(current.day);
  return (
    <Panel
      close={close} side="calendar moon-calendar" title="Moon phases"
      action={
        <button className="moon-distance-toggle" aria-pressed={distance} onClick={() => showDistance(!distance)}>
          <ChartSpline aria-hidden="true" /> Distance
        </button>
      }
    >
      <div className="moon-preview" role="status" aria-atomic="true">
        <ScaledMoon phase={current} scaled={distance} />
        <div>
          <time>{dateLabel(selected)} · <span>{time} TDB</span></time>
          <strong>{current.name}</strong>
          <small>{formatMoonIllumination(current.illuminated)} · {distanceLabel(current.distanceKm)}</small>
        </div>
      </div>
      <MonthGrid
        month={month} selected={selected} select={select}
        events={events} activeEvent={typeof choice === 'number' ? undefined : choice.day}
        atMidnight={choice === selected} distance={distance}
      />
      {distance && (
        <MoonDistance
          engine={engine} paths={paths} first={first} days={month.length} current={current} select={select}
        />
      )}
      <p className="note">
        {distance
          ? 'Perigee is a close pass. Apogee is a distant pass. Width is in arcminutes (′) from Earth’s center. Times are estimates in TDB.'
          : 'Phase times are estimates in TDB. Choose a day for midnight. Waxing moons are lit on the right. Eclipse shadows are omitted.'}
      </p>
      {!reference && <p className="note">Go to date restores the original system. Rewind returns to your edits.</p>}
      <div className="row">
        <button className="secondary" onClick={() => back(current.day)}><ArrowLeft /> Date entry</button>
        <button className="primary" onClick={() => jump(current.day)}><CalendarDays /> Go to date</button>
      </div>
    </Panel>
  );
}

// A fixed 34 arcminute frame lets the same Moon grow and shrink across months.
function ScaledMoon({ phase, scaled = true }: { phase: MoonPhase; scaled?: boolean }) {
  const scale = scaled ? moonArcminutes(phase.distanceKm) / 34 : undefined;
  return (
    <span className="moon-frame" style={{ scale }}>
      <MoonPortrait phase={phase} />
    </span>
  );
}

const plotY = (km: number) => 8 + 80 * (410000 - km) / 60000;

function MoonDistance({
  engine, paths, first, days, current, select,
}: {
  engine: OrbitalEngine;
  paths: PlanetPaths;
  first: number;
  days: number;
  current: MoonDay;
  select: (choice: number | MoonDay) => void;
}) {
  const last = days * 86400 - 1;
  const seconds = Math.round((current.day - first) * 86400);
  const { line, passes } = useMemo(() => {
    const { samples, events } = moonDistances(paths, first, days);
    const line = samples.map(({ day, km }) =>
      (300 * (day - first) * 86400 / last).toFixed(2) + ',' + plotY(km).toFixed(2)
    ).join(' ');
    // Use the same positions as Go to date, even where interpolation
    // on the plotted track would round to a different whole kilometer.
    const passes = events.map(({ day, kind }) => ({ kind, ...engine.previewMoon(day) }));
    return { line, passes };
  }, [engine, paths, first, days, last]);
  const seek = (value: number) => select(first + Math.max(0, Math.min(last, value)) / 86400);
  const label = dateLabel(current.day) + ' · ' + solarClock(current.day) + ' TDB · ' + distanceLabel(current.distanceKm);
  return (
    <div className="moon-distance">
      <DistancePlot
        line={line} x={300 * seconds / last} y={plotY(current.distanceKm)} high="410k km" low="350k km"
        start={dateLabel(first).slice(0, 6)} middle={diameter(current.distanceKm) + '′ wide'}
        end={dateLabel(first + days - 1).slice(0, 6)}
      >
        <input
          type="range" min={0} max={last} step={1} value={seconds}
          aria-label="Moon distance through the month"
          aria-valuetext={label + ' · ' + diameter(current.distanceKm) + ' arcminutes wide · ' + phaseLabel(current)}
          onChange={(e) => seek(+e.target.value)}
          onKeyDown={(e) => {
            const steps: Record<string, number> = {
              ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -24, PageUp: 24,
            };
            if (!Object.hasOwn(steps, e.key)) return;
            e.preventDefault();
            seek(seconds + steps[e.key] * 3600);
          }}
        />
      </DistancePlot>
      <small className="moon-scrub-tip">Drag to explore · ← → step one hour</small>
      <div className="moon-passes" role="group" aria-label="Estimated lunar perigees and apogees in TDB">
        {passes.map((pass) => (
          <button
            key={pass.day} aria-pressed={seconds === Math.round((pass.day - first) * 86400)}
            aria-label={pass.kind + ' · ' + dateLabel(pass.day) + ' · ' + eventTime(pass.day) + ' TDB · ' +
              distanceLabel(pass.distanceKm) + ' · ' + diameter(pass.distanceKm) + ' arcminutes wide'}
            onClick={() => select(pass)}
          >
            <ScaledMoon phase={pass} />
            <strong>{pass.kind}</strong>
            <time>{dateLabel(pass.day).slice(0, 6)}</time>
            <span>{distanceLabel(pass.distanceKm)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const MonthGrid = memo(function MonthGrid({
  month, selected, select, events, activeEvent, atMidnight, distance,
}: {
  month: MoonDay[];
  selected: number;
  select: (choice: number | MoonDay) => void;
  events: MoonDay[];
  activeEvent?: number;
  atMidnight: boolean;
  distance: boolean;
}) {
  const first = month[0].day;
  const { year, month: monthNumber } = calendarParts(first);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const previous = first - 1;
  const next = first + month.length;
  const days = useRef<HTMLDivElement>(null);

  const focusDay = () => days.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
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
      <div className="moon-events" role="group" aria-label="Estimated phase times in TDB">
        {events.map((event) => {
          const label = event.name + ' · ' + dateLabel(event.day) + ' · ' + eventTime(event.day) + ' TDB';
          return (
            <button
              key={event.day}
              aria-label={label}
              aria-pressed={activeEvent === event.day}
              onClick={() => select(event)}
            >
              <span><MoonDisc phase={event} />{calendarParts(event.day).day}</span>
              {event.name.replace(' Moon', '').replace('quarter', 'qtr')}
              <time>{eventTime(event.day)}</time>
            </button>
          );
        })}
      </div>
      <div
        hidden={distance}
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
            aria-pressed={atMidnight && sample.day === selected}
            aria-current={!atMidnight && sample.day === selected ? 'date' : undefined}
            tabIndex={sample.day === selected ? 0 : -1}
            aria-label={dateLabel(sample.day) + ' · 00:00 TDB · ' + phaseLabel(sample)}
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
