import { ArrowUpDown, ChevronDown } from 'lucide-react';
import type { OrbitOrder } from './engine/catalog';

const number = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });

export function period(days: number) {
  if (!(days > 0) || !Number.isFinite(days)) return 'Unknown';
  if (days < 2) return number.format(days * 24) + ' h';
  if (days > 730) return number.format(days / 365.25) + ' yr';
  return number.format(days) + ' d';
}

export function OrbitOrderSelect<T extends OrbitOrder>({ orders, order, change }: {
  orders: readonly T[];
  order: T;
  change: (order: T) => void;
}) {
  return (
    <label>
      <ArrowUpDown aria-hidden="true" />{order}<ChevronDown aria-hidden="true" />
      <select
        aria-label="Sort orbits"
        value={order}
        onChange={(event) => {
          // Leave room for the leading result in a shallow phone panel.
          event.currentTarget.scrollIntoView({ block: 'nearest' });
          change(orders[event.currentTarget.selectedIndex]);
        }}
      >
        {orders.map((item) => <option key={item}>{item}</option>)}
      </select>
    </label>
  );
}
