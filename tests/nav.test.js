import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { NAV_ITEMS, LIST_PAGES, TYPE_META, ROUTES } from '../src/config/nav.js';

const main = fs.readFileSync(path.resolve('src/main.jsx'), 'utf8');
const iconFile = fs.readFileSync(path.resolve('src/components/Icon.jsx'), 'utf8');

describe('navigation', () => {
  it('has at least 27 navigation destinations', () => {
    expect(NAV_ITEMS.length).toBeGreaterThanOrEqual(27);
  });

  it('routes every nav item', () => {
    for (const item of NAV_ITEMS) {
      if (item.path === '/') continue;
      const seg = item.path.slice(1);
      const routed = main.includes(`path: '${seg}'`) || Object.keys(LIST_PAGES).includes(item.path);
      expect(routed, item.path).toBe(true);
    }
  });

  it('uses only icons the Icon component knows', () => {
    const names = [...NAV_ITEMS.map((n) => n.icon), ...Object.values(TYPE_META).map((t) => t.icon)];
    for (const n of new Set(names)) expect(iconFile.includes(n), n).toBe(true);
  });

  it('lists unique routes', () => {
    expect(new Set(ROUTES).size).toBe(ROUTES.length);
  });
});
