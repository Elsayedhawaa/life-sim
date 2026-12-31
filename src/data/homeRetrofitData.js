/* Weak33-C — home retrofit, planning permission, tenancy deposit
 * protection and landlord licensing: the modelled country table
 * and the pure state record.
 *
 * Audit (2026-12-23, base weak32 bf3f03d4): "heat pump" appeared
 * only as shop catalogue colour, "retrofit" in no src file,
 * "planning permission" only as real-estate catalogue notes,
 * "deposit protection" only as a landlord-law note and one
 * propertyDev line, and "landlord licen…" in zero files. What
 * already existed and is NOT duplicated here:
 *  - rooftop solar capped at the actual bill (weak16, economyEngine)
 *    and the solar upgrade itself (completeLifeSystems): the solar
 *    battery here is extra storage on top of those panels, and the
 *    combined saving is capped under the bill so the two never
 *    print money together;
 *  - service charges / leasehold / neighbour friction (weak30-D,
 *    propertyTenure): building charges stay there; a landlord
 *    licence and its safety certificates are the landlord's own
 *    cost and are never taken out of the service charge;
 *  - the landlord deposit itself and its keep / return / half
 *    settlement (propertyLandlord), and the player's own rental
 *    deposit refund (playerTenancy closePlayerLease): those stay
 *    the money owners. This slice adds the protection scheme
 *    around them — registering, late-protection penalty, and
 *    scheme adjudication of a pending settlement — and never
 *    charges or refunds the same deposit twice;
 *  - short-let / lodger (weak32-A): a short-let licence is not a
 *    landlord licence and the two are priced apart.
 *
 * Every figure is MODELLED and labelled so wherever it is printed.
 * The outlines follow each country's real system (UK deposit
 * protection from 2007 with a 1–3x late penalty, HMO and selective
 * licensing from 2006 with rent repayment orders, permitted
 * development, heat-pump grants; German KfW support and the Kaution
 * separate account; the Australian state bond authorities; the
 * Swiss blocked deposit account; France's permis de louer; no
 * deposit scheme and no landlord licence invented for Egypt), but
 * prices, fees and rates are a simplified table for the 18
 * countries and the 1960–2025 era, not a statute. A country with
 * no system says so plainly instead of inventing one.
 *
 * Costs are multiples of the country's own standard monthly rent
 * (monthlyBasket2026.rentStandard, era-priced), so one table prices
 * a heat pump in Cairo and in London without a flat dollar figure
 * pasted onto both.
 *
 * retro: grantFrom 0 = no household grant modelled; grantPct /
 *   grantLowPct = share of the gross cost the grant pays, capped
 *   in the system file; heatFrom = heat pumps mainstream from
 *   that year (available at a premium before it, not at all a
 *   generation before it); batteryFrom / glazingFrom = era gates.
 * plan: pd = a permitted-development / permit-free route exists
 *   modelled for a loft or conservatory; feeRent = full-application
 *   fee as a share of one month's standard rent; refusalPct /
 *   objectionPct / enforcementPct = modelled chances.
 * dep: schemeFrom 0 = no protection scheme modelled; scheme =
 *   plain name; protectDays = deadline modelled; penaltyMult =
 *   late-protection penalty as a multiple of the deposit (0 = no
 *   such penalty modelled), from penaltyFrom; adjudication = the
 *   scheme or tribunal decides a disputed deduction.
 * lic: from 0 = no landlord licensing modelled; kind in plain
 *   words; feeRent = licence fee as a multiple of one month's
 *   standard rent for the whole term; termYears; repaymentMonths
 *   = cap on a rent repayment order for letting unlicensed
 *   (0 = a fine instead, modelled). */
export const HOME_RETROFIT_COUNTRY = {
  egy: { retro: { grantFrom: 0, grantPct: 0, grantLowPct: 0, heatFrom: 2015, batteryFrom: 2020, glazingFrom: 1990 },
    plan: { pd: false, feeRent: 0.15, refusalPct: 25, objectionPct: 20, enforcementPct: 15 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  sau: { retro: { grantFrom: 2018, grantPct: 0.20, grantLowPct: 0.30, heatFrom: 2018, batteryFrom: 2021, glazingFrom: 2000 },
    plan: { pd: false, feeRent: 0.20, refusalPct: 20, objectionPct: 15, enforcementPct: 10 },
    dep: { schemeFrom: 2014, scheme: 'Ejar contract registration (modelled)', protectDays: 30, penaltyMult: 0, penaltyFrom: 0, adjudication: true },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  uae: { retro: { grantFrom: 2016, grantPct: 0.15, grantLowPct: 0.15, heatFrom: 2015, batteryFrom: 2019, glazingFrom: 2005 },
    plan: { pd: false, feeRent: 0.25, refusalPct: 15, objectionPct: 15, enforcementPct: 8 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: true },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  gbr: { retro: { grantFrom: 2013, grantPct: 0.25, grantLowPct: 0.60, heatFrom: 2022, batteryFrom: 2016, glazingFrom: 1978 },
    plan: { pd: true, feeRent: 0.18, refusalPct: 15, objectionPct: 35, enforcementPct: 10 },
    dep: { schemeFrom: 2007, scheme: 'a government-backed deposit scheme (modelled)', protectDays: 30, penaltyMult: 2, penaltyFrom: 2007, adjudication: true },
    lic: { from: 2006, kind: 'selective or HMO landlord licence (modelled)', feeRent: 0.70, termYears: 5, repaymentMonths: 12 } },
  usa: { retro: { grantFrom: 2006, grantPct: 0.30, grantLowPct: 0.50, heatFrom: 2000, batteryFrom: 2016, glazingFrom: 1980 },
    plan: { pd: false, feeRent: 0.20, refusalPct: 12, objectionPct: 25, enforcementPct: 12 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 1, penaltyFrom: 1970, adjudication: false },
    lic: { from: 1990, kind: 'rental registration (modelled, city rules vary)', feeRent: 0.15, termYears: 2, repaymentMonths: 0 } },
  deu: { retro: { grantFrom: 2001, grantPct: 0.30, grantLowPct: 0.45, heatFrom: 2021, batteryFrom: 2013, glazingFrom: 1978 },
    plan: { pd: false, feeRent: 0.30, refusalPct: 18, objectionPct: 30, enforcementPct: 8 },
    dep: { schemeFrom: 1983, scheme: 'a separate deposit account in the tenant’s name (modelled)', protectDays: 30, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  can: { retro: { grantFrom: 2007, grantPct: 0.25, grantLowPct: 0.50, heatFrom: 2018, batteryFrom: 2017, glazingFrom: 1980 },
    plan: { pd: false, feeRent: 0.25, refusalPct: 15, objectionPct: 30, enforcementPct: 10 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: true },
    lic: { from: 2017, kind: 'rental registration (modelled, city rules vary)', feeRent: 0.10, termYears: 1, repaymentMonths: 0 } },
  aus: { retro: { grantFrom: 2009, grantPct: 0.20, grantLowPct: 0.40, heatFrom: 2015, batteryFrom: 2015, glazingFrom: 1990 },
    plan: { pd: true, feeRent: 0.30, refusalPct: 15, objectionPct: 30, enforcementPct: 10 },
    dep: { schemeFrom: 1980, scheme: 'the state bond authority (modelled)', protectDays: 30, penaltyMult: 0, penaltyFrom: 0, adjudication: true },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  nld: { retro: { grantFrom: 2016, grantPct: 0.30, grantLowPct: 0.50, heatFrom: 2019, batteryFrom: 2020, glazingFrom: 1985 },
    plan: { pd: true, feeRent: 0.35, refusalPct: 15, objectionPct: 35, enforcementPct: 8 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 2023, kind: 'landlord permit (modelled, city rules vary)', feeRent: 0.30, termYears: 5, repaymentMonths: 0 } },
  fra: { retro: { grantFrom: 2005, grantPct: 0.30, grantLowPct: 0.60, heatFrom: 2018, batteryFrom: 2018, glazingFrom: 1980 },
    plan: { pd: true, feeRent: 0.10, refusalPct: 18, objectionPct: 30, enforcementPct: 12 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0.3, penaltyFrom: 1989, adjudication: false },
    lic: { from: 2017, kind: 'permis de louer letting permit (modelled, area rules vary)', feeRent: 0.15, termYears: 5, repaymentMonths: 0 } },
  jpn: { retro: { grantFrom: 2012, grantPct: 0.20, grantLowPct: 0.30, heatFrom: 2001, batteryFrom: 2012, glazingFrom: 2000 },
    plan: { pd: false, feeRent: 0.40, refusalPct: 10, objectionPct: 20, enforcementPct: 5 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  ita: { retro: { grantFrom: 2007, grantPct: 0.50, grantLowPct: 0.65, heatFrom: 2020, batteryFrom: 2020, glazingFrom: 1990 },
    plan: { pd: false, feeRent: 0.30, refusalPct: 25, objectionPct: 25, enforcementPct: 20 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  sgp: { retro: { grantFrom: 2015, grantPct: 0.10, grantLowPct: 0.20, heatFrom: 2020, batteryFrom: 2020, glazingFrom: 2000 },
    plan: { pd: false, feeRent: 0.50, refusalPct: 10, objectionPct: 15, enforcementPct: 5 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  bra: { retro: { grantFrom: 2012, grantPct: 0.15, grantLowPct: 0.30, heatFrom: 2020, batteryFrom: 2019, glazingFrom: 2005 },
    plan: { pd: false, feeRent: 0.25, refusalPct: 25, objectionPct: 20, enforcementPct: 25 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  ind: { retro: { grantFrom: 2015, grantPct: 0.20, grantLowPct: 0.40, heatFrom: 2022, batteryFrom: 2018, glazingFrom: 2010 },
    plan: { pd: false, feeRent: 0.20, refusalPct: 30, objectionPct: 25, enforcementPct: 30 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 2021, kind: 'tenancy registration (modelled)', feeRent: 0.05, termYears: 5, repaymentMonths: 0 } },
  che: { retro: { grantFrom: 2010, grantPct: 0.25, grantLowPct: 0.40, heatFrom: 2015, batteryFrom: 2016, glazingFrom: 1985 },
    plan: { pd: false, feeRent: 0.40, refusalPct: 15, objectionPct: 40, enforcementPct: 5 },
    dep: { schemeFrom: 1990, scheme: 'a blocked bank account in the tenant’s name (modelled)', protectDays: 30, penaltyMult: 0, penaltyFrom: 0, adjudication: true },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  swe: { retro: { grantFrom: 2006, grantPct: 0.30, grantLowPct: 0.40, heatFrom: 2000, batteryFrom: 2016, glazingFrom: 1980 },
    plan: { pd: true, feeRent: 0.30, refusalPct: 12, objectionPct: 30, enforcementPct: 8 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } },
  tur: { retro: { grantFrom: 2012, grantPct: 0.15, grantLowPct: 0.30, heatFrom: 2021, batteryFrom: 2021, glazingFrom: 2000 },
    plan: { pd: false, feeRent: 0.25, refusalPct: 25, objectionPct: 20, enforcementPct: 30 },
    dep: { schemeFrom: 0, scheme: '', protectDays: 0, penaltyMult: 0, penaltyFrom: 0, adjudication: false },
    lic: { from: 0, kind: '', feeRent: 0, termYears: 0, repaymentMonths: 0 } }
};
export function homeRetrofitProfile(country) {
  return HOME_RETROFIT_COUNTRY[country] || HOME_RETROFIT_COUNTRY.usa;
}
/* The four retrofit measures. costRent: gross cost as a multiple
   of one month's standard rent. savePct: share of the recorded
   monthly energy bill saved, before the combined cap. epcPoints:
   energy-rating points gained. upliftPct: resale value added as
   a share of the gross cost — always well under the cost, so
   fitting and flipping cannot farm money. */
export const RETROFIT_MEASURES = {
  insulation: { label: 'Insulation', costRent: 3, savePct: 0.18, epcPoints: 12, upliftPct: 0.50 },
  glazing: { label: 'Double glazing', costRent: 6, savePct: 0.12, epcPoints: 8, upliftPct: 0.45 },
  heatpump: { label: 'Heat pump', costRent: 9, savePct: 0.25, epcPoints: 15, upliftPct: 0.40 },
  battery: { label: 'Solar battery storage', costRent: 5, savePct: 0.08, epcPoints: 4, upliftPct: 0.35 }
};
/* Planning kinds. areaM2 added, buildMonths, costRentPerM2 as a
   share of one month's standard rent per square metre, and
   upliftPct of the build cost added to the value — again under
   the cost, so extending to flip is not a farm. */
export const PLANNING_KINDS = {
  extension: { label: 'Extension', areaM2: 20, buildMonths: 4, costRentPerM2: 1.30, upliftPct: 0.55 },
  loft: { label: 'Loft conversion', areaM2: 25, buildMonths: 3, costRentPerM2: 0.90, upliftPct: 0.60 },
  conservatory: { label: 'Conservatory', areaM2: 12, buildMonths: 2, costRentPerM2: 0.65, upliftPct: 0.35 }
};

/* Stamp or repair the one record. Old-save safe: an absent record
   starts empty (nothing fitted, nothing owed, so loading an old
   life moves no money); a plausible existing record keeps every
   holding exactly and only missing fields are filled. */
export function ensureHomeRetrofitRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.homeRetrofit || typeof S.homeRetrofit !== 'object' || Array.isArray(S.homeRetrofit)) {
    S.homeRetrofit = { retrofits: [], projects: [], licences: {},
      penaltyDueLocal: 0, lastTickAbs: null, modelled: true };
    return S.homeRetrofit;
  }
  const h = S.homeRetrofit;
  if (!Array.isArray(h.retrofits)) h.retrofits = [];
  h.retrofits = h.retrofits.filter(r => r && typeof r === 'object');
  if (!Array.isArray(h.projects)) h.projects = [];
  h.projects = h.projects.filter(p => p && typeof p === 'object');
  if (!h.licences || typeof h.licences !== 'object' || Array.isArray(h.licences)) h.licences = {};
  if (!Number.isFinite(Number(h.penaltyDueLocal))) h.penaltyDueLocal = 0;
  if (h.lastTickAbs === undefined) h.lastTickAbs = null;
  if (h.modelled == null) h.modelled = true;
  return h;
}
