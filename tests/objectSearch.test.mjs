import assert from 'node:assert/strict';
import test from 'node:test';
import { categories, searchObjects, objectTarget } from '../src/engine/objectSearch.ts';
import { getTourCatalog } from '../src/engine/tourCatalog.ts';
import { MULTIPLES } from '../src/engine/multipleSystems.ts';
import { MAIN_BELT, KUIPER_BELT, SATELLITE_HOSTS, DISTANT_TNOS } from '../src/engine/beltData.ts';
import aliases from '../src/engine/beltAliases.json' with { type: 'json' };

test('all catalog objects are browsable once, independently of flyby order', () => {
  const rows = categories.slice(1).flatMap((category) => searchObjects('', category));
  const byId = new Map(rows.map((row) => [row.id, row]));
  assert.equal(rows.length, byId.size);
  for (const subject of getTourCatalog()) assert.equal(byId.get(subject.id)?.subject, subject, subject.id);
  for (const multiple of MULTIPLES) {
    const system = byId.get('system/' + multiple.name);
    assert.equal(system.category, 'Systems');
    assert.equal(objectTarget(system).focus, null);
  }
  const belts = [...MAIN_BELT, ...KUIPER_BELT, ...SATELLITE_HOSTS, ...DISTANT_TNOS];
  for (const [name] of belts) {
    if (!/^\d{4} /.test(name)) assert.ok(aliases[name]?.length, name);
  }
});

test('shared object names keep distinct categories, parents and camera targets', () => {
  const europa = searchObjects('Europa');
  assert.deepEqual(
    europa.map((row) => row.id),
    ['moon/Europa', 'belt/Europa'],
  );
  assert.deepEqual(
    europa.map((row) => objectTarget(row).focus.group),
    [5, 'main'],
  );
  assert.match(europa[0].detail, /Jupiter/);
  assert.match(europa[1].detail, /52/);
  assert.equal(searchObjects('Europa', 'Asteroids')[0].id, 'belt/Europa');
  assert.equal(objectTarget(searchObjects('Charon')[0]).focus.satellite, 'Charon');
  assert.equal(objectTarget(searchObjects('Quaoar companion')[0]).detail.host, 'Quaoar');
  assert.equal(searchObjects('Jupiter Europa')[0].id, 'moon/Europa');
  assert.equal(searchObjects('does-not-exist').length, 0);
});

test('alternate designations resolve across minor planet, moon, sky and planetary catalogs', () => {
  const cases = {
    Luna: 'solar/Moon',
    'abo 4': 'belt/Vesta',
    '(52) Europa': 'belt/Europa',
    '1999 VX104': 'belt/102735',
    'KBO 134340': 'belt/Pluto',
    'MPC 136199': 'belt/Eris',
    '2003 EL61': 'belt/Haumea',
    'TNO Sedna': 'belt/Sedna',
    'S/2001 (1999 TC36) 1': 'moon/Lempo/Paha',
    Hiʻiaka: 'moon/Haumea/Hiʻiaka',
    'HIP 70890': 'component/Proxima Centauri',
    'α Centauri B': 'component/Alpha Centauri B',
    'Gl 896B': 'component/GJ 896 B',
    'Gl 473B': 'component/Wolf 424 B',
    'Proxima Centauri b': 'planet/Proxima Cen b',
    trappist1e: 'planet/TRAPPIST-1 e',
    'Kepler 16': 'system/Kepler-16',
    'TRAPPIST-1 system': 'system/TRAPPIST-1',
    'Solar System': 'system/solar',
    'Asteroid belt': 'system/main',
    'Kuiper belt': 'system/kuiper',
  };
  for (const [query, id] of Object.entries(cases)) assert.equal(searchObjects(query)[0]?.id, id, query);
  assert.equal(searchObjects('ABO').length, MAIN_BELT.length);
  assert.equal(searchObjects('KBO').length, searchObjects('', 'TNOs').length);
  assert.equal(objectTarget(searchObjects('TRAPPIST-1')[0]).focus, 'star');
  assert.equal(objectTarget(searchObjects('TRAPPIST-1', 'Systems')[0]).focus, null);
  assert.equal(objectTarget(searchObjects('TRAPPIST-1 e')[0]).focus.name, 'TRAPPIST-1 e');
});

test('live scene selection keeps object identity, avoids catalog duplicates and never caches removals', () => {
  const moon = { name: 'Gemma', bodyClass: 'moon', id: 4 };
  const earth = { name: 'Earth', bodyClass: 'planet', id: 5, solarIndex: 3 };
  const scene = [moon, earth];
  assert.equal(searchObjects('', 'Current scene', scene).length, 2);
  assert.equal(searchObjects('Earth', 'Planets', scene).filter((r) => r.title === 'Earth').length, 1);
  assert.equal(objectTarget(searchObjects('Earth', 'All', scene)[0]).body, earth);
  assert.equal(objectTarget(searchObjects('Terra', 'All', scene)[0]).body, earth);
  assert.equal(objectTarget(searchObjects('Gemma', 'All', scene)[0]).body, moon);
  scene.shift();
  assert.deepEqual(searchObjects('Gemma', 'Current scene', scene), []);
  assert.equal(objectTarget(searchObjects('Earth')[0]).kind, 'body');
});
