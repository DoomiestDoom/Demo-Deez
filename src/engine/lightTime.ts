import type { Vector3 } from 'three';
import { KM_PER_UNIT } from './solar.ts';
import type { SolarReading } from '../types.ts';

type Body = { id: number; name: string; solarIndex?: number; pos: Vector3 };

// Use the active geometric positions, including any edits. A display radius,
// renamed sandbox body or a missing planet must not change the origin.
export function solarReadings(bodies: readonly Body[]): SolarReading[] {
  const earth = bodies.find((b) => b.solarIndex === 3);
  const readings: SolarReading[] = [];
  for (const { id, name, solarIndex: index, pos } of bodies) {
    if (index === undefined) continue;
    const km = earth && index !== 3 ? pos.distanceTo(earth.pos) * KM_PER_UNIT : 0;
    readings.push({ id, name, index, earthKm: km > 0 && Number.isFinite(km) ? km : undefined });
  }
  return readings;
}

export const lightSeconds = (km: number) => km / 299792.458;

export function formatDelay(seconds: number) {
  if (seconds < 10) return seconds.toFixed(2) + ' s';
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor(rounded / 60) % 60;
  return (
    (hours ? hours + ' h ' : '') +
    (hours || minutes ? minutes + ' min ' : '') +
    (rounded % 60) + ' s'
  );
}

// The Moon plays at real speed. For longer trips pick a readable time scale
// that keeps the complete demonstration under eight seconds.
export function pulseRate(oneWay: number) {
  const minimum = Math.max(1, (2 * oneWay) / 8);
  const unit = 10 ** Math.floor(Math.log10(minimum));
  return [1, 2, 5, 10].find((n) => n * unit >= minimum)! * unit;
}
