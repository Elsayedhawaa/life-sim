/* Weak36-B — benefits & support depth: the modelled country tables
 * and the pure state record.
 *
 * Audit (2026-12-24, base weak35 85d8a362, grep-verified):
 * "carer allowance", "pension credit", "housing benefit",
 * "free school meals", "blue badge", "bereavement benefit" and
 * "council tax reduction" appeared in ZERO files under src/;
 * "universal credit" in one mention. What already existed, and is
 * extended here rather than duplicated:
 *  - child benefit and family-leave pay (parentalLeave, weak26-A):
 *    per child, income-tapered, settled beside leave pay;
 *  - the disability / incapacity benefit (insuranceCompletion,
 *    weak20-A/23-A): an income-replacement benefit that already
 *    never pays beside unemployment or sick leave;
 *  - unemployment pay and sick leave (economyEngine settlement);
 *  - the state pension (retirementMoney / usRetirement): paid and
 *    indexed, with no means-tested top-up under it;
 *  - the care means test (careFunding, weak31-B): capital limits,
 *    tariff income and a gift-deprivation lookback for care fees;
 *  - local-tax banding (civicLocal, weak33-B): a banded bill
 *    reconciled against the monthly property-tax estimate as a
 *    top-up or rebate, with single/student/low-income discounts.
 * What was missing was the whole means-tested support layer under
 * those: a carer's allowance, a pension-age top-up, housing-cost
 * support for renters, an in-work top-up, free school meals, a
 * mobility extra-costs payment with a parking badge, a bereavement
 * payment, and a local-tax reduction on the banded bill.
 *
 * Every figure is MODELLED and labelled so wherever it is printed.
 * The outlines follow each country's real system (a carer's
 * allowance with an earnings limit in the UK and Ireland shape, a
 * pension guarantee in the pension-credit / SSI / Grundsicherung
 * shape, housing support capped by local rent, an in-work credit
 * tapered away, school meals for low-income children, a mobility
 * payment with a blue-badge-style parking concession where that is
 * real, a bereavement lump plus months, a council-tax-style
 * reduction), but amounts, tapers and start years are a simplified
 * table for the 18 countries and the 1960-2025 era, not a statute.
 * Amounts are 2026 US-dollar terms, converted and era-priced by
 * eraUsdCost like every other modelled fee, so Egypt's thin system
 * and the Gulf citizen-only schemes read honestly smaller, and an
 * expatriate in the Gulf is told plainly there is no scheme for
 * them rather than being quietly paid one.
 *
 * Per scheme: from = first modelled year the scheme reaches
 * ordinary people here (0 = never modelled here, and the lock says
 * so); usd = the monthly amount in 2026 US-dollar terms before
 * taper; taper = the share of assessed income above the disregard
 * that comes off the payment; disregardUsd = monthly income ignored
 * before the taper bites. capitalUpperUsd / capitalLowerUsd are the
 * means-test capital limits; between them tariff income of
 * tariffRate of the excess a month is assumed (the careFunding
 * shape); lookbackYears is how long a recorded gift still counts
 * as your capital. citizenOnly marks the Gulf citizen schemes.
 * waitMonths is the modelled claim wait, reviewMonths the
 * recertification cycle. badge marks a real parking concession.
 */
const S = (from, usd, taper, disregardUsd, extra = {}) =>
  ({ from, usd, taper, disregardUsd, ...extra });

export const BENEFIT_RULES = {
  egy: { shape: 'thin', citizenOnly: false, capitalUpperUsd: 6000, capitalLowerUsd: 2000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'Egypt has a thin modelled safety net: a small social pension and school-meal help for the poorest, and no carer, housing or in-work scheme of the kind modelled elsewhere. Family carries most of the weight here, and the game says so plainly.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1960, 160, 1, 0),
    housing: S(0, 0, 0, 0), inWork: S(0, 0, 0, 0),
    schoolMeals: S(1990, 30, 0.35, 220), mobility: S(0, 0, 0, 0, { badge: false }),
    bereavement: S(1960, 300, 0, 0, { monthlyUsd: 60, months: 6, childMonthlyUsd: 85, childMonths: 12 }),
    localTaxReduction: S(0, 0, 0, 0, { maxPct: 0 }) },
  sau: { shape: 'citizen', citizenOnly: true, capitalUpperUsd: 15000, capitalLowerUsd: 5000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'Saudi support is a citizen scheme in this game: citizens draw a social-security pension top-up and family help, and an expatriate worker draws none of it — end-of-service money is the expatriate road, not a benefit.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1962, 320, 1, 0),
    housing: S(2017, 260, 0.65, 300), inWork: S(0, 0, 0, 0),
    schoolMeals: S(0, 0, 0, 0), mobility: S(1973, 230, 0.5, 300, { badge: true }),
    bereavement: S(1962, 900, 0, 0, { monthlyUsd: 180, months: 12, childMonthlyUsd: 240, childMonths: 18 }),
    localTaxReduction: S(0, 0, 0, 0, { maxPct: 0 }) },
  uae: { shape: 'citizen', citizenOnly: true, capitalUpperUsd: 15000, capitalLowerUsd: 5000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'Emirati support is a citizen scheme in this game: citizens draw a pension top-up and housing help, and an expatriate draws none of it — the end-of-service gratuity is the expatriate road, not a benefit.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1999, 380, 1, 0),
    housing: S(2008, 320, 0.65, 300), inWork: S(0, 0, 0, 0),
    schoolMeals: S(0, 0, 0, 0), mobility: S(1999, 260, 0.5, 300, { badge: true }),
    bereavement: S(1999, 1000, 0, 0, { monthlyUsd: 200, months: 12, childMonthlyUsd: 260, childMonths: 18 }),
    localTaxReduction: S(0, 0, 0, 0, { maxPct: 0 }) },
  gbr: { shape: 'full', citizenOnly: false, capitalUpperUsd: 24000, capitalLowerUsd: 10000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'The United Kingdom runs the full modelled set: carer allowance with an earnings limit, a pension-age guarantee, housing support capped by local rent, an in-work top-up, free school meals, a mobility payment with a blue badge, a bereavement payment, and council tax reduction on the banded bill.',
    carer: S(1976, 460, 0, 0, { hoursWeek: 35, earningsLimitUsd: 700 }),
    pensionTopUp: S(1966, 1450, 1, 0),
    housing: S(1983, 1300, 0.65, 600), inWork: S(1971, 800, 0.45, 700),
    schoolMeals: S(1960, 120, 0.35, 1000), mobility: S(1976, 420, 0, 0, { badge: true }),
    bereavement: S(1960, 4200, 0, 0, { monthlyUsd: 420, months: 18, childMonthlyUsd: 580, childMonths: 18 }),
    localTaxReduction: S(1993, 0, 0.15, 900, { maxPct: 100 }) },
  usa: { shape: 'full', citizenOnly: false, capitalUpperUsd: 4000, capitalLowerUsd: 2000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 2, reviewMonths: 12,
    note: 'The United States runs a patchwork in this game: a pension-age guarantee and housing vouchers and school meals and an in-work credit stand, a disabled parking placard stands, but there is no federal carer allowance and no mobility extra-costs payment modelled — those locks say so plainly.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1974, 1350, 1, 20),
    housing: S(1974, 1200, 0.3, 500), inWork: S(1975, 700, 0.21, 900),
    schoolMeals: S(1960, 125, 0.35, 1100), mobility: S(1960, 0, 0, 0, { badge: true }),
    bereavement: S(1960, 255, 0, 0, { monthlyUsd: 420, months: 12, childMonthlyUsd: 560, childMonths: 18 }),
    localTaxReduction: S(1965, 0, 0.15, 900, { maxPct: 50 }) },
  deu: { shape: 'full', citizenOnly: false, capitalUpperUsd: 14000, capitalLowerUsd: 6000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'Germany runs the full modelled set: a carer payment through care insurance, a basic-security pension top-up, housing benefit, an in-work top-up for low earners with children, school-meal help, a mobility payment with a parking badge, a bereavement payment, and a local-tax reduction.',
    carer: S(1995, 560, 0, 0, { hoursWeek: 14, earningsLimitUsd: 900 }),
    pensionTopUp: S(2003, 1400, 1, 0),
    housing: S(1965, 750, 0.5, 550), inWork: S(2005, 550, 0.45, 650),
    schoolMeals: S(2011, 100, 0.35, 950), mobility: S(1974, 360, 0, 0, { badge: true }),
    bereavement: S(1960, 2400, 0, 0, { monthlyUsd: 380, months: 12, childMonthlyUsd: 500, childMonths: 18 }),
    localTaxReduction: S(1961, 0, 0.15, 850, { maxPct: 75 }) },
  can: { shape: 'full', citizenOnly: false, capitalUpperUsd: 12000, capitalLowerUsd: 4000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 2, reviewMonths: 12,
    note: 'Canada runs most of the modelled set: a pension-age guarantee, housing help, an in-work top-up, school-meal help, a mobility payment with a parking permit, a bereavement payment, and a property-tax reduction; a carer allowance is modelled only as a short care-leave payment, so the standing carer scheme does not stand here.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1967, 1350, 0.5, 0),
    housing: S(1973, 850, 0.5, 550), inWork: S(2007, 520, 0.3, 700),
    schoolMeals: S(1990, 105, 0.35, 1000), mobility: S(1970, 340, 0, 0, { badge: true }),
    bereavement: S(1966, 2800, 0, 0, { monthlyUsd: 360, months: 12, childMonthlyUsd: 480, childMonths: 18 }),
    localTaxReduction: S(1970, 0, 0.15, 850, { maxPct: 50 }) },
  aus: { shape: 'full', citizenOnly: false, capitalUpperUsd: 20000, capitalLowerUsd: 8000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'Australia runs the full modelled set: a carer payment, an age-pension top-up under the assets test, rent assistance, an in-work top-up through the tax system modelled monthly, school-meal help, a mobility allowance with a parking permit, a bereavement payment, and a council-rates reduction.',
    carer: S(1985, 950, 0.5, 350, { hoursWeek: 25, earningsLimitUsd: 1400 }),
    pensionTopUp: S(1960, 1450, 0.5, 80),
    housing: S(1958, 550, 0.5, 500), inWork: S(1993, 500, 0.3, 750),
    schoolMeals: S(1995, 100, 0.35, 1000), mobility: S(1983, 320, 0, 0, { badge: true }),
    bereavement: S(1960, 2600, 0, 0, { monthlyUsd: 380, months: 14, childMonthlyUsd: 500, childMonths: 18 }),
    localTaxReduction: S(1970, 0, 0.15, 850, { maxPct: 50 }) },
  nld: { shape: 'full', citizenOnly: false, capitalUpperUsd: 14000, capitalLowerUsd: 6000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'The Netherlands runs the full modelled set: a carer compliment modelled as a monthly payment, a pension-age supplement, rent benefit, an in-work top-up, school-meal help, a mobility payment with a parking card, a bereavement payment, and a municipal-tax reduction.',
    carer: S(2007, 240, 0, 0, { hoursWeek: 14, earningsLimitUsd: 1600 }),
    pensionTopUp: S(1965, 1400, 1, 0),
    housing: S(1975, 800, 0.6, 550), inWork: S(2001, 520, 0.4, 650),
    schoolMeals: S(2008, 95, 0.35, 950), mobility: S(1970, 340, 0, 0, { badge: true }),
    bereavement: S(1960, 2200, 0, 0, { monthlyUsd: 360, months: 12, childMonthlyUsd: 480, childMonths: 18 }),
    localTaxReduction: S(1970, 0, 0.15, 850, { maxPct: 100 }) },
  fra: { shape: 'full', citizenOnly: false, capitalUpperUsd: 12000, capitalLowerUsd: 5000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'France runs the full modelled set: a carer payment, a minimum old-age top-up, housing aid, an activity bonus for low earners, school-canteen help, a disability extra-costs payment with a parking card, a bereavement payment, and a local-tax reduction.',
    carer: S(2006, 450, 0, 0, { hoursWeek: 20, earningsLimitUsd: 1100 }),
    pensionTopUp: S(1956, 1350, 1, 0),
    housing: S(1977, 750, 0.55, 550), inWork: S(2016, 460, 0.39, 650),
    schoolMeals: S(1960, 100, 0.35, 950), mobility: S(2006, 400, 0, 0, { badge: true }),
    bereavement: S(1960, 2300, 0, 0, { monthlyUsd: 360, months: 12, childMonthlyUsd: 480, childMonths: 18 }),
    localTaxReduction: S(1960, 0, 0.15, 850, { maxPct: 100 }) },
  jpn: { shape: 'full', citizenOnly: false, capitalUpperUsd: 12000, capitalLowerUsd: 5000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'Japan runs most of the modelled set: a pension-age supplement, housing help, school-meal help, a mobility payment with a parking permit, a bereavement payment, and a fixed-asset-tax reduction; a standing carer allowance and an in-work top-up do not stand here.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1961, 1150, 1, 0),
    housing: S(1960, 600, 0.5, 550), inWork: S(0, 0, 0, 0),
    schoolMeals: S(1960, 95, 0.35, 950), mobility: S(1960, 320, 0, 0, { badge: true }),
    bereavement: S(1961, 2400, 0, 0, { monthlyUsd: 340, months: 12, childMonthlyUsd: 460, childMonths: 18 }),
    localTaxReduction: S(1960, 0, 0.15, 850, { maxPct: 50 }) },
  ita: { shape: 'full', citizenOnly: false, capitalUpperUsd: 10000, capitalLowerUsd: 4000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 2, reviewMonths: 12,
    note: 'Italy runs most of the modelled set: a carer payment for a family member who gives up work, a social pension top-up, rent help, school-meal help, an accompaniment payment with a parking permit, a bereavement payment, and a local-tax reduction; an in-work top-up stands only through the tax bonus, modelled monthly.',
    carer: S(2010, 400, 0, 0, { hoursWeek: 30, earningsLimitUsd: 800 }),
    pensionTopUp: S(1969, 1050, 1, 0),
    housing: S(1998, 550, 0.5, 500), inWork: S(2014, 180, 0.3, 1000),
    schoolMeals: S(1970, 95, 0.35, 900), mobility: S(1980, 420, 0, 0, { badge: true }),
    bereavement: S(1960, 2000, 0, 0, { monthlyUsd: 330, months: 12, childMonthlyUsd: 450, childMonths: 18 }),
    localTaxReduction: S(1993, 0, 0.15, 850, { maxPct: 75 }) },
  sgp: { shape: 'thin', citizenOnly: false, capitalUpperUsd: 10000, capitalLowerUsd: 4000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 1, reviewMonths: 12,
    note: 'Singapore runs a thin modelled set: a pension-age supplement, housing help for the lowest incomes, an in-work supplement, school-meal help, a parking label with no mobility payment beside it, and a bereavement payment; there is no carer allowance modelled.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(2016, 750, 0.6, 100),
    housing: S(2006, 450, 0.5, 450), inWork: S(2007, 380, 0.3, 650),
    schoolMeals: S(1980, 80, 0.35, 950), mobility: S(1980, 0, 0, 0, { badge: true }),
    bereavement: S(1987, 1800, 0, 0, { monthlyUsd: 280, months: 12, childMonthlyUsd: 380, childMonths: 18 }),
    localTaxReduction: S(1960, 0, 0.15, 850, { maxPct: 50 }) },
  bra: { shape: 'thin', citizenOnly: false, capitalUpperUsd: 6000, capitalLowerUsd: 2000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'Brazil runs a thin modelled set: a pension-age benefit for the poorest, school meals, a mobility payment for the poorest with a parking credential, and a bereavement pension shape; housing help and an in-work top-up do not stand as monthly schemes here.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1996, 340, 1, 0),
    housing: S(0, 0, 0, 0), inWork: S(0, 0, 0, 0),
    schoolMeals: S(1955, 65, 0.35, 450), mobility: S(1996, 340, 1, 0, { badge: true }),
    bereavement: S(1960, 600, 0, 0, { monthlyUsd: 220, months: 12, childMonthlyUsd: 300, childMonths: 18 }),
    localTaxReduction: S(1988, 0, 0.15, 850, { maxPct: 50 }) },
  ind: { shape: 'thin', citizenOnly: false, capitalUpperUsd: 4000, capitalLowerUsd: 1500,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'India runs a thin modelled set: a small old-age pension top-up, midday school meals, a small mobility payment with a parking concession in the big cities, and a bereavement help shape; there is no carer, housing or in-work monthly scheme modelled.',
    carer: S(0, 0, 0, 0), pensionTopUp: S(1995, 110, 1, 0),
    housing: S(0, 0, 0, 0), inWork: S(0, 0, 0, 0),
    schoolMeals: S(1995, 40, 0.35, 250), mobility: S(1995, 70, 0.5, 150, { badge: true }),
    bereavement: S(1995, 300, 0, 0, { monthlyUsd: 45, months: 6, childMonthlyUsd: 60, childMonths: 12 }),
    localTaxReduction: S(0, 0, 0, 0, { maxPct: 0 }) },
  che: { shape: 'full', citizenOnly: false, capitalUpperUsd: 18000, capitalLowerUsd: 8000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'Switzerland runs the full modelled set: a carer payment through the helplessness allowance shape, supplementary pension benefits, housing help, an in-work top-up in some cantons modelled as standing, school-meal help, a mobility payment with a parking card, a bereavement payment, and a local-tax reduction.',
    carer: S(1960, 500, 0, 0, { hoursWeek: 20, earningsLimitUsd: 1300 }),
    pensionTopUp: S(1966, 1650, 1, 0),
    housing: S(1960, 900, 0.5, 600), inWork: S(2000, 440, 0.4, 750),
    schoolMeals: S(1970, 110, 0.35, 1100), mobility: S(1960, 450, 0, 0, { badge: true }),
    bereavement: S(1960, 2800, 0, 0, { monthlyUsd: 420, months: 12, childMonthlyUsd: 560, childMonths: 18 }),
    localTaxReduction: S(1960, 0, 0.15, 850, { maxPct: 75 }) },
  swe: { shape: 'full', citizenOnly: false, capitalUpperUsd: 14000, capitalLowerUsd: 6000,
    tariffRate: 0.01, lookbackYears: 5, waitMonths: 1, reviewMonths: 12,
    note: 'Sweden runs the full modelled set: a carer payment from the municipality, a guaranteed pension top-up with housing supplement, housing benefit, an in-work top-up through the job tax credit modelled monthly, free school meals for every school child, a mobility payment with a parking permit, a bereavement payment, and a municipal-fee reduction.',
    carer: S(1960, 600, 0, 0, { hoursWeek: 20, earningsLimitUsd: 1500 }),
    pensionTopUp: S(1960, 1500, 1, 0),
    housing: S(1960, 850, 0.5, 550), inWork: S(2007, 350, 0.3, 800),
    schoolMeals: S(1960, 115, 0, 0), mobility: S(1960, 400, 0, 0, { badge: true }),
    bereavement: S(1960, 2600, 0, 0, { monthlyUsd: 400, months: 12, childMonthlyUsd: 520, childMonths: 18 }),
    localTaxReduction: S(1960, 0, 0.15, 850, { maxPct: 50 }) },
  tur: { shape: 'thin', citizenOnly: false, capitalUpperUsd: 8000, capitalLowerUsd: 3000,
    tariffRate: 0.01, lookbackYears: 3, waitMonths: 2, reviewMonths: 12,
    note: 'Türkiye runs a thin modelled set: a home-care payment for a family carer, a small old-age top-up, school-meal help, a mobility payment with a parking concession, and a bereavement payment; housing help and an in-work top-up do not stand as monthly schemes here.',
    carer: S(2005, 340, 0.5, 300, { hoursWeek: 30, earningsLimitUsd: 700 }),
    pensionTopUp: S(1977, 260, 1, 0),
    housing: S(0, 0, 0, 0), inWork: S(0, 0, 0, 0),
    schoolMeals: S(2003, 60, 0.35, 500), mobility: S(2005, 260, 0.5, 300, { badge: true }),
    bereavement: S(1960, 900, 0, 0, { monthlyUsd: 200, months: 12, childMonthlyUsd: 270, childMonths: 18 }),
    localTaxReduction: S(1986, 0, 0.15, 850, { maxPct: 50 }) },
};
export const benefitRules = countryId => BENEFIT_RULES[countryId] || BENEFIT_RULES.usa;

export const BENEFIT_SCHEMES = ['carer', 'pensionTopUp', 'housing', 'inWork',
  'schoolMeals', 'mobility', 'bereavement', 'localTaxReduction'];
export const BENEFIT_LABELS = {
  carer: 'Carer allowance',
  pensionTopUp: 'Pension-age top-up',
  housing: 'Housing-cost support',
  inWork: 'In-work top-up',
  schoolMeals: 'Free school meals and school-cost help',
  mobility: 'Mobility extra-costs payment and parking badge',
  bereavement: 'Bereavement payment',
  localTaxReduction: 'Local-tax reduction',
};

/* The record, old-save safe: no record means nothing was ever
   claimed, so loading an old save invents no claim and moves no
   money. A malformed claim loads as no claim; balances clamp at
   zero; a settled stamp is kept so nothing can pay twice. */
export function ensureBenefitsRecord(S) {
  if (!S.benefitsSupport || typeof S.benefitsSupport !== 'object'
      || Array.isArray(S.benefitsSupport))
    S.benefitsSupport = { claims: {}, overpayment: null, fraudBarUntilPeriod: null,
      lastSettlePeriod: null, bereavementClaimedIds: [] };
  const b = S.benefitsSupport;
  if (!b.claims || typeof b.claims !== 'object' || Array.isArray(b.claims)) b.claims = {};
  for (const [id, c] of Object.entries(b.claims)) {
    if (!BENEFIT_SCHEMES.includes(id) || !c || typeof c !== 'object'
        || Array.isArray(c) || !c.country
        || !['waiting', 'active'].includes(c.status)) { delete b.claims[id]; continue; }
    c.paidTotal = Math.max(0, Math.round(Number(c.paidTotal) || 0));
    c.monthsPaid = Math.max(0, Math.round(Number(c.monthsPaid) || 0));
    c.claimedPeriod = Math.round(Number(c.claimedPeriod) || 0);
    c.readyPeriod = Math.round(Number(c.readyPeriod) || 0);
    c.reviewPeriod = Math.round(Number(c.reviewPeriod) || 0);
  }
  if (b.overpayment && (typeof b.overpayment !== 'object' || Array.isArray(b.overpayment)
      || !(Number(b.overpayment.balance) > 0))) b.overpayment = null;
  if (b.overpayment) {
    b.overpayment.balance = Math.max(0, Math.round(Number(b.overpayment.balance) || 0));
    b.overpayment.monthlyRecovery = Math.max(1, Math.round(Number(b.overpayment.monthlyRecovery) || 1));
  }
  if (!Array.isArray(b.bereavementClaimedIds)) b.bereavementClaimedIds = [];
  b.bereavementClaimedIds = b.bereavementClaimedIds.filter(x => typeof x === 'string').slice(-10);
  return b;
}
