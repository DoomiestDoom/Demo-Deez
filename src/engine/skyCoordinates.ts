import { BufferGeometry, BufferAttribute, SphereGeometry, Vector3 } from 'three';

// Three's sky sphere already has +Y up, with +X at the equinox. Rotate
// from equatorial J2000 into the same ecliptic plane as the planets.
const tilt = -(84381.448 * Math.PI) / 648000;
const equinox = new Vector3(1, 0, 0);

/** J2000 right ascension and declination in degrees to an ecliptic scene direction. */
export function skyDirection(raDeg: number, decDeg: number): Vector3 {
  const ra = raDeg * (Math.PI / 180);
  const dec = decDeg * (Math.PI / 180);
  return new Vector3(
    Math.cos(ra) * Math.cos(dec),
    Math.sin(dec),
    -Math.sin(ra) * Math.cos(dec),
  ).applyAxisAngle(equinox, tilt);
}

export function skySphere() {
  const sphere = new SphereGeometry(1, 192, 96);
  // In the NASA map right ascension increases toward the left. Flip
  // longitude so an observer looking outward sees the correct handedness.
  const uv = sphere.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  return sphere.rotateX(tilt);
}

// The point layer stores two unsigned 16-bit map coordinates and RGB.
// Its positions use the same projection as the diffuse layer.
export function skyPeaks(bytes: Uint8Array) {
  const input = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const positions = new Float32Array((bytes.length / 7) * 3);
  const colors = new Uint8Array(positions.length);
  for (let i = 0, j = 0; i < bytes.length; i += 7, j += 3) {
    const ra = (1 - input.getUint16(i, true) / 32768) * Math.PI;
    const dec = (input.getUint16(i + 2, true) / 65536 - 0.5) * Math.PI;
    positions[j] = Math.cos(ra) * Math.cos(dec);
    positions[j + 1] = Math.sin(dec);
    positions[j + 2] = -Math.sin(ra) * Math.cos(dec);
    colors[j] = bytes[i + 4];
    colors[j + 1] = bytes[i + 5];
    colors[j + 2] = bytes[i + 6];
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('tint', new BufferAttribute(colors, 3, true));
  return geometry.rotateX(tilt);
}
