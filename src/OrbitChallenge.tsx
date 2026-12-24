import type { MissionReading } from './engine/orbitChallenge';
import { pace } from './engine/presets';

const messages = {
  ready: ['Launch a planet', 'Turn 360° around the Sun'],
  noSun: ['Sun missing', 'Reset to bring it back'],
  lost: ['Planet lost', 'Launch another planet'],
  complete: ['Orbit complete', ''],
  contact: ['', 'In contact'],
  drift: ['', 'Gravity off'],
  escape: ['', 'Escape speed'],
  circular: ['', 'Near circular'],
  bound: ['', 'Below escape speed'],
};

function OrbitDial({ angle, previousAngle }: MissionReading) {
  // Face the launch plane from above, independently of the camera. A tick
  // marks the starting bearing and the dot follows the signed sweep.
  const start = (previousAngle ?? 0) - angle;
  const sweep = Math.min(360, Math.abs(angle) * 180 / Math.PI);
  return (
    <svg viewBox="-24 -24 48 48" aria-hidden="true">
      <circle r="5" fill="currentColor" />
      <circle r="18" fill="none" stroke="var(--dim)" opacity=".55" strokeWidth="2" />
      <g transform={`rotate(${start * 180 / Math.PI}) scale(1 ${angle < 0 ? -1 : 1})`}>
        <circle r="18" fill="none" stroke="currentColor" strokeWidth="3"
          pathLength="360" strokeDasharray={sweep + ' 360'} />
        <path d="M12 0H23" stroke="currentColor" strokeWidth="2" />
        <circle cx="18" r="4" fill="var(--ink)" stroke="var(--glass)" transform={`rotate(${sweep})`} />
      </g>
    </svg>
  );
}

type Props = { mission: MissionReading; paused: boolean; retry: () => void };

export function OrbitChallenge({ mission, paused, retry }: Props) {
  const { state, name, angle, time } = mission;
  const won = state === 'complete';
  const degrees = won ? 360 : Math.min(359, Math.floor(Math.abs(angle) * 180 / Math.PI));
  const [title, message] = messages[state];
  const seconds = time === undefined ? null : time / pace('challenge');
  const clock = seconds === null ? null : (seconds < 1000 ? seconds.toFixed(2) : Math.floor(seconds)) + ' s';
  return (
    <div className="mission surface" data-state={state}>
      <div role="progressbar" aria-label="Orbit around the Sun" aria-valuemax={360}
        aria-valuenow={degrees} aria-valuetext={degrees + ' of 360 degrees'}>
        <OrbitDial {...mission} />
      </div>
      <div className="mission-status" role="status">
        <strong>{title || <bdi>{name}</bdi>}</strong>
        {won ? (
          <span>{name && <bdi>{name}</bdi>}{name && ' · '}<b>{clock ?? '360°'}</b></span>
        ) : <span>{message}</span>}
      </div>
      {!title && (
        <div className="mission-values">
          <span>{degrees}° <span>/ 360°</span></span>
          <span>{paused && time === 0 ? 'Press Play' : clock}</span>
        </div>
      )}
      {(won || state === 'noSun') && <button onClick={retry}>Try again</button>}
    </div>
  );
}
