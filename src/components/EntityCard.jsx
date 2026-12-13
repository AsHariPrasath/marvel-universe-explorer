import { useState } from 'react';
import { Link } from 'react-router-dom';
import Illustration from './Illustration.jsx';
import { FactBadge, fmtDate } from './ui.jsx';
import { TYPE_META } from '../config/nav.js';
import { useAppStore } from '../store.js';

export const isProduction = (e) => e.type === 'movie' || e.type === 'series';

export function EntityImage({ e, className = '', iconSize }) {
  const [failed, setFailed] = useState(false);
  if (e.image_url && !e.image_is_illustration && !failed) {
    // Character "images" are photos of the actor (TMDB profile), so say so in the alt text.
    const profile = e.image_kind === 'profile';
    const actor = e.actor ? actorName(e.actor) : null;
    const alt = profile ? `Photo of ${actor ?? 'the actor'}, who plays ${e.name}` : `Poster: ${e.name}`;
    return (
      <figure className={`relative overflow-hidden bg-ink-850 ${className}`}>
        <img src={e.image_url} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`absolute inset-0 size-full object-cover ${profile ? 'object-[50%_20%]' : ''}`} referrerPolicy="no-referrer" />
        {e.image_attribution && <figcaption className="absolute bottom-1.5 right-1.5 text-[9px] text-white/90 bg-black/55 backdrop-blur-sm px-1.5 py-0.5 rounded">{e.image_attribution}</figcaption>}
      </figure>
    );
  }
  return <Illustration id={e.id} type={e.type} name={e.name} accent={e.accent ?? e.obj_color} className={className} iconSize={iconSize} />;
}

// "Mark Ruffalo (Edward Norton in The Incredible Hulk)" -> "Mark Ruffalo"
export const actorName = (s) => String(s ?? '').replace(/\s*\(.*\)\s*/g, '').trim();

// TMDB serves fixed widths; ask for a small one for thumbnails.
export const sizedImage = (url, size = 'w185') => (url && /^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+\//.test(url) ? url.replace(/\/t\/p\/[a-z0-9]+\//, `/t/p/${size}/`) : url);

// Small square/portrait image with a letter fallback, used in lists (cast, journey, flow chart).
export function Thumb({ src: rawSrc, alt, label, className = 'w-10 h-14', round = false, size = 'w185' }) {
  const [failed, setFailed] = useState(false);
  const src = sizedImage(rawSrc, size);
  const shape = round ? 'rounded-full' : 'rounded-md';
  if (!src || failed) {
    return (
      <div aria-hidden="true" className={`${className} ${shape} shrink-0 grid place-items-center bg-ink-850 text-ink-400 text-sm font-semibold`}>
        {String(label ?? '?').trim().charAt(0).toUpperCase()}
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`${className} ${shape} shrink-0 object-cover object-[50%_20%] bg-ink-850`} />;
}

function meta(e) {
  if (e.type === 'movie' || e.type === 'series') return [fmtDate(e.release_date), e.release_status && e.release_status !== 'released' ? e.release_status : null].filter(Boolean).join(' · ');
  if (e.type === 'character') return e.actor ? `Played by ${e.actor}` : e.subtitle;
  return e.subtitle;
}

export default function EntityCard({ e, compact = false, continuities }) {
  const spoiler = useAppStore((s) => s.spoilerLevel);
  const hideSummary = (e.spoiler_level ?? 0) > spoiler;
  const cont = continuities?.find((c) => c.id === e.continuity_id);
  if (compact) {
    return (
      <Link to={`/e/${e.id}`} className="card flex items-center gap-3 p-2 min-w-0 hover:border-black/[0.135] transition-colors">
        <EntityImage e={e} className="size-12 rounded-lg shrink-0" iconSize="size-5" />
        <div className="min-w-0">
          <div className="font-medium truncate">{e.name}</div>
          <div className="text-xs text-ink-400 truncate">{meta(e) ?? TYPE_META[e.type]?.label}</div>
        </div>
      </Link>
    );
  }
  return (
    <Link to={`/e/${e.id}`} className="card group overflow-hidden flex flex-col hover:border-black/[0.135] hover:-translate-y-0.5 transition-all">
      <EntityImage e={e} className={`${isProduction(e) ? 'aspect-[2/3]' : 'aspect-[16/10]'} w-full`} />
      <div className="p-3.5 flex flex-col gap-1.5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug group-hover:text-brand-soft transition-colors">{e.name}</h3>
        </div>
        <div className="text-xs text-ink-400">{meta(e)}</div>
        <p className={`text-sm text-ink-300 line-clamp-3 ${hideSummary ? 'italic text-ink-500' : ''}`}>{hideSummary ? 'Summary hidden by your spoiler setting.' : e.summary}</p>
        <div className="mt-auto pt-2 flex flex-wrap gap-1.5">
          {cont && (
            <span className="chip" style={{ borderColor: `${cont.color}55`, color: cont.color }}>
              {cont.short_name}
            </span>
          )}
          {e.fact_status && e.fact_status !== 'confirmed' && <FactBadge status={e.fact_status} />}
          {e.char_status === 'deceased' && <span className="chip text-ink-400">Deceased</span>}
        </div>
      </div>
    </Link>
  );
}

export function CardGrid({ items, continuities, compact }) {
  return (
    <div
      className={
        compact
          ? 'grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : items.length && items.every(isProduction)
            ? 'grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
            : 'grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
      }
    >
      {items.map((e) => (
        <EntityCard key={e.id} e={e} compact={compact} continuities={continuities} />
      ))}
    </div>
  );
}

export function CardRow({ items, continuities }) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
      {items.map((e) => (
        <div key={e.id} className={`${isProduction(e) ? 'w-48' : 'w-60'} shrink-0 snap-start`}>
          <EntityCard e={e} continuities={continuities} />
        </div>
      ))}
    </div>
  );
}
