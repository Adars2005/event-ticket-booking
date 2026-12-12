import { makeHandler } from '../../../api-handler';
export default makeHandler((req) => `/api/events/${req.query.id}/add-seats`);
