import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box, Search, Telescope, X } from 'lucide-react';
import { hostForStar } from './engine/exoplanets';
import { multipleFor } from './engine/multipleSystems';
import { browseStars, starOrders, starTint, STARS, type Star, type StarOrder } from './engine/stars';

const distance = (s: Star) =>
  s.distanceLy === null ? 'Unknown' : Number(s.distanceLy.toPrecision(3)).toLocaleString('en-US') + ' ly';
const count = STARS.length.toLocaleString('en-US');
const firstPage = 30;
const nextPage = 50;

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
  const [order, setOrder] = useState<StarOrder>('Highlights');
  const [limit, setLimit] = useState(firstPage);
  const stars = useMemo(() => browseStars(value, order), [value, order]);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const el = dialog.current!;
    const viewport = window.visualViewport;
    const resize = () => el.style.setProperty('--finder-height', (viewport?.height ?? innerHeight) + 'px');
    resize();
    viewport?.addEventListener('resize', resize);
    el.showModal();
    input.current!.focus();
    return () => {
      viewport?.removeEventListener('resize', resize);
      el.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="star-overlay"
      aria-label="Find a star"
      onCancel={close}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      }}
      onClick={(e) => {
        if (e.currentTarget === e.target) close();
      }}
    >
      <div className="star-finder star-browser surface">
        <div className="mw-row">
          <h2>Find a star</h2>
          <button className="exo-more" aria-label="Search exoplanets" onClick={() => systems(value)}>
            <Telescope aria-hidden="true" /> Exoplanets
          </button>
          <button aria-label="Close search" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          <Search aria-hidden="true" />
          <input
            ref={input}
            type="search"
            aria-label="Search stars"
            enterKeyHint="go"
            placeholder="Name, ID or constellation"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setLimit(firstPage);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              // Closing restores focus to Find a star. Don't activate it again.
              e.preventDefault();
              if (stars.length) select(stars[0]);
            }}
          />
        </label>
        <div className="mw-choices star-order" role="group" aria-label="Browse stars">
          {starOrders.map((choice) => (
            <button
              key={choice}
              aria-pressed={order === choice}
              onClick={() => {
                if (order === choice) return;
                setOrder(choice);
                setLimit(firstPage);
              }}
            >
              {choice === 'Highlights' && value.trim() ? 'Best match' : choice}
            </button>
          ))}
        </div>
        <div className="star-caption" role="status">
          <span>
            {value.trim()
              ? stars.length.toLocaleString('en-US') + (stars.length === 1 ? ' match' : ' matches')
              : count + ' stars'}
          </span>
          <span>{order === 'Nearest' ? 'Distance from the Sun' : 'Lower mag = brighter from Earth'}</span>
        </div>
        <div className="star-results" key={order + value} data-order={order}>
          {stars.slice(0, limit).map((s, i) => (
            <button
              className="star-result"
              key={s.id}
              autoFocus={limit > firstPage && i === limit - nextPage}
              onClick={() => select(s)}
            >
              <span className="star-name">
                <i aria-hidden="true" style={{ color: starTint(s.bv) }} />
                <b>{s.name}</b>
                <small>{[s.constellation, systemLabel(s)].filter(Boolean).join(' · ')}</small>
              </span>
              <span className="star-measures">
                {s.distanceLy === null ? 'Dist. unknown' : distance(s)}
                <small>{s.magnitude === null ? 'Mag unknown' : s.magnitude.toFixed(2) + ' mag'}</small>
              </span>
            </button>
          ))}
          {stars.length > limit && <button onClick={() => setLimit((l) => l + nextPage)}>More results</button>}
          {!stars.length && <p>No matches in this catalog. Try Sirius, HIP 91262 or Orion.</p>}
        </div>
      </div>
    </dialog>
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
