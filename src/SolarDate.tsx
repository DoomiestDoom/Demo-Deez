import { memo, useState, type ReactNode } from 'react';
import { CalendarDays, ChevronDown, Radio, Sun } from 'lucide-react';
import {
  START_DATE,
  atTime,
  dayOf,
  isoDay,
  solarClock,
  todayTDB,
  MAX_DAY,
  MIN_DAY,
  LAST_DAY,
  yearAt,
  validDay,
} from './engine/calendar';
import { solarDate, DAYS_PER_UNIT } from './engine/solar';
import { FUTURE_ANCHOR_END } from './engine/solarFuture';
import { Panel } from './controls';
import { MoonCalendar, MoonLink } from './MoonCalendar';
import { ApproachCalendar, ApproachLink } from './ApproachCalendar';
import type { OrbitalEngine } from './engine/orbitalEngine';

export function dateDescription(days: number) {
  const date = solarDate(days / DAYS_PER_UNIT);
  return days < 1e10 ? date + ' · ' + solarClock(days) + ' TDB' : date;
}

const options = Array.from({ length: 60 }, (_, i) => (
  <option key={i} value={i}>{String(i).padStart(2, '0')}</option>
));
const units = [
  { label: 'Hour', count: 24, seconds: 3600 },
  { label: 'Minute', count: 60, seconds: 60 },
  { label: 'Second', count: 60, seconds: 1 },
];

// Keep the draft independent of the running clock and the device time zone.
const TimePicker = memo(function TimePicker({
  seconds, set,
}: {
  seconds: number;
  set: (seconds: number) => void;
}) {
  return (
    <div className="date-time" role="group" aria-label="Time in TDB">
      <div className="date-dials">
        <span>Time (TDB)</span>
        {units.map((unit) => {
          const value = Math.floor(seconds / unit.seconds) % unit.count;
          return (
            <label key={unit.label}>
              <select
                aria-label={unit.label} value={value}
                onChange={(e) => set(seconds + (+e.target.value - value) * unit.seconds)}
              >
                {options.slice(0, unit.count)}
              </select>
              <ChevronDown aria-hidden="true" />
            </label>
          );
        })}
      </div>
      <input
        type="range" min={0} max={86399} step={1} value={seconds}
        aria-label="Time of day" aria-valuetext={solarClock(seconds / 86400) + ' TDB'}
        onChange={(e) => set(+e.target.value)}
      />
      <div className="date-ticks" aria-hidden="true">
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span>
      </div>
    </div>
  );
});

export function DateForm({
  days,
  draft,
  jump,
  children,
  notes,
}: {
  days: number;
  draft?: number;
  jump: (day: number, live?: boolean) => void;
  children: (day: number, yearOnly: boolean) => ReactNode;
  notes?: (day: number) => ReactNode;
}) {
  const [value, setValue] = useState(() => isoDay(Math.max(MIN_DAY, draft ?? days)));
  const [yearOnly, toggle] = useState(() => yearAt(draft ?? days) > 9999);
  const [seconds, setSeconds] = useState(() =>
    draft === undefined ? 0 : Math.round((draft - Math.floor(draft)) * 86400)
  );
  const year = value.split('-')[0];
  const day = yearOnly ? dayOf(year + '-01-01') : atTime(dayOf(value), seconds);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (validDay(day)) jump(day);
      }}
    >
      <div className="date-fields">
        <div className="date-mode">
          <label htmlFor="orbit-date">{yearOnly ? 'Year · 1 Jan 00:00 TDB' : 'Date'}</label>
          <button
            type="button"
            onClick={() => {
              if (yearOnly) setValue(validDay(day) && yearAt(day) <= 9999 ? value : isoDay(todayTDB()));
              else setValue((year || String(yearAt(days))) + '-01-01');
              toggle(!yearOnly);
            }}
          >
            {yearOnly ? 'Pick a date' : 'Enter year'}
          </button>
        </div>
        <div className="field">
          {yearOnly ? (
            <input
              key="year"
              id="orbit-date"
              name="year"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4,14}"
              maxLength={14}
              required
              value={year}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setValue(e.target.value.replace(/\D/g, '') + '-01-01')}
            />
          ) : (
            <input
              key="date"
              id="orbit-date"
              type="date"
              name="date"
              min={START_DATE}
              required
              defaultValue={value}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </div>
        {!yearOnly && <TimePicker seconds={seconds} set={setSeconds} />}
      </div>
      <div className="date-actions">
        {yearOnly && !validDay(day) && (
          <p className="note">Choose a year from 1850 to {yearAt(LAST_DAY).toLocaleString('en-US')}.</p>
        )}
        {children(day, yearOnly)}
        <div className="row">
          <button className="primary" type="submit" disabled={!validDay(day)}>
            <CalendarDays /> Go to date
          </button>
          <button type="button" className="secondary" onClick={() => jump(todayTDB(), true)}>
            <Radio /> Now
          </button>
        </div>
      </div>
      {notes?.(day)}
    </form>
  );
}

function dateNotes(day: number) {
  return (
    <>
      <p className="note">
        {day > FUTURE_ANCHOR_END
          ? 'The Sun changes size and loses mass. Planetary orbits widen. Planets are removed when the Sun reaches their closest approach. Tides could change Earth’s fate.'
          : day > MAX_DAY
            ? 'JPL + gravity · The Sun, eight planets and Moon interact between JPL reference dates. Other moons and small bodies use approximate orbits.'
            : 'JPL DE440s · The simulation follows the Sun, eight planets and Moon under mutual gravity. Times use barycentric dynamical time (TDB).'}
      </p>
      <p className="note">
        JPL data extend to {solarDate(FUTURE_ANCHOR_END / DAYS_PER_UNIT)}. Accuracy decreases with time.
        Later dates are illustrative.
      </p>
    </>
  );
}

export function SolarDate({
  evolve,
  watch,
  engine,
  days,
  reference,
  close,
}: {
  engine: OrbitalEngine;
  evolve: (day: number) => void;
  watch?: () => void;
  days: number;
  reference: boolean;
  close: () => void;
}) {
  type Preview = { mode: 'moon' | 'approaches'; day: number };
  const [preview, showPreview] = useState<Preview>();
  const [draft, setDraft] = useState<Preview>();
  const back = (day: number) => {
    setDraft({ mode: preview!.mode, day });
    showPreview(undefined);
  };
  const finish = () => {
    close();
    document.querySelector<HTMLButtonElement>('.hud:not([hidden]) button[aria-label="Simulation date"]')
      ?.focus({ preventScroll: true });
  };
  const jump = (day: number, live?: boolean) => {
    engine.goToDay(day, live);
    finish();
  };
  if (preview?.mode === 'approaches') {
    return (
      <Panel key="approaches" close={close} side="calendar approaches" title="Closest approaches">
        <ApproachCalendar
          engine={engine}
          day={preview.day}
          reference={reference}
          back={() => back(preview.day)}
          close={finish}
        />
      </Panel>
    );
  }
  if (preview?.mode === 'moon') {
    return (
      <Panel key="moon" close={close} side="calendar moon-calendar" title="Moon phases">
        <MoonCalendar
          engine={engine}
          day={preview.day}
          reference={reference}
          jump={jump}
          back={back}
        />
      </Panel>
    );
  }
  return (
    <Panel close={close} side="calendar date-entry" title="Simulation date">
      <DateForm days={days} draft={draft?.day} jump={jump} notes={dateNotes}>
        {(day, yearOnly) => (
          <>
            {!yearOnly && day >= MIN_DAY && day <= MAX_DAY && (
              <>
                <MoonLink
                  engine={engine}
                  day={day}
                  open={(day) => showPreview({ mode: 'moon', day })}
                  returning={draft?.mode === 'moon' && day === draft.day}
                />
                <ApproachLink
                  day={day}
                  open={() => showPreview({ mode: 'approaches', day })}
                  returning={draft?.mode === 'approaches' && day === draft.day}
                />
              </>
            )}
            {reference && day > FUTURE_ANCHOR_END && validDay(day) && (
              <button type="button" className="secondary" onClick={() => evolve(day)}>
                Preview stellar evolution
              </button>
            )}
            {!reference && (
              <p className="note">
                Choosing a date restores the original system. Rewind returns to your edits.
              </p>
            )}
          </>
        )}
      </DateForm>
      {reference && watch && (
        <button type="button" className="secondary solar-watch" onClick={watch}>
          <Sun /> Watch Sun evolve
        </button>
      )}
      <p className="note">Go to date pauses. Now plays in real time.</p>
    </Panel>
  );
}
