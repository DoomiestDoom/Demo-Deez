import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { MAX_DAY, PlanetCalendar, isoDay } from '../src/engine/calendar.ts';
import { alignSolarFrame } from '../src/engine/solarCenter.ts';
import {
  solarBodies,
  BASE_G,
  KM_PER_UNIT,
  SPEED_KMS,
  DAYS_PER_UNIT,
  SUN_MASS,
  UNITS_PER_AU,
} from '../src/engine/solar.ts';
import { FUTURE_ANCHOR_END, futureModel, futureState, setFuture } from '../src/engine/solarFuture.ts';
import {
  ageDay,
  advanceSun,
  closestEarthOrbit,
  earthClearance,
  earthTrack,
  solarEnd,
  DAYS_PER_GYR,
  isEngulfed,
  solarAge,
  solarHistory,
  solarSample,
  solarWindTrack,
  WATCH_SECONDS,
} from '../src/engine/liveSun.ts';
import { AU_KM } from '../src/engine/solarData.ts';
import { stellarAt } from '../src/engine/stellarTracks.ts';
import { solarAU } from '../src/engine/stellarEvolution.ts';
import { windOrbit } from '../src/engine/windOrbit.ts';

const bodies = () => solarBodies().map((b) => ({ ...b, acc: new Vector3() }));
const calendar = new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)));

test('the gravity extension starts at the outgoing DE440s state without changing the old date guard', () => {
  const old = bodies(),
    next = bodies().reverse();
  calendar.set(old, MAX_DAY);
  alignSolarFrame(old, MAX_DAY);
  assert.throws(() => calendar.set(old, MAX_DAY + 0.1));
  setFuture(next, MAX_DAY);
  for (const b of next) {
    const a = old[b.solarIndex];
    assert.ok(b.pos.distanceTo(a.pos) * KM_PER_UNIT < 1e-5);
    assert.ok(b.vel.distanceTo(a.vel) * SPEED_KMS < 1e-12);
    assert.ok(b.acc.length() > 0);
  }
  assert.equal(isoDay(FUTURE_ANCHOR_END), '17190-03-06');
});

// Direct type-2 SPK evaluations at fractional days near the centers of
// distinct integration blocks. Body order follows solarData.ts. Each row
// is TDB day, J2000 [X,Z,-Y] in km and velocity in km/s.
const reference = [
  [560879.35, 61598.1449, 9376.6802, -213230.51989, -0.00973451106, 0.00018760728, 0.00040783267],
  [46079.35, -59494885.89858, 4497093.276, 10711847.95424, -1.15095364719, -3.64711553685, 45.8286360497],
  [126863.35, -65925356.57883, 5037566.00141, -84872034.2389, -27.66210027147, 1.26689019063, 21.81504966217],
  [
    1785311.35, 118213803.55709, -1305739.43163, -91158058.01477, -18.61289747621, -0.18235864703,
    -23.33858193147,
  ],
  [2878271.35, -236324504.12722, 33290.70975, 79842679.60228, 7.37323257243, -0.40269557403, 20.55705233408],
  [3125375.35, -505644194.54814, 17896599.78722, 646328127.65806, 9.84172273767, -0.1351373081, 7.4444428305],
  [
    5271695.35, 1431351837.61944, -47170199.06954, -41253415.80712, -0.13330844778, 0.07103835637,
    -9.60676451126,
  ],
  [
    5384159.35, -1787473128.71991, 20055148.05055, 2123211042.09233, 5.25050142984, -0.05623220048,
    4.67938384799,
  ],
  [
    5537807.35, 4442577700.1543, -116023786.53467, -471799826.48322, -0.62060870904, -0.09689364422,
    -5.43361691484,
  ],
  [
    228239.35, 87454256.64703, -196986.82871, -119287010.32666, -24.36492277916, -0.0822252078,
    -18.52799668033,
  ],
];

test('independent DE440 and DE441 samples constrain positions and velocities between anchors', () => {
  reference.forEach(([day, x, y, z, u, v, w], i) => {
    const { pos, vel } = futureState(i, day);
    const dr = pos.multiplyScalar(KM_PER_UNIT).distanceTo(new Vector3(x, y, z));
    const dv = vel.multiplyScalar(SPEED_KMS).distanceTo(new Vector3(u, v, w));
    assert.ok(dr < (i === 9 ? 50 : 6), i + ' position ' + dr + ' km');
    assert.ok(dv < (i === 9 ? 2e-4 : 1e-5), i + ' velocity ' + dv + ' km/s');
  });
});

test('position and velocity remain continuous at the clock, blend, record and Kepler boundaries', () => {
  for (const day of [
    MAX_DAY,
    MAX_DAY + 752,
    MAX_DAY + 792,
    MAX_DAY + 832,
    MAX_DAY + 1584,
    FUTURE_ANCHOR_END,
  ]) {
    for (let i = 0; i < 10; i++) {
      const at = futureState(i, day);
      for (const dt of [1 / 86400, -1 / 86400]) {
        const next = day + dt;
        if (next < MAX_DAY) continue;
        const { pos, vel } = futureState(i, next);
        const expected = at.pos.clone().addScaledVector(at.vel, (next - day) / DAYS_PER_UNIT);
        assert.ok(pos.distanceTo(expected) * KM_PER_UNIT < 0.0003, i + ' position jump at ' + day);
        assert.ok(vel.distanceTo(at.vel) * SPEED_KMS < 0.0001, i + ' velocity jump at ' + day);
      }
    }
  }
});

test('far jumps keep a bound Earth-Moon pair and Sun reflex, independent of request order', () => {
  const system = bodies();
  const saved = futureState(3, MAX_DAY + 12345);
  for (const day of [
    365.25e9,
    Number.MAX_SAFE_INTEGER,
    1e7,
    ageDay(11.6),
    ageDay(solarHistory.peak.age),
    365.25e11,
  ]) {
    setFuture(system, day);
    assert.match(futureModel(day), /Kepler/);
    const sun = solarSample(day);
    assert.equal(system[0].mass, SUN_MASS * sun.mass);
    const active = system.filter((b) => !isEngulfed(b.solarIndex, day));
    const mass = active.reduce((a, b) => a + b.mass, 0);
    const distance = system[3].pos.distanceTo(system[9].pos) * KM_PER_UNIT;
    assert.ok(distance > 330000 && distance < 450000);
    const center = new Vector3(),
      speed = new Vector3();
    for (const b of active) {
      // Neptune expands from ~30 to ~55 AU around the remnant.
      assert.ok(Number.isFinite(b.acc.length()) && b.pos.length() < 660 / sun.mass);
      center.addScaledVector(b.pos, b.mass / mass);
      speed.addScaledVector(b.vel, b.mass / mass);
    }
    assert.ok(center.length() < 1e-10 && speed.length() < 1e-10);
    assert.ok(system[0].pos.length() > 0.0001);
  }
  assert.deepEqual(futureState(3, MAX_DAY + 12345), saved);
  assert.throws(() => futureState(11, MAX_DAY + 1));
  assert.throws(() => futureState(3, Infinity));
  assert.throws(() => setFuture([], MAX_DAY + 1));
});

test('wind phase integrates squared total mass across knots and the fixed remnant', () => {
  // M(t) = 2^(-t/100), with 0.25 solar masses in the companion.
  const points = [0, 100, 200].map((t) => ({ age: t / DAYS_PER_GYR, mass: 2 ** (-t / 100) }));
  const period = 7;
  const phase = windOrbit({ points }, points[0], 0.25, period);
  const k = -Math.LN2 / 100;
  for (const day of [0, 34, 99.99, 100, 100.01, 199, 200, 1000, 80]) {
    const t = Math.min(day, 200);
    const integrated =
      (Math.expm1(2 * k * t) / (2 * k) +
        (0.5 * Math.expm1(k * t)) / k +
        0.25 ** 2 * t +
        (day - t) * 0.5 ** 2) /
      1.25 ** 2;
    const { scale, phaseDays } = phase(day);
    assert.ok(Math.abs(scale - 1.25 / (2 ** (-t / 100) + 0.25)) < 1e-12);
    assert.ok(Math.abs(phaseDays - (integrated % period)) < 1e-11);
  }
  const backwards = windOrbit({ points }, points[1], 0.25, period);
  assert.equal(backwards(0).phaseDays, 0);
  assert.ok(Math.abs(backwards(-100).scale - 0.75 / 1.25) < 1e-12);
});

test('the white dwarf slows and widens planetary orbits, with gravity from the surviving masses', () => {
  const system = bodies();
  const day = ageDay(14);
  setFuture(system, day);
  assert.equal(solarSample(day).stage, 'White dwarf');
  const sun = system[0],
    earth = system[3];
  const radius = earth.pos.distanceTo(sun.pos) / UNITS_PER_AU;
  const speed = earth.vel.distanceTo(sun.vel) * SPEED_KMS;
  assert.ok(radius > 1.78 && radius < 1.9);
  assert.ok(speed > 15 && speed < 17);
  const expected = new Vector3();
  for (const b of system.slice(3)) {
    const r = b.pos.clone().sub(sun.pos);
    expected.addScaledVector(r, (BASE_G * b.mass) / r.length() ** 3);
  }
  assert.ok(sun.acc.distanceTo(expected) < 1e-15);
  for (const epoch of [ageDay(11.66768), day]) {
    const { vel } = futureState(5, epoch);
    const difference = futureState(5, epoch + 0.25).pos.sub(futureState(5, epoch - 0.25).pos);
    assert.ok(difference.multiplyScalar(DAYS_PER_UNIT / 0.5).distanceTo(vel) * SPEED_KMS < 1e-5);
  }
});

test('Watch reaches perihelion at contact, losses persist through contraction and rewind restores planets', () => {
  const system = bodies();
  for (const i of [1, 2]) {
    const contact = ageDay(solarHistory.planets[i - 1].engulfed);
    assert.equal(solarAge(contact), solarHistory.planets[i - 1].engulfed);
    const before = contact - 1;
    assert.equal(isEngulfed(i, before), false);
    const normal = futureState(i, before);
    setFuture(system, before, true);
    const r = system[i].pos.clone().sub(system[0].pos);
    const v = system[i].vel.clone().sub(system[0].vel);
    const surface = solarSample(before).radius * solarAU * UNITS_PER_AU;
    assert.ok(Math.abs(r.length() / surface - 1) < 0.005);
    assert.ok(Math.abs(r.normalize().dot(v.normalize())) < 1e-6);
    assert.deepEqual(futureState(i, before), normal);
    for (const day of [contact, ageDay(15)]) {
      assert.equal(isEngulfed(i, day), true);
      setFuture(system, day);
      assert.deepEqual(system[i].pos, system[0].pos);
      assert.equal(system[i].acc.length(), 0);
    }
    setFuture(system, FUTURE_ANCHOR_END);
    assert.equal(system[0].mass, SUN_MASS);
    assert.ok(system[i].acc.length() > 0);
  }
});

test('Watch keeps advancing through the rapid wind and slows down around the remnant', () => {
  const { timeline } = solarHistory;
  const start = timeline.position(6);
  const end = timeline.position(14);
  const frame = 1 / (60 * WATCH_SECONDS);
  const earth = (u) => {
    const day = ageDay(timeline.ageAt(u));
    const body = (i) => futureState(i, day, undefined, undefined, true).pos;
    return body(3).sub(body(0));
  };
  let previous = earth(start);
  const pole = previous
    .clone()
    .cross(earth(start + frame))
    .normalize();
  for (let u = start + frame; u <= end; u += frame) {
    const next = earth(u);
    const angle = previous.angleTo(next);
    assert.ok(angle > 0.003 && angle < 0.013);
    assert.ok(previous.cross(next).dot(pole) > 0);
    previous = next;
  }
  const initial = earth(start).angleTo(earth(start + frame));
  const final = earth(end).angleTo(earth(end + frame));
  assert.ok(Math.abs(final / initial - solarSample(ageDay(14)).mass ** 2) < 0.02);
});

test('Earth’s orbit comes closest to the solar surface before the largest thermal pulse', () => {
  const { peak, reference, planets } = solarHistory;
  const min = earthClearance(solarSample(ageDay(closestEarthOrbit.age)));
  const largest = earthClearance(peak);
  assert.deepEqual(min, closestEarthOrbit);
  assert.equal(Math.round((peak.age - min.age) * 1e9), 234138);
  assert.equal(Math.round(min.gap * AU_KM), 3139349);
  assert.equal(Math.round(largest.gap * AU_KM), 5137334);
  assert.ok(min.radius < largest.radius && min.peri < largest.peri);
  assert.equal(earthTrack[0].age, reference.age);
  assert.equal(earthTrack.at(-1).age, solarAge(solarEnd));

  // Protect the fixed 0–2 AU plot and the positive-gap endpoint bound,
  // including intervals where both the Sun and Earth's orbit expand.
  const earth = planets[2];
  const k = earth.axis * (1 - earth.ecc) * (reference.mass + earth.mass);
  for (const [i, point] of earthTrack.entries()) {
    assert.ok(point.gap >= min.gap && point.gap > 0 && point.peri < 2);
    if (!i) continue;
    const a = earthTrack[i - 1];
    for (const f of [0.25, 0.5, 0.75]) {
      const s = stellarAt(solarWindTrack, a.age + f * (point.age - a.age));
      const gap = k / (s.mass + earth.mass) - s.radius * solarAU;
      assert.ok(gap >= Math.min(a.gap, point.gap) - 1e-12);
    }
  }
});

test('adaptive solar playback visits both contacts in order, ends on the remnant and can seek back', () => {
  let day = 0;
  const counts = [];
  let nearPeak = 0;
  const stages = new Set();
  for (let frame = 0; frame < 1500 && day < solarEnd; frame++) {
    const next = advanceSun(day, 0.1);
    assert.ok(next > day);
    stages.add(solarSample(next).stage);
    if (solarSample(next).radius > 0.9 * solarHistory.peak.radius) nearPeak++;
    const n = solarBodies().filter((b) => !isEngulfed(b.solarIndex, next)).length;
    if (n !== counts.at(-1)) counts.push(n);
    day = next;
  }
  assert.equal(day, solarEnd);
  assert.ok(nearPeak >= 10);
  assert.deepEqual(counts, [10, 9, 8]);
  assert.ok(stages.has('Red giant') && stages.has('White dwarf'));
  assert.equal(advanceSun(day, 60), solarEnd);
  assert.equal(advanceSun(0, 60), advanceSun(0, 0.12));
  assert.equal(isEngulfed(1, 0), false);
});
