// Picks a source for a suggestion slot and asks it for a candidate.
// Source families already shown in other slots are avoided where possible, so the suggestions are mixed
// (e.g. never two football top-scorer lists while another kind of source is still available).
// If a source fails or has nothing left, the next source is tried.

import type { RankingCandidate } from '../shared/types.js';
import type { Rng } from './draw.js';
import { weightedPick } from './draw.js';
import type { Source, SourceContext } from './sources/types.js';

export interface SuggestResult {
  candidate: RankingCandidate;
  sourceId: string;
}

const familyOf = (s: Source) => s.family ?? s.id;

/**
 * Order in which sources are tried: weighted random, families not shown elsewhere first.
 * `avoid` holds the source ids of the other slots.
 */
export function sourceOrder(sources: Source[], avoid: Set<string>, rng: Rng): Source[] {
  const avoidFamilies = new Set(sources.filter((s) => avoid.has(s.id)).map(familyOf));
  const order: Source[] = [];
  const pool = [...sources];
  while (pool.length > 0) {
    const fresh = pool.filter((s) => !avoidFamilies.has(familyOf(s)));
    const s = weightedPick(fresh.length > 0 ? fresh : pool, (x) => x.weight, rng);
    order.push(s);
    pool.splice(pool.indexOf(s), 1);
  }
  return order;
}

/** Tries the sources in the given order (see sourceOrder) until one delivers a suitable candidate. */
export async function suggest(
  orderedSources: Source[],
  ctx: SourceContext,
  log: (msg: string) => void = console.warn,
): Promise<SuggestResult> {
  const errors: string[] = [];
  for (const source of orderedSources) {
    try {
      const candidate = await source.generate(ctx);
      if (candidate && candidate.entries.length >= ctx.minEntries && !ctx.excludeIds.has(candidate.id)) {
        return { candidate, sourceId: source.id };
      }
      errors.push(`${source.name}: nothing suitable found`);
    } catch (err) {
      const msg = `${source.name}: ${err instanceof Error ? err.message : String(err)}`;
      log(`[suggest] ${msg}`);
      errors.push(msg);
    }
  }
  throw new Error(`No suggestion available (${errors.join('; ')})`);
}
