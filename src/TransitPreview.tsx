import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, ScanLine, X } from 'lucide-react';
import { transitPaths, transitSample, type TransitPath } from './engine/transit';
import './transit.css';

const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumSignificantDigits: 3 }).format;
const steps = 1000;
const playbackMs = 8000;
const description = {
  Center: 'The dip shows how much of the star’s disk the planet covers.',
  Grazing: 'The disks barely overlap. The dip is shorter and shallower.',
  Miss: 'The planet misses the star’s disk. We see no dip in starlight.',
};

function TransitPlot({ ratio, path, progress }: { ratio: number; path: TransitPath; progress: number }) {
  const { x, y, blocked } = transitSample(ratio, path, progress);
  // Keep the two disks to scale, with the planet directly above its point
  // on the light curve. All three paths use the same brightness scale.
  const start = transitSample(ratio, path, 0);
  const scale = 194 / (ratio - start.x);
  const left = 200 + scale * start.x;
  const cx = 200 + scale * x;
  const cy = 110 - scale * y;
  const radius = scale * ratio;
  const peak = transitSample(ratio, path, 0.5).blocked;
  const depth = 56 / Math.min(1, ratio ** 2);
  // Sample at every slider stop so even a subpixel disk stays on the curve.
  const curve = useMemo(() => Array.from({ length: steps + 1 }, (_, i) => {
    const sample = transitSample(ratio, path, i / steps);
    return (200 + scale * sample.x).toFixed(2) + ',' + (228 + sample.blocked * depth).toFixed(2);
  }).join(' '), [ratio, path, scale, depth]);

  return (
    <svg className="transit-plot" viewBox="0 0 400 296" aria-hidden="true">
      <defs>
        <radialGradient id="transit-glow">
          <stop offset="0.62" stopColor="#ff9748" stopOpacity=".44" />
          <stop offset="1" stopColor="#ff9748" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="110" r={scale * 1.55} fill="url(#transit-glow)" />
      <circle cx="200" cy="110" r={scale} fill="#ffce8d" />
      <path d={`M${left} ${cy}H${400 - left}`} stroke="#8a9fb5" strokeDasharray="3 5" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={radius} fill="#050910" stroke="#8cb3cb" strokeWidth={radius > 2 ? 0.8 : 0} />
      {radius < 4 && (
        <path d={`M${cx} ${cy - 14}v8m0 12v8`} stroke="#548cae" strokeWidth="2" />
      )}
      <text x="10" y="167">Blocked now</text>
      <text x="10" y="190" className="transit-value">{percent(blocked)}</text>
      <text x="390" y="167" textAnchor="end">Deepest dip</text>
      <text x="390" y="190" textAnchor="end" className="transit-value">{percent(peak)}</text>
      <text x="200" y="213" textAnchor="middle">Starlight</text>
      <path d={`M${left} 228H${400 - left}M${left} 284H${400 - left}`} stroke="#253647" />
      <polyline points={curve} stroke="#8ee4ff" strokeWidth="2.5" fill="#72d9ff18" />
      <path d={`M${cx} 223V290`} stroke="#ffbb73" strokeWidth="1.5" />
      <circle cx={cx} cy={228 + blocked * depth} r="5" fill="#ffbb73" stroke="#050910" />
    </svg>
  );
}

export function TransitPreview({ name, ratio, close }: { name: string; ratio: number; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [path, setPath] = useState<TransitPath>('Center');
  const [progress, setProgress] = useState(0);
  const [playing, play] = useState(false);
  const seek = (position: number) => {
    play(false);
    setProgress(position);
  };
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - progress * playbackMs;
    let frame: number;
    const tick = (now: number) => {
      const next = Math.max(0, Math.round((now - start) * steps / playbackMs) / steps);
      if (next >= 1) return seek(1);
      setProgress(next);
      frame = requestAnimationFrame(tick);
    };
    const pauseHidden = () => { if (document.hidden) play(false); };
    document.addEventListener('visibilitychange', pauseHidden);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', pauseHidden);
    };
  }, [playing]);

  const peak = transitSample(ratio, path, 0.5).blocked;
  const blocked = transitSample(ratio, path, progress).blocked;
  return (
    <dialog
      ref={dialog}
      className="transit-preview"
      aria-labelledby="transit-title"
      onCancel={close}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="transit-heading">
        <h2 id="transit-title">{name} <span>Transit</span></h2>
        <button className="icon" aria-label="Close transit" onClick={close}><X /></button>
      </div>
      <div className="segments" role="group" aria-label="Planet path">
        {transitPaths.map((choice) => (
          <button key={choice} aria-pressed={choice === path} onClick={() => {
            play(false);
            setPath(choice);
          }}>{choice}</button>
        ))}
      </div>
      <div className="transit-stage">
        <TransitPlot ratio={ratio} path={path} progress={progress} />
        <input
          type="range" min={0} max={steps} value={Math.round(progress * steps)}
          aria-label="Transit position"
          aria-valuetext={`${percent(progress)} along path, ${percent(blocked)} of starlight blocked`}
          onChange={(event) => seek(event.target.valueAsNumber / steps)}
        />
      </div>
      <div className="transit-actions">
        <button onClick={() => {
          if (progress === 1) setProgress(0);
          play(!playing);
        }}>
          {playing ? <Pause /> : <Play />}
          {playing ? 'Pause transit' : progress === 1 ? 'Replay transit' : 'Play transit'}
        </button>
        <button onClick={() => seek(0.5)}><ScanLine /> Midpoint</button>
      </div>
      <p aria-live="polite">
        {description[path]} <span className="sr-only">Deepest dip {percent(peak)}.</span>
      </p>
      <small>Fixed catalog sizes and a uniformly bright star. Paths and timing are illustrative.</small>
    </dialog>
  );
}
