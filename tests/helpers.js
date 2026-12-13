import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDb, migrate } from '../server/db/index.js';
import { seed } from '../server/db/seed/index.js';

/** A fresh, fully seeded SQLite database in a temp folder. */
export async function freshDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mue-test-'));
  const file = path.join(dir, 'test.sqlite');
  const db = await createDb(`sqlite:${file}`);
  await migrate(db);
  await seed(db);
  return {
    db,
    async cleanup() {
      await db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
