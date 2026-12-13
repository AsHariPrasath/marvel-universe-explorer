import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { freshDb } from './helpers.js';
import { buildFlow, relatives, layoutFlow, DEFAULT_FILTERS } from '../src/lib/flow.js';

let ctx;
let data;
beforeAll(async () => {
  ctx = await freshDb();
  const res = await request(createApp(ctx.db)).get('/api/flow');
  expect(res.status).toBe(200);
  data = res.body;
});
afterAll(async () => ctx?.cleanup());

describe('watch flow chart', () => {
  it('returns every film and series and the curated links', () => {
    expect(data.titles.length).toBeGreaterThan(80);
    expect(data.titles.every((t) => t.type === 'movie' || t.type === 'series')).toBe(true);
    const ids = new Set(data.titles.map((t) => t.id));
    expect(data.links.length).toBeGreaterThan(20);
    expect(data.links.every((l) => ids.has(l.from_id) && ids.has(l.to_id))).toBe(true);
  });

  it('gives every title a before or after when release order is on', () => {
    const flow = buildFlow(data, DEFAULT_FILTERS);
    const multi = flow.titles.filter((t) => flow.titles.filter((x) => x.continuity_id === t.continuity_id).length > 1);
    for (const t of multi) {
      const r = relatives(t.id, flow);
      expect(r.release.prev || r.release.next, t.id).toBeTruthy();
    }
  });

  it('walks the whole chain before Endgame, nearest first', () => {
    const flow = buildFlow(data, DEFAULT_FILTERS);
    const r = relatives('mov-endgame', flow);
    const ids = r.before.map((x) => x.id);
    expect(ids[0]).toBe('mov-infinity-war'); // essential, direct
    expect(ids).toContain('mov-avengers'); // via Infinity War
    expect(r.before.find((x) => x.id === 'mov-avengers').depth).toBe(2);
    expect(r.after.map((x) => x.id)).toContain('mov-doomsday');
    expect(r.highlight.has('mov-endgame')).toBe(true);
  });

  it('applies filters', () => {
    const mcuFilms = buildFlow(data, { ...DEFAULT_FILTERS, universes: ['mcu'], type: 'movie' });
    expect(mcuFilms.titles.every((t) => t.continuity_id === 'mcu' && t.type === 'movie')).toBe(true);
    const essential = buildFlow(data, { ...DEFAULT_FILTERS, priority: 'essential' });
    expect(essential.storyEdges.every((e) => e.priority === 'essential')).toBe(true);
    const range = buildFlow(data, { ...DEFAULT_FILTERS, from: 2018, to: 2019 });
    expect(range.titles.every((t) => ['2018', '2019'].includes(t.release_date.slice(0, 4)))).toBe(true);
    const linked = buildFlow(data, { ...DEFAULT_FILTERS, connectedOnly: true });
    expect(linked.titles.length).toBeLessThan(data.titles.length);
    expect(linked.titles.length).toBeGreaterThan(20);
  });

  it('lays out titles without overlaps', () => {
    const flow = buildFlow(data, DEFAULT_FILTERS);
    const { pos } = layoutFlow(flow.titles, []);
    const seen = new Set();
    for (const t of flow.titles) {
      const k = `${pos[t.id].x},${pos[t.id].y}`;
      expect(seen.has(k), t.id).toBe(false);
      seen.add(k);
    }
  });
});
