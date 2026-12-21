import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { solarBodies, KM_PER_UNIT } from '../src/engine/solar.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';
import { catalogEntries, primaryGm, satellitePosition } from '../src/engine/catalog.ts';
import { massiveMoons, moonBalance, planetaryCenter } from '../src/engine/barycenters.ts';
import { MAX_DAY, MIN_DAY } from '../src/engine/calendar.ts';
import { MOON_DATA } from '../src/engine/moonData.ts';

const bodies = solarBodies();
const focus = (group, name) => ({ group, name, center: true });

test('signed moon contributions add up to the rendered offset before and after the ephemeris fit', () => {
  for (const group of [4, 5, 6, 7, 8]) {
    const moons = massiveMoons(group);
    for (const day of [MIN_DAY, -0.3, 0, 10, MAX_DAY, MAX_DAY + 1 / 86400, 365250000000]) {
      const { offset, stats } = planetaryCenter(focus(group), bodies, day);
      const { alignedKm, largestKm, contributions } = moonBalance(group, day);
      assert.deepEqual(contributions.map((c) => c.name), moons.map((m) => m.name));
      const sum = contributions.reduce((total, c) => total + c.km, 0);
      assert.ok(Math.abs(sum - stats.offsetKm) < alignedKm * 1e-12);
      assert.ok(stats.offsetKm <= alignedKm && largestKm <= alignedKm);
      const lengths = moons.map((m, i) => {
        const radius = satellitePosition(m, day);
        const gm = MOON_DATA.find((row) => row.id === m.moonId).gm;
        const length = radius.length() * KM_PER_UNIT * gm / SOLAR_DATA[group].gm;
        const expected = -length * Math.cos(radius.angleTo(offset));
        assert.ok(Math.abs(contributions[i].km - expected) < length * 1e-12, m.name);
        return length;
      });
      assert.ok(Math.abs(Math.max(...lengths) - largestKm) < largestKm * 1e-12);
      assert.ok(Math.abs(lengths.reduce((a, b) => a + b) - alignedKm) < alignedKm * 1e-12);
    }
  }
});

test('Ganymede changes sides while the aligned distance barely changes', () => {
  const reset = moonBalance(5, 0);
  const later = moonBalance(5, 10);
  const ganymede = (state) => state.contributions.find((m) => m.name === 'Ganymede').km;
  assert.equal(ganymede(reset).toFixed(2), '56.84');
  assert.equal(ganymede(later).toFixed(2), '-37.59');
  assert.equal(reset.alignedKm.toFixed(2), '226.85');
  assert.ok(Math.abs(later.alignedKm - reset.alignedKm) < 0.05);
});

// Independent geometric JPL Horizons vectors, J2000 ecliptic km, TDB.
// COMMAND=399 through 899, respective centers 500@3 through 500@8.
// Each satellite model includes a different subset of the smallest moons.
test('planet displacements agree with JPL Horizons at two calendar dates', () => {
  const samples = [
    [3, 0, 1e-7, [-1753.641932380108, -4002.351842931514, -385.8172188768422]],
    [4, 0, 1e-8, [1.910321751706866e-5, 0.0001001123048250882, -2.870892739229165e-6]],
    [5, 0, 0.013, [-99.09376163411197, -53.24491554300116, -2.883834921689679]],
    [6, 0, 0.001, [-256.251124577189, 87.09688989960453, -22.93746232465461]],
    [7, 0, 0.002, [-26.44238199393445, 3.610450613661881, -15.27459993531656]],
    [8, 0, 0.002, [59.48959350513061, 6.284135238004865, -43.81893358293209]],
    [4, 351, 1e-8, [0.00005029870783272208, -0.0001851940054188952, -0.00003490725019562466]],
    [5, 351, 0.02, [-41.19742617575382, -115.3554250439246, -4.308211736975345]],
    [6, 351, 0.001, [-267.6930448323192, 86.03157151428768, -14.63368687792959]],
    [7, 351, 0.005, [-1.313483205801314, 0.5110600514585464, 1.97329463357678]],
    [8, 351, 0.006, [11.70163886727981, 58.98129300611565, 43.31681389259656]],
  ];
  for (const [group, day, tolerance, [x, y, z]] of samples) {
    const { offset } = planetaryCenter(focus(group), bodies, day);
    const km = offset.multiplyScalar(KM_PER_UNIT).distanceTo(new Vector3(x, z, -y));
    assert.ok(km < tolerance, SOLAR_DATA[group].name + ' day ' + day + ' error ' + km + ' km');
  }
});

test('Earth and Moon use their live masses and positions, including in edited scenes', () => {
  const system = solarBodies();
  const earth = system[3],
    moon = system[9];
  const state = planetaryCenter(focus(3), system, 0);
  assert.ok(state.stats.offsetKm < SOLAR_DATA[3].radiusKm);
  assert.equal(state.stats.magnification, 1);
  for (const ratio of [0.5, 1, 2]) {
    moon.mass = earth.mass * ratio;
    moon.pos.copy(earth.pos).add(new Vector3(0.08, -0.03, 0.02));
    const { center, offset } = planetaryCenter(focus(3), system, 300);
    const sum = earth.pos.clone().sub(center).addScaledVector(moon.pos.clone().sub(center), ratio);
    assert.ok(sum.length() < 1e-13);
    assert.ok(center.add(offset).distanceTo(earth.pos) < 1e-13);
  }
  assert.equal(planetaryCenter(focus(3), system.slice(0, 9), 0), null);
});

test('all system and pair views conserve the mass balance and the same planet position', () => {
  assert.deepEqual(
    [4, 5, 6, 7, 8].map((i) => massiveMoons(i).length),
    [2, 9, 16, 6, 7],
  );
  for (let group = 4; group <= 8; group++) {
    const host = bodies[group];
    const start = host.pos.clone();
    const entries = catalogEntries(group);
    for (const m of entries.filter((m) => !m.massFraction))
      assert.equal(planetaryCenter(focus(group, m.name), bodies, 0), null);
    for (const day of [-64283, -100, 0.125, 352, 45289.99, 80000]) {
      const system = planetaryCenter(focus(group), bodies, day);
      assert.ok(system.center.equals(host.pos));
      assert.ok(system.stats.offsetKm < host.radius * KM_PER_UNIT);
      const balance = system.offset.clone().multiplyScalar(primaryGm[group]);
      for (const m of massiveMoons(group)) {
        const gm = MOON_DATA.find((r) => r.id === m.moonId).gm;
        const r = satellitePosition(m, day);
        balance.addScaledVector(r.clone().add(system.offset), gm);
        const pair = planetaryCenter(focus(group, m.name), bodies, day);
        const opposite = pair.offset.clone().add(r).multiplyScalar(gm);
        assert.ok(opposite.addScaledVector(pair.offset, primaryGm[group]).length() < 1e-9, m.name);
        assert.ok(
          pair.center.clone().add(pair.offset).distanceTo(host.pos.clone().add(system.offset)) < 1e-12,
          m.name,
        );
        assert.ok(
          Math.abs(pair.stats.offsetKm + pair.stats.moonOffsetKm - pair.stats.separationKm) < 1e-7,
          m.name,
        );
        assert.ok(Number.isFinite(pair.stats.magnification) && pair.stats.magnification > 1);
      }
      assert.ok(balance.length() < 1e-8, host.name);
      assert.ok(host.pos.equals(start));
    }
  }
});
