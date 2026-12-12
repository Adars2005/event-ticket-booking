import type { EventSearchParams } from '../services/api';

interface Props {
  params: EventSearchParams;
  onChange: (params: EventSearchParams) => void;
  onReset: () => void;
}

export default function SearchBar({ params, onChange, onReset }: Props) {
  const set = (key: keyof EventSearchParams, value: string) => onChange({ ...params, [key]: value || undefined });
  const field = 'w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-indigo-400';

  return (
    <div className="mb-6 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input aria-label="Search by name" placeholder="Event name…" className={field} value={params.name ?? ''} onChange={(e) => set('name', e.target.value)} />
        <input aria-label="Search by venue" placeholder="Venue…" className={field} value={params.venue ?? ''} onChange={(e) => set('venue', e.target.value)} />
        <select aria-label="Filter by category" className={field} value={params.category ?? ''} onChange={(e) => set('category', e.target.value)}>
          <option value="">All categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <input aria-label="Minimum price" type="number" min="0" step="0.01" placeholder="Min price ($)" className={field} value={params.minPrice ? String(Number(params.minPrice) / 100) : ''} onChange={(e) => set('minPrice', e.target.value ? String(Math.round(Number(e.target.value) * 100)) : '')} />
        <input aria-label="Maximum price" type="number" min="0" step="0.01" placeholder="Max price ($)" className={field} value={params.maxPrice ? String(Number(params.maxPrice) / 100) : ''} onChange={(e) => set('maxPrice', e.target.value ? String(Math.round(Number(e.target.value) * 100)) : '')} />
        <input aria-label="From date" type="date" className={field} value={params.from ? params.from.slice(0, 10) : ''} onChange={(e) => set('from', e.target.value ? new Date(e.target.value).toISOString() : '')} />
        <input aria-label="To date" type="date" className={field} value={params.to ? params.to.slice(0, 10) : ''} onChange={(e) => set('to', e.target.value ? new Date(e.target.value).toISOString() : '')} />
        <button type="button" onClick={onReset} className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/5">Clear filters</button>
      </div>
    </div>
  );
}
