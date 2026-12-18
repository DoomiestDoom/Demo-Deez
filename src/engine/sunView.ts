import { Matrix4, Vector3, type PerspectiveCamera } from 'three';
import { sunArc, type SolarCenter, type SunPoint } from './solarCenter';
import type { EngineSettings, SunYears } from '../types';

function svg<K extends keyof SVGElementTagNameMap>(name: K, className: string) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  node.setAttribute('class', className);
  return node;
}

function line(kind: string) {
  const outline = svg('path', kind + ' outline');
  const path = svg('path', kind);
  return {
    outline,
    path,
    draw(d: string) {
      path.setAttribute('d', d);
      outline.setAttribute('d', d);
    },
  };
}

function yearMark() {
  const node = svg('g', 'sun-year');
  const dot = svg('circle', 'year-point');
  dot.setAttribute('r', '2.6');
  const text = svg('text', 'year-label');
  text.setAttribute('y', '-9');
  node.append(dot, text);
  return { node, text };
}

// Project the same world coordinates as the WebGL camera. A narrow dark
// outline keeps the two traces legible even across the bright photosphere.
export class SunView {
  private root = document.createElement('div');
  private marker = document.createElement('i');
  private sun = document.createElement('i');
  private track = svg('svg', 'sun-track');
  private past = line('sun-past');
  private future = line('sun-future');
  private marks = Array.from({ length: 7 }, yearMark);
  private history: SunPoint[] = [];
  private lastDay = NaN;
  private lastSettings = '';
  private view = new Matrix4();
  private projection = new Matrix4();

  constructor(labels: HTMLElement) {
    this.root.className = 'system-markers center-markers sun-markers';
    this.root.setAttribute('aria-hidden', 'true');
    this.marker.className = 'pair-center';
    this.sun.className = 'sun-center planet-center';
    this.track.append(
      this.future.outline,
      this.future.path,
      this.past.outline,
      this.past.path,
      ...this.marks.map((m) => m.node),
    );
    this.root.append(this.track, this.sun, this.marker);
    labels.before(this.root);
  }

  update(
    frame: SolarCenter,
    day: number,
    years: SunYears,
    camera: PerspectiveCamera,
    settings: EngineSettings,
    width: number,
    height: number,
  ) {
    const { center, offset, stats } = frame;
    // A second at real time moves the Sun by only a few millionths of a
    // pixel here. Avoid rebuilding the SVG while the scene looks identical.
    const key = [years, width, height, settings.showOrbits, settings.showLabels].join('/');
    if (
      stats.reference &&
      key === this.lastSettings &&
      Math.abs(day - this.lastDay) < 1 / 86400 &&
      this.view.equals(camera.matrixWorldInverse) &&
      this.projection.equals(camera.projectionMatrix)
    )
      return;
    this.lastDay = day;
    this.lastSettings = key;
    this.view.copy(camera.matrixWorldInverse);
    this.projection.copy(camera.projectionMatrix);
    const v = new Vector3();
    const project = (p: Vector3) => {
      v.copy(p).add(center).project(camera);
      if (Math.abs(v.z) > 1) return null;
      return { x: ((v.x + 1) * width) / 2, y: ((1 - v.y) * height) / 2 };
    };
    const origin = project(v.set(0, 0, 0));
    const current = project(offset);
    const place = (node: HTMLElement, point: typeof current) => {
      node.hidden = !point;
      if (point)
        node.style.transform =
          'translate3d(' + point.x.toFixed(2) + 'px,' + point.y.toFixed(2) + 'px,0) translate(-50%,-50%)';
    };
    place(this.marker, origin);
    place(this.sun, current);
    // Keep the gold dot visible when both centers project to the same pixel.
    this.marker.classList.toggle(
      'near-sun',
      !!origin && !!current && Math.hypot(origin.x - current.x, origin.y - current.y) < 12,
    );

    // In an edited system even the origin can drift. Remember only the
    // measured displacement at each time, never a predicted reference path.
    if (!stats.reference) {
      const last = this.history.at(-1);
      if (last && (day < last.day || day - last.day > 32)) this.history = [];
      if (!this.history.length || !last || day - last.day >= 3) this.history.push({ day, pos: offset });
      if (this.history.length > 720) this.history.shift();
    }
    this.track.style.display = settings.showOrbits ? '' : 'none';
    if (!settings.showOrbits) return;
    const { past, future } = stats.reference ? sunArc(day, years) : { past: this.history, future: [] };
    const step = years === 10 ? 2 : years === 30 ? 5 : 10;
    const occupied = [origin, current].filter((p) => p !== null);
    let used = 0;
    const mark = (year: number, x: number, y: number) => {
      const widthPx = Math.max(44, String(year).length * 8 + 8);
      if (
        !settings.showLabels ||
        used === this.marks.length ||
        year % step ||
        x < widthPx / 2 ||
        x > width - widthPx / 2 ||
        y < 28 ||
        y > height - 14 ||
        occupied.some((p) => Math.abs(x - p.x) < widthPx && Math.abs(y - p.y) < 27)
      )
        return;
      const { node, text } = this.marks[used++];
      occupied.push({ x, y });
      node.style.display = '';
      node.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      if (text.textContent !== String(year)) text.textContent = String(year);
    };
    const draw = (points: SunPoint[], reverse: boolean) => {
      let d = '';
      let start = true;
      for (let i = -1; i < points.length; i++) {
        const sample = i < 0 ? null : points[reverse ? points.length - i - 1 : i];
        const p = sample ? project(sample.pos) : current;
        if (!p) {
          start = true;
          continue;
        }
        if (sample?.year) mark(sample.year, p.x, p.y);
        d += (start ? 'M' : 'L') + p.x.toFixed(2) + ' ' + p.y.toFixed(2);
        start = false;
      }
      return d;
    };
    this.past.draw(draw(past, true));
    this.future.draw(draw(future, false));
    for (; used < this.marks.length; used++) this.marks[used].node.style.display = 'none';
  }

  dispose() {
    this.root.remove();
  }
}
