import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';
import { config } from './config/env';
import { createDatabase } from './db/database';

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

const db = createDatabase(config.dbFile);
const app = createApp(db);

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
