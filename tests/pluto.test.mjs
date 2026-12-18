import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { plutoPosition, plutoBarycenter, isPlutoDate, PLUTO_GM, CHARON_GM } from '../src/engine/pluto.ts';

// Independent JPL Horizons VECTORS queries in km. Geometric J2000 ecliptic,
// REF_PLANE=ECLIPTIC, VEC_CORR=NONE. Targets 999 and 901–905 use 500@9
// (PLU060) as center. Target 9 uses 500@10 (DE441). TLIST in JD TDB.
function check(actual, [x, y, z], tolerance) {
  const km = actual.distanceTo(new Vector3(x, z, -y));
  assert.ok(km < tolerance, `Error of ${km} km exceeds ${tolerance} km`);
}

test('Pluto, Charon and their heliocentric barycenter follow Horizons across the calendar', () => {
  const samples = [
    [
      2396758.5,
      [-600.889635201273, -1511.820879774356, -1376.780467009603],
      [4922.889795643904, 12386.6692240286, 11280.82728898431],
      [6038541480.148561, 3510480044.69101, -2122331635.316195],
    ],
    // Around the New Horizons flyby on 14 July 2015.
    [
      2457217.992,
      [1565.416470496594, 1176.020322263993, -843.273980346002],
      [-12825.90588111829, -9635.979617621862, 6908.364822340131],
      [1197203956.250547, -4772418758.421386, 164244963.2321427],
    ],
    [
      2461041.5,
      [-1105.44717602548, -66.27844065257955, 1820.981943701177],
      [9057.325607250033, 542.0840748620803, -14921.51251692794],
      [2876455717.382517, -4435932914.124282, -357168712.4120722],
    ],
    [
      2461392.731259,
      [-1175.213165559811, -174.1306139340753, 1769.675631208034],
      [9627.748989555927, 1425.325764007122, -14499.72903352621],
      [3017911754.063086, -4381199599.05821, -404044511.8107255],
    ],
    [
      2506331.452,
      [-815.7506892034171, -1601.351241368604, -1145.384510525272],
      [6683.309494379517, 13120.80440378647, 9385.884175681163],
      [1302436745.949871, 6772856534.416677, -1101398923.905658],
    ],
  ];
  for (const [jd, pluto, charon, center] of samples) {
    const day = jd - 2461041.5;
    check(plutoPosition(999, day), pluto, 0.0001);
    check(plutoPosition(901, day), charon, 0.001);
    check(plutoBarycenter(day), center, 0.001);
  }
});

test('the four outer moons follow independent Horizons vectors near the flyby and in 2026', () => {
  const samples = [
    [
      902,
      [35598.75055059282, 30082.83307073231, -13795.20678047096],
      [34021.47649544801, 34476.05878122107, -4030.909530205596],
    ],
    [
      903,
      [-32033.69054215851, 180.2015172095234, 56423.5917279775],
      [39997.92720186921, 49783.16355473289, 9905.619876623619],
    ],
    [
      904,
      [-36488.82766917418, -13334.00184351041, 42615.98194551548],
      [-27448.39759100086, -44869.08022473082, -23982.0140683631],
    ],
    [
      905,
      [-23393.52895583499, -33165.26609700401, -12487.06377982962],
      [-29332.56984358129, -30427.09241463652, 2404.652587339093],
    ],
  ];
  for (const [id, flyby, current] of samples) {
    check(plutoPosition(id, 2457217.992 - 2461041.5), flyby, 1);
    check(plutoPosition(id, 2461392.731259 - 2461041.5), current, 1);
  }
});

test('all six masses balance at an exterior center throughout the binary orbit', () => {
  const gm = [
    CHARON_GM,
    0.001496176095836919,
    0.002007962473606101,
    6.03845078026937e-5,
    4.045391585487917e-5,
  ];
  for (let i = 0; i < 64; i++) {
    const day = (i * 6.38722211) / 64;
    const p = plutoPosition(999, day);
    const c = plutoPosition(901, day);
    assert.ok(p.length() > 1188.3 && p.length() < 2133);
    assert.ok(p.distanceTo(c) > 19592 && p.distanceTo(c) < 19600);
    assert.ok(p.angleTo(c) > Math.PI - 0.0002);
    const sum = p.multiplyScalar(PLUTO_GM);
    gm.forEach((mass, k) => sum.addScaledVector(plutoPosition(901 + k, day), mass));
    assert.ok(sum.length() < 1e-8);
  }
  const start = plutoPosition(999, 0);
  assert.ok(start.angleTo(plutoPosition(999, 6.38722211 / 2)) > Math.PI - 0.002);
  assert.ok(start.distanceTo(plutoPosition(999, 6.38722211)) < 1);
});

test('calendar edges are continuous into sandbox motion and callers own returned vectors', () => {
  assert.equal(isPlutoDate(-64283), true);
  assert.equal(isPlutoDate(45290 - 1 / 86400), true);
  assert.equal(isPlutoDate(-64283.01), false);
  assert.equal(isPlutoDate(45290), false);
  assert.throws(() => plutoBarycenter(45290), RangeError);
  assert.throws(() => plutoPosition(906, 0), RangeError);
  assert.throws(() => plutoPosition(901, NaN), RangeError);
  const target = new Vector3();
  for (const id of [999, 901, 902, 903, 904, 905]) {
    for (const day of [-64283, 45290]) {
      const p = plutoPosition(id, day, target);
      assert.equal(p, target);
      assert.ok(p.distanceTo(plutoPosition(id, day - 1e-7)) < 0.01);
      assert.ok(p.distanceTo(plutoPosition(id, day + 1e-7)) < 0.01);
      p.set(0, 0, 0);
      assert.ok(plutoPosition(id, day).length() > 2100);
    }
  }
  plutoBarycenter(0, target).set(0, 0, 0);
  assert.ok(plutoBarycenter(0).length() > 5e9);
});
