import { useEffect } from 'react';
import { api, useApi, STATIC_SITE } from '../lib/api.js';
import { useTitle, useContinuities, useMeta } from '../lib/hooks.js';
import { useAppStore, SPOILER_LEVELS } from '../store.js';
import { PageHeader, Section, Segmented } from '../components/ui.jsx';

function Row({ title, hint, children }) {
  return (
    <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="font-medium">{title}</div>
        {hint && <div className="text-sm text-ink-400">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export default function Settings() {
  useTitle('Settings');
  const s = useAppStore();
  const conts = useContinuities();
  const meta = useMeta();
  const { data: saved } = useApi('/me/settings');

  // Mirror browser preferences into the local database so they survive a browser reset.
  useEffect(() => {
    const t = setTimeout(() => {
      api('/me/settings', { method: 'PUT', body: { spoilerLevel: s.spoilerLevel, beginnerMode: s.beginnerMode, reduceMotion: s.reduceMotion, defaultContinuity: s.defaultContinuity } }).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [s.spoilerLevel, s.beginnerMode, s.reduceMotion, s.defaultContinuity]);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" intro="Preferences are saved in your browser and in this app’s local database." />
      <div className="space-y-3">
        <Row title="Spoiler level" hint={SPOILER_LEVELS.find((x) => x.value === s.spoilerLevel)?.hint}>
          <Segmented label="Spoiler level" value={s.spoilerLevel} onChange={s.setSpoilerLevel} options={SPOILER_LEVELS.map((x) => ({ value: x.value, label: x.label }))} />
        </Row>
        <Row title="Beginner mode" hint="Open pages on the plain-language Beginner tab">
          <Segmented
            label="Beginner mode"
            value={s.beginnerMode}
            onChange={s.setBeginnerMode}
            options={[
              { value: true, label: 'On' },
              { value: false, label: 'Off' },
            ]}
          />
        </Row>
        <Row title="Reduce motion" hint="Turn off animations and transitions">
          <Segmented
            label="Reduce motion"
            value={s.reduceMotion}
            onChange={s.setReduceMotion}
            options={[
              { value: true, label: 'On' },
              { value: false, label: 'Off' },
            ]}
          />
        </Row>
        <Row title="Preferred universe" hint="Used as the default filter where a page offers one">
          <select className="input !w-auto max-w-full" value={s.defaultContinuity} onChange={(e) => s.setDefaultContinuity(e.target.value)} aria-label="Preferred universe">
            <option value="">No preference</option>
            {conts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Row>
      </div>
      <Section title="About this app">
        <div className="card p-4 text-sm text-ink-300 space-y-2">
          <p>Universe Explorer is an unofficial, non-commercial fan project. It is not affiliated with Marvel, Disney, Sony or 20th Century Studios.</p>
          <p>Poster metadata: {meta?.tmdb ? `TMDB configured. ${meta.tmdbNotice}` : 'TMDB not configured. Generated illustrations are used instead of posters.'}</p>
          {saved && Object.keys(saved).length > 0 && <p className="text-xs text-ink-500">{STATIC_SITE ? 'Saved in this browser' : 'Saved in the database'}{': '}{Object.keys(saved).join(', ')}</p>}
        </div>
      </Section>
    </div>
  );
}
