import { useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type { EventItem } from '../types';
import { formatMoney } from '../utils/format';
import Alert from './Alert';
import Modal from './Modal';

interface Props {
  event: EventItem;
  onClose: () => void;
  onBooked: () => void;
}

export default function BookingModal({ event, onClose, onBooked }: Props) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    setError(null);
    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Choose at least 1 ticket.');
      return;
    }
    if (tickets > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats are available.`);
      return;
    }

    setBusy(true);
    try {
      await api.book(event.id, tickets);
      onBooked();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Booking failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <div className="mb-5 rounded-xl bg-white/5 p-4">
        <p className="font-bold text-white">{event.name}</p>
        <p className="text-sm text-slate-400">{event.venue}</p>
        <p className="mt-2 text-sm text-indigo-300">{formatMoney(event.priceCents)} per ticket · {event.seatsAvailable} seats left</p>
      </div>

      <Alert message={error} onClose={() => setError(null)} />

      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Number of tickets</span>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setTickets((n) => Math.max(1, n - 1))} className="h-10 w-10 rounded-lg border border-white/10 text-xl text-white hover:bg-white/10">−</button>
            <input
              type="number"
              min={1}
              max={event.seatsAvailable}
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              className="w-24 rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-center text-white"
            />
            <button type="button" onClick={() => setTickets((n) => Math.min(event.seatsAvailable, n + 1))} className="h-10 w-10 rounded-lg border border-white/10 text-xl text-white hover:bg-white/10">+</button>
          </div>
        </label>

        <div className="flex items-center justify-between rounded-xl bg-indigo-500/10 px-4 py-3">
          <span className="text-sm text-slate-300">Total</span>
          <span className="text-xl font-bold text-indigo-200">{formatMoney(event.priceCents * (tickets || 0))}</span>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-slate-200 hover:bg-white/5">Cancel</button>
          <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-indigo-500 px-4 py-2.5 font-semibold text-white hover:bg-indigo-400 disabled:opacity-50">
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
