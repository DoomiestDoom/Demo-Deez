import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChartBar, ChevronRight, Crosshair, Pause, Play, X } from 'lucide-react';
import { massiveMoons, moonBalance } from './engine/barycenters';
import { catalogEntries } from './engine/catalog';
import { ONE_HOUR } from './engine/calendar';
import { DAYS_PER_SECOND } from './engine/solar';
import { SOLAR_DATA } from './engine/solarData';
import type { CatalogFocus, CenterStats, MoonPlanet } from './types';

const value = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });
export function distance(km: number) {
  if (km === 0) return '0 km';
  const [factor, unit] =
    km >= 1
      ? ([1, 'km'] as const)
      : km >= 0.001
        ? ([1e3, 'm'] as const)
        : km >= 0.00001
          ? ([1e5, 'cm'] as const)
          : km >= 1e-6
            ? ([1e6, 'mm'] as const)
            : ([1e9, 'µm'] as const);
  return value.format(km * factor) + ' ' + unit;
}

type Props = {
  focus: CatalogFocus;
  group: MoonPlanet;
  days: number;
  stats: CenterStats;
  select: (focus: CatalogFocus | null) => void;
  speed: number;
  play: (rate: number) => void;
};

export function CenterPanel({ focus, group, days, stats, select, speed, play }: Props) {
  const planet = SOLAR_DATA[group];
  const earth = group === 3;
  const { name, closeUp, wide } = focus;
  const moon = earth ? 'Moon' : name;
  const list = massiveMoons(group);
  const all = catalogEntries(group);
  const { periodDays, offsetKm, moonOffsetKm, separationKm, magnification } = stats;
  const scale = closeUp && magnification > 1;
  const rate =
    periodDays < 1.6
      ? ONE_HOUR
      : periodDays < 10
        ? 0.1
        : periodDays < 22
          ? 0.25
          : periodDays < 48
            ? 0.5
            : periodDays < 100
              ? 1
              : periodDays < 200
                ? 2
                : 5;
  const hours = rate * DAYS_PER_SECOND * 24;
  const goBack = () => select(earth ? null : { group, ...(name ? { name } : {}) });
  const head = useRef<HTMLButtonElement>(null);
  const [compare, setCompare] = useState(false);
  const balance = useMemo(
    () => compare && group !== 3 && !name ? moonBalance(group, days) : null,
    [compare, group, name, days],
  );
  const previous = useRef<{ name: string; focus: CatalogFocus } | null>(null);
  useLayoutEffect(() => {
    const panel = head.current?.closest('.panel-content');
    if (!panel) return;
    panel.scrollTop = 0;
    if (!previous.current) return;
    if (name) return head.current?.focus({ preventScroll: true });
    const row = panel.querySelector<HTMLButtonElement>(`[data-moon="${CSS.escape(previous.current.name)}"]`);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
    previous.current = null;
  }, [focus]);
  const back = (
    <button className="catalog-back" ref={head} onClick={goBack}>
      <ArrowLeft />
      {earth ? 'Moons & belts' : (name ?? planet.name + ' moons')}
    </button>
  );
  const playOrbit = (
    <button className="primary" onClick={() => play(rate)}>
      {speed === rate ? (
        <>
          <Pause /> Pause orbit
        </>
      ) : (
        <>
          <Play /> Play orbit ·{' '}
          {hours >= 24 ? value.format(hours / 24) + ' d/s' : value.format(hours) + ' h/s'}
        </>
      )}
    </button>
  );
  const navigation = moon ? back : (
    <div className="row balance-nav">
      {back}
      <button className="catalog-compare" aria-pressed={compare} onClick={() => setCompare(!compare)}>
        {compare ? <X aria-hidden="true" /> : <ChartBar aria-hidden="true" />} Moon balance
      </button>
    </div>
  );
  if (balance) {
    return (
      <>
        {navigation}
        <div className="moon-balance">
          <dl>
            <div>
              <dt>{planet.name} to center</dt>
              <dd data-offset="planet">{distance(offsetKm)}</dd>
            </div>
            <div>
              <dt>If moons lined up</dt>
              <dd>{distance(balance.alignedKm)}</dd>
            </div>
          </dl>
          <div className="balance-track" aria-hidden="true">
            <i style={{ width: (100 * offsetKm) / balance.alignedKm + '%' }} />
          </div>
          {playOrbit}
          <p>
            The bars show how much each moon adds or cancels along the line from {planet.name} to the shared center.
          </p>
          {scale && <span className="planet-key"><i /> Gold marker motion ×{magnification.toLocaleString('en-US')}</span>}
          <div className="row balance-key" aria-hidden="true">
            <span>− Cancels</span><span>Adds +</span>
          </div>
          {balance.contributions.map(({ name, km }) => {
            const amount = distance(Math.abs(km));
            return (
              <button
                key={name}
                className="choice"
                data-moon={name}
                data-negative={km < 0}
                aria-label={name + ' · View pair with ' + planet.name}
                aria-describedby={'balance-' + name}
                onClick={() => {
                  previous.current = { name, focus };
                  select({ group, center: true, name, closeUp });
                }}
              >
                <span className="catalog-name">{name}</span>
                <span className="catalog-stat">{km < 0 ? '−' : '+'}{amount}</span>
                <span hidden id={'balance-' + name}>{km < 0 ? 'Cancels ' : 'Adds '}{amount}</span>
                <span className="balance-track" aria-hidden="true">
                  <i style={{ width: (50 * Math.abs(km)) / balance.largestKm + '%' }} />
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            );
          })}
          <p>
            Choose a moon to see the pair alone. The full width of the top bar shows the offset if all{' '}
            {list.length} moons with mass data lined up on one side at their current distances.
          </p>
        </div>
      </>
    );
  }
  return (
    <>
      {navigation}
      <div className="system-views">
        <button aria-pressed={!closeUp} onClick={() => select({ ...focus, closeUp: false })}>
          Orbits
        </button>
        <button aria-pressed={!!closeUp} onClick={() => select({ ...focus, closeUp: true })}>
          Planet motion
        </button>
      </div>
      <div className="center-legend">
        <span className="center-key">
          <i />
          Shared center of mass
        </span>
        {closeUp && (
          <span className="planet-key">
            <i />
            {planet.name} center{scale ? ' · motion ×' + magnification.toLocaleString('en-US') : ''}
          </span>
        )}
      </div>
      <dl>
        <div>
          <dt>{planet.name} to center</dt>
          <dd data-offset="planet">{distance(offsetKm)}</dd>
        </div>
        {moon && moonOffsetKm !== undefined && separationKm !== undefined ? (
          <>
            <div>
              <dt>{moon} to center</dt>
              <dd>{distance(moonOffsetKm)}</dd>
            </div>
            <div>
              <dt>Separation</dt>
              <dd>{distance(separationKm)}</dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt>Mean radius</dt>
              <dd>{distance(planet.radiusKm)}</dd>
            </div>
            <div>
              <dt>Moons with mass data</dt>
              <dd>
                {list.length} of {all.length}
              </dd>
            </div>
          </>
        )}
      </dl>
      {playOrbit}
      <p className="note">
        {earth
          ? 'Both bodies move under mutual gravity. The turquoise marker shows their shared center at true scale.'
          : scale
            ? 'Only the gold marker and its path are magnified. The planet stays at its true position.'
            : 'Distances and radii are to scale. Switch to Planet motion to see the small displacement.'}{' '}
        {!earth &&
          (moon
            ? 'This center uses the planet and this moon alone.'
            : 'Only moons with a published mass parameter contribute.')}
      </p>
      {moon && !earth && (
        <button className="secondary" onClick={() => select(previous.current?.focus ?? { group, center: true, closeUp: true })}>
          <Crosshair /> Whole system
        </button>
      )}
      {!moon && (
        <>
          {!closeUp && (
            <button
              className="option"
              role="switch"
              aria-checked={!!wide}
              onClick={() => select({ ...focus, wide: !wide })}
            >
              All moons <span className="switch" />
            </button>
          )}
          <div className="row catalog-legend">
            <span>Individual pairs</span>
            <span>Orbit period</span>
          </div>
          {list.map((m) => (
            <button
              className="choice"
              key={m.name}
              onClick={() => select({ group, center: true, name: m.name, closeUp })}
            >
              <span className="catalog-name">
                {planet.name} &amp; {m.name}
              </span>
              <span className="catalog-stat">{value.format(m.periodDays)} d</span>
              <ChevronRight />
            </button>
          ))}
        </>
      )}
    </>
  );
}
