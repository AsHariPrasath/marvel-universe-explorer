// Database abstraction layer.
// Every caller uses this small async API (all / get / run / exec / transaction),
// written with `?` placeholders. The SQLite adapter uses Node's built-in
// node:sqlite (no native compilation). The PostgreSQL adapter converts `?` to
// `$n` and uses the optional `pg` package. Swapping databases means setting
// DATABASE_URL — no frontend or repository changes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');

function plain(row) {
  return row ? { ...row } : row;
}

async function createSqlite(file) {
  const { DatabaseSync } = await import('node:sqlite');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  const cache = new Map();
  const stmt = (sql) => {
    let s = cache.get(sql);
    if (!s) {
      s = db.prepare(sql);
      cache.set(sql, s);
    }
    return s;
  };
  const norm = (params) => params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? Number(p) : p));
  const api = {
    dialect: 'sqlite',
    file,
    async all(sql, params = []) {
      return stmt(sql).all(...norm(params)).map(plain);
    },
    async get(sql, params = []) {
      return plain(stmt(sql).get(...norm(params)));
    },
    async run(sql, params = []) {
      const r = stmt(sql).run(...norm(params));
      return { changes: Number(r.changes) };
    },
    async exec(sql) {
      db.exec(sql);
    },
    async transaction(fn) {
      db.exec('BEGIN');
      try {
        const out = await fn(api);
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    async close() {
      db.close();
    },
    raw: db,
  };
  return api;
}

async function createPostgres(url) {
  let pg;
  try {
    pg = (await import('pg')).default;
  } catch {
    throw new Error('DATABASE_URL points to PostgreSQL but the "pg" package is not installed. Run: npm install pg');
  }
  const pool = new pg.Pool({ connectionString: url });
  const conv = (sql) => {
    let i = 0;
    return sql.replace(/\?/g, () => `$${++i}`);
  };
  const wrap = (q) => ({
    dialect: 'postgres',
    async all(sql, params = []) {
      return (await q.query(conv(sql), params)).rows;
    },
    async get(sql, params = []) {
      return (await q.query(conv(sql), params)).rows[0];
    },
    async run(sql, params = []) {
      return { changes: (await q.query(conv(sql), params)).rowCount };
    },
    async exec(sql) {
      await q.query(sql);
    },
  });
  const api = {
    ...wrap(pool),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn({ ...wrap(client), transaction: (f) => f(wrap(client)) });
        await client.query('COMMIT');
        return out;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
  return api;
}

export async function createDb(url = process.env.DATABASE_URL || 'sqlite:./data/marvel.sqlite') {
  if (url.startsWith('postgres')) return createPostgres(url);
  let file = url.replace(/^sqlite:/, '');
  if (file !== ':memory:') file = path.resolve(ROOT, file);
  return createSqlite(file);
}

// ---------- Migrations ----------
export async function migrate(db) {
  await db.exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)'
  );
  const dir = path.join(here, 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const done = new Set((await db.all('SELECT id FROM schema_migrations')).map((r) => r.id));
  const applied = [];
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
      .filter(Boolean);
    await db.transaction(async (tx) => {
      for (const s of statements) await tx.exec(s);
      await tx.run('INSERT INTO schema_migrations (id) VALUES (?)', [f]);
    });
    applied.push(f);
  }
  return applied;
}

export { USER_TABLES, CONTENT_TABLES } from './tables.js';
