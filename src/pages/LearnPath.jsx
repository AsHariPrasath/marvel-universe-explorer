import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { api, useApi, useApiMutation } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, fmtRuntime, fmtDate, Segmented } from '../components/ui.jsx';
import { TYPE_META } from '../config/nav.js';
import { ShareButton } from '../components/Actions.jsx';

export default function LearnPath() {
  const { id } = useParams();
  const { data: p, isLoading, error } = useApi(`/paths/${id}`);
  const [filter, setFilter] = useState('all');
  useTitle(p?.title);
  const toggle = useApiMutation(({ mid, done }) => api(`/me/modules/${mid}`, { method: 'PUT', body: { done } }), ['/paths', '/me']);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const done = p.modules.filter((m) => m.completed_at).length;
  const mods = filter === 'essential' ? p.modules.filter((m) => m.priority === 'essential') : p.modules;
  return (
    <div>
      <PageHeader eyebrow="Learning path" title={p.title} intro={p.description}>
        <ShareButton title={p.title} />
      </PageHeader>
      {p.why && <p className="text-sm text-ink-400 -mt-3 mb-5 max-w-3xl">{p.why}</p>}
      <div className="card p-4 mb-5 flex flex-wrap gap-x-8 gap-y-2 items-center">
        <div>
          <div className="text-xs text-ink-500">Progress</div>
          <div className="font-semibold">
            {done} / {p.modules.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-500">Essential runtime</div>
          <div className="font-semibold">{fmtRuntime(p.runtime.essential_min) ?? '—'}</div>
        </div>
        <div>
          <div className="text-xs text-ink-500">Full runtime</div>
          <div className="font-semibold">{fmtRuntime(p.runtime.all_min) ?? '—'}</div>
        </div>
        {p.runtime.unrecorded > 0 && <div className="text-xs text-ink-500">{p.runtime.unrecorded} titles have no runtime recorded. Series runtimes are not totalled.</div>}
        <div className="ml-auto">
          <Segmented
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All steps' },
              { value: 'essential', label: 'Essential only' },
            ]}
          />
        </div>
      </div>
      <ol className="space-y-2">
        {mods.map((m) => (
          <li key={m.id} className={`card p-3.5 flex gap-3 items-start ${m.completed_at ? 'opacity-70' : ''}`}>
            <button
              onClick={() => toggle.mutate({ mid: m.id, done: !m.completed_at })}
              className={`size-6 rounded-md border shrink-0 flex items-center justify-center mt-0.5 ${m.completed_at ? 'bg-emerald-500/80 border-emerald-500' : 'border-black/[0.18] hover:border-black/[0.3]'}`}
              aria-label={m.completed_at ? `Mark ${m.name} as not done` : `Mark ${m.name} as done`}
              aria-pressed={!!m.completed_at}
            >
              {m.completed_at && <Check className="size-4" />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-ink-500 tabular-nums text-sm">{m.seq}.</span>
                <Link to={`/e/${m.entity_id}`} className="font-medium hover:text-brand-soft">
                  {m.name}
                </Link>
                <span className="chip">{TYPE_META[m.type]?.label}</span>
                <span className={`chip ${m.priority === 'essential' ? 'text-brand-soft' : m.priority === 'recommended' ? 'text-amber-700' : ''}`}>{m.priority}</span>
                {m.release_date && <span className="text-xs text-ink-500">{fmtDate(m.release_date)}</span>}
                {m.runtime_min && <span className="text-xs text-ink-500">{fmtRuntime(m.runtime_min)}</span>}
              </div>
              {m.why && <p className="text-sm text-ink-400 mt-0.5">{m.why}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
