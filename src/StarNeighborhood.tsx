import { useLayoutEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { galacticToScene } from './engine/galactic';
import type { FlightOptions } from './engine/flightPaths';
import { STARS, starTint, type Star } from './engine/stars';
import './neighborhood.css';

type Props = {
  star: Star | null;
  reference?: Star;
  area: FlightOptions['starArea'];
  select: (star: Star) => void;
  labels: boolean;
};
type Point = { x: number; y: number };
type Label = Point & { star: Star | null; bright: boolean };
type Spot = Point & { star: Star; z: number; foot: number };
type View = { yaw: number; tilt: number; radius: number };

const towardCore = galacticToScene(new Vector3(1, 0, 0));
const alongDisk = galacticToScene(new Vector3(0, 1, 0));
const north = galacticToScene(new Vector3(0, 0, 1));

// Rotate each direction into the disk frame, but keep the origin at the
// Sun. Heights are relative to the plane through the Sun parallel to the disk.
const stars = STARS.filter((s) => s.distanceLy !== null && s.distanceLy > 0)
  .map((star) => {
    const d = star.direction,
      r = star.distanceLy!;
    return { star, r, x: r * d.dot(towardCore), y: r * d.dot(alongDisk), z: r * d.dot(north) };
  })
  .sort((a, b) => a.r - b.r);

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

function paint(
  canvas: HTMLCanvasElement,
  view: View,
  selected: Star | null,
  reference: Star | undefined,
  area: FlightOptions['starArea'],
  hover: Star | null,
  labels: boolean,
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const phone = w < 700,
    short = h <= 520;
  const top = area?.top ?? (short ? 65 : 135);
  const bottom = area?.bottom ?? h - (short ? 66 : 115);
  const right = area?.right ?? w;
  const cx = right / 2,
    cy = (top + bottom) / 2;
  const size = Math.max(40, Math.min(right - 40, (bottom - top) * 1.06) / 2);
  const { yaw, tilt, radius } = view;
  const scale = size / radius;
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    ct = Math.cos(tilt),
    st = Math.sin(tilt);
  const dots: Spot[] = [];
  for (const p of stars) {
    if (p.r > radius) break;
    // Orthographic projection, one world unit per light-year.
    const depth = p.x * c + p.y * s;
    const foot = cy + depth * st * scale;
    dots.push({
      star: p.star,
      x: cx + (p.y * c - p.x * s) * scale,
      y: foot - p.z * ct * scale,
      z: depth * ct + p.z * st,
      foot,
    });
  }
  const focus = dots.find((p) => p.star === selected);
  const anchor = reference && dots.find((p) => p.star === reference);
  const sparse = dots.length <= 150;
  const crowded = dots.length > 600;
  function line(x: number, y: number, a: number, b: number, color: string) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  }
  function circle(x: number, y: number, r: number) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  const interval = 10 ** Math.floor(Math.log10(radius / 3));
  const step = (radius / interval >= 12 ? 5 : radius / interval >= 6 ? 2 : 1) * interval;
  const flat = Math.abs(st);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, Math.max(0.01, flat));
  const disk = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  disk.addColorStop(0, '#70b1ff28');
  disk.addColorStop(0.7, '#568adb1e');
  disk.addColorStop(1, '#367dbb0c');
  ctx.fillStyle = disk;
  circle(0, 0, size);
  ctx.fill();
  ctx.restore();
  for (let r = step; r <= radius + step * 1e-6; r += step) {
    ctx.strokeStyle = '#8dbbef5b';
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * scale, r * scale * flat, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 - yaw;
    line(cx, cy, cx + Math.sin(a) * size, cy + Math.cos(a) * size * st, k % 3 ? '#a3cfff1e' : '#a3cfff38');
  }
  // Draw stems to the reference plane. Limit detail in the wider catalog.
  for (const p of dots) {
    const highlight = p === focus || p === anchor || p.star === hover;
    if (!sparse && !highlight && (p.star.magnitude ?? 12) > (crowded ? 0 : 2.5)) continue;
    const color = highlight ? '#a7d6ffb0' : p.z > 0 ? '#9dcbff5e' : '#9dcbff38';
    line(p.x, p.y, p.x, p.foot, color);
    circle(p.x, p.foot, highlight ? 2.3 : 1.4);
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (focus) {
    ctx.setLineDash([4, 4]);
    line(cx, cy, focus.x, focus.y, '#a7d6ffb8');
    if (anchor) line(cx, cy, anchor.x, anchor.y, '#ffca88b8');
    ctx.setLineDash([]);
  }
  function marker(x: number, y: number, r: number, color: string) {
    if (r > 1.35) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
      glow.addColorStop(0, color + 'a0');
      glow.addColorStop(0.35, color + '28');
      glow.addColorStop(1, color + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
      if (r > 3.4) {
        line(x - r * 2.4, y, x + r * 2.4, y, color + '54');
        line(x, y - r * 2.4, x, y + r * 2.4, color + '50');
      }
    }
    circle(x, y, r);
    ctx.fillStyle = color;
    ctx.fill();
    if (r > 1.8) {
      circle(x, y, r * 0.5);
      ctx.fillStyle = '#fffaf2';
      ctx.fill();
    }
  }
  if (!crowded) dots.sort((a, b) => a.z - b.z);
  for (const p of dots) {
    const mag = p.star.magnitude ?? 12;
    const r = sparse ? clamp(4.2 - mag * 0.17, 2, 4.5) : clamp(2.8 - mag * 0.38, 0.7, 3.5);
    if (p === focus || p === anchor || p.star === hover) continue;
    if (crowded) ctx.globalAlpha = clamp(0.6 - mag * 0.06, 0.12, 0.8);
    marker(p.x, p.y, r, starTint(p.star.bv));
  }
  ctx.globalAlpha = 1;
  if (focus && anchor) {
    ctx.lineWidth = 4;
    line(focus.x, focus.y, anchor.x, anchor.y, '#031127');
    ctx.lineWidth = 2;
    line(focus.x, focus.y, anchor.x, anchor.y, '#fcf2d5');
    ctx.lineWidth = 1;
    marker(anchor.x, anchor.y, 4, starTint(anchor.star.bv));
    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#ffca88';
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  marker(cx, cy, 5.3, '#ffbb73');
  circle(cx, cy, 9.5);
  ctx.strokeStyle = '#ffba70ab';
  ctx.stroke();
  for (const p of dots)
    if (p === focus || (p !== anchor && p.star === hover)) {
      marker(p.x, p.y, 4, starTint(p.star.bv));
      circle(p.x, p.y, p === focus ? 10 : 8);
      ctx.strokeStyle = p === focus ? '#9de3ff' : '#fff';
      ctx.stroke();
    }

  // Use a ruler in the image plane. Unlike the projected ellipses, its
  // length is independent of the viewing angle.
  const bar = step * scale,
    x = 20,
    y = bottom - 5;
  ctx.strokeStyle = '#87adcd';
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x, y);
  ctx.lineTo(x + bar, y);
  ctx.lineTo(x + bar, y - 4);
  ctx.stroke();
  ctx.font = '500 11px "JetBrains Mono Variable",monospace';
  ctx.fillStyle = '#a7c9e6';
  ctx.fillText(Number(step.toPrecision(3)) + ' ly', x, y - 9);
  const range = Number(radius.toPrecision(3)).toLocaleString('en-US') + ' ly radius';
  const rangeWidth = ctx.measureText(range).width;
  if (right > rangeWidth + bar + 56) ctx.fillText(range, right - 20 - rangeWidth, y - 2);

  const names: Label[] = [];
  const anchors: Point[] = [];
  if (labels) {
    const boxes = [
      { left: 0, right: bar + 28, top: y - 28, bottom: y + 8 },
      { left: right - rangeWidth - 28, right, top: y - 24, bottom: y + 8 },
    ];
    const budget = crowded ? 3 : clamp(Math.round((right * (bottom - top)) / 24000), 8, 19);
    ctx.font = '600 ' + (phone ? 11 : 12) + 'px "Plus Jakarta Sans Variable",sans-serif';
    function label(x: number, y: number, star: Star | null, bright: boolean) {
      const width = Math.ceil(ctx.measureText(star?.name ?? 'Sun').width) + 10;
      if (names.length >= budget) return;
      for (const [dx, dy] of [
        [12, -11],
        [-width - 12, -11],
        [-width / 2, 11],
        [-width / 2, -33],
      ]) {
        const l = x + dx,
          t = y + dy,
          r = l + width,
          b = t + 22;
        if (l < 4 || t < top || r > right - 4 || b > bottom) continue;
        if (boxes.some((a) => a.left < r && a.right > l && a.top < b && a.bottom > t)) continue;
        if (sparse && !bright && dots.some((p) => p.x > l - 3 && p.x < r + 3 && p.y > t - 3 && p.y < b + 3))
          continue;
        anchors.push({ x, y });
        names.push({ x: l, y: t, star, bright });
        boxes.push({ left: l, right: r, top: t, bottom: b });
        return;
      }
    }
    if (focus) label(focus.x, focus.y, focus.star, true);
    if (anchor) label(anchor.x, anchor.y, anchor.star, true);
    label(cx, cy, null, true);
    const score = (p: Spot) =>
      p.star === hover
        ? -100
        : p.star.name === 'Proxima Centauri'
          ? -50
          : p.star.name === 'Alpha Centauri A'
            ? -40
            : (p.star.distanceLy! / radius) * 15 + Math.min(p.star.magnitude ?? 10, 10) * 0.42;
    const candidates = crowded
      ? dots.filter((p) => p.star === hover)
      : dots.sort((a, b) => score(a) - score(b));
    for (const p of candidates) {
      if (names.length >= budget) break;
      if (p === focus || p === anchor) continue;
      // Members of a tight binary can occupy the same pixel at this scale.
      // Keep one component’s label until its companion is selected.
      const primary = p.star.name === 'Alpha Centauri A' && selected?.name !== 'Alpha Centauri B';
      if (p.star !== hover && !primary && anchors.some((a) => distance(a, p) < 7)) continue;
      label(
        p.x,
        p.y,
        p.star,
        p.star === hover || p.star.name === 'Proxima Centauri' || p.star.name === 'Sirius',
      );
    }
  }
  return { dots, names };
}

export function StarNeighborhood({ star, reference, area, select, labels }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<View>({ yaw: 2.08, tilt: 0.68, radius: 15 });
  const onSelect = useRef(select);
  onSelect.current = select;
  const [names, setNames] = useState<Label[]>([]);
  const extent = Math.max(star?.distanceLy ?? 0, reference?.distanceLy ?? 0);
  useLayoutEffect(() => {
    const v = view.current;
    if (extent) v.radius = Math.max(12, extent * 1.18);
    else v.radius = 15;
  }, [extent]);
  useLayoutEffect(() => {
    const el = canvas.current!,
      map = el.parentElement!,
      v = view.current;
    const pointers = new Map<number, Point>();
    let hover: Star | null = null,
      pressedLabel: Star | null = null,
      spots: Spot[] = [],
      start: Point | null = null,
      frame = 0;
    function draw() {
      frame = 0;
      const result = paint(el, v, star, reference, area, hover, labels);
      spots = result.dots;
      setNames(result.names);
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const point = (e: PointerEvent) => ({
      x: e.clientX - el.getBoundingClientRect().left,
      y: e.clientY - el.getBoundingClientRect().top,
    });
    function pick(q: Point, r: number) {
      let found: Star | null = null;
      let best = Infinity;
      for (const p of spots) {
        const d = distance(p, q);
        if (d >= r) continue;
        // Favor the visible primary when binary components share a pixel.
        const score = d + clamp((p.star.magnitude ?? 12) * 0.09, 0, 1);
        if (score < best) {
          found = p.star;
          best = score;
        }
      }
      return found;
    }
    const zoom = (k: number) => {
      v.radius = clamp(
        v.radius * k,
        Math.max(2, extent),
        Math.max(1000, stars.at(-1)?.r ?? 0) * 1.2,
      );
      request();
    };
    const rotate = (dx: number, dy: number) => {
      v.yaw -= dx * 0.008;
      v.tilt = clamp(v.tilt + dy * 0.008, -1.55, 1.55);
      request();
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const p = point(e);
      const id = e.target instanceof HTMLButtonElement && e.target.dataset.star;
      pressedLabel = id ? (spots.find(({ star }) => star.id === id)?.star ?? null) : null;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, p);
      start = pointers.size === 1 ? p : null;
    };
    const move = (e: PointerEvent) => {
      const p = point(e),
        old = pointers.get(e.pointerId);
      if (!old) {
        const next = pick(p, 10);
        if (next !== hover) {
          hover = next;
          el.style.cursor = next ? 'pointer' : '';
          request();
        }
        return;
      }
      if (start && distance(p, start) <= 5) return;
      start = null;
      if (pointers.size === 1) rotate(p.x - old.x, p.y - old.y);
      else if (pointers.size === 2) {
        const other = [...pointers.values()].find((x) => x !== old)!;
        zoom(Math.max(4, distance(old, other)) / Math.max(4, distance(p, other)));
      }
      pointers.set(e.pointerId, p);
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      if (start && e.type === 'pointerup' && distance(start, point(e)) < 6) {
        const picked = pressedLabel ?? pick(point(e), e.pointerType === 'touch' ? 18 : 10);
        if (picked) onSelect.current(picked);
      }
      start = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -200, 200) * 0.0015));
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') rotate(e.key === 'ArrowLeft' ? -15 : 15, 0);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') rotate(0, e.key === 'ArrowUp' ? -15 : 15);
      else if (['+', '=', '-'].includes(e.key)) zoom(e.key === '-' ? 1.15 : 1 / 1.15);
      else return;
      e.preventDefault();
    };
    const controller = new AbortController(),
      binding = { signal: controller.signal };
    map.addEventListener('pointerdown', down, binding);
    el.addEventListener('pointermove', move, binding);
    el.addEventListener(
      'pointerleave',
      (e) => {
        if (hover && !(e.relatedTarget instanceof HTMLButtonElement)) {
          hover = null;
          el.style.cursor = '';
          request();
        }
      },
      binding,
    );
    el.addEventListener('pointerup', up, binding);
    el.addEventListener('pointercancel', up, binding);
    map.addEventListener('wheel', wheel, { ...binding, passive: false });
    el.addEventListener('keydown', key, binding);
    const observer = new ResizeObserver(request);
    observer.observe(el);
    draw();
    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.style.cursor = '';
    };
  }, [star, reference, area, labels, extent]);
  return (
    <div className="star-neighborhood">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Star positions in light-years from the Sun. Drag or use arrow keys to rotate. Pinch, scroll or use plus and minus to zoom."
      />
      {names.map((n) =>
        n.star ? (
          <button
            key={n.star.id}
            data-star={n.star.id}
            data-reference={n.star === reference || undefined}
            className={n.bright ? 'lit' : ''}
            aria-pressed={n.star === star}
            style={{ left: n.x, top: n.y }}
            onClick={() => select(n.star!)}
          >
            {n.star.name}
          </button>
        ) : (
          <span key="sun" style={{ left: n.x, top: n.y }}>
            Sun
          </span>
        ),
      )}
      {star && star.distanceLy === null && <p>Distance unavailable for {star.name}</p>}
    </div>
  );
}
