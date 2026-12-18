import { useMemo, useState } from 'react';
import { ArrowRight, Box, Search, Telescope, X } from 'lucide-react';
import { hostForStar } from './engine/exoplanets';
import { multipleFor } from './engine/multipleSystems';
import { STARS, searchStars, type Star } from './engine/stars';

const examples = [
  'Proxima Centauri',
  'Alpha Centauri A',
  "Barnard's Star",
  'Sirius',
  'Vega',
  'Polaris',
  'Betelgeuse',
  'TRAPPIST-1',
];
const highlights = examples.map((name) => STARS.find((s) => s.name === name)!).filter(Boolean);
const distance = (s: Star) =>
  s.distanceLy === null ? 'Unknown' : Number(s.distanceLy.toPrecision(3)).toLocaleString('en-US') + ' ly';
const count = STARS.length.toLocaleString('en-US');
function systemLabel(star: Star) {
  const host = hostForStar(star);
  const multiple = multipleFor(host?.name ?? star.name);
  const planets = host?.planets.length ?? 0;
  return [
    multiple && multiple.stars.length + ' stars',
    planets ? planets + (planets === 1 ? ' planet' : ' planets') : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function StarFinder({
  select,
  close,
  systems,
}: {
  select: (s: Star) => void;
  close: () => void;
  systems: (q: string) => void;
}) {
  const [value, setValue] = useState('');
  const [limit, setLimit] = useState(30);
  const stars = useMemo(() => (value.trim() ? searchStars(value) : highlights), [value]);
  return (
    <div
      className="star-overlay"
      onPointerDown={(e) => {
        if (e.currentTarget === e.target) close();
      }}
    >
      <div className="star-finder surface" role="dialog" aria-label="Find a star">
        <div className="mw-row">
          <h2>Find a star</h2>
          <button aria-label="Close search" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search stars"
            autoFocus
            placeholder="Name, HIP number or constellation"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setLimit(30);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && stars.length) select(stars[0]);
            }}
          />
        </label>
        <button className="exo-more" onClick={() => systems(value)}>
          <Telescope /> Search exoplanets <ArrowRight />
        </button>
        <div className="star-caption">
          {value.trim()
            ? stars.length.toLocaleString('en-US') + (stars.length === 1 ? ' match' : ' matches')
            : 'Highlights'}
          <span>{count} stars</span>
        </div>
        <div className="star-results" key={value}>
          {stars.slice(0, limit).map((s) => (
            <button key={s.id} onClick={() => select(s)}>
              <span>
                <b>{s.name}</b>
                <small>{[s.constellation, systemLabel(s)].filter(Boolean).join(' · ')}</small>
              </span>
              <span>{distance(s)}</span>
              <ArrowRight />
            </button>
          ))}
          {stars.length > limit && <button onClick={() => setLimit((l) => l + 50)}>More results</button>}
          {!stars.length && <p>No matches in this catalog. Try Sirius, HIP 91262 or Orion.</p>}
        </div>
      </div>
    </div>
  );
}

export function StarInfo({
  star: s,
  travel,
  sky,
  switchView,
  close,
}: {
  star: Star;
  travel: () => void;
  sky: boolean;
  switchView: () => void;
  close: () => void;
}) {
  const summary = systemLabel(s);
  const id = s.hip ? 'HIP ' + s.hip : s.aliases.find((a) => a.startsWith('Gl ') || a.startsWith('2MASS '));
  return (
    <aside className="star-info surface" aria-label="Selected star">
      <div className="mw-row">
        <h2>{s.name}</h2>
        <button aria-label="Clear star" onClick={close}>
          <X />
        </button>
      </div>
      <p>{[s.constellation, id !== s.name ? id : undefined].filter(Boolean).join(' · ')}</p>
      <dl>
        <div>
          <dt>Distance</dt>
          <dd>{distance(s)}</dd>
        </div>
        <div>
          <dt>Spectrum</dt>
          <dd>{s.spectral || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Apparent mag.</dt>
          <dd>{s.magnitude?.toFixed(2) ?? 'Unknown'}</dd>
        </div>
      </dl>
      <div className="star-trips">
        <button className="star-travel" onClick={travel} aria-label={'Travel to ' + s.name}>
          Travel{summary ? ' · ' + summary.split(' · ')[0] : ''}
        </button>
        {(!sky || s.distanceLy !== null) && (
          <button className="star-switch" onClick={switchView}>
            {sky ? (
              <>
                <Box /> Show in 3D
              </>
            ) : (
              <>
                <Telescope /> Show in sky
              </>
            )}
          </button>
        )}
      </div>
    </aside>
  );
}
