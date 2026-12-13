import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { pickMatch, pickActor, actorNames } from '../server/services/tmdb.js';
import { seed } from '../server/db/seed/index.js';
import { freshDb } from './helpers.js';

const movie = (id, title, date, poster = '/p.jpg') => ({ id, title, release_date: date, poster_path: poster });

describe('TMDB poster matching', () => {
  it('picks the result with the same title and year', () => {
    const r = [movie(1, 'Blade', '2027-01-01'), movie(2, 'Blade', '1998-08-21'), movie(3, 'Blade Runner', '1982-06-25')];
    expect(pickMatch(r, { title: 'Blade', year: '1998' })?.id).toBe(2);
  });

  it('ignores punctuation differences', () => {
    const r = [movie(9, 'Spider-Man: No Way Home', '2021-12-15')];
    expect(pickMatch(r, { title: 'Spider Man No Way Home', year: '2021' })?.id).toBe(9);
  });

  it('allows a one-year regional difference', () => {
    expect(pickMatch([movie(4, 'Logan', '2017-02-28')], { title: 'Logan', year: '2016' })?.id).toBe(4);
  });

  it('refuses to guess when no title matches exactly', () => {
    const r = [movie(5, 'Thor: Ragnarok', '2017-10-25'), movie(6, 'Thor: The Dark World', '2013-10-30')];
    expect(pickMatch(r, { title: 'Thor', year: '2011' })).toBeNull();
  });

  it('refuses results without a poster', () => {
    expect(pickMatch([movie(7, 'Eternals', '2021-11-03', null)], { title: 'Eternals', year: '2021' })).toBeNull();
  });

  it('ignores a "Marvel\'s" prefix and Four/4, but still needs the year', () => {
    const r = [{ id: 1, name: 'Daredevil: Born Again', first_air_date: '2025-03-04', poster_path: '/a.jpg' }, { id: 2, name: "Marvel's Daredevil", first_air_date: '2015-04-10', poster_path: '/b.jpg' }];
    expect(pickMatch(r, { title: 'Daredevil', year: '2015', isTv: true })?.id).toBe(2);
    expect(pickMatch([movie(3, 'The Fantastic 4: First Steps', '2025-07-23')], { title: 'The Fantastic Four: First Steps', year: '2025' })?.id).toBe(3);
    expect(pickMatch([movie(4, 'Fantastic Four', '2005-07-08')], { title: 'Fantastic Four', year: '2015' })).toBeNull();
  });

  it('matches series by name and first air date', () => {
    const r = [{ id: 8, name: 'Loki', first_air_date: '2021-06-09', poster_path: '/l.jpg' }];
    expect(pickMatch(r, { title: 'Loki', year: '2021', isTv: true })?.id).toBe(8);
  });
});

describe('TMDB actor photo matching', () => {
  const person = (id, name, profile = '/a.jpg') => ({ id, name, profile_path: profile, character: 'x' });

  it('reads the actor names out of our credit text', () => {
    expect(actorNames('Mark Ruffalo (Edward Norton in The Incredible Hulk)')).toEqual(['Mark Ruffalo']);
    expect(actorNames('Tom Holland / Tobey Maguire, Andrew Garfield')).toEqual(['Tom Holland', 'Tobey Maguire', 'Andrew Garfield']);
    expect(actorNames('Anthony Mackie')).toEqual(['Anthony Mackie']);
    expect(actorNames('')).toEqual([]);
  });

  it('matches the exact person, ignoring accents and case', () => {
    const cast = [person(1, 'Zoe Saldana'), person(2, 'Zoë Saldaña'), person(3, 'Dave Bautista')];
    expect(pickActor(cast, 'zoe saldana')?.id).toBe(1);
    expect(pickActor([person(2, 'Zoë Saldaña')], 'Zoe Saldana')?.id).toBe(2);
    expect(pickActor(cast, 'Dave Bautista')?.id).toBe(3);
  });

  it('never guesses: partial names and missing photos give no match', () => {
    expect(pickActor([person(1, 'Chris Evans')], 'Chris Hemsworth')).toBeNull();
    expect(pickActor([person(1, 'Chris Evans')], 'Chris')).toBeNull();
    expect(pickActor([person(1, 'Chris Evans', null)], 'Chris Evans')).toBeNull();
    expect(pickActor([person(1, 'Chris Evans')], '')).toBeNull();
  });
});

describe('synced posters', () => {
  let ctx;
  beforeAll(async () => {
    ctx = await freshDb();
  });
  afterAll(async () => ctx?.cleanup());

  it('survive a content reseed', async () => {
    await ctx.db.run("INSERT INTO sources (id, title, category, link_status) VALUES ('src-tmdb-api', 'TMDB API', 'metadata', 'ok')");
    await ctx.db.run(
      "INSERT INTO media_assets (id, entity_id, kind, url, source_id, attribution, alt, is_primary, link_status) VALUES ('tmdb-poster-mov-endgame', 'mov-endgame', 'poster', 'https://image.tmdb.org/t/p/w500/x.jpg', 'src-tmdb-api', 'Poster: TMDB', 'Poster', 1, 'ok')"
    );
    await seed(ctx.db);
    const m = await ctx.db.get("SELECT url FROM media_assets WHERE id = 'tmdb-poster-mov-endgame'");
    expect(m?.url).toBe('https://image.tmdb.org/t/p/w500/x.jpg');
    expect(await ctx.db.all('PRAGMA foreign_key_check')).toEqual([]);
  });

  it('show actor photos in the cast list and the character journey', async () => {
    const a = await ctx.db.get("SELECT id, character_id FROM appearances WHERE production_id = 'mov-endgame' AND actor IS NOT NULL LIMIT 1");
    const url = 'https://image.tmdb.org/t/p/w342/actor.jpg';
    await ctx.db.run(
      "INSERT INTO media_assets (id, entity_id, kind, url, source_id, attribution, alt, is_primary, link_status) VALUES (?, ?, 'profile', ?, 'src-tmdb-api', 'Photo: TMDB', 'Actor', 0, 'ok')",
      [`tmdb-ap-${a.id}`, a.character_id, url]
    );
    const { makeEntityRepo } = await import('../server/repo/entities.js');
    const repo = makeEntityRepo(ctx.db);
    const film = await repo.get('mov-endgame');
    expect(film.sections.cast.find((c) => c.id === a.id)?.photo_url).toBe(url);
    const ch = await repo.get(a.character_id);
    const j = ch.sections.journey.find((x) => x.id === a.id);
    expect(j.photo_url).toBe(url);
    expect(j.poster_url).toBe('https://image.tmdb.org/t/p/w500/x.jpg');
  });
});
