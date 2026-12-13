import { ExternalLink, Clapperboard, BookMarked } from 'lucide-react';

const CATEGORY = {
  'on-screen': 'On screen',
  official: 'Official',
  reference: 'Reference',
  press: 'Press report',
  editorial: 'Editorial',
  metadata: 'Metadata',
};

/**
 * Lists the sources behind an entry. A URL is shown as a link only when the
 * link checker has confirmed it works (link_status = 'ok'); otherwise the source
 * shows as text with its link status.
 */
export default function Sources({ sources = [] }) {
  if (!sources.length) return <p className="text-sm text-ink-400">No sources recorded yet. This entry is on the research backlog.</p>;
  return (
    <ul className="space-y-2">
      {sources.map((s) => {
        const linkable = s.url && s.link_status === 'ok';
        return (
          <li key={s.id} className="card p-3 flex gap-3 items-start">
            {s.category === 'on-screen' ? <Clapperboard className="size-4 mt-0.5 text-ink-400 shrink-0" /> : <BookMarked className="size-4 mt-0.5 text-ink-400 shrink-0" />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {linkable ? (
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-brand-soft inline-flex items-center gap-1">
                    {s.title} <ExternalLink className="size-3.5" />
                  </a>
                ) : (
                  <span className="font-medium">{s.title}</span>
                )}
                <span className="chip">{CATEGORY[s.category] ?? s.category}</span>
                {s.is_official ? <span className="chip text-sky-700">Official</span> : null}
              </div>
              {s.publisher && <div className="text-xs text-ink-400">{s.publisher}</div>}
              {s.claim && <div className="text-sm text-ink-300 mt-1">Supports: {s.claim}</div>}
              {s.note && <div className="text-xs text-ink-400 mt-1">{s.note}</div>}
              {s.url && !linkable && (
                <div className="text-xs text-ink-500 mt-1">
                  {s.link_status === 'unchecked' ? 'Link not yet verified, so it is hidden.' : `Link hidden (status: ${s.link_status}).`}
                </div>
              )}
              {linkable && s.checked_at && <div className="text-[11px] text-ink-500 mt-1">Link verified {String(s.checked_at).slice(0, 10)}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
