import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute, Vector3 } from 'three';
import { writeOrbitGuide } from '../src/engine/orbitGuide.ts';

const guide = () => new BufferAttribute(new Float32Array(256 * 3), 3);
const vertex = (buffer, i) => new Vector3().fromBufferAttribute(buffer, i);

function close(actual, expected, tolerance) {
  const distance = actual.distanceTo(expected);
  assert.ok(distance <= tolerance, `position error ${distance} exceeds ${tolerance}`);
}

test('a retrograde circle starts at the body and has no duplicate closing vertex', () => {
  const buffer = guide();
  const position = new Vector3(2, 0, 0);
  const velocity = new Vector3(0, -1, 0);
  assert.equal(writeOrbitGuide(position, velocity, 2, buffer), true);
  assert.equal(buffer.version, 1);
  assert.deepEqual(position, new Vector3(2, 0, 0));
  assert.deepEqual(velocity, new Vector3(0, -1, 0));
  for (let i = 0; i < buffer.count; i++) {
    const angle = (-2 * Math.PI * i) / buffer.count;
    close(vertex(buffer, i), new Vector3(2 * Math.cos(angle), 2 * Math.sin(angle), 0), 1e-7);
  }
});

test('a tilted ellipse matches its analytical orbit away from both apsides', () => {
  const p = new Vector3(1, 2, 2).normalize();
  const q = new Vector3(-2, -1, 2).normalize();
  const a = 384400;
  const mu = 403503 * 86400 ** 2; // km³/day²
  const start = 1.24;
  const buffer = guide();
  for (const e of [1e-12, 0.67, 0.9998]) {
    const b = a * Math.sqrt(1 - e * e);
    const point = (angle) =>
      p.clone().multiplyScalar(a * (Math.cos(angle) - e)).addScaledVector(q, b * Math.sin(angle));
    const rate = Math.sqrt(mu / a ** 3) / (1 - e * Math.cos(start));
    const velocity = p
      .clone()
      .multiplyScalar(-a * Math.sin(start))
      .addScaledVector(q, b * Math.cos(start))
      .multiplyScalar(rate);
    assert.equal(writeOrbitGuide(point(start), velocity, mu, buffer), true);
    for (let i = 0; i < buffer.count; i++) {
      close(vertex(buffer, i), point(start + (2 * Math.PI * i) / buffer.count), 0.05);
    }
  }
});

test('signed mass fractions and unit conversion place both paths around the same focus', () => {
  const host = guide();
  const moon = guide();
  const r = new Vector3(0, 4000, 0);
  const v = new Vector3(0, 0, 3);
  // Periapsis 4,000 km, apoapsis 12,000 km. Display units are 1,000 km.
  assert.equal(writeOrbitGuide(r, v, 24000, host, -0.1 / 1000), true);
  assert.equal(writeOrbitGuide(r, v, 24000, moon, 0.9 / 1000), true);
  close(vertex(moon, 0), new Vector3(0, 3.6, 0), 2e-7);
  close(vertex(host, 128), new Vector3(0, 1.2, 0), 2e-7);
  for (let i = 0; i < host.count; i++) {
    close(vertex(host, i).multiplyScalar(-9), vertex(moon, i), 1e-6);
  }
});

test('invalid, radial and unbound states leave the previous guide intact', () => {
  const buffer = guide();
  buffer.array.fill(17);
  const r = new Vector3(1, 0, 0);
  const v = new Vector3(0, 1, 0);
  for (const [position, velocity, mu, factor] of [
    [new Vector3(), v, 1],
    [r, new Vector3(), 1],
    [r, r, 1],
    [new Vector3(1, 2, 3), new Vector3(0.1, 0.2, 0.3), 1],
    [r, v, 0],
    [r, v, -1],
    [r, v, Infinity],
    [r, v, 1, NaN],
    [new Vector3(NaN, 0, 0), v, 1],
    [r, new Vector3(Infinity, 1, 0), 1],
    [r, v, 0.5],
    [r, v, 0.25],
    [r, v, 1, 1e50],
  ]) {
    assert.equal(writeOrbitGuide(position, velocity, mu, buffer, factor), false);
  }
  assert.equal(buffer.version, 0);
  assert.ok(buffer.array.every((n) => n === 17));
  assert.equal(writeOrbitGuide(r, v, 1, new BufferAttribute(new Float32Array(6), 3)), false);
  assert.equal(writeOrbitGuide(r, v, 1, new BufferAttribute(new Float32Array(8), 2)), false);
});
