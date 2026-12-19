import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { formatDelay, lightSeconds, pulseRate, solarReadings } from '../src/engine/lightTime.ts';
import { KM_PER_UNIT, solarBodies } from '../src/engine/solar.ts';

test('the 1 January 2026 reference positions give geometric light times from Earth', () => {
  const bodies = solarBodies().map((b, i) => ({ ...b, id: i + 1 }));
  const rows = solarReadings(bodies);
  assert.equal(rows.length, 10);
  const byName = (name) => rows.find((row) => row.name === name);
  assert.equal(byName('Earth').earthKm, undefined);
  assert.equal(Math.round(byName('Moon').earthKm), 361026);
  assert.equal(lightSeconds(299792.458), 1);
  const moon = lightSeconds(byName('Moon').earthKm);
  assert.ok(Math.abs(moon - 1.204253) < 0.000001);
  assert.equal(formatDelay(moon), '1.20 s');
  assert.equal(formatDelay(2 * moon), '2.41 s');
  assert.equal(formatDelay(lightSeconds(byName('Sun').earthKm)), '8 min 11 s');
  assert.equal(formatDelay(lightSeconds(byName('Saturn').earthKm)), '1 h 20 min 48 s');
});

test('readings use the live Earth and 3D separation, ignoring names and enlarged disks', () => {
  const impostor = { id: 4, name: 'Earth', pos: new Vector3() };
  const earth = { id: 51, solarIndex: 3, name: 'Terra', pos: new Vector3(10, 20, 30) };
  const mars = { id: 73, solarIndex: 4, name: 'Mars', pos: new Vector3(12, 23, 36), displayRadius: 9 };
  const rows = solarReadings([impostor, mars, earth]);
  assert.deepEqual(
    rows.map(({ id, index, name }) => [id, index, name]),
    [[73, 4, 'Mars'], [51, 3, 'Terra']],
  );
  assert.equal(rows[0].earthKm, 7 * KM_PER_UNIT);
  assert.equal(rows[1].earthKm, undefined);
  assert.deepEqual(earth.pos.toArray(), [10, 20, 30]);
  assert.deepEqual(mars.pos.toArray(), [12, 23, 36]);
});

test('moving, deleting and restoring Earth with a reused ID never leaves a stale distance', () => {
  const mars = { id: 12, solarIndex: 4, name: 'Mars', pos: new Vector3() };
  const earth = { id: 17, solarIndex: 3, name: 'Earth', pos: new Vector3(1, 0, 0) };
  const distance = (origin) => solarReadings([mars, origin])[0].earthKm;
  assert.equal(distance(earth), KM_PER_UNIT);
  for (const x of [0, NaN, Infinity]) {
    earth.pos.x = x;
    assert.equal(distance(earth), undefined);
  }
  assert.equal(solarReadings([mars])[0].earthKm, undefined);
  assert.equal(distance({ id: 17, name: 'Earth', pos: new Vector3(2, 0, 0) }), undefined);
  assert.equal(distance({ ...earth, pos: new Vector3(0, 0, 3) }), 3 * KM_PER_UNIT);
});

test('light delays round before splitting into hours, minutes and seconds', () => {
  assert.equal(formatDelay(9.876), '9.88 s');
  assert.equal(formatDelay(10.6), '11 s');
  assert.equal(formatDelay(59.49), '59 s');
  assert.equal(formatDelay(59.5), '1 min 0 s');
  assert.equal(formatDelay(3599.49), '59 min 59 s');
  assert.equal(formatDelay(3599.5), '1 h 0 min 0 s');
});

test('the pulse uses real time for the Moon and accelerates long round trips', () => {
  assert.equal(pulseRate(1.204253), 1);
  assert.equal(pulseRate(4847.91771), 2000);
  for (const seconds of [0.1, 4, 4.01, 8, 20, 100, 490.7, 1202.9, 14999.4, 1e9]) {
    const rate = pulseRate(seconds);
    assert.ok(rate >= 1 && 2 * seconds / rate <= 8);
  }
});
