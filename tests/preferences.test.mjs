import assert from 'node:assert/strict';
import test from 'node:test';
import { readPreference, writePreference } from '../src/engine/preferences.ts';

test('existing preferences survive the rename and can be changed without touching the old keys', () => {
  const data = new Map();
  const store = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  for (const [name, initial, changed] of [
    ['hdr', 'off', 'on'],
    ['skyMode', 'Rotating', 'Steady'],
    ['screensaver', '{"delay":15,"details":false}', '{"delay":0,"details":true}'],
  ]) {
    data.set('orbita.' + name, initial);
    assert.equal(readPreference(name, store), initial);
    writePreference(name, changed, store);
    assert.equal(readPreference(name, store), changed);
    assert.equal(data.get('orbitona.' + name), changed);
    assert.equal(data.get('orbita.' + name), initial);
  }
});

test('blocked storage leaves preferences optional', () => {
  const deny = () => {
    throw new Error('Storage blocked');
  };
  const blocked = { getItem: deny, setItem: deny };
  assert.equal(readPreference('hdr', blocked), null);
  assert.doesNotThrow(() => writePreference('hdr', 'off', blocked));
});
