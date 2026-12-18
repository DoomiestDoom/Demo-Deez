import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { assembleSystem, hostPosition, orbitPosition } from '../src/engine/exoDynamics.ts';
import { ExoGravity, gravityUnavailable, placeGravityCenters, EARTH_MU } from '../src/engine/exoGravity.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { MULTIPLES, anchorFor, assembleVisit } from '../src/engine/multipleSystems.ts';

const epoch = 2461041.5;
const far = 366963559.5; // 1 January 1000000, proleptic Gregorian
const visit = (name) =>
  assembleVisit(HOSTS.find((h) => h.name === name) ?? anchorFor(MULTIPLES.find((m) => m.name === name)));
const single = (overrides = {}) =>
  assembleSystem({
    name: 'Example',
    mass: 1,
    radius: 1,
    stars: 1,
    planets: [
      {
        name: 'Example b',
        axis: 1,
        period: null,
        ecc: 0.3,
        inc: 90,
        omega: 0,
        peri: epoch,
        transit: null,
        radius: 1,
        mass: 1,
        massType: 'Mass',
        method: 'Transit',
        ...overrides,
      },
    ],
  });

function finish(sim, target) {
  for (let i = 0; i < 250 && sim.jd !== target && !sim.failure; i++) sim.advance(target, Infinity);
  assert.equal(sim.failure, null);
  assert.equal(sim.jd, target);
}
function integrals(sim) {
  const center = new Vector3(),
    momentum = new Vector3(),
    angular = new Vector3();
  let mass = 0,
    energy = 0;
  for (const [i, b] of sim.bodies.entries()) {
    mass += b.mass;
    center.addScaledVector(b.position, b.mass);
    momentum.addScaledVector(b.velocity, b.mass);
    angular.addScaledVector(b.position.clone().cross(b.velocity), b.mass);
    energy += (b.mass * b.velocity.lengthSq()) / 2;
    for (let j = 0; j < i; j++) {
      const c = sim.bodies[j];
      energy -= (EARTH_MU * b.mass * c.mass) / b.position.distanceTo(c.position);
    }
  }
  return { center: center.divideScalar(mass), velocity: momentum.divideScalar(mass), angular, energy };
}
function fitted(s, key, jd) {
  s.hierarchy?.update(jd);
  if (typeof key === 'string') return s.hierarchy?.groups.get(key).anchor.clone() ?? hostPosition(s, jd);
  const host = s.hierarchy?.parent.get(key).anchor ?? hostPosition(s, jd);
  return orbitPosition(
    s.orbits.find((o) => o.planet === key),
    jd,
  ).add(host);
}

test('all supported fits initialize at the visible positions and preserve the system rest frame', () => {
  const visits = MULTIPLES.map((m) => assembleVisit(anchorFor(m))).concat(
    HOSTS.map(assembleVisit).filter((s) => !s.hierarchy),
  );
  for (const jd of [epoch, far])
    for (const s of visits) {
      if (gravityUnavailable(s)) continue;
      const sim = new ExoGravity(s, jd);
      assert.equal(sim.failure, null);
      assert.equal(sim.bodies.length, (s.hierarchy?.data.stars.length ?? 1) + s.orbits.length);
      for (const b of sim.bodies) {
        assert.ok(b.position.distanceTo(fitted(s, b.key, jd)) < 1e-11);
        assert.ok(Number.isFinite(b.velocity.length()));
      }
      const { center, velocity } = integrals(sim);
      assert.ok(center.length() < 1e-10 && velocity.length() < 1e-13, s.host.name);
    }
});

test('initial velocities differentiate fitted reflex motion, including nested groups', () => {
  for (const name of ['TRAPPIST-1', 'Kepler-47', 'Alpha Centauri', 'LTT 1445']) {
    const s = visit(name);
    const sim = new ExoGravity(s, epoch);
    const dt = 1 / 8192;
    for (const b of sim.bodies) {
      const expected = fitted(s, b.key, epoch + dt)
        .sub(fitted(s, b.key, epoch - dt))
        .divideScalar(2 * dt);
      assert.ok(expected.distanceTo(b.velocity) < 2e-8, name);
    }
  }
});

test('gravity only changes hierarchy vectors on explicit synchronization, including pair and planet reflex', () => {
  for (const name of ['Alpha Centauri', 'LTT 1445', 'Kepler-47']) {
    const s = visit(name),
      h = s.hierarchy;
    h.update(epoch);
    const before = Array.from(h.groups.values(), (g) => g.anchor.clone());
    const sim = new ExoGravity(s, far);
    finish(sim, far + 100);
    assert.deepEqual(
      Array.from(h.groups.values(), (g) => g.anchor),
      before,
    );
    placeGravityCenters(s, sim);
    function check(g) {
      const components = g.children ? g.children.flatMap(check) : [sim.byKey.get(g.name)];
      const com = () => integrals({ bodies: components }).center;
      assert.ok(g.anchor.distanceTo(com()) < 1e-10);
      components.push(...g.orbits.map((o) => sim.byKey.get(o.planet)));
      assert.ok(g.center.distanceTo(com()) < 1e-10);
      return components;
    }
    check(h.root);
  }
});

test('three-body and eight-body continuations agree with independent SciPy DOP853 integrations', () => {
  const data = [
    [
      'Kepler-16',
      100,
      'Kepler-16 B',
      [-0.1493827476963641, 0.00030765925417957024, -0.05202565921343211],
      [0.013064300031818566, 0.0001535311372326009, -0.025867584152190082],
    ],
    [
      'Kepler-16',
      100,
      'Kepler-16 b',
      [0.08943500030379656, -0.0003904261265552747, 0.684467643641452],
      [-0.019704489647010198, -0.000008043320692041587, 0.002699965391801439],
    ],
    [
      'TRAPPIST-1',
      10,
      'TRAPPIST-1 b',
      [-0.010204603004981033, 0.00002519521063742544, 0.005313035644459797],
      [-0.02225622250144884, -0.00020258526229691991, -0.04266026629779057],
    ],
  ];
  for (const [name, days, body, position, velocity] of data) {
    const s = visit(name),
      sim = new ExoGravity(s, epoch);
    finish(sim, epoch + days);
    const b = sim.bodies.find((b) => (b.key.name ?? b.key) === body);
    assert.ok(b.position.distanceTo(new Vector3(...position)) < 1e-11);
    assert.ok(b.velocity.distanceTo(new Vector3(...velocity)) < 1e-11);
    assert.ok(b.position.distanceTo(fitted(s, b.key, sim.jd)) > 1e-9);
  }
});

test('an eccentric two-body orbit tracks the Kepler solution for a millennium', () => {
  const s = single(),
    sim = new ExoGravity(s, epoch);
  finish(sim, epoch + 365250);
  const [star, planet] = sim.bodies;
  assert.ok(planet.position.clone().sub(star.position).distanceTo(orbitPosition(s.orbits[0], sim.jd)) < 1e-7);
});

test('long high-eccentricity, binary and compact planetary runs conserve energy and angular momentum', () => {
  for (const [name, days] of [
    ['HD 80606', 36525],
    ['Kepler-16', 36525],
    ['TRAPPIST-1', 365.25],
  ]) {
    const sim = new ExoGravity(visit(name), epoch),
      a = integrals(sim);
    finish(sim, epoch + days);
    const b = integrals(sim);
    assert.ok(Math.abs(1 - b.energy / a.energy) < 1e-9, name);
    assert.ok(a.angular.distanceTo(b.angular) / a.angular.length() < 1e-12, name);
    assert.ok(b.center.length() < 1e-9 && b.velocity.length() < 1e-13);
  }
});

test('minimum and unknown masses accelerate without kicking the host', () => {
  for (const massType of ['Msini', null]) {
    const s = single({ massType, mass: massType ? 3000 : null }),
      sim = new ExoGravity(s, epoch);
    const [star, planet] = sim.bodies,
      initial = planet.velocity.clone();
    assert.equal(planet.mass, 0);
    finish(sim, epoch + 50);
    assert.equal(star.position.length() + star.velocity.length(), 0);
    assert.ok(initial.distanceTo(planet.velocity) > 0.001);
    assert.ok(planet.position.distanceTo(orbitPosition(s.orbits[0], sim.jd)) < 1e-10);
  }
});

test('frame budgets return the reached date, never an unintegrated target', () => {
  const s = visit('Kepler-16'),
    sim = new ExoGravity(s, far);
  assert.equal(sim.start, far);
  assert.equal(sim.advance(far + 100, 0), far);
  const reached = sim.advance(far + 100, 1e-12);
  assert.ok(reached > far && reached < far + 100);
  finish(sim, far + 100);
  const other = new ExoGravity(s, far);
  finish(other, far + 100);
  assert.deepEqual(sim.bodies, other.bodies);
  assert.ok(sim.advance(far + 1e8, Infinity) < far + 1e8);
  assert.equal(sim.failure, null);
});

test('unsupported visits fail safely and contact retains the last valid state', () => {
  for (const s of [visit('WASP-108'), visit('NN Ser'), { ...single(), host: { mass: null } }]) {
    assert.ok(gravityUnavailable(s));
    const sim = new ExoGravity(s, epoch);
    assert.equal(sim.advance(epoch + 100), epoch);
    assert.ok(sim.failure);
  }
  const s = single({ axis: 0.02, period: 2 * 365.2569 * 0.02 ** 1.5, ecc: 0, transit: epoch });
  const sim = new ExoGravity(s, epoch);
  const t = sim.advance(epoch + 1, Infinity);
  assert.match(sim.failure, /Contact/);
  assert.ok(t > epoch && t < epoch + 1);
  const [star, planet] = sim.bodies;
  assert.ok(star.position.distanceTo(planet.position) > star.radius + planet.radius);
  assert.equal(sim.advance(epoch + 2), t);
  const invalid = new ExoGravity(s, epoch);
  assert.equal(invalid.advance(NaN), epoch);
  assert.ok(invalid.failure);
});

test('a borrowed sample buffer exposes every accepted step including the final partial step', () => {
  const sim = new ExoGravity(visit('Kepler-16'), epoch);
  let borrowed,
    previous = epoch,
    count = 0,
    last;
  sim.advance(epoch + 4.23, Infinity, (jd, values) => {
    assert.ok(jd > previous);
    assert.equal(jd, sim.jd);
    borrowed ??= values;
    assert.equal(values, borrowed);
    last = values.slice();
    previous = jd;
    count++;
  });
  assert.ok(count > 1);
  assert.equal(previous, epoch + 4.23);
  for (const [i, b] of sim.bodies.entries()) {
    assert.deepEqual(b.position, new Vector3().fromArray(last, 3 * i));
    assert.deepEqual(b.velocity, new Vector3().fromArray(last, 3 * (i + sim.bodies.length)));
  }
});
