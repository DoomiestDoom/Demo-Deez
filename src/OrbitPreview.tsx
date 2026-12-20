import { useMemo } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { eccentricAnomaly } from './engine/exoDynamics';
import { previewSample, previewTarget } from './engine/orbitPreview';

const number = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 }).format;

// Face-on relative ellipse, periapsis on the right. The small dots mark
// equal times, so the wider gaps show where the companion moves fastest.
function RelativeOrbit({ ecc, x, y }: { ecc: number; x: number; y: number }) {
  const a = 43;
  const b = a * Math.sqrt(1 - ecc * ecc);
  const focus = a * ecc;
  const dots = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const E = eccentricAnomaly((i * Math.PI) / 6, ecc);
    return <circle key={i} cx={a * Math.cos(E)} cy={-b * Math.sin(E)} r="1.6" />;
  }), [ecc]);
  const cx = focus + a * x;
  const cy = -a * y;
  return (
    <svg className="relative-orbit" viewBox="-50 -50 100 100" role="img">
      <title>Face-on relative orbit. Dots mark equal time intervals.</title>
      <ellipse rx={a} ry={b} fill="none" stroke="currentColor" strokeWidth="1.3" />
      <g fill="currentColor">{dots}</g>
      <line x1={focus} y1="0" x2={cx} y2={cy} stroke="#9ceacc" strokeWidth="2" />
      <circle cx={focus} r="4" fill="#ffbb73" />
      <circle cx={cx} cy={cy} r="4" fill="#101a29" stroke="#a2e3fb" strokeWidth="2.5" />
    </svg>
  );
}

type Props = {
  target: ReturnType<typeof previewTarget>;
  jd: number;
  fraction: number;
  elapsed: string;
  playing: boolean;
  toggle: () => void;
  seek: (fraction: number) => void;
  close: () => void;
};

export function OrbitPreview({ target, jd, fraction, elapsed, playing, toggle, seek, close }: Props) {
  const { path, label, description, illustrative } = target;
  const { x, y, separation, speed, closest, farthest } = previewSample(path, jd, fraction);
  const distance = number(separation) + ' AU';
  const velocity = number(speed) + ' km/s';
  const reading = 'Separation ' + distance + ', relative speed ' + velocity;
  const jump = (name: string, to: number) => (
    <button aria-pressed={fraction === to} onClick={() => seek(to)}>{name}</button>
  );
  return (
    <div className="orbit-preview surface" role="group" aria-label={'Orbit preview, ' + description}>
      <RelativeOrbit ecc={path.ecc} x={x} y={y} />
      <div className="orbit-caption">
        <strong title={description}>{label}</strong>
        <span>{illustrative && 'Illustrative · '}+{elapsed}</span>
      </div>
      <dl className="orbit-readings" aria-live={playing ? 'off' : 'polite'}>
        <div><dt>Separation</dt><dd>{distance}</dd></div>
        <div><dt>Relative speed</dt><dd>{velocity}</dd></div>
      </dl>
      <div className="orbit-jumps">
        {closest === null || farthest === null
          ? <span>Circular fit · Constant separation</span>
          : <>{jump('Closest', closest)}{jump('Farthest', farthest)}</>}
      </div>
      <div className="orbit-playback">
        <button className="mw-play" aria-label={playing ? 'Pause preview' : 'Play preview'}
          onClick={toggle} autoFocus>
          {playing ? <Pause /> : <Play />}
        </button>
        <input
          type="range"
          aria-label="Orbit preview time"
          aria-valuetext={elapsed + ' elapsed, ' + reading}
          min={0}
          max={1}
          step={0.0001}
          value={fraction}
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
        <button onClick={close} aria-label="Exit orbit preview"><X /></button>
      </div>
    </div>
  );
}
