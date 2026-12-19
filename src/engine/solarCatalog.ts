import * as THREE from 'three';
import { catalogEntries, centerOffset, groups, type CatalogEntry } from './catalog';
import { createBodyArt, disposeBodyArt, updateBodyArt } from './bodyArt';
import type { CelestialBody } from './orbitalEngine';
import type { CatalogFocus, CatalogGroup, EngineSettings } from '../types';
import { KM_PER_UNIT, UNITS_PER_AU, DAYS_PER_UNIT } from './solar';
import { beltMotion, catalogOrbit, catalogPosition, systemFor } from './tnoSystems';
import { plutoPosition } from './pluto';
import { CenterView } from './centerView';
import { solarCenter, type SolarCenter } from './solarCenter';
import { SunView } from './sunView';
import { moonState, planetaryCenter, type PlanetCenter } from './barycenters';
import { writeOrbitGuide } from './orbitGuide';
import { TnoView, systemTarget, systemFraming } from './tnoView';
import { solarFrame } from './solarRotation';

const moonSpan = [0, 0, 0, 410000, 26000, 2050000, 1600000, 640000, 430000];
const aliases = { main: 3.6, kuiper: 55 };
export const hostIndex = (group: CatalogGroup) => (typeof group === 'number' ? group : 0);

function cloud(group: CatalogGroup) {
  const list = catalogEntries(group);
  const size = list.length;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  const colors = new Float32Array(size * 3);
  const sizes = new Float32Array(size);
  const moon = typeof group === 'number';
  for (let i = 0; i < size; i++) {
    const shade = ((i * 17 + 11) % 37) / 37;
    const base = new THREE.Color(group === 'main' ? '#ffc27e' : moon ? '#ffead0' : '#7acaff');
    base
      .lerp(new THREE.Color('#ffffff'), shade * 0.6)
      .multiplyScalar(0.5 + shade * 0.5)
      .toArray(colors, 3 * i);
    sizes[i] = moon ? (i < 8 ? 5 : 2.4 + shade) : i < 4 ? 5 : 1.3 + shade * 1.3;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('diameter', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { intensity: { value: 1 }, pixel: { value: 1 } },
    vertexShader: `
      attribute float diameter;
      varying vec3 tint;
      uniform float pixel;
      void main() {
        tint=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=diameter*pixel;
      }`,
    fragmentShader: `
      varying vec3 tint;
      uniform float intensity;
      void main() {
        float radius=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,(1.-smoothstep(.15,.5,radius))*intensity);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return { points, list, lastDay: -Infinity };
}

function ellipse(item: CatalogEntry, active: boolean) {
  const path = [];
  for (let i = 0; i < 256; i++) {
    const e = (2 * Math.PI * i) / 256;
    path.push(
      item.p
        .clone()
        .multiplyScalar(Math.cos(e) - item.eccentricity)
        .addScaledVector(item.q, Math.sin(e)),
    );
  }
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(path),
    new THREE.LineBasicMaterial({
      color: active ? 0xffbd79 : 0x9cc6ef,
      opacity: active ? 0.78 : 0.31,
      transparent: true,
      depthWrite: false,
    }),
  );
}

function hostOf(group: CatalogGroup, bodies: CelestialBody[]) {
  return bodies.find((b) => b.solarIndex === hostIndex(group));
}

export function catalogFit(aspect: number, close: boolean) {
  return Math.max(1, (close ? 0.9 : 1.18) / aspect);
}

// Catalog bodies are evaluated around the independently integrated host.
// Only the inspected object needs a textured mesh. The other thousands share
// seven point buffers, with positions local to each planetary system.
export class SolarCatalog {
  readonly root = new THREE.Group();
  private layers = new Map<CatalogGroup, ReturnType<typeof cloud>>();
  private labels = document.createElement('div');
  private paths = new Map<CatalogEntry, ReturnType<typeof ellipse>>();
  private buttons = new Map<CatalogEntry, HTMLButtonElement>();
  private local?: TnoView;
  private measurement?: CenterView;
  private frame?: PlanetCenter;
  private solarFrame?: SolarCenter;
  private sunView?: SunView;
  get sunStats() {
    return this.solarFrame?.stats;
  }
  get centerStats() {
    return this.frame?.stats;
  }
  private art?: ReturnType<typeof createBodyArt>;
  private current: CatalogEntry | null = null;
  private group?: CatalogGroup;
  private positions = new THREE.Vector3();
  private open: (focus: CatalogFocus) => void;

  constructor(parent: THREE.Scene, container: HTMLElement, open: (focus: CatalogFocus) => void) {
    parent.add(this.root);
    this.labels.className = 'body-labels satellite-labels';
    container.appendChild(this.labels);
    this.open = open;
  }

  target(
    focus: CatalogFocus,
    bodies: CelestialBody[],
    days: number,
    aspect: number,
    reference: boolean,
    watchSun = false,
  ) {
    const { group } = focus;
    const host = hostOf(group, bodies);
    if (!host) return null;
    if (group === 0) {
      const frame = solarCenter(bodies, reference);
      if (!frame) return null;
      this.solarFrame = frame;
      // Look down the ecliptic pole. The Sun reaches 2.1 radii from the SSB
      // in DE440s. Keep room for the whole disk and allow larger edited orbits.
      const span = Math.max(3.1 * host.radius, frame.offset.length() + host.radius);
      return {
        look: frame.center,
        offset: new THREE.Vector3(0, 1, 0.08).setLength(span * 4.45 * systemFraming(aspect)),
        min: host.radius * 1.35 + frame.offset.length(),
      };
    }
    if (focus.center && typeof group === 'number') {
      const frame = planetaryCenter(focus, bodies, days);
      if (!frame) return null;
      this.frame = frame;
      const { center, pole, pair } = frame;
      const sun = bodies.find((b) => b.solarIndex === 0);
      const light = sun ? sun.pos.clone().sub(center).normalize() : new THREE.Vector3(0, 0, 1);
      const view = pole.clone();
      if (view.dot(light) < 0) view.negate();
      view.addScaledVector(light, focus.closeUp ? 0.98 : 0.48).normalize();
      const span = pair
        ? pair.axisKm * (1 + pair.eccentricity) + (pair.radiusKm ?? 0)
        : focus.wide && group !== 3
          ? Math.max(...catalogEntries(group).map((m) => m.axisKm * (1 + m.eccentricity)))
          : moonSpan[group];
      const range = focus.closeUp
        ? host.radius * (group === 3 ? 7.65 : group === 6 ? 9.7 : 6.7)
        : (span * 5.2) / KM_PER_UNIT;
      return {
        look: center,
        offset: view.multiplyScalar(range * systemFraming(aspect)),
        min: host.radius * 1.35 + frame.offset.length(),
      };
    }
    if (group === 3) return null;
    const moon = typeof group === 'number';
    const belt = moon ? undefined : beltMotion(days, reference, watchSun);
    const scale = belt?.scale ?? 1;
    if (focus.system) {
      const system = group === 'kuiper' && systemFor(focus.name);
      return system ? systemTarget(system, focus, host.pos, days, aspect, belt) : null;
    }
    const list = catalogEntries(group);
    const item = focus.name ? list.find((m) => m.name === focus.name) : null;
    if (focus.name && !item) return null;
    const center = host.pos.clone().add(centerOffset(group, days));
    const close = !!(item?.radiusKm && focus.closeUp);
    let span: number;
    if (close && item) {
      center.add(catalogPosition(item, days, this.positions, belt));
      if (item.name === 'Pluto') center.addScaledVector(plutoPosition(999, days), 1 / KM_PER_UNIT);
      span = (item.radiusKm! / KM_PER_UNIT) * 12;
    } else {
      if (item && group === 'kuiper') {
        // Frame both ends of eccentric orbits like Sedna's, whose far end
        // is over thirteen times farther from the Sun than its near end.
        const orbit = catalogOrbit(item, days);
        center.addScaledVector(orbit.p, -orbit.eccentricity * scale);
        span = orbit.axisKm / KM_PER_UNIT;
      } else if (item) span = (item.axisKm * (1 + item.eccentricity)) / KM_PER_UNIT;
      else if (moon)
        span =
          (focus.wide ? Math.max(...list.map((e) => e.axisKm * (1 + e.eccentricity))) : moonSpan[group]) /
          KM_PER_UNIT;
      else span = aliases[group] * UNITS_PER_AU;
      span *= moon ? 4.15 : 3.65 * scale;
    }
    const view = new THREE.Vector3(-0.32, 0.58, 0.75).normalize();
    if (close) {
      const sun = bodies.find((b) => b.solarIndex === 0);
      if (sun) view.add(sun.pos.clone().sub(center).normalize().multiplyScalar(1.3)).normalize();
    } else if (moon) {
      const pole = solarFrame(group).axis;
      const tangent = new THREE.Vector3(1, 0, 0).cross(pole).normalize();
      view.copy(pole).multiplyScalar(0.82).addScaledVector(tangent, 0.57).normalize();
    }
    return {
      look: center,
      offset: view.multiplyScalar(span * catalogFit(aspect, close)),
      min: close ? span / 6 : host.radius * 1.25,
    };
  }

  private clearDetails() {
    this.local?.dispose();
    this.local = undefined;
    if (this.art) {
      this.root.remove(this.art.group);
      disposeBodyArt(this.art.group);
      this.art = undefined;
    }
    for (const line of this.paths.values()) {
      this.root.remove(line);
      line.material.dispose();
      line.geometry.dispose();
    }
    this.paths.clear();
    this.buttons.clear();
    this.labels.replaceChildren();
    this.current = null;
    this.group = undefined;
  }

  private details(
    group: CatalogGroup,
    item: CatalogEntry | null,
    list: readonly CatalogEntry[],
    days: number,
  ) {
    this.clearDetails();
    this.current = item && catalogOrbit(item, days);
    this.group = group;
    const moon = typeof group === 'number';
    for (const entry of item ? [item] : list.slice(0, moon ? 8 : 4)) {
      if (moon || item) {
        const line = ellipse(catalogOrbit(entry, days), entry === item);
        this.root.add(line);
        this.paths.set(entry, line);
      }
      const button = document.createElement('button');
      button.textContent = entry.name;
      button.type = 'button';
      button.setAttribute('aria-label', 'Locate ' + entry.name);
      button.onclick = () => this.open({ group, name: entry.name });
      this.buttons.set(entry, button);
      this.labels.append(button);
    }
    if (item?.radiusKm) {
      this.art = createBodyArt('moon', item.radiusKm / KM_PER_UNIT, 17, {
        name: item.name,
        catalog: moon ? 'moon' : 'belt',
        hasRings: false,
      });
      this.root.add(this.art.group);
    }
  }

  private clearMeasurement() {
    this.frame = undefined;
    this.measurement?.dispose();
    this.measurement = undefined;
  }

  private clearSun() {
    this.solarFrame = undefined;
    this.sunView?.dispose();
    this.sunView = undefined;
  }

  hide() {
    this.clearMeasurement();
    this.clearSun();
    this.root.visible = false;
    if (this.group !== undefined || this.local) this.clearDetails();
  }

  update(
    bodies: CelestialBody[],
    days: number,
    focus: CatalogFocus | null,
    camera: THREE.PerspectiveCamera,
    range: number,
    settings: EngineSettings,
    reference = false,
  ) {
    this.root.visible = true;
    const width = this.labels.clientWidth,
      height = this.labels.clientHeight;
    const labels: { x: number; y: number }[] = [];
    camera.updateMatrixWorld();
    // Hiding markers must not move a planet to the center of its system.
    // The integrated pos and the gravitational forces remain untouched.
    for (const b of bodies) {
      const i = b.solarIndex;
      if (i === 4 || i === 5 || i === 6 || i === 7 || i === 8)
        b.group.position.copy(b.pos).add(centerOffset(i, days));
    }
    if (focus?.group === 0 && this.solarFrame) {
      if (this.frame) this.clearMeasurement();
      if (!this.sunView) this.sunView = new SunView(this.labels);
      this.sunView.update(this.solarFrame, days, focus.sunYears ?? 30, camera, settings, width, height);
    } else if (this.sunView || this.solarFrame) this.clearSun();
    if (focus?.center && this.frame) {
      if (!this.measurement) this.measurement = new CenterView(this.root, this.labels);
      this.measurement.update(this.frame, focus, days, camera, settings, width, height);
      if (focus.group === 3) {
        for (const b of bodies)
          if (b.solarIndex === 3 || b.solarIndex === 9) {
            b.displayRadius = b.radius;
            b.group.scale.setScalar(b.radius / b.initialRadius);
          }
      }
    } else if (this.measurement || this.frame) this.clearMeasurement();
    const belts = beltMotion(days, reference, settings.watchSun);
    if (focus?.system) {
      const system = systemFor(focus.name);
      const sun = hostOf('kuiper', bodies);
      if (system && sun) {
        if (this.local?.system !== system) {
          this.clearDetails();
          for (const layer of this.layers.values()) layer.points.visible = false;
          this.local = new TnoView(system, this.root, this.labels, this.open);
        }
        this.local.update(bodies, sun, days, focus, camera, settings, width, height, belts);
        return;
      }
    }
    if (this.local) this.clearDetails();
    let active: CatalogGroup | undefined;
    for (const group of groups) {
      const moon = typeof group === 'number';
      const host = hostOf(group, bodies);
      const selected = focus?.group === group;
      const distance = host ? camera.position.distanceTo(host.pos) : Infinity;
      const layerOn = moon ? settings.showMoons : group === 'main' ? settings.mainBelt : settings.kuiperBelt;
      let layer = this.layers.get(group);
      if (
        !host ||
        !layerOn ||
        (focus?.center && !selected) ||
        (!selected && (moon ? distance > 45 : range < 8))
      ) {
        if (layer) layer.points.visible = false;
        continue;
      }
      if (!layer) {
        layer = cloud(group);
        this.layers.set(group, layer);
        this.root.add(layer.points);
      }
      const { points, list } = layer;
      const origin = moon ? host.group.position : host.pos;
      const belt = moon ? undefined : belts;
      const scale = belt?.scale ?? 1;
      const phaseDay = belt?.phaseDay ?? days;
      if (moon) {
        // Do not let an enlarged disk obscure close-in satellites.
        if (selected || range < 3) {
          host.displayRadius = host.radius;
          host.group.scale.setScalar(host.radius / host.initialRadius);
        }
      }
      points.position.copy(origin);
      points.scale.setScalar(scale);
      points.visible = !focus?.closeUp && (!moon || distance > host.radius * 2) && !this.frame?.pair;
      points.material.uniforms.pixel.value = Math.min(devicePixelRatio, 2);
      points.material.uniforms.intensity.value = selected
        ? 0.86
        : moon
          ? 0.62
          : group === 'main'
            ? Math.min(0.43, Math.max(0.06, 300 / range))
            : 0.52;
      // On very wide orbits the belts collapse to a handful of pixels.
      // Compensate for additive blending as their projected area shrinks.
      if (!moon) points.material.uniforms.intensity.value *= Math.min(1, (9000 / range) ** 2);
      if (points.visible && (moon || Math.abs(layer.lastDay - phaseDay) > (group === 'main' ? 0.04 : 0.3))) {
        const pos = points.geometry.getAttribute('position');
        for (let i = 0; i < list.length; i++) {
          const p = catalogPosition(list[i], phaseDay, this.positions);
          pos.setXYZ(i, p.x, p.y, p.z);
        }
        pos.needsUpdate = true;
        layer.lastDay = phaseDay;
      }

      const overview = group === 'kuiper' && !focus && range > 55 * UNITS_PER_AU * scale;
      if (
        !overview &&
        !selected &&
        (focus || !moon || distance > (moonSpan[group] * 8) / KM_PER_UNIT || distance < host.radius * 40)
      )
        continue;
      active = group;
      const item = focus?.name ? (list.find((m) => m.name === focus.name) ?? null) : null;
      if (group !== this.group || (item && catalogOrbit(item, days)) !== this.current)
        this.details(group, item, list, days);
      if (this.art && item) {
        const obj = this.art.group;
        catalogPosition(item, days, obj.position, belt).add(origin);
        if (item.name === 'Pluto') obj.position.addScaledVector(plutoPosition(999, days), 1 / KM_PER_UNIT);
        // Approximate synchronous orientation for large regular satellites.
        if (moon && item.periodDays < 40) {
          const state = moonState(group, item, days);
          const pole = state ? state.r.cross(state.v).normalize() : item.p.clone().cross(item.q).normalize();
          const inward = origin.clone().sub(obj.position).normalize();
          obj.setRotationFromMatrix(new THREE.Matrix4().makeBasis(pole.clone().cross(inward), pole, inward));
        }
        const d = camera.position.distanceTo(obj.position);
        obj.scale.setScalar(
          settings.trueSize || focus?.closeUp || focus?.center
            ? 1
            : Math.max(1, Math.min(item.axisKm * 0.035, d * KM_PER_UNIT * 0.009) / item.radiusKm!),
        );
        updateBodyArt(
          [...bodies, { bodyClass: 'moon', mass: 0, group: obj, pos: obj.position }],
          days / DAYS_PER_UNIT,
        );
      }
      if (moon && !item) {
        const p = origin.clone().project(camera);
        labels.push({ x: ((p.x + 1) * width) / 2, y: ((1 - p.y) * height) / 2 + 18 });
      }
      if (group === 'kuiper' && settings.showLabels && !focus?.closeUp) {
        // Leave the planets and their labels unobstructed as the camera turns.
        for (const body of bodies) {
          const p = this.positions.copy(body.pos).project(camera);
          if (p.z < -1 || p.z > 1) continue;
          const x = ((p.x + 1) * width) / 2;
          const y = ((1 - p.y) * height) / 2;
          labels.push({ x, y }, { x, y: y - 28 }, { x, y: y + 28 });
        }
      }
      for (const [entry, button] of this.buttons) {
        const line = this.paths.get(entry);
        if (line) {
          const pair = this.frame?.pair === entry ? this.frame : undefined;
          line.position.copy(pair?.center ?? origin);
          if (!moon) line.scale.setScalar(scale);
          line.visible = settings.showOrbits && !focus?.closeUp;
          if (line.visible && moon) {
            const state = moonState(group, entry, days);
            line.scale.setScalar(1 - (pair?.fraction ?? 0));
            if (state) {
              line.visible = writeOrbitGuide(
                state.r,
                state.v,
                state.mu,
                line.geometry.getAttribute('position') as THREE.BufferAttribute,
                1 / KM_PER_UNIT,
              );
              line.frustumCulled = false;
            }
          }
        }
        button.hidden = true;
        if (!settings.showLabels || focus?.closeUp || (overview && entry.name !== 'Pluto')) continue;
        const p = catalogPosition(entry, days, this.positions, belt).add(origin).project(camera);
        const markerX = ((p.x + 1) * width) / 2;
        let y = ((1 - p.y) * height) / 2 + 18;
        // Nudge the overview label past the side controls without moving
        // its marker. Skip the label if the marker is behind a toolbar.
        const side = overview && width > 565 && Math.abs(y - height / 2) < 180;
        const x = side ? THREE.MathUtils.clamp(markerX, 106, width - 106) : markerX;
        const overlaps = (l: { x: number; y: number }) => Math.abs(l.x - x) < 77 && Math.abs(l.y - y) < 23;
        if (item && group === 'kuiper' && labels.some(overlaps)) y -= 36;
        if (
          Math.abs(markerX - x) > 30 ||
          p.z > 1 ||
          p.z < -1 ||
          x < 32 ||
          x > width - 32 ||
          y < 80 ||
          y > height - 80 ||
          labels.some(overlaps)
        )
          continue;
        labels.push({ x, y });
        button.hidden = false;
        button.style.transform =
          'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-50%)';
      }
    }
    if (active === undefined && this.group !== undefined) this.clearDetails();
  }

  dispose() {
    this.clearMeasurement();
    this.clearSun();
    this.clearDetails();
    this.labels.remove();
    for (const { points } of this.layers.values()) {
      points.geometry.dispose();
      points.material.dispose();
    }
    this.root.removeFromParent();
  }
}
