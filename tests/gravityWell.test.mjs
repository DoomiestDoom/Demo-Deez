import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { addWellAcceleration, strongestWellEffect } from '../src/engine/gravityWell.ts';
import { BASE_G } from '../src/engine/solar.ts';

test('attract and repel add opposite softened accelerations to existing gravity', () => {
  const center = new Vector3(6, 0, -2);
  const initial = new Vector3(1, 4, -5);
  const body = { pos: new Vector3(4, 2, -3), acc: initial.clone() };
  const middle = { pos: center.clone(), acc: initial.clone() };
  const pull = new Vector3(2, -2, 1).multiplyScalar(BASE_G * 650 / (9 + 4) ** 1.5);
  addWellAcceleration([middle, body], center, false);
  assert.ok(body.acc.distanceTo(initial.clone().add(pull)) < 1e-10);
  assert.deepEqual(middle.acc, initial);
  addWellAcceleration([middle, body], center, true);
  assert.ok(body.acc.distanceTo(initial) < 1e-10);
  assert.deepEqual(middle.acc, initial);
});

test('well preview ranks by added acceleration in 3D without changing the scene', () => {
  const center = new Vector3(5, 0, 3);
  const bodies = [
    { pos: new Vector3(5.25, 0, 3) },
    { pos: new Vector3(6, 8, 4) },
    { pos: new Vector3(5, 1, 4) },
    { pos: new Vector3(6, 0, 4) },
  ];
  const before = structuredClone({ bodies, center });
  const effect = strongestWellEffect(bodies, center);
  // The softened field peaks at √2. Prefer the first body on that shell.
  assert.equal(effect.body, bodies[2]);
  assert.equal(effect.distance, Math.SQRT2);
  assert.ok(Math.abs(effect.acceleration - BASE_G * 650 * Math.SQRT2 / 6 ** 1.5) < 1e-10);
  assert.deepEqual(structuredClone({ bodies, center }), before);
});

test('well preview distinguishes zero acceleration at the center from an empty scene', () => {
  const center = new Vector3(2, 0, 7);
  const body = { pos: center.clone() };
  assert.deepEqual(strongestWellEffect([body], center), { body, distance: 0, acceleration: 0 });
  assert.equal(strongestWellEffect([], center), undefined);
});
