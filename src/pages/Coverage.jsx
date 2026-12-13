import { Link } from 'react-router-dom';
import { useApi } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Section, Note } from '../components/ui.jsx';
import { TYPE_META } from '../config/nav.js';

function Bar({ value, total, color = 'bg-brand' }) {
  const pct = total ? Math.round((100 * value) / total) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 bg-black/[0.03] rounded overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-ink-400 tabular-nums w-10 text-right">{pct}%</span>
    </div>
  );
}

const LINK_LABEL = { ok: 'Working', broken: 'Broken', blocked: 'Blocked by the site', unreachable: 'Unreachable', unchecked: 'Not checked yet' };

export default function Coverage() {
  useTitle('Content Coverage');
  const { data, isLoading, error } = useApi('/coverage');
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const c = data.counts;
  return (
    <div>
      <PageHeader
        title="Content coverage"
        intro="What the knowledge base covers and what is still missing. It does not claim to be complete. Gaps are listed here and on the research backlog."
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          ['Connections', c.connections],
          ['Character appearances', c.appearances],
          ['Story chapters', c.chapters],
          ['Ownership records', c.ownership],
          ['Timeline entries', c.timelineEntries],
          ['Episodes', c.episodes],
          ['Credits scenes', c.creditScenes],
          ['Pending reviews', c.pending],
        ].map(([l, v]) => (
          <div key={l} className="card p-4">
            <div className="text-xs text-ink-500">{l}</div>
            <div className="text-2xl font-semibold tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      <Section title="Entries by type">
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-ink-400 text-left">
              <tr>
                <th className="p-3">Type</th>
                <th className="p-3">Entries</th>
                <th className="p-3 w-1/3">With at least one source</th>
                <th className="p-3 w-1/3">Independently verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.07]">
              {data.byType.map((r) => (
                <tr key={r.type}>
                  <td className="p-3">
                    <Link to={TYPE_META[r.type]?.path ?? '/'} className="hover:text-brand-soft">
                      {TYPE_META[r.type]?.plural ?? r.type}
                    </Link>
                  </td>
                  <td className="p-3 tabular-nums">{r.total}</td>
                  <td className="p-3">
                    <Bar value={r.withSource} total={r.total} color="bg-emerald-500" />
                  </td>
                  <td className="p-3">
                    <Bar value={r.verified} total={r.total} color="bg-sky-500" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-500 mt-2">
          “Verified” means an editor has checked the entry against a source and logged it. Seed content is marked “editorial”: written from on-screen knowledge, with sources attached, but not yet independently checked.
        </p>
      </Section>

      <Section title="Story chapters">
        <p className="text-sm text-ink-300 mb-2">
          {data.movies.withChapters} of {data.movies.total} confirmed films have a chapter breakdown.
        </p>
        <Bar value={data.movies.withChapters} total={data.movies.total} />
        <details className="mt-3">
          <summary className="text-sm text-ink-400 cursor-pointer">Released films without chapters ({data.movies.missingChapters.length})</summary>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {data.movies.missingChapters.map((m) => (
              <Link key={m.id} to={`/e/${m.id}`} className="chip hover:text-ink-100">
                {m.name}
              </Link>
            ))}
          </div>
        </details>
      </Section>

      <Section title="External links">
        <Note>Links appear on pages only after the link checker confirms they work. Run “npm run sources:check”, or use the Admin page.</Note>
        <ul className="mt-3 text-sm space-y-1">
          {data.links.map((l) => (
            <li key={l.link_status}>
              {LINK_LABEL[l.link_status] ?? l.link_status}: <b>{l.n}</b>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Images">
        <p className="text-sm text-ink-300">
          {data.media.entitiesWithImage} entries have a licensed image. Every other entry uses a generated, labelled illustration. {data.media.attributed}/{data.media.total} stored images have attribution.
        </p>
      </Section>

      <Section title="Thin spots">
        <div className="grid md:grid-cols-2 gap-3">
          <div className="card p-4">
            <h3 className="font-medium mb-2">Characters with fewer than two recorded appearances ({data.charactersThinJourney.length})</h3>
            <div className="flex flex-wrap gap-1.5">
              {data.charactersThinJourney.map((x) => (
                <Link key={x.id} to={`/e/${x.id}`} className="chip hover:text-ink-100">
                  {x.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <h3 className="font-medium mb-2">Series without season records ({data.seriesWithoutEpisodes.length})</h3>
            <div className="flex flex-wrap gap-1.5">
              {data.seriesWithoutEpisodes.map((x) => (
                <Link key={x.id} to={`/e/${x.id}`} className="chip hover:text-ink-100">
                  {x.name}
                </Link>
              ))}
            </div>
          </div>
          {data.needsReview.length > 0 && (
            <div className="card p-4 md:col-span-2">
              <h3 className="font-medium mb-2">Flagged for review ({data.needsReview.length})</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.needsReview.map((x) => (
                  <Link key={x.id} to={`/e/${x.id}`} className="chip text-amber-700 hover:text-ink-100">
                    {x.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section title="Research backlog">
        <ul className="card divide-y divide-black/[0.07]">
          {data.backlog.map((b) => (
            <li key={b.id} className="p-3 text-sm flex gap-3 items-start">
              <span className={`chip shrink-0 ${b.priority === 'high' ? 'text-brand-soft' : b.priority === 'normal' ? 'text-amber-700' : ''}`}>{b.priority}</span>
              <span className="text-ink-400 shrink-0 w-28">{b.area}</span>
              <span className="text-ink-200">{b.title}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
