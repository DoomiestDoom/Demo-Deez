import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, MoveHorizontal, Navigation, Radio, Scan, X } from 'lucide-react';
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { OrbitalEngine } from './engine/orbitalEngine';
import { createFarWorld } from './engine/farWorld';
import { randomStream } from './engine/galaxy';
import { drawSpiral, drawStars, worlds } from './engine/starChart';
import {
  cameraDistance, globeFov, globeTilt, initialRotation, relays, signalBearing, turnGlobe,
  type Bearing, type Subject,
} from './engine/galaxySignals';
import { SignalLog, Transmission, type Log } from './SignalLog';
import './starWarsGalaxy.css';

// Bow the course around the core, using the same curve in either direction.
type Point = { x: number; y: number };
function course(a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const bend = (a.x - 50) * dy > (a.y - 50) * dx ? 0.26 : -0.26;
  const x = (a.x + b.x) / 2 + bend * dy;
  const y = (a.y + b.y) / 2 - bend * dx;
  return `M ${a.x} ${a.y} Q ${x} ${y} ${b.x} ${b.y}`;
}

// The preview and close view share a globe. Draw only when the world,
// orientation or canvas size changes.
type Turn = (dx: number, dy: number) => void;
function Globe({ name, rotation, turn, bearing, decode }: {
  name: Subject;
  rotation: typeof initialRotation;
  turn: Turn;
  bearing?: Bearing;
  decode: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const globe = useRef<(name: Subject, rotation: typeof initialRotation) => void>(null);
  const last = useRef({ x: 0, y: 0 });

  useLayoutEffect(() => {
    const el = host.current!;
    // A device can run out of contexts while the main scene is suspended.
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    setUnavailable(!context);
    if (!context) {
      return;
    }
    const renderer = new WebGLRenderer({ canvas, context, alpha: true });
    const camera = new PerspectiveCamera(globeFov, 1, 0.1, 10);
    camera.position.z = cameraDistance;
    const scene = new Scene();
    const planet = createFarWorld();
    scene.add(planet.group);
    el.append(renderer.domElement);
    const draw = () => renderer.render(scene, camera);
    const size = new ResizeObserver(() => {
      const width = Math.min(1400, Math.ceil(el.clientWidth * devicePixelRatio));
      if (!width) return;
      renderer.setSize(width, width, false);
      draw();
    });
    size.observe(el);
    let current: Subject | undefined;
    globe.current = (next, { pitch, yaw }) => {
      if (next !== current) {
        planet.show(next);
        current = next;
      }
      planet.group.rotation.set(pitch, yaw, globeTilt, 'XYZ');
      draw();
    };
    return () => {
      size.disconnect();
      globe.current = null;
      planet.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);
  useLayoutEffect(() => globe.current?.(name, rotation), [name, rotation]);

  return (
    <div
      className="sw-globe"
      ref={host}
      role="img"
      data-unavailable={unavailable || undefined}
      aria-label={unavailable ? '3D view unavailable' : name + ' in 3D. Drag or use the arrow keys to rotate.'}
      aria-describedby={bearing ? 'sw-bearing' : undefined}
      tabIndex={unavailable ? undefined : 0}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(event) => {
        const el = event.currentTarget;
        if (!el.hasPointerCapture(event.pointerId) || !event.isPrimary) return;
        const step = Math.PI / el.clientWidth;
        turn((event.clientX - last.current.x) * step, (event.clientY - last.current.y) * step);
        last.current = { x: event.clientX, y: event.clientY };
      }}
      onKeyDown={(event) => {
        if (bearing?.locked && event.key === 'Enter') {
          event.preventDefault();
          decode();
          return;
        }
        const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
        const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
        if (!dx && !dy) return;
        event.preventDefault();
        event.stopPropagation();
        turn(dx * 0.2, dy * 0.2);
      }}
    >
      {unavailable && '3D unavailable'}
    </div>
  );
}

function Reticle({ bearing, decode }: { bearing: Bearing; decode: () => void }) {
  const { left, top, visible, locked, angle, strength } = bearing;
  return (
    <div className="sw-reticle" data-locked={locked || undefined}>
      {visible && (
        <i className="sw-beacon" style={{ left: left + '%', top: top + '%' }} />
      )}
      <svg viewBox="-60 -60 120 120" aria-hidden="true">
        <circle r="35" strokeDasharray="1 5.11" strokeWidth="3" />
        <circle r="30" opacity=".5" />
        <circle r="30" transform="rotate(-90)" pathLength="100" strokeDasharray={strength + ' 100'} strokeWidth="2.5" />
        <path d="M-12 0H-4M4 0H12M0 -12V-4M0 4V12" />
        {!locked && (
          <path d="M54 0L40 -7L43 0L40 7Z" transform={'rotate(' + angle * 180 / Math.PI + ')'} fill="currentColor" />
        )}
      </svg>
      {locked && <button tabIndex={-1} aria-label="Decode centered beacon" onClick={decode} />}
    </div>
  );
}

function Scanner({ bearing, turn, decode }: { bearing: Bearing; turn: Turn; decode: () => void }) {
  const { strength, locked, direction, stepX, stepY, angle } = bearing;
  return (
    <div className="sw-scanner" data-locked={locked || undefined}>
      <div className="sw-reading">
        <Radio aria-hidden="true" />
        <strong>{locked ? 'Signal locked' : 'Signal strength'}</strong>
        <svg viewBox="0 0 120 26" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: 30 }, (_, i) => {
            const h = 2 + 10 * (0.5 + 0.5 * Math.cos(i * 1.1)) * Math.sin(i * 0.108);
            return <path key={i} d={`M${4 * i + 2} ${13 - h}v${2 * h}`} opacity={i < strength * 0.3 ? 1 : 0.23} />;
          })}
        </svg>
        <span>{strength}%</span>
      </div>
      <p id="sw-bearing" role="status">
        {locked ? 'Beacon centered. Decode the transmission.' : 'Drag the globe ' + direction + ' to center the beacon.'}
      </p>
      <button className={locked ? 'sw-travel' : 'sw-nudge'} onClick={locked ? decode : () => turn(stepX, stepY)}>
        {locked ? <><Radio />Decode signal</> : <><ArrowRight style={{ transform: 'rotate(' + angle + 'rad)' }} />Turn {direction}</>}
      </button>
    </div>
  );
}

function Hyperspace({ land }: { land: () => void }) {
  const tunnel = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = tunnel.current!;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight;
    const random = randomStream(1983);
    const stars = Array.from({ length: 1400 }, () => ({
      x: (random() - 0.5) * w, y: (random() - 0.5) * h, z: random() * 3,
    }));
    const start = performance.now();
    let frame: number;
    const draw = (now: number) => {
      const t = Math.max(0, (now - start) / 1250);
      if (t >= 1) return land();
      ctx.clearRect(0, 0, w, h);
      // Project both ends of a short exposure as the camera travels along z.
      const speed = Math.sin(Math.PI * t);
      const distance = 2 * (1 - Math.cos(Math.PI * t));
      for (const star of stars) {
        const z = (star.z + 6 - distance) % 3 + 0.04;
        const tail = z + 0.46 * speed;
        ctx.strokeStyle = z < 0.9 ? '#d8faff' : '#64bfff';
        ctx.lineWidth = 1.6 / z;
        ctx.globalAlpha = (1 - z / 3.1) ** 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 + star.x / tail, h / 2 + star.y / tail);
        ctx.lineTo(w / 2 + star.x / z, h / 2 + star.y / z);
        ctx.stroke();
      }
      canvas.style.opacity = String(Math.min(1, (1 - t) * 4));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [land]);
  return <canvas className="sw-tunnel" ref={tunnel} aria-hidden="true" />;
}

const indexOfWorld = (name: Subject) => worlds.findIndex((w) => w.name === (name === 'Death Star' ? 'Endor' : name));

export function StarWarsGalaxy({ engine, log, close }: { engine: OrbitalEngine; log: Log; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const focusAfterAction = useRef('');
  const stars = useRef<HTMLCanvasElement>(null);
  const spiral = useRef<HTMLCanvasElement>(null);
  const { entries, count, clue } = log;
  const destination = clue.next;
  const [here, setHere] = useState(() => indexOfWorld(entries.at(-1) ?? 'Coruscant'));
  const [target, setTarget] = useState(() => entries.length ? here : indexOfWorld('Tatooine'));
  const [rotation, setRotation] = useState(initialRotation);
  const [scanning, setScanning] = useState(true);
  const [showLog, setShowLog] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [view, setView] = useState<'map' | 'jump' | 'orbit' | 'station'>('map');
  const origin = worlds[here], world = worlds[target];
  const map = view === 'map';
  const station = view === 'station';
  const subject = station ? 'Death Star' : world.name;
  const decoded = entries.includes(subject);
  const final = count === worlds.length && !entries.includes('Death Star');
  const available = !decoded && (view === 'orbit' || (station && final));
  const bearing = available && scanning ? signalBearing(subject, rotation) : undefined;
  const turn: Turn = (dx, dy) => setRotation((last) => turnGlobe(last, dx, dy));
  // Indicate changes in strength without playing a sound on every frame.
  // Orbitona's sound engine honors the main Sound effects switch.
  const band = bearing && Math.floor(bearing.strength / 10);
  const lastBand = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (band !== undefined && lastBand.current !== undefined && band !== lastBand.current) {
      if (band === 10) engine.sound.playLaunch();
      else engine.sound.playUiClick(0.55 + 0.1 * band);
    }
    lastBand.current = band;
  }, [band, engine]);

  const decode = () => {
    if (!bearing?.locked) return;
    log.record(subject);
    engine.sound.playPresetChime();
    setRevealed(false);
    focusAfterAction.current = '.sw-return';
  };
  const pick = (index: number) => {
    setTarget(index);
    setRotation(initialRotation);
    setRevealed(false);
  };
  const chart = (name: Subject) => {
    pick(indexOfWorld(name));
    setShowLog(false);
    setView('map');
    setRevealed(name === destination);
    focusAfterAction.current = '.sw-stop[aria-pressed="true"]';
  };
  const back = () => {
    setView(station ? 'orbit' : 'map');
    if (station) {
      setRotation(initialRotation);
      focusAfterAction.current = '.sw-contact';
    }
  };
  const land = useCallback(() => setView('orbit'), []);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    engine.setSceneSuspended(true);
    return () => {
      engine.setSceneSuspended(false);
      el.close();
    };
  }, [engine]);

  useEffect(() => {
    drawStars(stars.current!);
    drawSpiral(spiral.current!);
  }, []);

  // On short screens the jump button can be below the fold.
  useLayoutEffect(() => {
    dialog.current!.scrollTop = 0;
  }, [map]);

  // Move focus as soon as the new controls mount. Deferring this to the
  // next frame can steal the player's next keystroke on a slow renderer.
  const previousView = useRef<string | null>(null);
  useLayoutEffect(() => {
    let focus = focusAfterAction.current;
    if (!focus && (previousView.current !== view || document.activeElement?.matches('.sw-stop'))) {
      focus = map ? '.sw-stop[aria-pressed="true"]' : '.sw-globe';
    }
    previousView.current = view;
    focusAfterAction.current = '';
    if (focus && view !== 'jump') dialog.current?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  });

  const browse = (step: number) => pick((target + step + worlds.length) % worlds.length);
  const travel = () => {
    if (view === 'jump') return;
    if (!map) return back();
    const skip = here === target || matchMedia('(prefers-reduced-motion: reduce)').matches;
    setHere(target);
    setView(skip ? 'orbit' : 'jump');
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Star Wars galaxy"
      className="sw-galaxy"
      data-view={view}
      onCancel={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape' && !map) {
          event.preventDefault();
          back();
        }
        if (!map || event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          browse(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <canvas className="sw-stars" ref={stars} aria-hidden="true" />
      <div className="sw-bar">
        <div>
          <h1>Star Wars galaxy</h1>
          <span>{map ? 'At ' + origin.name : station ? 'Near Endor' : 'In orbit around ' + world.name}</span>
        </div>
        <button
          className="sw-open-log"
          aria-label="Signal log"
          aria-description={count + ' of ' + worlds.length + ' signals decoded'}
          aria-haspopup="dialog"
          disabled={view === 'jump'}
          onClick={() => setShowLog(true)}
        >
          <Radio /><b>Signal log</b>{count}/{worlds.length}
        </button>
        <button className="icon" aria-label="Close Star Wars galaxy" onClick={close}><X /></button>
      </div>
      <div className="sw-deck">
        <div className="sw-chart" role="group" aria-label="Choose a destination" hidden={!map}>
          <canvas ref={spiral} aria-hidden="true" />
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="17" />
            <circle cx="50" cy="50" r="31" />
            <circle cx="50" cy="50" r="45" />
            <circle cx="50" cy="50" r="46" strokeDasharray=".14 1.867" strokeWidth="1" />
            {map && worlds.map((from) => {
              const next = relays[from.name].next;
              return entries.includes(from.name) && entries.includes(next) && (
                <path className="sw-trail" key={from.name} d={course(from, worlds[indexOfWorld(next)])} />
              );
            })}
            {here !== target && <path d={course(origin, world)} />}
          </svg>
          {map && worlds.map(({ name, x, y }, i) => (
            <button
              key={name}
              className="sw-stop"
              style={{ left: x + '%', top: y + '%' }}
              aria-current={i === here ? 'location' : undefined}
              aria-pressed={i === target}
              data-decoded={entries.includes(name) || undefined}
              aria-description={entries.includes(name) ? 'Signal decoded' : undefined}
              tabIndex={i === target ? 0 : -1}
              onClick={() => pick(i)}
            >
              <span>{name}</span>
            </button>
          ))}
        </div>
        <div className="sw-portrait">
          {!map && (
            <div className="sw-suns" aria-hidden="true">
              <i />{world.name === 'Tatooine' && <i />}
            </div>
          )}
          <Globe name={subject} rotation={rotation} turn={turn} bearing={bearing} decode={decode} />
          {bearing && <Reticle bearing={bearing} decode={decode} />}
          {world.name === 'Endor' && !map && (
            <button
              className="sw-contact"
              hidden={view !== 'orbit'}
              data-found={final || undefined}
              aria-label="Inspect unidentified object near Endor"
              onClick={() => {
                setRotation(initialRotation);
                setView('station');
              }}
            />
          )}
        </div>
        <div className="sw-info">
          <div className="sw-heading">
            <div aria-live="polite" aria-atomic="true">
              <h2>{subject}</h2>
              <span>{station ? 'Imperial battle station' : world.terrain}{map && decoded && ' · Signal decoded'}</span>
            </div>
            {map && (
              <div className="sw-arrows">
                <button className="icon" aria-label="Previous world" onClick={() => browse(-1)}><ChevronLeft /></button>
                <button className="icon" aria-label="Next world" onClick={() => browse(1)}><ChevronRight /></button>
              </div>
            )}
            {available && (
              <button
                className="icon"
                aria-label="Signal scanner"
                title={scanning ? 'Hide scanner' : 'Show scanner'}
                aria-pressed={scanning}
                onClick={() => setScanning(!scanning)}
              ><Scan /></button>
            )}
          </div>
          {(map || !decoded) && (
            <p className="sw-note">{station
              ? 'A trench runs all the way around the equator. Above it, a vast dish cuts into the armored hull.'
              : world.note}
            </p>
          )}
          {map ? (
            <div className="sw-lead">
              <div>
                <strong><Radio />{clue.site}</strong>
                {destination && (
                  revealed && world.name === destination
                    ? <span role="status">{destination}</span>
                    : <button title="Reveal destination on map" onClick={() => chart(destination)}>Reveal</button>
                )}
              </div>
              <p>{clue.message}</p>
            </div>
          ) : decoded ? (
            <div role="status" id="sw-message">
              <Transmission name={subject} finalClue={final && world.name === 'Endor' ? clue.message : undefined} />
            </div>
          ) : bearing ? (
            <Scanner bearing={bearing} turn={turn} decode={decode} />
          ) : (
            <div className="sw-location"><MoveHorizontal />Drag to rotate</div>
          )}
          <button
            className={map ? 'sw-travel' : 'sw-return ' + (bearing ? 'sw-back' : 'sw-travel')}
            aria-describedby={!map && decoded ? 'sw-message' : undefined}
            onClick={travel}
          >
            {!map ? (
              <><ArrowLeft /> {station ? 'Back to Endor' : 'Galaxy map'}</>
            ) : here === target ? 'View from orbit' : <><Navigation /> Jump to {world.name}</>}
          </button>
        </div>
      </div>
      {view === 'jump' && <Hyperspace land={land} />}
      {showLog && <SignalLog log={log} close={() => setShowLog(false)} chart={chart} />}
    </dialog>
  );
}
