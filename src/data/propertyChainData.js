/* Weak36-D — property purchase chain, defects and first-home
 * schemes: the modelled country table and the pure records.
 *
 * Audit (2026-12-24, base weak35 85d8a362, grep-verified):
 * "chain collapse", "gazump", "exchange deposit", "subsidence",
 * "flood risk", "right to buy", "shared equity", "first-time
 * buyer", "help to buy", "self-build" and "probate sale" in
 * ZERO files under src/ and tests/; "listed building" only in
 * one test; "cladding" only decorative exterior cladding and
 * "EWS1" only inside a pay-shape comment; "bridging" only an
 * unrelated soul-engine phrase. Buying a home was instant:
 * offer, survey, exchange and completion were one tap.
 *
 * What already existed, extended here and not duplicated:
 *  - finalizePropertyPurchase / closingCostsQuote (economyEngine
 *    + taxDepth stamp duty with first-home relief): completion
 *    still goes through that one core, so stamp duty and legal
 *    fees are charged once, inside closing costs, exactly as
 *    quoted. The abortive legal fee paid during the chain is
 *    credited back at completion, never charged twice.
 *  - shared OWNERSHIP (buy a share, rent the rest, staircase)
 *    in housingDistress — a different product from a shared
 *    EQUITY loan (borrow a share of the price, repay that share
 *    of the value), which is what stands here.
 *  - Egypt / Gulf off-plan developer instalments (buyProperty)
 *    and land plots with a developer build spec
 *    (purchaseLandPlot / landBuildQuote): self-build here is
 *    the own-home plot plus staged drawdown mortgage, not a
 *    second off-plan plan and not the developer spec builder.
 *  - planning / listed-style consents after purchase
 *    (homeRetrofit planning), tenure and lease years
 *    (propertyTenure), building insurance premiums
 *    (propertyLandlord propertyChargesForMonth, which now
 *    reads the defect insurance loading stamped here), and
 *    the sale quote (homeSaleQuote, which now reads defect
 *    disclosure, equity-loan repayment, right-to-buy clawback
 *    and the discount-market resale cap — all guarded by
 *    fields only this slice stamps, so old saves do not move).
 *
 * Every figure is MODELLED and labelled so wherever printed.
 * The shapes follow each country's real system in outline:
 * England-and-Wales-style non-binding offers until exchange
 * (gazumping and gazundering possible, a chain that can
 * collapse), Scotland-style binding accepted offers modelled
 * for the binding-contract countries, earnest money in the
 * USA / Canada / Australia, reservation contracts in Egypt
 * and the Gulf. First-home help stands only where and when
 * something like it was real: UK Help to Buy equity loan
 * 2013-2023, Lifetime ISA bonus from 2017, right to buy from
 * 1980, First Homes discount from 2021; Canada's shared
 * equity incentive 2019-2024 and FHSA from 2023; Australia's
 * first home grant and modelled shared equity from 2025;
 * France PTZ, Netherlands starter loan, Saudi Sakani,
 * Singapore HDB grants, Brazil Minha Casa, India PMAY,
 * Germany Baukindergeld 2018-2020, the short US first-home
 * credit 2008-2010. Where no scheme is modelled the words
 * say so plainly instead of inventing one.
 *
 * form: nonbinding | binding | earnest | reservation.
 * depositPct: deposit at exchange / contract signing, as a
 *   share of the agreed price (0 where no deposit is the
 *   modelled custom, Germany / Switzerland notary route).
 * gazump: a higher offer can still take the home before the
 *   binding step. surveyLevelsFrom: year the three-level
 *   survey ladder is modelled from (before it, valuation or
 *   full survey only). auctionPremiumPct: buyer's premium.
 * probateMonths: [short, long] modelled grant wait.
 * isa: deposit-bonus account (bonusPct of savings, capped
 *   per year at capYear2026 native 2026 money, withdrawCharge
 *   on taking money out for anything but a first home) or a
 *   flat grant (flat2026) claimed at completion.
 * equity: shared-equity loan (pct of price, priceCap2026,
 *   interest-free years, then rateAfter on the original loan,
 *   rising modelled 0.5%/yr of the rate — see the system).
 * rtb: right to buy (base discount, +perYear, pct cap and a
 *   money cap in 2026 money, clawback years).
 * discount: discount-market / key-worker sale (pct off,
 *   income cap in 2026 money, resale capped at the same
 *   discount for good). */
export const CHAIN_COUNTRY = {
  egy: { form: 'reservation', depositPct: 0.10, gazump: true, surveyLevelsFrom: 2000, auctionPremiumPct: 0.05, probateMonths: [3, 9], selfBuild: true,
    formWords: 'a reservation and sale contract (modelled); until the contract is signed either side can walk away',
    isa: null, equity: null, rtb: null, discount: null,
    schemeWords: 'No deposit-bonus or shared-equity first-home scheme is modelled in Egypt: help here is the builder instalment plan on new compounds and social-housing mortgages, which already stand elsewhere in the game (modelled).' },
  sau: { form: 'reservation', depositPct: 0.05, gazump: true, surveyLevelsFrom: 2010, auctionPremiumPct: 0.025, probateMonths: [2, 6], selfBuild: true,
    formWords: 'a reservation then a notarised sale contract (modelled); before the contract a higher offer can still take it',
    isa: null, rtb: null, discount: null,
    equity: { name: 'Sakani housing support (modelled)', from: 2017, to: 2100, pct: 0.10, priceCap2026: 800000, interestFreeYears: 99, rateAfter: 0 },
    schemeWords: 'Sakani support for citizens is modelled as a shared-equity style contribution from 2017 (modelled).' },
  uae: { form: 'reservation', depositPct: 0.10, gazump: true, surveyLevelsFrom: 2007, auctionPremiumPct: 0.02, probateMonths: [2, 6], selfBuild: false,
    formWords: 'a memorandum of understanding with a deposit cheque (modelled); before it is signed a higher offer can still take it',
    isa: null, equity: null, rtb: null, discount: null,
    schemeWords: 'No first-home deposit or equity scheme is modelled in the UAE for this route: citizen housing support stands elsewhere (modelled).' },
  gbr: { form: 'nonbinding', depositPct: 0.10, gazump: true, surveyLevelsFrom: 1980, auctionPremiumPct: 0.02, probateMonths: [2, 6], selfBuild: true,
    formWords: 'offer, then exchange of contracts, then completion (modelled England-and-Wales style); nothing binds either side until exchange, so gazumping, gazundering and chain collapse are real risks. Scotland-style binding accepted offers are modelled for the binding-contract countries, not here',
    isa: { name: 'Lifetime ISA deposit bonus (modelled)', from: 2017, to: 2100, bonusPct: 0.25, capYear2026: 4000, withdrawChargePct: 0.25 },
    equity: { name: 'Help to Buy equity loan (modelled)', from: 2013, to: 2023, pct: 0.20, priceCap2026: 600000, interestFreeYears: 5, rateAfter: 0.0175 },
    rtb: { name: 'right to buy (modelled, England)', from: 1980, to: 2100, basePct: 0.35, perYearPct: 0.01, capPct: 0.70, capMoney2026: 102400, clawbackYears: 5, minYears: 3 },
    discount: { name: 'First Homes discount-market sale (modelled)', from: 2021, to: 2100, pct: 0.30, incomeCap2026: 80000 },
    schemeWords: 'Help to Buy equity loan 2013-2023, Lifetime ISA bonus from 2017, right to buy from 1980 and First Homes discount from 2021 are modelled; outside those years they do not stand (modelled).' },
  usa: { form: 'earnest', depositPct: 0.02, gazump: false, surveyLevelsFrom: 1970, auctionPremiumPct: 0.05, probateMonths: [3, 9], selfBuild: true,
    formWords: 'a signed purchase contract with earnest money (modelled); once signed it binds both sides, so no gazumping',
    isa: { name: 'first-home buyer credit (modelled)', from: 2008, to: 2010, bonusPct: 0.25, capYear2026: 8000, withdrawChargePct: 0.25 },
    equity: null, rtb: null, discount: null,
    schemeWords: 'Only the short 2008-2010 first-home credit is modelled as deposit help in the USA; no shared-equity or right-to-buy scheme stands here (modelled).' },
  deu: { form: 'binding', depositPct: 0, gazump: false, surveyLevelsFrom: 1980, auctionPremiumPct: 0.05, probateMonths: [2, 6], selfBuild: true,
    formWords: 'a notary contract that binds both sides at signing (modelled); no deposit is the modelled custom, the price falls due after signing',
    isa: { name: 'Baukindergeld family building bonus (modelled)', from: 2018, to: 2020, bonusPct: 0.25, capYear2026: 12000, withdrawChargePct: 0 },
    equity: null, rtb: null, discount: null,
    schemeWords: 'Only the 2018-2020 Baukindergeld bonus is modelled as first-home help in Germany (modelled).' },
  can: { form: 'earnest', depositPct: 0.05, gazump: false, surveyLevelsFrom: 1970, auctionPremiumPct: 0.03, probateMonths: [3, 8], selfBuild: true,
    formWords: 'a binding agreement of purchase and sale with a deposit (modelled); conditions can still end it, a higher offer cannot',
    isa: { name: 'first-home savings account bonus (modelled)', from: 2023, to: 2100, bonusPct: 0.20, capYear2026: 8000, withdrawChargePct: 0.20 },
    equity: { name: 'First-Time Home Buyer Incentive shared equity (modelled)', from: 2019, to: 2024, pct: 0.10, priceCap2026: 700000, interestFreeYears: 99, rateAfter: 0 },
    rtb: null, discount: null,
    schemeWords: 'Shared-equity incentive 2019-2024 and the first-home savings account from 2023 are modelled (modelled).' },
  aus: { form: 'earnest', depositPct: 0.10, gazump: false, surveyLevelsFrom: 1980, auctionPremiumPct: 0.02, probateMonths: [2, 6], selfBuild: true,
    formWords: 'a signed contract with a deposit and a short cooling-off where that is real (modelled); gazumping ends at signing',
    isa: { name: 'first home owner grant (modelled)', from: 2000, to: 2100, flat2026: 10000 },
    equity: { name: 'Help to Buy shared equity (modelled)', from: 2025, to: 2100, pct: 0.30, priceCap2026: 900000, interestFreeYears: 99, rateAfter: 0 },
    rtb: null, discount: null,
    schemeWords: 'The first home owner grant from 2000 and shared equity modelled from 2025 stand here (modelled).' },
  nld: { form: 'binding', depositPct: 0.10, gazump: false, surveyLevelsFrom: 1980, auctionPremiumPct: 0.03, probateMonths: [2, 5], selfBuild: true,
    formWords: 'a signed purchase agreement, usually with a bank guarantee for the deposit (modelled); it binds both sides',
    isa: null, rtb: null, discount: null,
    equity: { name: 'starter loan, Starterslening (modelled)', from: 2013, to: 2100, pct: 0.20, priceCap2026: 450000, interestFreeYears: 3, rateAfter: 0.03 },
    schemeWords: 'The municipal starter loan is modelled as a shared-equity style loan from 2013 (modelled).' },
  fra: { form: 'binding', depositPct: 0.05, gazump: false, surveyLevelsFrom: 1980, auctionPremiumPct: 0.05, probateMonths: [3, 8], selfBuild: true,
    formWords: 'a compromis de vente that binds both sides after a short cooling-off (modelled); no gazumping after signing',
    isa: null, rtb: null, discount: null,
    equity: { name: 'PTZ zero-interest first-home loan (modelled)', from: 1995, to: 2100, pct: 0.30, priceCap2026: 450000, interestFreeYears: 99, rateAfter: 0 },
    schemeWords: 'The PTZ zero-interest loan is modelled as a shared-equity style loan from 1995 (modelled).' },
  jpn: { form: 'binding', depositPct: 0.10, gazump: false, surveyLevelsFrom: 1990, auctionPremiumPct: 0.03, probateMonths: [2, 6], selfBuild: true,
    formWords: 'a sale contract with earnest money that binds both sides (modelled)',
    isa: null, equity: null, rtb: null, discount: null,
    schemeWords: 'No deposit-bonus or shared-equity first-home scheme is modelled in Japan; rate support stands in the mortgage itself (modelled).' },
  ita: { form: 'binding', depositPct: 0.10, gazump: false, surveyLevelsFrom: 1990, auctionPremiumPct: 0.03, probateMonths: [3, 9], selfBuild: true,
    formWords: 'a preliminary contract with a confirmatory deposit (caparra) that binds both sides (modelled)',
    isa: null, equity: null, rtb: null, discount: null,
    schemeWords: 'No deposit-bonus or shared-equity scheme is modelled in Italy; first-home tax relief already stands inside stamp duty (modelled).' },
  sgp: { form: 'binding', depositPct: 0.05, gazump: false, surveyLevelsFrom: 1990, auctionPremiumPct: 0.02, probateMonths: [2, 6], selfBuild: false,
    formWords: 'an option to purchase, exercised with the balance of the deposit (modelled); once exercised it binds both sides',
    isa: { name: 'HDB first-home grant (modelled)', from: 1994, to: 2100, flat2026: 40000 },
    equity: null, rtb: null, discount: null,
    schemeWords: 'HDB first-home grants are modelled as a flat grant at completion from 1994 (modelled). Self-build plots are not modelled in Singapore.' },
  bra: { form: 'reservation', depositPct: 0.10, gazump: true, surveyLevelsFrom: 2000, auctionPremiumPct: 0.05, probateMonths: [4, 12], selfBuild: true,
    formWords: 'a reservation and purchase promise (modelled); before the deed a higher offer can still take it',
    isa: { name: 'Minha Casa Minha Vida subsidy (modelled)', from: 2009, to: 2100, flat2026: 30000 },
    equity: null, rtb: null, discount: null,
    schemeWords: 'The Minha Casa subsidy is modelled as a flat grant at completion from 2009 (modelled).' },
  ind: { form: 'reservation', depositPct: 0.10, gazump: true, surveyLevelsFrom: 2000, auctionPremiumPct: 0.03, probateMonths: [4, 12], selfBuild: true,
    formWords: 'an agreement to sell with a booking deposit (modelled); before registration a higher offer can still take it',
    isa: { name: 'PMAY credit-linked subsidy (modelled)', from: 2015, to: 2022, flat2026: 250000 },
    equity: null, rtb: null, discount: null,
    schemeWords: 'The PMAY credit-linked subsidy is modelled as a flat grant at completion, 2015-2022 only (modelled).' },
  che: { form: 'binding', depositPct: 0.05, gazump: false, surveyLevelsFrom: 1980, auctionPremiumPct: 0.03, probateMonths: [2, 6], selfBuild: true,
    formWords: 'a notary contract that binds both sides at signing (modelled)',
    isa: null, equity: null, rtb: null, discount: null,
    schemeWords: 'No first-home deposit or equity scheme is modelled in Switzerland (modelled).' },
  swe: { form: 'binding', depositPct: 0.10, gazump: false, surveyLevelsFrom: 1980, auctionPremiumPct: 0.02, probateMonths: [2, 5], selfBuild: true,
    formWords: 'a signed purchase contract with a deposit on the signing day (modelled); it binds both sides, bidding ends at signing',
    isa: null, equity: null, rtb: null, discount: null,
    schemeWords: 'No first-home deposit or equity scheme is modelled in Sweden (modelled).' },
  tur: { form: 'reservation', depositPct: 0.10, gazump: true, surveyLevelsFrom: 2000, auctionPremiumPct: 0.03, probateMonths: [3, 9], selfBuild: true,
    formWords: 'a reservation and sale promise, title at the land registry (modelled); before the title moves a higher offer can still take it',
    isa: null, equity: null, rtb: null,
    discount: { name: 'TOKI first-home discount sale (modelled)', from: 2022, to: 2100, pct: 0.10, incomeCap2026: 600000 },
    schemeWords: 'TOKI first-home discount sales are modelled from 2022 (modelled).' }
};
export function chainProfile(country) {
  return CHAIN_COUNTRY[country] || CHAIN_COUNTRY.usa;
}

/* Survey-found defects. chipPct is what a buyer knocks off the
   price for it; fixPct is what putting it right costs, as a
   share of the price — never less than the chip, so buying a
   defect, fixing it and flipping cannot print money.
   insuranceLoad is the premium loading while it stands.
   mortgage: 'retention' (lender holds money back until it is
   fixed) or 'refuse' (no mortgage until it is fixed, cash
   only). shapes: which homes can carry it. countries: where
   it is modelled at all (null = everywhere). */
export const CHAIN_DEFECTS = {
  subsidence: { label: 'subsidence (the ground under the home is moving)', chipPct: 0.10, fixPct: 0.12, insuranceLoad: 0.60, mortgage: 'retention', shapes: ['house', 'villa', 'townhouse', 'duplex', 'twin_house', 'mansion'], countries: null,
    words: 'Cracks and movement point to subsidence (modelled). Underpinning is the fix, insurers load the premium while it stands, and a lender holds money back until it is done.' },
  flood: { label: 'flood risk (the home sits where water comes)', chipPct: 0.07, fixPct: 0.08, insuranceLoad: 0.80, mortgage: 'retention', shapes: null, countries: null,
    words: 'The home is in a modelled flood-risk spot. Flood defences and raised electrics are the fix; insurance is loaded hard while the risk stands undisclosed and undefended.' },
  cladding: { label: 'unsafe cladding / fire-safety wall (EWS1-style, modelled)', chipPct: 0.15, fixPct: 0.18, insuranceLoad: 0.50, mortgage: 'refuse', shapes: ['apartment', 'flat', 'penthouse', 'condo', 'studio'], countries: ['gbr', 'aus', 'can', 'usa', 'uae', 'sgp'],
    words: 'The outside wall system fails the modelled fire-safety check (EWS1-style). Lenders refuse a mortgage until the cladding is replaced; cash buyers still face the replacement bill and loaded insurance.' },
  listed: { label: 'listed / protected building (changes need consent)', chipPct: 0.05, fixPct: 0.06, insuranceLoad: 0.25, mortgage: 'retention', shapes: null, countries: ['gbr', 'fra', 'deu', 'ita', 'nld', 'che', 'swe', 'jpn', 'egy', 'usa'],
    words: 'The building is listed / protected (modelled): repairs and changes need consent and cost more, which buyers price in and insurers load for.' },
  conservation: { label: 'conservation area (outside changes are controlled)', chipPct: 0.03, fixPct: 0.04, insuranceLoad: 0.10, mortgage: 'retention', shapes: null, countries: ['gbr', 'fra', 'deu', 'ita', 'nld', 'che', 'swe', 'jpn', 'usa', 'can', 'aus'],
    words: 'The home sits in a modelled conservation area: windows, roof and extensions are controlled, a small chip and a small insurance loading while it stands.' },
  unadoptedRoad: { label: 'unadopted road (owners pay for the street)', chipPct: 0.04, fixPct: 0.05, insuranceLoad: 0.10, mortgage: 'retention', shapes: ['house', 'villa', 'townhouse', 'duplex', 'twin_house', 'mansion', 'apartment', 'flat'], countries: ['gbr', 'usa', 'can', 'aus', 'nld', 'deu', 'fra'],
    words: 'The road is unadopted (modelled): the owners, not the council, pay to repair it, and buyers knock the expected share off the price.' }
};
export const DEFECT_CHIP_CAP = 0.25; /* modelled cap on the total chip */
export function openDefects(prop) {
  if (!prop || !Array.isArray(prop.defects)) return [];
  return prop.defects.filter(d => d && CHAIN_DEFECTS[d.id] && !d.fixedAbs);
}
export function defectChipPct(prop) {
  const sum = openDefects(prop).reduce((n, d) => n + CHAIN_DEFECTS[d.id].chipPct, 0);
  return Math.min(DEFECT_CHIP_CAP, Math.round(sum * 10000) / 10000);
}
export function defectInsuranceLoad(prop) {
  const sum = openDefects(prop).reduce((n, d) => n + CHAIN_DEFECTS[d.id].insuranceLoad, 0);
  return Math.min(1.5, Math.round(sum * 10000) / 10000);
}
/* What a shared-equity loan takes back at a sale: the same
   share of the gross price that it lent of the buy price. */
export function equityRepayLocal(prop, grossSale) {
  const e = prop?.sharedEquity;
  if (!e || !(Number(e.pctLeft) > 0)) return 0;
  return Math.max(0, Math.round((Number(grossSale) || 0) * Number(e.pctLeft)));
}
/* Right-to-buy clawback: sell inside the clawback years and
   repay the discount on a falling scale (all of it in year
   one, a fifth less each year, nothing after). */
export function rtbClawbackLocal(prop, absMonthNow) {
  const r = prop?.rightToBuy;
  if (!r || !(Number(r.discountLocal) > 0)) return 0;
  const years = Math.floor(((Number(absMonthNow) || 0) - (Number(r.boughtAbs) || 0)) / 12);
  const span = Math.max(1, Math.round(Number(r.clawbackYears) || 5));
  if (years >= span) return 0;
  return Math.round(Number(r.discountLocal) * (span - years) / span);
}
/* Discount-market homes resell at the same discount, for
   good: the discount is for living in, not for flipping. */
export function discountResaleFactor(prop) {
  const p = Number(prop?.discountMarketPct) || 0;
  return p > 0 && p < 1 ? 1 - p : 1;
}

/* The one record. An old save starts with no deal, no savings
   account and no scheme used, so loading it moves no money;
   a plausible record keeps every figure exactly. */
export function ensurePropertyChainRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.propertyChain || typeof S.propertyChain !== 'object') S.propertyChain = {};
  const r = S.propertyChain;
  if (!('deal' in r)) r.deal = null;
  if (!Array.isArray(r.history)) r.history = [];
  if (!r.isa || typeof r.isa !== 'object') r.isa = null;
  if (!r.selfBuild || typeof r.selfBuild !== 'object') r.selfBuild = null;
  if (!r.schemesUsed || typeof r.schemesUsed !== 'object') r.schemesUsed = {};
  if (typeof r.everOwned !== 'boolean')
    r.everOwned = !!((S.housing?.properties || []).length);
  if (!Array.isArray(r.fallThroughs)) r.fallThroughs = [];
  return r;
}
