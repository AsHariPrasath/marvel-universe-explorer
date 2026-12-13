import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, SpoilerGuard, fmtDate, Note } from '../components/ui.jsx';

export default function Episodes() {
  useTitle('Episodes');
  const { data, isLoading, error } = useApi('/episodes');
  const [series, setSeries] = useState('');
  const grouped = useMemo(() => {
    const m = new Map();
    for (const ep of data?.episodes ?? []) {
      if (series && ep.series_id !== series) continue;
      const key = `${ep.series_id}|${ep.season}`;
      if (!m.has(key)) m.set(key, { series_id: ep.series_id, series_name: ep.series_name, season: ep.season, eps: [] });
      m.get(key).eps.push(ep);
    }
    return [...m.values()];
  }, [data, series]);
  const seriesList = useMemo(() => [...new Map((data?.episodes ?? []).map((e) => [e.series_id, e.series_name])).entries()], [data]);

  return (
    <div>
      <PageHeader title="Episodes" intro="Episode guides with original summaries. Each episode page links to the characters, objects and events it introduces.">
        <select className="input !w-auto" value={series} onChange={(e) => setSeries(e.target.value)} aria-label="Series">
          <option value="">All series with guides</option>
          {seriesList.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </PageHeader>
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      <div className="space-y-6">
        {grouped.map((g) => (
          <section key={`${g.series_id}-${g.season}`}>
            <h2 className="text-lg font-semibold mb-2">
              <Link to={`/e/${g.series_id}`} className="hover:text-brand-soft">
                {g.series_name}
              </Link>{' '}
              <span className="text-ink-400 font-normal">· Season {g.season}</span>
            </h2>
            <ol className="card divide-y divide-black/[0.07]">
              {g.eps.map((ep) => (
                <li key={ep.id} className="p-3 flex gap-3">
                  <span className="text-ink-500 tabular-nums w-6 shrink-0">{ep.number}</span>
                  <div className="min-w-0">
                    <Link to={`/e/${ep.id}`} className="font-medium hover:text-brand-soft">
                      {ep.name}
                    </Link>
                    <span className="text-xs text-ink-500 ml-2">{fmtDate(ep.release_date)}</span>
                    <SpoilerGuard level={ep.spoiler_level}>
                      <p className="text-sm text-ink-400">{ep.summary}</p>
                    </SpoilerGuard>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      {data?.seriesWithoutGuides?.length > 0 && (
        <div className="mt-8">
          <Note>
            Episode guides are not written yet for:{' '}
            {data.seriesWithoutGuides.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ', '}
                <Link to={`/e/${s.id}`} className="underline">
                  {s.name}
                </Link>
              </span>
            ))}
            . They are on the research backlog (see Content Coverage).
          </Note>
        </div>
      )}
    </div>
  );
}
