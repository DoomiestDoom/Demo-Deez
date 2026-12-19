import { useMemo, useState } from 'react';
import { Globe2, Moon, Sun } from 'lucide-react';
import { SearchDialog } from './ObjectFinder';
import { formatDiameter, searchSizes } from './engine/sizeComparison';

const filters = [
  ['all', 'All'], ['solar', 'Solar System'], ['planet', 'Exoplanets'], ['star', 'Stars'],
] as const;
type Filter = (typeof filters)[number][0];

export function SizeFinder({ spinning, select, close }: {
  spinning: boolean;
  select: (index: number) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>(spinning ? 'solar' : 'all');
  const results = useMemo(
    () => searchSizes(query, filter === 'all' ? undefined : filter),
    [query, filter],
  );

  return (
    <SearchDialog
      label="Choose a body"
      inputLabel="Search comparison bodies"
      closeLabel="Close body search"
      close={close}
      query={query}
      change={setQuery}
      category={filter}
      results={results}
      select={(body) => select(body.index)}
      render={(body) => {
        const star = body.index === 0 || body.kind === 'star';
        const Icon = star ? Sun : body.index === 9 ? Moon : Globe2;
        return (
          <>
            <Icon data-kind={star ? 'Stars' : 'Planets'} aria-hidden="true" />
            <span>{body.name}<small>{body.detail}</small></span>
            <b className="size-km">{formatDiameter(body.index)}</b>
          </>
        );
      }}
      empty={
        <p>
          No matching sizes.{' '}
          {!spinning && filter !== 'all' ? (
            <button onClick={() => setFilter('all')}>Search all bodies</button>
          ) : spinning ? 'Try a Solar System body.' : 'Only objects with a catalog radius are included.'}
        </p>
      }
    >
      {!spinning && (
        <div role="group" className="segments size-filters" aria-label="Body type">
          {filters.map(([key, label]) => (
            <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="object-caption">
        <span role="status">{spinning ? 'Solar System spin' :
          results.length.toLocaleString('en-US') + (results.length === 1 ? ' result' : ' results')}</span>
        <span>Diameter</span>
      </div>
    </SearchDialog>
  );
}
