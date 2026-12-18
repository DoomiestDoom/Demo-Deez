import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { circumbinaries } from '../src/engine/circumbinaries.ts';
import { assembleSystem, orbitPosition, relativeOrbit, earthPerSun } from '../src/engine/exoDynamics.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { AU_KM, SOLAR_DATA } from '../src/engine/solarData.ts';

const find = (name) => circumbinaries.find((s) => s.name === name);
const at = (elements, t) => orbitPosition(relativeOrbit(elements), t);
const binaryAt = (name, t) => at(find(name).pairs[0].orbit, t);

test('every fit resolves its NASA host, both stars and all planets with physical scales', () => {
  assert.equal(new Set(circumbinaries.map((s) => s.anchor)).size, 15);
  const mu = (SOLAR_DATA[0].gm * 86400 ** 2) / AU_KM ** 3;
  const check = (path, mass, tolerance) => {
    const expected = Math.cbrt(mu * mass * (path.period / (2 * Math.PI)) ** 2);
    assert.ok(Math.abs(path.axis / expected - 1) < tolerance, path.axis + ' vs ' + expected);
    assert.ok(path.epoch > 2400000 && path.ecc >= 0 && path.ecc < 1);
    assert.ok(Number.isFinite(orbitPosition(path, path.epoch).length()));
  };
  for (const s of circumbinaries) {
    const pair = s.pairs[0],
      [a, b] = s.stars;
    assert.equal(pair.primary, a.name);
    assert.equal(pair.secondary, b.name);
    assert.equal(s.hosts[s.anchor], pair.name);
    assert.match(s.sources[0].url, /^https:\/\//);
    const mass = a.mass + b.mass;
    check(relativeOrbit(pair.orbit), mass, 0.002);
    const h = HOSTS.find((host) => host.name === s.anchor);
    assert.deepEqual(Object.keys(s.planets).sort(), h.planets.map((p) => p.name).sort());
    const system = assembleSystem({ ...h, mass }, s.planets);
    assert.equal(system.omitted.length, 0);
    for (const o of system.orbits) {
      assert.ok(o.planet.circumbinary && o.phaseKnown);
      assert.ok(o.axis * (1 - o.ecc) > pair.orbit.axis * (1 + pair.orbit.ecc));
      // BEBOP-4's primary mass alone has a 10% uncertainty. Its published
      // companion axis differs by 0.7% from the two-star Kepler estimate.
      check(o, mass + o.massUsed / earthPerSun, s.name === 'BEBOP-4' ? 0.01 : 0.002);
      const elements = s.planets[o.planet.name];
      assert.ok(at(elements, elements.epoch).distanceTo(orbitPosition(o, elements.epoch)) < 1e-10);
    }
  }
});

test('published primary eclipses place the secondary between observer and primary', () => {
  for (const [name, jd] of [
    ['Kepler-16', 2455212.12316],
    ['Kepler-34', 2454979.72308],
    ['Kepler-35', 2454965.8458],
    ['Kepler-47', 2454970.694752],
    ['TIC 172900988', 2458878.3835],
    ['TOI-1338', 2458336.8245],
    ['BEBOP-3', 2460317.43],
  ]) {
    const p = binaryAt(name, jd);
    const radius = (find(name).stars[0].radius * SOLAR_DATA[0].radiusKm) / AU_KM;
    assert.ok(p.z > 0 && Math.hypot(p.x, p.y) < radius, name);
  }
  assert.ok(binaryAt('BEBOP-3', 2459755.74).z < 0);
});

test('Kepler-1647 reproduces the independent Cartesian state in Kostov et al. Table 5', () => {
  const s = find('Kepler-1647');
  const rA = new Vector3(-0.03787225016446, -0.0015923846464, -0.04558842424966);
  const rB = new Vector3(0.04780546769804, 0.00201398578686, 0.05353717646101);
  const rp = new Vector3(-0.02393016683248, -0.00363758119907, 2.64347531964576);
  const q = 0.967766001496475 / (1.2206765941522 + 0.967766001496475);
  assert.ok(binaryAt(s.name, 2455000).distanceTo(rB.clone().sub(rA)) < 2e-9);
  const center = rA.lerp(rB, q);
  assert.ok(at(s.planets['Kepler-1647 b'], 2455000).distanceTo(rp.sub(center)) < 1e-7);
});
