import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTourCatalog } from '../src/engine/tourCatalog.ts';
import { TourQueue } from '../src/engine/tourQueue.ts';

const catalog = getTourCatalog();
const take = (queue, n) => Array.from({ length: n }, () => queue.next());
const fixed = () => 0.712;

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
  const storage = new Map();
  storage.setItem = storage.set;
  storage.getItem = storage.get;
  let queue = new TourQueue(catalog, storage, fixed);
  for (const n of [17, catalog.length - 17, 1, 200]) {
    assert.deepEqual(take(queue, n), take(uninterrupted, n));
    assert.equal(storage.size, 1);
    assert.ok([...storage.values()][0].length < 128);
    queue = new TourQueue(catalog, storage, () => 0.2);
  }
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
