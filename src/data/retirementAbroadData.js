/* Weak35-B — retirement abroad and pension portability: the
 * modelled country tables and the pure state record.
 *
 * Audit (2026-12-24, base weak34 dc8f3366, grep-verified):
 * "retirement abroad", "retirement visa", "pension uprating",
 * "frozen pension" and "pension portability" appeared in ZERO
 * files under src/. What already existed, and is extended here
 * rather than duplicated:
 *  - golden / premium residency (visaMigrationEngine, Saudi
 *    premium and the UAE investor golden visa) — Saudi Arabia
 *    therefore gets no second route here, only a pointer;
 *  - digital-nomad visas and second homes (weak34-D), a
 *    temporary stay that never moves the household;
 *  - citizenship by residence (weak21) and the tax-depth record
 *    (weak29-A: selfTaxYear / taxReturnDue), which a move of
 *    tax residence reads but does not rewrite;
 *  - the pension itself: statePensionMonthly indexed each
 *    January in usRetirement, the private pot drawn down in
 *    retirementMoney, both paid and taxed in the monthly
 *    settlement of the country lived in. Moving country already
 *    converted every balance once (convertFinancesOnCountryMove)
 *    and then forgot the pension had an origin: a UK pension in
 *    Canada kept rising with Canadian prices, which is the one
 *    thing a frozen pension never does.
 *
 * What these tables add:
 *  - a retirement residence route where one is real among the
 *    18 (UAE retirement residence, Italy elective residence,
 *    France long-stay visitor, Switzerland retired residence,
 *    Germany independent-means residence, Brazil retirement
 *    visa, Türkiye residence for retirees, and two closed
 *    routes kept era-true: the UK retired-persons route to
 *    2008 and Australia's investor retirement visa to 2018),
 *    and an honest no-route sentence everywhere else;
 *  - pension portability by origin: whether the state pension
 *    is paid abroad at all, whether it keeps rising there
 *    (uprated) or is frozen at the figure it left with — the
 *    UK shape, uprated in some countries and frozen in others,
 *    modelled as a destination list — and the modelled
 *    withholding the origin takes from the private part;
 *  - healthcare abroad by destination: public cover a resident
 *    joins (free where a reciprocal arrangement with the origin
 *    is modelled), or private cover that must be bought as a
 *    condition of the permit.
 *
 * Every figure is MODELLED and labelled so wherever it is
 * printed. The outlines follow each country's real system, but
 * ages, income floors, fees and rates are a simplified table
 * for the 18 countries and the 1960-2025 era, not a statute.
 *
 * visa: route 'retire' | 'premium' (the existing Saudi premium
 *   residency owns it) | 'none'; name is the honest local name;
 *   from/until bound the modelled era (until 0 = still open);
 *   minAge the age gate; fee2026 / income2026 / savings2026 are
 *   native 2026 money of the DESTINATION (income2026 is the
 *   monthly pension floor, savings2026 the savings alternative
 *   where one stands, 0 = none); months is one grant,
 *   waitMonths the modelled decision wait; note is the
 *   plain-words shape, for 'none' the reason there is no route.
 * health: kind 'private' (cover must be bought, monthly2026 is
 *   the modelled premium in destination money), 'public'
 *   (resident public cover; monthly2026 is a modelled resident
 *   contribution, 0 where care is free at the point of use) or
 *   'none' (no route, nothing to join); reciprocal true where
 *   an origin in RECIPROCAL_HEALTH_ORIGINS joins free.
 * pension (by ORIGIN): paysAbroad 'yes' | 'citizen' (only
 *   citizens of the origin are paid abroad) | 'no'; uprating
 *   'everywhere' | 'treaty' (frozen in frozenDests, uprated
 *   elsewhere) | 'never'; withholding is the modelled share
 *   the origin withholds from the private part each month. */
export const RETIRE_COUNTRY = {
  egy: { visa: { route: 'none', name: 'no retirement residence', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'Egypt has no retirement residence modelled: a tourist entry renewed at a police station is a visit, not a right to settle here on a pension' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  sau: { visa: { route: 'premium', name: 'premium residency', from: 2019, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'Saudi Arabia has no retirement residence of its own modelled: the road that stands is premium residency, bought with a large fee or a high salary paid here, and it already stands on the Passport page' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  uae: { visa: { route: 'retire', name: 'retirement residence', from: 2019, until: 0, minAge: 55, fee2026: 3500, income2026: 15000, savings2026: 1000000, months: 60, waitMonths: 2,
      note: 'a five-year residence for a retired person over 55 with a pension, savings or a home here; it gives no right to a local job and no road to citizenship' },
    health: { kind: 'private', monthly2026: 900, reciprocal: false } },
  gbr: { visa: { route: 'retire', name: 'retired persons of independent means visa', from: 1960, until: 2008, minAge: 60, fee2026: 600, income2026: 1800, savings2026: 0, months: 60, waitMonths: 3,
      note: 'a residence for a retired person over 60 living on a pension from abroad, with no work allowed; the route closed to new applicants after 2008' },
    health: { kind: 'public', monthly2026: 0, reciprocal: true } },
  usa: { visa: { route: 'none', name: 'no retirement visa', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'the United States has no retirement visa modelled: a pension buys no residence here, and a tourist entry is a visit with a leaving date, not a home' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  deu: { visa: { route: 'retire', name: 'residence permit for a financially independent retiree', from: 2005, until: 0, minAge: 55, fee2026: 300, income2026: 2200, savings2026: 0, months: 24, waitMonths: 3,
      note: 'a residence permit for a retiree whose pension covers life here and whose health cover is paid; it gives no right to a local job' },
    health: { kind: 'private', monthly2026: 450, reciprocal: false } },
  can: { visa: { route: 'none', name: 'no retirement visa', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'Canada has no retirement visa modelled: the long visitor stay for a parent is a visit in a child\'s home, not a residence of your own' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  aus: { visa: { route: 'retire', name: 'investor retirement visa', from: 2005, until: 2018, minAge: 55, fee2026: 15000, income2026: 6000, savings2026: 750000, months: 48, waitMonths: 6,
      note: 'a temporary residence for a retired person over 55 with pension income and savings invested here; the route closed to new applicants after 2018' },
    health: { kind: 'private', monthly2026: 350, reciprocal: false } },
  nld: { visa: { route: 'none', name: 'no retirement residence', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'the Netherlands has no retirement residence modelled: its permits are for work, study, family or a business here, not for a pension paid from abroad' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  fra: { visa: { route: 'retire', name: 'long-stay visitor residence for a retiree', from: 2000, until: 0, minAge: 55, fee2026: 250, income2026: 1700, savings2026: 0, months: 12, waitMonths: 2,
      note: 'a one-year residence, renewed year by year, for a retiree living on a pension from abroad; it gives no right to a local job' },
    health: { kind: 'public', monthly2026: 150, reciprocal: true } },
  jpn: { visa: { route: 'none', name: 'no retirement residence', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'Japan has no retirement residence modelled: the long sightseeing stay for a wealthy visitor is a visit with a leaving date, not a home' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  ita: { visa: { route: 'retire', name: 'elective residence visa', from: 1998, until: 0, minAge: 55, fee2026: 300, income2026: 2600, savings2026: 0, months: 12, waitMonths: 3,
      note: 'a one-year residence, renewed year by year, for a retiree whose pension is paid from abroad and who does not work here' },
    health: { kind: 'public', monthly2026: 180, reciprocal: true } },
  sgp: { visa: { route: 'none', name: 'no retirement residence', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'Singapore has no retirement residence modelled: its passes are for work based here, and a tourist entry gives no right to settle' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  bra: { visa: { route: 'retire', name: 'retirement visa', from: 2017, until: 0, minAge: 55, fee2026: 800, income2026: 10000, savings2026: 0, months: 24, waitMonths: 3,
      note: 'a residence for a retired person whose pension is transferred here each month; it gives no right to a local job' },
    health: { kind: 'public', monthly2026: 0, reciprocal: false } },
  ind: { visa: { route: 'none', name: 'no retirement residence', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'India has no retirement residence modelled: a long tourist entry is a visit with a leaving date, not a right to settle here on a pension' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  che: { visa: { route: 'retire', name: 'residence permit for a retired person', from: 2008, until: 0, minAge: 55, fee2026: 600, income2026: 4500, savings2026: 0, months: 12, waitMonths: 3,
      note: 'a one-year residence, renewed year by year, for a retired person over 55 with close ties here and a pension that covers life here; it gives no right to a local job' },
    health: { kind: 'private', monthly2026: 380, reciprocal: false } },
  swe: { visa: { route: 'none', name: 'no retirement residence', from: 0, until: 0, minAge: 0, fee2026: 0, income2026: 0, savings2026: 0, months: 0, waitMonths: 0,
      note: 'Sweden has no retirement residence modelled: its permits are for work, study, family or a business here, not for a pension paid from abroad' },
    health: { kind: 'none', monthly2026: 0, reciprocal: false } },
  tur: { visa: { route: 'retire', name: 'short-term residence permit for a retiree', from: 2014, until: 0, minAge: 55, fee2026: 8000, income2026: 60000, savings2026: 0, months: 24, waitMonths: 2,
      note: 'a residence permit for a retiree whose pension covers life here and whose health cover is paid; it gives no right to a local job' },
    health: { kind: 'private', monthly2026: 6000, reciprocal: false } }
};
export function retireProfile(country) {
  return RETIRE_COUNTRY[country] || RETIRE_COUNTRY.usa;
}

/* Origins whose pensioners join a reciprocal destination's
   public cover free (modelled reciprocal healthcare area). */
export const RECIPROCAL_HEALTH_ORIGINS = ['gbr', 'deu', 'fra', 'ita', 'nld', 'swe', 'che'];

export const PENSION_ORIGIN = {
  egy: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.10,
    note: 'the Egyptian state pension is paid abroad and keeps rising with Egyptian prices (modelled)' },
  sau: { paysAbroad: 'citizen', uprating: 'everywhere', frozenDests: [], withholding: 0,
    note: 'the Saudi citizen pension is paid abroad to a Saudi citizen; a foreign worker\'s end-of-service money is a lump sum, not a pension that travels (modelled)' },
  uae: { paysAbroad: 'citizen', uprating: 'everywhere', frozenDests: [], withholding: 0,
    note: 'the UAE citizen pension is paid abroad to a UAE citizen; a foreign worker has no state pension here to take abroad (modelled)' },
  gbr: { paysAbroad: 'yes', uprating: 'treaty',
    frozenDests: ['egy', 'sau', 'uae', 'can', 'aus', 'sgp', 'bra', 'ind', 'jpn'],
    withholding: 0.15,
    note: 'the UK state pension is paid abroad, but it only keeps rising in countries with a reciprocal arrangement; in the others it is frozen at the figure it left with (modelled)' },
  usa: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.30,
    note: 'the US state benefit is paid abroad and keeps its yearly cost-of-living rise (modelled)' },
  deu: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.15,
    note: 'the German state pension is paid abroad and keeps rising with German pensions (modelled)' },
  can: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.25,
    note: 'the Canadian state pension is paid abroad for the years lived in Canada and keeps rising (modelled)' },
  aus: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.10,
    note: 'the Australian age pension is paid abroad in proportion to the years lived in Australia and keeps rising (modelled)' },
  nld: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.15,
    note: 'the Dutch state pension is paid abroad and keeps rising with Dutch prices (modelled)' },
  fra: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.12,
    note: 'the French state pension is paid abroad and keeps rising with French prices (modelled)' },
  jpn: { paysAbroad: 'yes', uprating: 'never', frozenDests: [], withholding: 0.20,
    note: 'the Japanese state pension is paid abroad, but the yearly price rise does not follow it abroad (modelled)' },
  ita: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.15,
    note: 'the Italian state pension is paid abroad and keeps rising with Italian prices (modelled)' },
  sgp: { paysAbroad: 'citizen', uprating: 'never', frozenDests: [], withholding: 0,
    note: 'the Singapore citizen payout is paid abroad to a citizen and does not rise with prices abroad (modelled)' },
  bra: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.15,
    note: 'the Brazilian state pension is paid abroad and keeps rising with Brazilian prices (modelled)' },
  ind: { paysAbroad: 'citizen', uprating: 'never', frozenDests: [], withholding: 0.20,
    note: 'the Indian employee pension is paid abroad to an Indian citizen and does not rise with prices abroad (modelled)' },
  che: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.10,
    note: 'the Swiss state pension is paid abroad and keeps rising with Swiss pensions (modelled)' },
  swe: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.20,
    note: 'the Swedish income pension is paid abroad and keeps rising; the guarantee top-up for a low pension stays in Sweden (modelled)' },
  tur: { paysAbroad: 'yes', uprating: 'everywhere', frozenDests: [], withholding: 0.15,
    note: 'the Turkish state pension is paid abroad and keeps rising with Turkish prices (modelled)' }
};
export function pensionOriginProfile(country) {
  return PENSION_ORIGIN[country] || PENSION_ORIGIN.usa;
}
/* 'uprated' | 'frozen' for one origin-to-destination pair
   (modelled table, read before the move and locked on it). */
export function pensionUpratingFor(origin, dest) {
  const p = pensionOriginProfile(origin);
  if (p.uprating === 'everywhere') return 'uprated';
  if (p.uprating === 'never') return 'frozen';
  return p.frozenDests.includes(dest) ? 'frozen' : 'uprated';
}

/* Stamp or repair the one record. Old-save safe: an absent
   record starts empty (no application, no stay, so loading an
   old life moves no money and no pension); a plausible existing
   record keeps its application and stay exactly and only
   missing fields are filled. A stay naming a country outside
   the 18, or the same origin and destination, is no stay. */
export function ensureRetireAbroadRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.retireAbroad || typeof S.retireAbroad !== 'object' || Array.isArray(S.retireAbroad)) {
    S.retireAbroad = { application: null, stay: null, returning: null,
      cooldownUntilAbs: null, lastTickAbs: null, modelled: true };
    return S.retireAbroad;
  }
  const r = S.retireAbroad;
  for (const k of ['application', 'stay', 'returning']) {
    if (r[k] != null && (typeof r[k] !== 'object' || Array.isArray(r[k]))) r[k] = null;
  }
  if (r.application && (!RETIRE_COUNTRY[r.application.dest]
    || !RETIRE_COUNTRY[r.application.origin]
    || r.application.dest === r.application.origin)) r.application = null;
  if (r.stay && (!RETIRE_COUNTRY[r.stay.dest] || !RETIRE_COUNTRY[r.stay.origin]
    || r.stay.dest === r.stay.origin)) r.stay = null;
  if (r.returning && !RETIRE_COUNTRY[r.returning.origin]) r.returning = null;
  if (r.cooldownUntilAbs === undefined) r.cooldownUntilAbs = null;
  if (r.lastTickAbs === undefined) r.lastTickAbs = null;
  if (r.modelled == null) r.modelled = true;
  return r;
}
