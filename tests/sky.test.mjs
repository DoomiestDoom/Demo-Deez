import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PerspectiveCamera, Matrix4, BackSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import {
  skyFrame,
  skyDirection,
  indexSteadyField,
  skyPeaks,
  skySphere,
} from '../src/engine/skyCoordinates.ts';

test('inside the celestial sphere, the equinox, solstice and poles have J2000 sky coordinates', () => {
  const shell = new Mesh(skySphere(), new MeshBasicMaterial({ side: BackSide }));
  const tilt = 84381.448 / 3600;
  // Camera rays in the simulation's ecliptic (X,Z,-Y) frame.
  for (const [x, y, z, ra, dec] of [
    [1, 0, 0, 0, 0],
    [0, 0, -1, 90, tilt],
    [0, 0, 1, -90, -tilt],
    [0, 1, 0, -90, 90 - tilt],
    [0, -1, 0, 90, tilt - 90],
  ]) {
    const [hit] = new Raycaster(new Vector3(), new Vector3(x, y, z)).intersectObject(shell);
    // Half a sky texture pixel in each dimension.
    assert.ok(Math.abs(hit.uv.x - (0.5 - ra / 360)) < 0.5 / 4096);
    assert.ok(Math.abs(hit.uv.y - (0.5 + dec / 180)) < 0.5 / 2048);
  }
});

test('bright peaks in the offline sky agree with independent J2000 star directions', () => {
  // ATCS Bright Star list, page 170, University of Geneva.
  // https://plone.unige.ch/astrodome/history,%20documentation/manuels/manuals/software-manuals/astrometric-telescope-control-system/atcs-181012.pdf#page=170
  const stars = [
    ['Sirius', 101.28708, -16.71611],
    ['Canopus', 95.98792, -52.69583],
    ['Arcturus', 213.91542, 19.1825],
    ['Vega', 279.23458, 38.78361],
    ['Capella', 79.1725, 45.99806],
    ['Betelgeuse', 88.79292, 7.40694],
    ['Antares', 247.35167, -26.43194],
    ['Deneb', 310.35792, 45.28028],
  ];
  const peaks = skyPeaks(readFileSync(new URL('../src/maps/starPeaks.bin', import.meta.url)));
  const position = peaks.getAttribute('position');
  const tint = peaks.getAttribute('tint');
  assert.equal(position.count, 44969);
  const dir = new Vector3();
  const radians = Math.PI / 180;
  for (const [name, ra, dec] of stars) {
    const expected = new Vector3(
      Math.cos(dec * radians) * Math.cos(ra * radians),
      Math.cos(dec * radians) * Math.sin(ra * radians),
      Math.sin(dec * radians),
    ).applyAxisAngle(new Vector3(1, 0, 0), -113.439291111 * radians);
    let best = Infinity;
    for (let i = 0; i < position.count; i++) {
      if (tint.getY(i) > 0.9) best = Math.min(best, dir.fromBufferAttribute(position, i).angleTo(expected));
    }
    assert.ok(best < 0.01 * radians, name + ' offset ' + best / radians + '°');
  }
});

test('steady view retains the original drift on wide and tall displays without rotating the field', () => {
  const camera = new PerspectiveCamera(31, 1, 0.1, 1000);
  for (const aspect of [0.45, 1.6, 2.2]) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    for (const direction of [
      new Vector3(0, 0, -1),
      new Vector3(1, 0, 0),
      new Vector3(0.3, -0.9, 0.14).normalize(),
    ]) {
      camera.lookAt(direction);
      const matrix = skyFrame(camera, true, new Matrix4());
      const p = skyDirection(266.41679758, -29.00785482).applyMatrix4(matrix);
      const width = 0.88 * Math.min(1, aspect / 1.6);
      const height = 0.88 * Math.min(1, 1.6 / aspect);
      assert.ok(Math.abs(p.x / 2 - (0.053 * direction.x) / width) < 1e-9);
      assert.ok(Math.abs(p.y / 2 + (0.053 * direction.y) / height) < 1e-9);
    }
  }
});

test('the rotating sky follows the exact view direction and viewport, independent of distance', () => {
  const camera = new PerspectiveCamera(31, 1.6, 0.001, 1000);
  camera.setViewOffset(1280, 800, 124, 20, 1280, 800);
  const direction = skyDirection(279.23, 38.78);
  camera.position.set(12000, 20, -700);
  camera.lookAt(camera.position.clone().add(direction));
  const p = direction.clone().applyMatrix4(skyFrame(camera, false, new Matrix4()));
  const projected = camera.position.clone().addScaledVector(direction, 10).project(camera);
  assert.ok(Math.hypot(p.x - projected.x, p.y - projected.y) < 1e-9);
});

test('steady field optimization preserves every star visible at either end of a drag', () => {
  const geometry = skyPeaks(readFileSync(new URL('../src/maps/starPeaks.bin', import.meta.url)));
  const count = indexSteadyField(geometry);
  const positions = geometry.getAttribute('position');
  const indices = geometry.index.array;
  assert.equal(new Set(indices).size, positions.count);
  assert.ok(count > 1000 && count < positions.count / 2);
  const camera = new PerspectiveCamera(31, 1.6, 0.1, 100);
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      camera.lookAt(x, y, 0);
      const frame = skyFrame(camera, true, new Matrix4());
      const p = new Vector3();
      for (let i = count; i < indices.length; i++) {
        p.fromBufferAttribute(positions, indices[i]).applyMatrix4(frame);
        assert.ok(p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1);
      }
    }
});
