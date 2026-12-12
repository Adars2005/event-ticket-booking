import { useCallback, useEffect, useState } from 'react';
import AddSeatsModal from '../components/AddSeatsModal';
import Alert from '../components/Alert';
import EventFormModal from '../components/EventFormModal';
import { api } from '../services/api';
import type { EventItem } from '../types';
import { formatDate, formatMoney } from '../utils/format';

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formEvent, setFormEvent] = useState<EventItem | 'new' | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await api.listEvents());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(event: EventItem) {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    setError(null);
    try {
      await api.deleteEvent(event.id);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the event.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Admin · Events</h1>
          <p className="mt-1 text-slate-400">Create, edit, remove events and manage seats.</p>
        </div>
        <button type="button" onClick={() => setFormEvent('new')} className="rounded-xl bg-indigo-500 px-5 py-2.5 font-semibold text-white hover:bg-indigo-400">
          + New event
        </button>
      </div>

      <div className="mt-8">
        <Alert message={error} onClose={() => setError(null)} />
        {loading ? (
          <p className="py-16 text-center text-slate-400">Loading events…</p>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-400">No upcoming events yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-white/5 text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-semibold">Event</th>
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Seats</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {events.map((event) => (
                  <tr key={event.id} className="text-slate-200">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{event.name}</p>
                      <p className="text-xs text-slate-400">{event.code} · {event.venue} · {event.category}</p>
                    </td>
                    <td className="px-4 py-3">{formatDate(event.startsAt)}</td>
                    <td className="px-4 py-3">{formatMoney(event.priceCents)}</td>
                    <td className="px-4 py-3">{event.seatsAvailable}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setSeatsEvent(event)} className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25">Add seats</button>
                        <button type="button" onClick={() => setFormEvent(event)} className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25">Edit</button>
                        <button type="button" onClick={() => void remove(event)} className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formEvent && (
        <EventFormModal
          event={formEvent === 'new' ? undefined : formEvent}
          onClose={() => setFormEvent(null)}
          onSaved={() => void load()}
        />
      )}
      {seatsEvent && (
        <AddSeatsModal event={seatsEvent} onClose={() => setSeatsEvent(null)} onSaved={() => void load()} />
      )}
    </div>
  );
}
