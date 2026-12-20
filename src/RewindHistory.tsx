import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, History, X } from 'lucide-react';
import { checkpointView } from './engine/checkpointView';
import type { OrbitalEngine } from './engine/orbitalEngine';
import type { Checkpoint } from './engine/snapshots';
import type { ScenePresetId } from './types';
import './rewindHistory.css';

export function RewindHistory({ engine, checkpoints, sceneName, cancel, restore }: {
  engine: OrbitalEngine;
  checkpoints: readonly Checkpoint[];
  sceneName: (id: ScenePresetId) => string;
  cancel: () => void;
  restore: (checkpoint: Checkpoint) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const last = checkpoints.length - 1;
  const [index, seek] = useState(last);
  const current = checkpoints[index];
  const { time, focus, dots } = checkpointView(current.state);
  const scene = sceneName(current.state.preset);
  const action = current.action ? 'Before ' + current.action : 'During playback';
  const bodies = dots.length + (dots.length === 1 ? ' body' : ' bodies');
  const distance = (i: number) => (last - i + 1) + (i === last ? ' step back' : ' steps back');
  const step = (next: number) => {
    // The arrow that reached an endpoint is about to be disabled.
    if (next === 0 || next === last) slider.current?.focus({ preventScroll: true });
    seek(next);
  };

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    engine.setSceneSuspended(true);
    slider.current?.focus({ preventScroll: true });
    return () => {
      engine.setSceneSuspended(false);
      el.close();
    };
  }, [engine]);

  return (
    <dialog
      ref={dialog}
      className="rewind-history"
      aria-labelledby="rewind-title"
      onCancel={cancel}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="row">
        <h2 id="rewind-title">Rewind history</h2>
        <button className="icon" aria-label="Close rewind history" onClick={cancel}><X /></button>
      </div>
      <div className="rewind-preview">
        <svg viewBox="0 0 160 160" aria-hidden="true">
          {dots.map(({ id, x, y, radius, color, selected }) => (
            <g key={id} transform={`translate(${x} ${y})`}>
              {selected && <circle r={radius + 4} fill="none" stroke="var(--amber)" />}
              <circle r={radius} fill={color} stroke="#d8ebff" strokeWidth=".6" />
            </g>
          ))}
        </svg>
        <div aria-live="polite" aria-atomic="true">
          <strong>{action}</strong>
          <h3>{scene}</h3>
          <span>{time}</span>
          <p>{bodies}{focus && <> · <bdi>{focus}</bdi></>}</p>
        </div>
      </div>
      <small>Top view · Each scene fits the frame. Dot sizes are illustrative.</small>
      <div className="row rewind-jump">
        <b>{distance(index)}</b>
        {last > 0 && checkpoints.some((c) => c.action) && (
          <label>
            Jump to action <ChevronDown aria-hidden="true" />
            <select
              aria-label="Jump to action"
              value={current.action ? index : ''}
              onChange={(e) => seek(Number(e.target.value))}
            >
              <option value="" disabled>Jump to action</option>
              {checkpoints.map(({ action }, i) => action && (
                <option key={i} value={i}>{distance(i)} · Before {action}</option>
              )).reverse()}
            </select>
          </label>
        )}
      </div>
      {last > 0 && (
        <div className="row rewind-seek">
          <button className="icon" aria-label="Older checkpoint" disabled={!index} onClick={() => step(index - 1)}>
            <ChevronLeft />
          </button>
          <input
            ref={slider}
            type="range"
            aria-label="Checkpoint"
            min={0}
            max={last}
            value={index}
            aria-valuetext={`${distance(index)}, checkpoint ${index + 1} of ${checkpoints.length}, ${action}`}
            onChange={(e) => seek(e.target.valueAsNumber)}
          />
          <button className="icon" aria-label="Newer checkpoint" disabled={index === last} onClick={() => step(index + 1)}>
            <ChevronRight />
          </button>
        </div>
      )}
      <p id="rewind-effect">Rewind discards later changes and checkpoints. Saved snapshots stay in your library.</p>
      <div className="row rewind-actions">
        <button className="secondary" onClick={cancel}>Cancel</button>
        <button className="primary" aria-describedby="rewind-effect" onClick={() => restore(current)}>
          <History /> Rewind and pause
        </button>
      </div>
    </dialog>
  );
}
