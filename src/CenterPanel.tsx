import { useLayoutEffect, useRef } from 'react';
import { ArrowLeft, ChevronRight, Crosshair, Pause, Play } from 'lucide-react';
import { massiveMoons } from './engine/barycenters';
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
  stats: CenterStats;
  select: (focus: CatalogFocus | null) => void;
  speed: number;
  play: (rate: number) => void;
};

export function CenterPanel({ focus, group, stats, select, speed, play }: Props) {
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
  useLayoutEffect(() => {
    const panel = head.current?.closest('.panel-content');
    if (panel) panel.scrollTop = 0;
  }, [focus]);
  return (
    <>
      <button className="catalog-back" ref={head} onClick={goBack}>
        <ArrowLeft />
        {earth ? 'Moons & belts' : (name ?? planet.name + ' moons')}
      </button>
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
        <button className="secondary" onClick={() => select({ group, center: true, closeUp: true })}>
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
