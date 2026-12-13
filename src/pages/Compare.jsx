import { useSearchParams, Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useTitle, useContinuities } from '../lib/hooks.js';
import { Loading, PageHeader, FactBadge, ContinuityBadge, Empty } from '../components/ui.jsx';
import { EntityImage } from '../components/EntityCard.jsx';
import { TYPE_META } from '../config/nav.js';

const summaryRows = (d) => {
  const s = d.sections;
  const rows = [['Type', TYPE_META[d.entity.type]?.label]];
  if (s.character) rows.push(['Played by', s.character.actor], ['Status', s.character.status], ['First appearance', s.character.first_appearance?.name], ['Appearances recorded', s.journey?.length]);
  if (s.production) rows.push(['Released', s.production.release_date], ['Runtime', s.production.runtime_min && `${s.production.runtime_min} min`], ['Director', s.production.director], ['Characters recorded', s.cast?.length]);
  if (s.object) rows.push(['Category', s.object.category], ['What it does', s.object.function], ['Holders recorded', s.ownership?.length]);
  if (s.technology) rows.push(['Category', s.technology.category], ['Can do', s.technology.capabilities], ['Limits', s.technology.limitations]);
  if (s.power) rows.push(['Category', s.power.category], ['Source', s.power.acquisition], ['Limits', s.power.limitations]);
  if (s.organization) rows.push(['Kind', s.organization.kind], ['Purpose', s.organization.purpose], ['Members recorded', s.members?.length]);
  rows.push(['Connections', d.connections.length], ['Sources', d.sources.length]);
  return rows;
};

export default function Compare() {
  useTitle('Compare');
  const [params, setParams] = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean).slice(0, 3);
  const conts = useContinuities();
  const { data, isLoading } = useApi(ids.length ? `/compare?ids=${ids.join(',')}` : null);
  const { data: picker } = useApi('/entities?sort=name&limit=1000');
  const add = (id) => id && !ids.includes(id) && setParams({ ids: [...ids, id].slice(0, 3).join(',') });
  const remove = (id) => setParams({ ids: ids.filter((x) => x !== id).join(',') });

  return (
    <div>
      <PageHeader title="Compare" intro="Put up to three characters, films, objects or other entries side by side." />
      {ids.length < 3 && (
        <select className="input max-w-md mb-5" value="" onChange={(e) => add(e.target.value)} aria-label="Add to comparison">
          <option value="">Add an entry to compare…</option>
          {picker?.items.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({TYPE_META[e.type]?.label})
            </option>
          ))}
        </select>
      )}
      {isLoading && <Loading />}
      {!ids.length && <Empty>Pick an entry to start.</Empty>}
      {data && (
        <div className={`grid gap-4 ${data.length === 1 ? 'md:grid-cols-1 max-w-md' : data.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
          {data.map((d) => (
            <div key={d.entity.id} className="card overflow-hidden">
              <div className="relative">
                <EntityImage e={d.entity} className="aspect-[16/9] w-full" />
                <button className="absolute top-2 right-2 btn !p-1.5" onClick={() => remove(d.entity.id)} aria-label={`Remove ${d.entity.name}`}>
                  <X className="size-4" />
                </button>
              </div>
              <div className="p-4">
                <Link to={`/e/${d.entity.id}`} className="font-semibold text-lg hover:text-brand-soft">
                  {d.entity.name}
                </Link>
                <div className="flex gap-1.5 mt-1">
                  <ContinuityBadge id={d.entity.continuity_id} continuities={conts} />
                  <FactBadge status={d.entity.fact_status} />
                </div>
                <p className="text-sm text-ink-300 mt-2">{d.entity.summary}</p>
                <dl className="mt-3 space-y-2">
                  {summaryRows(d)
                    .filter(([, v]) => v !== undefined && v !== null && v !== '')
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[11px] uppercase tracking-wider text-ink-500">{k}</dt>
                        <dd className="text-sm">{String(v)}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
