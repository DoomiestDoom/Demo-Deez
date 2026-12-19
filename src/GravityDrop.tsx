import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDownToLine, ChevronDown, Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react';
import { fall, worlds } from './engine/gravityDrop';
import { SOLAR_DATA } from './engine/solarData';
import type { OrbitalEngine } from './engine/orbitalEngine';
import './gravityDrop.css';

type World = (typeof worlds)[number];
const earth = worlds.find((body) => body.name === 'Earth')!;
const moon = worlds.find((body) => body.name === 'Moon')!;
const palette: Record<string, string> = {
  Mercury: '#cfbca9', Venus: '#ffc678', Earth: '#74d6ff', Moon: '#d1d5ff', Mars: '#ff9670',
  Io: '#ffd580', Europa: '#92ecff', Ganymede: '#e1c0a2', Callisto: '#aa9aff', Enceladus: '#b6f0ff',
  Titan: '#ffa35c', Triton: '#97c3ff', Pluto: '#f0b39d', Charon: '#b3a9ef',
};

const seconds = (s: number) => s.toFixed(2) + ' s';
const heightText = (m: number) => m > 0 && m < 0.005 ? '<0.01 m' : m.toFixed(2) + ' m';
const place = (world: World) => world === moon ? 'the Moon' : world.name;

// Deterministic silhouettes and stars are illustration only. Neither the
// ball diameter nor the distant terrain is part of the vertical scale.
const Landscape = memo(function Landscape({ world }: { world: World }) {
  let seed = 311 * (worlds.indexOf(world) + 1);
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
  const ridge = (floor: number, relief: number) => {
    let d = 'M 0 100';
    const phase = 6 * random();
    for (let x = 0; x <= 400; x += 2) {
      const slope = Math.sin(x / 46 + phase) + 0.5 * Math.cos(x / 13 + phase) + 0.18 * Math.sin(x / 4);
      const y = floor + relief * (slope + 0.31 * random());
      d += ' L' + x + ' ' + y.toFixed(1);
    }
    return d + ' L400 100 Z';
  };
  return (
    <div className="drop-sky" aria-hidden="true">
      {Array.from({ length: 80 }, (_, i) => (
        <i key={i} style={{ left: random() * 100 + '%', top: random() * 90 + '%', opacity: random() * 0.8 }} />
      ))}
      <svg viewBox="0 0 400 100" preserveAspectRatio="none">
        <path d={ridge(46, 18)} />
        <path d={ridge(66, 14)} />
        <path d={ridge(87, 7)} />
      </svg>
    </div>
  );
});

function Lane({
  world, label, choose, height, sample,
}: {
  world: World;
  label: string;
  choose: (world: World) => void;
  height: number;
  sample: ReturnType<typeof fall>;
}) {
  const progress = 1 - sample.height / height;
  return (
    <section
      className="drop-lane"
      aria-label={world.name}
      style={{ '--tint': palette[world.name], '--flight': progress * 100 + '%' } as CSSProperties}
    >
      <div className="drop-world">
        <label>
          {world.name}<ChevronDown aria-hidden="true" />
          <select
            aria-label={label}
            value={world.name}
            onChange={(e) => choose(worlds[e.target.selectedIndex])}
          >
            {worlds.map(({ name }) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <span>{world.gravity.toFixed(2)} m/s²</span>
      </div>
      <div className="drop-field" aria-hidden="true">
        <Landscape world={world} />
        <div className="drop-scale">
          <span>{height} m</span><span>0 m</span>
          <i className="drop-trail" />
          <i className="drop-shadow" style={{ opacity: 0.13 + 0.85 * progress ** 5 }} />
          <i className="drop-ball" />
        </div>
      </div>
      <dl className="drop-metrics">
        <div>
          <dt>{sample.landed ? 'Landed at' : 'Height'}</dt>
          <dd>{sample.landed ? seconds(sample.duration) : heightText(sample.height)}</dd>
        </div>
        <div>
          <dt>{sample.landed ? 'Impact' : 'Speed'}</dt>
          <dd>{sample.speed.toFixed(2)} m/s</dd>
        </div>
      </dl>
    </section>
  );
}

export function GravityDrop({
  engine, initial, close,
}: {
  engine: OrbitalEngine;
  initial: number;
  close: () => void;
}) {
  const [pair, setPair] = useState<[World, World]>(() => {
    const target = worlds.find((w) => w.name === SOLAR_DATA[initial]?.name);
    return [earth, target && target !== earth ? target : moon];
  });
  const [height, setHeight] = useState(10);
  const [slow, setSlow] = useState(false);
  const [clock, setClock] = useState({ elapsed: 0, playing: false });
  const { elapsed, playing } = clock;
  const dialog = useRef<HTMLDialogElement>(null);
  const [a, b] = pair;
  const samples = pair.map((w) => fall(w.gravity, height, elapsed));
  const first = a.gravity > b.gravity ? 0 : 1;
  const last = 1 - first;
  const contact = samples[first].duration;
  const duration = samples[last].duration;
  const finished = elapsed >= duration;
  const seek = (time: number) => setClock({ elapsed: time, playing: false });
  const toggle = () => setClock({ elapsed: finished ? 0 : elapsed, playing: !playing });
  const choose = (i: number, world: World) => {
    seek(0);
    if (pair[1 - i] === world) setPair([b, a]);
    else setPair(i === 0 ? [world, b] : [a, world]);
  };

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    engine.setGravityDrop(true);
    return () => {
      engine.setGravityDrop(false);
      el.close();
    };
  }, [engine]);

  useEffect(() => {
    if (!playing) return;
    let frame: number;
    let previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, now - previous) / (slow ? 4000 : 1000);
      previous = now;
      setClock((state) => {
        if (!state.playing) return state;
        const time = Math.min(duration, state.elapsed + dt);
        return { elapsed: time, playing: time < duration };
      });
      frame = requestAnimationFrame(tick);
    };
    const pauseHidden = () => {
      if (document.hidden) setClock((state) => ({ ...state, playing: false }));
    };
    document.addEventListener('visibilitychange', pauseHidden);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', pauseHidden);
    };
  }, [duration, playing, slow]);

  // On Mercury and Mars a short drop can finish only milliseconds apart.
  const gap = duration - contact;
  const difference = gap < 0.01 ? Math.round(gap * 1000) + ' ms' : seconds(gap);
  const result = 'The ball on ' + place(pair[first]) + ' lands ' + difference
    + ' before the one on ' + place(pair[last]) + '.';
  const remaining = fall(pair[last].gravity, height, contact).height;
  const message = finished ? result
    : elapsed >= contact ? 'At first landing, the ball on ' + place(pair[last]) + ' was still ' + heightText(remaining) + ' up.'
    : 'Two balls, the same release height. Which will land first?';

  return (
    <dialog
      ref={dialog}
      className="gravity-drop"
      aria-label="Gravity drop"
      onCancel={close}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="drop-lab">
        <div className="drop-heading">
          <h1><ArrowDownToLine aria-hidden="true" />Gravity drop</h1>
          <label>
            <span>Release height</span>
            <select aria-label="Release height" value={height} onChange={(e) => {
              seek(0);
              setHeight(Number(e.target.value));
            }}>
              {[1, 2, 10, 50, 100].map((m) => <option key={m} value={m}>{m} m</option>)}
            </select>
          </label>
          <button className="icon" aria-label="Close gravity drop" onClick={close}><X /></button>
        </div>
        <div className="drop-pair">
          {pair.map((world, i) => (
            <Lane
              key={i} world={world} label={i ? 'Right world' : 'Left world'}
              choose={(next) => choose(i, next)} height={height} sample={samples[i]}
            />
          ))}
        </div>
        <div className="drop-controls">
          <div className="drop-time">
            <span>{seconds(elapsed)}</span>
            <input
              type="range" min={0} max={1000} step={1}
              aria-label="Elapsed time"
              aria-valuetext={[seconds(elapsed), ...samples.map((s, i) =>
                pair[i].name + ' ' + (s.landed ? 'landed' : heightText(s.height))
              )].join(', ')}
              value={Math.round(1000 * elapsed / duration)}
              onPointerDown={() => seek(elapsed)}
              onChange={(e) => seek((Number(e.target.value) / 1000) * duration)}
            />
            <span>{seconds(duration)}</span>
          </div>
          <div className="drop-buttons">
            <button aria-label="Reset drop" className="icon" onClick={() => seek(0)}><RotateCcw /></button>
            <button className="drop-start" onClick={toggle}>
              {playing ? <Pause /> : <Play />}
              {playing ? 'Pause' : finished ? 'Replay' : elapsed > 0 ? 'Resume' : 'Drop both'}
            </button>
            <button onClick={() => seek(contact)}><SkipForward aria-hidden="true" />First landing</button>
            <button aria-label="¼× Slow motion" aria-pressed={slow} onClick={() => setSlow(!slow)}>
              ¼× <span>Slow motion</span>
            </button>
          </div>
          <p role="status">{message}</p>
          <small>Vacuum · Constant gravity at mean radius · No rotation · Illustrative terrain</small>
        </div>
      </div>
    </dialog>
  );
}
