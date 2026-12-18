import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PlanetPaths } from '../src/engine/planetPaths.ts';
import { LAST_DAY, MAX_DAY, MIN_DAY, PlanetCalendar } from '../src/engine/calendar.ts';
import { flightFraming, flightSpan, inFlight, sampleTrack } from '../src/engine/flightPaths.ts';
import { translation } from '../src/engine/galactic.ts';
import { UNITS_PER_AU } from '../src/engine/solar.ts';

const paths = new PlanetPaths(
  new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url))),
);
const scopes = ['all', 'inner', 'outer', 1, 2, 3, 4, 5, 6, 7, 8];

test('the Sun and all eight planets share the same Galactic drift at each sampled date', () => {
  assert.ok(Math.abs(flightSpan('inner').length / UNITS_PER_AU - 53) < 0.1);
  for (const day of [MIN_DAY, MIN_DAY + 0.375, 0, MAX_DAY, MAX_DAY + 100, 365.25e9, LAST_DAY]) {
    const span = flightSpan('all').days;
    const history = Math.min(span, day - MIN_DAY);
    const track = new Float32Array(9);
    for (let i = 0; i <= 8; i++) {
      const head = paths.positionAt(i, day);
      sampleTrack(paths, i, day, span, track, head);
      for (const [k, dt] of [-history, -history / 2, 0].entries()) {
        const time = day + dt;
        const expected = paths.positionAt(i, time).add(translation(time - day, day));
        const error = expected.distanceTo(new Vector3().fromArray(track, k * 3));
        assert.ok(error < 1e-6 * Math.max(1, expected.length()));
      }
    }
  }
});

test('narrow trails fit the selected Galactic direction even after millions of years', () => {
  for (const day of [35e6 * 365.25, 365.25e9, LAST_DAY]) {
    const { days } = flightSpan(8, day);
    const { position, target, up, fov, distance } = flightFraming(8, 'along', 0.45, day);
    const camera = new PerspectiveCamera(fov, 0.45, distance * 0.001, distance * 120);
    camera.position.copy(position);
    camera.up.copy(up);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const track = new Float32Array(51);
    sampleTrack(paths, 8, day, days, track, paths.positionAt(8, day));
    for (let i = 0; i < track.length; i += 3) {
      const p = new Vector3().fromArray(track, i).project(camera);
      assert.ok(p.toArray().every((v) => Math.abs(v) < 1));
    }
  }
});

test('all scopes frame the selected bodies and their history in landscape and portrait', () => {
  for (const scope of scopes) {
    const { days } = flightSpan(scope);
    const indices = Array.from({ length: 10 }, (_, i) => i).filter((i) => inFlight(scope, i));
    assert.deepEqual(
      indices,
      typeof scope === 'number'
        ? [0, scope]
        : scope === 'inner'
          ? [0, 1, 2, 3, 4]
          : scope === 'outer'
            ? [0, 5, 6, 7, 8]
            : [0, 1, 2, 3, 4, 5, 6, 7, 8],
    );
    const points = indices.flatMap((i) => {
      const out = new Float32Array(51);
      sampleTrack(paths, i, MAX_DAY, days, out, paths.positionAt(i, MAX_DAY));
      return Array.from({ length: 17 }, (_, j) => new Vector3().fromArray(out, j * 3));
    });
    for (const aspect of [0.45, 0.98, 1, 1.6, 2.2])
      for (const angle of ['perspective', 'side', 'along']) {
        const { position, target, up, fov, distance } = flightFraming(scope, angle, aspect);
        const camera = new PerspectiveCamera(fov, aspect, distance * 0.001, distance * 120);
        camera.position.copy(position);
        camera.up.copy(up);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        for (const point of points) {
          const p = point.clone().project(camera);
          assert.ok(
            [p.x, p.y, p.z].every((v) => Math.abs(v) < 1),
            [scope, angle, aspect, p.x, p.y, p.z].join(' '),
          );
        }
      }
  }
});

test('orbiting and zooming keep the current Solar System barycenter at screen center', () => {
  for (const scope of scopes) {
    const { days, radius } = flightSpan(scope);
    for (const aspect of [0.45, 1.6])
      for (const angle of ['perspective', 'side', 'along']) {
        const frame = flightFraming(scope, angle, aspect);
        const near = Math.min(0.001 * frame.distance, 0.1 * frame.minDistance);
        const camera = new PerspectiveCamera(frame.fov, aspect, near, 120 * frame.distance);
        camera.position.copy(frame.position);
        camera.up.copy(frame.up);
        const orbit = new OrbitControls(camera);
        orbit.target.copy(frame.target);
        orbit.enablePan = false;
        orbit.minDistance = frame.minDistance;
        orbit.autoRotate = true;
        orbit.autoRotateSpeed = 15;
        for (const day of [MIN_DAY, 0, MAX_DAY]) {
          orbit.update(1);
          camera.updateMatrixWorld();
          const origin = new Vector3().project(camera);
          assert.ok(Math.hypot(origin.x, origin.y) < 1e-9);
          for (let i = 0; i <= 8; i++) {
            if (!inFlight(scope, i)) continue;
            const track = new Float32Array(6);
            sampleTrack(paths, i, day, days, track, paths.positionAt(i, day));
            const head = new Vector3().fromArray(track, 3).project(camera);
            assert.ok(head.toArray().every((v) => Math.abs(v) < 1));
          }
        }
        // Even Neptune's full broadside history must allow a close-up.
        orbit.maxDistance = frame.minDistance;
        orbit.update(1);
        camera.updateMatrixWorld();
        assert.ok(2 * orbit.getDistance() * Math.tan((frame.fov * Math.PI) / 360) < radius);
        const pivot = new Vector3().project(camera);
        assert.ok(Math.hypot(pivot.x, pivot.y) < 1e-9 && Math.abs(pivot.z) < 1);
      }
  }
});
