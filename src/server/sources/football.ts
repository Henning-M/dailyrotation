// Top scorers of the big five European football leagues from API-Football (api-sports.io).
// Needs a (free) API key in API_FOOTBALL_KEY; without it the source is switched off (see registry.ts).
// The free plan allows 100 requests per day and only some recent seasons. Finished seasons are cached
// forever, so each league/season is fetched at most once. If the plan rejects a season, the allowed
// range from the error message is used for the following attempts.

import { config } from '../config.js';
import type { RankingCandidate } from '../../shared/types.js';
import { SourceError, type Source, type SourceContext } from './types.js';
import { pickRandom, rankEntries } from './util.js';

export const LEAGUES = [
  { id: 39, name: 'Premier League' },
  { id: 78, name: 'Bundesliga' },
  { id: 135, name: 'Serie A' },
  { id: 140, name: 'La Liga' },
  { id: 61, name: 'Ligue 1' },
] as const;

interface TopScorersResponse {
  errors?: unknown[] | Record<string, string>;
  response?: {
    player: { name: string; firstname?: string | null; lastname?: string | null };
    statistics: { team?: { name?: string }; league?: { id?: number }; goals?: { total?: number | null } }[];
  }[];
}

/** Error text of an API-Football response ("errors" is [] when everything is fine), or null. */
export function apiError(json: TopScorersResponse): string | null {
  const e = json.errors;
  if (!e) return null;
  const messages = Array.isArray(e) ? e.map(String) : Object.values(e).map(String);
  return messages.length > 0 ? messages.join('; ') : null;
}

/** "2024" -> "2024/25" */
export function seasonLabel(season: number): string {
  return `${season}/${String((season + 1) % 100).padStart(2, '0')}`;
}

/**
 * The last finished seasons (API season = year it started). Leagues end in May, so from June on the
 * season that started last year counts as finished.
 */
export function finishedSeasons(now: Date, count: number): number[] {
  const last = now.getUTCMonth() >= 5 ? now.getUTCFullYear() - 1 : now.getUTCFullYear() - 2;
  return Array.from({ length: count }, (_, i) => last - i);
}

export function parseTopScorers(leagueId: number, season: number, json: TopScorersResponse): RankingCandidate {
  const league = LEAGUES.find((l) => l.id === leagueId);
  const items = (json.response ?? []).map((row) => {
    // a player transferred within the league has one statistics entry per team: add them up
    const stats = row.statistics.filter((s) => s.league?.id === undefined || s.league.id === leagueId);
    const goals = stats.reduce((sum, s) => sum + (s.goals?.total ?? 0), 0);
    const teams = [...new Set(stats.map((s) => s.team?.name).filter(Boolean))].join(' / ');
    return { label: row.player.name, value: goals, display: `${goals} goals${teams ? ` · ${teams}` : ''}` };
  });
  return {
    id: `football:${leagueId}:${season}`,
    title: `Top scorers ${league?.name ?? `league ${leagueId}`} ${seasonLabel(season)}`,
    source: 'API-Football',
    // ties keep the API order (it already sorts equal goals by further criteria)
    entries: rankEntries(items, 'desc', { limit: 20 }),
  };
}

/** Seasons the free plan allows, learned from an error like "... try from 2021 to 2023." */
let allowedRange: [number, number] | null = null;

export function rangeFromPlanError(message: string): [number, number] | null {
  const m = /from (\d{4}) to (\d{4})/.exec(message);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function candidateSeasons(): number[] {
  if (config.footballSeasons.length > 0) return config.footballSeasons;
  if (allowedRange) {
    const [from, to] = allowedRange;
    return [to, to - 1].filter((s) => s >= from);
  }
  return finishedSeasons(new Date(), 2);
}

export const footballSource: Source = {
  id: 'football',
  name: 'Football top scorers (API-Football)',
  family: 'football',
  weight: 0.5, // the football family together weighs as much as one other source
  async generate(ctx: SourceContext) {
    let lastError: string | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const options = LEAGUES.flatMap((l) => candidateSeasons().map((season) => ({ league: l.id, season }))).filter(
        (o) => !ctx.excludeIds.has(`football:${o.league}:${o.season}`),
      );
      if (options.length === 0) return null;
      const { league, season } = pickRandom(options, ctx.rng);
      try {
        const json = await ctx.fetchJson<TopScorersResponse>(
          `${config.apiFootballBaseUrl}/players/topscorers?league=${league}&season=${season}`,
          {
            maxAgeMs: Infinity, // finished seasons do not change
            headers: { 'x-apisports-key': config.apiFootballKey ?? '' },
            validate: (body) => apiError(body as TopScorersResponse), // errors come with HTTP 200: never cache them
          },
        );
        const candidate = parseTopScorers(league, season, json);
        if (candidate.entries.length >= ctx.minEntries) return candidate;
      } catch (err) {
        if (!(err instanceof SourceError)) throw err;
        lastError = err.message;
        const range = rangeFromPlanError(err.message);
        if (!range || config.footballSeasons.length > 0) throw err; // not a season problem (key, quota, ...)
        allowedRange = range;
      }
    }
    if (lastError) throw new SourceError(lastError);
    return null;
  },
};
