import test from 'node:test';
import assert from 'node:assert/strict';
import { assembleVisit, MULTIPLES } from '../src/engine/multipleSystems.ts';
import { multipleDestination, SYSTEM_EPOCH_JD } from '../src/engine/stellarTravel.ts';
import { orbitPosition } from '../src/engine/exoDynamics.ts';
import { previewSample, previewTarget } from '../src/engine/orbitPreview.ts';
import { AU_KM } from '../src/engine/solarData.ts';

function* previews() {
  for (const data of MULTIPLES) {
    const model = assembleVisit(multipleDestination(data).host).hierarchy;
    for (const scope of [undefined, ...model.scopes]) {
      yield { model, scope, ...previewTarget(model, scope) };
    }
  }
}

test('preview follows the selected pair or the shortest local planet orbit', () => {
  let pairs = 0, planets = 0, circular = 0;
  for (const { model, scope, path, label, illustrative } of previews()) {
    const group = scope?.group ?? model.root;
    if (scope?.kind === 'planets') {
      assert.equal(path, group.orbits.toSorted((a, b) => a.period - b.period)[0]);
      assert.equal(label, path.planet.name);
      assert.equal(illustrative, !path.phaseKnown);
      planets++;
    } else {
      assert.equal(path, group.path);
      assert.equal(illustrative, !!group.pair.orbit.illustrative);
      pairs++;
    }
    if (path.ecc === 0) {
      const start = previewSample(path, SYSTEM_EPOCH_JD, 0);
      const later = previewSample(path, SYSTEM_EPOCH_JD, 0.37);
      assert.equal(start.closest, null);
      assert.equal(start.farthest, null);
      assert.equal(start.separation, later.separation);
      assert.equal(start.speed, later.speed);
      assert.notEqual(start.x, later.x);
      circular++;
    }
  }
  assert.deepEqual([pairs, planets, circular], [51, 10, 4]);
});

test('closest and farthest land on the apsides within one preview, including at distant dates', () => {
  for (const { model, scope, path } of previews()) {
    if (!path.ecc) continue;
    for (const jd of [2396758.5, SYSTEM_EPOCH_JD, path.epoch, 2 ** 52]) {
      const start = previewSample(path, jd, 0);
      assert.deepEqual(start, previewSample(path, jd, 1));
      const { closest, farthest } = start;
      assert.ok(closest >= 0 && closest < 1 && farthest >= 0 && farthest < 1);
      assert.ok(Math.abs(Math.abs(closest - farthest) - 0.5) < 1e-14);
      const near = previewSample(path, jd, closest);
      const far = previewSample(path, jd, farthest);
      assert.ok(near.speed > far.speed);
      assert.ok(Math.abs((near.speed * near.separation) / (far.speed * far.separation) - 1) < 1e-13);
      for (const [f, reading, sign] of [[closest, near, 1], [farthest, far, -1]]) {
        const expected = path.axis * (1 - sign * path.ecc);
        assert.ok(Math.abs(reading.separation / expected - 1) < 1e-13);
        assert.ok(Math.abs(reading.y) < 1e-13 && sign * reading.x > 0);
        if (scope?.kind === 'planets') continue;
        model.update(jd, f * path.period);
        const [a, b] = (scope?.group ?? model.root).children;
        assert.ok(Math.abs(a.center.distanceTo(b.center) / expected - 1) < 1e-10);
      }
    }
  }
});

test('diagram positions and relative speeds match the moving 3D fit between jumps', () => {
  for (const { path } of previews()) {
    const at = (t) => orbitPosition(path, SYSTEM_EPOCH_JD, undefined, t);
    for (let i = 0; i < 64; i++) {
      const f = i / 64, time = f * path.period;
      const { x, y, separation, speed } = previewSample(path, SYSTEM_EPOCH_JD, f);
      const point = path.p.clone().multiplyScalar(x)
        .addScaledVector(path.q, y / Math.sqrt(1 - path.ecc ** 2));
      assert.ok(point.distanceTo(at(time)) < path.axis * 1e-12);
      assert.ok(Math.abs(point.length() / separation - 1) < 1e-12);
      const dt = 1e-6 * path.period;
      const measured = at(time + dt).distanceTo(at(time - dt)) * AU_KM / (2 * dt * 86400);
      assert.ok(Math.abs(measured / speed - 1) < 1e-7);
    }
  }
});
