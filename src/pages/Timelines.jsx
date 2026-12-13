import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi, qs } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Segmented, Note, fmtDate, SpoilerGuard } from '../components/ui.jsx';
import { TYPE_META } from '../config/nav.js';
import Icon from '../components/Icon.jsx';

const CERTAINTY = { established: '', approximate: 'Approximate', inferred: 'Inferred', disputed: 'Disputed' };

function ReleaseView({ items, conts }) {
  const byYear = useMemo(() => {
    const m = new Map();
    for (const it of items) {
      const y = it.release_date?.slice(0, 4) ?? 'TBA';
      if (!m.has(y)) m.set(y, []);
      m.get(y).push(it);
    }
    return [...m.entries()];
  }, [items]);
  return (
    <div className="space-y-6">
      {byYear.map(([y, rows]) => (
        <div key={y} className="grid grid-cols-[64px_1fr] gap-4">
          <div className="text-xl font-semibold text-ink-400 tabular-nums pt-1">{y}</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {rows.map((it) => {
              const c = conts.find((x) => x.id === it.continuity_id);
              return (
                <Link key={it.id} to={`/e/${it.id}`} className="card p-3 hover:border-black/[0.135]" style={{ borderLeft: `3px solid ${c?.color ?? '#555'}` }}>
                  <div className="font-medium text-sm">{it.name}</div>
                  <div className="text-xs text-ink-400">
                    {fmtDate(it.release_date)} · {c?.short_name} · {TYPE_META[it.type]?.label}
                    {it.release_status !== 'released' && <span className="text-amber-700"> · {it.release_status}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function InUniverseView({ items }) {
  const branches = useMemo(() => [...new Set(items.map((i) => i.branch))], [items]);
  return (
    <div>
      {branches.length > 1 && <p className="text-sm text-ink-400 mb-3">Branch entries, such as the alternate timelines Endgame creates, are marked and indented.</p>}
      <ol className="relative border-l border-black/[0.09] ml-3 space-y-3">
        {items.map((it) => (
          <li key={it.id} className={`ml-5 ${it.branch !== 'main' ? 'pl-6' : ''}`}>
            <span className={`absolute -left-[5px] mt-1.5 size-2.5 rounded-full ${it.branch !== 'main' ? 'bg-violet-400' : 'bg-brand'}`} />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold tabular-nums text-ink-200 w-24 shrink-0">{it.date_label}</span>
              <Icon name={TYPE_META[it.type]?.icon} className="size-3.5 text-ink-500" />
              <Link to={`/e/${it.entity_id}`} className="font-medium hover:text-brand-soft">
                {it.name}
              </Link>
              {it.branch !== 'main' && <span className="chip text-violet-700">{it.branch}</span>}
              {CERTAINTY[it.certainty] && <span className="chip text-amber-700">{CERTAINTY[it.certainty]}</span>}
            </div>
            {it.note && (
              <SpoilerGuard level={1}>
                <p className="text-xs text-ink-400 ml-0 sm:ml-[6.5rem]">{it.note}</p>
              </SpoilerGuard>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function MultiverseView({ data, conts }) {
  const lanes = useMemo(() => {
    const m = new Map();
    for (const it of data.items) {
      if (!m.has(it.continuity_id)) m.set(it.continuity_id, []);
      m.get(it.continuity_id).push(it);
    }
    return [...m.entries()];
  }, [data]);
  return (
    <div>
      <div className="flex gap-3 overflow-x-auto pb-3">
        {lanes.map(([cid, rows]) => {
          const c = conts.find((x) => x.id === cid);
          return (
            <div key={cid} className="w-64 shrink-0 card p-3" style={{ borderTop: `3px solid ${c?.color ?? '#555'}` }}>
              <div className="font-semibold text-sm">{c?.name ?? cid}</div>
              {c?.designation && <div className="text-xs text-ink-400">{c.designation}</div>}
              <ol className="mt-3 space-y-1.5">
                {rows.map((it) => (
                  <li key={it.id} className="text-xs">
                    <span className="text-ink-500 tabular-nums">{it.date_label}</span>{' '}
                    <Link to={`/e/${it.entity_id}`} className="text-ink-200 hover:text-brand-soft">
                      {it.name}
                    </Link>
                    {it.branch !== 'main' && <span className="text-violet-700"> · {it.branch}</span>}
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>
      <h2 className="font-semibold mt-6 mb-2">Crossovers and variants</h2>
      <ul className="grid md:grid-cols-2 gap-2">
        {data.crossovers.map((x) => (
          <li key={x.id} className="card p-2.5 text-sm">
            <Link to={`/e/${x.from_id}`} className="hover:text-brand-soft">
              {x.from_name}
            </Link>{' '}
            <span className="text-ink-500">({x.from_cont ?? 'none'}) {x.label ?? x.relation}</span>{' '}
            <Link to={`/e/${x.to_id}`} className="hover:text-brand-soft">
              {x.to_name}
            </Link>{' '}
            <span className="text-ink-500">({x.to_cont ?? 'none'})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Timelines() {
  useTitle('Timelines');
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') ?? 'release';
  const continuity = params.get('continuity') ?? (mode === 'in-universe' ? 'mcu' : '');
  const conts = useContinuities();
  const { data, isLoading, error } = useApi(`/timeline${qs({ mode, continuity })}`);
  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    if (k === 'mode') p.delete('continuity');
    setParams(p, { replace: true });
  };
  return (
    <div>
      <PageHeader title="Timelines" intro="Three ways to read the stories: in the order they were released, in the order events happen in the story, or side by side across the multiverse.">
        <Segmented
          label="Timeline mode"
          value={mode}
          onChange={(v) => set('mode', v)}
          options={[
            { value: 'release', label: 'Release order' },
            { value: 'in-universe', label: 'In-universe' },
            { value: 'multiverse', label: 'Multiverse' },
          ]}
        />
      </PageHeader>
      {mode !== 'multiverse' && (
        <div className="mb-5 flex gap-2 items-center">
          <select className="input !w-auto" value={continuity} onChange={(e) => set('continuity', e.target.value)} aria-label="Universe">
            {mode === 'release' && <option value="">All universes</option>}
            {conts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {mode === 'in-universe' && (
        <div className="mb-5">
          <Note>
            In-universe years follow on-screen dates where the stories give them. Entries marked approximate or inferred are the editors’ best reading. Some MCU dates after 2023 are not stated on screen.
          </Note>
        </div>
      )}
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {data && mode === 'release' && <ReleaseView items={data.items} conts={conts} />}
      {data && mode === 'in-universe' && (data.items.length ? <InUniverseView items={data.items} /> : <p className="text-ink-400 text-sm">No in-universe timeline for this continuity yet.</p>)}
      {data && mode === 'multiverse' && <MultiverseView data={data} conts={conts} />}
    </div>
  );
}
