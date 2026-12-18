import {
  BufferGeometry,
  BufferAttribute,
  SphereGeometry,
  Vector3,
  Matrix4,
  type PerspectiveCamera,
} from 'three';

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

// The steady backdrop centers on Sagittarius A*. Frame the Galactic plane on a
// diagonal, then use the same small screen-space drift as the original view.
const fixedView = new Matrix4()
  .lookAt(new Vector3(), skyDirection(266.41679758, -29.00785482), skyDirection(192.85948, 27.12825))
  .multiply(new Matrix4().makeRotationZ(-0.38))
  .transpose();
const forward = new Vector3();
const halfHeight = 0.66,
  halfWidth = halfHeight * 1.6;

// The steady crop never exceeds the original field, including the small
// offsets at the ends of a drag. Submit only stars in this region by default.
export function indexSteadyField(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position');
  const field: number[] = [],
    rest: number[] = [];
  const v = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.fromBufferAttribute(positions, i).applyMatrix4(fixedView);
    const visible = Math.abs(v.x) <= -v.z * halfWidth * 1.05 && Math.abs(v.y) <= -v.z * halfHeight * 1.05;
    (visible ? field : rest).push(i);
  }
  geometry.setIndex(field.concat(rest));
  return field.length;
}

export function skyFrame(camera: PerspectiveCamera, steady: boolean, out: Matrix4) {
  camera.getWorldDirection(forward);
  if (!steady)
    return out.copy(camera.matrixWorldInverse).setPosition(0, 0, 0).premultiply(camera.projectionMatrix);
  const aspect = camera.aspect / 1.6;
  const width = 0.88 * Math.min(1, aspect),
    height = 0.88 * Math.min(1, 1 / aspect);
  const x = width * halfWidth,
    y = height * halfHeight;
  out.makePerspective(-x, x, y, -y, 1, 5);
  out.elements[8] = (-2 * 0.053 * forward.x) / width;
  out.elements[9] = (2 * 0.053 * forward.y) / height;
  return out.multiply(fixedView);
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
