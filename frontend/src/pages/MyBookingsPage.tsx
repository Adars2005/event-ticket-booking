import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import { api } from '../services/api';
import type { Booking, EventItem } from '../types';
import { formatDate, formatMoney, isPast } from '../utils/format';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [myBookings, upcoming] = await Promise.all([api.myBookings(), api.listEvents()]);
      setBookings(myBookings);
      setEvents(upcoming);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function cancel(booking: Booking) {
    setBusyId(booking.id);
    setError(null);
    try {
      await api.cancelBooking(booking.id);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not cancel the booking.');
    } finally {
      setBusyId(null);
    }
  }

  const eventById = new Map(events.map((event) => [event.id, event]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-white">My bookings</h1>
      <p className="mt-1 text-slate-400">All the events you've booked, in one place.</p>

      <div className="mt-8">
        <Alert message={error} onClose={() => setError(null)} />
        {loading ? (
          <p className="py-16 text-center text-slate-400">Loading bookings…</p>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <p className="text-slate-400">You haven't booked anything yet.</p>
            <Link to="/" className="mt-4 inline-block rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400">Browse events</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const event = eventById.get(booking.eventId);
              const cancellable = booking.status === 'CONFIRMED' && Boolean(event) && !isPast(event!.startsAt);
              return (
                <article key={booking.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                  <div>
                    <p className="font-bold text-white">{event?.name ?? `Event ${booking.eventId.slice(0, 8)}`}</p>
                    <p className="mt-1 text-sm text-slate-400">{event ? formatDate(event.startsAt) : formatDate(booking.bookedAt)}</p>
                    <p className="mt-1 text-sm text-slate-400">{booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} · {formatMoney(booking.totalPriceCents)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${booking.status === 'CONFIRMED' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/20 text-slate-300'}`}>
                      {booking.status}
                    </span>
                    {cancellable && (
                      <button
                        type="button"
                        disabled={busyId === booking.id}
                        onClick={() => void cancel(booking)}
                        className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        {busyId === booking.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
