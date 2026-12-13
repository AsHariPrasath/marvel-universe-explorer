// Small shared UI pieces: badges, loading/error states, headers, tabs, spoiler guard.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, TriangleAlert, Eye, Info } from 'lucide-react';
import { useAppStore } from '../store.js';
import { TYPE_META } from '../config/nav.js';

export const FACT_STYLES = {
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25', tip: 'Shown on screen or stated in official material.' },
  announced: { label: 'Officially announced', cls: 'bg-sky-500/10 text-sky-700 border-sky-500/25', tip: 'Announced by the studio; not yet released.' },
  reported: { label: 'Reported, unconfirmed', cls: 'bg-amber-500/10 text-amber-700 border-amber-500/25', tip: 'Reported by trade press; not officially confirmed.' },
  interpretation: { label: 'Interpretation', cls: 'bg-violet-500/10 text-violet-700 border-violet-500/25', tip: 'A reasonable reading of what is shown, not stated outright.' },
  theory: { label: 'Fan theory', cls: 'bg-fuchsia-500/10 text-fuchsia-700 border-fuchsia-500/25', tip: 'Speculation. Not a fact.' },
  unresolved: { label: 'Unresolved', cls: 'bg-amber-500/10 text-amber-700 border-amber-500/25', tip: 'Set up on screen but not yet answered.' },
  rumour: { label: 'Rumor', cls: 'bg-orange-500/10 text-orange-700 border-orange-500/25', tip: 'Unverified. Shown only for context.' },
  unknown: { label: 'Unknown', cls: 'bg-ink-500/20 text-ink-300 border-ink-500/30', tip: 'Not established on screen.' },
};

export function FactBadge({ status }) {
  if (!status) return null;
  const s = FACT_STYLES[status] ?? { label: status, cls: 'text-ink-300' };
  return (
    <span className={`chip ${s.cls}`} title={s.tip}>
      {s.label}
    </span>
  );
}

const CONF = { high: 'text-emerald-700', medium: 'text-amber-700', low: 'text-orange-700' };
export function ConfidenceBadge({ level }) {
  if (!level || level === 'high') return null;
  return (
    <span className={`chip ${CONF[level] ?? ''}`} title="How sure the editors are of this detail">
      {level} confidence
    </span>
  );
}

const THEORY = {
  speculation: 'bg-fuchsia-500/10 text-fuchsia-700',
  supported: 'bg-emerald-500/10 text-emerald-700',
  unresolved: 'bg-amber-500/10 text-amber-700',
  'fan-theory': 'bg-violet-500/10 text-violet-700',
  debunked: 'bg-rose-500/10 text-rose-700',
};
export function TheoryLabel({ label }) {
  if (!label) return null;
  return <span className={`chip ${THEORY[label] ?? ''}`}>{label === 'supported' ? 'Supported by evidence' : label.replace('-', ' ')}</span>;
}

export function ContinuityBadge({ id, continuities }) {
  if (!id) return null;
  const c = continuities?.find((x) => x.id === id);
  return (
    <span className="chip" style={c?.color ? { borderColor: `${c.color}55`, color: c.color } : undefined} title={c?.name}>
      {c?.short_name ?? id}
    </span>
  );
}

export function TypeBadge({ type }) {
  return <span className="chip text-ink-300">{TYPE_META[type]?.label ?? type}</span>;
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center gap-2 py-16 justify-center text-ink-400" role="status">
      <LoaderCircle className="size-5 animate-spin" /> {label}
    </div>
  );
}

export function ErrorState({ error, title = 'Something went wrong' }) {
  return (
    <div className="card p-6 flex gap-3 items-start text-rose-700 border-rose-500/20" role="alert">
      <TriangleAlert className="size-5 shrink-0 mt-0.5" />
      <div>
        <div className="font-medium">{title}</div>
        <div className="text-sm text-rose-700/80">{error?.message ?? String(error)}</div>
      </div>
    </div>
  );
}

export function Empty({ children }) {
  return <div className="text-ink-400 text-sm py-8 text-center">{children}</div>;
}

export function PageHeader({ title, intro, children, eyebrow }) {
  return (
    <header className="mb-6">
      {eyebrow && <div className="text-xs uppercase tracking-[0.2em] text-brand-soft mb-2">{eyebrow}</div>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight font-display">{title}</h1>
        {children}
      </div>
      {intro && <p className="mt-2 text-ink-300 max-w-3xl">{intro}</p>}
    </header>
  );
}

export function Section({ title, children, action, id }) {
  return (
    <section className="mt-8" id={id}>
      <div className="flex items-center justify-between mb-3 gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-black/[0.07] mb-5 -mx-1 px-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${value === t.id ? 'border-brand text-brand-soft font-medium' :'border-transparent text-ink-400 hover:text-ink-200'}`}
        >
          {t.label}
          {t.count != null && <span className="ml-1.5 text-xs text-ink-500">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="inline-flex rounded-lg border border-black/[0.06] bg-ink-850 p-0.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`px-2.5 py-1 text-xs rounded-md transition-colors ${value === o.value ? 'bg-white text-ink-100 font-medium shadow-sm' : 'text-ink-400 hover:text-ink-200'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Hides content above the user's chosen spoiler level until they click to reveal. */
export function SpoilerGuard({ level = 0, children, className = '' }) {
  const allowed = useAppStore((s) => s.spoilerLevel);
  const [revealed, setRevealed] = useState(false);
  if (level <= allowed || revealed) return <div className={className}>{children}</div>;
  return (
    <div className={`relative ${className}`}>
      <div className="spoiler-blur" aria-hidden="true">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <button className="btn text-xs" onClick={() => setRevealed(true)}>
          <Eye className="size-3.5" /> Spoiler ({level === 2 ? 'ending' : 'story'}). Click to reveal
        </button>
      </div>
    </div>
  );
}

export function Note({ children, tone = 'info' }) {
  const cls = tone === 'warn' ? 'border-amber-500/25 bg-amber-500/5 text-amber-800' : 'border-sky-500/20 bg-sky-500/5 text-sky-800';
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm flex gap-2.5 ${cls}`}>
      <Info className="size-4 shrink-0 mt-0.5 opacity-80" />
      <div>{children}</div>
    </div>
  );
}

export function EntityLink({ id, name, className = '' }) {
  if (!id) return <span className={className}>{name}</span>;
  return (
    <Link to={`/e/${id}`} className={`text-ink-100 hover:text-brand-soft underline decoration-black/[0.135] underline-offset-2 hover:decoration-brand-soft/60 ${className}`}>
      {name}
    </Link>
  );
}

export const fmtDate = (d) => {
  if (!d) return 'TBA';
  const [y, m, day] = d.split('-').map(Number);
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, day || 1)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: day ? 'numeric' : undefined, timeZone: 'UTC' });
};

export const fmtRuntime = (min) => {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};
