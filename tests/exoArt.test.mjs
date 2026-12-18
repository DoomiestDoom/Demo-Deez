import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { makePlanet, makeStar } from '../src/engine/exoArt.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';

test('every catalog entry supplies finite shader inputs, including incomplete measurements', () => {
  const light = new Vector3(-3, 4, 0);
  // Keep a scene alive across the catalog sweep to reuse the noise volume.
  const anchor = makeStar(HOSTS[0]);
  for (const host of HOSTS) {
    for (const item of [makeStar(host), ...host.planets.map(makePlanet)]) {
      item.update(1234, light);
      const { uniforms } = item.group.children[0].material;
      for (const { value } of Object.values(uniforms)) {
        if (typeof value === 'number') assert.ok(Number.isFinite(value), host.name);
        if (value?.isVector3) assert.ok(value.toArray().every(Number.isFinite), host.name);
      }
      item.dispose();
    }
  }
  anchor.dispose();
  assert.deepEqual(light.toArray(), [-3, 4, 0]);
});

test('halos do not intercept picks and shared assets survive until the last body leaves', () => {
  const star = makeStar(HOSTS[0]);
  const planet = makePlanet(HOSTS[0].planets[0]);
  const surface = star.group.children[0];
  const ray = new Raycaster(new Vector3(0.2, 0.11, 3), new Vector3(0, 0, -1));
  const hits = ray.intersectObject(star.group);
  assert.equal(hits.length, 1);
  const [hit] = hits;
  assert.equal(hit.object, surface);
  assert.ok(Math.abs(hit.point.length() - 1) < 0.001);
  const noise = surface.material.uniforms.uNoise.value;
  let releases = 0;
  for (const resource of [noise, surface.geometry, star.group.children[1].geometry])
    resource.addEventListener('dispose', () => releases++);
  star.dispose();
  star.dispose();
  assert.equal(releases, 0);
  planet.dispose();
  assert.equal(releases, 3);
});
