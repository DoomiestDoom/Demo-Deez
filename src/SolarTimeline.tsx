import { useRef } from 'react';
import { Play, Radio, Sun } from 'lucide-react';
import { todayTDB } from './engine/calendar';
import {
  ageDay,
  solarHistory,
  solarSample,
  WATCH_SECONDS,
  DAYS_PER_GYR,
  isEngulfed,
  solarEnd,
} from './engine/liveSun';
import { orbitAt, solarAU } from './engine/stellarEvolution';
import type { OrbitalEngine } from './engine/orbitalEngine';
import './solarTimeline.css';

const { planets, timeline, track, reference, peak } = solarHistory;
const start = timeline.position(reference.age);
const giant = track.points.find((s) => s.stage === 'Red giant')!;
const remnant = track.points.find((s) => s.stage === 'White dwarf')!;
const number = (x: number) =>
  Number(x.toPrecision(3)).toLocaleString('en-US', { maximumSignificantDigits: 3 });

type Props = {
  engine: OrbitalEngine;
  days: number;
  watch: boolean;
  idle: boolean;
};

export function SolarTimeline({ engine, days, watch, idle }: Props) {
  const s = solarSample(days);
  const u = timeline.position(s.age);
  const lost = planets.filter((_, i) => isEngulfed(i + 1, days));
  const recent = lost.at(-1);
  const earth = orbitAt(planets[2], reference, s);
  const message =
    days >= solarEnd - 1
      ? 'Track ended · Last stellar state held'
      : recent && watch && u < timeline.position(recent.engulfed) + 2.8 / WATCH_SECONDS
        ? recent.name + ' engulfed'
        : lost.length === 2
          ? 'Mercury and Venus engulfed'
          : lost.length
            ? 'Mercury engulfed'
            : watch
              ? 'Variable speed · Illustrative orbital phases'
              : 'Stellar evolution';
  const drag = useRef(false);
  const seek = (age: number) => engine.watchSun({ day: ageDay(age), playing: false, reframe: !watch });
  const encounter = (age: number) =>
    engine.watchSun({ day: ageDay(timeline.ageAt(timeline.position(age) - 2.4 / WATCH_SECONDS)) });
  return (
    <section
      className={'sun-time surface' + (idle ? ' quiet' : '')}
      aria-label="Solar evolution"
      inert={idle}
    >
      <div className="sun-readout">
        <strong>
          <Sun />
          {s.stage}
        </strong>
        <span>+{(days / DAYS_PER_GYR).toFixed(3)} Gyr</span>
        <span title="Solar radius">
          {s.radius >= 20 ? (s.radius * solarAU).toFixed(3) + ' AU' : number(s.radius) + ' R☉'}
        </span>
        <span title="Solar mass">{s.mass.toFixed(3)} M☉</span>
        <span className="sun-temperature">{Math.round(s.temperature).toLocaleString('en-US')} K</span>
      </div>
      <div className="sun-progress">
        <input
          type="range"
          aria-label="Solar evolution timeline"
          min={start}
          max={1}
          step="any"
          value={u}
          aria-valuetext={s.stage + ', ' + number(s.age) + ' billion years old'}
          onPointerDown={() => {
            drag.current = false;
          }}
          onPointerUp={() => {
            drag.current = false;
          }}
          onPointerCancel={() => {
            drag.current = false;
          }}
          onChange={(e) => {
            engine.watchSun({
              day: ageDay(timeline.ageAt(+e.target.value)),
              playing: false,
              checkpoint: !drag.current,
              reframe: !watch,
            });
            drag.current = e.target.matches(':active');
          }}
        />
        {[giant.age, ...planets.slice(0, 2).map((p) => p.engulfed), peak.age, remnant.age].map((age) => (
          <i key={age} style={{ left: (100 * (timeline.position(age) - start)) / (1 - start) + '%' }} />
        ))}
      </div>
      <div className="sun-stops">
        <button onClick={() => seek(giant.age)}>Red giant</button>
        {planets.slice(0, 2).map((p) => (
          <button
            key={p.name}
            onClick={() => encounter(p.engulfed)}
            aria-label={'Watch the Sun engulf ' + p.name}
          >
            <Play />
            {p.name}
          </button>
        ))}
        <button onClick={() => seek(peak.age)} aria-label="Peak solar radius">
          Peak
        </button>
        <button onClick={() => seek(remnant.age)}>White dwarf</button>
        <button onClick={() => engine.goToDay(todayTDB(), true)}>
          <Radio />
          Now
        </button>
      </div>
      <div className="sun-note">
        <span>{message}</span>
        <span title="Earth’s orbital semimajor axis. Tidal drag could lead to engulfment.">
          Earth {earth.axis.toFixed(2)} AU{lost.length === 2 && ' · Tides omitted'}
        </span>
      </div>
    </section>
  );
}
