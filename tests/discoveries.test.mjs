import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { discoveryPhase, flyby, postcardTimes } from '../src/engine/tourCamera.ts';
import { postcardUrl, readPostcard } from '../src/engine/postcardShare.ts';
import { discoveries, discoveryIds, getTourCatalog } from '../src/engine/tourCatalog.ts';
import { favoriteIds, galleryStops, previewPosition } from '../src/engine/discoveryGallery.ts';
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

test('gallery tiles remain attached to their subjects through the daily rotation', () => {
  const positions = discoveryIds.map(previewPosition);
  assert.equal(new Set(positions).size, 22);
  assert.equal(previewPosition('solar/Saturn'), '0% 0%');
  assert.equal(previewPosition('component/Sirius A'), '100% 0%');
  assert.equal(previewPosition('solar/Earth'), '0% 100%');
  for (const [day, first] of discoveryIds.entries()) {
    const stops = discoveries(new Date(2026, 11, 19 + day));
    assert.equal(stops[0].id, first);
    const near = galleryStops(stops, 'Solar System', new Set());
    const far = galleryStops(stops, 'Beyond', new Set());
    assert.equal(near.length, 11);
    assert.equal(far.length, 11);
    assert.ok(near.every((stop) => !stop.distanceLy));
    assert.ok(far.every((stop) => stop.distanceLy > 0));
    for (const [i, stop] of stops.entries()) {
      assert.equal(previewPosition(stop.id), positions[(day + i) % stops.length]);
    }
  }
});

test('favorites are distinct known IDs and appear in daily order after reload', () => {
  for (const value of [null, '', '{', 'null', 'false', '{}', '"solar/Earth"']) {
    assert.equal(favoriteIds(value).size, 0);
  }
  const ids = ['solar/Saturn', 'planet/TRAPPIST-1 e'];
  const saved = favoriteIds(JSON.stringify([...ids, null, 'solar/Saturn', 'solar/Unknown', {}]));
  assert.deepEqual(saved, new Set(ids));
  const trips = (day) => galleryStops(discoveries(new Date(2026, 11, day)), 'Favorites', saved).map((s) => s.id);
  assert.deepEqual(trips(19), ids);
  assert.deepEqual(trips(20), ids.toReversed());
});

test('postcard frames span the camera sweep even at a turning point or halfway between views', () => {
  for (let i = -100; i <= 100; i++) {
    const original = 11 * (Math.PI + Math.asin(i / 100));
    const times = postcardTimes(original);
    assert.equal(times.length, 5);
    assert.equal(times[0], original);
    const positions = times.map((t) => Math.sin(t / 11)).sort((a, b) => a - b);
    // Replacing the closest view can halve one of the four equal gaps.
    assert.ok(positions[4] - positions[0] >= 1.75 - 1e-12);
    for (let j = 1; j < positions.length; j++) assert.ok(positions[j] - positions[j - 1] >= 0.25 - 1e-12);
  }
});

test('postcard links reproduce the exact flyby time and original camera paths', () => {
  for (const original of [0, 12.345678901234567, 365 * 86400]) {
    const times = postcardTimes(original);
    assert.equal(times[0], original);
    for (const seconds of times) {
      const card = { id: 'solar/Saturn', format: 'Square', message: '', seconds, sky: 'Steady' };
      const { hash, pathname } = new URL(postcardUrl(card));
      assert.deepEqual(readPostcard(hash, pathname), card);
      assert.equal(discoveryPhase(seconds, true), 0.14 + 0.11 * Math.sin(seconds / 11));
      assert.equal(discoveryPhase(seconds, false), 0.56 + 0.15 * Math.sin(seconds / 11));
    }
  }
});

test('discovery portraits frame complete disks and Saturn’s outer rings throughout the drift', () => {
  const camera = new PerspectiveCamera();
  const point = new Vector3();
  for (const type of ['world', 'rings', 'star']) {
    const rings = type === 'rings';
    const shot = flyby(101, 0, type);
    for (const aspect of [320 / 640, 390 / 844, 1, 1.1, 1366 / 768, 844 / 390]) {
      for (const seconds of postcardTimes(0)) {
        shot.sample(camera, aspect, discoveryPhase(seconds, rings), true);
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
