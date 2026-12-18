import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { skyPeaks } from '../src/engine/skyCoordinates.ts';
import { STARS, searchStars } from '../src/engine/stars.ts';

test('the local catalog has unique IDs, finite directions and no placeholder distances', () => {
  assert.equal(STARS.length, 9285);
  assert.equal(new Set(STARS.map((s) => s.id)).size, STARS.length);
  assert.equal(new Set(STARS.map((s) => s.name)).size, STARS.length);
  assert.equal(new Set(STARS.map((s) => s.constellation)).size, 88);
  assert.equal(STARS.filter((s) => s.distanceLy === null).length, 209);
  assert.equal(STARS.filter((s) => s.magnitude === null).length, 34);
  for (const star of STARS) {
    assert.ok(star.id && star.name && star.constellation);
    assert.ok(!['Sol', 'Sun'].includes(star.name));
    assert.ok(star.raDeg >= 0 && star.raDeg < 360);
    assert.ok(Math.abs(star.decDeg) <= 90);
    assert.ok(Math.abs(star.direction.length() - 1) < 1e-12);
    assert.ok(star.distanceLy === null || (star.distanceLy > 0 && star.distanceLy < 10000));
  }
});

test('names, identifiers, Bayer letters, Flamsteed numbers and constellations are searchable', () => {
  for (const [term, name] of [
    ['HIP32349', 'Sirius'],
    ['HD 48915', 'Sirius'],
    ['hr 2491', 'Sirius'],
    ['Dog Star', 'Sirius'],
    ['North Star', 'Polaris'],
    ['Alpha Centauri', 'Alpha Centauri A'],
    ['Toliman', 'Alpha Centauri B'],
    ['α Cen C', 'Proxima Centauri'],
    ['gj551', 'Proxima Centauri'],
    ['β Ori', 'Rigel'],
    ['58 Orionis', 'Betelgeuse'],
    ['alpha lyrae', 'Vega'],
    ['Barnard’s Star', "Barnard's Star"],
    ['Teegardens star', "Teegarden's Star"],
    ['trappist 1', 'TRAPPIST-1'],
    ['2MASS J23062928-0502285', 'TRAPPIST-1'],
  ])
    assert.equal(searchStars(term)[0]?.name, name, term);
  assert.ok(searchStars('canis major').some((s) => s.hip === 32349));
  assert.deepEqual(
    searchStars('53 Aquarii').map((s) => s.name),
    ['53 Aquarii (HR 8544)', '53 Aquarii (HR 8545)'],
  );
  assert.equal(searchStars('does not exist').length, 0);
});

test('the nearby data replace old parallaxes and preserve distinct components', () => {
  const nearby = STARS.filter((s) => s.distanceLy !== null && s.distanceLy <= 32.616).sort(
    (a, b) => a.distanceLy - b.distanceLy,
  );
  assert.equal(nearby.length, 338);
  assert.deepEqual(
    nearby.slice(0, 5).map((s) => s.name),
    ['Proxima Centauri', 'Alpha Centauri A', 'Alpha Centauri B', "Barnard's Star", 'Wolf 359'],
  );
  assert.ok(Math.abs(nearby[0].distanceLy - 4.2465) < 0.001);
  assert.ok(Math.abs(nearby[0].raDeg - 217.429) < 0.001);
  assert.ok(Math.abs(nearby[3].distanceLy - 5.963) < 0.001);
  assert.equal(nearby[1].distanceLy, nearby[2].distanceLy);
  assert.ok(nearby[1].direction.angleTo(nearby[2].direction) > 0);
  assert.equal(searchStars('TRAPPIST-1')[0].constellation, 'Aquarius');
});

test('stellar directions coincide with bright points in the independently projected NASA sky', () => {
  const peaks = skyPeaks(readFileSync(new URL('../src/maps/starPeaks.bin', import.meta.url)));
  const position = peaks.getAttribute('position');
  const tint = peaks.getAttribute('tint');
  const dir = new Vector3();
  for (const name of ['Sirius', 'Vega', 'Betelgeuse', 'Rigel']) {
    const [{ direction }] = searchStars(name);
    let nearest = Infinity;
    for (let i = 0; i < position.count; i++) {
      if (tint.getY(i) > 0.9)
        nearest = Math.min(nearest, dir.fromBufferAttribute(position, i).angleTo(direction));
    }
    assert.ok(nearest < (0.01 * Math.PI) / 180, name);
  }
});
