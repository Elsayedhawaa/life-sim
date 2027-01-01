/* Weak35-A — luxury ownership / rich money sinks: the modelled
 * catalogue, the purchase-tax table and the pure state record.
 *
 * Audit (2026-12-24, base weak34 dc8f3366, grep-verified):
 * "yacht" in 3 files under src/ (a career line, a shop line, a
 * holiday), "private jet" in 1, "racehorse" in 0, "art
 * collection" in 2, "watch collection" in 0, "supercar" in 1.
 * A rich life ended with tens of millions and no decision that
 * needed the money: wealth's only carrying costs were the
 * moneySinks lines (home upkeep reserve, wealth fees, creep),
 * and nothing a rich player could buy ever billed them again.
 *
 * What this table adds, duplicating no existing owner: owned
 * luxury assets with a purchase price, a named modelled
 * purchase tax, monthly upkeep (crew, mooring or hangar,
 * insurance, maintenance, storage, training), depreciation or
 * value drift, resale with a spread and a wait, charter-out
 * income bounded below upkeep, and racehorse prize money
 * skewed so most horses lose. Cars stay with the garage and
 * carResale, collectible shop items with inventory, the
 * holiday-club week and leisure home with homeLeisure; none of
 * those is re-sold here.
 *
 * Every figure is MODELLED and labelled so wherever it is
 * printed. Prices are 2026 US-dollar catalogue figures for
 * globally traded goods: they are deflated by the US price
 * index to the year and converted at the market rate, never
 * scaled by local cost of living, because a yacht in Egypt is
 * not cheap just because rent is. Era gates follow the real
 * outline (business jets from the mid-1960s, fractional shares
 * from the NetJets era of 1986, charter blocks before that);
 * the years are modelled, not a statute. */

/* kind: yacht | jet | fraction | charter | horse | art |
 * watch | wine. priceUsd2026 is the modelled catalogue price.
 * upkeepPct is one year of upkeep as a share of the price,
 * locked in the player's money at purchase; upkeepParts names
 * what it covers, in shares of the upkeep, for the quote.
 * curve kinds (yacht, jet, fraction, horse) depreciate on a
 * stated curve; drift kinds (art, watch, wine) move by a
 * hashed yearly step between driftLo and driftHi. spread is
 * the resale haircut, delayLo/delayHi the months a sale
 * waits. charterCap bounds charter-out income as a share of
 * upkeep, always below it, so chartering can never pay for
 * the asset. */
export const LUXURY_TIERS = [
  { id: 'yacht12', kind: 'yacht', name: '12-metre motor yacht', priceUsd2026: 450000, from: 1960,
    upkeepPct: 0.10, upkeepParts: 'crew, mooring, insurance and maintenance',
    instant: 0.85, yearly: 0.94, floor: 0.22, spread: 0.08, delayLo: 2, delayHi: 6, charterCap: 0.55 },
  { id: 'yacht24', kind: 'yacht', name: '24-metre motor yacht', priceUsd2026: 3200000, from: 1960,
    upkeepPct: 0.10, upkeepParts: 'crew, mooring, insurance and maintenance',
    instant: 0.85, yearly: 0.94, floor: 0.22, spread: 0.08, delayLo: 2, delayHi: 6, charterCap: 0.55 },
  { id: 'yacht40', kind: 'yacht', name: '40-metre superyacht', priceUsd2026: 18000000, from: 1975,
    upkeepPct: 0.09, upkeepParts: 'crew, mooring, insurance and maintenance',
    instant: 0.85, yearly: 0.94, floor: 0.22, spread: 0.08, delayLo: 3, delayHi: 8, charterCap: 0.55 },
  { id: 'yacht60', kind: 'yacht', name: '60-metre superyacht', priceUsd2026: 55000000, from: 1990,
    upkeepPct: 0.08, upkeepParts: 'crew, mooring, insurance and maintenance',
    instant: 0.85, yearly: 0.94, floor: 0.22, spread: 0.08, delayLo: 3, delayHi: 8, charterCap: 0.55 },
  { id: 'jetLight', kind: 'jet', name: 'light private jet', priceUsd2026: 6000000, from: 1965,
    upkeepPct: 0.12, upkeepParts: 'crew, hangar, insurance and maintenance',
    instant: 0.88, yearly: 0.95, floor: 0.30, spread: 0.06, delayLo: 2, delayHi: 5, charterCap: 0.50 },
  { id: 'jetMid', kind: 'jet', name: 'midsize private jet', priceUsd2026: 14000000, from: 1980,
    upkeepPct: 0.11, upkeepParts: 'crew, hangar, insurance and maintenance',
    instant: 0.88, yearly: 0.95, floor: 0.30, spread: 0.06, delayLo: 2, delayHi: 5, charterCap: 0.50 },
  { id: 'jetLarge', kind: 'jet', name: 'large-cabin private jet', priceUsd2026: 32000000, from: 1992,
    upkeepPct: 0.10, upkeepParts: 'crew, hangar, insurance and maintenance',
    instant: 0.88, yearly: 0.95, floor: 0.30, spread: 0.06, delayLo: 2, delayHi: 5, charterCap: 0.50 },
  { id: 'fracLight', kind: 'fraction', name: 'one-eighth share in a light jet', priceUsd2026: 850000, from: 1986,
    upkeepPct: 0.18, upkeepParts: 'the management fee and your flying hours',
    instant: 0.90, yearly: 0.96, floor: 0.35, spread: 0.10, delayLo: 1, delayHi: 3, charterCap: 0 },
  { id: 'fracMid', kind: 'fraction', name: 'one-eighth share in a midsize jet', priceUsd2026: 1900000, from: 1986,
    upkeepPct: 0.18, upkeepParts: 'the management fee and your flying hours',
    instant: 0.90, yearly: 0.96, floor: 0.35, spread: 0.10, delayLo: 1, delayHi: 3, charterCap: 0 },
  { id: 'charter25', kind: 'charter', name: '25 charter hours on a private jet', priceUsd2026: 112500, from: 1965,
    upkeepPct: 0, upkeepParts: 'nothing monthly; the hours are prepaid',
    instant: 1, yearly: 1, floor: 0, spread: 0, delayLo: 0, delayHi: 0, charterCap: 0,
    hours: 25, expiryMonths: 24 },
  { id: 'horseSole', kind: 'horse', name: 'racehorse, owned outright', priceUsd2026: 120000, from: 1960,
    upkeepPct: 0.35, upkeepParts: 'training, stable, vet and insurance',
    instant: 1, yearly: 1, floor: 0.08, spread: 0.15, delayLo: 1, delayHi: 3, charterCap: 0 },
  { id: 'horseShare', kind: 'horse', name: 'one-tenth syndicate share in a racehorse', priceUsd2026: 14000, from: 1970,
    upkeepPct: 0.30, upkeepParts: 'your share of training, stable, vet and insurance',
    instant: 1, yearly: 1, floor: 0.08, spread: 0.15, delayLo: 1, delayHi: 3, charterCap: 0 },
  { id: 'art25', kind: 'art', name: 'art collection piece, emerging artist', priceUsd2026: 25000, from: 1960,
    upkeepPct: 0.006, upkeepParts: 'insurance and storage',
    driftLo: -0.06, driftHi: 0.09, spread: 0.12, delayLo: 1, delayHi: 4, charterCap: 0 },
  { id: 'art250', kind: 'art', name: 'art collection piece, established artist', priceUsd2026: 250000, from: 1960,
    upkeepPct: 0.006, upkeepParts: 'insurance and storage',
    driftLo: -0.06, driftHi: 0.09, spread: 0.12, delayLo: 1, delayHi: 4, charterCap: 0 },
  { id: 'art2500', kind: 'art', name: 'art collection piece, blue-chip name', priceUsd2026: 2500000, from: 1960,
    upkeepPct: 0.006, upkeepParts: 'insurance and storage',
    driftLo: -0.06, driftHi: 0.09, spread: 0.12, delayLo: 1, delayHi: 4, charterCap: 0 },
  { id: 'art15000', kind: 'art', name: 'art collection piece, museum level', priceUsd2026: 15000000, from: 1960,
    upkeepPct: 0.006, upkeepParts: 'insurance and storage',
    driftLo: -0.06, driftHi: 0.09, spread: 0.12, delayLo: 1, delayHi: 4, charterCap: 0 },
  { id: 'watch15', kind: 'watch', name: 'watch collection piece, steel sports watch', priceUsd2026: 15000, from: 1960,
    upkeepPct: 0.008, upkeepParts: 'insurance, storage and servicing',
    driftLo: -0.04, driftHi: 0.06, spread: 0.15, delayLo: 1, delayHi: 2, charterCap: 0 },
  { id: 'watch80', kind: 'watch', name: 'watch collection piece, gold dress watch', priceUsd2026: 80000, from: 1970,
    upkeepPct: 0.008, upkeepParts: 'insurance, storage and servicing',
    driftLo: -0.04, driftHi: 0.06, spread: 0.15, delayLo: 1, delayHi: 2, charterCap: 0 },
  { id: 'watch400', kind: 'watch', name: 'watch collection piece, grand complication', priceUsd2026: 400000, from: 1990,
    upkeepPct: 0.008, upkeepParts: 'insurance, storage and servicing',
    driftLo: -0.04, driftHi: 0.06, spread: 0.15, delayLo: 1, delayHi: 2, charterCap: 0 },
  { id: 'wine30', kind: 'wine', name: 'wine cellar, first growths and vintage champagne', priceUsd2026: 30000, from: 1960,
    upkeepPct: 0.012, upkeepParts: 'bonded storage and insurance',
    driftLo: -0.03, driftHi: 0.08, spread: 0.18, delayLo: 1, delayHi: 3, charterCap: 0 },
  { id: 'wine150', kind: 'wine', name: 'wine cellar, investment grade', priceUsd2026: 150000, from: 1980,
    upkeepPct: 0.012, upkeepParts: 'bonded storage and insurance',
    driftLo: -0.03, driftHi: 0.08, spread: 0.18, delayLo: 1, delayHi: 3, charterCap: 0 }
];
export const LUXURY_TIER_BY_ID = Object.fromEntries(LUXURY_TIERS.map(t => [t.id, t]));
export const LUXURY_KIND_WORD = {
  yacht: 'Yacht', jet: 'Private jet', fraction: 'Jet share', charter: 'Charter hours',
  horse: 'Racehorse', art: 'Art', watch: 'Watch', wine: 'Wine cellar'
};

/* Modelled purchase tax on a luxury buy, by country: the VAT /
 * sales-tax / customs shape, simplified to one rate with an era
 * gate. name is printed in the quote; beforeRate stands before
 * `from`. This is a modelled table, not a statute: real
 * treatment varies by registration, flag and state. */
export const LUXURY_TAX = {
  egy: { name: 'VAT and customs', rate: 0.14, from: 2016, beforeRate: 0.10 },
  sau: { name: 'VAT', rate: 0.15, from: 2018, beforeRate: 0 },
  uae: { name: 'VAT', rate: 0.05, from: 2018, beforeRate: 0 },
  gbr: { name: 'VAT', rate: 0.20, from: 1973, beforeRate: 0.10 },
  usa: { name: 'sales tax', rate: 0.06, from: 1960, beforeRate: 0.06 },
  deu: { name: 'VAT', rate: 0.19, from: 2007, beforeRate: 0.16 },
  can: { name: 'sales tax', rate: 0.13, from: 1991, beforeRate: 0.07 },
  aus: { name: 'GST', rate: 0.10, from: 2000, beforeRate: 0.10 },
  nld: { name: 'VAT', rate: 0.21, from: 2012, beforeRate: 0.19 },
  fra: { name: 'VAT', rate: 0.20, from: 2014, beforeRate: 0.19 },
  jpn: { name: 'consumption tax', rate: 0.10, from: 2019, beforeRate: 0.05 },
  ita: { name: 'VAT', rate: 0.22, from: 2013, beforeRate: 0.20 },
  sgp: { name: 'GST', rate: 0.09, from: 2024, beforeRate: 0.05 },
  bra: { name: 'import and sales taxes', rate: 0.25, from: 1960, beforeRate: 0.25 },
  ind: { name: 'GST on luxury goods', rate: 0.28, from: 2017, beforeRate: 0.20 },
  che: { name: 'VAT', rate: 0.081, from: 2024, beforeRate: 0.077 },
  swe: { name: 'VAT', rate: 0.25, from: 1990, beforeRate: 0.20 },
  tur: { name: 'VAT', rate: 0.20, from: 2023, beforeRate: 0.18 }
};
export function luxuryTaxRule(country, year) {
  const r = LUXURY_TAX[country] || LUXURY_TAX.usa;
  return { name: r.name, rate: year >= r.from ? r.rate : r.beforeRate };
}

/* Honest country locks: where the thing itself is implausible,
 * the words say so and no button invents it. Switzerland is
 * landlocked; a lake boat is not a yacht and no sea berth is
 * modelled there. */
export const LUXURY_COUNTRY_LOCK = {
  che: { yacht: 'Switzerland is landlocked (modelled): a lake boat is not a yacht, and no sea berth is modelled here, so no yacht is sold to you here.' }
};

/* Stamp or repair the one record. Old-save safe: an absent
 * record starts empty, so loading an old life moves no money;
 * a plausible existing record keeps its assets exactly and
 * only missing fields are filled; garbage shapes (a string
 * record, assets that are not objects, unknown tiers, text
 * where money should be) are dropped or coerced, never
 * crashed on. */
export function ensureLuxuryRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.luxury || typeof S.luxury !== 'object' || Array.isArray(S.luxury)) {
    S.luxury = { assets: [], lastTickAbs: null, modelled: true };
    return S.luxury;
  }
  const lx = S.luxury;
  if (!Array.isArray(lx.assets)) lx.assets = [];
  const num = v => Math.max(0, Number(v) || 0);
  lx.assets = lx.assets.filter(a => a && typeof a === 'object' && !Array.isArray(a)
    && LUXURY_TIER_BY_ID[a.tierId]);
  for (const a of lx.assets) {
    const tier = LUXURY_TIER_BY_ID[a.tierId];
    a.kind = tier.kind;
    if (typeof a.id !== 'string' || !a.id) a.id = `lux_${tier.id}`;
    if (typeof a.name !== 'string' || !a.name) a.name = tier.name;
    a.priceLocal = Math.round(num(a.priceLocal));
    a.taxLocal = Math.round(num(a.taxLocal));
    a.valueLocal = Math.round(num(a.valueLocal));
    a.upkeepMonthlyLocal = Math.round(num(a.upkeepMonthlyLocal));
    a.baseUpkeepMonthlyLocal = Math.round(num(a.baseUpkeepMonthlyLocal) || a.upkeepMonthlyLocal);
    a.arrearsLocal = Math.round(num(a.arrearsLocal));
    a.boughtAbs = a.boughtAbs != null && Number.isFinite(Number(a.boughtAbs)) ? Number(a.boughtAbs) : null;
    a.charterOut = !!a.charterOut && tier.charterCap > 0;
    a.charterMonths = Math.round(num(a.charterMonths));
    a.listedAbs = a.listedAbs != null && Number.isFinite(Number(a.listedAbs)) ? Number(a.listedAbs) : null;
    a.saleReadyAbs = a.saleReadyAbs != null && Number.isFinite(Number(a.saleReadyAbs)) ? Number(a.saleReadyAbs) : null;
    if (a.listedAbs == null) a.saleReadyAbs = null;
    a.hoursLeft = Math.round(num(a.hoursLeft));
    a.hourlyLocal = Math.round(num(a.hourlyLocal));
    a.expiresAbs = a.expiresAbs != null && Number.isFinite(Number(a.expiresAbs)) ? Number(a.expiresAbs) : null;
    a.retired = !!a.retired;
    a.lastTickAbs = a.lastTickAbs != null && Number.isFinite(Number(a.lastTickAbs)) ? Number(a.lastTickAbs) : null;
    a.driftYear = a.driftYear != null && Number.isFinite(Number(a.driftYear)) ? Number(a.driftYear) : null;
    a.totalUpkeepLocal = Math.round(num(a.totalUpkeepLocal));
    a.totalIncomeLocal = Math.round(num(a.totalIncomeLocal));
    a.announced = !!a.announced;
  }
  if (lx.lastTickAbs === undefined) lx.lastTickAbs = null;
  if (lx.modelled == null) lx.modelled = true;
  return lx;
}
