import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { flyby } from '../src/engine/tourCamera.ts';
import { discoveries, getTourCatalog } from '../src/engine/tourCatalog.ts';
import { tourTarget } from '../src/engine/tourTarget.ts';

test('the daily pick changes at local midnight, including across clock changes', () => {
  const pick = (day) => discoveries(new Date(2026, 11, day))[0].id;
  assert.equal(pick(18), 'planet/Kepler-16 b');
  assert.equal(pick(19), 'solar/Saturn');
  assert.equal(pick(20), 'planet/TRAPPIST-1 e');
  for (const [month, day] of [[2, 8], [10, 1], [11, 31]]) {
    const start = discoveries(new Date(2026, month, day));
    assert.equal(discoveries(new Date(2026, month, day, 23, 59, 59))[0], start[0]);
    assert.equal(discoveries(new Date(2026, month, day + 1))[0], start[1]);
  }
});

test('one cycle visits every featured destination once, alternating near and far', () => {
  const cycle = discoveries(new Date(2026, 11, 19));
  const featured = getTourCatalog().filter((d) => d.featured);
  assert.equal(cycle.length, 22);
  assert.deepEqual(new Set(cycle), new Set(featured));
  for (const [i, subject] of cycle.entries()) {
    assert.equal(discoveries(new Date(2026, 11, 19 + i))[0], subject);
    const local = subject.system === 'Solar System';
    assert.equal(local, i % 2 === 0, subject.id);
    const target = tourTarget(subject);
    if (target.kind === 'body') assert.equal(target.index, subject.solarIndex);
    else if (target.kind === 'catalog') assert.equal(target.focus.satellite ?? target.focus.name, subject.title);
    else {
      assert.equal(target.kind, 'visit');
      assert.equal(target.focus, subject.planet ?? subject.title);
    }
  }
  assert.equal(discoveries(new Date(2026, 11, 19 + cycle.length))[0], cycle[0]);
});

test('discovery portraits frame complete disks and Saturn’s outer rings throughout the drift', () => {
  const camera = new PerspectiveCamera();
  const point = new Vector3();
  for (const type of ['world', 'rings', 'star']) {
    const rings = type === 'rings';
    const shot = flyby(101, 0, type);
    for (const aspect of [320 / 640, 390 / 844, 1, 1.1, 1366 / 768, 844 / 390]) {
      for (const drift of [-1, 0, 1]) {
        shot.sample(camera, aspect, rings ? 0.14 + 0.11 * drift : 0.56 + 0.15 * drift, true);
        for (let i = 0; i < 64; i++) {
          const angle = (Math.PI * i) / 32;
          if (rings) point.set(2.45 * Math.cos(angle), 0, 2.45 * Math.sin(angle));
          else point.set(Math.cos(angle), Math.sin(angle), 0).applyQuaternion(camera.quaternion);
          point.project(camera);
          assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, type + ' at ' + aspect);
        }
      }
    }
  }
});
