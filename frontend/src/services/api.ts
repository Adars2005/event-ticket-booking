import type { AuthResponse, Booking, EventInput, EventItem } from '../types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const storedToken = () => localStorage.getItem('token');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = storedToken();
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.message ?? 'Something went wrong.', body?.error?.code);
  }
  return body as T;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

function searchQuery(params: EventSearchParams): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  return query.toString();
}

export const api = {
  register: (data: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  listEvents: () => request<EventItem[]>('/events'),

  searchEvents: (params: EventSearchParams) => request<EventItem[]>(`/events/search?${searchQuery(params)}`),

  book: (eventId: string, tickets: number) =>
    request<Booking>(`/events/${eventId}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }),

  myBookings: () => request<Booking[]>('/bookings/me'),

  cancelBooking: (id: string) => request<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),

  createEvent: (input: EventInput) =>
    request<EventItem>('/events', { method: 'POST', body: JSON.stringify(input) }),

  updateEvent: (id: string, input: EventInput) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(input) }),

  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),

  addSeats: (id: string, seats: number) =>
    request<EventItem>(`/events/${id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) }),
};
