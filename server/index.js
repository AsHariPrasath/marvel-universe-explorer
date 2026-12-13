// Server entry point. Creates/migrates the database (seeding it on first run),
// then serves the API (and the built frontend in production).
import { loadEnv } from './env.js';
import { createDb, migrate } from './db/index.js';
import { seed } from './db/seed/index.js';
import { createApp } from './app.js';

loadEnv();
const db = await createDb();
await migrate(db);
const { n } = await db.get('SELECT COUNT(*) AS n FROM entities');
if (Number(n) === 0) {
  const r = await seed(db);
  console.log(`First run: seeded ${r.entities} entities.`);
}

const port = Number(process.env.PORT || 3001);
const app = createApp(db, { serveStatic: process.env.NODE_ENV === 'production' || process.argv.includes('--static') });
app.listen(port, () => console.log(`Marvel Universe Explorer API on http://localhost:${port} (${db.dialect})`));
