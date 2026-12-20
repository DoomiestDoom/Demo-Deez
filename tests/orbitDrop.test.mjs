import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { previewDrop } from '../src/engine/orbitDrop.ts';
import { circularVelocity, gravity, integrate } from '../src/engine/physics.ts';

function anchor() {
  return {
    name: 'Primary', mass: 420, radius: 4, acc: new Vector3(),
    pos: new Vector3(2, 3, 0), vel: new Vector3(7, -4, 9),
  };
}

test('drop ring follows one quarter of a two-body orbit from the actual off-plane start', () => {
  for (const model of [{}, { solarIndex: 0 }, { galaxyIndex: 1 }]) {
    for (const reverse of [false, true]) {
      const primary = { ...anchor(), ...model };
      const pos = new Vector3(6, 0, 0);
      const vel = circularVelocity(pos, primary, 12, 28, model.solarIndex === 0 ? !reverse : reverse);
      const before = structuredClone({ primary, pos, vel });
      const { readout, ring } = previewDrop([primary], primary, pos, vel, 0.82, reverse);
      assert.deepEqual(structuredClone({ primary, pos, vel }), before);
      assert.equal(readout.state, 'drop');
      assert.equal(readout.kind, 'orbit');
      assert.equal(readout.anchor, primary.name);
      assert.equal(readout.reverse, reverse);
      assert.equal(readout.distance, 5);
      assert.ok(Math.abs(readout.speed - vel.distanceTo(primary.vel)) < 1e-10);
      assert.deepEqual(ring.center, primary.pos);
      assert.deepEqual(ring.radial, new Vector3(4, -3, 0));
      assert.ok(Math.abs(ring.tangent.length() - 5) < 1e-10);

      // Check period and sweep against the integrator, including the softened halo.
      const quarter = ring.tangent.clone();
      const pair = [primary, { mass: 12, radius: 0.82, pos, vel, acc: new Vector3() }];
      const refresh = () => gravity(pair, 28);
      refresh();
      for (let i = 0; i < 1024; i++) integrate(pair, readout.period / 4096, refresh);
      assert.ok(pos.clone().sub(primary.pos).distanceTo(quarter) < 1e-5);
    }
  }
});

test('drop preview suppresses the orbit in free space, zero gravity and immediate contact', () => {
  const primary = anchor();
  const pos = new Vector3(6, 0, 0);
  const vel = circularVelocity(pos, primary, 12, 28);
  const moon = { ...anchor(), name: 'Moon', mass: 0.1, pos: pos.clone(), radius: 0.1 };
  function check(preview, kind) {
    assert.equal(preview.readout.kind, kind);
    assert.ok(!preview.ring);
    return preview.readout;
  }
  check(previewDrop([], null, pos, new Vector3(), 1, false), 'empty');
  check(previewDrop([primary], primary, pos, primary.vel.clone(), 1, false), 'drift');
  check(previewDrop([primary], primary, pos, vel, 2, false), 'contact');
  const drop = (recycled) => previewDrop([primary, moon], primary, pos, vel, 1, false, recycled);
  assert.equal(check(drop(), 'contact').anchor, 'Moon');
  assert.equal(drop(moon).readout.kind, 'orbit');
  check(previewDrop([primary], primary, pos, vel, 1, false, primary), 'recycled');
});
