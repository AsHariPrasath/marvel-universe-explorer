// Writes images added at runtime (TMDB posters and cast photos, Admin uploads)
// to content/media.json, so the GitHub Pages build, which starts from the
// seed, includes them. Used by `npm run media:export` and the TMDB sync.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './index.js';

export const MEDIA_FILE = path.join(ROOT, 'content', 'media.json');

export async function exportMedia(db, file = MEDIA_FILE) {
  const media = await db.all('SELECT * FROM media_assets ORDER BY entity_id, id');
  const ids = [...new Set(media.map((m) => m.source_id).filter(Boolean))];
  const sources = ids.length ? await db.all(`SELECT * FROM sources WHERE id IN (${ids.map(() => '?').join(',')}) ORDER BY id`, ids) : [];
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ sources, media_assets: media }, null, 2) + '\n');
  return { images: media.length, sources: sources.length, file: path.relative(ROOT, file) };
}
