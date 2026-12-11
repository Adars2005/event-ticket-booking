import { z } from 'zod';

export const categories = ['concert', 'conference', 'sports', 'theatre'] as const;
const categorySchema = z.enum(categories);

const isoDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'A valid date is required')
  .transform((value) => new Date(value).toISOString());

export const createEventSchema = z
  .object({
    code: z.string().trim().min(1, 'Event code is required').max(50),
    name: z.string().trim().min(1, 'Name is required').max(200),
    venue: z.string().trim().min(1, 'Venue is required').max(200),
    category: categorySchema,
    startsAt: isoDate,
    priceCents: z.number().int().nonnegative('Price cannot be negative'),
    seatsAvailable: z.number().int().nonnegative('Seats cannot be negative'),
  })
  .strict();

export const updateEventSchema = createEventSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'No fields to update');

export const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: categorySchema.optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    minPrice: z.coerce.number().int().nonnegative().optional(),
    maxPrice: z.coerce.number().int().nonnegative().optional(),
  })
  .strict();

export const addSeatsSchema = z
  .object({
    seats: z.number().int().positive('Seats must be a positive whole number'),
  })
  .strict();

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
