import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { closestApproaches, distanceKm } from '../src/engine/approaches.ts';
import { dayOf, isoDay, MAX_DAY, MIN_DAY, PlanetCalendar, yearAt } from '../src/engine/calendar.ts';
import { PlanetPaths } from '../src/engine/planetPaths.ts';
import { AU_KM, SOLAR_DATA } from '../src/engine/solarData.ts';

const calendar = new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)));
const paths = new PlanetPaths(calendar);

test('distances use all three axes, Earth as origin and kilometers at the reference epoch', () => {
  const earth = SOLAR_DATA[3].position;
  for (const index of [1, 2, 4, 5, 6, 7, 8]) {
    const delta = SOLAR_DATA[index].position.map((value, i) => value - earth[i]);
    assert.ok(Math.abs(distanceKm(paths, index, 0) - AU_KM * Math.hypot(...delta)) < 1);
  }
});

test('passes are chronological local minima, including repeated Mercury passes and years without Mars', () => {
  const events = closestApproaches(paths, 2026);
  assert.deepEqual(events.map((event) => event.index), [5, 1, 1, 8, 6, 2, 1, 7]);
  for (const [i, { index, day, km }] of events.entries()) {
    if (i) assert.ok(day > events[i - 1].day);
    assert.equal(km, distanceKm(paths, index, day));
    for (const offset of [-1 / 24, 1 / 24]) assert.ok(km < distanceKm(paths, index, day + offset));
  }
  const venus = events.find((event) => event.index === 2);
  assert.equal(isoDay(venus.day), '2026-10-25');
  assert.ok(Math.abs(venus.km - 40_810_000) < 1000);
  const mars = closestApproaches(paths, 2003).find((event) => event.index === 4);
  assert.equal(isoDay(mars.day), '2003-08-27');
  assert.ok(Math.abs(mars.km - 55_758_000) < 1000);
});

test('the refined TDB instant determines the year across midnight and calendar boundaries', () => {
  for (const [year, index, date] of [[2003, 6, '2003-12-31'], [2030, 1, '2030-01-01']]) {
    const passes = [year - 1, year, year + 1].flatMap((y) => closestApproaches(paths, y));
    const matches = passes.filter((p) => p.index === index && isoDay(p.day) === date);
    assert.equal(matches.length, 1);
    assert.ok(closestApproaches(paths, year).some((p) => p.day === matches[0].day));
    assert.ok(matches[0].day > dayOf(date));
  }
  for (const year of [1850, 2149]) {
    const events = closestApproaches(paths, year);
    assert.equal(events.length, 8);
    assert.ok(events.every(({ day }) => yearAt(day) === year));
  }
  for (const year of [1849, 2150, 2024.5, NaN]) assert.deepEqual(closestApproaches(paths, year), []);
  for (const day of [MIN_DAY - 1, MAX_DAY + 1, NaN]) {
    assert.throws(() => distanceKm(paths, 1, day), RangeError);
  }
});
