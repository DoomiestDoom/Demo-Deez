import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, PerspectiveCamera } from 'three';
import { PlanetPaths } from '../src/engine/planetPaths.ts';
import { MAX_DAY, MIN_DAY, PlanetCalendar } from '../src/engine/calendar.ts';
import { flightFraming, flightSpan, inFlight, sampleTrack } from '../src/engine/flightPaths.ts';
import { translation } from '../src/engine/galactic.ts';
import { UNITS_PER_AU } from '../src/engine/solar.ts';

const paths = new PlanetPaths(
  new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url))),
);
const scopes = ['all', 'inner', 'outer', 1, 2, 3, 4, 5, 6, 7, 8];

test('the Sun and all eight planets share the same Galactic drift at each sampled date', () => {
  assert.ok(Math.abs(flightSpan('inner').length / UNITS_PER_AU - 53) < 0.1);
  for (const day of [MIN_DAY, MIN_DAY + 0.375, 0, MAX_DAY]) {
    const span = flightSpan('all').days;
    const history = Math.min(span, day - MIN_DAY);
    const track = new Float32Array(9);
    for (let i = 0; i <= 8; i++) {
      const head = paths.positionAt(i, day);
      sampleTrack(paths, i, day, span, track, head);
      for (const [k, dt] of [-history, -history / 2, 0].entries()) {
        const expected = paths.positionAt(i, day + dt).add(translation(dt, day));
        const error = expected.distanceTo(new Vector3().fromArray(track, k * 3));
        assert.ok(error < 1e-6 * Math.max(1, expected.length()));
      }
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
