import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, ScanLine, X } from 'lucide-react';
import { transitDurationRatio, transitHeight, transitSample, transitStops } from './engine/transit';
import './transit.css';

const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumSignificantDigits: 3 }).format;
const reading = (value: number, spoken = false) =>
  value >= 0.9995 && value < 1 ? (spoken ? 'over 99.9%' : '>99.9%') : percent(value);
const steps = 1000;
const playbackMs = 8000;

function description(ratio: number, height: number) {
  if (!height) return 'Raise the path to see how the width and depth of the dip change.';
  const duration = transitDurationRatio(ratio, height);
  if (!duration) return 'The disks don’t overlap. The star stays just as bright.';
  const depth = height <= Math.abs(1 - ratio) ? 'just as deep' : 'shallower';
  return `Compared with Center, the dip is ${depth} and lasts ${reading(duration, true)} as long.`;
}

function TransitPlot({ ratio, height, progress }: { ratio: number; height: number; progress: number }) {
  const { x, y, blocked } = transitSample(ratio, height, progress);
  // Keep the two disks to scale, with the planet directly above its point
  // on the light curve. All heights use the same brightness scale.
  const start = transitSample(ratio, height, 0);
  const scale = 194 / (ratio - start.x);
  const left = 200 + scale * start.x;
  const cx = 200 + scale * x;
  const cy = 110 - scale * y;
  const radius = scale * ratio;
  const peak = transitSample(ratio, height, 0.5).blocked;
  const depth = 56 / Math.min(1, ratio ** 2);
  // Sample at every slider stop so even a subpixel disk stays on the curve.
  const curve = useMemo(() => Array.from({ length: steps + 1 }, (_, i) => {
    const sample = transitSample(ratio, height, i / steps);
    return (200 + scale * sample.x).toFixed(2) + ',' + (228 + sample.blocked * depth).toFixed(2);
  }).join(' '), [ratio, height, scale, depth]);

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
      <text x="10" y="190" className="transit-value">{reading(blocked)}</text>
      <text x="390" y="167" textAnchor="end">Deepest dip</text>
      <text x="390" y="190" textAnchor="end" className="transit-value">{reading(peak)}</text>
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
  const [step, setStep] = useState(transitStops.Center);
  const [progress, setProgress] = useState(0);
  const [playing, play] = useState(false);
  const changePath = (value: number) => {
    play(false);
    setStep(value);
  };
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

  const height = transitHeight(ratio, step);
  // Resolve each small step near the limb without adding digits to larger jumps.
  const formatHeight = useMemo(() => new Intl.NumberFormat('en-US', {
    style: 'percent', maximumFractionDigits: ratio < 0.004 ? 3 : ratio < 0.04 ? 2 : 1,
  }).format, [ratio]);
  const heightLabel = formatHeight(height);
  const peak = transitSample(ratio, height, 0.5).blocked;
  const blocked = transitSample(ratio, height, progress).blocked;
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
        {Object.entries(transitStops).map(([choice, value]) => (
          <button key={choice} aria-pressed={value === step} onClick={() => changePath(value)}>{choice}</button>
        ))}
      </div>
      <label className="slider transit-height" htmlFor="transit-height">
        <span>Path height <output aria-hidden="true">{heightLabel} of star radius</output></span>
        <input
          id="transit-height" type="range" min={0} max={transitStops.Miss} value={step}
          aria-valuetext={`${heightLabel} of the star’s radius above center`}
          onChange={(event) => changePath(event.target.valueAsNumber)}
        />
      </label>
      <div className="transit-stage">
        <TransitPlot ratio={ratio} height={height} progress={progress} />
        <input
          type="range" min={0} max={steps} value={Math.round(progress * steps)}
          aria-label="Transit position"
          aria-valuetext={`${percent(progress)} along path, ${reading(blocked, true)} of starlight blocked`}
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
      <p aria-live="polite" aria-atomic="true">
        {description(ratio, height)} <span className="sr-only">Deepest dip {reading(peak, true)}.</span>
      </p>
      <small>Fixed catalog sizes and a uniformly bright star. Paths and timing are illustrative.</small>
    </dialog>
  );
}
