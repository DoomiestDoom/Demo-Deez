import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Focus, Orbit, Search } from 'lucide-react';
import { Panel } from './controls';
import { catalogEntries, catalogTitle, orbitAt } from './engine/catalog';
import { KM_PER_UNIT } from './engine/solar';
import { AU_KM, SOLAR_DATA } from './engine/solarData';
import type { CatalogFocus, CatalogGroup } from './types';
import './catalog.css';

interface CatalogProps {
  focus: CatalogFocus | null;
  select: (focus: CatalogFocus | null) => void;
  close: () => void;
  hosts: number[];
  days: number;
  lunar?: () => void;
}

const groups = [4, 5, 6, 7, 8] as const;
const belts = ['main', 'kuiper'] as const;
const pageSize = 30;
const number = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });
const count = new Intl.NumberFormat('en-US');

function period(days: number) {
  if (!(days > 0) || !Number.isFinite(days)) return 'Unknown';
  if (days < 2) return number.format(days * 24) + ' h';
  if (days > 730) return number.format(days / 365.25) + ' yr';
  return number.format(days) + ' d';
}

function CatalogIndex({ hosts, lunar, select, close }: CatalogProps) {
  function row(group: CatalogGroup) {
    const moons = typeof group === 'number';
    const total = catalogEntries(group).length;
    return (
      <button className="choice" key={group} onClick={() => select({ group })}>
        <i className={'catalog-orb orb-' + group} aria-hidden="true" />
        {moons ? SOLAR_DATA[group].name : catalogTitle(group)}
        <span className="catalog-stat">
          {count.format(total)} {moons ? 'moons' : 'objects'}
        </span>
        <ChevronRight />
      </button>
    );
  }

  return (
    <>
      {hosts.includes(0) && (
        <div className="catalog-belts">
          {belts.map(row)}
          <button className="choice" onClick={() => select({ group: 'kuiper', name: 'Pluto' })}>
            <i className="catalog-orb orb-pluto" aria-hidden="true" />
            Pluto
            <span className="catalog-stat">Dwarf planet</span>
            <ChevronRight />
          </button>
        </div>
      )}
      {lunar && hosts.includes(3) && hosts.includes(9) && (
        <button
          className="choice"
          onClick={() => {
            lunar();
            close();
          }}
        >
          <i className="catalog-orb orb-3" aria-hidden="true" />
          Earth
          <span className="catalog-stat">1 moon</span>
          <ChevronRight />
        </button>
      )}
      {groups.filter((group) => hosts.includes(group)).map(row)}
      <p className="note">Mercury and Venus have no moons. Belt counts cover the objects in this catalog.</p>
    </>
  );
}

function CatalogGroupView({ focus, select, days }: CatalogProps & { focus: CatalogFocus }) {
  const { group, name, wide, closeUp } = focus;
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const back = useRef<HTMLButtonElement>(null);
  const scroll = useRef(0);
  const entries = catalogEntries(group);
  const title = catalogTitle(group);
  const moons = typeof group === 'number';
  const entry = name && entries.find((item) => item.name === name);
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term ? entries.filter((item) => item.name.toLowerCase().includes(term)) : entries;
  }, [entries, query]);
  useLayoutEffect(() => {
    const container = back.current?.closest('.panel-content');
    if (container) container.scrollTop = name ? 0 : scroll.current;
  }, [name]);

  if (entry) {
    const host = moons ? SOLAR_DATA[group].name : 'Sun';
    const distance = orbitAt(entry, days).length() * KM_PER_UNIT;
    const length = (km: number) => (moons ? number.format(km) + ' km' : number.format(km / AU_KM) + ' AU');
    return (
      <>
        <button ref={back} className="catalog-back" onClick={() => select({ group, wide })}>
          <ArrowLeft /> {title}
        </button>
        <dl>
          <div>
            <dt>From {host}</dt>
            <dd>{length(distance)}</dd>
          </div>
          <div>
            <dt>{entry.estimatedRadius ? 'Estimated radius' : 'Radius'}</dt>
            <dd>{entry.radiusKm ? number.format(entry.radiusKm) + ' km' : 'Unknown'}</dd>
          </div>
          <div>
            <dt>Orbit period</dt>
            <dd>{period(entry.periodDays)}</dd>
          </div>
          <div>
            <dt>Semimajor axis</dt>
            <dd>{length(entry.axisKm)}</dd>
          </div>
          <div>
            <dt>Eccentricity</dt>
            <dd>{entry.eccentricity.toFixed(4)}</dd>
          </div>
          <div>
            <dt>Direction</dt>
            <dd>{entry.retrograde ? 'Retrograde' : 'Prograde'}</dd>
          </div>
        </dl>
        {entry.radiusKm ? (
          <button className="primary" onClick={() => select({ ...focus, closeUp: !closeUp })}>
            {closeUp ? (
              <>
                <Orbit /> Show orbit
              </>
            ) : (
              <>
                <Focus /> Focus camera
              </>
            )}
          </button>
        ) : (
          <p className="note">No radius is listed. A marker shows the estimated position.</p>
        )}
        <p className="note">
          {entry.source === 'Estimated orbit'
            ? 'This orbit uses estimated elements. The position is approximate.'
            : 'Orbit estimated from ' + entry.source + ' using fixed Keplerian elements.'}
          {entry.radiusKm && ' Surface detail is illustrative.'}
        </p>
      </>
    );
  }

  return (
    <>
      <div className="row catalog-bar">
        <button ref={back} className="catalog-back" onClick={() => select(null)}>
          <ArrowLeft /> Back
        </button>
        {moons && (
          <button
            className="option"
            role="switch"
            aria-checked={!!wide}
            onClick={() => select({ group, wide: !wide })}
          >
            All moons <span className="switch" />
          </button>
        )}
      </div>
      {group === 'kuiper' && (
        <p className="note">Select a trans-Neptunian object (TNO) to see its orbit beyond Neptune.</p>
      )}
      <label className="catalog-search">
        <Search />
        <input
          type="search"
          value={query}
          placeholder={moons ? 'Search moons' : 'Search names or designations'}
          aria-label={'Search ' + title}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(pageSize);
          }}
        />
      </label>
      <div className="row catalog-legend">
        <span role="status">
          {count.format(matches.length)} {matches.length === 1 ? 'result' : 'results'}
        </span>
        <span>Orbit period</span>
      </div>
      {matches.slice(0, limit).map((item) => (
        <button
          className="choice"
          key={item.name}
          onClick={() => {
            scroll.current = back.current?.closest('.panel-content')?.scrollTop ?? 0;
            select({ group, name: item.name, wide });
          }}
        >
          <span className="catalog-name">{item.name}</span>
          <span className="catalog-stat">{period(item.periodDays)}</span>
          <ChevronRight />
        </button>
      ))}
      {!matches.length && <p className="note">Try part of a name or designation.</p>}
      {limit < matches.length && (
        <button className="secondary" onClick={() => setLimit(limit + pageSize)}>
          Show more
        </button>
      )}
      <p className="note">Markers show estimated orbits. Their sizes are illustrative.</p>
    </>
  );
}

export function CatalogPanel(props: CatalogProps) {
  const { focus, close } = props;
  const title = focus ? focus.name || catalogTitle(focus.group) : 'Moons & belts';
  return (
    <Panel side="catalog" title={title} close={close}>
      {focus ? <CatalogGroupView {...props} focus={focus} key={focus.group} /> : <CatalogIndex {...props} />}
    </Panel>
  );
}
