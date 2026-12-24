import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { MAX_DAY, MIN_DAY, PlanetCalendar, dayOf, isoDay, solarClock } from '../src/engine/calendar.ts';
import {
  formatMoonIllumination, moonArcminutes, moonAt, moonDistances, moonEvents, moonMonth, moonPhase,
} from '../src/engine/moonPhase.ts';
import { PlanetPaths } from '../src/engine/planetPaths.ts';
import { KM_PER_UNIT, solarBodies } from '../src/engine/solar.ts';

const calendar = new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)));
const paths = new PlanetPaths(calendar);

test('lunar illumination labels reserve 0.0% and 100.0% for exact endpoints', () => {
  for (const [fraction, label] of [
    [0, '0.0% lit'],
    [0.00049, 'under 0.1% lit'],
    [0.0005, '0.1% lit'],
    [0.00051, '0.1% lit'],
    [0.5, '50.0% lit'],
    [0.99949, '99.9% lit'],
    [0.9995, 'over 99.9% lit'],
    [0.99951, 'over 99.9% lit'],
    [1, '100.0% lit'],
  ]) assert.equal(formatMoonIllumination(fraction), label, String(fraction));
});

test('January 2026 has two perigees and one apogee, each at the local extreme minute', () => {
  const { samples, events } = moonDistances(paths, dayOf('2026-01-01'), 31);
  assert.equal(samples.length, 125);
  assert.deepEqual(events.map(({ day, kind }) => {
    const km = moonAt(calendar, day).distanceKm;
    for (const offset of [-1, 1]) {
      const t = day + offset / 1440;
      const neighbor = paths.positionAt(3, t).distanceTo(paths.positionAt(9, t));
      const center = paths.positionAt(3, day).distanceTo(paths.positionAt(9, day));
      assert.ok(kind === 'Perigee' ? center < neighbor : center > neighbor);
    }
    const angle = moonArcminutes(km);
    assert.ok(Math.abs(Math.sin(angle * Math.PI / 21600) * km - 1737.4) < 1e-9);
    return [kind, isoDay(day), solarClock(day), Math.round(km), angle.toFixed(2)];
  }), [
    ['Perigee', '2026-01-01', '21:46:00', 360348, '33.15'],
    ['Apogee', '2026-01-13', '20:48:00', 405438, '29.46'],
    ['Perigee', '2026-01-29', '21:47:00', 365871, '32.65'],
  ]);
});

test('the distance chart includes the final second and assigns near-midnight passes to just one month', () => {
  const month = (iso, days) => {
    const first = dayOf(iso);
    const { samples, events } = moonDistances(paths, first, days);
    assert.equal(samples[0].day, first);
    assert.equal(samples.at(-1).day, first + days - 1 / 86400);
    assert.ok(samples.every(({ day, km }) => day >= MIN_DAY && day <= MAX_DAY && km > 350000 && km < 410000));
    assert.ok(events.every(({ day }) => day >= first && day < first + days));
    return events.map(({ day, kind }) => [isoDay(day), solarClock(day), kind]);
  };
  assert.equal(month('1850-01-01', 31).length, 2);
  assert.equal(month('2149-12-01', 31).length, 2);
  assert.deepEqual(month('1909-04-01', 30).at(-1), ['1909-04-30', '23:59:00', 'Apogee']);
  assert.equal(month('1909-05-01', 31)[0][2], 'Perigee');
  assert.equal(month('2052-08-01', 31).at(-1)[2], 'Perigee');
  assert.deepEqual(month('2052-09-01', 30)[0], ['2052-09-01', '00:03:00', 'Apogee']);
  assert.deepEqual(month('2135-02-01', 28), [['2135-02-16', '15:03:00', 'Apogee']]);
});

test('the time slider previews the Moon at the entered second, including before the epoch', () => {
  const leap = dayOf('2000-02-29');
  const bodies = solarBodies().map((b) => ({ ...b, acc: new Vector3() }));
  for (const day of [MIN_DAY, leap, leap + 45296 / 86400, -1 / 86400, 0, MAX_DAY]) {
    const sample = moonAt(calendar, day);
    calendar.set(bodies, day);
    const [sun, , , earth, , , , , , moon] = bodies;
    const angle = earth.pos.clone().sub(moon.pos).angleTo(sun.pos.clone().sub(moon.pos));
    assert.equal(sample.day, day);
    assert.ok(Math.abs(sample.illuminated - (1 + Math.cos(angle)) / 2) < 1e-12);
    assert.equal(sample.distanceKm, moon.pos.distanceTo(earth.pos) * KM_PER_UNIT);
  }
  assert.equal((moonAt(calendar, leap).illuminated * 100).toFixed(1), '33.1');
  assert.equal((moonAt(calendar, leap + 45296 / 86400).illuminated * 100).toFixed(1), '28.5');
  assert.throws(() => moonAt(calendar, MAX_DAY + 1 / 86400), /Invalid/);
});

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

test('January 2026 phase estimates agree with USNO and the simulation at the displayed minute', () => {
  // Allow four minutes for the geometric model and the difference between TDB and USNO's UT.
  const expected = [
    ['Full Moon', '03T10:03Z'],
    ['Last quarter', '10T15:48Z'],
    ['New Moon', '18T19:52Z'],
    ['First quarter', '26T04:47Z'],
  ];
  const events = moonEvents(paths, dayOf('2026-01-15'));
  assert.deepEqual(events.map((event) => event.name), expected.map(([name]) => name));
  const bodies = solarBodies().map((body) => ({ ...body, acc: new Vector3() }));
  for (const [i, event] of events.entries()) {
    const minute = event.day * 1440;
    assert.ok(Math.abs(minute - Math.round(minute)) < 1e-8);
    const reference = Math.round(dayOf('2026-01-' + expected[i][1]) * 1440);
    assert.ok(Math.abs(Math.round(minute) - reference) <= 4, event.name);
    calendar.set(bodies, event.day);
    const direct = moonPhase(bodies[0].pos, bodies[3].pos, bodies[9].pos);
    assert.ok(Math.abs(event.distanceKm - direct.distanceKm) < 1);
    assert.ok(Math.abs(event.illuminated - direct.illuminated) < 1e-5);
  }
});

test('May 2026 has two full Moons, including one on the last day', () => {
  const events = moonEvents(paths, dayOf('2026-05-31') + 0.5);
  assert.equal(events.length, 5);
  const full = events.filter((event) => event.name === 'Full Moon');
  assert.deepEqual(full.map((event) => isoDay(event.day)), ['2026-05-01', '2026-05-31']);
});

test('a short month can skip a phase, and a midnight event keeps its date', () => {
  assert.deepEqual(moonEvents(paths, dayOf('2018-02-01')).map((event) => event.name),
    ['Last quarter', 'New Moon', 'First quarter']);
  const midnight = dayOf('2100-12-31');
  const event = moonEvents(paths, midnight).at(-1);
  assert.equal(event.name, 'New Moon');
  assert.equal(event.day, midnight);
});

test('phase estimates stay in the requested month at both calendar limits', () => {
  for (const limit of [MIN_DAY, MAX_DAY]) {
    const events = moonEvents(paths, limit);
    assert.ok(events.length >= 4 && events.length <= 5);
    assert.ok(events.every(({ day }) => isoDay(day).slice(0, 7) === isoDay(limit).slice(0, 7)));
  }
  for (const invalid of [MIN_DAY - 1, MAX_DAY + 1, NaN, Infinity]) {
    assert.deepEqual(moonEvents(paths, invalid), []);
  }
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
