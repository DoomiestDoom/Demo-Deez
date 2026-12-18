import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { MULTIPLES, multipleFor } from '../src/engine/multipleSystems.ts';
import { STARS } from '../src/engine/stars.ts';
import { fromStar } from '../src/engine/stellarTravel.ts';
import { stellarParameters } from '../src/engine/stellarParameters.ts';
import data from '../src/engine/stellarParameters.json' with { type: 'json' };

const hosts = new Map(HOSTS.map((h) => [h.name, h]));
const field = (name) => fromStar(STARS.find((s) => s.name === name)).host;

test('the Sun and exoplanet hosts preserve present-day inputs and archive uncertainties', () => {
  const sun = stellarParameters();
  assert.deepEqual([sun.mass, sun.radius, sun.temperature, sun.ageGyr], [1, 1, 5772, 4.57]);
  const t = stellarParameters(hosts.get('TRAPPIST-1'));
  assert.deepEqual([t.mass, t.ageGyr, t.ageMinusGyr, t.agePlusGyr], [0.0898, 7.6, 2.2, 2.2]);
  assert.match(t.massSource, /Agol/);
  assert.match(t.ageSource, /Piaulet-Ghorayeb/);
  const cyg = stellarParameters(hosts.get('16 Cyg B'));
  assert.deepEqual([cyg.ageMinusGyr, cyg.agePlusGyr], [0.1, 0.1]);
  assert.equal(stellarParameters(hosts.get('tau Cet')).ageGyr, null); // Lower limit
  assert.equal(stellarParameters(hosts.get('WASP-183')).ageGyr, null); // Older than 13.8 Gyr
  assert.equal(stellarParameters(hosts.get('11 Com')).evolved, true);
});

test('each component uses its own mass and any independent age', () => {
  const proxima = hosts.get('Proxima Cen');
  const [a, b, c] = multipleFor(proxima.name).stars.map((s) => stellarParameters(proxima, s));
  assert.deepEqual([a.mass, b.mass, c.mass], [1.0788, 0.9092, 0.1221]);
  assert.equal(c.ageGyr, a.ageGyr);
  assert.match(c.ageSource, /Assuming/);
  const sirius = stellarParameters(field('Sirius'));
  assert.deepEqual([sirius.name, sirius.mass, sirius.ageGyr], ['Sirius A', 2.063, 0.242]);
  const kepler = hosts.get('Kepler-16');
  const secondary = stellarParameters(kepler, multipleFor(kepler.name).stars[1]);
  assert.equal(secondary.mass, 0.20255);
  assert.equal(secondary.temperature, null);
  assert.equal(secondary.ageGyr, 3.8);
  const [primary, other] = multipleFor('Gl 725 A').stars;
  assert.equal(stellarParameters(hosts.get('Gl 725 B'), primary).ageGyr, 6.2);
  assert.equal(stellarParameters(hosts.get('Gl 725 A'), other).ageGyr, 8.7);
});

test('field star fits take precedence over generic dwarf mass estimates', () => {
  const tabit = stellarParameters(field('Tabit'));
  assert.match(tabit.massSource, /Gaia DR3/);
  assert.deepEqual([tabit.mass, tabit.ageGyr], [1.208, 4.002]);
  assert.equal(stellarParameters(field('Arcturus')).evolved, true);
  assert.equal(stellarParameters(field('Vega')).mass, 2.15);
  const unknown = { ...field('Vega'), name: 'Unidentified', spectral: 'G2 V', distanceLy: null };
  const s = stellarParameters(unknown);
  assert.equal(s.mass, 1);
  assert.ok(s.estimatedMass);
  assert.equal(s.ageGyr, null);
  for (const spectral of ['G2 III', 'M3 Ia', 'K', 'D', 'M7+M2', 'L0 V', null]) {
    assert.equal(stellarParameters({ ...unknown, spectral }), null);
  }
});

test('do not put compact objects, stripped stars and substellar hosts on main-sequence tracks', () => {
  for (const name of [
    'WD 1856+534',
    'M62H',
    'PSR B1257+12',
    'KMT-2020-BLG-0414L',
    'MOA-2010-BLG-477L',
    'KOI-55',
    'VHS J125601.92-125723.9',
  ]) {
    assert.ok(hosts.has(name));
    assert.equal(stellarParameters(hosts.get(name)), null, name);
  }
  for (const name of ['Sirius B', 'Procyon B', 'GJ 86 B']) {
    const component = multipleFor(name).stars.find((s) => s.name === name);
    assert.equal(stellarParameters(undefined, component), null, name);
  }
});

test('all supplemental ages and identifiers resolve, with no duplicate hosts or negative errors', () => {
  assert.equal(new Set(data.hosts.map((r) => r[0])).size, data.hosts.length);
  assert.equal(new Set(data.hip.map((r) => r[0])).size, data.hip.length);
  for (const [name, age, minus, plus, ref] of data.hosts) {
    assert.ok(hosts.has(name) && data.references[ref] && age > 0 && age <= 13.8, name);
    assert.ok([minus, plus].every((n) => n === null || n >= 0));
  }
  const hip = new Set(STARS.map((s) => s.hip));
  for (const [id, mass, radius, temp, age, minus, plus, giant] of data.hip) {
    assert.ok(hip.has(id) && radius > 0 && mass > 0 && temp > 0);
    if (giant) assert.ok(age === null && mass >= 1 && mass <= 2);
    if (age) assert.ok(age > 0 && age <= 13.8 && minus >= 0 && plus >= 0);
  }
  for (const system of MULTIPLES) {
    for (const star of system.stars) {
      const s = stellarParameters(undefined, star);
      if (s) assert.equal(s.mass, star.mass);
    }
  }
});
