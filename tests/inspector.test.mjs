import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { inspectorPrimary, nudgeVelocity, speedPreview } from '../src/engine/inspector.ts';
import { BASE_G, SPEED_KMS, solarBodies } from '../src/engine/solar.ts';

test('Moon and Earth previews match both velocity changes in the displayed frame at Reset', () => {
  const bodies = solarBodies();
  const before = structuredClone(bodies);
  for (const [index, host, faster, slower] of [
    [9, 3, [1.198, 40.97], [0.98, 20.39]],
    [3, 0, [33.301, 526.31], [27.246, 278.87]],
  ]) {
    const body = bodies[index];
    const primary = inspectorPrimary(body, bodies);
    assert.equal(primary, bodies[host]);
    const { prograde, brake } = speedPreview(body, primary, BASE_G);
    for (const [factor, preview, [kms, days]] of [
      [1.1, prograde, faster],
      [0.9, brake, slower],
    ]) {
      const velocity = nudgeVelocity(body, primary, factor);
      const relative = body.vel.clone().sub(primary.vel).multiplyScalar(factor);
      assert.ok(velocity.clone().sub(primary.vel).distanceTo(relative) < 1e-12);
      assert.ok(Math.abs(velocity.distanceTo(primary.vel) - preview.speed) < 1e-12);
      assert.ok(Math.abs(preview.speed * SPEED_KMS - kms) < 0.0005);
      assert.ok(Math.abs(preview.periodDays - days) < 0.005);
      assert.equal(preview.kick, false);
      assert.equal(preview.warning, undefined);
    }
  }
  assert.deepEqual(structuredClone(bodies), before);
});

test('a distant Moon or a missing Earth restores the Sun as the reference', () => {
  const bodies = solarBodies();
  const [sun, earth, moon] = [bodies[0], bodies[3], bodies[9]];
  assert.equal(inspectorPrimary(moon, [sun, moon]), sun);
  moon.pos.copy(earth.pos).add(new Vector3(0.3, 0, 0));
  assert.equal(inspectorPrimary(moon, bodies), sun);
  assert.equal(inspectorPrimary(earth, [earth, moon]), null);
  const twin = { ...moon, mass: earth.mass };
  assert.equal(inspectorPrimary(earth, [earth, twin]), twin);
});

test('a slow primary previews its kick and zero gravity still permits relative speed edits', () => {
  const bodies = solarBodies();
  const [sun, earth] = [bodies[0], bodies[3]];
  assert.equal(inspectorPrimary(sun, bodies), null);
  const { prograde, brake } = speedPreview(sun, null, BASE_G);
  assert.ok(sun.vel.length() > 0);
  assert.equal(prograde.kick, true);
  assert.equal(prograde.speed, 4);
  assert.deepEqual(nudgeVelocity(sun, null, 1.1), new Vector3(4, 0, 0));
  assert.ok(Math.abs(brake.speed - sun.vel.length() * 0.9) < 1e-12);
  const free = speedPreview(earth, sun, 0);
  assert.ok(Math.abs(free.brake.speed - earth.vel.distanceTo(sun.vel) * 0.9) < 1e-12);
  for (const preview of [prograde, brake, free.prograde, free.brake]) {
    assert.equal(preview.periodDays, undefined);
    assert.equal(preview.warning, undefined);
    assert.equal(preview.ellipse, undefined);
  }
});

test('escape and surface contact supersede nominal periods', () => {
  const bodies = solarBodies();
  const [earth, moon] = [bodies[3], bodies[9]];
  for (let i = 0; i < 3; i++) moon.vel.copy(nudgeVelocity(moon, earth, 1.1));
  const fast = speedPreview(moon, earth, BASE_G);
  assert.equal(fast.prograde.warning, 'escape');
  assert.equal(fast.prograde.periodDays, undefined);
  assert.equal(fast.brake.warning, undefined);

  // Braking from this circular orbit brings the surfaces into contact
  // even though the Moon's center would still pass outside Earth.
  const distance = 1.25 * (earth.radius + moon.radius);
  const circular = Math.sqrt(BASE_G * (earth.mass + moon.mass) / distance);
  moon.pos.copy(earth.pos).add(new Vector3(distance, 0, 0));
  moon.vel.copy(earth.vel).add(new Vector3(0, circular, 0));
  const low = speedPreview(moon, earth, BASE_G);
  assert.equal(low.brake.warning, 'contact');
  assert.equal(low.brake.periodDays, undefined);
  assert.equal(low.prograde.warning, undefined);

  // On an unbound radial path, only the inward direction leads to contact.
  for (const sign of [1, -1]) {
    moon.vel.copy(earth.vel).add(new Vector3(sign * 2 * circular, 0, 0));
    const { prograde, brake } = speedPreview(moon, earth, BASE_G);
    assert.equal(prograde.warning, sign > 0 ? 'escape' : 'contact');
    assert.equal(brake.warning, prograde.warning);
  }
});

test('all three ellipses share a focus and pass through the current body', () => {
  const [sun, mercury] = solarBodies();
  const radius = mercury.pos.distanceTo(sun.pos);
  const { current, prograde, brake } = speedPreview(mercury, sun, BASE_G);
  for (const { a, b, offset, angle } of [current, prograde.ellipse, brake.ellipse]) {
    assert.ok(Math.abs(b ** 2 + offset ** 2 - a ** 2) < 1e-10);
    const radians = (angle * Math.PI) / 180;
    const x = radius * Math.cos(radians) + offset;
    const y = -radius * Math.sin(radians);
    assert.ok(Math.abs((x / a) ** 2 + (y / b) ** 2 - 1) < 1e-10);
  }
});
