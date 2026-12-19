import assert from 'node:assert/strict';
import test from 'node:test';
import { sharePostcard } from '../src/engine/postcardShare.ts';
import { creditPng } from '../src/engine/postcardPng.ts';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);
const file = new File([creditPng(png, 'Saturn', 'Hello 🌙')], 'orbitona-saturn-square.png', { type: 'image/png' });

test('sharing hands off exactly the credited download on the original button activation', async () => {
  const calls = [];
  const result = sharePostcard(file, {
    canShare(data) {
      calls.push(data);
      return true;
    },
    async share(data) {
      calls.push(data);
    },
  });
  // No asynchronous work before the browser receives its share request.
  assert.equal(calls.length, 2);
  assert.equal(calls[1], calls[0]);
  assert.deepEqual(Object.keys(calls[1]), ['files']);
  assert.equal(calls[1].files.length, 1);
  assert.equal(calls[1].files[0], file);
  assert.equal(await result, 'opened');
});

test('missing, text-only and blocked file sharing leave the local fallback available', async () => {
  let calls = 0;
  const share = () => calls++;
  for (const api of [{}, { share }, { share, canShare: () => false }]) {
    assert.equal(await sharePostcard(file, api), 'unsupported');
  }
  assert.equal(await sharePostcard(file, { share, canShare() { throw new Error(); } }), 'failed');
  assert.equal(calls, 0);
});

test('closing the chooser is distinct from a denied or failed share', async () => {
  const reject = (name) => sharePostcard(file, {
    canShare: () => true,
    async share() { throw new DOMException('', name); },
  });
  assert.equal(await reject('AbortError'), 'cancelled');
  assert.equal(await reject('NotAllowedError'), 'failed');
  assert.equal(await reject('DataError'), 'failed');
});
