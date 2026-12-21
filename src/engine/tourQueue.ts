import type { TourDestination } from './tourCatalog.ts';
import { readPreference, writePreference, type PreferenceStore, type TourProgressKey } from './preferences.ts';

type Subject = Pick<TourDestination, 'id' | 'system' | 'kind' | 'featured'>;
type Progress = {
  catalog: number;
  seed: number;
  start: number;
  cursor: number;
  path: number;
  incoming?: number;
};
type Stop = { index: number; seed: number; path: number };
const range = 2 ** 32;

// MurmurHash3 finalizer, a permutation of 32-bit integers. Different stops
// in one tour always get different camera seeds, including after a reload.
function mix(x: number) {
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

export function tourOrder(catalog: readonly Subject[], seed: number) {
  const random = () => {
    seed = (seed + 0x9e3779b9) >>> 0;
    return mix(seed) / range;
  };
  const groups: Record<Subject['kind'], number[]> = { star: [], planet: [], moon: [], belt: [] };
  catalog.forEach(({ kind }, index) => {
    const group = groups[kind];
    const last = group.length;
    const j = Math.floor(random() * (last + 1));
    group.push(index);
    [group[j], group[last]] = [group[last], group[j]];
  });

  // Jitter each stop within its own slice of the tour. Mix worlds first,
  // then interleave the stars so neither dominates long stretches.
  const interleave = (...groups: number[][]) =>
    groups
      .flatMap((group) => group.map((index, i) => ({ index, t: (i + random()) / group.length })))
      .sort((a, b) => a.t - b.t)
      .map(({ index }) => index);
  const order = interleave(groups.star, interleave(groups.planet, groups.moon, groups.belt));
  if (catalog.every((d) => d.system === catalog[0].system)) return order;
  // The deck can start anywhere. Repair adjacent siblings, including the
  // join, with a nearby swap that doesn't introduce new conflicts.
  const n = order.length;
  const system = (i: number) => catalog[order[(i + n) % n]].system;
  for (let i = 0; i < n; i++) {
    if (system(i) !== system(i - 1)) continue;
    for (let j = i + 1; j < i + Math.min(n - 1, 64); j++) {
      if (system(i) === system(j) || system(i) === system(j + 1)) continue;
      if (j > i + 1 && (system(i) === system(j - 1) || system(j) === system(i + 1))) continue;
      [order[i], order[j % n]] = [order[j % n], order[i]];
      break;
    }
  }
  return order;
}

function resume(
  checkpoint: string | null,
  subjects: readonly Subject[],
  random: () => number,
): Progress {
  // Changes to grouping or catalog order invalidate the saved permutation.
  let catalog = 2166136261;
  for (const { id, system, kind } of subjects) {
    for (const c of `${id}|${system}|${kind}\n`) catalog = Math.imul(catalog ^ c.charCodeAt(0), 16777619);
  }
  const valid = (n: number, end: number) => Number.isInteger(n) && n >= 0 && n < end;
  try {
    const saved = JSON.parse(checkpoint ?? 'null');
    if (
      saved?.catalog === catalog &&
      valid(saved.seed, range) &&
      valid(saved.start, subjects.length) &&
      valid(saved.cursor, subjects.length + 1) &&
      valid(saved.path, 5) &&
      (saved.incoming === undefined || valid(saved.incoming, 5))
    )
      return saved;
  } catch {
    // Storage may be blocked, or the saved record damaged.
  }
  return { catalog, seed: Math.floor(random() * range), start: 0, cursor: 0, path: -1 };
}

function draw(order: number[], state: Progress): Stop {
  const index = order[(state.start + state.cursor) % order.length];
  const seed = mix(state.seed + state.cursor++);
  const path = Math.floor((mix(~seed) / range) * (state.path < 0 ? 5 : 4));
  state.path = state.path >= 0 && path >= state.path ? path + 1 : path;
  return { index, seed, path: state.path };
}

export class TourQueue {
  readonly subjects: readonly TourDestination[];
  private storage?: PreferenceStore | null;
  private key: TourProgressKey;
  private progress: Progress;
  private order: number[];
  // Browsing history never moves the saved cursor back or draws a new shot.
  private history: Stop[] = [];
  private current = -1;

  constructor(
    subjects: readonly TourDestination[],
    storage?: PreferenceStore | null,
    random = Math.random,
    key: TourProgressKey = 'tour.v1',
  ) {
    if (!subjects.length) throw new Error('No screensaver destinations');
    this.subjects = subjects;
    this.storage = storage;
    this.key = key;
    this.progress = resume(readPreference(key, storage), subjects, random);
    this.order = tourOrder(subjects, this.progress.seed);
    const state = this.progress;
    if (state.cursor) {
      // Rebuild visited shots from the small checkpoint. Each camera path
      // depends on its predecessor, including the one before a reshuffle.
      const replay = { ...state, cursor: 0, path: state.incoming ?? -1 };
      while (replay.cursor < state.cursor) this.history.push(draw(this.order, replay));
      this.current = state.cursor - 1;
      // Older checkpoints only stored the final path.
      this.history[this.current].path = state.path;
    } else {
      const openings: number[] = [];
      this.order.forEach((index, i) => {
        if (subjects[index].featured) openings.push(i);
      });
      state.start = openings[Math.floor(random() * openings.length)] ?? 0;
    }
  }

  private reshuffle() {
    const state = this.progress;
    const n = this.order.length;
    // Keep the preceding shuffle available without accumulating every tour.
    this.history = this.history.slice(-n);
    state.incoming = state.path;
    const last = this.order[(state.start + n - 1) % n];
    const recent = new Set<number>();
    for (let i = 1; i <= Math.min(64, Math.floor(Math.sqrt(n))); i++) {
      recent.add(this.order[(state.start + n - i) % n]);
    }
    state.seed = (state.seed + 0x6d2b79f5) >>> 0;
    this.order = tourOrder(this.subjects, state.seed);
    // Find a rotation that avoids the previous tour's tail. Only the
    // rotation and seed need saving, even for tens of thousands of stops.
    let best = -1;
    for (let i = 0; i < n; i++) {
      const index = this.order[i];
      if (index === last && n > 1) continue;
      let gap = 0;
      while (gap < recent.size && !recent.has(this.order[(i + gap) % n])) gap++;
      const different = this.subjects[index].system !== this.subjects[last].system;
      const score = gap + (different ? recent.size + 1 : 0);
      if (score > best) {
        state.start = i;
        best = score;
        if (different && gap === recent.size) break;
      }
    }
    state.cursor = 0;
  }

  previous() {
    if (this.current > 0) return this.history[--this.current];
  }

  next() {
    if (this.current + 1 < this.history.length) return this.history[++this.current];
    const state = this.progress;
    if (state.cursor === this.order.length) this.reshuffle();
    const stop = draw(this.order, state);
    this.current = this.history.push(stop) - 1;
    writePreference(this.key, JSON.stringify(state), this.storage);
    return stop;
  }
}
