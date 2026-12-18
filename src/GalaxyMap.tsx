import { useMemo } from 'react';
import { galacticOrbit, GALACTIC_PERIOD_MYR } from './engine/galactic';
import milkyWay from './maps/gaia-milky-way.webp';

// ESA's labelled version spans 40 kpc. Looking from Galactic north, the
// Sun is below the center and moves left. +X points up and +Y left.
function point(time: number) {
  const { pos, vel } = galacticOrbit(time);
  return { x: 500 - 25 * pos.y, y: 500 - 25 * pos.x, z: pos.z, distance: pos.length(), speed: vel.length() };
}

const steps = 720;
const scale = GALACTIC_PERIOD_MYR / steps;

export function GalaxyMap({ time }: { time: number }) {
  const track = useMemo(() => Array.from({ length: steps + 1 }, (_, i) => point(i * scale)), []);
  const p = point(time),
    start = track[0];
  const sample = time / scale;
  const coordinates = (q: typeof p) => q.x.toFixed(3) + ',' + q.y.toFixed(3);
  const line = useMemo(() => track.map(coordinates), [track]);
  return (
    <div className="galaxy-map" aria-label="Modeled orbit of the Solar System around the Milky Way">
      <div className="galaxy-disk">
        <img
          src={milkyWay}
          draggable="false"
          alt="ESA Gaia artist’s impression of the Milky Way from above its disk"
        />
        <svg viewBox="0 0 1000 1000" aria-hidden="true">
          <polyline points={line.join(' ')} className="map-outline" />
          <polyline points={line.join(' ')} className="map-guide" />
          <polyline
            points={line
              .slice(0, Math.floor(sample) + 1)
              .concat(coordinates(p))
              .join(' ')}
            className="map-progress"
          />
        </svg>
        <span className="galaxy-core">
          <i />
          Galactic center
        </span>
        <span className="galaxy-today" style={{ left: start.x / 10 + '%', top: start.y / 10 + '%' }}>
          <i />
          {time > 0 ? 'Today' : 'Solar System'}
        </span>
        <span className="galaxy-location" style={{ left: p.x / 10 + '%', top: p.y / 10 + '%' }} />
      </div>
      <div className="galaxy-readings">
        <div>
          <small>From the center</small>
          {p.distance.toFixed(2)} kpc
        </div>
        <div>
          <small>Orbital speed</small>
          {Math.round(p.speed)} km/s
        </div>
        <div>
          <small>{p.z >= 0 ? 'Above' : 'Below'} the disk plane</small>
          {Math.round(Math.abs(p.z) * 1000)} pc
        </div>
      </div>
      <div className="map-credit">Illustration · ESA/Gaia/DPAC, Stefan Payne-Wardenaar</div>
    </div>
  );
}
