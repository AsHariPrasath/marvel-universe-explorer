// External link verification. A source URL is only shown publicly once this
// checker records link_status = 'ok'. Run: npm run sources:check
import { pathToFileURL } from 'node:url';

const UA = 'MarvelUniverseExplorer-LinkCheck/0.1 (local, unofficial fan project)';

async function probe(url) {
  const attempt = async (method) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      return await fetch(url, { method, redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': UA, accept: 'text/html,*/*' } });
    } finally {
      clearTimeout(t);
    }
  };
  try {
    let res = await attempt('HEAD');
    if (res.status === 405 || res.status === 403 || res.status === 501) res = await attempt('GET');
    const s = res.status;
    // 429 (rate limited) and 5xx are temporary: 'unreachable' is retried on the next run.
    const status = s >= 200 && s < 400 ? 'ok' : s === 404 || s === 410 ? 'broken' : s === 429 || s >= 500 ? 'unreachable' : 'blocked';
    return { status, http: s };
  } catch (e) {
    return { status: 'unreachable', http: null, error: e.name };
  }
}

export async function checkLinks(db, { only = 'unchecked', concurrency = 6, delayMs = 0, onProgress } = {}) {
  const where = only === 'all' ? 'url IS NOT NULL' : "url IS NOT NULL AND link_status IN ('unchecked','unreachable')";
  const rows = await db.all(`SELECT id, url FROM sources WHERE ${where}`);
  const summary = { checked: 0, ok: 0, broken: 0, blocked: 0, unreachable: 0 };
  let i = 0;
  const worker = async () => {
    while (i < rows.length) {
      const r = rows[i++];
      const res = await probe(r.url);
      await db.run('UPDATE sources SET link_status = ?, http_status = ?, checked_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [res.status, res.http, r.id]);
      summary.checked++;
      summary[res.status]++;
      onProgress?.(r, res);
      if (delayMs) await new Promise((ok) => setTimeout(ok, delayMs));
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return summary;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadEnv } = await import('../env.js');
  const { createDb, migrate } = await import('../db/index.js');
  loadEnv();
  const db = await createDb();
  await migrate(db);
  const all = process.argv.includes('--all');
  const slow = process.argv.includes('--slow');
  const s = await checkLinks(db, { only: all ? 'all' : 'unchecked', concurrency: slow ? 1 : 6, delayMs: slow ? 1500 : 0, onProgress: (r, res) => console.log(`${res.status.padEnd(11)} ${res.http ?? '---'} ${r.url}`) });
  console.log('\nSummary:', s);
  await db.close();
}
