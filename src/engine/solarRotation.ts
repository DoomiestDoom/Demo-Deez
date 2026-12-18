import * as THREE from 'three';
import { SOLAR_DATA } from './solarData.ts';

// IAU frames evaluated at the Horizons epoch, 2026-01-01 00:00 TDB.
// NASA/JPL NAIF PCK 00011, BODY10, BODY199 through BODY899 and BODY301, including
// periodic terms at the epoch. Keep poles fixed and advance the mean spin.
// https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc
// Pole RA, declination and prime meridian W (degrees), W rate (degrees/day),
// equatorial and polar radii (km). Negative rates indicate retrograde spin.
const rotation = [
  [286.13, 63.87, 146.3306, 14.1844, 695700, 695700], // Sun
  [281.001772, 61.414226, 303.971379, 6.1385108, 2440.53, 2438.26], // Mercury
  [272.76, 67.16, 132.381191, -1.4813688, 6051.8, 6051.8], // Venus
  [359.83334, 89.85518, 10.120568, 360.9856235, 6378.1366, 6356.7519], // Earth
  [317.653199, 52.870354, 262.342911, 350.891982443297, 3396.19, 3376.2], // Mars
  [268.057704, 64.49669, 290.074, 870.536, 71492, 66854], // Jupiter
  [40.57964, 83.53596, 63.194142, 810.7939024, 60268, 54364], // Saturn
  [257.311, -15.175, 136.988725, -501.1600928, 25559, 24973], // Uranus
  [299.498985, 42.960154, 183.762631, 541.1397757, 24764, 24341], // Neptune
  [271.260143, 67.996872, 246.440341, 13.17635815, 1737.4, 1737.4], // Moon
] as const;

const radians = Math.PI / 180;
// Equatorial J2000 to ecliptic J2000, then [X,Y,Z] to [X,Z,-Y] for Three.js.
// https://ssd.jpl.nasa.gov/astro_par.html
const equatorialToWorld = new THREE.Matrix4().makeRotationX(-(90 + 84381.448 / 3600) * radians);

export function solarSpin(index: number) {
  return rotation[index][3] * radians;
}

export function solarFrame(index: number) {
  const [ra, dec, w, , equatorial, polar] = rotation[index];
  const a = ra * radians;
  const d = dec * radians;
  const axis = new THREE.Vector3(
    Math.cos(a) * Math.cos(d),
    Math.sin(a) * Math.cos(d),
    Math.sin(d),
  ).applyMatrix4(equatorialToWorld);
  // At W = 0, longitude zero (+Z on the Earth texture) points along the
  // ascending node of the planet's equator on the J2000 equator.
  const node = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0).applyMatrix4(equatorialToWorld);
  const east = new THREE.Vector3().crossVectors(axis, node);
  const mean = SOLAR_DATA[index].radiusKm;
  return {
    axis,
    orientation: new THREE.Matrix4().makeBasis(east, axis, node),
    meridian: w * radians,
    equatorial: equatorial / mean,
    polar: polar / mean,
  };
}
