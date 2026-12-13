// Read-side repository. All SQL lives here (and in admin/user repos), written
// portably so the same code runs on SQLite and PostgreSQL.

const CARD_SELECT = `
  SELECT e.id, e.type, e.name, e.subtitle, e.summary, e.continuity_id, e.fact_status, e.confidence,
         e.verification_status, e.spoiler_level, e.featured, e.accent, e.doomsday_relevance,
         p.release_date, p.release_status, p.kind AS prod_kind, p.runtime_min, p.chrono_order, p.story_year,
         o.category AS obj_category, o.color AS obj_color,
         c.actor, c.status AS char_status,
         m.url AS image_url, m.attribution AS image_attribution, m.is_illustration AS image_is_illustration, m.kind AS image_kind
  FROM entities e
  LEFT JOIN productions p ON p.entity_id = e.id
  LEFT JOIN objects o ON o.entity_id = e.id
  LEFT JOIN characters c ON c.entity_id = e.id
  LEFT JOIN media_assets m ON m.entity_id = e.id AND m.is_primary = 1 AND m.link_status <> 'broken'`;

export const TYPES = ['character', 'movie', 'series', 'episode', 'universe', 'object', 'technology', 'power', 'magic', 'species', 'location', 'organization', 'team', 'event', 'concept', 'theory'];

const parseJson = (v, fallback) => {
  try {
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

export function makeEntityRepo(db) {
  const cards = async (where = '1=1', params = [], order = 'e.featured DESC, e.name', limit = 500, offset = 0) =>
    // Entries still awaiting editorial review ('pending') never appear in public listings or search.
    db.all(`${CARD_SELECT} WHERE (${where}) AND e.verification_status <> 'pending' ORDER BY ${order} LIMIT ${Number(limit) | 0} OFFSET ${Number(offset) | 0}`, params);

  const nameMap = async (ids) => {
    const uniq = [...new Set(ids.filter(Boolean))];
    if (!uniq.length) return {};
    const rows = await db.all(`SELECT id, name, type, continuity_id, accent FROM entities WHERE id IN (${uniq.map(() => '?').join(',')})`, uniq);
    return Object.fromEntries(rows.map((r) => [r.id, r]));
  };

  async function list({ type, types, continuity, q, featured, category, kind, limit = 500, offset = 0, sort }) {
    const where = [];
    const params = [];
    if (type) {
      where.push('e.type = ?');
      params.push(type);
    }
    if (types?.length) {
      where.push(`e.type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }
    if (continuity) {
      where.push('e.continuity_id = ?');
      params.push(continuity);
    }
    if (featured) where.push('e.featured = 1');
    if (category) {
      where.push('(o.category = ? OR e.subtitle LIKE ?)');
      params.push(category, `%${category}%`);
    }
    if (kind) {
      where.push('p.kind = ?');
      params.push(kind);
    }
    if (q) {
      where.push('(lower(e.name) LIKE ? OR lower(e.summary) LIKE ? OR e.id IN (SELECT entity_id FROM aliases WHERE lower(alias) LIKE ?))');
      const like = `%${q.toLowerCase()}%`;
      params.push(like, like, like);
    }
    const order =
      sort === 'release' ? "COALESCE(p.release_date, '9999') ASC, e.name" : sort === 'chrono' ? 'COALESCE(p.chrono_order, 9999), p.story_year, e.name' : sort === 'name' ? 'e.name' : 'e.featured DESC, e.name';
    const w = where.length ? where.join(' AND ') : '1=1';
    const items = await cards(w, params, order, limit, offset);
    const total = (await db.get(`SELECT COUNT(*) AS n FROM entities e LEFT JOIN productions p ON p.entity_id = e.id LEFT JOIN objects o ON o.entity_id = e.id WHERE (${w}) AND e.verification_status <> 'pending'`, params)).n;
    return { items, total: Number(total) };
  }

  async function connectionsFor(id) {
    const rows = await db.all(
      `SELECT x.id, x.from_id, x.to_id, x.relation, x.label, x.continuity_id, x.confidence, x.story_period, x.source_id,
              f.name AS from_name, f.type AS from_type, t.name AS to_name, t.type AS to_type, t.continuity_id AS to_cont, f.continuity_id AS from_cont
       FROM connections x JOIN entities f ON f.id = x.from_id JOIN entities t ON t.id = x.to_id
       WHERE x.from_id = ? OR x.to_id = ? ORDER BY x.relation, f.name, t.name`,
      [id, id]
    );
    return rows.map((r) => {
      const outgoing = r.from_id === id;
      return {
        id: r.id,
        relation: r.relation,
        label: r.label,
        direction: outgoing ? 'out' : 'in',
        other: outgoing ? { id: r.to_id, name: r.to_name, type: r.to_type, continuity_id: r.to_cont } : { id: r.from_id, name: r.from_name, type: r.from_type, continuity_id: r.from_cont },
        continuity_id: r.continuity_id,
        confidence: r.confidence,
        story_period: r.story_period,
        source_id: r.source_id,
      };
    });
  }

  async function sourcesFor(id) {
    return db.all(
      `SELECT s.id, s.title, s.publisher, s.url, s.category, s.is_official, s.note, s.link_status, s.checked_at, es.claim
       FROM entity_sources es JOIN sources s ON s.id = es.source_id WHERE es.entity_id = ?
       ORDER BY CASE s.category WHEN 'on-screen' THEN 0 WHEN 'official' THEN 1 WHEN 'reference' THEN 2 ELSE 3 END, s.title`,
      [id]
    );
  }

  async function chaptersFor(productionId) {
    const chapters = await db.all('SELECT * FROM story_chapters WHERE production_id = ? ORDER BY seq', [productionId]);
    if (!chapters.length) return [];
    const ents = await db.all(
      `SELECT ce.chapter_id, ce.role, e.id, e.name, e.type, e.accent FROM chapter_entities ce JOIN entities e ON e.id = ce.entity_id
       WHERE ce.chapter_id IN (${chapters.map(() => '?').join(',')}) ORDER BY e.type, e.name`,
      chapters.map((c) => c.id)
    );
    const locs = await nameMap(chapters.map((c) => c.location_id));
    return chapters.map((c) => ({
      ...c,
      bullets: parseJson(c.bullets, []),
      location: locs[c.location_id] ?? null,
      entities: ents.filter((e) => e.chapter_id === c.id && e.role !== 'location'),
    }));
  }

  async function get(id) {
    const entity = await db.get('SELECT * FROM entities WHERE id = ?', [id]);
    if (!entity) return null;
    const [aliases, continuity, sources, connections, media, verification] = await Promise.all([
      db.all('SELECT alias FROM aliases WHERE entity_id = ? ORDER BY alias', [id]).then((r) => r.map((a) => a.alias)),
      entity.continuity_id ? db.get('SELECT * FROM continuities WHERE id = ?', [entity.continuity_id]) : null,
      sourcesFor(id),
      connectionsFor(id),
      db.all('SELECT * FROM media_assets WHERE entity_id = ? ORDER BY is_primary DESC', [id]),
      db.all('SELECT status, note, verified_by, verified_at FROM content_verification WHERE entity_id = ? ORDER BY verified_at DESC', [id]),
    ]);
    const out = { entity, aliases, continuity, sources, connections, media, verification, sections: {} };
    const S = out.sections;
    const t = entity.type;

    if (t === 'character') {
      const c = await db.get('SELECT * FROM characters WHERE entity_id = ?', [id]);
      const refs = await nameMap([c.species_id, c.first_appearance_id, c.last_appearance_id, c.variant_of_id]);
      S.character = { ...c, species: refs[c.species_id] ?? null, first_appearance: refs[c.first_appearance_id] ?? null, last_appearance: refs[c.last_appearance_id] ?? null, variant_of: refs[c.variant_of_id] ?? null };
      S.journey = await db.all(
        `SELECT a.*, e.name AS production_name, e.type AS production_type, e.continuity_id AS production_continuity, p.release_date, p.chrono_order, p.story_year, p.story_period AS production_period, p.kind,
                pm.url AS poster_url, am.url AS photo_url
         FROM appearances a JOIN entities e ON e.id = a.production_id JOIN productions p ON p.entity_id = a.production_id
         LEFT JOIN media_assets pm ON pm.entity_id = a.production_id AND pm.is_primary = 1 AND pm.is_illustration = 0 AND pm.link_status <> 'broken'
         LEFT JOIN media_assets am ON am.id = 'tmdb-ap-' || a.id AND am.link_status <> 'broken'
         WHERE a.character_id = ? ORDER BY p.release_date`,
        [id]
      );
      S.memberships = await db.all(
        `SELECT m.*, o.name AS org_name, o.type AS org_type, j.name AS joined_name, l.name AS left_name
         FROM memberships m JOIN entities o ON o.id = m.org_id LEFT JOIN entities j ON j.id = m.joined_production_id LEFT JOIN entities l ON l.id = m.left_production_id
         WHERE m.member_id = ? ORDER BY o.name`,
        [id]
      );
      S.held = await db.all(
        `SELECT h.*, o.name AS object_name, p.name AS production_name FROM ownership_history h JOIN entities o ON o.id = h.object_id LEFT JOIN entities p ON p.id = h.production_id
         WHERE h.holder_id = ? ORDER BY h.object_id, h.seq`,
        [id]
      );
      S.chapters = await db.all(
        `SELECT sc.id, sc.title, sc.seq, sc.production_id, e.name AS production_name, sc.spoiler_level FROM chapter_entities ce JOIN story_chapters sc ON sc.id = ce.chapter_id JOIN entities e ON e.id = sc.production_id
         WHERE ce.entity_id = ? ORDER BY e.name, sc.seq`,
        [id]
      );
      S.doomsday = await db.all('SELECT * FROM doomsday_cast WHERE character_id = ?', [id]);
    }

    if (t === 'movie' || t === 'series' || t === 'episode') {
      const prodId = id;
      if (t === 'episode') {
        S.episode = await db.get(
          `SELECT ep.*, s.number AS season_number, s.series_id, se.name AS series_name FROM episodes ep JOIN seasons s ON s.id = ep.season_id JOIN entities se ON se.id = s.series_id WHERE ep.entity_id = ?`,
          [id]
        );
        const siblings = await db.all(
          `SELECT ep.entity_id AS id, e.name, ep.number FROM episodes ep JOIN entities e ON e.id = ep.entity_id WHERE ep.season_id = ? ORDER BY ep.number`,
          [S.episode.season_id]
        );
        const i = siblings.findIndex((s) => s.id === id);
        S.episode.previous = siblings[i - 1] ?? null;
        S.episode.next = siblings[i + 1] ?? null;
      } else {
        S.production = await db.get('SELECT * FROM productions WHERE entity_id = ?', [prodId]);
      }
      if (t === 'series') {
        const seasons = await db.all('SELECT * FROM seasons WHERE series_id = ? ORDER BY number', [id]);
        for (const s of seasons)
          s.episodes = await db.all(
            `SELECT e.id, e.name, e.summary, e.spoiler_level, ep.number, ep.release_date FROM episodes ep JOIN entities e ON e.id = ep.entity_id WHERE ep.season_id = ? ORDER BY ep.number`,
            [s.id]
          );
        S.seasons = seasons;
      }
      S.chapters = await chaptersFor(prodId);
      S.cast = await db.all(
        `SELECT a.*, e.name AS character_name, e.accent, e.continuity_id AS character_continuity,
                COALESCE(am.url, cm.url) AS photo_url, COALESCE(am.attribution, cm.attribution) AS photo_attribution
         FROM appearances a JOIN entities e ON e.id = a.character_id
         LEFT JOIN media_assets am ON am.id = 'tmdb-ap-' || a.id AND am.link_status <> 'broken'
         LEFT JOIN media_assets cm ON cm.entity_id = a.character_id AND cm.is_primary = 1 AND cm.is_illustration = 0 AND cm.link_status <> 'broken'
         WHERE a.production_id = ? ORDER BY CASE a.appearance_type WHEN 'main' THEN 0 WHEN 'voice' THEN 1 WHEN 'variant' THEN 2 WHEN 'support' THEN 3 ELSE 4 END, e.name`,
        [prodId]
      );
      S.cameos = await db.all(
        `SELECT c.*, ch.name AS character_name, s.name AS setup_name FROM cameos c LEFT JOIN entities ch ON ch.id = c.character_id LEFT JOIN entities s ON s.id = c.setup_for_id WHERE c.production_id = ?`,
        [prodId]
      );
      S.prerequisites = await db.all(
        `SELECT sc.*, e.name, e.type, p.release_date FROM story_connections sc JOIN entities e ON e.id = sc.from_id LEFT JOIN productions p ON p.entity_id = sc.from_id
         WHERE sc.to_id = ? ORDER BY CASE sc.priority WHEN 'essential' THEN 0 WHEN 'recommended' THEN 1 ELSE 2 END, p.release_date`,
        [prodId]
      );
      S.leadsTo = await db.all(
        `SELECT sc.*, e.name, e.type, p.release_date FROM story_connections sc JOIN entities e ON e.id = sc.to_id LEFT JOIN productions p ON p.entity_id = sc.to_id
         WHERE sc.from_id = ? ORDER BY p.release_date`,
        [prodId]
      );
      S.events = await db.all(`SELECT e.id, e.name, e.summary, ev.event_type, ev.story_date FROM events ev JOIN entities e ON e.id = ev.entity_id WHERE ev.production_id = ? ORDER BY ev.story_year`, [prodId]);
      S.objects = await db.all(
        `SELECT DISTINCT o.id, o.name, o.accent, h.how, h.story_period, h.timeline_branch FROM ownership_history h JOIN entities o ON o.id = h.object_id WHERE h.production_id = ? ORDER BY o.name`,
        [prodId]
      );
    }

    if (t === 'object') {
      const o = await db.get('SELECT * FROM objects WHERE entity_id = ?', [id]);
      const refs = await nameMap([o.creator_id, o.contains_id]);
      const containedIn = await db.all('SELECT e.id, e.name FROM objects x JOIN entities e ON e.id = x.entity_id WHERE x.contains_id = ?', [id]);
      S.object = { ...o, creator: refs[o.creator_id] ?? null, contains: refs[o.contains_id] ?? null, contained_in: containedIn };
      S.ownership = await db.all(
        `SELECT h.*, hold.name AS holder_name, hold.type AS holder_type, hold.accent AS holder_accent, p.name AS production_name, pr.release_date, l.name AS location_name
         FROM ownership_history h LEFT JOIN entities hold ON hold.id = h.holder_id LEFT JOIN entities p ON p.id = h.production_id
         LEFT JOIN productions pr ON pr.entity_id = h.production_id LEFT JOIN entities l ON l.id = h.location_id
         WHERE h.object_id = ? ORDER BY h.seq`,
        [id]
      );
      if (!S.ownership.length && o.contains_id) {
        S.ownership_note = 'See the contained item for the full possession history.';
      }
    }

    if (t === 'organization' || t === 'team') {
      const o = await db.get('SELECT * FROM organizations WHERE entity_id = ?', [id]);
      const refs = await nameMap([o.founder_id, o.base_id]);
      S.organization = { ...o, founder: refs[o.founder_id] ?? null, base: refs[o.base_id] ?? null };
      S.members = await db.all(
        `SELECT m.*, c.name AS member_name, c.accent, j.name AS joined_name, jp.release_date AS joined_date, l.name AS left_name, lp.release_date AS left_date
         FROM memberships m JOIN entities c ON c.id = m.member_id LEFT JOIN entities j ON j.id = m.joined_production_id LEFT JOIN productions jp ON jp.entity_id = m.joined_production_id
         LEFT JOIN entities l ON l.id = m.left_production_id LEFT JOIN productions lp ON lp.entity_id = m.left_production_id
         WHERE m.org_id = ? ORDER BY jp.release_date, c.name`,
        [id]
      );
    }

    if (t === 'event') {
      const ev = await db.get('SELECT * FROM events WHERE entity_id = ?', [id]);
      const refs = await nameMap([ev.location_id, ev.production_id]);
      S.event = { ...ev, location: refs[ev.location_id] ?? null, production: refs[ev.production_id] ?? null };
      S.phases = await db.all('SELECT * FROM event_phases WHERE event_id = ? ORDER BY seq', [id]);
      S.timeline = await db.all('SELECT * FROM timeline_entries WHERE entity_id = ?', [id]);
    }

    if (t === 'technology') {
      const x = await db.get('SELECT * FROM technologies WHERE entity_id = ?', [id]);
      const refs = await nameMap([x.creator_id]);
      S.technology = { ...x, creator: refs[x.creator_id] ?? null };
      S.comparable = await db.all(`SELECT e.id, e.name, t.kind, t.category, t.capabilities, t.limitations FROM technologies t JOIN entities e ON e.id = t.entity_id WHERE t.category = ? ORDER BY e.name`, [x.category]);
    }
    if (t === 'power') S.power = await db.get('SELECT * FROM powers WHERE entity_id = ?', [id]);
    if (t === 'magic') S.magic = await db.get('SELECT * FROM spells WHERE entity_id = ?', [id]);
    if (t === 'species') {
      const s = await db.get('SELECT * FROM species WHERE entity_id = ?', [id]);
      const refs = await nameMap([s.homeworld_id]);
      S.species = { ...s, homeworld: refs[s.homeworld_id] ?? null };
      S.members = await db.all('SELECT e.id, e.name, e.accent, c.actor FROM characters c JOIN entities e ON e.id = c.entity_id WHERE c.species_id = ? ORDER BY e.name', [id]);
    }
    if (t === 'location') {
      const l = await db.get('SELECT * FROM locations WHERE entity_id = ?', [id]);
      const refs = await nameMap([l.parent_id]);
      S.location = { ...l, parent: refs[l.parent_id] ?? null };
      S.children = await db.all('SELECT e.id, e.name, l.location_type FROM locations l JOIN entities e ON e.id = l.entity_id WHERE l.parent_id = ? ORDER BY e.name', [id]);
      S.chapters = await db.all(
        `SELECT sc.id, sc.title, sc.production_id, e.name AS production_name, sc.spoiler_level FROM story_chapters sc JOIN entities e ON e.id = sc.production_id WHERE sc.location_id = ? ORDER BY e.name, sc.seq`,
        [id]
      );
      S.objectsHere = await db.all(
        `SELECT DISTINCT o.id, o.name, h.story_period, h.how FROM ownership_history h JOIN entities o ON o.id = h.object_id WHERE h.location_id = ? ORDER BY o.name`,
        [id]
      );
    }
    if (t === 'concept') {
      const k = await db.get('SELECT * FROM concepts WHERE entity_id = ?', [id]);
      S.concept = { ...k, misunderstandings: parseJson(k.misunderstandings, []) };
    }
    if (t === 'theory') {
      S.theory = await db.get('SELECT * FROM theories WHERE entity_id = ?', [id]);
      S.evidence = await db.all('SELECT * FROM theory_evidence WHERE theory_id = ? ORDER BY stance, id', [id]);
    }
    if (t === 'universe') {
      const cont = entity.continuity_id;
      S.productions = await cards("e.continuity_id = ? AND e.type IN ('movie','series')", [cont], "COALESCE(p.release_date,'9999')", 200);
      S.characters = await cards("e.continuity_id = ? AND e.type = 'character'", [cont], 'e.featured DESC, e.name', 60);
      S.crossovers = await db.all(
        `SELECT x.relation, x.label, f.id AS from_id, f.name AS from_name, t.id AS to_id, t.name AS to_name, f.continuity_id AS from_cont, t.continuity_id AS to_cont
         FROM connections x JOIN entities f ON f.id = x.from_id JOIN entities t ON t.id = x.to_id
         WHERE x.relation IN ('crossover','variant-of') AND (f.continuity_id = ? OR t.continuity_id = ?)`,
        [cont, cont]
      );
    }
    S.theories = await db.all(
      `SELECT e.id, e.name, th.label FROM connections x JOIN entities e ON e.id = x.from_id JOIN theories th ON th.entity_id = e.id WHERE x.to_id = ? AND x.relation = 'about'`,
      [id]
    );
    S.cameoMentions = await db.all(
      `SELECT c.*, p.name AS production_name FROM cameos c JOIN entities p ON p.id = c.production_id WHERE c.character_id = ? OR c.setup_for_id = ?`,
      [id, id]
    );
    return out;
  }

  async function continuities() {
    return db.all(
      `SELECT c.*, (SELECT COUNT(*) FROM entities e WHERE e.continuity_id = c.id AND e.type IN ('movie','series')) AS production_count,
              (SELECT COUNT(*) FROM entities e WHERE e.continuity_id = c.id AND e.type = 'character') AS character_count
       FROM continuities c ORDER BY c.sort_order`
    );
  }

  async function graph({ focus, depth = 1, relations, continuity, limit = 160 }) {
    const nodes = new Map();
    const edges = new Map();
    const relFilter = relations?.length ? relations : null;
    let frontier = focus ? [focus] : [];
    if (!focus) {
      const seeds = await db.all("SELECT id FROM entities WHERE featured = 1 AND type IN ('character','object','team','organization','event') ORDER BY name LIMIT 30");
      frontier = seeds.map((s) => s.id);
    }
    for (let d = 0; d <= depth && frontier.length; d++) {
      const next = [];
      for (const id of frontier) {
        if (nodes.size >= limit) break;
        if (!nodes.has(id)) nodes.set(id, d);
        if (d === depth) continue;
        const rows = await db.all(
          `SELECT x.* FROM connections x WHERE (x.from_id = ? OR x.to_id = ?)${relFilter ? ` AND x.relation IN (${relFilter.map(() => '?').join(',')})` : ''}`,
          [id, id, ...(relFilter ?? [])]
        );
        for (const r of rows) {
          const other = r.from_id === id ? r.to_id : r.from_id;
          if (nodes.size >= limit && !nodes.has(other)) continue;
          edges.set(r.id, r);
          if (!nodes.has(other)) {
            nodes.set(other, d + 1);
            next.push(other);
          }
        }
      }
      frontier = next;
    }
    const info = await nameMap([...nodes.keys()]);
    let nodeList = [...nodes.entries()].map(([id, depthLevel]) => ({ ...info[id], depth: depthLevel })).filter((n) => n.id);
    if (continuity) nodeList = nodeList.filter((n) => n.continuity_id === continuity || n.id === focus || !n.continuity_id);
    const keep = new Set(nodeList.map((n) => n.id));
    return { nodes: nodeList, edges: [...edges.values()].filter((e) => keep.has(e.from_id) && keep.has(e.to_id)) };
  }

  async function timeline({ mode = 'release', continuity }) {
    if (mode === 'release') {
      const params = [];
      let w = "e.type IN ('movie','series')";
      if (continuity) {
        w += ' AND e.continuity_id = ?';
        params.push(continuity);
      }
      return { mode, items: await cards(w, params, "COALESCE(p.release_date,'9999')", 500) };
    }
    const cont = continuity ?? 'mcu';
    const rows = await db.all(
      `SELECT t.*, e.name, e.type, e.summary, e.accent, e.spoiler_level, e.subtitle FROM timeline_entries t JOIN entities e ON e.id = t.entity_id
       WHERE ${mode === 'multiverse' ? '1=1' : 't.continuity_id = ?'} ORDER BY t.continuity_id, t.sort_key`,
      mode === 'multiverse' ? [] : [cont]
    );
    if (mode === 'multiverse') {
      const crossovers = await db.all(
        `SELECT x.id, x.relation, x.label, f.id AS from_id, f.name AS from_name, f.continuity_id AS from_cont, t.id AS to_id, t.name AS to_name, t.continuity_id AS to_cont
         FROM connections x JOIN entities f ON f.id = x.from_id JOIN entities t ON t.id = x.to_id WHERE x.relation IN ('crossover','variant-of')`
      );
      return { mode, items: rows, crossovers, continuities: await continuities() };
    }
    return { mode, continuity: cont, items: rows };
  }

  async function home() {
    const pick = (type, n = 8) => cards('e.type = ? AND e.featured = 1', [type], 'e.name', n);
    const [characters, movies, series, objects, events, concepts, theories, organizations, locations] = await Promise.all([
      pick('character', 10),
      cards("e.type = 'movie' AND e.featured = 1", [], 'p.release_date DESC', 10),
      pick('series', 6),
      pick('object', 10),
      pick('event', 8),
      pick('concept', 8),
      cards("e.type = 'theory'", [], 'e.name', 6),
      cards("e.type IN ('team','organization') AND e.featured = 1", [], 'e.name', 6),
      cards("e.type = 'location'", [], 'e.name', 6),
    ]);
    const recentlyVerified = await db.all(
      `SELECT e.id, e.name, e.type, cv.status, cv.verified_at FROM content_verification cv JOIN entities e ON e.id = cv.entity_id
       WHERE cv.status = 'verified' ORDER BY cv.verified_at DESC LIMIT 8`
    );
    return { characters, movies, series, objects, events, concepts, theories, organizations, locations, recentlyVerified };
  }

  async function cameos({ kind, q, resolution } = {}) {
    const where = ['1=1'];
    const params = [];
    if (kind) {
      where.push('c.kind = ?');
      params.push(kind);
    }
    if (resolution) {
      where.push('c.resolution = ?');
      params.push(resolution);
    }
    if (q) {
      where.push('(lower(c.title) LIKE ? OR lower(c.description) LIKE ? OR lower(p.name) LIKE ?)');
      const l = `%${q.toLowerCase()}%`;
      params.push(l, l, l);
    }
    return db.all(
      `SELECT c.*, p.name AS production_name, pr.release_date, p.continuity_id, ch.name AS character_name, s.name AS setup_name
       FROM cameos c JOIN entities p ON p.id = c.production_id JOIN productions pr ON pr.entity_id = c.production_id
       LEFT JOIN entities ch ON ch.id = c.character_id LEFT JOIN entities s ON s.id = c.setup_for_id
       WHERE ${where.join(' AND ')} ORDER BY pr.release_date`,
      params
    );
  }

  async function stories() {
    return db.all(
      `SELECT e.id, e.name, e.type, e.summary, e.continuity_id, e.accent, p.release_date, COUNT(sc.id) AS chapter_count
       FROM entities e JOIN productions p ON p.entity_id = e.id LEFT JOIN story_chapters sc ON sc.production_id = e.id
       WHERE e.type IN ('movie','series') GROUP BY e.id, e.name, e.type, e.summary, e.continuity_id, e.accent, p.release_date
       ORDER BY COUNT(sc.id) DESC, p.release_date`
    );
  }

  async function doomsday() {
    const film = await db.get(`${CARD_SELECT} WHERE e.id = 'mov-doomsday'`);
    const cast = await db.all(
      `SELECT d.*, e.name AS entity_name, e.continuity_id, e.summary, s.title AS source_title, s.url AS source_url, s.link_status
       FROM doomsday_cast d LEFT JOIN entities e ON e.id = d.character_id LEFT JOIN sources s ON s.id = d.source_id ORDER BY d.status, d.id`
    );
    for (const c of cast) {
      if (!c.character_id) continue;
      c.last_appearance = await db.get(
        `SELECT e.id, e.name, p.release_date FROM appearances a JOIN entities e ON e.id = a.production_id JOIN productions p ON p.entity_id = a.production_id
         WHERE a.character_id = ? AND p.release_status = 'released' ORDER BY p.release_date DESC LIMIT 1`,
        [c.character_id]
      );
      c.status_note = (await db.get('SELECT status, status_note FROM characters WHERE entity_id = ?', [c.character_id])) ?? null;
    }
    const prerequisites = await db.all(
      `SELECT sc.*, e.name, e.summary, e.continuity_id, p.release_date, p.runtime_min FROM story_connections sc JOIN entities e ON e.id = sc.from_id JOIN productions p ON p.entity_id = sc.from_id
       WHERE sc.to_id = 'mov-doomsday' ORDER BY CASE sc.priority WHEN 'essential' THEN 0 WHEN 'recommended' THEN 1 ELSE 2 END, p.release_date`
    );
    const theories = await db.all(
      `SELECT DISTINCT e.id, e.name, e.summary, th.label, th.last_checked FROM theories th JOIN entities e ON e.id = th.entity_id ORDER BY e.name`
    );
    const setups = await db.all(
      `SELECT c.*, p.name AS production_name FROM cameos c JOIN entities p ON p.id = c.production_id WHERE c.setup_for_id = 'mov-doomsday' OR c.resolution = 'unresolved'`
    );
    const concepts = await cards("e.type = 'concept' AND e.id IN ('con-multiverse','con-incursion','con-variant','con-sacred-timeline','con-branching-timelines','con-anchor-being','con-continuity')", [], 'e.name');
    const relevant = await cards("e.doomsday_relevance IS NOT NULL AND e.type IN ('movie','series')", [], 'p.release_date', 50);
    return { film, cast, prerequisites, theories, setups, concepts, relevant };
  }

  async function paths() {
    return db.all(
      `SELECT lp.*, (SELECT COUNT(*) FROM learning_modules m WHERE m.path_id = lp.id) AS module_count,
              (SELECT COUNT(*) FROM learning_modules m JOIN learning_progress pr ON pr.module_id = m.id WHERE m.path_id = lp.id) AS completed_count
       FROM learning_paths lp ORDER BY lp.sort_order`
    );
  }

  async function path(id) {
    const p = await db.get('SELECT * FROM learning_paths WHERE id = ?', [id]);
    if (!p) return null;
    p.modules = await db.all(
      `SELECT m.*, e.name, e.type, e.summary, e.continuity_id, e.accent, pr.runtime_min, pr.release_date, pr.kind AS prod_kind, lp.completed_at
       FROM learning_modules m JOIN entities e ON e.id = m.entity_id LEFT JOIN productions pr ON pr.entity_id = m.entity_id LEFT JOIN learning_progress lp ON lp.module_id = m.id
       WHERE m.path_id = ? ORDER BY m.seq`,
      [id]
    );
    const sum = (filter) => p.modules.filter(filter).reduce((a, m) => a + (m.runtime_min ?? 0), 0);
    p.runtime = {
      essential_min: sum((m) => m.priority === 'essential'),
      all_min: sum(() => true),
      unrecorded: p.modules.filter((m) => (m.type === 'movie' || m.type === 'series') && !m.runtime_min).length,
    };
    return p;
  }

  async function compare(ids) {
    return Promise.all(ids.map((i) => get(i)));
  }

  async function random(type) {
    const rows = await db.all(`SELECT id, type FROM entities WHERE verification_status <> 'pending'${type ? ' AND type = ?' : ''}`, type ? [type] : []);
    return rows[Math.floor(Math.random() * rows.length)] ?? null;
  }

  return { list, get, cards, connectionsFor, chaptersFor, continuities, graph, timeline, home, cameos, stories, doomsday, paths, path, compare, random, nameMap };
}
