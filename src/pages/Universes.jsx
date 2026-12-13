import { Link } from 'react-router-dom';
import { useApi } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Note, Section } from '../components/ui.jsx';

export default function Universes() {
  useTitle('Universes');
  const { data: conts, isLoading, error } = useApi('/continuities');
  const { data: tl } = useApi('/timeline?mode=multiverse');
  return (
    <div>
      <PageHeader
        title="Universes and continuities"
        intro="Marvel films and series come from several separate continuities. Here they are kept apart: a character in one continuity is not the same as a character with the same name in another, unless a film shows a crossover."
      />
      <Note>
        Universe numbers (such as Earth-616 or Earth-838) are shown only when a film or series uses them on screen. Otherwise a note says where the number comes from.
      </Note>
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      <div className="grid gap-4 md:grid-cols-2 mt-6">
        {conts?.map((c) => (
          <Link key={c.id} to={`/e/uni-${c.id}`} className="card p-5 hover:border-black/[0.135] transition-colors" style={{ borderLeft: `3px solid ${c.color}` }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-lg">{c.name}</h2>
              {c.designation && <span className="chip !whitespace-normal max-w-full" style={{ color: c.color }}>{c.designation}</span>}
            </div>
            <div className="text-xs text-ink-400 mt-0.5">{c.kind}</div>
            <p className="text-sm text-ink-300 mt-2">{c.description}</p>
            {c.designation_note && <p className="text-xs text-ink-500 mt-2">{c.designation_note}</p>}
            <div className="text-xs text-ink-400 mt-3">
              {c.production_count} titles · {c.character_count} characters
            </div>
          </Link>
        ))}
      </div>
      {tl?.crossovers?.length > 0 && (
        <Section title="Documented crossovers between continuities">
          <p className="text-sm text-ink-400 mb-3">These are the only links between universes, and each one is shown on screen.</p>
          <ul className="card divide-y divide-black/[0.07]">
            {tl.crossovers
              .filter((x) => x.from_cont !== x.to_cont)
              .map((x) => (
                <li key={x.id} className="p-3 text-sm flex flex-wrap gap-1.5 items-center">
                  <Link to={`/e/${x.from_id}`} className="hover:text-brand-soft font-medium">
                    {x.from_name}
                  </Link>
                  <span className="chip">{x.from_cont}</span>
                  <span className="text-ink-500">{x.label ?? x.relation}</span>
                  <Link to={`/e/${x.to_id}`} className="hover:text-brand-soft font-medium">
                    {x.to_name}
                  </Link>
                  <span className="chip">{x.to_cont}</span>
                </li>
              ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
