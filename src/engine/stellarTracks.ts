import grids from './stellarGrid.json' with { type: 'json' };

/** Elapsed stellar age in Gyr. Mass, radius and bolometric luminosity in
 * solar units. Effective temperature in kelvin. See docs/stellar-tracks.md. */
export interface StellarSample {
  age: number;
  mass: number;
  radius: number;
  temperature: number;
  luminosity: number;
  stage: string;
}

export interface StellarTrack {
  initialMass: number;
  source: keyof typeof grids;
  points: StellarSample[];
}

export const minTrackMass = 0.08;
export const maxTrackMass = 300;
const stages: Record<number, string> = {
  [-1]: 'Pre-main sequence',
  0: 'Main sequence',
  2: 'Red giant',
  3: 'Core helium burning',
  4: 'Asymptotic giant',
  5: 'Thermal pulses',
  6: 'Post-AGB',
  7: 'White dwarf',
  9: 'Wolf–Rayet',
  10: 'Supergiant',
  11: 'Late burning',
};

// Decode only the selected mass and its neighbor. The generator stores the
// 23 bytes of each record in separate columns, grouped by byte position.
const decoded = new Map<string, number[][]>();
function readTrack(encoded: string) {
  const cached = decoded.get(encoded);
  if (cached) return cached;
  const raw = atob(encoded);
  const stride = 23;
  const count = raw.length / stride;
  const row = new DataView(new ArrayBuffer(stride));
  const points: number[][] = [];
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < stride; j++) row.setUint8(j, raw.charCodeAt(j * count + i));
    points.push([
      row.getUint16(20, true), // EEP
      row.getFloat64(0, true), // age in Gyr
      row.getInt32(8, true), // log10 mass fraction × 1e7
      row.getInt32(12, true), // log10 radius × 1e5
      row.getInt32(16, true), // log10 luminosity × 1e5
      row.getInt8(22), // phase
    ]);
  }
  decoded.set(encoded, points);
  return points;
}

const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const geometric = (a: number, b: number, f: number) => a * (b / a) ** f;

function sample(age: number, mass: number, radius: number, luminosity: number, stage: string): StellarSample {
  const temperature = 5772 * (luminosity / radius ** 2) ** 0.25;
  return { age, mass, radius, luminosity, temperature, stage };
}

/** Interpolate in elapsed time, stopping at either end of the calculated track. */
export function stellarAt(track: StellarTrack, age: number): StellarSample {
  if (Number.isNaN(age)) throw new RangeError('Invalid stellar age');
  const p = track.points;
  let i = 0,
    j = p.length - 1;
  if (age <= p[i].age) return p[i];
  if (age >= p[j].age) return p[j];
  while (j > i + 1) {
    const mid = (i + j) >> 1;
    if (p[mid].age <= age) i = mid;
    else j = mid;
  }
  const a = p[i],
    b = p[j];
  if (a.age === age) return a;
  const f = (age - a.age) / (b.age - a.age);
  return sample(
    age,
    geometric(a.mass, b.mass, f),
    geometric(a.radius, b.radius, f),
    geometric(a.luminosity, b.luminosity, f),
    a.stage,
  );
}

// Adjacent models retain different knots. Walk their union once, aligning
// equivalent evolutionary points (EEPs), so we never mix a main-sequence
// dwarf with a red giant simply because they have the same age.
function atKnot(rows: number[][], i: number, eep: number) {
  const b = rows[i];
  if (b[0] === eep) return b;
  const a = rows[i - 1];
  const f = (eep - a[0]) / (b[0] - a[0]);
  return [eep, mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f), mix(a[4], b[4], f), a[5]];
}

function solarCalibration(track: StellarTrack) {
  // The grid is solar-scaled, not an exact solar model. Anchor the present
  // Sun without shifting the predicted radii of giants or cooling remnants.
  const now = stellarAt(track, 4.57);
  const turnoff = track.points.find((p) => p.stage === 'Red giant')!;
  const index = track.points.findIndex((p) => p.age >= now.age);
  if (track.points[index].age !== now.age) track.points.splice(index, 0, now);
  track.initialMass /= now.mass;
  track.points = track.points.map((p) => {
    const t = Math.min(1, Math.max(0, (p.age - now.age) / (turnoff.age - now.age)));
    const weight = 1 - t * t * (3 - 2 * t);
    return sample(
      p.age,
      p.mass / now.mass,
      p.radius / now.radius ** weight,
      p.luminosity / now.luminosity ** weight,
      p.stage,
    );
  });
}

/** Set solar=true only for the actual Sun, with the one-solar-mass model. */
export function stellarTrack(initialMass: number, solar = false): StellarTrack {
  if (!(initialMass >= minTrackMass && initialMass <= maxTrackMass) || (solar && initialMass !== 1)) {
    throw new RangeError('No stellar evolution track for this mass');
  }
  const source = initialMass < 0.1 ? 'BHAC15' : 'MIST';
  const grid: Record<number, string> = grids[source];
  const masses = Object.keys(grid).map(Number);
  const n = masses.findIndex((key) => key / 100 >= initialMass);
  const hi = masses[n];
  const lo = hi / 100 === initialMass ? hi : masses[n - 1];
  const f = hi === lo ? 0 : Math.log(initialMass / (lo / 100)) / Math.log(hi / lo);
  const lower = readTrack(grid[lo]),
    upper = readTrack(grid[hi]);
  // Use the nearer model's labels, or the shorter model's branch at a grid boundary.
  const endA = lower.at(-1)![0],
    endB = upper.at(-1)![0];
  const useLowerPhase = endA === endB ? f <= 0.5 : endA < endB;
  const points: StellarSample[] = [];
  let i = 0,
    j = 0;
  // Stop at the last shared EEP if the brackets cover different endpoints.
  while (i < lower.length && j < upper.length) {
    const eep = Math.min(lower[i][0], upper[j][0]);
    const a = atKnot(lower, i, eep),
      b = atKnot(upper, j, eep);
    const phase = (useLowerPhase ? a : b)[5];
    const age = geometric(a[1], b[1], f);
    const mass = initialMass * 10 ** (mix(a[2], b[2], f) / 1e7);
    const radius = 10 ** (mix(a[3], b[3], f) / 1e5);
    const luminosity = 10 ** (mix(a[4], b[4], f) / 1e5);
    points.push(sample(age, mass, radius, luminosity, stages[phase]));
    if (lower[i][0] === eep) i++;
    if (upper[j][0] === eep) j++;
  }
  const track: StellarTrack = { initialMass, source, points };
  if (solar) solarCalibration(track);
  return track;
}
