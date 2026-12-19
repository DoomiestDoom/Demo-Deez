import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareSizes, comparisonSubject, formatDiameter, formatPercentGap, formatRatio, formatSizeDifference, initialSizePair,
  searchSizes, sizeBody, sizeLayout,
} from '../src/engine/sizeComparison.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';

test('size comparisons use the mean diameter and cube its unrounded ratio for volume', () => {
  const jupiter = compareSizes(3, 5);
  assert.deepEqual(jupiter, compareSizes(5, 3));
  assert.equal(jupiter.larger, 5);
  assert.equal(jupiter.smaller, 3);
  assert.equal(jupiter.diameterRatio, 69911 / 6371.0084);
  assert.ok(Math.abs(jupiter.volumeRatio - 1321.33217) < 0.00001);
  assert.equal(formatRatio(jupiter.diameterRatio), '10.97×');
  assert.equal(formatRatio(jupiter.volumeRatio), '1,321×');
  assert.equal(formatRatio(compareSizes(8, 7).diameterRatio), '1.03×');
  assert.equal(formatDiameter(0), '1,391,400 km');
  assert.equal(formatDiameter(3), '12,742 km');
  assert.equal(formatDiameter(9), '3,475 km');
});

test('size differences use the fixed body as the denominator and distinguish ties from tiny gaps', () => {
  const mercury = sizeBody(1);
  const callisto = searchSizes('Callisto')[0];
  assert.equal(formatSizeDifference(callisto.radiusKm / mercury.radiusKm), '1.19% smaller');
  assert.equal(formatSizeDifference(mercury.radiusKm / callisto.radiusKm), '1.21% larger');
  const twins = compareSizes(5, searchSizes('Kepler-425 b')[0].index);
  assert.equal(formatSizeDifference(twins.diameterRatio), '<0.01% larger');
  assert.equal(formatSizeDifference(1 / twins.diameterRatio), '<0.01% smaller');
  assert.equal(formatPercentGap(twins.volumeRatio), '0.02%');
  assert.equal(formatSizeDifference(1), 'Same diameter');
  assert.equal(formatSizeDifference(0.0001), '99.99% smaller');
  assert.equal(formatSizeDifference(0.000001), '<0.01% as wide');
  assert.equal(formatSizeDifference(10), '10× as wide');
});

test('every pairing fits a shared scale and keeps both disks separate or concentric as requested', () => {
  for (const [width, height] of [[920, 470], [315, 412], [280, 280], [420, 160], [75, 60]]) {
    const inset = Math.min(16, width * 0.1, height * 0.1);
    for (const a of SOLAR_DATA.keys()) {
      for (const b of SOLAR_DATA.keys()) {
        for (const overlay of [false, true]) {
          const { disks, vertical, kmPerPixel } = sizeLayout(a, b, width, height, overlay);
          assert.equal(vertical, !overlay && height > width);
          for (const [i, { x, y, radius }] of disks.entries()) {
            assert.ok(x - radius >= inset - 1e-9 && x + radius <= width - inset + 1e-9);
            assert.ok(y - radius >= inset - 1e-9 && y + radius <= height - inset + 1e-9);
            assert.ok(Math.abs(radius * kmPerPixel - SOLAR_DATA[i ? b : a].radiusKm) < 1e-8);
          }
          const [one, two] = disks;
          if (overlay) {
            assert.equal(one.x, width / 2);
            assert.equal(one.y, height / 2);
            assert.equal(one.x, two.x);
            assert.equal(one.y, two.y);
          } else {
            const separation = vertical ? two.y - one.y : two.x - one.x;
            assert.ok(separation > one.radius + two.radius);
          }
        }
      }
    }
  }
});

test('equal bodies give unity and a Sun–Moon comparison preserves a subpixel diameter', () => {
  assert.deepEqual(compareSizes(3, 3), { larger: 3, smaller: 3, diameterRatio: 1, volumeRatio: 1 });
  assert.equal(formatRatio(1), '1×');
  const { disks: [sun, moon] } = sizeLayout(0, 9, 320, 230);
  assert.ok(moon.radius > 0 && 2 * moon.radius < 1);
  assert.ok(Math.abs(sun.radius / moon.radius - 400.425924) < 1e-6);
  assert.equal(formatRatio(compareSizes(9, 0).volumeRatio), '64,200,000×');
});

test('the inspector starts with the selected object and a useful reference at one scale', () => {
  assert.deepEqual(initialSizePair(3), [3, 4]);
  assert.deepEqual(initialSizePair(5), [3, 5]);
  const names = (subject) => initialSizePair(subject.index).map((index) => sizeBody(index).name);
  for (const [focus, pair] of [
    [{ group: 5, name: 'Europa' }, ['Moon', 'Europa']],
    [{ group: 'main', name: 'Europa' }, ['Ceres', '(52) Europa']],
    [{ group: 5, name: 'Ganymede' }, ['Mercury', 'Ganymede']],
    [{ group: 6, name: 'Titan' }, ['Mercury', 'Titan']],
    [{ group: 'main', name: 'Ceres' }, ['Vesta', 'Ceres']],
    [{ group: 'kuiper', name: 'Eris' }, ['Pluto', 'Eris']],
    [{ group: 'kuiper', name: 'Pluto' }, ['Pluto', 'Charon']],
    [{ group: 'kuiper', name: 'Pluto', system: true, closeUp: true, satellite: 'Hydra' }, ['Pluto', 'Hydra']],
  ]) assert.deepEqual(names(comparisonSubject(focus)), pair);
  const companion = (host) => comparisonSubject(null, { host, moon: { name: 'Companion' } });
  assert.deepEqual(names(companion('Huya')), ['Huya', 'Huya companion']);
  assert.equal(companion('Quaoar'), undefined);
  assert.equal(comparisonSubject({ group: 'kuiper', name: 'Pluto', system: true }), undefined);
  assert.equal(comparisonSubject({ group: 5, name: 'Europa', center: true }), undefined);
  assert.equal(comparisonSubject({ group: 6, name: 'S/2020 S 49' }), undefined);
  assert.equal(comparisonSubject(null), undefined);
  for (const body of searchSizes('', 'system')) {
    const [a, b] = initialSizePair(body.index);
    assert.notEqual(a, b);
    assert.ok(body.index === a || body.index === b);
  }
});

test('sub-kilometer diameters stay visible and volume uses the unrounded radii', () => {
  const index = (name) => searchSizes(name)[0].index;
  const tiny = index('S/2009 S 1');
  assert.equal(formatDiameter(tiny), '300 m');
  assert.equal(formatDiameter(index('Aegaeon')), '654 m');
  assert.equal(formatDiameter(index('Phobos')), '22.2 km');
  const giant = index('Betelgeuse');
  const { volumeRatio, diameterRatio } = compareSizes(giant, tiny);
  assert.equal(formatRatio(volumeRatio), '4.449 × 10²⁸ times');
  for (const overlay of [false, true]) {
    const { disks: [a, b] } = sizeLayout(giant, tiny, 320, 310, overlay);
    assert.ok(b.radius > 0 && Math.abs(a.radius / b.radius / diameterRatio - 1) < 1e-12);
  }
  for (const body of searchSizes('', 'system')) assert.doesNotMatch(formatDiameter(body.index), /^0 /);
});
