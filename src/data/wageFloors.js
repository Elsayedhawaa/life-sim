/* THE FLOOR UNDER A WAGE IS A LAW, NOT A CALIBRATION.
   roleWageLocal has always built a wage out of a country's mid salary times a role factor, which is a decent way to price a
   job and no way at all to price the lowest one. The cleaner factor is 0.5, so a London cleaner came out at 1,915 a month:
   11.47 an hour over a 40-hour week, under the 12.71 National Living Wage. Nothing in the model noticed, because nothing in
   the model had ever been told what the law pays.
   This file is that floor, one row per country, each with the figure the statute sets, the date it took effect and where it
   was read. The floor is per hour where the law is per hour and per month where the law is per month, and it is turned into
   a monthly wage on the same 40-hour week the rest of the game bills on (40 x 52 / 12 = 173.33 hours a month).
   THREE ANSWERS, AND THEY ARE NOT THE SAME ANSWER.
     - a figure: the country has a statutory floor and a role's wage may not fall under it.
     - statutory: false: the country has no statutory minimum wage at all, and that is a fact with a source on it (Italy and
       Sweden set pay by collective agreement, Singapore by negotiation, Switzerland by canton). No floor applies, and the
       model's own wage stands.
     - no row at all: nobody has sourced this country yet. That is not a licence to guess, so the country fails closed and
       says so: its businesses cannot hire until a floor is sourced. A hire that cannot happen is a smaller loss than a wage
       that lies about the law.
   A floor is a floor until a new order replaces it. These rows are the 2026 rates and they are not indexed forward; when a
   country uprates, the row is replaced with the new figure and the new date, which is what a statutory floor does. */
export const MONTHLY_HOURS = 40 * 52 / 12; /* 173.33 — the same full-time week businessCapacity bills on */

export const WAGE_FLOORS = {
  gbr: { hourly: 12.71, basis: 'National Living Wage, workers aged 21 and over', date: '2026-04-01', source: 'GOV.UK, National Minimum Wage rates', url: 'https://www.gov.uk/national-minimum-wage-rates' },
  usa: { hourly: 7.25, basis: 'federal minimum wage, Fair Labor Standards Act (states may set higher)', date: '2009-07-24', source: 'U.S. Department of Labor, Wage and Hour Division', url: 'https://www.dol.gov/agencies/whd/minimum-wage/state' },
  deu: { hourly: 13.90, basis: 'gesetzlicher Mindestlohn, bruto per hour', date: '2026-01-01', source: 'Bundesministerium für Arbeit und Soziales, Mindestlohn', url: 'https://www.bmas.de/DE/Arbeit/Arbeitsrecht/Mindestlohn/Informationen-zum-Mindestlohn/informationen-zum-mindestlohn-deutsch.html' },
  fra: { hourly: 12.02, basis: 'Smic horaire brut', date: '2026-01-01', source: 'Urssaf, montant du Smic', url: 'https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/montant-smic.html' },
  nld: { hourly: 14.99, basis: 'wettelijk minimumuurloon, 21 and over', date: '2026-07-01', source: 'Rijksoverheid, bedragen minimumloon 2026', url: 'https://www.rijksoverheid.nl/themas/werk/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2026' },
  can: { hourly: 18.15, basis: 'federal minimum wage (provinces may set higher)', date: '2026-04-01', source: 'Government of Canada, federal minimum wage increase', url: 'https://www.canada.ca/en/employment-social-development/news/2026/03/government-of-canada-raises-the-federal-minimum-wage.html' },
  aus: { hourly: 26.44, basis: 'national minimum wage, 38-hour week', date: '2026-07-01', source: 'Fair Work Commission, national minimum wage', url: 'https://www.fwc.gov.au/work-conditions/minimum-wages-and-conditions/national-minimum-wage' },
  jpn: { hourly: 1177, basis: 'national weighted average of the prefectural minimum wages', date: '2026-10-01', source: 'JILPT, 2026 minimum wage revision (national weighted average)', url: 'https://www.jil.go.jp/kokunai/blt/backnumber/2026/10/special_03.html' },
  ind: { monthly: 23376.43, basis: 'Karnataka scheduled employment, zone 1, unskilled: 899.09 a day over 26 days', date: '2026-05-22', source: 'Karnataka minimum wages notification, 22 May 2026', url: 'https://www.fundraksha.com/hr-software/minimum-wages-in-karnataka' },
  bra: { monthly: 1621, basis: 'salário mínimo nacional', date: '2026-01-01', source: 'Decreto 12.797/2025, Presidência da República', url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm' },
  tur: { monthly: 33030, basis: 'asgari ücret, net monthly', date: '2026-01-01', source: 'T.C. Çalışma ve Sosyal Güvenlik Bakanlığı, asgari ücret', url: 'https://www.csgb.gov.tr/poco-pages/asgari-ucret/' },
  egy: { monthly: 7000, basis: 'private-sector minimum wage', date: '2025-03-01', source: 'Egypt State Information Service, private-sector minimum wage', url: 'https://www.sis.gov.eg/Story/204802/Egypt-raises-minimum-wage-for-private-sector-to-EGP-7,000?lang' },
  sau: { monthly: 4000, basis: 'Nitaqat minimum wage for Saudi nationals', date: '2026-01-01', source: 'Saudi Press Agency, minimum wage decision', url: 'https://www.spa.gov.sa/en/e6780322f3' },
  ita: { statutory: false, basis: 'no statutory minimum wage; pay is set by national collective agreements', source: 'Eurofound, Italy, minimum wage', url: 'https://www.eurofound.europa.eu/en/countries/italy/minimum-wage' },
  swe: { statutory: false, basis: 'no statutory minimum wage; pay is set by collective agreements', source: 'Medlingsinstitutet, the collective bargaining system', url: 'https://mi.se/english/the-collective-bargaining-system' },
  sgp: { statutory: false, basis: 'no minimum wage; pay is by negotiation, with sectoral Progressive Wage Model floors', source: 'Ministry of Manpower, does the Employment Act regulate salary', url: 'https://www.mom.gov.sg/faq/salary/does-the-employment-act-regulate-the-amount-of-salary-to-be-paid' },
  uae: { statutory: false, basis: 'no general minimum wage for private-sector workers; a floor applies only to Emirati nationals under Emiratisation support', source: 'TaxAdvisors.ae guide to the UAE minimum wage (secondary source: the Labour Law sets no general floor)', url: 'https://taxadvisors.ae/guides/minimum-wage-uae/' },
  che: { statutory: false, basis: 'no national minimum wage; some cantons set one', source: 'ch.ch, minimum wage and average salary', url: 'https://www.ch.ch/en/work/salary/minimum-wage-and-average-salary/' }
};

/* One function answers the whole question, so a caller never has to know whether the law is hourly or monthly. */
export function wageFloorFor(country) {
  const row = WAGE_FLOORS[String(country || '')];
  if (!row) return { status: 'missing', country: String(country || '') };
  if (row.statutory === false) return { status: 'none', country: String(country || ''), basis: row.basis, source: row.source, url: row.url };
  const monthly = row.monthly != null ? Math.round(row.monthly) : Math.round(row.hourly * MONTHLY_HOURS);
  return {
    status: 'floor',
    country: String(country || ''),
    monthly,
    hourly: row.hourly != null ? row.hourly : row.monthly / MONTHLY_HOURS,
    basis: row.basis,
    date: row.date,
    source: row.source,
    url: row.url
  };
}

/* The monthly wage a role may not fall under, or null where the law sets no floor.
   v729 - A FLOOR FROM 2025 DOES NOT PRICE A WAGE IN 1998. The rows are the rate a statute sets and the date it took effect,
   and every wage in the game is era-scaled to the year played. A floor compared against such a wage without the same
   treatment is a figure from the wrong year: Egypt's 7,000 a month lifted a 1998 Cairo barista from 471 to 7,000, a
   fourteen-fold rise from a law passed twenty-seven years after the month being billed, and his cafe's opening month went
   from a small profit to a 31,671 loss. A year before the row's own date has no sourced floor, so nothing is invented for
   it and the model's wage stands. The date on the row decides, never the caller's guess. */
export function floorMonthlyWage(country, year) {
  const f = wageFloorFor(country);
  if (f.status !== 'floor') return null;
  const from = Number(String(f.date || '').slice(0, 4));
  if (year != null && from && Number(year) < from) return null;
  return f.monthly;
}
