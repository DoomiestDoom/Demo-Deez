import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY, PlanetCalendar, dayOf, isoDay } from '../src/engine/calendar.ts';
import { moonMonth, moonPhase } from '../src/engine/moonPhase.ts';
import { KM_PER_UNIT, solarBodies } from '../src/engine/solar.ts';

const calendar = new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)));

test('the visible fraction uses the 3D angle at the Moon, with waxing in the Y-up ecliptic frame', () => {
  const earth = new Vector3(7, 9, -3);
  const sun = earth.clone().add(new Vector3(5, 0, 0));
  const phase = (x, y, z) => moonPhase(sun, earth, earth.clone().add(new Vector3(x, y, z)));
  assert.equal(phase(1, 0, 0).illuminated, 0);
  assert.equal(phase(-1, 0, 0).illuminated, 1);
  // With these deliberately short distances, the Sun, Earth and inclined
  // Moon form a 5–5–√50 triangle. The angle at the Moon is 45°.
  const east = phase(0, 3, -4);
  const west = phase(0, 3, 4);
  assert.equal(east.distanceKm, 5 * KM_PER_UNIT);
  assert.ok(Math.abs(east.illuminated - (1 + Math.SQRT1_2) / 2) < 1e-12);
  assert.equal(east.illuminated, west.illuminated);
  assert.equal(east.waxing, true);
  assert.equal(west.waxing, false);
  assert.equal(east.name, 'Near first quarter');
  assert.equal(west.name, 'Near last quarter');
  assert.deepEqual(earth.toArray(), [7, 9, -3]);
  assert.deepEqual(sun.toArray(), [12, 9, -3]);
});

test('January 2026 samples bracket the published primary lunar phases', () => {
  // USNO lists full Jan 3 10:03, last Jan 10 15:48, new Jan 18 19:52 and
  // first Jan 26 04:47 UT. Compare with the nearest midnight TDB to each.
  // https://aa.usno.navy.mil/calculated/moon/phases?year=2026
  const january = moonMonth(calendar, dayOf('2026-01-01'));
  const samples = [
    [3, 'Near full Moon', 1],
    [11, 'Near last quarter', 0.5],
    [19, 'Near new Moon', 0],
    [26, 'Near first quarter', 0.5],
  ];
  for (const [date, name, fraction] of samples) {
    const phase = january[date - 1];
    assert.equal(phase.name, name);
    assert.ok(Math.abs(phase.illuminated - fraction) < (fraction === 0.5 ? 0.04 : 0.01));
  }
  assert.equal(january[0].name, 'Waxing gibbous');
  assert.equal(january[6].name, 'Waning gibbous');
  assert.equal(january[14].name, 'Waning crescent');
  assert.equal(january[21].name, 'Waxing crescent');
});

test('the preview covers whole Gregorian months and stays inside the DE440s date range', () => {
  assert.equal(isoDay(moonMonth(calendar, MIN_DAY)[0].day), '1850-01-01');
  assert.equal(isoDay(moonMonth(calendar, MAX_DAY).at(-1).day), '2149-12-31');
  for (const invalid of [MIN_DAY - 1, MAX_DAY + 1, NaN, Infinity]) {
    assert.deepEqual(moonMonth(calendar, invalid), []);
  }
  for (const [month, count] of [['1900-02', 28], ['2000-02', 29], ['2100-02', 28], ['2026-04', 30]]) {
    const first = dayOf(month + '-01');
    const rows = moonMonth(calendar, first + 12.5);
    assert.equal(rows.length, count);
    rows.forEach((row, index) => assert.equal(row.day, first + index));
  }
});

test('a month stepped across a change of ephemeris anchor agrees with direct date jumps', () => {
  const rows = moonMonth(calendar, dayOf('2026-02-15'));
  assert.notEqual(calendar.anchor(rows[0].day), calendar.anchor(rows.at(-1).day));
  const bodies = solarBodies().map((body) => ({ ...body, acc: new Vector3() }));
  for (const row of rows) {
    calendar.set(bodies, row.day);
    const direct = moonPhase(bodies[0].pos, bodies[3].pos, bodies[9].pos);
    assert.equal(row.name, direct.name);
    assert.equal(row.waxing, direct.waxing);
    assert.ok(Math.abs(row.distanceKm - direct.distanceKm) < 0.001);
    assert.ok(Math.abs(row.illuminated - direct.illuminated) < 1e-8);
  }
});
