import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { hasMajorOrbit, majorMoonPosition, majorMoonVelocity } from '../src/engine/majorMoons.ts';
import { MOON_DATA } from '../src/engine/moonData.ts';
import { AU_KM } from '../src/engine/solarData.ts';

const fitted = MOON_DATA.filter((moon) => hasMajorOrbit(moon.id));
const principal = new Set([
  401, 402, 501, 502, 503, 504, 601, 602, 603, 604, 605, 606, 608, 701, 702, 703, 704, 705, 801, 808,
]);

function ecliptic([x, y, z]) {
  return new Vector3(x, z, -y);
}

test('satellite ephemerides recover the catalog epoch and direction in the planet frame', () => {
  assert.equal(fitted.length, 37);
  for (const id of principal) assert.ok(hasMajorOrbit(id), String(id));
  for (const moon of fitted) {
    const { id, name } = moon;
    const position = majorMoonPosition(id, 0);
    const velocity = majorMoonVelocity(id, 0);
    const limitKm = principal.has(id) ? 0.03 : 2;
    assert.ok(position.distanceTo(ecliptic(moon.position).multiplyScalar(AU_KM)) < limitKm, name);
    assert.ok(velocity.angleTo(ecliptic(moon.velocity)) < 1e-5, name);
  }
});

// Independent JPL Horizons VECTORS, 500@499 through 500@899 as appropriate.
// Geometric J2000 ecliptic, VEC_CORR=NONE, KM-S, JD TDB = 2461041.5 + day.
// For each moon, compare both the local position and the analytic derivative.
test('off-epoch moon states agree with Horizons across the supported centuries', () => {
  const samples = [
    [
      401,
      -60000.375,
      [2170.799335996578, -9069.419133430903, -1540.792624076442],
      [1.845574232131476, 0.6131423944243162, -0.8447525213727763],
    ],
    [
      402,
      -3823.508,
      [-21199.97290602039, -1092.946761007265, 9994.655887314182],
      [0.007146152821488724, -1.344500781801233, -0.1315811665989698],
    ],
    [
      501,
      351.25,
      [-411510.3481235752, 99629.55592494144, -2310.511922192207],
      [-4.031550025148932, -16.77926920465073, -0.6660215996813594],
    ],
    [
      502,
      44123.75,
      [447614.7839185116, -505972.9509035196, -6343.151994012267],
      [10.27878571863255, 8.969248027385849, 0.4897862222412415],
    ],
    [
      503,
      -60000.375,
      [-745400.6144046445, -764235.8562511445, -35641.36966382927],
      [7.819360261401431, -7.596507506709115, -0.1970777625599838],
    ],
    [
      504,
      -3823.508,
      [1144474.742126915, 1482124.146809508, 62603.8663235131],
      [-6.497157501020807, 5.071400581550742, 0.07407655461057971],
    ],
    [
      606,
      351.25,
      [1167060.369385476, -215374.569533543, -5032.961714089368],
      [0.9158405065056888, 4.994196616355786, -2.666133609301949],
    ],
    [
      703,
      44123.75,
      [-282856.9280410919, 15028.42653233925, -331541.1016901341],
      [-2.668019990538144, 0.9154930306969625, 2.309936912182354],
    ],
    [
      801,
      -60000.375,
      [316696.5608954249, 140039.2836967817, 77287.77705569429],
      [1.973839768632785, -3.266245158181164, -2.168560709530149],
    ],
    [
      808,
      -3823.508,
      [-105427.7199283264, -44323.81938809216, 27550.25585467532],
      [1.936083134353292, -6.626038026534611, -3.235527851746908],
    ],
    [
      506,
      351.25,
      [-9097646.995035376, -8679169.897079134, -1126543.654235141],
      [1.644281913428237, -2.046897458984548, -1.432158419971783],
    ],
    [
      607,
      44123.75,
      [-417890.1518198908, 1156704.164981828, -527787.3473095173],
      [-5.20058754487582, -1.497387520622352, 1.313781096022649],
    ],
  ];
  for (const [id, day, xyz, v] of samples) {
    const position = majorMoonPosition(id, day);
    const velocity = majorMoonVelocity(id, day).divideScalar(86400);
    const km = position.distanceTo(ecliptic(xyz));
    const mmPerSec = velocity.distanceTo(ecliptic(v)) * 1e6;
    assert.ok(km < (principal.has(id) ? 0.05 : 2), id + ' error ' + km + ' km');
    assert.ok(mmPerSec < (principal.has(id) ? 5 : 20), id + ' error ' + mmPerSec + ' mm/s');
  }
});

test('velocity is the derivative of the same fitted orbit for all satellites', () => {
  const day = 253.75;
  for (const { id, name } of fitted) {
    const h = 1e-5;
    const difference = majorMoonPosition(id, day + h)
      .sub(majorMoonPosition(id, day - h))
      .divideScalar(2 * h);
    const velocity = majorMoonVelocity(id, day);
    assert.ok(velocity.distanceTo(difference) / velocity.length() < 1e-6, name);
  }
});

test('satellite fits preserve output ownership and never extrapolate past the calendar', () => {
  assert.equal(hasMajorOrbit(301), false);
  for (const fn of [majorMoonPosition, majorMoonVelocity]) {
    const out = new Vector3(1, 2, 3);
    assert.equal(fn(301, 0, out), null);
    assert.equal(fn(501, -64283.01, out), null);
    assert.equal(fn(501, 45290, out), null);
    assert.equal(fn(501, NaN, out), null);
    assert.deepEqual(out.toArray(), [1, 2, 3]);
    for (const day of [-64283, 45290 - 1 / 86400]) {
      assert.equal(fn(501, day, out), out);
      out.set(0, 0, 0);
      assert.ok(fn(501, day).length() > 400000);
    }
  }
});
