// Builds the static, server-free version of the site for GitHub Pages.
//
//   npm run build:pages                    # base path "/"
//   PAGES_BASE=/my-repo/ npm run build:pages
//
// 1. Builds the content database from the seed (plus content/media.json, if present).
// 2. Builds the frontend with VITE_STATIC=1, so the API runs in the browser (src/static/backend.js).
// 3. Writes dist/data/content.sqlite.gz, dist/404.html (deep links) and dist/.nojekyll.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createDb, migrate, ROOT, USER_TABLES } from '../server/db/index.js';
import { seed } from '../server/db/seed/index.js';

let base = process.env.PAGES_BASE || '/';
if (!base.startsWith('/')) base = `/${base}`;
if (!base.endsWith('/')) base = `${base}/`;
const version = Date.now().toString(36);

// ---------- 1. content database ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mue-pages-'));
const dbFile = path.join(tmp, 'build.sqlite');
const db = await createDb(`sqlite:${dbFile}`);
await migrate(db);
const counts = await seed(db, { keepUserData: false });

const mediaFile = path.join(ROOT, 'content', 'media.json');
let images = 0;
if (fs.existsSync(mediaFile)) {
  const { sources = [], media_assets = [] } = JSON.parse(fs.readFileSync(mediaFile, 'utf8'));
  const insert = async (table, row) => {
    const cols = Object.keys(row);
    const r = await db.run(`INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, cols.map((c) => row[c]));
    return r.changes;
  };
  await db.transaction(async () => {
    for (const s of sources) await insert('sources', s);
    for (const m of media_assets) {
      if (!(await db.get('SELECT 1 AS x FROM entities WHERE id = ?', [m.entity_id]))) continue;
      if (m.is_primary) await db.run('UPDATE media_assets SET is_primary = 0 WHERE entity_id = ? AND id <> ?', [m.entity_id, m.id]);
      images += await insert('media_assets', m);
    }
  });
}
for (const t of USER_TABLES) await db.run(`DELETE FROM ${t}`);
const packed = path.join(tmp, 'content.sqlite');
await db.exec(`VACUUM INTO '${packed.replace(/'/g, "''")}'`);
await db.close();

// ---------- 2. frontend ----------
process.env.PAGES_BASE = base;
process.env.VITE_STATIC = '1';
process.env.VITE_CONTENT_VERSION = version;
const { build } = await import('vite');
await build({ root: ROOT, logLevel: 'warn' });

// ---------- 3. extras ----------
const dist = path.join(ROOT, 'dist');
const raw = fs.readFileSync(packed);
fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
fs.writeFileSync(path.join(dist, 'data', 'content.sqlite.gz'), zlib.gzipSync(raw, { level: 9 }));
// GitHub Pages serves 404.html for unknown paths, so deep links like /e/mov-endgame still load the app.
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
fs.rmSync(tmp, { recursive: true, force: true });

const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`Static site built in dist/ for base "${base}".`);
console.log(`Content: ${counts.entities} entities, ${counts.connections} connections, ${images} imported images; database ${kb(raw.length)} (${kb(fs.statSync(path.join(dist, 'data', 'content.sqlite.gz')).size)} gzipped).`);
