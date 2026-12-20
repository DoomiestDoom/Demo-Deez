import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { Vector3 } from 'three';
import { galacticOrbit, galacticTurn, GALACTIC_PERIOD_MYR } from './engine/galactic';
import milkyWay from './maps/gaia-milky-way.webp';

// ESA's labelled version spans 40 kpc. Looking from Galactic north, the
// Sun is below the center and moves left. +X points up and +Y left.
const x = (pos: Vector3) => 500 - 25 * pos.y;
const y = (pos: Vector3) => 500 - 25 * pos.x;
const coordinates = (pos: Vector3) => x(pos).toFixed(3) + ',' + y(pos).toFixed(3);
const location = (pos: Vector3) => ({ left: x(pos) / 10 + '%', top: y(pos) / 10 + '%' });
const progress = (time: number) => (100 * time) / GALACTIC_PERIOD_MYR + '%';
const limitPc = 150;

function orbitPaths() {
  const { samples, crossings } = galacticTurn();
  const line = samples.map(({ pos }) => coordinates(pos));
  return {
    start: samples[0].pos,
    line,
    outline: line.join(' '),
    profile: samples.map(({ time, pos }) => time.toFixed(4) + ',' + (-1000 * pos.z).toFixed(3)).join(' '),
    stops: crossings.map((time) => {
      const { pos, vel } = galacticOrbit(time);
      return { time, pos, direction: vel.z > 0 ? 'northbound' : 'southbound' };
    }),
  };
}

type Props = {
  time: number;
  playing: boolean;
  toggle: () => void;
  seek: (time: number) => void;
};

export function GalaxyMap({ time, playing, toggle, seek }: Props) {
  const { start, line, outline, profile, stops } = useMemo(orbitPaths, []);
  const { pos, vel } = galacticOrbit(time);
  const sample = Math.floor((time / GALACTIC_PERIOD_MYR) * (line.length - 1));
  const index = stops.findIndex((stop) => stop.time === time);
  const previous = stops.filter((stop) => stop.time < time).at(-1);
  const next = stops.find((stop) => stop.time > time);
  // Only the computed stops are on the plane. Nearby samples can still
  // round to zero in whole parsecs, so keep their direction and side.
  const height = index >= 0 ? 0 : pos.z * 1000;
  const plane = (height === 0 ? 'On' : height > 0 ? 'Above' : 'Below') + ' the disk plane';
  const distance = height !== 0 && Math.abs(height) < 0.5 ? '<1' : Math.round(Math.abs(height));
  const direction = vel.z > 0 ? 'North' : 'South';
  const speed = Math.abs(vel.z);
  const motion = direction + ' · ' + (speed < 0.05 ? '<0.1' : speed.toFixed(1)) + ' km/s';
  const elapsed = time ? '+' + time.toFixed(1) + ' million years' : 'Present day';
  const crossing = index >= 0 ? 'Crossing ' + (index + 1) + '/' + stops.length : stops.length + ' crossings';
  const reading = [elapsed, distance + ' pc ' + plane.toLowerCase(), motion].join(', ');

  return (
    <>
      <div className="galaxy-readings">
        <div>
          <small>From the center</small>
          {pos.length().toFixed(2)} kpc
        </div>
        <div>
          <small>Orbital speed</small>
          {Math.round(vel.length())} km/s
        </div>
        <div>
          <small>{plane}</small>
          {distance} pc
        </div>
      </div>
      <div className="galaxy-map" role="group" aria-label="Modeled orbit of the Solar System around the Milky Way">
        <div className="galaxy-disk">
          <img
            src={milkyWay}
            draggable="false"
            alt="ESA Gaia artist’s impression of the Milky Way from above its disk"
          />
          <svg viewBox="0 0 1000 1000" aria-hidden="true">
            <polyline points={outline} className="map-outline" />
            <polyline points={outline} className="map-guide" />
            <polyline
              points={line.slice(0, sample + 1).concat(coordinates(pos)).join(' ')}
              className="map-progress"
            />
          </svg>
          <span className="galaxy-core">
            <i />
            Galactic center
          </span>
          <span className="galaxy-today" style={location(start)}>
            <i />
            {time > 0 ? 'Today' : 'Solar System'}
          </span>
          {stops.map((stop, i) => {
            const label = 'Disk crossing ' + (i + 1) + ' · +' + stop.time.toFixed(1) + ' Myr · ' + stop.direction;
            return (
              <button
                key={stop.time}
                className="galaxy-stop"
                style={location(stop.pos)}
                aria-label={label}
                title={label}
                aria-current={index === i ? 'step' : undefined}
                onClick={() => seek(stop.time)}
              />
            );
          })}
          <span className="galaxy-location" style={location(pos)} />
        </div>
      </div>
      <div className="mw-bottom">
        <div className="mw-scrub surface">
          <div className="galaxy-height">
            <div aria-hidden="true">
              <span>+{limitPc} pc</span>
              <span>Plane</span>
              <span>−{limitPc} pc</span>
            </div>
            <div className="galaxy-profile">
              <svg
                aria-hidden="true"
                viewBox={[0, -limitPc, GALACTIC_PERIOD_MYR, 2 * limitPc].join(' ')}
                preserveAspectRatio="none"
              >
                <polyline points={profile} />
                <polyline
                  points={profile}
                  className="map-progress"
                  style={{ clipPath: 'inset(0 ' + progress(GALACTIC_PERIOD_MYR - time) + ' 0 0)' }}
                />
              </svg>
              {stops.map((stop) => (
                <i key={stop.time} style={{ left: progress(stop.time) }} />
              ))}
              <div className="galaxy-cursor" style={{ left: progress(time) }}>
                <i style={{ top: 50 * (1 - height / limitPc) + '%' }} />
              </div>
              <input
                type="range"
                min={0}
                max={GALACTIC_PERIOD_MYR}
                step="any"
                aria-label="Million years from now"
                aria-valuetext={reading}
                value={time}
                onChange={(e) => seek(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="mw-player">
            <button aria-label="Return to present" onClick={() => seek(0)}>
              <RotateCcw />
            </button>
            <button
              className="mw-play"
              aria-label={playing ? 'Pause Galactic orbit' : 'Play Galactic orbit'}
              onClick={toggle}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <div className="mw-time">
              <output aria-live={playing ? 'off' : 'polite'} aria-label={reading}>
                {time ? (
                  <>+{time.toFixed(1)} <span>million years</span><abbr>Myr</abbr></>
                ) : 'Present day'}
              </output>
              <span>{motion}</span>
            </div>
            <div className="galaxy-crossings" role="group" aria-label="Jump to a disk crossing">
              <button
                aria-label="Previous disk crossing"
                aria-disabled={!previous}
                onClick={() => previous && seek(previous.time)}
              >
                <ChevronLeft />
              </button>
              <span>{crossing}</span>
              <button
                aria-label="Next disk crossing"
                aria-disabled={!next}
                onClick={() => next && seek(next.time)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
        <small>One turn ≈ {Math.round(GALACTIC_PERIOD_MYR)} Myr · 10 million years per second</small>
      </div>
      <div className="map-credit">Illustration · ESA/Gaia/DPAC, Stefan Payne-Wardenaar</div>
    </>
  );
}
