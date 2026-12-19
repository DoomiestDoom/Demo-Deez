import assert from 'node:assert/strict';
import test from 'node:test';
import { planetForQuery, searchHosts } from '../src/engine/exoplanets.ts';
import { blockedLight, transitRatio, transitSample } from '../src/engine/transit.ts';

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
