import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import {
  bounce,
  circularVelocity,
  describeOrbit,
  forecast,
  gravity,
  integrate,
  merge,
  touching,
} from '../src/engine/physics.ts';
import { populate } from '../src/engine/presets.ts';

const G = 28;

function particle(mass, radius, pos = new Vector3(), vel = new Vector3()) {
  return { mass, radius, pos, vel, acc: new Vector3() };
}

function preset(id) {
  const bodies = [];
  populate(id, G, (_, pos, vel, options) => {
    const body = particle(options.mass, options.radius, pos, vel);
    bodies.push(body);
    return body;
  });
  return bodies;
}

function simulate(bodies, steps, done = () => false) {
  const refresh = () => gravity(bodies, G);
  refresh();
  for (let i = 1; i <= steps; i++) {
    integrate(bodies, 1 / 480, refresh);
    if (done()) return i / 480;
  }
}

test('Figure-8 returns to its starting configuration after one period', () => {
  const stars = preset('figure8');
  const initial = stars.map((b) => b.pos.clone());
  simulate(stars, Math.round(5.665 * 480));
  stars.forEach((s, i) => assert.ok(s.pos.distanceTo(initial[i]) < 0.04));
});

test('illustrative orrery stays clear of collisions for 180 simulated seconds', () => {
  const bodies = preset('orrery');
  const ranges = bodies.map((body) => body.pos.distanceTo(bodies[0].pos));
  const collision = simulate(bodies, 180 * 480, () => {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        if (touching(bodies[i], bodies[j])) return true;
      }
    }
    return false;
  });
  assert.equal(collision, undefined);
  for (let i = 1; i < bodies.length; i++) {
    const distance = bodies[i].pos.distanceTo(bodies[0].pos);
    assert.ok(Math.abs(distance / ranges[i] - 1) < 0.1);
  }
});

test('Figure-8 moving-star impact is predicted without mutating the system', () => {
  const stars = preset('figure8');
  const planet = particle(3.2, 0.82, new Vector3(10, 0, 15));
  planet.vel = circularVelocity(planet.pos, stars[2], planet.mass, G);
  const bodies = [...stars, planet];
  const before = structuredClone(bodies);
  const points = new Float32Array(170 * 3);
  const { count, impact } = forecast(stars, planet, points, G, 'merge');
  assert.deepEqual(structuredClone(bodies), before);
  assert.ok(impact);
  const time = simulate(bodies, 480, () => touching(planet, stars[0]));
  assert.ok(Math.abs(time - 0.45) < 0.01);
  const end = new Vector3().fromArray(points, (count - 1) * 3);
  assert.ok(end.distanceTo(planet.pos) < 0.05);
});

test('two comparable masses stay on a circular orbit in either direction', () => {
  for (const retrograde of [true, false]) {
    const star = particle(460, 4, new Vector3(), new Vector3(-1, 0, 1));
    const companion = particle(375, 2, new Vector3(20, 0, 0));
    const v = circularVelocity(companion.pos, star, companion.mass, G, retrograde);
    companion.vel.copy(v);
    assert.equal(Math.sign(v.z - star.vel.z), retrograde ? -1 : 1);
    const orbit = describeOrbit(companion.pos, v, companion.mass, star, G);
    assert.equal(orbit.state, 'circular');
    assert.ok(orbit.eccentricity < 1e-10);
    simulate([star, companion], 4800);
    assert.ok(Math.abs(companion.pos.distanceTo(star.pos) - 20) < 0.001);
  }
});

test('launch speeds match the relative circular velocity and the escape threshold in each force model', () => {
  const mass = 12;
  const pos = new Vector3(5, 0, -2);
  for (const model of [{}, { solarIndex: 0 }, { galaxyIndex: 1 }]) {
    const primary = { ...particle(120, 1, new Vector3(3, 2, 1), new Vector3(7, -4, 9)), ...model };
    for (const g of [0.25 * G, G, 3 * G]) {
      for (const reverse of [false, true]) {
        const velocity = circularVelocity(pos, primary, mass, g, reverse);
        const orbit = describeOrbit(pos, velocity, mass, primary, g);
        assert.equal(orbit.state, 'circular');
        assert.ok(Math.abs(orbit.circularSpeed - velocity.distanceTo(primary.vel)) < 1e-10);
        const ratio = orbit.escapeSpeed / orbit.circularSpeed;
        if (model.solarIndex === 0) assert.ok(Math.abs(ratio - Math.SQRT2) < 1e-12);
        else assert.ok(ratio > Math.SQRT2);
        for (const factor of [0.99999, 1.00001]) {
          const v = velocity.clone().sub(primary.vel).setLength(orbit.escapeSpeed * factor).add(primary.vel);
          assert.equal(describeOrbit(pos, v, mass, primary, g).state === 'escape', factor > 1);
        }
      }
    }
  }
});

test('matching circular speed alone does not make a radial launch circular', () => {
  const star = particle(460, 4);
  const pos = new Vector3(20, 0, 0);
  const velocity = circularVelocity(pos, star, 3.2, G);
  const radial = describeOrbit(pos, new Vector3(-velocity.length(), 0, 0), 3.2, star, G);
  assert.ok(Math.abs(radial.circularSpeed - velocity.length()) < 1e-10);
  assert.notEqual(radial.state, 'circular');
  assert.equal(describeOrbit(star.pos, velocity, 3.2, star, G), null);
});

test('disabling gravity clears accelerations and prevents artificial orbital kicks', () => {
  const [star, planet] = preset('solar');
  const bodies = [star, planet];
  gravity(bodies, G);
  gravity(bodies, 0);
  assert.equal(planet.acc.lengthSq(), 0);
  assert.deepEqual(circularVelocity(planet.pos, star, planet.mass, 0), star.vel);
  assert.equal(describeOrbit(planet.pos, planet.vel, planet.mass, star, 0), null);
});

test('merging conserves volume, mass, center of mass and linear momentum', () => {
  const a = particle(3, 2, new Vector3(4, 0, 0), new Vector3(-1, 1, 0));
  const b = particle(1, 1, new Vector3(6, 0, 0), new Vector3(3, 5, 0));
  merge(a, b);
  assert.equal(a.mass, 4);
  assert.equal(a.radius, Math.cbrt(9));
  assert.deepEqual(a.pos, new Vector3(4.5, 0, 0));
  assert.deepEqual(a.vel, new Vector3(0, 2, 0));
});

test('coincident bodies separate with a finite momentum-conserving bounce', () => {
  const a = particle(3, 2, new Vector3(), new Vector3(1, 0, 0));
  const b = particle(1, 1, new Vector3(), new Vector3(-3, 0, 0));
  assert.equal(bounce(a, b), 4);
  assert.ok(a.pos.distanceTo(b.pos) > 2.7);
  assert.ok(b.vel.x > a.vel.x);
  assert.ok(Math.abs(a.vel.x * a.mass + b.vel.x * b.mass) < 1e-12);
});
