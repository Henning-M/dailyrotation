// Curated World Bank indicators. Add more here; codes can be looked up at https://data.worldbank.org/indicator
// Only the newest year with good coverage is used (see worldbank.ts), so no year ranges here.

export interface Indicator {
  code: string;
  title: string;
  format: 'number' | 'percent' | 'usd' | 'compact';
  unit?: string;
  digits?: number;
  directions?: readonly ('desc' | 'asc')[]; // default: both
  highLabel?: string; // wording in the title, e.g. "highest"
  lowLabel?: string;
}

export const INDICATORS: Indicator[] = [
  { code: 'SP.DYN.TFRT.IN', title: 'Fertility rate (births per woman)', format: 'number', digits: 2, unit: 'births/woman' },
  { code: 'SP.DYN.LE00.IN', title: 'Life expectancy at birth', format: 'number', digits: 1, unit: 'years' },
  { code: 'NY.GDP.PCAP.CD', title: 'GDP per capita (current US$)', format: 'usd' },
  { code: 'EN.GHG.CO2.PC.CE.AR5', title: 'CO₂ emissions per capita', format: 'number', digits: 1, unit: 't' },
  { code: 'IT.NET.USER.ZS', title: 'Internet users (% of population)', format: 'percent', directions: ['desc'] },
  { code: 'EN.POP.DNST', title: 'Population density (people per km²)', format: 'number', digits: 0, unit: '/km²' },
  { code: 'AG.LND.FRST.ZS', title: 'Forest area (% of land area)', format: 'percent', directions: ['desc'] },
  { code: 'MS.MIL.XPND.GD.ZS', title: 'Military expenditure (% of GDP)', format: 'percent', directions: ['desc'] },
  { code: 'IT.CEL.SETS.P2', title: 'Mobile phone subscriptions per 100 people', format: 'number', digits: 0 },
  { code: 'SP.POP.TOTL', title: 'Population', format: 'compact', highLabel: 'largest', lowLabel: 'smallest' },
  { code: 'SP.URB.TOTL.IN.ZS', title: 'Urban population (% of total)', format: 'percent' },
  { code: 'SP.POP.65UP.TO.ZS', title: 'Population aged 65 and above (% of total)', format: 'percent' },
  { code: 'EG.ELC.RNEW.ZS', title: 'Renewable electricity output (% of total)', format: 'percent' },
];
