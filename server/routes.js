// Public and personal API routes as plain data, independent of Express.
// The Express server mounts them (server/app.js) and the static GitHub Pages
// build runs the same handlers in the browser against sql.js (src/static/).
// Keep this file free of Node-only imports.
import { makeEntityRepo, TYPES } from './repo/entities.js';
import { makeUserRepo } from './repo/user.js';
import { makeAdminRepo } from './repo/admin.js';
import { makeSearch } from './services/search.js';

export const TMDB_NOTICE = 'This product uses the TMDB API but is not endorsed or certified by TMDB.';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : undefined);
const int = (v, d, min = 0, max = 1000) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

/**
 * @param db   database adapter (all / get / run / exec / transaction)
 * @param opts { tmdb: () => boolean, adminProtected: boolean, staticSite: boolean }
 * @returns    [{ method, path, cache?, handler({ params, query, body }) }]
 */
export function makeRoutes(db, opts = {}) {
  const repo = makeEntityRepo(db);
  const user = makeUserRepo(db);
  const admin = makeAdminRepo(db);
  const search = makeSearch(db, repo);
  const tmdb = () => Boolean(opts.tmdb?.());
  const ok = { ok: true };
  const notFound = () => {
    throw new HttpError(404, 'Not found');
  };

  const routes = [];
  const get = (path, handler, cache) => routes.push({ method: 'GET', path, handler, cache });
  const put = (path, handler) => routes.push({ method: 'PUT', path, handler });
  const post = (path, handler) => routes.push({ method: 'POST', path, handler });
  const del = (path, handler) => routes.push({ method: 'DELETE', path, handler });

  // ---------- read API ----------
  get('/health', async () => {
    const n = await db.get('SELECT COUNT(*) AS n FROM entities');
    return { ok: true, dialect: db.dialect, entities: Number(n.n), tmdb: tmdb(), static: Boolean(opts.staticSite) };
  });

  get(
    '/meta',
    async () => {
      const counts = await db.all('SELECT type, COUNT(*) AS n FROM entities GROUP BY type');
      return {
        types: TYPES,
        counts: Object.fromEntries(counts.map((c) => [c.type, Number(c.n)])),
        continuities: await repo.continuities(),
        tmdb: tmdb(),
        tmdbNotice: TMDB_NOTICE,
        adminProtected: Boolean(opts.adminProtected),
        static: Boolean(opts.staticSite),
      };
    },
    60
  );

  get('/continuities', () => repo.continuities(), 60);

  get('/entities', ({ query }) => {
    const types = str(query.types, 400)?.split(',').filter((t) => TYPES.includes(t));
    const type = TYPES.includes(query.type) ? query.type : undefined;
    return repo.list({
      type,
      types,
      continuity: str(query.continuity, 60),
      q: str(query.q, 100),
      featured: query.featured === '1',
      category: str(query.category, 100),
      kind: str(query.kind, 40),
      sort: str(query.sort, 20),
      limit: int(query.limit, 500, 1, 1000),
      offset: int(query.offset, 0, 0, 100000),
    });
  });

  get('/entities/:id', async ({ params }) => (await repo.get(params.id)) ?? notFound());

  get('/episodes', async () => {
    const episodes = await db.all(
      `SELECT e.id, e.name, e.summary, e.spoiler_level, ep.number, ep.release_date, s.number AS season, s.series_id, se.name AS series_name, se.continuity_id
       FROM episodes ep JOIN entities e ON e.id = ep.entity_id JOIN seasons s ON s.id = ep.season_id JOIN entities se ON se.id = s.series_id
       ORDER BY se.name, s.number, ep.number`
    );
    const seriesWithoutGuides = await db.all(
      `SELECT e.id, e.name, p.season_count FROM entities e JOIN productions p ON p.entity_id = e.id
       WHERE e.type = 'series' AND NOT EXISTS (SELECT 1 FROM seasons s JOIN episodes ep ON ep.season_id = s.id WHERE s.series_id = e.id) ORDER BY e.name`
    );
    return { episodes, seriesWithoutGuides };
  });
  // Watch flow chart: every published film and series plus the curated
  // "watch before / leads to" links. Release-order and story-order neighbours
  // are derived in the browser so they follow the active filters.
  get('/flow', async () => {
    const titles = await db.all(
      `SELECT e.id, e.name, e.type, e.continuity_id, e.spoiler_level,
              p.release_date, p.release_status, p.runtime_min, p.phase, p.saga, p.chrono_order, p.story_period, p.story_year,
              m.url AS image_url, m.is_illustration AS image_is_illustration
       FROM entities e JOIN productions p ON p.entity_id = e.id
       LEFT JOIN media_assets m ON m.entity_id = e.id AND m.is_primary = 1 AND m.link_status <> 'broken'
       WHERE e.type IN ('movie', 'series') AND e.verification_status <> 'pending'
       ORDER BY p.release_date, e.name`
    );
    const ids = new Set(titles.map((t) => t.id));
    const links = (await db.all('SELECT id, from_id, to_id, kind, priority, note FROM story_connections ORDER BY id')).filter((l) => ids.has(l.from_id) && ids.has(l.to_id));
    return { titles, links };
  });
  get('/home', () => repo.home());
  get('/stories', () => repo.stories());
  get('/cameos', ({ query }) => repo.cameos({ kind: str(query.kind, 30), q: str(query.q, 100), resolution: str(query.resolution, 30) }));
  get('/doomsday', () => repo.doomsday());
  get('/paths', () => repo.paths());
  get('/paths/:id', async ({ params }) => (await repo.path(params.id)) ?? notFound());
  get('/quizzes', async ({ query }) => {
    const rows = await db.all(`SELECT id, topic, question, options, entity_id FROM quizzes${query.topic ? ' WHERE topic = ?' : ''} ORDER BY id`, query.topic ? [str(query.topic)] : []);
    return rows.map((r) => ({ ...r, options: JSON.parse(r.options) }));
  });
  get('/timeline', ({ query }) => {
    const mode = ['release', 'in-universe', 'multiverse'].includes(query.mode) ? query.mode : 'release';
    return repo.timeline({ mode, continuity: str(query.continuity, 60) });
  });
  get('/graph', ({ query }) => {
    const relations = str(query.relations, 500)?.split(',').filter(Boolean);
    return repo.graph({ focus: str(query.focus, 120), depth: int(query.depth, 1, 1, 2), relations, continuity: str(query.continuity, 60), limit: int(query.limit, 150, 10, 400) });
  });
  get(
    '/relations',
    async () => (await db.all('SELECT relation, COUNT(*) AS n FROM connections GROUP BY relation ORDER BY relation')).map((r) => ({ relation: r.relation, count: Number(r.n) })),
    300
  );
  get('/search', ({ query }) => {
    const q = str(query.q, 200) ?? '';
    if (q.trim().length < 2) return { query: q, results: [], answer: null };
    const types = str(query.types, 400)?.split(',').filter((t) => TYPES.includes(t));
    return search.search(q, { types, limit: int(query.limit, 30, 1, 100), answer: query.answer !== '0' });
  });
  get('/compare', async ({ query }) => {
    const ids = (str(query.ids, 300) ?? '').split(',').filter(Boolean).slice(0, 3);
    return (await repo.compare(ids)).filter(Boolean);
  });
  get('/random', ({ query }) => repo.random(TYPES.includes(query.type) ? query.type : undefined));
  get('/coverage', () => admin.coverage());

  // ---------- local user data ----------
  get('/me', () => user.summary());
  get('/me/state/:id', ({ params }) => user.state(params.id));
  put('/me/favorites/:id', async ({ params }) => (await user.toggleFavorite(params.id, true), ok));
  del('/me/favorites/:id', async ({ params }) => (await user.toggleFavorite(params.id, false), ok));
  put('/me/revision/:id', async ({ params }) => (await user.toggleRevision(params.id, true), ok));
  del('/me/revision/:id', async ({ params }) => (await user.toggleRevision(params.id, false), ok));
  put('/me/watch/:id', async ({ params, body }) => (await user.setWatch(params.id, body?.status ?? null), ok));
  post('/me/notes/:id', async ({ params, body }) => ({ id: await user.addNote(params.id, body?.body) }));
  del('/me/notes/:noteId', async ({ params }) => (await user.deleteNote(params.noteId), ok));
  post('/me/viewed/:id', async ({ params }) => (await user.viewed(params.id), ok));
  post('/me/search-history', async ({ body }) => (await user.logSearch(body?.q), ok));
  del('/me/search-history', async () => (await user.clearSearchHistory(), ok));
  put('/me/modules/:id', async ({ params, body }) => (await user.setModule(params.id, Boolean(body?.done)), ok));
  post('/me/quiz/:id', ({ params, body }) => user.quizAttempt(params.id, body?.choice));
  get('/me/settings', () => user.settings());
  put('/me/settings', async ({ body }) => {
    await user.saveSettings(body);
    return user.settings();
  });

  return routes;
}

/** Compiles "/entities/:id" into a matcher that returns params or null. */
export function compilePath(path) {
  const names = [];
  const re = new RegExp(
    '^' +
      path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:(\w+)/g, (_, n) => {
        names.push(n);
        return '([^/]+)';
      }) +
      '/?$'
  );
  return (p) => {
    const m = re.exec(p);
    if (!m) return null;
    return Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
  };
}
