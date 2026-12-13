// Express application factory (used by server/index.js and the tests).
// Public and personal routes come from server/routes.js, which the static
// GitHub Pages build also runs in the browser. Admin routes are server-only.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { makeAdminRepo } from './repo/admin.js';
import { makeRoutes } from './routes.js';
import { checkLinks } from './services/linkcheck.js';
import { syncTmdb, syncCast, tmdbConfigured } from './services/tmdb.js';
import { ROOT } from './db/index.js';

const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : undefined);

export function createApp(db, { serveStatic = false } = {}) {
  const app = express();
  const admin = makeAdminRepo(db);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '200kb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const api = express.Router();

  // ---------- public and personal routes (shared with the static build) ----------
  for (const r of makeRoutes(db, { tmdb: tmdbConfigured, adminProtected: Boolean(process.env.ADMIN_TOKEN) })) {
    api[r.method.toLowerCase()](r.path, async (req, res) => {
      if (r.cache) res.setHeader('Cache-Control', `public, max-age=${r.cache}`);
      res.json(await r.handler({ params: req.params, query: req.query, body: req.body }));
    });
  }

  // ---------- admin (server only) ----------
  const adm = express.Router();
  adm.use((req, res, next) => {
    const token = process.env.ADMIN_TOKEN;
    if (token && req.get('x-admin-token') !== token) return res.status(401).json({ error: 'Admin token required' });
    next();
  });
  adm.get('/validation', async (req, res) => res.json(await admin.validation()));
  adm.get('/sources', async (req, res) => res.json(await admin.sources()));
  adm.get('/entities/pending', async (req, res) => res.json(await db.all("SELECT id, name, type FROM entities WHERE verification_status = 'pending' ORDER BY created_at DESC")));
  adm.post('/entities', async (req, res) => res.status(201).json(await admin.createEntity(req.body ?? {})));
  adm.put('/entities/:id', async (req, res) => res.json(await admin.updateEntity(req.params.id, req.body ?? {})));
  adm.delete('/entities/:id', async (req, res) => {
    await admin.deleteEntity(req.params.id);
    res.json({ ok: true });
  });
  adm.post('/entities/:id/verify', async (req, res) => {
    await admin.verify(req.params.id, req.body?.status, req.body?.note);
    res.json({ ok: true });
  });
  adm.post('/entities/:id/sources', async (req, res) => {
    await admin.attachSource(req.params.id, req.body?.source_id, req.body?.claim);
    res.json({ ok: true });
  });
  adm.post('/connections', async (req, res) => res.status(201).json(await admin.addConnection(req.body ?? {})));
  adm.delete('/connections/:id', async (req, res) => {
    await admin.deleteConnection(req.params.id);
    res.json({ ok: true });
  });
  adm.post('/sources', async (req, res) => res.status(201).json(await admin.addSource(req.body ?? {})));
  adm.post('/chapters', async (req, res) => res.status(201).json(await admin.addChapter(req.body ?? {})));
  adm.post('/ownership', async (req, res) => res.status(201).json(await admin.addOwnership(req.body ?? {})));
  adm.post('/media', async (req, res) => res.status(201).json(await admin.addMedia(req.body ?? {})));
  adm.get('/pending', async (req, res) => res.json(await admin.pending(str(req.query.status, 20) ?? 'pending')));
  adm.post('/pending', async (req, res) => res.status(201).json(await admin.submitPending(req.body ?? {})));
  adm.post('/pending/:id/:decision', async (req, res) => res.json(await admin.reviewPending(req.params.id, req.params.decision)));
  adm.post('/linkcheck', async (req, res) => res.json(await checkLinks(db, { only: req.body?.all ? 'all' : 'unchecked' })));
  adm.post('/tmdb/sync', async (req, res) => {
    const posters = await syncTmdb(db);
    if (!posters.ok) return res.json(posters);
    const cast = await syncCast(db);
    res.json({ ...posters, castPhotos: cast.photos, charactersWithPhoto: cast.characters, castNotFound: cast.unmatched?.length ?? 0 });
  });
  api.use('/admin', adm);

  api.use((req, res) => res.status(404).json({ error: 'Unknown API route' }));
  app.use('/api', api);

  if (serveStatic) {
    const dist = path.join(ROOT, 'dist');
    if (fs.existsSync(dist)) {
      app.use(express.static(dist, { maxAge: '7d', index: false }));
      app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next()));
    }
  }

  // Error handler (Express 5 forwards async errors here)
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status ?? (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  });
  return app;
}
