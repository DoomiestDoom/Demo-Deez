import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_DAY } from '../src/engine/calendar.ts';
import { visitEvolution } from '../src/engine/exoEvolution.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { assembleVisit } from '../src/engine/multipleSystems.ts';
import { evolutionFor, orbitAt } from '../src/engine/stellarEvolution.ts';
import { DAYS_PER_GYR } from '../src/engine/windOrbit.ts';

const visit = (name) => assembleVisit(HOSTS.find((h) => h.name === name));

test('calendar evolution requires a dated single-star fit and preserves ordinary dates', () => {
  for (const name of ['Kepler-16', '55 Cnc', 'HIP 57274', 'TOI-700']) {
    assert.equal(visitEvolution(visit(name)), undefined, name);
  }
  const at = visitEvolution(visit('TRAPPIST-1'));
  assert.equal(at(0), undefined);
  assert.equal(at(MAX_DAY), undefined);
  assert.equal(at(DAYS_PER_GYR).star.age, 8.6);
  const end = at(3 * DAYS_PER_GYR);
  assert.ok(end.ended);
  assert.equal(end.star.stage, 'Main sequence');
  const later = at(3 * DAYS_PER_GYR + 0.5);
  assert.equal(later.star.age, end.star.age);
  assert.notDeepEqual(later.planets, end.planets);
});

test('a giant loses its inner planet and retains a barycentric, expanding outer orbit after contraction', () => {
  const system = visit('HD 164604');
  const at = visitEvolution(system);
  const {
    reference,
    planets: [inner, outer],
  } = evolutionFor({ system });
  const [b, c] = system.host.planets;
  const contact = (inner.engulfed - reference.age) * DAYS_PER_GYR;
  const before = at(contact - 1);
  assert.equal(before.reflexCount, 2);
  assert.equal(at(contact + 1).planets.get(b).unavailable, 'Engulfed');
  const after = at(30 * DAYS_PER_GYR);
  assert.equal(after.star.stage, 'White dwarf');
  assert.equal(after.reflexCount, 1);
  assert.equal(after.planets.get(b).unavailable, 'Engulfed');
  assert.equal(after.active, 1);
  const { relative, scale, period, axis } = after.planets.get(c);
  const expected = orbitAt(outer, reference, after.star);
  const { peri, apo } = expected;
  assert.ok(scale > 1 && Math.abs(axis - expected.axis) < 1e-10);
  assert.ok(Math.abs(period - expected.period) < 1e-8);
  assert.ok(relative.length() >= peri && relative.length() <= apo);
  assert.ok(
    after.host
      .clone()
      .multiplyScalar(after.star.mass + outer.mass)
      .addScaledVector(relative, outer.mass)
      .length() < 1e-12,
  );
  assert.deepEqual(at(contact - 1), before);
});

test('rapid stellar winds invalidate wide orbits without predicting engulfment', () => {
  const system = visit('HR 8799');
  const at = visitEvolution(system);
  const after = at(3 * DAYS_PER_GYR);
  assert.equal(after.engulfed, 0);
  assert.equal(after.uncertain, 1);
  assert.equal(
    after.planets.get(system.host.planets.find((p) => p.name === 'HR 8799 b')).unavailable,
    'Wind too rapid',
  );
  assert.equal(after.reflexCount, 3);
});
