import { eccentricAnomaly, meanAnomaly, type KeplerPath } from './exoDynamics.ts';
import { componentLabel, type Hierarchy, type Scope } from './multipleSystems.ts';
import { AU_KM } from './solarData.ts';

// A local planet view uses the shortest fitted period in that subsystem.
// The outer view of a triple follows the two subsystem centers.
export function previewTarget(model: Hierarchy, scope?: Scope) {
  const group = scope?.group ?? model.root;
  if (scope?.kind === 'planets') {
    const path = group.orbits.find((o) => o.period === scope.period)!;
    return {
      path,
      label: path.planet.name,
      description: group.name + ' to ' + path.planet.name,
      illustrative: !path.phaseKnown,
    };
  }
  const { primary, secondary, orbit } = group.pair!;
  return {
    path: group.path!,
    label: componentLabel(model.data, primary) + ' to ' + componentLabel(model.data, secondary),
    description: primary + ' to ' + secondary + ' (subsystem centers)',
    illustrative: !!orbit.illustrative,
  };
}

const tau = Math.PI * 2;
const turn = (x: number) => x - Math.floor(x);

export function previewSample(path: KeplerPath, jd: number, fraction: number) {
  const { axis, ecc, period } = path;
  const start = meanAnomaly(path, jd) / tau;
  const E = eccentricAnomaly(meanAnomaly(path, jd, fraction * period), ecc);
  const c = Math.cos(E);
  const radius = 1 - ecc * c;
  // Differentiate the fitted ellipse using its own period. The adopted
  // masses need not reproduce the reported period and semimajor axis.
  const speed = ((tau * axis) / period) * Math.sqrt((1 + ecc * c) / radius);
  return {
    x: c - ecc,
    y: Math.sqrt(1 - ecc * ecc) * Math.sin(E),
    separation: axis * radius,
    speed: (speed * AU_KM) / 86400,
    closest: ecc ? turn(-start) : null,
    farthest: ecc ? turn(0.5 - start) : null,
  };
}
