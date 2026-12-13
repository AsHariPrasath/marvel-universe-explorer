import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { api, useApi, useApiMutation } from '../lib/api.js';
import { useTitle, useContinuities, useMeta } from '../lib/hooks.js';
import { useAppStore } from '../store.js';
import { Loading, ErrorState, PageHeader, Tabs, Note, Empty } from '../components/ui.jsx';
import { TYPE_META } from '../config/nav.js';

const SEV = { error: 'text-rose-700', warning: 'text-amber-700', review: 'text-violet-700', info: 'text-sky-700' };

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-xs text-ink-400">{label}</span>
      {children}
    </label>
  );
}

function useForm(initial) {
  const [v, setV] = useState(initial);
  const bind = (k) => ({ value: v[k] ?? '', onChange: (e) => setV((s) => ({ ...s, [k]: e.target.value })) });
  return [v, bind, () => setV(initial), setV];
}

function Result({ m }) {
  if (m.error) return <p className="text-sm text-rose-700">{m.error.message}</p>;
  if (m.data) return <p className="text-sm text-emerald-700">Saved. {m.data.id && `id: ${m.data.id}`} {m.data.warning && <span className="text-amber-700">{m.data.warning}</span>} {m.data.possibleDuplicate && <span className="text-amber-700">Possible duplicate of {m.data.possibleDuplicate}</span>}</p>;
  return null;
}

function Validation() {
  const { data, isLoading, error, refetch, isFetching } = useApi('/admin/validation', { staleTime: 0 });
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        {Object.entries(data.counts).map(([k, n]) => (
          <span key={k} className={`chip ${SEV[k]}`}>
            {k}: {n}
          </span>
        ))}
        <button className="btn ml-auto" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} /> Re-run
        </button>
      </div>
      {data.issues.length ? (
        <ul className="card divide-y divide-black/[0.07]">
          {data.issues.map((i, n) => (
            <li key={n} className="p-3 text-sm flex gap-3">
              <span className={`chip shrink-0 ${SEV[i.severity]}`}>{i.kind}</span>
              <span className="text-ink-200">
                {i.entity ? <Link to={`/e/${i.entity.id}`} className="underline">{i.message}</Link> : i.message}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No issues found.</Empty>
      )}
    </div>
  );
}

function Pending() {
  const [status, setStatus] = useState('pending');
  const { data, isLoading, error } = useApi(`/admin/pending?status=${status}`, { staleTime: 0 });
  const review = useApiMutation(({ id, d }) => api(`/admin/pending/${id}/${d}`, { method: 'POST' }), ['/admin', '/coverage', '/entities']);
  const [f, bind, reset] = useForm({ title: '', detail: '', kind: 'correction', source_id: '' });
  const submit = useApiMutation((b) => api('/admin/pending', { method: 'POST', body: b }), ['/admin']);
  return (
    <div className="space-y-5">
      <Note>Proposed changes and rumors wait here until an editor approves or rejects them. Nothing in this queue is published automatically.</Note>
      <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </select>
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      {data && !data.length && <Empty>Nothing here.</Empty>}
      <ul className="space-y-2">
        {data?.map((p) => (
          <li key={p.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip">{p.kind}</span>
              <span className="font-medium">{p.title}</span>
            </div>
            {p.detail && <p className="text-sm text-ink-300 mt-1">{p.detail}</p>}
            {p.payload && <pre className="text-xs text-ink-400 mt-2 bg-black/[0.035] rounded p-2 overflow-x-auto">{p.payload}</pre>}
            {p.status === 'pending' && (
              <div className="flex gap-2 mt-3">
                <button className="btn btn-primary" onClick={() => review.mutate({ id: p.id, d: 'approved' })}>
                  Approve
                </button>
                <button className="btn" onClick={() => review.mutate({ id: p.id, d: 'rejected' })}>
                  Reject
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {review.data?.applied && <p className="text-sm text-emerald-700">Applied: {review.data.applied}</p>}
      <form
        className="card p-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit.mutate(f, { onSuccess: reset });
        }}
      >
        <h3 className="font-semibold">Submit an update for review</h3>
        <Field label="Title">
          <input className="input" {...bind('title')} required />
        </Field>
        <Field label="Details, including where the information comes from">
          <textarea className="input min-h-20" {...bind('detail')} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Kind">
            <select className="input" {...bind('kind')}>
              <option value="correction">Correction</option>
              <option value="cast-report">Cast report</option>
              <option value="new-content">New content</option>
              <option value="announcement">Announcement</option>
            </select>
          </Field>
          <Field label="Source id (optional)">
            <input className="input" {...bind('source_id')} />
          </Field>
        </div>
        <button className="btn btn-primary">Submit for review</button>
        <Result m={submit} />
      </form>
    </div>
  );
}

function Sources() {
  const { data, isLoading, error } = useApi('/admin/sources', { staleTime: 0 });
  const check = useApiMutation((all) => api('/admin/linkcheck', { method: 'POST', body: { all } }), ['/admin', '/coverage', '/entities']);
  const [f, bind, reset] = useForm({ title: '', url: '', publisher: '', category: 'reference', entity_id: '', claim: '' });
  const add = useApiMutation((b) => api('/admin/sources', { method: 'POST', body: b }), ['/admin']);
  const [filter, setFilter] = useState('');
  return (
    <div className="space-y-5">
      <Note>New URLs are stored as “unchecked” and stay hidden on public pages until the link checker confirms they work. The checker sends HEAD/GET requests with a generic user agent and 12-second timeouts.</Note>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => check.mutate(false)} disabled={check.isPending}>
          <RefreshCw className={`size-4 ${check.isPending ? 'animate-spin' : ''}`} /> Check unchecked links
        </button>
        <button className="btn" onClick={() => check.mutate(true)} disabled={check.isPending}>
          Re-check every link
        </button>
      </div>
      {check.data && <pre className="text-xs text-ink-300 bg-black/[0.035] rounded p-2">{JSON.stringify(check.data.summary ?? check.data, null, 2)}</pre>}
      {check.error && <p className="text-sm text-rose-700">{check.error.message}</p>}
      <form
        className="card p-4 grid sm:grid-cols-2 gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate({ ...f, is_official: f.category === 'official' }, { onSuccess: reset });
        }}
      >
        <h3 className="font-semibold sm:col-span-2">Add a source</h3>
        <Field label="Title">
          <input className="input" {...bind('title')} required />
        </Field>
        <Field label="URL (must be a real page you have opened)">
          <input className="input" {...bind('url')} type="url" />
        </Field>
        <Field label="Publisher">
          <input className="input" {...bind('publisher')} />
        </Field>
        <Field label="Category">
          <select className="input" {...bind('category')}>
            <option value="official">Official</option>
            <option value="reference">Reference</option>
            <option value="press">Press report</option>
            <option value="on-screen">On screen</option>
            <option value="editorial">Editorial</option>
          </select>
        </Field>
        <Field label="Attach to entity id (optional)">
          <input className="input" {...bind('entity_id')} />
        </Field>
        <Field label="What it supports">
          <input className="input" {...bind('claim')} />
        </Field>
        <div className="sm:col-span-2">
          <button className="btn btn-primary">Add source</button> <Result m={add} />
        </div>
      </form>
      <input className="input max-w-sm" placeholder="Filter sources…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      {isLoading && <Loading />}
      {error && <ErrorState error={error} />}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-ink-400 text-left">
            <tr>
              <th className="p-2">Source</th>
              <th className="p-2">Category</th>
              <th className="p-2">Link</th>
              <th className="p-2">Used by</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.07]">
            {data
              ?.filter((s) => !filter || s.title.toLowerCase().includes(filter.toLowerCase()) || s.id.includes(filter))
              .slice(0, 300)
              .map((s) => (
                <tr key={s.id}>
                  <td className="p-2">
                    <div>{s.title}</div>
                    <div className="text-[11px] text-ink-500 break-all">{s.url ?? 'no URL'}</div>
                  </td>
                  <td className="p-2 text-ink-400">{s.category}</td>
                  <td className="p-2">
                    <span className={`chip ${s.link_status === 'ok' ? 'text-emerald-700' : s.link_status === 'broken' ? 'text-rose-700' : ''}`}>{s.link_status}</span>
                    {s.http_status ? <span className="text-[11px] text-ink-500 ml-1">{s.http_status}</span> : null}
                  </td>
                  <td className="p-2 tabular-nums text-ink-400">{s.used_by}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Editor() {
  const conts = useContinuities();
  const [id, setId] = useState('');
  const { data: picker } = useApi('/entities?sort=name&limit=1000');
  const { data: pendingEntities } = useApi('/admin/entities/pending', { staleTime: 0 });
  const { data: d } = useApi(id ? `/entities/${id}` : null);
  const [f, , , setF] = useForm({});
  const save = useApiMutation((b) => api(`/admin/entities/${id}`, { method: 'PUT', body: b }), ['/entities', '/admin', '/home', '/coverage']);
  const verify = useApiMutation((b) => api(`/admin/entities/${id}/verify`, { method: 'POST', body: b }), ['/entities', '/admin', '/coverage']);
  const [nf, nbind, nreset] = useForm({ type: 'character', name: '', summary: '', continuity_id: 'mcu', fact_status: 'confirmed' });
  const create = useApiMutation((b) => api('/admin/entities', { method: 'POST', body: b }), ['/admin']);
  const [cf, cbind, creset] = useForm({ from_id: '', relation: 'ally-of', to_id: '', label: '', confidence: 'medium', source_id: '' });
  const conn = useApiMutation((b) => api('/admin/connections', { method: 'POST', body: b }), ['/entities', '/graph']);

  const load = (x) => {
    setId(x);
    setF({});
  };
  const e = d?.entity;
  const val = (k) => (f[k] !== undefined ? f[k] : e?.[k] ?? '');
  const on = (k) => ({ value: val(k), onChange: (ev) => setF((s) => ({ ...s, [k]: ev.target.value })) });

  return (
    <div className="space-y-6">
      <div className="card p-4 space-y-3">
        <h3 className="font-semibold">Edit an entry</h3>
        <select className="input" value={id} onChange={(ev) => load(ev.target.value)} aria-label="Entry">
          <option value="">Choose an entry…</option>
          {pendingEntities?.length > 0 && (
            <optgroup label="Awaiting review (hidden from the public site)">
              {pendingEntities.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} ({TYPE_META[x.type]?.label}, {x.id})
                </option>
              ))}
            </optgroup>
          )}
          {picker?.items.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} ({TYPE_META[x.type]?.label}, {x.id})
            </option>
          ))}
        </select>
        {e && (
          <form
            className="space-y-3"
            onSubmit={(ev) => {
              ev.preventDefault();
              const body = { ...f };
              if (body.spoiler_level !== undefined) body.spoiler_level = Number(body.spoiler_level);
              save.mutate(body, { onSuccess: () => setF({}) });
            }}
          >
            <Field label="Name">
              <input className="input" {...on('name')} />
            </Field>
            <Field label="Subtitle">
              <input className="input" {...on('subtitle')} />
            </Field>
            <Field label="Summary (original wording only)">
              <textarea className="input min-h-20" {...on('summary')} />
            </Field>
            <Field label="Beginner explanation">
              <textarea className="input min-h-16" {...on('beginner')} />
            </Field>
            <Field label="Deep dive">
              <textarea className="input min-h-24" {...on('deep_dive')} />
            </Field>
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Fact status">
                <select className="input" {...on('fact_status')}>
                  {['confirmed', 'announced', 'interpretation', 'theory', 'rumour', 'unresolved', 'unknown'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="Confidence">
                <select className="input" {...on('confidence')}>
                  {['high', 'medium', 'low'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="Spoiler level">
                <select className="input" {...on('spoiler_level')}>
                  <option value="0">0 · none</option>
                  <option value="1">1 · light</option>
                  <option value="2">2 · full</option>
                </select>
              </Field>
              <Field label="Universe">
                <select className="input" {...on('continuity_id')}>
                  <option value="">None</option>
                  {conts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.short_name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Verification">
                <select className="input" {...on('verification_status')}>
                  {['editorial', 'verified', 'needs-review', 'pending'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" disabled={!Object.keys(f).length}>
                Save changes
              </button>
              <button type="button" className="btn" onClick={() => verify.mutate({ status: 'verified', note: 'Checked against attached sources' })}>
                Mark verified
              </button>
              <Link className="btn" to={`/e/${e.id}`}>
                View page
              </Link>
            </div>
            <Result m={save} />
            <Result m={verify} />
          </form>
        )}
      </div>

      <form
        className="card p-4 grid sm:grid-cols-2 gap-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          create.mutate(nf, { onSuccess: nreset });
        }}
      >
        <h3 className="font-semibold sm:col-span-2">Create an entry (it starts as pending and stays hidden until it is reviewed)</h3>
        <Field label="Type">
          <select className="input" {...nbind('type')}>
            {Object.entries(TYPE_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Name">
          <input className="input" {...nbind('name')} required />
        </Field>
        <Field label="Universe">
          <select className="input" {...nbind('continuity_id')}>
            <option value="">None</option>
            {conts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.short_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Fact status">
          <select className="input" {...nbind('fact_status')}>
            {['confirmed', 'announced', 'interpretation', 'theory', 'rumour', 'unknown'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Summary">
            <textarea className="input min-h-16" {...nbind('summary')} required />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <button className="btn btn-primary">Create</button> <Result m={create} />
        </div>
      </form>

      <form
        className="card p-4 grid sm:grid-cols-3 gap-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          conn.mutate(cf, { onSuccess: creset });
        }}
      >
        <h3 className="font-semibold sm:col-span-3">Add a connection</h3>
        <Field label="From id">
          <input className="input" {...cbind('from_id')} required />
        </Field>
        <Field label="Relation">
          <select className="input" {...cbind('relation')}>
            {['parent-of', 'sibling-of', 'partner-of', 'mentor-of', 'ally-of', 'enemy-of', 'created', 'founded', 'member-of', 'held', 'uses', 'has-power', 'located-at', 'participated-in', 'variant-of', 'crossover', 'related-to'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="To id">
          <input className="input" {...cbind('to_id')} required />
        </Field>
        <Field label="Label">
          <input className="input" {...cbind('label')} />
        </Field>
        <Field label="Confidence">
          <select className="input" {...cbind('confidence')}>
            <option>high</option>
            <option>medium</option>
            <option>low</option>
          </select>
        </Field>
        <Field label="Source id">
          <input className="input" {...cbind('source_id')} />
        </Field>
        <div className="sm:col-span-3">
          <button className="btn btn-primary">Add connection</button> <Result m={conn} />
        </div>
      </form>
    </div>
  );
}

function Integrations() {
  const meta = useMeta();
  const sync = useApiMutation(() => api('/admin/tmdb/sync', { method: 'POST' }), ['/entities', '/home', '/admin']);
  return (
    <div className="space-y-3 max-w-2xl">
      <div className="card p-4">
        <h3 className="font-semibold">TMDB posters</h3>
        <p className="text-sm text-ink-400 mt-1">
          {meta?.tmdb ? 'Configured. Syncing adds attributed posters and queues any release-date changes for review.' : 'Not configured. Set TMDB_READ_TOKEN or TMDB_API_KEY in .env on the server.'}
        </p>
        <p className="text-xs text-ink-500 mt-1">{meta?.tmdbNotice}</p>
        <button className="btn btn-primary mt-3" disabled={!meta?.tmdb || sync.isPending} onClick={() => sync.mutate()}>
          {sync.isPending ? 'Syncing…' : 'Sync now'}
        </button>
        {sync.data && <pre className="text-xs text-ink-300 bg-black/[0.035] rounded p-2 mt-2">{JSON.stringify(sync.data, null, 2)}</pre>}
        {sync.error && <p className="text-sm text-rose-700 mt-2">{sync.error.message}</p>}
      </div>
      <div className="card p-4 text-sm text-ink-400">
        <h3 className="font-semibold text-ink-100">Database tasks (command line)</h3>
        <pre className="text-xs mt-2 bg-black/[0.035] rounded p-2">npm run db:export   # JSON export to data/{'\n'}npm run db:backup   # SQLite backup to data/backups/{'\n'}npm run db:seed     # reload content, keep user data</pre>
      </div>
    </div>
  );
}

export default function Admin() {
  useTitle('Admin');
  const meta = useMeta();
  const token = useAppStore((s) => s.adminToken);
  const setToken = useAppStore((s) => s.setAdminToken);
  const [tab, setTab] = useState('validation');
  return (
    <div>
      <PageHeader title="Admin" intro="Check data quality, review pending updates, manage sources and edit entries." />
      {meta?.adminProtected ? (
        <div className="mb-5 max-w-md">
          <Field label="Admin token (stored in this browser only)">
            <input className="input" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      ) : (
        <div className="mb-5">
          <Note tone="warn">ADMIN_TOKEN is not set, so anyone who can reach this server can use the admin tools. That is fine on your own machine. Set a token before deploying.</Note>
        </div>
      )}
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'validation', label: 'Validation' },
          { id: 'pending', label: 'Review queue' },
          { id: 'sources', label: 'Sources & links' },
          { id: 'editor', label: 'Edit content' },
          { id: 'integrations', label: 'Integrations' },
        ]}
      />
      {tab === 'validation' && <Validation />}
      {tab === 'pending' && <Pending />}
      {tab === 'sources' && <Sources />}
      {tab === 'editor' && <Editor />}
      {tab === 'integrations' && <Integrations />}
    </div>
  );
}
