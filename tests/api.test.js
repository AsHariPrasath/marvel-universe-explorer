import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { freshDb } from './helpers.js';

let ctx;
let app;
beforeAll(async () => {
  delete process.env.ADMIN_TOKEN;
  ctx = await freshDb();
  app = createApp(ctx.db);
});
afterAll(async () => ctx?.cleanup());

describe('read API', () => {
  const routes = [
    '/api/health', '/api/meta', '/api/continuities', '/api/entities?type=character', '/api/home', '/api/stories', '/api/cameos',
    '/api/doomsday', '/api/paths', '/api/paths/path-mcu-release', '/api/quizzes', '/api/timeline?mode=release', '/api/timeline?mode=in-universe',
    '/api/timeline?mode=multiverse', '/api/graph?focus=char-thanos', '/api/relations', '/api/episodes', '/api/coverage', '/api/random', '/api/me',
  ];
  for (const r of routes) {
    it(`GET ${r} returns 200`, async () => {
      const res = await request(app).get(r);
      expect(res.status, res.text).toBe(200);
    });
  }

  it('returns a full entity with sections', async () => {
    const res = await request(app).get('/api/entities/mov-endgame');
    expect(res.status).toBe(200);
    expect(res.body.entity.name).toBe('Avengers: Endgame');
    expect(res.body.sections.chapters.length).toBeGreaterThan(10);
    expect(res.body.sources.length).toBeGreaterThan(0);
  });

  it('returns 404 for unknown entities and API routes', async () => {
    expect((await request(app).get('/api/entities/nope')).status).toBe(404);
    expect((await request(app).get('/api/nothing-here')).status).toBe(404);
  });

  it('filters list by continuity', async () => {
    const res = await request(app).get('/api/entities?type=movie&continuity=fox-xmen');
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((m) => m.continuity_id === 'fox-xmen')).toBe(true);
  });
});

describe('search', () => {
  it('finds the Tesseract and answers who held it', async () => {
    const res = await request(app).get('/api/search?q=who held the tesseract');
    expect(res.body.results[0].id).toBe('obj-tesseract');
    expect(res.body.answer?.facts?.length).toBeGreaterThan(0);
  });

  it('finds characters by alias', async () => {
    const res = await request(app).get('/api/search?q=iron man');
    expect(res.body.results.some((r) => r.id === 'char-tony-stark')).toBe(true);
  });

  it('has no AI endpoint', async () => {
    expect((await request(app).post('/api/ask').send({ question: 'Who created Vision?' })).status).toBe(404);
  });
});

describe('user data', () => {
  it('toggles favorites and records notes', async () => {
    await request(app).put('/api/me/favorites/char-thor').expect(200);
    let s = await request(app).get('/api/me/state/char-thor');
    expect(s.body.favorite).toBe(true);
    await request(app).post('/api/me/notes/char-thor').send({ body: 'Stormbreaker!' }).expect(200);
    s = await request(app).get('/api/me/state/char-thor');
    expect(s.body.notes[0].body).toBe('Stormbreaker!');
    await request(app).delete('/api/me/favorites/char-thor').expect(200);
  });

  it('rejects favorites for unknown entities', async () => {
    expect((await request(app).put('/api/me/favorites/missing-id')).status).toBe(404);
  });

  it('checks quiz answers', async () => {
    const q = (await request(app).get('/api/quizzes')).body[0];
    const res = await request(app).post(`/api/me/quiz/${q.id}`).send({ choice: 0 });
    expect(typeof res.body.correct).toBe('boolean');
  });
});

describe('editorial workflow', () => {
  it('creates new entities as pending and hides them from public lists', async () => {
    const res = await request(app).post('/api/admin/entities').send({ type: 'character', name: 'Test Person', summary: 'A test entry.', continuity_id: 'mcu' });
    expect(res.status).toBe(201);
    const list = await request(app).get('/api/entities?type=character&q=test person');
    expect(list.body.items.find((e) => e.id === res.body.id)).toBeUndefined();
    const search = await request(app).get('/api/search?q=test person');
    expect(search.body.results.find((e) => e.id === res.body.id)).toBeUndefined();
    const pending = await request(app).get('/api/admin/entities/pending');
    expect(pending.body.some((e) => e.id === res.body.id)).toBe(true);
  });

  it('requires attribution for media', async () => {
    const res = await request(app).post('/api/admin/media').send({ entity_id: 'char-thor', url: 'https://example.org/x.jpg', alt: 'x' });
    expect(res.status).toBe(400);
  });

  it('rejects non-http source URLs', async () => {
    const res = await request(app).post('/api/admin/sources').send({ title: 'Bad', url: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
  });

  it('queues pending updates rather than publishing them', async () => {
    const res = await request(app).post('/api/admin/pending').send({ title: 'Rumor: someone cast', kind: 'cast-report' });
    expect(res.status).toBe(201);
    const q = await request(app).get('/api/admin/pending');
    expect(q.body.some((p) => p.id === res.body.id && p.status === 'pending')).toBe(true);
  });

  it('protects admin routes when ADMIN_TOKEN is set', async () => {
    process.env.ADMIN_TOKEN = 'secret-test-token';
    try {
      expect((await request(app).get('/api/admin/validation')).status).toBe(401);
      expect((await request(app).get('/api/admin/validation').set('x-admin-token', 'secret-test-token')).status).toBe(200);
    } finally {
      delete process.env.ADMIN_TOKEN;
    }
  });
});
