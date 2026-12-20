import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

const origin = new Vector3();
const north = new Vector3(0, 1, 0);
const { sin, cos, PI } = Math;
const ease = (t: number) => MathUtils.smoothstep(t, 0, 1);
const direction = (azimuth: number, latitude: number) =>
  new Vector3(sin(azimuth) * cos(latitude), sin(latitude), cos(azimuth) * cos(latitude));

// Discoveries drift without cutting away. Stay farther back for Saturn
// so the whole ring system fits.
const driftSeconds = 11;
const discoveryDrift = (seconds: number) => sin(seconds / driftSeconds);
export function discoveryPhase(seconds: number, rings: boolean) {
  const drift = discoveryDrift(seconds);
  return rings ? 0.14 + 0.11 * drift : 0.56 + 0.15 * drift;
}

export function postcardTimes(original: number) {
  // Sample five evenly spaced camera positions on a single sweep. Keep
  // the exact original time in place of its nearest view, always first.
  const nearest = Math.round((1 - discoveryDrift(original)) * 2);
  const sweep = [1, 0.5, 0, -0.5, -1].map((drift) => driftSeconds * (PI - Math.asin(drift)));
  return [original, ...sweep.filter((_, index) => index !== nearest)];
}

export interface Transit {
  // Distances in stellar radii, measured from the host's center.
  separation: number;
  radius: number;
  binary?: boolean;
}

export function flyby(
  seed: number,
  path: number,
  type: 'star' | 'world' | 'rock' | 'rings',
  transit?: Transit,
  sunrise?: number,
) {
  // Draw the lens and flight parameters once, independent of the framerate.
  let state = seed;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const sign = random() < 0.5 ? -1 : 1;
  const high = random() < 0.5 ? -1 : 1;
  const tilt = 0.09 + 0.27 * random();
  const phase = 0.8 + 0.84 * random();
  const sweep = 1.45 + 1.02 * random();
  const approach = 0.35 + 0.3 * random();
  const close = (type === 'rock' ? 2.95 : 2.15) + random() * 0.7;
  const far = 6.1 + random() * 3.3;
  const lens = 30 + 8 * random();
  const stellar = type === 'star';
  const duration = 25 + 6 * random();
  // Lighting and the camera share this reference meridian. On planets this
  // keeps the lit hemisphere in view as the terminator sweeps past.
  const light = direction(type === 'rings' ? -1.01 * sign : 0, high * (0.12 + 0.25 * random()));
  const latitude = high * (0.18 + 0.22 * random());
  const pass = 0.15 + 0.18 * random();
  const height = 0.5 + random() * 0.42;
  const drift = (random() - 0.5) * 0.22;
  const reverse = random() < 0.35;

  function sample(camera: PerspectiveCamera, aspect: number, t: number, discovery = false) {
    const portrait = aspect < 1.05;
    const fit = Math.max(1, Math.min(3, 0.91 / aspect));
    const u = ease(t);
    const arc = sin(PI * t);
    let angle = phase + (t - 0.5) * sweep;
    let elevation = latitude * (1 - t * 1.6);
    let d = far;
    let fov = lens;
    let x = 0.64;
    let y = 0.45;
    let roll = tilt * (1 - 2 * u);
    let tag: Vector3 | undefined;
    let aim = origin;
    if (sunrise) {
      // Looking towards +Z, glide above the night side until the distant
      // sun (or pair of suns) clears the foreground horizon.
      const distance = sunrise * (0.7 + 0.69 * t);
      const h = 0.73 + 0.92 * sin(t * 2.17);
      camera.position.set(sign * (0.58 - 1.08 * t), h, -distance);
      aim = camera.position.clone().add(new Vector3(0, 0, 1));
      fov = (2 * Math.atan(((0.62 + 0.28 * t) * fit) / distance) * 180) / PI;
      x = 0.56;
      y = 0.39 - 0.11 * t;
    } else if (transit) {
      // Track the star from just outside a planet's orbit. The sideways
      // translation produces the apparent transit by parallax alone.
      const fraction = transit.binary
        ? 1 + transit.radius * 1.4
        : transit.radius / Math.max(pass, transit.radius * 1.5);
      const distance = transit.separation / Math.abs(1 - fraction);
      const scale = fraction / (1 - fraction);
      const offset = (transit.binary ? 1.52 + 1.1 * u : sign * (t - 0.5) * 3.5) * scale;
      camera.position.set(offset, high * scale * 0.32, distance);
      const halfHeight = (transit.binary ? (portrait ? 2.68 : 2.25) : 1.45) + 0.48 * (1 - t);
      fov = (2 * Math.atan((halfHeight * fit) / distance) * 180) / PI;
      roll *= 0.6;
      x = transit.binary ? 0.72 : 0.56 + 0.08 * u;
    } else {
      if (type === 'rings') {
        angle = -1.04 + (1.84 + tilt) * t;
        elevation = high * (0.41 - 0.35 * sin(t * 2.64));
        d = 8.4 - 5.88 * sin(t * 2.06);
        x = 0.59 + 0.24 * u;
        y = 0.45 - 0.12 * t;
        // Keep the labeled gap clear of the caption for either direction.
        roll = sign * high * (0.34 - 0.69 * u);
        fov = 33;
        // The Cassini Division, between the A and B rings.
        tag = direction(sign * angle - 0.79, 0).multiplyScalar(119810 / 58232);
      } else if (path === 0) {
        // Skim the limb, then climb to a view of the whole disk.
        d = close + (far - close) * t * t;
        angle = phase + 0.55 - sweep * t;
        x = 0.87 - 0.32 * u;
        y = 0.34 + 0.14 * t;
      } else if (path === 1) {
        // A close pass with a continuously turning line of sight.
        const q = (t - approach) * 2.8;
        angle = phase + 0.98 * Math.atan(q);
        d = close + (far - close) * (0.56 * q * q);
        x = 0.49 + 0.31 * u;
        y = 0.33 + 0.15 * arc;
      } else if (path === 2) {
        // Bank over a pole and finish just above the horizon.
        d = far + (close - far) * u;
        elevation = high * (1.16 - 1.47 * t);
        x = 0.58 + 0.31 * u;
        y = 0.39 + 0.23 * u;
        roll = tilt * (1 - 2.7 * t);
      } else if (path === 3) {
        // Rise from behind the foreground limb, then look back.
        angle = phase + 0.66 - sweep * t;
        d = close + (far - close) * (0.16 + 0.62 * u);
        elevation = high * (0.69 * arc - 0.29);
        x = 0.58 + 0.18 * arc;
        y = 0.5 - height * 0.36 * (1 - u);
        roll = -tilt * arc;
      } else {
        // Sweep past the terminator as a longer lens picks out the crescent.
        d = far + 1 - (far - close) * 0.77 * sin(t * 2.52);
        angle = 0.22 + 2.13 * t;
        elevation = latitude * (1 - 1.74 * u);
        x = 0.74 - 0.23 * u;
        fov = lens - 7 * u;
      }
      if (stellar) {
        // Vary which edge of the bright photosphere fills the frame.
        x += 0.07 * arc;
        y += high * 0.16 * (1 - d / (far + 1));
      }
      if (type !== 'rings') {
        x += drift * (2 * t - 1);
        if (reverse) x = 1.08 - x;
      }
      let distance = d * fit;
      if (discovery) {
        // Fit the limb (including the outer rings) between the controls.
        // Unlike a passing screensaver shot, this view can stay paused.
        const rings = type === 'rings';
        const radius = rings ? 2.45 : 1;
        const frame = portrait
          ? Math.min(0.54, 0.91 * aspect)
          : Math.min(rings ? 1.3 : 0.76, (rings ? 0.65 : 0.54) * aspect);
        const slope = frame * Math.tan((fov * PI) / 360);
        distance = Math.max(distance, radius * Math.hypot(1, 1 / slope));
        x = portrait ? 0.58 : rings ? 0.61 : 0.66;
        y = 0.45;
      }
      camera.position.copy(direction(sign * angle, elevation)).multiplyScalar(distance);
    }

    camera.clearViewOffset();
    camera.up.copy(north);
    camera.lookAt(aim);
    camera.rotateZ(sign * roll);
    camera.fov = fov;
    // Give telephoto shots enough depth precision to separate a star's
    // photosphere from its luminous halo, even across thousands of radii.
    camera.near = transit
      ? Math.max(
          0.01,
          (camera.position.z - (transit.binary ? 1 : transit.separation + transit.radius)) * 0.45,
        )
      : sunrise
        ? (-camera.position.z - 1) * 0.6
        : 0.045;
    camera.far = Math.max(4e4, camera.position.length() * 2 + (transit?.separation ?? 0));
    // Shift the optical axis instead of aiming off target. This keeps
    // circular limbs round, even when framing to the side of the caption.
    const px = portrait ? (transit?.binary ? 0.68 : 0.5 + (x - 0.58) * 0.34) : x;
    const py = portrait ? 0.37 + (y - 0.45) * 0.56 : y;
    camera.setViewOffset(aspect, 1, (0.5 - px) * aspect, 0.5 - py, aspect, 1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return tag?.project(camera);
  }
  return { sample, light, duration };
}
