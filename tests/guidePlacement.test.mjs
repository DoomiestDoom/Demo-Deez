import assert from 'node:assert/strict';
import test from 'node:test';
import { placeGuide } from '../src/engine/guidePlacement.ts';

const desktop = { left: 16, top: 16, right: 1264, bottom: 784 };
const card = { width: 340, height: 216 };

test('the guide points inward from either side toolbar and centers on its button', () => {
  const left = placeGuide({ left: 18, right: 66, top: 300, bottom: 348 }, card, desktop);
  assert.deepEqual(left, { side: 'right', left: 82, top: 216, maxHeight: 768 });
  const right = placeGuide({ left: 1214, right: 1262, top: 300, bottom: 348 }, card, desktop);
  assert.deepEqual(right, { side: 'left', left: 858, top: 216, maxHeight: 768 });
});

test('header and footer targets keep their 16px gap when clamped to the safe area', () => {
  const header = placeGuide({ left: 1184, right: 1232, top: 14, bottom: 62 }, card, desktop);
  assert.equal(header.side, 'bottom');
  assert.equal(header.top, 78);
  assert.equal(header.left + card.width, desktop.right);
  const footer = placeGuide({ left: 42, right: 222, top: 734, bottom: 782 }, card, desktop);
  assert.equal(footer.side, 'top');
  assert.equal(footer.top + card.height, 718);
  assert.equal(footer.left, desktop.left);
});

test('on a 320px phone a full-width card fits above the relocated tool strip', () => {
  const bounds = { left: 12, top: 36, right: 308, bottom: 602 };
  const target = { left: 18, top: 496, right: 62, bottom: 540 };
  assert.deepEqual(placeGuide(target, { width: 296, height: 224 }, bounds), {
    left: 12,
    top: 256,
    side: 'top',
    maxHeight: 444,
  });
});

test('short landscape views use horizontal space before clipping long instructions', () => {
  const bounds = { left: 44, top: 12, right: 800, bottom: 366 };
  const target = { left: 662, top: 10, right: 704, bottom: 52 };
  const result = placeGuide(target, { ...card, height: 310 }, bounds);
  assert.deepEqual(result, { left: 306, top: 12, side: 'left', maxHeight: 354 });
});

test('when no side fits, the taller vertical space becomes a scrollable card', () => {
  const bounds = { left: 16, top: 14, right: 552, bottom: 300 };
  const target = { left: 260, top: 100, right: 308, bottom: 148 };
  assert.deepEqual(placeGuide(target, card, bounds), {
    left: 114,
    top: 164,
    side: 'bottom',
    maxHeight: 136,
  });
});
