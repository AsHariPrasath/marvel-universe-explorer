import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, fmtDate } from '../components/ui.jsx';
import { StoryChapters, WatchLinks } from '../components/DetailSections.jsx';

export default function Stories() {
  useTitle('Story Explorer');
  const { data, isLoading, error } = useApi('/stories');
  const conts = useContinuities();
  const [params, setParams] = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const selected = params.get('id') ?? 'mov-infinity-war';
  const detail = useApi(`/entities/${selected}`);
  const withChapters = data?.filter((s) => Number(s.chapter_count) > 0) ?? [];
  const without = data?.filter((s) => Number(s.chapter_count) === 0) ?? [];

  return (
    <div>
      <PageHeader
        title="Story Explorer"
        intro="Original, chapter-by-chapter summaries. Each chapter says what happens, why it matters, what it changes and what it leads to. Infinity War and Endgame have the most detail."
      />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        <aside className="space-y-1 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] overflow-y-auto">
          <div className="text-xs uppercase tracking-wider text-ink-500 mb-2">With chapter breakdowns</div>
          {withChapters.map((s) => {
            const c = conts.find((x) => x.id === s.continuity_id);
            return (
              <button
                key={s.id}
                onClick={() => setParams({ id: s.id }, { replace: true })}
                className={`w-full text-left rounded-lg px-3 py-2 text-sm flex items-center gap-2 ${selected === s.id ? 'bg-black/[0.06] text-ink-100' : 'text-ink-300 hover:bg-black/[0.03]'}`}
              >
                <span className="size-2 rounded-full shrink-0" style={{ background: c?.color }} />
                <span className="truncate flex-1">{s.name}</span>
                <span className="text-xs text-ink-500">{s.chapter_count}</span>
              </button>
            );
          })}
          <button className="text-xs text-ink-400 underline mt-3" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Hide' : 'Show'} titles without breakdowns ({without.length})
          </button>
          {showAll &&
            without.map((s) => (
              <Link key={s.id} to={`/e/${s.id}`} className="block text-xs text-ink-500 hover:text-ink-200 px-3 py-1">
                {s.name}
              </Link>
            ))}
        </aside>
        <div className="min-w-0">
          {detail.isLoading && <Loading />}
          {detail.data && (
            <>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <BookOpen className="size-5 text-brand-soft" />
                <h2 className="text-2xl font-semibold">
                  <Link to={`/e/${selected}`} className="hover:text-brand-soft">
                    {detail.data.entity.name}
                  </Link>
                </h2>
                <span className="text-sm text-ink-400">{fmtDate(detail.data.sections.production?.release_date)}</span>
              </div>
              <p className="text-ink-300 mb-5 max-w-3xl">{detail.data.entity.summary}</p>
              <StoryChapters chapters={detail.data.sections.chapters} />
              <WatchLinks s={detail.data.sections} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
