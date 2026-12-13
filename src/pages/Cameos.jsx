import { useState } from 'react';
import { useApi, qs } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { Loading, ErrorState, PageHeader, Empty } from '../components/ui.jsx';
import { CameoList } from '../components/DetailSections.jsx';

export default function Cameos() {
  useTitle('Cameos & Post-Credits');
  const [kind, setKind] = useState('');
  const [resolution, setResolution] = useState('');
  const [q, setQ] = useState('');
  const { data, isLoading, error } = useApi(`/cameos${qs({ kind, resolution, q })}`, { keepPrevious: true });
  return (
    <div>
      <PageHeader
        title="Cameos & post-credits scenes"
        intro="Teases, surprise appearances and credits scenes, and whether a later film or series has paid them off. Descriptions stay hidden until your spoiler setting allows them."
      >
        {data && <span className="text-sm text-ink-400">{data.length} entries</span>}
      </PageHeader>
      <div className="flex flex-wrap gap-2 mb-5">
        <input className="input max-w-xs" placeholder="Filter by title or film…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter" />
        <select className="input !w-auto" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Kind">
          <option value="">All kinds</option>
          <option value="mid-credits">Mid-credits</option>
          <option value="post-credits">Post-credits</option>
          <option value="cameo">Cameo</option>
          <option value="surprise">Surprise appearance</option>
        </select>
        <select className="input !w-auto" value={resolution} onChange={(e) => setResolution(e.target.value)} aria-label="Status">
          <option value="">Paid off or not</option>
          <option value="resolved">Paid off</option>
          <option value="unresolved">Not yet paid off</option>
        </select>
      </div>
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {data && (data.length ? <CameoList rows={data} title="" /> : <Empty>No cameos match.</Empty>)}
    </div>
  );
}
