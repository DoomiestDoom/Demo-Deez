import assert from 'node:assert/strict';
import test from 'node:test';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { orbitPosition, relativeOrbit } from '../src/engine/exoDynamics.ts';
import { planetPairs } from '../src/engine/planetPairs.ts';

const systems = new Map(planetPairs.map((s) => [s.anchor, s]));
const year = (y) => 2451545 + (y - 2000) * 365.25;
const deg = 180 / Math.PI;
const at = (name, jd, index = 0) => orbitPosition(relativeOrbit(systems.get(name).pairs[index].orbit), jd);

test('planet-bearing branches map to catalog hosts and have plausible Kepler masses', () => {
  for (const s of planetPairs) {
    const host = HOSTS.find((h) => h.name === s.anchor);
    assert.equal(host.stars, s.stars.length, s.name);
    const masses = new Map(s.stars.map((star) => [star.name, star.mass]));
    assert.ok(masses.has(s.hosts[host.name]));
    for (const { name, primary, secondary, orbit } of s.pairs) {
      const mass = masses.get(primary) + masses.get(secondary);
      const dynamical = orbit.axis ** 3 / (orbit.period / 365.25) ** 2;
      assert.ok(Math.abs(dynamical / mass - 1) < 0.04, name);
      masses.set(name, mass);
    }
    for (const name of Object.keys(s.planets ?? {}))
      assert.ok(
        host.planets.some((p) => p.name === name),
        name,
      );
  }
});

test('relative tracks agree with published astrometry in the west, north, observer frame', () => {
  // Values and sources in docs/planetPairs.md. Rounded orbital solutions
  // cannot reproduce the precision of the original individual observations.
  function check(p, parallax, rho, pa, dr, da) {
    const angle = (Math.atan2(-p.x, p.y) * deg + 360) % 360;
    assert.ok(Math.abs(angle - pa) < da, 'PA ' + angle);
    assert.ok(Math.abs(Math.hypot(p.x, p.y) * parallax - rho) < dr, 'separation ' + rho);
  }
  check(at('gam Cep', year(2026.025)), 0.0725, 1.979, 207.1, 0.02, 0.8);
  check(at('GJ 86', year(2016.8606)), 0.0927, 2.622, 82.19, 0.01, 0.25);
  check(at('LTT 1445 A', year(2003.462)), 0.14569, 1.344, 138.1, 0.01, 0.25);
  check(at('LTT 1445 A', year(2003.462), 1), 0.14569, 7.13, 314.74, 0.01, 0.1);
  const hd = at('HD 196885 A', 2400000.5 + 58710.188);
  assert.ok(Math.abs(-hd.x * 29.408 - 377.115) < 2);
  assert.ok(Math.abs(hd.y * 29.408 - 425.575) < 2);
  const eq = at('GJ 896 A', year(2020.7));
  assert.ok(Math.abs(-eq.x * 0.15988 - 5.1) < 0.05 && Math.abs(eq.y * 0.15988 - 1.52) < 0.05);
  assert.ok(eq.z > at('GJ 896 A', year(2020.71)).z, 'B is receding relative to A');
  const tau = systems.get('tau Boo').pairs[0].orbit;
  assert.ok(Math.abs(at('tau Boo', 2461366.5).length() - 28.3) < 0.5);
  assert.equal(tau.epoch, 2461366.5);
});

test('resolved planet planes preserve the published mutual inclinations', () => {
  const pole = (elements) => {
    const { p, q } = relativeOrbit(elements);
    return p.cross(q);
  };
  for (const [name, expected] of [
    ['GJ 896 A', 148],
    ['HD 196885 A', 24.358],
  ]) {
    const s = systems.get(name);
    const tilt = pole(s.pairs[0].orbit).angleTo(pole(s.planets[name + ' b'])) * deg;
    assert.ok(Math.abs(tilt - expected) < 0.5, name + ' ' + tilt);
  }
});

test('GJ 86 phase and argument minimize residuals to the eight imaging epochs', () => {
  // Zeng et al. Table 1. Julian year, separation ("), PA (°), and formal errors.
  const observations = [
    [2000.82, 1.73, 119, 0.03, 1],
    [2003.87, 1.906, 107.5, 0.015, 0.5],
    [2004.73, 1.941, 105.3, 0.014, 0.6],
    [2005.03, 1.93, 104, 0.02, 0.4],
    [2005.57, 1.969, 102.7, 0.011, 0.4],
    [2012.2468, 2.351, 88.96, 0.002, 0.04],
    [2016, 2.5725, 83.36, 0.002, 0.1],
    [2016.8606, 2.622, 82.19, 0.004, 0.1],
  ];
  const orbit = systems.get('GJ 86').pairs[0].orbit;
  const residual = (dw, dm) => {
    const path = relativeOrbit({ ...orbit, omega: orbit.omega + dw, mean: orbit.mean + dm });
    let chi2 = 0;
    for (const [date, rho, pa, sr, sa] of observations) {
      const p = orbitPosition(path, year(date));
      chi2 += (Math.hypot(p.x, p.y) * 0.0927 - rho) ** 2 / (sr ** 2 + 0.01 ** 2);
      chi2 += (Math.atan2(-p.x, p.y) * deg - pa) ** 2 / (sa ** 2 + 0.05 ** 2);
    }
    return chi2;
  };
  const fit = residual(0, 0);
  assert.ok(fit < 34);
  for (const dw of [-0.05, 0, 0.05]) for (const dm of [-0.05, 0, 0.05]) assert.ok(residual(dw, dm) >= fit);
});
