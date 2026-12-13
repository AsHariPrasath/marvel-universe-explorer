import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi, qs } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Section, Segmented, SpoilerGuard, Note } from '../components/ui.jsx';
import { CardGrid } from '../components/EntityCard.jsx';

function StoneCard({ d }) {
  const o = d.sections.object;
  const chain = d.sections.ownership ?? [];
  return (
    <Link to={`/e/${d.entity.id}`} className="card p-4 hover:border-black/[0.18] transition-colors relative overflow-hidden" style={{ borderTop: `3px solid ${o.color}` }}>
      <div className="absolute -right-8 -top-8 size-28 rounded-full blur-2xl opacity-30" style={{ background: o.color }} />
      <div className="flex items-center gap-2">
        <span className="size-3.5 rotate-45 rounded-sm" style={{ background: o.color, boxShadow: `0 0 12px ${o.color}` }} />
        <h3 className="font-semibold">{d.entity.name}</h3>
      </div>
      <p className="text-sm text-ink-300 mt-2">{o.function}</p>
      <div className="text-xs text-ink-400 mt-2">{o.form}</div>
      <SpoilerGuard level={1}>
        <div className="flex flex-wrap gap-1 mt-3">
          {chain.slice(0, 8).map((h) => (
            <span key={h.id} className="chip !text-[10px]">
              {h.holder_name ?? h.holder_label?.split('(')[0].trim()}
            </span>
          ))}
          {chain.length > 8 && <span className="chip !text-[10px]">+{chain.length - 8}</span>}
        </div>
      </SpoilerGuard>
    </Link>
  );
}

function StoneTable({ stones }) {
  const rows = [
    ['What it controls', (d) => d.sections.object.function],
    ['How it looks', (d) => d.sections.object.form],
    ['Kept inside', (d) => d.sections.object.contained_in?.map((c) => c.name).join(', ') || '—'],
    ['Limits', (d) => d.sections.object.limitations],
    ['Where it is now', (d) => d.sections.object.status],
    ['Known holders', (d) => String(new Set((d.sections.ownership ?? []).map((h) => h.holder_id ?? h.holder_label)).size)],
  ];
  return (
    <div className="overflow-x-auto card">
      <table className="w-full text-sm min-w-[900px]">
        <thead>
          <tr>
            <th className="p-3 text-left text-ink-500 font-normal w-36" />
            {stones.map((d) => (
              <th key={d.entity.id} className="p-3 text-left">
                <span className="inline-block size-2.5 rotate-45 mr-2 rounded-sm" style={{ background: d.sections.object.color }} />
                {d.entity.name.replace(' Stone', '')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[0.07] align-top">
          {rows.map(([label, fn]) => (
            <tr key={label}>
              <td className="p-3 text-ink-400 text-xs uppercase tracking-wider">{label}</td>
              {stones.map((d) => (
                <td key={d.entity.id} className="p-3 text-ink-200">
                  {label === 'Where it is now' ? (
                    <SpoilerGuard level={2}>{fn(d)}</SpoilerGuard>
                  ) : (
                    fn(d)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Objects() {
  useTitle('Objects & Infinity Stones');
  const conts = useContinuities();
  const [view, setView] = useState('cards');
  const [continuity, setContinuity] = useState('');
  const list = useApi(`/entities${qs({ type: 'object', continuity, limit: 500 })}`);
  const stoneIds = (list.data?.items ?? []).filter((e) => e.obj_category === 'Infinity Stone').map((e) => e.id);
  const stones = useApi(stoneIds.length ? `/compare?ids=${stoneIds.join(',')}` : null);
  const others = (list.data?.items ?? []).filter((e) => e.obj_category !== 'Infinity Stone');

  return (
    <div>
      <PageHeader title="Objects & Infinity Stones" intro="Artifacts, weapons and materials, with who made them, who held them, and what happened to them." />
      <Section
        title="The Infinity Stones"
        action={
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'cards', label: 'Dashboard' },
              { value: 'table', label: 'Compare' },
            ]}
          />
        }
      >
        <Note>
          The six Stones are MCU objects. Endgame’s time heist creates alternate branches where some Stones are taken or returned. Each Stone’s history marks those entries with their branch.
        </Note>
        <div className="mt-4">
          {stones.isLoading && <Loading />}
          {stones.error && <ErrorState error={stones.error} />}
          {stones.data && view === 'cards' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stones.data.map((d) => (
                <StoneCard key={d.entity.id} d={d} />
              ))}
            </div>
          )}
          {stones.data && view === 'table' && <StoneTable stones={stones.data} />}
        </div>
      </Section>
      <Section
        title="Other objects and materials"
        action={
          <select className="input !w-auto" value={continuity} onChange={(e) => setContinuity(e.target.value)} aria-label="Universe">
            <option value="">All universes</option>
            {conts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.short_name}
              </option>
            ))}
          </select>
        }
      >
        {list.isLoading && <Loading />}
        {list.error && <ErrorState error={list.error} />}
        <CardGrid items={others} continuities={conts} />
      </Section>
    </div>
  );
}
