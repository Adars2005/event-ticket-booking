import { formatDate, formatMoney, isPast } from '../utils/format';
import type { EventItem } from '../types';

const categoryStyles: Record<string, string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-400/20',
  conference: 'bg-sky-500/15 text-sky-300 ring-sky-400/20',
  sports: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/20',
  theatre: 'bg-amber-500/15 text-amber-300 ring-amber-400/20',
};

interface Props {
  event: EventItem;
  canBook: boolean;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

export default function EventCard({ event, canBook, isAdmin, onBook, onEdit, onDelete, onAddSeats }: Props) {
  const soldOut = event.seatsAvailable === 0;
  const started = isPast(event.startsAt);
  const disabled = soldOut || started || !canBook;

  return (
    <article className="group flex flex-col rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-lg transition hover:-translate-y-1 hover:border-indigo-400/40 hover:shadow-indigo-500/10">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ${categoryStyles[event.category] ?? 'bg-white/10 text-slate-200 ring-white/10'}`}>
          {event.category}
        </span>
        <span className="font-mono text-xs text-slate-500">{event.code}</span>
      </div>

      <h3 className="text-lg font-bold leading-snug text-white">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-400">{event.venue}</p>
      <p className="mt-3 text-sm text-slate-300">{formatDate(event.startsAt)}</p>

      <div className="mt-4 flex items-end justify-between border-t border-white/5 pt-4">
        <div>
          <p className="text-xl font-extrabold text-white">{formatMoney(event.priceCents)}</p>
          <p className={`text-xs ${soldOut ? 'text-rose-300' : 'text-slate-400'}`}>
            {soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className="rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
        >
          {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
        </button>
      </div>

      {isAdmin && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-white/5 pt-4">
          <button type="button" onClick={() => onAddSeats(event)} className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25">
            Add seats
          </button>
          <button type="button" onClick={() => onEdit(event)} className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25">
            Edit
          </button>
          <button type="button" onClick={() => onDelete(event)} className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25">
            Delete
          </button>
        </div>
      )}
    </article>
  );
}
