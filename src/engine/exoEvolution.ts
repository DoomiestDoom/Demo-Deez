import { Vector3 } from 'three';
import { MAX_DAY } from './calendar.ts';
import { orbitPosition } from './exoDynamics.ts';
import type { Planet } from './exoplanets.ts';
import type { VisitSystem } from './multipleSystems.ts';
import { evolutionFor } from './stellarEvolution.ts';
import { stellarAt } from './stellarTracks.ts';
import { SYSTEM_EPOCH_JD } from './stellarTravel.ts';
import { DAYS_PER_GYR, windOrbit } from './windOrbit.ts';

type PlanetState = {
  scale: number;
  axis: number;
  period: number;
  relative: Vector3;
  unavailable?: 'Engulfed' | 'Wind too rapid';
};

// Prepare only once per visit. The standalone evolution explorer can show
// analogues with inferred ages, but these cannot be tied to a calendar year.
export function visitEvolution(system: VisitSystem) {
  if (system.hierarchy || system.host.stars !== 1 || system.host.planets.some((p) => p.circumbinary)) return;
  const model = evolutionFor({ system });
  if (!model?.ageKnown || model.mismatch || model.star.estimatedMass || model.reference.age > 13.8) return;
  const { track, reference } = model;
  const orbits = system.orbits.map((orbit) => {
    const p = model.planets.find((p) => p.name === orbit.planet.name)!;
    return { orbit, p, wind: windOrbit(track, reference, p.mass, p.period) };
  });
  return (days: number) => {
    // Keep the fitted catalog positions, temperatures and radii at ordinary dates.
    if (days <= MAX_DAY) return;
    const age = reference.age + days / DAYS_PER_GYR;
    const star = stellarAt(track, age);
    const planets = new Map<Planet, PlanetState>();
    const host = new Vector3();
    let mass = star.mass,
      reflexCount = 0,
      engulfed = 0,
      uncertain = 0;
    for (const { orbit, p, wind } of orbits) {
      const { scale, phaseDays } = wind(days);
      const relative = orbitPosition(orbit, SYSTEM_EPOCH_JD + phaseDays).multiplyScalar(scale);
      // A loss of model validity before contact precludes predicting contact.
      const unavailable =
        p.limit <= p.engulfed && star.age >= p.limit
          ? 'Wind too rapid'
          : star.age >= p.engulfed
            ? 'Engulfed'
            : undefined;
      planets.set(orbit.planet, {
        scale,
        axis: orbit.axis * scale,
        period: orbit.period * scale ** 2,
        relative,
        unavailable,
      });
      if (unavailable === 'Engulfed') engulfed++;
      else if (unavailable) uncertain++;
      else if (p.mass) {
        mass += p.mass;
        host.addScaledVector(relative, -p.mass);
        reflexCount++;
      }
    }
    host.divideScalar(mass);
    const active = planets.size - engulfed - uncertain;
    return {
      star,
      host,
      planets,
      active,
      reflexCount,
      engulfed,
      uncertain,
      ended: age >= track.points.at(-1)!.age,
    };
  };
}
export type VisitEvolution = NonNullable<ReturnType<typeof visitEvolution>>;
export type VisitEpoch = NonNullable<ReturnType<VisitEvolution>>;
