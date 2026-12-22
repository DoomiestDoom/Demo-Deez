import { Vector3 } from 'three';
import type { CatalogGroup } from '../types.ts';
import {
  fromElements,
  orbitAt,
  orbitShape,
  osculatingElements,
  satellitePosition,
  catalogEntries,
  type CatalogEntry,
} from './catalog.ts';
import { allSpeeds, MAX_DAY, ONE_YEAR, regularSpeeds } from './calendar.ts';
import { AU_KM, SOLAR_DATA } from './solarData.ts';
import { DAYS_PER_SECOND, KM_PER_UNIT } from './solar.ts';
import {
  FUTURE_ANCHOR_END,
  solarAge,
  solarSample,
  solarWindTrack,
  watchDay,
  watchStart,
  watchTrack,
} from './liveSun.ts';
import { windOrbit } from './windOrbit.ts';
import { CHARON_GM, PLUTO_GM, plutoPosition, plutoBarycenter, isPlutoDate } from './pluto.ts';
import catalog from './tnoSatellites.json' with { type: 'json' };
import solutions from './tnoOrbits.json' with { type: 'json' };

type Companion = (typeof catalog)[number];
export interface Member {
  name: string;
  radiusKm: number | null;
  axisKm: number | null;
  periodDays: number | null;
  id?: number;
  orbit?: CatalogEntry;
  ambiguous?: boolean;
  relativeToInnerPair?: boolean;
  record?: Companion;
}

export interface MoonSystem {
  host: CatalogEntry;
  primary: Member;
  moons: Member[];
}

// Mean distances and periods from PLU060. They describe the paths in the
// inspector only. The animation evaluates the full position series instead.
const pluto: Member[] = [
  { name: 'Pluto', id: 999, radiusKm: 1188.3, axisKm: 2131.51, periodDays: 6.38722211 },
  { name: 'Charon', id: 901, radiusKm: 606, axisKm: 17464.25, periodDays: 6.38722211 },
  { name: 'Styx', id: 905, radiusKm: 5.2, axisKm: 42409.58, periodDays: 20.16188663 },
  { name: 'Nix', id: 902, radiusKm: 18, axisKm: 48689.08, periodDays: 24.85472238 },
  { name: 'Kerberos', id: 904, radiusKm: 6, axisKm: 57747.65, periodDays: 32.16799272 },
  { name: 'Hydra', id: 903, radiusKm: 18.5, axisKm: 64719.93, periodDays: 38.20202466 },
];

const systems = new Map<string, MoonSystem>();
export function systemFor(name?: string) {
  if (!name) return;
  if (!systems.size) {
    for (const host of catalogEntries('kuiper')) {
      if (host.name === 'Pluto') {
        systems.set(host.name, { host, primary: pluto[0], moons: pluto.slice(1) });
        continue;
      }
      const rows = byHost.get(host.name);
      if (!rows) continue;
      const primary = { name: host.name, radiusKm: host.radiusKm, axisKm: null, periodDays: null };
      systems.set(host.name, { host, primary, moons: rows.map(member) });
    }
  }
  return systems.get(name);
}

const byHost = new Map<string, Companion[]>();
for (const row of catalog) {
  if (!byHost.has(row.host)) byHost.set(row.host, []);
  byHost.get(row.host)!.push(row);
}

function member(record: Companion): Member {
  const { moon: name, diameterKm } = record;
  const fit = solutions.find((row) => row.host === record.host && row.moon === name);
  const result: Member = {
    name,
    radiusKm: diameterKm && diameterKm / 2,
    record,
    axisKm: fit?.axisKm ?? record.axisKm,
    periodDays: fit?.periodDays ?? record.periodDays,
  };
  if (fit) {
    result.orbit = fromElements(
      [
        name,
        diameterKm,
        fit.axisKm / AU_KM,
        fit.eccentricity,
        fit.inclination,
        fit.node,
        fit.argument,
        fit.phase,
        (2 * Math.PI) / fit.periodDays,
      ],
      fit.source,
      true,
    );
    result.orbit.massFraction = fit.massFraction ?? 0;
    result.ambiguous = fit.ambiguous;
    result.relativeToInnerPair = fit.relativeToInnerPair;
  }
  return result;
}

export function hasPath(m: Member) {
  return !!(m.id || m.orbit);
}

const companionSpeeds = allSpeeds.filter((rate) => rate >= regularSpeeds[0] && rate <= ONE_YEAR);

// Aim for the familiar Pluto–Charon playback time. Compare factors so
// half and twice the target speed count as equally far from it.
export function companionPlayback(periodDays: number, reference: boolean) {
  const target = periodDays / (16 * DAYS_PER_SECOND);
  const rates = reference ? companionSpeeds : regularSpeeds;
  const error = (rate: number) => Math.abs(Math.log(rate / target));
  const rate = rates.reduce((best, r) => error(r) < error(best) ? r : best);
  const daysPerSecond = rate * DAYS_PER_SECOND;
  return { rate, daysPerSecond, seconds: periodDays / daysPerSecond };
}

export function companionList() {
  const rows = systemFor('Pluto')!.moons.map((moon) => ({ host: 'Pluto', moon }));
  for (const record of catalog) {
    const moon = systemFor(record.host)?.moons.find((m) => m.record === record) ?? member(record);
    rows.push({ host: record.host, moon });
  }
  return rows;
}

// Continue Pluto's heliocentric orbit from the final DE440 state. A
// second-order backward difference at half-day intervals estimates km/s
// without extrapolating the Fourier series across the calendar boundary.
let plutoOrbit: CatalogEntry | undefined;
export function catalogOrbit(entry: CatalogEntry, day: number) {
  if (entry.name !== 'Pluto' || day <= MAX_DAY) return entry;
  if (!plutoOrbit) {
    const r = plutoBarycenter(MAX_DAY);
    const v = r
      .clone()
      .multiplyScalar(3)
      .addScaledVector(plutoBarycenter(MAX_DAY - 0.5), -4)
      .add(plutoBarycenter(MAX_DAY - 1))
      .divideScalar(86400);
    const mu = SOLAR_DATA[0].gm + PLUTO_GM + CHARON_GM;
    const elements = osculatingElements(r, v, mu);
    const periodDays = (2 * Math.PI * Math.sqrt(elements.axisKm ** 3 / mu)) / 86400;
    plutoOrbit = { ...entry, ...elements, periodDays };
  }
  return plutoOrbit;
}

// Match the ellipses in the 3D view. Only Pluto changes elements at the
// calendar boundary. Keep both lists stable while the clock is running.
let continuedKuiper: CatalogEntry[] | undefined;
export function catalogEllipses(group: CatalogGroup, day: number): readonly CatalogEntry[] {
  const entries = catalogEntries(group);
  if (group !== 'kuiper' || day <= MAX_DAY) return entries;
  return (continuedKuiper ??= entries.map((entry) => catalogOrbit(entry, day)));
}

// All belt objects are test particles, so they share the same integrated
// mean-motion factor. Use a period longer than the calendar here and reduce
// by each object's own period in orbitAt rather than building thousands of
// identical mass histories. Only the displayed phase is slowed during Watch.
const beltClock = windOrbit(solarWindTrack, solarWindTrack.points[0], 0, 1e20);
const watchClock = windOrbit(watchTrack, watchTrack.points[0], 0, 1e20);
export interface BeltMotion {
  phaseDay: number;
  scale: number;
}
export function beltMotion(day: number, reference: boolean, watchSun: boolean): BeltMotion | undefined {
  if (!reference || day <= FUTURE_ANCHOR_END) return;
  const phase = watchSun
    ? watchClock(watchDay(solarAge(day)) - watchStart)
    : beltClock(day - FUTURE_ANCHOR_END);
  return {
    phaseDay: FUTURE_ANCHOR_END + phase.phaseDays,
    scale: solarWindTrack.points[0].mass / solarSample(day).mass,
  };
}

// Transform only the heliocentric orbit. All moon orbits, including those
// about the Pluto barycenter, remain local to their own host.
export function catalogPosition(
  entry: CatalogEntry,
  day: number,
  out = new Vector3(),
  belt?: BeltMotion,
): Vector3 {
  if (belt && !entry.moonId) return catalogPosition(entry, belt.phaseDay, out).multiplyScalar(belt.scale);
  if (entry.name === 'Pluto') {
    if (day > MAX_DAY) return orbitAt(catalogOrbit(entry, day), day - MAX_DAY, out);
    if (isPlutoDate(day)) return plutoBarycenter(day, out).divideScalar(KM_PER_UNIT);
  }
  return satellitePosition(entry, day, out);
}

export function pairCenter(day: number) {
  return plutoPosition(999, day).lerp(plutoPosition(901, day), CHARON_GM / (PLUTO_GM + CHARON_GM));
}

// Orbital fits describe the companion relative to the primary. Shift both
// only where the mass ratio is constrained. Never infer mass from brightness.
export function localKm(system: MoonSystem, member: Member, day: number) {
  if (member.id) return plutoPosition(member.id, day);
  if (member !== system.primary && !member.orbit) throw new Error('Missing mutual orbit');
  const point = member.orbit ? orbitAt(member.orbit, day) : new Vector3();
  // The outer Lempo fit is already relative to the inner barycenter.
  if (member.relativeToInnerPair) return point.multiplyScalar(KM_PER_UNIT);
  for (const moon of system.moons) {
    if (moon.orbit?.massFraction) point.addScaledVector(orbitAt(moon.orbit, day), -moon.orbit.massFraction);
  }
  return point.multiplyScalar(KM_PER_UNIT);
}

// Use the same origin for the moving mark and the fitted limits. Paha's
// separation is measured from the center of mass of the inner pair.
export function companionRange(moon: Member, day: number) {
  if (!moon.orbit) return;
  const distanceKm = orbitAt(moon.orbit, day).length() * KM_PER_UNIT;
  const { nearestKm, farthestKm } = orbitShape(moon.orbit);
  const span = farthestKm - nearestKm;
  const fraction = span ? Math.max(0, Math.min(1, (distanceKm - nearestKm) / span)) : 0;
  return { distanceKm, nearestKm, farthestKm, fraction };
}
