// Editorial / admin repository: coverage, validation, CRUD, verification, pending updates.
// Web Crypto: available in Node 19+ and in browsers (the static build runs this file too).
const randomUUID = () => globalThis.crypto.randomUUID();
import { TYPES } from './entities.js';

const FACT = ['confirmed', 'announced', 'interpretation', 'theory', 'rumour', 'unresolved', 'unknown'];
const VERIFY = ['verified', 'editorial', 'pending', 'needs-review'];
const CONF = ['high', 'medium', 'low'];
const DETAIL_TABLE = {
  character: 'characters',
  movie: 'productions',
  series: 'productions',
  episode: 'episodes',
  object: 'objects',
  technology: 'technologies',
  power: 'powers',
  magic: 'spells',
  species: 'species',
  location: 'locations',
  organization: 'organizations',
  team: 'organizations',
  event: 'events',
  concept: 'concepts',
  theory: 'theories',
};
// Cross-continuity edges that are acceptable by nature.
const CROSS_OK = new Set(['crossover', 'variant-of', 'related-to', 'about', 'announced-for', 'has-power', 'is-species', 'sets-up', 'part-of']);

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const clean = (s, max = 20000) => (s == null ? null : String(s).trim().slice(0, max) || null);

export function makeAdminRepo(db) {
  async function coverage() {
    const n = async (sql, p = []) => Number((await db.get(sql, p))?.n ?? 0);
    const byType = await db.all('SELECT type, COUNT(*) AS n FROM entities GROUP BY type ORDER BY type');
    const withSource = await db.all(
      `SELECT e.type, COUNT(DISTINCT e.id) AS n FROM entities e JOIN entity_sources es ON es.entity_id = e.id GROUP BY e.type`
    );
    const verified = await db.all("SELECT type, COUNT(*) AS n FROM entities WHERE verification_status = 'verified' GROUP BY type");
    const needsReview = await db.all("SELECT id, name, type FROM entities WHERE verification_status = 'needs-review' ORDER BY type, name");
    const movies = await n("SELECT COUNT(*) AS n FROM entities WHERE type = 'movie' AND fact_status = 'confirmed'");
    const moviesWithChapters = await n("SELECT COUNT(DISTINCT sc.production_id) AS n FROM story_chapters sc JOIN entities e ON e.id = sc.production_id WHERE e.type = 'movie'");
    const moviesMissingChapters = await db.all(
      `SELECT e.id, e.name FROM entities e JOIN productions p ON p.entity_id = e.id WHERE e.type = 'movie' AND p.release_status = 'released'
       AND NOT EXISTS (SELECT 1 FROM story_chapters sc WHERE sc.production_id = e.id) ORDER BY p.release_date`
    );
    const charactersThinJourney = await db.all(
      `SELECT e.id, e.name, COUNT(a.id) AS n FROM entities e LEFT JOIN appearances a ON a.character_id = e.id WHERE e.type = 'character'
       GROUP BY e.id, e.name HAVING COUNT(a.id) < 2 ORDER BY e.name`
    );
    const seriesWithoutEpisodes = await db.all(
      `SELECT e.id, e.name FROM entities e WHERE e.type = 'series' AND NOT EXISTS (SELECT 1 FROM seasons s WHERE s.series_id = e.id) ORDER BY e.name`
    );
    const links = await db.all("SELECT link_status, COUNT(*) AS n FROM sources WHERE url IS NOT NULL GROUP BY link_status");
    const sourceCats = await db.all('SELECT category, COUNT(*) AS n FROM sources GROUP BY category');
    const media = {
      total: await n('SELECT COUNT(*) AS n FROM media_assets'),
      attributed: await n("SELECT COUNT(*) AS n FROM media_assets WHERE attribution IS NOT NULL AND attribution <> ''"),
      entitiesWithImage: await n('SELECT COUNT(DISTINCT entity_id) AS n FROM media_assets WHERE is_primary = 1'),
    };
    const counts = {
      appearances: await n('SELECT COUNT(*) AS n FROM appearances'),
      chapters: await n('SELECT COUNT(*) AS n FROM story_chapters'),
      connections: await n('SELECT COUNT(*) AS n FROM connections'),
      relationships: await n("SELECT COUNT(*) AS n FROM connections WHERE relation IN ('parent-of','sibling-of','partner-of','ally-of','enemy-of','mentor-of')"),
      ownership: await n('SELECT COUNT(*) AS n FROM ownership_history'),
      objectsWithHistory: await n('SELECT COUNT(DISTINCT object_id) AS n FROM ownership_history'),
      cameos: await n("SELECT COUNT(*) AS n FROM cameos WHERE kind IN ('cameo','surprise')"),
      creditScenes: await n("SELECT COUNT(*) AS n FROM cameos WHERE kind IN ('mid-credits','post-credits')"),
      timelineEntries: await n('SELECT COUNT(*) AS n FROM timeline_entries'),
      episodes: await n('SELECT COUNT(*) AS n FROM episodes'),
      seasons: await n('SELECT COUNT(*) AS n FROM seasons'),
      memberships: await n('SELECT COUNT(*) AS n FROM memberships'),
      experiments: await n("SELECT COUNT(*) AS n FROM technologies WHERE kind = 'experiment'"),
      learningModules: await n('SELECT COUNT(*) AS n FROM learning_modules'),
      quizzes: await n('SELECT COUNT(*) AS n FROM quizzes'),
      pending: await n("SELECT COUNT(*) AS n FROM pending_updates WHERE status = 'pending'"),
    };
    const backlog = await db.all("SELECT * FROM research_backlog ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, area");
    const idx = (rows) => Object.fromEntries(rows.map((r) => [r.type, Number(r.n)]));
    return {
      byType: byType.map((r) => ({ type: r.type, total: Number(r.n), withSource: idx(withSource)[r.type] ?? 0, verified: idx(verified)[r.type] ?? 0 })),
      movies: { total: movies, withChapters: moviesWithChapters, missingChapters: moviesMissingChapters },
      charactersThinJourney,
      seriesWithoutEpisodes,
      needsReview,
      links,
      sourceCats,
      media,
      counts,
      backlog,
    };
  }

  async function validation() {
    const issues = [];
    if (db.dialect === 'sqlite') {
      const fk = await db.all('PRAGMA foreign_key_check');
      for (const r of fk) issues.push({ kind: 'broken-reference', severity: 'error', message: `Row in ${r.table} references missing ${r.parent}` });
    }
    const noSource = await db.all('SELECT id, name, type FROM entities e WHERE NOT EXISTS (SELECT 1 FROM entity_sources es WHERE es.entity_id = e.id)');
    for (const r of noSource) issues.push({ kind: 'missing-source', severity: 'warning', entity: r, message: `${r.name} has no source` });
    const dupes = await db.all('SELECT lower(name) AS n, type, COUNT(*) AS c FROM entities GROUP BY lower(name), type HAVING COUNT(*) > 1');
    for (const d of dupes) issues.push({ kind: 'duplicate', severity: 'warning', message: `${d.c} ${d.type} entities named "${d.n}"` });
    const cross = await db.all(
      `SELECT x.id, x.relation, x.source_id, f.id AS fid, f.name AS fname, f.type AS ftype, f.continuity_id AS fc, t.id AS tid, t.name AS tname, t.type AS ttype, t.continuity_id AS tc
       FROM connections x JOIN entities f ON f.id = x.from_id JOIN entities t ON t.id = x.to_id
       WHERE f.continuity_id IS NOT NULL AND t.continuity_id IS NOT NULL AND f.continuity_id <> t.continuity_id`
    );
    const mcuFamily = (c) => c === 'mcu' || c === 'mcu-multiverse';
    const family = (c) => (mcuFamily(c) ? 'mcu' : c);
    // Evidence that a crossover is documented: the character has an appearance in a production of the other continuity.
    const crossAppearances = new Set(
      (await db.all('SELECT DISTINCT a.character_id, p.continuity_id FROM appearances a JOIN entities p ON p.id = a.production_id')).map((r) => `${r.character_id}|${family(r.continuity_id)}`)
    );
    const screenSources = new Map(
      (await db.all("SELECT s.id, e.continuity_id FROM sources s JOIN entities e ON 'screen:' || e.id = s.id")).map((r) => [r.id, family(r.continuity_id)])
    );
    const documented = (c) =>
      crossAppearances.has(`${c.fid}|${family(c.tc)}`) ||
      crossAppearances.has(`${c.tid}|${family(c.fc)}`) ||
      [family(c.fc), family(c.tc)].includes(screenSources.get(c.source_id)) ||
      // Concepts explain ideas across universes (each concept's text says where it was established).
      c.ftype === 'concept' || c.ttype === 'concept';
    for (const c of cross) {
      if (CROSS_OK.has(c.relation) || (mcuFamily(c.fc) && mcuFamily(c.tc)) || documented(c)) continue;
      issues.push({ kind: 'continuity-mismatch', severity: 'review', message: `${c.fname} (${c.fc}) -${c.relation}-> ${c.tname} (${c.tc}) crosses continuities with no on-screen crossover recorded`, edge: c.id });
    }
    const brokenLinks = await db.all("SELECT id, title, url, http_status FROM sources WHERE link_status = 'broken'");
    for (const b of brokenLinks) issues.push({ kind: 'broken-link', severity: 'error', message: `${b.title}: ${b.url} returned ${b.http_status}` });
    const unchecked = Number((await db.get("SELECT COUNT(*) AS n FROM sources WHERE link_status = 'unchecked'")).n);
    if (unchecked) issues.push({ kind: 'unchecked-links', severity: 'info', message: `${unchecked} external links have not been checked yet (run "npm run sources:check").` });
    const crossAppear = await db.all(
      `SELECT a.id, c.name AS cname, c.continuity_id AS cc, p.name AS pname, p.continuity_id AS pc FROM appearances a JOIN entities c ON c.id = a.character_id JOIN entities p ON p.id = a.production_id
       WHERE c.continuity_id IS NOT NULL AND p.continuity_id IS NOT NULL AND c.continuity_id <> p.continuity_id`
    );
    for (const a of crossAppear)
      if (!(mcuFamily(a.cc) && mcuFamily(a.pc)))
        issues.push({ kind: 'crossover-appearance', severity: 'info', message: `${a.cname} (${a.cc}) appears in ${a.pname} (${a.pc}) — confirm this crossover is shown on screen.` });
    return { issues, counts: issues.reduce((o, i) => ({ ...o, [i.severity]: (o[i.severity] ?? 0) + 1 }), {}) };
  }

  async function updateEntity(id, body) {
    const e = await db.get('SELECT * FROM entities WHERE id = ?', [id]);
    if (!e) throw bad('Unknown entity', 404);
    const next = {
      name: clean(body.name, 200) ?? e.name,
      subtitle: body.subtitle !== undefined ? clean(body.subtitle, 300) : e.subtitle,
      summary: clean(body.summary, 2000) ?? e.summary,
      beginner: body.beginner !== undefined ? clean(body.beginner) : e.beginner,
      deep_dive: body.deep_dive !== undefined ? clean(body.deep_dive) : e.deep_dive,
      fact_status: body.fact_status ?? e.fact_status,
      confidence: body.confidence ?? e.confidence,
      verification_status: body.verification_status ?? e.verification_status,
      spoiler_level: body.spoiler_level ?? e.spoiler_level,
      doomsday_relevance: body.doomsday_relevance !== undefined ? clean(body.doomsday_relevance) : e.doomsday_relevance,
      continuity_id: body.continuity_id !== undefined ? body.continuity_id || null : e.continuity_id,
      featured: body.featured !== undefined ? (body.featured ? 1 : 0) : e.featured,
    };
    if (!FACT.includes(next.fact_status)) throw bad('Invalid fact_status');
    if (!VERIFY.includes(next.verification_status)) throw bad('Invalid verification_status');
    if (!CONF.includes(next.confidence)) throw bad('Invalid confidence');
    if (![0, 1, 2].includes(Number(next.spoiler_level))) throw bad('Invalid spoiler_level');
    if (next.continuity_id && !(await db.get('SELECT 1 AS x FROM continuities WHERE id = ?', [next.continuity_id]))) throw bad('Unknown continuity');
    await db.run(
      `UPDATE entities SET name = ?, subtitle = ?, summary = ?, beginner = ?, deep_dive = ?, fact_status = ?, confidence = ?, verification_status = ?, spoiler_level = ?,
       doomsday_relevance = ?, continuity_id = ?, featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [next.name, next.subtitle, next.summary, next.beginner, next.deep_dive, next.fact_status, next.confidence, next.verification_status, Number(next.spoiler_level), next.doomsday_relevance, next.continuity_id, next.featured, id]
    );
    if (Array.isArray(body.aliases)) {
      await db.run('DELETE FROM aliases WHERE entity_id = ?', [id]);
      for (const a of [...new Set(body.aliases.map((x) => clean(x, 200)).filter(Boolean))]) await db.run('INSERT INTO aliases (entity_id, alias) VALUES (?, ?)', [id, a]);
    }
    if (body.detail && DETAIL_TABLE[e.type]) await updateDetail(e.type, id, body.detail);
    return db.get('SELECT * FROM entities WHERE id = ?', [id]);
  }

  async function updateDetail(type, id, detail) {
    const table = DETAIL_TABLE[type];
    const cols = (await db.all(db.dialect === 'sqlite' ? `PRAGMA table_info(${table})` : `SELECT column_name AS name FROM information_schema.columns WHERE table_name = '${table}'`)).map((c) => c.name);
    const keyCol = 'entity_id';
    const entries = Object.entries(detail).filter(([k]) => cols.includes(k) && k !== keyCol);
    if (!entries.length) return;
    const exists = await db.get(`SELECT 1 AS x FROM ${table} WHERE ${keyCol} = ?`, [id]);
    if (exists) await db.run(`UPDATE ${table} SET ${entries.map(([k]) => `${k} = ?`).join(', ')} WHERE ${keyCol} = ?`, [...entries.map(([, v]) => (v === '' ? null : v)), id]);
    else await db.run(`INSERT INTO ${table} (${keyCol}, ${entries.map(([k]) => k).join(', ')}) VALUES (?, ${entries.map(() => '?').join(', ')})`, [id, ...entries.map(([, v]) => (v === '' ? null : v))]);
  }

  async function createEntity(body) {
    const type = body.type;
    if (!TYPES.includes(type)) throw bad('Invalid type');
    const name = clean(body.name, 200);
    const summary = clean(body.summary, 2000);
    if (!name || !summary) throw bad('Name and summary are required');
    const prefix = { character: 'char', movie: 'mov', series: 'ser', episode: 'ep', object: 'obj', technology: 'tech', power: 'pow', magic: 'mag', species: 'spc', location: 'loc', organization: 'org', team: 'org', event: 'evt', concept: 'con', theory: 'thr', universe: 'uni' }[type];
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    let id = `${prefix}-${slug}`;
    if (await db.get('SELECT 1 AS x FROM entities WHERE id = ?', [id])) id = `${id}-${randomUUID().slice(0, 6)}`;
    const dupe = await db.get('SELECT id FROM entities WHERE lower(name) = ? AND type = ?', [name.toLowerCase(), type]);
    await db.run(
      `INSERT INTO entities (id, type, name, summary, continuity_id, fact_status, verification_status) VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [id, type, name, summary, body.continuity_id || null, FACT.includes(body.fact_status) ? body.fact_status : 'confirmed']
    );
    const required = { character: {}, movie: { kind: 'movie' }, series: { kind: 'series' }, object: { category: 'Uncategorized' }, technology: { category: 'Uncategorized' }, power: { category: 'Uncategorized' }, magic: {}, species: {}, location: { location_type: 'place' }, organization: { kind: 'organization' }, team: { kind: 'team' }, event: { event_type: 'Event' }, concept: {}, theory: { label: 'speculation' } };
    if (required[type]) await updateDetail(type, id, { ...required[type], ...(body.detail ?? {}) });
    return { id, possibleDuplicate: dupe?.id ?? null };
  }

  async function deleteEntity(id) {
    const r = await db.run('DELETE FROM entities WHERE id = ?', [id]);
    if (!r.changes) throw bad('Unknown entity', 404);
  }

  async function addConnection(b) {
    for (const k of ['from_id', 'to_id', 'relation']) if (!b[k]) throw bad(`${k} is required`);
    const [f, t] = await Promise.all([db.get('SELECT continuity_id FROM entities WHERE id = ?', [b.from_id]), db.get('SELECT continuity_id FROM entities WHERE id = ?', [b.to_id])]);
    if (!f || !t) throw bad('Both entities must exist');
    if (b.source_id && !(await db.get('SELECT 1 AS x FROM sources WHERE id = ?', [b.source_id]))) throw bad('Unknown source');
    const id = `cx-${randomUUID()}`;
    await db.run(
      `INSERT INTO connections (id, from_id, to_id, relation, label, continuity_id, story_period, source_id, confidence, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, b.from_id, b.to_id, clean(b.relation, 60), clean(b.label, 300), f.continuity_id ?? t.continuity_id, clean(b.story_period, 100), b.source_id || null, CONF.includes(b.confidence) ? b.confidence : 'medium', clean(b.note, 1000)]
    );
    const warning = f.continuity_id && t.continuity_id && f.continuity_id !== t.continuity_id && !CROSS_OK.has(b.relation) ? 'This edge crosses continuities. Make sure the crossover is shown on screen.' : null;
    return { id, warning };
  }

  async function deleteConnection(id) {
    await db.run('DELETE FROM connections WHERE id = ?', [id]);
  }

  async function addSource(b) {
    const title = clean(b.title, 300);
    if (!title) throw bad('Title is required');
    const url = clean(b.url, 1000);
    if (url && !/^https?:\/\//.test(url)) throw bad('URL must start with http(s)://');
    const id = `src-${randomUUID().slice(0, 8)}`;
    await db.run(
      `INSERT INTO sources (id, title, publisher, url, category, is_official, note, link_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, clean(b.publisher, 200), url, clean(b.category, 40) ?? 'reference', b.is_official ? 1 : 0, clean(b.note, 1000), url ? 'unchecked' : 'no-url']
    );
    if (b.entity_id) await db.run('INSERT INTO entity_sources (entity_id, source_id, claim) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', [b.entity_id, id, clean(b.claim, 300) ?? '']);
    return { id };
  }

  async function attachSource(entityId, sourceId, claim) {
    await db.run('INSERT INTO entity_sources (entity_id, source_id, claim) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', [entityId, sourceId, clean(claim, 300) ?? '']);
  }

  async function verify(entityId, status, note) {
    if (!VERIFY.includes(status)) throw bad('Invalid status');
    await db.run('UPDATE entities SET verification_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, entityId]);
    await db.run('INSERT INTO content_verification (id, entity_id, status, note, verified_by) VALUES (?, ?, ?, ?, ?)', [randomUUID(), entityId, status, clean(note, 1000), 'admin']);
  }

  async function addChapter(b) {
    if (!b.production_id || !clean(b.title) || !clean(b.summary)) throw bad('production_id, title and summary are required');
    const seq = Number((await db.get('SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM story_chapters WHERE production_id = ?', [b.production_id])).n);
    const id = `ch-${b.production_id}-${seq}`;
    await db.run(
      `INSERT INTO story_chapters (id, production_id, seq, title, story_period, location_id, summary, bullets, why, previous_context, changes, next_up, spoiler_level, confidence)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, b.production_id, seq, clean(b.title, 200), clean(b.story_period, 100), b.location_id || null, clean(b.summary, 2000), JSON.stringify((b.bullets ?? []).map((x) => clean(x, 500)).filter(Boolean)), clean(b.why), clean(b.previous_context), clean(b.changes), clean(b.next_up), Number(b.spoiler_level ?? 2), CONF.includes(b.confidence) ? b.confidence : 'medium']
    );
    for (const eid of b.entities ?? []) await db.run('INSERT INTO chapter_entities (chapter_id, entity_id, role) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', [id, eid, 'involved']);
    return { id };
  }

  async function addOwnership(b) {
    if (!b.object_id || !clean(b.how)) throw bad('object_id and how are required');
    const seq = Number((await db.get('SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM ownership_history WHERE object_id = ?', [b.object_id])).n);
    const id = `own-${b.object_id}-${seq}`;
    await db.run(
      `INSERT INTO ownership_history (id, object_id, seq, holder_id, holder_label, production_id, location_id, story_period, how, timeline_branch, confidence) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, b.object_id, seq, b.holder_id || null, clean(b.holder_label, 200), b.production_id || null, b.location_id || null, clean(b.story_period, 100), clean(b.how, 1000), clean(b.timeline_branch, 100), CONF.includes(b.confidence) ? b.confidence : 'medium']
    );
    return { id };
  }

  async function addMedia(b) {
    if (!b.entity_id || !clean(b.alt)) throw bad('entity_id and alt text are required');
    const url = clean(b.url, 1000);
    if (url && !/^https?:\/\//.test(url) && !url.startsWith('/')) throw bad('Invalid URL');
    if (!clean(b.attribution)) throw bad('Attribution is required for every media asset');
    const id = `media-${randomUUID().slice(0, 8)}`;
    if (b.is_primary) await db.run('UPDATE media_assets SET is_primary = 0 WHERE entity_id = ?', [b.entity_id]);
    await db.run(
      `INSERT INTO media_assets (id, entity_id, kind, url, source_id, attribution, license_note, alt, is_illustration, is_primary, link_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unchecked')`,
      [id, b.entity_id, clean(b.kind, 40) ?? 'still', url, b.source_id || null, clean(b.attribution, 500), clean(b.license_note, 1000), clean(b.alt, 300), b.is_illustration ? 1 : 0, b.is_primary ? 1 : 0]
    );
    return { id };
  }

  async function pending(status = 'pending') {
    return db.all('SELECT * FROM pending_updates WHERE status = ? ORDER BY created_at DESC', [status]);
  }

  async function submitPending(b) {
    if (!clean(b.title)) throw bad('Title is required');
    const id = `pu-${randomUUID().slice(0, 8)}`;
    await db.run('INSERT INTO pending_updates (id, kind, title, detail, payload, source_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      id,
      clean(b.kind, 60) ?? 'manual',
      clean(b.title, 300),
      clean(b.detail, 4000),
      b.payload ? JSON.stringify(b.payload) : null,
      b.source_id || null,
      'pending',
    ]);
    return { id };
  }

  async function reviewPending(id, decision) {
    const p = await db.get('SELECT * FROM pending_updates WHERE id = ?', [id]);
    if (!p) throw bad('Unknown update', 404);
    if (!['approved', 'rejected'].includes(decision)) throw bad('Invalid decision');
    let applied = null;
    if (decision === 'approved' && p.payload) {
      const payload = JSON.parse(p.payload);
      if (payload.entity_id && payload.field === 'release_date') {
        await db.run('UPDATE productions SET release_date = ? WHERE entity_id = ?', [payload.value, payload.entity_id]);
        applied = `release_date set to ${payload.value}`;
      }
    }
    await db.run('UPDATE pending_updates SET status = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?', [decision, id]);
    return { applied };
  }

  async function sources() {
    return db.all(
      `SELECT s.*, (SELECT COUNT(*) FROM entity_sources es WHERE es.source_id = s.id) AS used_by FROM sources s
       ORDER BY CASE s.link_status WHEN 'broken' THEN 0 WHEN 'unchecked' THEN 1 WHEN 'blocked' THEN 2 ELSE 3 END, s.category, s.title`
    );
  }

  return { coverage, validation, updateEntity, createEntity, deleteEntity, addConnection, deleteConnection, addSource, attachSource, verify, addChapter, addOwnership, addMedia, pending, submitPending, reviewPending, sources };
}
