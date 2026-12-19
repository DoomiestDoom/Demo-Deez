import assert from 'node:assert/strict';
import test from 'node:test';
import { crc32 } from 'node:zlib';
import { creditPng } from '../src/engine/postcardPng.ts';

// A 1×1 grayscale PNG with an alpha channel.
const original = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

test('postcards preserve PNG image bytes and carry valid UTF-8 metadata before IEND', () => {
  const title = 'α Centauri · 🌌';
  const description = 'A world’s sky\n二つの太陽';
  const input = Buffer.from(original);
  const result = Buffer.from(creditPng(input, title, description));
  assert.deepEqual(input, original);
  assert.deepEqual(result.subarray(0, original.length - 12), original.subarray(0, -12));
  assert.deepEqual(result.subarray(-12), original.subarray(-12));

  const types = [];
  const metadata = {};
  let offset = 8;
  while (offset < result.length) {
    const size = result.readUInt32BE(offset);
    const type = result.toString('ascii', offset + 4, offset + 8);
    types.push(type);
    const end = offset + 8 + size;
    assert.equal(result.readUInt32BE(end), crc32(result.subarray(offset + 4, end)), type);
    if (type === 'iTXt') {
      const data = result.subarray(offset + 8, end);
      const stop = data.indexOf(0);
      assert.deepEqual(data.subarray(stop, stop + 5), Buffer.alloc(5));
      metadata[data.toString('ascii', 0, stop)] = data.toString('utf8', stop + 5);
    }
    offset = end + 4;
  }
  assert.equal(offset, result.length);
  assert.deepEqual(types, ['IHDR', 'IDAT', 'iTXt', 'iTXt', 'iTXt', 'IEND']);
  assert.equal(metadata.Title, title);
  assert.equal(metadata.Description, description);
  assert.ok(metadata.Attribution.includes('Solar System Scope'));
  assert.ok(metadata.Attribution.includes('https://creativecommons.org/licenses/by/4.0/'));
  assert.ok(metadata.Attribution.includes('https://svs.gsfc.nasa.gov/4851/'));
});

test('an incomplete or non-PNG browser export cannot produce a postcard', () => {
  assert.throws(() => creditPng(original.subarray(0, -1), '', ''), /PNG/);
  assert.throws(() => creditPng(original.subarray(1), '', ''), /PNG/);
});
