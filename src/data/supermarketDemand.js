/* v514 SUPERMARKET DEMAND. What a floor sells is set by who lives around it, what they spend on food, and how much of
   that the floor wins. It is NOT set by the rent the floor pays. Every row carries its dated source; anything with no
   source is refused by name or labelled an assumption on screen.

   Spend per head (CAPMAS Household Income, Expenditure and Consumption Survey, HIECS, 2021/22, the latest edition
   published; the 2023/24 edition was still unpublished in October 2026):
     mean annual household spend on food and non-alcoholic beverages 26,706.60 EGP (12,463 households)
     mean household size 4.049 persons
     = 6,596 EGP per person per year, in 2021/22 money.
   The figures are the ERF harmonised file of the CAPMAS survey (sample means, as the portal prints them). Food spend there
   includes own-grown and gifted food and excludes meals taken away or eaten out. It is a national figure: no Cairo or
   Alexandria split is sourced, so none is used. */
export const HIECS = {
  edition: 'CAPMAS HIECS 2021/22',
  publishedNote: 'data published by CAPMAS in November 2024; the 2023/24 edition had not been released by October 2026',
  moneyYear: 2022,
  foodPerHouseholdYear: 26706.601,
  householdSize: 4.049,
  households: 12463,
  perHeadYear: 26706.601 / 4.049,
  urlFood: 'https://www.erfdataportal.com/index.php/catalog/309/variable/F11/V1545?name=FOODEXP',
  urlSize: 'https://erfdataportal.com/index.php/catalog/309/variable/F11/V1456',
  urlStudy: 'https://metadata.capmas.gov.eg/ar/index.php/catalog/1906'
};

/* National growth, from CAPMAS's own population clock: 107 million on 2 November 2024, 108 million on 16 August 2025,
   one million in 287 days. That is 1.18% a year. The projection from the 2017 census to the year played is MODELLED. */
export const GROWTH = {
  perYear: Math.pow(1 + 1e6 / 107.5e6, 365 / 287) - 1,
  basis: 'CAPMAS population clock: 107 million on 2 November 2024, 108 million on 16 August 2025 (287 days)',
  url: 'https://english.ahram.org.eg/NewsContentP/1/551316/Egypt/Egypt;s-population-reaches--million-CAPMAS.aspx',
  censusYear: 2017.24
};
/* v561 - GROWING A 2017 DISTRICT BACKWARDS. The rate above is the 2024-25 clock rate, 1.18% a year. Egypt did not grow
   at that rate in the 1990s: CAPMAS's own census series has 59.3 million in 1996, 72.8 million in 2006 and 94.8 million
   in 2017, which is 2.05% a year over the first decade and 2.56% over the second. Walking a 2017 district back to 1997
   at the modern rate left it about a quarter too high, and every shop's door with it. This walks the census series
   instead, and the clock rate from 2017 forward. */
export const CENSUS_SERIES = { y1996: 59.3e6, y2006: 72.8e6, y2017: 94.8e6,
  basis: 'CAPMAS census series: 59.3m (1996), 72.8m (2006), 94.8m (2017)',
  url: 'https://egypt.unfpa.org/sites/default/files/pub-pdf/nps_booklet_english_v1.4.pdf' };
export function populationFactor(year) {
  const y = (Number(year) || 2026) + 0.5;
  const base = CENSUS_SERIES.y2017;
  if (y >= GROWTH.censusYear) return Math.pow(1 + GROWTH.perYear, y - GROWTH.censusYear);
  let pop;
  if (y >= 2006) pop = CENSUS_SERIES.y2006 * Math.pow(base / CENSUS_SERIES.y2006, (y - 2006) / 11);
  else pop = CENSUS_SERIES.y1996 * Math.pow(CENSUS_SERIES.y2006 / CENSUS_SERIES.y1996, (y - 1996) / 10);
  return pop / base;
}

/* Census 2017 (28 March 2017), CAPMAS, by qism, with the game district it is read as. The mapping is a judgement and is
   printed as one. A district with no row here is refused. */
const GC = 'https://www.citypopulation.de/en/egypt/greatercairo/';
const ALX = 'http://swideg-geography.blogspot.com/2018/03/2017_20.html';
export const DISTRICT_CENSUS = {
  'Maadi': { pop: 88575, unit: 'Maadi qism', url: GC },
  'Heliopolis': { pop: 134116, unit: 'Misr al-Gedida qism', url: GC },
  'Nasr City': { pop: 634818 + 72182, unit: 'Nasr City 1 and 2 qisms', url: GC },
  'Downtown Cairo': { pop: 10563, unit: 'Qasr an-Nil qism (Downtown also reaches into Abdeen, not read)', url: GC },
  'Mohandessin': { pop: 278479, unit: 'Agouza qism (most of Agouza is called Mohandessin; Mohandessin also reaches into Dokki, not read)', url: GC },
  'Sidi Gaber': { pop: 251526, unit: 'Sidi Gaber qism', url: ALX },
  'San Stefano': { pop: 56580, unit: 'San Stefano shiyakha (First Raml qism)', url: ALX },
  'Maamura': { pop: 82898, unit: 'Maamura shiyakha (Second Montazah qism)', url: ALX },
  'Agami': { pop: 361940, unit: 'Agami shiyakha, which the census counts with Bitash east and west (Dekheila qism)', url: ALX },
  'Ameriya': { pop: 475071 + 278266, unit: 'First and Second Ameriya qisms', url: ALX },
  'King Mariout': { pop: 63550, unit: 'Kingi Mariout shiyakha (Second Ameriya qism)', url: ALX },
  'Borg El Arab': { pop: 21439, unit: 'Borg El Arab city only, not its villages', url: ALX }
};

/* Three districts have no row in the 2017 census tables, but CAPMAS's 2018 population ESTIMATE by shiyakha has one
   (ar.wikipedia "List of Egyptian shiyakhas", citing "Population estimates 2018"). These are an estimate, not the census,
   and are projected from 2018 instead of March 2017. Smouha 68,630, Miami 102,577, Asafra (Al-Asafra) 251,554. */
const SHY = 'https://ar.wikipedia.org/wiki/%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%B4%D9%8A%D8%A7%D8%AE%D8%A7%D8%AA_%D9%85%D8%B5%D8%B1';
const EST = { baseYear: 2018.0, basis: 'CAPMAS 2018 population estimate by shiyakha, reproduced second-hand from a Wikipedia list (no CAPMAS primary table could be opened); not the 2017 census', url: SHY };
DISTRICT_CENSUS['Smouha'] = { pop: 68630, unit: 'Smouha shiyakha', ...EST };
DISTRICT_CENSUS['Miami'] = { pop: 102577, unit: 'Miami shiyakha', ...EST };
DISTRICT_CENSUS['Asafra'] = { pop: 251554, unit: 'Al-Asafra shiyakha', ...EST };

/* A district with no population row at all is refused by name, and its floor stays on the old rent-derived basis, with
   the face saying so, until a population is sourced. */
export const DISTRICT_CENSUS_REFUSED = {};

/* Who else sells groceries in the district. Competing supermarket floor area per district is not published anywhere
   found, so it is an ASSUMPTION, printed as one: 30 m of competing supermarket floor per 1,000 residents. */
export const COMPETING = {
  sqmPer1000: 30,
  assumption: 'AN ASSUMPTION, not a sourced figure: 30 m² of competing supermarket floor per 1,000 residents. Neither Euromonitor\'s Egypt supermarket report nor the USDA FAS Retail Foods Annual of 3 July 2026 gives supermarket floor area per head or per district, so this number rests on nothing measured, and every share and takings figure that uses it moves with it'
};

/* Supermarkets do not get the whole food spend. Euromonitor, quoted in the USDA FAS Egypt Exporter Guide Annual of
   31 December 2025: small local grocers hold over 50 percent of market sales by value. The supermarket pool is therefore
   taken as at most 50 percent of food spend (an upper bound, not a measured share). */
export const POOL = {
  share: 0.5,
  basis: 'Euromonitor via USDA FAS Exporter Guide Annual EG2025-0032, 31 December 2025: small local grocers hold over 50% of sales by value',
  url: 'https://apps.fas.usda.gov/newgainapi/api/Report/DownloadReportByFileName?fileName=Exporter+Guide+Annual_Cairo_Egypt_EG2025-0032.pdf'
};

/* The most a floor can sell: the sales density of a listed premium grocer, Spinneys FY2025 revenue AED 3,646,759k over
   906,000 sq ft of gross selling area at the end of 2025 (VASRO GmbH update report, 16 February 2026). It is a Gulf
   density at Gulf prices, converted at the game's own AED to EGP rate, so it is a ceiling, not a forecast. */
export const CAPACITY = {
  revenueAedK: 3646759,
  sqft: 906000,
  sqmPerSqft: 0.09290304,
  aedPerSqmYear: 3646759000 / (906000 * 0.09290304),
  moneyYear: 2026,
  basis: 'Spinneys 1961 Holding PLC FY2025 revenue AED 3,646,759k over 906,000 sq ft gross selling area (VASRO GmbH, 16 February 2026); a Gulf density, so a ceiling',
  url: 'https://vasro.de/wp-content/uploads/2026/02/VASRO-GmbH_Update-Report_Spinneys_021626_EN.pdf'
};
