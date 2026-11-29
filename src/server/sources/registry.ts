// All ranking sources. To add a source: write a module exporting a `Source` (see types.ts) and list it here.

import type { Source } from './types.js';
import { curatedSource } from './curated.js';
import { f1Source } from './f1.js';
import { worldBankSource } from './worldbank.js';
import { wikidataSource } from './wikidata.js';
import { footballSource } from './football.js';
import { openLigaDbSource } from './openligadb.js';
import { config } from '../config.js';

export const SOURCES: Source[] = [
  curatedSource,
  f1Source,
  worldBankSource,
  wikidataSource,
  openLigaDbSource,
  ...(config.apiFootballKey ? [footballSource] : []), // needs an API key
];
