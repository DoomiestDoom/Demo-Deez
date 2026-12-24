import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { PlanetCalendar, REAL_TIME } from '../src/engine/calendar.ts';
import { populate } from '../src/engine/presets.ts';
import { BASE_G, DAYS_PER_UNIT } from '../src/engine/solar.ts';
import { alignSolarFrame } from '../src/engine/solarCenter.ts';
import { solarFrame, solarSpin } from '../src/engine/solarRotation.ts';
import { defaults } from '../src/types.ts';
import {
  captureSnapshot,
  deleteSnapshot,
  listSaves,
  loadSnapshot,
  readSharedSnapshot,
  RewindBuffer,
  saveSnapshot,
  shareUrl,
  viewUrl,
} from '../src/engine/snapshots.ts';

function scene() {
  return {
    preset: 'challenge',
    simTime: 4.25,
    mergers: 3,
    nextId: 9,
    nameCounter: 5,
    selectedBodyId: 2,
    position: { x: 4, y: 5, z: -10 },
    target: { x: 0, y: 0, z: 0 },
    bodies: [
      {
        id: 2,
        name: 'Étoile 🪐',
        mass: 1.234,
        radius: 0.58,
        color: '#dD83af',
        bodyClass: 'giant',
        age: 0.2,
        spinSpeed: -1,
        coreMesh: { rotation: { y: 0.54 } },
        pos: { x: -0.07, y: 0, z: 18 },
        vel: { x: Math.PI, y: 12, z: -4 },
        paletteIdx: 0,
        hasRings: false,
      },
    ],
    settings: {
      tool: 'focus',
      bodyClass: 'moon',
      gravityG: 0,
      timeScale: 0.25,
      paused: true,
      collisionMode: 'merge',
      showTrails: true,
      showGrid: false,
      showVectors: false,
      showLabels: true,
      reverse: false,
      showOrbits: true,
      trailLength: 140,
      soundEnabled: false,
      soundPatch: 'harp',
      customMass: 4,
      customRadius: null,
      customName: '二',
    },
  };
}

test('captured vectors, materials and settings are independent of the running scene', () => {
  const live = scene();
  const snapshot = captureSnapshot(live);
  live.bodies[0].pos.x = 999;
  live.bodies[0].coreMesh.rotation.y = 0;
  live.settings.gravityG = 1;
  live.target.x = -1;
  assert.deepEqual(snapshot, captureSnapshot(scene()));
});

test('rewind has a fixed bound, truncates the abandoned future and can be cleared', () => {
  const buffer = new RewindBuffer();
  for (let simTime = 0; simTime < 100; simTime++) {
    buffer.record(captureSnapshot({ ...scene(), simTime }));
  }
  assert.equal(buffer.length, 60);
  assert.equal(buffer.rewind(3).simTime, 97);
  buffer.record(captureSnapshot(scene()));
  assert.equal(buffer.rewind().simTime, 4.25);
  assert.equal(buffer.rewind().simTime, 96);
  assert.equal(buffer.rewind(1000).simTime, 40);
  assert.equal(buffer.rewind(), null);
  buffer.record(captureSnapshot(scene()));
  buffer.clear();
  assert.equal(buffer.length, 0);
});

test('browsing checkpoints leaves the scene history intact and restores the selected occurrence', () => {
  const buffer = new RewindBuffer();
  const state = captureSnapshot(scene());
  buffer.record(state);
  buffer.record(state, 'launch');
  buffer.record(state, 'comet shower');
  const choices = buffer.checkpoints;
  assert.deepEqual(choices.map((c) => c.action), [undefined, 'launch', 'comet shower']);
  assert.equal(buffer.length, 3);
  buffer.record(captureSnapshot({ ...scene(), simTime: 9 }));
  assert.equal(choices.length, 3);
  assert.equal(buffer.rewindTo(choices[1]), state);
  assert.deepEqual(buffer.checkpoints, [choices[0]]);
  assert.equal(buffer.rewindTo(choices[2]), null);
  assert.equal(buffer.rewindTo(choices[1]), null);
  assert.equal(buffer.rewind(), state);
  assert.deepEqual(state, captureSnapshot(scene()));
});

test('expired or cleared checkpoints cannot overwrite a different scene', () => {
  const buffer = new RewindBuffer();
  const original = captureSnapshot(scene());
  buffer.record(original, 'reset');
  const [first] = buffer.checkpoints;
  for (let simTime = 0; simTime < 60; simTime++) buffer.record(captureSnapshot({ ...scene(), simTime }));
  const saved = buffer.checkpoints;
  assert.equal(buffer.rewindTo(first), null);
  assert.equal(buffer.length, 60);
  assert.equal(buffer.rewindTo(saved[20]).simTime, 20);
  assert.equal(buffer.length, 20);
  buffer.clear();
  buffer.record(original, 'reset');
  assert.equal(buffer.rewindTo(first), null);
  assert.equal(buffer.rewindTo(saved[0]), null);
  assert.equal(buffer.rewind(), original);
});

function memoryStore() {
  const storage = {
    'orbita:save:bad': '{',
    'orbitona:save:bad': '{',
    setItem(key, value) {
      this[key] = value;
    },
    getItem(key) {
      return this[key] ?? null;
    },
    removeItem(key) {
      delete this[key];
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  return storage;
}

test('independent saves survive a damaged entry and delete individually', () => {
  const storage = memoryStore();
  const state = captureSnapshot(scene());
  assert.throws(() => saveSnapshot('  ', state));
  const first = saveSnapshot('  Binary  ', state);
  const second = saveSnapshot('Binary', { ...state, simTime: 12 });
  assert.equal(first.name, 'Binary');
  assert.equal(listSaves().length, 2);
  assert.deepEqual(loadSnapshot(first.id), state);
  deleteSnapshot(first.id);
  assert.throws(() => loadSnapshot(first.id));
  assert.deepEqual(listSaves(), [second]);
  storage.setItem = () => {
    throw new Error('Quota exceeded');
  };
  assert.throws(() => saveSnapshot('Test', state), /storage/);
});

test('existing saves remain readable in place alongside new saves, without duplicate entries', () => {
  const storage = memoryStore();
  const state = captureSnapshot(scene());
  const record = JSON.stringify({ name: 'Old save', savedAt: 1, snapshot: state });
  storage.setItem('orbita:save:one', record);
  storage.setItem('other:save:one', record);
  const saved = saveSnapshot('New save', state);
  assert.ok(storage.getItem('orbitona:save:' + saved.id));
  assert.equal(storage.getItem('orbita:save:' + saved.id), null);
  assert.equal(storage.getItem('orbitona:save:one'), null);
  assert.deepEqual(
    listSaves().map((s) => s.id),
    [saved.id, 'one'],
  );
  assert.deepEqual(loadSnapshot('one'), state);
  deleteSnapshot('one');
  assert.equal(storage.getItem('orbita:save:one'), null);
  assert.equal(storage.getItem('other:save:one'), record);
  storage.setItem('orbita:save:' + saved.id, storage.getItem('orbitona:save:' + saved.id));
  assert.deepEqual(listSaves(), [saved]);
  deleteSnapshot(saved.id);
  assert.deepEqual(listSaves(), []);
});

test('share fragments preserve UTF-8, orbital precision and camera state', async () => {
  globalThis.location = new URL('https://example.test/orbitona/?source=test#earlier');
  const state = captureSnapshot(scene());
  const link = new URL(await shareUrl(state));
  assert.equal(link.pathname, '/orbitona/');
  assert.equal(link.search, '');
  assert.match(link.hash, /^#orbitona=[bz][\w-]+$/);
  assert.deepEqual(await readSharedSnapshot(link.hash), state);
  assert.deepEqual(await readSharedSnapshot('  ' + link.href + '  '), state);
  const oldHash = link.hash.replace('#orbitona=', '#orbita=');
  assert.deepEqual(await readSharedSnapshot(oldHash), state);
  assert.deepEqual(await readSharedSnapshot('https://example.test/' + oldHash), state);
  for (const prefix of ['#orbita=', '#orbitona=']) {
    const old = prefix + 'g' + gzipSync(JSON.stringify(state)).toString('base64url');
    assert.deepEqual(await readSharedSnapshot(old), state);
  }
  globalThis.location.hash = oldHash;
  assert.deepEqual(await readSharedSnapshot(), state);
  await assert.rejects(readSharedSnapshot('#orbita=unknown'));
  assert.equal(await readSharedSnapshot('no fragment here'), null);
  await assert.rejects(readSharedSnapshot(link.hash.slice(0, -5)));
  assert.equal(await readSharedSnapshot('#other'), null);
});

const calendar = new PlanetCalendar(readFileSync(new URL('../src/engine/planetEpochs.bin', import.meta.url)));

function referenceScene(day) {
  const bodies = [];
  const colors = [
    '#ffa83f', '#d2c5af', '#ffe9bf', '#61beff', '#ff9266',
    '#efb78e', '#ffdda2', '#86e1ea', '#84c4eb', '#cad0df',
  ];
  populate('solar', BASE_G, (bodyClass, pos, vel, options) => {
    const i = options.solarIndex;
    const y = (solarFrame(i).meridian + (solarSpin(i) * day) % (2 * Math.PI)) % (2 * Math.PI);
    bodies.push({
      ...options, id: i + 1, bodyClass, pos, vel, acc: new Vector3(), color: colors[i],
      age: 0, spinSpeed: solarSpin(i), coreMesh: { rotation: { y } },
    });
  });
  if (day) calendar.set(bodies, day);
  const simTime = day / DAYS_PER_UNIT;
  alignSolarFrame(bodies, simTime * DAYS_PER_UNIT);
  return captureSnapshot({
    preset: 'solar', reference: true, simTime, mergers: 0, nextId: 11, nameCounter: 0,
    selectedBodyId: null, settings: { ...defaults, paused: true, timeScale: REAL_TIME },
    position: new Vector3(-2496.552984842161, 4510.6551123868885, 2149.318061979727),
    target: new Vector3(), bodies,
  });
}

test('reference links reproduce the exact ephemeris, camera, layers and catalog without sending ten bodies', async () => {
  globalThis.location = new URL('https://orbitona.com/');
  for (const day of [0, 121.25, -2512, 3640]) {
    const state = referenceScene(day);
    const url = await shareUrl(state, calendar);
    assert.ok(url.length < 130, 'full URL was ' + url.length + ' characters');
    assert.deepEqual(await readSharedSnapshot(url, calendar), state);
    if (day) await assert.rejects(readSharedSnapshot(url));
    state.settings.mainBelt = false;
    state.settings.customName = 'A & B 🌌';
    state.target = [-0, 2.25, -Math.PI];
    state.catalog = { group: 5, name: 'Europa', closeUp: true, wide: undefined };
    state.bodies[2].rotation = Math.PI / 5;
    const changed = await shareUrl(state, calendar);
    assert.ok(changed.length < 300);
    assert.deepEqual(await readSharedSnapshot(changed, calendar), state);
  }
});

test('even a tiny difference from the reference vectors is saved at full precision', async () => {
  globalThis.location = new URL('file:///home/example/Orbitona.html');
  const state = referenceScene(121.25);
  state.bodies[3].vel[1] += 1e-13;
  state.bodies[8].pos[2] *= 1 + Number.EPSILON;
  state.bodies[4].age = 2.7;
  state.bodies[4].hasRings = undefined;
  const code = await shareUrl(state, calendar);
  assert.match(code, /^#orbitona=[bz]/);
  assert.deepEqual(await readSharedSnapshot(code), state);
  assert.deepEqual(await readSharedSnapshot(code, calendar), state);
});

test('short views keep the date, layers and speed while recomputing a moving reference scene', async () => {
  globalThis.location = new URL('https://orbitona.com/p/card?tag=test');
  const state = referenceScene(123.456789);
  const expected = structuredClone(state.bodies);
  state.bodies[3].pos[0] += 1e-12;
  state.bodies[1].rotation += 1e-8;
  state.bodies[0].age = 0.218;
  Object.assign(state.settings, {
    paused: false, timeScale: 0.25, showTrails: false, showGrid: true, showVectors: true,
    showLabels: false, mainBelt: false, kuiperBelt: false, showMoons: false, showOrbits: false,
    trueSize: true, reverse: true, trailLength: 260, soundEnabled: false,
  });
  const url = viewUrl(state, calendar, false);
  assert.match(url, /^https:\/\/orbitona\.com\/#v1[\w-]+$/);
  assert.ok(url.length < 60);
  const restored = await readSharedSnapshot(url, calendar);
  assert.equal(restored.simTime, state.simTime);
  assert.deepEqual(restored.settings, state.settings);
  assert.deepEqual(restored.bodies, expected);
  assert.deepEqual(restored.position, state.position.map(Math.fround));
  assert.equal(restored.centered, undefined);
  const exact = await shareUrl(state, calendar);
  assert.equal(new URL(exact).pathname, '/');
  assert.deepEqual(await readSharedSnapshot(exact, calendar), state);
});

test('short views preserve a tiny offset, tracked focus or precise pan, and a custom speed', async () => {
  globalThis.location = new URL('https://example.test/subpath/');
  const state = referenceScene(3640);
  state.selectedBodyId = 9;
  state.target = [600.555550005, 20, -20];
  state.position = [600.555550008, 20, -20];
  state.settings.timeScale = 42.036;
  const url = viewUrl(state, calendar, true);
  assert.equal(new URL(url).pathname, '/subpath/');
  const tracked = await readSharedSnapshot(new URL(url).hash, calendar);
  assert.equal(tracked.centered, true);
  assert.equal(tracked.selectedBodyId, 9);
  assert.equal(tracked.settings.timeScale, state.settings.timeScale);
  assert.deepEqual(tracked.target, [0, 0, 0]);
  assert.deepEqual(tracked.position, [Math.fround(state.position[0] - state.target[0]), 0, 0]);
  const pan = await readSharedSnapshot(viewUrl(state, calendar, false), calendar);
  assert.equal(pan.centered, undefined);
  assert.deepEqual(pan.target, state.target);
  assert.deepEqual(pan.position, state.position);
});

test('catalog views include moon names, system flags and barycenters', async () => {
  globalThis.location = new URL('https://orbitona.com/');
  const state = referenceScene(0);
  for (const focus of [
    { group: 5, name: 'Europa', closeUp: true },
    { group: 'kuiper', name: 'Pluto', system: true, satellite: 'Hydra', closeUp: true, wide: false },
    { group: 'main', name: 'Ceres', wide: true, closeUp: false },
    { group: 0, center: true, sunYears: 60 },
    { group: 3, center: true, closeUp: true },
  ]) {
    state.catalog = { name: undefined, wide: undefined, closeUp: undefined, ...focus };
    const url = viewUrl(state, calendar, true);
    assert.ok(url.length < 90);
    const restored = await readSharedSnapshot(url, calendar);
    assert.equal(restored.centered, true);
    assert.deepEqual(restored.catalog, state.catalog);
  }
});

test('a TNO companion and its 80 d/s playback rate survive short and exact links', async () => {
  globalThis.location = new URL('https://orbitona.com/');
  const state = referenceScene(0);
  state.catalog = { group: 'kuiper', name: '2006 CH69', system: true, satellite: 'Companion', wide: false };
  state.settings.timeScale = 20;
  for (const link of [viewUrl(state, calendar, true), await shareUrl(state, calendar)]) {
    const restored = await readSharedSnapshot(link, calendar);
    assert.equal(restored.settings.timeScale, 20);
    assert.equal(restored.catalog.name, '2006 CH69');
    assert.equal(restored.catalog.satellite, 'Companion');
  }
});

test('short views reject damaged tokens and leave edited scenes for exact snapshots', async () => {
  globalThis.location = new URL('https://orbitona.com/');
  const state = referenceScene(45);
  const url = viewUrl(state, calendar, false);
  await assert.rejects(readSharedSnapshot(url));
  for (const input of [
    '#v1', '#v1' + 'A'.repeat(769), url.slice(0, -1), url + '=', url + '!!!',
    url.slice(0, -5) + (url.at(-5) === 'A' ? 'B' : 'A') + url.slice(-4),
  ]) await assert.rejects(readSharedSnapshot(input, calendar));
  assert.equal(viewUrl(captureSnapshot(scene()), calendar, false), null);
  for (const changes of [
    { simTime: 1e9 }, { reference: false, settings: { ...state.settings, timeScale: 1 } },
    { settings: { ...state.settings, watchSun: true } },
    { catalog: { group: 5, name: 'Imaginary moon' } },
  ]) assert.equal(viewUrl({ ...state, ...changes }, calendar, false), null);
  state.bodies[3].mass *= 1.1;
  assert.equal(viewUrl(state, calendar, false), null);
});

test('malformed compact links are bounded and never mutate the ephemeris', async () => {
  const original = new Uint8Array(calendar.data.buffer).slice();
  const code = (data) => '#orbitona=b' + Buffer.from(JSON.stringify(data) + '\0').toString('base64url');
  for (const invalid of [
    [2, 0, 0], [1, [4, 1e15], 0], [1, [4, 1], [4, 5]], [0, [-1], 0], [0, [1024], 0],
    [0, 0, [4, 5]], [0, 0, 0, 0], [0, 0, 0, ...Array(186).fill(0)],
  ]) await assert.rejects(readSharedSnapshot(code(invalid), calendar));
  const oversized = gzipSync(Buffer.alloc(256 * 1024 + 1)).toString('base64url');
  await assert.rejects(readSharedSnapshot('#orbitona=z' + oversized, calendar));
  assert.deepEqual(new Uint8Array(calendar.data.buffer), original);
});

test('a mission checkpoint keeps the original orbit progress after a collision removes its target', async () => {
  globalThis.location = new URL('https://example.test/orbitona/');
  const mission = { angle: 2.5 * Math.PI, previousAngle: -1.2, target: 6 };
  const snapshot = captureSnapshot({ ...scene(), mission });
  mission.angle = 0;
  const restored = await readSharedSnapshot(new URL(await shareUrl(snapshot)).hash);
  assert.deepEqual(restored.mission, { angle: 2.5 * Math.PI, previousAngle: -1.2, target: 6 });
});

test('the first orbit time survives checkpoints and shared links without requiring it in older wins', async () => {
  globalThis.location = new URL('https://example.test/orbitona/');
  const mission = { angle: -2 * Math.PI, previousAngle: 0.5, target: 6, duration: 3.068 };
  const snapshot = captureSnapshot({ ...scene(), mission });
  mission.duration = 10;
  const restored = await readSharedSnapshot(new URL(await shareUrl(snapshot)).hash);
  assert.equal(restored.mission.duration, 3.068);
  snapshot.mission.duration = -1;
  await assert.rejects(shareUrl(snapshot));
});

test('untrusted links cannot inject invalid inputs or unexpected fields', async () => {
  const link = (value) => '#orbitona=j' + Buffer.from(JSON.stringify(value)).toString('base64url');
  const state = captureSnapshot(scene());
  const [body] = state.bodies;
  for (const override of [
    { bodies: [body, body] },
    { bodies: Array(186).fill(body) },
    { bodies: [{ ...body, mass: -1 }] },
    { bodies: [{ ...body, pos: [0, null, 1] }] },
    { settings: { ...state.settings, gravityG: 4 } },
    { selectedBodyId: 42 },
    { preset: 'custom' },
    { version: 999 },
  ]) {
    await assert.rejects(readSharedSnapshot(link({ ...state, ...override })));
  }
  const clean = await readSharedSnapshot(link({ ...state, settings: { ...state.settings, extra: 'data' } }));
  assert.deepEqual(clean, state);
});

test('offline sharing without compression returns an importable code without a local path', async (t) => {
  globalThis.location = new URL('file:///home/example/Orbitona.html');
  const compression = globalThis.CompressionStream;
  t.after(() => { globalThis.CompressionStream = compression; });
  globalThis.CompressionStream = undefined;
  const state = captureSnapshot(scene());
  const code = await shareUrl(state);
  assert.match(code, /^#orbitona=b/);
  assert.deepEqual(await readSharedSnapshot(code), state);
});

test('solar snapshots retain true sizes and legacy compressed saves use the orrery', async () => {
  globalThis.location = new URL('https://example.test/orbitona/');
  const old = captureSnapshot(scene());
  old.version = 1;
  old.preset = 'solar';
  delete old.settings.trueSize;
  const link = (value) => '#orbitona=j' + Buffer.from(JSON.stringify(value)).toString('base64url');
  const migrated = await readSharedSnapshot(link(old).replace('#orbitona=', '#orbita='));
  assert.equal(migrated.preset, 'orrery');
  assert.equal(migrated.settings.trueSize, false);

  const live = scene();
  live.preset = 'solar';
  live.settings.trueSize = true;
  live.bodies[0].solarIndex = 9;
  const saved = captureSnapshot(live);
  assert.deepEqual(await readSharedSnapshot(new URL(await shareUrl(saved)).hash), saved);
  saved.bodies[0].solarIndex = 10;
  await assert.rejects(readSharedSnapshot(link(saved)));
});

test('dated catalog views retain the camera target, filtered layers and speed', async () => {
  const state = scene();
  state.preset = 'solar';
  state.simTime = -280.75;
  state.reference = true;
  state.nextId = 11;
  state.selectedBodyId = null;
  state.catalog = { group: 5, name: 'Europa', closeUp: true };
  state.bodies = Array.from({ length: 10 }, (_, index) => ({
    ...state.bodies[0],
    id: index + 1,
    solarIndex: index,
  }));
  Object.assign(state.settings, { gravityG: 1, timeScale: 913.125, mainBelt: false });
  const saved = captureSnapshot(state);
  const link = (value) => '#orbitona=j' + Buffer.from(JSON.stringify(value)).toString('base64url');
  assert.deepEqual(await readSharedSnapshot(link(saved)), saved);
  const future = { ...saved, simTime: 4.9e12, settings: { ...saved.settings, timeScale: 913125 } };
  assert.deepEqual(await readSharedSnapshot(link(future)), future);
  const deep = {
    ...future,
    simTime: 4e10,
    settings: { ...future.settings, timeScale: 91312500000, watchSun: true },
  };
  assert.deepEqual(await readSharedSnapshot(link(deep)), deep);
  await assert.rejects(readSharedSnapshot(link({ ...deep, reference: false })));
  const moon = captureSnapshot({
    ...state,
    catalog: { group: 'kuiper', name: 'Pluto', system: true, satellite: 'Hydra', wide: true, closeUp: true },
  });
  assert.deepEqual(await readSharedSnapshot(link(moon)), moon);
  for (const catalog of [
    { group: 0, center: true },
    { group: 0, center: true, sunYears: 60 },
    { group: 3, center: true, closeUp: true },
    { group: 6, center: true, wide: true },
    { group: 5, center: true, name: 'Ganymede' },
  ]) {
    const centered = captureSnapshot({ ...state, catalog });
    assert.deepEqual(await readSharedSnapshot(link(centered)), centered);
  }
  for (const changes of [
    { catalog: { group: 0 } },
    { catalog: { group: 0, center: true, name: 'Mars' } },
    { catalog: { group: 0, center: true, sunYears: 600 } },
    { catalog: { group: 3, center: true, sunYears: 10 } },
    { catalog: { group: 3 } },
    { catalog: { group: 3, center: true, name: 'Charon' } },
    { catalog: { group: 'kuiper', center: true } },
    { catalog: { group: 5, center: true, name: 'Europa', wide: true } },
    { catalog: { group: 4, name: 'Pluto', system: true } },
    { catalog: { group: 'kuiper', name: 'Pluto', satellite: 'Charon' } },
    { reference: false },
    { simTime: -1000 },
    { simTime: Number.MAX_SAFE_INTEGER },
    { catalog: { group: 'unknown' } },
    { selectedBodyId: 4 },
    { bodies: saved.bodies.slice(1) },
    { settings: { ...saved.settings, gravityG: 0.4 } },
  ])
    await assert.rejects(readSharedSnapshot(link({ ...saved, ...changes })));
});
