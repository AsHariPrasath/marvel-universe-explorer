// Optional TMDB integration (requires TMDB_API_KEY, a v3 API key, or
// TMDB_READ_TOKEN). Fetches poster/backdrop paths for films and series and
// records them as attributed media assets. Release-date differences become
// pending updates for editorial review (never auto-published).
// Images are displayed from TMDB's image CDN as its API terms allow, with the
// required attribution stored on every asset and shown in the UI.
//
// Run from the command line:  npm run posters:sync   (add --retry to retry unmatched titles)
import { pathToFileURL } from 'node:url';

import { TMDB_NOTICE } from '../routes.js';
export { TMDB_NOTICE };

export function tmdbConfigured() {
  return Boolean(process.env.TMDB_API_KEY || process.env.TMDB_READ_TOKEN);
}

async function tmdb(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, v);
  const headers = { accept: 'application/json' };
  if (process.env.TMDB_READ_TOKEN) headers.authorization = `Bearer ${process.env.TMDB_READ_TOKEN}`;
  else url.searchParams.set('api_key', process.env.TMDB_API_KEY);
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers });
    if (res.status === 429) {
      await new Promise((ok) => setTimeout(ok, 1500 * (attempt + 1)));
      continue;
    }
    if (res.status === 401) throw new Error('TMDB rejected the credentials (401). Check TMDB_API_KEY / TMDB_READ_TOKEN in .env.');
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    return res.json();
  }
  throw new Error('TMDB rate limit: try again in a minute.');
}

const norm = (s = '') =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[’'`.:,!?*\-–—]/g, ' ')
    .replace(/\bvol(ume)?\b/g, 'vol')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Picks the search result that is really this title: same normalized title
 * (or original title) AND the same year (±1 for regional release differences).
 * Returns null rather than guessing, so a wrong poster is never attached.
 */
export function pickMatch(results, { title, year, isTv }) {
  const want = norm(title);
  const yearOf = (r) => Number((isTv ? r.first_air_date : r.release_date)?.slice(0, 4));
  const titles = (r) => [r.title, r.name, r.original_title, r.original_name].filter(Boolean).map(norm);
  const candidates = results.filter((r) => r.poster_path && titles(r).includes(want));
  if (!year) return candidates.length === 1 ? candidates[0] : null;
  return candidates.find((r) => yearOf(r) === Number(year)) ?? candidates.find((r) => Math.abs(yearOf(r) - Number(year)) <= 1) ?? null;
}

// Our names sometimes add a disambiguator; TMDB uses the plain release title.
const searchTitle = (name) => name.replace(/\s*\((\d{4}|Netflix|Raimi|Webb)\)$/i, '').trim();

export async function syncTmdb(db, { limit = 300, retry = false, onProgress } = {}) {
  if (!tmdbConfigured()) return { ok: false, message: 'TMDB is not configured. Set TMDB_API_KEY or TMDB_READ_TOKEN in .env.' };
  await db.run(
    `INSERT INTO sources (id, title, publisher, url, category, is_official, note, link_status) VALUES ('src-tmdb-api', 'TMDB API', 'TMDB', 'https://www.themoviedb.org/', 'metadata', 0, ?, 'ok') ON CONFLICT DO NOTHING`,
    [TMDB_NOTICE]
  );
  const prods = await db.all(
    `SELECT e.id, e.name, e.type, p.release_date FROM entities e JOIN productions p ON p.entity_id = e.id
     WHERE e.type IN ('movie','series') AND NOT EXISTS (SELECT 1 FROM media_assets m WHERE m.entity_id = e.id AND m.is_primary = 1)
     ${retry ? '' : "AND NOT EXISTS (SELECT 1 FROM pending_updates u WHERE u.id = 'pu-poster-' || e.id)"}
     ORDER BY p.release_date LIMIT ${Number(limit) | 0}`
  );
  const out = { checked: prods.length, matched: 0, unmatched: [], dateDrift: 0 };
  for (const p of prods) {
    const isTv = p.type === 'series';
    const title = searchTitle(p.name);
    const year = p.release_date?.slice(0, 4);
    let data = await tmdb(isTv ? '/search/tv' : '/search/movie', { query: title, include_adult: 'false', ...(isTv ? { first_air_date_year: year } : { year }) });
    let hit = pickMatch(data.results ?? [], { title, year, isTv });
    if (!hit) {
      // Retry without the year filter (TMDB may list a different regional year).
      data = await tmdb(isTv ? '/search/tv' : '/search/movie', { query: title, include_adult: 'false' });
      hit = pickMatch(data.results ?? [], { title, year, isTv });
    }
    if (!hit) {
      out.unmatched.push(p.name);
      await db.run(
        `INSERT INTO pending_updates (id, kind, title, detail, status) VALUES (?, 'poster', ?, ?, 'pending') ON CONFLICT DO NOTHING`,
        [`pu-poster-${p.id}`, `No confident TMDB poster match for ${p.name}`, `Searched TMDB for "${title}" (${year ?? 'no year'}) and found no result with the same title and year. Add a poster manually in Admin, or rerun with --retry after fixing the title.`]
      );
      onProgress?.(p, null);
      continue;
    }
    out.matched++;
    const page = `https://www.themoviedb.org/${isTv ? 'tv' : 'movie'}/${hit.id}`;
    await db.run('UPDATE media_assets SET is_primary = 0 WHERE entity_id = ?', [p.id]);
    await db.run(
      `INSERT INTO media_assets (id, entity_id, kind, url, source_id, attribution, license_note, alt, is_illustration, is_primary, link_status, verified_at)
       VALUES (?, ?, 'poster', ?, 'src-tmdb-api', ?, ?, ?, 0, 1, 'ok', CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET url = excluded.url, is_primary = 1, link_status = 'ok', verified_at = CURRENT_TIMESTAMP`,
      [`tmdb-poster-${p.id}`, p.id, `https://image.tmdb.org/t/p/w500${hit.poster_path}`, 'Poster: TMDB', `${TMDB_NOTICE} ${page}`, `Poster for ${p.name}`]
    );
    if (hit.backdrop_path)
      await db.run(
        `INSERT INTO media_assets (id, entity_id, kind, url, source_id, attribution, license_note, alt, is_illustration, is_primary, link_status, verified_at)
         VALUES (?, ?, 'backdrop', ?, 'src-tmdb-api', ?, ?, ?, 0, 0, 'ok', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING`,
        [`tmdb-backdrop-${p.id}`, p.id, `https://image.tmdb.org/t/p/w1280${hit.backdrop_path}`, 'Backdrop: TMDB', `${TMDB_NOTICE} ${page}`, `Backdrop for ${p.name}`]
      );
    await db.run("DELETE FROM pending_updates WHERE id = ? AND status = 'pending'", [`pu-poster-${p.id}`]);
    const tmdbDate = isTv ? hit.first_air_date : hit.release_date;
    if (tmdbDate && p.release_date && tmdbDate !== p.release_date) {
      out.dateDrift++;
      await db.run(
        `INSERT INTO pending_updates (id, kind, title, detail, payload, source_id, status) VALUES (?, 'release-date', ?, ?, ?, 'src-tmdb-api', 'pending') ON CONFLICT DO NOTHING`,
        [`pu-date-${p.id}`, `Release date differs for ${p.name}`, `Knowledge base: ${p.release_date}; TMDB: ${tmdbDate}. Review before changing (TMDB may list a non-US date).`, JSON.stringify({ entity_id: p.id, field: 'release_date', value: tmdbDate })]
      );
    }
    onProgress?.(p, hit);
    await new Promise((ok) => setTimeout(ok, 120)); // stay well under TMDB's rate limit
  }
  return { ok: true, ...out };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadEnv } = await import('../env.js');
  const { createDb, migrate } = await import('../db/index.js');
  loadEnv();
  if (!tmdbConfigured()) {
    console.error('TMDB is not configured. Add TMDB_READ_TOKEN or TMDB_API_KEY to .env (free key: themoviedb.org > Settings > API).');
    process.exit(1);
  }
  const db = await createDb();
  await migrate(db);
  const r = await syncTmdb(db, {
    retry: process.argv.includes('--retry'),
    onProgress: (p, hit) => console.log(`${hit ? 'poster  ' : 'no match'} ${p.name}${hit ? ` -> ${hit.title ?? hit.name} (${(hit.release_date ?? hit.first_air_date ?? '').slice(0, 4)})` : ''}`),
  });
  console.log('\nSummary:', { checked: r.checked, matched: r.matched, unmatched: r.unmatched.length, dateDrift: r.dateDrift });
  if (r.unmatched.length) console.log('Unmatched (listed in Admin > Review queue):', r.unmatched.join('; '));
  console.log(TMDB_NOTICE);
  await db.close();
}
