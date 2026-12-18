import * as THREE from 'three';
import {
  catalogPosition,
  hasPath,
  localKm,
  pairCenter,
  type BeltMotion,
  type Member,
  type MoonSystem,
} from './tnoSystems';
import { createBodyArt, disposeBodyArt, updateBodyArt } from './bodyArt';
import { catalogFrame } from './solarRotation';
import { KM_PER_UNIT, DAYS_PER_UNIT } from './solar';
import type { CatalogFocus, EngineSettings } from '../types';
import type { CelestialBody } from './orbitalEngine';

const scale = 1 / KM_PER_UNIT;
const plutoPole = catalogFrame('Pluto')!.axis;

// A folding screen can have the aspect ratio of a phone with the controls
// of a tablet. Measure the actual space between the toolbar and catalog.
export function systemViewport(container: HTMLElement) {
  const width = container.clientWidth;
  const hud = container.parentElement?.querySelector('.hud:not([hidden],[inert])');
  const panel = hud?.querySelector<HTMLElement>('.panel.catalog');
  const tools = hud?.querySelector<HTMLElement>('.tools');
  const phone = width <= 565;
  const left = tools && !phone ? tools.offsetLeft + tools.offsetWidth : 0;
  const right = panel && !phone ? panel.offsetLeft : width;
  return { left, right, panel: !!panel, phone };
}

export function systemFraming(aspect: number) {
  return aspect < 0.75 ? Math.max(1.85, 1.08 / aspect) : Math.max(1, 1.72 / aspect);
}

export function systemTarget(
  system: MoonSystem,
  focus: CatalogFocus,
  origin: THREE.Vector3,
  day: number,
  aspect: number,
  belt?: BeltMotion,
) {
  const { primary, moons } = system;
  const active = focus.satellite ? moons.find((m) => m.name === focus.satellite && hasPath(m)) : primary;
  const paths = moons.filter(hasPath);
  if (!active || !paths.length) return null;
  const look = catalogPosition(system.host, day, undefined, belt).add(origin);
  const towardSun = origin.clone().sub(look).normalize();
  const radius = (active.radiusKm ?? 0) * scale;
  let span: number, view: THREE.Vector3;
  if (focus.closeUp) {
    if (!radius) return null;
    look.addScaledVector(localKm(system, active, day), scale);
    view = towardSun.add(new THREE.Vector3(-0.25, 0.44, 0.36)).normalize();
    span = radius * 11;
  } else {
    const pluto = primary.id === 999;
    if (pluto) look.addScaledVector(pairCenter(day), scale);
    const orbit = active.orbit ?? paths[0].orbit;
    const pole = orbit ? orbit.p.clone().cross(orbit.q).normalize() : plutoPole.clone();
    if (pole.dot(towardSun) < 0) pole.negate();
    // Begin above the orbital plane, tipped toward the illuminated hemisphere.
    view = pole.addScaledVector(towardSun, 0.79).normalize();
    const visible = pluto && !focus.wide ? paths.slice(0, 1) : paths;
    const edge = Math.max(
      ...visible.map((m) => m.axisKm! * (1 + (m.orbit?.eccentricity ?? 0)) + (m.radiusKm ?? 0)),
    );
    span = edge * scale * 5.1;
  }
  // Allow space for the bottom sheet on phones and the inspector on tablets.
  const framing = systemFraming(aspect);
  return {
    look,
    offset: view.multiplyScalar(span * framing),
    min: focus.closeUp ? 1.8 * radius : scale * (primary.radiusKm ?? 1) * 1.5,
  };
}

function place(node: HTMLElement, x: number, y: number) {
  node.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%)';
}

function buildMember(
  system: MoonSystem,
  m: Member,
  labels: HTMLElement,
  marks: HTMLElement,
  open: (focus: CatalogFocus) => void,
) {
  const primary = m === system.primary;
  const group = m.radiusKm
    ? createBodyArt('moon', m.radiusKm * scale, 17, {
        name: m.name,
        catalog: primary ? 'belt' : 'moon',
        hasRings: false,
      }).group
    : new THREE.Group();
  const button = document.createElement('button');
  button.type = 'button';
  button.disabled = !m.radiusKm;
  button.textContent = m.name;
  button.setAttribute('aria-label', 'Inspect ' + m.name);
  button.onclick = () =>
    open({
      group: 'kuiper',
      name: system.host.name,
      system: true,
      ...(primary ? {} : { satellite: m.name }),
      wide: !!(m.id && m.id !== 901 && !primary),
      closeUp: true,
    });
  labels.append(button);
  const dot = document.createElement('i');
  marks.append(dot);
  const color = primary ? 0xffbd79 : m.id === 901 ? 0x8cddff : 0xa4cceb;
  const path = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: primary || m.id === 901 ? 0.72 : 0.36,
      depthWrite: false,
    }),
  );
  const period = m.periodDays ?? system.moons.find((moon) => moon.orbit?.massFraction)?.periodDays;
  return {
    bodyClass: 'moon' as const,
    mass: 0,
    group,
    pos: group.position,
    m,
    button,
    dot,
    path,
    period,
    epoch: -Infinity,
  };
}

// Paths use local coordinates so WebGL never subtracts two positions tens
// of AU from the Sun to resolve a moon a few kilometres across.
export class TnoView {
  readonly system: MoonSystem;
  private members: ReturnType<typeof buildMember>[];
  private marks = document.createElement('div');
  private center = document.createElement('i');
  private lastDraw = -Infinity;
  constructor(
    system: MoonSystem,
    root: THREE.Group,
    labels: HTMLElement,
    open: (focus: CatalogFocus) => void,
  ) {
    this.system = system;
    this.marks.className = 'system-markers';
    this.marks.setAttribute('aria-hidden', 'true');
    labels.before(this.marks);
    this.center.className = 'pair-center';
    this.marks.append(this.center);
    this.members = [system.primary, ...system.moons.filter(hasPath)].map((m) => {
      const item = buildMember(system, m, labels, this.marks, open);
      root.add(item.group, item.path);
      return item;
    });
  }

  update(
    bodies: CelestialBody[],
    sun: CelestialBody,
    day: number,
    focus: CatalogFocus,
    camera: THREE.PerspectiveCamera,
    settings: EngineSettings,
    width: number,
    height: number,
    belt?: BeltMotion,
  ) {
    const system = this.system;
    const origin = catalogPosition(system.host, day, undefined, belt).add(sun.pos);
    const projected = (p: THREE.Vector3) => {
      const v = p.clone().project(camera);
      const x = ((1 + v.x) * width) / 2,
        y = ((1 - v.y) * height) / 2;
      return { x, y, visible: v.z >= -1 && v.z <= 1 && x >= 0 && x < width && y >= 0 && y < height };
    };
    const center = projected(
      origin.clone().addScaledVector(system.primary.id ? pairCenter(day) : new THREE.Vector3(), scale),
    );
    this.center.hidden = !system.primary.id || !!focus.wide || !!focus.closeUp || !center.visible;
    if (!this.center.hidden) place(this.center, center.x, center.y);
    const { left, right } = systemViewport(this.marks.parentElement!);
    const labels: { x: number; y: number }[] = [];
    const now = performance.now();
    const refresh = now - this.lastDraw > 300 || settings.paused;
    for (const item of this.members) {
      const { m, button, dot, path, period } = item;
      const outer = !!m.id && m.id !== 999 && m.id !== 901;
      item.group.visible = !outer || !!focus.wide || !!focus.closeUp;
      if (!item.group.visible) {
        button.hidden = dot.hidden = true;
        path.visible = false;
        continue;
      }
      item.pos.copy(origin).addScaledVector(localKm(system, m, day), scale);
      path.visible = !!period && settings.showOrbits && !focus.closeUp;
      if (path.visible && period) {
        path.position.copy(origin);
        if (!Number.isFinite(item.epoch) || (refresh && m.id && Math.abs(day - item.epoch) > period * 0.5)) {
          // One revolution, sampled around the chosen epoch. Outer moons
          // have perturbed orbits, so the endpoints need not coincide.
          const points = [];
          for (let i = -64; i <= 64; i++)
            points.push(localKm(system, m, day + (period * i) / 128).multiplyScalar(scale));
          path.geometry.setFromPoints(points);
          path.geometry.computeBoundingSphere();
          item.epoch = day;
          this.lastDraw = now;
        }
      }
      const { x, y, visible } = projected(item.pos);
      button.hidden = dot.hidden = true;
      if (!visible || focus.closeUp) continue;
      const r =
        (height * camera.projectionMatrix.elements[5] * (m.radiusKm ?? 0) * scale) /
        (2 * item.pos.distanceTo(camera.position));
      if (r < 2) {
        dot.hidden = false;
        place(dot, x, y);
      }
      if (!settings.showLabels) continue;
      const pad = Math.min(69, m.name.length * 4.2 + 10);
      const labelX = THREE.MathUtils.clamp(x, left + pad, right - pad);
      if (Math.abs(labelX - x) > pad) continue;
      const sign = y < center.y ? -1 : 1;
      let ly = y + sign * (r + 14);
      const overlaps = (at: number) =>
        labels.some((l) => Math.abs(l.x - labelX) < 70 && Math.abs(l.y - at) < 22);
      if (overlaps(ly)) ly = y - sign * (r + 14);
      if (overlaps(ly)) continue;
      labels.push({ x: labelX, y: ly });
      button.hidden = false;
      place(button, labelX, ly);
    }
    updateBodyArt([...bodies, ...this.members], day / DAYS_PER_UNIT);
  }

  dispose() {
    this.marks.remove();
    for (const { group, path, button } of this.members) {
      group.removeFromParent();
      disposeBodyArt(group);
      path.removeFromParent();
      path.geometry.dispose();
      path.material.dispose();
      button.remove();
    }
  }
}
