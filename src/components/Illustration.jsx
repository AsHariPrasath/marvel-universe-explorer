// Generated abstract artwork used when no licensed image is available.
// It is always labelled "Illustration" so nobody mistakes it for a movie still.
import Icon from './Icon.jsx';
import { TYPE_META } from '../config/nav.js';

const PALETTE = ['#e0483d', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#65a30d', '#f97316', '#6366f1'];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export default function Illustration({ id = '', type, name = '', accent, className = '', showLabel = true, iconSize = 'size-8' }) {
  const h = hash(id || name);
  const a = accent || PALETTE[h % PALETTE.length];
  const b = PALETTE[(h >> 4) % PALETTE.length];
  const cx = 20 + (h % 60);
  const cy = 15 + ((h >> 8) % 50);
  const r = 30 + ((h >> 12) % 40);
  const gid = `g${h}`;
  const initials = name
    .replace(/[^A-Za-z0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${a}14, ${b}10)` }} role="img" aria-label={`Illustration for ${name}. Not an official image.`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id={gid} cx={`${cx}%`} cy={`${cy}%`} r="80%">
            <stop offset="0%" stopColor={a} stopOpacity="0.35" />
            <stop offset="60%" stopColor={b} stopOpacity="0.1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${gid})`} />
        <circle cx={cx} cy={cy} r={r / 2} fill="none" stroke={a} strokeOpacity="0.3" strokeWidth="0.6" />
        <circle cx={100 - cx / 2} cy={100 - cy / 2} r={r / 3} fill="none" stroke={b} strokeOpacity="0.25" strokeWidth="0.5" />
        <path d={`M0 ${60 + (h % 30)} Q 50 ${(h >> 3) % 100} 100 ${40 + ((h >> 6) % 40)}`} stroke={a} strokeOpacity="0.22" strokeWidth="0.8" fill="none" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className="rounded-2xl bg-white/80 shadow-sm p-2.5 backdrop-blur-sm">
          <Icon name={TYPE_META[type]?.icon} className={iconSize} style={{ color: a }} />
        </span>
        {initials && <span className="text-xs font-semibold tracking-widest text-ink-400/70">{initials}</span>}
      </div>
      {showLabel && <span className="absolute bottom-1.5 right-1.5 text-[9px] uppercase tracking-wider bg-white/80 text-ink-500 px-1.5 py-0.5 rounded">Illustration</span>}
    </div>
  );
}
