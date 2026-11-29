import { describe, expect, it } from 'vitest';
import { sourceOrder } from '../src/server/suggestions.js';
import type { Source } from '../src/server/sources/types.js';
import { seeded } from './helpers.js';

const src = (id: string, family?: string, weight = 1): Source => ({ id, name: id, family, weight, generate: async () => null });
const sources = [src('curated'), src('f1'), src('worldbank'), src('wikidata'), src('openligadb', 'football', 0.5), src('football', 'football', 0.5)];

describe('sourceOrder', () => {
  it('tries every source exactly once', () => {
    const order = sourceOrder(sources, new Set(), seeded(1));
    expect(order.map((s) => s.id).sort()).toEqual(sources.map((s) => s.id).sort());
  });

  it('puts the other football source last when one football source is shown elsewhere', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const order = sourceOrder(sources, new Set(['openligadb', 'f1']), seeded(seed)).map((s) => s.id);
      // fresh families first (curated, worldbank, wikidata in some order), avoided families after
      expect(order.slice(0, 3).sort()).toEqual(['curated', 'wikidata', 'worldbank']);
      expect(order.slice(3).sort()).toEqual(['f1', 'football', 'openligadb']);
    }
  });
});
