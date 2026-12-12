import { useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type { Category, EventInput, EventItem } from '../types';
import { toDateTimeLocal } from '../utils/format';
import Alert from './Alert';
import Modal from './Modal';

interface Props {
  event?: EventItem;
  onClose: () => void;
  onSaved: () => void;
}

const categories: Category[] = ['concert', 'conference', 'sports', 'theatre'];

export default function EventFormModal({ event, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: (event?.category ?? 'concert') as Category,
    startsAt: event ? toDateTimeLocal(event.startsAt) : '',
    price: event ? (event.priceCents / 100).toFixed(2) : '',
    seats: event ? String(event.seatsAvailable) : '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    setError(null);

    const priceCents = Math.round(Number(form.price) * 100);
    const seatsAvailable = Number(form.seats);
    if (!Number.isFinite(priceCents) || priceCents < 0 || !Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      setError('Enter a valid price and number of seats.');
      return;
    }

    const input: EventInput = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      startsAt: new Date(form.startsAt).toISOString(),
      priceCents,
      seatsAvailable,
    };

    setBusy(true);
    try {
      if (event) await api.updateEvent(event.id, input);
      else await api.createEvent(input);
      onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the event.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-400';

  return (
    <Modal title={event ? 'Edit event' : 'New event'} onClose={onClose}>
      <Alert message={error} onClose={() => setError(null)} />
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="mb-1 block text-sm text-slate-300">Event code</span><input required className={field} value={form.code} onChange={(e) => set('code', e.target.value)} /></label>
        <label className="block"><span className="mb-1 block text-sm text-slate-300">Name</span><input required className={field} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
        <label className="block"><span className="mb-1 block text-sm text-slate-300">Venue</span><input required className={field} value={form.venue} onChange={(e) => set('venue', e.target.value)} /></label>
        <label className="block">
          <span className="mb-1 block text-sm text-slate-300">Category</span>
          <select className={field} value={form.category} onChange={(e) => set('category', e.target.value)}>
            {categories.map((category) => <option key={category} value={category} className="capitalize">{category}</option>)}
          </select>
        </label>
        <label className="block"><span className="mb-1 block text-sm text-slate-300">Date & time</span><input required type="datetime-local" className={field} value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block"><span className="mb-1 block text-sm text-slate-300">Price ($)</span><input required type="number" step="0.01" min="0" className={field} value={form.price} onChange={(e) => set('price', e.target.value)} /></label>
          <label className="block"><span className="mb-1 block text-sm text-slate-300">Seats</span><input required type="number" step="1" min="0" className={field} value={form.seats} onChange={(e) => set('seats', e.target.value)} /></label>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-slate-200 hover:bg-white/5">Cancel</button>
          <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-indigo-500 px-4 py-2.5 font-semibold text-white hover:bg-indigo-400 disabled:opacity-50">
            {busy ? 'Saving…' : 'Save event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
