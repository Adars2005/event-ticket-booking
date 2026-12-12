import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import BookingModal from '../components/BookingModal';
import EventCard from '../components/EventCard';
import SearchBar from '../components/SearchBar';
import { useAuth } from '../context/AuthContext';
import { api, type EventSearchParams } from '../services/api';
import type { EventItem } from '../types';

export default function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useState<EventSearchParams>({});
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const hasFilters = Object.values(params).some((value) => Boolean(value));
      setEvents(hasFilters ? await api.searchEvents(params) : await api.listEvents());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, [params, user]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <section className="border-b border-white/5 bg-[radial-gradient(circle_at_top_left,_rgba(99,102,241,0.25),_transparent_55%)]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">Discover what's next</p>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            Find your next <span className="text-indigo-400">unforgettable</span> event.
          </h1>
          <p className="mt-4 max-w-xl text-slate-300">Concerts, conferences, sports and theatre — all in one place.</p>
          {!user && (
            <p className="mt-6">
              <Link to="/login" className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-200">Log in to book</Link>
            </p>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Upcoming events</h2>
          <span className="text-sm text-slate-400">{events.length} found</span>
        </div>

        <SearchBar params={params} onChange={setParams} onReset={() => setParams({})} />
        <Alert message={error} onClose={() => setError(null)} />

        {loading ? (
          <p className="py-16 text-center text-slate-400">Loading events…</p>
        ) : !user ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <p className="text-slate-400">Log in to browse and book upcoming events.</p>
            <Link to="/login" className="mt-4 inline-block rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400">Log in</Link>
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-400">
            No events match your filters.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                canBook={Boolean(user)}
                isAdmin={false}
                onBook={(selected) => (user ? setBooking(selected) : navigate('/login'))}
                onEdit={() => undefined}
                onDelete={() => undefined}
                onAddSeats={() => undefined}
              />
            ))}
          </div>
        )}
      </div>

      {booking && (
        <BookingModal event={booking} onClose={() => setBooking(null)} onBooked={() => void load()} />
      )}
    </div>
  );
}
