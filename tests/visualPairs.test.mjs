import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { visualPairs } from '../src/engine/visualPairs.ts';
import { relativeOrbit, orbitPosition } from '../src/engine/exoDynamics.ts';
import { STARS } from '../src/engine/stars.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { travelFrame, AU_PER_LY } from '../src/engine/stellarTravel.ts';

const system = (name) => visualPairs.find((s) => s.name === name);
const julian = (year) => 2451545 + (year - 2000) * 365.25;
const besselian = (year) => 2415020.31352 + (year - 1900) * 365.242198781;
const close = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${label}: ${actual} vs ${expected}`);

test('visual pairs have connected hierarchies, matched destinations and dynamical masses', () => {
  assert.equal(visualPairs.length, 13);
  const stars = new Set(STARS.map((s) => s.name));
  const hosts = new Set(HOSTS.map((h) => h.name));
  for (const system of visualPairs) {
    assert.ok(stars.has(system.anchor) || hosts.has(system.anchor), system.name);
    const masses = new Map(system.stars.map((s) => [s.name, s.mass]));
    for (const [host, parent] of Object.entries(system.hosts)) {
      assert.ok(hosts.has(host), host);
      assert.ok(masses.has(parent), parent);
    }
    for (const { name, primary, secondary, orbit } of system.pairs) {
      assert.ok(!masses.has(name) && masses.has(primary) && masses.has(secondary));
      const total = masses.get(primary) + masses.get(secondary);
      const kepler = orbit.axis ** 3 / (orbit.period / 365.25) ** 2;
      close(kepler / total, 1, 0.005, name);
      assert.ok(orbit.ecc >= 0 && orbit.ecc < 1 && !orbit.illustrative);
      masses.delete(primary);
      masses.delete(secondary);
      masses.set(name, total);
    }
    assert.equal(masses.size, 1);
  }
});

test('visual position angles and separations reproduce ALMA and Hubble observations', () => {
  // Akeson et al. Table 6, Bond et al. 2017 Table 2 and 2015 Table 3.
  for (const [name, jd, parallax, sep, pa] of [
    ['Alpha Centauri', julian(2019.6505), 0.75081, 5.27869, 343.7729],
    ['Sirius', besselian(2016.6361), 0.3789, 10.6983, 74.645],
    ['Procyon', besselian(1995.1745), 0.285, 4.9389, 42.977],
  ]) {
    const v = orbitPosition(relativeOrbit(system(name).pairs[0].orbit), jd);
    close(Math.hypot(v.x, v.y) * parallax, sep, 0.005, name);
    close(((Math.atan2(-v.x, v.y) * 180) / Math.PI + 360) % 360, pa, 0.08, name);
  }
});

test('the wide Proxima orbit reproduces its observed side of Alpha Centauri, including depth', () => {
  const data = system('Alpha Centauri');
  const pair = data.pairs[1];
  assert.equal(pair.primary, data.pairs[0].name);
  assert.equal(pair.secondary, data.hosts['Proxima Cen']);
  const a = STARS.find((s) => s.name === data.anchor);
  const c = STARS.find((s) => s.name === pair.secondary);
  const measured = new Vector3()
    .copy(c.direction)
    .multiplyScalar(c.distanceLy)
    .addScaledVector(a.direction, -a.distanceLy)
    .multiplyScalar(AU_PER_LY)
    .applyMatrix4(travelFrame(a.direction));
  const predicted = orbitPosition(relativeOrbit(pair.orbit), julian(2000));
  // The published outer axis alone has a 300–400 AU uncertainty.
  assert.ok(predicted.distanceTo(measured) < 400);
  assert.ok(predicted.x > 0 && predicted.y < 0 && predicted.z > 0);
});

test('all Gaia visual pairs project B relative to A at the J2016 catalog epoch', () => {
  // Parallaxes in mas from Gaia, offsets east and north in arcsec derived
  // independently from the 10 pc sample v2 before its J2000 correction.
  for (const [name, mas, east, north] of [
    ['GJ 65', 370.771, 0.4107, 2.2213],
    ['61 Cygni', 286.156, 14.5502, -28.0428],
    ['Groombridge 34', 280.766, 31.2551, 14.248],
    ['Struve 2398', 283.832, 0.028, -11.5648],
    ['Kruger 60', 247.136, -1.3984, 0.2474],
    ['Wolf 424', 228.897, 0.6541, -0.9447],
    ['70 Ophiuchi', 195.693, 5.2431, -3.6912],
    ['Eta Cassiopeiae', 168.784, -7.7524, 10.8398],
    ['Xi Boötis', 148.31, -4.7925, 3.0041],
    ['p Eridani', 122.116, 1.3235, 11.3353],
  ]) {
    const v = orbitPosition(relativeOrbit(system(name).pairs[0].orbit), julian(2016));
    close((-v.x * mas) / 1000, east, 0.08, name);
    close((v.y * mas) / 1000, north, 0.08, name);
  }
});
