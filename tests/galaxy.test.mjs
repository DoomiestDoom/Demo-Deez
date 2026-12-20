import assert from 'node:assert/strict';
import test from 'node:test';
import { Quaternion, Vector3 } from 'three';
import {
  advanceDisk,
  armAngle,
  disks,
  distantGroups,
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

test('distant groups keep their disk of origin and use the nearest surviving core in 3D', () => {
  const a = { galaxyIndex: 0, pos: new Vector3() };
  const b = { galaxyIndex: 1, pos: new Vector3(90, 0, 0) };
  const star = { pos: new Vector3(0, 0, -31) };
  const state = new Float32Array(6 * tracerCount);
  state.set([0, 18, 24, 100, 0, 0]); // Exactly 30 units away, regardless of velocity.
  state.set([90, 0, 1], 6); // Group A near core B.
  state.set([0, 18, 24.01], 6 * (perDisk - 1));
  state.set([0, 0, -31], 6 * perDisk);
  state.set([0, -31, 0], 6 * (tracerCount - 1));
  const before = state.slice();
  assert.deepEqual(distantGroups(state, [star, b, a]), [1, 2]);
  assert.deepEqual(distantGroups(state, [a, star]), [2, 2]);
  assert.deepEqual(distantGroups(state, [b]), [perDisk - 1, perDisk]);
  assert.equal(distantGroups(state, [star]), null);
  assert.deepEqual(state, before);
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
  const checkTails = () => {
    let count = 0;
    const expected = [0, 0];
    for (let i = 0; i < tracerCount; i++) {
      const p = new Vector3().fromArray(state, 6 * i);
      const nearest = Math.min(...bodies.map((b) => p.distanceTo(b.pos)));
      if (nearest > 27) count++;
      if (nearest > 30) expected[Math.floor(i / perDisk)]++;
    }
    assert.deepEqual(distantGroups(state, bodies), expected);
    return count;
  };
  checkCenter();
  assert.equal(checkTails(), 0);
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
      assert.ok(checkTails() > tracerCount / 10);
    }
    if (bodies.length === 2 && touching(...bodies)) {
      contact = (i * h) / pace('galaxy');
      merge(...bodies);
      bodies.pop();
      refresh();
    }
  }
  checkCenter();
  checkTails();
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
