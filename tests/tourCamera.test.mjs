import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { flyby } from '../src/engine/tourCamera.ts';
import { composeSystem } from '../src/engine/tourSystem.ts';
import { getTourCatalog } from '../src/engine/tourCatalog.ts';

const catalog = getTourCatalog();

test('flybys move continuously outside the subject, keeping it in frame at different aspect ratios', () => {
  const camera = new PerspectiveCamera();
  for (const aspect of [0.43, 0.95, 1.6, 2.62])
    for (const type of ['star', 'world', 'rock', 'rings']) {
      for (let i = 0; i < 100; i++) {
        const shot = flyby(Math.imul(i, 0x9e3779b9) >>> 0, i % 5, type);
        assert.ok(shot.duration >= 25 && shot.duration <= 31);
        let prev;
        for (let j = 0; j <= 40; j++) {
          const tag = shot.sample(camera, aspect, j / 40);
          const center = new Vector3().project(camera);
          assert.ok(Math.max(Math.abs(center.x), Math.abs(center.y), Math.abs(center.z)) < 1);
          assert.ok(camera.position.length() > (type === 'rings' ? 2.45 : 2));
          assert.equal(!!tag, type === 'rings');
          if (prev) {
            const step = camera.position.angleTo(prev);
            assert.ok(step > 0 && step < 0.14);
          }
          prev = camera.position.clone();
        }
      }
    }
});

test('all subjects have safe geometry for both ordinary and telephoto shots', () => {
  const camera = new PerspectiveCamera();
  let crossings = 0,
    doubles = 0,
    sunrises = 0;
  for (const [i, d] of catalog.entries()) {
    const seed = Math.imul(i, 0x9e3779b9) >>> 0;
    const composition = composeSystem(d, seed, 4);
    const { transit, sunrise, companions } = composition;
    if (!companions.length) continue;
    if (sunrise) sunrises++;
    else if (transit.binary) doubles++;
    else crossings++;
    const shot = flyby(seed, 4, d.planet ? 'world' : 'star', transit, sunrise);
    for (const aspect of [0.43, 1.78])
      for (const t of [0, 0.5, 1]) {
        shot.sample(camera, aspect, t);
        assert.ok(camera.near > 0 && camera.far > camera.near);
        assert.ok(camera.position.length() > camera.near + 1, d.title);
        for (const c of companions) {
          assert.ok(c.radius > 0 && c.position.length() > 1 + c.radius, d.title);
          assert.ok(c.position.distanceTo(camera.position) > c.radius + camera.near, d.title);
          assert.ok(c.position.distanceTo(camera.position) < camera.far - c.radius, d.title);
        }
      }
  }
  assert.ok(crossings > 1000 && doubles > 10 && sunrises > 1000);
});

test('the camera can frame two suns, a planet crossing its star and a portrait with no known orbit', () => {
  const at = (name) => catalog.find((d) => d.title === name);
  const { companions, sunrise } = composeSystem(at('Kepler-16 b'), 1055923, 4);
  assert.ok(sunrise);
  assert.equal(companions.length, 2);
  for (const aspect of [0.43, 1.6]) {
    const camera = new PerspectiveCamera();
    flyby(1055923, 4, 'world', undefined, sunrise).sample(camera, aspect, 0.5);
    for (const c of companions) {
      const point = c.position.clone().project(camera);
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1);
    }
  }
  const crossing = composeSystem(at('TRAPPIST-1'), 1258413, 2);
  assert.ok(crossing.transit && !crossing.transit.binary);
  assert.equal(crossing.companions[0].planet.name.startsWith('TRAPPIST-1 '), true);
  const unknown = catalog.find((d) => d.planet && !d.planet.period && !d.planet.axis);
  assert.deepEqual(composeSystem(unknown, 2, 4).companions, []);
});
