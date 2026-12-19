import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { SOLAR_DATA } from '../src/engine/solarData.ts';
import { formatSpinTime, solarRotationInfo } from '../src/engine/solarRotation.ts';
import { spinLayout, spinPair, spinPose } from '../src/engine/spinComparison.ts';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b);

test('both bodies share one clock until the faster finishes one sidereal turn', () => {
  for (const a of SOLAR_DATA.keys()) {
    for (const b of SOLAR_DATA.keys()) {
      if (a === b) continue;
      const pair = spinPair(a, b);
      assert.deepEqual(pair, spinPair(b, a));
      const { first, second, duration } = pair;
      close(spinPose(first, duration).degrees, 360);
      const other = spinPose(second, duration).degrees;
      assert.ok(other > 0 && other < 360);
      close(spinPose(second, duration / 2).degrees, other / 2);
    }
  }
  const { duration } = spinPair(3, 5);
  assert.equal(formatSpinTime(duration), '9.92 h');
  assert.equal(spinPose(3, duration).degrees.toFixed(2), '149.28');
  assert.equal(formatSpinTime(solarRotationInfo(3).periodHours), '23.93 h');
  assert.equal(formatSpinTime(solarRotationInfo(2).periodHours), '243.02 days');
  assert.equal(formatSpinTime(12, spinPair(1, 2).duration), '0.50 days');
});

test('the equator marker and spin arrow match the 3D orientation, including retrograde worlds', () => {
  const x = new Vector3(1, 0, 0);
  const y = new Vector3(0, 1, 0);
  const z = new Vector3(0, 0, 1);
  for (const index of SOLAR_DATA.keys()) {
    const retrograde = index === 2 || index === 7;
    for (const fraction of [0, 0.125, 0.25, 0.5, 0.8, 1]) {
      const pose = spinPose(index, solarRotationInfo(index).periodHours * fraction);
      const tilt = pose.tiltDegrees * Math.PI / 180;
      const pole = y.clone().multiplyScalar(retrograde ? -1 : 1).applyAxisAngle(z, pose.roll);
      close(pole.angleTo(y), tilt);
      assert.equal(pole.y < 0, retrograde);
      const point = z.clone().applyAxisAngle(y, pose.phase).applyAxisAngle(z, pose.roll);
      const marker = x.clone().multiplyScalar(pose.marker).applyAxisAngle(z, -tilt);
      close(point.x, marker.x);
      close(point.y, marker.y);
      if (Math.abs(point.z) > 1e-9) assert.equal(pose.behind, point.z < 0);
    }
  }
});

test('equal-size disks, axis arrows and labels fit both comparison orientations', () => {
  for (const [w, h] of [[830, 380], [350, 425], [248, 127], [280, 280], [158, 142]]) {
    const { disks: [a, b], vertical } = spinLayout(w, h);
    assert.equal(a.radius, b.radius);
    const extent = 1.17 * a.radius;
    assert.ok(a.x - extent >= 0 && a.y - extent >= 0);
    assert.ok(b.x + extent <= w && b.y + extent + 18 <= h);
    assert.ok(vertical ? b.y - a.y > 2 * extent + 18 : b.x - a.x > 2 * extent);
  }
});
