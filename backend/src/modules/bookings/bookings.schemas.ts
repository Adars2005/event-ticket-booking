import { z } from 'zod';

export const bookTicketsSchema = z
  .object({
    tickets: z.number().int().positive('Tickets must be a whole number of at least 1'),
  })
  .strict();

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
