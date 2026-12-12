import { makeHandler } from '../../../api-handler';
export default makeHandler((req) => `/api/bookings/${req.query.id}/cancel`);
