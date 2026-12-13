import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { api, useApi, useApiMutation } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Section, Empty, fmtRuntime } from '../components/ui.jsx';
import { TYPE_META } from '../config/nav.js';

const Chips = ({ rows, extra }) =>
  rows.length ? (
    <div className="flex flex-wrap gap-2">
      {rows.map((r) => (
        <Link key={r.id} to={`/e/${r.id}`} className="chip !py-1 hover:text-ink-100">
          {r.name} <span className="text-ink-500">· {extra ? extra(r) : TYPE_META[r.type]?.label}</span>
        </Link>
      ))}
    </div>
  ) : (
    <Empty>Nothing yet.</Empty>
  );

export default function Progress() {
  useTitle('Favorites & Progress');
  const { data, isLoading, error } = useApi('/me');
  const clear = useApiMutation(() => api('/me/search-history', { method: 'DELETE' }), ['/me']);
  const delNote = useApiMutation((id) => api(`/me/notes/${id}`, { method: 'DELETE' }), ['/me']);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const watched = data.watch.filter((w) => w.status === 'watched');
  const watchedMin = watched.reduce((a, w) => a + (w.runtime_min ?? 0), 0);
  return (
    <div>
      <PageHeader title="Favorites & progress" intro="Everything here is stored in this app’s local database. Nothing is sent anywhere else." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          ['Saved', data.favorites.length],
          ['Watched', watched.length],
          ['Hours watched', watchedMin ? (watchedMin / 60).toFixed(1) : '0'],
          ['Quiz score', data.quiz.attempts ? `${data.quiz.correct}/${data.quiz.attempts}` : '—'],
        ].map(([l, v]) => (
          <div key={l} className="card p-4">
            <div className="text-xs text-ink-500">{l}</div>
            <div className="text-2xl font-semibold">{v}</div>
          </div>
        ))}
      </div>
      {data.continueLearning.length > 0 && (
        <Section title="Continue learning">
          <ul className="space-y-1.5">
            {data.continueLearning.map((p) => (
              <li key={p.id} className="text-sm">
                <Link to={`/learn/${p.id}`} className="font-medium hover:text-brand-soft">
                  {p.title}
                </Link>{' '}
                <span className="text-ink-400">
                  · {p.done}/{p.total}
                  {p.next && ` · next: ${p.next.name}`}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="Saved">
        <Chips rows={data.favorites} />
      </Section>
      <Section title="Watch list">
        <Chips rows={data.watch} extra={(r) => `${r.status}${r.runtime_min ? ` · ${fmtRuntime(r.runtime_min)}` : ''}`} />
      </Section>
      <Section title="Marked to revise">
        <Chips rows={data.revision} />
      </Section>
      <Section title="Notes">
        {data.notes.length ? (
          <ul className="space-y-2">
            {data.notes.map((n) => (
              <li key={n.id} className="card p-3 flex gap-3">
                <div className="flex-1">
                  <Link to={`/e/${n.entity_id}`} className="text-xs text-brand-soft">
                    {n.name}
                  </Link>
                  <p className="text-sm whitespace-pre-wrap">{n.body}</p>
                </div>
                <button className="text-ink-500 hover:text-rose-700" onClick={() => delNote.mutate(n.id)} aria-label="Delete note">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No notes yet. Add them from the “My notes” tab on any page.</Empty>
        )}
      </Section>
      <Section title="Recently viewed">
        <Chips rows={data.recent} />
      </Section>
      <Section
        title="Search history"
        action={
          data.searches.length > 0 && (
            <button className="btn text-xs" onClick={() => clear.mutate()}>
              Clear
            </button>
          )
        }
      >
        {data.searches.length ? (
          <div className="flex flex-wrap gap-2">
            {data.searches.map((s, i) => (
              <Link key={i} to={`/search?q=${encodeURIComponent(s.query)}`} className="chip !py-1 hover:text-ink-100">
                {s.query}
              </Link>
            ))}
          </div>
        ) : (
          <Empty>No searches yet.</Empty>
        )}
      </Section>
    </div>
  );
}
