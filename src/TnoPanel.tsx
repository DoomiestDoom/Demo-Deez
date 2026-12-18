import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Focus, Orbit, Pause, Play, Search } from 'lucide-react';
import { isPlutoDate } from './engine/pluto';
import {
  companionList,
  hasPath,
  localKm,
  pairCenter,
  type Member,
  type MoonSystem,
} from './engine/tnoSystems';
import type { CatalogFocus } from './types';

const km = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' km';
const daysText = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 5 }) + ' d';
const plutoHost = 'Pluto';
const featured = [plutoHost, 'Eris', 'Haumea', 'Makemake', 'Gonggong', 'Quaoar', 'Orcus', 'Salacia', 'Lempo'];
const rank = (name: string) => (featured.includes(name) ? featured.indexOf(name) : featured.length);
const records = companionList().sort(
  (a, b) =>
    rank(a.host) - rank(b.host) ||
    Number(a.moon.record?.status === 'probable') - Number(b.moon.record?.status === 'probable') ||
    Number(hasPath(b.moon)) - Number(hasPath(a.moon)),
);
export const confirmed = records.filter(
  (r) => !r.moon.record?.centaur && r.moon.record?.status !== 'probable',
).length;

export function searchKey(value: string) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\p{M}\sʻʼ’'()/-]/gu, '');
}

export function searchMoon(host: string, member: Member, term: string) {
  const row = member.record;
  return [host, member.name, row?.designation, row?.number, ...(row?.aliases ?? [])].some(
    (s) => s && searchKey(s).includes(term),
  );
}

type Select = (focus: CatalogFocus | null) => void;
export type CompanionEntry = (typeof records)[number];
function status(moon: Member) {
  if (moon.record?.status === 'probable') return 'Candidate';
  if (hasPath(moon)) return 'View orbit';
  return 'Details';
}

function CompanionInfo({ row }: { row: CompanionEntry }) {
  const { moon, host } = row;
  const rec = moon.record!;
  const diameter = rec.primaryDiameterKm;
  const companion = rec.diameterKm;
  const largest = Math.max(diameter ?? 0, companion ?? 0);
  return (
    <>
      {diameter && companion ? (
        <figure className="diameters">
          <div>
            <i style={{ width: (96 * diameter) / largest }} />
            <i style={{ width: (96 * companion) / largest }} />
          </div>
          <figcaption>
            Estimated diameters · {km(diameter)} and {km(companion)}
          </figcaption>
        </figure>
      ) : null}
      <dl>
        <div>
          <dt>Primary</dt>
          <dd>{host}</dd>
        </div>
        <div>
          <dt>Companion</dt>
          <dd>{moon.name}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{rec.status === 'confirmed' ? 'Confirmed' : 'Candidate'}</dd>
        </div>
        <div>
          <dt>Est. diameter</dt>
          <dd>{moon.radiusKm ? km(2 * moon.radiusKm) : 'Unknown'}</dd>
        </div>
        {moon.periodDays && (
          <div>
            <dt>Reported period</dt>
            <dd>{daysText(moon.periodDays)}</dd>
          </div>
        )}
        {moon.axisKm && (
          <div>
            <dt>Reported axis</dt>
            <dd>{km(moon.axisKm)}</dd>
          </div>
        )}
      </dl>
      <p className="note">
        No complete orbital solution in Orbitona. This companion has no plotted position.{' '}
        <a href={rec.source} target="_blank" rel="noreferrer">
          Source
        </a>
      </p>
    </>
  );
}

export function TnoIndex({
  select,
  back,
  query,
  search,
  detail,
  show,
}: {
  select: Select;
  back: () => void;
  query: string;
  search: (s: string) => void;
  detail?: CompanionEntry;
  show: (entry?: CompanionEntry) => void;
}) {
  const [limit, more] = useState(30);
  const [filter, setFilter] = useState('Confirmed');
  const term = searchKey(query);
  const matches = records.filter(
    ({ host, moon }) =>
      (!term || searchMoon(host, moon, term)) &&
      (filter === 'All' || (filter === 'Orbits' ? hasPath(moon) : moon.record?.status !== 'probable')),
  );
  if (detail)
    return (
      <>
        <button className="catalog-back" onClick={() => show(undefined)}>
          <ArrowLeft /> TNO moons
        </button>
        <CompanionInfo row={detail} />
        {detail.host !== '[hst5]' && (
          <button
            className="secondary"
            onClick={() => {
              show(undefined);
              select({ group: 'kuiper', name: detail.host });
            }}
          >
            <Orbit /> Show primary orbit
          </button>
        )}
      </>
    );
  return (
    <>
      <button className="catalog-back" onClick={back}>
        <ArrowLeft /> Moons &amp; belts
      </button>
      <div className="system-views">
        {['Confirmed', 'Orbits', 'All'].map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f);
              more(30);
            }}
          >
            {f}
          </button>
        ))}
      </div>
      <label className="catalog-search">
        <Search />
        <input
          type="search"
          aria-label="Search TNO moons"
          placeholder="Search moons or primaries"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            more(30);
          }}
        />
      </label>
      <div className="row catalog-legend">
        <span role="status">
          {matches.length} {matches.length === 1 ? 'companion' : 'companions'}
        </span>
        <span>
          {filter === 'All'
            ? 'Including candidates'
            : filter === 'Orbits'
              ? 'With plotted orbits'
              : 'Confirmed'}
        </span>
      </div>
      {matches.slice(0, limit).map((row) => (
        <button
          className="choice"
          key={row.host + '/' + row.moon.name}
          onClick={() => {
            if (hasPath(row.moon))
              select({
                group: 'kuiper',
                name: row.host,
                system: true,
                satellite: row.moon.name,
                wide: row.host === plutoHost && row.moon.name !== 'Charon',
              });
            else show(row);
          }}
        >
          <span className="catalog-name">
            {row.moon.name}
            <small>
              {row.host}
              {row.moon.record?.centaur ? ' · Centaur' : ''}
            </small>
          </span>
          <span className="catalog-stat">{status(row.moon)}</span>
          <ChevronRight />
        </button>
      ))}
      {limit < matches.length && (
        <button className="secondary" onClick={() => more(limit + 30)}>
          Show more
        </button>
      )}
      {!matches.length && <p className="note">Try another name or select All to include candidates.</p>}
      <p className="note">
        Includes unnamed binary companions. Candidates await confirmation. Only published orbit fits are
        animated.
      </p>
    </>
  );
}

export function CompanionLinks({ system, select }: { system: MoonSystem; select: Select }) {
  return (
    <div className="companion-links">
      {system.primary.id ? (
        <button
          className="secondary"
          onClick={() => select({ group: 'kuiper', name: 'Pluto', system: true })}
        >
          <Orbit /> Pluto &amp; Charon
        </button>
      ) : (
        system.moons.map((moon) =>
          hasPath(moon) ? (
            <button
              key={moon.name}
              className="choice"
              onClick={() =>
                select({ group: 'kuiper', name: system.host.name, system: true, satellite: moon.name })
              }
            >
              <span className="catalog-name">{moon.name}</span>
              <span className="catalog-stat">View orbit</span>
              <ChevronRight />
            </button>
          ) : (
            <details key={moon.name}>
              <summary>
                {moon.name} · {status(moon)}
              </summary>
              <CompanionInfo row={{ host: system.host.name, moon }} />
            </details>
          ),
        )
      )}
    </div>
  );
}

interface SystemProps {
  focus: CatalogFocus;
  select: Select;
  days: number;
  system: MoonSystem;
  play: () => void;
  playing: boolean;
  back: () => void;
  fromIndex: boolean;
}

export function SystemPanel({ focus, select, days, system, play, playing, back, fromIndex }: SystemProps) {
  const { primary, moons } = system;
  const pluto = primary.id === 999;
  const paths = moons.filter(hasPath);
  const body = paths.find((m) => m.name === focus.satellite) ?? primary;
  const active = (pluto && !focus.wide) || body === primary ? paths[0] : body;
  const pair = pluto && !focus.wide;
  const head = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const parent = head.current?.closest('.panel-content');
    if (parent) parent.scrollTop = 0;
  }, [focus]);
  const origin = localKm(system, primary, days);
  const center = pluto ? pairCenter(days) : null;
  const pos = localKm(system, active, days);
  const show = (m: Member, closeUp = false) =>
    select({
      group: 'kuiper',
      name: primary.name,
      system: true,
      ...(m === primary ? {} : { satellite: m.name }),
      closeUp,
      wide: pluto && (!!focus.wide || (m !== primary && m.id !== 901)),
    });
  const home = () => select({ group: 'kuiper', name: primary.name });
  return (
    <>
      <button ref={head} className="catalog-back" onClick={fromIndex ? back : home}>
        <ArrowLeft /> {fromIndex ? 'TNO moons' : primary.name + ' orbit'}
      </button>
      {pluto && (
        <div className="system-views">
          <button
            aria-pressed={pair && !focus.closeUp}
            onClick={() => select({ group: 'kuiper', name: 'Pluto', system: true })}
          >
            Pluto &amp; Charon
          </button>
          <button
            aria-pressed={!pair && !focus.closeUp}
            onClick={() => select({ group: 'kuiper', name: 'Pluto', system: true, wide: true })}
          >
            All 5 moons
          </button>
        </div>
      )}
      {focus.closeUp ? (
        <>
          <dl>
            <div>
              <dt>{pluto ? 'Mean radius' : 'Est. radius'}</dt>
              <dd>{km(body.radiusKm!)}</dd>
            </div>
            {body.periodDays && (
              <div>
                <dt>Orbit period</dt>
                <dd>{daysText(body.periodDays)}</dd>
              </div>
            )}
            {center && (
              <div>
                <dt>From pair center</dt>
                <dd>{km(localKm(system, body, days).distanceTo(center))}</dd>
              </div>
            )}
          </dl>
          <button className="primary" onClick={() => show(body)}>
            <Orbit /> Show system
          </button>
        </>
      ) : (
        <>
          {pair && center ? (
            <>
              <p className="center-key">
                <i /> Shared center of mass
              </p>
              <dl>
                <div>
                  <dt>Pluto to center</dt>
                  <dd>{km(origin.distanceTo(center))}</dd>
                </div>
                <div>
                  <dt>Charon to center</dt>
                  <dd>{km(pos.distanceTo(center))}</dd>
                </div>
                <div>
                  <dt>Separation</dt>
                  <dd>{km(pos.distanceTo(origin))}</dd>
                </div>
                <div>
                  <dt>Mutual period</dt>
                  <dd>{daysText(paths[0].periodDays!)}</dd>
                </div>
              </dl>
            </>
          ) : !pluto ? (
            <>
              <dl>
                <div>
                  <dt>From {primary.name}</dt>
                  <dd>{km(pos.distanceTo(origin))}</dd>
                </div>
                <div>
                  <dt>Orbit period</dt>
                  <dd>{daysText(active.periodDays!)}</dd>
                </div>
                <div>
                  <dt>Semimajor axis</dt>
                  <dd>{km(active.axisKm!)}</dd>
                </div>
              </dl>
            </>
          ) : null}
          <button className="primary" onClick={play}>
            {playing ? (
              <>
                <Pause /> Pause orbit
              </>
            ) : (
              <>
                <Play /> Play orbit · 9.6 h/s
              </>
            )}
          </button>
          <div className="row catalog-legend">
            <span>Close-ups</span>
            <span>Orbit period</span>
          </div>
          {[primary, ...(pair ? paths.slice(0, 1) : paths)]
            .filter((m) => m.radiusKm)
            .map((m) => (
              <button key={m.name} className="choice" onClick={() => show(m, true)}>
                <Focus />
                <span className="catalog-name">{m.name}</span>
                <span className="catalog-stat">{m.periodDays ? daysText(m.periodDays) : 'Primary'}</span>
              </button>
            ))}
        </>
      )}
      {pluto ? (
        <p className="note">
          {!isPlutoDate(days)
            ? 'Approximate motion outside 1850–2149. '
            : 'JPL PLU060 · True sizes and distances. '}
          {focus.closeUp
            ? body === primary || body.id === 901
              ? 'New Horizons mosaic with illustrative color and south polar fill.'
              : 'Shape and spin from the New Horizons flyby. Surface and rotation phase are illustrative.'
            : pair
              ? 'The center lies outside Pluto. Both worlds turn once per orbit, keeping the same faces toward each other.'
              : 'Small dots mark moons too small to see at this scale.'}
        </p>
      ) : (
        <p className="note">
          {active.record?.centaur ? 'Centaur binary. ' : ''}Approximate positions from a{' '}
          <a href={active.orbit!.source} target="_blank" rel="noreferrer">
            published orbit
          </a>
          . {active.ambiguous && 'One of several possible orientations is shown. '}
          {!active.orbit?.massFraction &&
            !active.relativeToInnerPair &&
            'The primary is held at the origin. '}
          {active.radiusKm ? 'Sizes are estimates.' : 'Unknown companion size. A dot marks its position.'}{' '}
          Surface detail is illustrative.
        </p>
      )}
      {fromIndex && (
        <button className="secondary" onClick={home}>
          Show {primary.name} orbit
        </button>
      )}
    </>
  );
}
