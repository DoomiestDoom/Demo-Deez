import assert from 'node:assert/strict';
import test from 'node:test';
import { defaults } from '../src/types.ts';
import { decodeGalaxyState, encodeGalaxyState, tracerCount } from '../src/engine/galaxy.ts';
import {
  captureSnapshot,
  loadSnapshot,
  readSharedSnapshot,
  RewindBuffer,
  saveSnapshot,
  shareUrl,
} from '../src/engine/snapshots.ts';

const link = (state) => '#orbitona=j' + Buffer.from(JSON.stringify(state)).toString('base64url');

function scene() {
  return {
    preset: 'galaxy',
    settings: defaults,
    simTime: 1.5,
    mergers: 0,
    nextId: 3,
    nameCounter: 0,
    selectedBodyId: 1,
    position: { x: 0, y: 75, z: 95 },
    target: { x: 0, y: 0, z: 0 },
    bodies: [0, 1].map((galaxyIndex) => ({
      galaxyIndex,
      id: galaxyIndex + 1,
      name: 'Core ' + galaxyIndex,
      bodyClass: 'star',
      color: '#ffbbaa',
      mass: 400,
      radius: 1,
      age: 1.5,
      spinSpeed: 0,
      pos: { x: galaxyIndex ? 12 : -12, y: 0, z: 0 },
      vel: { x: 0, y: 0, z: galaxyIndex ? 5 : -5 },
    })),
  };
}

test('rewind, local saves and links preserve both galaxy cores and the full tracer state', async () => {
  const data = Float32Array.from({ length: tracerCount * 6 }, (_, i) => Math.sin(i));
  const live = { ...scene(), galaxyState: encodeGalaxyState(data), galaxyView: 'origins' };
  const history = new RewindBuffer();
  history.record(captureSnapshot(live));
  live.galaxyState = undefined;
  live.galaxyView = 'starlight';
  live.bodies.pop();
  const state = history.rewind();
  assert.equal(state.galaxyView, 'origins');
  assert.deepEqual(
    state.bodies.map((body) => body.galaxyIndex),
    [0, 1],
  );
  assert.deepEqual(decodeGalaxyState(state.galaxyState), data);

  const entries = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { setItem: entries.set.bind(entries), getItem: entries.get.bind(entries) },
  });
  const saved = saveSnapshot('First pass', state);
  assert.deepEqual(loadSnapshot(saved.id), state);
  globalThis.location = new URL('https://example.test/');
  assert.deepEqual(await readSharedSnapshot(await shareUrl(state)), state);
});

test('disk filters round-trip in compact links and starlight keeps the original format', async () => {
  globalThis.location = new URL('https://example.test/');
  const live = { ...scene(), galaxyState: encodeGalaxyState(new Float32Array(tracerCount * 6)) };
  const original = captureSnapshot(live);
  assert.ok(!('galaxyView' in original));
  assert.deepEqual(captureSnapshot({ ...live, galaxyView: 'starlight' }), original);
  assert.deepEqual(await readSharedSnapshot(link({ ...original, galaxyView: 'starlight' })), original);
  assert.deepEqual(await readSharedSnapshot(await shareUrl(original)), original);
  for (const galaxyView of ['a', 'b']) {
    const snapshot = captureSnapshot({ ...live, galaxyView });
    assert.equal(snapshot.galaxyView, galaxyView);
    assert.deepEqual(await readSharedSnapshot(await shareUrl(snapshot)), snapshot);
  }
  await assert.rejects(readSharedSnapshot(link({ ...original, galaxyView: 'c' })));
  await assert.rejects(readSharedSnapshot(link({ ...original, galaxyState: undefined, galaxyView: 'a' })));
});

test('disk tracers survive a merger or removal of both cores', async () => {
  const galaxyState = encodeGalaxyState(new Float32Array(tracerCount * 6));
  const live = scene();
  for (const bodies of [live.bodies.slice(1), []]) {
    const snapshot = captureSnapshot({ ...live, selectedBodyId: null, bodies, galaxyState });
    assert.deepEqual(await readSharedSnapshot(link(snapshot)), snapshot);
  }
});

test('old Galaxy Collision saves work without tracers or core markers', async () => {
  const state = captureSnapshot(scene());
  for (const body of state.bodies) delete body.galaxyIndex;
  const loaded = await readSharedSnapshot(link(state));
  assert.equal(loaded.galaxyState, undefined);
  assert.ok(loaded.bodies.every((body) => body.galaxyIndex === undefined));
});

test('links reject invalid disk data and duplicate or misplaced core markers', async () => {
  const state = captureSnapshot(scene());
  const [a, b] = state.bodies;
  const data = new Float32Array(tracerCount * 6);
  data[0] = NaN;
  for (const override of [
    { galaxyState: 'AAAA' },
    { galaxyState: Buffer.from(data.buffer).toString('base64') },
    { bodies: [a, { ...b, galaxyIndex: 0 }] },
    { bodies: [a, { ...b, galaxyIndex: 2 }] },
    { bodies: [a, { ...b, bodyClass: 'moon' }] },
    { preset: 'binary' },
  ])
    await assert.rejects(readSharedSnapshot(link({ ...state, ...override })));
});
