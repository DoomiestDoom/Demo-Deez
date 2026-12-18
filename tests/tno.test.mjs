import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { LAST_DAY, MAX_DAY } from '../src/engine/calendar.ts';
import {
  catalogPosition,
  companionList,
  hasPath,
  localKm,
  pairCenter,
  systemFor,
} from '../src/engine/tnoSystems.ts';
import { KM_PER_UNIT } from '../src/engine/solar.ts';
import { catalogFrame } from '../src/engine/solarRotation.ts';
import { plutoBarycenter, PLUTO_GM, CHARON_GM } from '../src/engine/pluto.ts';
import fits from '../src/engine/tnoOrbits.json' with { type: 'json' };

test('each TNO companion is identifiable and only complete orbits get coordinates', () => {
  const rows = companionList();
  const key = ({ host, moon }) => host + '/' + moon.name;
  assert.equal(new Set(rows.map(key)).size, 164);
  assert.equal(rows.filter((r) => r.moon.record?.status === 'probable').length, 36);
  assert.equal(rows.filter((r) => r.moon.record?.centaur).length, 2);
  assert.equal(rows.filter((r) => r.moon.record?.jplConfirmed !== null && r.moon.record).length, 120);
  const plotted = rows.filter((r) => hasPath(r.moon));
  assert.equal(fits.length, 54);
  assert.equal(plotted.length, 5 + fits.length);
  for (const { host, moon } of rows) {
    const system = systemFor(host);
    if (host === '[hst5]') {
      assert.equal(system, undefined);
      assert.equal(hasPath(moon), false);
      continue;
    }
    assert.ok(system.moons.includes(moon), host);
    if (!hasPath(moon)) {
      assert.throws(() => localKm(system, moon, 0), /Missing mutual orbit/);
      continue;
    }
    assert.notEqual(moon.record?.status, 'probable');
    if (host === '2013 RJ124') assert.equal(moon.radiusKm, null);
    else assert.ok(moon.radiusKm > 0, host);
    assert.ok(system.primary.radiusKm > 0 && moon.periodDays > 0 && moon.axisKm > 0, host);
  }
  assert.ok(systemFor('Makemake').moons[0].record.aliases.includes('MK2'));
  assert.equal(hasPath(systemFor('Makemake').moons[0]), false);
  for (const name of ['Eris', 'Quaoar', 'Gonggong', 'Orcus', 'Haumea', 'Salacia', 'Lempo'])
    assert.ok(systemFor(name).moons.some(hasPath), name);
});

test('published TNO relative orbits keep km units and the correct center across the calendar', () => {
  for (const { host, moon } of companionList()) {
    const orbit = moon.orbit;
    if (!orbit) continue;
    const system = systemFor(host);
    assert.ok(
      orbit.eccentricity >= 0 && orbit.eccentricity < 1 && orbit.massFraction >= 0 && orbit.massFraction < 1,
      host,
    );
    for (const day of [-64283, 0, 4321.123, 45289.5]) {
      const position = (time) => {
        const p = localKm(system, moon, time);
        return moon.relativeToInnerPair ? p : p.sub(localKm(system, system.primary, time));
      };
      const p = position(day);
      assert.ok(Math.abs(p.length() / moon.axisKm - 1) <= orbit.eccentricity + 1e-9, host);
      assert.ok(p.distanceTo(position(day + moon.periodDays)) < 1e-5, host);
      const motion = position(day + 0.00001 * moon.periodDays).sub(p);
      assert.ok(p.cross(motion).dot(orbit.p.clone().cross(orbit.q)) > 0, host);
    }
  }
  for (const name of ['Orcus', 'Lempo', 'Haumea']) {
    const system = systemFor(name);
    const start = localKm(system, system.primary, 0);
    assert.ok(start.length() > 1);
    const sum = start.clone();
    for (const moon of system.moons) {
      if (moon.orbit?.massFraction)
        sum.addScaledVector(localKm(system, moon, 0).sub(start), moon.orbit.massFraction);
    }
    assert.ok(sum.length() < 1e-8, name);
  }
});

test('Pluto follows DE440 and the pair revolves about its own exterior center while spinning together', () => {
  const system = systemFor('Pluto');
  assert.deepEqual(
    system.moons.map((m) => m.name),
    ['Charon', 'Styx', 'Nix', 'Kerberos', 'Hydra'],
  );
  const edge = catalogPosition(system.host, MAX_DAY);
  assert.ok(edge.distanceTo(catalogPosition(system.host, MAX_DAY + 1e-8)) * KM_PER_UNIT < 0.004);
  for (const day of [-64283, -3850.508, 0, 1.6, 3.2, 4.8, 45289.9, MAX_DAY + 1, 365.25e9, LAST_DAY]) {
    if (day <= MAX_DAY)
      assert.ok(
        catalogPosition(system.host, day).multiplyScalar(KM_PER_UNIT).distanceTo(plutoBarycenter(day)) <
          0.00001,
      );
    else
      assert.ok(
        catalogPosition(system.host, day).distanceTo(catalogPosition(system.host, day - 1)) * KM_PER_UNIT >
          250000,
      );
    const center = pairCenter(day);
    const p = localKm(system, system.primary, day).sub(center);
    const c = localKm(system, system.moons[0], day).sub(center);
    assert.ok(p.length() > system.primary.radiusKm && Math.abs(p.length() - 2131.5) < 1);
    assert.ok(p.clone().multiplyScalar(PLUTO_GM).addScaledVector(c, CHARON_GM).length() < 1e-7);
    assert.ok(p.angleTo(c) > Math.PI - 1e-6);
    // IAU mean rotation does not exactly follow the fluctuating true anomaly.
    for (const [name, direction] of [
      ['Charon', p],
      ['Pluto', c],
    ]) {
      const f = catalogFrame(name);
      const face = new Vector3(0, 0, 1)
        .applyAxisAngle(new Vector3(0, 1, 0), f.longitude(day))
        .applyMatrix4(f.orientation);
      assert.ok(face.angleTo(direction) < 0.035, name);
    }
  }
});
