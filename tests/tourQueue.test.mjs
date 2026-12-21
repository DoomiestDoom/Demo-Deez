import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discoveryIds, getTourCatalog } from '../src/engine/tourCatalog.ts';
import { tourCollection, tourCollections, tourLabels, TourQueues } from '../src/engine/tourCollections.ts';
import { TourQueue } from '../src/engine/tourQueue.ts';

const catalog = getTourCatalog();
const take = (queue, n) => Array.from({ length: n }, () => queue.next());
const fixed = () => 0.712;
function memoryStore() {
  const storage = new Map();
  storage.setItem = storage.set;
  storage.getItem = storage.get;
  return storage;
}

test('each screensaver option shuffles exactly its own destinations', () => {
  const favorites = new Set(['solar/Earth', 'moon/Titan', 'planet/Kepler-16 b', 'moon/Europa', 'belt/Europa']);
  assert.equal(tourCollection('favorites', new Set(['belt/Europa'])), 'favorites');
  const groups = tourCollections(favorites);
  assert.equal(groups.all, catalog);
  assert.deepEqual(new Set(groups.discoveries.map((d) => d.id)), new Set(discoveryIds));
  assert.deepEqual(new Set(groups.favorites.map((d) => d.id)), favorites);
  assert.deepEqual(groups.solar, catalog.filter((d) => d.system === 'Solar System'));
  assert.deepEqual(groups.major.map((d) => d.solarIndex), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(groups.moons, catalog.filter((d) => d.kind === 'moon'));
  assert.deepEqual(groups.belts, catalog.filter((d) => d.belt));
  assert.deepEqual(groups.stars, catalog.filter((d) => d.kind === 'star'));
  assert.deepEqual(groups.exoplanets, catalog.filter((d) => d.kind === 'planet' && d.host));
  const queues = new TourQueues(null);
  for (const id of Object.keys(tourLabels)) {
    const queue = queues.get(id, favorites);
    const stops = take(queue, groups[id].length);
    assert.deepEqual(new Set(stops.map(({ index }) => queue.subjects[index])), new Set(groups[id]), id);
    assert.notEqual(stops.at(-1).index, queue.next().index);
  }
});

test('switching collections preserves history and resumes the original full catalog checkpoint', () => {
  const storage = memoryStore();
  const original = new TourQueue(catalog, storage, fixed);
  take(original, 5);
  const checkpoint = storage.get('orbitona.tour.v1');
  const queues = new TourQueues(storage);
  const favorites = new Set();
  const moons = queues.get('moons', favorites);
  const [first, second] = take(moons, 2);
  queues.get('stars', favorites).next();
  assert.equal(storage.get('orbitona.tour.v1'), checkpoint);
  assert.deepEqual(queues.get('moons', favorites).previous(), first);
  assert.deepEqual(moons.next(), second);
  const restored = new TourQueues(storage);
  assert.deepEqual(restored.get('moons', favorites).next(), moons.next());
  assert.deepEqual(restored.get('all', favorites).next(), original.next());
});

test('favorite shuffles survive reordering, update with the hearts and work with one or no favorites', () => {
  const queues = new TourQueues(null);
  const favorites = new Set(['moon/Titan', 'solar/Earth']);
  const pair = queues.get('favorites', favorites);
  const first = pair.next();
  assert.equal(queues.get('favorites', new Set([...favorites].reverse())), pair);
  assert.notEqual(pair.next().index, first.index);
  favorites.delete('solar/Earth');
  const single = queues.get('favorites', favorites);
  assert.deepEqual(single.subjects.map((d) => d.title), ['Titan']);
  const [a, b] = take(single, 2);
  assert.equal(a.index, b.index);
  assert.notEqual(a.path, b.path);
  assert.deepEqual(single.previous(), a);
  favorites.clear();
  for (const id of ['favorites', 'removed', '__proto__', null, 42]) assert.equal(tourCollection(id, favorites), 'all');
  assert.equal(tourCollection('favorites', new Set(['obsolete'])), 'all');
  assert.equal(queues.get('favorites', favorites).subjects, catalog);
});

test('every stop appears once per shuffle, with varied shots and no back-to-back systems', () => {
  const queue = new TourQueue(catalog, null, fixed);
  let previous;
  let streak = 0;
  let recent = new Set();
  for (let cycle = 0; cycle < 3; cycle++) {
    const deck = take(queue, catalog.length);
    const indices = deck.map((stop) => stop.index);
    assert.equal(new Set(indices).size, catalog.length);
    assert.equal(new Set(deck.map((stop) => stop.seed)).size, catalog.length);
    assert.deepEqual(new Set(deck.map((stop) => stop.path)), new Set([0, 1, 2, 3, 4]));
    assert.ok(indices.slice(0, 64).every((i) => !recent.has(i)));
    recent = new Set(indices.slice(-64));
    for (const stop of deck) {
      const subject = catalog[stop.index];
      const last = previous && catalog[previous.index];
      assert.notEqual(subject.system, last?.system);
      assert.notEqual(stop.path, previous?.path);
      assert.equal(stop.seed, stop.seed >>> 0);
      streak = subject.kind === last?.kind ? streak + 1 : 1;
      assert.ok(streak <= 4);
      previous = stop;
    }
  }
});

test('the opening shot is randomized among highlights', () => {
  const first = new Set();
  for (const value of [0, 0.15, 0.51, 0.87, 0.999]) {
    const { index } = new TourQueue(catalog, null, () => value).next();
    assert.ok(catalog[index].featured);
    first.add(index);
  }
  assert.ok(first.size > 1);
});

test('a small checkpoint restores the exact sequence, including at the shuffle boundary', () => {
  const uninterrupted = new TourQueue(catalog, null, fixed);
  const storage = memoryStore();
  let queue = new TourQueue(catalog, storage, fixed);
  for (const n of [17, catalog.length - 17, 1, 200]) {
    assert.deepEqual(take(queue, n), take(uninterrupted, n));
    assert.equal(storage.size, 1);
    assert.ok([...storage.values()][0].length < 128);
    queue = new TourQueue(catalog, storage, () => 0.2);
  }
});

test('the renamed app resumes the old tour once, then advances on the new key', () => {
  const sample = catalog.slice(0, 12);
  const storage = memoryStore();
  const uninterrupted = new TourQueue(sample, storage, fixed);
  take(uninterrupted, 3);
  const checkpoint = storage.get('orbitona.tour.v1');
  storage.set('orbita.tour.v1', checkpoint);
  storage.delete('orbitona.tour.v1');
  const resumed = new TourQueue(sample, storage, () => 0.1);
  const expected = new TourQueue(sample, null, fixed);
  take(expected, 3);
  assert.deepEqual(resumed.next(), expected.next());
  assert.equal(storage.get('orbita.tour.v1'), checkpoint);
  assert.equal(JSON.parse(storage.get('orbitona.tour.v1')).cursor, 4);
  assert.deepEqual(new TourQueue(sample, storage).next(), expected.next());
});

test('back and forward replay exact shots without consuming or rewinding saved progress', () => {
  const sample = catalog.slice(0, 12);
  const storage = memoryStore();
  const queue = new TourQueue(sample, storage, fixed);
  const [first, second, third, fourth] = take(new TourQueue(sample, null, fixed), 4);
  assert.equal(queue.previous(), undefined);
  assert.deepEqual(queue.next(), first);
  assert.equal(queue.previous(), undefined);
  assert.deepEqual(take(queue, 2), [second, third]);
  const checkpoint = [...storage.values()];
  assert.deepEqual(queue.previous(), second);
  assert.deepEqual(queue.previous(), first);
  assert.equal(queue.previous(), undefined);
  assert.deepEqual(queue.next(), second);
  assert.deepEqual([...storage.values()], checkpoint);
  const resumed = new TourQueue(sample, storage);
  assert.deepEqual(resumed.next(), fourth);
  assert.deepEqual(resumed.previous(), third);
  assert.deepEqual(resumed.previous(), second);
  assert.deepEqual(resumed.previous(), first);
  assert.deepEqual(take(queue, 2), [third, fourth]);
});

test('history crosses shuffle boundaries and replays the new shuffle exactly after reload', () => {
  const sample = catalog.slice(0, 12);
  const storage = memoryStore();
  const queue = new TourQueue(sample, storage, fixed);
  const deck = take(queue, sample.length);
  const next = take(queue, 4);
  for (const stop of [...deck, ...next].reverse().slice(1)) assert.deepEqual(queue.previous(), stop);
  assert.equal(queue.previous(), undefined);
  assert.deepEqual(take(queue, deck.length - 1 + next.length), [...deck.slice(1), ...next]);
  const resumed = new TourQueue(sample, storage);
  assert.deepEqual(resumed.next(), queue.next());
  for (const stop of next.toReversed()) assert.deepEqual(resumed.previous(), stop);
  assert.deepEqual(take(resumed, next.length - 1), next.slice(1));
});

test('blocked, broken or stale storage cannot skip destinations', () => {
  const denied = () => {
    throw new Error('Access denied');
  };
  const sample = catalog.slice(0, 12);
  const expected = take(new TourQueue(sample, null, fixed), sample.length);
  let raw = '{';
  const store = {
    getItem: () => raw,
    setItem: (_, value) => {
      raw = value;
    },
  };
  assert.deepEqual(take(new TourQueue(sample, store, fixed), sample.length), expected);
  raw = JSON.stringify({ ...JSON.parse(raw), start: -1 });
  assert.deepEqual(take(new TourQueue(sample, store, fixed), sample.length), expected);
  new TourQueue(sample.toReversed(), store, fixed).next();
  assert.deepEqual(take(new TourQueue(sample, store, fixed), sample.length), expected);
  const blocked = new TourQueue(sample, { getItem: denied, setItem: denied }, fixed);
  assert.deepEqual(take(blocked, sample.length), expected);
});
