import { useId, type ReactNode } from 'react';

// Both calendars use a 300 × 100 plot with the same scrubber and cursor.
// Keep the native range in the tab order even when the plot replaces its track.
export function DistancePlot({
  line, x, y, high, low, start, middle, end, children,
}: {
  line: string;
  x: number;
  y: number;
  high: string;
  low: string;
  start: string;
  middle: string;
  end: string;
  children: ReactNode;
}) {
  const fill = useId();
  return (
    <div className="distance-plot">
      <div className="distance-ticks" aria-hidden="true">
        <span>{high}</span><span>{low}</span>
      </div>
      <div className="distance-graph">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#80d6ff" stopOpacity=".36" />
              <stop offset="1" stopColor="#80d6ff" stopOpacity=".03" />
            </linearGradient>
          </defs>
          <path stroke="#fff3" strokeDasharray="3 5" d="M0 8H300 M0 48H300 M0 88H300" />
          <polygon points={'0,100 ' + line + ' 300,100'} fill={'url(#' + fill + ')'} />
          <polyline points={line} stroke="#91ddff" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
          <path d={'M' + x + ' 0V100'} stroke="#ffbb73" strokeWidth="1.5" />
        </svg>
        <i aria-hidden="true" style={{ left: x / 3 + '%', top: y + '%' }} />
        {children}
      </div>
      <div className="distance-dates">
        <span>{start}</span><span>{middle}</span><span>{end}</span>
      </div>
    </div>
  );
}
