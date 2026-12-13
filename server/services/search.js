// Global search + question answering over the knowledge graph.
// Deterministic: every "fact" returned is read from the database with links.

const STOP = new Set(
  'a an the is are was were be been of in on at to for from by with and or what who whom whose which where when why how did does do this that these those it its into about before after should i me my you your there their than then know need any all also vs versus difference between'.split(
    ' '
  )
);

const INTENTS = [
  { key: 'parents', re: /\b(father|mother|parent|parents|dad|mom|mum)\b/, rel: 'parent-of', dir: 'in', label: 'Parents' },
  { key: 'children', re: /\b(son|daughter|child|children|kids?)\b/, rel: 'parent-of', dir: 'out', label: 'Children' },
  { key: 'siblings', re: /\b(brother|sister|sibling|siblings|twin)\b/, rel: 'sibling-of', dir: 'both', label: 'Siblings' },
  { key: 'partners', re: /\b(wife|husband|partner|married|girlfriend|boyfriend|love)\b/, rel: 'partner-of', dir: 'both', label: 'Partners' },
  { key: 'creator', re: /\b(created|creator|made|built|invented|forged|founded|founder)\b/, rel: ['created', 'founded'], dir: 'in', label: 'Created / founded by' },
  { key: 'holders', re: /\b(held|hold|holder|holders|owned|owner|possess|possession|had)\b/, special: 'ownership', label: 'Possession history' },
  { key: 'first', re: /\bfirst\b.*\b(appear|appearance|appeared|introduced|show)|\b(introduced)\b/, special: 'first', label: 'First appearance' },
  { key: 'appearances', re: /\b(which|what)\b.*\b(movies?|films?|series|shows?)\b|\bappears? in\b|\bfeature/, special: 'appearances', label: 'Appearances' },
  { key: 'membership', re: /\b(member|members|team|teams|organization|organisation|belong|belonged|join|joined)\b/, special: 'membership', label: 'Teams & organizations' },
  { key: 'powers', re: /\b(power|powers|ability|abilities|can .* do)\b/, rel: 'has-power', dir: 'out', label: 'Powers' },
  { key: 'enemies', re: /\b(enemy|enemies|villain|fought|fight)\b/, rel: 'enemy-of', dir: 'both', label: 'Enemies' },
  { key: 'before', re: /\b(before|prerequisite|need to (watch|know)|understand)\b/, special: 'before', label: 'What to know before' },
  { key: 'origin', re: /\b(where .* (come|came) from|origin)\b/, special: 'origin', label: 'Origin' },
  { key: 'status', re: /\b(confirmed|theory|rumou?r|true|real)\b/, special: 'status', label: 'Confirmed or theory?' },
];

export function tokenize(q) {
  return q
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s\-.]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export function makeSearch(db, repo) {
  async function rank(q, { types, limit = 30 } = {}) {
    const phrase = q.trim().toLowerCase();
    const tokens = tokenize(q);
    if (!phrase) return [];
    const scores = new Map();
    const reasons = new Map();
    const bump = (id, n, why) => {
      scores.set(id, (scores.get(id) ?? 0) + n);
      if (why && !reasons.has(id)) reasons.set(id, why);
    };
    const nameRows = await db.all('SELECT id, lower(name) AS n, lower(summary) AS s FROM entities');
    const aliasRows = await db.all('SELECT entity_id AS id, lower(alias) AS a FROM aliases');
    const grams = new Set();
    for (let size = Math.min(4, tokens.length); size >= 1; size--)
      for (let i = 0; i + size <= tokens.length; i++) grams.add(tokens.slice(i, i + size).join(' '));
    for (const r of nameRows) {
      const n = r.n;
      if (n === phrase) bump(r.id, 120, 'Exact name');
      else if (n.startsWith(phrase)) bump(r.id, 80, 'Name starts with query');
      else if (phrase.length > 2 && n.includes(phrase)) bump(r.id, 60, 'Name contains query');
      for (const g of grams) {
        const words = g.split(' ').length;
        if (n === g) bump(r.id, 40 * words, 'Name matched in question');
        else if (g.length > 2 && new RegExp(`\\b${g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(n)) bump(r.id, 14 * words, 'Name match');
      }
      for (const t of tokens) if (t.length > 3 && r.s.includes(t)) bump(r.id, 2);
    }
    for (const r of aliasRows) {
      if (r.a === phrase) bump(r.id, 100, `Alias "${r.a}"`);
      else if (phrase.length > 2 && r.a.includes(phrase)) bump(r.id, 45, `Alias "${r.a}"`);
      for (const g of grams) if (r.a === g) bump(r.id, 35 * g.split(' ').length, `Alias "${r.a}"`);
    }
    const ids = [...scores.entries()].filter(([, s]) => s >= 4).sort((a, b) => b[1] - a[1]).slice(0, 200).map(([id]) => id);
    if (!ids.length) return [];
    const cards = await repo.cards(`e.id IN (${ids.map(() => '?').join(',')})`, ids, 'e.name', 200);
    return cards
      .filter((c) => !types?.length || types.includes(c.type))
      .map((c) => ({ ...c, score: scores.get(c.id), reason: reasons.get(c.id) ?? 'Mentioned in summary' }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  async function edgesFor(id, rel, dir) {
    const rels = Array.isArray(rel) ? rel : [rel];
    const conns = await repo.connectionsFor(id);
    return conns.filter((c) => rels.includes(c.relation) && (dir === 'both' || c.direction === dir));
  }

  async function answer(q, results) {
    const lower = q.toLowerCase();
    const top = results[0];
    if (!top) return null;
    const facts = [];
    const intents = INTENTS.filter((i) => i.re.test(lower));
    const link = (id, name, type) => ({ id, name, type });
    for (const intent of intents) {
      if (intent.rel) {
        const es = await edgesFor(top.id, intent.rel, intent.dir);
        for (const e of es) facts.push({ intent: intent.label, text: `${e.label ? `${e.label}: ` : ''}${e.other.name}`, links: [link(e.other.id, e.other.name, e.other.type)], confidence: e.confidence });
        if (!es.length) facts.push({ intent: intent.label, text: `No ${intent.label.toLowerCase()} recorded for ${top.name} in this knowledge base (either not established on screen or not yet researched).`, links: [] });
      }
      if (intent.special === 'ownership') {
        const rows = await db.all(
          `SELECT h.*, o.name AS object_name, hd.name AS holder_name, hd.type AS holder_type, p.name AS production_name FROM ownership_history h
           JOIN entities o ON o.id = h.object_id LEFT JOIN entities hd ON hd.id = h.holder_id LEFT JOIN entities p ON p.id = h.production_id
           WHERE h.object_id = ? OR h.holder_id = ? ORDER BY h.object_id, h.seq`,
          [top.id, top.id]
        );
        for (const r of rows)
          facts.push({
            intent: intent.label,
            text: `${r.holder_name ?? r.holder_label}${r.holder_name && r.holder_label ? ` (${r.holder_label})` : ''} — ${r.object_name}, ${r.story_period ?? ''}${r.timeline_branch ? ` [${r.timeline_branch}]` : ''}: ${r.how}`,
            links: [r.holder_id && link(r.holder_id, r.holder_name, r.holder_type), r.production_id && link(r.production_id, r.production_name, 'movie')].filter(Boolean),
            confidence: r.confidence,
          });
        const contained = await db.get('SELECT contains_id FROM objects WHERE entity_id = ?', [top.id]);
        if (contained?.contains_id) facts.push({ intent: intent.label, text: `${top.name} is a container. See what it holds for more history.`, links: [link(contained.contains_id, 'Contained Stone/item', 'object')] });
      }
      if (intent.special === 'first') {
        const c = await db.get('SELECT first_appearance_id FROM characters WHERE entity_id = ?', [top.id]);
        if (c?.first_appearance_id) {
          const p = (await repo.nameMap([c.first_appearance_id]))[c.first_appearance_id];
          facts.push({ intent: intent.label, text: `First screen appearance recorded: ${p.name}`, links: [link(p.id, p.name, p.type)] });
        }
        const h = await db.get(
          `SELECT h.production_id, e.name FROM ownership_history h JOIN entities e ON e.id = h.production_id JOIN productions p ON p.entity_id = h.production_id WHERE h.object_id = ? ORDER BY p.release_date LIMIT 1`,
          [top.id]
        );
        if (h) facts.push({ intent: intent.label, text: `Earliest released production in its possession history: ${h.name}`, links: [link(h.production_id, h.name, 'movie')] });
      }
      if (intent.special === 'appearances') {
        const rows = await db.all(
          `SELECT a.production_id, e.name, e.type, p.release_date, a.appearance_type FROM appearances a JOIN entities e ON e.id = a.production_id JOIN productions p ON p.entity_id = a.production_id WHERE a.character_id = ? ORDER BY p.release_date`,
          [top.id]
        );
        for (const r of rows) facts.push({ intent: intent.label, text: `${r.name} (${r.release_date?.slice(0, 4)}) — ${r.appearance_type}`, links: [link(r.production_id, r.name, r.type)] });
      }
      if (intent.special === 'membership') {
        const rows = await db.all('SELECT m.org_id, m.role, e.name, e.type FROM memberships m JOIN entities e ON e.id = m.org_id WHERE m.member_id = ?', [top.id]);
        for (const r of rows) facts.push({ intent: intent.label, text: `${r.name} — ${r.role}`, links: [link(r.org_id, r.name, r.type)] });
        const mem = await db.all('SELECT m.member_id, m.role, e.name FROM memberships m JOIN entities e ON e.id = m.member_id WHERE m.org_id = ?', [top.id]);
        for (const r of mem) facts.push({ intent: 'Members', text: `${r.name} — ${r.role}`, links: [link(r.member_id, r.name, 'character')] });
      }
      if (intent.special === 'before') {
        const rows = await db.all(
          `SELECT sc.priority, sc.note, e.id, e.name, e.type FROM story_connections sc JOIN entities e ON e.id = sc.from_id WHERE sc.to_id = ? ORDER BY CASE sc.priority WHEN 'essential' THEN 0 WHEN 'recommended' THEN 1 ELSE 2 END`,
          [top.id]
        );
        for (const r of rows) facts.push({ intent: intent.label, text: `${r.priority}: ${r.name} — ${r.note}`, links: [link(r.id, r.name, r.type)] });
      }
      if (intent.special === 'origin') {
        const o = await db.get('SELECT origin FROM objects WHERE entity_id = ? UNION ALL SELECT origin FROM characters WHERE entity_id = ?', [top.id, top.id]);
        if (o?.origin) facts.push({ intent: intent.label, text: o.origin, links: [] });
      }
      if (intent.special === 'status') facts.push({ intent: intent.label, text: `Fact status: ${top.fact_status}; verification: ${top.verification_status}; confidence: ${top.confidence}.`, links: [] });
    }
    return { entity: { id: top.id, name: top.name, type: top.type, summary: top.summary, fact_status: top.fact_status }, intents: intents.map((i) => i.label), facts };
  }

  async function search(q, opts = {}) {
    const results = await rank(q, opts);
    const ans = opts.answer === false ? null : await answer(q, results);
    return { query: q, results, answer: ans };
  }

  return { search, rank, answer };
}
