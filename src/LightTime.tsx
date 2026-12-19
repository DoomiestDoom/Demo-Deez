import { memo, useEffect, useState } from 'react';
import { ArrowLeftRight, ChevronRight, Radio, Send, X } from 'lucide-react';
import { formatDelay, lightSeconds, pulseRate, signalRoute } from './engine/lightTime';
import { solarMap } from './engine/surfaceMaps';
import type { SolarReading } from './types';
import './lightTime.css';

const kmFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function LightTimeLink({ km, open, describe }: { km?: number; open: () => void; describe?: boolean }) {
  return (
    <button className="light-link" aria-label={describe ? 'Light travel time' : undefined} onClick={open}>
      <Radio aria-hidden="true" />
      {describe ? (
        <span>Light travel time<small>Send a pulse between two worlds.</small></span>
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

function Pulse({ origin, target }: { origin: SolarReading; target: SolarReading & { km: number } }) {
  const [sent, setSent] = useState<{ km: number }>();
  const [phase, setPhase] = useState<'out' | 'back' | 'received'>('out');
  // Hold the geometric estimate for both legs of a pulse. Neither playback
  // speed nor the simulation's pause button controls the demonstration.
  const km = sent?.km ?? target.km;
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
    ? 'Distance'
    : { out: 'Outbound', back: 'Returning', received: 'Echo received' }[phase];

  return (
    <div className="signal">
      <div className="signal-route">
        <World index={origin.index} />
        <div className="signal-path">
          <span role="status">{message}</span>
          <div className="signal-beam" aria-hidden="true">
            {running && <i style={{ animationDuration: duration + 's' }} />}
          </div>
          <span>{kmFormat.format(km)} km</span>
        </div>
        <World index={target.index} />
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
            setSent({ km: target.km });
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
  const [pair, select] = useState({ from: 3, to: initial });
  const route = signalRoute(bodies, pair.from, pair.to);
  if (!route) return <p className="note">This view needs two Solar System bodies in different positions.</p>;
  const { origins, origin, targets, target } = route;
  const swap = () => select({ from: target.index, to: origin.index });
  const sendTo = (to: number) => select({ from: origin.index, to });

  return (
    <>
      <div className="signal-endpoints">
        <label>
          Send from
          <select
            value={origin.index}
            onChange={(event) => {
              const from = Number(event.target.value);
              if (from === target.index) swap();
              else select({ from, to: target.index });
            }}
          >
            {origins.map((body) => <option key={body.id} value={body.index}>{body.name}</option>)}
          </select>
        </label>
        <button aria-label="Swap signal endpoints" title="Swap signal endpoints" onClick={swap}>
          <ArrowLeftRight aria-hidden="true" />
        </button>
        <label>
          Send to
          <select value={target.index} onChange={(event) => sendTo(Number(event.target.value))}>
            {targets.map((body) => <option key={body.id} value={body.index}>{body.name}</option>)}
          </select>
        </label>
      </div>
      <Pulse key={origin.id + ':' + target.id} origin={origin} target={target} />
      <p className="note">Distance is fixed at launch. Replies are instant.</p>
      <h3>One way from {origin.name === 'Sun' || origin.name === 'Moon' ? 'the ' : ''}{origin.name}</h3>
      <div className="signal-targets" role="group" aria-label="Signal destination">
        {targets.map((body) => (
          <button
            key={body.id}
            aria-pressed={body === target}
            onClick={(e) => {
              sendTo(body.index);
              // On short screens the whole panel scrolls together.
              const panel = e.currentTarget.closest('.panel-content');
              if (panel?.scrollTop) {
                panel.scrollTop = 0;
                requestAnimationFrame(() => panel.querySelector<HTMLButtonElement>('.primary')?.focus());
              }
            }}
          >
            <World index={body.index} />
            <span className="signal-name">{body.name}</span>
            <span>{formatDelay(lightSeconds(body.km))}</span>
          </button>
        ))}
      </div>
    </>
  );
}
