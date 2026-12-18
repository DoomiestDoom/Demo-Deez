import { useState } from 'react';
import { CalendarDays, Radio } from 'lucide-react';
import { START_DATE, END_DATE, dayOf, isoDay, todayTDB, MAX_DAY, MIN_DAY } from './engine/calendar';
import { Panel } from './controls';
import type { OrbitalEngine } from './engine/orbitalEngine';

export function SolarDate({
  engine,
  days,
  reference,
  close,
}: {
  engine: OrbitalEngine;
  days: number;
  reference: boolean;
  close: () => void;
}) {
  const [value, setValue] = useState(() => isoDay(Math.max(MIN_DAY, Math.min(MAX_DAY, days))));
  const day = dayOf(value);
  return (
    <Panel close={close} side="calendar" title="Simulation date">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          engine.goToDay(day);
          close();
        }}
      >
        <label className="field">
          Date at midnight TDB
          <input
            type="date"
            required
            min={START_DATE}
            max={END_DATE}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <p className="note">
          Planet positions use JPL data from 1850 through 2149. The calendar uses barycentric dynamical time
          (TDB).
        </p>
        {!reference && (
          <p className="note">Choosing a date restores the original system. Rewind returns to your edits.</p>
        )}
        <div className="row">
          <button className="primary" disabled={!(day >= MIN_DAY && day <= MAX_DAY)}>
            <CalendarDays /> Go to date
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              engine.goToDay(todayTDB(), true);
              close();
            }}
          >
            <Radio /> Now
          </button>
        </div>
      </form>
      <p className="note">Go to date pauses the simulation. Now starts real-time playback.</p>
    </Panel>
  );
}
