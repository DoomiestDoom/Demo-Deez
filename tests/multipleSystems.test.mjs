import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import {
  MULTIPLES,
  assembleVisit,
  multipleFor,
  planetHosts,
  startingScope,
} from '../src/engine/multipleSystems.ts';
import { orbitPosition, earthPerSun } from '../src/engine/exoDynamics.ts';
import { multipleDestination, SYSTEM_EPOCH_JD } from '../src/engine/stellarTravel.ts';
import { searchHosts } from '../src/engine/exoplanets.ts';
import { makePlanet } from '../src/engine/exoArt.ts';

test('all stellar and planetary positions balance the complete system at every tested phase', () => {
  let count = 0;
  for (const m of MULTIPLES) {
    const sys = assembleVisit(multipleDestination(m).host);
    const model = sys.hierarchy;
    assert.equal(model.data, m);
    assert.deepEqual(sys.omitted, []);
    assert.equal(model.groups.size, m.stars.length + m.pairs.length);
    assert.equal(model.tracks.length, 2 * m.pairs.length);
    for (const host of planetHosts(m)) {
      assert.equal(multipleFor(host.name), m);
      for (const p of host.planets) assert.equal(model.parent.get(p).name, m.hosts[host.name]);
    }
    count += sys.orbits.length;
    for (const jd of [
      2396758.5,
      SYSTEM_EPOCH_JD,
      2506331.5,
      SYSTEM_EPOCH_JD + model.root.path.period * 0.59,
    ]) {
      model.update(jd);
      const sum = new Vector3();
      let total = 0;
      for (const star of m.stars) {
        const mass = star.mass * earthPerSun;
        sum.addScaledVector(model.groups.get(star.name).anchor, mass);
        total += mass;
      }
      for (const orbit of sys.orbits) {
        const pos = orbitPosition(orbit, jd).add(model.parent.get(orbit.planet).anchor);
        assert.ok(Number.isFinite(pos.length()));
        if (orbit.planet.massType === 'Msini') assert.equal(orbit.massUsed, null);
        if (orbit.massUsed) {
          sum.addScaledVector(pos, orbit.massUsed);
          total += orbit.massUsed;
        }
      }
      assert.ok(Math.abs(total - sys.totalMass) < 1e-8, m.name);
      assert.ok(sum.length() / total < 1e-10, m.name + ' has a displaced center');
      for (const { group, child, path, scale } of model.tracks) {
        const onTrack = orbitPosition(path, jd).multiplyScalar(scale).add(group.anchor);
        assert.ok(child.center.distanceTo(onTrack) < 1e-10, child.name);
        const [a, b] = group.children;
        assert.ok(b.center.clone().sub(a.center).distanceTo(orbitPosition(path, jd)) < 1e-10, group.name);
      }
    }
  }
  assert.equal(count, 31);
});

test('planet reflex displaces both stars of Kepler-16 together without altering their relative orbit', () => {
  const sys = assembleVisit(searchHosts('Kepler-16')[0]);
  const {
    hierarchy: m,
    orbits: [p],
  } = sys;
  const jd = 2455000;
  m.update(jd);
  assert.equal(m.parent.get(p.planet), m.root);
  assert.equal(p.massUsed, 105.833);
  const displacement = orbitPosition(p, jd).multiplyScalar(-p.massUsed / sys.totalMass);
  assert.ok(displacement.length() > 0.0001);
  assert.ok(m.root.anchor.distanceTo(displacement) < 1e-14);
  for (const s of m.root.children) assert.ok(s.anchor.equals(s.center));
});

test('multiple systems support local views and planets on different stars', () => {
  const proxima = assembleVisit(searchHosts('Proxima Centauri')[0]);
  assert.equal(startingScope(proxima).group.name, 'Proxima Centauri');
  assert.equal(proxima.hierarchy.root.children.length, 2);
  assert.equal(proxima.hierarchy.scopes.filter((s) => s.kind === 'pair').length, 1);
  const wide = assembleVisit(searchHosts('Gl 725 A')[0]);
  assert.equal(new Set(wide.hierarchy.parent.values()).size, 2);
  assert.equal(assembleVisit(searchHosts('TRAPPIST-1')[0]).hierarchy, undefined);
  const unsupported = assembleVisit(searchHosts('55 Cnc')[0]);
  assert.ok(unsupported.host.stars > 1);
  assert.equal(unsupported.hierarchy, undefined);
});

test('planet illumination tracks separate stellar directions and relative inverse-square flux', () => {
  const planet = makePlanet(searchHosts('Kepler-16')[0].planets[0]);
  const a = new Vector3(1, 0, 0),
    b = new Vector3(-2, 0, 0);
  planet.update(0, a, [
    { position: a, luminosity: 1 },
    { position: b, luminosity: 1 },
  ]);
  const u = planet.group.children[0].material.uniforms;
  assert.equal(u.sourceCount.value, 2);
  assert.deepEqual(u.sources.value[0].toArray(), [1, 0, 0, 0.8]);
  assert.deepEqual(u.sources.value[1].toArray(), [-1, 0, 0, 0.2]);
  planet.dispose();
});
