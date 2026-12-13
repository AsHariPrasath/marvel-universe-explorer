// Local single-profile user data: favorites, notes, progress, history, settings.
// Web Crypto: available in Node 19+ and in browsers (the static build runs this file too).
const randomUUID = () => globalThis.crypto.randomUUID();

export function makeUserRepo(db) {
  const exists = async (id) => Boolean(await db.get('SELECT 1 AS x FROM entities WHERE id = ?', [id]));
  const assertEntity = async (id) => {
    if (!(await exists(id))) throw Object.assign(new Error('Unknown entity'), { status: 404 });
  };
  const cardJoin = `JOIN entities e ON e.id = x.entity_id`;

  return {
    async summary() {
      const [favorites, recent, watch, notes, revision, searches, quiz] = await Promise.all([
        db.all(`SELECT e.id, e.name, e.type, e.subtitle, e.accent, x.created_at FROM user_favorites x ${cardJoin} ORDER BY x.created_at DESC`),
        db.all(`SELECT e.id, e.name, e.type, e.subtitle, e.accent, x.viewed_at FROM recently_viewed x ${cardJoin} ORDER BY x.viewed_at DESC LIMIT 20`),
        db.all(`SELECT e.id, e.name, e.type, x.status, x.updated_at, p.runtime_min, p.release_date FROM watch_progress x ${cardJoin} LEFT JOIN productions p ON p.entity_id = e.id ORDER BY x.updated_at DESC`),
        db.all(`SELECT x.id, x.body, x.updated_at, e.id AS entity_id, e.name, e.type FROM user_notes x ${cardJoin} ORDER BY x.updated_at DESC`),
        db.all(`SELECT e.id, e.name, e.type, x.created_at FROM revision_flags x ${cardJoin} ORDER BY x.created_at DESC`),
        db.all('SELECT query, created_at FROM search_history ORDER BY created_at DESC LIMIT 20'),
        db.get('SELECT COUNT(*) AS attempts, SUM(correct) AS correct FROM quiz_attempts'),
      ]);
      const continueLearning = await db.all(
        `SELECT lp.id, lp.title, COUNT(m.id) AS total, COUNT(pr.module_id) AS done
         FROM learning_paths lp JOIN learning_modules m ON m.path_id = lp.id LEFT JOIN learning_progress pr ON pr.module_id = m.id
         GROUP BY lp.id, lp.title HAVING COUNT(pr.module_id) > 0 AND COUNT(pr.module_id) < COUNT(m.id) ORDER BY lp.title`
      );
      for (const p of continueLearning) {
        p.next = await db.get(
          `SELECT m.id, m.entity_id, e.name, e.type FROM learning_modules m JOIN entities e ON e.id = m.entity_id LEFT JOIN learning_progress pr ON pr.module_id = m.id
           WHERE m.path_id = ? AND pr.module_id IS NULL ORDER BY m.seq LIMIT 1`,
          [p.id]
        );
      }
      return { favorites, recent, watch, notes, revision, searches, quiz: { attempts: Number(quiz?.attempts ?? 0), correct: Number(quiz?.correct ?? 0) }, continueLearning };
    },
    async state(entityId) {
      const [fav, watch, notes, rev] = await Promise.all([
        db.get('SELECT 1 AS x FROM user_favorites WHERE entity_id = ?', [entityId]),
        db.get('SELECT status FROM watch_progress WHERE entity_id = ?', [entityId]),
        db.all('SELECT id, body, updated_at FROM user_notes WHERE entity_id = ? ORDER BY updated_at DESC', [entityId]),
        db.get('SELECT 1 AS x FROM revision_flags WHERE entity_id = ?', [entityId]),
      ]);
      return { favorite: Boolean(fav), watch: watch?.status ?? null, notes, revision: Boolean(rev) };
    },
    async toggleFavorite(id, on) {
      await assertEntity(id);
      if (on) await db.run('INSERT INTO user_favorites (entity_id) VALUES (?) ON CONFLICT DO NOTHING', [id]);
      else await db.run('DELETE FROM user_favorites WHERE entity_id = ?', [id]);
    },
    async toggleRevision(id, on) {
      await assertEntity(id);
      if (on) await db.run('INSERT INTO revision_flags (entity_id) VALUES (?) ON CONFLICT DO NOTHING', [id]);
      else await db.run('DELETE FROM revision_flags WHERE entity_id = ?', [id]);
    },
    async setWatch(id, status) {
      await assertEntity(id);
      if (!status) return db.run('DELETE FROM watch_progress WHERE entity_id = ?', [id]);
      if (!['watched', 'watching', 'planned'].includes(status)) throw Object.assign(new Error('Invalid status'), { status: 400 });
      await db.run('DELETE FROM watch_progress WHERE entity_id = ?', [id]);
      await db.run('INSERT INTO watch_progress (entity_id, status) VALUES (?, ?)', [id, status]);
    },
    async addNote(id, body) {
      await assertEntity(id);
      const text = String(body ?? '').trim().slice(0, 5000);
      if (!text) throw Object.assign(new Error('Note is empty'), { status: 400 });
      const nid = randomUUID();
      await db.run('INSERT INTO user_notes (id, entity_id, body) VALUES (?, ?, ?)', [nid, id, text]);
      return nid;
    },
    async deleteNote(noteId) {
      await db.run('DELETE FROM user_notes WHERE id = ?', [noteId]);
    },
    async viewed(id) {
      if (!(await exists(id))) return;
      await db.run('DELETE FROM recently_viewed WHERE entity_id = ?', [id]);
      await db.run('INSERT INTO recently_viewed (entity_id) VALUES (?)', [id]);
    },
    async logSearch(q) {
      const text = String(q ?? '').trim().slice(0, 200);
      if (text.length < 2) return;
      await db.run('INSERT INTO search_history (id, query) VALUES (?, ?)', [randomUUID(), text]);
    },
    async clearSearchHistory() {
      await db.run('DELETE FROM search_history');
    },
    async setModule(moduleId, done) {
      if (!(await db.get('SELECT 1 AS x FROM learning_modules WHERE id = ?', [moduleId]))) throw Object.assign(new Error('Unknown module'), { status: 404 });
      if (done) await db.run('INSERT INTO learning_progress (module_id) VALUES (?) ON CONFLICT DO NOTHING', [moduleId]);
      else await db.run('DELETE FROM learning_progress WHERE module_id = ?', [moduleId]);
    },
    async quizAttempt(quizId, choice) {
      const q = await db.get('SELECT * FROM quizzes WHERE id = ?', [quizId]);
      if (!q) throw Object.assign(new Error('Unknown quiz'), { status: 404 });
      const correct = Number(choice) === q.answer_index ? 1 : 0;
      await db.run('INSERT INTO quiz_attempts (id, quiz_id, correct) VALUES (?, ?, ?)', [randomUUID(), quizId, correct]);
      return { correct: Boolean(correct), answer_index: q.answer_index, explanation: q.explanation };
    },
    async settings() {
      const rows = await db.all('SELECT key, value FROM user_settings');
      return Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
    },
    async saveSettings(obj) {
      const allowed = ['spoilerLevel', 'beginnerMode', 'reduceMotion', 'defaultContinuity'];
      for (const [k, v] of Object.entries(obj ?? {})) {
        if (!allowed.includes(k)) continue;
        await db.run('DELETE FROM user_settings WHERE key = ?', [k]);
        await db.run('INSERT INTO user_settings (key, value) VALUES (?, ?)', [k, JSON.stringify(v)]);
      }
    },
  };
}
