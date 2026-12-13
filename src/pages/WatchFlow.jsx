import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ReactFlow, Background, Controls, Handle, Position, MarkerType } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowLeft, ArrowRight, ExternalLink, RotateCcw, X, Clock, SlidersHorizontal } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Segmented } from '../components/ui.jsx';
import { Thumb } from '../components/EntityCard.jsx';
import { buildFlow, relatives, layoutFlow, yearOf, fmtRuntime, PRIORITY_LEVELS, DEFAULT_FILTERS } from '../lib/flow.js';

const PRIORITY_COLOR = { essential: '#d93a2f', recommended: '#d97706', optional: '#94a3b8' };
const NODE_W = 180;

// ---------- URL state ----------
function readFilters(p) {
  const links = (p.get('links') ?? 'story,release').split(',');
  const num = (k) => (p.get(k) ? Number(p.get(k)) : null);
  return {
    ...DEFAULT_FILTERS,
    universes: (p.get('u') ?? '').split(',').filter(Boolean),
    type: p.get('type') ?? 'all',
    story: links.includes('story'),
    release: links.includes('release'),
    chrono: links.includes('chrono'),
    priority: p.get('pr') ?? 'all',
    from: num('from'),
    to: num('to'),
    phase: p.get('phase') ?? '',
    connectedOnly: p.get('only') === '1',
  };
}

// ---------- chart nodes ----------
const TitleNode = memo(function TitleNode({ data }) {
  const { t, color, state } = data;
  const upcoming = t.release_status !== 'released';
  return (
    <div
      className={`rounded-lg border bg-white px-2.5 py-1.5 shadow-sm transition-opacity cursor-pointer ${state === 'selected' ? 'ring-2 ring-brand border-brand' : 'border-black/[0.12]'} ${upcoming ? 'border-dashed' : ''}`}
      style={{ width: NODE_W, borderLeft: `4px solid ${color}`, opacity: state === 'dim' ? 0.22 : 1, background: state === 'selected' ? '#fff5f4' : state === 'related' ? '#fffdf5' : '#ffffff' }}
      title={t.name}
    >
      <Handle type="target" position={Position.Left} className="!size-1.5 !min-w-0 !border-0 !bg-transparent" />
      <div className="flex items-center gap-2">
        <Thumb src={t.image_is_illustration ? null : t.image_url} alt="" label={t.name} size="w92" className="w-7 h-[42px] !rounded" />
        <div className="min-w-0">
          <div className="text-[12px] font-medium leading-tight line-clamp-2 text-ink-100">{t.name}</div>
          <div className="text-[10px] text-ink-500 mt-0.5">
            {yearOf(t) ?? 'TBA'} · {t.type === 'series' ? 'Series' : 'Film'}
            {upcoming && <span className="text-brand-soft"> · upcoming</span>}
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!size-1.5 !min-w-0 !border-0 !bg-transparent" />
    </div>
  );
});

const LaneNode = memo(function LaneNode({ data }) {
  return (
    <div className="w-[170px] rounded-lg px-2.5 py-1.5 text-[12px] font-semibold border" style={{ color: data.color, borderColor: `${data.color}55`, background: `${data.color}10` }}>
      {data.label}
      <div className="text-[10px] font-normal text-ink-500">{data.count} titles</div>
    </div>
  );
});

const YearNode = memo(function YearNode({ data }) {
  return <div className="text-[11px] font-semibold text-ink-400 w-[180px] text-center border-b border-black/[0.08] pb-1">{data.year}</div>;
});

const NODE_TYPES = { title: TitleNode, lane: LaneNode, year: YearNode };

// ---------- small pieces ----------
function TitleButton({ t, onSelect, children, className = '' }) {
  if (!t) return null;
  return (
    <span className={`inline-flex items-center gap-1 min-w-0 ${className}`}>
      <button className="text-left hover:text-brand-soft underline decoration-black/15 underline-offset-2 truncate" onClick={() => onSelect(t.id, { center: true })}>
        {children ?? t.name}
      </button>
      <span className="text-ink-500 text-xs shrink-0">{yearOf(t) ?? 'TBA'}</span>
    </span>
  );
}

function ChainList({ items, flow, onSelect, empty }) {
  if (!items.length) return <p className="text-sm text-ink-500">{empty}</p>;
  const direct = items.filter((x) => x.depth === 1);
  const further = items.filter((x) => x.depth > 1);
  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {direct.map((x) => (
          <li key={x.id} className="text-sm">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="size-2 rounded-full shrink-0" style={{ background: PRIORITY_COLOR[x.edge?.priority] ?? '#94a3b8' }} title={x.edge?.priority} />
              <Thumb src={flow.byId.get(x.id)?.image_is_illustration ? null : flow.byId.get(x.id)?.image_url} alt="" label={flow.byId.get(x.id)?.name} size="w92" className="w-6 h-9 !rounded" />
              <TitleButton t={flow.byId.get(x.id)} onSelect={onSelect} />
              <span className="text-[10px] uppercase tracking-wide shrink-0" style={{ color: PRIORITY_COLOR[x.edge?.priority] }}>
                {x.edge?.priority}
              </span>
            </div>
            {x.edge?.note && <div className="text-xs text-ink-400 ml-3.5">{x.edge.note}</div>}
          </li>
        ))}
      </ul>
      {further.length > 0 && (
        <div className="text-xs text-ink-400">
          <span className="text-ink-500">Further along the chain: </span>
          {further.map((x, i) => (
            <span key={x.id}>
              {i > 0 && ', '}
              <button className="hover:text-brand-soft underline decoration-black/15 underline-offset-2" onClick={() => onSelect(x.id, { center: true })}>
                {flow.byId.get(x.id)?.name}
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function OrderRow({ label, pair, flow, onSelect }) {
  const prev = flow.byId.get(pair.prev);
  const next = flow.byId.get(pair.next);
  if (!prev && !next) return null;
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-1">{label}</div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="min-w-0">
          {prev ? (
            <span className="flex items-center gap-1 min-w-0">
              <ArrowLeft className="size-3.5 shrink-0 text-ink-500" />
              <TitleButton t={prev} onSelect={onSelect} />
            </span>
          ) : (
            <span className="text-ink-500 text-xs">First</span>
          )}
        </div>
        <div className="min-w-0 text-right">
          {next ? (
            <span className="flex items-center justify-end gap-1 min-w-0">
              <TitleButton t={next} onSelect={onSelect} />
              <ArrowRight className="size-3.5 shrink-0 text-ink-500" />
            </span>
          ) : (
            <span className="text-ink-500 text-xs">Latest</span>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailPanel({ rel, flow, conts, onSelect, onClose }) {
  if (!rel) {
    return (
      <div className="card p-4 text-sm text-ink-400">
        <div className="font-semibold text-ink-100 mb-1">Pick a title</div>
        Click or tap any film or series to see everything to watch before and after it. Its full chain lights up in the chart. Drag to move around; use the
        fit button (bottom left) to see every title at once.
        <ul className="mt-3 space-y-1 text-xs">
          <li className="flex items-center gap-2"><span className="w-6 h-0.5" style={{ background: PRIORITY_COLOR.essential }} /> Essential: watch first</li>
          <li className="flex items-center gap-2"><span className="w-6 h-0.5" style={{ background: PRIORITY_COLOR.recommended }} /> Recommended</li>
          <li className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed" style={{ borderColor: PRIORITY_COLOR.optional }} /> Optional</li>
          <li className="flex items-center gap-2"><span className="w-6 h-px bg-[#b8bfcc]" /> Release order in the same universe</li>
          <li className="flex items-center gap-2"><span className="w-6 border-t-2 border-dotted border-[#2563eb]" /> In-universe story order</li>
        </ul>
      </div>
    );
  }
  const t = rel.title;
  const c = conts.find((x) => x.id === t.continuity_id);
  return (
    <div className="card p-4 space-y-4">
      <div className="flex items-start gap-3">
        <Thumb src={t.image_is_illustration ? null : t.image_url} alt={`Poster: ${t.name}`} label={t.name} className="w-16 h-24" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-wider" style={{ color: c?.color }}>{c?.short_name ?? t.continuity_id}</div>
          <h2 className="font-semibold text-lg leading-tight">{t.name}</h2>
          <div className="text-xs text-ink-400 mt-0.5">
            {yearOf(t) ?? 'TBA'} · {t.type === 'series' ? 'Series' : 'Film'}
            {t.runtime_min ? ` · ${fmtRuntime(t.runtime_min)}` : ''}
            {t.phase ? ` · ${t.phase}` : ''}
            {t.release_status !== 'released' && <span className="text-brand-soft"> · {t.release_status}</span>}
          </div>
        </div>
        <button className="btn !p-1.5" onClick={onClose} aria-label="Clear selection">
          <X className="size-4" />
        </button>
      </div>
      <Link to={`/e/${t.id}`} className="btn w-full justify-center">
        Open full page <ExternalLink className="size-3.5" />
      </Link>

      <section>
        <h3 className="text-sm font-semibold mb-2">Watch before</h3>
        <ChainList items={rel.before} flow={flow} onSelect={onSelect} empty="No curated “watch first” links. Use the release order below." />
        {rel.before.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-ink-500 mt-2">
            <Clock className="size-3.5" /> {rel.before.length} {rel.before.length === 1 ? 'title' : 'titles'} before this
            {rel.beforeRuntime ? ` · about ${fmtRuntime(rel.beforeRuntime)} of films (series not counted)` : ''}
          </div>
        )}
      </section>

      <section>
        <h3 className="text-sm font-semibold mb-2">Watch after</h3>
        <ChainList items={rel.after} flow={flow} onSelect={onSelect} empty="Nothing curated yet. The next release is below." />
      </section>

      <div className="space-y-3 border-t border-black/[0.06] pt-3">
        <OrderRow label="Release order (same universe)" pair={rel.release} flow={flow} onSelect={onSelect} />
        <OrderRow label="Story order (in-universe)" pair={rel.chrono} flow={flow} onSelect={onSelect} />
      </div>
    </div>
  );
}

// ---------- chart ----------
function FlowChart({ flow, conts, layout, selectedId, rel, onSelect, rfRef, onReady }) {
  const nav = useNavigate();

  const nodes = useMemo(() => {
    if (!layout) return [];
    const colorOf = (id) => conts.find((c) => c.id === id)?.color ?? '#94a3b8';
    const out = [];
    for (const lane of layout.lanes) {
      const c = conts.find((x) => x.id === lane.id);
      out.push({ id: `lane:${lane.id}`, type: 'lane', position: { x: 0, y: lane.y }, data: { label: c?.short_name ?? lane.id, color: colorOf(lane.id), count: flow.titles.filter((t) => t.continuity_id === lane.id).length }, selectable: false, draggable: false });
    }
    for (const col of layout.yearCols) out.push({ id: `year:${col.year}`, type: 'year', position: { x: col.x, y: 0 }, data: { year: col.year }, selectable: false, draggable: false });
    for (const t of flow.titles) {
      const state = !rel ? 'normal' : t.id === selectedId ? 'selected' : rel.highlight.has(t.id) || t.id === rel.release.prev || t.id === rel.release.next || t.id === rel.chrono.prev || t.id === rel.chrono.next ? 'related' : 'dim';
      out.push({ id: t.id, type: 'title', position: layout.pos[t.id] ?? { x: 0, y: 0 }, data: { t, color: colorOf(t.continuity_id), state }, draggable: false });
    }
    return out;
  }, [layout, flow, conts, rel, selectedId]);

  const edges = useMemo(
    () =>
      flow.edges.map((e) => {
        const onPath = rel && rel.highlight.has(e.source) && rel.highlight.has(e.target) && e.kind === 'story';
        const touches = rel && (e.source === selectedId || e.target === selectedId);
        const dim = rel && !onPath && !touches;
        if (e.kind === 'story') {
          const color = PRIORITY_COLOR[e.priority] ?? '#94a3b8';
          return {
            id: e.id,
            source: e.source,
            target: e.target,
            zIndex: onPath ? 10 : 1,
            markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
            style: { stroke: color, strokeWidth: e.priority === 'essential' ? 2.2 : 1.6, strokeDasharray: e.priority === 'optional' ? '5 4' : undefined, opacity: dim ? 0.08 : 1 },
          };
        }
        const chrono = e.kind === 'chrono';
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          style: { stroke: chrono ? '#2563eb' : '#b8bfcc', strokeWidth: touches ? 1.8 : 1, strokeDasharray: chrono ? '2 4' : undefined, opacity: dim ? 0.06 : touches ? 1 : 0.7 },
        };
      }),
    [flow, rel, selectedId]
  );

  if (!layout) return <div className="card p-6 text-sm text-ink-400">No titles match these filters.</div>;
  return (
    <div className="watch-flow card h-[70vh] min-h-[460px] relative overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onInit={(inst) => {
          rfRef.current = inst;
          onReady?.();
        }}
        onNodeClick={(_, n) => n.type === 'title' && onSelect(n.id === selectedId ? null : n.id)}
        onNodeDoubleClick={(_, n) => n.type === 'title' && nav(`/e/${n.id}`)}
        onPaneClick={() => onSelect(null)}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        minZoom={0.1}
        maxZoom={2}
        colorMode="light"
      >
        <Background color="#d5d9e3" gap={24} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

// ---------- list (phones) ----------
function FlowList({ flow, conts, selectedId, rel, onSelect }) {
  const groups = useMemo(() => {
    const order = new Map(conts.map((c, i) => [c.id, c.sort_order ?? i]));
    const m = new Map();
    for (const t of flow.titles) (m.get(t.continuity_id) ?? m.set(t.continuity_id, []).get(t.continuity_id)).push(t);
    return [...m.entries()].sort((a, b) => (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99));
  }, [flow, conts]);
  const direct = useMemo(() => {
    const before = new Map();
    const after = new Map();
    for (const e of flow.storyEdges) {
      (before.get(e.target) ?? before.set(e.target, []).get(e.target)).push(e);
      (after.get(e.source) ?? after.set(e.source, []).get(e.source)).push(e);
    }
    return { before, after };
  }, [flow]);

  if (!flow.titles.length) return <div className="card p-6 text-sm text-ink-400">No titles match these filters.</div>;
  const chips = (list, key) =>
    list.slice(0, 4).map((e) => {
      const other = flow.byId.get(e[key]);
      return (
        <button key={e.id} onClick={(ev) => (ev.stopPropagation(), onSelect(other.id, { center: true }))} className="chip !whitespace-normal text-left max-w-full" style={{ borderColor: `${PRIORITY_COLOR[e.priority]}66` }}>
          {other.name}
        </button>
      );
    });

  return (
    <div className="space-y-6">
      {groups.map(([cid, list]) => {
        const c = conts.find((x) => x.id === cid);
        return (
          <section key={cid}>
            <h2 className="text-sm font-semibold mb-2 flex items-center gap-2" style={{ color: c?.color }}>
              <span className="size-2.5 rounded-full" style={{ background: c?.color }} /> {c?.name ?? cid}
              <span className="text-ink-500 font-normal">· {list.length}</span>
            </h2>
            <ol className="space-y-2">
              {list.map((t) => {
                const b = direct.before.get(t.id) ?? [];
                const a = direct.after.get(t.id) ?? [];
                const open = t.id === selectedId;
                return (
                  <li key={t.id} id={`flow-${t.id}`} className="scroll-mt-20">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelect(open ? null : t.id)}
                      onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onSelect(open ? null : t.id))}
                      className={`card p-3 cursor-pointer transition-colors ${open ? 'border-brand/40 bg-brand/[0.03]' : 'hover:border-black/[0.135]'}`}
                      style={{ borderLeft: `4px solid ${c?.color ?? '#94a3b8'}` }}
                      aria-expanded={open}
                    >
                      <div className="flex items-center gap-3">
                        <Thumb src={t.image_is_illustration ? null : t.image_url} alt="" label={t.name} size="w92" className="w-9 h-[54px]" />
                        <span className="font-medium min-w-0 flex-1">{t.name}</span>
                        <span className="text-xs text-ink-500 shrink-0">
                          {yearOf(t) ?? 'TBA'} · {t.type === 'series' ? 'Series' : 'Film'}
                        </span>
                      </div>
                      {(b.length > 0 || a.length > 0) && (
                        <div className="mt-2 space-y-1.5 text-xs">
                          {b.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-ink-500 w-12 shrink-0">Before</span>
                              {chips(b, 'source')}
                              {b.length > 4 && <span className="text-ink-500">+{b.length - 4}</span>}
                            </div>
                          )}
                          {a.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-ink-500 w-12 shrink-0">After</span>
                              {chips(a, 'target')}
                              {a.length > 4 && <span className="text-ink-500">+{a.length - 4}</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {open && rel && (
                      <div className="mt-2">
                        <DetailPanel rel={rel} flow={flow} conts={conts} onSelect={onSelect} onClose={() => onSelect(null)} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

// ---------- page ----------
export default function WatchFlow() {
  useTitle('Watch flow chart');
  const [params, setParams] = useSearchParams();
  const conts = useContinuities();
  const { data, isLoading, error } = useApi('/flow', { staleTime: 10 * 60_000 });
  const rfRef = useRef(null);
  const [narrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);
  const [showFilters, setShowFilters] = useState(false); // phones only; always shown from md up

  const f = useMemo(() => readFilters(params), [params]);
  const view = params.get('view') ?? (narrow ? 'list' : 'chart');
  const selectedId = params.get('t');

  const flow = useMemo(() => buildFlow(data, f), [data, f]);
  const rel = useMemo(() => (selectedId ? relatives(selectedId, flow) : null), [selectedId, flow]);

  const update = (changes) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) p.delete(k);
      else p.set(k, Array.isArray(v) ? v.join(',') : String(v));
    }
    setParams(p, { replace: true });
  };

  // Opening the list with a title already selected (e.g. from a detail page): scroll to it once.
  const scrolled = useRef(false);
  useEffect(() => {
    if (scrolled.current || view !== 'list' || !selectedId || !data) return;
    scrolled.current = true;
    const timer = setTimeout(() => document.getElementById(`flow-${selectedId}`)?.scrollIntoView({ block: 'start' }), 80);
    return () => clearTimeout(timer);
  }, [view, selectedId, data]);

  const select = (id, { center = false } = {}) => {
    update({ t: id });
    if (id && center && view === 'list') requestAnimationFrame(() => document.getElementById(`flow-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Keep the chart readable: zoom to the selected title's chain, or to the most
  // recent releases when nothing is selected. The fit-view control shows everything.
  const layout = useMemo(() => (flow.titles.length ? layoutFlow(flow.titles, conts) : null), [flow, conts]);
  const focus = useMemo(() => {
    if (!layout) return null;
    if (rel) return { ids: [...rel.highlight, rel.release.prev, rel.release.next, rel.chrono.prev, rel.chrono.next].filter((x) => x && layout.pos[x]), anchor: rel.title.id };
    // Nothing selected: the latest releases in the first (largest) universe lane.
    const lane = layout.lanes[0]?.id;
    const inLane = flow.titles.filter((t) => t.continuity_id === lane);
    const last = Math.max(...inLane.map((t) => yearOf(t) ?? 0));
    return { ids: inLane.filter((t) => (yearOf(t) ?? 9999) >= last - 2).map((t) => t.id), anchor: null };
  }, [layout, rel, flow]);
  const [ready, setReady] = useState(0);
  const focusKey = `${view}|${ready}|${focus?.anchor}|${focus?.ids.join(',')}`;
  useEffect(() => {
    const rf = rfRef.current;
    if (view !== 'chart' || !rf || !focus?.ids.length) return;
    const timer = setTimeout(() => {
      const box = document.querySelector('.watch-flow .react-flow')?.getBoundingClientRect();
      if (!box) return;
      const pts = focus.ids.map((id) => layout.pos[id]);
      const x0 = Math.min(...pts.map((p) => p.x));
      const y0 = Math.min(...pts.map((p) => p.y));
      const x1 = Math.max(...pts.map((p) => p.x)) + NODE_W;
      const y1 = Math.max(...pts.map((p) => p.y)) + 50;
      const MIN_READABLE = 0.6;
      const fit = Math.min(box.width / (x1 - x0 + 80), box.height / (y1 - y0 + 80), 1);
      const duration = ready > 1 || rel ? 400 : 0;
      if (fit >= MIN_READABLE || !focus.anchor) {
        const zoom = Math.max(fit, MIN_READABLE);
        rf.setCenter(fit >= MIN_READABLE ? (x0 + x1) / 2 : x1 - box.width / zoom / 2 + 40, (y0 + y1) / 2, { zoom, duration });
      } else {
        const p = layout.pos[focus.anchor];
        rf.setCenter(p.x + NODE_W / 2, p.y + 25, { zoom: 0.8, duration });
      }
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const allYears = useMemo(() => [...new Set((data?.titles ?? []).map(yearOf).filter(Boolean))].sort((a, b) => a - b), [data]);
  const phases = useMemo(() => [...new Set((data?.titles ?? []).map((t) => t.phase).filter(Boolean))], [data]);
  const universes = useMemo(() => {
    const counts = new Map();
    for (const t of data?.titles ?? []) counts.set(t.continuity_id, (counts.get(t.continuity_id) ?? 0) + 1);
    return conts.filter((c) => counts.has(c.id)).map((c) => ({ ...c, n: counts.get(c.id) }));
  }, [data, conts]);
  const linkList = [f.story && 'story', f.release && 'release', f.chrono && 'chrono'].filter(Boolean);
  const toggleLink = (k) => update({ links: linkList.includes(k) ? linkList.filter((x) => x !== k).join(',') || 'none' : [...linkList, k].join(',') });
  const toggleUniverse = (id) => update({ u: f.universes.includes(id) ? f.universes.filter((x) => x !== id) : [...f.universes, id] });
  const filtered = f.universes.length || f.type !== 'all' || f.from || f.to || f.phase || f.connectedOnly || f.priority !== 'all' || params.get('links');

  return (
    <div>
      <PageHeader
        title="Watch flow chart"
        intro="Every film and series on one chart. Click or tap a title to light up everything to watch before and after it. Filters apply instantly."
      >
        <Segmented
          label="View"
          value={view}
          onChange={(v) => update({ view: v })}
          options={[
            { value: 'chart', label: 'Chart' },
            { value: 'list', label: 'List' },
          ]}
        />
      </PageHeader>

      {/* Filters: everything visible at once, no apply button */}
      <div className="card p-3 mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <select className="input basis-full sm:basis-auto sm:!w-auto max-w-full min-w-0 sm:min-w-64" value={selectedId ?? ''} onChange={(e) => select(e.target.value || null, { center: true })} aria-label="Jump to a title">
            <option value="">Jump to a title…</option>
            {[...flow.titles]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({yearOf(t) ?? 'TBA'})
                </option>
              ))}
          </select>
          <Segmented
            label="Type"
            value={f.type}
            onChange={(v) => update({ type: v === 'all' ? null : v })}
            options={[
              { value: 'all', label: 'All' },
              { value: 'movie', label: 'Films' },
              { value: 'series', label: 'Series' },
            ]}
          />
          <button className="btn !py-1 text-xs md:hidden" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
            <SlidersHorizontal className="size-3.5" /> Filters{filtered ? ' •' : ''}
          </button>
          <div className={`${showFilters ? 'flex flex-wrap items-center gap-2 w-full' : 'hidden'} md:contents`}>
          <label className="flex items-center gap-1.5 text-xs text-ink-400">
            From
            <select className="input !w-auto !py-1 !text-xs" value={f.from ?? ''} onChange={(e) => update({ from: e.target.value })} aria-label="From year">
              <option value="">Any</option>
              {allYears.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            to
            <select className="input !w-auto !py-1 !text-xs" value={f.to ?? ''} onChange={(e) => update({ to: e.target.value })} aria-label="To year">
              <option value="">Any</option>
              {allYears.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          {phases.length > 0 && (
            <select className="input !w-auto !py-1 !text-xs" value={f.phase} onChange={(e) => update({ phase: e.target.value })} aria-label="MCU phase">
              <option value="">All phases</option>
              {phases.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          )}
          {filtered && (
            <button className="btn !py-1 text-xs" onClick={() => setParams(new URLSearchParams(selectedId ? { t: selectedId } : {}), { replace: true })}>
              <RotateCcw className="size-3.5" /> Reset
            </button>
          )}
          </div>
        </div>

        <div className={`${showFilters ? 'flex' : 'hidden'} md:flex flex-wrap items-center gap-1.5`} role="group" aria-label="Universes">
          <button className={`chip ${!f.universes.length ? '!bg-ink-100 !text-white !border-ink-100' : ''}`} onClick={() => update({ u: null })} aria-pressed={!f.universes.length}>
            All universes
          </button>
          {universes.map((c) => {
            const on = f.universes.includes(c.id);
            return (
              <button key={c.id} className="chip" onClick={() => toggleUniverse(c.id)} aria-pressed={on} style={on ? { background: c.color, borderColor: c.color, color: '#fff' } : { borderColor: `${c.color}55`, color: c.color }}>
                {c.short_name} <span className="opacity-70">{c.n}</span>
              </button>
            );
          })}
        </div>

        <div className={`${showFilters ? 'flex' : 'hidden'} md:flex flex-wrap items-center gap-x-3 gap-y-2 text-xs`}>
          <span className="text-ink-500">Show links:</span>
          {[
            ['story', 'Watch-before links'],
            ['release', 'Release order'],
            ['chrono', 'Story order'],
          ].map(([k, label]) => (
            <label key={k} className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={linkList.includes(k)} onChange={() => toggleLink(k)} className="accent-[#d93a2f]" /> {label}
            </label>
          ))}
          {f.story && <Segmented label="Importance" value={f.priority} onChange={(v) => update({ pr: v === 'all' ? null : v })} options={PRIORITY_LEVELS} />}
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={f.connectedOnly} onChange={(e) => update({ only: e.target.checked ? '1' : null })} className="accent-[#d93a2f]" /> Only titles with watch-before links
          </label>
          <span className="ml-auto text-ink-500">
            {flow.titles.length} titles · {flow.storyEdges.length} watch-before links
          </span>
        </div>
      </div>

      {error && <ErrorState error={error} />}
      {isLoading && <Loading />}
      {data &&
        (view === 'chart' ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
            <FlowChart flow={flow} conts={conts} layout={layout} selectedId={selectedId} rel={rel} onSelect={select} rfRef={rfRef} onReady={() => setReady((n) => n + 1)} />
            <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
              <DetailPanel rel={rel} flow={flow} conts={conts} onSelect={select} onClose={() => select(null)} />
            </div>
          </div>
        ) : (
          <FlowList flow={flow} conts={conts} selectedId={selectedId} rel={rel} onSelect={select} />
        ))}
    </div>
  );
}
