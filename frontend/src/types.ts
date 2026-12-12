export type Category = 'concert' | 'conference' | 'sports' | 'theatre';

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  cancelledAt: string | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
}
