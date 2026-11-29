// Bundesliga top scorers from OpenLigaDB (community-maintained, free, no API key).
// Data is complete from 2010/11 on; single goal counts can be off by one or two compared to the
// official statistics, which does not matter for the speaking order.
// Candidates use the same ids as the API-Football source (football:78:<season>), so a Bundesliga
// season is never used twice, whichever source delivered it.

import { config } from '../config.js';
import type { RankingCandidate } from '../../shared/types.js';
import type { Source, SourceContext } from './types.js';
import { finishedSeasons, seasonLabel } from './football.js';
import { randomInt, rankEntries } from './util.js';

const BUNDESLIGA_ID = 78; // API-Football league id, shared candidate ids

interface GoalGetter {
  goalGetterId: number;
  goalGetterName: string;
  goalCount: number;
}

export function parseGoalGetters(season: number, rows: GoalGetter[]): RankingCandidate {
  const items = rows.map((r) => ({
    // some older entries are stored as "Lastname, Firstname"
    label: r.goalGetterName.includes(',') ? r.goalGetterName.split(',').map((s) => s.trim()).reverse().join(' ') : r.goalGetterName.trim(),
    value: r.goalCount,
    display: `${r.goalCount} goals`,
  }));
  return {
    id: `football:${BUNDESLIGA_ID}:${season}`,
    title: `Top scorers Bundesliga ${seasonLabel(season)}`,
    source: 'OpenLigaDB',
    entries: rankEntries(items, 'desc', { limit: 20 }),
  };
}

export const openLigaDbSource: Source = {
  id: 'openligadb',
  name: 'Bundesliga top scorers (OpenLigaDB)',
  family: 'football',
  weight: 0.5, // the football family together weighs as much as one other source
  async generate(ctx: SourceContext) {
    const last = finishedSeasons(new Date(), 1)[0];
    for (let attempt = 0; attempt < 6; attempt++) {
      const season = randomInt(config.openLigaDbFirstSeason, last, ctx.rng);
      if (ctx.excludeIds.has(`football:${BUNDESLIGA_ID}:${season}`)) continue;
      const rows = await ctx.fetchJson<GoalGetter[]>(`${config.openLigaDbBaseUrl}/getgoalgetters/bl1/${season}`, {
        maxAgeMs: Infinity, // finished seasons
        validate: (json) => (Array.isArray(json) ? null : 'unexpected response'),
      });
      const candidate = parseGoalGetters(season, rows);
      if (candidate.entries.length >= ctx.minEntries) return candidate;
    }
    return null;
  },
};
