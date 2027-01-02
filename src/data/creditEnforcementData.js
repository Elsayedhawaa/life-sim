/* Weak37-B — consumer credit file & enforcement profiles.
   Every figure is MODELLED and labelled so where the player meets
   it. Shapes follow each country's real institutions (UK credit
   reference agencies + Breathing Space + enforcement agents, US
   bureaus + wage garnishment caps, SCHUFA + Gerichtsvollzieher,
   France's negative-only FICP, Gulf/Egypt thin files and execution
   courts); no figure here is a statute. Fees are in months of the
   modest-rent basket so they scale by country/era. null = the thing
   does not exist here in this model, and the lock says so plainly. */
const P = (bureau, bureauName, retain, breathing, adviceFrom, attachCap, agent, fees, hp, logbook, doorstep, bnplReportFrom, ddFrom, ddName, returnedFeeUsd) =>
  ({ bureau, bureauName, retain, breathing, adviceFrom, attachCap, agent, fees, hp, logbook, doorstep, bnplReportFrom, ddFrom, ddName, returnedFeeUsd });
const R = (def, judgment, search, insolvency) => ({ default: def, judgment, search, insolvency });
const B = (from, months, repeatMonths, name) => ({ from, months, repeatMonths, name });
const HP = (from, protectedFraction) => ({ from, protectedFraction });
const HC = (from, capApr, maxRentMonths) => (from ? { from, capApr, maxRentMonths } : null);

/* breathing: a formal pause where one is real (UK Breathing Space,
   French over-indebtedness commission, Dutch debt assistance,
   Brazilian superendividamento law, Australian hardship pause,
   German protected account shape). null = debt advice exists but no
   formal pause; creditors may agree, they are not forced. */
export const CREDIT_ENFORCEMENT = {
  egy: P(2008, 'the Egyptian credit bureau (modelled)', R(5, 5, 1, 5), null, 2010, 0.25,
    'court enforcement officer', [0.05, 0.10, 0.10], HP(1960, 0.5), HC(null), HC(null), 2023, 2005, 'direct debit', 15),
  sau: P(2004, 'the Saudi credit bureau, SIMAH-shaped (modelled)', R(5, 5, 1, 7), null, 2018, 0.33,
    'execution court officer', [0.05, 0.10, 0.10], HP(1960, 0.5), HC(null), HC(null), 2022, 2000, 'direct debit', 10),
  uae: P(2014, 'the UAE credit bureau (modelled)', R(5, 5, 1, 7), null, 2020, 0.50,
    'execution court officer', [0.05, 0.10, 0.10], HP(1960, 0.5), HC(null), HC(null), 2023, 2005, 'direct debit', 15),
  gbr: P(1970, 'credit reference agencies (modelled)', R(6, 6, 1, 6),
    B(2021, 2, 12, 'Breathing Space (modelled)'), 1960, 0.20,
    'enforcement agent (bailiff)', [0.08, 0.25, 0.12], HP(1960, 1 / 3), HC(1960, 1.00, 6), HC(1960, 1.00, 2), 2022, 1968, 'Direct Debit', 12),
  usa: P(1960, 'credit bureaus (modelled)', R(7, 7, 2, 10), null, 1960, 0.25,
    'sheriff / marshal', [0.05, 0.15, 0.10], HP(1960, 0.5), HC(1970, 3.00, 6), HC(1960, 1.50, 2), 2021, 1974, 'ACH debit', 15),
  deu: P(1960, 'SCHUFA-shaped credit file (modelled)', R(3, 3, 1, 3),
    B(2010, 3, 12, 'protected-account enforcement pause (modelled)'), 1980, 0.30,
    'Gerichtsvollzieher (court bailiff)', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(1960, 0.50, 2), 2020, 1963, 'Lastschrift direct debit', 10),
  can: P(1960, 'credit bureaus (modelled)', R(6, 6, 1, 7), null, 1960, 0.30,
    'sheriff / bailiff', [0.05, 0.15, 0.10], HP(1960, 0.5), HC(2010, 1.50, 6), HC(2009, 0.60, 2), 2023, 1970, 'pre-authorized debit', 15),
  aus: P(1960, 'credit reporting bodies (modelled)', R(5, 5, 1, 5),
    B(1996, 3, 12, 'financial hardship pause (modelled)'), 1990, 0.25,
    'sheriff', [0.05, 0.15, 0.10], HP(1960, 0.25), HC(null), HC(2013, 0.48, 2), 2022, 1970, 'direct debit', 15),
  nld: P(1965, 'the BKR-shaped credit register (modelled)', R(5, 5, 1, 5),
    B(1998, 6, 24, 'municipal debt assistance pause (modelled)'), 1970, 0.30,
    'deurwaarder (bailiff)', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(1960, 0.50, 2), 2022, 1965, 'incasso direct debit', 10),
  fra: { ...P(1989, 'the Banque de France incident file, FICP-shaped (modelled)', R(5, 5, 0, 5),
    B(1989, 6, 24, 'over-indebtedness commission pause (modelled)'), 1989, 0.25,
    'commissaire de justice (bailiff)', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(1972, 0.40, 2), 2022, 1960, 'prélèvement direct debit', 10),
    negativeOnly: true },
  jpn: P(1984, 'credit information agencies (modelled)', R(5, 5, 1, 7), null, 1990, 0.25,
    'court execution officer', [0.05, 0.12, 0.08], HP(1961, 0.5), HC(null), HC(1983, 0.20, 2), 2020, 1960, 'account-transfer direct debit', 10),
  ita: P(1988, 'credit bureaus (modelled)', R(3, 3, 1, 6),
    B(2012, 6, 24, 'over-indebtedness procedure pause (modelled)'), 2012, 0.20,
    'ufficiale giudiziario (court bailiff)', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(1960, 0.50, 2), 2022, 1960, 'SEPA direct debit', 10),
  sgp: P(2002, 'Credit Bureau Singapore-shaped file (modelled)', R(5, 5, 1, 7),
    B(2016, 6, 24, 'debt repayment scheme pause (modelled)'), 2016, 0.30,
    'bailiff', [0.05, 0.15, 0.10], HP(1960, 0.5), HC(null), HC(1960, 0.48, 2), 2023, 1980, 'GIRO direct debit', 15),
  bra: P(1968, 'Serasa-shaped credit file (modelled)', R(5, 5, 1, 5),
    B(2021, 6, 24, 'superendividamento pause (modelled)'), 2021, 0.30,
    'oficial de justiça (court officer)', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(1960, 1.00, 6), HC(1960, 0.80, 2), 2022, 1960, 'débito automático direct debit', 10),
  ind: P(2000, 'credit bureaus, CIBIL-shaped (modelled)', R(7, 7, 2, 7), null, 2000, 0.25,
    'court bailiff', [0.05, 0.10, 0.08], HP(1972, 0.5), HC(null), HC(2010, 0.48, 2), 2021, 2010, 'NACH direct debit', 10),
  che: P(1968, 'credit and debt-enforcement registers (modelled)', R(5, 5, 1, 5), null, 1970, 0.30,
    'Betreibungsamt (debt enforcement office)', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(1960, 0.15, 2), 2020, 1970, 'LSV direct debit', 15),
  swe: P(1977, 'credit reference file (modelled)', R(3, 3, 1, 5),
    B(1994, 3, 24, 'debt restructuring enforcement pause (modelled)'), 1970, 0.30,
    'Kronofogden enforcement officer', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(2010, 0.60, 2), 2020, 1960, 'autogiro direct debit', 10),
  tur: P(1995, 'the credit registry, Findeks-shaped (modelled)', R(5, 5, 1, 5), null, 2004, 0.25,
    'icra enforcement officer', [0.05, 0.12, 0.08], HP(1960, 0.5), HC(null), HC(null), 2022, 1960, 'otomatik ödeme direct debit', 10)
};
export const creditEnforcementProfile = countryId =>
  CREDIT_ENFORCEMENT[countryId] || CREDIT_ENFORCEMENT.gbr;

/* Enforcement stage thresholds, in months a debt has stood in
   collections unpaid (modelled): compliance notice, agent visit
   with controlled goods, then sale. A paying attachment order, a
   breathing-space pause or a vulnerability pause stops the clock. */
export const ENFORCEMENT_STAGES = [
  { id: 'compliance', fromMonths: 1, feeIndex: 0, name: 'compliance stage' },
  { id: 'visit', fromMonths: 4, feeIndex: 1, name: 'enforcement visit' },
  { id: 'sale', fromMonths: 7, feeIndex: 2, name: 'sale stage' }
];
/* High-cost credit total-cost cap (modelled, UK payday-cap shape):
   interest and fees together never pass the amount borrowed. */
export const HIGH_COST_TOTAL_CAP_MULT = 2;
export const SEARCH_SCORE_HIT = 5; /* modelled, once per application month */
export const GUARANTOR_CALL_MISSES = 2;
export const HP_REPO_MISSES = 2;
