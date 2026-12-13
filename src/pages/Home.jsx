import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shuffle, GraduationCap, ShieldAlert, Gem, Orbit, ArrowRight, Network, BookOpen } from 'lucide-react';
import { api, useApi } from '../lib/api.js';
import { useContinuities, useTitle, useMeta } from '../lib/hooks.js';
import { CardRow } from '../components/EntityCard.jsx';
import { Loading, ErrorState, Section, fmtDate } from '../components/ui.jsx';

const STARTS = [
  { to: '/learn/path-start-from-zero', icon: GraduationCap, title: 'New to Marvel?', text: 'Start with a short watch path and plain-language explainers.' },
  { to: '/doomsday', icon: ShieldAlert, title: 'Getting ready for Doomsday', text: 'Official cast, what to watch first, and the setups so far.' },
  { to: '/objects', icon: Gem, title: 'The Infinity Stones', text: 'Who held each Stone, when, and what happened to it.' },
  { to: '/concepts', icon: Orbit, title: 'The multiverse, explained', text: 'Variants, branches, incursions and the Sacred Timeline.' },
  { to: '/relationships', icon: Network, title: 'How everyone connects', text: 'An interactive map of families, teams, enemies and creators.' },
  { to: '/stories', icon: BookOpen, title: 'Story breakdowns', text: 'Infinity War and Endgame, broken into chapters.' },
];

export default function Home() {
  useTitle(null);
  const { data, isLoading, error } = useApi('/home');
  const { data: me } = useApi('/me');
  const meta = useMeta();
  const conts = useContinuities();
  const nav = useNavigate();

  async function surprise() {
    const r = await api('/random');
    if (r?.id) nav(`/e/${r.id}`);
  }

  return (
    <div>
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl border border-black/[0.07] p-6 md:p-10 bg-white shadow-[var(--shadow-card)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-gradient-to-br from-brand/20 via-amber-300/20 to-transparent blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-40 size-[360px] rounded-full bg-gradient-to-tr from-indigo-400/20 via-sky-300/15 to-transparent blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand/[0.08] px-3 py-1 text-xs font-medium text-brand-soft mb-4">
            <span className="size-1.5 rounded-full bg-brand" /> An unofficial guide to Marvel on screen
          </div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight font-display leading-[1.05]">
            Follow every story, character and <span className="bg-gradient-to-r from-brand to-amber-500 bg-clip-text text-transparent">connection.</span>
          </h1>
          <p className="mt-4 text-ink-300 md:text-lg">
            Films and series from the MCU, the Fox X-Men and Fantastic Four, Sony’s Spider-Man films, Spider-Verse and more. Each universe stays separate, except where the films cross over on screen.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/learn" className="btn btn-primary">
              Start learning <ArrowRight className="size-4" />
            </Link>
            <Link to="/timelines" className="btn">
              Explore the timelines
            </Link>
            <button className="btn" onClick={surprise}>
              <Shuffle className="size-4" /> Surprise me
            </button>
          </div>
        </div>
        {meta?.counts && (
          <dl className="relative mt-8 grid grid-cols-3 sm:grid-cols-6 gap-3 max-w-3xl">
            {[
              ['character', 'Characters'],
              ['movie', 'Films'],
              ['series', 'Series'],
              ['object', 'Objects'],
              ['event', 'Events'],
              ['universe', 'Universes'],
            ].map(([k, l]) => (
              <div key={k} className="rounded-xl bg-ink-900/80 border border-black/[0.06] px-3 py-2.5">
                <dd className="text-2xl font-bold tabular-nums">{meta.counts[k] ?? 0}</dd>
                <dt className="text-[11px] text-ink-500">{l}</dt>
              </div>
            ))}
          </dl>
        )}
      </motion.section>

      <Section title="Where do you want to start?">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STARTS.map((s) => (
            <Link key={s.to} to={s.to} className="card p-4 flex gap-3.5 hover:border-brand/30 hover:-translate-y-0.5 group">
              <span className="size-10 rounded-xl bg-brand/[0.08] flex items-center justify-center shrink-0 group-hover:bg-brand group-hover:text-white transition-colors text-brand-soft">
                <s.icon className="size-5" />
              </span>
              <div>
                <div className="font-medium group-hover:text-brand-soft">{s.title}</div>
                <div className="text-sm text-ink-400">{s.text}</div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {me?.continueLearning?.length > 0 && (
        <Section title="Continue learning">
          <div className="grid gap-3 sm:grid-cols-2">
            {me.continueLearning.map((p) => (
              <Link key={p.id} to={`/learn/${p.id}`} className="card p-4 hover:border-black/[0.135]">
                <div className="font-medium">{p.title}</div>
                <div className="h-1.5 bg-black/[0.03] rounded mt-2 overflow-hidden">
                  <div className="h-full bg-brand" style={{ width: `${(100 * p.done) / p.total}%` }} />
                </div>
                <div className="text-xs text-ink-400 mt-1.5">
                  {p.done}/{p.total} done{p.next ? ` · Next: ${p.next.name}` : ''}
                </div>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {data && (
        <>
          <Section title="Featured characters" action={<Link to="/characters" className="text-sm text-brand-soft">All characters</Link>}>
            <CardRow items={data.characters} continuities={conts} />
          </Section>
          <Section title="Films" action={<Link to="/movies" className="text-sm text-brand-soft">All films</Link>}>
            <CardRow items={data.movies} continuities={conts} />
          </Section>
          <Section title="Objects and artifacts" action={<Link to="/objects" className="text-sm text-brand-soft">All objects</Link>}>
            <CardRow items={data.objects} continuities={conts} />
          </Section>
          <Section title="Major events" action={<Link to="/events" className="text-sm text-brand-soft">All events</Link>}>
            <CardRow items={data.events} continuities={conts} />
          </Section>
          <Section title="Concepts explained" action={<Link to="/concepts" className="text-sm text-brand-soft">All concepts</Link>}>
            <CardRow items={data.concepts} continuities={conts} />
          </Section>
          <Section title="Teams and organizations">
            <CardRow items={data.organizations} continuities={conts} />
          </Section>
        </>
      )}

      {me?.recent?.length > 0 && (
        <Section title="Recently viewed">
          <div className="flex flex-wrap gap-2">
            {me.recent.slice(0, 12).map((r) => (
              <Link key={r.id} to={`/e/${r.id}`} className="chip hover:text-ink-100 !py-1">
                {r.name}
              </Link>
            ))}
          </div>
        </Section>
      )}

      {data?.movies?.some((m) => m.release_status !== 'released') && (
        <Section title="Upcoming (officially announced)">
          <ul className="text-sm text-ink-300 space-y-1">
            {data.movies
              .filter((m) => m.release_status !== 'released')
              .map((m) => (
                <li key={m.id}>
                  <Link className="hover:text-brand-soft" to={`/e/${m.id}`}>
                    {m.name}
                  </Link>{' '}
                  {m.release_date && m.release_date < new Date().toISOString().slice(0, 10)
                    ? ` · was scheduled for ${fmtDate(m.release_date)}. Release status not yet updated here; check official sources.`
                    : ` · scheduled for ${fmtDate(m.release_date)} (dates can change)`}
                </li>
              ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
