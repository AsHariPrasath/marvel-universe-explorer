// In-browser backend for the static (GitHub Pages) build.
// Loads the content database shipped with the site into sql.js (SQLite compiled
// to WebAssembly) and answers the same routes as the Express server, using the
// same repository code (server/routes.js). Personal data (favorites, notes,
// progress, settings) is kept in this browser's localStorage.
import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { makeRoutes, compilePath, HttpError } from '../../server/routes.js';
import { USER_TABLES } from '../../server/db/tables.js';

const STORAGE_KEY = 'mue-user-data-v1';
const DB_URL = `${import.meta.env.BASE_URL}data/content.sqlite.gz?v=${import.meta.env.VITE_CONTENT_VERSION ?? 'dev'}`;

function adapter(raw) {
  const norm = (params) => params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? Number(p) : p));
  const api = {
    dialect: 'sqlite-wasm',
    async all(sql, params = []) {
      const stmt = raw.prepare(sql);
      try {
        stmt.bind(norm(params));
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        return rows;
      } finally {
        stmt.free();
      }
    },
    async get(sql, params = []) {
      return (await api.all(sql, params))[0];
    },
    async run(sql, params = []) {
      raw.run(sql, norm(params));
      return { changes: raw.getRowsModified() };
    },
    async exec(sql) {
      raw.exec(sql);
    },
    async transaction(fn) {
      raw.exec('BEGIN');
      try {
        const out = await fn(api);
        raw.exec('COMMIT');
        return out;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return api;
}

async function loadBytes() {
  const res = await fetch(DB_URL);
  if (!res.ok) throw new Error(`Could not load the content database (${res.status}).`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  // The file is gzipped at build time. Some hosts decompress it on the way, so check the magic bytes.
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return bytes;
}

async function restoreUserData(db) {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    saved = null;
  }
  if (!saved) return;
  for (const table of USER_TABLES) {
    for (const row of saved[table] ?? []) {
      const cols = Object.keys(row);
      if (!cols.length) continue;
      try {
        await db.run(`INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, cols.map((c) => row[c]));
      } catch {
        /* the entry it refers to no longer exists */
      }
    }
  }
}

async function saveUserData(db) {
  const out = {};
  for (const table of USER_TABLES) out[table] = await db.all(`SELECT * FROM ${table}`);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
  } catch {
    /* storage full or blocked: changes last until the tab is closed */
  }
}

async function boot() {
  const [SQL, bytes] = await Promise.all([initSqlJs({ locateFile: () => wasmUrl }), loadBytes()]);
  const raw = new SQL.Database(bytes);
  raw.exec('PRAGMA foreign_keys = ON;');
  const db = adapter(raw);
  await restoreUserData(db);
  const hasPosters = Boolean(await db.get("SELECT 1 AS x FROM media_assets WHERE url LIKE 'https://image.tmdb.org/%' LIMIT 1"));
  const routes = makeRoutes(db, { tmdb: () => hasPosters, staticSite: true }).map((r) => ({ ...r, match: compilePath(r.path) }));
  return { db, routes };
}

let ready;

/** Handles an API request in the browser. Mirrors fetch(`/api${path}`) on the server. */
export async function handle(path, { method = 'GET', body } = {}) {
  ready ??= boot().catch((e) => {
    ready = undefined; // allow a retry
    throw e;
  });
  const { db, routes } = await ready;
  const [pathname, search = ''] = path.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));
  for (const r of routes) {
    if (r.method !== method) continue;
    const params = r.match(pathname);
    if (!params) continue;
    try {
      const data = await r.handler({ params, query, body });
      if (method !== 'GET') await saveUserData(db);
      // Return a copy so cached query data can never alias database rows.
      return structuredClone(data);
    } catch (e) {
      if (e instanceof HttpError || e?.status) throw e;
      console.error(e);
      throw Object.assign(new Error('Something went wrong'), { status: 500 });
    }
  }
  if (pathname.startsWith('/admin')) throw Object.assign(new Error('Admin tools are not available on the static site. Run the app locally to edit content.'), { status: 404 });
  throw Object.assign(new Error('Unknown API route'), { status: 404 });
}
