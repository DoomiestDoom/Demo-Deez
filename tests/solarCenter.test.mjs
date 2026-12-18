import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { alignSolarFrame, massCenter, nextCrossing, solarCenter, sunArc } from '../src/engine/solarCenter.ts';
import { dayOf, isoDay, LAST_DAY, MAX_DAY, MIN_DAY, PlanetCalendar } from '../src/engine/calendar.ts';
import { futureState } from '../src/engine/solarFuture.ts';
import { KM_PER_UNIT, solarBodies, SPEED_KMS } from '../src/engine/solar.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';
import { sunState } from '../src/engine/sunEphemeris.ts';

test('the reference frame follows the DE440s Sun and preserves all relative states', () => {
  const calendar = new PlanetCalendar(
    readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)),
  );
  const bodies = solarBodies().map((b) => ({ ...b, acc: new Vector3() }));
  for (const day of [MIN_DAY, -20618.5, 0, 351.625, 9000, MAX_DAY]) {
    calendar.set(bodies, day);
    const before = bodies.map((b) => ({ pos: b.pos.clone(), vel: b.vel.clone() }));
    alignSolarFrame(bodies, day);
    const state = sunState(day);
    const frame = solarCenter(bodies, true);
    assert.equal(frame.center.length(), 0);
    assert.deepEqual(frame.offset, state.pos);
    assert.deepEqual(bodies[0].vel, state.vel);
    assert.equal(frame.stats.offsetKm, state.pos.length() * KM_PER_UNIT);
    assert.equal(frame.stats.speedMps, state.vel.length() * SPEED_KMS * 1000);
    // The ten live bodies alone omit contributions included in JPL's SSB.
    if (day === 0) assert.ok(Math.abs(massCenter(bodies).length() * KM_PER_UNIT - 128.47) < 0.01);
    for (const [i, a] of bodies.entries())
      for (const [j, b] of bodies.entries()) {
        for (const key of ['pos', 'vel']) {
          const initial = before[i][key].clone().sub(before[j][key]);
          assert.ok(initial.distanceTo(a[key].clone().sub(b[key])) < 3e-13);
        }
      }
  }
});

test('edited systems use the mass-weighted position and velocity of every live body', () => {
  const [sun] = solarBodies();
  Object.assign(sun, { mass: 5, pos: new Vector3(1, 3, 7), vel: new Vector3(5, 2, 1) });
  const extra = { mass: 2, pos: new Vector3(8, 3, 7), vel: new Vector3(5, 2, 8) };
  const frame = solarCenter([extra, sun], false);
  assert.deepEqual(frame.center, new Vector3(3, 3, 7));
  assert.deepEqual(frame.offset, new Vector3(-2, 0, 0));
  assert.equal(frame.stats.speedMps, 2 * SPEED_KMS * 1000);
  assert.equal(frame.stats.reference, false);
  assert.equal(solarCenter([extra], false), null);
  assert.equal(solarCenter([sun], false).stats.speedMps, 0);
});

test('Sun tracks use the correct model for each point, including arcs spanning 2150', () => {
  for (const day of [MIN_DAY, 0, 351.6, MAX_DAY, dayOf('10000-01-01'), 365.25e9, LAST_DAY]) {
    for (const span of [10, 30, 60]) {
      const { past, future } = sunArc(day, span);
      assert.ok(past.at(-1).day <= day && future[0].day >= day);
      assert.ok(Math.abs(future.at(-1).day - past[0].day - span * 365.25) <= Number.EPSILON * Math.abs(day));
      assert.ok(future.length + past.length > 11 * span);
      let previous = -Infinity;
      for (const p of [...past, ...future]) {
        assert.ok(p.day > previous && p.day >= MIN_DAY && p.day <= LAST_DAY);
        assert.deepEqual(p.pos, p.day > MAX_DAY ? futureState(0, p.day).pos : sunState(p.day).pos);
        if (p.year) assert.equal(isoDay(p.day), p.year + '-01-01');
        previous = p.day;
      }
    }
  }
});

test('future solar systems retain their model frame and never report extrapolated JPL crossings', () => {
  const bodies = solarBodies();
  const original = solarBodies();
  alignSolarFrame(bodies, MAX_DAY + 10);
  assert.deepEqual(bodies, original);
  assert.equal(nextCrossing(MAX_DAY + 10), undefined);
});

test('every surface crossing is a change in three-dimensional distance, including dates near 2026', () => {
  const inside = (day) => sunState(day).pos.length() * KM_PER_UNIT < SOLAR_DATA[0].radiusKm;
  const dates = [];
  let previous = inside(MIN_DAY);
  for (let day = MIN_DAY + 1; day <= MAX_DAY; day++) {
    const current = inside(day);
    if (previous !== current) dates.push(day - 1);
    previous = current;
  }
  assert.equal(dates.length, 35);
  let t = MIN_DAY;
  for (const day of dates) {
    t = nextCrossing(t);
    assert.equal(Math.floor(t), day);
    assert.notEqual(inside(t - 1 / 86400), inside(t + 1 / 86400));
    assert.ok(Math.abs(sunState(t).pos.length() * KM_PER_UNIT - SOLAR_DATA[0].radiusKm) < 1e-5);
  }
  assert.equal(nextCrossing(t), undefined);
  const next = nextCrossing(dayOf('2026-12-18'));
  assert.equal(isoDay(next), '2027-03-08');
  assert.equal(isoDay(nextCrossing(next)), '2033-02-09');
});
