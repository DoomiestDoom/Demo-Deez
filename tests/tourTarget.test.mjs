import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogEntries, groups } from '../src/engine/catalog.ts';
import { assembleVisit } from '../src/engine/multipleSystems.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';
import { companionList, hasPath, systemFor } from '../src/engine/tnoSystems.ts';
import { getTourCatalog } from '../src/engine/tourCatalog.ts';
import { tourTarget } from '../src/engine/tourTarget.ts';

const subjects = getTourCatalog();
const targets = new Map(subjects.map((d) => [d.id, tourTarget(d)]));

test('every Solar System body resolves to the correct camera target, including duplicate names', () => {
  SOLAR_DATA.forEach(({ name }, index) => {
    assert.deepEqual(targets.get('solar/' + name), { kind: 'body', index });
  });
  for (const group of groups) {
    for (const entry of catalogEntries(group)) {
      const id = (typeof group === 'number' ? 'moon/' : 'belt/') + entry.name;
      const { kind, focus } = targets.get(id);
      assert.equal(kind, 'catalog');
      assert.equal(focus.group, group, id);
      assert.equal(focus.name, entry.name);
      assert.equal(focus.closeUp, !!entry.radiusKm, id);
      if (focus.system) assert.ok(systemFor(focus.name).moons.some(hasPath));
    }
  }
  assert.equal(targets.get('moon/Europa').focus.group, 5);
  assert.equal(targets.get('belt/Europa').focus.group, 'main');
  assert.equal(targets.get('belt/Pluto').focus.system, true);
});

test('TNOs use the actual companion name and open details when there is no orbit to show', () => {
  for (const { host, moon } of companionList()) {
    const { kind, focus, detail } = targets.get(`moon/${host}/${moon.name}`);
    assert.equal(kind, 'catalog');
    if (!hasPath(moon)) {
      assert.equal(focus, null);
      assert.equal(detail.host, host);
      assert.equal(detail.moon.record, moon.record);
      continue;
    }
    assert.equal(focus.group, 'kuiper');
    assert.equal(focus.system, true);
    assert.equal(focus.name, host);
    assert.equal(focus.satellite, moon.name);
    assert.equal(focus.closeUp, !!moon.radiusKm);
    assert.equal(focus.wide, host === 'Pluto' && moon.name !== 'Charon');
    assert.ok(systemFor(host).moons.includes(moon));
  }
});

test('the native star explorer can select every component, host, sky star and exoplanet directly', () => {
  for (const d of subjects) {
    if (d.system === 'Solar System') continue;
    const { kind, destination, focus } = targets.get(d.id);
    assert.equal(kind, 'visit');
    const { host, hierarchy } = assembleVisit(destination.host);
    assert.equal(hierarchy?.data, d.multiple, d.title);
    if (d.planet) {
      assert.equal(focus, d.planet);
      assert.equal(destination.planet, d.planet);
      // The renderer also creates a selectable object for every unfitted planet.
      assert.ok(host.planets.includes(focus), d.title);
    } else if (d.component) {
      assert.equal(focus, d.title);
      assert.equal(hierarchy.groups.get(focus).star, d.component);
    } else {
      assert.equal(focus, 'star');
      assert.equal(host.name, d.title);
      assert.equal(destination.star, d.star);
    }
  }
});
