import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSizes, formatDiameter, formatRatio, sizeLayout } from '../src/engine/sizeComparison.ts';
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
