import { useState, type ReactNode } from 'react';
import { CalendarDays, Radio, Sun } from 'lucide-react';
import {
  START_DATE,
  dayOf,
  isoDay,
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

export function DateForm({
  days,
  jump,
  children,
}: {
  days: number;
  jump: (day: number, live?: boolean) => void;
  children: (day: number, yearOnly: boolean) => ReactNode;
}) {
  const [value, setValue] = useState(() => isoDay(Math.max(MIN_DAY, days)));
  const [yearOnly, toggle] = useState(() => yearAt(days) > 9999);
  const year = value.split('-')[0];
  const day = dayOf(yearOnly ? year + '-01-01' : value);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (validDay(day)) jump(day);
      }}
    >
      <div className="date-mode">
        <label htmlFor="orbit-date">{yearOnly ? 'Year · 1 January TDB' : 'Date at midnight TDB'}</label>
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
    </form>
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
  const jump = (day: number, live?: boolean) => {
    engine.goToDay(day, live);
    close();
  };
  if (preview?.mode === 'approaches') {
    return (
      <Panel key="approaches" close={close} side="calendar approaches" title="Closest approaches">
        <ApproachCalendar
          engine={engine}
          day={preview.day}
          reference={reference}
          back={() => back(preview.day)}
          close={close}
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
    <Panel close={close} side="calendar" title="Simulation date">
      <DateForm days={draft?.day ?? days} jump={jump}>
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
      <p className="note">Go to date pauses the simulation. Now starts real-time playback.</p>
    </Panel>
  );
}
