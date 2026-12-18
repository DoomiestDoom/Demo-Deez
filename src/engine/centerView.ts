import * as THREE from 'three';
import { moonState, type PlanetCenter } from './barycenters';
import { writeOrbitGuide } from './orbitGuide';
import { satellitePosition } from './catalog';
import { KM_PER_UNIT } from './solar';
import type { CatalogFocus, EngineSettings } from '../types';

function path(color: number, overlay: boolean, loop: boolean) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array((loop ? 256 : 512) * 3), 3).setUsage(THREE.DynamicDrawUsage),
  );
  const material = new THREE.LineBasicMaterial({
    color,
    opacity: overlay ? 0.95 : 0.72,
    transparent: true,
    depthWrite: false,
    depthTest: !overlay,
  });
  const line = loop ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
  line.frustumCulled = false;
  line.renderOrder = overlay ? 10 : 1;
  return line;
}

function place(
  node: HTMLElement,
  pos: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
) {
  const p = pos.clone().project(camera);
  node.hidden = Math.abs(p.z) > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1;
  if (!node.hidden)
    node.style.transform =
      'translate3d(' +
      (((p.x + 1) * width) / 2).toFixed(2) +
      'px,' +
      (((1 - p.y) * height) / 2).toFixed(2) +
      'px,0) translate(-50%,-50%)';
}

// A separate layer for measurements. Only the gold diagnostic overlay can
// be magnified. The camera target, planet meshes and moon paths never are.
export class CenterView {
  private marks = document.createElement('div');
  private marker = document.createElement('i');
  private planet = document.createElement('i');
  private moon = document.createElement('i');
  private moonOrbit = path(0x93dafa, false, true);
  private planetOrbit = path(0xffc477, true, true);
  private trace = path(0xffc477, true, false);
  private history: { day: number; offset: THREE.Vector3 }[] = [];
  private key = '';
  constructor(root: THREE.Group, labels: HTMLElement) {
    this.marks.className = 'system-markers center-markers';
    this.marks.setAttribute('aria-hidden', 'true');
    this.marker.className = 'pair-center';
    this.planet.className = 'planet-center';
    this.marks.append(this.marker, this.planet, this.moon);
    labels.before(this.marks);
    root.add(this.moonOrbit, this.planetOrbit, this.trace);
  }

  update(
    state: PlanetCenter,
    focus: CatalogFocus,
    day: number,
    camera: THREE.PerspectiveCamera,
    settings: EngineSettings,
    width: number,
    height: number,
  ) {
    const { group, center, offset, stats, lunar, pair, fraction } = state;
    const key = group + '/' + (pair?.name ?? '');
    if (key !== this.key) {
      this.history = [];
      this.key = key;
    }
    this.moonOrbit.visible = this.planetOrbit.visible = this.trace.visible = false;
    this.planet.hidden = this.moon.hidden = true;
    this.marker.className = focus.closeUp ? 'pair-center' : 'pair-center distant';
    place(this.marker, center, camera, width, height);
    if (lunar && !focus.closeUp) {
      this.moonOrbit.position.copy(center);
      this.moonOrbit.visible =
        settings.showOrbits &&
        writeOrbitGuide(
          lunar.r,
          lunar.v,
          lunar.mu * settings.gravityG,
          this.moonOrbit.geometry.getAttribute('position') as THREE.BufferAttribute,
          1 - fraction,
        );
      const moon = center.clone().addScaledVector(lunar.r, 1 - fraction);
      if (moon.distanceTo(camera.position) * 0.003 > 1737.4 / KM_PER_UNIT)
        place(this.moon, moon, camera, width, height);
    }
    if (pair && !focus.closeUp) {
      const moon = center.clone().addScaledVector(satellitePosition(pair, day), 1 - fraction);
      const pixels =
        (height * camera.projectionMatrix.elements[5] * (pair.radiusKm ?? 0)) /
        (2 * moon.distanceTo(camera.position) * KM_PER_UNIT);
      if (pixels < 2) place(this.moon, moon, camera, width, height);
    }
    const magnification = stats.magnification;
    if (focus.closeUp) {
      const point = center.clone().addScaledVector(offset, magnification);
      place(this.planet, point, camera, width, height);
    }
    if (lunar || pair) {
      if (!settings.showOrbits || !focus.closeUp) return;
      const orbit = lunar ?? moonState(group, pair!, day);
      this.planetOrbit.position.copy(center);
      const attribute = this.planetOrbit.geometry.getAttribute('position') as THREE.BufferAttribute;
      const factor = -fraction * magnification;
      if (orbit) {
        this.planetOrbit.visible = writeOrbitGuide(
          orbit.r,
          orbit.v,
          orbit.mu * (lunar ? settings.gravityG : 1),
          attribute,
          lunar ? factor : factor / KM_PER_UNIT,
        );
      } else if (pair) {
        for (let i = 0; i < attribute.count; i++) {
          const e = (2 * Math.PI * i) / attribute.count;
          const p = pair.p
            .clone()
            .multiplyScalar(Math.cos(e) - pair.eccentricity)
            .addScaledVector(pair.q, Math.sin(e));
          attribute.setXYZ(i, p.x * factor, p.y * factor, p.z * factor);
        }
        attribute.needsUpdate = true;
        this.planetOrbit.visible = true;
      }
      return;
    }
    // Several moons generally produce a non-repeating path. Draw only
    // previously evaluated positions and break the trail on calendar jumps.
    const span = stats.periodDays;
    const history = this.history;
    const last = history.at(-1);
    if (last && (day < last.day || day - last.day > span / 20)) history.length = 0;
    if (!history.length || !last || day - last.day > span / 490) history.push({ day, offset });
    while (history.length > 510 || day - history[0].day > span) history.shift();
    if (!focus.closeUp || !settings.showOrbits || history.length < 2) return;
    this.trace.position.copy(center);
    const attr = this.trace.geometry.getAttribute('position');
    for (let i = 0; i <= history.length; i++) {
      const pos = history[i]?.offset ?? offset;
      attr.setXYZ(i, pos.x * magnification, pos.y * magnification, pos.z * magnification);
    }
    attr.needsUpdate = true;
    this.trace.geometry.setDrawRange(0, history.length + 1);
    this.trace.visible = true;
  }

  dispose() {
    this.marks.remove();
    for (const line of [this.moonOrbit, this.planetOrbit, this.trace]) {
      line.removeFromParent();
      line.geometry.dispose();
      line.material.dispose();
    }
  }
}
