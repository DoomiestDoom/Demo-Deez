import { ChevronDown, Play } from 'lucide-react';
import { previewPosition } from './engine/discoveryGallery';
import { tourCollection, tourCollections, tourLabels, type TourCollection } from './engine/tourCollections';
import { delays, type useScreensaver } from './useScreensaver';
import './screensaverControls.css';

const covers = {
  all: 'solar/Saturn',
  discoveries: 'planet/Kepler-16 b',
  solar: 'solar/Jupiter',
  major: 'solar/Earth',
  moons: 'moon/Ganymede',
  belts: 'belt/Pluto',
  stars: 'component/Sirius A',
  exoplanets: 'planet/TRAPPIST-1 e',
};

export function ScreensaverControls({
  tour,
  onStart,
}: {
  tour: ReturnType<typeof useScreensaver>;
  onStart?: () => void;
}) {
  const groups = tourCollections(tour.favorites);
  const cover = tour.collection === 'favorites' ? groups.favorites[0].id : covers[tour.collection];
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
      <label className="tour-picker">
        <span className="flyby-art" style={{ backgroundPosition: previewPosition(cover) }} />
        <span className="tour-label">Destinations</span>
        <select
          value={tour.collection}
          onChange={(e) => tour.update({ collection: tourCollection(e.target.value, tour.favorites) })}
        >
          {(Object.keys(tourLabels) as TourCollection[]).map((id) => (
            <option key={id} value={id} disabled={!groups[id].length}>
              {tourLabels[id]} · {groups[id].length.toLocaleString('en-US')}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
      <p className="note">
        {!groups.favorites.length && <>Tap a heart in Today’s discovery to add favorites. </>}
        Swipe left for the next flyby or right to go back.{' '}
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
