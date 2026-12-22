import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, PerspectiveCamera, Vector3 } from 'three';
import { worlds } from '../src/engine/starChart.ts';
import { dishAxis, dishRim } from '../src/engine/battleStation.ts';
import {
  cameraDistance, globeFov, globeTilt, initialRotation, nextClue, readSignalLog,
  relays, signalBearing, turnGlobe,
} from '../src/engine/galaxySignals.ts';

const names = worlds.map(({ name }) => name);
const subjects = [...names, 'Death Star'];

test('the courier trail visits every planet once and saves the station for the end', () => {
  const log = [];
  assert.equal(nextClue(log).next, 'Tatooine');
  for (let i = 0; i < names.length; i++) {
    const { next } = nextClue(log);
    assert.ok(names.includes(next) && !log.includes(next));
    log.push(next);
    if (i < names.length - 1) assert.equal(nextClue(log).message, relays[next].message);
  }
  assert.equal(log.at(-1), 'Endor');
  assert.equal(relays.Endor.next, log[0]);
  assert.equal(nextClue(log).next, 'Endor');
  assert.match(nextClue(log).message, /dish/);
  assert.equal(nextClue([...log, 'Death Star']).next, null);
});

test('all partial sets of recovered signals lead to an unfinished world', () => {
  for (let mask = 0; mask < 2 ** names.length - 1; mask++) {
    const log = names.filter((_, i) => mask & (1 << i));
    const { next, message } = nextClue(log);
    assert.ok(names.includes(next) && !log.includes(next));
    if (log.length) assert.ok(log.some((from) => relays[from].message === message));
  }
  assert.equal(nextClue(['Tatooine', 'Hoth']).next, 'Yavin 4');
  assert.equal(nextClue(['Hoth', 'Kamino', 'Tatooine']).next, 'Bespin');
});

test('a damaged log cannot duplicate a discovery, invent a world or unlock the finale early', () => {
  for (const raw of [null, 'broken', '{}', '33', '["Death Star"]']) assert.deepEqual(readSignalLog(raw), []);
  const log = ['Tatooine', 'Tatooine', 'Earth', null, {}, [], 'constructor', 'Hoth', 'Death Star'];
  assert.deepEqual(readSignalLog(JSON.stringify(log)), ['Tatooine', 'Hoth']);
  assert.deepEqual(readSignalLog(JSON.stringify(subjects)), subjects);
});

test('all beacons are off-center on arrival, track the rendered 3D surface and hide behind the limb', () => {
  const camera = new PerspectiveCamera(globeFov, 1, 0.1, 10);
  camera.position.z = cameraDistance;
  camera.updateMatrixWorld();
  for (const name of subjects) {
    const bearing = signalBearing(name, initialRotation);
    assert.ok(!bearing.locked, name);
    const { latitude, longitude } = relays[name] ?? {};
    const point = name === 'Death Star'
      ? new Vector3(...dishAxis).normalize().multiplyScalar(2 * dishRim - 1)
      : new Vector3().setFromSphericalCoords(1, (90 - latitude) * Math.PI / 180, longitude * Math.PI / 180);
    point.applyEuler(new Euler(initialRotation.pitch, initialRotation.yaw, globeTilt, 'XYZ'));
    assert.equal(bearing.visible, point.dot(camera.position.clone().sub(point)) > 0, name);
    point.project(camera);
    assert.ok(Math.abs(bearing.left - (point.x + 1) * 50) < 1e-8, name);
    assert.ok(Math.abs(bearing.top - (1 - point.y) * 50) < 1e-8, name);
  }
  assert.equal(signalBearing('Bespin', initialRotation).visible, false);
  assert.equal(signalBearing('Tatooine', initialRotation).visible, true);
  // At a grazing angle the outside of the hull is visible but its
  // recessed emitter is already hidden by the rim of the dish.
  const axis = new Vector3(...dishAxis).normalize().applyEuler(new Euler(0, 0, globeTilt));
  const yaw = Math.acos(0.32 / Math.hypot(axis.x, axis.z)) - Math.atan2(axis.x, axis.z);
  assert.equal(signalBearing('Death Star', { pitch: 0, yaw }).visible, false);
});

test('arrows and the tap control both converge from either pole and across the antimeridian', () => {
  const keys = { left: [-0.2, 0], right: [0.2, 0], up: [0, -0.2], down: [0, 0.2] };
  for (const name of subjects) {
    for (const yaw of [-Math.PI, 0, 3.13]) for (const pitch of [-Math.PI / 2, 0, Math.PI / 2]) {
      for (const tap of [false, true]) {
        let pose = { pitch, yaw };
        let result = signalBearing(name, pose);
        for (let i = 0; i < 36 && !result.locked; i++) {
          const turn = tap ? [result.stepX, result.stepY] : keys[result.direction];
          pose = turnGlobe(pose, ...turn);
          const next = signalBearing(name, pose);
          assert.ok(next.strength >= result.strength, name);
          result = next;
        }
        assert.ok(result.locked && result.visible && result.strength === 100, name);
        assert.ok(Math.hypot(result.left - 50, result.top - 50) <= 10.5, name);
        assert.ok(!signalBearing(name, turnGlobe(pose, 1, 0)).locked, name);
      }
    }
  }
});
