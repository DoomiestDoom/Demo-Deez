import { ArrowDownRight, ArrowUpRight, TriangleAlert } from 'lucide-react';
import type { SelectedBodyInfo } from './types';
import type { OrbitEllipse } from './engine/inspector';
import type { OrbitalEngine } from './engine/orbitalEngine';
import { SPEED_KMS } from './engine/solar';
import './speedControls.css';

export function solarSpeed(speed: number) {
  const kms = speed * SPEED_KMS;
  return (kms > 0 && kms < 0.01 ? kms.toPrecision(3) : kms.toFixed(3)) + ' km/s';
}

export function solarPeriod(days: number) {
  return days < 1000 ? days.toFixed(2) + ' days' : (days / 365.25).toFixed(2) + ' yr';
}

export function SpeedControls({ body, engine }: { body: SelectedBodyInfo; engine: OrbitalEngine }) {
  const preview = body.solar?.preview;
  const { current, prograde, brake } = preview ?? {};
  // At one position, increasing speed in the same direction gives nested
  // ellipses. Center both drawings on the largest one at a common scale.
  const outer = prograde?.ellipse ?? current ?? brake?.ellipse;
  const scale = outer ? 25 / outer.a : 0;
  const angle = outer ? outer.angle * Math.PI / 180 : 0;
  const shift = (outer?.offset ?? 0) * scale;
  const distance = (body.distFromPrimary ?? 0) * scale;
  const draw = prograde?.ellipse || brake?.ellipse;
  const estimates = !!(draw || prograde?.warning || brake?.warning);
  const orbit = (shape: OrbitEllipse) => (
    <ellipse
      cx={-shape.offset * scale}
      rx={shape.a * scale}
      ry={shape.b * scale}
      transform={`rotate(${shape.angle})`}
    />
  );
  function button(factor: 1.1 | 0.9) {
    const faster = factor > 1;
    const after = faster ? prograde : brake;
    const label = after?.kick ? 'Kick' : faster ? 'Prograde' : 'Brake';
    const Warning = after?.warning === 'contact' ? TriangleAlert : ArrowUpRight;
    const Icon = faster ? ArrowUpRight : ArrowDownRight;
    const id = faster ? 'prograde' : 'brake';
    return (
      <button
        className="secondary"
        aria-label={label}
        aria-describedby={after && `speed-frame ${id}-change ${id}-result${estimates ? ' speed-key' : ''}`}
        disabled={!!after && !after.kick && body.speed === 0}
        onClick={() => engine.nudgeSelectedVelocity(factor)}
      >
        {after ? (
          <>
            <span>{label} <b id={id + '-change'}>{after.kick ? '+X' : faster ? '+10%' : '−10%'}</b></span>
            {after.warning && <Warning className="speed-warning" aria-hidden="true" />}
            {after.ellipse && (
              <svg viewBox="-52 -29 104 58" aria-hidden="true">
                <g transform={`translate(${shift * Math.cos(angle)} ${shift * Math.sin(angle)})`}>
                  {current && <g className="speed-current">{orbit(current)}</g>}
                  {orbit(after.ellipse)}
                  {distance > 6 && <circle r="3" fill="#ffbb73" />}
                  <circle cx={distance} r="2.7" fill="white" />
                </g>
              </svg>
            )}
            <span id={id + '-result'}>
              <strong>{solarSpeed(after.speed)}</strong>
              {after.warning ? (
                <em>{after.warning === 'escape' ? 'Escape' : 'Surface contact'}</em>
              ) : after.periodDays !== undefined && <small>≈ {solarPeriod(after.periodDays)}</small>}
            </span>
          </>
        ) : <><Icon />{label}</>}
      </button>
    );
  }
  return (
    <div
      className={preview ? 'speed-preview' : undefined}
      id="speed-controls" role="group" aria-label="Change speed" tabIndex={-1}
    >
      {preview && (
        <div className="row" id="speed-frame">
          <span>{body.primaryName ? <>Relative to <bdi>{body.primaryName}</bdi></> : 'Scene speed'}</span>
          <strong>{solarSpeed(body.speed)}</strong>
        </div>
      )}
      <div className="row">{button(1.1)}{button(0.9)}</div>
      {estimates && (
        <div className="row speed-key">
          <span id="speed-key">Two-body estimates</span>
          {draw && current && <span>Current orbit</span>}
        </div>
      )}
    </div>
  );
}
