import { memo, useEffect, useState } from 'react';
import { ChevronRight, Radio, Send, X } from 'lucide-react';
import { formatDelay, lightSeconds, pulseRate } from './engine/lightTime';
import { solarMap } from './engine/surfaceMaps';
import type { SolarReading } from './types';
import './lightTime.css';

type Target = SolarReading & { earthKm: number };
const kmFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function LightTimeLink({ km, open, describe }: { km?: number; open: () => void; describe?: boolean }) {
  return (
    <button className="light-link" aria-label={describe ? 'Light travel time' : undefined} onClick={open}>
      <Radio aria-hidden="true" />
      {describe ? (
        <span>Light travel time<small>Time a signal from Earth and back.</small></span>
      ) : km === undefined ? 'Light travel time' : 'Light from Earth'}
      {km !== undefined && <span className="light-delay">{formatDelay(lightSeconds(km))}</span>}
      <ChevronRight aria-hidden="true" />
    </button>
  );
}

export const World = memo(function World({ index }: { index: number }) {
  const map = solarMap(index);
  return (
    <i
      aria-hidden="true"
      className="signal-world"
      data-world={index}
      style={map ? { backgroundImage: 'url(' + map + ')' } : undefined}
    />
  );
});

function Pulse({ target }: { target: Target }) {
  const [sent, setSent] = useState<{ km: number }>();
  const [phase, setPhase] = useState<'out' | 'back' | 'received'>('out');
  // Hold the geometric estimate for both legs of a pulse. Neither playback
  // speed nor the simulation's pause button controls the demonstration.
  const km = sent?.km ?? target.earthKm;
  const seconds = lightSeconds(km);
  const rate = pulseRate(seconds);
  const duration = seconds / rate;
  useEffect(() => {
    if (sent === undefined) return;
    const back = window.setTimeout(() => setPhase('back'), duration * 1000);
    const done = window.setTimeout(() => setPhase('received'), duration * 2000);
    const live = window.setTimeout(() => setSent(undefined), duration * 2000 + 2400);
    return () => {
      clearTimeout(back);
      clearTimeout(done);
      clearTimeout(live);
    };
  }, [sent, duration]);

  const running = sent !== undefined && phase !== 'received';
  const message = sent === undefined
    ? 'Distance from Earth'
    : { out: 'Outbound', back: 'Returning', received: 'Echo received' }[phase];

  return (
    <div className="signal">
      <div className="signal-route">
        <World index={3} />
        <div className="signal-path">
          <span role="status">{message}</span>
          <div className="signal-beam" aria-hidden="true">
            {running && <i style={{ animationDuration: duration + 's' }} />}
          </div>
          <span>{kmFormat.format(km)} km</span>
        </div>
        <World index={target.index} />
      </div>
      <div className="signal-names">
        <span>Earth</span>
        <span>{target.name}</span>
      </div>
      <dl>
        <div><dt>One way</dt><dd>{formatDelay(seconds)}</dd></div>
        <div><dt>Round trip</dt><dd>{formatDelay(seconds * 2)}</dd></div>
      </dl>
      <button
        className="primary"
        onClick={() => {
          if (running) setSent(undefined);
          else {
            setPhase('out');
            setSent({ km: target.earthKm });
          }
        }}
      >
        {running ? <X /> : <Send />}
        {running ? 'Cancel pulse' : 'Send pulse'}
        <span>{rate === 1 ? 'Real time' : kmFormat.format(rate) + '×'}</span>
      </button>
    </div>
  );
}

export function LightTime({ bodies, initial }: { bodies: SolarReading[]; initial?: number }) {
  const [index, select] = useState(initial);
  const targets = bodies.filter((b): b is Target => b.earthKm !== undefined);
  // Lead with the only real-time round trip in the reference system.
  targets.sort((a, b) => Number(b.index === 9) - Number(a.index === 9));
  const target = targets.find((b) => b.index === index) ?? targets[0];
  if (!target) return <p className="note">This view needs Earth and another Solar System body.</p>;

  return (
    <>
      <Pulse key={target.id} target={target} />
      <p className="note">
        The simulated pulse uses the distance at launch, fixed positions and an instant reply.
      </p>
      <h3>One way from Earth</h3>
      <div className="signal-targets" role="group" aria-label="Signal destination">
        {targets.map((body) => (
          <button
            key={body.id}
            aria-pressed={body === target}
            onClick={(e) => {
              select(body.index);
              // On short landscape screens the whole panel scrolls together.
              const panel = e.currentTarget.closest('.panel-content');
              if (panel?.scrollTop) {
                panel.scrollTop = 0;
                requestAnimationFrame(() => panel.querySelector<HTMLButtonElement>('.primary')?.focus());
              }
            }}
          >
            <World index={body.index} />
            {body.name}
            <span>{formatDelay(lightSeconds(body.earthKm))}</span>
          </button>
        ))}
      </div>
    </>
  );
}
