import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Section } from '../components/ui.jsx';
import Quiz from '../components/Quiz.jsx';

const TIER = { minimum: 'Short path', full: 'Complete path' };

export default function Learn() {
  useTitle('Learning Paths');
  const { data, isLoading, error } = useApi('/paths');
  return (
    <div>
      <PageHeader title="Learning paths" intro="Guided watch orders and reading lists. Each step explains why it matters. Tick steps off as you go; your progress is saved in this app." />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data?.map((p) => {
          const pct = p.module_count ? Math.round((100 * p.completed_count) / p.module_count) : 0;
          return (
            <Link key={p.id} to={`/learn/${p.id}`} className="card p-4 hover:border-black/[0.135] flex flex-col">
              <div className="flex items-center gap-2">
                <GraduationCap className="size-4 text-brand-soft" />
                <span className="text-xs text-ink-400">{TIER[p.tier] ?? p.tier}</span>
                <span className="ml-auto text-xs text-ink-500">{p.module_count} steps</span>
              </div>
              <h2 className="font-semibold mt-1.5">{p.title}</h2>
              <p className="text-sm text-ink-400 mt-1 flex-1">{p.description}</p>
              <div className="h-1.5 bg-black/[0.03] rounded mt-3 overflow-hidden">
                <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-[11px] text-ink-500 mt-1">{pct}% complete</div>
            </Link>
          );
        })}
      </div>
      <Section title="Test yourself">
        <Quiz />
      </Section>
    </div>
  );
}
