import { Link } from 'react-router-dom';
import { ShieldAlert, Clock } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useTitle, useContinuities } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Section, Note, fmtDate, fmtRuntime, EntityLink, TheoryLabel, FactBadge } from '../components/ui.jsx';
import { CameoList } from '../components/DetailSections.jsx';
import { CardGrid } from '../components/EntityCard.jsx';
import Quiz from '../components/Quiz.jsx';

function CastCard({ c }) {
  return (
    <div className="card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-medium">{c.actor}</div>
          <div className="text-sm text-ink-300">{c.character_id ? <EntityLink id={c.character_id} name={c.entity_name ?? c.character_name} /> : c.character_name ?? 'Role not announced'}</div>
        </div>
        <FactBadge status={c.status === 'official' ? 'announced' : 'reported'} />
      </div>
      {c.last_appearance && (
        <div className="text-xs text-ink-400 mt-2">
          Last seen in <EntityLink id={c.last_appearance.id} name={c.last_appearance.name} /> ({c.last_appearance.release_date?.slice(0, 4)})
        </div>
      )}
      {c.note && <div className="text-xs text-ink-500 mt-1">{c.note}</div>}
      <div className="text-[11px] text-ink-500 mt-1.5">
        Source: {c.source_url && c.link_status === 'ok' ? (
          <a href={c.source_url} target="_blank" rel="noopener noreferrer" className="underline">
            {c.source_title}
          </a>
        ) : (
          c.source_title
        )}
        {c.announced_on && ` · ${c.announced_on}`}
      </div>
    </div>
  );
}

export default function Doomsday() {
  useTitle('Doomsday Preparation');
  const { data, isLoading, error } = useApi('/doomsday');
  const conts = useContinuities();
  const { data: me } = useApi('/me');
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const official = data.cast.filter((c) => c.status === 'official');
  const reported = data.cast.filter((c) => c.status !== 'official');
  const essentialMin = data.prerequisites.filter((p) => p.priority === 'essential').reduce((a, p) => a + (p.runtime_min ?? 0), 0);
  const days = data.film?.release_date ? Math.ceil((new Date(`${data.film.release_date}T00:00:00`) - new Date()) / 86400000) : null;

  return (
    <div>
      <PageHeader eyebrow="Preparation center" title="Getting ready for Avengers: Doomsday" intro="What has been officially announced, what to watch first, and which open storylines may matter. Announced facts, press reports and fan theories are kept apart and labelled.">
        <Link to="/learn/path-doomsday-minimum" className="btn btn-primary">
          Start the Doomsday watch path
        </Link>
      </PageHeader>

      <div className="grid md:grid-cols-3 gap-3">
        <div className="card p-4 md:col-span-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-5 text-brand-soft" />
            <Link to="/e/mov-doomsday" className="font-semibold text-lg hover:text-brand-soft">
              {data.film?.name}
            </Link>
            <FactBadge status={data.film?.fact_status} />
          </div>
          <p className="text-sm text-ink-300 mt-2">{data.film?.summary}</p>
          <div className="text-sm text-ink-400 mt-2">
            Scheduled release: {fmtDate(data.film?.release_date)} ({data.film?.release_status}). Release dates can change.
          </div>
        </div>
        <div className="card p-4 flex flex-col justify-center">
          <Clock className="size-5 text-ink-400" />
          {days != null && days > 0 ? (
            <>
              <div className="text-3xl font-semibold mt-1 tabular-nums">{days}</div>
              <div className="text-sm text-ink-400">days to the scheduled release</div>
            </>
          ) : (
            <div className="text-sm text-ink-300 mt-1">The scheduled date has passed. Check official sources for the current status.</div>
          )}
          {essentialMin > 0 && <div className="text-xs text-ink-500 mt-2">Essential viewing: about {fmtRuntime(essentialMin)}</div>}
        </div>
      </div>

      <Section title={`Officially announced cast (${official.length})`}>
        <Note>
          The March 2025 announcement named actors. The characters listed here come from each actor’s previous Marvel role and are not confirmed for this film. Only Robert Downey Jr. was announced by name as Doom.
        </Note>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">
          {official.map((c) => (
            <CastCard key={c.id} c={c} />
          ))}
        </div>
      </Section>

      {reported.length > 0 && (
        <Section title="Reported, not officially confirmed">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {reported.map((c) => (
              <CastCard key={c.id} c={c} />
            ))}
          </div>
        </Section>
      )}

      <Section title="What to watch first">
        <ol className="space-y-2">
          {data.prerequisites.map((p, i) => (
            <li key={p.id} className="card p-3 flex gap-3 items-start">
              <span className="text-ink-500 tabular-nums w-5">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <EntityLink id={p.from_id} name={p.name} className="font-medium" />
                  <span className={`chip ${p.priority === 'essential' ? 'text-brand-soft' : p.priority === 'recommended' ? 'text-amber-700' : ''}`}>{p.priority}</span>
                  <span className="text-xs text-ink-500">
                    {p.release_date?.slice(0, 4)} {p.runtime_min ? `· ${fmtRuntime(p.runtime_min)}` : ''}
                  </span>
                </div>
                {p.note && <p className="text-sm text-ink-400">{p.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <CameoList rows={data.setups} title="Setups and open threads" />

      <Section title="Concepts to understand">
        <CardGrid items={data.concepts} continuities={conts} compact />
      </Section>

      <Section title="Fan theories (speculation, not fact)">
        <div className="grid md:grid-cols-2 gap-2">
          {data.theories.map((t) => (
            <Link key={t.id} to={`/e/${t.id}`} className="card p-3 hover:border-black/[0.135]">
              <div className="flex items-center gap-2 justify-between">
                <span className="font-medium">{t.name}</span>
                <TheoryLabel label={t.label} />
              </div>
              <p className="text-sm text-ink-400 mt-1 line-clamp-2">{t.summary}</p>
              <div className="text-[11px] text-ink-500 mt-1">Last checked {t.last_checked}</div>
            </Link>
          ))}
        </div>
      </Section>

      {me?.revision?.length > 0 && (
        <Section title="Your revision list">
          <div className="flex flex-wrap gap-2">
            {me.revision.map((r) => (
              <Link key={r.id} to={`/e/${r.id}`} className="chip !py-1 hover:text-ink-100">
                {r.name}
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section title="Quick quiz">
        <Quiz limit={6} />
      </Section>
    </div>
  );
}
