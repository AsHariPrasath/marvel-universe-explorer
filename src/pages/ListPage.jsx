import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi, qs } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { CardGrid } from '../components/EntityCard.jsx';
import { Loading, ErrorState, PageHeader, Empty, Segmented } from '../components/ui.jsx';

const SORT_LABEL = { featured: 'Featured', name: 'A–Z', release: 'Release order', chrono: 'Story order' };

/** Generic, filterable entity list. Filters live in the URL so they can be shared. */
export default function ListPage({ cfg }) {
  useTitle(cfg.title);
  const [params, setParams] = useSearchParams();
  const conts = useContinuities();
  const [text, setText] = useState(params.get('q') ?? '');
  const continuity = params.get('continuity') ?? '';
  const sort = params.get('sort') ?? cfg.sorts?.[0] ?? 'featured';
  const kind = params.get('kind') ?? '';
  const q = params.get('q') ?? '';

  const path = `/entities${qs({ type: cfg.type, continuity, sort, kind, q, limit: 1000 })}`;
  const { data, isLoading, error } = useApi(path, { keepPrevious: true });

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  // Only offer continuities that have items of this type.
  const usedConts = useMemo(() => conts.filter((c) => (cfg.type === 'character' ? c.character_count > 0 : cfg.type === 'movie' || cfg.type === 'series' ? c.production_count > 0 : true)), [conts, cfg.type]);

  return (
    <div>
      <PageHeader title={cfg.title} intro={cfg.intro}>
        {data && <span className="text-sm text-ink-400">{data.total} entries</span>}
      </PageHeader>
      <div className="flex flex-wrap gap-2 items-center mb-5">
        <form
          className="flex-1 min-w-48 max-w-sm"
          onSubmit={(e) => {
            e.preventDefault();
            set('q', text.trim());
          }}
        >
          <input className="input" placeholder={`Filter ${cfg.title.toLowerCase()}…`} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => set('q', text.trim())} aria-label="Filter" />
        </form>
        <select className="input !w-auto" value={continuity} onChange={(e) => set('continuity', e.target.value)} aria-label="Universe">
          <option value="">All universes</option>
          {usedConts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.short_name}
            </option>
          ))}
        </select>
        {cfg.kinds && (
          <select className="input !w-auto" value={kind} onChange={(e) => set('kind', e.target.value)} aria-label="Format">
            <option value="">All formats</option>
            <option value={cfg.type}>Live action</option>
            <option value={`animated-${cfg.type}`}>Animated</option>
          </select>
        )}
        {cfg.sorts?.length > 1 && <Segmented label="Sort" options={cfg.sorts.map((s) => ({ value: s, label: SORT_LABEL[s] }))} value={sort} onChange={(v) => set('sort', v)} />}
      </div>
      {sort === 'chrono' && <p className="text-xs text-ink-400 mb-4">Story order applies to MCU titles only. Other films follow at the end. Story order is approximate where the films do not say.</p>}
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {data && (data.items.length ? <CardGrid items={data.items} continuities={conts} /> : <Empty>Nothing matches these filters.</Empty>)}
    </div>
  );
}
