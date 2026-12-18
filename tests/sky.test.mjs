import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BackSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { skyPeaks, skySphere } from '../src/engine/skyCoordinates.ts';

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
