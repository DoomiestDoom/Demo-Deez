import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { beltCapacity, beltSeeds, planBelt } from '../src/engine/asteroidBelt.ts';
import { BASE_G } from '../src/engine/solar.ts';

function star() {
  return { name: 'Sun', mass: 460, radius: 4, pos: new Vector3(), vel: new Vector3(5, -2, 7) };
}

test('belt taps clear the surface and resizing preserves the sampled pattern', () => {
  const sun = star();
  const start = sun.pos.clone();
  const seeds = beltSeeds(() => 0.25);
  const plan = (x) => planBelt(start, new Vector3(x, 0, 0), sun, seeds, 1, false, false);
  const tap = plan(0);
  assert.equal(tap.anchor, 'Sun');
  assert.equal(tap.inner, 6.2);
  assert.ok(Math.abs(tap.outer - 7.8) < 1e-12);
  assert.equal(tap.rocks.length, 26);
  const drag = plan(20);
  assert.equal(drag.inner, 16.8);
  assert.ok(Math.abs(drag.outer - 22.8) < 1e-12);
  for (const [i, rock] of drag.rocks.entries()) {
    assert.equal(rock.pos.y, -0.225);
    assert.ok(Math.abs(Math.hypot(rock.pos.x, rock.pos.z) - 18.3) < 1e-12);
    const previous = tap.rocks[i];
    assert.equal(rock.radius, previous.radius);
    assert.ok(Math.abs(rock.pos.x * previous.pos.z - rock.pos.z * previous.pos.x) < 1e-12);
  }
  assert.deepEqual(plan(0), tap);
});

test('a belt follows a moving attractor within the snap distance and reverses in its frame', () => {
  const sun = star();
  const start = new Vector3();
  const pointer = new Vector3(12, 0, 0);
  const seeds = beltSeeds(() => 0.5);
  const plan = (solar, reverse) => planBelt(start, pointer, sun, seeds, 1, solar, reverse);
  sun.pos.set(4, 2, 3);
  for (const solar of [false, true]) {
    const forward = plan(solar, false);
    const back = plan(solar, true);
    assert.deepEqual(forward.center, sun.pos);
    forward.rocks.forEach(({ pos, vel }, i) => {
      const r = pos.clone().sub(sun.pos);
      const v = vel.clone().sub(sun.vel);
      assert.ok(Math.abs(r.dot(v)) < 1e-10);
      assert.ok(Math.abs(v.lengthSq() * r.length() - BASE_G * sun.mass) < 1e-9);
      assert.equal(Math.sign(r.x * v.z - r.z * v.x), solar ? -1 : 1);
      assert.deepEqual(back.rocks[i].pos, pos);
      assert.ok(back.rocks[i].vel.clone().sub(sun.vel).add(v).length() < 1e-12);
    });
  }
  sun.pos.set(9, 0, 0);
  const free = plan(false, false);
  assert.equal(free.anchor, undefined);
  assert.deepEqual(free, planBelt(start, pointer, null, seeds, 1, false, false));
  assert.deepEqual(free.center, start);
});

test('the belt readout counts only members retained after recycling at the body limit', () => {
  const bodies = (n, asteroids = 0) =>
    Array.from({ length: n }, (_, i) => ({ bodyClass: i < asteroids ? 'asteroid' : 'moon' }));
  assert.deepEqual(beltCapacity(bodies(159), 185), { count: 26, replaced: 0 });
  assert.deepEqual(beltCapacity(bodies(160, 1), 185), { count: 26, replaced: 1 });
  assert.deepEqual(beltCapacity(bodies(183, 4), 185), { count: 6, replaced: 4 });
  assert.deepEqual(beltCapacity(bodies(185), 185), { count: 1, replaced: 1 });
  assert.deepEqual(beltCapacity(bodies(185, 150), 185), { count: 26, replaced: 26 });
});
