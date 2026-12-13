import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../lib/api.js';
import { TYPE_META } from '../config/nav.js';
import Icon from './Icon.jsx';

/** Global search with autocomplete. Enter opens the full results page. */
export default function SearchBox({ className = '' }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const nav = useNavigate();
  const ref = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api(`/search?q=${encodeURIComponent(q)}&limit=8&answer=0`, { signal: ctrl.signal })
        .then((d) => {
          setItems(d.results ?? []);
          setActive(-1);
        })
        .catch(() => {});
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        ref.current?.querySelector('input')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function go(path) {
    setOpen(false);
    setQ('');
    nav(path);
  }
  function submit(e) {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(`/e/${items[active].id}`);
    if (q.trim().length >= 2) {
      api('/me/search-history', { method: 'POST', body: { q } }).catch(() => {});
      go(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  }

  return (
    <form ref={ref} onSubmit={submit} className={`relative ${className}`} role="search">
      <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
      <input
        className="input !pl-9 !py-2"
        placeholder="Search characters, films, Stones…  ( / )"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setActive((a) => Math.min(items.length - 1, a + 1));
          if (e.key === 'ArrowUp') setActive((a) => Math.max(-1, a - 1));
          if (e.key === 'Escape') setOpen(false);
        }}
        aria-label="Search"
        aria-autocomplete="list"
        aria-expanded={open && items.length > 0}
      />
      {open && items.length > 0 && (
        <ul className="absolute left-0 right-0 mt-1 card !border-black/[0.09] !shadow-xl overflow-hidden z-40" role="listbox">
          {items.map((it, i) => (
            <li key={it.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(`/e/${it.id}`)}
                className={`w-full text-left flex items-center gap-3 px-3 py-2 ${i === active ? 'bg-black/[0.06]' : 'hover:bg-black/[0.03]'}`}
              >
                <Icon name={TYPE_META[it.type]?.icon} className="size-4 text-ink-400 shrink-0" />
                <span className="truncate">{it.name}</span>
                <span className="ml-auto text-xs text-ink-500 shrink-0">{TYPE_META[it.type]?.label}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="submit" className="w-full text-left px-3 py-2 text-sm text-brand-soft hover:bg-black/[0.03] border-t border-black/[0.07]">
              See all results for “{q}”
            </button>
          </li>
        </ul>
      )}
    </form>
  );
}
