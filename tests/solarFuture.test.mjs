import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { MAX_DAY, PlanetCalendar, isoDay } from '../src/engine/calendar.ts';
import { alignSolarFrame } from '../src/engine/solarCenter.ts';
import { solarBodies, KM_PER_UNIT, SPEED_KMS, DAYS_PER_UNIT } from '../src/engine/solar.ts';
import { FUTURE_ANCHOR_END, futureModel, futureState, setFuture } from '../src/engine/solarFuture.ts';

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
  const system = bodies(),
    mass = system.reduce((a, b) => a + b.mass, 0);
  const saved = futureState(3, MAX_DAY + 12345);
  for (const day of [365.25e9, Number.MAX_SAFE_INTEGER, 1e7, 365.25e11]) {
    setFuture(system, day);
    assert.match(futureModel(day), /Kepler/);
    const distance = system[3].pos.distanceTo(system[9].pos) * KM_PER_UNIT;
    assert.ok(distance > 330000 && distance < 450000);
    const center = new Vector3(),
      speed = new Vector3();
    for (const b of system) {
      assert.ok(Number.isFinite(b.acc.length()) && b.pos.length() < 660);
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
