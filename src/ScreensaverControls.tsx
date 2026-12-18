import { Play } from 'lucide-react';
import { delays, type useScreensaver } from './useScreensaver';
import './screensaverControls.css';

export function ScreensaverControls({
  tour,
  onStart,
}: {
  tour: ReturnType<typeof useScreensaver>;
  onStart?: () => void;
}) {
  return (
    <section className="screensaver-options" aria-label="Screensaver">
      <div className="row">
        <h3>Screensaver</h3>
        <button
          className="primary"
          onClick={() => {
            tour.start();
            onStart?.();
          }}
        >
          <Play /> Start now
        </button>
      </div>
      <p className="note">
        Swipe left for the next object or right to go back.{' '}
        {tour.details
          ? 'Tap a name to explore. Tap elsewhere or press Esc to exit.'
          : 'Tap, move the mouse or press Esc to exit.'}
      </p>
      <h3>Start after inactivity</h3>
      <div className="segments" role="group" aria-label="Start after inactivity">
        {delays.map((delay) => (
          <button
            key={delay}
            aria-label={delay === 0 ? 'Screensaver off' : undefined}
            aria-pressed={delay === tour.delay}
            onClick={() => tour.update({ delay })}
          >
            {delay ? delay + ' min' : 'Off'}
          </button>
        ))}
      </div>
      <button
        className="option"
        role="switch"
        aria-checked={tour.details}
        onClick={() => tour.update({ details: !tour.details })}
      >
        Show object details
        <span className="switch" />
      </button>
    </section>
  );
}
