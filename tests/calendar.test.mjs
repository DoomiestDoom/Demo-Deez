import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import {
  MAX_DAY,
  LAST_DAY,
  validDay,
  yearAt,
  PlaybackClock,
  MIN_DAY,
  ONE_HOUR,
  ONE_YEAR,
  PlanetCalendar,
  REAL_TIME,
  atTime,
  dayOf,
  isoDay,
  solarClock,
} from '../src/engine/calendar.ts';
import {
  DAYS_PER_SECOND,
  DAYS_PER_UNIT,
  KM_PER_UNIT,
  SPEED_KMS,
  solarBodies,
  solarDate,
} from '../src/engine/solar.ts';

// Direct evaluations of the original JPL DE440s kernel at midnight TDB,
// independent of the 64-day anchors bundled in planetEpochs.bin.
// https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp
// scripts/planet-epochs.py ecliptic() for IDs 10, 1, 2, 399, 4, 5, 6, 7, 8, 301.
// Barycentric J2000 ecliptic XYZ in km and VX/VY/VZ in km/s.
const reference = {
  '1850-01-01': [
    [23395.8855, -234334.2549, 5303.9267, 0.004010121, 0.0083044083, -0.0000880558],
    [38440065.149, -50690281.5923, -7647395.3111, 29.0698818068, 31.9255280779, -0.0780904759],
    [-41356975.2604, -100559798.1823, 1069278.5152, 32.1371381626, -13.5011435008, -2.0377097425],
    [-31538274.9134, 143428994.7431, 53434.2036, -29.5683992497, -6.4820849103, -0.0043099755],
    [-21070916.717, 235686334.1796, 5460776.5423, -23.1841626363, -0.1064145279, 0.5749103404],
    [-783413658.0037, 207835641.8817, 16759816.6532, -3.5002122517, -12.0219389383, 0.1270076785],
    [1390644183.3776, 242042155.6498, -59368246.9818, -2.192837906, 9.4894750893, -0.0813382061],
    [2648203822.3687, 1360353705.3929, -29376273.7482, -3.163816603, 5.740577024, 0.0627286019],
    [4105053236.0322, -1804188142.7697, -57414581.9601, 2.1508688805, 5.0073976872, -0.1526493119],
    [-31800726.7736, 143678013.0316, 47782.8935, -30.3498577397, -7.2310802707, 0.0907379585],
  ],
  '1969-07-20': [
    [672052.6779, 139550.5072, -9132.3019, -0.0008660139, 0.0096803872, -0.0000214887],
    [-10985292.4869, 45307947.951, 4749758.4986, -56.9390348601, -10.3638866092, 4.3835261343],
    [109123067.1187, 3368205.1531, -6227801.958, -1.1909210279, 34.854565856, 0.5420456808],
    [70944067.6151, -134657972.1277, -17829.229, 25.9286428631, 13.6819584829, 0.0021049215],
    [31202827.5481, -212861071.9774, -5221750.1818, 24.9033962663, 5.5272764833, -0.4982577509],
    [-800843594.8849, -150680201.027, 18568024.5752, 2.2641965248, -12.2326478767, -0.0004252033],
    [1170288306.9718, 739186209.6231, -59431712.4017, -5.682612066, 8.1466884225, 0.0832385274],
    [-2731705662.7971, -187885824.6508, 34756197.3396, 0.4166004027, -7.1118778113, -0.031853891],
    [-2393095605.1668, -3850921323.9041, 134426404.6169, 4.5823295911, -2.8374542004, -0.0471381956],
    [70551093.8069, -134641779.5739, -20746.2629, 25.9379328139, 12.688504167, -0.0861172534],
  ],
  '2000-02-29': [
    [-1018488.469, -481118.3393, 29974.5423, 0.0101631283, -0.0120459465, -0.0001879476],
    [-48057942.3967, 22796699.9302, 6249080.5404, -31.6107510861, -41.6083890776, -0.4958669778],
    [10590930.1001, -108639398.244, -2118377.7031, 34.597141553, 3.6000101897, -1.947186359],
    [-140023692.965, 50909982.1113, 29808.8189, -10.815223826, -28.0643028925, 0.0007524986],
    [175673152.2635, 122959011.7425, -1727563.1614, -12.9402195343, 21.9171485286, 0.77753024],
    [555153078.7192, 493618588.355, -14473538.93, -8.8435314045, 10.381036392, 0.1549562601],
    [919178853.3862, 1015765433.2722, -54245886.7544, -7.667050028, 6.4627086269, 0.1923723654],
    [2181252971.9199, -2031587143.1286, -35809958.7046, 4.5913295901, 4.6666282846, -0.0421495217],
    [2536551459.0475, -3723577810.4608, 18222608.3582, 4.4566729207, 3.0912039188, -0.1663638275],
    [-140026349.9565, 50505900.926, 50189.0489, -9.8515148038, -28.0723742962, -0.0724250829],
  ],
  '2024-04-08': [
    [-1115394.2057, -532649.1742, 30640.9954, 0.0096864455, -0.0109022945, -0.0001185763],
    [-60074732.5117, -8914462.4445, 4753613.4213, -3.2637478151, -46.1473349758, -3.4701859348],
    [102253695.9099, -33988955.3369, -6393311.734, 10.6087581443, 33.1537220623, -0.1562268451],
    [-143317171.9561, -47605886.4285, 34161.3922, 8.8888110289, -28.4157472191, 0.0001976612],
    [150449202.7199, -142331043.9419, -6658727.9412, 17.4800492993, 19.7552070828, -0.014396767],
    [435530700.5284, 607733081.3697, -12265246.9893, -10.7653981293, 8.231494247, 0.2067152941],
    [1369214903.7782, -480128593.9827, -46166856.7091, 2.6576896874, 9.0961639924, -0.2639839577],
    [1788765013.5775, 2321401304.4193, -14552071.4265, -5.4443508969, 3.8392593563, 0.084789312],
    [4465474584.2429, -222125390.7852, -98337146.7489, 0.2341181775, 5.4607982169, -0.1178503784],
    [-142961405.5661, -47558703.0204, 29682.1759, 8.7518218843, -27.3320185957, 0.1003406405],
  ],
  '2149-12-31': [
    [119226.846, 703311.563, -2246.9059, -0.0096652372, 0.0011931736, 0.0001639499],
    [-58817323.5438, -15761421.0129, 4036378.6799, 2.982315293, -44.8519437652, -3.9460589812],
    [-45685448.1755, 97889046.4547, 4004539.016, -31.8052848219, -15.1229782325, 1.6186178007],
    [-18718355.1082, 146616357.8996, -51354.0015, -30.0474669735, -3.9320877826, 0.0035225064],
    [-60153715.3333, -214160188.8942, -3051721.3012, 24.2142322285, -4.4515037007, -0.6808469466],
    [-121437170.1585, -781408375.737, 6024803.3423, 12.7557291885, -1.3971147822, -0.2786762465],
    [171413549.3024, 1338637633.0191, -29847357.5949, -10.1056241762, 1.2097574111, 0.3832264761],
    [-1362534941.2198, -2467280511.3184, 8486857.1363, 5.9112445345, -3.6106808416, -0.0897803901],
    [142489033.9415, -4521977814.5486, 89842714.7069, 5.3976554606, 0.201957398, -0.1285688137],
    [-18595315.1661, 146235400.6171, -55332.6386, -29.1218592605, -3.601896381, -0.0867746798],
  ],
};

const data = readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url));
const calendar = new PlanetCalendar(data);
const system = () => solarBodies().map((body) => ({ ...body, acc: new Vector3() }));

test('date jumps recover direct DE440s states across the supported centuries', () => {
  const bodies = system().reverse(); // The table is indexed by solarIndex, independent of array order.
  for (const [date, rows] of Object.entries(reference)) {
    const day = dayOf(date);
    assert.equal(isoDay(day), date);
    calendar.set(bodies, day);
    for (const { name, solarIndex, pos, vel } of bodies) {
      const [x, y, z, vx, vy, vz] = rows[solarIndex];
      const km = pos
        .clone()
        .multiplyScalar(KM_PER_UNIT)
        .distanceTo(new Vector3(x, z, -y));
      const kms = vel
        .clone()
        .multiplyScalar(SPEED_KMS)
        .distanceTo(new Vector3(vx, vz, -vy));
      assert.ok(km < (name === 'Moon' ? 0.6 : 0.02), date + ' ' + name + ' position error ' + km + ' km');
      assert.ok(
        kms < (name === 'Moon' ? 2e-6 : 3e-8),
        date + ' ' + name + ' velocity error ' + kms + ' km/s',
      );
    }
  }
});

test('calendar rejects dates outside the ephemeris and invalid systems', () => {
  const bodies = system();
  assert.equal(MIN_DAY, dayOf('1850-01-01'));
  assert.equal(MAX_DAY, dayOf('2150-01-01') - 1 / 86400);
  calendar.set(bodies, MAX_DAY);
  for (const day of [NaN, Infinity, MIN_DAY - 1 / 86400, dayOf('2150-01-01')]) {
    assert.throws(() => calendar.set(bodies, day), /Invalid/);
  }
  assert.throws(() => calendar.set(bodies.slice(1), 0), /Invalid/);
  const invalid = system();
  invalid[0].solarIndex = 10;
  assert.throws(() => calendar.set(invalid, 0), /Unknown planet/);
  assert.throws(() => new PlanetCalendar(data.subarray(0, -1)), /Invalid/);
});

test('dates and clocks round consistently at midnight and whole seconds', () => {
  assert.equal(dayOf('2026-01-01'), 0);
  assert.equal(isoDay(-0.25), '2025-12-31');
  assert.equal(solarClock(-0.25), '18:00:00');
  assert.equal(isoDay(dayOf('2000-02-29') + 1), '2000-03-01');
  assert.equal(isoDay(MAX_DAY), '2149-12-31');
  assert.equal(solarClock(MAX_DAY), '23:59:59');
  for (const date of Object.keys(reference)) {
    const day = dayOf(date);
    const midnight = (day / DAYS_PER_UNIT) * DAYS_PER_UNIT;
    assert.equal(isoDay(midnight), date);
    assert.equal(solarClock(midnight), '00:00:00');
    assert.equal(solarClock(day + 1 / 86400), '00:00:01');
    assert.equal(solarClock(day - 1 / 86400), '23:59:59');
  }
});

test('TDB time entry is independent of local clocks, leap days and the ephemeris cutoff', () => {
  assert.equal(atTime(MIN_DAY, 0), MIN_DAY);
  assert.equal(atTime(dayOf('2149-12-31'), 86399), MAX_DAY);
  for (const [date, hour, minute, second] of [
    ['1850-01-01', 0, 0, 1],
    ['2000-02-29', 12, 34, 56],
    ['2025-12-31', 23, 59, 59],
    ['2026-03-08', 2, 30, 0], // Missing hour in America/Chicago
    ['2026-11-01', 1, 30, 0], // Repeated hour
    ['2100-03-01', 0, 0, 0],
    ['2149-12-31', 23, 59, 59],
    ['2400-02-29', 7, 8, 9],
    ['9999-12-31', 0, 0, 2],
    ['275760-09-13', 0, 0, 1],
    ['275760-09-13', 23, 59, 59],
  ]) {
    const time = [hour, minute, second].map((v) => String(v).padStart(2, '0')).join(':');
    const day = atTime(dayOf(date), hour * 3600 + minute * 60 + second);
    for (const value of [day, (day / DAYS_PER_UNIT) * DAYS_PER_UNIT]) {
      assert.equal(isoDay(value), date);
      assert.equal(solarClock(value), time, date);
    }
  }
  // Keep real sub-second playback on the current second.
  for (const date of ['1850-01-01', '2026-01-01', '9999-12-31', '275760-09-13']) {
    const day = atTime(dayOf(date), 43200) - 0.01 / 86400;
    assert.equal(solarClock((day / DAYS_PER_UNIT) * DAYS_PER_UNIT), '11:59:59');
  }
});

test('time entry rejects invalid dates and fields instead of rolling into the next day', () => {
  for (const day of [MIN_DAY - 1, dayOf('2100-02-29'), 0.5, NaN, Infinity, LAST_DAY + 1]) {
    assert.ok(Number.isNaN(atTime(day, 0)));
  }
  for (const value of [-1, 0.5, NaN, Infinity, '1', undefined, 86400]) {
    assert.ok(Number.isNaN(atTime(0, value)));
  }
  assert.ok(Number.isNaN(atTime(LAST_DAY, 1)));
  assert.ok(Number.isNaN(atTime(LAST_DAY, 86399)));
  assert.equal(atTime(LAST_DAY, 0), LAST_DAY);
});

test('playback rates advance one second, one hour or one Julian year per second', () => {
  assert.equal(DAYS_PER_SECOND * REAL_TIME * 86400, 1);
  assert.equal(DAYS_PER_SECOND * ONE_HOUR * 24, 1);
  assert.equal(DAYS_PER_SECOND * ONE_YEAR, 365.25);
});

test('dates outlive both the original table and the browser Date range', () => {
  for (const date of [
    '2150-01-01',
    '2400-02-29',
    '17190-03-06',
    '1000000-02-29',
    '1000000000-01-01',
    '1000000000000-01-01',
  ]) {
    const day = dayOf(date);
    assert.ok(validDay(day));
    assert.equal(isoDay(day), date);
    assert.equal(isoDay((day / DAYS_PER_UNIT) * DAYS_PER_UNIT), date);
    assert.equal(yearAt(day), Number(date.split('-')[0]));
  }
  assert.equal(dayOf('1000000-01-01') - dayOf('2000-01-01'), 2495 * 146097);
  assert.equal(solarDate(dayOf('1000000-01-01') / DAYS_PER_UNIT), '01 Jan 1000000');
  assert.equal(isoDay(dayOf('999999-12-31T23:59:59Z') + 1 / 86400), '1000000-01-01');
  assert.equal(dayOf(isoDay(LAST_DAY)), LAST_DAY);
  assert.equal(isoDay(dayOf('2200-02-28') + 1), '2200-03-01');
  for (const input of ['2200-02-29', '1000000-02-30', '99999999999999-01-01', '-', 'NaN', 'Infinity', ''])
    assert.ok(!validDay(dayOf(input)), input);
  assert.ok(!validDay(LAST_DAY + 1));
});

test('sub-frame increments survive fast and slow playback at large dates', () => {
  const clock = new PlaybackClock();
  const day = dayOf('1000000000-01-01');
  let t = day;
  for (let i = 0; i < 3600; i++) t = clock.advance(t, 1 / (60 * 86400));
  assert.equal(t, day + 1 / 1440);
  assert.equal(clock.advance(0, 1), 1);
});
