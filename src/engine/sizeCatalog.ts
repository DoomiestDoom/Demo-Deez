import { componentStyle } from './exoArt.ts';
import { planetLabels, type Host, type Planet } from './exoplanets.ts';
import { multipleFor } from './multipleSystems.ts';
import type { Component } from './multipleTypes.ts';
import { SOLAR_DATA } from './solarData.ts';
import { catalogKey, STARS } from './stars.ts';
import { stellarParameters } from './stellarParameters.ts';
import { fromStar } from './stellarTravel.ts';
import { getTourCatalog } from './tourCatalog.ts';

export type SizeBody = {
  // Only the Solar System indices are stable across catalog revisions.
  index: number;
  name: string;
  radiusKm: number;
  detail: string;
  aliases: readonly string[];
} & (
  | { kind: 'solar' }
  | { kind: 'planet'; planet: Planet }
  | { kind: 'star'; star: Pick<Host, 'name' | 'spectral' | 'temperature' | 'radius'> }
);

const local: SizeBody[] = SOLAR_DATA.map(({ name, radiusKm }, index) => ({
  index, name, radiusKm, kind: 'solar', detail: 'Solar System',
  aliases: index === 0 ? ['Sol'] : index === 3 ? ['Terra'] : index === 9 ? ['Luna', 'The Moon'] : [],
}));

// Catalog Earth units follow exoScene.ts. The Solar System comparison
// itself keeps Earth's mean radius, not the nominal equatorial radius.
const earthKm = 6378.1;
const sunKm = SOLAR_DATA[0].radiusKm;
const featured = [
  'TRAPPIST-1 e', 'Proxima Centauri', 'Kepler-16 b', 'Sirius A', '55 Cnc e', 'Sirius B',
  'WASP-12 b', 'Betelgeuse', 'HD 189733 b', 'Alpha Centauri A', 'K2-18 b', 'TRAPPIST-1',
  'Kepler-37 b', 'Rigel', 'Kepler-22 b', 'Arcturus', 'HD 209458 b', 'Antares',
];

function buildCatalog() {
  // A familiar sky name can be an alias for just one component, e.g.
  // Sirius A. Don't give both members of the pair every alias.
  const labels = new Map<Component, string[]>();
  for (const sky of STARS) {
    const system = multipleFor(sky.name);
    if (!system) continue;
    const aliases = [sky.name, ...sky.aliases];
    const keys = aliases.map(catalogKey);
    const member = system.stars.find((s) => keys.includes(catalogKey(s.name)));
    if (member) labels.set(member, aliases);
  }

  // The flyby catalog already unifies stars with their planet-host and
  // multiple-system entries. Use only published or catalog-fitted radii.
  const extras: SizeBody[] = [];
  for (const d of getTourCatalog()) {
    if (d.system === 'Solar System') continue;
    const { planet, host, star, component, title: name } = d;
    if (planet && host) {
      if (planet.controversial || !planet.radius || planet.radius <= 0) continue;
      extras.push({
        index: 0, name, kind: 'planet', planet, radiusKm: planet.radius * earthKm,
        detail: 'Exoplanet · NASA Archive',
        aliases: planetLabels(host, planet).filter((alias) => alias !== name),
      });
      continue;
    }
    if (d.kind !== 'star') continue;
    // A circumbinary solution can name a pair, not an individual star.
    // The host list also contains substellar objects.
    if (!component && host) {
      if (host.mass != null && host.mass < 0.075) continue;
      if (host.planets.some((p) => p.circumbinary)) continue;
    }
    const field = !component && !host && star ? stellarParameters(fromStar(star).host) : null;
    const radius = component?.radius ?? host?.radius ?? field?.radius;
    if (!radius || radius <= 0) continue;
    const source = component ? 'Component fit' : host ? 'NASA Archive'
      : field?.massSource.startsWith('Gaia') ? 'Gaia DR3' : 'Literature';
    const aliases = new Set([
      ...(host ? [host.name, ...host.aliases] : []),
      ...(star ? [star.name, ...star.aliases] : []),
      ...(component ? labels.get(component) ?? [] : []),
    ]);
    aliases.delete(name);
    extras.push({
      index: 0, name, kind: 'star', radiusKm: radius * sunKm, aliases: [...aliases],
      detail: (component ? d.category : 'Star') + ' · ' + source,
      // Match the flyby's color palette even for components with no
      // spectral class. This is a visual choice only.
      star: component ? componentStyle(component) : {
        name, radius,
        temperature: host?.temperature ?? field?.temperature ?? null,
        spectral: host?.spectral ?? star?.spectral ?? null,
      },
    });
  }

  const order = new Map(featured.map((name, i) => [name, i]));
  const collator = new Intl.Collator('en-US', { numeric: true });
  extras.sort((a, b) => (order.get(a.name) ?? order.size) - (order.get(b.name) ?? order.size)
    || collator.compare(a.name, b.name));
  extras.forEach((body, i) => { body.index = i + local.length; });
  return [...local, ...extras];
}

let catalog: SizeBody[] | undefined;
let highlights: SizeBody[] | undefined;
let search: { body: SizeBody; name: string; aliases: string[] }[] | undefined;

export function sizeCatalog(): readonly SizeBody[] {
  return catalog ??= buildCatalog();
}

export function sizeBody(index: number): SizeBody {
  return local[index] ?? sizeCatalog()[index];
}

export function searchSizes(query: string, kind?: SizeBody['kind']): SizeBody[] {
  const raw = query.trim();
  if (!raw) {
    if (kind === 'solar') return local;
    if (kind) return sizeCatalog().filter((body) => body.kind === kind);
    // Keep familiar choices in reach and surface distant examples immediately.
    if (!highlights) {
      const extras = sizeCatalog().slice(local.length);
      highlights = [
        local[3], ...extras.slice(0, 2), local[0], ...extras.slice(2, 4),
        ...local.filter((body) => body.index !== 0 && body.index !== 3), ...extras.slice(4),
      ];
    }
    return highlights;
  }
  const term = catalogKey(raw);
  if (!term) return [];
  search ??= sizeCatalog().map((body) => ({
    body, name: catalogKey(body.name), aliases: body.aliases.map(catalogKey),
  }));
  const matches = Array.from({ length: 6 }, () => [] as SizeBody[]);
  for (const { body, name, aliases } of search) {
    if (kind && body.kind !== kind) continue;
    // Kepler-16 b is a planet, Kepler-16 B a star. Keep both searchable.
    if (name === term) matches[raw.at(-1) === body.name.at(-1) ? 0 : 1].push(body);
    else if (aliases.includes(term)) matches[2].push(body);
    else if (name.startsWith(term)) matches[3].push(body);
    else if (aliases.some((alias) => alias.startsWith(term))) matches[4].push(body);
    else if (name.includes(term) || aliases.some((alias) => alias.includes(term))) matches[5].push(body);
  }
  return matches.flat();
}
