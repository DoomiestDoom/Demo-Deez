import type { CatalogFocus } from '../types.ts';
import { solarClock } from './calendar.ts';
import { catalogTitle } from './catalog.ts';
import { isEngulfed } from './liveSun.ts';
import { pace } from './presets.ts';
import type { Snapshot } from './snapshots.ts';
import { DAYS_PER_UNIT, solarDate } from './solar.ts';
import { SOLAR_DATA } from './solarData.ts';

export function elapsedClock(seconds: number) {
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':');
}

function catalogFocus({ group, center, name, system, satellite, closeUp }: CatalogFocus) {
  if (center && typeof group === 'number') {
    if (group === 0) return 'Solar barycenter';
    if (group === 3) return 'Earth & Moon';
    return SOLAR_DATA[group].name + (name ? ' & ' + name : ' system');
  }
  if (satellite === 'Companion') return name + ' companion';
  if (satellite) return closeUp ? satellite : name + ' & ' + satellite;
  if (system && !closeUp) return name + ' system';
  return name || catalogTitle(group);
}

// Orthographic top view. Fit each checkpoint independently, keeping both
// axes on the same scale. Marker sizes identify classes, not physical radii.
const radii = { asteroid: 1.5, moon: 2, planet: 2.5, giant: 3.5, star: 5, blackhole: 5 };

export function checkpointView(state: Snapshot) {
  const { preset, simTime, catalog, selectedBodyId } = state;
  const day = simTime * DAYS_PER_UNIT;
  const time = preset === 'solar'
    ? solarDate(simTime) + (day < 1e10 ? ' ' + solarClock(day) + ' TDB' : '')
    : elapsedClock(simTime / pace(preset)) + ' elapsed';
  const bodies = state.reference
    ? state.bodies.filter((b) => !isEngulfed(b.solarIndex!, day))
    : state.bodies;
  const focus = catalog ? catalogFocus(catalog) : bodies.find((b) => b.id === selectedBodyId)?.name;
  if (!bodies.length) return { time, focus, dots: [] };

  const xs = bodies.map((b) => b.pos[0]);
  const zs = bodies.map((b) => b.pos[2]);
  const left = Math.min(...xs), top = Math.min(...zs);
  const width = Math.max(...xs) - left, height = Math.max(...zs) - top;
  const span = Math.max(width, height) || 1;
  const dots = bodies.map(({ id, pos, color, bodyClass }) => ({
    id, color, radius: radii[bodyClass], selected: id === selectedBodyId,
    x: 80 + ((pos[0] - left - width / 2) / span) * 138,
    y: 80 + ((pos[2] - top - height / 2) / span) * 138,
  }));
  // A small selected world can overlap its star at this scale.
  dots.sort((a, b) => Number(a.selected) - Number(b.selected) || a.radius - b.radius);
  return { time, focus, dots };
}
