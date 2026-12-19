import assert from 'node:assert/strict';
import test from 'node:test';
import { formats, messageLimit, postcardName, wrapMessage } from '../src/engine/postcard.ts';
import { discoveries, destinationLabel } from '../src/engine/tourCatalog.ts';

test('every discovery fits the editor and has a distinct filename in each format', () => {
  const names = new Set();
  for (const subject of discoveries(new Date(2026, 11, 19))) {
    assert.ok(subject.fact.length <= messageLimit, subject.title);
    for (const format of Object.keys(formats)) {
      const name = postcardName(subject.title, format);
      assert.match(name, /^orbitona-[a-z0-9-]+-(portrait|square|landscape)\.png$/);
      assert.ok(!names.has(name), name);
      names.add(name);
    }
  }
  assert.equal(names.size, 22 * 3);
});

test('the same location and illustration labels accompany the flyby and its postcard', () => {
  const [saturn, trappist, ganymede] = discoveries(new Date(2026, 11, 19));
  assert.equal(destinationLabel(saturn), 'Gas giant  ·  Solar System');
  assert.equal(destinationLabel(trappist), 'Exoplanet  ·  40.5 light-years  ·  Artist’s impression');
  assert.equal(destinationLabel(ganymede), 'Moon  ·  Solar System  ·  Artist’s impression');
});

test('postcards wrap words without clipping unspaced scripts or splitting emoji', () => {
  const length = (s) => Array.from(s).length;
  assert.deepEqual(wrapMessage('  \n ', 10, length), []);
  assert.deepEqual(wrapMessage('  Wish  you\nwere here ', 8, length), ['Wish you', 'were', 'here']);
  assert.deepEqual(wrapMessage('Postcard from Pluto', 14, length), ['Postcard', 'from Pluto']);
  assert.deepEqual(wrapMessage('月からの手紙', 3, length), ['月から', 'の手紙']);
  assert.deepEqual(wrapMessage('🌙👩‍🚀🌠', 3, length), ['🌙', '👩‍🚀', '🌠']);
  const wide = 'W'.repeat(messageLimit);
  const lines = wrapMessage(wide, 20, length);
  assert.ok(lines.every((line) => line.length <= 20));
  assert.equal(lines.join(''), wide);
});
