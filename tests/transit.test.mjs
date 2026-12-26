import assert from 'node:assert/strict';
import test from 'node:test';
import { planetForQuery, searchHosts } from '../src/engine/exoplanets.ts';
import {
  blockedLight, transitDurationRatio, transitHeight, transitRatio, transitSample, transitStops,
} from '../src/engine/transit.ts';

const host = searchHosts('TRAPPIST-1')[0];
const planet = planetForQuery(host, 'TRAPPIST-1 e');

test('TRAPPIST-1 e uses catalog Earth and Sun radii for its central dip', () => {
  const ratio = transitRatio(host, planet);
  assert.ok(Math.abs(ratio - (0.92 * 6378.1) / (0.1192 * 695700)) < 1e-12);
  assert.equal((100 * transitSample(ratio, 'Center', 0.5).blocked).toFixed(4), '0.5007');
});

test('transit previews require both radii and an unflagged transit discovery around a single star', () => {
  for (const radius of [null, 0, -1, NaN, Infinity]) {
    assert.equal(transitRatio({ ...host, radius }, planet), null);
    assert.equal(transitRatio(host, { ...planet, radius }), null);
  }
  for (const patch of [{ controversial: true }, { circumbinary: true }, { method: 'Imaging' }])
    assert.equal(transitRatio(host, { ...planet, ...patch }), null);
  assert.equal(transitRatio({ ...host, stars: 2 }, planet), null);
  assert.equal(transitRatio({ ...host, name: 'Kepler-16' }, planet), null);
});

test('uniform disks give exact contact limits and the known overlap of two unit circles', () => {
  assert.equal(blockedLight(0.25, 1.25), 0);
  assert.equal(blockedLight(0.25, 0.75), 1 / 16);
  assert.equal(blockedLight(1, 0), 1);
  assert.equal(blockedLight(2, 1), 1);
  // Two 120° sectors minus two equilateral triangles, divided by the stellar area.
  const lens = 2 / 3 - Math.sqrt(3) / (2 * Math.PI);
  assert.ok(Math.abs(blockedLight(1, 1) - lens) < 1e-12);
});

test('raising the path first shortens the dip, then reduces its depth, then misses', () => {
  for (const r of [0.003588, transitRatio(host, planet), 0.3, 7.79, 10.276]) {
    const peak = Math.min(1, r * r);
    assert.equal(transitHeight(r, transitStops.Center), 0);
    assert.equal(transitHeight(r, transitStops.Grazing), Math.max(1, r));
    assert.equal(transitHeight(r, transitStops.Miss), 1.16 * (1 + r));
    assert.equal(transitHeight(r, 100), Math.abs(1 - r));
    assert.equal(transitHeight(r, 180), 1 + r);
    let previous = -1;
    let depth = peak;
    for (let step = 0; step <= transitStops.Miss; step++) {
      const height = transitHeight(r, step);
      assert.ok(height > previous);
      const { blocked } = transitSample(r, height, 0.5);
      if (step <= 100) assert.equal(blocked, peak);
      else if (step < 180) assert.ok(blocked > 0 && blocked < depth);
      else assert.equal(blocked, 0);
      previous = height;
      depth = blocked;
    }
  }
});

test('relative duration measures the interval between external contacts at fixed speed', () => {
  for (const r of [0.004, 0.25, 1, 10]) {
    const outer = 1 + r;
    assert.equal(transitDurationRatio(r, 0), 1);
    assert.ok(Math.abs(transitDurationRatio(r, 0.6 * outer) - 0.8) < 1e-12);
    assert.equal(transitDurationRatio(r, outer), 0);
    assert.equal(transitDurationRatio(r, transitHeight(r, transitStops.Miss)), 0);
    const halfTrack = transitSample(r, 'Center', 1).x;
    for (const step of [50, 100, 140, 179]) {
      const height = transitHeight(r, step);
      const lastContact = 0.5 + (transitDurationRatio(r, height) * outer) / (2 * halfTrack);
      assert.ok(transitSample(r, height, lastContact - 1e-5).blocked > 0);
      assert.equal(transitSample(r, height, lastContact + 1e-5).blocked, 0);
    }
  }
});

test('a grazing pass dims less than a central pass and a miss stays flat', () => {
  for (const ratio of [0.0036, 0.1, 1, 10]) {
    const peak = Math.min(1, ratio ** 2);
    assert.equal(transitSample(ratio, 'Center', 0.5).blocked, peak);
    const grazing = transitSample(ratio, 'Grazing', 0.5).blocked;
    assert.ok(grazing > 0 && grazing < peak);
    for (const path of ['Center', 'Grazing', 'Miss']) {
      assert.equal(transitSample(ratio, path, 0).blocked, 0);
      assert.equal(transitSample(ratio, path, 1).blocked, 0);
      for (let i = 0; i <= 32; i++) {
        const { x, y, blocked } = transitSample(ratio, path, i / 64);
        assert.ok(blocked >= 0 && blocked <= peak);
        assert.ok(Math.abs(blocked - blockedLight(ratio, Math.hypot(x, y))) < 1e-12);
        assert.ok(Math.abs(blocked - transitSample(ratio, path, 1 - i / 64).blocked) < 1e-12);
        if (path === 'Miss') assert.equal(blocked, 0);
      }
    }
  }
});
