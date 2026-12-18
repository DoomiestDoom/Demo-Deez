import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogEntries } from '../src/engine/catalog.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { MOON_DATA } from '../src/engine/moonData.ts';
import { MULTIPLES, multipleFor } from '../src/engine/multipleSystems.ts';
import { SOLAR_DATA } from '../src/engine/solarData.ts';
import { STARS } from '../src/engine/stars.ts';
import { companionList } from '../src/engine/tnoSystems.ts';
import { getTourCatalog } from '../src/engine/tourCatalog.ts';

const catalog = getTourCatalog();
const entries = Object.groupBy(catalog, (entry) => entry.kind);

test('tour subjects have distinct identities, brief captions and usable rendering data', () => {
  assert.equal(getTourCatalog(), catalog);
  assert.equal(new Set(catalog.map((d) => d.id)).size, catalog.length);
  assert.equal(new Set(catalog.map((d) => d.kind + '/' + d.title)).size, catalog.length);
  for (const d of catalog) {
    assert.ok(d.title && d.category && d.system && d.id);
    assert.ok(d.fact.length <= 100 && d.fact.endsWith('.'), d.fact);
    assert.doesNotMatch(d.fact, /undefined|null|NaN|Infinity/);
    for (const x of [d.distanceLy, d.axisKm, d.radiusKm])
      if (x !== undefined) assert.ok(Number.isFinite(x) && x > 0, d.title);
    if (d.kind === 'star' && d.solarIndex !== 0) assert.ok(d.host || d.star || d.component);
    if (d.featured)
      assert.ok(
        d.solarIndex !== undefined || d.multiple || d.planet || d.kind === 'moon' || d.title === 'Pluto',
      );
  }
  assert.ok(catalog.some((d) => d.featured && d.planet));
  assert.ok(catalog.some((d) => d.featured && d.solarIndex === 6));
});

test('every local moon, belt object and TNO companion has a destination, including unnamed candidates', () => {
  const solar = catalog.filter((d) => d.system === 'Solar System');
  assert.deepEqual(
    solar.filter((d) => d.solarIndex !== undefined).map((d) => d.title),
    SOLAR_DATA.map((b) => b.name),
  );
  const expected = [...catalogEntries('main'), ...catalogEntries('kuiper')];
  assert.deepEqual(
    entries.belt.map((d) => d.title),
    expected.map((b) => b.name),
  );
  assert.equal(entries.moon.length, 1 + MOON_DATA.length + companionList().length);
  const moons = new Map(entries.moon.map((d) => [d.title, d]));
  assert.equal(moons.get('Moon').parentName, 'Earth');
  assert.equal(moons.get('Charon').parentName, 'Pluto');
  assert.equal(moons.get('Europa').parentName, 'Jupiter');
  assert.ok(entries.belt.some((d) => d.title === 'Europa' && d.category === 'Asteroid'));
  for (const { host, moon } of companionList()) {
    const title = moon.name === 'Companion' ? host + ' companion' : moon.name;
    const entry = moons.get(title);
    assert.equal(entry.parentName, host);
    if (moon.record?.status === 'probable') assert.match(entry.category, /Probable/);
  }
});

test('the tour includes even exoplanets without periods and flags disputed entries', () => {
  const planets = entries.planet.filter((d) => d.planet);
  assert.deepEqual(
    planets.map((d) => d.planet),
    HOSTS.flatMap((h) => h.planets),
  );
  assert.ok(planets.some((d) => d.planet.period === null));
  for (const d of planets) {
    assert.ok(d.host.planets.includes(d.planet));
    assert.equal(d.system, multipleFor(d.host.name)?.name ?? d.host.name);
    if (d.planet.controversial) assert.match(d.fact, /controversial/);
    if (d.planet.massType === 'Msini') assert.doesNotMatch(d.fact, /estimated mass/);
  }
});

test('stellar destinations merge host and sky aliases and resolve systems to individual stars', () => {
  const stars = entries.star;
  const hosts = new Set(stars.filter((d) => !d.multiple).map((d) => d.host));
  const sky = new Set(stars.map((d) => d.star));
  for (const host of HOSTS) assert.equal(hosts.has(host), !multipleFor(host.name), host.name);
  for (const star of STARS) assert.equal(sky.has(star), !multipleFor(star.name), star.name);
  const members = stars.filter((d) => d.component);
  assert.deepEqual(
    members.map((d) => d.component),
    MULTIPLES.flatMap((m) => m.stars),
  );
  for (const d of members) assert.equal(d.system, d.multiple.name);
  assert.equal(stars.filter((d) => d.system === 'Alpha Centauri').length, 3);
  assert.equal(stars.filter((d) => d.system === 'Kepler-16').length, 2);
  assert.equal(stars.filter((d) => d.title === 'TRAPPIST-1').length, 1);
  assert.equal(stars.find((d) => d.title === 'HD 136352').star.name, 'Nu2 Lupi');
  // Punctuation matters. GJ 34.1 (64 Piscium) and GJ 341 are different stars.
  assert.ok(stars.some((d) => d.title === '64 Piscium'));
  assert.ok(stars.some((d) => d.title === 'GJ 341'));
});
