import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { allSpeeds, LAST_DAY, MAX_DAY, ONE_YEAR, solarSpeeds } from '../src/engine/calendar.ts';
import {
  catalogPosition,
  companionList,
  companionPlayback,
  companionRange,
  hasPath,
  localKm,
  pairCenter,
  systemFor,
} from '../src/engine/tnoSystems.ts';
import { DAYS_PER_SECOND, KM_PER_UNIT } from '../src/engine/solar.ts';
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

test('companion playback fits a revolution into 30 seconds and caps edited systems at 5×', () => {
  assert.equal(companionPlayback(6.38722211, true).rate, 0.1);
  assert.equal(companionPlayback(1422.22715, true).rate, 20);
  assert.equal(companionPlayback(6590.07111, true).rate, ONE_YEAR);
  for (const { host, moon } of companionList()) {
    if (!hasPath(moon)) continue;
    const { rate, seconds, daysPerSecond } = companionPlayback(moon.periodDays, true);
    assert.ok(allSpeeds.includes(rate), host);
    assert.ok(seconds > 4 && seconds < 30, host);
    assert.equal(daysPerSecond, rate * DAYS_PER_SECOND);
    assert.ok(Math.abs(seconds * daysPerSecond - moon.periodDays) < 1e-10);
    const edited = companionPlayback(moon.periodDays, false);
    assert.ok(solarSpeeds.includes(edited.rate));
    assert.equal(edited.rate, Math.min(5, rate));
  }
});

test('the separation scale follows the 3D pair and both ends of each fitted ellipse', () => {
  for (const { host, moon } of companionList()) {
    if (!moon.orbit) {
      assert.equal(companionRange(moon, 0), undefined);
      continue;
    }
    const system = systemFor(host);
    const nearest = -moon.orbit.phase / (2 * Math.PI) * moon.periodDays;
    const farthest = nearest + moon.periodDays / 2;
    assert.ok(companionRange(moon, nearest).fraction < 1e-9);
    assert.ok(companionRange(moon, farthest).fraction > 1 - 1e-9);
    for (const day of [-64283, 0, nearest, farthest, 45290, LAST_DAY]) {
      const { distanceKm, nearestKm, farthestKm, fraction } = companionRange(moon, day);
      const p = localKm(system, moon, day);
      const expected = moon.relativeToInnerPair ? p.length() : p.distanceTo(localKm(system, system.primary, day));
      assert.ok(Math.abs(expected - distanceKm) < 1e-7, host);
      assert.ok(fraction >= 0 && fraction <= 1);
      assert.ok(Math.abs(nearestKm + (farthestKm - nearestKm) * fraction - expected) < 1e-7, host);
    }
  }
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
