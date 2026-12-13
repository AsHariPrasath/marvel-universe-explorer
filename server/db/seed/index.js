// Seed loader: validates every cross-reference, then inserts all content
// inside one transaction. Facts live in ./data — never in React components.
import { continuities } from './data/continuities.js';
import { movies, series } from './data/productions.js';
import { characters } from './data/characters.js';
import { species, locations, organizations, memberships, technologies, powers, magic } from './data/domains.js';
import { objects } from './data/objects.js';
import { events } from './data/events.js';
import { concepts, theories, cameos } from './data/concepts.js';
import { chapters, storyConnections } from './data/stories.js';
import { learningPaths, quizzes, doomsdayCast, sources, researchBacklog, pendingUpdates } from './data/learning.js';
import { connections } from './data/connections.js';
import { CONTENT_TABLES } from '../index.js';

const SEED_DATE = '2026-12-13';
const ON_CONFLICT = ' ON CONFLICT DO NOTHING';

const year = (d) => (d ? Number(d.slice(0, 4)) : null);

export function buildSeed() {
  const ents = new Map(); // id -> entity row
  const detail = []; // [table, row]
  const entSources = new Set();
  const srcRows = new Map();
  const aliasRows = [];
  const edges = new Map();
  const missing = [];
  const later = []; // deferred reference checks: [id, context]

  const ref = (id, ctx) => {
    if (id) later.push([id, ctx]);
    return id ?? null;
  };
  const addSource = (s) => srcRows.set(s.id, s);
  const cite = (entityId, sourceId, claim = '') => entSources.add(JSON.stringify([entityId, sourceId, claim]));
  const addEdge = (from, relation, to, o = {}) => {
    if (!from || !to || from === to) return;
    const key = `${from}|${to}|${relation}`;
    if (edges.has(key)) return;
    later.push([from, `edge ${key}`], [to, `edge ${key}`]);
    edges.set(key, { from, to, relation, label: o.label ?? null, conf: o.conf ?? 'high', src: o.src ?? null, period: o.period ?? null, note: o.note ?? null });
  };
  const addEntity = (type, d, x = {}) => {
    if (ents.has(d.id)) throw new Error(`Duplicate entity id ${d.id}`);
    ents.set(d.id, {
      id: d.id,
      type,
      name: d.name,
      subtitle: x.subtitle ?? d.subtitle ?? null,
      summary: d.summary,
      beginner: d.beginner ?? null,
      deep_dive: d.deep ?? null,
      continuity_id: d.cont ?? null,
      fact_status: d.fact ?? x.fact ?? 'confirmed',
      confidence: d.conf ?? 'high',
      verification_status: d.verify ?? 'editorial',
      spoiler_level: d.spoiler ?? x.spoiler ?? 1,
      doomsday_relevance: d.doom ?? null,
      featured: d.featured ?? 0,
      accent: d.accent ?? d.color ?? null,
    });
    for (const a of d.aliases ?? []) aliasRows.push([d.id, a]);
    for (const s of x.cites ?? []) cite(d.id, s);
  };
  const screen = (prodId) => `screen:${prodId}`;

  // ---------- sources ----------
  for (const s of sources) addSource(s);

  // ---------- continuities -> universe entities ----------
  for (const c of continuities) {
    addEntity('universe', { id: `uni-${c.id}`, name: c.name, cont: c.id, summary: c.description, deep: c.designation_note, aliases: [c.short, ...(c.designation ? [c.designation] : [])] }, { cites: ['src-editorial'], spoiler: 0 });
  }

  // ---------- productions ----------
  const productions = [...movies, ...series];
  for (const p of productions) {
    const isSeries = p.kind.includes('series');
    const type = isSeries ? 'series' : 'movie';
    const kindLabel = { movie: 'Movie', 'animated-movie': 'Animated movie', series: 'Series', 'animated-series': 'Animated series' }[p.kind];
    const fact = p.status === 'released' ? 'confirmed' : 'announced';
    addSource({ id: screen(p.id), title: `${p.name} — on-screen content`, publisher: p.studio ?? null, url: null, category: 'on-screen', official: 1, note: 'Primary canon source: what the production shows.' });
    const cites = [screen(p.id)];
    if (p.marvel) {
      const prefix = isSeries ? 'tv-shows' : 'movies';
      addSource({ id: `marvel:${p.id}`, title: `${p.name} — Marvel.com`, publisher: 'Marvel Entertainment', url: `https://www.marvel.com/${prefix}/${p.marvel}`, category: 'official', official: 1, note: 'Official page (candidate URL; shown only after the link checker confirms it).' });
      cites.push(`marvel:${p.id}`);
    }
    if (p.wiki) {
      addSource({ id: `wiki:${p.id}`, title: `${p.name} — Wikipedia`, publisher: 'Wikipedia', url: `https://en.wikipedia.org/wiki/${p.wiki}`, category: 'reference', official: 0, note: 'Reputable reference article (candidate URL; shown after link check).' });
      cites.push(`wiki:${p.id}`);
    }
    addSource({ id: `tmdb:${p.id}`, title: `Search "${p.name}" on TMDB`, publisher: 'TMDB', url: `https://www.themoviedb.org/search?query=${encodeURIComponent(p.name.replace(/\s*\(\d{4}\)$/, ''))}`, category: 'database', official: 0, note: 'Search link (not a specific record).' });
    cites.push(`tmdb:${p.id}`);
    const yr = year(p.release);
    addEntity(type, { ...p, fact: p.fact ?? fact }, { subtitle: `${kindLabel} · ${yr ?? 'TBA'}`, cites, spoiler: 0 });
    detail.push(['productions', {
      entity_id: p.id, kind: p.kind, release_date: p.release ?? null, end_date: p.end ?? null, release_status: p.status ?? 'released', runtime_min: p.runtime ?? null,
      director: p.director ?? null, studio: p.studio ?? (p.cont === 'mcu' || p.cont === 'mcu-multiverse' || p.cont === 'earth-828' ? 'Marvel Studios' : null), platform: p.platform ?? null,
      phase: p.phase ?? null, saga: p.saga ?? null, story_period: p.period ?? (p.year ? String(p.year) : null), story_year: p.year ?? null, chrono_order: p.chrono ?? null,
      season_count: p.seasons?.length ?? null,
    }]);
    for (const s of p.seasons ?? []) {
      const sid = `${p.id}-s${s.n}`;
      detail.push(['seasons', { id: sid, series_id: p.id, number: s.n, release_date: s.release ?? null, summary: s.summary ?? null }]);
      s.episodes.forEach(([name, rel, summary], i) => {
        const eid = `ep-${p.id.replace(/^ser-/, '')}-s${s.n}e${i + 1}`;
        addEntity('episode', { id: eid, name, cont: p.cont, summary, aliases: [`${p.name} S${s.n}E${i + 1}`] }, { subtitle: `${p.name} · S${s.n} E${i + 1}`, cites: [screen(p.id)], spoiler: 1 });
        detail.push(['episodes', { entity_id: eid, season_id: sid, number: i + 1, release_date: rel, story_period: null }]);
        addEdge(eid, 'part-of', p.id, { label: `Season ${s.n}, episode ${i + 1}` });
      });
    }
  }

  // ---------- characters & appearances ----------
  const appearanceRows = [];
  for (const c of characters) {
    const cites = [...new Set(c.ap.map(([pid]) => screen(pid)))];
    const first = c.ap[0]?.[0];
    const sorted = [...c.ap].sort((a, b) => {
      const pa = productions.find((p) => p.id === a[0]);
      const pb = productions.find((p) => p.id === b[0]);
      return (pa?.release ?? '').localeCompare(pb?.release ?? '');
    });
    addEntity('character', c, { subtitle: c.actor ? `Played by ${c.actor}` : null, cites, fact: c.fact });
    detail.push(['characters', {
      entity_id: c.id, real_name: c.real_name ?? null, actor: c.actor ?? null, species_id: ref(c.species, c.id), birth: c.birth ?? null, birthplace: c.birthplace ?? null,
      origin: c.origin ?? null, first_appearance_id: ref(sorted[0]?.[0] ?? first, c.id), last_appearance_id: ref(sorted.at(-1)?.[0], c.id), status: c.status ?? null,
      status_note: c.status_note ?? null, variant_of_id: ref(c.variant_of, c.id),
    }]);
    if (c.species) addEdge(c.id, 'is-species', c.species);
    if (c.variant_of) addEdge(c.id, 'variant-of', c.variant_of);
    for (const [pid, type, doing, changes] of c.ap) {
      ref(pid, `${c.id} appearance`);
      appearanceRows.push({ id: `ap-${c.id}-${pid}`, character_id: c.id, production_id: pid, actor: c.actor ?? null, appearance_type: type, role_summary: doing, doing, changes: changes ?? null, story_period: null, is_flashback: type === 'flashback' ? 1 : 0, is_variant: type === 'variant' ? 1 : 0, confidence: 'high' });
    }
  }

  // ---------- domain entities ----------
  const editorialCite = ['src-editorial'];
  for (const s of species) {
    addEntity('species', s, { subtitle: s.kind === 'civilization' ? 'Civilization' : s.kind === 'artificial' ? 'Artificial beings' : 'Species', cites: editorialCite });
    detail.push(['species', { entity_id: s.id, kind: s.kind, homeworld_id: ref(s.homeworld, s.id), biology: s.biology ?? null, culture: s.culture ?? null }]);
    if (s.homeworld) addEdge(s.id, 'homeworld', s.homeworld);
  }
  for (const l of locations) {
    addEntity('location', l, { subtitle: l.type[0].toUpperCase() + l.type.slice(1), cites: editorialCite });
    detail.push(['locations', { entity_id: l.id, location_type: l.type, parent_id: ref(l.parent, l.id), status: l.status ?? null }]);
    if (l.parent) addEdge(l.id, 'located-in', l.parent);
  }
  for (const o of organizations) {
    const type = o.kind === 'team' ? 'team' : 'organization';
    addEntity(type, o, { subtitle: type === 'team' ? 'Team' : 'Organization', cites: editorialCite });
    detail.push(['organizations', { entity_id: o.id, kind: o.kind, purpose: o.purpose ?? null, founder_id: ref(o.founder, o.id), base_id: ref(o.base, o.id), status: o.status ?? null }]);
    if (o.founder) addEdge(o.founder, 'founded', o.id);
    if (o.base) addEdge(o.id, 'based-in', o.base);
  }
  const membershipRows = memberships.map(([org, member, role, joined, left, note, conf], i) => {
    ref(org, 'membership');
    ref(member, 'membership');
    ref(joined, 'membership');
    ref(left, 'membership');
    addEdge(member, 'member-of', org, { label: role });
    if (joined) cite(org, screen(joined));
    return { id: `mem-${i + 1}`, org_id: org, member_id: member, role, joined_production_id: joined ?? null, left_production_id: left ?? null, status_note: note ?? null, confidence: conf ?? 'high' };
  });
  for (const t of technologies) {
    addEntity('technology', t, { subtitle: `${t.kind === 'experiment' ? 'Experiment' : 'Technology'} · ${t.category}`, cites: editorialCite });
    detail.push(['technologies', { entity_id: t.id, kind: t.kind, category: t.category, creator_id: ref(t.creator, t.id), purpose: t.purpose ?? null, how_it_works: t.how ?? null, capabilities: t.capabilities ?? null, limitations: t.limitations ?? null, real_vs_fiction: t.real ?? null }]);
    if (t.creator) addEdge(t.creator, 'created', t.id);
  }
  for (const p of powers) {
    addEntity('power', p, { subtitle: `Power · ${p.category}`, cites: editorialCite, spoiler: 0 });
    detail.push(['powers', { entity_id: p.id, category: p.category, acquisition: p.acquisition ?? null, limitations: p.limitations ?? null }]);
  }
  for (const m of magic) {
    addEntity('magic', m, { subtitle: m.kind === 'discipline' ? 'Magical discipline' : 'Spell / technique', cites: editorialCite });
    detail.push(['spells', { entity_id: m.id, kind: m.kind, purpose: m.purpose ?? null, limitations: m.limitations ?? null }]);
  }

  // ---------- objects & ownership ----------
  const ownershipRows = [];
  for (const o of objects) {
    const cites = [...new Set(o.own.map((r) => screen(r[2])))];
    addEntity('object', o, { subtitle: o.category, cites: cites.length ? cites : editorialCite });
    detail.push(['objects', { entity_id: o.id, category: o.category, origin: o.origin ?? null, creator_id: ref(o.creator, o.id), material: o.material ?? null, function: o.function ?? null, limitations: o.limitations ?? null, status: o.status ?? null, contains_id: ref(o.contains, o.id), form: o.form ?? null, color: o.color ?? null }]);
    if (o.creator) addEdge(o.creator, 'created', o.id);
    if (o.contains) addEdge(o.id, 'contains', o.contains);
    o.own.forEach(([holder, label, prod, loc, period, how, branch, conf], i) => {
      ref(holder, `${o.id} ownership`);
      ref(prod, `${o.id} ownership`);
      ref(loc, `${o.id} ownership`);
      ownershipRows.push({ id: `own-${o.id}-${i + 1}`, object_id: o.id, seq: i + 1, holder_id: holder ?? null, holder_label: label ?? null, production_id: prod ?? null, location_id: loc ?? null, story_period: period ?? null, how, timeline_branch: branch ?? null, confidence: conf ?? 'high' });
      if (holder) addEdge(holder, 'held', o.id, { label: branch ? `${period} (${branch})` : period, period, conf: conf ?? 'high' });
    });
  }

  // ---------- events ----------
  const phaseRows = [];
  const timelineRows = [];
  for (const e of events) {
    addEntity('event', e, { subtitle: `${e.type}${e.date ? ` · ${e.date}` : ''}`, cites: [screen(e.prod)], spoiler: 2 });
    detail.push(['events', { entity_id: e.id, event_type: e.type, story_date: e.date ?? null, story_year: e.year ?? null, location_id: ref(e.loc, e.id), production_id: ref(e.prod, e.id), cause: e.cause ?? null, outcome: e.outcome ?? null }]);
    for (const p of e.parts ?? []) addEdge(p, 'participated-in', e.id);
    for (const r of e.related ?? []) addEdge(e.id, 'involves', r);
    if (e.loc) addEdge(e.id, 'located-at', e.loc);
    addEdge(e.id, 'appears-in', e.prod);
    (e.phases ?? []).forEach(([title, description], i) => phaseRows.push({ id: `ph-${e.id}-${i + 1}`, event_id: e.id, seq: i + 1, title, description }));
    if (e.tl) {
      const [cont, branch, yr, label, sort, certainty] = e.tl;
      timelineRows.push({ id: `tl-${e.id}`, entity_id: e.id, continuity_id: cont, branch, year: yr, date_label: label, sort_key: sort, certainty, note: null });
    }
  }
  // Production placement on in-universe timelines
  for (const p of productions) {
    if (p.year == null || p.status !== 'released') continue;
    const approx = p.cont === 'mcu' && p.year >= 2024;
    timelineRows.push({ id: `tl-${p.id}`, entity_id: p.id, continuity_id: p.cont, branch: 'main', year: p.year, date_label: p.period ?? String(p.year), sort_key: p.year + (p.chrono ?? 0) / 1000, certainty: approx ? 'approximate' : 'established', note: approx ? 'Post-Endgame placement is approximate.' : null });
  }
  // Endgame branch points
  timelineRows.push(
    { id: 'tl-branch-2012', entity_id: 'evt-time-heist', continuity_id: 'mcu', branch: 'Time heist 2012 (Loki escapes)', year: 2012, date_label: '2012 branch created by the heist', sort_key: 2012.41, certainty: 'established', note: 'The Ancient One explains branching; Loki series follows this branch.' },
    { id: 'tl-branch-2014', entity_id: 'evt-time-heist', continuity_id: 'mcu', branch: 'Time heist 2014 (Thanos leaves)', year: 2014, date_label: '2014 branch: Thanos, Gamora and Nebula leave for 2023', sort_key: 2014.61, certainty: 'established', note: null },
  );

  // ---------- concepts & theories ----------
  for (const k of concepts) {
    addEntity('concept', k, { subtitle: 'Concept', cites: editorialCite, spoiler: 0 });
    detail.push(['concepts', { entity_id: k.id, analogy: k.analogy ?? null, marvel_rule: k.rule ?? null, real_science: k.real ?? null, misunderstandings: JSON.stringify(k.misunderstandings ?? []) }]);
    for (const r of k.related ?? []) addEdge(k.id, 'related-to', r);
  }
  const evidenceRows = [];
  for (const t of theories) {
    const fact = { confirmed: 'confirmed', supported: 'interpretation', 'fan-theory': 'theory', speculation: 'theory', rumour: 'rumour', debunked: 'theory', unresolved: 'unresolved' }[t.label];
    addEntity('theory', { ...t, fact }, { subtitle: `Theory · ${t.label}`, cites: ['src-editorial'], spoiler: 2 });
    detail.push(['theories', { entity_id: t.id, label: t.label, explanation: t.explanation ?? null, last_checked: t.checked ?? SEED_DATE }]);
    for (const r of t.related ?? []) addEdge(t.id, 'about', r);
    (t.for ?? []).forEach((text, i) => evidenceRows.push({ id: `ev-${t.id}-f${i}`, theory_id: t.id, stance: 'for', text, production_id: null }));
    (t.against ?? []).forEach((text, i) => evidenceRows.push({ id: `ev-${t.id}-a${i}`, theory_id: t.id, stance: 'against', text, production_id: null }));
  }

  // ---------- chapters ----------
  const chapterRows = [];
  const chapterEntityRows = [];
  for (const [prod, list] of Object.entries(chapters)) {
    ref(prod, 'chapters');
    list.forEach((c, i) => {
      const id = `ch-${prod}-${i + 1}`;
      chapterRows.push({ id, production_id: prod, seq: i + 1, title: c.t, story_period: c.per ?? null, location_id: ref(c.loc, id), summary: c.sum, bullets: JSON.stringify(c.b ?? []), why: c.why ?? null, previous_context: c.prev ?? null, changes: c.chg ?? null, next_up: c.next ?? null, spoiler_level: c.sp ?? 2, confidence: c.conf ?? 'high' });
      for (const e of new Set(c.e ?? [])) {
        ref(e, id);
        chapterEntityRows.push({ chapter_id: id, entity_id: e, role: 'involved' });
      }
      if (c.loc) chapterEntityRows.push({ chapter_id: id, entity_id: c.loc, role: 'location' });
    });
  }
  const storyRows = storyConnections.map(([from, to, kind, priority, note], i) => {
    ref(from, 'story connection');
    ref(to, 'story connection');
    return { id: `sc-${i + 1}`, from_id: from, to_id: to, kind, priority, note, confidence: 'high' };
  });

  // ---------- cameos ----------
  const cameoRows = cameos.map(([id, prod, kind, title, ch, desc, sig, setup, res, interp]) => {
    ref(prod, id);
    ref(ch, id);
    ref(setup, id);
    if (setup) addEdge(prod, 'sets-up', setup, { label: title, conf: interp === 'confirmed' ? 'high' : 'medium' });
    return { id, production_id: prod, kind, title, character_id: ch ?? null, description: desc, significance: sig, setup_for_id: setup ?? null, resolution: res, interpretation: interp, spoiler_level: 2 };
  });

  // ---------- manual connections ----------
  for (const [from, relation, to, label, conf, prod] of connections) addEdge(from, relation, to, { label, conf, src: prod ? screen(prod) : null });

  // ---------- learning ----------
  const pathRows = [];
  const moduleRows = [];
  const releasedBy = (filter) =>
    productions.filter((p) => p.status === 'released' && filter(p)).sort((a, b) => a.release.localeCompare(b.release));
  for (const p of learningPaths) {
    pathRows.push({ id: p.id, title: p.title, tier: p.tier, description: p.description, why: p.why ?? null, sort_order: p.order });
    let mods = p.modules;
    if (p.auto === 'mcu-release') mods = releasedBy((x) => x.cont === 'mcu' && x.kind === 'movie').map((x) => [x.id, x.featured ? 'essential' : 'recommended', x.summary]);
    if (p.auto === 'mcu-chrono')
      mods = productions.filter((x) => x.cont === 'mcu' && x.chrono != null).sort((a, b) => a.chrono - b.chrono).map((x) => [x.id, x.featured ? 'essential' : 'recommended', x.period ?? x.summary]);
    if (p.auto === 'all-release') mods = releasedBy(() => true).map((x) => [x.id, x.featured ? 'essential' : 'optional', `${continuities.find((c) => c.id === x.cont)?.short} · ${x.summary}`]);
    mods.forEach(([eid, priority, why], i) => {
      ref(eid, p.id);
      moduleRows.push({ id: `${p.id}-m${i + 1}`, path_id: p.id, seq: i + 1, entity_id: eid, priority, why });
    });
  }
  const quizRows = quizzes.map(([id, topic, question, options, answer, explanation, eid]) => ({ id, topic, question, options: JSON.stringify(options), answer_index: answer, explanation, entity_id: ref(eid, id) }));
  const castRows = doomsdayCast.map(([actor, name, cid, status, on, src, note], i) => {
    ref(cid, 'doomsday cast');
    if (status === 'official' && cid) addEdge(cid, 'announced-for', 'mov-doomsday', { label: `${actor} (official announcement)`, src });
    return { id: `dc-${i + 1}`, actor, character_name: name, character_id: cid ?? null, status, announced_on: on, source_id: src, note };
  });
  cite('mov-doomsday', 'src-doomsday-livestream', 'Cast');
  cite('mov-doomsday', 'src-sdcc-2024', 'Doom casting & directors');
  cite('char-doom-mcu', 'src-sdcc-2024', 'Casting');
  cite('char-he-who-remains', 'src-majors-statement', 'Production context');
  cite('thr-kang-threads', 'src-majors-statement', 'Production context');

  // ---------- validate references ----------
  for (const [id, ctx] of later) if (!ents.has(id)) missing.push(`${id} (referenced by ${ctx})`);
  for (const k of entSources) {
    const [, s] = JSON.parse(k);
    if (!srcRows.has(s)) missing.push(`source ${s}`);
  }
  for (const r of castRows) if (r.source_id && !srcRows.has(r.source_id)) missing.push(`source ${r.source_id}`);
  if (missing.length) throw new Error(`Seed has ${missing.length} broken reference(s):\n  - ${[...new Set(missing)].join('\n  - ')}`);

  // Edge continuity: inherit from the "from" entity; flag cross-continuity
  const edgeRows = [...edges.values()].map((e, i) => {
    const a = ents.get(e.from);
    const b = ents.get(e.to);
    const cont = a.continuity_id ?? b.continuity_id ?? null;
    return { id: `cx-${i + 1}`, from_id: e.from, to_id: e.to, relation: e.relation, label: e.label, continuity_id: cont, story_period: e.period, source_id: e.src, confidence: e.conf, note: e.note };
  });

  const contRows = continuities.map((c, i) => ({ id: c.id, name: c.name, short_name: c.short, kind: c.kind, description: c.description, designation: c.designation ?? null, designation_note: c.designation_note ?? null, color: c.color, sort_order: i }));
  const contEntityRows = [...ents.values()].filter((e) => e.continuity_id).map((e) => ({ continuity_id: e.continuity_id, entity_id: e.id }));

  return {
    contRows,
    srcRows: [...srcRows.values()].map((s) => ({ id: s.id, title: s.title, publisher: s.publisher ?? null, url: s.url ?? null, category: s.category, is_official: s.official ? 1 : 0, note: s.note ?? null, link_status: s.url ? 'unchecked' : 'no-url' })),
    entityRows: [...ents.values()],
    contEntityRows,
    aliasRows: aliasRows.map(([entity_id, alias]) => ({ entity_id, alias })),
    entSourceRows: [...entSources].map((k) => {
      const [entity_id, source_id, claim] = JSON.parse(k);
      return { entity_id, source_id, claim };
    }),
    detail,
    appearanceRows,
    membershipRows,
    ownershipRows,
    phaseRows,
    timelineRows,
    evidenceRows,
    chapterRows,
    chapterEntityRows,
    storyRows,
    cameoRows,
    edgeRows,
    pathRows,
    moduleRows,
    quizRows,
    castRows,
    backlogRows: researchBacklog.map(([area, title, priority], i) => ({ id: `rb-${i + 1}`, area, title, priority, entity_id: null })),
    pendingRows: pendingUpdates.map((p) => ({ id: p.id, kind: p.kind, title: p.title, detail: p.detail, payload: null, source_id: p.source, status: 'pending' })),
    verificationRows: [...ents.values()].map((e) => ({ id: `cv-${e.id}`, entity_id: e.id, status: e.verification_status, note: 'Initial editorial seed compiled from on-screen content; external links pending automated check.', verified_by: 'seed' })),
  };
}

async function insertMany(db, table, rows) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})${ON_CONFLICT}`;
  for (const r of rows) await db.run(sql, cols.map((c) => r[c]));
}

// User tables that reference content, with the column that must still resolve after a reseed.
const USER_REFS = {
  user_favorites: 'entity_id',
  user_notes: 'entity_id',
  watch_progress: 'entity_id',
  recently_viewed: 'entity_id',
  revision_flags: 'entity_id',
  learning_progress: 'module_id',
  quiz_attempts: 'quiz_id',
};

export async function seed(db, { keepUserData = true } = {}) {
  const s = buildSeed();
  await db.transaction(async (tx) => {
    // Snapshot user data (deleting content would cascade into it), restore afterwards.
    const snapshot = {};
    for (const t of Object.keys(USER_REFS)) snapshot[t] = keepUserData ? await tx.all(`SELECT * FROM ${t}`) : [];
    // Images added at runtime (TMDB sync or Admin) are kept too, with any sources they cite.
    const media = keepUserData ? await tx.all('SELECT * FROM media_assets') : [];
    const seededSources = new Set(s.srcRows.map((r) => r.id));
    const mediaSourceIds = [...new Set(media.map((m) => m.source_id).filter((id) => id && !seededSources.has(id)))];
    const mediaSources = mediaSourceIds.length ? await tx.all(`SELECT * FROM sources WHERE id IN (${mediaSourceIds.map(() => '?').join(',')})`, mediaSourceIds) : [];
    for (const t of Object.keys(USER_REFS)) await tx.run(`DELETE FROM ${t}`);
    for (const t of CONTENT_TABLES) await tx.run(`DELETE FROM ${t}`);
    await insertMany(tx, 'continuities', s.contRows);
    await insertMany(tx, 'sources', s.srcRows);
    await insertMany(tx, 'entities', s.entityRows);
    await insertMany(tx, 'continuity_entities', s.contEntityRows);
    await insertMany(tx, 'aliases', s.aliasRows);
    await insertMany(tx, 'entity_sources', s.entSourceRows);
    const byTable = new Map();
    for (const [t, r] of s.detail) (byTable.get(t) ?? byTable.set(t, []).get(t)).push(r);
    for (const t of ['productions', 'seasons', 'episodes', 'species', 'locations', 'characters', 'organizations', 'technologies', 'powers', 'spells', 'objects', 'events', 'concepts', 'theories'])
      await insertMany(tx, t, byTable.get(t) ?? []);
    await insertMany(tx, 'appearances', s.appearanceRows);
    await insertMany(tx, 'memberships', s.membershipRows);
    await insertMany(tx, 'ownership_history', s.ownershipRows);
    await insertMany(tx, 'event_phases', s.phaseRows);
    await insertMany(tx, 'timeline_entries', s.timelineRows);
    await insertMany(tx, 'theory_evidence', s.evidenceRows);
    await insertMany(tx, 'story_chapters', s.chapterRows);
    await insertMany(tx, 'chapter_entities', s.chapterEntityRows);
    await insertMany(tx, 'story_connections', s.storyRows);
    await insertMany(tx, 'cameos', s.cameoRows);
    await insertMany(tx, 'connections', s.edgeRows);
    await insertMany(tx, 'learning_paths', s.pathRows);
    await insertMany(tx, 'learning_modules', s.moduleRows);
    await insertMany(tx, 'quizzes', s.quizRows);
    await insertMany(tx, 'doomsday_cast', s.castRows);
    await insertMany(tx, 'research_backlog', s.backlogRows);
    await insertMany(tx, 'pending_updates', s.pendingRows);
    await insertMany(tx, 'content_verification', s.verificationRows);
    const valid = {
      entity_id: new Set(s.entityRows.map((e) => e.id)),
      module_id: new Set(s.moduleRows.map((m) => m.id)),
      quiz_id: new Set(s.quizRows.map((q) => q.id)),
    };
    for (const [t, col] of Object.entries(USER_REFS)) await insertMany(tx, t, snapshot[t].filter((r) => valid[col].has(r[col])));
    await insertMany(tx, 'sources', mediaSources);
    const okSource = new Set([...seededSources, ...mediaSources.map((r) => r.id)]);
    await insertMany(tx, 'media_assets', media.filter((m) => valid.entity_id.has(m.entity_id) && (!m.source_id || okSource.has(m.source_id))));
  });
  return { entities: s.entityRows.length, connections: s.edgeRows.length, chapters: s.chapterRows.length };
}
