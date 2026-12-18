import hosts from './satelliteHosts.json' with { type: 'json' };
import catalog from './beltCatalog.json' with { type: 'json' };
import distant from './distantTnos.json' with { type: 'json' };

// Heliocentric J2000 ecliptic elements. Angles are radians, positions in AU.
// The reference mean anomaly is for 2026-01-01 00:00 TDB. Propagate by adding
// elapsed TDB days times meanMotion, then solve Kepler's equation.
export type BeltOrbit = readonly [
  name: string, // IAU name, or the primary designation for unnamed objects
  diameterKm: number | null,
  aAU: number,
  eccentricity: number,
  inclination: number,
  node: number,
  perihelionArgument: number,
  meanAnomaly: number,
  meanMotion: number, // radians/day
];

// Generated and checked by scripts/update-belts.mjs. The first four objects
// in each set use Horizons at the reference epoch. The rest use SBDB orbits.
export const MAIN_BELT = catalog.main as unknown as readonly BeltOrbit[];
export const KUIPER_BELT = catalog.kuiper as unknown as readonly BeltOrbit[];
// Separate Horizons landmarks beyond the Kuiper sample. See --distant in
// scripts/update-belts.mjs for the measured and modeled size estimates.
export const DISTANT_TNOS = distant as unknown as readonly BeltOrbit[];
export const SATELLITE_HOSTS = hosts as unknown as readonly BeltOrbit[];
