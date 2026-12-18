import { Matrix4, Vector3 } from 'three';
import { orbitPosition } from './exoDynamics.ts';
import { componentStyle, stellarLuminosity } from './exoArt.ts';
import type { Host, Planet } from './exoplanets.ts';
import { assembleVisit } from './multipleSystems.ts';
import { AU_KM, SOLAR_DATA } from './solarData.ts';
import { multipleDestination, SYSTEM_EPOCH_JD } from './stellarTravel.ts';
import type { TourDestination } from './tourCatalog.ts';
import type { Transit } from './tourCamera.ts';

type Star = Pick<Host, 'name' | 'temperature' | 'radius' | 'spectral'>;
type Companion = { position: Vector3; radius: number } & (
  { star: Star; luminosity: number } | { planet: Planet }
);
type Composition = { companions: Companion[]; transit?: Transit; sunrise?: number };
const sun = SOLAR_DATA[0].radiusKm;
const earth = 6378.1;

// Freeze a sample of the fitted orbits for the few seconds of a camera pass.
// World coordinates are in radii of the subject. Missing radii or orbits
// still allow a solo portrait, but never a made-up relative separation.
export function composeSystem(d: TourDestination, seed: number, path: number): Composition {
  const solo = { companions: [] };
  const { host, planet, component, multiple } = d;
  if (!host && !multiple) return solo;
  const jd = SYSTEM_EPOCH_JD + (365 * seed) / 2 ** 32;
  const system = assembleVisit(host ?? multipleDestination(multiple!).host);
  const { hierarchy } = system;
  hierarchy?.update(jd);
  if (component?.radius && hierarchy) {
    const primary = hierarchy.groups.get(component.name)!.anchor;
    const unit = (component.radius * sun) / AU_KM;
    const neighbors = hierarchy.data.stars
      .filter((s) => s !== component && s.radius)
      .map((s) => ({
        star: componentStyle(s),
        luminosity: stellarLuminosity(s),
        radius: s.radius! / component.radius!,
        separation: hierarchy.groups.get(s.name)!.anchor.distanceTo(primary) / unit,
      }))
      .sort((a, b) => a.separation - b.separation);
    const other = neighbors[0];
    // The second star lies behind the subject. Both must fit well
    // outside the camera's near plane throughout the arc.
    if (
      other &&
      other.radius > 0.06 &&
      other.radius < 8 &&
      other.separation > 10 * (1 + other.radius) &&
      other.separation < 1e6
    ) {
      return {
        companions: [{ ...other, position: new Vector3(0, 0, -other.separation) }],
        transit: { binary: true, separation: other.separation, radius: other.radius },
      };
    }
  }
  if (!host) return solo;
  if (!planet) {
    if (!host.radius || hierarchy || path === 0) return solo;
    const tracks = system.orbits.filter((o) => o.planet.radius);
    if (!tracks.length) return solo;
    const track = tracks[seed % tracks.length];
    const radius = (track.planet.radius! * earth) / (host.radius * sun);
    const separation = (orbitPosition(track, jd).length() * AU_KM) / (host.radius * sun);
    if (radius < 0.003 || radius > 0.38 || separation < 4 || separation > 5000) return solo;
    return {
      companions: [{ planet: track.planet, radius, position: new Vector3(0, 0, separation) }],
      transit: { separation, radius },
    };
  }
  if (!planet.radius || (!planet.circumbinary && path !== 4)) return solo;
  const track = system.orbits.find((o) => o.planet === planet);
  if (!track) return solo;
  const unit = (planet.radius * earth) / AU_KM;
  const stars = hierarchy
    ? hierarchy.data.stars.map((s) => ({
        star: componentStyle(s),
        luminosity: stellarLuminosity(s),
        anchor: hierarchy.groups.get(s.name)!.anchor,
      }))
    : [{ star: host, luminosity: 1, anchor: new Vector3() }];
  // Select a view of the paired stars near conjunction where both can
  // rise above the limb. Preserve their relative directions and sizes.
  for (let i = 0; i < (planet.circumbinary ? 48 : 1); i++) {
    const time = jd + (i * track.period) / 48;
    hierarchy?.update(time);
    const pos = orbitPosition(track, time);
    if (hierarchy) pos.add(hierarchy.parent.get(planet)!.anchor);
    const lights = stars
      .filter((s) => s.star.radius)
      .map(({ star, luminosity, anchor }) => ({
        star,
        luminosity,
        radius: (star.radius! * sun) / (unit * AU_KM),
        position: anchor.clone().sub(pos).divideScalar(unit),
      }))
      .filter((s) => s.position.length() > s.radius + 1 && s.position.length() < 30000)
      .sort((a, b) => b.luminosity / b.position.lengthSq() - a.luminosity / a.position.lengthSq());
    if (!lights.length) return solo;
    const [a, b] = lights;
    const apparent = a.radius / a.position.length();
    if (apparent < 0.00075 || apparent > 0.18) return solo;
    const forward = a.position.clone().normalize();
    let right = new Vector3(1, 0, 0);
    let extent = apparent * 2;
    if (b && planet.circumbinary) {
      const separation = a.position.angleTo(b.position);
      if (separation > 0.145 || separation < apparent + b.radius / b.position.length()) continue;
      const direction = b.position.clone().normalize();
      right = direction.clone().sub(forward).normalize();
      forward.lerp(direction, 0.5).normalize();
      extent += separation;
    } else if (Math.abs(forward.x) > 0.95) right.set(0, 1, 0);
    const up = forward.clone().cross(right).normalize();
    const basis = new Matrix4().makeBasis(up.clone().cross(forward), up, forward).transpose();
    for (const light of lights) light.position.applyMatrix4(basis);
    return { companions: lights, sunrise: Math.min(64, Math.max(4, 0.85 / extent)) };
  }
  return solo;
}
