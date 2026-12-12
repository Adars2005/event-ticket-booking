import { makeHandler } from '../api-handler';

/** All /api/* requests are rewritten here so they share one warm function
 * and therefore one SQLite database in /tmp. */
export default makeHandler((req) => (req.url ?? '/api').split('?')[0]);
