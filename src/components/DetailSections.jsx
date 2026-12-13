// Type-specific sections rendered on the entity detail page.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, CircleCheck, CircleX, Workflow } from 'lucide-react';
import { Thumb, actorName } from './EntityCard.jsx';
import { Section, SpoilerGuard, EntityLink, ConfidenceBadge, Segmented, fmtDate, fmtRuntime, Note, TheoryLabel } from './ui.jsx';

const Facts = ({ rows }) => {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!shown.length) return null;
  return (
    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 card p-4">
      {shown.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11px] uppercase tracking-wider text-ink-500">{k}</dt>
          <dd className="text-sm text-ink-100">{v}</dd>
        </div>
      ))}
    </dl>
  );
};

const ref = (r) => (r ? <EntityLink id={r.id} name={r.name} /> : null);

const APPEARANCE_LABEL = { main: 'Main role', support: 'Supporting', cameo: 'Cameo', credits: 'Credits scene', variant: 'Variant', flashback: 'Flashback', voice: 'Voice role', archival: 'Archival footage' };

export function CharacterFacts({ s }) {
  const c = s.character;
  return (
    <Facts
      rows={[
        ['Played by', c.actor],
        ['Real name', c.real_name],
        ['Species', ref(c.species)],
        ['Born', [c.birth, c.birthplace].filter(Boolean).join(' · ')],
        ['Status', c.status ? `${c.status[0].toUpperCase()}${c.status.slice(1)}` : null],
        ['First appearance', ref(c.first_appearance)],
        ['Most recent appearance', ref(c.last_appearance)],
        ['Variant of', ref(c.variant_of)],
      ]}
    />
  );
}

export function CharacterJourney({ s }) {
  const [order, setOrder] = useState('release');
  const items = [...(s.journey ?? [])].sort((a, b) =>
    order === 'release' ? String(a.release_date ?? '9999').localeCompare(String(b.release_date ?? '9999')) : (a.chrono_order ?? 9999) - (b.chrono_order ?? 9999) || (a.story_year ?? 0) - (b.story_year ?? 0)
  );
  if (!items.length) return null;
  return (
    <Section
      title="Journey across films and series"
      action={
        <Segmented
          label="Order"
          options={[
            { value: 'release', label: 'Release order' },
            { value: 'chrono', label: 'Story order' },
          ]}
          value={order}
          onChange={setOrder}
        />
      }
    >
      <ol className="relative border-l border-black/[0.09] ml-2 space-y-4">
        {items.map((a) => (
          <li key={a.id} className="ml-5 flex gap-3">
            <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-brand" />
            <Link to={`/e/${a.production_id}`} tabIndex={-1} aria-hidden="true" className="shrink-0">
              <Thumb src={a.poster_url} alt="" label={a.production_name} className="w-10 h-[3.75rem]" />
            </Link>
            <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <EntityLink id={a.production_id} name={a.production_name} className="font-medium" />
              <span className="text-xs text-ink-400">{fmtDate(a.release_date)}</span>
              <span className="chip">{APPEARANCE_LABEL[a.appearance_type] ?? a.appearance_type}</span>
              {a.is_variant ? <span className="chip text-violet-700">Variant</span> : null}
              {a.is_flashback ? <span className="chip">Flashback</span> : null}
              <ConfidenceBadge level={a.confidence} />
            </div>
            {a.actor && <div className="text-xs text-ink-400">Played by {a.actor}</div>}
            <SpoilerGuard level={1}>
              {a.doing && <p className="text-sm text-ink-300 mt-1">{a.doing}</p>}
              {a.changes && (
                <p className="text-sm text-ink-400 mt-1">
                  <span className="text-ink-500">What changes:</span> {a.changes}
                </p>
              )}
            </SpoilerGuard>
            </div>
          </li>
        ))}
      </ol>
      {order === 'chrono' && <p className="text-xs text-ink-500 mt-3">Story order is approximate for some titles.</p>}
    </Section>
  );
}

export function Memberships({ rows, title = 'Teams and affiliations', memberSide = false }) {
  if (!rows?.length) return null;
  return (
    <Section title={title}>
      <div className="grid gap-2 sm:grid-cols-2">
        {rows.map((m) => (
          <div key={m.id} className="card p-3">
            <div className="flex items-center justify-between gap-2">
              {memberSide ? <EntityLink id={m.member_id} name={m.member_name} className="font-medium" /> : <EntityLink id={m.org_id} name={m.org_name} className="font-medium" />}
              <ConfidenceBadge level={m.confidence} />
            </div>
            {m.role && <div className="text-xs text-ink-400">{m.role}</div>}
            <div className="text-xs text-ink-400 mt-1">
              {m.joined_name && (
                <>
                  Joins in <EntityLink id={m.joined_production_id} name={m.joined_name} />
                </>
              )}
              {m.left_name && (
                <>
                  {' '}
                  · leaves or is lost in <EntityLink id={m.left_production_id} name={m.left_name} />
                </>
              )}
            </div>
            {m.status_note && <div className="text-xs text-ink-500 mt-1">{m.status_note}</div>}
          </div>
        ))}
      </div>
    </Section>
  );
}

export function HeldObjects({ rows }) {
  if (!rows?.length) return null;
  return (
    <Section title="Objects held">
      <ul className="space-y-1.5">
        {rows.map((h) => (
          <li key={h.id} className="text-sm">
            <EntityLink id={h.object_id} name={h.object_name} className="font-medium" /> <span className="text-ink-400">· {h.story_period}</span>
            {h.production_name && <span className="text-ink-500"> · {h.production_name}</span>}
            <SpoilerGuard level={1}>
              <span className="text-ink-300 block">{h.how}</span>
            </SpoilerGuard>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function ProductionFacts({ s, type }) {
  const p = s.production;
  if (!p) return null;
  return (
    <Facts
      rows={[
        ['Released', p.release_status === 'released' ? fmtDate(p.release_date) : null],
        ['Scheduled', p.release_status !== 'released' ? `${fmtDate(p.release_date)} (${p.release_status})` : null],
        ['Ended', type === 'series' && p.end_date ? fmtDate(p.end_date) : null],
        ['Runtime', fmtRuntime(p.runtime_min)],
        ['Directed by', p.director],
        ['Studio', p.studio],
        ['Platform', p.platform],
        ['Phase', p.phase],
        ['Saga', p.saga],
        ['Set in', p.story_period],
        ['Seasons', p.season_count],
        ['Format', p.kind?.startsWith('animated') ? 'Animated' : 'Live action'],
      ]}
    />
  );
}

export function Seasons({ seasons }) {
  if (!seasons?.length) return null;
  return (
    <Section title="Seasons and episodes">
      <div className="space-y-4">
        {seasons.map((season) => (
          <div key={season.id} className="card p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Season {season.number}</h3>
              <span className="text-xs text-ink-400">{fmtDate(season.release_date)}</span>
            </div>
            {season.summary && <p className="text-sm text-ink-300 mt-1">{season.summary}</p>}
            {season.episodes?.length ? (
              <ol className="mt-3 divide-y divide-black/[0.07]">
                {season.episodes.map((ep) => (
                  <li key={ep.id} className="py-2 flex gap-3">
                    <span className="text-ink-500 tabular-nums w-6 shrink-0">{ep.number}</span>
                    <div className="min-w-0">
                      <EntityLink id={ep.id} name={ep.name} className="font-medium" />
                      <span className="text-xs text-ink-500 ml-2">{fmtDate(ep.release_date)}</span>
                      <SpoilerGuard level={ep.spoiler_level}>
                        <p className="text-sm text-ink-400">{ep.summary}</p>
                      </SpoilerGuard>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-ink-500 mt-2">No episode guide for this season yet. It is on the research backlog.</p>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

export function EpisodeNav({ s }) {
  const ep = s.episode;
  if (!ep) return null;
  return (
    <>
      <Facts
        rows={[
          ['Series', <EntityLink key="s" id={ep.series_id} name={ep.series_name} />],
          ['Season / episode', `S${ep.season_number} · E${ep.number}`],
          ['Released', fmtDate(ep.release_date)],
          ['Set in', ep.story_period],
        ]}
      />
      <div className="flex justify-between mt-3 gap-2">
        {ep.previous ? (
          <Link to={`/e/${ep.previous.id}`} className="btn">
            <ChevronLeft className="size-4" /> {ep.previous.name}
          </Link>
        ) : (
          <span />
        )}
        {ep.next && (
          <Link to={`/e/${ep.next.id}`} className="btn">
            {ep.next.name} <ChevronRight className="size-4" />
          </Link>
        )}
      </div>
    </>
  );
}

export function Cast({ cast }) {
  if (!cast?.length) return null;
  return (
    <Section title="Characters in this title">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {cast.map((a) => (
          <Link key={a.id} to={`/e/${a.character_id}`} className="card p-3 hover:border-black/[0.135] flex gap-3 min-w-0">
            <Thumb src={a.photo_url} alt={a.actor ? `Photo of ${actorName(a.actor)}, who plays ${a.character_name}` : a.character_name} label={a.character_name} className="w-14 h-[4.5rem]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium leading-snug">{a.character_name}</span>
                <span className="chip shrink-0">{APPEARANCE_LABEL[a.appearance_type] ?? a.appearance_type}</span>
              </div>
              {a.actor && <div className="text-xs text-ink-400">Played by {a.actor}</div>}
              <SpoilerGuard level={1}>
                <div className="text-xs text-ink-300 mt-1 line-clamp-2">{a.doing}</div>
              </SpoilerGuard>
            </div>
          </Link>
        ))}
      </div>
    </Section>
  );
}

const PRIORITY = { essential: 'text-brand-soft', recommended: 'text-amber-700', optional: 'text-ink-400' };

export function WatchLinks({ s, id }) {
  const chart = id && (
    <Link to={`/watch-flow?t=${encodeURIComponent(id)}`} className="btn text-xs !py-1">
      <Workflow className="size-3.5" /> See it in the flow chart
    </Link>
  );
  if (!s.prerequisites?.length && !s.leadsTo?.length) {
    return chart ? (
      <Section title="What to watch before and after" action={chart}>
        <p className="text-sm text-ink-500">No curated links yet. The flow chart shows what was released before and after this title.</p>
      </Section>
    ) : null;
  }
  return (
    <Section title="What to watch before and after" action={chart}>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h3 className="text-sm text-ink-400 mb-2">Watch first</h3>
          {s.prerequisites?.length ? (
            <ul className="space-y-2">
              {s.prerequisites.map((p) => (
                <li key={p.id} className="card p-3">
                  <div className="flex items-center gap-2">
                    <EntityLink id={p.from_id} name={p.name} className="font-medium" />
                    <span className={`text-xs ${PRIORITY[p.priority] ?? ''}`}>{p.priority}</span>
                  </div>
                  {p.note && <p className="text-xs text-ink-400 mt-0.5">{p.note}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-500">Works as a starting point.</p>
          )}
        </div>
        <div>
          <h3 className="text-sm text-ink-400 mb-2">Leads to</h3>
          {s.leadsTo?.length ? (
            <ul className="space-y-2">
              {s.leadsTo.map((p) => (
                <li key={p.id} className="card p-3">
                  <div className="flex items-center gap-2">
                    <ArrowRight className="size-3.5 text-ink-500" />
                    <EntityLink id={p.to_id} name={p.name} className="font-medium" />
                  </div>
                  {p.note && <p className="text-xs text-ink-400 mt-0.5">{p.note}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-500">No follow-up recorded yet.</p>
          )}
        </div>
      </div>
    </Section>
  );
}

export function CameoList({ rows, title = 'Cameos and credits scenes' }) {
  if (!rows?.length) return null;
  return (
    <Section title={title}>
      <ul className="space-y-2">
        {rows.map((c) => (
          <li key={c.id} className="card p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip">{c.kind}</span>
              <span className="font-medium">{c.title}</span>
              {c.production_name && <span className="text-xs text-ink-400">in {c.production_name}</span>}
              <span className={`chip ${c.resolution === 'unresolved' ? 'text-amber-700' : 'text-emerald-700'}`}>{c.resolution === 'unresolved' ? 'Not yet paid off' : `Paid off${c.resolution && c.resolution !== 'resolved' ? `: ${c.resolution}` : ''}`}</span>
            </div>
            <SpoilerGuard level={c.spoiler_level ?? 2}>
              <p className="text-sm text-ink-300 mt-1">{c.description}</p>
              {c.significance && <p className="text-xs text-ink-400 mt-1">Why it matters: {c.significance}</p>}
              {c.setup_for_id && (
                <p className="text-xs text-ink-400 mt-1">
                  Sets up: <EntityLink id={c.setup_for_id} name={c.setup_name} />
                </p>
              )}
            </SpoilerGuard>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function SimpleLinks({ title, rows, extra }) {
  if (!rows?.length) return null;
  return (
    <Section title={title}>
      <div className="flex flex-wrap gap-2">
        {rows.map((r) => (
          <Link key={r.id} to={`/e/${r.id}`} className="chip !py-1 hover:text-ink-100">
            {r.name}
            {extra?.(r) && <span className="text-ink-500"> · {extra(r)}</span>}
          </Link>
        ))}
      </div>
    </Section>
  );
}

export function StoryChapters({ chapters }) {
  if (!chapters?.length) return <p className="text-sm text-ink-400">No chapter breakdown for this title yet. It is on the research backlog.</p>;
  return (
    <ol className="space-y-4">
      {chapters.map((c) => (
        <li key={c.id} className="card p-4 md:p-5" id={c.id}>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-brand-soft tabular-nums">Chapter {c.seq}</span>
            {c.story_period && <span className="chip">{c.story_period}</span>}
            {c.location && (
              <Link to={`/e/${c.location.id}`} className="chip hover:text-ink-100">
                <MapPin className="size-3" /> {c.location.name}
              </Link>
            )}
            <ConfidenceBadge level={c.confidence} />
          </div>
          <h3 className="font-semibold text-lg">{c.title}</h3>
          <SpoilerGuard level={c.spoiler_level}>
            <p className="prose-body mt-1">{c.summary}</p>
            {c.bullets?.length > 0 && (
              <ul className="list-disc ml-5 mt-2 text-sm text-ink-300 space-y-0.5">
                {c.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
            <div className="grid sm:grid-cols-3 gap-3 mt-3 text-sm">
              {c.previous_context && (
                <div className="bg-black/[0.025] rounded-lg p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-ink-500">Before this</div>
                  <div className="text-ink-300">{c.previous_context}</div>
                </div>
              )}
              {c.changes && (
                <div className="bg-black/[0.025] rounded-lg p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-ink-500">What changes</div>
                  <div className="text-ink-300">{c.changes}</div>
                </div>
              )}
              {c.next_up && (
                <div className="bg-black/[0.025] rounded-lg p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-ink-500">Leads to</div>
                  <div className="text-ink-300">{c.next_up}</div>
                </div>
              )}
            </div>
            {c.why && <p className="text-xs text-ink-400 mt-2">Why it matters: {c.why}</p>}
            {c.entities?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {c.entities.map((e) => (
                  <Link key={e.id} to={`/e/${e.id}`} className="chip hover:text-ink-100">
                    {e.name}
                  </Link>
                ))}
              </div>
            )}
          </SpoilerGuard>
        </li>
      ))}
    </ol>
  );
}

export function OwnershipChain({ rows, note }) {
  if (!rows?.length) return note ? <Note>{note}</Note> : null;
  return (
    <Section title="Who held it, and when">
      <ol className="relative border-l border-black/[0.09] ml-2 space-y-4">
        {rows.map((h) => (
          <li key={h.id} className="ml-5">
            <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full" style={{ background: h.holder_accent ?? '#7a849c' }} />
            <div className="flex flex-wrap items-center gap-2">
              {h.holder_id ? <EntityLink id={h.holder_id} name={h.holder_name} className="font-medium" /> : <span className="font-medium text-ink-200">{h.holder_label}</span>}
              {h.story_period && <span className="chip">{h.story_period}</span>}
              {h.timeline_branch && <span className="chip text-violet-700">{h.timeline_branch}</span>}
              <ConfidenceBadge level={h.confidence} />
            </div>
            <div className="text-xs text-ink-400 mt-0.5">
              {h.production_name && (
                <>
                  Seen in <EntityLink id={h.production_id} name={h.production_name} />
                </>
              )}
              {h.location_name && (
                <>
                  {' '}
                  · at <EntityLink id={h.location_id} name={h.location_name} />
                </>
              )}
            </div>
            <SpoilerGuard level={1}>
              <p className="text-sm text-ink-300 mt-0.5">{h.how}</p>
            </SpoilerGuard>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function ObjectFacts({ s }) {
  const o = s.object;
  return (
    <Facts
      rows={[
        ['Category', o.category],
        ['Form', o.form],
        ['What it does', o.function],
        ['Origin', o.origin],
        ['Made by', ref(o.creator)],
        ['Material', o.material],
        ['Contains', ref(o.contains)],
        ['Held inside', o.contained_in?.length ? o.contained_in.map((c, i) => <span key={c.id}>{i > 0 && ', '}{ref(c)}</span>) : null],
        ['Limits', o.limitations],
        ['Status now', o.status],
      ]}
    />
  );
}

export function OrgFacts({ s }) {
  const o = s.organization;
  return (
    <Facts
      rows={[
        ['Kind', o.kind],
        ['Purpose', o.purpose],
        ['Founded by', ref(o.founder)],
        ['Based in', ref(o.base)],
        ['Status', o.status],
      ]}
    />
  );
}

export function EventFacts({ s }) {
  const ev = s.event;
  return (
    <>
      <Facts
        rows={[
          ['Type', ev.event_type],
          ['When (in the story)', ev.story_date],
          ['Where', ref(ev.location)],
          ['Shown in', ref(ev.production)],
        ]}
      />
      <SpoilerGuard level={1} className="mt-3">
        <div className="grid md:grid-cols-2 gap-3">
          {ev.cause && (
            <div className="card p-3">
              <div className="text-[11px] uppercase tracking-wider text-ink-500">Cause</div>
              <p className="text-sm text-ink-200">{ev.cause}</p>
            </div>
          )}
          {ev.outcome && (
            <div className="card p-3">
              <div className="text-[11px] uppercase tracking-wider text-ink-500">Outcome</div>
              <p className="text-sm text-ink-200">{ev.outcome}</p>
            </div>
          )}
        </div>
      </SpoilerGuard>
    </>
  );
}

export function EventPhases({ phases }) {
  if (!phases?.length) return null;
  return (
    <Section title="How it unfolds">
      <SpoilerGuard level={2}>
        <ol className="space-y-2">
          {phases.map((p) => (
            <li key={p.id} className="card p-3 flex gap-3">
              <span className="text-brand-soft font-semibold tabular-nums">{p.seq}</span>
              <div>
                <div className="font-medium">{p.title}</div>
                <p className="text-sm text-ink-300">{p.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </SpoilerGuard>
    </Section>
  );
}

export function TechFacts({ s }) {
  const t = s.technology;
  return (
    <>
      <Facts
        rows={[
          ['Kind', t.kind === 'experiment' ? 'Experiment' : 'Technology'],
          ['Category', t.category],
          ['Created by', ref(t.creator)],
          ['Purpose', t.purpose],
          ['How it works (on screen)', t.how_it_works],
          ['What it can do', t.capabilities],
          ['Limits', t.limitations],
        ]}
      />
      {t.real_vs_fiction && (
        <div className="mt-3">
          <Note>
            <strong className="font-medium">Real science and fiction: </strong>
            {t.real_vs_fiction}
          </Note>
        </div>
      )}
    </>
  );
}

export function Comparable({ rows, selfId }) {
  const others = rows?.filter((r) => r.id !== selfId) ?? [];
  if (!others.length) return null;
  return (
    <Section title="Compare with similar technology">
      <div className="overflow-x-auto card">
        <table className="w-full text-sm">
          <thead className="text-left text-ink-400 text-xs">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Can do</th>
              <th className="p-3">Limits</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.07]">
            {others.map((r) => (
              <tr key={r.id}>
                <td className="p-3 align-top">
                  <EntityLink id={r.id} name={r.name} />
                </td>
                <td className="p-3 align-top text-ink-300">{r.capabilities}</td>
                <td className="p-3 align-top text-ink-400">{r.limitations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export function PowerFacts({ s }) {
  const p = s.power;
  return <Facts rows={[['Category', p.category], ['Where it comes from', p.acquisition], ['Limits', p.limitations]]} />;
}
export function MagicFacts({ s }) {
  const m = s.magic;
  return <Facts rows={[['Kind', m.kind], ['Purpose', m.purpose], ['Cost and limits', m.limitations]]} />;
}
export function SpeciesFacts({ s }) {
  const x = s.species;
  return <Facts rows={[['Kind', x.kind], ['Homeworld', ref(x.homeworld)], ['Biology', x.biology], ['Culture', x.culture]]} />;
}
export function LocationFacts({ s }) {
  const l = s.location;
  return <Facts rows={[['Type', l.location_type], ['Part of', ref(l.parent)], ['Status', l.status]]} />;
}

export function ConceptBody({ s }) {
  const k = s.concept;
  return (
    <div className="space-y-3">
      {k.analogy && (
        <div className="card p-4 border-sky-500/20">
          <div className="text-[11px] uppercase tracking-wider text-sky-700 mb-1">Think of it like this</div>
          <p className="prose-body">{k.analogy}</p>
        </div>
      )}
      {k.marvel_rule && (
        <div className="card p-4">
          <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-1">How it works in the films</div>
          <p className="prose-body">{k.marvel_rule}</p>
        </div>
      )}
      {k.real_science && (
        <div className="card p-4">
          <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-1">Real-world science</div>
          <p className="prose-body">{k.real_science}</p>
        </div>
      )}
      {k.misunderstandings?.length > 0 && (
        <div className="card p-4">
          <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-1">Common misunderstandings</div>
          <ul className="list-disc ml-5 text-sm text-ink-300 space-y-1">
            {k.misunderstandings.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function TheoryBody({ s }) {
  const t = s.theory;
  const forE = s.evidence?.filter((e) => e.stance === 'for') ?? [];
  const against = s.evidence?.filter((e) => e.stance === 'against') ?? [];
  return (
    <div className="space-y-4">
      <Note tone="warn">
        This is a fan theory, not a fact. <TheoryLabel label={t.label} /> Last checked against official announcements: {t.last_checked ?? 'unknown'}.
      </Note>
      {t.explanation && <p className="prose-body">{t.explanation}</p>}
      <div className="grid md:grid-cols-2 gap-3">
        <div className="card p-4">
          <h3 className="flex items-center gap-1.5 font-medium text-emerald-700 mb-2">
            <CircleCheck className="size-4" /> Evidence for
          </h3>
          <ul className="space-y-1.5 text-sm text-ink-300">{forE.length ? forE.map((e) => <li key={e.id}>{e.text}</li>) : <li className="text-ink-500">None recorded.</li>}</ul>
        </div>
        <div className="card p-4">
          <h3 className="flex items-center gap-1.5 font-medium text-rose-700 mb-2">
            <CircleX className="size-4" /> Evidence against / open questions
          </h3>
          <ul className="space-y-1.5 text-sm text-ink-300">{against.length ? against.map((e) => <li key={e.id}>{e.text}</li>) : <li className="text-ink-500">None recorded.</li>}</ul>
        </div>
      </div>
    </div>
  );
}

export function UniverseBody({ s, continuity }) {
  return (
    <>
      {continuity && (
        <Facts
          rows={[
            ['Kind', continuity.kind],
            ['Designation', continuity.designation],
            ['About the designation', continuity.designation_note],
          ]}
        />
      )}
      <SimpleLinks title="Films and series" rows={s.productions} extra={(r) => r.release_date?.slice(0, 4)} />
      <SimpleLinks title="Characters" rows={s.characters} />
      {s.crossovers?.length > 0 && (
        <Section title="Documented crossovers and variants">
          <ul className="space-y-1.5 text-sm">
            {s.crossovers.map((x, i) => (
              <li key={i}>
                <EntityLink id={x.from_id} name={x.from_name} /> <span className="text-ink-500">{x.label ?? x.relation}</span> <EntityLink id={x.to_id} name={x.to_name} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
