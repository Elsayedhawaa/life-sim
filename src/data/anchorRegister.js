/* Phase 6 - country and era honesty: the anchor register.
   Invented numbers stop hiding. Every business/price anchor the audit named is
   listed here with its true label, generated from the live tables so the counts
   cannot drift from the code:
     elsayed  - Elsayed's own ruling or number
     sourced  - read from a named source (the source is in the entry)
     modelled - derived from named inputs by a stated division/scaling
     assumed  - a judgment with no source, labelled as one
     invented - no source in the code at all; the number was made up
     unsure   - the unit/format is not established; left unsure on purpose
   No value changes in this file. A number changes only when evidence says so,
   measured from real underlying pairs, never to protect a net. */
import {
  TURNOVER_PER_FTE_HEAD_2026, ANCHOR_CEILING, ANCHOR_CEILING_DEFAULT, REFERENCE_ROTA,
  SHOP_RENT_PER_M2_V782, SHOP_OCCUPANCY_BAND_V782, SERVES_PER_HEAD_MONTH_V822,
  SHOP_SALES_PER_EMPLOYEE_V798, SHOP_SALES_PER_M2_YEAR_V783, SHOP_SALES_PER_M2_MONTH_V840,
  TRADE_GROSS_MARGIN_V840, STOCK_SHARE_BY_TRADE, STOCK_SHARE_SOURCED_V840,
  TRADE_COST_SHARE_OF_TAKINGS, VENTURE_CATALOG, NO_CATALOG_VENTURE_IDS,
} from './ventureCatalog.js';
import { BUSINESS_TYPES } from './institutions.js';
import { V1_BUSINESS_TYPES, EXTRA_BUSINESSES } from './megaCareerEduMedical.js';
import { ITEMS_PER_SQM_PER_DAY } from './shopVolume.js';
import { CONSULTATION_ANCHORS, PUBLIC_CONSULTATION_ANCHORS } from './consultationFees.js';
import { RESIDENTIAL_YIELD_ANCHORS } from './residentialYields.js';
import { POLICY_RATE_ANCHORS } from './worldEvents.js';
import { MARGIN_BANDS, LABOUR_SHARE, CONSTRUCTION_MARKUP } from './marginRules.js';
import { V1_CERTIFICATES } from './megaFinanceAndMarkets.js';

const entry = (id, label, value, basis, source = null) => ({ id, label, value, basis, source });

function buildRegister() {
  const out = [];
  /* Elsayed's rulings that price things. */
  out.push(entry('rent-flat-per-m2', 'elsayed', 'rent = district EGP/m2, era-scaled, x area',
    'Elsayed rent ruling 2026-12-07: bands are location/quality labels, per-metre rent flat, no exponent picked to protect a net'));
  out.push(entry('occupancy-band', 'elsayed', SHOP_OCCUPANCY_BAND_V782,
    SHOP_OCCUPANCY_BAND_V782.source));

  /* Turnover per head: Britain is filed accounts; the rest are that figure
     converted and wage-scaled, Egypt a scaled estimate. Labelled as such. */
  for (const [country, value] of Object.entries(TURNOVER_PER_FTE_HEAD_2026)) {
    out.push(entry(`turnover-per-head:${country}`,
      country === 'gbr' ? 'sourced' : 'modelled', value,
      country === 'gbr'
        ? 'Companies House filed accounts SIC 56102 median turnover per employee, part-time adjusted'
        : 'UK filed figure converted at the 2026 rate and scaled by relative wage level; Egypt is a scaled estimate, no Egyptian turnover-per-head figure was reached',
      country === 'gbr' ? 'https://compdex.ai/sector/56102, read 4 December 2026' : null));
  }
  /* Country gaps: all 18 countries now have a turnover row - gbr sourced,
     the other 17 modelled by the same conversion + wage scaling. No known
     country reads the USA base as local money any more. */
  out.push(entry('anchor-ceiling:gbr', 'sourced', ANCHOR_CEILING.gbr.ratio,
    'filed upper quartile over median turnover per employee', ANCHOR_CEILING.gbr.source));
  out.push(entry('anchor-ceiling:default', 'assumed', ANCHOR_CEILING_DEFAULT.ratio,
    ANCHOR_CEILING_DEFAULT.basis));
  for (const [trade, heads] of Object.entries(REFERENCE_ROTA)) {
    out.push(entry(`reference-rota:${trade}`, 'assumed', heads,
      'judgment: no source gives heads per square metre for this trade'));
  }
  for (const [country, row] of Object.entries(SHOP_RENT_PER_M2_V782)) {
    out.push(entry(`shop-rent-per-m2:${country}`,
      row.kind === 'estimate' ? 'modelled' : 'sourced', row.monthlyLocal,
      row.basis || `shop rent per square metre per month, ${row.currency} of ${row.year}`, row.source));
  }
  for (const [trade, row] of Object.entries(SERVES_PER_HEAD_MONTH_V822)) {
    out.push(entry(`serves-per-head:${trade}`, row.kind === 'sourced' ? 'sourced' : 'modelled',
      row.units, row.basis, row.source));
  }
  for (const [country, row] of Object.entries(SHOP_SALES_PER_EMPLOYEE_V798)) {
    out.push(entry(`sales-per-employee:${country}`, 'sourced', row.annualUsd, row.basis, row.source));
  }
  for (const [country, row] of Object.entries(SHOP_SALES_PER_M2_YEAR_V783)) {
    out.push(entry(`sales-per-m2-year:${country}`, row.kind === 'derived' ? 'modelled' : 'sourced',
      row.perM2Year, row.basis || 'published tenant sales per square metre', row.source));
  }
  for (const [country, trades] of Object.entries(SHOP_SALES_PER_M2_MONTH_V840)) {
    for (const [trade, row] of Object.entries(trades)) {
      out.push(entry(`sales-per-m2-month:${country}:${trade}`, 'modelled', row.perM2Month, row.basis, row.source));
    }
  }
  for (const [trade, row] of Object.entries(TRADE_GROSS_MARGIN_V840)) {
    out.push(entry(`gross-margin:${trade}`, 'sourced', row.margin, row.basis, row.source));
  }
  for (const [trade, share] of Object.entries(STOCK_SHARE_BY_TRADE)) {
    out.push(entry(`stock-share:${trade}`, 'modelled', share,
      trade === 'bookstore'
        ? 'standard trade discount 40% off cover, so the shop pays 60% of cover; band 55-60% in ventureCatalog'
        : 'produce gross margin benchmarks, stall at the thin end; sources in ventureCatalog'));
  }
  for (const [trade, row] of Object.entries(STOCK_SHARE_SOURCED_V840)) {
    out.push(entry(`stock-share-sourced:${trade}`, 'sourced', row.share, row.basis, row.source));
  }
  out.push(entry('trade-cost-share', 'modelled', TRADE_COST_SHARE_OF_TAKINGS,
    '1,522 of cost on the 39,530 reference greengrocer pitch (v689)'));

  /* Shop volume rates, with their own kinds carried through. */
  for (const [country, row] of Object.entries(ITEMS_PER_SQM_PER_DAY)) {
    out.push(entry(`items-per-sqm-day:${country}`,
      row.kind === 'sourced' ? 'sourced' : 'modelled', row.rate, row.basis, row.source));
  }
  out.push(entry('items-per-sqm-day:fallback', 'unsure', 'Egyptian anchor carried',
    'no rate for the country at all; the row says unsourced rather than guessing a comparator'));

  /* Consultation fees: Egypt only, every other country has no anchor. */
  for (const [kind, table] of [['consultation', CONSULTATION_ANCHORS], ['public-consultation', PUBLIC_CONSULTATION_ANCHORS]]) {
    for (const [country, rows] of Object.entries(table)) {
      for (const row of rows) {
        out.push(entry(`${kind}:${country}:${row.year}`,
          /carried|no newer/.test(row.source) ? 'modelled' : 'sourced', row.fee,
          `${kind} fee anchor, ${country} ${row.year}`, row.source));
      }
    }
  }
  /* Residential yields and policy rates, kind carried through. */
  for (const [country, rows] of Object.entries(RESIDENTIAL_YIELD_ANCHORS)) {
    for (const row of rows) {
      out.push(entry(`residential-yield:${country}:${row.year}`,
        row.kind === 'measured' ? 'sourced' : row.kind === 'estimate' ? 'modelled' : 'unsure',
        row.pct, row.reason, row.source && (row.source.url || row.source.title)));
    }
  }
  for (const [country, rows] of Object.entries(POLICY_RATE_ANCHORS)) {
    out.push(entry(`policy-rate:${country}`, 'modelled', rows.length + ' anchor years',
      'central-bank policy-rate anchors named in worldEvents; interpolation between them is a model, not a measured series'));
  }

  /* Venture catalogue baselines: item prices are design estimates and the
     baseline units were chosen to reproduce the venture's existing revenue.
     The gym membership price has no source in the code. */
  for (const cat of VENTURE_CATALOG) {
    out.push(entry(`catalogue-baseline:${cat.ventureId}`,
      cat.ventureId === 'gym' ? 'invented' : 'modelled',
      cat.items.length + ' items',
      cat.ventureId === 'gym'
        ? 'membership 45 USD/month and the item mix have no source in the code; whether a Heliopolis gym should work is Elsayed\'s call, not decided here'
        : 'item prices are design estimates; baseline units chosen to reproduce the venture\'s existing monthly revenue'));
  }
  /* Every venture row's money figures. No row carries a source in the code,
     so every row anchor is invented until one is sourced. The bookstore row
     is the one the audit flagged: 90,000 base revenue on 400,000 startup,
     while the settled month books far more through the floor ceiling. */
  const seen = new Set();
  for (const row of [...BUSINESS_TYPES, ...EXTRA_BUSINESSES, ...V1_BUSINESS_TYPES]) {
    if (!row || seen.has(row.id)) continue;
    seen.add(row.id);
    const money = row.monthlyRevUsd2026 != null
      ? { capitalUsd2026: row.capitalUsd2026, monthlyRevUsd2026: row.monthlyRevUsd2026, monthlyCostUsd2026: row.monthlyCostUsd2026 }
      : { startupEGP: row.startupEGP, baseRevenueEGP: row.baseRevenueEGP, monthlyOverheadEGP: row.monthlyOverheadEGP };
    out.push(entry(`venture-row:${row.id}`, 'invented', money,
      row.id === 'bookstore'
        ? 'audit-flagged: baseRevenueEGP 90,000 on startupEGP 400,000, no source in code; settled takings run far above the row through the floor ceiling, so at least one anchor in that chain is invented'
        : row.id === 'gym'
          ? 'baseRevenueEGP 400,000 on startupEGP 2,500,000, no source in code; membership/demand anchor invented, Heliopolis gym viability is Elsayed\'s call'
          : 'venture row money figures carry no source in the code'));
  }
  for (const id of NO_CATALOG_VENTURE_IDS) {
    if (!seen.has(id)) {
      out.push(entry(`venture-no-catalogue:${id}`, 'unsure', 'no catalogue',
        'listed as having no item catalogue; its anchor basis is not established in the code'));
    }
  }
  /* Margin rules (Elsayed, 8 Dec 2026): real rules, suitable for a game. */
  for (const [kind, band] of Object.entries(MARGIN_BANDS)) {
    out.push(entry(`margin-band:${kind}`, 'modelled', `${band.lo}-${band.hi}`, band.basis));
  }
  out.push(entry('labour-share-definition', 'modelled', LABOUR_SHARE,
    'one payroll/takings pair: opening-roster wage bill over home takings; published ranges in marginRules.js, midpoints modelled'));
  out.push(entry('construction-markup', 'modelled', CONSTRUCTION_MARKUP,
    'contractor price = build cost x 1.15, materials stay on build cost; no source in repo'));
  out.push(entry('retail-shop-catalogue-prices', 'modelled', 'shelf pack prices USD 3.50-18.00',
    'shelf prices are an estimate, no source in repo; unit costs keep retail catalogue cost ratio, goods share about 65%'));
  out.push(entry('food-coffee-counter-price', 'modelled', 'formula price',
    'sourced cafe-order row gates to lunch kitchen only; coffee counter keeps formula price, unsourced'));
  /* Country gaps filled 2026-12-08 (existing 18 countries only). Live
     recount at the margin-rules base found 105 missing/copied cells across
     these tables (consultation 17, district 17, shop rent 15, property 14,
     commercial 11, finance 18 sub-cells, yield copies 13); every one now
     carries a modelled value derived from that country's own basket,
     salary, coverage or policy rate, labelled modelled - never a borrowed
     country dressed as data, and no source invented. Egypt rows unchanged. */
  const modelledFills = [
    ['consultation-estimate', 'sau uae gbr usa deu can aus nld fra jpn ita sgp bra ind che swe tur', 'private fee = own checkup2026, public = checkup2026 x (1-publicCoveragePct), era-shaped 1960-2026; per-anchor entries above'],
    ['district-yield-estimate', 'sau uae gbr usa deu can aus nld fra jpn ita sgp bra ind che swe tur', 'district rows keyed by own cities, yield = own 2026 residential yield; national yield standing in for a city, not measured per district; district land price still a named gap'],
    ['shop-rent-estimate', 'sau uae deu can aus nld fra jpn ita sgp bra ind che swe tur', 'commercial-market shop rent where the sheet has one (fra/deu/swe/jpn), else own rentStandard/50; egy/gbr/usa sourced rows unchanged'],
    ['property-market-estimate', 'sau uae gbr deu can aus nld fra ita sgp bra che swe tur', 'estimate from own rentStandard basket + 2026 yield (90 m2 reference, sale=newBuild, construction 55% +-20%, HOA 5-15% of rent); no land price, land stays refused'],
    ['commercial-market-estimate', 'sau uae can aus nld ita sgp bra ind che tur', 'estimated national rows: shop=rentStandard/50, office x1.1, industrial x0.4; sourced city sheets elsewhere unchanged'],
    ['finance-products-estimate', 'che swe tur', 'certificates/loans/wallets/gov bonds/investment/pension rows estimate from own 2025 policy rate + stated spreads, amounts salary-scaled; wallet launch years TWINT 2015, Swish 2012, Papara 2016'],
    ['residential-yield-estimate', 'deu nld fra ita che swe can sgp sau uae aus bra tur', 'copied/flat series replaced by pct=clamp(5.8+(policyRatePct-4.5)x0.5,2.8,8.0) from own policy anchors; egy/gbr/usa/jpn/ind rows unchanged, per-year entries above'],
    ['shop-basket-estimate', 'sau uae can aus nld fra ita sgp bra che swe tur', 'basket = own monthlyBasket2026.foodAdult/14; six stated baskets (usa/deu/gbr/ind/jpn/egy) kept exact'],
  ];
  for (const [table, countries, basis] of modelledFills) {
    out.push(entry(`country-fill:${table}`, 'modelled', countries, basis));
  }
  out.push(entry('scholarship-bars', 'modelled', '33 named routes, 18 countries',
    'scheme names and era years are real; grade bars and acceptance rates are estimates on a 0-100 scale, partial awards pay half tuition')); 
  const gaps = [
    ['wedding-venue-prices', 'all 18 countries', 'every venue price leaf is estimated, none sourced; uae leaves scaled from sau by basket ratio 7800/4800=1.625, flat engine profiles already differ'],
    ['district-land-price', 'sau uae gbr usa deu can aus nld fra jpn ita sgp bra ind che swe tur', 'no district land price estimated - a general derivation is not a land price, so land stays refused outside sourced rows'],
  ];
  for (const [table, countries, basis] of gaps) {
    out.push(entry(`country-gap:${table}`, 'unsure', countries, basis));
  }
  /* Typed-dollar player prices (item 7, second slice): prices set by
     convertCurrency(<typed USD>, 'usa', ...) with no source string behind
     them. Registering them here so they stop hiding; the cards that quote
     the education/tailor/Gulf figures now say modelled/published beside
     the price. No figure moves in this slice. The 500,000 EGP in
     progressEngine is a milestone threshold, not a price, and stays out. */
  const typedPrices = [
    ['typed-price:passport-visa-permit-fees', 'invented', 'USD 145 passport renewal; 250 permit/renewal; 950 visa; 1,000 citizenship; 1,250 admin; 1,400 work-visa fee', 'typed dollar figures in visaMigrationEngine converted to local money; no government fee schedule on the record for any of the 18 countries'],
    ['typed-price:migration-lawyer-relocation', 'invented', 'USD 2,500 lawyer; 3,500 relocation reserve', 'typed dollar figures in visaMigrationEngine; no source in code'],
    ['typed-price:flights-and-trips', 'invented', 'USD 110 one-way; 450/480/620/650 flights; 1,450 trip; 60/day fallback; 2,500 sibling flight; 3,500 homesick flight; vacation baseFlightUSD + 140/320 per day', 'typed dollar figures in visaMigrationEngine, soulEngine, healthDirectorEngine, completeLifeSystems and the event files; no airline or route fare on the record; journal lines naming these figures carry (modelled)'],
    ['typed-price:car-monthly-upkeep', 'invented', 'USD 75 + 0.3% of price per month', 'completeLifeSystems car upkeep formula; no source in code; the sale journal running total that includes upkeep carries (modelled), as do used/book car prices and typed event car repair/insurance figures; sourced new-car list prices, Egypt repair/service/registration sheets and published resale medians stay unlabelled'],
    ['typed-price:education-fees', 'invented', 'USD 2,400/9,000 school year; 6,000 course year; 6,200 master; 8,500 doctorate; 185 association', 'typed dollar figures in educationFunding and views; school/course already labelled modelled on the children card (first slice), association/postgrad card labelled in this slice'],
    ['typed-price:tailor-fitting', 'invented', 'USD 180', 'typed dollar figure in views/completeLifeSystems appearance; labelled modelled on the appearance card in this slice'],
    ['typed-price:uae-golden-fee', 'invented', 'USD 1,250', 'UAE Golden Visa application fee in premiumResidencyQuote; the published Dubai Land Department total is a different figure, so replacing this one is a figure change for a ruling, not a label'],
  ];
  for (const [id, label, value, basis] of typedPrices) out.push(entry(id, label, value, basis));
  out.push(entry('saudi-premium-residency-fees', 'sourced', 'SAR 800,000 permanent; SAR 100,000 annual',
    'Saudi Premium Residency (Iqama Mumayyaza) product fees, era-scaled from the 2019 programme figures in code',
    'Saudi Premium Residency Center (pr.gov.sa), product fees read 11 December 2026'));
  out.push(entry('uae-golden-capital', 'sourced', 'AED 2,000,000',
    'UAE Golden Visa investor capital threshold (deposit, company or property), era-scaled in code',
    'UAE Federal Authority for Identity, Citizenship, Customs and Port Security (ICP), Golden Residency Guide, read 11 December 2026'));
  /* Bank/deposit certificates (certs slice). Two different things wear the
     name and they do not agree: the named-product catalogue
     (V1_CERTIFICATES, 60 rows over the 18 countries) is never shown and
     never booked - no screen reads its rates, minimums, payout or
     earlyPenalty, and there is no early-break action to charge a penalty
     with - while the certificate the player actually locks is priced by
     eraDepositRates in economy.js. Egypt's catalogue says 21.5-27% where
     the booked 2026 rate is 13.9%; Turkiye's catalogue says 40-40.5%
     where the booked formula caps at 11%. No figure moves here: closing
     that gap needs a sourced rate per country, not a label. The che/swe/tur
     catalogue rows are the modelled fill already named above (2025 policy
     rate +0.5pp, minimums salary-scaled from the deu rows); the other 15
     countries' rows carry no source field at all, so they are invented. */
  for (const [country, rows] of Object.entries(V1_CERTIFICATES)) {
    const rates = rows.flatMap(r => r.rates);
    const modelled = ['che', 'swe', 'tur'].includes(country);
    out.push(entry(`certificate-catalogue:${country}`,
      modelled ? 'modelled' : 'invented',
      `${rows.length} products, rates ${(Math.min(...rates) * 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}-${(Math.max(...rates) * 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%, minimums ${Math.min(...rows.map(r => r.minAmount))}-${Math.max(...rows.map(r => r.minAmount))}, early penalty ${(Math.min(...rows.map(r => r.earlyPenalty)) * 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}-${(Math.max(...rows.map(r => r.earlyPenalty)) * 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`,
      modelled
        ? 'modelled fill: rate = own 2025 policy rate +0.5pp, minimums are the deu rows scaled by mid-salary ratio (comment in megaFinanceAndMarkets); catalogue is not shown or booked, the locked certificate pays the era formula below'
        : 'named-product rows carry no source in the code; catalogue is not shown or booked - rates, minimums, payout and earlyPenalty are read by no screen or settlement, the locked certificate pays the era formula below'));
  }
  out.push(entry('certificate-era-rate-formula', 'modelled',
    'egy cd = clamp((inflation x0.82+2.5)%, 6-27%), 3yr x0.88; bra/ind clamp((inflation x0.85+2)%, 5-15%), 3yr x0.95; jpn clamp((inflation x0.5+0.15)%, 0.1-5%), 3yr x1.1; other 14 clamp((inflation x0.72+1.1)%, 1.2-11%), 3yr x1.05',
    'eraDepositRates in economy.js derives the booked certificate rate from the era inflation figure by these stated coefficients; the coefficients themselves have no source in the code, and the 11% cap is why a Turkish certificate books far below the catalogue rate'));
  out.push(entry('certificate-bank-factor', 'assumed', 'bank savings rate / country mean, clamped 0.6-1.4',
    'bankRateFactor in economyEngine, self-declared in code as a game-balance design call, not a real-world figure; it moves the booked certificate rate with the chosen bank'));
  out.push(entry('certificate-lock-amount', 'assumed', '2 x rentStandard, era-scaled',
    'the Banks card Lock button amount in views.js; a design choice with no source, it is the player\'s own principal, not a fee'));
  out.push(entry('certificate-early-break-fee', 'assumed', 'none charged',
    'no early-redemption action exists: a certificate pays monthly and returns principal at maturity, so the catalogue earlyPenalty column is never charged; adding a break fee is a design decision, not a label'));
  out.push(entry('certificate-event-amounts', 'invented', 'USD 10,000 / 5,000 converted to local money',
    'typed dollar principals in the ev_money_bank_certificate scene; the scene quotes no rate, and no source in code sets the amounts'));
  return out;
}

export const ANCHOR_REGISTER = buildRegister();
export const ANCHOR_LABELS = ['elsayed', 'sourced', 'modelled', 'assumed', 'invented', 'unsure'];
export function anchorRegisterCounts() {
  const counts = {};
  for (const label of ANCHOR_LABELS) counts[label] = 0;
  for (const e of ANCHOR_REGISTER) counts[e.label] = (counts[e.label] || 0) + 1;
  return counts;
}
export function anchorEntry(id) {
  return ANCHOR_REGISTER.find(e => e.id === id) || null;
}
