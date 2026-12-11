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

  /* Typed prices and fees (item 7 audit, 2026-12-11): the whole class that
     prices a thing by converting a typed dollar figure - convertCurrency or
     eraUsdCost on a literal in systems/ui, plus the scenes that print those
     figures. The player-facing marker is the one phrase "(modelled)" from
     provenance.js wherever such a price or fee is shown; this register is
     finer than the marker. A typed figure with no source in the code is
     invented, a stated formula on named inputs is modelled, a judgment the
     code itself calls a design default is assumed, a statutory-looking
     threshold with no source string is unsure, and sourced is used only
     where the code cites the published fee. No figure moved for a label,
     and Egypt's figures are unchanged. Scene amounts that are not a price
     or fee (a gift, a loan, what a relative asks for) are not in this
     class and carry no marker; neither is a milestone threshold. */
  const typedPrices = [
    ['typed:passport-renewal', 'invented', 'USD 145 converted', 'typed dollar fee in visaMigrationEngine.renewPassport, no source in code; refusal carries the marker'],
    ['typed:immigration-lawyer', 'invented', 'USD 2,500 converted', 'typed dollar fee in the deportation scene, no source in code; scene text and button carry the marker'],
    ['typed:gulf-channel-flight', 'invented', 'USD 480 converted', 'typed one-way flight in applyGulfWorkChannel, no source in code; the commission-plus-travel refusal carries the marker'],
    ['typed:gulf-channel-upfront', 'invented', 'USD 2,600 / 4,200 converted, other channels 0', 'upfrontFeeUsd2026 rows in GULF_ENTRY_CHANNELS carry no source; the Gulf card carries the marker where a fee is charged'],
    ['typed:skilled-migration', 'invented', 'USD 1,400 fee + 3,500 relocation reserve, converted', 'typed dollar figures in applyDirectSkilledVisa, no source in code; refusal carries the marker'],
    ['typed:saudi-premium-residency', 'unsure', 'SAR 100,000 annual / 800,000 permanent, era-scaled and converted', 'programme-shaped thresholds with no source string in the repo, and era-scaling a statutory fee is a model; scene and refusal carry the marker, never called sourced'],
    ['typed:uae-golden-capital', 'unsure', 'AED 2,000,000, era-scaled and converted', 'programme-shaped threshold with no source string in the repo, era-scaled like the Saudi tiers; scene and refusal carry the marker'],
    ['typed:uae-golden-admin', 'invented', 'USD 1,250 converted', 'typed issuance fee, also the UAE branch of premiumResidencyQuote, no source in code; refusal and scene carry the marker'],
    ['typed:dependent-visa-flight', 'invented', 'USD 950 converted', 'typed family-reunification cost, no source in code; refusal carries the marker'],
    ['typed:return-home-ticket', 'invented', 'USD 450 converted', 'typed return flight in returnToHomeCountry and the grace-period scene, no source in code; the scene quote carries the marker, the button quotes no price'],
    ['typed:permit-renewal', 'invented', 'USD 250 converted', 'typed renewal fee in permitRenewalQuote and the expiry scene, no source in code; World card, scene, button and refusal carry the marker'],
    ['typed:citizenship-application', 'invented', 'USD 1,000 converted', 'typed application fee in the citizenship scene, no source in code; scene and button carry the marker'],
    ['typed:consular-trip-funds', 'modelled', 'USD 110 one-way fare x2 + 30 days at destination food/transport basket over 30; USD 60/day fallback', 'stated formula in consularTripFunds on the destination basket; the fare and the fallback daily rate are typed, so the trip-funds figure carries the marker on the desk card and in refusals'],
    ['typed:consular-fee-modern', 'unsure', 'USD 98 / 185 / 145 / 135 / 45 by route, converted', 'modern CONSULAR_TOURIST_VISAS sheet carries no source string in the code, so it is not called sourced; desk card and refusal carry the marker'],
    ['typed:consular-fee-era-game', 'invented', 'Schengen USD 40, Canada CAD 75, Japan USD 30 before their era cutovers', 'VISA_ERA marks these game figures in the code itself; desk card and refusal carry the marker'],
    ['typed:consular-fee-era-us', 'sourced', 'USD 45 before 1 June 2002', 'published nonimmigrant visa fee cited in visaMigrationEngine', 'US State Department, Revision of the Schedule of Fees for Consular Services, 17 May 2002, cited in code'],
    ['typed:consular-fee-era-uk', 'sourced', 'GBP 33 before 1 July 2002', 'published standard visit visa fee cited in visaMigrationEngine', 'Hansard HL, 2 July 2002, cited in code'],
    ['typed:school-year-fees', 'invented', 'USD 2,400 local / 9,000 international a year, converted', 'no country published fee schedule on the record; children card and the Gulf school scene say both fees are modelled, not sourced'],
    ['typed:child-course-tuition', 'invented', 'USD 6,000 a year, converted', 'typed course tuition in educationFunding, no source in code; children card carries the marker'],
    ['typed:parent-care-clinic', 'invented', 'USD 950 converted', 'typed clinic amount in soulEngine parent-care scene, no source in code; scene carries the marker'],
    ['typed:visit-trip', 'invented', 'USD 110 converted abroad', 'typed visit fare in visitTripCostLocal, no source in code; visit button carries the marker'],
    ['typed:surprise-flight-home', 'invented', 'USD 620 converted', 'typed flight in healthDirectorEngine, no source in code; button carries the marker'],
    ['typed:car-monthly-upkeep', 'modelled', 'USD 75 + 0.3% of catalogue price a month, converted, floor 15', 'stated formula in showroomCarQuote on the catalogue price; the 75 and the 0.3% have no source, so garage, getting-around, used lot and the Gulf car scene carry the marker'],
    ['typed:tailor-fitting', 'invented', 'USD 180 converted', 'typed wardrobe-fitting fee, charged in completeLifeSystems and quoted in the appearance studio; the quote carries the marker'],
    ['typed:professional-association', 'invented', 'USD 185, era-scaled on charge, converted on the button', 'typed membership fee with no source in code; button and refusal carry the marker. Known gap: button and charge use different conversions, so the quoted and charged figures can differ by era - reported, not silently moved'],
    ['typed:postgrad-tuition', 'invented', 'USD 6,200 master / 8,500 doctorate upfront, converted', 'typed tuition in postgradFee and the Qualifications buttons, no source in code; buttons and refusals carry the marker'],
    ['typed:training-course', 'invented', 'USD 400 era-scaled', 'typed short-course fee in careerActions, no source in code; preview and refusal carry the marker'],
    ['typed:fitness-medical', 'invented', 'USD 150 era-scaled', 'typed annual medical fee in careerActions, no source in code; preview and refusal carry the marker'],
    ['typed:simulator-session', 'invented', 'USD 600 era-scaled', 'typed simulator fee in careerActions, no source in code; preview and refusal carry the marker'],
    ['typed:licence-board-fees', 'invented', 'feeUsd rows converted, renewal 20% of fee, floor USD 60', 'PROFESSIONAL_LICENSES fee rows carry no source in the code; training previews and the renewal refusal carry the marker'],
    ['typed:facade-cladding', 'invented', 'USD 950 era-scaled', 'typed exterior-cladding cost in completeLifeSystems, no source in code; refusal carries the marker, the palette button quotes no price'],
    ['typed:pet-feed-vet', 'modelled', 'feed 25% and vet USD 30 + 50% of the pet upkeep row, era-scaled', 'stated formulas on the pet upkeep row in completeLifeSystems; the row and the shares have no source, so pet card buttons, pills and refusals carry the marker'],
    ['typed:pet-adoption-upkeep', 'invented', 'PET_CATALOG usd and upkeepUsd rows converted', 'pet catalogue price and upkeep rows carry no source in the code; adoption row and pet corner carry the marker'],
    ['typed:build-cost-per-m2', 'assumed', 'USD 1,900/m2 era-scaled, wing floor 1,500', 'code calls it a typical US/UK extension cost and a disclosed design call, with no named source; the wing button carries the marker'],
    ['typed:childcare-default', 'assumed', 'USD 400/mo era-scaled outside egy/gbr/usa', 'code calls it a game design default with no country source read; the childcare line prints that source note beside the figure'],
    ['typed:helped-family-milestone', 'assumed', 'EGP 500,000 equivalent', 'a milestone threshold definition in progressEngine, not a price or fee anyone quotes, so it carries no marker; the conversion shown is arithmetic on the stated threshold'],
  ];
  for (const [id, label, value, basis, source] of typedPrices) {
    out.push(entry(id, label, value, basis, source || null));
  }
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
