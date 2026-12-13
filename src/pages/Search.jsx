import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApi, qs } from '../lib/api.js';
import { useTitle, useContinuities } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Empty, ConfidenceBadge } from '../components/ui.jsx';
import { CardGrid } from '../components/EntityCard.jsx';
import { TYPE_META } from '../config/nav.js';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const type = params.get('type') ?? '';
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  useTitle(q ? `Search: ${q}` : 'Search');
  const conts = useContinuities();
  const { data, isLoading, error } = useApi(q.trim().length >= 2 ? `/search${qs({ q, limit: 60 })}` : null);
  const types = useMemo(() => [...new Set(data?.results.map((r) => r.type) ?? [])], [data]);
  const results = type ? data?.results.filter((r) => r.type === type) : data?.results;

  return (
    <div>
      <PageHeader title="Search" intro="Search every character, title, object, place and idea. Questions like “Who created Vision?” or “Who held the Space Stone?” get a direct answer from the knowledge base." />
      <form
        className="flex gap-2 max-w-2xl mb-5"
        onSubmit={(e) => {
          e.preventDefault();
          setParams(text.trim() ? { q: text.trim() } : {});
        }}
      >
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search…" aria-label="Search query" autoFocus />
        <button className="btn btn-primary">Search</button>
      </form>
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {data?.answer?.facts?.length > 0 && (
        <div className="card p-4 mb-6 border-sky-500/20">
          <div className="text-[11px] uppercase tracking-wider text-sky-700">Direct answer from the knowledge base</div>
          <div className="font-semibold mt-1">
            <Link to={`/e/${data.answer.entity.id}`} className="hover:text-brand-soft">
              {data.answer.entity.name}
            </Link>
          </div>
          <ul className="mt-2 space-y-1.5">
            {data.answer.facts.map((f, i) => (
              <li key={i} className="text-sm">
                <span className="text-ink-400">{f.intent}: </span>
                {f.text} <ConfidenceBadge level={f.confidence} />
                <span className="ml-1">
                  {f.links?.slice(0, 8).map((l) => (
                    <Link key={l.id} to={`/e/${l.id}`} className="chip mr-1 hover:text-ink-100">
                      {l.name}
                    </Link>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {data && (
        <>
          {types.length > 1 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              <button className={`chip ${!type ? '!bg-black/[0.09] text-ink-100' : ''}`} onClick={() => setParams({ q })}>
                All {data.results.length}
              </button>
              {types.map((t) => (
                <button key={t} className={`chip ${type === t ? '!bg-black/[0.09] text-ink-100' : ''}`} onClick={() => setParams({ q, type: t })}>
                  {TYPE_META[t]?.plural} {data.results.filter((r) => r.type === t).length}
                </button>
              ))}
            </div>
          )}
          {results.length ? <CardGrid items={results} continuities={conts} /> : <Empty>No results. Try a different spelling, or another name for the character.</Empty>}
        </>
      )}
      {!q && <Empty>Type at least two characters.</Empty>}
    </div>
  );
}
