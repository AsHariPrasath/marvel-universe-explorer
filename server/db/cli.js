// Database CLI: migrate | seed | reset | export | import <file> | backup
import fs from 'node:fs';
import path from 'node:path';
import { createDb, migrate, ROOT, CONTENT_TABLES, USER_TABLES } from './index.js';
import { seed } from './seed/index.js';
import { loadEnv } from '../env.js';

loadEnv();
const cmd = process.argv[2];
const db = await createDb();

try {
  if (cmd === 'migrate') {
    const applied = await migrate(db);
    console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Schema up to date.');
  } else if (cmd === 'seed') {
    await migrate(db);
    const r = await seed(db);
    console.log(`Seeded ${r.entities} entities, ${r.connections} connections, ${r.chapters} story chapters (user data preserved).`);
  } else if (cmd === 'reset') {
    if (db.dialect === 'sqlite' && db.file !== ':memory:') {
      await db.close();
      for (const ext of ['', '-wal', '-shm']) fs.rmSync(db.file + ext, { force: true });
      const fresh = await createDb();
      await migrate(fresh);
      const r = await seed(fresh, { keepUserData: false });
      console.log(`Database rebuilt at ${path.relative(ROOT, fresh.file)}: ${r.entities} entities, ${r.connections} connections, ${r.chapters} chapters.`);
      await fresh.close();
      process.exit(0);
    }
    await migrate(db);
    const r = await seed(db, { keepUserData: false });
    console.log(`Reseeded: ${r.entities} entities.`);
  } else if (cmd === 'import') {
    // Restores a JSON export, replacing all content and user data. Back up first.
    const file = process.argv[3];
    if (!file) throw new Error('Usage: npm run db:import -- <path-to-export.json>');
    const data = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
    await migrate(db);
    const insertOrder = [...[...CONTENT_TABLES].reverse(), ...USER_TABLES]; // parents first
    let rows = 0;
    await db.transaction(async (tx) => {
      for (const t of [...USER_TABLES, ...CONTENT_TABLES]) await tx.run(`DELETE FROM ${t}`); // children first
      for (const t of insertOrder) {
        if (!Array.isArray(data[t])) continue;
        const cols = (await tx.all(db.dialect === 'sqlite' ? `PRAGMA table_info(${t})` : `SELECT column_name AS name FROM information_schema.columns WHERE table_name = '${t}'`)).map((c) => c.name);
        for (const row of data[t]) {
          const keys = Object.keys(row).filter((k) => cols.includes(k));
          await tx.run(`INSERT INTO ${t} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, keys.map((k) => row[k]));
          rows++;
        }
      }
    });
    console.log(`Imported ${rows} rows from ${file}.`);
  } else if (cmd === 'export') {
    const out = {};
    for (const t of [...[...CONTENT_TABLES].reverse(), ...USER_TABLES]) out[t] = await db.all(`SELECT * FROM ${t}`);
    const file = path.join(ROOT, 'data', `export-${new Date().toISOString().slice(0, 10)}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(out, null, 2));
    console.log(`Exported to ${path.relative(ROOT, file)}`);
  } else if (cmd === 'media-export') {
    // Writes images added at runtime (TMDB sync, Admin) to content/media.json so the
    // GitHub Pages build, which starts from the seed, can include them.
    const media = await db.all('SELECT * FROM media_assets ORDER BY entity_id, id');
    const ids = [...new Set(media.map((m) => m.source_id).filter(Boolean))];
    const sources = ids.length ? await db.all(`SELECT * FROM sources WHERE id IN (${ids.map(() => '?').join(',')}) ORDER BY id`, ids) : [];
    const file = path.join(ROOT, 'content', 'media.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ sources, media_assets: media }, null, 2) + '\n');
    console.log(`Wrote ${media.length} images and ${sources.length} sources to ${path.relative(ROOT, file)}`);
  } else if (cmd === 'backup') {
    if (db.dialect !== 'sqlite') throw new Error('backup is for SQLite; use pg_dump for PostgreSQL.');
    const file = path.join(ROOT, 'data', 'backups', `marvel-${Date.now()}.sqlite`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    console.log(`Backup written to ${path.relative(ROOT, file)}`);
  } else {
    console.log('Usage: node server/db/cli.js <migrate|seed|reset|export|import <file>|backup>');
  }
} finally {
  if (db.raw?.isOpen !== false) await db.close().catch(() => {});
}
