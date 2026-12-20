import { describeOrbit, type Particle } from './physics.ts';
import { DAYS_PER_UNIT } from './solar.ts';

type Body = Omit<Particle, 'acc'>;

// The Solar System inspector must measure and change velocity in the same frame.
export function inspectorPrimary<T extends Body>(body: T, bodies: readonly T[]): T | null {
  // Near Earth the Moon orbits Earth despite the stronger direct pull of the Sun.
  if (body.solarIndex === 9) {
    const earth = bodies.find((other) => other.solarIndex === 3);
    if (earth && body.pos.distanceTo(earth.pos) < 0.2) return earth;
  }
  // Ignore lighter passersby, but allow equal partners in the figure eight.
  let primary: T | null = null;
  let strongest = 0;
  for (const candidate of bodies) {
    if (candidate === body || candidate.mass < body.mass) continue;
    const pull = candidate.mass / Math.max(1.5, candidate.pos.distanceToSquared(body.pos));
    if (pull > strongest) {
      strongest = pull;
      primary = candidate;
    }
  }
  return primary;
}

function startsWithKick(body: Body, primary: Body | null, factor: number) {
  return !primary && body.vel.lengthSq() < 0.01 && factor > 1;
}

export function nudgeVelocity(body: Body, primary: Body | null, factor: number) {
  const velocity = body.vel.clone();
  if (primary) return velocity.sub(primary.vel).multiplyScalar(factor).add(primary.vel);
  // Preserve the original push for a nearly stationary central body.
  if (startsWithKick(body, primary, factor)) return velocity.set(4, 0, 0);
  return velocity.multiplyScalar(factor);
}

export type OrbitEllipse = { a: number; b: number; offset: number; angle: number };
type Change = {
  speed: number;
  kick: boolean;
  periodDays?: number;
  warning?: 'escape' | 'contact';
  ellipse?: OrbitEllipse;
};

export function speedPreview(
  body: Body,
  primary: Body | null,
  G: number,
  current = primary && describeOrbit(body.pos, body.vel, body.mass, primary, G),
) {
  // Kepler ellipses apply to the physical Solar System bodies. For softened
  // sandbox primaries, show just the speed the control will actually set.
  const r = primary && body.pos.clone().sub(primary.pos);
  const inbound = primary && r && r.dot(body.vel.clone().sub(primary.vel)) < 0;
  const ellipse = (orbit: typeof current): OrbitEllipse | undefined => {
    if (!r || !orbit || orbit.state === 'escape' || orbit.eccentricity >= 1 || !orbit.period) return;
    const { axis: a, eccentricity: e, eccentricityVector } = orbit;
    // Look down on the orbital plane with the body to the right of the
    // focus. Outbound motion puts periapsis below that line in SVG.
    return {
      a,
      b: a * Math.sqrt(1 - e * e),
      offset: a * e,
      angle: (inbound ? -1 : 1) * eccentricityVector.angleTo(r) * 180 / Math.PI,
    };
  };
  const change = (factor: number): Change => {
    const velocity = nudgeVelocity(body, primary, factor);
    const result: Change = {
      speed: primary ? velocity.distanceTo(primary.vel) : velocity.length(),
      kick: startsWithKick(body, primary, factor),
    };
    if (!current || !r || primary?.solarIndex === undefined) return result;
    const orbit = describeOrbit(body.pos, velocity, body.mass, primary, G);
    if (!orbit) return result;
    const v = velocity.sub(primary.vel);
    const h2 = r.clone().cross(v).lengthSq();
    const periapsis = h2 / (G * (body.mass + primary.mass) * (1 + orbit.eccentricity));
    const contact = body.radius + primary.radius;
    // An outbound escape may have passed periapsis already.
    if (r.length() <= contact || (periapsis <= contact && (orbit.state !== 'escape' || inbound)))
      result.warning = 'contact';
    else if (orbit.state === 'escape') result.warning = 'escape';
    else if (orbit.period && Number.isFinite(orbit.period)) {
      result.periodDays = orbit.period * DAYS_PER_UNIT;
      result.ellipse = ellipse(orbit);
    }
    return result;
  };
  return {
    current: primary?.solarIndex !== undefined ? ellipse(current) : undefined,
    prograde: change(1.1),
    brake: change(0.9),
  };
}
