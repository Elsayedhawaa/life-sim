/* Weak32-A — holiday clubs, spare-room letting and leisure homes:
 * the modelled country table and the pure state record.
 *
 * Audit (2026-12-23, base weak31 fa3c47de): "timeshare", "lodger"
 * and "allotment" appeared in ZERO files under src/. Short-term
 * letting existed only for a whole home you do NOT live in
 * (propertyLandlord holidayGuestsQuote, tenantMode 'short_term'),
 * and houseboat/caravan only as catalogue colour. What is built
 * here, extending rather than duplicating that:
 *  - a timeshare / holiday-club purchase with its real trap shape:
 *    cooling-off by era and country, maintenance rising every year,
 *    exchange fees, resale near worthless, exit routes including
 *    scam exit firms, surrender, and the burden passing to an heir;
 *  - short-term letting of the home you LIVE in (spare room, or the
 *    whole home while away): platform/agency fee by era, licence or
 *    registration era gates, night caps, neighbour complaints, tax,
 *    and mortgage / lease / landlord consent;
 *  - a lodger in the spare room: rent-a-room tax-free allowance
 *    where one is real (and plainly none where it is not), lodger
 *    rights against tenant rights, deposit, notice;
 *  - an allotment / community garden plot: waitlist, rent, produce
 *    value capped, cultivation rules and eviction;
 *  - a houseboat or caravan leisure home: mooring/pitch fees,
 *    licence, depreciation, winterisation, and the plain truth
 *    that a leisure mooring or pitch is not a main home.
 *
 * Every figure is MODELLED and labelled so wherever it is printed.
 * The outlines follow each country's real system (EU/UK 14-day
 * timeshare cooling-off from 2011, Dubai's 2020 timeshare law,
 * London's 90-night cap from 2015, Paris 120 nights, Amsterdam 30,
 * Japan's 2018 minpaku 180-night cap, Singapore's modelled ban on
 * stays under 3 months, the UK rent-a-room allowance, Dutch
 * houseboats, German Kleingarten, no allotment system in Egypt),
 * but prices, fees and rates are a simplified table for the 18
 * countries and the 1960-2025 era, not a statute. A country with
 * no system says so plainly instead of inventing one.
 *
 * ts: timeshare. market common|small|none; price/maint/exchange
 *   native 2026 money; cooling days from coolingFrom, coolingBefore
 *   before it (0 = no statutory cooling-off modelled);
 *   termYears 0 = in perpetuity; resalePct = share of the purchase
 *   price a resale fetches, before yearly decay.
 * stl: short-term let of your own home. licenceFrom 0 = no licence
 *   or registration modelled, 9999 = short stays not allowed
 *   modelled; nightCap 0 = no cap modelled, from capFrom;
 *   taxPct modelled tax/levy on gross.
 * lodger: allowance native 2026 tax-free rent-a-room allowance from
 *   allowanceFrom (allowanceBefore before it; 0 = no such scheme
 *   modelled, tax on all of it); noticeWeeks; depositWeeks;
 *   rights in plain words; roomRent native 2026 fallback.
 * allot: system allotment|community|none; rent/produceCap/seeds
 *   native 2026; waitMax modelled longest waitlist in years.
 * leisure: boat/caravan common|small|none; prices, mooring/pitch,
 *   licence and winterise native 2026; deprPct yearly value decay. */
export const HOME_LEISURE_COUNTRY = {
  egy: { ts: { market: 'small', price: 450000, maint: 18000, exchange: 6000, cooling: 0, coolingFrom: 0, coolingBefore: 0, termYears: 20, resalePct: 0.08 },
    stl: { licenceFrom: 0, licenceFee: 0, nightCap: 0, capFrom: 0, taxPct: 0.10 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 2, depositWeeks: 4, rights: 'no rent-a-room scheme and no special lodger status is modelled here', roomRent: 4000 },
    allot: { system: 'none', rent: 0, waitMax: 0, plotM2: 0, produceCap: 0, seeds: 0 },
    leisure: { boat: 'none', caravan: 'none', boatPrice: 0, caravanPrice: 0, mooring: 0, pitch: 0, licence: 0, winterise: 0, deprPct: 0.05 } },
  sau: { ts: { market: 'small', price: 60000, maint: 4500, exchange: 800, cooling: 3, coolingFrom: 2006, coolingBefore: 0, termYears: 20, resalePct: 0.08 },
    stl: { licenceFrom: 2020, licenceFee: 2000, nightCap: 0, capFrom: 0, taxPct: 0.05 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 2, depositWeeks: 4, rights: 'no rent-a-room scheme is modelled here', roomRent: 1500 },
    allot: { system: 'none', rent: 0, waitMax: 0, plotM2: 0, produceCap: 0, seeds: 0 },
    leisure: { boat: 'none', caravan: 'small', boatPrice: 0, caravanPrice: 90000, mooring: 0, pitch: 6000, licence: 500, winterise: 800, deprPct: 0.06 } },
  uae: { ts: { market: 'small', price: 70000, maint: 6000, exchange: 900, cooling: 10, coolingFrom: 2020, coolingBefore: 0, termYears: 20, resalePct: 0.08 },
    stl: { licenceFrom: 2013, licenceFee: 3000, nightCap: 0, capFrom: 0, taxPct: 0.05 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 2, depositWeeks: 4, rights: 'no rent-a-room scheme is modelled here, and sharing rules can bite', roomRent: 2500 },
    allot: { system: 'none', rent: 0, waitMax: 0, plotM2: 0, produceCap: 0, seeds: 0 },
    leisure: { boat: 'small', caravan: 'small', boatPrice: 400000, caravanPrice: 110000, mooring: 30000, pitch: 12000, licence: 2000, winterise: 1500, deprPct: 0.06 } },
  gbr: { ts: { market: 'common', price: 12000, maint: 850, exchange: 180, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.05 },
    stl: { licenceFrom: 2023, licenceFee: 300, nightCap: 90, capFrom: 2015, taxPct: 0.20 },
    lodger: { allowance: 7500, allowanceFrom: 2016, allowanceBefore: 4250, noticeWeeks: 4, depositWeeks: 4, rights: 'a lodger who shares your home is an excluded occupier, not a tenant: reasonable notice ends it, no court order needed (modelled)', roomRent: 650 },
    allot: { system: 'allotment', rent: 90, waitMax: 4, plotM2: 250, produceCap: 600, seeds: 80 },
    leisure: { boat: 'common', caravan: 'common', boatPrice: 65000, caravanPrice: 28000, mooring: 4500, pitch: 3800, licence: 900, winterise: 600, deprPct: 0.04 } },
  usa: { ts: { market: 'common', price: 22000, maint: 1200, exchange: 250, cooling: 5, coolingFrom: 1970, coolingBefore: 0, termYears: 0, resalePct: 0.07 },
    stl: { licenceFrom: 2018, licenceFee: 250, nightCap: 0, capFrom: 0, taxPct: 0.15 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 4, rights: 'no federal rent-a-room allowance is modelled here; a lodger can gain tenant-like rights in some states (modelled)', roomRent: 800 },
    allot: { system: 'community', rent: 120, waitMax: 2, plotM2: 100, produceCap: 700, seeds: 90 },
    leisure: { boat: 'common', caravan: 'common', boatPrice: 90000, caravanPrice: 35000, mooring: 6000, pitch: 4800, licence: 300, winterise: 800, deprPct: 0.05 } },
  deu: { ts: { market: 'small', price: 10000, maint: 700, exchange: 150, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 2018, licenceFee: 200, nightCap: 90, capFrom: 2018, taxPct: 0.20 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 12, depositWeeks: 8, rights: 'a lodger here is close to a tenant: long notice and strong protection (modelled)', roomRent: 500 },
    allot: { system: 'allotment', rent: 300, waitMax: 3, plotM2: 300, produceCap: 700, seeds: 90 },
    leisure: { boat: 'small', caravan: 'common', boatPrice: 70000, caravanPrice: 30000, mooring: 3600, pitch: 2400, licence: 200, winterise: 500, deprPct: 0.05 } },
  can: { ts: { market: 'small', price: 18000, maint: 1100, exchange: 220, cooling: 10, coolingFrom: 2005, coolingBefore: 0, termYears: 0, resalePct: 0.07 },
    stl: { licenceFrom: 2019, licenceFee: 200, nightCap: 0, capFrom: 0, taxPct: 0.20 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 4, rights: 'no rent-a-room allowance is modelled here; sharing a kitchen or bathroom usually keeps a lodger outside tenancy law (modelled)', roomRent: 900 },
    allot: { system: 'community', rent: 150, waitMax: 2, plotM2: 100, produceCap: 750, seeds: 100 },
    leisure: { boat: 'small', caravan: 'common', boatPrice: 110000, caravanPrice: 42000, mooring: 5500, pitch: 4200, licence: 250, winterise: 900, deprPct: 0.05 } },
  aus: { ts: { market: 'small', price: 20000, maint: 1100, exchange: 220, cooling: 7, coolingFrom: 2000, coolingBefore: 0, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 2021, licenceFee: 150, nightCap: 180, capFrom: 2021, taxPct: 0.20 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 2, depositWeeks: 4, rights: 'no rent-a-room allowance is modelled here; a lodger sharing your home has fewer rights than a tenant (modelled)', roomRent: 1000 },
    allot: { system: 'community', rent: 200, waitMax: 2, plotM2: 100, produceCap: 800, seeds: 100 },
    leisure: { boat: 'small', caravan: 'common', boatPrice: 120000, caravanPrice: 45000, mooring: 7000, pitch: 6000, licence: 300, winterise: 400, deprPct: 0.05 } },
  nld: { ts: { market: 'small', price: 9000, maint: 650, exchange: 150, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 2021, licenceFee: 150, nightCap: 30, capFrom: 2020, taxPct: 0.20 },
    lodger: { allowance: 6000, allowanceFrom: 2020, allowanceBefore: 0, noticeWeeks: 8, depositWeeks: 4, rights: 'a room-rental tax exemption is modelled, and a lodger gains protection after a trial period (modelled)', roomRent: 600 },
    allot: { system: 'allotment', rent: 350, waitMax: 4, plotM2: 250, produceCap: 700, seeds: 90 },
    leisure: { boat: 'common', caravan: 'common', boatPrice: 120000, caravanPrice: 26000, mooring: 6000, pitch: 3000, licence: 500, winterise: 700, deprPct: 0.03 } },
  fra: { ts: { market: 'small', price: 11000, maint: 750, exchange: 160, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 2017, licenceFee: 200, nightCap: 120, capFrom: 2019, taxPct: 0.20 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 4, rights: 'no rent-a-room allowance is modelled here', roomRent: 550 },
    allot: { system: 'allotment', rent: 150, waitMax: 3, plotM2: 200, produceCap: 650, seeds: 80 },
    leisure: { boat: 'common', caravan: 'common', boatPrice: 90000, caravanPrice: 24000, mooring: 5000, pitch: 3200, licence: 400, winterise: 600, deprPct: 0.04 } },
  jpn: { ts: { market: 'small', price: 1500000, maint: 120000, exchange: 20000, cooling: 8, coolingFrom: 1980, coolingBefore: 0, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 2018, licenceFee: 30000, nightCap: 180, capFrom: 2018, taxPct: 0.15 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 8, rights: 'no rent-a-room allowance is modelled here', roomRent: 60000 },
    allot: { system: 'community', rent: 30000, waitMax: 2, plotM2: 50, produceCap: 60000, seeds: 8000 },
    leisure: { boat: 'none', caravan: 'small', boatPrice: 0, caravanPrice: 4000000, mooring: 0, pitch: 480000, licence: 30000, winterise: 50000, deprPct: 0.06 } },
  ita: { ts: { market: 'small', price: 10000, maint: 700, exchange: 150, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 2024, licenceFee: 150, nightCap: 0, capFrom: 0, taxPct: 0.21 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 8, depositWeeks: 8, rights: 'no rent-a-room allowance is modelled here', roomRent: 450 },
    allot: { system: 'community', rent: 120, waitMax: 2, plotM2: 100, produceCap: 600, seeds: 70 },
    leisure: { boat: 'small', caravan: 'common', boatPrice: 70000, caravanPrice: 22000, mooring: 4200, pitch: 3600, licence: 250, winterise: 500, deprPct: 0.05 } },
  sgp: { ts: { market: 'small', price: 15000, maint: 900, exchange: 200, cooling: 5, coolingFrom: 2009, coolingBefore: 0, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 9999, licenceFee: 0, nightCap: 0, capFrom: 0, taxPct: 0 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 4, rights: 'no rent-a-room allowance is modelled here, and public-housing sharing rules can bite', roomRent: 900 },
    allot: { system: 'community', rent: 60, waitMax: 3, plotM2: 30, produceCap: 400, seeds: 60 },
    leisure: { boat: 'none', caravan: 'none', boatPrice: 0, caravanPrice: 0, mooring: 0, pitch: 0, licence: 0, winterise: 0, deprPct: 0.05 } },
  bra: { ts: { market: 'common', price: 40000, maint: 3600, exchange: 500, cooling: 7, coolingFrom: 1990, coolingBefore: 0, termYears: 0, resalePct: 0.10 },
    stl: { licenceFrom: 0, licenceFee: 0, nightCap: 0, capFrom: 0, taxPct: 0.15 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 4, rights: 'no rent-a-room allowance is modelled here', roomRent: 1200 },
    allot: { system: 'community', rent: 240, waitMax: 1, plotM2: 100, produceCap: 1800, seeds: 250 },
    leisure: { boat: 'small', caravan: 'small', boatPrice: 250000, caravanPrice: 90000, mooring: 18000, pitch: 9600, licence: 1000, winterise: 800, deprPct: 0.05 } },
  ind: { ts: { market: 'small', price: 600000, maint: 45000, exchange: 6000, cooling: 0, coolingFrom: 0, coolingBefore: 0, termYears: 25, resalePct: 0.08 },
    stl: { licenceFrom: 0, licenceFee: 0, nightCap: 0, capFrom: 0, taxPct: 0.15 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 4, depositWeeks: 8, rights: 'no rent-a-room allowance is modelled here; a paying guest is not a tenant (modelled)', roomRent: 12000 },
    allot: { system: 'none', rent: 0, waitMax: 0, plotM2: 0, produceCap: 0, seeds: 0 },
    leisure: { boat: 'none', caravan: 'none', boatPrice: 0, caravanPrice: 0, mooring: 0, pitch: 0, licence: 0, winterise: 0, deprPct: 0.05 } },
  che: { ts: { market: 'small', price: 14000, maint: 900, exchange: 200, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 0, licenceFee: 0, nightCap: 0, capFrom: 0, taxPct: 0.15 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 12, depositWeeks: 8, rights: 'no rent-a-room allowance is modelled here, and notice is long (modelled)', roomRent: 800 },
    allot: { system: 'allotment', rent: 600, waitMax: 3, plotM2: 250, produceCap: 900, seeds: 120 },
    leisure: { boat: 'small', caravan: 'small', boatPrice: 90000, caravanPrice: 32000, mooring: 6000, pitch: 4200, licence: 400, winterise: 700, deprPct: 0.04 } },
  swe: { ts: { market: 'small', price: 90000, maint: 7000, exchange: 1500, cooling: 14, coolingFrom: 2011, coolingBefore: 10, termYears: 30, resalePct: 0.06 },
    stl: { licenceFrom: 0, licenceFee: 0, nightCap: 0, capFrom: 0, taxPct: 0.20 },
    lodger: { allowance: 40000, allowanceFrom: 2013, allowanceBefore: 0, noticeWeeks: 12, depositWeeks: 4, rights: 'a standard deduction on room rent is modelled, and a lodger gains protection over time (modelled)', roomRent: 4500 },
    allot: { system: 'allotment', rent: 2500, waitMax: 4, plotM2: 300, produceCap: 6000, seeds: 800 },
    leisure: { boat: 'small', caravan: 'common', boatPrice: 700000, caravanPrice: 250000, mooring: 30000, pitch: 18000, licence: 2000, winterise: 5000, deprPct: 0.04 } },
  tur: { ts: { market: 'common', price: 600000, maint: 45000, exchange: 6000, cooling: 14, coolingFrom: 2015, coolingBefore: 7, termYears: 30, resalePct: 0.10 },
    stl: { licenceFrom: 2024, licenceFee: 20000, nightCap: 0, capFrom: 0, taxPct: 0.15 },
    lodger: { allowance: 0, allowanceFrom: 0, allowanceBefore: 0, noticeWeeks: 8, depositWeeks: 4, rights: 'no rent-a-room allowance is modelled here', roomRent: 15000 },
    allot: { system: 'community', rent: 3000, waitMax: 2, plotM2: 100, produceCap: 15000, seeds: 2000 },
    leisure: { boat: 'small', caravan: 'small', boatPrice: 3000000, caravanPrice: 900000, mooring: 240000, pitch: 120000, licence: 15000, winterise: 20000, deprPct: 0.05 } }
};
export function homeLeisureProfile(country) {
  return HOME_LEISURE_COUNTRY[country] || HOME_LEISURE_COUNTRY.usa;
}
/* Cooling-off days in force in a year (modelled era gate). */
export function coolingDaysFor(country, year) {
  const ts = homeLeisureProfile(country).ts;
  if (ts.coolingFrom && year >= ts.coolingFrom) return ts.cooling;
  return ts.coolingBefore || 0;
}
/* Rent-a-room allowance in force in a year, native 2026 money. */
export function lodgerAllowance2026(country, year) {
  const l = homeLeisureProfile(country).lodger;
  if (l.allowanceFrom && year >= l.allowanceFrom) return l.allowance;
  return l.allowanceBefore || 0;
}
/* Platform/agency share by era, the same steps holidayGuestsQuote
   already uses for a whole let home: a local agency before the
   platforms, then the platform years. */
export function platformPctFor(year) {
  return year < 2008 ? 0.20 : year < 2015 ? 0.15 : 0.12;
}

/* Stamp or repair the one record. Old-save safe: an absent record
   starts empty (nothing owned, nothing owed, so loading an old
   life moves no money); a plausible existing record keeps every
   holding exactly and only missing fields are filled. */
export function ensureHomeLeisureRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.homeLeisure || typeof S.homeLeisure !== 'object' || Array.isArray(S.homeLeisure)) {
    S.homeLeisure = { timeshares: [], shortLet: null, lodger: null,
      allotment: null, leisureHome: null, lastTickAbs: null, modelled: true };
    return S.homeLeisure;
  }
  const h = S.homeLeisure;
  if (!Array.isArray(h.timeshares)) h.timeshares = [];
  /* Weak35-E: a bare nested record (no id, price or name on it)
     rendered its missing fields as undefined on the home tab.
     A holding the record cannot name is no holding: it loads as
     none, the same as a string record above. */
  h.timeshares = h.timeshares.filter(t => t && typeof t === 'object'
    && t.id && Number.isFinite(Number(t.priceLocal))
    && Number.isFinite(Number(t.maintLocal)));
  for (const k of ['shortLet', 'lodger', 'allotment', 'leisureHome']) {
    if (h[k] != null && (typeof h[k] !== 'object' || Array.isArray(h[k]))) h[k] = null;
  }
  if (h.shortLet && !h.shortLet.homeName) h.shortLet = null;
  if (h.lodger && !h.lodger.name) h.lodger = null;
  if (h.allotment && !['waiting', 'offered', 'plot']
    .includes(h.allotment.status)) h.allotment = null;
  if (h.leisureHome && !['boat', 'caravan']
    .includes(h.leisureHome.kind)) h.leisureHome = null;
  if (h.lastTickAbs === undefined) h.lastTickAbs = null;
  if (h.modelled == null) h.modelled = true;
  return h;
}
