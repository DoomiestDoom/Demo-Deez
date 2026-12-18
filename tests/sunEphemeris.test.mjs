import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY, dayOf } from '../src/engine/calendar.ts';
import { KM_PER_UNIT, SPEED_KMS } from '../src/engine/solar.ts';
import { sunState } from '../src/engine/sunEphemeris.ts';

// Independently requested from JPL Horizons DE441. The calendar reads
// these ISO strings as TDB labels, without applying a UTC offset.
// COMMAND=10, CENTER=500@0, EPHEM_TYPE=VECTORS, VEC_TABLE=2, TIME_TYPE=TDB,
// REF_SYSTEM=ICRF, REF_PLANE=ECLIPTIC, VEC_CORR=NONE, OUT_UNITS=KM-S.
const horizons = [
  [
    '1850-01-01',
    [23395.88545697104, -234334.2548606182, 5303.926659095858],
    [0.00401012099581191, 0.008304408345319267, -8.805583262380505e-5],
  ],
  [
    '1881-08-24T12:00:00Z',
    [-851526.166830612, -945650.6731839111, 35359.55100634106],
    [0.01121595873242621, -0.01153633308916778, -0.0002060744818539861],
  ],
  [
    '1900-06-01',
    [301390.2323135482, 1023650.641758284, -11256.72589546361],
    [-0.01413459522126137, 0.004207203046332641, 0.0003449306371980031],
  ],
  [
    '1952-05-04T10:30:00Z',
    [30784.24328347762, -287313.9703296698, -9799.797804029877],
    [0.005928871756760547, -0.008435191381878988, -0.0001293629618180588],
  ],
  [
    '1969-07-20T20:17:40Z',
    [671989.0377311718, 140257.6739865356, -9133.863995907195],
    [-0.0008761272368648543, 0.009678135040624019, -2.127303064901592e-5],
  ],
  [
    '2000-01-01T12:00:00Z',
    [-1067706.805380953, -418275.2718194473, 30861.8172547682],
    [0.009312571926520472, -0.01282475570794162, -0.0001633507186350417],
  ],
  [
    '2012-12-21',
    [-202334.638953772, -365071.8236405315, -6061.961370734352],
    [0.01061644185459477, -0.002469639544161074, -0.0002255208415070835],
  ],
  [
    '2024-04-08T18:00:00Z',
    [-1114766.202489422, -533355.3016213058, 30633.30013132538],
    [0.009696370952359012, -0.01089175913329974, -0.0001189309447941073],
  ],
  [
    '2026-01-01',
    [-458863.9674035421, -827774.2469901335, 19699.67502418195],
    [0.01242505794360611, 0.0003078762484369151, -0.0002352803314883807],
  ],
  [
    '2026-12-18T15:45:00Z',
    [-116881.752856434, -735467.7443407194, 12654.76763679998],
    [0.009838472835582647, 0.005564686125413841, -0.0002145366287329583],
  ],
  [
    '2030-07-22',
    [-32986.2502898088, 145104.7623821637, 7636.999227170934],
    [-0.007502463489113983, 0.004318508289514629, 0.0001259005469519494],
  ],
  [
    '2050-01-01',
    [119825.0416310695, -503549.5657232013, 2104.631412507035],
    [0.009295141775322424, 0.003952342683102308, -0.0001571216750461903],
  ],
  [
    '2099-12-31',
    [1257901.709935401, 153091.597736586, -37933.9496697685],
    [-0.002343895336955589, 0.014271208646898, -3.514863623242572e-5],
  ],
  [
    '2149-12-31',
    [119226.845973069, 703311.5630222309, -2246.905896504206],
    [-0.009665237165286488, 0.001193173614697216, 0.0001639498940716904],
  ],
  [
    '2149-12-31T23:59:59Z',
    [118391.5956734037, 703414.1335655636, -2232.731467282865],
    [-0.009669491993777304, 0.001181161066856345, 0.0001641654693509618],
  ],
];

test('Sun position and speed match geometric Horizons states across the solar calendar', () => {
  for (const [label, [x, y, z], [vx, vy, vz]] of horizons) {
    const { pos, vel } = sunState(dayOf(label));
    const km = pos.multiplyScalar(KM_PER_UNIT).distanceTo(new Vector3(x, z, -y));
    const kms = vel.multiplyScalar(SPEED_KMS).distanceTo(new Vector3(vx, vz, -vy));
    // Large Julian day numbers in Horizons queries can round by tens of microseconds.
    assert.ok(km < 2e-7, label + ' position error ' + km + ' km');
    assert.ok(kms < 1e-12, label + ' velocity error ' + kms + ' km/s');
  }
});

test('solar track and planetary calendar agree at every 64-day anchor', () => {
  const data = readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url));
  const [first, last, stride, count] = [0, 4, 8, 12].map((i) => data.readInt32LE(i));
  const pos = new Vector3();
  const vel = new Vector3();
  for (let day = first; day <= last; day += stride) {
    const offset = 16 + ((day - first) / stride) * count * 48;
    const [x, y, z, vx, vy, vz] = Array.from({ length: 6 }, (_, i) => data.readDoubleLE(offset + 8 * i));
    const state = sunState(day, pos, vel);
    assert.equal(state.pos, pos);
    assert.equal(state.vel, vel);
    assert.ok(pos.multiplyScalar(KM_PER_UNIT).distanceTo(new Vector3(x, z, -y)) < 1e-8);
    assert.ok(vel.multiplyScalar(SPEED_KMS).distanceTo(new Vector3(vx, vz, -vy)) < 1e-12);
  }
});

test('the Sun moves continuously across all 16-day DE440s record boundaries', () => {
  // The first record begins 6 days before the start of the calendar.
  for (let day = MIN_DAY + 10; day < MAX_DAY; day += 16) {
    const before = sunState(day - 1 / 86400);
    const at = sunState(day);
    const after = sunState(day + 1 / 86400);
    const km = before.pos.lerp(after.pos, 0.5).distanceTo(at.pos) * KM_PER_UNIT;
    const kms = before.vel.lerp(after.vel, 0.5).distanceTo(at.vel) * SPEED_KMS;
    assert.ok(km < 1e-8, day + ' position discontinuity ' + km + ' km');
    assert.ok(kms < 1e-12, day + ' velocity discontinuity ' + kms + ' km/s');
  }
});

test('the Sun ephemeris covers exactly the supported date range without extrapolation', () => {
  assert.ok(sunState(MIN_DAY));
  assert.ok(sunState(MAX_DAY));
  for (const day of [MIN_DAY - 1 / 86400, MAX_DAY + 1 / 86400, NaN, Infinity, -Infinity]) {
    assert.equal(sunState(day), null);
  }
});
