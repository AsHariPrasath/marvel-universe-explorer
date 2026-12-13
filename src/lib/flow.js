// Watch flow chart logic (pure functions, no React), shared by the chart and
// list views and covered by tests/flow.test.js.
//
// Three kinds of "before / after":
//   story   - curated links: "watch X before Y" or "X continues in Y" (with priority and a note)
//   release - the previous / next title released in the same universe
//   chrono  - the previous / next title in in-universe story order (where known)

export const PRIORITY_RANK = { essential: 0, recommended: 1, optional: 2 };
export const PRIORITY_LEVELS = [
  { value: 'essential', label: 'Essential' },
  { value: 'recommended', label: '+ Recommended' },
  { value: 'all', label: 'All' },
];

export const DEFAULT_FILTERS = {
  universes: [], // empty = all
  type: 'all', // all | movie | series
  story: true,
  release: true,
  chrono: false,
  priority: 'all',
  from: null, // year
  to: null,
  phase: '',
  connectedOnly: false,
};

export const yearOf = (t) => (t.release_date ? Number(t.release_date.slice(0, 4)) : null);

const priorityAllowed = (p, level) => level === 'all' || (PRIORITY_RANK[p] ?? 2) <= PRIORITY_RANK[level];

/** Chains a sorted list into consecutive edges. */
function chain(list, kind) {
  const out = [];
  for (let i = 1; i < list.length; i++) out.push({ id: `${kind}:${list[i - 1].id}>${list[i].id}`, source: list[i - 1].id, target: list[i].id, kind });
  return out;
}

const byRelease = (a, b) => (a.release_date ?? '9999').localeCompare(b.release_date ?? '9999') || a.name.localeCompare(b.name);

/**
 * Applies the filters and builds the edges.
 * @returns {{ titles, edges, storyEdges, byId }}
 */
export function buildFlow(data, f = DEFAULT_FILTERS) {
  if (!data) return { titles: [], edges: [], storyEdges: [], byId: new Map() };
  let titles = data.titles.filter((t) => {
    if (f.universes?.length && !f.universes.includes(t.continuity_id)) return false;
    if (f.type !== 'all' && t.type !== f.type) return false;
    const y = yearOf(t);
    if (f.from && (y == null || y < f.from)) return false;
    if (f.to && (y == null || y > f.to)) return false;
    if (f.phase && t.phase !== f.phase) return false;
    return true;
  });
  const ids = new Set(titles.map((t) => t.id));

  const storyEdges = data.links
    .filter((l) => ids.has(l.from_id) && ids.has(l.to_id) && priorityAllowed(l.priority, f.priority))
    .map((l) => ({ id: `story:${l.id}`, source: l.from_id, target: l.to_id, kind: 'story', priority: l.priority, note: l.note, linkKind: l.kind }));

  const releaseEdges = [];
  const chronoEdges = [];
  const groups = new Map();
  for (const t of titles) (groups.get(t.continuity_id) ?? groups.set(t.continuity_id, []).get(t.continuity_id)).push(t);
  for (const list of groups.values()) {
    releaseEdges.push(...chain([...list].sort(byRelease), 'release'));
    chronoEdges.push(...chain(list.filter((t) => t.chrono_order != null).sort((a, b) => a.chrono_order - b.chrono_order), 'chrono'));
  }

  const edges = [...(f.story ? storyEdges : []), ...(f.release ? releaseEdges : []), ...(f.chrono ? chronoEdges : [])];

  if (f.connectedOnly) {
    const touched = new Set(storyEdges.flatMap((e) => [e.source, e.target]));
    titles = titles.filter((t) => touched.has(t.id));
  }
  titles.sort(byRelease);
  const byId = new Map(titles.map((t) => [t.id, t]));
  return {
    titles,
    byId,
    storyEdges: storyEdges.filter((e) => byId.has(e.source) && byId.has(e.target)),
    edges: edges.filter((e) => byId.has(e.source) && byId.has(e.target)),
    releaseEdges,
    chronoEdges,
  };
}

/** Walks story links in one direction and returns [{ id, depth, via }] nearest first. */
function walk(start, storyEdges, dir) {
  const next = new Map();
  for (const e of storyEdges) {
    const [from, to] = dir === 'before' ? [e.target, e.source] : [e.source, e.target];
    (next.get(from) ?? next.set(from, []).get(from)).push({ id: to, edge: e });
  }
  const seen = new Map();
  let frontier = [start];
  for (let depth = 1; frontier.length && depth < 50; depth++) {
    const nf = [];
    for (const id of frontier)
      for (const { id: n, edge } of next.get(id) ?? []) {
        if (n === start || seen.has(n)) continue;
        seen.set(n, { id: n, depth, edge: depth === 1 ? edge : null });
        nf.push(n);
      }
    frontier = nf;
  }
  return [...seen.values()];
}

/**
 * Everything to show for one selected title.
 * before/after: curated story links, direct (depth 1) and further up/down the chain.
 * release/chrono: neighbours in release order and in-universe order.
 */
export function relatives(id, flow) {
  const t = flow.byId.get(id);
  if (!t) return null;
  const sortRel = (a, b) => byRelease(flow.byId.get(a.id), flow.byId.get(b.id));
  const rank = (x) => PRIORITY_RANK[x.edge?.priority] ?? 3;
  const before = walk(id, flow.storyEdges, 'before').sort((a, b) => a.depth - b.depth || rank(a) - rank(b) || sortRel(a, b));
  const after = walk(id, flow.storyEdges, 'after').sort((a, b) => a.depth - b.depth || rank(a) - rank(b) || sortRel(a, b));
  const shown = (x) => (x && flow.byId.has(x) ? x : null);
  const neighbour = (edges) => ({
    prev: shown(edges.find((e) => e.target === id)?.source),
    next: shown(edges.find((e) => e.source === id)?.target),
  });
  const runtime = (list) => list.reduce((s, x) => s + (flow.byId.get(x.id)?.runtime_min ?? 0), 0);
  return {
    title: t,
    before,
    after,
    release: neighbour(flow.releaseEdges),
    chrono: neighbour(flow.chronoEdges),
    beforeRuntime: runtime(before),
    // Ids to keep bright in the chart when this title is selected.
    highlight: new Set([id, ...before.map((x) => x.id), ...after.map((x) => x.id)]),
  };
}

/**
 * Chart layout: one lane (row) per universe, one column per release year.
 * Titles released in the same year and universe stack inside their cell.
 */
export function layoutFlow(titles, continuities, { colW = 210, rowH = 66, laneGap = 46, labelW = 190 } = {}) {
  const years = titles.map(yearOf).filter((y) => y != null);
  const maxYear = Math.max(...years);
  // Only years that have titles get a column, so gaps don't waste space.
  const usedYears = [...new Set(titles.map((t) => yearOf(t) ?? maxYear + 1))].sort((a, b) => a - b);
  const colOf = new Map(usedYears.map((y, i) => [y, i]));
  const order = new Map(continuities.map((c, i) => [c.id, c.sort_order ?? i]));
  const lanes = [...new Set(titles.map((t) => t.continuity_id))].sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
  const cells = new Map();
  for (const t of titles) {
    const key = `${t.continuity_id}|${yearOf(t) ?? maxYear + 1}`;
    (cells.get(key) ?? cells.set(key, []).get(key)).push(t);
  }
  const pos = {};
  const laneBoxes = [];
  let y = 40;
  for (const lane of lanes) {
    let rows = 1;
    for (const [key, list] of cells) {
      if (!key.startsWith(`${lane}|`)) continue;
      rows = Math.max(rows, list.length);
      const col = colOf.get(Number(key.split('|')[1]));
      list.forEach((t, i) => (pos[t.id] = { x: labelW + col * colW, y: y + i * rowH }));
    }
    laneBoxes.push({ id: lane, y, height: rows * rowH - (rowH - 56) });
    y += rows * rowH + laneGap;
  }
  const yearCols = usedYears.map((yr, i) => ({ year: yr > maxYear ? 'TBA' : yr, x: labelW + i * colW }));
  return { pos, lanes: laneBoxes, yearCols, width: labelW + usedYears.length * colW, height: y };
}

export const fmtRuntime = (min) => (min ? (min >= 60 ? `${Math.floor(min / 60)}h ${min % 60 ? `${min % 60}m` : ''}`.trim() : `${min}m`) : '');
