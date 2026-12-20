import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import companions from '../src/engine/tnoSatellites.json' with { type: 'json' };
import { DISTANT_TNOS, MAIN_BELT, KUIPER_BELT, SATELLITE_HOSTS } from '../src/engine/beltData.ts';
import {
  catalogEntries, centerOffset, groups, orbitAt, orbitShape, orderOrbits, satellitePosition,
} from '../src/engine/catalog.ts';
import { MOON_DATA } from '../src/engine/moonData.ts';
import { KM_PER_UNIT, UNITS_PER_AU } from '../src/engine/solar.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';
import { LAST_DAY, MAX_DAY } from '../src/engine/calendar.ts';
import { moonState } from '../src/engine/barycenters.ts';
import { hasMajorOrbit } from '../src/engine/majorMoons.ts';
import { beltMotion, catalogEllipses, catalogOrbit, catalogPosition } from '../src/engine/tnoSystems.ts';
import {
  ageDay,
  FUTURE_ANCHOR_END,
  solarHistory,
  solarSample,
  WATCH_SECONDS,
} from '../src/engine/liveSun.ts';

function ecliptic([x, y, z]) {
  return new Vector3(x, z, -y).multiplyScalar(UNITS_PER_AU);
}

test('planetary catalogs contain each moon once and preserve unknown sizes', () => {
  // JPL discovery list, excluding Pluto. Earth's Moon is integrated separately.
  assert.equal(MOON_DATA.length, 455);
  assert.equal(new Set(MOON_DATA.map((m) => m.id)).size, 455);
  assert.deepEqual(
    [4, 5, 6, 7, 8].map((i) => catalogEntries(i).length),
    [2, 115, 293, 29, 16],
  );
  const moons = [4, 5, 6, 7, 8].flatMap(catalogEntries);
  const byName = new Map(moons.map((m) => [m.name, m]));
  assert.equal(byName.size, 455);
  assert.equal(byName.has('Moon'), false);
  assert.equal(byName.get('Ganymede').radiusKm, 2631.2);
  assert.equal(byName.get('Titan').radiusKm, 2574.76);
  assert.equal(byName.get('Triton').retrograde, true);
  assert.equal(byName.get('S/2009 S 2').radiusKm, null);
  for (const name of ['Daphnis', 'S/2009 S 1']) {
    assert.equal(byName.get(name).source, 'Estimated orbit');
  }
});

test('period and shape orders include the full group and leave landmark and tie order intact', () => {
  for (const group of groups) {
    const list = catalogEntries(group);
    const original = list.slice();
    for (const [order, key, sign] of [
      ['Shortest period', 'periodDays', 1], ['Longest period', 'periodDays', -1],
      ['Most circular', 'eccentricity', 1], ['Most eccentric', 'eccentricity', -1],
    ]) {
      const rows = orderOrbits(list, order);
      assert.deepEqual(new Set(rows), new Set(original));
      assert.ok(rows.every((row, i) => !i || sign * (row[key] - rows[i - 1][key]) >= 0));
    }
    assert.deepEqual(orderOrbits(list, 'Catalog order'), original);
    assert.deepEqual(catalogEntries(group), original);
  }
  const asteroids = catalogEntries('main');
  assert.equal(orderOrbits(asteroids, 'Shortest period')[0].name, '516160');
  const [first, second] = asteroids;
  const tied = [second, { ...first, periodDays: second.periodDays }];
  assert.deepEqual(orderOrbits(tied, 'Longest period'), tied);
});

test('the face-on sketches and distances match both ends of the modeled ellipses', () => {
  for (const group of groups) {
    for (const row of catalogEntries(group)) {
      const shape = orbitShape(row);
      assert.ok(Math.abs(shape.minorRatio - row.q.length() / row.p.length()) < 1e-12);
      assert.ok(Math.abs(shape.focus ** 2 + shape.minorRatio ** 2 - 1) < 1e-12);
      const near = orbitAt({ ...row, phase: 0 }, 0).length() * KM_PER_UNIT;
      const far = orbitAt({ ...row, phase: Math.PI }, 0).length() * KM_PER_UNIT;
      assert.ok(Math.abs(shape.nearestKm / near - 1) < 1e-12, row.name);
      assert.ok(Math.abs(shape.farthestKm / far - 1) < 1e-12, row.name);
      assert.ok(Math.abs((1 + shape.focus) / (1 - shape.focus) - near / far) < 1e-12);
    }
  }
});

test('Pluto changes ellipse at the calendar boundary and scales with the belt during solar mass loss', () => {
  const original = catalogEllipses('kuiper', MAX_DAY);
  const continued = catalogEllipses('kuiper', MAX_DAY + 1);
  const day = ageDay(15);
  assert.equal(catalogEllipses('kuiper', day), continued);
  assert.equal(catalogEllipses('kuiper', 0), original);
  const [pluto] = original;
  assert.equal(pluto.name, 'Pluto');
  assert.equal(continued[0], catalogOrbit(pluto, MAX_DAY + 1));
  assert.notEqual(pluto.periodDays, continued[0].periodDays);
  assert.ok(continued.every((item, i) => i === 0 || item === original[i]));
  const { scale } = beltMotion(day, true, false);
  const shape = orbitShape(continued[0], scale);
  const { nearestKm, farthestKm, minorRatio } = orbitShape(continued[0]);
  assert.equal(shape.minorRatio, minorRatio);
  assert.ok(Math.abs(shape.nearestKm / nearestKm - scale) < 1e-12);
  assert.ok(Math.abs(shape.farthestKm / farthestKm - scale) < 1e-12);
});

test('every moon starts at its catalog position and moves in the supplied direction', () => {
  for (const planet of [4, 5, 6, 7, 8]) {
    const rows = new Map(catalogEntries(planet).map((row) => [row.name, row]));
    const barycenter = centerOffset(planet, 0);
    for (const m of MOON_DATA.filter((m) => m.planet === planet)) {
      const row = rows.get(m.name);
      const expected = ecliptic(m.position);
      assert.ok(orbitAt(row, 0).distanceTo(expected) * KM_PER_UNIT < 0.001, m.name);
      assert.equal(row.radiusKm, m.radiusKm);
      const dt = row.periodDays * 1e-7;
      const tangent = orbitAt(row, dt).sub(orbitAt(row, -dt));
      assert.ok(tangent.angleTo(ecliptic(m.velocity)) < 1e-6, m.name);
      barycenter.addScaledVector(satellitePosition(row, 0), m.gm / SOLAR_DATA[planet].gm);
    }
    assert.ok(barycenter.length() * KM_PER_UNIT < 1e-6, SOLAR_DATA[planet].name);
  }
});

test('belt landmarks agree with independent JPL Horizons vectors at the epoch', () => {
  // VECTORS, TLIST=2461041.5 TDB, CENTER=500@10, geometric J2000 ecliptic AU.
  // Targets are Ceres, Pluto system barycenter, Eris, Sedna and Gonggong.
  const landmarks = [
    ['main', 'Ceres', 469.7, [2.547982816654031, 1.287973113680162, -0.4286307219181571]],
    ['kuiper', 'Pluto', 1188.3, [19.22791884619062, -29.65238003300192, -2.38752537546694]],
    ['kuiper', 'Eris', 1163, [85.21409498695202, 39.46350543472784, -17.4997018198493]],
    ['kuiper', 'Sedna', 497.5, [39.39821708303492, 71.06986324179006, -17.05153632720273]],
    ['kuiper', 'Gonggong', 615, [81.57129984574499, -37.29827537638926, -1.321222660463536]],
  ];
  for (const [group, name, radiusKm, position] of landmarks) {
    const row = catalogEntries(group).find((r) => r.name === name);
    assert.equal(row.source, 'JPL Horizons');
    assert.equal(
      row.estimatedRadius,
      DISTANT_TNOS.some(([key]) => key === name),
    );
    assert.equal(row.radiusKm, radiusKm);
    assert.ok(orbitAt(row, 0).distanceTo(ecliptic(position)) * KM_PER_UNIT < 0.001, name);
  }
  assert.equal(MAIN_BELT.length, 4096);
  assert.ok(KUIPER_BELT.length > 2000);
  for (const [group, data] of [
    ['main', MAIN_BELT],
    ['kuiper', [...KUIPER_BELT, ...DISTANT_TNOS, ...SATELLITE_HOSTS]],
  ]) {
    const rows = catalogEntries(group);
    assert.equal(rows.length, data.length);
    const sizes = new Map(data.map(([name, diameter]) => [name, diameter]));
    assert.equal(sizes.size, rows.length);
    if (group === 'kuiper')
      for (const c of companions) {
        if (c.primaryDiameterKm && sizes.has(c.host)) sizes.set(c.host, c.primaryDiameterKm);
      }
    for (const row of rows) {
      const diameter = sizes.get(row.name);
      assert.equal(row.radiusKm, diameter === null ? null : diameter / 2, row.name);
    }
  }
});

test('solar winds widen belt orbits and slow their motion without stretching moon systems', () => {
  const day = ageDay(15);
  assert.equal(beltMotion(0, true, true), undefined);
  assert.equal(beltMotion(FUTURE_ANCHOR_END, true, false), undefined);
  assert.equal(beltMotion(day, false, false), undefined);
  const motion = beltMotion(day, true, false);
  const mass = solarSample(day).mass;
  assert.ok(motion.scale > 1.8 && Math.abs(motion.scale * mass - 1) < 1e-12);
  const io = catalogEntries(5).find((m) => m.name === 'Io');
  assert.deepEqual(catalogPosition(io, day, undefined, motion), catalogPosition(io, day));
  for (const name of ['Ceres', 'Pluto', 'Sedna']) {
    const entry = catalogEntries(name === 'Ceres' ? 'main' : 'kuiper').find((m) => m.name === name);
    const orbit = catalogOrbit(entry, day);
    const position = catalogPosition(entry, day, undefined, motion);
    const ratio = (position.length() * KM_PER_UNIT * mass) / orbit.axisKm;
    assert.ok(Math.abs(ratio - 1) <= orbit.eccentricity, name);
    // The remnant's mass is constant. One expanded period closes the orbit.
    const next = day + orbit.periodDays / mass ** 2;
    const end = catalogPosition(entry, next, undefined, beltMotion(next, true, false));
    assert.ok(position.distanceTo(end) / position.length() < 5e-6, name);
  }
});

test('Watch keeps the true belt scale and advances smoothly at the displayed planet pace', () => {
  const dayAt = (t) => ageDay(solarHistory.timeline.ageAt(t));
  for (const t of [0.4, 0.58, 0.75, 0.93]) {
    const day = dayAt(t);
    const watch = beltMotion(day, true, true);
    assert.equal(watch.scale, beltMotion(day, true, false).scale);
    const next = beltMotion(dayAt(t + 1 / (60 * WATCH_SECONDS)), true, true);
    const step = next.phaseDay - watch.phaseDay;
    assert.ok(Math.abs(step - 40 / (60 * watch.scale ** 2)) < 0.002, t);
  }
});

test('all catalog orbits remain finite and inside their radial limits in both time directions', () => {
  const point = new Vector3();
  for (const group of groups) {
    const primary = SOLAR_DATA[typeof group === 'number' ? group : 0];
    for (const row of catalogEntries(group)) {
      const { name, axisKm, eccentricity, periodDays, radiusKm } = row;
      assert.ok(radiusKm === null || radiusKm > 0, name);
      assert.ok(Number.isFinite(periodDays) && periodDays > 0, name);
      assert.ok(eccentricity >= 0 && eccentricity < 1, name);
      const periapsis = axisKm * (1 - eccentricity);
      const apoapsis = axisKm * (1 + eccentricity);
      assert.ok(periapsis > primary.radiusKm + (radiusKm ?? 0), name);
      for (const day of [-36525, 0, 0.25 * periodDays, 36525, 365.25e9, LAST_DAY]) {
        const distance = orbitAt(row, day, point).length() * KM_PER_UNIT;
        assert.ok(distance >= periapsis - 0.001 && distance <= apoapsis + 0.001, name);
      }
      assert.ok(orbitAt(row, 0).distanceTo(orbitAt(row, periodDays)) * KM_PER_UNIT < 0.001, name);
    }
  }
});

test('fitted moons continue on the final plane and phase with moving guides', () => {
  for (const group of [4, 5, 6, 7, 8]) {
    for (const moon of catalogEntries(group).filter((m) => hasMajorOrbit(m.moonId))) {
      const { name, periodDays } = moon;
      const edge = satellitePosition(moon, MAX_DAY);
      const after = satellitePosition(moon, MAX_DAY + 1e-8);
      assert.ok(edge.distanceTo(after) * KM_PER_UNIT < 0.04, name);
      assert.ok(edge.distanceTo(satellitePosition(moon, MAX_DAY + periodDays)) * KM_PER_UNIT < 0.001, name);
      for (const day of [MAX_DAY + 100, 365.25e9, LAST_DAY]) {
        const state = moonState(group, moon, day);
        assert.ok(state.r.length() > SOLAR_DATA[group].radiusKm && state.v.length() > 0, name);
        assert.ok(state.r.distanceTo(satellitePosition(moon, day).multiplyScalar(KM_PER_UNIT)) < 1e-8, name);
      }
    }
  }
});
