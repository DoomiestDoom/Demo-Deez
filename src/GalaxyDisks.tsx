import { outerDistance, perDisk } from './engine/galaxy';
import type { EngineStats, GalaxyView } from './types';
import './galaxyDisks.css';

const views = [
  ['starlight', 'Starlight', 'Restore the original colors and dust lanes of both spiral disks.'],
  [
    'origins', 'Origins',
    `Trace disk A in blue and disk B in orange. Compare how many groups move more than ${outerDistance} model units from the nearest core.`,
  ],
  [
    'a', 'Disk A',
    'Show only the stellar groups that started in disk A. The cores stay visible and both disks keep moving.',
  ],
  [
    'b', 'Disk B',
    'Show only the stellar groups that started in disk B. Pause and switch disks to compare their tails at the same instant.',
  ],
] as const;

const total = perDisk.toLocaleString('en-US');

export function GalaxyDisks({ disks, hidden, change }: {
  disks: NonNullable<EngineStats['disks']>;
  hidden: boolean;
  change: (view: GalaxyView) => void;
}) {
  const { view, distant } = disks;
  return (
    <nav className="galaxy-disks surface" aria-label="Galaxy Collision disks" hidden={hidden}>
      {views.map(([mode, label, hint]) => (
        <button
          key={mode}
          data-disk={mode}
          data-guide={hint}
          title={hint}
          aria-pressed={view === mode}
          onClick={() => change(mode)}
        >
          {label}
        </button>
      ))}
      {view !== 'starlight' && (
        <div className="disk-counts">
          {distant ? (
            <>
              <span>Groups over {outerDistance} units from the nearest core</span>
              {distant.map((count, index) => (
                <span key={index} data-disk={index ? 'b' : 'a'}>
                  {index ? 'B' : 'A'} {count.toLocaleString('en-US')} / {total}
                </span>
              ))}
            </>
          ) : (
            <span>No cores left to measure from</span>
          )}
        </div>
      )}
    </nav>
  );
}
