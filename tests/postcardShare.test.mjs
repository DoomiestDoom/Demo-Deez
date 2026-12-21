import assert from 'node:assert/strict';
import test from 'node:test';
import { formats, messageLimit } from '../src/engine/postcard.ts';
import { postcardPath, postcardUrl, readPostcard } from '../src/engine/postcardShare.ts';
import { discoveryIds, getTourCatalog } from '../src/engine/tourCatalog.ts';

const card = { id: 'solar/Saturn', format: 'Portrait', message: 'Hello 🌙', seconds: 12.345678901234567, sky: 'Steady' };
const invalid = /This postcard link is incomplete or incompatible/;
const legacy = (text) => '#postcard=1.' + Buffer.from(text).toString('base64url');
const compact = (bytes) => '#c1' + Buffer.from(bytes).toString('base64url');
const catalog = getTourCatalog();
const featured = catalog.filter((d) => d.featured);

test('the original 22 destinations keep distinct, stable paths and fragment-free default cards', () => {
  const slugs = [
    'saturn', 'trappist-1-e', 'ganymede', 'sirius-a', 'mars', 'kepler-47-d', 'pluto', '51-peg-b',
    'neptune', 'alpha-centauri-b', 'moon', 'hr-8799-e', 'jupiter', 'kepler-16-a', 'charon',
    'proxima-cen-b', 'uranus', 'toi-1338-b', 'titan', 'proxima-centauri', 'earth', 'kepler-16-b',
  ];
  const paths = discoveryIds.map(postcardPath);
  assert.equal(new Set(paths).size, 22);
  assert.deepEqual(paths, slugs.map((slug) => '/p/' + slug + '/'));
  for (const { id, fact } of featured) {
    const original = { ...card, id, message: fact, seconds: 0 };
    const path = postcardPath(id);
    assert.equal(postcardUrl(original), 'https://orbitona.com' + path);
    assert.deepEqual(readPostcard('', path), original);
    assert.deepEqual(readPostcard('', path.slice(0, -1)), original);
    assert.deepEqual(readPostcard('', path + 'index.html'), original);
  }
});

test('every other catalog destination shares its exact ID and frame without a static page', () => {
  for (const { id, fact } of catalog) {
    if (discoveryIds.includes(id)) continue;
    const original = { ...card, id, message: fact, format: 'Landscape', sky: 'Rotating' };
    const url = new URL(postcardUrl(original));
    assert.match(url.href, /^https:\/\/orbitona\.com\/#postcard=1\.[\w-]+$/);
    assert.deepEqual(readPostcard(url.hash, url.pathname), original);
  }
});

test('fragment links preserve blank and maximum length captions on same-named objects', () => {
  for (const id of ['moon/Europa', 'belt/Europa']) {
    for (const message of ['', '🌠'.repeat(messageLimit / 2), '\0'.repeat(messageLimit)]) {
      const original = { ...card, id, message };
      const url = new URL(postcardUrl({ ...original, snapshot: { private: true } }));
      assert.equal(url.href, postcardUrl(original));
      assert.deepEqual(readPostcard(url.hash, '/Orbitona.html'), original);
    }
  }
});

test('a custom caption that matches a newer catalog fact remains a valid link', () => {
  const { id, fact } = featured.find((d) => d.id === 'planet/TRAPPIST-1 e');
  const hash = compact([32, ...Buffer.from(JSON.stringify(fact))]);
  const path = '/p/trappist-1-e/';
  const original = { ...card, id, message: fact, seconds: 0 };
  assert.deepEqual(readPostcard(hash, path), original);
  assert.deepEqual(readPostcard(hash, path + 'index.html'), original);
});

test('shape, exact time and sky fit in a short fragment on each static page', () => {
  for (const { id, fact } of featured) {
    for (const format of Object.keys(formats)) {
      for (const sky of ['Steady', 'Rotating', 'Off']) {
        const original = { ...card, id, format, sky, message: fact };
        const url = new URL(postcardUrl(original));
        assert.match(url.hash, /^#c1[A-Za-z0-9_-]{12}$/);
        assert.deepEqual(readPostcard(url.hash, url.pathname), original);
        const next = featured.find((d) => d.id !== id);
        assert.deepEqual(readPostcard(url.hash, postcardPath(next.id)), {
          ...original, id: next.id, message: next.fact,
        });
      }
    }
  }
});

test('blank and custom captions stay in the Markdown-safe fragment and no simulation data travels', () => {
  const captions = ['', '   ', 'مرحبا 🌍\n日本語 # / & ? + % = <3 [x](y)', '🌠'.repeat(messageLimit / 2),
    '\0'.repeat(messageLimit), '\ud800'.repeat(messageLimit)];
  for (const message of captions) {
    for (const seconds of [0, Number.EPSILON, Math.PI, 86400.123456789]) {
      const original = { ...card, message, seconds };
      const url = new URL(postcardUrl({ ...original, snapshot: { private: true } }));
      assert.match(url.href, /^https:\/\/orbitona\.com\/p\/saturn\/#c1[A-Za-z0-9_-]+$/);
      assert.equal(url.href, postcardUrl(original));
      assert.deepEqual(readPostcard(url.hash, url.pathname), original);
    }
  }
});

test('previously shared #postcard=1 links still open, including from standalone files', () => {
  const hash = '#postcard=1.WyJzb2xhci9TYXR1cm4iLCJQb3J0cmFpdCIsIkhlbGxvIPCfjJkiLDEyLjM0NTY3ODkwMTIzNDU2NywiU3RlYWR5Il0';
  assert.deepEqual(readPostcard(hash), card);
  assert.deepEqual(readPostcard(hash, '/'), card);
  assert.deepEqual(readPostcard(hash, '/Orbitona.html'), card);
});

test('unrelated pages and fragments are left to their own routes', () => {
  for (const hash of ['', '#orbitona=jabc', '#orbita=g123', '#else#postcard=1.x', '#postcards=']) {
    assert.equal(readPostcard(hash), null);
    assert.equal(readPostcard(hash, '/'), null);
    assert.equal(readPostcard(hash, '/other/p/saturn/'), null);
  }
});

test('unknown destinations and malformed, unsupported or oversized compact fragments are rejected', () => {
  const hash = new URL(postcardUrl(card)).hash;
  assert.throws(() => postcardPath('solar/Venus'), invalid);
  for (const path of ['/p/', '/p/venus/', '/p/Saturn/', '/p/saturn/a/', '/p/saturn//', '/p/%73aturn/']) {
    assert.throws(() => readPostcard('', path), invalid);
    assert.throws(() => readPostcard(hash, path), invalid);
  }
  const time = (value) => {
    const bytes = Buffer.alloc(9);
    bytes[0] = 16;
    bytes.writeDoubleBE(value, 1);
    return compact(bytes);
  };
  const caption = (value) => compact([32, ...Buffer.from(JSON.stringify(value))]);
  for (const bad of [
    '#c1', '#c2xyz', '#c1%%%', '#postcard=1.', hash.slice(0, -1), hash + ' ', hash + '=',
    '#c1' + 'A'.repeat(4096), compact([0]), compact([1, 2]), compact([3]), compact([12]),
    compact([64]), compact([16, 1]), compact([32, 255]), time(NaN), time(-1), time(Infinity),
    time(Number.MAX_VALUE), caption(null), caption(123), caption('x'.repeat(messageLimit + 1)),
  ]) {
    assert.throws(() => readPostcard(bad, '/p/saturn/'), invalid);
  }
});

test('bad fields are rejected both before sharing and in legacy links', () => {
  for (const changes of [
    { id: 'solar/Unknown' }, { id: '__proto__' }, { id: ['solar/Saturn'] },
    { format: 'Wide' }, { format: 'constructor' }, { format: ['Square'] },
    { message: null }, { message: 12 }, { message: 'x'.repeat(messageLimit + 1) },
    { seconds: -1 }, { seconds: '1' }, { seconds: null }, { seconds: NaN },
    { seconds: Infinity }, { seconds: Number.MAX_VALUE },
    { sky: undefined }, { sky: 'off' }, { sky: ['Off'] }, { sky: 'Unknown' },
  ]) {
    const bad = { ...card, ...changes };
    assert.throws(() => postcardUrl(bad), invalid);
    const fields = [bad.id, bad.format, bad.message, bad.seconds, bad.sky];
    assert.throws(() => readPostcard(legacy(JSON.stringify(fields))), invalid);
  }
});

test('malformed, unsupported and oversized legacy links give one readable error', () => {
  const hash = legacy(JSON.stringify([card.id, card.format, card.message, card.seconds, card.sky]));
  for (const bad of [
    '#postcard=', '#postcard=1.', '#postcard=1.%20', hash.replace('=1.', '=2.'),
    hash.slice(0, -1), hash + ' ', hash + '=', '#postcard=1.' + 'A'.repeat(4096),
    legacy('['), legacy(Buffer.from([255])), legacy('{}'), legacy('null'), legacy('[]'),
    legacy(JSON.stringify([card.id, card.format, card.message, 1])),
    legacy(JSON.stringify([card.id, card.format, card.message, 1, card.sky, {}])),
  ]) {
    assert.throws(() => readPostcard(bad), invalid);
  }
});
