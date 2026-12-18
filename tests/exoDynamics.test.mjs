import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import {
  assembleSystem,
  hostPosition,
  orbitPoint,
  orbitPosition,
  phaseUncertainty,
} from '../src/engine/exoDynamics.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';

const jd = 2451545;
const earthPerSun = SOLAR_DATA[0].gm / SOLAR_DATA[3].gm;
const planet = (overrides) => ({
  name: 'Test b',
  period: 32,
  axis: 1,
  ecc: 0,
  inc: 90,
  omega: null,
  peri: null,
  transit: jd,
  method: 'Transit',
  mass: null,
  massType: null,
  supplemental: [],
  ...overrides,
});
const system = (planets, mass = 1) => assembleSystem({ mass, stars: 1, planets: planets.map(planet) });
const fit = (overrides) => system([overrides]).orbits[0];
function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);
}

test('Kepler scaling uses AU, days and both known masses, with no default solar mass', () => {
  const orbit = fit({ period: null });
  near(orbit.period, 365.2568983, 1e-6);
  assert.ok(orbit.periodDerived);
  const extra = fit({ period: null, mass: earthPerSun / 100, massType: 'Mass' });
  near(extra.period, orbit.period / Math.sqrt(1.01));
  const inferred = fit({ axis: null, period: orbit.period * 8 });
  assert.ok(inferred.axisDerived);
  near(inferred.axis, 4);
  const fitted = { axis: 4, period: orbit.period, supplemental: ['axis', 'period'] };
  near(fit({ ...fitted, sources: { period: 'A', axis: 'B' } }).axis, 1);
  near(fit({ ...fitted, sources: { period: 'A', axis: 'A' } }).axis, 4);
  assert.equal(system([{ axis: null }, { period: null }, {}], null).orbits.length, 1);
});

test('catalog-only members stay off the map, including projected-only and incomplete binary fits', () => {
  const mixed = system([
    { method: 'Imaging', ecc: null, inc: null, period: null },
    { method: 'Microlensing', ecc: null, period: null },
    { circumbinary: true, axis: null },
    { axis: null, period: null },
    { ecc: 1 },
    { ecc: -0.1 },
    { ecc: NaN },
    { circumbinary: true, mass: 20, massType: 'Mass' },
    { method: 'Imaging', ecc: 0.41, inc: 110, period: null, transit: null },
  ]);
  assert.equal(mixed.orbits.length, 2);
  assert.equal(mixed.omitted.length, 7);
  assert.ok(mixed.omitted.every((x) => x.reason.length && !mixed.orbits.some((o) => o.planet === x.planet)));
  assert.equal(mixed.orbits[0].massUsed, null);
  assert.ok(mixed.orbits[1].periodDerived);
  assert.equal(mixed.orbits[1].phaseKnown, false);
  assert.equal(hostPosition(mixed, jd, new Vector3(1, 2, 3)).length(), 0);
});

test('orbital path and elapsed time agree even near a nearly parabolic periapsis', () => {
  const orbit = fit({ axis: 8, ecc: 0.999999, inc: 177, omega: -73, period: 2048, peri: jd, transit: null });
  assert.equal(orbit.phase, 'periapsis');
  near(orbitPosition(orbit, jd).length(), 0.000008);
  near(orbitPosition(orbit, jd + 1024).length(), 15.999992);
  const out = new Vector3();
  for (const dt of [-100000, -233.25, -1e-8, 1e-8, 1.5, 500, 100000]) {
    const t = jd + dt;
    const r = orbitPosition(orbit, t, out);
    assert.equal(r, out);
    const x = r.dot(orbit.p) / orbit.p.lengthSq() + orbit.ecc;
    const y = r.dot(orbit.q) / orbit.q.lengthSq();
    const e = Math.atan2(y, x);
    const mean = (2 * Math.PI * (t - jd)) / orbit.period;
    near(Math.hypot(x, y), 1, 2e-12);
    near(Math.cos(e - orbit.ecc * Math.sin(e)), Math.cos(mean));
    near(Math.sin(e - orbit.ecc * Math.sin(e)), Math.sin(mean));
    near(r.distanceTo(orbitPoint(orbit, e / (2 * Math.PI))), 0, 1e-10);
  }
});

test('HD 80606 b transit is a near-side projected minimum in either published angle convention', () => {
  const data = {
    axis: 0.4603,
    period: 111.436765,
    ecc: 0.93183,
    inc: 89.24,
    peri: 2458882.344,
    transit: 2458888.07466,
    timeRef: 'BJD',
  };
  for (const omega of [-58.887, 121.113]) {
    const orbit = fit({ ...data, omega });
    near(orbit.omega, 301.113);
    const position = orbitPosition(orbit, data.transit);
    near(position.length(), 0.29947, 0.00001);
    assert.ok(position.z > 0);
    for (const dt of [-0.001, 0.001]) {
      const { x, y } = orbitPosition(orbit, data.transit + dt);
      assert.ok(Math.hypot(x, y) > Math.hypot(position.x, position.y));
    }
  }
});

test('conjunction fixes a circular phase, missing clocks and circular periastra do not', () => {
  const orbit = fit({ ecc: null, inc: null, omega: 270 });
  near(orbitPosition(orbit, jd).z, 1);
  near(orbitPosition(orbit, jd - 8).x, 1);
  near(orbitPosition(orbit, jd + 16).z, -1);
  const unknown = fit({ peri: jd, transit: null });
  assert.ok(!unknown.phaseKnown);
  assert.equal(unknown.mean, fit({ transit: 7000 }).mean);
  assert.ok(unknown.notes.some((n) => n.includes('illustrative')));
  assert.equal(phaseUncertainty(unknown, jd), null);
});

test('only explicit UTC calendar epochs are converted, timing uncertainty grows in either direction', () => {
  const timing = { periodError: 0.003, epochError: 0.04 };
  const orbit = fit({ ...timing, transit: 2457754.5, timeRef: 'BJD-UTC' });
  near((orbit.epoch - 2457754.5) * 86400, 69.184, 0.00003);
  near((fit({ timeRef: 'HJD-UTC' }).epoch - jd) * 86400, 64.184, 0.00003);
  near(fit({ timeRef: 'BJD' }).epoch, jd);
  for (const n of [-10, 10])
    near(phaseUncertainty(orbit, orbit.epoch + n * orbit.period), 0.05 / orbit.period);
  assert.equal(phaseUncertainty(fit({ ...timing, period: null }), jd), null);
  assert.equal(phaseUncertainty(fit({}), jd), null);
});

test('multiple planets share a single barycenter, excluding projected masses', () => {
  const s = system([
    { mass: 400, massType: 'Mass' },
    { mass: 1000, massType: 'Msin(i)/sin(i)', axis: 3, period: 197, ecc: 0.72, inc: 43, omega: 110 },
    { mass: 9000, massType: 'Msini' },
    { mass: null },
  ]);
  assert.equal(s.reflexCount, 2);
  near(s.totalMass, earthPerSun + 1400);
  const out = new Vector3();
  for (const t of [jd - 420, jd, jd + 50]) {
    const center = hostPosition(s, t, out);
    assert.equal(center, out);
    const sum = center.clone().multiplyScalar(earthPerSun);
    for (const orbit of s.orbits.slice(0, 2)) {
      sum.addScaledVector(orbitPosition(orbit, t).add(center), orbit.planet.mass);
    }
    near(sum.length() / s.totalMass, 0, 1e-16);
  }
});

test('the whole catalog partitions cleanly and every dated position lies on a finite ellipse', () => {
  for (const host of HOSTS) {
    const s = assembleSystem(host);
    assert.equal(s.orbits.length + s.omitted.length, host.planets.length);
    const seen = new Set([...s.orbits, ...s.omitted].map((entry) => entry.planet));
    assert.ok(host.planets.every((p) => seen.has(p)));
    assert.ok(Number.isFinite(hostPosition(s, jd).length()));
    for (const o of s.orbits) {
      assert.ok(o.period > 0 && o.axis > 0);
      if (o.phase === 'transit') assert.ok(orbitPosition(o, o.epoch).z > 0, o.planet.name);
      for (const t of [2396758.5, 2461041.5, 2506331.5]) {
        const radius = orbitPosition(o, t).length() / o.axis;
        assert.ok(Math.abs(radius - 1) <= o.ecc + 1e-12, o.planet.name);
      }
    }
  }
});
