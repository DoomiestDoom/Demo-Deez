import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { framing, resizeOverview } from '../src/engine/presets.ts';
import { UNITS_PER_AU, solarRadius } from '../src/engine/solar.ts';

const phone = 390 / 844;
const landscape = 844 / 390;
const fold = 818 / 880;

test('upright framing fits the outer and inner orbits across phone and tablet screens', () => {
  for (const aspect of [0.32, 344 / 882, phone, 320 / 568, 0.799, 0.801, fold, 1, landscape]) {
    for (const [view, radiusAU] of [
      ['angled', 30.5],
      ['inner', 1.675],
    ]) {
      const camera = new PerspectiveCamera(31, aspect, 0.1, 320000);
      camera.position.copy(framing('solar', aspect, view));
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      let extent = 0;
      for (let i = 0; i < 360; i++) {
        const angle = (2 * Math.PI * i) / 360;
        const point = new Vector3(Math.sin(angle), 0, Math.cos(angle))
          .multiplyScalar(radiusAU * UNITS_PER_AU)
          .project(camera);
        assert.ok(Math.abs(point.x) < 0.9 && Math.abs(point.y) < 0.9, view + ' at ' + aspect);
        extent = Math.max(extent, Math.abs(point.x));
      }
      if (aspect < 1) assert.ok(extent > 0.7);
    }
  }
});

test('automatic views adapt to orientation while manual views retain heading and zoom', () => {
  for (const id of ['solar', 'orrery', 'figure8', 'galaxy']) {
    for (const view of ['angled', 'inner', 'top', 'ecliptic']) {
      const offset = framing(id, phone, view);
      resizeOverview(offset, id, phone, landscape);
      assert.ok(offset.distanceTo(framing(id, landscape, view)) < 1e-8);
    }
    const custom = new Vector3(1, -0.45, 0.7).setLength(framing(id, phone).length() * 0.78);
    const offset = custom.clone();
    let from = phone;
    for (const to of [0.799, 0.801, fold, landscape, phone]) {
      resizeOverview(offset, id, from, to);
      assert.ok(offset.angleTo(custom) < 1e-6);
      assert.ok(Math.abs(offset.length() / framing(id, to).length() - 0.78) < 1e-10);
      from = to;
    }
    assert.ok(offset.distanceTo(custom) < 1e-8);
  }
});

test('portrait magnification only raises the distant Sun and outer planet display caps', () => {
  for (let i = 0; i < 10; i++) {
    assert.equal(solarRadius(i, 0.001, 100, phone), solarRadius(i, 0.001, 100, landscape));
    const increased = solarRadius(i, 0.001, 5000, phone) > solarRadius(i, 0.001, 5000, landscape);
    assert.equal(increased, i === 0 || (i >= 5 && i <= 8));
  }
});
