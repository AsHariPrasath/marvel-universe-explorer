import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ReactFlow, Background, Controls, MiniMap, useNodesState, useEdgesState } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useApi, qs } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader } from '../components/ui.jsx';
import { relLabel } from '../config/relations.js';
import { TYPE_META } from '../config/nav.js';

const TYPE_COLOR = {
  character: '#e0483d', object: '#d97706', team: '#2563eb', organization: '#4f46e5', event: '#db2777', movie: '#64748b', series: '#64748b',
  location: '#059669', species: '#0d9488', power: '#ca8a04', technology: '#0891b2', magic: '#9333ea', concept: '#65a30d', theory: '#c026d3', universe: '#475569', episode: '#64748b',
};

const PRESETS = [
  { label: 'Everything', relations: '' },
  { label: 'Family', relations: 'parent-of,sibling-of,partner-of' },
  { label: 'Allies and enemies', relations: 'ally-of,enemy-of,mentor-of' },
  { label: 'Teams', relations: 'member-of,founded' },
  { label: 'Objects', relations: 'held,created,contains,uses,made-of,powered-by' },
  { label: 'Variants and crossovers', relations: 'variant-of,crossover' },
  { label: 'Powers', relations: 'has-power,is-species' },
];

/** Radial layout: focus in the centre, rings by depth. */
function layout(nodes, focus) {
  const rings = new Map();
  for (const n of nodes) {
    const d = n.id === focus ? 0 : Math.max(1, n.depth);
    if (!rings.has(d)) rings.set(d, []);
    rings.get(d).push(n);
  }
  const pos = {};
  for (const [d, list] of rings) {
    const r = d === 0 ? 0 : 260 * d + Math.max(0, list.length - 12) * 9;
    list.forEach((n, i) => {
      const a = (2 * Math.PI * i) / list.length + d * 0.4;
      pos[n.id] = { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  }
  return pos;
}

export default function Relationships() {
  useTitle('Relationships');
  const [params, setParams] = useSearchParams();
  const focus = params.get('focus') ?? 'char-thanos';
  const relations = params.get('relations') ?? '';
  const continuity = params.get('continuity') ?? '';
  const depth = params.get('depth') ?? '1';
  const conts = useContinuities();
  const nav = useNavigate();
  const { data, isLoading, error } = useApi(`/graph${qs({ focus, relations, continuity, depth })}`);
  const { data: picker } = useApi('/entities?types=character,object,team,organization,event&sort=name&limit=1000');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedEdge, setSelectedEdge] = useState(null);

  useEffect(() => {
    if (!data) return;
    const pos = layout(data.nodes, focus);
    setNodes(
      data.nodes.map((n) => ({
        id: n.id,
        position: pos[n.id] ?? { x: 0, y: 0 },
        data: { label: n.name, type: n.type },
        style: {
          background: n.id === focus ? TYPE_COLOR[n.type] : '#ffffff',
          color: n.id === focus ? '#ffffff' : '#111522',
          border: `1.5px solid ${TYPE_COLOR[n.type] ?? '#94a3b8'}`,
          boxShadow: '0 1px 3px rgba(17,21,34,0.1)',
          borderRadius: 10,
          fontSize: n.id === focus ? 14 : 11,
          fontWeight: n.id === focus ? 600 : 400,
          padding: '6px 10px',
          width: 'auto',
          minWidth: 80,
        },
      }))
    );
    setEdges(
      data.edges.map((e) => ({
        id: e.id,
        source: e.from_id,
        target: e.to_id,
        label: relLabel(e.relation, 'out').toLowerCase(),
        labelStyle: { fill: '#545c6f', fontSize: 9 },
        labelBgStyle: { fill: '#f5f6fa', fillOpacity: 0.9 },
        style: { stroke: e.relation === 'enemy-of' ? '#e11d48' : e.relation === 'variant-of' || e.relation === 'crossover' ? '#9333ea' : '#a9b0c0', strokeDasharray: e.confidence !== 'high' ? '4 3' : undefined },
        data: e,
      }))
    );
  }, [data, focus, setNodes, setEdges]);

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  const legend = useMemo(() => [...new Set(data?.nodes.map((n) => n.type) ?? [])], [data]);

  return (
    <div>
      <PageHeader title="Relationship map" intro="Pick a character, object, team or event to see what connects to it. Click a node to refocus on it, or double-click to open its page. Dashed lines are links the editors are less sure of." />
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <select className="input !w-auto max-w-64" value={focus} onChange={(e) => set('focus', e.target.value)} aria-label="Focus">
          {picker?.items.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({TYPE_META[e.type]?.label})
            </option>
          ))}
        </select>
        <select className="input !w-auto" value={relations} onChange={(e) => set('relations', e.target.value)} aria-label="Relationship filter">
          {PRESETS.map((p) => (
            <option key={p.label} value={p.relations}>
              {p.label}
            </option>
          ))}
        </select>
        <select className="input !w-auto" value={continuity} onChange={(e) => set('continuity', e.target.value)} aria-label="Universe">
          <option value="">All universes</option>
          {conts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.short_name}
            </option>
          ))}
        </select>
        <select className="input !w-auto" value={depth} onChange={(e) => set('depth', e.target.value)} aria-label="Depth">
          <option value="1">Direct links</option>
          <option value="2">Two steps out</option>
        </select>
        <Link to={`/e/${focus}`} className="btn">
          Open page
        </Link>
      </div>
      {error && <ErrorState error={error} />}
      <div className="card h-[68vh] min-h-[420px] relative overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 z-10">
            <Loading />
          </div>
        )}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={(_, n) => set('focus', n.id)}
          onNodeDoubleClick={(_, n) => nav(`/e/${n.id}`)}
          onEdgeClick={(_, e) => setSelectedEdge(e.data)}
          fitView
          minZoom={0.15}
          colorMode="light"
          proOptions={{ hideAttribution: false }}
        >
          <Background color="#d5d9e3" gap={24} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable nodeColor={(n) => TYPE_COLOR[n.data?.type] ?? '#94a3b8'} maskColor="rgba(245,246,250,0.7)" style={{ background: '#ffffff' }} />
        </ReactFlow>
      </div>
      <div className="flex flex-wrap gap-3 mt-3 text-xs text-ink-400">
        {legend.map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: TYPE_COLOR[t] }} /> {TYPE_META[t]?.label}
          </span>
        ))}
        {data && <span className="ml-auto">{data.nodes.length} nodes · {data.edges.length} links</span>}
      </div>
      {selectedEdge && (
        <div className="card p-3 mt-3 text-sm">
          <b>{selectedEdge.label ?? relLabel(selectedEdge.relation, 'out')}</b> · confidence {selectedEdge.confidence}
          {selectedEdge.story_period && ` · ${selectedEdge.story_period}`}
        </div>
      )}
    </div>
  );
}
