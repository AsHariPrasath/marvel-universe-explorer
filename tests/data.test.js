import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildSeed, seed } from '../server/db/seed/index.js';
import { makeAdminRepo } from '../server/repo/admin.js';
import { freshDb } from './helpers.js';

let ctx;
beforeAll(async () => {
  ctx = await freshDb();
});
afterAll(async () => ctx?.cleanup());

describe('seed data integrity', () => {
  it('builds without broken references', () => {
    expect(() => buildSeed()).not.toThrow();
  });

  it('has no foreign-key violations', async () => {
    expect(await ctx.db.all('PRAGMA foreign_key_check')).toEqual([]);
  });

  it('gives every entity at least one source', async () => {
    const rows = await ctx.db.all('SELECT id FROM entities e WHERE NOT EXISTS (SELECT 1 FROM entity_sources es WHERE es.entity_id = e.id)');
    expect(rows.map((r) => r.id)).toEqual([]);
  });

  it('gives every entity a non-empty summary', async () => {
    const rows = await ctx.db.all("SELECT id FROM entities WHERE summary IS NULL OR trim(summary) = ''");
    expect(rows).toEqual([]);
  });

  it('has no unexpected cross-continuity connections', async () => {
    const admin = makeAdminRepo(ctx.db);
    const v = await admin.validation();
    const mismatches = v.issues.filter((i) => i.kind === 'continuity-mismatch');
    expect(mismatches.map((m) => m.message)).toEqual([]);
    expect(v.issues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('stores no external URL as already verified', async () => {
    const rows = await ctx.db.all("SELECT id FROM sources WHERE url IS NOT NULL AND link_status = 'ok' AND checked_at IS NULL");
    expect(rows).toEqual([]);
  });

  it('never stores a non-http URL', async () => {
    const rows = await ctx.db.all("SELECT id, url FROM sources WHERE url IS NOT NULL AND url NOT LIKE 'https://%'");
    expect(rows).toEqual([]);
  });

  it('has reference-quality breakdowns for Infinity War and Endgame', async () => {
    const n = async (id) => Number((await ctx.db.get('SELECT COUNT(*) AS n FROM story_chapters WHERE production_id = ?', [id])).n);
    expect(await n('mov-infinity-war')).toBeGreaterThanOrEqual(8);
    expect(await n('mov-endgame')).toBeGreaterThanOrEqual(12);
  });

  it('records an ownership history for all six Infinity Stones', async () => {
    const stones = await ctx.db.all("SELECT entity_id FROM objects WHERE category = 'Infinity Stone'");
    expect(stones).toHaveLength(6);
    for (const s of stones) {
      const own = await ctx.db.get('SELECT COUNT(*) AS n FROM ownership_history WHERE object_id = ?', [s.entity_id]);
      expect(Number(own.n), s.entity_id).toBeGreaterThan(0);
    }
  });

  it('lists Doomsday cast only as official or reported, each with a source', async () => {
    const rows = await ctx.db.all('SELECT * FROM doomsday_cast');
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(['official', 'reported']).toContain(r.status);
      expect(r.source_id, r.actor).toBeTruthy();
    }
  });

  it('keeps unreleased films marked as announced, not confirmed', async () => {
    const rows = await ctx.db.all("SELECT e.id, e.fact_status FROM entities e JOIN productions p ON p.entity_id = e.id WHERE p.release_status <> 'released'");
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.fact_status, r.id).not.toBe('confirmed');
  });

  it('keeps theories labelled as theories', async () => {
    const rows = await ctx.db.all("SELECT id, fact_status FROM entities WHERE type = 'theory'");
    for (const r of rows) expect(['theory', 'unresolved', 'interpretation']).toContain(r.fact_status);
  });

  it('preserves user data across a reseed', async () => {
    await ctx.db.run("INSERT INTO user_favorites (entity_id) VALUES ('char-tony-stark')");
    await ctx.db.run("INSERT INTO user_notes (id, entity_id, body) VALUES ('n1', 'mov-endgame', 'rewatch')");
    await seed(ctx.db);
    expect(await ctx.db.get("SELECT 1 AS x FROM user_favorites WHERE entity_id = 'char-tony-stark'")).toBeTruthy();
    expect(await ctx.db.get("SELECT body FROM user_notes WHERE id = 'n1'")).toEqual({ body: 'rewatch' });
  });
});
