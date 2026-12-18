import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { PlanetPaths } from '../src/engine/planetPaths.ts';
import { LAST_DAY, MAX_DAY, MIN_DAY, PlanetCalendar } from '../src/engine/calendar.ts';
import { futureState } from '../src/engine/solarFuture.ts';
import { KM_PER_UNIT, solarBodies } from '../src/engine/solar.ts';

const calendar = new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)));

// DE440s directly evaluated with scripts/planet-epochs.py, ecliptic XYZ in km
// relative to the SSB. Body IDs are 10, 1, 2, 399, 4, 5, 6, 7, 8 and 301.
const references = [
  [0, 351.625, -116908.317253, -735482.768339, 12655.346896],
  [1, -59422.5, 32285327.204799, 35200653.222669, -72154.788611],
  [1, MIN_DAY, 38440065.149048, -50690281.592304, -7647395.311105],
  [2, 42.125, 103847269.22207, -31353030.703045, -6416395.586746],
  [2, MAX_DAY, -48414771.571908, 96543874.743354, 4142770.38865],
  [3, -62804.5, -74647903.061223, 127588295.436862, 57871.360658],
  [3, -0.25, -25887574.745641, 144062051.95649, 10803.881181],
  [3, 20959, -78712455.942115, -130285286.828954, 54741.392162],
  [4, -4256.5, -201574368.845913, -127135196.701034, 2279729.796858],
  [4, 32, 114233276.104311, -176051465.99832, -6464508.226745],
  [5, 45222, -194625439.889517, -769842937.102135, 7608713.490565],
  [5, MAX_DAY, -120334966.851882, -781528303.716026, 6000719.980221],
  [6, -64230.5, 1380024471.753242, 284961971.081667, -59708335.273151],
  [7, MIN_DAY, 2648203822.36872, 1360353705.392941, -29376273.7482],
  [8, 5.222, 4468287716.845288, 79270924.1401, -104608694.731414],
  [8, MAX_DAY, 142955385.209783, -4521960341.424886, 89831606.009009],
  [9, MAX_DAY, -21111831.924193, 145910032.784395, -62667.9248],
];

test('path sampler agrees with independent DE440s positions including Earth and both calendar limits', () => {
  const paths = new PlanetPaths(calendar);
  const out = new Vector3();
  for (const [index, day, x, y, z] of references) {
    assert.equal(paths.positionAt(index, day, out), out);
    const error = out.multiplyScalar(KM_PER_UNIT).distanceTo(new Vector3(x, z, -y));
    assert.ok(error < (index === 9 ? 0.43 : 0.025), index + ' on day ' + day + ' missed by ' + error + ' km');
  }
});

test('path samples are continuous at both 64-day anchors and shared midpoints', () => {
  const paths = new PlanetPaths(calendar);
  const live = solarBodies().map((b) => ({ ...b, acc: new Vector3() }));
  for (const day of [-64, -32, 0, 32, 64, calendar.anchor(MAX_DAY)]) {
    calendar.set(live, day);
    for (const { solarIndex, pos } of live) {
      const p = paths.positionAt(solarIndex, day);
      const error = p.distanceTo(pos) * KM_PER_UNIT;
      assert.ok(error < (day % 64 ? 0.5 : 1e-5));
      for (const dt of [-1e-10, 1e-10, -Number.EPSILON]) {
        assert.ok(paths.positionAt(solarIndex, day + dt).distanceTo(p) * KM_PER_UNIT < 0.001);
      }
    }
  }
});

test('invalid inputs cannot extrapolate a track and returned positions never alias the cache', () => {
  const paths = new PlanetPaths(calendar);
  const earth = paths.positionAt(3, 1.23);
  const original = earth.clone();
  earth.set(0, 0, 0);
  assert.deepEqual(paths.positionAt(3, 1.23), original);
  for (const day of [NaN, Infinity, MIN_DAY - 1, LAST_DAY + 1])
    assert.throws(() => paths.positionAt(1, day), RangeError);
  for (const index of [-1, 1.5, 10]) assert.throws(() => paths.positionAt(index, 0), RangeError);
});

test('future samples use the same model as live bodies without querying out-of-range DE440s', () => {
  const paths = new PlanetPaths(calendar);
  const out = new Vector3();
  for (const day of [MAX_DAY + 1, 1e6, 365.25e9, LAST_DAY]) {
    for (let index = 0; index < 10; index++) {
      assert.equal(paths.positionAt(index, day, out), out);
      assert.deepEqual(out, futureState(index, day).pos);
      assert.ok(Number.isFinite(out.length()));
      assert.ok(out.distanceTo(paths.positionAt(index, day - 1)) * KM_PER_UNIT > 1);
    }
  }
});
