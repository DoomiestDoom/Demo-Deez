import assert from 'node:assert/strict';
import test from 'node:test';
import { Quaternion, Vector3 } from 'three';
import {
  advanceDisk,
  armAngle,
  disks,
  haloSq,
  perDisk,
  seedDisk,
  tracerCount,
} from '../src/engine/galaxy.ts';
import { gravity, integrate, merge, touching } from '../src/engine/physics.ts';
import { pace, populate } from '../src/engine/presets.ts';
import { BASE_G } from '../src/engine/solar.ts';

function encounter() {
  const bodies = [];
  populate('galaxy', BASE_G, (_, pos, vel, options) => {
    bodies.push({ ...options, pos, vel, acc: new Vector3() });
  });
  const state = new Float32Array(6 * tracerCount);
  for (const index of [0, 1]) seedDisk(index, BASE_G, state, () => {});
  return { bodies, state };
}

test('both tilted disks rotate against the outward winding of their arms', () => {
  const { bodies, state } = encounter();
  assert.deepEqual(
    bodies.map((b) => b.galaxyIndex),
    [0, 1],
  );
  for (const [index, core] of bodies.entries()) {
    const inverse = new Quaternion().setFromEuler(disks[index].tilt).invert();
    const local = (i, offset, center) =>
      new Vector3()
        .fromArray(state, 6 * i + offset)
        .sub(center)
        .applyQuaternion(inverse);
    let fast = 0,
      slow = Infinity;
    for (let i = index * perDisk; i < (index + 1) * perDisk; i++) {
      const p = local(i, 0, core.pos);
      const v = local(i, 3, core.vel);
      const r = Math.hypot(p.x, p.z);
      const omega = (p.x * v.z - p.z * v.x) / (r * r);
      const expected = Math.sqrt((BASE_G * core.mass) / (r * r + haloSq) ** 1.5);
      assert.ok(Math.abs(omega - expected) < 0.0001);
      assert.ok(Math.abs(p.x * v.x + p.z * v.z) < 0.0002);
      for (const arm of [0, 1]) {
        const outward = armAngle(index, r + 0.01, arm) - armAngle(index, r, arm);
        assert.ok(omega * outward < 0);
      }
      if (r < 5) fast = Math.max(fast, omega);
      if (r > 15) slow = Math.min(slow, omega);
    }
    assert.ok(fast > 2 * slow);
  }
});

test('the pair grazes before merging and pulls stellar groups into extended tails', () => {
  const { bodies, state } = encounter();
  const h = 1 / 480;
  const refresh = () => gravity(bodies, BASE_G);
  function checkCenter() {
    for (const field of ['pos', 'vel']) {
      const sum = new Vector3();
      for (const b of bodies) sum.addScaledVector(b[field], b.mass);
      assert.ok(sum.length() < 1e-7);
    }
  }
  const distant = () => {
    let count = 0;
    for (let i = 0; i < state.length; i += 6) {
      const p = new Vector3().fromArray(state, i);
      if (bodies.every((b) => p.distanceTo(b.pos) > 27)) count++;
    }
    return count;
  };
  checkCenter();
  assert.equal(distant(), 0);
  let first = Infinity,
    contact = null;
  refresh();
  for (let i = 1; i <= 12 / h; i++) {
    advanceDisk(state, bodies, h, BASE_G);
    integrate(bodies, h, refresh);
    if (i * h <= 3) first = Math.min(first, bodies[0].pos.distanceTo(bodies[1].pos));
    if (i * h === 4) {
      assert.ok(first > 10 && first < 20);
      assert.ok(bodies[0].pos.distanceTo(bodies[1].pos) > first + 5);
      assert.ok(distant() > tracerCount / 10);
    }
    if (bodies.length === 2 && touching(...bodies)) {
      contact = (i * h) / pace('galaxy');
      merge(...bodies);
      bodies.pop();
      refresh();
    }
  }
  checkCenter();
  assert.ok(contact > 45 && contact < 75);
  assert.ok(state.every(Number.isFinite));
  assert.equal(bodies[0].mass, 800);
});

test('stars coast without gravity and respond to a user gravity well', () => {
  const p = new Float32Array([1, 0, 0, 0, 0, 2]);
  const { bodies } = encounter();
  advanceDisk(p, bodies, 0.5, 0);
  assert.deepEqual([...p], [1, 0, 1, 0, 0, 2]);
  advanceDisk(p, [], 0.5, 0, new Vector3(), 10);
  assert.ok(p[0] < 1 && p[3] < 0);
});
