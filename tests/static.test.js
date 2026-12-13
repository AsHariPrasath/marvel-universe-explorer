import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { compilePath } from '../server/routes.js';

// These files also run in the browser in the GitHub Pages build (src/static/backend.js).
const SHARED = ['server/routes.js', 'server/db/tables.js', 'server/repo/entities.js', 'server/repo/user.js', 'server/repo/admin.js', 'server/services/search.js'];

describe('static build', () => {
  it('shared server code has no Node-only imports', () => {
    for (const f of SHARED) {
      const src = fs.readFileSync(path.resolve(f), 'utf8');
      expect(src, f).not.toMatch(/from ['"]node:|require\(|process\.env/);
    }
  });

  it('matches route paths with params', () => {
    const m = compilePath('/entities/:id');
    expect(m('/entities/mov-endgame')).toEqual({ id: 'mov-endgame' });
    expect(m('/entities/a%20b')).toEqual({ id: 'a b' });
    expect(m('/entities')).toBeNull();
    expect(m('/entities/x/y')).toBeNull();
    expect(compilePath('/me')('/me/')).toEqual({});
  });
});
