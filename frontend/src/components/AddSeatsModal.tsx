import { useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type { EventItem } from '../types';
import Alert from './Alert';
import Modal from './Modal';

export default function AddSeatsModal({ event, onClose, onSaved }: { event: EventItem; onClose: () => void; onSaved: () => void }) {
  const [seats, setSeats] = useState(10);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    setError(null);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a positive whole number of seats.');
      return;
    }
    setBusy(true);
    try {
      await api.addSeats(event.id, seats);
      onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not add seats.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-300">{event.name} currently has {event.seatsAvailable} seats available.</p>
      <Alert message={error} onClose={() => setError(null)} />
      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm text-slate-300">Seats to add</span>
          <input type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-white" />
        </label>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-slate-200 hover:bg-white/5">Cancel</button>
          <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-emerald-500 px-4 py-2.5 font-semibold text-white hover:bg-emerald-400 disabled:opacity-50">
            {busy ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
