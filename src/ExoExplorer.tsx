import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  Focus,
  Fullscreen,
  Info,
  Minimize,
  Orbit,
  Pause,
  Play,
  Search,
  Sun,
  Telescope,
  X,
} from 'lucide-react';
import {
  CATALOG_DATE,
  HOSTS,
  planetForQuery,
  searchHosts,
  type Host,
  type Planet,
} from './engine/exoplanets';
import { STARS, searchStars } from './engine/stars';
import {
  SYSTEM_EPOCH_JD,
  destination,
  multipleDestination,
  fromStar,
  coordinates,
  type Destination,
} from './engine/stellarTravel';
import { earthPerSun, orbitPosition, phaseUncertainty } from './engine/exoDynamics';
import {
  assembleVisit,
  componentLabel,
  planetHosts,
  multipleFor,
  searchMultiples,
  startingScope,
  type Hierarchy,
  type VisitSystem,
  type Scope,
} from './engine/multipleSystems';
import type { ExoScene, FocusBody } from './engine/exoScene';
import type { OrbitalEngine } from './engine/orbitalEngine';
import {
  dayOf,
  isoDay,
  solarClock,
  todayTDB,
  MAX_DAY,
  MIN_DAY,
  START_DATE,
  END_DATE,
} from './engine/calendar';
import { solarDate, DAYS_PER_UNIT } from './engine/solar';

const n = (value: number, digits = 4) => value.toLocaleString('en-US', { maximumSignificantDigits: digits });
const planetTotal = HOSTS.reduce((a, h) => a + h.planets.length, 0);
const count = (h: Host) => h.planets.length + ' ' + (h.planets.length === 1 ? 'planet' : 'planets');
const lengthLy = (d: Destination) => d.star?.distanceLy ?? d.host.distanceLy;
const distance = (d: Destination) => (lengthLy(d) ? n(lengthLy(d)!, 3) + ' ly' : 'Distance unknown');
const presets = [
  'TRAPPIST-1',
  'Kepler-16',
  'Proxima Cen',
  'Kepler-90',
  '55 Cnc',
  'HR 8799',
  'HD 209458',
  'Kepler-186',
  'Gliese 581',
  'TOI-700',
];
const short = (p: Planet, h: Host) =>
  p.name.startsWith(h.name + ' ') ? p.name.slice(h.name.length + 1) : p.name;
const groups = ['Highlights', 'Multiple stars', 'Nearest', 'Most planets', 'All stars'] as const;
type Filter = (typeof groups)[number];
const real = 1 / 86400;
const rates: [number, string][] = [
  [real, 'Real time'],
  [1 / 24, '1 hr/s'],
  [0.25, '6 hr/s'],
  [1, '1 d/s'],
  [10, '10 d/s'],
  [100, '100 d/s'],
  [365.25, '1 yr/s'],
  [3652.5, '10 yr/s'],
  [36525, '100 yr/s'],
];
function initialSpeed(system: VisitSystem, scope?: Scope) {
  const period =
    scope?.period ?? system.hierarchy?.root.path?.period ?? Math.min(...system.orbits.map((o) => o.period));
  const target = period / 25;
  return rates
    .slice(1)
    .reduce(
      (best, [v]) => (Math.abs(Math.log(v / target)) < Math.abs(Math.log(best / target)) ? v : best),
      1,
    );
}

function tint(planet: Planet) {
  const t = planet.temperature;
  return !t
    ? '#b9b8d0'
    : t > 1200
      ? '#ff8252'
      : t > 550
        ? '#f6bb84'
        : t > 300
          ? '#e6d5aa'
          : t > 180
            ? '#96d8e1'
            : '#88baf8';
}

export function SystemFinder({
  initial = '',
  travel,
  close,
}: {
  initial?: string;
  travel: (d: Destination) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState(initial),
    [mode, filter] = useState<Filter>('Highlights'),
    [limit, setLimit] = useState(32);
  const items = useMemo(() => {
    const q = query.trim();
    if (mode === 'Multiple stars')
      return searchMultiples(q).map((m) => {
        const host = q && planetHosts(m).find((h) => planetForQuery(h, q));
        return host ? destination(host) : multipleDestination(m);
      });
    if (mode === 'All stars') return (q ? searchStars(q) : STARS).map(fromStar);
    if (!q && mode === 'Highlights') {
      const results = presets.map((s) => searchHosts(s)[0]).filter(Boolean);
      const featured = [...new Set(results)].map(destination);
      featured.splice(2, 0, ...searchMultiples('Alpha Centauri').slice(0, 1).map(multipleDestination));
      return featured;
    }
    const found = (q ? searchHosts(q) : HOSTS).map(destination);
    if (q && mode === 'Highlights') {
      const extra = searchMultiples(q)
        .map(multipleDestination)
        .filter((d) => !found.some((x) => x.host.name === d.host.name));
      if (
        found.length &&
        (planetForQuery(found[0].host, q) ||
          [found[0].host.name, ...found[0].host.aliases].some((s) => s.toLowerCase() === q.toLowerCase()))
      )
        return [...found, ...extra];
      return [...extra, ...found];
    }
    if (mode === 'Nearest')
      return found.filter((d) => lengthLy(d)! > 0).sort((a, b) => lengthLy(a)! - lengthLy(b)!);
    if (mode === 'Most planets') return found.sort((a, b) => b.host.planets.length - a.host.planets.length);
    return found;
  }, [query, mode]);
  const choose = (d: Destination) => {
    const p = query.trim() && planetForQuery(d.host, query);
    travel(p ? { ...d, planet: p } : d);
  };
  return (
    <div
      className="star-overlay exo-overlay"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div role="dialog" aria-label="Explore planetary systems" className="star-finder exo-finder surface">
        <div className="mw-row">
          <h2>Exoplanets</h2>
          <button aria-label="Close system search" onClick={close}>
            <X />
          </button>
        </div>
        <span className="exo-sub">
          {n(planetTotal)} planets in {n(HOSTS.length)} systems
        </span>
        <label>
          <Search />
          <input
            type="search"
            autoFocus
            value={query}
            placeholder={
              mode === 'All stars' ? 'Search stars and catalog IDs' : 'Search by planet or host star'
            }
            aria-label="Find a system"
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(32);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && items.length) choose(items[0]);
            }}
          />
        </label>
        <div className="exo-filters" role="group" aria-label="Browse destinations">
          {groups.map((g) => (
            <button
              key={g}
              aria-pressed={g === mode}
              onClick={() => {
                filter(g);
                setLimit(32);
              }}
            >
              {g === 'Highlights' && query.trim() ? 'Matches' : g}
            </button>
          ))}
        </div>
        <div className="star-results" key={mode + query}>
          {items.slice(0, limit).map((d) => {
            const h = d.host;
            const match = query.trim() && planetForQuery(h, query);
            const m = multipleFor(h.name);
            const planets = m ? planetHosts(m).flatMap((host) => host.planets) : h.planets;
            const title = match
              ? match.name
              : m && mode !== 'All stars' && m.anchor === h.name
                ? m.name
                : h.name;
            return (
              <button
                className="exo-result"
                aria-label={'Travel to ' + title}
                key={d.star?.id + '-' + h.name}
                onClick={() => choose(d)}
              >
                <span>
                  <b>{title}</b>
                  <small>
                    {m
                      ? m.stars.length +
                        ' stars' +
                        (planets.length
                          ? ' · ' + planets.length + (planets.length === 1 ? ' planet' : ' planets')
                          : '')
                      : h.planets.length
                        ? count(h)
                        : 'No linked planets'}
                    {h.spectral ? ' · ' + h.spectral : ''}
                  </small>
                </span>
                <span className="exo-mini" aria-hidden="true">
                  {planets.map((p) => (
                    <i
                      key={p.name}
                      style={{
                        backgroundColor: tint(p),
                        width: Math.min(11, 4 + Math.sqrt(p.radius ?? 1) * 1.6),
                      }}
                    />
                  ))}
                </span>
                <span className="exo-distance">{distance(d)}</span>
                <ArrowRight />
              </button>
            );
          })}
          {items.length > limit && (
            <button onClick={() => setLimit((l) => l + 48)}>
              Show more · {n(items.length - limit)} left
            </button>
          )}
          {!items.length && <p>No match in this list. Try TRAPPIST-1, Kepler-22 b or the All stars tab.</p>}
        </div>
        <small>NASA Exoplanet Archive · {CATALOG_DATE}</small>
      </div>
    </div>
  );
}

function value(x: number | null, u: string) {
  return x === null ? 'Unknown' : n(x) + u;
}
const duration = (days: number) => (days > 730 ? n(days / 365.25) + ' yr' : n(days) + ' d');
function References({ model }: { model: Hierarchy }) {
  return (
    <div className="orbit-papers">
      {model.data.sources.map(({ url, label }) => (
        <a href={url} key={url + label} target="_blank" rel="noreferrer">
          {label} <ExternalLink />
        </a>
      ))}
    </div>
  );
}
function MultipleData({
  model,
  selected,
  days,
}: {
  model: Hierarchy;
  selected: string | null;
  days: number;
}) {
  const star = selected ? model.groups.get(selected)?.star : null;
  const { data, root } = model;
  return (
    <>
      <dl>
        {star ? (
          <>
            <div>
              <dt>Mass</dt>
              <dd>{value(star.mass, ' M☉')}</dd>
            </div>
            <div>
              <dt>Radius</dt>
              <dd>{value(star.radius, ' R☉')}</dd>
            </div>
            <div>
              <dt>Temperature</dt>
              <dd>{value(star.temperature, ' K')}</dd>
            </div>
            {star.spectral && (
              <div>
                <dt>Spectrum</dt>
                <dd>{star.spectral}</dd>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <dt>Modeled mass</dt>
              <dd>{n(root.mass / earthPerSun)} M☉</dd>
            </div>
            {data.stars.map((s) => (
              <div key={s.name}>
                <dt>{s.name}</dt>
                <dd>{n(s.mass)} M☉</dd>
              </div>
            ))}
          </>
        )}
      </dl>
      {data.pairs.map((pair) => {
        const group = model.groups.get(pair.name)!;
        const position = orbitPosition(group.path!, SYSTEM_EPOCH_JD + days);
        const { axis, period, ecc, inc } = pair.orbit;
        return (
          <div key={pair.name}>
            <h3>
              {pair.primary} + {pair.secondary}
            </h3>
            <dl>
              <div>
                <dt>Period</dt>
                <dd>{duration(period)}</dd>
              </div>
              <div>
                <dt>Relative semimajor axis</dt>
                <dd>{n(axis)} AU</dd>
              </div>
              <div>
                <dt>Current separation</dt>
                <dd>{n(position.length())} AU</dd>
              </div>
              <div>
                <dt>Eccentricity</dt>
                <dd>{n(ecc)}</dd>
              </div>
              <div>
                <dt>Inclination</dt>
                <dd>{n(inc)}°</dd>
              </div>
              {group.children!.map((g) => (
                <div key={g.name}>
                  <dt>{g.name} to pair center</dt>
                  <dd>
                    {n(
                      position.length() * (1 - g.mass / (group.children![0].mass + group.children![1].mass)),
                    )}{' '}
                    AU
                  </dd>
                </div>
              ))}
            </dl>
            {pair.orbit.illustrative && <p className="exo-warning">Illustrative stellar phase</p>}
          </div>
        );
      })}
      {Array.from(model.parent, ([p, g]) => (
        <p key={p.name}>
          {p.name} orbits {g.name}.{' '}
          {p.massType === 'Msini'
            ? 'Minimum mass excluded from the center of mass.'
            : !p.mass
              ? 'Mass unknown and excluded from the center of mass.'
              : ''}
        </p>
      ))}
      <p>
        The marker tracks the center of mass of the selected system. In a pair, the more massive side travels
        the smaller orbit. Stellar masses and radii use solar units.
      </p>
      {data.notes.map((note) => (
        <p key={note}>{note}</p>
      ))}
      <References model={model} />
    </>
  );
}
function Data({ system, focus, days }: { system: VisitSystem; focus: FocusBody; days: number }) {
  const h = system.host;
  const p = typeof focus === 'string' ? null : focus;
  const model = system.hierarchy;
  if (model && !p)
    return <MultipleData model={model} selected={typeof focus === 'string' ? focus : null} days={days} />;
  const o = system.orbits.find((o) => o.planet === p);
  const epoch = SYSTEM_EPOCH_JD + days;
  const uncertainty = o ? phaseUncertainty(o, epoch) : null;
  const row = (label: string, v: string) => (
    <div>
      <dt>{label}</dt>
      <dd>{v}</dd>
    </div>
  );
  const massLabel = p?.massType === 'Msini' ? 'Minimum mass' : 'Mass';
  return (
    <>
      <dl>
        {p ? (
          <>
            {model && row('Orbits', model.parent.get(p)!.name)}
            {row('Radius', value(p.radius, ' R⊕'))}
            {row(massLabel, value(p.mass, ' M⊕'))}
            {row('Equilibrium temp.', value(p.temperature, ' K'))}
            {row('Period' + (o?.periodDerived ? ' ≈' : ''), value(o?.period ?? p.period, ' d'))}
            {row(
              o ? 'Semimajor axis' + (o.axisDerived ? ' ≈' : '') : 'Reported separation',
              value(o?.axis ?? p.axis, ' AU'),
            )}
            {row('Eccentricity', value(model?.data.planets?.[p.name]?.ecc ?? p.ecc, ''))}
            {row('Inclination', value(model?.data.planets?.[p.name]?.inc ?? p.inc, '°'))}
            {o && row('Current separation', value(orbitPosition(o, epoch).length(), ' AU'))}
            {o &&
              row(
                'Phase',
                o.phase === 'elements'
                  ? 'Orbital elements'
                  : o.phase === 'transit'
                    ? 'Transit or conjunction'
                    : o.phase === 'periapsis'
                      ? 'Periapsis epoch'
                      : 'Illustrative',
              )}
            {uncertainty !== null && row('Phase error ≈', n(uncertainty * 100, 2) + '% of cycle')}
          </>
        ) : (
          <>
            {row('Spectrum', h.spectral ?? 'Unknown')}
            {row('Temperature', value(h.temperature, ' K'))}
            {row('Radius', value(h.radius, ' R☉'))}
            {row('Mass', value(h.mass, ' M☉'))}
            {!!h.planets.length && row('Modeled orbits', system.orbits.length + ' of ' + h.planets.length)}
            {!!system.orbits.length && row('Stellar motion', system.reflexCount + ' mass terms')}
          </>
        )}
      </dl>
      {p && (
        <p>
          {p.method}
          {p.year ? ' · ' + p.year : ''}
          {p.controversial && ' · Flagged as controversial by NASA'}
          {p.circumbinary && ' · Circumbinary'}
        </p>
      )}
      {p && !o && (
        <p className="exo-warning">
          Isolated illustration. {system.omitted.find((a) => a.planet === p)?.reason}
        </p>
      )}
      {model && <References model={model} />}
      {p && o?.notes.map((note) => <p key={note}>{note}</p>)}
      {(p ? p.reference : h.reference) && <p>{p ? p.reference : h.reference}</p>}
      {[...new Set(Object.values((p ?? h).sources ?? {}))].map((source) => (
        <p key={source}>
          {source} ·{' '}
          {Object.entries((p ?? h).sources ?? {})
            .filter(([, s]) => s === source)
            .map(([field]) => field)
            .join(', ')}
        </p>
      ))}
      {!p && system.notes.map((note) => <p key={note}>{note}</p>)}
      <p>
        Colors and surface features are illustrative.{' '}
        {p
          ? '⊕ denotes Earth units. Equilibrium temperature excludes greenhouse warming.'
          : '☉ denotes solar units.'}
      </p>
      {h.planets.length ? (
        <a
          href={'https://exoplanetarchive.ipac.caltech.edu/overview/' + encodeURIComponent(p?.name ?? h.name)}
          target="_blank"
          rel="noreferrer"
        >
          NASA Exoplanet Archive <ExternalLink />
        </a>
      ) : (
        <a
          href={'https://simbad.cds.unistra.fr/simbad/sim-id?Ident=' + encodeURIComponent(h.name)}
          target="_blank"
          rel="noreferrer"
        >
          SIMBAD <ExternalLink />
        </a>
      )}
    </>
  );
}

type Props = {
  first: Destination;
  engine: OrbitalEngine;
  days: number;
  close: () => void;
  idle: boolean;
  back: () => void;
  keepVisible: (value: boolean) => void;
};
type Panel = 'search' | 'date' | 'info' | null;
export function ExoExplorer({ first, engine, days: initialDays, back, close, idle, keepVisible }: Props) {
  const [[to, from], route] = useState<[Destination, Destination?]>([first]);
  const system = useMemo(() => assembleVisit(to.host), [to]);
  const { host: h, hierarchy: model } = system;
  const [region, setRegion] = useState(() => startingScope(system)?.label);
  const [centers, mark] = useState(true);
  const scope = model?.scopes.find((s) => s.label === region);
  const period = scope?.period ?? model?.root.path?.period ?? 0;
  const [preview, trace] = useState<number | null>(null);
  const previewing = preview !== null;
  const offset = period * (preview ?? 0);
  const noTracks = !model && system.orbits.length === 0;
  const [focus, select] = useState<FocusBody>(first.planet ?? (noTracks ? 'star' : null));
  const [days, setDays] = useState(initialDays);
  const [playing, play] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [labels, label] = useState(true),
    [trueSize, scale] = useState(false),
    [lines, paths] = useState(true);
  const [rate, speed] = useState(() => initialSpeed(system, scope));
  const [full, setFull] = useState(!!document.fullscreenElement);
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [remaining, progress] = useState(reduce ? 0 : 1);
  const visit = useRef<ExoScene | null>(null);
  // A complete orbit can exceed the calendar by millennia. Preview the
  // fitted ellipse on a temporary clock without overwriting the visit date.
  useEffect(() => {
    if (!playing || !previewing) return;
    let last = performance.now();
    let id = 0;
    const step = (now: number) => {
      const delta = Math.max(0, now - last);
      last = now;
      trace((p) => (p === null ? null : Math.min(1, p + delta / 24000)));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [playing, previewing]);
  useEffect(() => {
    if (preview === 1) play(false);
  }, [preview]);
  const leavePreview = () => {
    if (previewing) {
      play(false);
      trace(null);
    }
  };
  const menu = (p: Panel) => {
    setPanel(p);
    keepVisible(!!p);
  };
  const choose = (f: FocusBody) => {
    leavePreview();
    select(f);
    menu(null);
    visit.current?.skip();
  };
  const frame = (s?: Scope) => {
    if (!focus && scope === s) visit.current?.reset();
    choose(null);
    setRegion(s?.label);
    if (model) speed(initialSpeed(system, s));
  };
  const travel = (d: Destination) => {
    leavePreview();
    if (to.host === d.host) {
      if (d.planet || noTracks) choose(d.planet ?? 'star');
      else frame(startingScope(system));
      return;
    }
    route([d, to]);
    const next = assembleVisit(d.host);
    setRegion(startingScope(next)?.label);
    select(d.planet ?? (next.hierarchy || next.orbits.length ? null : 'star'));
    speed(initialSpeed(next, startingScope(next)));
    play(false);
    progress(reduce ? 0 : 1);
    menu(null);
  };
  const target = typeof focus === 'string' ? null : focus;
  const orbit = system.orbits.find((o) => o.planet === target);
  const title = model?.data.name ?? h.name;
  const selectedName = target?.name ?? (typeof focus === 'string' && model ? focus : title);
  const live = !noTracks && playing && !previewing;
  const distanceLy = useMemo(() => {
    const end = coordinates(to),
      start = from ? coordinates(from) : null;
    return end && (start || !from) ? (start ? start.distanceTo(end) : end.length()) : null;
  }, [to, from]);
  useLayoutEffect(() => {
    const scene = engine.startVisit({
      to,
      from,
      system,
      days,
      focus,
      scope,
      offset,
      centers,
      labels,
      trueSize,
      lines,
      rate,
      paused: !live,
      reduce,
      choose,
      sync: (time, left) => {
        setDays(time);
        progress(left);
        if (time >= MAX_DAY && !visit.current?.options.offset) play(false);
      },
    });
    visit.current = scene;
    return () => {
      engine.endVisit();
      visit.current = null;
    };
  }, [engine, to]);
  useLayoutEffect(() => {
    if (visit.current)
      Object.assign(visit.current.options, {
        focus,
        scope,
        offset,
        centers,
        labels,
        trueSize,
        lines,
        rate,
        paused: !live,
        choose,
      });
  });
  useEffect(() => {
    const resize = () => setFull(!!document.fullscreenElement);
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (panel) menu(null);
        else if (previewing) leavePreview();
        else if (remaining) visit.current?.skip();
        else if (focus && !noTracks) choose(null);
        else back();
      }
      if (e.key === ' ' && !panel && !noTracks && e.target === document.body && days < MAX_DAY) {
        e.preventDefault();
        play(!playing);
      }
    };
    document.addEventListener('fullscreenchange', resize);
    window.addEventListener('keydown', keys);
    return () => {
      document.removeEventListener('fullscreenchange', resize);
      window.removeEventListener('keydown', keys);
    };
  });
  const jump = (day: number, now = false) => {
    if (!visit.current || !(day >= MIN_DAY && day <= MAX_DAY)) return;
    visit.current.options.days = day;
    setDays(day);
    play(now);
    if (now) speed(real);
    menu(null);
  };
  const warning =
    !model && h.stars > 1 && !focus
      ? 'Companion orbits unresolved'
      : model && !focus && model.data.pairs.some((p) => p.orbit.illustrative)
        ? 'Illustrative stellar phase'
        : !h.planets.length && !model
          ? 'No planets linked in this catalog'
          : !focus &&
              trueSize &&
              ((model ? model.data.stars.some((s) => !s.radius) : !h.radius) ||
                system.orbits.some((o) => !o.planet.radius))
            ? 'Bodies of unknown size have no disk'
            : target && !orbit
              ? 'Orbit unavailable'
              : target?.controversial
                ? 'Controversial detection'
                : orbit && !orbit.phaseKnown
                  ? 'Illustrative orbital phase'
                  : noTracks
                    ? 'No constrained orbits'
                    : !focus && system.orbits.some((o) => !o.phaseKnown)
                      ? 'Some phases illustrative'
                      : '';
  const reached = days >= MAX_DAY;
  return (
    <div className="hud mw-ui exo-ui" inert={idle}>
      <div className="exo-top">
        <button onClick={close} aria-label="Back to Solar System">
          <ArrowLeft /> Solar System
        </button>
        <div className="exo-navigation surface">
          <button onClick={back} aria-label="Back to stars">
            <Telescope /> Stars
          </button>
          <button className="exo-find" onClick={() => menu('search')}>
            <Search /> Find a system
          </button>
        </div>
        <div className="exo-tools">
          <button onClick={() => label(!labels)} aria-pressed={labels} aria-label="Body names">
            {labels ? <Eye /> : <EyeOff />}
          </button>
          <button onClick={() => paths(!lines)} aria-label="Orbital paths" aria-pressed={lines}>
            <Orbit />
          </button>
          <button onClick={() => visit.current?.reset()} aria-label="Reset camera">
            <Focus />
          </button>
          {document.fullscreenEnabled && (
            <button
              aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              onClick={() => {
                void (
                  full
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
                ).catch(() => menu('info'));
              }}
            >
              {full ? <Minimize /> : <Fullscreen />}
            </button>
          )}
        </div>
      </div>
      {remaining > 0 ? (
        <div className="exo-journey">
          <small>Simulated flight from {from?.host.name ?? 'the Sun'}</small>
          <h2>{title}</h2>
          {distanceLy && <p>{n(distanceLy, 3)} light-years</p>}
          <button onClick={() => visit.current?.skip()}>
            Skip flight <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          <div className="exo-title">
            <h2>{selectedName}</h2>
            <p>
              {focus ? title + ' · ' : model ? model.data.stars.length + ' stars · ' : ''}
              {distance(to)}
              {!focus && h.planets.length ? ' · ' + count(h) : ''}
            </p>
            <div className="exo-title-buttons">
              <button aria-expanded={panel === 'info'} onClick={() => menu(panel === 'info' ? null : 'info')}>
                <Info /> {focus ? 'Details' : 'System details'}
              </button>
              {!focus && (
                <button aria-pressed={trueSize} onClick={() => scale(!trueSize)}>
                  {trueSize ? 'True sizes' : 'Enlarged bodies'}
                </button>
              )}
            </div>
            {model && !focus && (
              <div className="mass-tools">
                <button aria-pressed={centers} onClick={() => mark(!centers)} aria-label="Barycenter">
                  <i />
                  {scope ? (scope.kind === 'pair' ? 'Pair' : 'Local') : 'System'} barycenter
                </button>
                <button
                  className="trace-orbit"
                  aria-label="Preview one orbit"
                  aria-pressed={previewing}
                  onClick={() => {
                    if (previewing) leavePreview();
                    else {
                      trace(0);
                      play(true);
                    }
                  }}
                >
                  <Play />
                  {duration(period)} orbit
                </button>
              </div>
            )}
            {warning && <div className="exo-warning">{warning}</div>}
          </div>
          {focus && panel !== 'info' && (
            <aside key={selectedName} className="exo-card surface">
              <div className="mw-row">
                <h3>{target ? 'Planet' : 'Host star'}</h3>
                {!noTracks && (
                  <button aria-label="System overview" onClick={() => choose(null)}>
                    <X />
                  </button>
                )}
              </div>
              <Data system={system} focus={focus} days={days} />
            </aside>
          )}
          <div className="mw-bottom exo-bottom">
            <small>
              {!focus
                ? 'Drag to rotate · Select a body to visit'
                : target
                  ? 'Illustrative surface · Drag to rotate'
                  : 'Illustrative star · Drag to rotate'}
            </small>
            <div className="exo-strip surface" role="group" aria-label="Objects in system">
              {!noTracks && (
                <button aria-pressed={!focus && !scope} onClick={() => frame()}>
                  <Orbit /> System
                </button>
              )}
              {model ? (
                <>
                  {model.scopes.map((s) => (
                    <button
                      key={s.label}
                      onClick={() => frame(s)}
                      aria-pressed={!focus && s === scope}
                      className="orbit-scope"
                    >
                      <Orbit />
                      {s.label}
                    </button>
                  ))}
                  {model.data.stars.map((s) => (
                    <button
                      key={s.name}
                      title={s.name}
                      aria-label={'Focus star ' + s.name}
                      aria-pressed={focus === s.name}
                      onClick={() => choose(s.name)}
                    >
                      <Sun />
                      {componentLabel(model.data, s.name)}
                    </button>
                  ))}
                </>
              ) : (
                <button
                  aria-label={'Focus star ' + h.name}
                  aria-pressed={focus === 'star'}
                  title={h.name}
                  onClick={() => choose('star')}
                >
                  <Sun /> Star
                </button>
              )}
              {h.planets.map((p) => (
                <button
                  key={p.name}
                  title={p.name}
                  aria-label={'Visit ' + p.name}
                  aria-pressed={p === focus}
                  onClick={() => choose(p)}
                >
                  <i style={{ backgroundColor: tint(p) }} />
                  {model ? p.name.split(' ').at(-1) : short(p, h)}
                </button>
              ))}
            </div>
            {previewing && (
              <div className="orbit-preview surface">
                <button
                  className="mw-play"
                  aria-label={playing ? 'Pause preview' : 'Play preview'}
                  onClick={() => {
                    if (preview === 1) trace(0);
                    play(!playing);
                  }}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <div>
                  <span>Orbit preview · +{duration(offset)}</span>
                  <input
                    type="range"
                    aria-label="Orbit preview time"
                    min={0}
                    max={1}
                    step={0.0001}
                    value={preview}
                    onChange={(e) => {
                      trace(+e.target.value);
                      play(false);
                    }}
                  />
                </div>
                <button onClick={leavePreview} aria-label="Exit orbit preview">
                  <X />
                </button>
              </div>
            )}
            {!noTracks && !previewing && (
              <div className="mw-playback exo-clock surface">
                <button
                  className="mw-calendar"
                  aria-label="Simulation date"
                  onClick={() => menu(panel === 'date' ? null : 'date')}
                >
                  <CalendarDays />
                  {solarDate(days / DAYS_PER_UNIT)}
                  <ChevronDown />
                </button>
                <button className="mw-play" disabled={reached} onClick={() => play(!playing)}>
                  {live ? <Pause /> : <Play />}
                  {reached ? 'End' : live ? 'Pause' : 'Play orbits'}
                </button>
                <label className="mw-select">
                  <select
                    aria-label="Motion speed"
                    value={rate}
                    onChange={(e) => {
                      speed(+e.target.value);
                      play(!reached);
                    }}
                  >
                    {rates.map(([v, s]) => (
                      <option key={v} value={v}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
              </div>
            )}
            {rate < 1 && !noTracks && !previewing && <small>{solarClock(days)} TDB</small>}
          </div>
        </>
      )}
      {panel === 'info' && (
        <div className="exo-details exo-card surface" role="dialog" aria-label="System details">
          <div className="mw-row">
            <h2>{selectedName}</h2>
            <button aria-label="Close details" onClick={() => menu(null)}>
              <X />
            </button>
          </div>
          <Data system={system} focus={focus} days={days + offset} />
          <h3>About this model</h3>
          <p>
            Dates use an independent clock. Positions follow Keplerian orbits without planet–planet
            interactions. Unknown nodes share an axis. Epochs describe observed timing, and uncertainty grows
            over time.
          </p>
          <p>
            The 3D sky uses catalog stars with known distances. Flight duration is compressed.
            {model
              ? ' Each stellar pair follows a fitted relative orbit. The calculation includes the reflex motion from planets with usable masses. Precession, eclipses in the lighting model and long-term orbital changes are omitted.'
              : ' Only the primary or a single marker for an unresolved host system is shown.'}
          </p>
          {system.omitted.map(({ planet, reason }) => (
            <p key={planet.name}>
              {planet.name} · {reason}
            </p>
          ))}
          <p>NASA Exoplanet Archive · {CATALOG_DATE}</p>
        </div>
      )}
      {panel === 'date' && (
        <div className="exo-date surface" role="dialog" aria-label="Choose date">
          <div className="mw-row">
            <h2>System date</h2>
            <button aria-label="Close date" onClick={() => menu(null)}>
              <X />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              jump(dayOf(String(new FormData(e.currentTarget).get('date'))));
            }}
          >
            <label className="field">
              Date at midnight TDB
              <input
                type="date"
                name="date"
                defaultValue={isoDay(days)}
                min={START_DATE}
                max={END_DATE}
                required
              />
            </label>
            <p className="note">
              Changing this date leaves the Solar System clock untouched. Orbital timing is approximate.
            </p>
            <div className="mw-row">
              <button type="submit" className="mw-play">
                Go to date
              </button>
              <button type="button" onClick={() => jump(todayTDB(), true)}>
                Now
              </button>
            </div>
          </form>
        </div>
      )}
      {panel === 'search' && <SystemFinder travel={travel} close={() => menu(null)} />}
    </div>
  );
}
