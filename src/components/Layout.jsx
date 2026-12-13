import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { Menu, X, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NAV_GROUPS, MOBILE_TABS } from '../config/nav.js';
import { useAppStore, SPOILER_LEVELS } from '../store.js';
import Icon from './Icon.jsx';
import SearchBox from './SearchBox.jsx';
import { STATIC_SITE } from '../lib/api.js';

function Brand({ collapsed }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 px-2 py-1" aria-label="Universe Explorer home">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-8 rounded-lg" />
      {!collapsed && (
        <div className="leading-tight">
          <div className="font-semibold tracking-tight">Universe Explorer</div>
          <div className="text-[10px] text-ink-500 uppercase tracking-wider">Unofficial fan guide</div>
        </div>
      )}
    </Link>
  );
}

function NavList({ collapsed, onNavigate }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-4">
      {NAV_GROUPS.map((g) => (
        <div key={g.label}>
          {!collapsed && <div className="px-3 mb-1 text-[10px] uppercase tracking-[0.18em] text-ink-500">{g.label}</div>}
          <ul className="flex flex-col gap-0.5">
            {g.items.filter((it) => !(STATIC_SITE && it.path === '/admin')).map((it) => (
              <li key={it.path}>
                <NavLink
                  to={it.path}
                  end={it.path === '/'}
                  onClick={onNavigate}
                  title={collapsed ? it.label : undefined}
                  className={({ isActive }) =>
                    `relative flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${isActive ? 'bg-brand/[0.08] text-brand-soft font-medium before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-full before:bg-brand' : 'text-ink-400 hover:text-ink-100 hover:bg-black/[0.04]'} ${collapsed ? 'justify-center' : ''}`
                  }
                >
                  <Icon name={it.icon} className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{it.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SpoilerSelect() {
  const level = useAppStore((s) => s.spoilerLevel);
  const set = useAppStore((s) => s.setSpoilerLevel);
  return (
    <label className="flex items-center gap-2 text-xs text-ink-400">
      <span className="hidden lg:inline">Spoilers</span>
      <select className="input !w-auto !py-1.5 !text-xs" value={level} onChange={(e) => set(Number(e.target.value))} aria-label="Spoiler level">
        {SPOILER_LEVELS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Layout() {
  const collapsed = !useAppStore((s) => s.sidebarOpen);
  const toggle = useAppStore((s) => s.toggleSidebar);
  const reduceMotion = useAppStore((s) => s.reduceMotion);
  const [mobileOpen, setMobileOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMobileOpen(false);
  }, [loc.pathname]);

  return (
    <div className={`min-h-screen ${reduceMotion ? 'reduce-motion' : ''}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className={`hidden md:flex fixed inset-y-0 left-0 z-30 flex-col border-r border-black/[0.07] bg-white ${collapsed ? 'w-16' : 'w-60'} transition-[width]`}>
        <div className="flex items-center justify-between p-3">
          <Brand collapsed={collapsed} />
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4">
          <NavList collapsed={collapsed} />
        </div>
        <button onClick={toggle} className="m-2 btn justify-center" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-ink-100/30 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl border-r border-black/[0.09] flex flex-col">
            <div className="flex items-center justify-between p-3">
              <Brand />
              <button className="btn !p-1.5" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-6">
              <NavList onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className={`${collapsed ? 'md:pl-16' : 'md:pl-60'} transition-[padding]`}>
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-black/[0.07]">
          <div className="flex items-center gap-2 px-3 md:px-6 py-2.5">
            <button className="md:hidden btn !p-2" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="size-4" />
            </button>
            <SearchBox className="flex-1 max-w-2xl" />
            <SpoilerSelect />
          </div>
        </header>
        <main id="main" className="px-4 md:px-8 py-6 pb-28 md:pb-12 max-w-[1400px]">
          <Outlet />
        </main>
        <footer className="px-4 md:px-8 pb-24 md:pb-8 text-xs text-ink-500 max-w-[1400px] space-y-1">
          <p>Universe Explorer is an unofficial, non-commercial fan guide. It is not affiliated with, endorsed by or sponsored by Marvel, Disney, Sony or 20th Century Studios. Character and title names belong to their owners.</p>
          <p>
            Summaries are original. Posters and actor photos come from TMDB where available; a character’s photo is of the actor who plays them. This product uses the TMDB API but is not endorsed or certified by TMDB. Artwork marked “Illustration” is generated and is not an official image. See each page’s Sources tab for where facts come from, and the <Link to="/coverage" className="underline">coverage page</Link> for what is still missing.
          </p>
        </footer>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-black/[0.09] grid grid-cols-4 pb-[env(safe-area-inset-bottom)]" aria-label="Quick">
        {MOBILE_TABS.map((t) => (
          <NavLink key={t.path} to={t.path} end={t.path === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[10px] ${isActive ? 'text-brand-soft font-medium' : 'text-ink-400'}`}>
            <Icon name={t.icon} className="size-5" />
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
