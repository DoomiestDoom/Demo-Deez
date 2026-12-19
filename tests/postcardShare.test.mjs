import assert from 'node:assert/strict';
import test from 'node:test';
import { formats, messageLimit } from '../src/engine/postcard.ts';
import { postcardUrl, readPostcard } from '../src/engine/postcardShare.ts';
import { discoveries, discoveryIds } from '../src/engine/tourCatalog.ts';

const card = { id: 'solar/Saturn', format: 'Portrait', message: 'Hello 🌙', seconds: 12.345678901234567, sky: 'Steady' };
const invalid = /This postcard link is incomplete or incompatible/;
const encoded = (text) => '#postcard=1.' + Buffer.from(text).toString('base64url');

test('all 22 flybys and three formats preserve the composition across daily shuffles', () => {
  const today = discoveries(new Date(2026, 11, 19));
  const tomorrow = discoveries(new Date(2026, 11, 20));
  assert.equal(discoveryIds.length, 22);
  for (const { id, fact } of today) {
    for (const format of Object.keys(formats)) {
      const original = { ...card, id, format, message: fact };
      const url = postcardUrl(original);
      assert.match(url, /^https:\/\/orbitona\.com\/#postcard=1\.[A-Za-z0-9_-]+$/);
      const copy = readPostcard(new URL(url).hash);
      assert.deepEqual(copy, original);
      assert.equal(tomorrow.find((d) => d.id === copy.id).fact, fact);
    }
  }
});

test('only the postcard fields are in the link, including an exact caption and elapsed seconds', () => {
  for (const message of ['', '   ', 'مرحبا 🌍\n日本語 # / & ? + % = <3', '🌠'.repeat(messageLimit / 2), '\0'.repeat(messageLimit)]) {
    for (const seconds of [0, Number.EPSILON, Math.PI, 86400.123456789]) {
      const original = { ...card, message, seconds };
      const url = postcardUrl({ ...original, snapshot: { private: true } });
      assert.equal(new URL(url).hash, encoded(JSON.stringify([card.id, card.format, message, seconds, card.sky])));
      assert.deepEqual(readPostcard(new URL(url).hash), original);
    }
  }
});

test('links carry the sender’s sky mode independently of the recipient’s preferences', () => {
  for (const sky of ['Steady', 'Rotating', 'Off']) {
    const original = { ...card, sky };
    assert.deepEqual(readPostcard(new URL(postcardUrl(original)).hash), original);
  }
});

test('unrelated fragments are left to their own routes', () => {
  for (const hash of ['', '#orbitona=jabc', '#orbita=g123', '#else#postcard=1.x', '#postcards=']) {
    assert.equal(readPostcard(hash), null);
  }
});

test('bad fields are rejected both before sharing and in incoming links', () => {
  for (const changes of [
    { id: 'solar/Venus' }, { id: '__proto__' }, { id: ['solar/Saturn'] },
    { format: 'Wide' }, { format: 'constructor' }, { format: ['Square'] },
    { message: null }, { message: 12 }, { message: 'x'.repeat(messageLimit + 1) },
    { seconds: -1 }, { seconds: '1' }, { seconds: null }, { seconds: NaN },
    { seconds: Infinity }, { seconds: Number.MAX_VALUE },
    { sky: undefined }, { sky: 'off' }, { sky: ['Off'] }, { sky: 'Unknown' },
  ]) {
    const bad = { ...card, ...changes };
    assert.throws(() => postcardUrl(bad), invalid);
    const fields = [bad.id, bad.format, bad.message, bad.seconds, bad.sky];
    assert.throws(() => readPostcard(encoded(JSON.stringify(fields))), invalid);
  }
});

test('malformed, unsupported and oversized postcard links give one readable error', () => {
  const hash = new URL(postcardUrl(card)).hash;
  for (const bad of [
    '#postcard=', '#postcard=1.', '#postcard=1.%20', hash.replace('=1.', '=2.'),
    hash.slice(0, -1), hash + ' ', hash + '=', '#postcard=1.' + 'A'.repeat(4096),
    encoded('['), encoded(Buffer.from([255])), encoded('{}'), encoded('null'), encoded('[]'),
    encoded(JSON.stringify([card.id, card.format, card.message, 1])),
    encoded(JSON.stringify([card.id, card.format, card.message, 1, card.sky, {}])),
  ]) {
    assert.throws(() => readPostcard(bad), invalid);
  }
});
