import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Network, Scale, Trash2 } from 'lucide-react';
import { api, useApi, useApiMutation } from '../lib/api.js';
import { useContinuities, useTitle } from '../lib/hooks.js';
import { useAppStore } from '../store.js';
import { EntityImage } from '../components/EntityCard.jsx';
import Sources from '../components/Sources.jsx';
import { ShareButton, FavoriteButton } from '../components/Actions.jsx';
import { Loading, ErrorState, Tabs, FactBadge, ConfidenceBadge, ContinuityBadge, TypeBadge, Section, SpoilerGuard, Note, EntityLink, TheoryLabel } from '../components/ui.jsx';
import * as D from '../components/DetailSections.jsx';
import { TYPE_META } from '../config/nav.js';
import { relLabel } from '../config/relations.js';

function Connections({ connections, id }) {
  const groups = useMemo(() => {
    const m = new Map();
    for (const c of connections) {
      const key = relLabel(c.relation, c.direction);
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(c);
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [connections]);
  if (!connections.length) return <p className="text-sm text-ink-400">No connections recorded yet.</p>;
  return (
    <div>
      <div className="mb-4">
        <Link to={`/relationships?focus=${id}`} className="btn">
          <Network className="size-4" /> Open in the relationship map
        </Link>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {groups.map(([label, rows]) => (
          <div key={label} className="card p-3.5">
            <h3 className="text-xs uppercase tracking-wider text-ink-400 mb-2">
              {label} <span className="text-ink-600">{rows.length}</span>
            </h3>
            <ul className="space-y-1">
              {rows.map((c) => (
                <li key={c.id} className="text-sm flex flex-wrap items-center gap-1.5">
                  <EntityLink id={c.other.id} name={c.other.name} />
                  <span className="text-[11px] text-ink-500">{TYPE_META[c.other.type]?.label}</span>
                  {c.label && <span className="text-xs text-ink-400">· {c.label}</span>}
                  <ConfidenceBadge level={c.confidence} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function Notes({ id }) {
  const { data } = useApi(`/me/state/${id}`);
  const [text, setText] = useState('');
  const add = useApiMutation((body) => api(`/me/notes/${id}`, { method: 'POST', body: { body } }), ['/me']);
  const del = useApiMutation((nid) => api(`/me/notes/${nid}`, { method: 'DELETE' }), ['/me']);
  return (
    <div className="space-y-3 max-w-2xl">
      <p className="text-sm text-ink-400">Private notes, stored only in this app’s local database.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) add.mutate(text, { onSuccess: () => setText('') });
        }}
        className="space-y-2"
      >
        <textarea className="input min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a note…" aria-label="New note" maxLength={5000} />
        <button className="btn btn-primary" disabled={!text.trim() || add.isPending}>
          Save note
        </button>
      </form>
      {data?.notes?.map((n) => (
        <div key={n.id} className="card p-3 flex gap-3">
          <p className="text-sm whitespace-pre-wrap flex-1">{n.body}</p>
          <button className="text-ink-500 hover:text-rose-700" onClick={() => del.mutate(n.id)} aria-label="Delete note">
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function WatchStatus({ id }) {
  const { data } = useApi(`/me/state/${id}`);
  const set = useApiMutation((status) => api(`/me/watch/${id}`, { method: 'PUT', body: { status } }), ['/me']);
  return (
    <select className="input !w-auto" value={data?.watch ?? ''} onChange={(e) => set.mutate(e.target.value || null)} aria-label="Watch status">
      <option value="">Not tracked</option>
      <option value="planned">Plan to watch</option>
      <option value="watching">Watching</option>
      <option value="watched">Watched</option>
    </select>
  );
}

function Overview({ d, full = false, onMore }) {
  const { entity: e, sections: s } = d;
  const t = e.type;
  return (
    <div className="space-y-2">
      {!full && (
        <SpoilerGuard level={Math.min(e.spoiler_level ?? 0, 1)}>
          <p className="prose-body text-base md:text-lg text-ink-100">{e.summary}</p>
        </SpoilerGuard>
      )}
      <div className="pt-3">
        {t === 'character' && <D.CharacterFacts s={s} />}
        {(t === 'movie' || t === 'series') && <D.ProductionFacts s={s} type={t} />}
        {t === 'episode' && <D.EpisodeNav s={s} />}
        {t === 'object' && <D.ObjectFacts s={s} />}
        {(t === 'organization' || t === 'team') && <D.OrgFacts s={s} />}
        {t === 'event' && <D.EventFacts s={s} />}
        {t === 'technology' && <D.TechFacts s={s} />}
        {t === 'power' && <D.PowerFacts s={s} />}
        {t === 'magic' && <D.MagicFacts s={s} />}
        {t === 'species' && <D.SpeciesFacts s={s} />}
        {t === 'location' && <D.LocationFacts s={s} />}
        {t === 'concept' && <D.ConceptBody s={s} />}
        {t === 'theory' && <D.TheoryBody s={s} />}
        {t === 'universe' && <D.UniverseBody s={s} continuity={d.continuity} />}
      </div>
      {t === 'character' && s.character?.origin && (
        <Section title="Origin">
          <p className="prose-body">{s.character.origin}</p>
        </Section>
      )}
      {t === 'character' && s.character?.status_note && (
        <SpoilerGuard level={2}>
          <p className="text-sm text-ink-400 mt-2">Status: {s.character.status_note}</p>
        </SpoilerGuard>
      )}
      {t === 'character' && s.doomsday?.length > 0 && (
        <div className="mt-4">
          <Note>
            {s.doomsday.map((x) => (
              <span key={x.id}>
                {x.status === 'official' ? 'Officially announced' : 'Reported, not confirmed,'} for <Link to="/doomsday" className="underline">Avengers: Doomsday</Link>
                {x.announced_on ? ` (${x.announced_on})` : ''}. {x.note}
              </span>
            ))}
          </Note>
        </div>
      )}
      {!full && (t === 'movie' || t === 'series') && <D.WatchLinks s={s} id={e.id} />}
      {!full && t === 'object' && <D.OwnershipChain rows={s.ownership} note={s.ownership_note} />}
      {!full && t === 'series' && <D.Seasons seasons={s.seasons} />}
      {!full && (
        <div className="pt-6">
          <button className="btn" onClick={onMore}>
            See the full record in Deep dive
          </button>
        </div>
      )}
      {full && <FullSections d={d} />}
    </div>
  );
}

function FullSections({ d }) {
  const { entity: e, sections: s } = d;
  const t = e.type;
  return (
    <>
      {t === 'character' && <D.CharacterJourney s={s} />}
      {t === 'character' && <D.Memberships rows={s.memberships} />}
      {t === 'character' && <D.HeldObjects rows={s.held} />}
      {t === 'series' && <D.Seasons seasons={s.seasons} />}
      {(t === 'movie' || t === 'series') && <D.WatchLinks s={s} id={e.id} />}
      {(t === 'movie' || t === 'series' || t === 'episode') && <D.Cast cast={s.cast} />}
      {t === 'object' && <D.OwnershipChain rows={s.ownership} note={s.ownership_note} />}
      {(t === 'organization' || t === 'team') && <D.Memberships rows={s.members} title="Members over time" memberSide />}
      {t === 'event' && <D.EventPhases phases={s.phases} />}
      {t === 'technology' && <D.Comparable rows={s.comparable} selfId={e.id} />}
      {t === 'species' && <D.SimpleLinks title="Characters of this species" rows={s.members} />}
      {t === 'location' && <D.SimpleLinks title="Places within" rows={s.children} />}
      {t === 'location' && <D.SimpleLinks title="Objects seen here" rows={s.objectsHere} />}
      {(t === 'movie' || t === 'series') && <D.SimpleLinks title="Events in this title" rows={s.events} />}
      {(t === 'movie' || t === 'series') && <D.SimpleLinks title="Objects in this title" rows={s.objects} />}
      {(t === 'movie' || t === 'series' || t === 'episode') && <D.CameoList rows={s.cameos} />}
      {s.cameoMentions?.length > 0 && t !== 'movie' && t !== 'series' && <D.CameoList rows={s.cameoMentions} title="Cameos and teases" />}
      {s.theories?.length > 0 && (
        <Section title="Fan theories about this">
          <div className="flex flex-wrap gap-2">
            {s.theories.map((th) => (
              <Link key={th.id} to={`/e/${th.id}`} className="card px-3 py-2 text-sm hover:border-black/[0.135] flex items-center gap-2">
                {th.name} <TheoryLabel label={th.label} />
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

export default function Detail() {
  const { id } = useParams();
  const { data: d, isLoading, error } = useApi(`/entities/${id}`);
  const conts = useContinuities();
  const beginner = useAppStore((s) => s.beginnerMode);
  const [tab, setTab] = useState('overview');
  useTitle(d?.entity?.name);

  useEffect(() => {
    setTab(beginner ? 'beginner' : 'overview');
    api(`/me/viewed/${id}`, { method: 'POST' }).catch(() => {});
  }, [id, beginner]);

  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} title={error.status === 404 ? 'No entry with this id' : undefined} />;
  const e = d.entity;
  const s = d.sections;
  const chapters = s.chapters?.length && (e.type === 'movie' || e.type === 'series') ? s.chapters : null;
  const isProd = e.type === 'movie' || e.type === 'series' || e.type === 'episode';
  const hero = d.media.find((m) => m.is_primary && m.link_status !== 'broken' && !m.is_illustration);
  const tabs = [
    { id: 'overview', label: 'Quick view' },
    { id: 'beginner', label: 'Beginner' },
    { id: 'deep', label: 'Deep dive' },
    chapters && { id: 'story', label: 'Story breakdown', count: chapters.length },
    { id: 'connections', label: 'Connections', count: d.connections.length },
    { id: 'sources', label: 'Sources', count: d.sources.length },
    { id: 'notes', label: 'My notes' },
  ].filter(Boolean);

  return (
    <article>
      <div className="grid md:grid-cols-[280px_1fr] gap-6 mb-6">
        <EntityImage
          e={{ ...e, image_url: hero?.url, image_attribution: hero?.attribution, image_kind: hero?.kind, actor: s.character?.actor }}
          className={`${e.type === 'movie' || e.type === 'series' ? 'aspect-[2/3] max-w-[180px] sm:max-w-[240px] md:max-w-[280px] shadow-lg' : hero?.kind === 'profile' ? 'aspect-[4/5] max-w-[200px] sm:max-w-[240px] md:max-w-[280px] shadow-lg' : 'aspect-[16/10] max-h-56 md:max-h-none md:aspect-[4/5]'} w-full rounded-2xl border border-black/[0.07]`}
          iconSize="size-14"
        />
        <div className="flex flex-col gap-3 min-w-0">
          <div className="text-xs uppercase tracking-[0.2em] text-brand-soft">
            <Link to={TYPE_META[e.type]?.path ?? '/'} className="hover:underline">
              {TYPE_META[e.type]?.plural}
            </Link>
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight font-display">{e.name}</h1>
          {e.subtitle && <div className="text-ink-300">{e.subtitle}</div>}
          {d.aliases.length > 0 && <div className="text-sm text-ink-400">Also known as: {d.aliases.join(', ')}</div>}
          <div className="flex flex-wrap gap-1.5">
            <TypeBadge type={e.type} />
            <ContinuityBadge id={e.continuity_id} continuities={conts} />
            <FactBadge status={e.fact_status} />
            <ConfidenceBadge level={e.confidence} />
            <span className={`chip ${e.verification_status === 'verified' ? 'text-emerald-700' : e.verification_status === 'needs-review' ? 'text-amber-700' : 'text-ink-400'}`} title="Editorial review status">
              {e.verification_status === 'verified' ? 'Verified' : e.verification_status === 'needs-review' ? 'Needs review' : 'Editorial'}
            </span>
          </div>
          {d.continuity?.description && <p className="text-xs text-ink-500 max-w-2xl">Universe: {d.continuity.name}. {d.continuity.description}</p>}
          <div className="flex flex-wrap gap-2 mt-1">
            <FavoriteButton id={e.id} />
            {isProd && <WatchStatus id={e.id} />}
            <ShareButton title={e.name} />
            <Link className="btn" to={`/compare?ids=${e.id}`}>
              <Scale className="size-4" /> Compare
            </Link>
          </div>
          {e.verification_status === 'needs-review' && <Note tone="warn">Some details here have not been fully checked yet. Treat them with care.</Note>}
          {s.production && s.production.release_status !== 'released' && s.production.release_date && s.production.release_date < new Date().toISOString().slice(0, 10) && (
            <Note tone="warn">The scheduled date ({s.production.release_date}) has passed, but this entry has not been updated with the release yet. Check official sources; an update is waiting in the review queue.</Note>
          )}
          {e.fact_status === 'announced' && <Note>This title has been announced but not released. Only officially announced details are listed, and they can change.</Note>}
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'overview' && <Overview d={d} onMore={() => setTab('deep')} />}
      {tab === 'beginner' && (
        <div className="space-y-4 max-w-3xl">
          <div className="card p-5">
            <div className="text-[11px] uppercase tracking-wider text-sky-700 mb-1">In plain words</div>
            <SpoilerGuard level={Math.min(e.spoiler_level ?? 0, 1)}>
              <p className="prose-body text-base">{e.beginner || e.summary}</p>
            </SpoilerGuard>
          </div>
          {e.type === 'character' && s.character?.first_appearance && (
            <p className="text-sm text-ink-300">
              First seen in <EntityLink id={s.character.first_appearance.id} name={s.character.first_appearance.name} />. {s.character.actor && `Played by ${s.character.actor}.`}
            </p>
          )}
          {e.type === 'concept' && <D.ConceptBody s={s} />}
          {isProd && <D.WatchLinks s={s} id={e.id} />}
          <p className="text-sm text-ink-400">
            Want more detail? Open <button className="underline" onClick={() => setTab('deep')}>Deep dive</button>, or <button className="underline" onClick={() => setTab('overview')}>Quick view</button> for the key facts.
          </p>
        </div>
      )}
      {tab === 'deep' && (
        <div className="space-y-4">
          <SpoilerGuard level={e.spoiler_level ?? 2}>
            {e.deep_dive ? <p className="prose-body max-w-3xl whitespace-pre-line">{e.deep_dive}</p> : <p className="text-sm text-ink-400">No deep-dive write-up yet. The sections below cover the detailed records.</p>}
          </SpoilerGuard>
          <Overview d={d} full />
        </div>
      )}
      {tab === 'story' && chapters && (
        <div>
          <p className="text-sm text-ink-400 mb-4 max-w-3xl">
            An original, chapter-by-chapter summary of the story. Chapters above your spoiler level stay hidden until you reveal them. Change the level at the top of the page.
          </p>
          <D.StoryChapters chapters={chapters} />
        </div>
      )}
      {tab === 'connections' && <Connections connections={d.connections} id={e.id} />}
      {tab === 'sources' && (
        <div className="space-y-4 max-w-3xl">
          <Sources sources={d.sources} />
          {d.verification.length > 0 && (
            <Section title="Verification log">
              <ul className="text-sm space-y-1">
                {d.verification.map((v, i) => (
                  <li key={i} className="text-ink-300">
                    <span className="chip mr-2">{v.status}</span>
                    {v.note} <span className="text-ink-500">· {v.verified_by} · {String(v.verified_at).slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {d.media.length > 0 && (
            <Section title="Images">
              <ul className="text-sm space-y-1">
                {d.media.map((m) => (
                  <li key={m.id} className="text-ink-300">
                    {m.kind}: {m.attribution ?? 'No attribution'} {m.license_note && <span className="text-ink-500">· {m.license_note}</span>}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <p className="text-xs text-ink-500">Spotted a mistake? An editor can fix it and record the source in the Admin area.</p>
        </div>
      )}
      {tab === 'notes' && <Notes id={e.id} />}
    </article>
  );
}
