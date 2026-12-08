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
  out.push(entry('turnover-per-head:fallback', 'unsure', 'USA base for 13 countries with no row',
    'only gbr/usa/egy/tur/jpn have rows; every other known country reads the USA figure through its own price index, not scaled by wage level. Unsure until each country is measured or estimated on purpose'));
  out.push(entry('anchor-ceiling:gbr', 'sourced', ANCHOR_CEILING.gbr.ratio,
    'filed upper quartile over median turnover per employee', ANCHOR_CEILING.gbr.source));
  out.push(entry('anchor-ceiling:default', 'assumed', ANCHOR_CEILING_DEFAULT.ratio,
    ANCHOR_CEILING_DEFAULT.basis));
  for (const [trade, heads] of Object.entries(REFERENCE_ROTA)) {
    out.push(entry(`reference-rota:${trade}`, 'assumed', heads,
      'judgment: no source gives heads per square metre for this trade'));
  }
  for (const [country, row] of Object.entries(SHOP_RENT_PER_M2_V782)) {
    out.push(entry(`shop-rent-per-m2:${country}`, 'sourced', row.monthlyLocal,
      `shop rent per square metre per month, ${row.currency} of ${row.year}`, row.source));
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
  /* Per-country gaps, measured 2026-12-08 across 13 tables x 18 countries
     (102 of 234 cells missing). Named, not smoothed: a missing table is an
     unsure entry, never a borrowed country dressed as data. */
  const gaps = [
    ['consultation-anchors', 'sau uae gbr usa deu can aus nld fra jpn ita sgp bra ind che swe tur', 'consultation anchors are Egypt-only; other countries fall back to their own checkup price x1.65 / public coverage formula'],
    ['district-rows', 'sau uae gbr usa deu can aus nld fra jpn ita sgp bra ind che swe tur', 'district rows are Egypt-only (5 districts); elsewhere district lookup returns null'],
    ['sourced-shop-rent', 'sau uae deu can aus nld fra jpn ita sgp bra ind che swe tur', 'sourced shop rent per m2 exists only for egy/gbr/usa; elsewhere the implied ceiling returns null'],
    ['property-market', 'sau uae gbr deu can aus nld fra ita sgp bra che swe tur', 'property market rows only for egy/usa/jpn/ind; elsewhere getMarket returns null'],
    ['commercial-market', 'sau uae can aus nld ita sgp bra ind che tur', 'no commercial shop rent row; a labelled USD baseline estimate is charged instead'],
    ['finance-products', 'che swe tur', 'missing from certificates, loans, digital wallets, gov bonds, investment and pension tables (18 sub-cells); product lists are empty, no fallback country'],
    ['wedding-venue-prices', 'all 18 countries', 'every venue price leaf is estimated, none sourced; sau and uae leaves are identical copies'],
    ['residential-yield-copies', 'deu nld fra ita che swe can sgp sau uae aus bra tur', 'yield series copied from another country or flat 6% fallback; only gbr/usa/jpn/ind have any measured anchor'],
  ];
  for (const [table, countries, basis] of gaps) {
    out.push(entry(`country-gap:${table}`, 'unsure', countries, basis));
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
