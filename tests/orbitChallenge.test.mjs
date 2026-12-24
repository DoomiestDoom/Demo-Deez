import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { advanceMission, missionReading, startMission } from '../src/engine/orbitChallenge.ts';
import { circularVelocity, gravity, integrate } from '../src/engine/physics.ts';
import { pace } from '../src/engine/presets.ts';
import { BASE_G as G } from '../src/engine/solar.ts';

function launch(radius = 20, reverse = false) {
  const sun = {
    id: 1, bodyClass: 'star', name: 'Sun', age: 0, mass: 460, radius: 4,
    pos: new Vector3(14, -8, 22), vel: new Vector3(21, 5, -14), acc: new Vector3(),
  };
  const pos = sun.pos.clone().add(new Vector3(radius, 0, 0));
  const planet = {
    id: 2, bodyClass: 'planet', name: 'Aurelia', age: 0, mass: 3.2, radius: 0.82,
    pos, vel: circularVelocity(pos, sun, 3.2, G, reverse), acc: new Vector3(),
  };
  return [sun, planet];
}

test('challenge readings use the moving Sun and respond to speed, gravity and contact', () => {
  const [sun, planet] = launch();
  const bodies = [sun, planet];
  assert.equal(missionReading(startMission([sun]), [sun], G).state, 'ready');
  const mission = startMission(bodies, planet);
  const tangent = planet.vel.clone().sub(sun.vel);
  assert.equal(missionReading(mission, bodies, G).state, 'circular');
  assert.equal(missionReading(mission, bodies, 0).state, 'drift');
  planet.vel.copy(sun.vel).addScaledVector(tangent, 1.2);
  assert.equal(missionReading(mission, bodies, G).state, 'bound');
  planet.vel.copy(sun.vel).addScaledVector(tangent, 1.5);
  assert.equal(missionReading(mission, bodies, G).state, 'escape');
  planet.pos.set(4, 0, 0).add(sun.pos);
  assert.equal(missionReading(mission, bodies, G).state, 'contact');
});

test('a fresh launch tracks that planet by ID, even if another planet survives its loss', () => {
  const [sun, first] = launch();
  const second = { ...launch(30)[1], id: 3, name: 'Kepler' };
  const bodies = [sun, first, second];
  assert.equal(startMission(bodies).target, first.id); // Older saves without a target.
  const mission = startMission(bodies, second);
  assert.equal(mission.target, second.id);
  assert.equal(missionReading(mission, bodies, G).name, second.name);
  advanceMission(mission, [sun, first], 0, 0.01);
  assert.equal(missionReading(mission, [sun, first], G).state, 'lost');
  const replacement = { ...sun, id: 4 };
  assert.equal(missionReading(mission, [replacement, first, second], G).state, 'noSun');
});

test('passing the angle wrap and reversing direction cancels progress', () => {
  const [sun, planet] = launch();
  const bodies = [sun, planet];
  planet.pos.set(-10, 0, 10).add(sun.pos);
  const mission = startMission(bodies, planet);
  planet.pos.z = sun.pos.z - 10;
  advanceMission(mission, bodies, 0, 0.1);
  assert.ok(Math.abs(mission.angle - Math.PI / 2) < 1e-12);
  planet.pos.z = sun.pos.z + 10;
  advanceMission(mission, bodies, 0.1, 0.1);
  assert.ok(Math.abs(mission.angle) < 1e-12);
});

test('fast orbits count from release and finish once between substeps in either direction', () => {
  // At 5× and the 50 ms frame cap the first frame alone sweeps over 55°.
  const frame = 0.05 * 5 * pace('challenge');
  const step = frame / 24;
  for (const reverse of [false, true]) {
    const bodies = launch(4.993, reverse);
    const [sun, planet] = bodies;
    const period = 2 * Math.PI * planet.pos.distanceTo(sun.pos) / planet.vel.distanceTo(sun.vel);
    const mission = startMission(bodies, planet);
    const refresh = () => gravity(bodies, G);
    refresh();
    let wins = 0;
    for (let n = 0; n < 9; n++) {
      for (let s = 0; s < 24; s++) {
        integrate(bodies, step, refresh);
        if (advanceMission(mission, bodies, s * step, step)) {
          wins++;
          const before = planet.age + s * step;
          assert.ok(mission.duration > before && mission.duration < before + step);
        }
      }
      planet.age += frame;
    }
    assert.equal(wins, 1);
    assert.ok(Math.abs(mission.duration - period) < period * 0.001);
    assert.equal(mission.angle, (reverse ? -2 : 2) * Math.PI);
    assert.ok(Math.abs(mission.previousAngle) < 1e-12);
    const result = missionReading(mission, [sun], G); // Loss after success keeps the win.
    assert.equal(result.state, 'complete');
    assert.equal(result.time, mission.duration);
  }
});
