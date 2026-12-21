import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, MoveHorizontal, Navigation, X } from 'lucide-react';
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { OrbitalEngine } from './engine/orbitalEngine';
import { createFarWorld } from './engine/farWorld';
import { randomStream } from './engine/galaxy';
import { drawSpiral, drawStars, worlds, type WorldName } from './engine/starChart';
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
type Subject = WorldName | 'Death Star';
function Globe({ name }: { name: Subject }) {
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const globe = useRef<{ show: (name: Subject) => void; turn: (dx: number, dy: number) => void }>(null);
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
    const camera = new PerspectiveCamera(32, 1, 0.1, 10);
    camera.position.z = 4;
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
    globe.current = {
      show(next) {
        planet.show(next);
        planet.group.rotation.set(-0.12, 0, 0.18, 'XYZ');
        draw();
      },
      turn(dx, dy) {
        planet.group.rotation.y += dx;
        planet.group.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, planet.group.rotation.x + dy));
        draw();
      },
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
  useLayoutEffect(() => globe.current?.show(name), [name]);

  return (
    <div
      className="sw-globe"
      ref={host}
      role="img"
      data-unavailable={unavailable || undefined}
      aria-label={unavailable ? '3D view unavailable' : name + ' in 3D. Drag or use the arrow keys to rotate.'}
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
        globe.current?.turn((event.clientX - last.current.x) * step, (event.clientY - last.current.y) * step);
        last.current = { x: event.clientX, y: event.clientY };
      }}
      onKeyDown={(event) => {
        const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
        const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
        if (!dx && !dy) return;
        event.preventDefault();
        event.stopPropagation();
        globe.current?.turn(dx * 0.2, dy * 0.2);
      }}
    >
      {unavailable && '3D unavailable'}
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

export function StarWarsGalaxy({ engine, close }: { engine: OrbitalEngine; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stars = useRef<HTMLCanvasElement>(null);
  const spiral = useRef<HTMLCanvasElement>(null);
  const [here, setHere] = useState(0);
  const [target, setTarget] = useState(1);
  const [view, setView] = useState<'map' | 'jump' | 'orbit' | 'station'>('map');
  const origin = worlds[here], world = worlds[target];
  const map = view === 'map';
  const station = view === 'station';
  const subject = station ? 'Death Star' : world.name;
  const back = () => {
    setView(station ? 'orbit' : 'map');
    if (station) {
      requestAnimationFrame(() => {
        dialog.current?.querySelector<HTMLButtonElement>('.sw-contact')?.focus({ preventScroll: true });
      });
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

  useLayoutEffect(() => {
    if (document.activeElement?.matches('.sw-stop')) {
      dialog.current?.querySelector<HTMLButtonElement>('.sw-stop[aria-pressed="true"]')?.focus();
    }
  }, [target]);

  useLayoutEffect(() => {
    if (!station) return;
    dialog.current?.querySelector<HTMLElement>('.sw-globe')?.focus({ preventScroll: true });
  }, [station]);

  const browse = (step: number) => setTarget((i) => (i + step + worlds.length) % worlds.length);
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
      onCancel={close}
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
          <span>{map ? 'Fictional star chart' : station ? 'Near Endor' : 'In orbit around ' + world.name}</span>
        </div>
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
            {here !== target && <path d={course(origin, world)} />}
          </svg>
          {worlds.map(({ name, x, y }, i) => (
            <button
              key={name}
              className="sw-stop"
              style={{ left: x + '%', top: y + '%' }}
              aria-current={i === here ? 'location' : undefined}
              aria-pressed={i === target}
              tabIndex={i === target ? 0 : -1}
              onClick={() => setTarget(i)}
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
          <Globe name={subject} />
          {world.name === 'Endor' && !map && (
            <button
              className="sw-contact"
              hidden={view !== 'orbit'}
              aria-label="Inspect unidentified object near Endor"
              onClick={() => setView('station')}
            />
          )}
        </div>
        <div className="sw-info">
          <div className="sw-heading">
            <div aria-live="polite" aria-atomic="true">
              <h2>{subject}</h2>
              <span>{station ? 'Imperial battle station' : world.terrain}</span>
            </div>
            {map && (
              <div className="sw-arrows">
                <button className="icon" aria-label="Previous world" onClick={() => browse(-1)}><ChevronLeft /></button>
                <button className="icon" aria-label="Next world" onClick={() => browse(1)}><ChevronRight /></button>
              </div>
            )}
          </div>
          <p>{station
            ? 'A trench runs all the way around the equator. Above it, a vast dish cuts into the armored hull.'
            : world.note}
          </p>
          <div className="sw-location">
            {map ? <><MapPin /> At {origin.name}</> : <><MoveHorizontal /> Drag to rotate</>}
          </div>
          <button className="sw-travel" onClick={travel}>
            {!map ? (
              <><ArrowLeft /> {station ? 'Back to Endor' : 'Galaxy map'}</>
            ) : here === target ? 'View from orbit' : <><Navigation /> Jump to {world.name}</>}
          </button>
        </div>
      </div>
      {view === 'jump' && <Hyperspace land={land} />}
    </dialog>
  );
}
