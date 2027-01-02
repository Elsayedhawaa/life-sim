/* ============================================================================
   World Life 2.0 — Being a Landlord, Played (v2.15 Worker 1)
   Property used to be a ledger line with furnishing. Now a rented-out
   home has a NAMED TENANT — a real person record with a job from the
   game's employer pool and a reliability figure — who pays the rent
   (or doesn't), a deposit that is held and settled against real
   damage, a lease that ends and must be renewed, a condition that
   falls when nobody maintains the place, and a market that rises and
   falls with the era.

   STATE (all on prop.landlord, so old saves migrate by normalising):
     tenant: null | { personId, name, jobTitle, employer,
       monthlyIncomeLocal, reliability 0-100, relationship 0-100,
       monthsHere, lateMonths, arrearsLocal, jobLost, graceMonthsLeft,
       eviction: null | { monthsLeft, costLocal, court } }
     deposit: { months, amountLocal, held, returnedLocal, keptLocal }
     depositSettlement: null | { items, totalLocal, remainderLocal,
       depositLocal, tenantName, status }
     lease: { termMonths, monthsLeft, count, renewalOffered }
     damage: [{ id, key, label, costLocal, condHit, tenantCaused,
       status: 'open'|'fixed'|'cheap-fixed'|'ignored', year, month }]
     voidMonths, monthsSinceMaintenance
     pendingMoves: [{ amount, label, bucket }] — money the monthly
       tick discovered (a deposit arriving, a deposit returned after
       an eviction) that the settlement posts through its own
       addIncome / housing bucket, so the month still reconciles.
   MARKET (S.propertyMarket[countryId]): { state, rentIndex,
     priceIndex, history: [{ year, month, state, rentIndex,
     priceIndex }] }. Driven by the era cycle; Worker 4's world
   events can push it further through applyWorldEventMarketShock,
   which reads S.worldEvents.marketShock when present.

   MONEY RULES (one rule, no silent money):
   - Rent is posted by the settlement (economyEngine §8) from what
     landlordRentForMonth returns — the label names the tenant.
   - The tick NEVER moves cash itself. It records pendingMoves and
     the settlement posts them. Player actions (eviction filing,
     repairs, deposit choices) move cash at once, with their own
     ledger lines, because they happen outside the settlement.
   - Every price comes from the game's own costs: repair prices are
     a share of the property's value (the same value-based pricing
     the renovation uses), court fees are a multiple of the rent,
     empty-property bills are the country's own basket utilities.
   ========================================================================== */

import { residentialGrossYield } from '../data/residentialYields.js';
import { hazardMonths, climateTrend } from '../data/seasonCalendar.js';
import { rand, randInt, clamp } from '../core/rng.js';
import { nextId, createPerson, recordJournal, walletMove, moveBalance, queueScene, ensureExtendedState, computeNetWorthLocal, noteRepair, MONTH_NAMES, propertyDebtPrincipalLocal } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney, missingCountry } from '../data/countries.js';
import { eraLocalCost, eraSalary, convertCurrency, housePriceFactor, eraBuildCostPerM2, eraUsdCost } from '../data/economy.js';
import { EMPLOYERS } from '../data/institutions.js';
import { employerFoundedYear } from '../data/employerFounded.js';
import { pickFirstName, pickFamilyName, pickFullName } from '../data/names.js';
import { TITLE_TO_BOARD, boardWageFor, boardWageForRung } from './personIncome.js';
/* v676ci - a tenant who works at one of his shops: the job ends when the tenancy does. */
import { releaseTenantShopJob } from './tenantShopHiring.js';
import { specType, specHouseholds, SHOP_TRADES, districtStanding, PERMIT_MODEL, flatRoomCounts, specUnitRoomCounts, maxBedroomsForArea } from './landSpec.js';
import { setPropertyValueLocal } from './propertyValue.js';
import { closePlayerLease } from './playerTenancy.js';
import { propertyGainQuote, settleCapitalGain } from './taxDepth.js'; /* Weak29-A */
import { islamicOpen, islamicLockWords, takafulContributionFor, takafulHomeWords } from './islamicFinance.js'; /* Weak31-A */
import {
  evictionLawFor, leaseNoticeMonthsFor, rentRaiseCapPct, DAMAGE_TYPES, MARKET_STATES, MARKET_CYCLE_LENGTH, TENANT_JOB_TITLES
} from '../data/propertyLandlordData.js';
import { defectChipPct, defectInsuranceLoad, equityRepayLocal, rtbClawbackLocal, discountResaleFactor } from '../data/propertyChainData.js'; /* Weak36-D */

/* ------------------------------------------------------------------ *
   Normalisation — old saves and Worker 1's businesses work without
   a migration step.
   ------------------------------------------------------------------ */
/* v646 - the month-on-month move in a let property's rent that earns a journal line. DESIGN ESTIMATE: 10% is a move a landlord notices
   on a statement; below it the market and condition drift is monthly noise. */
export const LET_RENT_NOTE_PCT = 10;
/* The tenant is a person: their name on the tenancy follows the person
   record, so a surname change (marriage and the like) shows everywhere
   instead of the name they signed with. */
export function syncTenantName(S, prop) {
  const t = prop?.landlord?.tenant;
  if (!t?.personId) return t?.name || null;
  const person = S.people?.[t.personId];
  if (person?.fullName && person.fullName !== t.name) {
    t.previousName = t.name;
    t.name = person.fullName;
  }
  return t.name;
}
/* Selling a tenanted home: the tenant is told, in writing on the record,
   that the contract transfers to the new owner on the same rent, lease
   and deposit. Returns the notice line, or '' when there is no tenant. */
export function notifyTenantOfSale(S, prop, buyerName = null) {
  const L = prop?.landlord;
  const t = L?.tenant;
  if (!t) return '';
  syncTenantName(S, prop);
  const monthsLeft = Math.max(0, Math.round(Number(L.lease?.monthsLeft) || 0));
  const rentLocal = Math.round(Number(L.lease?.signedRentLocal) || 0);
  const depositLocal = L.deposit?.held ? Math.round(Number(L.deposit.amountLocal) || 0) : 0;
  t.saleNoticeAt = { year: S.year, month: S.month };
  t.saleNoticeBuyer = buyerName || null;
  const line = `${t.name} was notified of the sale of ${prop.unitLabel || prop.name}: the rental contract transfers to ${buyerName || 'the new owner'} unchanged${monthsLeft ? `, with ${monthsLeft} month${monthsLeft === 1 ? '' : 's'} left on the lease` : ''}${rentLocal > 0 ? ` at ${formatMoney(rentLocal, S.country)} a month` : ''}${depositLocal > 0 ? `, and the ${formatMoney(depositLocal, S.country)} deposit held is handed to the new owner, not kept` : ''}.`;
  recordJournal(S, line, 'housing');
  return line;
}
export function normalizeLandlordState(S, prop) {
  if (!prop || typeof prop !== 'object') return null;
  if (!prop.landlord || typeof prop.landlord !== 'object') prop.landlord = {};
  const L = prop.landlord;
  if (!('tenant' in L)) L.tenant = null;
  if (!L.deposit || typeof L.deposit !== 'object') {
    L.deposit = { months: 0, amountLocal: 0, held: false, returnedLocal: 0, keptLocal: 0 };
  }
  if (!L.lease || typeof L.lease !== 'object') {
    L.lease = { termMonths: 12, monthsLeft: 12, count: 0, renewalOffered: false };
  }
  /* Weak14-E: a bare lease/tenant/deposit record read "undefined
     months left" and "Here undefined months" on the landlord
     card. Restore the numeric fields here, the one normaliser. */
  if (!Number.isFinite(Number(L.lease.termMonths))) L.lease.termMonths = 12;
  if (!Number.isFinite(Number(L.lease.monthsLeft))) L.lease.monthsLeft = L.lease.termMonths;
  if (!Number.isFinite(Number(L.deposit.amountLocal))) L.deposit.amountLocal = 0;
  if (!Number.isFinite(Number(L.deposit.months))) L.deposit.months = 0;
  if (L.tenant && typeof L.tenant === 'object') {
    if (!L.tenant.name) L.tenant.name = 'Tenant';
    if (!Number.isFinite(Number(L.tenant.monthsHere))) L.tenant.monthsHere = 0;
    if (!Number.isFinite(Number(L.tenant.lateMonths))) L.tenant.lateMonths = 0;
    if (!Number.isFinite(Number(L.tenant.arrearsLocal))) L.tenant.arrearsLocal = 0;
  }
  if (!Array.isArray(L.damage)) L.damage = [];
  if (!Array.isArray(L.pendingMoves)) L.pendingMoves = [];
  if (typeof L.voidMonths !== 'number') L.voidMonths = 0;
  if (typeof L.monthsSinceMaintenance !== 'number') L.monthsSinceMaintenance = 0;
  if (typeof L.baseValueLocal !== 'number') L.baseValueLocal = Number(prop.valueInPlayerMoney) || 0;
  if (!('depositSettlement' in L)) L.depositSettlement = null;
  if (typeof prop.conditionPct !== 'number') prop.conditionPct = 100;
  normalizePropertyInsurance(S, prop);
  syncTenantName(S, prop);
  return L;
}

/* ------------------------------------------------------------------ *
   Batch13 — building insurance and property tax, charged monthly.
   One record per owned home or unit (prop.insurance), so a building
   pays flat by flat and shop by shop, never once for the building
   and again for its units. The owner pays whether they live there,
   a tenant lives there, or it stands empty; a sold or pulled-down
   home leaves S.housing.properties, so the charge stops with it.
   Rural cabins keep their own tax/insurance block in the settlement
   and are skipped here, so nothing is charged twice.
   Rates are MODELLED ESTIMATES, labelled as estimates on screen:
   yearly property tax as a share of value by country (the Gulf
   states levy no yearly property tax; Egypt's is small), and an
   insurance premium as a share of value by cover level, country
   risk, condition and whether a tenant lives there.
   ------------------------------------------------------------------ */
export const PROPERTY_TAX_RATE = { /* share of value per year, estimate.
  Weak9-D: Japan was 0.010 of market value, which double-counted the
  base: the real fixed-asset (1.4%) and city-planning (0.3%) taxes fall
  on the assessed value, roughly 70% of market for the building with
  the residential-land reduction on top, an effective ~0.6% of market
  value for a modest apartment. At 1.0% the tax alone ate 45% of a
  Tokyo tenant's rent and the net yield sat at 0.002. */
  egy: 0.001, sau: 0, uae: 0, gbr: 0.005, usa: 0.011, deu: 0.0035,
  can: 0.009, aus: 0.005, nld: 0.0015, fra: 0.006, jpn: 0.006,
  ita: 0.004, sgp: 0.003, bra: 0.007, ind: 0.003, che: 0.0015,
  swe: 0.003, tur: 0.002
};
export const HOME_COVER = {
  none: { label: 'No insurance', rate: 0, paysShare: 0 },
  basic: { label: 'Basic cover', rate: 0.0012, paysShare: 0.7 },
  full: { label: 'Full cover', rate: 0.0025, paysShare: 0.9 }
};
const HOME_RISK = { /* premium multiplier by country, estimate */
  usa: 1.6, jpn: 1.5, tur: 1.4, bra: 1.2, ind: 1.2, aus: 1.15,
  egy: 0.9, sau: 0.8, uae: 0.8
};
function eraChargeFactor(year) {
  const y = Number(year) || 2026;
  return y < 1980 ? 0.7 : y < 2000 ? 0.85 : 1;
}
export function normalizePropertyInsurance(S, prop) {
  if (!prop || typeof prop !== 'object') return null;
  if (!prop.insurance || typeof prop.insurance !== 'object') {
    /* Old saves: the old flat home policy (S.insurance.home) becomes
       basic cover on each owned home, so cover the player was paying
       for does not vanish; the flat charge then stops (settlement). */
    const legacy = !!(S && S.insurance && S.insurance.home);
    prop.insurance = {
      cover: legacy ? 'basic' : 'none',
      sinceYear: Number(S?.year) || null, sinceMonth: Number(S?.month) || null,
      claims: [], premiumsPaidLocal: 0, paidThroughIdx: 0,
      lastChargedIdx: 0, lapsed: false, migratedFromFlat: legacy
    };
  }
  const ins = prop.insurance;
  if (!HOME_COVER[ins.cover]) ins.cover = 'none';
  if (!Array.isArray(ins.claims)) ins.claims = [];
  return ins;
}
/* Value in the home's own money: the native figure when the record
   holds one, else the player's-money value converted back. */
function homeValueNative(S, prop) {
  const cid = prop.country || S.country;
  if (Number(prop.nativeValue) > 0) return Math.round(Number(prop.nativeValue));
  return Math.round(convertCurrency(Number(prop.valueInPlayerMoney) || 0, S.country, cid, S.year));
}
/* This month's tax and premium for one owned home/unit, in the
   player's money. Pure read apart from normalising the record. */
export function isShopOrOffice(prop) {
  return !!prop && (prop.kind === 'shop' || prop.kind === 'office'
    || prop.shape === 'shop' || prop.shape === 'office'
    || prop.spec?.typeId === 'office_building');
}
/* Weak22-C: the notice THIS lease carries — commercial months for a
   shop or office, residential months for a home, from the one owner
   in propertyLandlordData.js. Every quote (button, scene, refusal)
   and every charge (notice countdown, court months) reads it here. */
export function leaseNoticeMonths(S, prop) {
  return leaseNoticeMonthsFor(prop?.country || S.country, S.year, isShopOrOffice(prop));
}
export function propertyChargesForMonth(S, prop) {
  const ins = normalizePropertyInsurance(S, prop);
  const cid = prop.country || S.country;
  const valueNative = homeValueNative(S, prop);
  const era = eraChargeFactor(S.year);
  const taxRate = PROPERTY_TAX_RATE[cid] ?? 0.004;
  const taxLocal = Math.round(convertCurrency(valueNative * taxRate * era / 12, cid, S.country, S.year));
  const cover = HOME_COVER[ins.cover];
  let premiumLocal = 0;
  /* Home cover never pays on a shop or office, so it is never charged there. */
  if (cover.rate > 0 && !isShopOrOffice(prop)) {
    const cond = Number(prop.conditionPct ?? 100);
    const condRisk = cond < 40 ? 1.6 : cond < 60 ? 1.3 : 1;
    const tenantRisk = (prop.rentedOut && !prop.ownerOccupied) ? 1.15 : 1;
    /* Weak15-B: a home could claim every year and its premium never
       moved — car cover loads x1.25 for three years after a claim,
       home cover loaded nothing, so claiming was free money against
       a premium priced as if it never happened. Same modelled
       loading here: one claim in the last 36 months, x1.25, read
       off the claim record the repair already writes. Quote and
       settlement both read this function, so they stay one figure. */
    const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
    const claimRisk = (ins.claims || []).some(c => nowIdx - ((Number(c.year) || 0) * 12 + (Number(c.month) || 0)) <= 36 && (Number(c.paidLocal) || 0) > 0) ? 1.25 : 1;
    /* Weak36-D: a disclosed defect (subsidence, flood risk,
       unsafe cladding, listed, conservation, unadopted road)
       loads the premium while it stands; fixing it removes
       the loading. No defect record, no loading. */
    const defectRisk = 1 + defectInsuranceLoad(prop);
    const annual = valueNative * cover.rate * (HOME_RISK[cid] ?? 1) * condRisk * tenantRisk * claimRisk * defectRisk * era;
    premiumLocal = Math.round(convertCurrency(annual / 12, cid, S.country, S.year));
    /* Batch31: in 1975 money basic and full both rounded to
       1 EGP/mo — more cover for the same price is no choice.
       Cover always costs something, and full always costs more
       than basic, by at least one whole unit a month. */
    premiumLocal = Math.max(ins.cover === 'full' ? 2 : 1, premiumLocal);
    /* Weak31-A: home takaful is this same full cover through a pool;
       the charge is the contribution (premium plus the modelled
       wakala loading), one line, never premium and contribution. */
    if (ins.takaful) premiumLocal = takafulContributionFor(premiumLocal);
  }
  return { taxLocal, premiumLocal, cover: ins.cover, taxRate, takaful: !!ins.takaful };
}
/* Weak31-A: the conventional premium for a named cover level on this
   home, read without changing the cover held — the base the takaful
   contribution is quoted from, even when no cover stands yet. */
export function propertyCoverPremiumLocal(S, prop, cover) {
  const ins = normalizePropertyInsurance(S, prop);
  const heldCover = ins.cover, heldTakaful = ins.takaful;
  ins.cover = cover; ins.takaful = false;
  const premium = propertyChargesForMonth(S, prop).premiumLocal;
  ins.cover = heldCover; ins.takaful = heldTakaful;
  return premium;
}
export function setPropertyInsurance(S, propId, cover) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  /* Batch38 playtest: cover on the building record was sold with a
     monthly price, but the month charges per flat and a claim reads
     the flat's cover — the building policy was never charged and
     never paid. Cover is chosen per flat, as the card already says. */
  if (Array.isArray(prop.units) && prop.units.length) {
    /* Batch52 playtest: a terrace row and an office block were told
       cover is chosen per flat. The units name what cover is chosen
       per; a building of only shops/offices has no home cover. */
    const homes = prop.units.filter(u => u.kind !== 'shop' && u.kind !== 'office');
    if (!homes.length)
      return { ok: false, msg: `Home insurance does not cover ${prop.units.some(u => u.kind === 'office') ? 'an office' : 'a shop'}. No cover was sold and no premium is charged.` };
    const noun = homeNoun(homes[0]);
    return { ok: false, msg: `Cover on ${prop.name} is chosen per ${noun}. Open a ${noun}'s tax and insurance row and choose its cover there. Nothing was sold and no premium is charged.` };
  }
  if (prop.ruralCabin) return { ok: false, msg: 'The cabin already carries its own tax and insurance each month.' };
  if (isShopOrOffice(prop) && cover !== 'none') return { ok: false, msg: `Home insurance does not cover ${prop.kind === 'office' || prop.shape === 'office' || prop.spec?.typeId === 'office_building' ? 'an office' : 'a shop'}. ${prop.kind === 'office' || prop.shape === 'office' || prop.spec?.typeId === 'office_building' ? 'An office' : 'A shop'} needs its own cover. No cover was sold and no premium is charged.` };
  if (!HOME_COVER[cover]) return { ok: false, msg: 'Unknown cover level.' };
  /* Batch54 playtest: new cover was sold on a flat already sold to a
     buyer, premium and all, for the month until it closes. The deal
     is agreed; cancelling cover stays open, buying more does not.
     Batch55 playtest: the same cover was still sold on a flat in a
     building already sold whole, and lowering full cover to basic
     was refused as if it were buying more. More cover than held is
     refused, on the flat or its building; less stays open. */
  const coverRank = { none: 0, basic: 1, full: 2 };
  if (coverRank[cover] > (coverRank[prop.insurance?.cover] ?? 0)) {
    const soldRec = agreedSaleOf(S, prop);
    if (soldRec) return acceptedSaleRefusal(S, soldRec, soldRec.salePending);
    /* Batch57 playtest: new cover was also sold on a flat being made
       into a penthouse, premium and all, for a flat that stops
       existing when the top floor joins. Less cover stays open. */
    const converting = convertingPlaceRefusal(S, prop);
    if (converting) return converting;
  }
  const ins = normalizePropertyInsurance(S, prop);
  if (ins.cover === cover) return { ok: false, msg: `${prop.name} already has ${HOME_COVER[cover].label.toLowerCase()}.` };
  /* Weak12-B: cover taken out (or raised) and lowered or cancelled
     inside one month was free — insure, claim, cancel before the
     settlement billed a premium. Lowering cover in the month it
     started charges that month's premium for the cover held, less
     anything the settlement already took for it; cover held into
     a settlement is billed there as before, never twice. */
  let heldPremiumNote = '';
  const monthIdx = S.year * 12 + S.month;
  const sinceIdx = (Number(ins.sinceYear) || 0) * 12 + (Number(ins.sinceMonth) || 0);
  if (coverRank[cover] < coverRank[ins.cover] && sinceIdx === monthIdx && !ins.lapsed) {
    const heldPremium = propertyChargesForMonth(S, prop).premiumLocal;
    const alreadyPaid = Number(ins.lastPremiumIdx) === monthIdx
      ? Number(ins.lastPremiumPaidLocal) || 0 : 0;
    const due = Math.max(0, heldPremium - alreadyPaid);
    if (due > 0) {
      walletMove(S, -due, `Insurance premium for the month cover was held: ${prop.name}`, 'housing');
      ins.premiumsPaidLocal = (Number(ins.premiumsPaidLocal) || 0) + due;
      ins.paidThroughIdx = monthIdx;
      ins.lastPremiumIdx = monthIdx;
      ins.lastPremiumPaidLocal = alreadyPaid + due;
      heldPremiumNote = ` The premium for the month ${HOME_COVER[ins.cover].label.toLowerCase()} was held, ${formatMoney(due, S.country)}, is charged now.`;
    }
  }
  /* Weak31-A: choosing conventional cover by hand ends home takaful
     on this home; the two never bill together. */
  if (ins.takaful && cover !== 'full') ins.takaful = false;
  ins.cover = cover;
  ins.sinceYear = S.year; ins.sinceMonth = S.month; ins.lapsed = false;
  ins.migratedFromFlat = false;
  const q = propertyChargesForMonth(S, prop);
  /* Batch39 playtest: two same flats, full cover 54 and 62 GBP —
     the rented one costs more and nothing said why. */
  const recentClaim = (ins.claims || []).some(c => (S.year * 12 + S.month) - ((Number(c.year) || 0) * 12 + (Number(c.month) || 0)) <= 36 && (Number(c.paidLocal) || 0) > 0);
  const riskNote = cover !== 'none' && recentClaim
    ? ' A claim in the last three years loads the premium.'
    : cover !== 'none' && prop.rentedOut && !prop.ownerOccupied
    ? ' A tenant lives there, so the premium is higher.'
    : cover !== 'none' && Number(prop.conditionPct ?? 100) < 60
      ? ' The home is in poor shape, so the premium is higher.' : '';
  /* Batch41 playtest: cancelling or lowering cover after damage said
     the bill was now yours alone, but the claim is settled by the
     cover held when the damage happened (batch37) and still paid.
     The words name the open damage that keeps its old cover. */
  const openCovered = (prop.landlord?.damage || []).filter(d =>
    d && d.status === 'open' && HOME_COVER[d.coverAtDamage]?.paysShare && !d.tenantCaused);
  const openNote = openCovered.length
    ? ` Damage already open there keeps the cover it happened under: ${openCovered.map(d => insuranceClaimWords(S, prop, d)).filter(Boolean).join(' ')}`
    : '';
  const msg = cover === 'none'
    ? `Insurance cancelled on ${prop.name}. New damage there is now your bill alone.${heldPremiumNote}${openNote}`
    : `${HOME_COVER[cover].label} on ${prop.name}: ${formatMoney(q.premiumLocal, S.country)} a month. It pays ${Math.round(HOME_COVER[cover].paysShare * 100)}% of a proper repair when something breaks (not damage your tenant caused).${riskNote}${heldPremiumNote}${openNote}`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}
/* Weak31-A: home takaful on/off for one home. On means full cover
   through the pool on this home's existing cover record: claim share
   and excess are full cover's, the monthly charge becomes the
   contribution, and a claim-free year can return surplus in
   December (islamicFinance tick). Off keeps conventional full cover
   until changed; cancelling inside the month it started charges
   that month, the weak12-B rule. */
export function setPropertyTakaful(S, propId, on) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  if (Array.isArray(prop.units) && prop.units.length)
    return { ok: false, msg: `Home takaful on ${prop.name} is chosen per flat. Open a flat's row and choose it there. Nothing was sold and no contribution is charged.` };
  const ins = normalizePropertyInsurance(S, prop);
  if (!on) {
    if (!ins.takaful) return { ok: false, msg: `${prop.name} holds no home takaful to cancel.` };
    const monthIdx = S.year * 12 + S.month;
    let note = '';
    if (Number(ins.takafulSinceIdx) === monthIdx && Number(ins.lastPremiumIdx || 0) < monthIdx) {
      const due = propertyChargesForMonth(S, prop).premiumLocal;
      if (due > 0) {
        walletMove(S, -due, `Home takaful contribution for the month cover was held: ${prop.name}`, 'housing');
        ins.premiumsPaidLocal = (Number(ins.premiumsPaidLocal) || 0) + due;
        ins.paidThroughIdx = monthIdx;
        ins.lastPremiumIdx = monthIdx;
        ins.lastPremiumPaidLocal = due;
        note = ` The contribution for the month cover was held, ${formatMoney(due, S.country)}, is charged now.`;
      }
    }
    ins.takaful = false;
    recordJournal(S, `Cancelled home takaful on ${prop.name} (modelled). Conventional full cover stays on until you change it.${note}`, 'housing');
    return { ok: true, msg: `Home takaful on ${prop.name}: off.${note}` };
  }
  if (!islamicOpen(S)) return { ok: false, msg: islamicLockWords(S) };
  if (S.player.age < 18) return { ok: false, msg: 'Adults 18+ only.' };
  if (ins.takaful) return { ok: false, msg: `${prop.name} already has home takaful (modelled).` };
  const raised = ins.cover !== 'full';
  const set = setPropertyInsurance(S, propId, 'full');
  if (!set.ok && raised) return set;
  const ins2 = normalizePropertyInsurance(S, prop);
  ins2.takaful = true;
  ins2.takafulSinceIdx = S.year * 12 + S.month;
  ins2.contributionsThisYear = 0;
  ins2.contributionsYear = S.year;
  const base = propertyCoverPremiumLocal(S, prop, 'full');
  const msg = takafulHomeWords(S, base);
  recordJournal(S, `Joined home takaful on ${prop.name} (modelled): full cover through the pool for ${formatMoney(propertyChargesForMonth(S, prop).premiumLocal, S.country)} a month.`, 'housing');
  return { ok: true, msg };
}
/* What the insurer pays toward a proper fix of this damage, in the
   player's money. Tenant-caused damage comes out of the deposit,
   never the policy, so the same bill is never paid twice. Cover
   must have been paid for in the month the damage happened. */
/* Batch21: one breakdown behind every claim figure the player sees,
   so the Real Estate card, Finance, the journal, the scene and the
   ledger can never name different amounts. The excess is the first
   part of the bill the player always pays; the cover then pays its
   share (basic 70%, full 90%) of what is left. */
export function insuranceClaimBreakdown(S, prop, dmg) {
  const ins = normalizePropertyInsurance(S, prop);
  /* Batch37 playtest: the claim is settled by the cover held when the
     damage happened, stamped on the damage record. Buying, upgrading
     or cancelling cover afterwards — even in the same month — cannot
     rewrite it. Old saves carry no stamp, so they keep the month
     check below. */
  const coverKey = HOME_COVER[dmg?.coverAtDamage] ? dmg.coverAtDamage : ins.cover;
  const cover = HOME_COVER[coverKey];
  const costLocal = Math.max(0, Number(dmg?.costLocal) || 0);
  const none = { claimLocal: 0, excessLocal: 0, sharePct: 0,
    yourShareLocal: costLocal, cover: coverKey, coverLabel: cover.label, reason: 'none' };
  if (!cover.paysShare || !dmg || dmg.tenantCaused) return none;
  const dmgIdx = (Number(dmg.year) || 0) * 12 + (Number(dmg.month) || 0);
  if (!HOME_COVER[dmg.coverAtDamage]) {
    const sinceIdx = (Number(ins.sinceYear) || 0) * 12 + (Number(ins.sinceMonth) || 0);
    if (dmgIdx > 0 && sinceIdx > dmgIdx) return none; /* cover started after the damage */
  }
  if (ins.lapsed && Number(ins.paidThroughIdx) < dmgIdx)
    return { ...none, reason: 'lapsed' }; /* premium not paid for that month */
  const excessLocal = Math.round((Number(prop.valueInPlayerMoney) || 0) * (coverKey === 'full' ? 0.0005 : 0.001));
  const claimLocal = Math.max(0, Math.min(costLocal,
    Math.round((costLocal - excessLocal) * cover.paysShare)));
  return { claimLocal, excessLocal, sharePct: Math.round(cover.paysShare * 100),
    yourShareLocal: costLocal - claimLocal, cover: coverKey, coverLabel: cover.label,
    reason: claimLocal > 0 ? null : 'excess' };
}
export function insuranceClaimFor(S, prop, dmg) {
  return insuranceClaimBreakdown(S, prop, dmg).claimLocal;
}
/* The claim in plain words, one owner for every screen: what the
   cover pays, its share, the excess, and the player's share. */
export function insuranceClaimWords(S, prop, dmg) {
  const b = insuranceClaimBreakdown(S, prop, dmg);
  if (!(b.claimLocal > 0)) {
    /* Weak12-B: a small repair inside the excess read as "no cover"
       and the accident card advised taking out the cover already
       held. Name the real reason the claim is zero. */
    if (b.reason === 'excess')
      return `${b.coverLabel} pays nothing on this one: the repair is inside the first ${formatMoney(b.excessLocal, S.country)} you pay yourself (the excess), so a proper fix is your bill in full.`;
    if (b.reason === 'lapsed')
      return `Cover had lapsed when this happened, so insurance pays nothing and a proper fix is your bill in full.`;
    return '';
  }
  const payer = prop?.insurance?.takaful ? 'the takaful pool pays' : 'insurance pays';
  return `${b.coverLabel} pays ${b.sharePct}% after the first ${formatMoney(b.excessLocal, S.country)} you pay yourself (the excess): ${payer} ${formatMoney(b.claimLocal, S.country)}, you pay ${formatMoney(b.yourShareLocal, S.country)}.`;
}

/* ------------------------------------------------------------------ *
   Home accidents — the events insurance is for. Fire, flood, burst
   pipe, theft, storm, electrical fault, and damage a tenant causes.
   One record: the same L.damage list repairs already use, so the
   repair choice, the claim (insuranceClaimFor: basic 70%, full 90%,
   after the small excess), the deposit rule for tenant damage, the
   journal and the ledger are the ones that already exist. No cover
   means the full bill is the player's. Rates are modelled estimates:
   condition, country, era and who lives there move the odds.
   ------------------------------------------------------------------ */
export const HOME_ACCIDENTS = [
  { key: 'fire', label: 'Fire damage', pctOfValue: 0.06, condHit: 15, tenantCaused: false },
  { key: 'flood', label: 'Flood damage', pctOfValue: 0.04, condHit: 12, tenantCaused: false },
  { key: 'burst_pipe', label: 'Burst pipe', pctOfValue: 0.02, condHit: 8, tenantCaused: false },
  { key: 'theft', label: 'Break-in and theft', pctOfValue: 0.025, condHit: 3, tenantCaused: false },
  { key: 'storm', label: 'Storm damage', pctOfValue: 0.035, condHit: 10, tenantCaused: false },
  { key: 'electrical', label: 'Electrical fault', pctOfValue: 0.015, condHit: 6, tenantCaused: false },
  { key: 'tenant_damage', label: 'Tenant damage', pctOfValue: 0.01, condHit: 5, tenantCaused: true }
];
/* Country weight per accident (modelled estimate). Weak16-D: every
   country has a flood/storm/burst-pipe row now - a missing row used
   to read as weight 1, so a Singapore flat flooded like a Dutch one
   and a Canadian one stormed like a Floridian one. */
const ACCIDENT_COUNTRY = {
  flood: { egy: 0.3, sau: 0.2, uae: 0.2, gbr: 1.2, usa: 1.1, deu: 1.2, can: 1.0, aus: 1.1, jpn: 1.3, nld: 1.4, fra: 1.1, ita: 1.0, sgp: 1.2, bra: 1.4, ind: 1.4, che: 0.7, swe: 0.8, tur: 1.0 },
  burst_pipe: { egy: 0.6, sau: 0.5, uae: 0.5, gbr: 1.3, usa: 1.2, deu: 1.3, can: 1.6, aus: 0.7, jpn: 1.0, nld: 1.3, fra: 1.1, ita: 0.9, sgp: 0.5, bra: 0.7, ind: 0.7, che: 1.3, swe: 1.5, tur: 1.0 },
  storm: { egy: 0.3, sau: 0.4, uae: 0.4, gbr: 1.1, usa: 1.6, deu: 0.7, can: 0.9, aus: 1.4, jpn: 1.4, nld: 0.9, fra: 0.8, ita: 0.8, sgp: 0.5, bra: 1.2, ind: 1.2, che: 0.5, swe: 0.7, tur: 0.7 },
  theft: { bra: 1.3, ind: 1.1, egy: 1.1, jpn: 0.6, che: 0.7, swe: 0.8, sau: 0.7, uae: 0.7 },
  fire: { usa: 1.1, ind: 1.2, egy: 1.1, jpn: 0.9, deu: 0.9 },
  electrical: { egy: 1.2, ind: 1.2, bra: 1.1, tur: 1.1, deu: 0.8, che: 0.8, jpn: 0.9 }
};
function accidentOccupancy(S, prop, L) {
  if (L.tenant && prop.rentedOut && !prop.ownerOccupied && prop.tenantMode !== 'short_term') return 'tenanted';
  if (prop.ownerOccupied || prop.id === S.housing?.currentHomeId) return 'lived-in';
  if (prop.tenantMode === 'short_term') return 'guests';
  return 'empty';
}
function isHomeForAccident(prop) {
  return !!prop && !prop.ruralCabin && prop.kind !== 'shop' && prop.kind !== 'office'
    && prop.shape !== 'shop' && prop.shape !== 'office';
}
/* Eligible accidents for this home now, with weights. Tenant damage
   needs a tenant; an empty home is the theft and burst-pipe risk. */
export function homeAccidentWeights(S, prop) {
  if (!isHomeForAccident(prop)) return [];
  const L = normalizeLandlordState(S, prop);
  const occ = accidentOccupancy(S, prop, L);
  const cond = Number(prop.conditionPct ?? 100);
  const year = Number(S.year) || 2026;
  const cid = prop.country || S.country;
  return HOME_ACCIDENTS.map(spec => {
    let w = (ACCIDENT_COUNTRY[spec.key] || {})[cid] ?? 1;
    if (spec.key === 'tenant_damage') {
      if (occ !== 'tenanted') return { ...spec, weight: 0 };
      const rel = Number(L.tenant.reliability);
      w = Number.isFinite(rel) ? (rel < 50 ? 1.8 : rel < 75 ? 1.2 : 0.7) : 1;
    }
    if (spec.key === 'theft') w *= occ === 'empty' ? 1.8 : occ === 'lived-in' ? 0.7 : 1;
    if (spec.key === 'burst_pipe') w *= occ === 'empty' ? 1.4 : 1;
    if (spec.key === 'fire' || spec.key === 'electrical' || spec.key === 'burst_pipe') {
      w *= cond < 40 ? 2.6 : cond < 60 ? 1.8 : cond < 80 ? 1.2 : 1;
    } else if (spec.key !== 'tenant_damage') {
      w *= cond < 60 ? 1.2 : 1;
    }
    if (spec.key === 'electrical') w *= year < 1980 ? 1.8 : year < 2000 ? 1.3 : year >= 2020 ? 0.8 : 1;
    if (spec.key === 'fire') w *= year < 1980 ? 1.4 : year >= 2020 ? 0.9 : 1;
    /* Weak16-D: weather damage has a season. A flood used to weigh
       the same in a dry January as in monsoon July, and a burst pipe
       the same in August as in a Canadian February. The months come
       from the one climate table the shop's sky reads. In season the
       weight rises, out of season it falls - it never reaches zero,
       because a pipe can burst and a river can rise in any month. */
    const month = Math.min(12, Math.max(1, Number(S.month) || 1));
    if (spec.key === 'flood') w *= hazardMonths(cid, ['heavy_rain', 'monsoon_rain', 'storm', 'cold_rain']).includes(month) ? 1.8 : 0.35;
    if (spec.key === 'storm') w *= hazardMonths(cid, ['storm']).includes(month) ? 1.9 : 0.3;
    if (spec.key === 'burst_pipe') {
      const cold = hazardMonths(cid, ['cold_snap']);
      if (cold.length) w *= cold.includes(month) ? 1.6 : 0.7;
    }
    /* Era: wet hazards trend gradually (the climate table's trend,
       1.00 in 2026), not a cliff at 2010. */
    if (spec.key === 'flood' || spec.key === 'storm') w *= climateTrend('wet', year);
    /* Adaptation the player paid for (fixDamage 'adapt'): protection
       against this hazard cuts both how often it bites and how hard. */
    const adapted = !!(prop.climateProtection && prop.climateProtection[spec.key]);
    if (adapted) w *= 0.45;
    return { ...spec, adapted,
      pctOfValue: adapted ? spec.pctOfValue * 0.6 : spec.pctOfValue,
      condHit: adapted ? Math.max(1, Math.ceil(spec.condHit * 0.6)) : spec.condHit,
      weight: Math.round(w * 1000) / 1000 };
  }).filter(x => x.weight > 0);
}
/* Monthly chance of one accident (estimate). One open accident at a
   time, and a quiet spell after one, so a home is not hit monthly. */
export function homeAccidentMonthlyChance(S, prop) {
  if (!isHomeForAccident(prop)) return 0;
  const L = normalizeLandlordState(S, prop);
  if ((L.damage || []).some(d => d.accident && d.status === 'open')) return 0;
  const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  if (Number(L.lastAccidentIdx) && nowIdx - Number(L.lastAccidentIdx) < 12) return 0;
  const cond = Number(prop.conditionPct ?? 100);
  const occ = accidentOccupancy(S, prop, L);
  let chance = 0.006;
  chance *= cond < 40 ? 2.4 : cond < 60 ? 1.7 : 1;
  chance *= occ === 'empty' ? 1.3 : occ === 'tenanted' ? 1.1 : 1;
  return Math.min(0.015, chance);
}
/* Weak16-D relief: a flood or storm at an uninsured home whose owner
   cannot cover the repair draws modelled state/charity relief - a
   share of the bill, never the whole bill, and never beside an
   insurance claim (the same damage is not paid twice). A household
   that can pay, or holds cover, gets none: relief follows need and
   the absence of cover, not the dice. Shares are modelled. */
const RELIEF_SHARE = { egy: 0.15, ind: 0.15, bra: 0.2, tur: 0.2, sau: 0.2, uae: 0.2 };
export function disasterReliefFor(S, prop, key, costLocal, claimLocal) {
  if (key !== 'flood' && key !== 'storm') return 0;
  if ((Number(claimLocal) || 0) > 0) return 0;
  const cost = Math.max(0, Number(costLocal) || 0);
  if (!(cost > 0) || (Number(S.money?.cash) || 0) >= cost) return 0;
  const share = RELIEF_SHARE[prop.country || S.country] ?? 0.3;
  return Math.round(cost * share);
}
/* Record one accident: damage record, journal line, repair choice.
   Money moves only when the player chooses a repair (fixDamage). */
export function recordHomeAccident(S, prop, key) {
  if (!isHomeForAccident(prop)) return null;
  const spec = homeAccidentWeights(S, prop).find(x => x.key === key);
  if (!spec) return null;
  const L = normalizeLandlordState(S, prop);
  const costLocal = damageCostLocal(S, prop, spec);
  const dmg = {
    id: nextId(S, 'dmg'), key: spec.key, label: spec.label, costLocal,
    condHit: spec.condHit, tenantCaused: spec.tenantCaused, accident: true,
    coverAtDamage: normalizePropertyInsurance(S, prop).cover,
    status: 'open', year: S.year, month: S.month
  };
  L.damage.push(dmg);
  L.lastAccidentIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  prop.conditionPct = Math.max(CONDITION_FLOOR_PCT, (prop.conditionPct ?? 100) - spec.condHit);
  const claim = insuranceClaimFor(S, prop, dmg);
  /* Relief is stamped at the damage, like cover: getting richer or
     poorer afterwards does not rewrite it, and an old save's damage
     (no stamp) simply has none. */
  dmg.reliefLocal = disasterReliefFor(S, prop, spec.key, costLocal, claim);
  const reliefNote = dmg.reliefLocal > 0
    ? ` Relief covers ${formatMoney(dmg.reliefLocal, S.country)} of a proper repair (modelled), because there is no cover and the bill is more than the cash in hand.`
    : '';
  /* Living through it is felt, bounded: a flooded or storm-hit home
     you live in is a bad month, not a ruined life. */
  const livedIn = accidentOccupancy(S, prop, L) === 'lived-in';
  if (livedIn && ['flood', 'storm', 'fire'].includes(spec.key) && S.player?.vitals) {
    S.player.vitals.stress = clamp((S.player.vitals.stress || 0) + 4);
    S.player.vitals.happiness = clamp((S.player.vitals.happiness ?? 50) - 3);
  }
  const coverNote = (spec.tenantCaused
    ? 'Tenant damage: it comes from the deposit, not insurance.'
    : insuranceClaimWords(S, prop, dmg)
      || 'No cover pays for this. A proper repair is your bill in full. Basic home insurance would cover the next accident, not this one.') + reliefNote;
  recordJournal(S, `${spec.label} at ${prop.name}. Proper repair ${formatMoney(costLocal, S.country)}. ${coverNote}`, 'housing');
  const cheap = Math.round(costLocal * 0.4);
  queueScene(S, decorateLandlordScene(S, {
    key: `accident_${prop.id}_${dmg.id}`, category: 'money', recurring: true,
    title: `${spec.label} · ${prop.name}`,
    text: `${spec.label} at ${prop.name}. Proper repair ${formatMoney(costLocal, S.country)}. ${coverNote}`,
    choices: [
      { label: claim > 0
          ? `Fix it properly (${formatMoney(costLocal, S.country)}, insurance pays ${formatMoney(claim, S.country)} back)`
          : `Fix it properly (${formatMoney(costLocal, S.country)})`,
        effect: () => fixDamage(S, prop.id, dmg.id, 'full') },
      { label: `Fix it cheaply (${formatMoney(cheap, S.country)}, no insurance, may break again)`,
        effect: () => fixDamage(S, prop.id, dmg.id, 'cheap') },
      ...((spec.key === 'flood' || spec.key === 'storm') && !spec.adapted
        ? [{ label: `Fix it and protect against the next one (${formatMoney(Math.round(costLocal * 1.25), S.country)}: ${spec.key === 'flood' ? 'flood barriers and raised electrics' : 'roof ties and storm shutters'}, modelled)`,
            effect: () => fixDamage(S, prop.id, dmg.id, 'adapt') }]
        : []),
      { label: 'Leave it for now (condition falls)', effect: () => fixDamage(S, prop.id, dmg.id, 'ignore') },
      ...(claim > 0 || spec.tenantCaused ? [] : [{ label: 'Take out basic home insurance for next time (it does not pay for this damage)', effect: (st) => { const r = setPropertyInsurance(st, prop.id, 'basic'); recordJournal(st, r?.ok ? `Basic home insurance taken out on ${prop.name} for the next accident. This damage is still your bill.` : `Basic home insurance could not be taken out on ${prop.name}: ${r?.msg || 'not available'}.`, 'housing'); } }])
    ]
  }, { kind: 'damage', propId: prop.id, tenantId: L.tenant?.personId || null, damageId: dmg.id, accident: true }));
  return dmg;
}
export function rollHomeAccident(S, prop) {
  const chance = homeAccidentMonthlyChance(S, prop);
  if (!(chance > 0) || rand(S) >= chance) return null;
  const pool = homeAccidentWeights(S, prop);
  const total = pool.reduce((n, x) => n + x.weight, 0);
  if (!(total > 0)) return null;
  let roll = rand(S) * total;
  for (const spec of pool) { roll -= spec.weight; if (roll <= 0) return recordHomeAccident(S, prop, spec.key); }
  return recordHomeAccident(S, prop, pool[pool.length - 1].key);
}

/* ------------------------------------------------------------------ *
   The market — the country's own cycle, driven by the era.
   ------------------------------------------------------------------ */
function countryCycleOffset(countryId) {
  let h = 0;
  for (const ch of String(countryId || missingCountry())) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h;
}

export function computeMarketState(S, countryId) {
  const pos = (Number(S.year || 2026) + countryCycleOffset(countryId)) % MARKET_CYCLE_LENGTH;
  const key = pos <= 1 ? 'rising' : pos <= 4 ? 'stable' : 'falling';
  const base = MARKET_STATES[key];
  let rentIndex = base.rentIndex;
  let priceIndex = base.priceIndex;
  let shockLabel = null;
  /* v2.15 W4 hook: a world event can push the market further. The
     module is read through S.worldEvents when it exists — no import,
     so this file works before W4 lands and after. */
  const shock = S.worldEvents && S.worldEvents.marketShock;
  if (shock && typeof shock === 'object' && (!shock.country || shock.country === countryId)
    && (!shock.untilYear || Number(S.year) <= Number(shock.untilYear))) {
    rentIndex = Math.round(rentIndex * (Number(shock.rentMult) || 1) * 100) / 100;
    priceIndex = Math.round(priceIndex * (Number(shock.priceMult) || 1) * 100) / 100;
    shockLabel = shock.label || 'A world event is moving this market';
  }
  return { state: key, label: base.label, line: base.line, rentIndex, priceIndex, shockLabel };
}

/* Worker 4's entry point: record a world-event market shock. */
export function applyWorldEventMarketShock(S, shock) {
  if (!S.worldEvents || typeof S.worldEvents !== 'object') S.worldEvents = {};
  S.worldEvents.marketShock = { ...(shock || {}) };
  return S.worldEvents.marketShock;
}

export function ensurePropertyMarket(S) {
  if (!S.propertyMarket || typeof S.propertyMarket !== 'object') S.propertyMarket = {};
  return S.propertyMarket;
}

export function marketStateFor(S, countryId) {
  ensurePropertyMarket(S);
  const rec = S.propertyMarket[countryId];
  if (rec && rec.state) {
    return {
      state: rec.state, label: rec.label || MARKET_STATES[rec.state]?.label || rec.state,
      line: rec.line || '', rentIndex: rec.rentIndex ?? 1, priceIndex: rec.priceIndex ?? 1,
      history: Array.isArray(rec.history) ? rec.history : []
    };
  }
  const st = computeMarketState(S, countryId);
  return { ...st, history: [] };
}

/* Once a month, per country the player owns in: record the state. */
export function tickPropertyMarketMonth(S) {
  ensurePropertyMarket(S);
  const key = `${S.year}-${S.month}`;
  if (S.propertyMarket._lastTickKey === key) return;
  S.propertyMarket._lastTickKey = key;
  const countries = new Set([S.country]);
  for (const p of (S.housing?.properties || [])) if (p.country) countries.add(p.country);
  for (const cid of countries) {
    const st = computeMarketState(S, cid);
    const rec = S.propertyMarket[cid] || (S.propertyMarket[cid] = { history: [] });
    rec.state = st.state;
    rec.label = st.label;
    rec.line = st.line;
    rec.rentIndex = st.rentIndex;
    rec.priceIndex = st.priceIndex;
    rec.sinceYear = S.year;
    rec.sinceMonth = S.month;
    rec.shockLabel = st.shockLabel;
    if (!Array.isArray(rec.history)) rec.history = [];
    const last = rec.history[rec.history.length - 1];
    if (!last || last.year !== S.year || last.month !== S.month) {
      rec.history.push({ year: S.year, month: S.month, state: st.state, rentIndex: st.rentIndex, priceIndex: st.priceIndex });
      if (rec.history.length > 120) rec.history = rec.history.slice(-120);
    }
  }
}

/* ------------------------------------------------------------------ *
   Rent — condition and market move it, measurably.
   factor(90) = 1.00, factor(40) = 0.75: the same home at condition 40
   earns a quarter less rent than at condition 90.
   ------------------------------------------------------------------ */
export function conditionRentFactor(conditionPct) {
  return 0.55 + 0.5 * (clamp(Number(conditionPct) || 0, 0, 100) / 100);
}

/* Yield provenance lives with each benchmark in data/residentialYields.js. */
export { residentialGrossYield } from '../data/residentialYields.js';
export function lateChanceFor(reliability) {
  return ((100 - clamp(Number(reliability) || 0, 0, 100)) / 100) * 0.15;
}

/* The market rent of the home before condition and the cycle: value times the country's yield for the year. */
export function residentialMarketRentNative(S, prop) {
  const countryId = prop.country || S.country;
  /* Today's value in the home's own money. nativeValue is the price in valueYear's money and no longer moves each year, so the
     rent is read from the value the owner computed for this year, not from the stored price. */
  const valueNative = Number(prop.valueInPlayerMoney) > 0
    ? convertCurrency(Number(prop.valueInPlayerMoney), S.country, countryId, S.year)
    : Number(prop.nativeValue) || 0;
  const monthly = (valueNative * residentialGrossYield(countryId, S.year)) / 12;
  return Math.max(1, Math.round(monthly));
}

/* A RENT NOBODY IN THE COUNTRY CAN CARRY IS NOT A RENT. The test is the one the gate uses below: the rent against 40% of the top
   income in the country, where the top income is the board's top rung or the household at the top of the distribution, whichever is
   higher. A rent above that share of the best income there stands the home empty and says why, rather than letting it to someone who
   cannot pay it: a nurse on 940 EGP a month cannot pay 26,941, and a tenancy that starts in arrears is a lie with a person's name on
   it. The value is not cut to make the rent fit; the value is the property engine's number and this only reports what it implies.
   (v676ag - the words are corrected, not the test. This comment said "a third" while the code tested 40%, and it said the top of the
   board was the most anyone earns while the code now reads the whole distribution. Measured at 1998, the old words would have made 24
   of 100 Egyptian and 17 of 32 UK listings unlettable; the rule the code applies makes none of them.) */
/* v676w - A TENANCY STARTS ONLY WHERE THE RENT FITS THE PAY. The player's rule: the rent may be at most 40% of the tenant's income
   before a tenancy starts (40% as his number, and a game number, not a law). This gate governs who may START a tenancy. It never
   ends one that exists: a sitting tenant over the line stays until the lease ends and the renewal card settles it, so nobody is
   evicted by a rule that arrived after they moved in. */
export const TENANT_MAX_RENT_SHARE = 0.4;
/* The pay a tenant needs for this rent to sit at or under the share. One place, read by the gate, the card and the candidate list. */
export function tenantPayNeededNative(S, prop) {
  const rentNative = effectiveMonthlyRentNative(S, prop);
  return Math.ceil(rentNative / TENANT_MAX_RENT_SHARE);
}
/* THE SAME LADDER ANSWERS BOTH QUESTIONS. rentAffordability used to read the country's executive salary tier while the tenant pool
   was drawn from the board's job ladder, and the two disagreed: a 900,000 EGP flat was "affordable" against an executive's pay
   while no job on the board reached the wage a tenant would need. One ladder, one top pay, so the card, the gate and the people
   who actually turn up cannot contradict each other. */
const LADDER_CACHE = new Map();
export function countryTenantLadder(S, countryId) {
  const key = `${countryId}|${S.year}`;
  if (LADDER_CACHE.has(key)) return LADDER_CACHE.get(key);
  const ladder = [];
  for (const title of TENANT_JOB_TITLES) for (const lvl of [0, 1, 2]) {
    const a = TITLE_TO_BOARD[title.toLowerCase()];
    if (!a) continue;
    const wage = boardWageForRung(countryId, S.year, a[0], Math.min(a[1] + lvl, 4));
    /* Batch46 playtest: the ladder paid two rungs above the title it
       named — a Senior Consultant on the Partner rung's 45,135 a
       month, journalled as earning 56,538 with the premium. The
       seniority word is the board's own step (Senior +1, Lead +2 in
       personIncome), so the title on the record is the rung paid. */
    /* Batch47 playtest: a base title that already says Senior made
       "Senior Senior Consultant" at the next rung. That rung is the
       Lead Consultant / Lead Banker (aliases in personIncome pay the
       same board rung); the top rung keeps its Lead Senior name. */
    const named = lvl === 1
      ? (/^Senior /.test(title) ? `Lead ${title.slice(7)}` : `Senior ${title}`)
      : lvl === 2 ? `Lead ${title}` : title;
    if (wage > 0) ladder.push({ title: named, baseTitle: title, lvl, wage });
  }
  LADDER_CACHE.set(key, ladder);
  return ladder;
}
export function tenantTopPayNative(S, countryId) {
  const ladder = countryTenantLadder(S, countryId || S.country);
  return Math.max(0, ...ladder.map(c => c.wage));
}
export function rentAffordability(S, prop) {
  const countryId = prop.country || S.country;
  const cObj = getCountry(countryId);
  const rentNative = effectiveMonthlyRentNative(S, prop);
  const topPayNative = tenantTopPayNative(S, countryId);
  /* v676af - THE GATE READS THE WHOLE DISTRIBUTION, NOT JUST THE SALARIED PART OF IT. A rent only the top of the distribution could
     carry is lettable, to that household, and the card says which kind of household it would take. */
  const topIncomeNative = countryTopIncomeNative(S, countryId);
  const needNative = Math.ceil(rentNative / TENANT_MAX_RENT_SHARE);
  /* v676ax - THE GATE IS A CANDIDATE, NOT A COUNTRY. It read the top one per cent's income times ten, so a rent no candidate
     could carry at 40% still offered "find a tenant" and then found nobody. It now asks whether a wage earner in the ladder
     carries it on their own wage, or whether a household at the top of the distribution is looking this month. */
  const wageCarries = topPayNative >= needNative;
  const householdCarries = topTierHouseholds(S, countryId).some(h => Number(h.incomeNative) >= needNative);
  return {
    affordable: wageCarries || householdCarries,
    carriedBy: wageCarries ? 'wage' : (householdCarries ? 'household' : 'none'),
    countryId,
    countryName: cObj.name,
    rentNative,
    needNative,
    topPayNative,
    topIncomeNative,
    rentLocal: effectiveMonthlyRentLocal(S, prop),
    topPayLocal: Math.round(convertCurrency(topPayNative, countryId, S.country, S.year)),
    topIncomeLocal: Math.round(convertCurrency(topIncomeNative, countryId, S.country, S.year))
  };
}

export function effectiveMonthlyRentNative(S, prop) {
  /* THE RENT IN FORCE. A sitting long-term tenant pays the rent signed on the lease, in the home's own money, until the lease ends;
     nothing about the home (condition, a renovation, the cycle, the value) moves it. The market rent below is what the home
     would let for today and is what a renewal or a new tenancy is priced from. */
  const Lf = normalizeLandlordState(S, prop);
  if (Lf.tenant && prop.tenantMode !== 'short_term' && Lf.lease && Number(Lf.lease.rentNative) > 0) return Math.round(Number(Lf.lease.rentNative));
  return marketMonthlyRentNative(S, prop);
}

/* The rent the home would let for today: value x yield x condition x the rent cycle x short-let x any premium. */
/* Holiday guests, honestly: nightly price x booked nights, less platform/
   agency, cleaning, wear and local tax/rules. Occupancy follows the city
   (tourist places fill, ordinary streets do not), the season, and whether
   the place is furnished. No flat premium: in a quiet city it can net
   less than a long rent, and the quote says so before the player chooses.
   Figures are modelled estimates, labelled as such on the card. */
const TOURIST_CITY = /sharm|hurghada|dahab|gouna|north coast|alexandria|luxor|aswan|dubai|abu dhabi|doha|riyadh|jeddah|london|paris|new york|los angeles|miami|toronto|vancouver|sydney|melbourne|berlin|munich|amsterdam|barcelona|rome|istanbul|antalya|bangkok|singapore|tokyo|cape town|marrakech/i;
export function holidayGuestsQuote(S, prop, longMonthlyNative) {
  const city = String(prop.city || S.city || '');
  const tourist = TOURIST_CITY.test(city) || TOURIST_CITY.test(String(prop.name || ''));
  const month = Math.min(12, Math.max(1, Math.round(Number(S.month) || 1)));
  const season = [12, 1, 2].includes(month) ? (tourist ? 1.15 : 0.9)
    : [6, 7, 8].includes(month) ? 1.2 : [3, 4, 5, 9, 10].includes(month) ? 1 : 0.85;
  const furnishedRooms = Object.keys(prop.furnishedRooms || {}).length;
  const furnished = furnishedRooms >= 3 ? 1 : furnishedRooms >= 1 ? 0.8 : 0.55;
  let occupancy = Math.min(0.85, (tourist ? 0.62 : 0.38) * season * furnished);
  /* Rules by country/era (modelled): night caps and registration bite
     only in the platform era; before it, a local agency took more. */
  const country = prop.country || S.country;
  let ruleNote = 'no special cap modelled here';
  if (S.year >= 2015 && ['gbr', 'deu', 'fra', 'nld', 'esp'].includes(country)) { occupancy = Math.min(occupancy, 90 / 365 * 2); ruleNote = 'night cap and registration modelled'; }
  else if (S.year >= 2018 && ['usa', 'can', 'aus'].includes(country)) { occupancy *= 0.9; ruleNote = 'city permit/tax modelled'; }
  const platformPct = S.year < 2008 ? 0.2 : S.year < 2015 ? 0.15 : 0.12;
  const taxPct = S.year < 2000 ? 0.05 : 0.1;
  const nightlyNative = Math.max(1, Math.round((longMonthlyNative / 30) * (tourist ? 2.4 : 1.9)));
  const bookedNights = Math.round(30 * occupancy);
  const grossNative = nightlyNative * bookedNights;
  const stays = Math.max(1, Math.round(bookedNights / 4));
  const cleaningNative = Math.round(nightlyNative * 0.35) * stays;
  const platformNative = Math.round(grossNative * platformPct);
  const taxNative = Math.round(grossNative * taxPct);
  const wearNative = Math.round(grossNative * 0.04);
  const netNative = Math.max(0, grossNative - platformNative - cleaningNative - taxNative - wearNative);
  return { tourist, occupancy, bookedNights, emptyNights: 30 - bookedNights, nightlyNative,
    grossNative, platformNative, platformPct, cleaningNative, taxNative, taxPct, wearNative,
    netNative, longMonthlyNative, ruleNote, furnishedRooms,
    line: `About ${bookedNights}/30 nights booked, ${30 - bookedNights} empty · net about ${aboutMoney(Math.round(netNative/100)*100, country)}/month after costs and tax, against about ${aboutMoney(Math.round(longMonthlyNative/100)*100, country)} long rent (estimate).` };
}

export function marketMonthlyRentNative(S, prop) {
  const L = normalizeLandlordState(S, prop);
  const market = marketStateFor(S, prop.country || S.country);
  const base = residentialMarketRentNative(S, prop);
  const commercial = prop.kind === 'shop' || prop.kind === 'office' || prop.shape === 'shop' || prop.shape === 'office';
  const modeMult = 1; /* holiday guests priced by holidayGuestsQuote below, never a flat premium */
  const commercialMult = commercial ? 1.5 : 1; /* shops/offices let above homes of the same value */
  /* A rise the tenant agreed to at renewal is a premium on the market rent, held on the tenancy, not a new stored rent. */
  const premium = 1 + (Number(L.rentPremiumPct) || 0) / 100;
  /* A custom-built home carries what its spec earned - the lift that works, the lobby,
     the bedrooms - as specRentMult, written at handover from the one quote and moved
     afterwards only by the building itself (a lift breaking down or being stripped
     out). It was stored and never read, so a tower with four lifts let for the same
     as the same tower with none. Homes not custom-built carry no such field: 1. */
  const specMult = Math.min(1.6, Math.max(0.5, Number(prop.specRentMult) || 1));
  const longRent = Math.max(1, Math.round(base * conditionRentFactor(prop.conditionPct) * market.rentIndex * modeMult * premium * specMult * commercialMult));
  if (!commercial && prop.tenantMode === 'short_term') return Math.max(1, holidayGuestsQuote(S, prop, longRent).netNative);
  return longRent;
}

/* A let home whose lease carries no signed rent (a save from before leases held one) is FROZEN at the rent it is charging at this
   moment - not the older figure the diary remembers, not a fresh market read each month. It is written once into the lease and
   said once in the journal, because a rent that quietly changes itself is the fault the player reported. A renewal re-prices it,
   with its own line. Returns how many leases were frozen. */
export function freezeLegacyLeaseRent(S, prop, rentInForceNative) {
  if (!prop || typeof prop !== 'object' || !prop.rentedOut || prop.tenantMode === 'short_term') return 0;
  const L = normalizeLandlordState(S, prop);
  if (!L.tenant || !L.lease || Number(L.lease.rentNative) > 0) return 0;
  /* THE RENT THIS HOME WAS BEING CHARGED, in this order: the figure the settlement took as the month opened (the rent last month's
     charge was built from), the rent the lease itself charged last month, then the rent in force right now. Never a fresh market
     read of the current month, which is what made the rent move under the tenant. */
  /* a4 - A LEGACY LEASE HAS NO SIGNED RENT AT ALL, so there is nothing to recover: the repair is a choice of what the lease
     carries from here. It carries what the home lets for today. The old freeze took the rent the month had just charged, and
     that charge was itself a market read, so the lease was pinned to whichever month the repair happened to run in (his villa
     was frozen at 32,657 on one build and 9,250 on another for the same tenancy). Reading the market once, saying so, and
     never moving again is the rule. */
  const frozenNative = Math.round(marketMonthlyRentNative(S, prop));
  if (!(frozenNative > 0)) return 0;
  L.lease.rentNative = frozenNative;
  prop.nativeMonthlyRent = frozenNative; /* v676aw - the copy follows the rent the lease stands at */
  L.lease.signedYear = L.lease.signedYear || S.year;
  L.lease.legacyRentFrozen = { year: S.year, month: S.month };
  const localRent = Math.round(convertCurrency(frozenNative, prop.country || S.country, S.country, S.year));
  const line = `The rent on ${prop.name} is fixed at ${formatMoney(localRent, S.country)} a month for the rest of this lease. The lease never carried a rent of its own, so the card had been reading the market every month; it now carries this figure, and it changes only when the lease is renewed.`;
  /* A LEASE STILL RUNNING IS A RENT HE ACTS ON, so the figure that is now fixed is said where he reads money. A lease that has
     already run out is waiting on its renewal card, which re-prices it anyway: the freeze there is bookkeeping, and it goes in
     the repair log with the rest of the load's own work. */
  if (Number(L.lease.monthsLeft) > 0) recordJournal(S, line, 'money');
  else noteRepair(S, line, 'lease-rent-frozen:' + prop.name);
  return 1;
}

/* v676aw - ONE RENT, ONE WRITER. The rent in force is lease.rentNative; prop.nativeMonthlyRent is the copy the property
   screens and the purchase path read. The copy used to be written from five places and from a purchase-time typed yield, so
   his save carried 6,009 / 21,266 / 73,513 against rents of 2,202 / 3,333 / 9,250: an eight-times error nothing on screen
   could explain. Every write of the rent now goes through here, and the copy is always the rent the lease stands at. */
export function writeRentInForce(S, prop, rentNative) {
  const n = Math.round(Number(rentNative) || 0);
  const L = normalizeLandlordState(S, prop);
  if (n > 0) {
    L.lease = L.lease || {};
    L.lease.rentNative = n;
  }
  prop.nativeMonthlyRent = n > 0 ? n : 0;
  return prop.nativeMonthlyRent;
}

/* v676aw - A HOME WITH NO TENANT STORES THE RENT IT WOULD LET FOR; a let home stores the rent it stands at. Every screen and
   purchase path writes through here, so the stored copy cannot be set from anything but one of those two numbers. */
export function writeStoredRent(S, prop) {
  const L = normalizeLandlordState(S, prop);
  if (L.tenant && prop.tenantMode !== 'short_term' && Number(L.lease && L.lease.rentNative) > 0) {
    return writeRentInForce(S, prop, L.lease.rentNative);
  }
  prop.nativeMonthlyRent = Math.round(effectiveMonthlyRentNative(S, prop));
  return prop.nativeMonthlyRent;
}

/* v676aw - THE STORED COPY IS ALIGNED ONCE, AT LOAD, TO THE RENT THE LEASE STANDS AT, AND SAID NOWHERE. Nothing a player can
   see changes: the card, the arrears path and the ledger all read the lease. The land alignment writes no line either, for
   the same reason, and this runs once per save the way it does. */
export function alignStoredRentToLease(S) {
  if (!S || !S.housing || !Array.isArray(S.housing.properties)) return 0;
  let n = 0;
  /* v676bw - A LEASE THAT CARRIES NO RENT AT ALL IS WRITTEN FROM THE RENT IN FORCE, ONCE, AND SAID NOWHERE. v676bc stopped the load
     pass freezing a lease with no last charge, which is right: the month tick has the real charge in hand and freezes it there. But a
     save that is only opened never reaches the tick, so his three live tenancies kept a lease with no rent while the property stored
     6,009 / 21,266 / 73,513 from the old typed yield: the copy and the rent the lease stands at disagreed, and v676aw-one-rent-one-writer
     went red from fc278cf3. The alignment is where the copy is already made to follow the lease, so it is where a lease with nothing to
     follow is given the rent in force - the same figure the card, the arrears path and the ledger read for that home. It writes no line,
     like the rest of this pass: nothing a player can see changes, because every screen was already reading the rent in force. */
  for (const prop of S.housing.properties) {
    const L = prop && prop.landlord;
    if (!L || !L.tenant || !prop.rentedOut || prop.tenantMode === 'short_term') continue;
    if (Number(L.lease && L.lease.rentNative) > 0) continue;
    const inForce = Math.round(Number(effectiveMonthlyRentNative(S, prop)) || 0);
    if (!(inForce > 0)) continue;
    writeRentInForce(S, prop, inForce);
    const Lf = normalizeLandlordState(S, prop);
    Lf.lease = Lf.lease || {};
    Lf.lease.signedYear = Lf.lease.signedYear || S.year;
    n += 1;
  }
  S.migrations = S.migrations || {};
  if (S.migrations.v676RentAlignment) return n;
  S.migrations.v676RentAlignment = true;
  for (const prop of S.housing.properties) {
    const L = prop && prop.landlord;
    const rent = Math.round(Number(L && L.lease && L.lease.rentNative) || 0);
    if (!L || !L.tenant || !(rent > 0)) continue;
    if (Number(prop.nativeMonthlyRent) === rent) continue;
    prop.nativeMonthlyRent = rent;
    n += 1;
  }
  return n;
}

export function freezeLeaseRents(S) {
  let n = 0;
  for (const prop of (S.housing?.properties || [])) {
    /* v676bc - THE ALIGNMENT PASS NEVER ASKS THE MARKET. Called with no charge, freezeLegacyLeaseRent fell through to
       effectiveMonthlyRentNative, a fresh read of the current month, which is the one figure its own comment forbids. It now
       gets the rent the lease last charged, and a lease with no last charge is left for the month tick, which has the real
       charge in hand. */
    const lastCharged = Math.round(Number(prop?.landlord?.lastRentNative) || 0);
    if (!(lastCharged > 0)) continue;
    n += freezeLegacyLeaseRent(S, prop, lastCharged);
  }
  return n;
}

/* v676ap - THE DEPOSIT LINE NAMES THE RENT IT WAS TAKEN AT. "Held since signing" was true and told a player nothing
   they could check: the figure was a lump with no rent behind it, and a month later there was nothing on screen to
   hold it against. A deposit is a number of months' rent at the rent the lease was signed at, so the line prints those
   months and that rent. It is never today's rent: a reindexed rent is not what the money was, which is why the stored
   rentAtSigningLocal wins whenever the save has it. A save written before that field existed derives the signing rent
   from the amount and the months the tenancy was signed for, and returns nothing rather than guess when either is
   missing. The diary agrees: the move-in line for the Katameya villa reads "140,086 EGP deposit (2 months' rent) ...
   at 70,043 EGP/month". */
/* v676bc - THE DIARY HOLDS THE SIGNING RENT THE DEPOSIT OBJECT LOST. A save written before the deposit carried rentAtSigningLocal
   still has the move-in line, and that line states the rent the deposit was taken at ("... the lease runs 12 months at 70,043
   EGP/month"). The card said the rent was "no longer on file" over a save that files it. This reads the figure out of the entry
   for this home and this tenant, and nothing else: it never divides the amount by the months, which is the reconstruction
   v676bb refused. */
export function signingRentFromDiary(S, prop, tenantName) {
  const home = String(prop?.name || '');
  const who = String(tenantName || '');
  if (!home) return 0;
  const entries = Array.isArray(S?.journal) ? S.journal : [];
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const e = entries[i];
    const text = typeof e === 'string' ? e : String((e && (e.text || e.message || e.summary)) || '');
    if (!text || !text.includes(home) || (who && !text.includes(who)) || !/deposit/i.test(text)) continue;
    const m = text.match(/at ([0-9][0-9,]*) ([A-Z]{3})\/month/);
    if (!m) continue;
    const n = Number(m[1].replace(/,/g, ''));
    if (n > 0) return Math.round(n);
  }
  return 0;
}
export function depositAtSigning(dep) {
  if (!dep || !dep.held) return null;
  const months = Number(dep.months) || 0;
  const stored = Number(dep.rentAtSigningLocal);
  if (Number.isFinite(stored) && stored > 0) return { months, rentLocal: Math.round(stored), stored: true };
  /* v676ap - AN OLD SAVE HOLDS THE AMOUNT AND THE MONTHS, AND THEY DIVIDE INTO THE RENT. A deposit is a whole number of months'
     rent, so a multi-month deposit over its own months is the rent it was taken against: his villa's 140,086 over two months is
     the 70,043 a month the diary's move-in line names. v676bb refused this because a one-month deposit divided by one gave 17,725
     GBP for a London flat, a rent no flat let for - and that is the case the rule now leaves alone: a single month's amount is one
     lump with nothing to divide it against, so it cannot be told apart from a lump sum, and the card says the rent is not on file
     rather than print it as a rent. Two months or more divides exactly and is claimed as derived, never as stored. */
  const amount = Math.round(Number(dep.amountLocal) || 0);
  if (months >= 2 && amount > 0) return { months, rentLocal: Math.round(amount / months), stored: false };
  return null;
}

/* P4 - A HEADLINE THAT FALLS ON LOAD SAYS WHY, ONCE. Held tenant deposits used to count as the player's own money. They now count as what
   is owed back, so net worth on an old save drops by exactly the deposits held, with cash unchanged. The line says that, in the
   diary, the first time the save is read after the update. S.housing.depositLiabilityNoted is written the first time and never
   cleared; findTenant also writes it, so a deposit taken under the new rule never prints it. */
export function announceHeldDeposits(S) {
  if (!S || !S.housing || S.housing.depositLiabilityNoted) return 0;
  S.housing.depositLiabilityNoted = true;
  const held = [];
  for (const prop of (S.housing.properties || [])) {
    const dep = prop && prop.landlord && prop.landlord.deposit;
    if (dep && dep.held && Number(dep.amountLocal) > 0) held.push({ name: prop.name, amount: Math.round(Number(dep.amountLocal)) });
  }
  if (!held.length) return 1;
  const total = held.reduce((n, h) => n + h.amount, 0);
  const parts = held.map(h => `${formatMoney(h.amount, S.country)} on ${h.name}`).join(', ');
  /* v676 - a repair is not a life event: it says its piece in the repair log, never in the month feed. */
  noteRepair(S, `Your net worth is ${formatMoney(computeNetWorthLocal(S), S.country)}. That is ${formatMoney(total, S.country)} lower than it would read if the deposits still counted as yours, and nothing was lost: your cash has not moved. The deposits your tenants paid (${parts}) were being counted as yours. They are theirs to get back when they leave, so they now count as money you owe.`, 'tenant-deposits-owed');
  return 1;
}

/* P4b - A STORED PAY THAT THE LOAD REWRITES IS SAID, ONCE. The one-income model brings a person's pay back to what the board pays for the
   job; a tenant let under the old "1.6 times the rent" model carried a figure hundreds of times the board's. The card is the only reader
   of the figure, but the late-rent rule reads it, so the change is said in the diary: every tenant whose pay moved, the old figure, the
   new one, and why. Once, because after the rewrite the stored pay equals the board's and a second load finds nothing to rewrite. */
export function snapshotTenantPay(S) {
  const out = [];
  for (const prop of (S?.housing?.properties || [])) {
    const t = prop?.landlord?.tenant;
    const c = t && S.people?.[t.personId]?.career;
    if (c && Number.isFinite(Number(c.monthlyIncomeNative))) out.push({ propId: prop.id, personId: t.personId, pay: Number(c.monthlyIncomeNative) });
  }
  return out;
}
export function announceTenantPayRewrite(S, before) {
  const moved = [];
  for (const b of (before || [])) {
    const prop = (S.housing?.properties || []).find(p => p.id === b.propId);
    const t = prop?.landlord?.tenant;
    if (!t || t.personId !== b.personId) continue;
    const now = Number(S.people?.[t.personId]?.career?.monthlyIncomeNative);
    if (Number.isFinite(now) && Math.round(now) !== Math.round(b.pay)) moved.push({ name: t.name, job: t.jobTitle, cid: prop.country || S.country, was: Math.round(b.pay), now: Math.round(now) });
  }
  if (!moved.length) return 0;
  const parts = moved.map(m => `${m.name}${m.job ? `, ${String(m.job).toLowerCase()}` : ''}, from ${formatMoney(m.was, S.country)} a month to ${formatMoney(m.now, m.cid)}`).join('; ');
  /* v676b - a stored pay the load rewrites is a repair, not a month that happened. */
  noteRepair(S, `The pay on file for ${moved.length === 1 ? 'one of your tenants was' : 'some of your tenants was'} left over from an older way of working it out, set from the rent they were let at, in your currency. It now comes from what their job pays: ${parts}. Their rent and what they owe are unchanged, but a tenant paid far less than the rent will miss it more often.`, 'tenant-pay-migrated');
  return moved.length;
}

export function effectiveMonthlyRentLocal(S, prop) {
  const native = effectiveMonthlyRentNative(S, prop);
  return Math.round(convertCurrency(native, prop.country || S.country, S.country, S.year));
}

/* v650 - THE RENT A LANDLORD SEES IS ONE RECORD: GROSS, THE MANAGEMENT CUT, AND WHAT LANDS. The card printed the gross rent and
   the receipt paid 88% of it, so a landlord read two figures 12% apart with nothing on the page between them. This is the one
   owner: the card prints gross, fee and net from here and the receipt pays net from here.
   THE 12% IS A DESIGN ESTIMATE AND IS NOT SOURCED. It is the agency/management cut the old rent line applied. A UK managed let
   commonly costs a landlord something in the 10 to 15% range, which gives the shape of the number, not a source for it. */
export const MANAGEMENT_CUT_PCT = 12;
export const MANAGEMENT_NET_SHARE = 0.88; /* = 1 - MANAGEMENT_CUT_PCT / 100 */
export function rentNetOfManagement(S, prop) {
  const gross = effectiveMonthlyRentLocal(S, prop);
  /* Weak14-C: holiday guests are already quoted NET (platform,
     cleaning, wear and tax came out in holidayGuestsQuote), so the
     12% management cut was taken a second time and the month paid
     88% of the quoted net. The quote is the charge. */
  if (prop.tenantMode === 'short_term') return { gross, fee: 0, net: gross, cutPct: 0 };
  const net = Math.round(gross * MANAGEMENT_NET_SHARE);
  return { gross, fee: gross - net, net, cutPct: MANAGEMENT_CUT_PCT };
}

/* v676at - THE EMPTY HOME'S BILLS COME FROM ITS OWN FLOOR AREA. Every empty home was charged the country's basket
   utilities and nothing else, so a 125 m2 flat and a 140 m2 flat printed the same figure and a 390 m2 villa printed
   the same one too. Bills follow the size of the home: the basket figure is the price for a reference home, and the
   home's own floor area scales it from there. A home with no area recorded is not priced at all, because a number
   invented from the basket would be a claim about a home the game knows nothing about; the card says it cannot price
   the bills, and the ledger charges nothing for them rather than charge a figure nobody can check. */
export const BILLS_REFERENCE_AREA_M2 = 100;
export function voidMonthCostPriced(S, prop) {
  const area = Number(prop?.areaM2);
  return Number.isFinite(area) && area > 0;
}
export function voidMonthCostLocal(S, prop) {
  if (!voidMonthCostPriced(S, prop)) return 0;
  const cObj = getCountry(prop.country || S.country);
  const base = eraLocalCost(cObj.monthlyBasket2026.utilities || 0, prop.country || S.country, S.year);
  const scaled = base * (Number(prop.areaM2) / BILLS_REFERENCE_AREA_M2);
  return Math.round(convertCurrency(scaled, prop.country || S.country, S.country, S.year));
}

/* ------------------------------------------------------------------ *
   Tenants — real person records, from the employer pool.
   ------------------------------------------------------------------ */
export function tenantEmployersFor(countryId, onlySector, year) {
  const byCountry = EMPLOYERS[countryId] || {};
  const names = [];
  for (const [key, sector] of Object.entries(byCountry)) {
    if (onlySector && key !== onlySector) continue;
    if (Array.isArray(sector)) for (const n of sector) if (n) names.push(n);
  }
  /* Batch31 playtest: a 1990 tenant was a consultant at Revolut
     (2015), a 1975 tenant a chef at a call centre founded in 2007.
     The job market already gates employers by founding year; the
     tenant pool now reads the same record. No year given, no gate
     (old callers and pins keep the full pool). */
  if (!year) return names;
  return names.filter(n => { const y = employerFoundedYear(n); return y == null || y <= year; });
}
/* Batch31: service titles worked at call centres and banks because
   their sector pool was the call-centre list. A chef works in a
   kitchen, a shop assistant in a shop — plain words, any era. */
export const TENANT_PLAIN_WORKPLACE = {
  'Chef': 'a local restaurant', 'Shop Assistant': 'a local shop',
  'Sales Assistant': 'a local shop', 'Office Manager': 'a local office',
  'Receptionist': 'a local office', 'Business Owner': 'their own company'
};
/* Which employer sector in the employer list fits each tenant job title. Titles with no matching sector (shop, kitchen, driving, desk work) use the services sector. */
export const TENANT_TITLE_SECTOR = {
  'Teacher': 'teaching', 'Nurse': 'medicine', 'Accountant': 'finance', 'Engineer': 'engineering', 'Bank Clerk': 'finance', 'Pharmacist': 'pharma',
  'Electrician': 'trades', 'Technician': 'trades', 'Warehouse Worker': 'trades', 'Driver': 'trades',
  'Shop Assistant': 'bpo', 'Sales Assistant': 'bpo', 'Chef': 'bpo', 'Office Manager': 'bpo', 'Receptionist': 'bpo',
  'Company Director': 'finance', 'Senior Banker': 'finance', 'Senior Consultant': 'consulting', 'Business Owner': 'bpo', 'Chief Engineer': 'engineering'
};

/* Find a tenant for a rented-out property. The deposit is posted by
   the caller: through pendingMoves when the monthly tick finds the
   tenant (the settlement posts it, so the month still reconciles),
   or at once when the player lists the property themselves. */
/* v676w - WHO IS ASKING FOR THE HOME, AND WHAT THEY EARN. The player's rule: a tenancy starts only where the rent is at most
   TENANT_MAX_RENT_SHARE (40%) of the tenant's income. So the pool is the board's own pay ladder, filtered to the rungs whose pay
   clears that line, and nothing lifts a wage to fit a rent. Three candidates are offered across that pool - the lowest pay that
   clears, a middle rung, the top - because a list where every name earns the same is not a choice.

   The names and employers are drawn from a seed built out of the home, the month and the rent, not from the life's RNG: the card
   renders on every pass, and a candidate list that changed its names each render would be unreadable. Signing is the only thing
   that touches the life. */
function candidateRng(seed) {
  let x = (seed >>> 0) || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x % 100000) / 100000; };
}
function seedFrom(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i += 1) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* v676af - THE TOP OF THE INCOME DISTRIBUTION, AS HOUSEHOLDS RATHER THAN WAGES. The board stops at the top of the salaried ladder,
   and the top of a country's distribution does not live on a salary at all: it lives on profit. The board's top rung is the anchor
   the realism review sourced for the top one per cent (Egypt 1998: 10,000 to 11,100 EGP a month, and the board's 10,059 sits at the
   bottom of that range, so the board does not move), and the households above it earn a multiple of it: two to ten times, with the
   very top rare. They are few, and they are not always looking, which is why a villa takes months and a flat takes days.

   Built as a second tier off the same seeded candidate machinery as the wage earners: the same seed-from-the-home draw, the same
   names and employers, the same reliability and the same gate. The only difference is where the income comes from and how much of it
   there is. */
export const TOP_TIER_KINDS = [
  { kind: 'a business owner', source: 'profit from their own trading company', title: 'Business Owner' },
  { kind: 'a company director', source: "a share of the company's profit", title: 'Company Director' },
  { kind: 'a senior banker', source: "a partner's share of the year", title: 'Senior Banker' },
  { kind: 'a consultant', source: 'fees from their own practice', title: 'Senior Consultant' }
];
const TOP_TIER_SIZE = 6;
/* The anchor: the country's own top rung, the figure the board was calibrated to. It does not move for this. */
export function countryTopOnePercentNative(S, countryId) {
  return tenantTopPayNative(S, countryId || S.country);
}
/* The households themselves, one set per country per year, seeded so they do not change under the player between two renders. */
/* A tenant is not family: candidates never carry the player's or a
   spouse's family name, so Dana does not become Dana Al-Marri. */
function tenantFamilyNameExcludes(S) {
  const out = new Set();
  if (S?.player?.familyName) out.add(S.player.familyName);
  for (const id of S?.relations?.spouseIds || []) { const sp = S.people?.[id]; if (sp?.familyName) out.add(sp.familyName); }
  return [...out];
}
export function topTierHouseholds(S, countryId) {
  const cid = countryId || S.country;
  const anchor = countryTopOnePercentNative(S, cid);
  if (!(anchor > 0)) return [];
  const rng = candidateRng(seedFrom(`toptier|${cid}|${S.year}`));
  /* the draw must not move when the player's household grows: the names come from the seed alone, never from who is already alive */
  const taken = [];
  const out = [];
  for (let i = 0; i < TOP_TIER_SIZE; i += 1) {
    const k = TOP_TIER_KINDS[i % TOP_TIER_KINDS.length];
    /* ONE HOUSEHOLD AT THE TOP OF THE BAND AND THE REST IN THE BODY OF IT. The top of a distribution is a long tail, not a band: the
       first household each year earns eight to ten times the anchor, the others two to five, and most of those sit near the bottom. */
    const factor = i === 0 ? 8 + 2 * rng() : 2 + 3 * rng() * rng();
    const incomeNative = Math.round(anchor * factor);
    const gender = rng() < 0.5 ? 'm' : 'f';
    const firstName = pickFirstName(cid, gender, rng, taken);
    taken.push(firstName);
    const familyName = pickFamilyName(cid, rng, tenantFamilyNameExcludes(S));
    /* when they are looking: the top household looks in one month of the year, the others in about a quarter of them */
    const lookMonths = [];
    if (i === 0) { const a = 1 + Math.floor(rng() * 12); const b = 1 + Math.floor(rng() * 12); lookMonths.push(a); if (b !== a) lookMonths.push(b); }
    else for (let m = 1; m <= 12; m += 1) if (rng() < 0.25) lookMonths.push(m);
    out.push({
      household: true,
      householdKind: k.kind,
      incomeSource: k.source,
      jobTitle: k.title,
      employer: k.kind === 'a business owner' ? 'their own company' : k.kind === 'a consultant' ? 'their own practice' : 'a firm in the city',
      firstName,
      familyName,
      fullName: `${firstName} ${familyName}`,
      gender,
      age: 38 + Math.floor(rng() * 24),
      incomeNative,
      payLocal: Math.round(convertCurrency(incomeNative, cid, S.country, S.year)),
      reliability: 55 + Math.floor(rng() * 41),
      lookMonths,
      anchorNative: anchor
    });
  }
  return out;
}
/* Who is looking this month: the seeded set above, filtered to the months they are in the market. */
export function topTierLooking(S, countryId) {
  const m = Number(S.month) || 1;
  return topTierHouseholds(S, countryId).filter(h => h.lookMonths.includes(m));
}
/* The most anyone in the country can carry, household or wage earner. The gate reads this, so a home only the top of the
   distribution could take is not called unlettable. */
export function countryTopIncomeNative(S, countryId) {
  const cid = countryId || S.country;
  const anchor = countryTopOnePercentNative(S, cid);
  return Math.max(tenantTopPayNative(S, cid), Math.round(anchor * 10));
}

export function tenantLadder(S, prop) {
  const countryId = prop.country || S.country;
  const rentNative = effectiveMonthlyRentNative(S, prop);
  const need = Math.ceil(rentNative / TENANT_MAX_RENT_SHARE);
  const ladder = countryTenantLadder(S, countryId);
  return { ladder, rentNative, need, fits: ladder.filter(c => c.wage >= need) };
}
export function tenantCandidateList(S, prop, n = 3) {
  const countryId = prop.country || S.country;
  const { fits, rentNative, need } = tenantLadder(S, prop);
  if (!fits.length) {
    /* v676af - NO WAGE EARNER CAN CARRY THIS RENT, so the home waits for a household at the top of the distribution: only those
       looking this month, and only those whose income actually carries the rent. An empty list here is not a broken market, it is
       nobody in that tier looking yet, and the card says so. */
    const lookers = topTierLooking(S, countryId).filter(h => h.incomeNative >= need);
    return lookers.slice(0, n).map(h => ({
      ...h,
      wageNative: h.incomeNative,
      rentNative,
      rentSharePct: Math.round((rentNative / h.incomeNative) * 100)
    }));
  }
  const byWage = new Map();
  for (const c of fits) if (!byWage.has(c.wage)) byWage.set(c.wage, c);
  const wages = [...byWage.keys()].sort((a, b) => a - b);
  const picks = wages.length === 1 ? [0]
    : wages.length === 2 ? [0, 1]
      : [0, Math.floor((wages.length - 1) / 2), wages.length - 1];
  const rng = candidateRng(seedFrom(`${prop.id}|${S.year}|${S.month}|${rentNative}`));
  const taken = Object.values(S.people || {}).filter(x => x && x.alive !== false).map(x => x.firstName);
  return picks.slice(0, n).map(i => {
    const c = byWage.get(wages[i]);
    const gender = rng() < 0.5 ? 'm' : 'f';
    const firstName = pickFirstName(countryId, gender, rng, taken);
    taken.push(firstName);
    /* A tenant is not family: never hand them the player's or a spouse's
       surname, which read as the same household name churning through tenants. */
    const familyName = pickFamilyName(countryId, rng, [firstName, ...tenantFamilyNameExcludes(S)]);
    const sectorList = tenantEmployersFor(countryId, TENANT_TITLE_SECTOR[c.baseTitle || c.title], S.year);
    /* Batch46: no consulting employers on the UK list meant the pool
       fell back to every sector, so the consultant worked at a
       hospital. No employer in the job's own sector: plain words. */
    const plain = TENANT_PLAIN_WORKPLACE[c.baseTitle || c.title];
    const employer = plain || sectorList[Math.floor(rng() * Math.max(1, sectorList.length))]
      || 'a local employer';
    /* v676y - TWO ACCOUNTANTS AT TWO BANKS ARE NOT THE SAME SALARY. The board wage is the rung's floor; the employer and the person
       each carry a premium on it, so the same title at two employers differs and the list stops reading as one number copied out.
       The premium is never negative, so a rung that clears the 40% line still clears it after the draw. */
    const premium = 1 + 0.3 * rng();
    const wage = Math.max(1, Math.round(c.wage * premium));
    return {
      jobTitle: c.title,
      lvl: c.lvl,
      wageNative: wage,
      payLocal: Math.round(convertCurrency(wage, countryId, S.country, S.year)),
      firstName,
      familyName,
      fullName: `${firstName} ${familyName}`,
      gender,
      age: 24 + Math.floor(rng() * 32),
      employer,
      reliability: 35 + Math.floor(rng() * 61),
      rentNative,
      rentSharePct: Math.round((rentNative / wage) * 100)
    };
  });
}
/* The candidates stay on the life between the click that asks and the click that signs, so the names on the button are the names
   that move in. A new month makes the old list stale: the rent may have moved, so the list is rebuilt from the new month. */
export function tenantSearchFor(S, prop) {
  const st = S?.housing?.tenantSearch?.[prop?.id];
  if (!st || st.year !== S.year || st.month !== S.month) return null;
  return Array.isArray(st.list) && st.list.length ? st : null;
}
/* Batch58 playtest: the tenant routes did not read the sale state
   the flat and shop rows already refuse on. Candidates asked about
   an empty villa, the villa was then listed and sold, and signing
   a candidate still moved a tenant in and took the deposit before
   it closed — a tenant the buyer never agreed to. The monthly
   search signed one into a listed or sold empty home the same
   way. One refusal, read by the search and by the signing writer
   every route goes through; calling the sale off opens it again. */
function newTenantRefusal(S, prop) {
  if (prop && Number(prop.conditionPct ?? 100) < CONDITION_UNLETTABLE_PCT) return `${prop.name} is at ${Math.round(Number(prop.conditionPct) || 0)}% condition, below ${CONDITION_UNLETTABLE_PCT}%. Repair it back to at least ${CONDITION_UNLETTABLE_PCT}% before anyone will rent it.`;
  const building = prop?.isUnit ? buildingOfUnit(S, prop) : null;
  const converting = convertingBlocker(S, prop, building);
  if (converting) return { ok: false, msg: converting };
  if (prop?.salePending) return { ok: false, msg: `${prop.unitLabel || prop.name} ${saleStatePhrase(prop)}. A new tenant cannot sign now. Nothing was signed.` };
  if (building?.salePending) return { ok: false, msg: `The whole building ${saleStatePhrase(building)}. A new tenant cannot sign now. Nothing was signed.` };
  return null;
}
export function openTenantSearch(S, prop) {
  ensureExtendedState(S);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const L = normalizeLandlordState(S, prop);
  if (L.tenant) return { ok: false, msg: `${prop.name} already has a tenant (${L.tenant.name}).` };
  if (Number(prop.conditionPct ?? 100) < CONDITION_UNLETTABLE_PCT) return { ok: false, msg: `${prop.name} is at ${Math.round(Number(prop.conditionPct) || 0)}% condition, below ${CONDITION_UNLETTABLE_PCT}%. Repair it back to at least ${CONDITION_UNLETTABLE_PCT}% before anyone will rent it.` };
  const saleRefusal = newTenantRefusal(S, prop);
  if (saleRefusal) return saleRefusal;
  if (L.depositSettlement?.status === 'pending') return { ok: false, msg: 'Settle the previous deposit before finding a new tenant.' };
  if (prop.tenantMode === 'short_term') return { ok: false, msg: 'Holiday guests take short stays, not a named long-term tenant. Switch to a long-term lease first.' };
  const afford = rentAffordability(S, prop);
  if (!afford.affordable) {
    return { ok: false, msg: `No tenant in ${countryNameInSentence(afford.countryName)} can pay ${formatMoney(afford.rentLocal, S.country)} a month for ${prop.name}: the home is priced above the local market.` };
  }
  const list = tenantCandidateList(S, prop);
  if (!list.length) {
    const cObj = getCountry(prop.country || S.country);
    const need = tenantPayNeededNative(S, prop);
    /* v676af - A RENT ONLY THE TOP OF THE DISTRIBUTION CAN CARRY IS NOT UNLETTABLE, IT IS SLOW. The household that could take it is
       not looking this month, and the sentence says that rather than claiming nobody in the country earns enough. */
    if (afford.carriedBy === 'household') {
      return { ok: false, msg: `Nobody earning the ${formatMoney(Math.round(convertCurrency(need, prop.country || S.country, S.country, S.year)), S.country)} a month this home needs is looking in ${countryNameInSentence(cObj.name)} this month. A home at ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)} a month waits for the household that can carry it; ask again next month.` };
    }
    return { ok: false, msg: `Nobody in ${countryNameInSentence(cObj.name)} earns the ${formatMoney(Math.round(convertCurrency(need, prop.country || S.country, S.country, S.year)), S.country)} a month that ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)} rent would need to be ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of their pay.` };
  }
  S.housing.tenantSearch = S.housing.tenantSearch || {};
  S.housing.tenantSearch[prop.id] = { year: S.year, month: S.month, rentNative: effectiveMonthlyRentNative(S, prop), list };
  return { ok: true, msg: `${list.length} people asked about ${prop.name}.`, list };
}
export function closeTenantSearch(S, prop) {
  if (S?.housing?.tenantSearch && prop?.id) delete S.housing.tenantSearch[prop.id];
  return { ok: true, msg: 'Search closed.' };
}
/* The one place a tenancy starts: the gate is re-read here, so a rent that moved after the list was drawn cannot slip through. */
export function signTenant(S, prop, cand, opts = {}) {
  ensureExtendedState(S);
  const L = normalizeLandlordState(S, prop);
  if (L.tenant) return { ok: false, msg: `${prop.name} already has a tenant (${L.tenant.name}).` };
  const saleRefusal = newTenantRefusal(S, prop);
  if (saleRefusal) return saleRefusal;
  const countryId = prop.country || S.country;
  const rentNative = effectiveMonthlyRentNative(S, prop);
  const need = rentNative / TENANT_MAX_RENT_SHARE;
  if (!(cand.wageNative >= need)) {
    return { ok: false, msg: rentOverLineSentence(S, prop, { name: cand.fullName, rentLocal: effectiveMonthlyRentLocal(S, prop), payLocal: Number(cand.payLocal) > 0 ? cand.payLocal : Math.round(convertCurrency(cand.wageNative, countryId, S.country, S.year)) }) };
  }
  const jobTitle = cand.jobTitle;
  const employer = cand.employer;
  const incomeNative = cand.wageNative;
  const incomeLocal = cand.payLocal;
  const reliability = cand.reliability;
  const person = createPerson(S, {
    role: 'tenant',
    relationLabel: 'Tenant',
    nationality: countryId,
    residenceCountry: countryId,
    city: prop.city || S.city,
    age: cand.age,
    gender: cand.gender,
    firstName: cand.firstName,
    familyName: cand.familyName,
    jobTitle,
    employer,
    monthlyIncomeNative: incomeNative,
    affection: randInt(S, 55, 80),
    respect: randInt(S, 55, 80),
    trust: randInt(S, 55, 80)
  });
  person.traits.reliability = reliability;
  person.career.wageModel = 1;
  /* v676af - the card says which kind of household took the home, and it keeps saying it after they have signed */
  if (cand.household) {
    person.career.incomeSource = 'profit';
    person.career.householdKind = cand.householdKind;
    person.career.householdSource = cand.incomeSource;
  }
  if (!S.people) S.people = {};
  S.people[person.id] = person;

  const law = evictionLawFor(countryId, S.year);
  const depositMonths = law.depositMonths;
  const depositNative = Math.round(rentNative * depositMonths);
  const depositLocal = Math.round(convertCurrency(depositNative, countryId, S.country, S.year));
  L.tenant = {
    personId: person.id,
    name: person.fullName,
    jobTitle,
    employer,
    /* v676bc - the person holds the pay; the tenancy keeps no player-currency copy of it. */
    householdKind: cand.householdKind || null,
    incomeSource: cand.household ? 'profit' : 'wage',
    reliability,
    relationship: randInt(S, 55, 80),
    monthsHere: 0,
    lateMonths: 0,
    arrearsLocal: 0,
    arrearsNoted: false,
    jobLost: false,
    graceMonthsLeft: 0,
    eviction: null
  };
  /* v617 - THE DEPOSIT IS THE RENT IT WAS TAKEN AGAINST. */
  if (S.housing) S.housing.depositLiabilityNoted = true;
  L.deposit = { months: depositMonths, amountLocal: depositLocal, country: S.country, rentAtSigningLocal: Math.round(convertCurrency(rentNative, countryId, S.country, S.year)), held: true, returnedLocal: 0, keptLocal: 0 };
  /* v676dp - THE LEASE RECORDS THE RENT THE TERM WAS SIGNED AT. It held only the rent in force, so a deposit taken years earlier could
     not be checked against anything: Luke's 93,715 and Sophie's 4,308 sat on either side of today's rent with no record of what
     either tenancy was let at, and the question was unanswerable rather than wrong. From here a new tenancy carries both figures. */
  L.lease = { termMonths: 12, monthsLeft: 12, count: (L.lease?.count || 0) + 1, renewalOffered: false, rentNative: Math.round(rentNative), signedYear: S.year,
    signedRentNative: Math.round(rentNative), signedRentLocal: Math.round(convertCurrency(rentNative, countryId, S.country, S.year)) };
  writeRentInForce(S, prop, Math.round(rentNative)); /* v676aw - the stored rent is the rent signed */
  if (prop.rentStaleValue) delete prop.rentStaleValue;
  L.voidMonths = 0;
  L.noticeToLeave = null;
  const depositLabel = `Deposit from ${person.fullName}, ${prop.name} (${depositMonths} ${depositMonths === 1 ? "month's" : "months'"} rent, held)`;
  if (opts.postNow) {
    walletMove(S, depositLocal, `${depositLabel} — held for the tenant, not income`, 'tenant_deposit');
  } else {
    /* P4 item 4 - A HELD DEPOSIT IS NOT INCOME. */
    L.pendingMoves.push({ amount: depositLocal, label: depositLabel, bucket: 'deposit' });
  }
  /* Batch45 playtest: an office tenant "moved in" like a home tenant.
     Nobody lives in an office; they take it to work from. */
  const office = prop.kind === 'office' || prop.shape === 'office';
  recordJournal(S, office
    ? `${person.fullName} took ${prop.name} on a lease as your office tenant, ${jobTitle} at ${employer}, earning ${formatMoney(incomeLocal, S.country)}/month. They paid ${formatMoney(depositLocal, S.country)} deposit (${depositMonths} ${depositMonths === 1 ? "month's" : "months'"} rent) and the lease runs 12 months at ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)}/month.`
    : `${person.fullName} moved into ${prop.name} as your tenant, ${jobTitle} at ${employer}, earning ${formatMoney(incomeLocal, S.country)}/month. They paid ${formatMoney(depositLocal, S.country)} deposit (${depositMonths} ${depositMonths === 1 ? "month's" : "months'"} rent) and the lease runs 12 months at ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)}/month.`, 'money');
  return {
    ok: true,
    msg: office
      ? `${person.fullName} took the office, ${jobTitle} at ${employer}. Deposit ${formatMoney(depositLocal, S.country)} held.`
      : `${person.fullName} moved in, ${jobTitle} at ${employer}. Deposit ${formatMoney(depositLocal, S.country)} held.`,
    tenant: L.tenant, depositLocal
  };
}
export function signTenantCandidate(S, prop, index = 0, opts = {}) {
  const search = tenantSearchFor(S, prop);
  const cand = search?.list?.[index];
  if (!cand) return { ok: false, msg: 'That candidate is no longer asking about this home.' };
  const r = signTenant(S, prop, cand, opts);
  if (r.ok) closeTenantSearch(S, prop);
  return r;
}
/* Find a tenant for a rented-out property. The deposit is posted by
   the caller: through pendingMoves when the monthly tick finds the
   tenant (the settlement posts it, so the month still reconciles),
   or at once when the player lists the property themselves. */
export function findTenant(S, prop, opts = {}) {
  ensureExtendedState(S);
  const L = normalizeLandlordState(S, prop);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  if (L.tenant) return { ok: false, msg: `${prop.name} already has a tenant (${L.tenant.name}).` };
  if (L.depositSettlement?.status === 'pending') return { ok: false, msg: 'Settle the previous deposit before finding a new tenant.' };
  if (prop.tenantMode === 'short_term') {
    return { ok: false, msg: 'Holiday guests take short stays, not a named long-term tenant. Switch to a long-term lease first.' };
  }
  const countryId = prop.country || S.country;
  const afford = rentAffordability(S, prop);
  if (!afford.affordable) {
    return { ok: false, msg: `No tenant in ${countryNameInSentence(afford.countryName)} can pay ${formatMoney(afford.rentLocal, S.country)} a month for ${prop.name}: the home is priced above the local market.` };
  }
  const list = tenantCandidateList(S, prop);
  if (!list.length) {
    const need = tenantPayNeededNative(S, prop);
    if (afford.carriedBy === 'household') {
      return { ok: false, msg: `Nobody earning the ${formatMoney(Math.round(convertCurrency(need, countryId, S.country, S.year)), S.country)} a month this home needs is looking in ${countryNameInSentence(afford.countryName)} this month. A home at ${formatMoney(afford.rentLocal, S.country)} a month waits for the household that can carry it; ask again next month.` };
    }
    return { ok: false, msg: `Nobody in ${countryNameInSentence(afford.countryName)} earns the ${formatMoney(Math.round(convertCurrency(need, countryId, S.country, S.year)), S.country)} a month that ${formatMoney(afford.rentLocal, S.country)} rent would need to be ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of their pay.` };
  }
  const cand = list[Math.floor(rand(S) * list.length)];
  return signTenant(S, prop, cand, opts);
}

/* ------------------------------------------------------------------ *
   The monthly landlord tick — called from the settlement's §8 loop
   for EVERY property (so condition and market value move even while
   a home sits empty), but tenant rolls only run on rented-out
   long-term homes. NEVER moves cash: money goes through
   pendingMoves, which the settlement posts.
   ------------------------------------------------------------------ */
export function tickLandlordMonth(S, prop, rentInForceNative) {
  if (!prop || typeof prop !== 'object') return;
  const L = normalizeLandlordState(S, prop);
  /* v676ck - THE GRACE AS IT STOOD WHEN THE MONTH OPENED. The work block below spends one of the three months the player gave
     before the lease-end block reads it, so the month that used the last one ended the tenancy in the same tick: "3 months"
     ran for two, and the month a tenant found work inside the grace ended it too, because the job clears graceMonthsLeft. The
     count at the top of the month is the one the lease end must answer to. */
  const graceAtEntry = Number(L.tenant && L.tenant.graceMonthsLeft) || 0;
  /* P4(a) - A LEASE FROM AN OLDER SAVE HAS NO SIGNED RENT ON IT, and the rent in force re-priced itself as the market moved: on his
     save the villa's rent fell from the 63,624 the diary says he renewed at to 32,657 without a word. It is frozen here, at the top
     of the tick, at the rent the month has just charged - before condition decay and the market cycle move the number the formula
     would return later in this same tick. One line, once per lease. */
  freezeLegacyLeaseRent(S, prop, rentInForceNative);
  tickPropertyMarketMonth(S);

  /* Condition falls when nobody maintains the place: faster while
     rented out, slower while empty or lived in. */
  const decay = prop.rentedOut ? 0.6 : 0.3;
  const condBefore = Number(prop.conditionPct ?? 100);
  prop.conditionPct = Math.max(CONDITION_FLOOR_PCT, Math.round((condBefore - decay) * 10) / 10);
  L.monthsSinceMaintenance += 1;
  /* P4 item 7 - the drift itself stays on the card; the two moments it changes meaning are said, once each, and re-armed when a repair
     lifts the home back above them. */
  if (prop.conditionPct >= CONDITION_CUE_PCT) L.conditionLowNoted = false;
  if (condBefore >= CONDITION_CUE_PCT && prop.conditionPct < CONDITION_CUE_PCT && !L.conditionLowNoted) {
    L.conditionLowNoted = true;
    const rentNow = Math.round(convertCurrency(marketMonthlyRentNative(S, prop), prop.country || S.country, S.country, S.year));
    const saleShare = Math.round((0.72 + (prop.conditionPct / 100) * 0.28) * 100);
    recordJournal(S, `${prop.name} has slipped under ${CONDITION_CUE_PCT}% condition, the point where a home starts to cost you. At this shape it lets for about ${aboutMoney(rentNow, S.country)} a month and sells for about ${saleShare}% of its worth. Repairs come more often. Keep it in good shape from the Real Estate tab.`, 'housing');
  }
  if (condBefore >= CONDITION_UNLETTABLE_PCT && prop.conditionPct < CONDITION_UNLETTABLE_PCT && !L.conditionFloorNoted) {
    L.conditionFloorNoted = true;
    recordJournal(S, `${prop.name} has fallen below ${CONDITION_UNLETTABLE_PCT}% condition (${Math.round(prop.conditionPct)}%). It cannot be let until you repair it back to at least ${CONDITION_UNLETTABLE_PCT}%, and it will keep falling toward ${CONDITION_FLOOR_PCT}% if you leave it. Repair it from the Real Estate tab.`, 'housing');
  }
  if (prop.conditionPct >= CONDITION_UNLETTABLE_PCT) L.conditionFloorNoted = false;

  /* v518 - the value of a home is money from the year it was bought, and only the market cycle moved it, so a home
     bought in 2026 was still 2026 money in 2035 and sold for it. It now follows the country's own house-price curve
     from the year the clock started on this holding (valueYear) to the year being played, times the cycle.
     The base is captured once, with the cycle divided out, so loading this build never moves the number on the card:
     a home with no recorded year starts its clock at the year it is first seen, and grows from there. */
  const market = marketStateFor(S, prop.country || S.country);
  const cid = prop.country || S.country;
  if (!Number(prop.valueYear)) prop.valueYear = S.year;
  if (!(Number(prop.valueBaseLocal) > 0)) prop.valueBaseLocal = Math.round((Number(prop.valueInPlayerMoney) || 0) / (market.priceIndex || 1));
  const fromHouse = housePriceFactor(cid, prop.valueYear) || 1;
  const toHouse = housePriceFactor(cid, S.year) || 1;
  /* The district index is a RENT signal, not a capital one: it no longer writes the
     home's value. Capital follows the house-price history in propertyValue.js, the one
     owner of that number. */
  prop.marketIndexLocal = Math.round(Number(prop.valueBaseLocal) * (toHouse / fromHouse) * market.priceIndex);

  /* One owner for the market rent: the derived figure is written into the field the property screens read, so no screen
     prints a stored rent the lease does not charge. */
  /* v645 - the stored figure is the rent the tenant is charged: written from effectiveMonthlyRentNative, the one owner, so no screen or
     income line can read a pre-condition, pre-cycle number as "the rent". */
  writeRentInForce(S, prop, effectiveMonthlyRentNative(S, prop));
  /* what the home would let for now, kept apart from the rent in force so a renewal can state both */
  prop.marketRentNative = marketMonthlyRentNative(S, prop);

  /* v646 - A CHANGE IN THE RENT THAT PAYS THE PLAYER IS ALWAYS TOLD, and only a real one: the rent moves by LET_RENT_NOTE_PCT or more
     from last month's (market, condition or the cycle), and the line names both figures. v676ad deleted the second line this comment
     used to describe, the "changes from X a month to Y" sentence, because the change it announced had not happened. */
  if (prop.rentedOut && prop.id !== S.housing?.currentHomeId && (L.tenant || prop.tenantMode === 'short_term')) {
    const effNative = effectiveMonthlyRentNative(S, prop);
    const prevNative = Number(L.lastRentNative) || 0;
    const toLocal = (n) => Math.round(convertCurrency(n, prop.country || S.country, S.country, S.year));
    if (prevNative > 0 && Math.abs(effNative - prevNative) / prevNative >= LET_RENT_NOTE_PCT / 100) {
      const pct = Math.round(((effNative - prevNative) / prevNative) * 100);
      recordJournal(S, `The rent on ${prop.name} ${effNative > prevNative ? 'rose' : 'fell'} from ${formatMoney(toLocal(prevNative), S.country)} to ${formatMoney(toLocal(effNative), S.country)} a month (${pct > 0 ? '+' : ''}${pct}%).`, 'money');
    }
    /* v676ad - THE FALSE "changes from X a month to Y" SENTENCE IS GONE, AND NOTHING REPLACES IT. It announced a rent change on a
       home whose lease never moved: the number it quoted was a stored field the tick had just rewritten, so the sentence was the
       rewrite talking about itself. A sentence that announces a change that did not happen is a lie, and no wording fixes a lie. */
    L.lastRentNative = effNative;
  }

  /* v646 - THE AFFORDABILITY CEILING GATES LETTING ONLY (findTenant). It never ends a tenancy that exists: a tenant who is paying is not
     sent away by a test the player never sees. If a tenancy now fails it, it runs to the end of its lease and is not renewed (see the
     lease-end block), and the player is told once, with the months left. */
  if (L.tenant && !L.ceilingNoted && !rentAffordability(S, prop).affordable) {
    L.ceilingNoted = true;
    const q = rentAffordability(S, prop);
    /* v676x - IT SAID "IT WILL NOT BE RENEWED", WHICH IS NO LONGER THE RULE AND WAS NEVER THE WHOLE TRUTH: a sitting tenant who pays
       can renew while they can carry the rent, even where no new tenant in the country could take the home on. What the renewal
       card settles is the tenancy the pay cannot carry, and that is said in the card's own words. */
    recordJournal(S, `The rent on ${prop.name}, ${formatMoney(q.rentLocal, S.country)} a month, is more than any new tenant in ${countryNameInSentence(q.countryName)} could pay. ${L.tenant.name} stays as long as they pay it; if the rent is more than they earn, the renewal card settles it at the lease end.`, 'money');
  }
  /* A cheap fix can break again, lived in, tenanted or empty. */
  for (const d of L.damage) {
    if (d.status === 'cheap-fixed' && rand(S) < 0.5) {
      d.status = 'open';
      d.costLocal = Math.round(d.costLocal * 0.9);
      recordJournal(S, `The cheap fix on ${d.label.toLowerCase()} at ${prop.name} has failed. It needs doing properly this time (${formatMoney(d.costLocal, S.country)}).`, 'housing');
    }
  }
  /* Home accidents happen whether you live there, a tenant does, or
     the home stands empty. That is what the cover is for. */
  rollHomeAccident(S, prop);
  if (!prop.rentedOut || prop.id === S.housing?.currentHomeId || prop.tenantMode === 'short_term') return;

  /* --- Void: no tenant, no rent, still bills. Search each month. --- */
  if (!L.tenant) {
    L.voidMonths += 1;
    if (rand(S) < 0.55) findTenant(S, prop);
    return;
  }
  const t = L.tenant;
  t.monthsHere += 1;
  if (L.lease.monthsLeft > 0) L.lease.monthsLeft -= 1;
  /* v676t - ONE MONTH AHEAD, NAMING THE TENANT AND THE PLACE. The lease used to run out in silence and the only word was the
     card that appeared on the day. The month the lease falls to one month left is the month before it ends, so that is where
     the warning goes, with the same M/YYYY close the card will print. One per lease term, keyed by the term count. */
  if (L.lease.monthsLeft === 1 && L.lease.expiryWarnedFor !== L.lease.count) {
    L.lease.expiryWarnedFor = L.lease.count;
    const dueIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1) + 1;
    const dueYear = Math.floor((dueIdx - 1) / 12);
    const dueMonth = ((dueIdx - 1) % 12) + 1;
    recordJournal(S, `${t.name}'s lease on ${prop.name} ends next month. Answer before ${MONTH_NAMES[dueMonth - 1]} ${dueYear} closes, or they leave.`, 'housing');
  }

  /* --- Eviction countdown (started by the player, at a real cost). --- */
  if (t.eviction) {
    t.eviction.monthsLeft -= 1;
    if (t.eviction.monthsLeft <= 0) {
      const arrears = tenantArrearsLocal(S, prop, t);
      /* v676cm - THE EVICTED TENANT'S DEBT STAYS A DEBT. The court line has always promised the leftover "stays on your books as money
         they owe you", and nothing wrote it: the tenancy was dropped and the balance went with it, so the Finance row, its Request
         repayment button and its Write it off button all disappeared with the tenant, and net worth lost the debt the diary said it
         kept. The balance moves onto the rent-debt record BEFORE the tenancy is dropped, so a former tenant's debt is the same kind
         of record as one who left at a lease end: visible, collectable, writable off, and counted at what they actually hold. */
      if (arrears > 0) ensureTenancyReceivable(S, prop, t, arrears);
      const covered = Math.min(arrears, L.deposit.held ? L.deposit.amountLocal : 0);
      if (covered > 0) collectTenancyArrears(S, prop, t, covered);
      const remainder = Math.max(0, (L.deposit.held ? L.deposit.amountLocal : 0) - covered);
      if (remainder > 0) {
        L.pendingMoves.push({
          amount: -remainder,
          label: `Deposit returned to ${t.name} after forcing out from ${prop.name} (deposit covered ${formatMoney(covered, S.country)} of ${formatMoney(arrears, S.country)} late payments)`,
          bucket: 'housing'
        });
      }
      L.deposit.held = false;
      L.deposit.returnedLocal = remainder;
      L.deposit.keptLocal = covered;
      recordJournal(S, `The court forced out ${t.name} from ${prop.name} after ${t.eviction.months} months. The deposit covered ${formatMoney(covered, S.country)} of the ${formatMoney(arrears, S.country)} owed in rent; the ${formatMoney(Math.max(0, arrears - covered), S.country)} left stays on your books as money ${t.name} owes you. The ${homeNoun(prop)} is empty. Find a new tenant.`, 'money');
      releaseTenantShopJob(S, prop, t); /* v676ci - the shop stops paying her when the tenancy ends */
      L.tenant = null;
      L.voidMonths = 0;
      L.lease = { termMonths: 12, monthsLeft: 12, count: L.lease.count, renewalOffered: false };
    }
    return; // an evicted tenant pays nothing while the case runs
  }

  /* --- Weak14-C: notice to leave runs down; rent was due all along
     (landlordRentForMonth never paused for it), and the deposit
     settles on the month they actually go. --- */
  if (L.noticeToLeave && !t.eviction) {
    L.noticeToLeave.monthsLeft -= 1;
    if (L.noticeToLeave.monthsLeft <= 0) {
      const offMarket = !!L.noticeToLeave.offMarket;
      L.noticeToLeave = null;
      endTenancy(S, prop, 'the notice you gave them ran out');
      if (offMarket) { prop.rentedOut = false; prop.tenantMode = 'long_term'; writeStoredRent(S, prop); }
      return;
    }
  }

  /* --- Job loss: the tenant stops being able to pay. --- */
  /* v676ci - A JOB AT HIS OWN SHOP IS NOT LOST TO A DICE ROLL. The roll would zero her pay and leave her staff row on the
     payroll, two writers for one employment. That job ends when he ends it, or when the tenancy does. */
  if (!t.jobLost && !t.hiredShopId && rand(S) < 0.015) {
    t.jobLost = true;
    t.graceMonthsLeft = 0;
    const person = S.people?.[t.personId];
    if (person) person.career.monthlyIncomeNative = 0;
    recordJournal(S, `${t.name}, your tenant at ${prop.name}, lost their job at ${t.employer}. They cannot pay the full rent now. Give them time to find work, or start forcing them out.`, 'money');
    queueScene(S, decorateLandlordScene(S, {
      key: `tenant_job_${prop.id}_${S.year}_${S.month}`,
      category: 'money',
      title: `Your tenant lost their job. ${prop.name}`,
      text: `${t.name} (${t.jobTitle} at ${t.employer}) lost their job and cannot pay the ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)} monthly rent in full. They owe nothing yet, but next month's rent will fall short. Giving them time costs you the shortfall each month; forcing out costs ${formatMoney(Math.round(effectiveMonthlyRentLocal(S, prop) * evictionLawFor(prop.country || S.country, S.year).costRentMonths), S.country)} in court costs and takes ${leaseNoticeMonths(S, prop) + evictionLawFor(prop.country || S.country, S.year).courtMonths} months, during which they pay nothing.`,
      choices: [
        { label: 'Give them 3 months to find work (they pay what they can; you cover the shortfall)', effect: () => giveTenantTime(S, prop.id) },
        { label: 'Give them 1 month to find work, then decide again', effect: () => giveTenantTime(S, prop.id, 1) },
        { label: `Start forcing out (${formatMoney(Math.round(effectiveMonthlyRentLocal(S, prop) * evictionLawFor(prop.country || S.country, S.year).costRentMonths), S.country)}, ${leaseNoticeMonths(S, prop) + evictionLawFor(prop.country || S.country, S.year).courtMonths} months, no rent while it runs)`, effect: () => startEviction(S, prop.id) }
      ]
    },{kind:'job',propId:prop.id,tenantId:t.personId}));
  }

  /* --- Work: an out-of-work tenant keeps looking every month, whether or not you gave them time. --- */
  if (t.jobLost && !t.eviction) {
    const givenTime = t.graceMonthsLeft > 0;
    if (rand(S) < RETURN_TO_WORK_MONTHLY) {
      const employers = tenantEmployersFor(prop.country || S.country, null, S.year);
      const newEmployer = employers.length ? employers[Math.floor(rand(S) * employers.length)] : t.employer;
      const incomeNative = Math.round(boardWageFor(prop.country || S.country, S.year, t.jobTitle) || (S.people?.[t.personId]?.career?.previousIncomeNative) || 0);
      t.jobLost = false;
      const graceWasRunning = Number(t.graceMonthsLeft) > 0;
      t.graceMonthsLeft = 0;
      /* v676ct - THE GRACE ENDS EARLY AND SAYS SO. A tenant who finds work inside the three months you gave them has no grace left
         to run, which is right, but the card simply stopped printing the countdown and the diary never said why: the player read
         it as a countdown that jumped from 3 to 0. The tenancy keeps the fact - which month, and where they went - so the card can
         print it after the tick, and the diary line below says the time ended here and what comes next. */
      if (graceWasRunning) t.graceEndedEarly = { year: S.year, month: S.month, reason: 'work', employer: newEmployer };
      /* v676ck - THE GRACE ENDS WITH A MONTH TO ANSWER, NOT WITH THE DOOR. A tenant who found work inside the three months had
         her grace cleared and the renewal clock, which had been held all along, expired in that same tick: the tester's tenant
         started at Linklaters and was out of the home in the month she started. The deadline restarts the month the grace ends. */
      if (graceWasRunning && L.lease) L.lease.renewalFresh = true;
      t.employer = newEmployer;
      /* v676bc - no player-currency copy is written here any more: the person holds the one pay figure. */
      const person = S.people?.[t.personId];
      if (person) {
        person.career.employer = newEmployer;
        person.career.monthlyIncomeNative = incomeNative;
      }
      t.relationship = clamp(t.relationship + 8);
      /* P4 item 3 - THE LINE CLAIMED THE RENT WAS BEING PAID AGAIN AND THE MONTHS AFTER IT CONTRADICTED IT. On his save it was written
         in August 1996; she missed the rent three times over the following months with nothing said, while the card's late payments
         climbed from 6 to 9. The line now states what the job does to the rent (their pay covers it, or it does not) and names the back
         rent a new job does not clear. A miss is said on its own line, when it happens (landlordRentForMonth). */
      const rentNowLocal = effectiveMonthlyRentLocal(S, prop);
      const payLocal = tenancyOverLine(S, prop, t).payLocal; /* v676bc - the person's pay, not the tenancy's copy */
      const owedNowLocal = tenantArrearsLocal(S, prop, t); /* ship a - the arrears are one receivable, read through one reader */
      const backRent = owedNowLocal > 0 ? ` The ${formatMoney(owedNowLocal, S.country)} of back rent is still owed.` : '';
      const endedNote = graceWasRunning ? ' The time you gave them ended here: they found work inside it, so the lease decision is due this month.' : '';
      recordJournal(S, payLocal >= rentNowLocal
        ? `${t.name} found a new job at ${newEmployer}. Their pay covers the ${formatMoney(rentNowLocal, S.country)} rent on ${prop.name} again from this month.${backRent}${givenTime ? ' Giving them time paid off.' : ''}${endedNote}`
        : `${t.name} found a new job at ${newEmployer}, but ${formatMoney(payLocal, S.country)} a month does not cover the ${formatMoney(rentNowLocal, S.country)} rent on ${prop.name}, so expect the rent to fall short.${backRent}${endedNote}`, 'money');
    } else if (givenTime) {
      t.graceMonthsLeft -= 1;
      if (t.graceMonthsLeft === 0) {
        if (L.lease) L.lease.renewalFresh = true; /* v676ck - the month the grace runs out starts a fresh deadline, it does not end the tenancy */
        recordJournal(S, `${t.name} still has no job after the 3 months you gave them at ${prop.name}. The late payments stand at ${formatMoney(tenantArrearsLocal(S, prop, t), S.country)}, give them more time, or start forcing them out.`, 'money');
      }
    }
  }

  /* --- Lease end: the player chooses, the tenant answers. --- */
  /* P4(c) - A RENEWAL LEFT UNANSWERED USED TO FREEZE THE LEASE AT 0 MONTHS FOR EVER: his save has two of them, four months on, with
     the card still reading "0 months left". The answer is now awaited for one further month, said on the card, and if it does not
     come the tenant leaves and the home goes void, with a line. */
  if (L.lease.renewalOffered && L.lease.monthsLeft <= 0) {
    const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
    /* v676bc - TIME GIVEN IS TIME. The unanswered-renewal countdown ran straight through the three months the player had just
       granted, so a grace that promised three months emptied the home in one. While grace or an eviction runs the clock is
       held at this month, never advanced, which is what the renewal card's own guard already assumed. */
    if (L.tenant && (L.tenant.eviction || Number(L.tenant.graceMonthsLeft) > 0 || graceAtEntry > 0)) {
      L.lease.renewalWaitFrom = nowIdx;
    } else if (L.lease.renewalFresh) {
      /* the month the grace ended: the clock starts here, so the player has this month to answer the card that comes with it */
      L.lease.renewalFresh = false;
      L.lease.renewalWaitFrom = nowIdx;
    } else if (!L.lease.renewalWaitFrom) {
      L.lease.renewalWaitFrom = nowIdx;
    } else if (nowIdx > L.lease.renewalWaitFrom) {
      /* v676ck - THE LINE NAMED A DECISION THE PLAYER HAD MADE. The tester gave a tenant three months, the Gazette printed the
         receipt, and a month later the diary said the renewal "went unanswered" - a reason for a question that had been
         answered. The lease records that time was given, so the line says what actually ran out. */
      endTenancy(S, prop, L.lease.timeGiven ? 'the time you gave them ran out with no new renewal' : 'the renewal went unanswered');
      return;
    }
  }
  if (L.lease.monthsLeft <= 0 && !L.lease.renewalOffered && !L.noticeToLeave) {
    /* v676x - THE LEASE END IS THE CARD'S DECISION, NOT THE TICK'S. v646 ended an impossible tenancy here, with a line, before the
       player ever saw a choice. The card now carries it (leaseRenewalScene), so the lease end opens the offer and the player decides
       between letting them go and selling with them in place. A lease that has already ended gets the same card on the next render. */
    L.lease.renewalOffered = true;
    /* v676t - a fresh term starts with no answer on file (see reconcileLeaseRenewalScenes for why the mark can outlive its term). */
    if (S.housing.landlordSceneReplies) delete S.housing.landlordSceneReplies[`lease_renew_${prop.id}_${L.lease.count}`];
    /* v676t - the answer is due by this month's close: the clock starts when the offer is made, not a month later, so the
       card can print a date that is true from the first time he reads it. */
    L.lease.renewalWaitFrom = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
    queueScene(S, leaseRenewalScene(S, prop));
  }

  /* --- Damage: something breaks. --- */
  const damageChance = (prop.conditionPct ?? 100) < 60 ? 0.04 : 0.02;
  if (rand(S) < damageChance) {
    const spec = DAMAGE_TYPES[Math.floor(rand(S) * DAMAGE_TYPES.length)];
    const costLocal = damageCostLocal(S, prop, spec);
    const dmg = {
      id: nextId(S, 'dmg'),
      key: spec.key,
      label: spec.label,
      costLocal,
      condHit: spec.condHit,
      tenantCaused: spec.tenantCaused,
      coverAtDamage: normalizePropertyInsurance(S, prop).cover,
      status: 'open',
      year: S.year,
      month: S.month
    };
    L.damage.push(dmg);
    prop.conditionPct = Math.max(25, (prop.conditionPct ?? 100) - spec.condHit);
    const claimNow = insuranceClaimFor(S, prop, dmg);
    const coverNote = claimNow > 0 ? ` ${insuranceClaimWords(S, prop, dmg)}` : '';
    recordJournal(S, `Something broke at ${prop.name}: ${spec.label.toLowerCase()}. A proper fix costs ${formatMoney(costLocal, S.country)}.${coverNote} Fix it now, fix it cheaply and risk it breaking again, or ignore it and risk losing ${t.name}.`, 'housing');
    queueScene(S, decorateLandlordScene(S, {
      key: `damage_${prop.id}_${dmg.id}`,
      category: 'money',
      title: `Something broke, ${prop.name}`,
      text: `${spec.label} at ${prop.name}. A proper fix costs ${formatMoney(costLocal, S.country)}.${coverNote} A cheap fix costs ${formatMoney(Math.round(costLocal * 0.4), S.country)} but may break again. Ignoring it drops the condition and ${t.name} will not stay in a ${homeNoun(prop)} that is falling apart.`,
      choices: [
        { label: claimNow > 0
            ? `Fix it properly now (${formatMoney(costLocal, S.country)}, insurance pays ${formatMoney(claimNow, S.country)} back)`
            : `Fix it properly now (${formatMoney(costLocal, S.country)})`,
          effect: () => fixDamage(S, prop.id, dmg.id, 'full') },
        { label: `Fix it cheaply (${formatMoney(Math.round(costLocal * 0.4), S.country)}, may break again)`, effect: () => fixDamage(S, prop.id, dmg.id, 'cheap') },
        { label: 'Ignore it for now (condition falls, tenant unhappy)', effect: () => fixDamage(S, prop.id, dmg.id, 'ignore') }
      ]
    },{kind:'damage',propId:prop.id,tenantId:t.personId,damageId:dmg.id}));
  }
}

/* A repair price from the game's own costs: a share of the property's
   value (the same value-based pricing the renovation uses), floored
   at twice the country's monthly basket utilities. */
export function damageCostLocal(S, prop, spec) {
  const cObj = getCountry(prop.country || S.country);
  const floorNative = eraLocalCost((cObj.monthlyBasket2026.utilities || 0) * 2, prop.country || S.country, S.year);
  const floorLocal = Math.round(convertCurrency(floorNative, prop.country || S.country, S.country, S.year));
  return Math.max(floorLocal, Math.round((Number(prop.valueInPlayerMoney) || 0) * spec.pctOfValue));
}

/* ------------------------------------------------------------------ *
   Rent for this month — the settlement calls this once per property.
   Returns null when the old rent line should run (short-term lets,
   or a home with no landlord state yet). The label names the tenant:
   rent is paid by a person, not by the void.
   ------------------------------------------------------------------ */
/* THE ARREARS PULL ON THE TENANCY SCORE. Late months cost 4 and an on-time month gave 1 back, so a tenant 34 months behind could still read
   good. At ARREARS_PULL_MONTHS months of rent owed or more, every settled month costs ARREARS_PULL points on top of its own change, and an
   on-time month no longer gives one back. Three months: a tenant who owes a quarter's rent is past a slip (one late month is the 5% case);
   3 points: a little under a late month's 4, so the debt alone takes a good tenant (75) to strained (under 50) in about nine months. */
export const ARREARS_PULL_MONTHS = 3;
export const ARREARS_PULL = 3;
/* AN OUT-OF-WORK TENANT KEEPS LOOKING, every month, whether or not the player gave them time. Job loss is 1.5% a month,
   so a tenancy job lasts about five and a half years (1 / 0.015 = 67 months). The chance of finding work is set so a
   spell out of work lasts about as long as the three months the game already gives a tenant to find work: at 35% a month
   the average spell is 2.9 months, half are back inside two, nine in ten inside six, and a tenant is out of work about
   4% of the time (0.015 / (0.015 + 0.35)). It is the rate the grace path already used, so "give them time" no longer
   buys better odds, only goodwill. */
export const RETURN_TO_WORK_MONTHLY = 0.35;
/* P4 item 7 - THE TWO VALUES THAT MOVED WITH NOTHING SAID. Condition falls every month and tenancy standing moves with every rent
   outcome; both are on the card as a percentage and a word, and both decide money (the rent a home commands, the sale price, whether a
   renewal is accepted). One line at the moment each changes meaning, never one a month: condition crossing below 70 and reaching its
   25 floor, and the standing word changing band. */
export const CONDITION_CUE_PCT = 70;
export const CONDITION_FLOOR_PCT = 5;
export const CONDITION_UNLETTABLE_PCT = 25;
export function tenancyStandingWord(v) {
  const x = Number(v) || 0;
  return x >= 75 ? 'good' : x >= 50 ? 'fair' : x >= 30 ? 'strained' : 'poor';
}

/* v676u - STANDING IS WHAT THEY PAID, NOT HOW LONG THEY STAYED. The card read "Tenancy standing good (96/100)" for Luke Walker
   while he missed nineteen months in twenty, because that word was computed from a relationship score that months of missed rent
   barely move. A tenant's standing is his payment record: the share of the months he has been here that he actually paid. */
export function tenancyPaymentStanding(t) {
  const months = Math.max(0, Math.round(Number(t?.monthsHere) || 0));
  const late = Math.max(0, Math.round(Number(t?.lateMonths) || 0));
  if (!months) return 'new';
  const paidShare = 1 - Math.min(1, late / months);
  return paidShare >= 0.9 ? 'good' : paidShare >= 0.75 ? 'fair' : paidShare >= 0.5 ? 'strained' : 'poor';
}
export function tenancyMonthsPaid(t) {
  const months = Math.max(0, Math.round(Number(t?.monthsHere) || 0));
  const late = Math.max(0, Math.round(Number(t?.lateMonths) || 0));
  return Math.max(0, months - late);
}

/* v676u - WHY THE RENT DID NOT COME IN, IN THE TENANT'S OWN NUMBERS. A miss line that gives only the amount leaves the player to
   work out whether the tenant is late or cannot pay; those are different problems and the fix is different. The rent is compared
   with the pay the roll itself reads, so the sentence cannot disagree with the roll. */
/* v676v - WHAT THE RENT IS AGAINST THE PAY, BESIDE THE RELIABILITY NUMBER. Reliability says how often he pays on time; it says nothing
   about whether the rent is even payable from his wage, which is what decides the tenancy's future. One measure, used by the card and by
   the miss line, so the two cannot disagree with the roll that reads the same two numbers. */
/* v676ax - ONE CURRENCY BEFORE ONE DIVISION. This divided the rent in the home's money by a pay that can be stored in either
   money, so a London tenant on 7,725 EGP read as a rent of 3,333 over a pay of 7,725: 0.43 where the true figure is 2.28.
   Both sides now come from tenancyOverLine, which converts once and is the same reader the renewal card uses, and a pay of
   zero or a rate that does not exist is reported as unknown rather than divided. */
export function rentPayRatio(S, prop, t) {
  const person = S?.people?.[t?.personId];
  const line = tenancyOverLine(S, prop, t);
  const rentLocal = line.rentLocal;
  const payLocal = line.payLocal;
  const payNative = Number(person?.career?.monthlyIncomeNative) || 0;
  /* v676ax - THREE ANSWERS, NOT TWO. A person with no record on file, a person with a record and no pay this month, and a pay
     that cannot be converted because the rate is missing are three different things, and only the first two can be told apart
     from the third by reading the person rather than the tenancy's stale copy. */
  const base = { pay: payLocal, payLocal, rentLocal, rent: line.rentNative, times: 0, pct: 0 };
  if (!person || !person.career) return { ...base, known: false, why: 'no-record' };
  if (!(payNative > 0)) return { ...base, known: true, why: 'no-pay' };
  if (!(payLocal > 0) || !(rentLocal > 0)) return { ...base, known: false, why: 'no-rate' };
  const times = rentLocal / payLocal;
  return { known: true, why: '', pay: payLocal, payLocal, rentLocal, rent: line.rentNative, times, pct: Math.round(times * 100) };
}
function timesWord(times) {
  return times >= 10 ? String(Math.round(times)) : String(Math.round(times * 10) / 10);
}
export function rentAffordabilityClause(S, prop, t) {
  const r = rentPayRatio(S, prop, t);
  /* v676ax - NO PAY IS SAID, NOT SKIPPED. An empty clause read as "nothing to see" when the truth was that the share could not
     be worked out at all: no pay on file, or no rate between the two currencies. */
  if (!r.known && r.why === 'no-rate') return 'there is no rate between their pay and this rent, so the share cannot be worked out';
  if (!r.known) return 'their pay is not on file, so the rent cannot be measured against it';
  if (r.why === 'no-pay') return 'they have no pay this month, so the rent cannot be measured against it';
  /* A multiple that rounds to one reads as its share instead, never
     "1 times their pay". */
  const line = r.times > 1 && Number(timesWord(r.times)) > 1
    ? `the rent is ${timesWord(r.times)} times their pay`
    : `the rent takes ${r.pct}% of their pay`;
  /* v676as - A NUMBER THAT READS AS A BUG NEEDS A WORD. His villa's tenant is a nurse on 406 EGP a month against a
     9,250 EGP rent, and the card said "the rent is 23 times their pay" with nothing beside it: arithmetically right,
     and it reads as a broken game rather than as the tenancy it is. The 40% line gates new tenancies only, so a
     sitting tenancy over it is grandfathered, and the line says so in the same breath as the figure. The note is
     conditional on the share, not on the multiple, so a tenancy at 45% of pay carries it too; and it claims only what
     the record supports, that this tenancy stands as signed, because a pay that fell after signing is not a date the
     game stores. */
  if (rentIsOverLine(r.rentLocal, r.payLocal)) {
    /* a5 - WHAT HAPPENS AT THE END OF THE TERM. A sitting tenancy over the 40% line is grandfathered, and the card said so and
       stopped there, which leaves the one question the figure raises unanswered: this rent cannot carry on past the lease, because
       the next tenancy at it would be refused. The term left is named, so the line is a fact about this lease and not a threat. */
    const Lc = normalizeLandlordState(S, prop);
    const left = Math.max(0, Math.round(Number(Lc && Lc.lease && Lc.lease.monthsLeft) || 0));
    const tail = left > 0
      ? `; the lease has ${left} ${left === 1 ? 'month' : 'months'} to run, and it cannot be renewed at this rent`
      : ', and this one stands as signed';
    /* v676dc - AND THE WORD FOLLOWS THE FIGURE IT SITS BESIDE. Where the rounded share is the line itself (40% of pay, one currency
       unit over it), "more than 40%" contradicts the 40% printed two words earlier; that case reads "just over". */
    const overWord = r.pct <= Math.round(TENANT_MAX_RENT_SHARE * 100) ? 'just over' : 'more than';
    return `${line}, ${overWord} the ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of pay a new rental contract can be let at${tail}`;
  }
  return line;
}

export function missReasonClause(S, prop, t) {
  const cid = prop?.country || S?.country;
  const r = rentPayRatio(S, prop, t);
  if (!r.known && r.why === 'no-rate') return 'Their pay and this rent are in currencies with no rate between them, so the share cannot be worked out.';
  if (!r.known || r.why === 'no-pay') return 'They have no pay this month, so there is nothing to take the rent from.';
  if (r.times > 1 / 3) {
    /* v676cm - THE PAY IS PRINTED IN THE MONEY IT IS IN. r.pay is the player-money figure (rentPayRatio's payLocal), and this
       formatted it with the home's country: a UK tenancy in an Egyptian save read "They earn 5,356 GBP a month" about 5,356 EGP.
       The home's country is right for the rent and wrong for this number. */
    return `They earn ${formatMoney(r.pay, S.country)} a month, so ${rentAffordabilityClause(S, prop, t)}.`;
  }
  return 'Their pay covers the rent, so this is a late payment, not a shortfall.';
}
/* v676x - A TENANCY THE PAY CANNOT CARRY IS SETTLED AT THE LEASE END, ON THE CARD. Ruling 3 keeps the 40% line at the door, so a
   sitting tenancy over it is grandfathered - but it cannot be renewed at a rent its tenant cannot carry. The lease end used to end
   it silently, with one journal line; the renewal card is where the player decides about a lease, so the card is where this lands,
   with the numbers: the rent, what the tenant earns, the share, and the rent the home would let for. A lease that has already ended
   shows the same card now, because the card is built from the life rather than a snapshot (v676t). */
export function leaseOverReason(S, prop, t) {
  const line = tenancyOverLine(S, prop, t);
  /* v676cm - ZERO IS NOT OVER FORTY. A tenant with no pay had the share worked out as 0% and the sentence went on to call 0% "over
     the 40% line", so the diary read "11,643 EGP a month is 0% of Sophie Turner's pay, over the 40% line" - a figure that says the
     rent is nothing against her pay, followed by a rule that says it is too much. With no pay there is no share to print: the line
     says what is true, that nothing is coming in to carry it. */
  if (!(line.payLocal > 0)) return `the lease ended and ${formatMoney(line.rentLocal, S.country)} a month is more than ${t.name} can carry: they have no pay coming in`;
  return `the lease ended and ${formatMoney(line.rentLocal, S.country)} a month is ${line.sharePct}% of ${t.name}'s pay, over the ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% line`;
}
/* v676bc - THE MOST THE PAY CAN CARRY, AS ONE FIGURE IN BOTH PLACES. The card printed maxRentLocal (a third of the pay in the
   player's money, rounded) while renewLease wrote a third of the pay in the home's money, rounded, and let the card convert it
   back: two roundings, and a button offering 3,090 that wrote 3,088. The rent a tenancy is carried at is now computed once, in
   the home's money, and every reader converts that one figure. */
export function carryRentNative(S, prop, t) {
  const payNative = Number(S?.people?.[t?.personId]?.career?.monthlyIncomeNative) || 0;
  return payNative > 0 ? Math.round(payNative * TENANT_MAX_RENT_SHARE) : 0;
}
/* v676cj - ONE SENTENCE FOR THE 40% LINE, ON BOTH PATHS. The door said "Luke Walker earns 1,461 GBP a month: 17,624 EGP rent is
   more than 40% of that." and the renewal said "Luke Walker cannot carry 17,624 EGP a month: their pay supports 3,088 EGP."
   One rule, two sentences, and a reader could not tell whether the two were measuring the same thing. Both paths print this
   one now, with both figures in the money the card prints, and the renewal adds the way forward as its own sentence. */
export function rentOverLineSentence(S, prop, { name, rentLocal, payLocal }) {
  return `${name} earns ${formatMoney(Math.round(Number(payLocal) || 0), S.country)} a month: ${formatMoney(Math.round(Number(rentLocal) || 0), S.country)} rent is more than ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of that.`;
}
/* v676dc - THE 40% LINE IS A BOUNDARY, NOT A TRAP FOR FLOATING POINT. A rent at exactly 40% of pay came out a hair over the line
   (rentLocal > payLocal * 0.4 on two rounded money figures), so the card read "the rent takes 40% of their pay, more than the 40% of
   pay a new tenancy can be let at": a boundary compared with the wrong operator, printed on the same line as the figure that proves
   it wrong. One comparison now decides it for every reader, and it works in money rather than in a float ratio: a rent is over the
   line only when it is over it by more than half a currency unit. At the line, it is at the line. */
export function rentIsOverLine(rentLocal, payLocal) {
  const rent = Number(rentLocal) || 0, pay = Number(payLocal) || 0;
  if (!(pay > 0) || !(rent > 0)) return false;
  return rent - pay * TENANT_MAX_RENT_SHARE > 0.5;
}
/* v766 (parent ruling, 6 Dec 2026) - A PERSON'S INCOME IS IN THE PERSON'S OWN COUNTRY'S MONEY. The field was read here as the
   home's country's money and converted into his, which is the same figure only while the tenant lives in the country the home
   stands in: a tenant in one country renting a home in another was measured against the wrong exchange rate. The person's own
   country owns the figure; the rent is still converted into his money. */
export function tenantPayCountry(S, prop, t) {
  const person = S?.people?.[t?.personId];
  return (person && (person.residenceCountry || person.country)) || (prop && prop.country) || S.country;
}
export function tenancyOverLine(S, prop, t) {
  /* the tenant's pay is stored in the tenant's own country's money; the rent on the card is in the player's. Convert before
     comparing, or a London tenant on 1,461 GBP reads as 1,461 EGP and the share comes out a hundred times wrong. */
  const payNative = Number(S?.people?.[t?.personId]?.career?.monthlyIncomeNative) || 0;
  const payCountry = tenantPayCountry(S, prop, t);
  const payLocal = payNative > 0 ? Math.round(convertCurrency(payNative, payCountry, S.country, S.year)) : 0;
  const rentLocal = effectiveMonthlyRentLocal(S, prop);
  const sharePct = payLocal > 0 ? Math.round((rentLocal / payLocal) * 100) : 0;
  const carryNative = carryRentNative(S, prop, t);
  const maxRentLocal = carryNative > 0 ? Math.round(convertCurrency(carryNative, payCountry, S.country, S.year)) : 0;
  return {
    over: rentIsOverLine(rentLocal, payLocal),
    payLocal,
    rentLocal,
    sharePct,
    maxRentLocal,
    needPayLocal: Math.round(rentLocal / TENANT_MAX_RENT_SHARE)
  };
}

const STANDING_RANK = { poor: 0, strained: 1, fair: 2, good: 3 };
function noteStandingCue(S, prop, t, bandBefore, cause) {
  const bandAfter = tenancyStandingWord(t.relationship);
  if (!bandBefore || bandAfter === bandBefore) return;
  const rel = Math.round(Number(t.relationship) || 0);
  if (STANDING_RANK[bandAfter] < STANDING_RANK[bandBefore]) {
    recordJournal(S, `${t.name}'s rental contract standing at ${prop.name} has slipped to ${bandAfter} (${rel}/100): ${cause}. It is the number behind whether they accept a rent rise at the next renewal.`, 'money');
  } else {
    recordJournal(S, `${t.name}'s rental contract standing at ${prop.name} has come back up to ${bandAfter} (${rel}/100). It is the number behind whether they accept a rent rise at the next renewal.`, 'money');
  }
}

/* ARREARS STOP AT SIX MONTHS OF THE RENT THE TENANT OWES: the existing decision scene is put in front of the player once
   and the figure does not grow again until he acts. */
export const ARREARS_CEILING_MONTHS = 6;
function arrearsPull(S, prop, t, rentLocal) {
  return rentLocal > 0 && tenantArrearsLocal(S, prop, t) >= ARREARS_PULL_MONTHS * rentLocal ? ARREARS_PULL : 0;
}
/* a3 - THE CAP IS SIX MONTHS OF THE RENT THE ARREARS WERE BOOKED AT. The ceiling was six times TODAY's rent, so a balance
   built over years at one rent was measured against a rent that had moved under it: his villa read 446,698 against a 55,500
   cap, which is about one of the months it was built from, and the sentence could not be checked. The booked rent is the mean
   of the additions the balance was actually built out of, recorded on the tenancy month by month. A save that predates that
   record is read from the diary's own "now owed" figures: as the steps between them when they climb, as the charges
   themselves when they fall, because the same sentence printed the month's charge before it printed the balance. */
function arrearsBookedRentFromDiary(S, prop, t) {
  const name = prop && prop.name;
  const who = t && t.name;
  if (!name || !who || !Array.isArray(S && S.journal)) return 0;
  const amounts = [];
  const shapes = new Set();
  for (const e of S.journal) {
    const line = typeof e === 'string' ? e : (e && e.text) || '';
    if (!line || !line.includes(name) || !line.includes(who)) continue;
    if (!/now owed/i.test(line)) continue;
    const m = line.match(/([0-9][0-9,]*)\s*(?:[A-Z]{3})?\s*(?:is\s*)?now owed/i);
    if (!m) continue;
    amounts.push(Number(String(m[1]).replace(/,/g, '')));
    /* The sentence has two shapes: "this month, 272,997 EGP now owed" and "this month - 82,184 EGP now owed". They are two eras
       of one line, not one series, and a run that mixes them is not a run of additions at one rent. */
    const sep = (line.match(/this month\s*([-\u2014,])/) || [])[1] || '';
    shapes.add(sep === ',' ? 'comma' : (sep === '-' || sep === '\u2014') ? 'dash' : 'other');
  }
  if (shapes.size > 1) return 0;
  if (amounts.length < 2) return 0;
  /* The diary reads newest first. A series that climbs once it is turned round is a running balance, and its steps are the
     additions the balance was built out of; those steps were booked net of the management cut, so they are grossed back up to
     the rent the tenant owed. A series that does not climb is not one unit - the same sentence printed the month's charge in
     one era and the balance in another - and a mean over it would invent a rent nothing was booked at. There the answer is
     that the save does not know, and the cap waits for the first month that books arrears under the record. */
  const asc = amounts.slice().reverse();
  const climbs = asc.every((v, i) => i === 0 || v >= asc[i - 1]);
  if (!climbs) return 0;
  const steps = asc.slice(1).map((v, i) => v - asc[i]).filter(v => Number.isFinite(v) && v > 0);
  if (!steps.length) return 0;
  const meanNet = steps.reduce((a, b) => a + b, 0) / steps.length;
  return Math.round(meanNet / MANAGEMENT_NET_SHARE);
}
export function arrearsBookedRentLocal(S, prop, t) {
  const recorded = Math.round(Number(t && t.arrearsBookedRentLocal) || 0);
  if (recorded > 0) return recorded;
  return arrearsBookedRentFromDiary(S, prop, t);
}
/* Arrears are booked at the rent the tenant owes (gross), not at what lands after the management cut, and they stop at
   six months of it. A stored figure already above the ceiling is not restated: it simply stops there, and one line says
   so, naming the figure and the ceiling. */
export function arrearsCeilingLocal(S, prop, t) {
  /* v676de - ONE BASE FOR THE CAP: THE RENT THE CARD PRINTS. It was six months of the rent the arrears were booked at, and for a
     legacy balance that rent is a mean recovered from the charge history - his villa 63,203, a figure no screen shows, against the
     9,250 the card prints - so the tester saw two tenants on one rule with two bases: Sophie's terrace 7,236 (six times her renewed
     1,206, which is right) and Karim's villa 379,218 (six times a rent nobody can see). Six months of the rent the tenancy is charged
     now is the figure a player can check on the screen above the clause, and it is the same rule for every tenancy. A stored balance
     already above it is never restated: addArrears stops adding at the ceiling, so nothing moves except the figure that is named. */
  const printed = t ? rentNetOfManagement(S, prop).gross : rentNetOfManagement(S, prop).gross;
  return printed > 0 ? Math.round(printed * ARREARS_CEILING_MONTHS) : 0;
}
/* Said once, when a home has no rent the game can price: nothing is added to the balance and the player is told why. */
function noteArrearsUnpriced(S, prop, t) {
  if (t.arrearsUnpricedNoted) return;
  t.arrearsUnpricedNoted = true;
  const balance = tenantArrearsLocal(S, prop, t);
  recordJournal(S, `${t.name} did not pay the rent on ${prop.name} this month. Nothing more is being added to the ${formatMoney(balance, S.country)} they owe: this home has no rent on record, so there is no six-month figure to cap the balance at. Pay it, write it off, or end the rental contract.`, 'money');
}
/* ------------------------------------------------------------------ *
   THE ARREARS ARE A RECEIVABLE: ONE BALANCE, ONE WRITER, ONE READER.
   What a tenant has not paid is money owed to the player, so it lives where the game already keeps money people owe him,
   S.money.personalReceivables, in the same rent-debt record the lease-end path has always written. The tenancy keeps a
   pointer to it and no balance of its own, every card that prints arrears reads tenantArrearsLocal, and every month a
   working tenant pays a slice off it, so the balance is carried by the labour market instead of by a card.
   ------------------------------------------------------------------ */
export const ARREARS_REPAY_SHARE = 0.5; /* what a working tenant pays off the balance each month: half a month of the rent that lands */
/* The record belongs to a TENANCY, not to a home: the same flat re-let to someone else is a different debt, and a former
   tenant's balance must never be read against the next one's name. Lookup is by property AND person. */
export function tenancyArrearsReceivable(S, prop, t) {
  const list = S && S.money && S.money.personalReceivables;
  if (!Array.isArray(list) || !prop) return null;
  const personId = t && t.personId;
  return list.find(r => r && r.kind === 'tenancy_arrears' && r.propId === prop.id && (!personId || r.personId === personId)) || null;
}
/* THE ONE READER. A tenancy whose arrears have moved onto the receivable reads its balance; one that has never settled a
   month with arrears reads the figure it came in with. Nothing else may read t.arrearsLocal. */
export function tenantArrearsLocal(S, prop, t) {
  const r = tenancyArrearsReceivable(S, prop, t);
  if (r) return Math.max(0, Math.round(Number(r.balance) || 0));
  return Math.max(0, Math.round(Number(t && t.arrearsLocal) || 0));
}
/* The slice a working tenant pays each month, in the player's money. The card prints it, the month books it. */
export function tenancyArrearsInstalmentLocal(S, prop) {
  return Math.max(0, Math.round(rentNetOfManagement(S, prop).net * ARREARS_REPAY_SHARE));
}
/* a2 - THE INSTALMENT IS SAID ONLY WHEN IT WAS PAID. The card and the Finance row promised a monthly payment off the arrears
   whenever the tenant held a job, so a tenancy whose rent had not come in for months still read "paying 4,070 EGP a month
   off it while they work" - a line about money that never moved. The clause now reads the same fact the tick reads: the rent
   came in last month. When it did not, the line says the balance is waiting, and which of the two things it waits on. */
export function tenancyArrearsPaceLocal(S, prop, t) {
  const bal = tenantArrearsLocal(S, prop, t);
  if (!(bal > 0) || !t || t.eviction) return null;
  if (t.jobLost) {
    /* v676ce - NOTHING MOVES THE BALANCE WITHOUT SAYING WHY. Out of work the month is booked in full and, after the first one, no
       line is written: the terrace grew nine months in his save with nothing in the diary about it. A line every month is twelve
       identical lines a year, which says no more than a rate does, so the card states the rate the balance grows at and stops
       saying it when the cap stops the growth. */
    const ceiling = arrearsCeilingLocal(S, prop, t);
    const capped = ceiling > 0 && bal >= ceiling;
    const rent = rentNetOfManagement(S, prop);
    const paid = t.reliability >= 60 ? Math.round(rent.net * 0.4) : 0;
    return { payingLocal: 0, waiting: 'work', capped, growsLocal: capped ? 0 : Math.max(0, rent.gross - paid) };
  }
  /* v676cm - THE PAYMENT OFF A BALANCE IS NOT BIGGER THAN THE BALANCE. Luke's row read "Owed 370 EGP in rent" and, under it,
     "Pays 1,359 EGP a month off it": the instalment is half a month's rent and was printed whatever was left, so a player was told
     he would pay 3.7 times what he owed. The slice is capped at the balance it is paid off. */
  const inst = Math.min(tenancyArrearsInstalmentLocal(S, prop), bal);
  if (!(inst > 0)) return null;
  return t.paidOnTimeLastMonth === true ? { payingLocal: inst, waiting: null } : { payingLocal: 0, waiting: 'rent' };
}
export function ensureTenancyReceivable(S, prop, t, seed) {
  const found = tenancyArrearsReceivable(S, prop, t);
  if (found) { if (found.status !== 'open') { found.status = 'open'; delete found.writtenOff; } return found; }
  const amount = Math.max(0, Math.round(Number(seed) || 0));
  S.money ??= {};
  S.money.personalReceivables ??= [];
  const base = `receivable_${prop.id}`;
  const id = S.money.personalReceivables.some(r => r && r.id === base) ? `${base}_${t.personId}` : base;
  const rec = { id, kind: 'tenancy_arrears', propId: prop.id, personId: t.personId, principal: amount, balance: amount, country: S.country, dueAt: monthIndex(S) + 1, status: 'open', repaid: 0, sinceYear: S.year, sinceMonth: S.month };
  S.money.personalReceivables.push(rec);
  t.arrearsReceivableId = rec.id;
  t.arrearsLocal = 0; /* the tenancy keeps no second copy of the balance */
  return rec;
}
/* LAZY ADOPTION: the first settled month of a tenancy that already owes something moves the stored figure onto the
   receivable, once. A tenancy that owes nothing gets no record, so a save that never touches this plays exactly as it did. */
export function adoptTenancyArrears(S, prop, t) {
  if (!S || !prop || !t) return null;
  const found = tenancyArrearsReceivable(S, prop, t);
  if (found) return found;
  const seed = Math.max(0, Math.round(Number(t.arrearsLocal) || 0));
  return seed > 0 ? ensureTenancyReceivable(S, prop, t, seed) : null;
}
/* THE ONE WRITER for a balance that is SET rather than moved: a settlement, a fixture, a correction. Adoption first, then the
   figure, so the record and the balance are always the same object. */
export function setTenancyArrearsLocal(S, prop, t, amountLocal) {
  const amount = Math.max(0, Math.round(Number(amountLocal) || 0));
  const found = tenancyArrearsReceivable(S, prop, t);
  if (!found && amount <= 0) { if (t) t.arrearsLocal = 0; return null; }
  const rec = found || adoptTenancyArrears(S, prop, t) || ensureTenancyReceivable(S, prop, t, 0);
  rec.balance = amount;
  if (amount > 0) { if (rec.status !== 'open') rec.status = 'open'; rec.principal = Math.max(Math.round(Number(rec.principal) || 0), amount); }
  return rec;
}
/* THE ONE WRITER for money taken off the balance: a month's payment, a deposit kept, a settlement. Returns what was paid. */
export function collectTenancyArrears(S, prop, t, amountLocal) {
  const balance = tenantArrearsLocal(S, prop, t);
  const want = Math.max(0, Math.round(Number(amountLocal) || 0));
  const paid = Math.min(balance, want);
  if (!(paid > 0)) return 0;
  const rec = tenancyArrearsReceivable(S, prop, t);
  if (rec) {
    rec.balance = balance - paid;
    rec.repaid = Math.round(Number(rec.repaid) || 0) + paid;
    if (rec.balance <= 0) { rec.balance = 0; rec.status = 'settled'; rec.settledYear = S.year; rec.settledMonth = S.month; }
  } else t.arrearsLocal = balance - paid;
  return paid;
}
/* P4b - THE CAP, SAID ON THE CARD IN THE SAME FIGURE THE DIARY USES. arrearsCeilingLocal is the one owner of the number; the card
   reads the clause from here, so the card and the diary line cannot name two caps. Empty when the balance is under the cap. */
/* v674 - THE CAP IS A FLOOR ON NEW RENT, NOT A RESTATEMENT OF THE BALANCE. addArrears() stops ADDING at the ceiling and never
   brings a stored balance down, so a tenancy booked at a higher rent can sit far above it: his save has 446,698 against a
   195,942 cap and 536,702 against 69,858. The old clause said "at the cap of X" for both, which reads as if the balance were X.
   It now says where the balance actually stands against the ceiling, and the excess is named so the player can check it:
   balance - cap = excess, to the unit. One owner for the words, read by the card and the diary line. */
export function arrearsCapState(S, prop, t) {
  const balance = tenantArrearsLocal(S, prop, t);
  const cap = arrearsCeilingLocal(S, prop, t);
  if (!(cap > 0)) return { balance, cap: 0, over: false, atCap: false, excess: 0 };
  return { balance, cap, over: balance > cap, atCap: balance >= cap, excess: Math.max(0, balance - cap) };
}
/* How many months of unpaid rent the diary records for this tenancy: the same scan arrearsBookedRentFromDiary uses, counted. */
export function arrearsMissedMonths(S, prop, t) {
  const name = prop && prop.name;
  const who = t && t.name;
  if (name && who && Array.isArray(S && S.journal)) {
    let n = 0;
    for (const e of S.journal) {
      const line = typeof e === 'string' ? e : (e && e.text) || '';
      if (!line || !line.includes(name) || !line.includes(who)) continue;
      if (/now owed/i.test(line)) n += 1;
    }
    if (n > 0) return n;
  }
  return Math.max(1, Math.round(Number(t && t.lateMonths) || 0) || 1);
}
export function arrearsCapClause(S, prop, t) {
  const c = arrearsCapState(S, prop, t);
  if (!t || !c.atCap || !(c.cap > 0)) return '';
  /* a3b - THE CLAUSE SPEAKS THE RENT THE CARD JUST PRINTED, NOT THE ONE THE CAP WAS BUILT FROM. The cap is six months of the rent
     the arrears were booked at, and for a legacy balance that rent is a mean recovered out of the charge history (his villa:
     63,203, grossed back up over the management cut, cap 379,218). That is an internal reconciliation, not a fact about his villa,
     and printing it one line under "Rent 9,250 EGP/mo" reads as a broken game. The clause says what the player can check on the
     screen: the balance is more than six months of the rent on the line above, so no more rent is being added. The recovered rent
     and the cap stay in the diary line and in the tests, off the card. */
  /* a3c - THE MONTHS, NOT A SECOND RENT. "More than six months of the 9,250 rent" was true and invited a 48-month reading of a
     balance that is eight missed months at the rent the home was charged at the time, and printing that rent (63,203) would teach
     the player a figure the engine has since corrected. So the clause counts the months from the tenancy's own charge history and
     names no rent at all: his villa is eight, his terrace four, and both match the late-payment count on the card above. */
  const months = arrearsMissedMonths(S, prop, t);
  /* v676cf - THE COUNT MUST ACCOUNT FOR THE BALANCE. His terrace owes 536,702 with four misses in the diary, so the clause would
     have said "4 missed months at the rent this home was charged then" beside that balance: two numbers a player can compare and
     find disagreeing by a mile. It prints only when the balance is within one month's rent of the count times that rent, so the
     villa (8 x 63,203 against 446,698) speaks and the terrace says nothing until its balance is reconciled. */
  const booked = arrearsBookedRentLocal(S, prop, t);
  if (!(booked > 0) || Math.abs(c.balance - months * booked) > booked) return '';
  const count = `${months} missed ${months === 1 ? 'month' : 'months'} at the rent this home was charged then`;
  if (!c.over) return `${count}, so no more rent is being added`;
  return `${count}, so no more rent is being added until the balance comes down`;
}
/* v676cg - A BALANCE THE RECORD CANNOT ACCOUNT FOR SAYS SO. His terrace owes 536,702 with four misses in the diary, and the clause
   that would count the months is held back because the count cannot account for the figure; the card was then left saying only
   that it owes a number and that the balance has stopped growing, with nothing about why it is that large. Where the count cannot
   account for the balance, one plain sentence says the record is short of it. It is not a count and it does not touch the balance:
   the same test that holds the count back prints it, so the two can never appear together and contradict each other. */
export function arrearsUnaccountedClause(S, prop, t) {
  const c = arrearsCapState(S, prop, t);
  if (!t || !(c.balance > 0) || !(c.cap > 0) || !c.atCap) return '';
  const months = arrearsMissedMonths(S, prop, t);
  const booked = arrearsBookedRentLocal(S, prop, t);
  if (booked > 0 && Math.abs(c.balance - months * booked) <= booked) return '';
  return 'part of this was booked in months the record has no line for';
}
/* One at-cap miss line per tenancy-quarter: t.capLineMonth is the month index of the last one. A miss after a clean month is said at once. */
const monthIndex = S => Number(S.year) * 12 + Number(S.month || 1);
function capLineDue(S, t) {
  const last = Number(t.capLineMonth);
  return !Number.isFinite(last) || monthIndex(S) - last >= 3;
}
function noteArrearsCeiling(S, prop, t) {
  if (t.arrearsCeilingNoted) return;
  /* v676cc - THE LINE NAMES NO RENT, AND A CAP OF ZERO IS NOT A CAP. The sentence printed the CURRENT rent as the thing the cap was
     six months of: "the six-month cap, six months of the 9,250 rent". The cap that actually stops the rent is six months of the rent
     the balance was booked at (his villa: 379,218, which is 63,203 six times), so the diary was telling him his cap was 55,500 on
     one screen while the card counted missed months on the other. It names no rent now, the same way the card does, so there is no
     second figure to compare against. And where the booked rent cannot be named the ceiling is 0, which is no cap at all: that
     tenancy keeps booking a full month every month, so a line promising "no more rent will be added" would be false by the next
     month. Nothing is said until there is a cap to say it about. */
  const ceiling = arrearsCeilingLocal(S, prop, t);
  if (!(ceiling > 0)) return;
  t.arrearsCeilingNoted = true;
  const balance = tenantArrearsLocal(S, prop, t);
  recordJournal(S, `${t.name}'s late payments on ${prop.name} stand at ${formatMoney(balance, S.country)}. No more rent will be added while they are at or above six months of the rent this home was charged then; the balance itself does not shrink on its own. Pay it, write it off, or end the rental contract.`, 'money');
}
/* Adds what the tenant owes this month, never past the ceiling. Returns what was actually added. */
function addArrears(S, prop, t, owed) {
  const ceiling = arrearsCeilingLocal(S, prop, t);
  if (!(ceiling > 0)) { noteArrearsUnpriced(S, prop, t); return 0; }
  const rec = adoptTenancyArrears(S, prop, t) || ensureTenancyReceivable(S, prop, t, 0);
  const before = tenantArrearsLocal(S, prop, t);
  const wanted = before + Math.round(owed);
  const after = !(ceiling > 0) ? wanted : (before >= ceiling ? before : Math.min(ceiling, wanted));
  if (after !== before) {
    rec.balance = after;
    /* a3 - THE RENT THIS BALANCE IS BEING BUILT OUT OF, WRITTEN ONCE. The first month that books arrears under the record writes
       the rent that month was charged at, and nothing moves it afterwards: a cap that crept with every month's arrears would be a
       number he could never check. A balance that predates the record keeps the rent its own charge history names (the diary),
       so the cap it already had stays the cap it had. */
    const added = after - before;
    if (!(Number(t.arrearsBookedRentLocal) > 0) && !(arrearsBookedRentFromDiary(S, prop, t) > 0)) {
      t.arrearsBookedRentLocal = Math.round(rentNetOfManagement(S, prop).gross);
      t.arrearsBookedTotalLocal = added;
    }
  }
  if (ceiling > 0 && after >= ceiling) {
    noteArrearsCeiling(S, prop, t);
    if (!t.arrearsCeilingScene && offerArrearsDecision(S, prop, t, rentNetOfManagement(S, prop).gross, true)) t.arrearsCeilingScene = true;
  }
  return after - before;
}


/* v676ae - A RENT LINE EXPLAINS ITSELF THE SAME WAY A SHOP'S REVENUE LINE DOES. A home abroad earns in its own money and lands in the
   player's, and the statement used to print only the converted figure while the shop lines on the same page printed both. The note
   names the figure in the home's currency and the rate the month converts at, and it converts the amount the line actually carries
   (what lands, net of the agent cut), so the arithmetic on the line holds: 1,938 GBP at 5.2876 is the 10,246 EGP beside it. */
export function rentLineCurrencyNote(S, prop, amountLocal) {
  const cid = (prop && prop.country) || (S && S.country);
  const amount = Math.round(Number(amountLocal) || 0);
  if (!S || !prop || cid === S.country || amount <= 0) return '';
  const rate = convertCurrency(1, cid, S.country, S.year);
  if (!(rate > 0) || Math.abs(rate - 1) < 1e-9) return '';
  const book = Math.round(convertCurrency(amount, S.country, cid, S.year));
  return ` (${formatMoney(book, cid)} at ${rate.toFixed(4)})`;
}

export function landlordRentForMonth(S, prop) {
  if (!prop || !prop.rentedOut || prop.id === S.housing?.currentHomeId) return null;
  if (prop.tenantMode === 'short_term') return null;
  const L = normalizeLandlordState(S, prop);
  const pending = L.pendingMoves.splice(0, L.pendingMoves.length);
  const result = { amount: 0, arrearsPaid: 0, arrearsLabel: null, label: null, voidCost: 0, pending, tenantName: null, late: false, partial: false };

  if (!L.tenant) {
    /* Void: no rent, and the empty home still costs its bills. */
    result.voidCost = voidMonthCostLocal(S, prop);
    return result;
  }
  const t = L.tenant;
  result.tenantName = t.name;
  /* The rent that lands is net of the management cut: rentNetOfManagement is the one owner of it. What the tenant owes,
     and what arrears are booked at, is the gross rent. */
  const rentNet = rentNetOfManagement(S, prop);
  const rentLocal = rentNet.net;
  const rentOwed = rentNet.gross;
  /* v676bd - A PENDING RENEWAL IS NOT AN ARREARS PROBLEM. The pay reconcile corrects a sitting tenant's wage to the board wage, and
     a tenancy whose lease has run out and whose renewal card is already up was then charged month after month at a rent the
     corrected pay cannot carry: both UK homes sit at 0 months with the card unanswered, and the arrears and the miss count piled up
     while the player was being asked the very question that answers them. While a renewal is pending and the rent is over the line
     the month takes no rent and books no arrears; the renewal card that is already up decides - renew at what they can carry, or
     let them go. Nothing is forgiven: the card offers the rent the pay supports, and a tenant who will not carry it leaves. */
  /* v676cl - THE PAUSE HOLDS THE ARREARS DECISION, NOT THE RENT. v676bd stopped the whole month here, so a tenancy whose renewal
     was pending landed no rent at all, even from a tenant who paid every month: the player lost income for a decision that was his
     to make, and nothing on the card said so. What the pause is for is not adding arrears while the rent is being re-decided, so
     that is all it does now: the rent side is accounted as in any other month, and only a shortfall waits for the answer. */
  const renewalPending = !!(L.lease && L.lease.renewalOffered && Number(L.lease.monthsLeft) <= 0 && !(Number(t.graceMonthsLeft) > 0) && !t.eviction
    && (() => { const share = tenancyOverLine(S, prop, t); return share.payLocal > 0 && share.rentLocal > share.maxRentLocal; })());
  if (renewalPending) result.leaseRenewalPending = true;
  if (t.eviction) {
    /* An evicted tenant pays nothing while the case runs. */
    return result;
  }
  /* SAY THE CEILING ON THE FIRST SETTLED MONTH A TENANCY STANDS OVER IT, whether or not the tenant misses that month.
     The line used to come only with a missed or partial month, inside addArrears, so an over-ceiling tenant who paid on
     time could sit over the figure for months with nothing said. The settle says it; a load still writes nothing, and
     noteArrearsCeiling keeps it to once per tenancy. */
  /* THE ARREARS ARE CARRIED AS A RECEIVABLE FROM THE FIRST SETTLED MONTH: the stored figure moves onto it once and the
     tenancy stops keeping a copy. A tenancy that owes nothing gets no record and is untouched. */
  adoptTenancyArrears(S, prop, t);
  { const ceil = arrearsCeilingLocal(S, prop, t);
    if (ceil > 0 && tenantArrearsLocal(S, prop, t) >= ceil) noteArrearsCeiling(S, prop, t); }
  const standingBefore = tenancyStandingWord(t.relationship);
  if (t.jobLost) {
    t.paidOnTimeLastMonth = false; /* out of work is not a late payment on the card, but the rent is not coming in either */
    const paid = t.reliability >= 60 ? Math.round(rentLocal * 0.4) : 0;
    if (!renewalPending) addArrears(S, prop, t, rentOwed - paid);
    t.relationship = clamp(t.relationship - 2 - arrearsPull(S, prop, t, rentOwed));
    if (paid > 0) {
      result.amount = paid;
      result.partial = true;
      result.label = `Rent from ${prop.name}, paid by ${t.name} (partial: out of work, ${formatMoney(paid, S.country)} of ${formatMoney(rentLocal, S.country)})${rentLineCurrencyNote(S, prop, paid)}`;
    }
    if (!t.arrearsNoted && tenantArrearsLocal(S, prop, t) >= rentOwed) {
      t.arrearsNoted = true;
      recordJournal(S, `${t.name} now owes ${formatMoney(tenantArrearsLocal(S, prop, t), S.country)} in unpaid rent on ${prop.name}.`, 'money');
    }
    noteStandingCue(S, prop, t, standingBefore, 'no rent came in while they are out of work');
    if (!renewalPending) offerArrearsDecision(S, prop, t, rentOwed);
    return result;
  }
  /* A reliable tenant pays on time; an unreliable one is late, but rarely: across the population this is one
     tenancy-month in twenty (reliability averages 65, so (100 - 65) / 100 x 0.15 = 5.25%). A tenant whose pay cannot keep the
     rent at a third of it is late more often the further the rent is above that third (GAME DESIGN, mine). */
  let lateChance = lateChanceFor(t.reliability);
  { /* v676bc - ONE OWNER FOR THE SHARE. This divided the two outputs of tenancyOverLine inline while rentPayRatio divided the
       same two numbers a second time, and the two agreed only for as long as nobody edited either. The tick asks the owner. */
    const share = rentPayRatio(S, prop, t);
    const stretch = share.known ? share.times : 0;
    if (stretch > 1 / 3) lateChance = Math.max(lateChance, Math.min(0.95, 0.1 + (stretch - 1 / 3) * 1.2));
    if (t.paymentPlan) lateChance *= 0.5; }
  if (rand(S) < lateChance) {
    /* P4 item 3 - A MISS AFTER A CLEAN MONTH IS SAID. The old rule spoke on the first miss and every sixth, so a tenancy already six
       misses in could miss three more with nothing in the diary, and a line saying the rent was being paid again stood alone. */
    const resumed = t.lateMonths > 0 && t.paidOnTimeLastMonth === true;
    t.lateMonths += 1;
    const added = renewalPending ? 0 : addArrears(S, prop, t, rentOwed);
    t.paidOnTimeLastMonth = false;
    t.relationship = clamp(t.relationship - 4 - arrearsPull(S, prop, t, rentOwed));
    /* One line when the lateness starts, one when it comes back after a clean month, one when it hardens; the decision scene
       carries the rest. At the cap the balance cannot grow, so the line says the rent did not come in instead of repeating a figure
       that did not move. */
    /* v676u - A MISS IS SAID EVERY MONTH, AND IT SAYS WHY. The old rule spoke on the first miss and every sixth, and at the arrears
       cap it spoke once a quarter: a tenancy could miss nineteen months in twenty with three lines to show for it, and a capped
       balance could miss every month in silence. A capped balance is a reason to stop counting, never a reason to stop saying.
       The sentence names the reason from missReasonClause, the same pay the roll reads, so a shortfall never reads as lateness. */
    if (added <= 0) t.capLineMonth = monthIndex(S);
    const capState = arrearsCapState(S, prop, t);
    const reason = missReasonClause(S, prop, t);
    if (renewalPending) {
      recordJournal(S, `${t.name} did not pay the ${formatMoney(rentOwed, S.country)} rent on ${prop.name} this month. ${reason} The renewal is still waiting on your answer, so nothing is added to the ${formatMoney(tenantArrearsLocal(S, prop, t), S.country)} owed until you answer it.`, 'money');
    } else recordJournal(S, added > 0
      ? `${t.name} did not pay the ${formatMoney(rentOwed, S.country)} rent on ${prop.name} this month. ${reason} ${formatMoney(tenantArrearsLocal(S, prop, t), S.country)} is now owed.`
      : `${t.name} did not pay the ${formatMoney(rentOwed, S.country)} rent on ${prop.name} this month. ${reason} The ${formatMoney(capState.balance, S.country)} owed is already ${capState.over ? `over the six-month cap of ${formatMoney(capState.cap, S.country)}` : 'at the six-month cap'}, so it does not grow.`);
    noteStandingCue(S, prop, t, standingBefore, 'the rent was missed');
    if (!renewalPending) offerArrearsDecision(S, prop, t, rentOwed);
    return result;
  }
  if (!renewalPending) offerArrearsDecision(S, prop, t, rentOwed);
  let paid = rentLocal;
  /* THE TICK: a tenant who is working pays a slice off the balance every month they pay the rent, whether or not they are
     reliable or on a plan. This is the wire that carries the labour market into the player's money: no job, no instalment,
     and the balance waits. The line names both sides, so the money and the debt it came off are read together. */
  {
    const due = tenantArrearsLocal(S, prop, t);
    const caught = due > 0 ? collectTenancyArrears(S, prop, t, tenancyArrearsInstalmentLocal(S, prop)) : 0;
    if (caught > 0) {
      const left = tenantArrearsLocal(S, prop, t);
      result.arrearsPaid = caught; /* v650 - arrears paid back is its own line, not folded into the rent line */
      result.arrearsLabel = `Arrears paid back on ${prop.name} by ${t.name}`;
      if (left <= 0) { t.arrearsNoted = false; t.paymentPlan = false; t.arrearsOffers = 0; }
      if (left < arrearsCeilingLocal(S, prop, t)) { t.arrearsCeilingNoted = false; t.arrearsCeilingScene = false; }
      recordJournal(S, `${t.name} paid ${formatMoney(caught, S.country)} off the ${formatMoney(due, S.country)} they owe you on ${prop.name}; ${formatMoney(left, S.country)} is still outstanding.`, 'money');
    }
  }
  { const pull = arrearsPull(S, prop, t, rentLocal); t.relationship = clamp(t.relationship + (pull ? -pull : 1)); }
  noteStandingCue(S, prop, t, standingBefore, 'the late payments still standing against them');
  t.paidOnTimeLastMonth = true;
  /* Batch27: a rent break promised for work inside the home comes
     off the next rent the tenant actually pays, once, and the line
     says so. It waits through a missed or out-of-work month. */
  let breakNote = '';
  if (L.rentBreak && L.rentBreak.tenantName && L.rentBreak.tenantName !== t.name) delete L.rentBreak;
  if (L.rentBreak && Number(L.rentBreak.amountLocal) > 0 && paid > 0) {
    const cut = Math.min(paid, Math.round(Number(L.rentBreak.amountLocal)));
    paid -= cut;
    breakNote = `, less about ${aboutMoney(cut, S.country)} rent break agreed for work inside`;
    recordJournal(S, `${t.name} paid the rent on ${prop.name} with about ${aboutMoney(cut, S.country)} off, the rent break agreed for work inside the home.`, 'money');
    delete L.rentBreak;
  }
  result.amount = paid;
  result.label = `Rent from ${prop.name}, paid by ${t.name}${breakNote}${rentLineCurrencyNote(S, prop, paid)}`;
  return result;
}

/* ------------------------------------------------------------------ *
   A tenant who has fallen months behind: the player decides. Arrears used to grow with no way out and no one asking.
   ------------------------------------------------------------------ */
export function agreePaymentPlan(S, propId) {
  const prop = findPropertyOrUnit(S, propId);
  const L = prop && normalizeLandlordState(S, prop);
  const t = L && L.tenant;
  if (!t) return { ok: false, msg: 'There is no tenant at this property.' };
  if (t.paymentPlan) return { ok: false, msg: `${t.name} is already on a payment plan at ${prop.name}: half a month extra toward the late payments each month. Nothing was changed.` };
  if (!(tenantArrearsLocal(S, prop, t) > 0)) return { ok: false, msg: `${t.name} owes no rent at ${prop.name}, so there is nothing to agree a payment plan over.` };
  t.paymentPlan = true;
  t.arrearsSceneKey = null;
  t.relationship = clamp(t.relationship + 5);
  recordJournal(S, `You agreed a payment plan with ${t.name} at ${prop.name}: each month they pay the rent and half a month more toward the ${formatMoney(tenantArrearsLocal(S, prop, t), S.country)} they owe.`, 'money');
  return { ok: true, msg: `${t.name} will pay half a month extra toward the late payments each month.` };
}
export function writeOffArrears(S, propId) {
  const prop = findPropertyOrUnit(S, propId);
  const L = prop && normalizeLandlordState(S, prop);
  const t = L && L.tenant;
  if (!t) return { ok: false, msg: 'There is no tenant at this property.' };
  const soldRefusal = soldTenantRefusal(S, prop, 'they cannot be asked to leave over the late payments');
  if (soldRefusal) return soldRefusal;
  const lost = tenantArrearsLocal(S, prop, t);
  /* Weak14-C: writing off nothing still sent the tenant away the
     same day — a free instant ending wearing a debt's clothes. */
  if (!(lost > 0)) return { ok: false, msg: `${t.name} owes no rent at ${prop.name}, so there is nothing to write off. Ending the tenancy takes notice, like any other.` };
  const name = t.name;
  const rec = tenancyArrearsReceivable(S, prop, t);
  if (rec) { rec.balance = 0; rec.writtenOff = lost; rec.status = 'written_off'; rec.reason = `Written off by the landlord at ${prop.name}`; rec.writtenYear = S.year; rec.writtenMonth = S.month; }
  t.arrearsLocal = 0;
  t.arrearsCeilingNoted = false; t.arrearsCeilingScene = false;
  recordJournal(S, `You wrote off the ${formatMoney(lost, S.country)} ${name} owed at ${prop.name} and asked them to leave. No court, no fee, and the money is gone.`, 'money');
  const r = endTenancy(S, prop, 'written off');
  return { ok: true, msg: `${formatMoney(lost, S.country)} written off. ${name} is leaving.`, ended: r };
}
/* Offered once arrears reach three months of the rent owed, and again each time they climb three months further after an
   answer. At the six-month ceiling it is offered whatever the count, so the player always sees the decision there. */
/* Full review A: the arrears card is built from the one balance
   (tenantArrearsLocal) every time it is shown. A queued or restored
   card used to keep the balance from the month it was first offered,
   so its body disagreed with the card headline. Offer, restore and
   reconcile all build through here. */
export function arrearsSceneParts(S, prop, t) {
  const law = evictionLawFor(prop.country || S.country, S.year);
  const months = leaseNoticeMonths(S, prop) + law.courtMonths;
  const cost = Math.round(effectiveMonthlyRentLocal(S, prop) * law.costRentMonths);
  const owedLocal = tenantArrearsLocal(S, prop, t);
  const owed = formatMoney(owedLocal, S.country);
  const rentOwed = Math.max(1, rentNetOfManagement(S, prop).gross);
  const line = tenancyOverLine(S, prop, t);
  return {
    title: `${t.name} is months behind, ${prop.name}`,
    text: `${t.name} (${t.jobTitle} at ${t.employer}) has missed ${t.lateMonths} payments on ${prop.name} and now owes ${owed}, about ${Math.round(owedLocal / rentOwed)} months of rent. The rent is ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)} a month and ${t.name} earns ${formatMoney(line.payLocal, S.country)}, so it is ${line.sharePct}% of their pay. Waiting does not clear it.`,
    labels: [
      `Start forcing out (${formatMoney(cost, S.country)}, ${months} months, no rent while it runs)`,
      'Agree a payment plan (they add half a month of rent each month until it is cleared)',
      `Give up on ${owed} and ask them to leave (no court, no cost, the money is lost)`
    ]
  };
}

function offerArrearsDecision(S, prop, t, rentOwed, force = false) {
  const threshold = rentOwed * 3 * ((t.arrearsOffers || 0) + 1);
  if (t.arrearsSceneKey || t.eviction) return false;
  if (!force && tenantArrearsLocal(S, prop, t) < threshold) return false;
  const key = `tenant_arrears_${prop.id}_${S.year}_${S.month}`;
  /* The scene's own validity check reads arrearsSceneKey, so it is set before the scene is built; cleared again if the queue refuses it, so a refused offer can be made later. */
  t.arrearsSceneKey = key;
  const parts = arrearsSceneParts(S, prop, t);
  const queued = queueScene(S, decorateLandlordScene(S, {
    key, category: 'money', title: parts.title, text: parts.text,
    choices: [
      { label: parts.labels[0], effect: () => startEviction(S, prop.id) },
      { label: parts.labels[1], effect: () => agreePaymentPlan(S, prop.id) },
      { label: parts.labels[2], effect: () => writeOffArrears(S, prop.id) }
    ]
  }, { kind: 'arrears', propId: prop.id, tenantId: t.personId }));
  if (!queued) { t.arrearsSceneKey = null; return false; }
  t.arrearsOffers = (t.arrearsOffers || 0) + 1;
  return true;
}

/* ------------------------------------------------------------------ *
   The tenant lost their job — the player's decision.
   ------------------------------------------------------------------ */
export function giveTenantTime(S, propId, months = 3) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const L = normalizeLandlordState(S, prop);
  if (!L.tenant) return { ok: false, msg: 'There is no tenant at this property.' };
  if (!L.tenant.jobLost) return { ok: false, msg: `${L.tenant.name} has a job. There is nothing to give them time for.` };
  /* Weak14-C: the same grant could be given again every tap, each
     time restarting the countdown and adding goodwill, so three
     months never ran out. Time already running is the time given. */
  if (Number(L.tenant.graceMonthsLeft) > 0) {
    const left = Math.round(Number(L.tenant.graceMonthsLeft));
    return { ok: false, msg: `${L.tenant.name} already has time to find work at ${prop.name}: ${left} month${left === 1 ? '' : 's'} left. Nothing was changed.` };
  }
  const soldRefusal = soldTenantRefusal(S, prop, 'you cannot promise to cover their rent');
  if (soldRefusal) return soldRefusal;
  /* v676cn - THE GRANT IS STORED ONCE AND NEVER DECREMENTED. The card printed graceMonthsLeft as if it were what the player gave,
     so a grace two months in read "You gave them 1 month". The count that runs down and the count that was granted are two facts. */
  L.tenant.graceMonthsLeft = months;
  L.tenant.graceMonthsGiven = months;
  /* a fresh grant clears the record of an earlier one ending early, so the card never mixes two grants */
  L.tenant.graceEndedEarly = null;
  /* v676ck - THE LEASE REMEMBERS THAT IT WAS ANSWERED. Without it the lease end cannot tell a player who never answered from one
     who gave three months and got none, and it wrote the wrong reason for the second. */
  if (L.lease) L.lease.timeGiven = true;
  L.tenant.relationship = clamp(L.tenant.relationship + 10);
  recordJournal(S, `You gave ${L.tenant.name} ${months} month${months === 1 ? '' : 's'} to find new work at ${prop.name}. They will pay what they can meanwhile, and the shortfall comes out of your pocket.`, 'money');
  return { ok: true, msg: `${L.tenant.name} has ${months} month${months === 1 ? '' : 's'} to find work. They pay what they can; you cover the rest.` };
}

export function startEviction(S, propId) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const L = normalizeLandlordState(S, prop);
  if (!L.tenant) return { ok: false, msg: 'There is no tenant at this property.' };
  const soldRefusal = soldTenantRefusal(S, prop, 'forcing out cannot be started');
  if (soldRefusal) return soldRefusal;
  if (L.tenant.eviction) return { ok: false, msg: `Forcing out of ${L.tenant.name} is already running at ${prop.name}.` };
  /* Weak14-C: a court case needs grounds. Forcing out could be
     started against a tenant who had paid every month, mid lease,
     for no reason the game ever stated. Arrears or no pay are the
     grounds the game models; ending a paying tenancy is the notice
     route, with its own months. */
  if (!L.tenant.jobLost && !(tenantArrearsLocal(S, prop, L.tenant) > 0)) {
    const notice0 = leaseNoticeMonths(S, prop);
    return { ok: false, msg: `${L.tenant.name} owes no rent and has a job, so there are no grounds to force them out of ${prop.name}. Give notice instead: ${notice0} month${notice0 === 1 ? '' : 's'} here${isShopOrOffice(prop) ? ' for a commercial lease (modelled estimate)' : ''}, rent still due until they go. Nothing was charged.` };
  }
  const law = evictionLawFor(prop.country || S.country, S.year);
  const months = leaseNoticeMonths(S, prop) + law.courtMonths;
  const rentLocal = effectiveMonthlyRentLocal(S, prop);
  const cost = Math.round(rentLocal * law.costRentMonths);
  if ((Number(S.money?.cash) || 0) < cost) {
    return { ok: false, msg: `Evicting ${L.tenant.name} costs ${formatMoney(cost, S.country)} in court costs at ${law.court}, not enough cash.` };
  }
  walletMove(S, -cost, `Forcing out filing, ${L.tenant.name} at ${prop.name} (${law.court}, ${months} months)`, 'housing');
  L.tenant.eviction = { monthsLeft: months, months, costLocal: cost, court: law.court };
  L.tenant.relationship = clamp(L.tenant.relationship - 20);
  recordJournal(S, `You started forcing out proceedings against ${L.tenant.name} at ${law.court}. It will take ${months} months and cost ${formatMoney(cost, S.country)}. They pay no rent while the case runs.`, 'money');
  return { ok: true, msg: `Forcing out started, ${months} months at ${law.court}, ${formatMoney(cost, S.country)} paid. No rent while it runs.` };
}

/* ------------------------------------------------------------------ *
   Ending a tenancy and settling the deposit against real damage.
   ------------------------------------------------------------------ */
/* v645 - ONE NOUN FOR A LET PROPERTY, CHOSEN BY THE PROPERTY: a flat is a flat, anything else is a home. */
export function homeNoun(prop) {
  /* Batch52 playtest: an old-save shop or office on its own carries
     the shape but no kind, so lease and damage sentences called it
     a home. The shape names it too. */
  if (prop?.kind === 'shop' || prop?.shape === 'shop') return 'shop';
  if (prop?.kind === 'office' || prop?.shape === 'office') return 'office';
  /* Batch51 playtest: a house, a half and a penthouse are units with
     an apartment shape, so every sentence called them a flat. The
     unit's own label names what it is. */
  if (prop?.isPenthouse || prop?.kind === 'penthouse') return 'penthouse';
  if (/^House \d/.test(String(prop?.unitLabel || ''))) return 'house';
  if (/^Half \d/.test(String(prop?.unitLabel || ''))) return 'half';
  return /apart|flat|studio/i.test(String(prop?.shape || '')) ? 'flat' : 'home';
}
/* v676t - THE RENEWAL IS A DECISION LIKE ANY OTHER, AND IT SAYS WHEN IT IS DUE.

   A renewal used to live on the property card alone. queueScene could refuse it (the per-life and per-title anti-spam caps),
   and a save that lost the card's snapshot came back with no card at all while renewalOffered stayed true: his working save has
   two of those, Sophie Turner at prop_84 and Luke Walker at prop_275, standing for months with an empty sceneQueue, the month
   moving on regardless and the card reading "0 months left".

   Three things now hold, and they are the same three the rest of the game's decisions use:
   1. the card is built from the life, not from a snapshot (leaseRenewalScene), so a load can rebuild it and the caps cannot
      eat it - it is recurring, which is what the game's own scheduled cards are;
   2. the month the answer is due is computed in one place (leaseRenewalDeadline) and printed in the game's own words, the
      same M/YYYY the rest of the app uses;
   3. reconcileLeaseRenewalScenes guarantees a card exists for every standing renewal, so a waiting renewal holds the month
      exactly as a waiting scene does, and it shows up where decisions show up (the decision view and the Timeline's badge). */
export function leaseRenewalDeadline(S, prop) {
  const L = prop && prop.landlord;
  if (!L || !L.tenant) return null;
  const l = L.lease || {};
  if (!l.renewalOffered || !(Number(l.monthsLeft) <= 0)) return null;
  const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  const idx = Number(l.renewalWaitFrom) || nowIdx;
  const year = Math.floor((idx - 1) / 12);
  const month = ((idx - 1) % 12) + 1;
  return { idx, year, month, text: `Answer before ${MONTH_NAMES[month - 1]} ${year} closes, or they leave.` };
}

/* Full review A: one rent-rise quote. The rise is worked out once, on
   the rent in the home's own money, and converted once into the
   player's money for the card. The card, the affordability check and
   the signed lease all read this figure, so the quote can no longer
   say 83 a month and sign 82. */
export function rentRaiseQuote(S, prop, pct) {
  const baseNative = prop.rentStaleValue ? marketMonthlyRentNative(S, prop) : effectiveMonthlyRentNative(S, prop);
  const native = Math.round(baseNative * (1 + (Number(pct) || 0) / 100));
  const local = Math.round(convertCurrency(native, prop.country || S.country, S.country, S.year));
  return { baseNative: Math.round(baseNative), native, local };
}

export function leaseRenewalScene(S, prop) {
  const L = prop && prop.landlord;
  if (!L || !L.tenant) return null;
  const l = L.lease || {};
  const t = L.tenant;
  if (!l.renewalOffered || !(Number(l.monthsLeft) <= 0)) return null;
  const rentLocal = effectiveMonthlyRentLocal(S, prop);
  const due = leaseRenewalDeadline(S, prop);
  /* v676ab - THE CARD SAYS WHY THE RENT MOVES when the home's value was corrected while the lease ran: both figures, plain words. */
  /* The line only prints when the rent actually moves: "A becomes A" would claim a change the engine does not make. */
  const staleMarketLocal = Math.round(convertCurrency(marketMonthlyRentNative(S, prop), prop.country || S.country, S.country, S.year));
  /* What the renewal will actually be signed at: the corrected market rent when the mark stands, the rent in force otherwise. The
     buttons have to carry this number, or they would offer "the same rent" while the engine signs a different one. */
  const correctedHere = prop.rentStaleValue && staleMarketLocal !== rentLocal;
  const renewLocal = correctedHere ? staleMarketLocal : rentLocal;
  const raiseLocal = rentRaiseQuote(S, prop, 5).local;
  const staleLine = correctedHere ? ` This home's value was worked out wrongly, so at this renewal the rent follows the corrected one: ${formatMoney(rentLocal, S.country)} a month becomes ${formatMoney(staleMarketLocal, S.country)}.` : '';
  /* v676x - AN IMPOSSIBLE TENANCY IS SETTLED HERE. Ruling 3 keeps the 40% line at the door, so a sitting tenancy over it runs to its
     lease end - and then it cannot be renewed at a rent its tenant cannot carry. The card says the numbers (their pay, the share, the
     rent the home would let for) and offers the two honest ways out: let them go, or sell with them in place. */
  const line = tenancyOverLine(S, prop, t);
  /* v676au - A TENANT WITH NO PAY DOES NOT GET A RENEWAL CARD WITH RENT ON IT. The scene offered "renew at the same rent"
     to a tenant who was out of work, and the renewal then signed a full-rent term nobody could pay. No pay at the lease
     end is the no-pay path the game already has: time to find work, or the end of the tenancy. */
  if (!(line.payLocal > 0)) {
    return decorateLandlordScene(S, {
      key: `lease_renew_${prop.id}_${l.count}`,
      category: 'money',
      recurring: true,
      title: `Lease ending, ${prop.name}`,
      text: `${t.name}'s 12-month lease on ${prop.name} is up, and they have no pay to renew it on. Give them three months to find work, renew it anyway at the same rent, or end the rental contract at the lease end. ${due.text}`,
      choices: [
        t.jobLost
          ? { label: 'Give them 3 months to find work', effect: () => giveTenantTime(S, prop.id) }
          : { label: 'Start the forcing out', effect: () => startEviction(S, prop.id) },
        { label: 'Renew for 12 months anyway at the same rent (the rent is still owed)', effect: () => renewLease(S, prop.id, 'anyway') },
        { label: `Let them go at the lease end (the ${homeNoun(prop)} stands empty)`, effect: () => endTenancy(S, prop, leaseOverReason(S, prop, t)) }
      ]
    }, { kind: 'lease_nopay', propId: prop.id, tenantId: t.personId, leaseCount: l.count, nopayFirst: t.jobLost ? 'time' : 'evict' });
  }
  if (line.over) {
    const marketLocal = Math.round(convertCurrency(marketMonthlyRentNative(S, prop), prop.country || S.country, S.country, S.year));
    const countryName = getCountry(prop.country || S.country).name;
    const nobodyClause = rentAffordability(S, prop).affordable
      ? ''
      : ` The rent it would let for is ${formatMoney(marketLocal, S.country)} a month, and no tenant in ${countryNameInSentence(countryName)} can take that on either.`;
    return decorateLandlordScene(S, {
      key: `lease_renew_${prop.id}_${l.count}`,
      category: 'money',
      recurring: true,
      title: `Lease ending, ${prop.name}`,
      text: `${t.name}'s 12-month lease on ${prop.name} is up. The rent is ${formatMoney(rentLocal, S.country)}/month and ${t.name} earns ${formatMoney(line.payLocal, S.country)}/month, so it is ${line.sharePct}% of their pay - over the ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% line, which means this rental contract cannot be renewed at this rent. They have been there ${t.monthsHere} months.${staleLine} Keeping them means ${formatMoney(line.maxRentLocal, S.country)}/month, the most their pay can carry, which is ${formatMoney(Math.max(0, marketLocal - line.maxRentLocal), S.country)} a month below the ${formatMoney(marketLocal, S.country)} the ${homeNoun(prop)} would let for.${nobodyClause}${due ? ` ${due.text}` : ''}`,
      choices: [
        { label: `Renew at ${formatMoney(line.maxRentLocal, S.country)}/mo, the most ${t.name} can carry`, effect: () => renewLease(S, prop.id, 'carry') },
        { label: `Let them go at the lease end (the ${homeNoun(prop)} stands empty)`, effect: () => endTenancy(S, prop, leaseOverReason(S, prop, t)) },
        { label: `Sell the ${homeNoun(prop)} with the tenant in place (about 10% less)`, effect: () => renewLease(S, prop.id, 'sell') }
      ]
    }, { kind: 'lease_over', propId: prop.id, tenantId: t.personId, leaseCount: l.count });
  }
  return decorateLandlordScene(S, {
    key: `lease_renew_${prop.id}_${l.count}`,
    category: 'money',
    recurring: true,
    title: `Lease ending, ${prop.name}`,
    text: `${t.name}'s 12-month lease on ${prop.name} is up. The rent is ${formatMoney(rentLocal, S.country)}/month and ${t.name} has been there ${t.monthsHere} months.${staleLine} Renew at ${correctedHere ? 'the corrected rent' : `the same rent`}, raise it 5% to ${formatMoney(raiseLocal, S.country)} (they may accept, ask to meet you halfway, or leave), or sell the ${homeNoun(prop)} with ${t.name} still in it (a buyer pays about 10% less with a tenant in it).${due ? ` ${due.text}` : ''}`,
    choices: [
      { label: `Renew at ${correctedHere ? 'the corrected rent' : 'the same rent'} (${formatMoney(renewLocal, S.country)}/month)`, effect: () => renewLease(S, prop.id, 'same') },
      { label: `Raise the rent 5% to ${formatMoney(raiseLocal, S.country)}/month (they may refuse)`, effect: () => renewLease(S, prop.id, 'raise', 5) },
      { label: `Sell the ${homeNoun(prop)} with the tenant in place (about 10% less)`, effect: () => renewLease(S, prop.id, 'sell') }
    ]
  }, { kind: 'lease', propId: prop.id, tenantId: t.personId, leaseCount: l.count });
}

/* One card per standing renewal, never two, and the card takes the decision slot when nothing else is in it. */
export function reconcileLeaseRenewalScenes(S) {
  if (!S || !S.housing || !Array.isArray(S.housing.properties)) return 0;
  const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  let ensured = 0;
  /* Full review A: a waiting arrears card follows the one balance. */
  for (const scene of [S.activeScene, ...(S.sceneQueue || [])]) {
    if (!scene || scene.landlordSnapshot?.kind !== 'arrears') continue;
    const prop = findPropertyOrUnit(S, scene.landlordSnapshot.propId);
    const t = prop?.landlord?.tenant;
    if (!prop || !t) continue;
    const parts = arrearsSceneParts(S, prop, t);
    if (scene.text !== parts.text || JSON.stringify(scene.landlordSnapshot.labels || []) !== JSON.stringify(parts.labels)) {
      scene.title = parts.title; scene.text = parts.text;
      scene.landlordSnapshot.title = parts.title; scene.landlordSnapshot.text = parts.text; scene.landlordSnapshot.labels = parts.labels;
      (scene.choices || []).forEach((c, i) => { if (parts.labels[i]) c.label = parts.labels[i]; });
      ensured += 1;
    }
  }
  for (const prop of S.housing.properties) {
    const L = prop && prop.landlord;
    if (!L || !L.tenant) continue;
    const l = L.lease;
    if (!l || !l.renewalOffered || !(Number(l.monthsLeft) <= 0)) continue;
    if (!l.renewalWaitFrom) l.renewalWaitFrom = nowIdx;
    /* v676t - TIME GIVEN IS A DECISION. While the tenant's three months run, or an eviction is under way, the renewal
       question is answered and the card stays away; it comes back if they are still without pay when the time is up. */
    if (L.tenant && (L.tenant.eviction || Number(L.tenant.graceMonthsLeft) > 0)) continue;
    const key = `lease_renew_${prop.id}_${l.count}`;
    /* v676t - A RENEWAL ANSWERED ONCE MUST STILL BE ANSWERABLE NEXT TERM. The reply was remembered against a key the next term
       reuses (the key carries the lease count, and renewing does not raise it), so the second time this lease ran out the card
       opened with a choice that silently did nothing: his save carries the mark on both renewals and both leases standing at
       0 months. A standing renewal has no answer on file, so the mark goes. */
    if (S.housing.landlordSceneReplies && S.housing.landlordSceneReplies[key]) delete S.housing.landlordSceneReplies[key];
    const scene = leaseRenewalScene(S, prop);
    const present = (S.activeScene && S.activeScene.key === key) ? S.activeScene
      : (S.sceneQueue || []).find(q => q && q.key === key);
    if (present) {
      /* A card built before the tenant lost their pay must not keep offering renewals the writer now refuses. */
      if (scene && (present.landlordSnapshot?.kind !== scene.landlordSnapshot?.kind || JSON.stringify(present.landlordSnapshot?.labels || []) !== JSON.stringify(scene.landlordSnapshot?.labels || []))) {
        if (present === S.activeScene) S.activeScene = scene;
        else S.sceneQueue[S.sceneQueue.indexOf(present)] = scene;
        ensured += 1;
      }
      continue;
    }
    if (scene && queueScene(S, scene)) ensured += 1;
  }
  if (!S.activeScene && Array.isArray(S.sceneQueue) && S.sceneQueue.length) {
    const i = S.sceneQueue.findIndex(q => q && String(q.key || '').startsWith('lease_renew_'));
    if (i >= 0) { S.activeScene = S.sceneQueue.splice(i, 1)[0]; ensured += 1; }
  }
  return ensured;
}

export function endTenancy(S, prop, reason = 'left') {
  if (!prop) return { ok: false, msg: 'Property not found.' };
  /* Batch55 playtest: the card said the tenant stays and keeps
     renting from the new owner, yet the owner could end that
     rental contract before the agreed sale closed and the tenant
     left with the deposit. An agreed sale keeps its tenant; a
     tenant leaving on their own still leaves. */
  if (String(reason).startsWith('you ') && prop.landlord?.tenant) {
    const soldRec = agreedSaleOf(S, prop);
    if (soldRec) return { ok: false, msg: `${prop.unitLabel || prop.name} ${saleStatePhrase(soldRec)}. ${prop.landlord.tenant.name} stays there under the new owner, so the rental contract cannot be ended now. Nothing was changed.` };
  }
  const L = normalizeLandlordState(S, prop);
  if (!L.tenant) return { ok: false, msg: 'There is no tenant at this property.' };
  const t = L.tenant;
  const name = t.name;
  /* Weak14-C: A LANDLORD ENDING A TENANCY GIVES NOTICE, BY COUNTRY.
     "End the contract" sent a paying tenant out the same day, mid
     lease, with no notice at all — the whole eviction law beside it
     (notice months, court, cost) could be walked around with one
     free button. A landlord-initiated ending now runs the country's
     notice period first: rent keeps coming in, the deposit is
     settled when they actually leave, and the card counts it down.
     A tenant leaving on their own, at a lease end, over damage or a
     rise, or under a court order, still leaves when that happens. */
  const landlordEnding = /^you (ended|took|moved)/.test(String(reason));
  if (landlordEnding && !t.eviction && Number(L.lease?.monthsLeft) > 0) {
    if (L.noticeToLeave) {
      const left = Math.max(1, Math.round(Number(L.noticeToLeave.monthsLeft) || 1));
      return { ok: false, notice: true, msg: `${name} already has notice to leave ${prop.name}: ${left} month${left === 1 ? '' : 's'} left, rent still due until they go. Nothing was changed.` };
    }
    const commercial = isShopOrOffice(prop);
    const months = Math.max(1, Math.min(leaseNoticeMonths(S, prop), Math.round(Number(L.lease.monthsLeft))));
    L.noticeToLeave = { monthsLeft: months, months, reason, offMarket: /took it off/.test(String(reason)),
      givenYear: S.year, givenMonth: S.month };
    t.relationship = clamp(t.relationship - 10);
    recordJournal(S, `You gave ${name} notice to leave ${prop.name}: ${months} month${months === 1 ? "'s" : "s'"} notice, the ${commercial ? 'commercial lease notice period here, longer than a home gets' : 'notice period here'} (modelled estimate). Rent is still due until they go, and the deposit is settled when they leave.`, 'housing');
    return { ok: true, notice: true, noticeMonths: months, commercial,
      msg: `${name} has ${months} month${months === 1 ? "'s" : "s'"} notice to leave ${prop.name}${commercial ? ', the commercial lease notice (modelled estimate)' : ''}. Rent is still due until they go; the deposit is settled when they leave.` };
  }
  L.noticeToLeave = null;
  const deductions = (L.damage || [])
    .filter(d => d.tenantCaused && (d.status === 'open' || d.status === 'ignored'))
    .map(d => ({ label: d.label, costLocal: d.costLocal }));
  const total = deductions.reduce((a, d) => a + d.costLocal, 0);
  /* v645 - THE DEPOSIT PAYS WHAT THE TENANT OWES BEFORE ANY OF IT GOES BACK, the same order the eviction countdown uses: arrears
     first, then damage, then the rest returns. What the deposit did not cover stays on the tenancy's receivable, which outlives
     the tenant: the balance is one number and it is not rewritten here. */
  const heldLocal = L.deposit.held ? L.deposit.amountLocal : 0;
  const arrearsOwed = tenantArrearsLocal(S, prop, t);
  const arrearsCovered = Math.min(arrearsOwed, heldLocal);
  if (arrearsCovered > 0) { collectTenancyArrears(S, prop, t, arrearsCovered); L.deposit.amountLocal = heldLocal - arrearsCovered; L.deposit.arrearsKeptLocal = arrearsCovered; }
  /* P4 - ARREARS THAT OUTLIVE THE DEPOSIT DO NOT VANISH WITH THE TENANT. The line said "and Z is still owed" and then the tenant,
     and the debt with them, was dropped: the balance left the book with no receivable behind it. What the deposit did not cover is
     now carried as money the tenant owes the player, the same receivable the lease-end path used, and the line says so. */
  const arrearsLeft = tenantArrearsLocal(S, prop, t);
  const arrearsNote = arrearsOwed > 0 ? ` The deposit covered ${formatMoney(arrearsCovered, S.country)} of the ${formatMoney(arrearsOwed, S.country)} rent owed${arrearsLeft > 0 ? `, and ${formatMoney(arrearsLeft, S.country)} is still owed: it is on your books as money ${name} owes you, counted in your net worth up to what they actually have to pay it with` : ''}.` : '';
  const noun = homeNoun(prop);
  const depositLocal = L.deposit.held ? L.deposit.amountLocal : 0;
  const deductible = Math.min(total,depositLocal);
  const remainder = Math.max(0,depositLocal-deductible);
  for(const d of L.damage||[])if(d.tenantCaused&&(d.status==='open'||d.status==='ignored'||d.status==='cheap-fixed')){d.tenantCaused=false;d.previousTenantDamage=true;} /* Weak14-C: a cheap fix the old tenant's deposit paid for can break again under the NEXT tenant; it was still marked tenant-caused, so the new tenant's deposit was charged for the old tenant's window. */
  releaseTenantShopJob(S, prop, t); /* v676ci - a tenancy that ends takes the job at his shop with it */
  L.tenant = null;
  L.voidMonths = 0;
  L.lease = { termMonths: 12, monthsLeft: 12, count: L.lease.count, renewalOffered: false };
  /* THE DEBT OUTLIVES THE TENANCY ON THE RECORD IT ALREADY HAS. The balance is on the receivable, so ending the tenancy
     only detaches it: no second record is written here, and the same figure is the one Finance counts and the tick pays. */
  adoptTenancyArrears(S, prop, t);

  if (total <= 0) {
    if (depositLocal > 0) {
      payDepositOut(S, depositLocal, `Deposit returned to ${name}. ${prop.name} left in good order`);
      L.deposit.held = false;
      L.deposit.returnedLocal = depositLocal;
    } else if (arrearsCovered > 0) { L.deposit.held = false; L.deposit.returnedLocal = 0; }
    L.deposit.keptLocal = arrearsCovered;
    recordJournal(S, `${name} left ${prop.name} (${reason}). The ${noun} was in good order${depositLocal > 0 ? `, so ${arrearsCovered > 0 ? 'the rest of the' : 'the full'} ${formatMoney(depositLocal, S.country)} deposit went back` : ''}.${arrearsNote}`, 'money');
    return { ok: true, msg: arrearsCovered > 0 ? `${name} left. No damage. The deposit went to the rent owed first.${depositLocal > 0 ? ' The rest was returned.' : ''}` : `${name} left. No damage, the full deposit was returned.`, deductions: [], totalLocal: 0, remainderLocal: depositLocal };
  }
  /* Real damage: the player decides — keep it, return it, or go to court. */
  L.depositSettlement = {
    tenantName: name,
    reason,
    arrearsKeptLocal: arrearsCovered,
    items: deductions,
    totalLocal: deductible,
    damageTotalLocal: total,
    unrecoveredLocal: Math.max(0,total-deductible),
    remainderLocal: remainder,
    depositLocal,
    status: 'pending'
  };
  recordJournal(S, `${name} left ${prop.name} (${reason}). Damage found: ${deductions.map(d => `${d.label.toLowerCase()} (${formatMoney(d.costLocal, S.country)})`).join(', ')}, ${formatMoney(total, S.country)} against a ${formatMoney(depositLocal, S.country)} deposit. Decide what to do with it.${arrearsNote}`, 'money');
  queueScene(S, decorateLandlordScene(S, {
    key:`deposit_${prop.id}_${S.year}_${S.month}`,category:'money',title:`Deposit · ${prop.name}`,
    text:`Damage ${formatMoney(total,S.country)} · Deposit ${formatMoney(depositLocal,S.country)} · Uncovered ${formatMoney(Math.max(0,total-deductible),S.country)}.`,
    choices:[{label:`Deduct ${formatMoney(deductible,S.country)} · Return ${formatMoney(remainder,S.country)}`,effect:()=>settleDeposit(S,prop.id,'keep')},{label:`Return full ${formatMoney(depositLocal,S.country)}`,effect:()=>settleDeposit(S,prop.id,'return')},{label:`Deduct half the damage, ${formatMoney(Math.round(deductible/2),S.country)} · Return ${formatMoney(depositLocal-Math.round(deductible/2),S.country)}`,effect:()=>settleDeposit(S,prop.id,'half')}]
  },{kind:'deposit',propId:prop.id,settlement:L.depositSettlement}));
  return { ok: true, msg: `${name} left. Damage of ${formatMoney(total, S.country)}, decide what happens to the deposit.${arrearsNote}`, deductions, totalLocal: total, remainderLocal: remainder };
}


/* A deposit going back is the tenant's money, already counted as owed.
   If the cash was spent, savings cover it next, and any rest stands as
   a named loan — cash never goes negative to return a deposit. */
export function payDepositOut(S, amountLocal, label) {
  const amount = Math.max(0, Math.round(Number(amountLocal) || 0));
  if (!(amount > 0)) return { paid: 0, fromSavings: 0, borrowed: 0 };
  const cash = Math.max(0, Math.round(Number(S.money.cash) || 0));
  const fromSavings = Math.min(amount - Math.min(amount, cash), Math.max(0, Math.round(Number(S.money.savings) || 0)));
  if (fromSavings > 0) { moveBalance(S, 'savings', -fromSavings, label, 'housing'); walletMove(S, fromSavings, label, 'housing'); }
  const borrowed = Math.max(0, amount - cash - fromSavings);
  if (borrowed > 0) {
    S.money.loans = S.money.loans || [];
    S.money.loans.push({ id: nextId(S, 'loan'), label: 'Deposit owed back to a tenant', balance: borrowed,
      monthlyPayment: Math.max(1, Math.ceil(borrowed / 12)), annualRate: 0, remainingMonths: 12,
      country: S.country, missedMonths: 0 });
    walletMove(S, borrowed, 'Borrowed to return a tenant deposit', 'housing');
    recordJournal(S, `The deposit money had been spent, so ${formatMoney(borrowed, S.country)} of it stands as a loan you owe: a tenant's deposit is never paid out of a negative balance.`, 'money');
  }
  walletMove(S, -amount, label, 'housing');
  return { paid: amount, fromSavings, borrowed };
}

export function settleDeposit(S, propId, choice) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const L = normalizeLandlordState(S, prop);
  const st = L.depositSettlement;
  if (!st || st.status !== 'pending') return { ok: false, msg: 'There is no deposit dispute waiting at this property.' };
  const law = evictionLawFor(prop.country || S.country, S.year);
  if (choice === 'keep') {
    st.totalLocal=Math.min(Math.max(0,st.totalLocal||0),Math.max(0,st.depositLocal||0));
    st.remainderLocal=Math.max(0,st.depositLocal-st.totalLocal);
    if (st.remainderLocal > 0) {
      payDepositOut(S, st.remainderLocal, `Deposit returned to ${st.tenantName} after deductions. ${prop.name}`);
    }
    L.deposit.held = false;
    /* Weak14-C: kept means everything kept. The arrears part was
       taken before the damage choice and then dropped from the
       record, so kept + returned no longer came to the deposit. */
    L.deposit.keptLocal = st.totalLocal + (Number(st.arrearsKeptLocal) || Number(L.deposit.arrearsKeptLocal) || 0);
    L.deposit.returnedLocal = st.remainderLocal;
    st.status = 'kept';
    recordJournal(S, `You kept ${formatMoney(st.totalLocal, S.country)} of ${st.tenantName}'s deposit for the damage at ${prop.name} and returned ${formatMoney(st.remainderLocal, S.country)}.`, 'money');
    return { ok: true, msg: `Kept ${formatMoney(st.totalLocal, S.country)} for the damage, returned ${formatMoney(st.remainderLocal, S.country)}.` };
  }
  if (choice === 'return') {
    if (st.depositLocal > 0) {
      payDepositOut(S, st.depositLocal, `Deposit returned in full to ${st.tenantName}. ${prop.name}`);
    }
    L.deposit.held = false;
    L.deposit.returnedLocal = st.depositLocal;
    L.deposit.keptLocal = Number(st.arrearsKeptLocal) || Number(L.deposit.arrearsKeptLocal) || 0;
    st.status = 'returned';
    recordJournal(S, `You returned ${st.tenantName}'s full ${formatMoney(st.depositLocal, S.country)} deposit for ${prop.name}, damage and all.`, 'money');
    return { ok: true, msg: `Returned the full ${formatMoney(st.depositLocal, S.country)} deposit.` };
  }
  if (choice === 'half') {
    const kept = Math.round(Math.min(Math.max(0,st.totalLocal||0),Math.max(0,st.depositLocal||0)) / 2);
    const returned = Math.max(0, st.depositLocal - kept);
    if (returned > 0) payDepositOut(S, returned, `Deposit returned to ${st.tenantName} after half the damage was deducted. ${prop.name}`);
    L.deposit.held = false;
    L.deposit.keptLocal = kept + (Number(st.arrearsKeptLocal) || Number(L.deposit.arrearsKeptLocal) || 0);
    L.deposit.returnedLocal = returned;
    st.status = 'half';
    recordJournal(S, `You deducted half the damage from ${st.tenantName}'s deposit at ${prop.name}, ${formatMoney(kept, S.country)}, and returned ${formatMoney(returned, S.country)}. The rest of the damage is your cost.`, 'money');
    return { ok: true, msg: `Kept ${formatMoney(kept, S.country)} for half the damage, returned ${formatMoney(returned, S.country)}.` };
  }
  if(choice==='court')return{ok:false,msg:'Court review unavailable: this case has no evidence or collection process. No fee charged.'};
  return { ok: false, msg: 'Choose what to do with the deposit: keep it, return it, or go to court.' };
}

/* ------------------------------------------------------------------ *
   Damage — fix it now, fix it cheaply, or ignore it.
   ------------------------------------------------------------------ */
export function fixDamage(S, propId, damageId, mode) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const L = normalizeLandlordState(S, prop);
  const d = (L.damage || []).find(x => x.id === damageId);
  if (!d) return { ok: false, msg: 'That damage is no longer on the list.' };
  if (d.status !== 'open' && d.status !== 'ignored') return { ok: false, msg: 'That damage is already fixed.' };
  if (d.status === 'ignored' && mode === 'ignore') return { ok: false, msg: 'That damage is already left unfixed. Fix it properly or cheaply when you are ready.' };
  const t = L.tenant;
  if (mode === 'full' || mode === 'adapt') {
    /* Weak16-D: 'adapt' is a proper fix plus protection against the
       next flood/storm, quoted at 125% of the repair and charged at
       exactly that. Relief stamped at the damage is credited once;
       the cash gate is the charge less relief, so relief can actually
       be used by the household it was stamped for. Insurance still
       pays on the repair itself, never on the upgrade. */
    const adapt = mode === 'adapt' && (d.key === 'flood' || d.key === 'storm');
    const charge = adapt ? Math.round(d.costLocal * 1.25) : d.costLocal;
    const relief = d.reliefPaidLocal ? 0 : Math.min(Math.max(0, Number(d.reliefLocal) || 0), charge);
    /* Weak20-A: the repair demanded the whole bill in cash and the
       insurer's share came back after, so an insured owner without
       the full bill in hand could not use the cover they paid for.
       The claim, relief and deposit are known before any money
       moves: they are credited first and the cash gate is the
       player's own share. Ledger lines keep their names and amounts;
       only the order and the gate change. */
    const claimFirst = insuranceClaimFor(S, prop, d);
    const depositFirst = d.tenantCaused && L.deposit.held
      ? Math.min(d.costLocal, Math.max(0, Math.round(Number(L.deposit.amountLocal) || 0))) : 0;
    const ownShare = charge - claimFirst - relief - depositFirst;
    if ((Number(S.money?.cash) || 0) < ownShare) {
      return { ok: false, msg: `A proper fix costs ${formatMoney(charge, S.country)}${claimFirst > 0 ? `, insurance pays ${formatMoney(claimFirst, S.country)} of it first` : ''}${relief > 0 ? `, relief covers ${formatMoney(relief, S.country)}` : ''}, so your share is ${formatMoney(ownShare, S.country)}, not enough cash.` };
    }
    if (claimFirst > 0) {
      walletMove(S, claimFirst, `Insurance paid toward repair: ${d.label} at ${prop.name}`, 'housing');
      const ins = normalizePropertyInsurance(S, prop);
      const b = insuranceClaimBreakdown(S, prop, d);
      ins.claims.push({ year: S.year, month: S.month, label: d.label, costLocal: d.costLocal,
        paidLocal: claimFirst, excessLocal: b.excessLocal, yourShareLocal: b.yourShareLocal,
        sharePct: b.sharePct, cover: b.cover });
      recordJournal(S, `Insurance claim paid: your ${b.coverLabel.toLowerCase()} on ${prop.name} paid ${formatMoney(claimFirst, S.country)} of the ${formatMoney(d.costLocal, S.country)} repair (${b.sharePct}% after the first ${formatMoney(b.excessLocal, S.country)} you pay yourself, the excess). Your share was ${formatMoney(b.yourShareLocal, S.country)}.`, 'housing');
    }
    if (relief > 0) {
      walletMove(S, relief, `Disaster relief toward repair: ${d.label} at ${prop.name}`, 'housing');
      d.reliefPaidLocal = relief;
      recordJournal(S, `Relief paid ${formatMoney(relief, S.country)} toward the ${d.label.toLowerCase()} repair at ${prop.name} (modelled).`, 'housing');
    }
    walletMove(S, -charge, adapt ? `Repair and ${d.key} protection: ${d.label} at ${prop.name}` : `Repair: ${d.label} at ${prop.name}`, 'housing');
    if (adapt) {
      prop.climateProtection = { ...(prop.climateProtection || {}), [d.key]: true };
    }
    /* Batch47 playtest: tenant damage "comes from the deposit" in
       every sentence, but fixing it now charged the owner in full
       and the tenant later got the whole deposit back. The deposit
       held pays first; only the rest is the owner's money, and the
       deposit left to return falls by what it paid. */
    const depositPaid = depositFirst;
    if (depositPaid > 0) {
      L.deposit.amountLocal -= depositPaid;
      d.depositPaidLocal = depositPaid;
    }
    const claim = claimFirst;
    d.status = 'fixed';
    prop.conditionPct = clamp((prop.conditionPct ?? 100) + (adapt ? 4 : 2), 0, 100);
    if (t) t.relationship = clamp(t.relationship + 3);
    /* v676b - MAINTENANCE ON A BUILDING IS NOT A MOMENT IN HIS LIFE (parent ruling, 5 Dec 2026): it says its piece in the
       repair log, where it can be read, and it is not a page with Cherish, Proud and Regret under it. */
    noteRepair(S, `Fixed ${d.label.toLowerCase()} at ${prop.name} properly (${formatMoney(charge, S.country)}${depositPaid > 0 ? `, the tenant's deposit paid ${formatMoney(depositPaid, S.country)} of it` : ''}).`, 'fixed-properly:' + prop.name);
    const back = claim + relief + depositPaid;
    const adaptNote = adapt ? ` ${prop.name} is now protected against the next ${d.key}: it should bite less often and less hard.` : '';
    return { ok: true, msg: (back > 0
      ? `Fixed properly for ${formatMoney(charge, S.country)}. ${[claim > 0 ? `Insurance paid ${formatMoney(claim, S.country)}` : '', relief > 0 ? `relief paid ${formatMoney(relief, S.country)}` : '', depositPaid > 0 ? `the tenant's deposit paid ${formatMoney(depositPaid, S.country)}` : ''].filter(Boolean).join(', ')} of it back, so you paid ${formatMoney(charge - back, S.country)}.`
      : `Fixed properly for ${formatMoney(charge, S.country)}.`) + adaptNote };
  }
  if (mode === 'cheap') {
    const cheapCost = Math.round(d.costLocal * 0.4);
    const reliefCheap = d.reliefPaidLocal ? 0 : Math.min(Math.max(0, Number(d.reliefLocal) || 0), cheapCost);
    const depositPaidCheap = d.tenantCaused && L.deposit.held
      ? Math.min(cheapCost, Math.max(0, Math.round(Number(L.deposit.amountLocal) || 0))) : 0;
    if ((Number(S.money?.cash) || 0) < cheapCost - reliefCheap - depositPaidCheap) {
      return { ok: false, msg: `Even a cheap fix costs ${formatMoney(cheapCost, S.country)}, not enough cash.` };
    }
    if (reliefCheap > 0) {
      walletMove(S, reliefCheap, `Disaster relief toward repair: ${d.label} at ${prop.name}`, 'housing');
      d.reliefPaidLocal = reliefCheap;
    }
    walletMove(S, -cheapCost, `Cheap repair: ${d.label} at ${prop.name}`, 'housing');
    if (depositPaidCheap > 0) {
      L.deposit.amountLocal -= depositPaidCheap;
      d.depositPaidLocal = depositPaidCheap;
    }
    d.status = 'cheap-fixed';
    prop.conditionPct = clamp((prop.conditionPct ?? 100) + 1, 0, 100);
    /* the cheap fix is the same bill in a quieter voice: repair log, never the month feed. */
    noteRepair(S, `Patched ${d.label.toLowerCase()} at ${prop.name} cheaply (${formatMoney(cheapCost, S.country)}). It may break again.`, 'patched-cheaply:' + prop.name);
    const backCheap = depositPaidCheap + reliefCheap;
    return { ok: true, msg: backCheap > 0
      ? `Patched cheaply for ${formatMoney(cheapCost, S.country)}. ${[depositPaidCheap > 0 ? `The tenant's deposit paid ${formatMoney(depositPaidCheap, S.country)}` : '', reliefCheap > 0 ? `relief paid ${formatMoney(reliefCheap, S.country)}` : ''].filter(Boolean).join(', ')} of it, so you paid ${formatMoney(cheapCost - backCheap, S.country)}. It may break again.`
      : `Patched cheaply for ${formatMoney(cheapCost, S.country)}. It may break again.` };
  }
  /* ignore */
  d.status = 'ignored';
  prop.conditionPct = Math.max(25, (prop.conditionPct ?? 100) - 4);
  if (t) {
    t.relationship = clamp(t.relationship - 12);
    recordJournal(S, `You left ${d.label.toLowerCase()} at ${prop.name} unfixed. ${t.name} is not happy living with it.`, 'housing');
    if (t.relationship < 15) {
      recordJournal(S, `${t.name} has had enough of the broken ${d.label.toLowerCase()} at ${prop.name} and is moving out.`, 'money');
      endTenancy(S, prop, 'left over unfixed damage');
      return { ok: true, msg: `Ignored it, and ${t.name} moved out over it.` };
    }
  }
  return { ok: true, msg: t ? 'Left unfixed, the condition falls and the tenant notices.' : 'Left unfixed. The condition falls.' };
}

/* ------------------------------------------------------------------ *
   Lease renewal — the player chooses, the tenant answers.
   ------------------------------------------------------------------ */
/* v676ab - THE CORRECTED RENT, AT THE LEASE EVENT. Called at the top of every renewal. If the home's value was CORRECTED while the
   lease ran (a correction, never an ordinary value change: see setPropertyValueLocal's correction argument), the rent in force becomes
   the market rent off the corrected value, the mark clears, and the diary says both figures and why. A home that was never corrected
   returns null and nothing happens. */
export function correctedRentAtLeaseEvent(S, prop, L = normalizeLandlordState(S, prop)) {
  if (!prop || !L || !L.tenant || !prop.rentStaleValue) return null;
  const before = effectiveMonthlyRentNative(S, prop);
  const after = marketMonthlyRentNative(S, prop);
  delete prop.rentStaleValue;
  if (!(after > 0) || after === before) return null;
  L.lease.rentNative = Math.round(after);
    writeRentInForce(S, prop, L.lease.rentNative);
  const cid = prop.country || S.country;
  const beforeLocal = Math.round(convertCurrency(before, cid, S.country, S.year));
  const afterLocal = Math.round(convertCurrency(after, cid, S.country, S.year));
  recordJournal(S, `The rent on ${prop.name} was worked out from a value that was wrong, so it now follows the corrected one: ${formatMoney(beforeLocal, S.country)} a month becomes ${formatMoney(afterLocal, S.country)} from this lease.`, 'money');
  return { beforeLocal, afterLocal };
}

/* v676dp - a new term stamps the rent it was signed at, the same two fields a new tenancy writes. The rent in force is written
   first in each branch, so this reads the figure the term actually carries rather than a second computation of it. */
function stampSignedRent(S, prop) {
  const L = prop && prop.landlord;
  if (!L || !L.lease) return;
  L.lease.signedRentNative = Math.round(effectiveMonthlyRentNative(S, prop));
  L.lease.signedRentLocal = Math.round(effectiveMonthlyRentLocal(S, prop));
}
/* Weak14-C: a deposit is a number of months of the rent in force.
   When a rise is agreed the tenant tops it up to the same number of
   months at the new rent, held like the rest of it — not income —
   and the record says how much of it arrived as a top-up. */
function topUpDepositToRent(S, prop) {
  const L = prop && prop.landlord;
  if (!L || !L.tenant || !L.deposit?.held) return 0;
  const months = Math.max(0, Math.round(Number(L.deposit.months) || 0));
  if (!months) return 0;
  const due = months * effectiveMonthlyRentLocal(S, prop);
  const held = Math.max(0, Math.round(Number(L.deposit.amountLocal) || 0));
  const topUp = Math.max(0, due - held);
  if (!topUp) return 0;
  walletMove(S, topUp, `Deposit top-up from ${L.tenant.name}, ${prop.name} (${months} ${months === 1 ? "month's" : "months'"} rent at the new rent, held) — held for the tenant, not income`, 'tenant_deposit');
  L.deposit.amountLocal = held + topUp;
  L.deposit.topUpLocal = (Number(L.deposit.topUpLocal) || 0) + topUp;
  recordJournal(S, `${L.tenant.name} topped the deposit on ${prop.name} up by ${formatMoney(topUp, S.country)} to ${formatMoney(L.deposit.amountLocal, S.country)}, ${months} ${months === 1 ? "month's" : "months'"} rent at the new rent. It is held for them, not income.`, 'money');
  return topUp;
}
export function renewLease(S, propId, choice, raisePct = 5) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const L = normalizeLandlordState(S, prop);
  if (!L.tenant) return { ok: false, msg: 'There is no tenant to renew with at this property.' };
  const soldRefusal = soldTenantRefusal(S, prop, 'the lease cannot be renewed or changed');
  if (soldRefusal) return soldRefusal;
  const t = L.tenant;
  const market = marketStateFor(S, prop.country || S.country);
  /* the corrected value is applied once, before the choice, so every way of renewing starts from a rent the game believes */
  correctedRentAtLeaseEvent(S, prop, L);
  /* v676au - A RENEWAL IS A NEW TENANCY, SO THE 40% LINE APPLIES TO IT. The scene offered "the most the tenant can carry"
     while the card offered "renew, same rent" for a rent the same tenant could not carry: one rule, two routes, and the
     card route won because it wrote the lease without asking the question. The check lives here, in the writer both
     routes call, so no route can sign a term the door would have refused. A tenant with no pay does not renew at all:
     they take the no-pay path, three months to find work or the end of the tenancy. */
  if (choice === 'raise') {
    /* Weak14-C: rent rises have a country ceiling at a renewal
       (modelled estimate, propertyLandlordData). Above it the rise
       is refused in plain words, never silently cut. */
    const cap = rentRaiseCapPct(prop.country || S.country);
    if ((Number(raisePct) || 5) > cap) {
      return { ok: false, msg: `A rent rise here is capped at ${cap}% at one renewal (modelled estimate). Ask for ${cap}% or less, or renew at the same rent. Nothing was changed.` };
    }
  }
  if (choice === 'same' || choice === 'raise') {
    const over = tenancyOverLine(S, prop, t);
    if (!(over.payLocal > 0)) {
      return { ok: false, msg: `${t.name} has no pay, so this lease cannot be renewed at a rent. Give them three months to find work, renew it anyway at the same rent, or end the rental contract.` };
    }
    const signingLocal = choice === 'raise'
      ? rentRaiseQuote(S, prop, clamp(Number(raisePct) || 5, 1, 20)).local
      : over.rentLocal;
    if (signingLocal > over.maxRentLocal) {
      return { ok: false, msg: `${rentOverLineSentence(S, prop, { name: t.name, rentLocal: signingLocal, payLocal: over.payLocal })} Renew at ${formatMoney(over.maxRentLocal, S.country)} instead.` };
    }
  }
  if (choice === 'same' || choice === 'anyway') {
    /* Weak14-C: the tenant answers a renewal too. A tenancy worn
       down to the same standing at which ignored damage sends them
       out does not sign another year because the button was tapped. */
    if (Number(t.relationship) < 15 && Number(L.lease.monthsLeft) <= 0) {
      const who = t.name;
      endTenancy(S, prop, 'chose not to renew');
      return { ok: true, outcome: 'left', msg: `${who} chose not to renew the lease on ${prop.name} and moved out. The deposit was settled as they left.` };
    }
    L.lease.monthsLeft = 12;
    L.lease.timeGiven = false; /* v676ck - a new term starts with no grace behind it */
    L.lease.renewalOffered = false;
    /* v676t - THE CYCLE GOES IN THE KEY. A new term is a new cycle, so a renewal answered in one term cannot
       answer the next one: the reply mark carries the count it was given in. */
    L.lease.count = (Number(L.lease.count) || 0) + 1;
    L.lease.signedYear = S.year;
    t.relationship = clamp(t.relationship + 5);
    const mkt = Math.round(convertCurrency(marketMonthlyRentNative(S, prop), prop.country || S.country, S.country, S.year));
    const now = effectiveMonthlyRentLocal(S, prop);
    /* v676ah - "AT THE SAME RENT" IS GONE FROM BOTH SENTENCES, not reworded. When a correction moved the rent at this lease event the
       line said "renewed at the same 13,975" about a rent that had just changed, which is a past-tense claim about a change that did
       not happen. The renewal is the fact; the figure is not asserted here. */
    recordJournal(S, `${t.name} renewed the lease on ${prop.name} for another 12 months.${Math.abs(mkt - now) / Math.max(1, now) >= 0.02 ? ` The home would let for ${formatMoney(mkt, S.country)} a month today (${mkt > now ? '+' : ''}${Math.round((mkt / Math.max(1, now) - 1) * 100)}%).` : ''}`, 'money');
    stampSignedRent(S, prop);
    return { ok: true, outcome: 'renewed', msg: `Lease renewed for 12 months.` };
  }
  if (choice === 'raise') {
    const pct = clamp(Number(raisePct) || 5, 1, 20);
    const marketAdj = market.state === 'rising' ? 0.10 : market.state === 'falling' ? -0.15 : 0;
    const acceptProb = clamp(0.55 + t.relationship / 200 - pct / 20 + marketAdj, 0.05, 0.95);
    const roll = rand(S);
    if (roll < acceptProb) {
      L.lease.rentNative = rentRaiseQuote(S, prop, pct).native; L.lease.signedYear = S.year;
    writeRentInForce(S, prop, L.lease.rentNative);
      L.lease.monthsLeft = 12;
    L.lease.timeGiven = false; /* v676ck - a new term starts with no grace behind it */
      L.lease.renewalOffered = false;
      /* v676t - THE CYCLE GOES IN THE KEY. A new term is a new cycle, so a renewal answered in one term cannot
         answer the next one: the reply mark carries the count it was given in. */
      L.lease.count = (Number(L.lease.count) || 0) + 1;
      t.relationship = clamp(t.relationship - 5);
      recordJournal(S, `${t.name} accepted a ${pct}% rent rise on ${prop.name}. Now ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)}/month for another 12 months.`, 'money');
    stampSignedRent(S, prop);
    topUpDepositToRent(S, prop);
      return { ok: true, outcome: 'accepted', pct, msg: `${t.name} accepted the ${pct}% rise, ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)}/month.` };
    }
    if (rand(S) < 0.5) {
      const halfPct = Math.max(1, Math.round(pct / 2));
      L.lease.rentNative = rentRaiseQuote(S, prop, halfPct).native; L.lease.signedYear = S.year;
    writeRentInForce(S, prop, L.lease.rentNative);
      L.lease.monthsLeft = 12;
    L.lease.timeGiven = false; /* v676ck - a new term starts with no grace behind it */
      L.lease.renewalOffered = false;
      /* v676t - THE CYCLE GOES IN THE KEY. A new term is a new cycle, so a renewal answered in one term cannot
         answer the next one: the reply mark carries the count it was given in. */
      L.lease.count = (Number(L.lease.count) || 0) + 1;
      t.relationship = clamp(t.relationship - 3);
      recordJournal(S, `${t.name} pushed back on the ${pct}% rise at ${prop.name} and you met halfway at ${halfPct}%. Now ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)}/month.`, 'money');
    stampSignedRent(S, prop);
    topUpDepositToRent(S, prop);
      return { ok: true, outcome: 'negotiated', pct: halfPct, msg: `${t.name} negotiated you down to ${halfPct}%, ${formatMoney(effectiveMonthlyRentLocal(S, prop), S.country)}/month.` };
    }
    const name = t.name;
    t.relationship = clamp(t.relationship - 15);
    endTenancy(S, prop, `left over a ${pct}% rent rise`);
    return { ok: true, outcome: 'left', pct, msg: `${name} refused the ${pct}% rise and moved out.` };
  }
  /* v676aa - THE HONEST THIRD WAY OUT: KEEP THEM AT A RENT THEY CAN CARRY. A landlord facing a tenancy the pay cannot carry is offered
     losing it or selling; the option a real one reaches for is keeping the tenant at the rent their wage actually supports. The card
     prints that rent and what it costs against what the home would otherwise let for, so the trade is visible rather than implied. */
  if (choice === 'carry') {
    const carryNative = carryRentNative(S, prop, t);
    if (!(carryNative > 0)) return { ok: false, msg: `${t.name} has no pay to carry a rent from.` };
    const marketLocal = Math.round(convertCurrency(marketMonthlyRentNative(S, prop), prop.country || S.country, S.country, S.year));
    /* v766 - THE RENT A LEASE SIGNS IS IN THE HOME'S MONEY; THE CARRY RENT IS IN THE TENANT'S. A tenant who lives in one country and
       rents a home in another was signing a lease at 40% of their pay as though it were already the home's money. */
    const carryHomeMoney = Math.round(convertCurrency(carryNative, tenantPayCountry(S, prop, t), prop.country || S.country, S.year));
    L.lease.rentNative = carryHomeMoney;
    writeRentInForce(S, prop, L.lease.rentNative);
    L.lease.monthsLeft = 12;
    L.lease.timeGiven = false; /* v676ck - a new term starts with no grace behind it */
    L.lease.renewalOffered = false;
    /* v676t - THE CYCLE GOES IN THE KEY. A new term is a new cycle, so a renewal answered in one term cannot
       answer the next one: the reply mark carries the count it was given in. */
    L.lease.count = (Number(L.lease.count) || 0) + 1;
    L.lease.signedYear = S.year;
    L.lease.rentBasisValueNative = Math.round(convertCurrency(Number(prop.valueInPlayerMoney) || 0, S.country, prop.country || S.country, S.year));
    t.relationship = clamp(t.relationship + 4);
    const carryLocal = effectiveMonthlyRentLocal(S, prop);
    /* v676be - THE PAY THE LINE NAMES HAS TO BE BOUND HERE. The line prints what their pay supports, and payNative was removed from
       this function when the carry rent moved into carryRentNative, so answering "renew at what they can carry" - the button the
       renewal card puts in front of him - threw ReferenceError and the month did not advance. Same reader as tenantPayNeededNative. */
    const payNative = Number(S?.people?.[t?.personId]?.career?.monthlyIncomeNative) || 0;
    recordJournal(S, `${t.name} renewed the lease on ${prop.name} at ${formatMoney(carryLocal, S.country)}/month, the most their ${formatMoney(Math.round(convertCurrency(payNative, prop.country || S.country, S.country, S.year)), S.country)} pay can carry (${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of it), for another 12 months. The ${homeNoun(prop)} would otherwise let for ${formatMoney(marketLocal, S.country)} a month, so you are ${formatMoney(Math.max(0, marketLocal - carryLocal), S.country)} a month below the market to keep them.`, 'money');
    stampSignedRent(S, prop);
    return { ok: true, outcome: 'carried', carryLocal, marketLocal, msg: `Renewed at ${formatMoney(carryLocal, S.country)}/month, about ${aboutMoney(Math.max(0, marketLocal - carryLocal), S.country)} below the market rent.` };
  }
  if (choice === 'sell') {
    return sellWithTenant(S, prop);
  }
  return { ok: false, msg: 'Choose: renew, raise the rent, or sell with the tenant in place.' };
}

/* Sell with the tenant in place: about 10% less, the buyer takes the
   tenant over, the deposit is settled (damage kept, rest returned). */
/* ------------------------------------------------------------------ *
   Deposit settlement on a sale — one source of truth, used by both the
   landlord "Sell with tenant in place" action and the plain Sell button
   (completeLifeSystems sellOwnedProperty). A sale ends the tenancy, so
   the deposit is settled the same way in both places: documented
   tenant-caused damage is kept, the rest goes back to the tenant.
   Returns { kept, returned, tenantName } — all 0/null when there is no
   held deposit. (Coordinator merge fix, v2.15: before this, the plain
   Sell button sold a tenanted property without settling the deposit,
   so the deposit stayed in the player's cash.)
   ------------------------------------------------------------------ */
export function settleDepositOnSale(S, prop, saleNote) {
  if (!prop) return { kept: 0, returned: 0, tenantName: null };
  const L = normalizeLandlordState(S, prop);
  const t = L.tenant;
  const name = t ? t.name : null;
  let kept = 0;
  let returned = 0;
  if (!t && L.depositSettlement?.status==='pending') {
    const st=L.depositSettlement;
    kept=Math.min(st.totalLocal,st.depositLocal);returned=Math.max(0,st.depositLocal-kept);
    if(returned>0)payDepositOut(S,returned,`Deposit returned on sale of ${prop.name}`);
    L.deposit.held=false;L.deposit.keptLocal=kept;L.deposit.returnedLocal=returned;st.status='sale-settled';
  }
  if (t && L.deposit.held) {
    /* Weak14-C: the sale route settled damage only and handed the
       rest back over arrears the tenant still owed, while every
       other ending takes arrears first. One order, every route:
       arrears, then damage, then the rest returns. */
    const arrearsOwed = tenantArrearsLocal(S, prop, t);
    const arrearsCovered = Math.min(arrearsOwed, Math.max(0, Math.round(Number(L.deposit.amountLocal) || 0)));
    if (arrearsCovered > 0) {
      collectTenancyArrears(S, prop, t, arrearsCovered);
      L.deposit.amountLocal -= arrearsCovered;
      L.deposit.arrearsKeptLocal = arrearsCovered;
    }
    const deductions = (L.damage || [])
      .filter(d => d.tenantCaused && (d.status === 'open' || d.status === 'ignored'))
      .reduce((a, d) => a + d.costLocal, 0);
    for (const d of L.damage || []) if (d.tenantCaused) { d.tenantCaused = false; d.previousTenantDamage = true; }
    kept = arrearsCovered + Math.min(deductions, L.deposit.amountLocal);
    returned = Math.max(0, L.deposit.amountLocal - Math.min(deductions, L.deposit.amountLocal));
    if (returned > 0) payDepositOut(S, returned, `Deposit returned to ${name}. ${prop.name} ${saleNote}`);
    L.deposit.held = false;
    L.deposit.keptLocal = kept;
    L.deposit.returnedLocal = returned;
  }
  return { kept, returned, tenantName: name };
}

/* A tenant who stays keeps their contract, so the deposit you hold goes
   to the new owner: not back to the tenant, who still lives there, and
   not kept by you. One helper, every tenanted sale. */
export function handDepositToNewOwner(S, prop) {
  if (!prop) return 0;
  const L = normalizeLandlordState(S, prop);
  const held = L.deposit.held ? Math.max(0, Math.round(Number(L.deposit.amountLocal) || 0)) : 0;
  if (held > 0) payDepositOut(S, held, `Deposit for ${prop.name} handed to the new owner`);
  if (L.deposit.held) { L.deposit.held = false; L.deposit.handedLocal = held; }
  return held;
}

/* v519 - ONE number for a home sale. The card prints it and both sale
   actions pay it. gross = value x condition factor (x 0.9 with a tenant
   left in place); fee = 2.5% of gross; debt = what is still owed on it. */
export function homeSaleQuote(S, prop, { withTenant = false } = {}) {
  const conditionPct = prop.conditionPct ?? 100;
  const condFactor = 0.72 + (conditionPct / 100) * 0.28;
  /* the price a buyer agreed when the home was listed is the price that closes */
  const locked = !withTenant && prop.salePending && Number(prop.salePending.grossSale) > 0 ? Math.round(prop.salePending.grossSale)
    : !withTenant && prop.salePending && Number(prop.salePending.printedGrossSale) > 0 ? Math.round(prop.salePending.printedGrossSale) : 0;
  /* A building is its units: the whole-building price is the flats and
     shops added together, and a rented flat or shop is worth about 10%
     less because its tenant stays. One rented flat does not cut 10% off
     the whole building, and an empty building is not priced as rented. */
  /* Weak36-D: honest disclosure at resale. A standing defect
     chips the price a buyer pays, and a discount-market home
     resells at its discount for good. A locked agreed price
     already came from an estimate reading this quote, so it
     is not chipped twice. No defect / discount record (every
     old save), no chip. */
  const grossSale = locked || (Array.isArray(prop.units) && prop.units.length
    ? prop.units.reduce((n, u) => n + homeSaleQuote(S, u, { withTenant: !!u.landlord?.tenant }).grossSale, 0)
    : Math.round((Number(prop.valueInPlayerMoney) || 0) * condFactor * (withTenant ? 0.9 : 1)
      * (1 - defectChipPct(prop)) * discountResaleFactor(prop)));
  const closingFee = Math.round(grossSale * 0.025);
  /* Weak29-A: the gain over what you paid is taxed here, in the one
     quote every sale route pays from — the main home exempt, the
     modelled allowance and losses carried forward applied, and no
     gain invented for a home whose price was never recorded. The
     loss record moves only at completion (settleCapitalGain). */
  const gainQ = propertyGainQuote(S, prop, grossSale);
  const capitalGainsTax = gainQ.taxLocal;
  /* Payoff at sale is the principal owed today, not every future
     instalment with its unearned interest. */
  /* Weak27-C: selling a shared-ownership home pays the association
     for the share not owned, at the same gross the buyer pays. */
  const unownedShareLocal = prop.sharedOwnership
    ? Math.round(grossSale * (1 - Math.max(0, Math.min(100, Number(prop.sharedOwnership.sharePct) || 0)) / 100)) : 0;
  /* Weak30-D: unpaid building arrears (ground rent, levy
     instalments) are taken from the price, like any debt on it. */
  const buildingArrearsLocal = Math.max(0, Math.round(Number(prop.tenure?.arrearsLocal) || 0))
    + (Array.isArray(prop.units) ? prop.units.reduce((n, u) => n + Math.max(0, Math.round(Number(u.tenure?.arrearsLocal) || 0)), 0) : 0);
  /* Weak36-D: a shared-equity loan repays its share of the
     gross price at sale, and a right-to-buy discount is
     clawed back on the falling scale inside its years. */
  const sharedEquityLocal = equityRepayLocal(prop, grossSale);
  const rtbClawback = rtbClawbackLocal(prop, (Number(S.year) || 0) * 12 + (Number(S.month) || 1));
  const debtPayoff = unownedShareLocal + buildingArrearsLocal + propertyDebtPrincipalLocal(prop)
    + sharedEquityLocal + rtbClawback
    + Math.max(0, Math.round(Number(prop.equityRelease?.balance) || 0)) /* Weak21-D: equity release is repaid from the sale */
    + (Array.isArray(prop.units) ? prop.units.reduce((n, u) => n + propertyDebtPrincipalLocal(u) + Math.max(0, Math.round(Number(u.equityRelease?.balance) || 0)), 0) : 0);
  return { grossSale, closingFee, capitalGainsTax, gainLocal: gainQ.gainLocal,
    defectChipPct: defectChipPct(prop), sharedEquityLocal, rtbClawbackLocal: rtbClawback,
    basisKnown: gainQ.basisKnown, basisLocal: gainQ.basisLocal, mainHome: gainQ.mainHome,
    gainWords: gainQ.words, debtPayoff,
    netProceeds: grossSale - closingFee - capitalGainsTax - debtPayoff };
}


/* Realistic sale: no exact price. Estimate is a rounded range; the player
   names an asking price; buyers offer over months. Asking above market
   slows offers and lowers them, below market speeds them. Condition,
   district standing, era, season and a sitting tenant all move demand.
   Fees/tax plain: 2.5% closing fee covers agent, transfer and seller
   taxes where the seller pays them; debt payoff is separate. */
/* Weak21-D: downsizing is not free money. The sale side already
   charges its 2.5% closing fee and repays debts (homeSaleQuote);
   this quote puts the whole move on one line — sale net, the
   cheaper home's price, modelled buying costs at 3%, and modelled
   moving costs — so the cash actually freed is the printed figure,
   not the price difference. */
export function downsizingQuote(S, prop, cheaperPrice) {
  const q = homeSaleQuote(S, prop);
  const price = Math.max(0, Math.round(Number(cheaperPrice) || 0));
  const buyingCosts = Math.round(price * 0.03);
  const movingCosts = Math.round(eraUsdCost(2500, S.country, S.year));
  const cashFreed = q.netProceeds - price - buyingCosts - movingCosts;
  return { ...q, cheaperPrice: price, buyingCosts, movingCosts, cashFreed, basis: 'modelled',
    words: `Selling ${prop.name} nets about ${formatMoney(q.netProceeds, S.country)} after the 2.5% closing fee${q.capitalGainsTax > 0 ? ` and ${formatMoney(q.capitalGainsTax, S.country)} capital gains tax (modelled)` : ''}${q.debtPayoff > 0 ? ` and ${formatMoney(q.debtPayoff, S.country)} of debt repaid` : ''}. A home at ${formatMoney(price, S.country)} costs about ${formatMoney(buyingCosts, S.country)} in buying costs (modelled 3%) and ${formatMoney(movingCosts, S.country)} to move (modelled), so downsizing frees about ${formatMoney(cashFreed, S.country)} in cash.` };
}
function saleMoneyStep(v){return v>=1000000?50000:v>=100000?5000:v>=10000?1000:v>=1000?100:10;}
export function roundSaleMoney(n){const v=Math.max(0,Number(n)||0);const step=saleMoneyStep(v);return Math.round(v/step)*step;}
function roundSaleMoneyDown(n){const v=Math.max(0,Number(n)||0);const step=saleMoneyStep(v);return Math.floor(v/step)*step;}
function roundSaleMoneyUp(n){const v=Math.max(0,Number(n)||0);const step=saleMoneyStep(v);return Math.ceil(v/step)*step;}
export function saleEstimate(S,prop,printedGross){
  const tenant=!!prop.landlord?.tenant||(prop.units||[]).some(u=>u.landlord?.tenant);
  const q=homeSaleQuote(S,prop,{withTenant:tenant&&!prop.units?.length});
  const market=Number(printedGross)>0?Math.round(printedGross):q.grossSale;
  const cond=prop.conditionPct??100;
  const standing=districtStanding(prop.district||prop.city,S.year);
  const season=[3,4,5,6,7,8].includes(S.month)?1.03:[11,12,1].includes(S.month)?0.97:1;
  const era=S.year<1980?0.92:S.year<2000?0.97:1;
  const demand=(0.82+(cond/100)*0.18)*standing.index*season*era*(tenant?0.9:1);
  /* The printed range is the range buyer offers actually land in: the
     same factors generate the offer in tickSaleOffers, so the card can
     never name a floor and then print an offer under it. Tenant and
     poor condition pull the low end down; 1.04 is the offer cap. */
  const offerLowFactor=(tenant?0.85:0.88)-(cond<60?0.03:cond<85?0.015:0);
  const offerHighFactor=1.04;
  const low=roundSaleMoneyDown(market*offerLowFactor), high=roundSaleMoneyUp(market*offerHighFactor);
  const feeAt=n=>Math.round(n*0.025)+propertyGainQuote(S,prop,n).taxLocal; /* Weak29-A: the range nets the same capital gains tax the closing quote charges */
  /* Batch40 playtest: the occupancy factor said "empty, buyers can
     move in" for the home you live in, a holiday-let flat and an
     empty shop, and "tenant stays, about 10% less" for a whole
     building with one rented flat. The words follow who is there. */
  const units=prop.units||[];
  const tenantCount=units.length?units.filter(u=>u.landlord?.tenant).length:(prop.landlord?.tenant?1:0);
  const lived=!!prop.ownerOccupied||S.housing?.currentHomeUnitId===prop.id
    ||(!units.length&&S.housing?.currentHomeId===prop.id)
    ||units.some(u=>u.ownerOccupied||u.id===S.housing?.currentHomeUnitId);
  const holiday=units.length?units.some(u=>u.rentedOut&&u.tenantMode==='short_term')
    :(prop.rentedOut&&prop.tenantMode==='short_term');
  const commercial=['shop','office'].includes(prop.kind||prop.shape)
    ||(units.length&&units.every(u=>u.kind==='shop'||u.kind==='office'));
  const occupancy=tenantCount?(units.length
      ?`${tenantCount} tenant${tenantCount===1?'':'s'} stay${tenantCount===1?'s':''} in ${tenantCount===1?'their unit':'their units'}`
      :'tenant stays, about 10% less')
    :lived?'you live here, you move out when it closes'
    :holiday?'holiday guests book it now, bookings stop when it closes'
    :commercial?'empty, a buyer can use it at once'
    :'empty, buyers can move in';
  return {market,low,high,offerLowFactor,offerHighFactor,demand,standing:standing.label,tenant,conditionPct:Math.round(cond),
    feeLow:feeAt(low),feeHigh:feeAt(high),debtPayoff:q.debtPayoff,
    netLow:low-feeAt(low)-q.debtPayoff,netHigh:high-feeAt(high)-q.debtPayoff,
    factors:[`condition ${Math.round(cond)}%`,`${standing.label} area`,occupancy,
      season>1?'spring/summer, more buyers':season<1?'winter, fewer buyers':'ordinary season',
      S.year<1980?'older era, thinner buyer pool':'modern buyer pool']};
}
export function saleRangeWords(S,est){return `about ${aboutMoney(est.low, S.country)} to ${aboutMoney(est.high, S.country)}`;}
/* What this sale is compared with, in its own words: a shop is not a
   flat and an office building is not a home. */
export function saleLikeWords(prop){
  const kind=prop?.kind||prop?.shape;
  if(kind==='shop')return 'Shops like it';
  if(kind==='office')return 'Offices like it';
  if(kind==='penthouse'||prop?.isPenthouse)return 'Penthouses like it';
  /* Batch51 playtest: a townhouse-row house and a twin-house half
     listed for sale said "Flats like it", the penthouse fault one
     kind over. The unit's own label names what it is. */
  if(/^House \d/.test(String(prop?.unitLabel||'')))return 'Houses like it';
  if(/^Half \d/.test(String(prop?.unitLabel||'')))return 'Halves like it';
  if(prop?.isUnit)return 'Flats like it';
  const units=prop?.units||[];
  if(units.length&&units.every(u=>u.kind==='shop'||u.kind==='office'))return 'Buildings like it';
  return 'Homes like it';
}
export function makeSaleListing(S,prop,asking,printedGross){
  /* The market the card printed is the market the listing uses. Recomputing
     after a load repair revalued one home from 11,282,044 gross on the card
     to an 815,000 asking price; the printed figure is carried instead. An
     accepted buyer offer later replaces it as the agreed price. */
  const est=saleEstimate(S,prop,printedGross);
  /* Batch41 playtest: an asking of 1 rounded to about 0 and the flat
     listed at nothing. An asking that rounds to nothing is no asking
     price, so the market figure stands, as with no asking given. */
  const given=roundSaleMoney(Number(asking)>0?Number(asking):0);
  const ask=given>0?given:roundSaleMoney(est.market);
  return {listedAt:S.year*12+S.month,dueAt:S.year*12+S.month+999,asking:ask,estimateLow:est.low,estimateHigh:est.high,
    marketAtListing:est.market,printedGrossSale:est.market,offers:[],bestOffer:null,accepted:false,grossSale:0,monthsListed:0};
}
function saleTargets(S){const out=[];for(const pr of S.housing?.properties||[]){if(pr.salePending)out.push(pr);for(const u of pr.units||[])if(u.salePending)out.push(u);}return out;}
export function tickSaleOffers(S){
  for(const prop of saleTargets(S)){
    const L=prop.salePending; if(!L||L.accepted||L.grossSale>0)continue;
    if(L.asking==null){L.asking=roundSaleMoney(L.grossSale||saleEstimate(S,prop,L.printedGrossSale||L.marketAtListing).market);L.offers=L.offers||[];}
    L.monthsListed=(L.monthsListed||0)+1;
    const est=saleEstimate(S,prop,L.printedGrossSale||L.marketAtListing); const ratio=L.asking/Math.max(1,est.market);
    let p=ratio<=0.95?0.85:ratio<=1?0.62:ratio<=1.05?0.42:ratio<=1.1?0.24:ratio<=1.2?0.1:0.04;
    p*=Math.min(1.25,Math.max(0.55,est.demand));
    if(L.monthsListed>4)p*=0.8; /* stale listing */
    if(rand(S)>p){recordJournal(S,`No buyer offer for ${prop.name||prop.unitLabel} this month. Asking about ${aboutMoney(L.asking, S.country)}; ${saleLikeWords(prop).toLowerCase()} sell for ${saleRangeWords(S,est)}. ${ratio>1.05?'The asking price is above the market, so buyers are waiting.':'Buyers are looking, none has offered yet.'}`,'housing');continue;}
    const strength=est.offerLowFactor+rand(S)*0.14+(ratio<0.97?0.03:0);
    let offer=roundSaleMoney(est.market*Math.min(est.offerHighFactor,strength));
    /* Batch38 playtest: strength starts at 0.88 of market while the
       printed range starts at 0.93 for a sound home, so a buyer
       offered 175,000 under a printed 185,000 to 210,000 range.
       An offer lands inside the range the player was shown; priced
       under the range, buyers bid up to its foot. Batch45 playtest:
       priced far under the range (asking 1,000 on a 250,000 flat),
       that foot became an offer 230 times the asking. A buyer pays
       about the asking when the asking is far under the range, and
       bids up to the foot only near it. */
    offer=Math.min(est.high,Math.max(est.low,offer));
    /* Near the range the printed floor stands (an asking at 0.8 of
       market still draws an offer inside the range); far under it,
       a buyer pays about the asking, not the range foot. */
    if(ratio<=1&&L.asking<est.low/2)offer=Math.min(offer,Math.max(roundSaleMoney(L.asking),roundSaleMoney(L.asking*1.02)));
    const buyer=pickFullName(S.country,rand(S)<0.5?'male':'female',()=>rand(S));
    L.bestOffer={amount:offer,buyer,at:S.year*12+S.month};
    L.offers=[...(L.offers||[]),L.bestOffer].slice(-6);
    recordJournal(S,`Buyer offer for ${prop.name||prop.unitLabel}: ${buyer} offers about ${aboutMoney(offer, S.country)} (asking about ${aboutMoney(L.asking, S.country)}). Accept, ask for more, or wait for another buyer.`,'housing');
  }
}
function findSaleTarget(S,id){return saleTargets(S).find(p=>p.id===id)||null;}
/* Once a deal is agreed it is agreed: accepting again must not push the
   closing month back, asking for more must not reopen it, and waiting
   must not turn the agreed buyer down. */
/* Batch55 playtest: once a buyer is agreed, refusals still said
   "listed for sale" and told the player to call the sale off,
   which an agreed sale cannot be. One phrase for the state, read
   by every refusal that names it. */
export function saleStatePhrase(rec){
  return rec?.salePending?.accepted
    ? 'is already sold and closes next month' : 'is listed for sale';
}
export function agreedSaleOf(S,prop){
  if(prop?.salePending?.accepted)return prop;
  const b=prop?.isUnit?buildingOfUnit(S,prop):null;
  return b?.salePending?.accepted?b:null;
}
/* Batch56 playtest: an agreed sale was still not read by the work
   and money actions. A sold flat could be furnished, renovated,
   maintained and stripped of its sofa, a sold shop fitted out, a
   sold villa given a +19% wing — all after the buyer agreed the
   price, and a building with one flat sold could be renovated
   whole, lifting the sold flat with the rest. Changing, improving
   or stripping a place that closes next month is refused in one
   place; making good (fixing damage, repairing a thing) stays
   open, and a place only listed is still the player's to improve
   for the sale. */
export function soldPlaceRefusal(S,prop){
  const sold=agreedSaleOf(S,prop);
  if(sold)return{ok:false,msg:sold===prop
    ?`${prop.unitLabel||prop.name} is already sold and closes next month. Nothing was changed and nothing was charged.`
    :'The whole building is already sold and closes next month. Nothing was changed and nothing was charged.'};
  const soldUnit=(prop?.units||[]).find(u=>u.salePending?.accepted);
  if(soldUnit)return{ok:false,msg:`${soldUnit.unitLabel} is already sold on its own and closes next month. Nothing was changed and nothing was charged.`};
  return null;
}
/* Batch57 playtest: the top flats being made into a penthouse stand
   empty until the work is done, but the work and money actions did
   not read that state: a converting flat could be furnished,
   renovated, given a spa and stripped of its sofa (the second top
   flat's things then vanished when the flats joined), and the whole
   building could be renovated over the work. Changing, improving or
   stripping a converting flat — or the building over it — is
   refused in one place, like a sold place; making good and the
   flats below stay open. */
export function convertingPlaceRefusal(S,prop){
  const building=prop?.isUnit?buildingOfUnit(S,prop):prop;
  const conv=building?.penthouseConversion;
  if(prop?.convertingToPenthouse&&!conv)
    return{ok:false,msg:`${prop.unitLabel||prop.name} is part of the top floor being made into a penthouse. Nothing was changed and nothing was charged.`};
  if(!conv)return null;
  if(prop!==building&&(prop.convertingToPenthouse||(conv.topUnitIds||[]).includes(prop.id)))
    return{ok:false,msg:`${prop.unitLabel||prop.name} is part of the top floor being made into a penthouse. Nothing was changed and nothing was charged.`};
  if(prop===building)
    return{ok:false,msg:`The top floor of ${prop.name} is being made into a penthouse. Nothing was changed and nothing was charged.`};
  return null;
}
/* The tenant an agreed sale says stays under the new owner cannot
   be forced out, asked to leave over late payments, or signed to
   a new lease by the seller who is leaving (batch56 playtest:
   eviction, arrears write-off and a rent rise all went through
   on a sold tenanted flat). */
function soldTenantRefusal(S,prop,what){
  const sold=agreedSaleOf(S,prop);
  if(!sold||!prop.landlord?.tenant)return null;
  return{ok:false,msg:`${prop.unitLabel||prop.name} ${saleStatePhrase(sold)}. ${prop.landlord.tenant.name} stays there under the new owner, so ${what} now. Nothing was changed.`};
}
function acceptedSaleRefusal(S,prop,L){
  if(!L?.accepted)return null;
  const buyer=L.bestOffer?.buyer;
  return{ok:false,msg:`${prop.name||prop.unitLabel} is already sold${buyer?` to ${buyer}`:''} for ${formatMoney(L.grossSale||L.bestOffer?.amount||0,S.country)}. It closes next month. Nothing was changed.`};
}
export function acceptSaleOffer(S,id){
  const prop=findSaleTarget(S,id); const L=prop?.salePending;
  const agreed=prop&&acceptedSaleRefusal(S,prop,L); if(agreed)return agreed;
  if(!prop||!L?.bestOffer)return{ok:false,msg:'There is no buyer offer to accept yet. Wait for a buyer, or lower the asking price.'};
  L.accepted=true;L.grossSale=L.bestOffer.amount;L.dueAt=S.year*12+S.month+1;
  notifyTenantOfSale(S, prop, L.bestOffer.buyer);
  for (const u of prop.units || []) notifyTenantOfSale(S, u, L.bestOffer.buyer);
  const fee=Math.round(L.grossSale*0.025);
  const cgt=homeSaleQuote(S,prop).capitalGainsTax;
  const msg=`Accepted ${L.bestOffer.buyer}'s offer of ${formatMoney(L.grossSale, S.country)} for ${prop.name||prop.unitLabel}. Closing fee ${formatMoney(fee,S.country)} (2.5%)${cgt>0?` and capital gains tax ${formatMoney(cgt,S.country)} (modelled)`:''} come off at closing. It closes next month.`;
  recordJournal(S,msg,'housing');return{ok:true,msg};
}
export function counterSaleOffer(S,id){
  const prop=findSaleTarget(S,id); const L=prop?.salePending;
  const agreed=prop&&acceptedSaleRefusal(S,prop,L); if(agreed)return agreed;
  if(!prop||!L?.bestOffer)return{ok:false,msg:'There is no buyer offer to answer yet.'};
  /* Batch32: asking for more must ask for more. An offer can land
     above the asking price; halfway back to asking is then less
     than the offer, and the buyer "accepted" a lower counter, or
     "raised" the offer down. The counter sits above the offer. */
  /* Batch45 playtest: asking for more again and again walked the
     price past the printed range top, and a far-over asking pulled
     the counter halfway to it (a 250,000 flat countered at 50M).
     No buyer pays above the top of the range they were shown. */
  const est=saleEstimate(S,prop,L.printedGrossSale||L.marketAtListing);
  let counter=Math.min(est.high,Math.max(roundSaleMoney((L.bestOffer.amount+L.asking)/2),
    roundSaleMoney(L.bestOffer.amount*1.02)));
  if(counter<=L.bestOffer.amount){
    if(L.bestOffer.amount>=est.high)return{ok:false,msg:`${L.bestOffer.buyer} already offers about ${aboutMoney(L.bestOffer.amount, S.country)}, the top of what ${saleLikeWords(prop).toLowerCase()} sell for (${saleRangeWords(S,est)}). Accept it, or wait for another buyer. The offer stands.`};
    counter=Math.min(est.high,L.bestOffer.amount
    +(L.bestOffer.amount>=1000000?50000:L.bestOffer.amount>=100000?5000
      :L.bestOffer.amount>=10000?1000:L.bestOffer.amount>=1000?100:10));
  }
  const gap=(counter-L.bestOffer.amount)/Math.max(1,L.bestOffer.amount);
  if(rand(S)<Math.max(0.15,0.75-gap*4)){
    L.bestOffer={...L.bestOffer,amount:counter};L.accepted=true;L.grossSale=counter;L.dueAt=S.year*12+S.month+1;
    const cgt=homeSaleQuote(S,prop).capitalGainsTax; const msg=`${L.bestOffer.buyer} accepted your counter of ${formatMoney(counter, S.country)} for ${prop.name||prop.unitLabel}. It closes next month, less the 2.5% closing fee${cgt>0?` and ${formatMoney(cgt,S.country)} capital gains tax (modelled)`:''}.`;
    recordJournal(S,msg,'housing');return{ok:true,msg};
  }
  if(rand(S)<0.55){L.bestOffer={...L.bestOffer,amount:Math.min(est.high,roundSaleMoney((L.bestOffer.amount+counter)/2))};
    /* Batch53 playtest: a small raise rounded to the same
       about-figure as the counter — "would not meet about
       250,000, but raised the offer to about 250,000". When the
       two round the same, the counter figure is not printed. */
    const raisedWords=aboutMoney(L.bestOffer.amount, S.country);
    const msg=aboutMoney(counter, S.country)===raisedWords
      ? `${L.bestOffer.buyer} would not meet your counter, but raised the offer to about ${raisedWords}. Accept it, ask again, or wait.`
      : `${L.bestOffer.buyer} would not meet about ${aboutMoney(counter, S.country)}, but raised the offer to about ${raisedWords}. Accept it, ask again, or wait.`;
    recordJournal(S,msg,'housing');return{ok:true,msg};}
  const buyer=L.bestOffer.buyer;L.bestOffer=null;
  /* An unaccepted counter is an offer, not an agreed price: about-
     money, like every other offer figure. */
  const msg=`${buyer} walked away rather than pay about ${aboutMoney(counter, S.country)}. ${prop.name||prop.unitLabel} stays listed at about ${aboutMoney(L.asking, S.country)}.`;
  recordJournal(S,msg,'housing');return{ok:true,msg};
}
export function waitSaleOffer(S,id){
  const prop=findSaleTarget(S,id); const L=prop?.salePending;
  const agreed=prop&&acceptedSaleRefusal(S,prop,L); if(agreed)return agreed;
  if(!prop||!L)return{ok:false,msg:'That home is not listed for sale.'};
  const had=L.bestOffer;L.bestOffer=null;
  const msg=had?`You turned down about ${aboutMoney(had.amount, S.country)} and keep waiting. Asking stays about ${aboutMoney(L.asking, S.country)}; a better buyer may come, or may not.`:`Still waiting for a buyer at about ${aboutMoney(L.asking, S.country)}.`;
  recordJournal(S,msg,'housing');return{ok:true,msg};
}
export function setSaleAsking(S,id,asking){
  const prop=findSaleTarget(S,id); const L=prop?.salePending;
  if(!prop||!L||L.accepted)return{ok:false,msg:'That sale cannot be repriced now.'};
  /* Batch41 playtest: repricing to 1, 0 or less set the asking to
     about 0. Nothing is repriced; the old asking stands. */
  const next=roundSaleMoney(asking);
  if(!(next>0))return{ok:false,msg:`An asking price above nothing is needed. ${prop.name||prop.unitLabel} stays listed at about ${aboutMoney(L.asking, S.country)}.`};
  const est=saleEstimate(S,prop,L.printedGrossSale||L.marketAtListing);
  /* A stale button carries an old market's figure: outside half to
     one-and-a-half times today's market it is refused, not listed. */
  if(est.market>0&&(next<est.market*0.5||next>est.market*1.5))return{ok:false,msg:`That asking price is from an old market. ${prop.name||prop.unitLabel} sells for ${saleRangeWords(S,est)} today and stays listed at about ${aboutMoney(L.asking, S.country)}.`};
  L.asking=next;L.monthsListed=0;
  const msg=`Asking price for ${prop.name||prop.unitLabel} is now about ${aboutMoney(L.asking, S.country)}. ${saleLikeWords(prop)} sell for ${saleRangeWords(S,est)}.`;
  recordJournal(S,msg,'housing');return{ok:true,msg};
}
/* Batch40 playtest: a listing could never be called off, though the
   demolish and penthouse blockers told the player to call it off.
   Before an offer is accepted the sale is the player's to stop;
   once accepted it is agreed and closes. */
export function withdrawSaleListing(S,id){
  const prop=findSaleTarget(S,id); const L=prop?.salePending;
  const agreed=prop&&acceptedSaleRefusal(S,prop,L); if(agreed)return agreed;
  if(!prop||!L)return{ok:false,msg:'That home is not listed for sale.'};
  prop.salePending=null;
  const msg=`You called off the sale of ${prop.name||prop.unitLabel}. It is yours again to live in, rent out or list later.`;
  recordJournal(S,msg,'housing');return{ok:true,msg};
}

export function sellWithTenant(S, prop) {
  if (!prop) return { ok: false, msg: 'Property not found.' };
  if (prop.salePending) return { ok: false, msg: prop.salePending.accepted ? `${prop.name} is already sold and closes next month. It cannot be sold twice.` : `${prop.name} is already listed for sale. It cannot be sold twice.` };
  const parent = prop.isUnit ? buildingOfUnit(S, prop) : null;
  if (parent?.salePending) return { ok: false, msg: parent.salePending.accepted ? 'The whole building is already sold and closes next month. This flat cannot be sold on its own as well.' : 'The whole building is already listed for sale. This flat cannot be sold on its own as well.' };
  const L = normalizeLandlordState(S, prop);
  const t = L.tenant;
  const name = t ? t.name : null;
  const q = homeSaleQuote(S, prop, { withTenant: true });
  const { grossSale, closingFee, debtPayoff, netProceeds } = q;
  if (netProceeds < 0 && (Number(S.money?.cash) || 0) + netProceeds < 0) {
    return { ok: false, msg: 'What is still owed on this home is more than a sale with the tenant in it would bring in.' };
  }
  /* The tenant stays, so every held deposit goes to the new owner. */
  let handed = 0;
  if (Array.isArray(prop.units) && prop.units.length) {
    for (const u of prop.units) handed += u.landlord?.tenant ? handDepositToNewOwner(S, u) : 0;
  }
  if (t) handed += handDepositToNewOwner(S, prop);
  if (t) notifyTenantOfSale(S, prop);
  for (const u of prop.units || []) if (u.landlord?.tenant) notifyTenantOfSale(S, u);
  const livedHere = S.housing?.currentHomeId === prop.id
    || (prop.units || []).some(u => u.id === S.housing?.currentHomeUnitId);
  removePropertyOrUnit(S, prop);
  if (livedHere) {
    S.housing.currentHomeId = null; S.housing.currentHomeUnitId = null;
    S.housing.mode = 'rent'; S.housing.currentHomeName = `${S.city} Leased Apartment`;
    S.housing.currentShape = 'apartment';
    S.housing.monthlyRent = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year);
  }
  if (q.basisKnown) settleCapitalGain(S, { country: prop.country || S.country, gainLocal: q.gainLocal, mainHome: q.mainHome });
  walletMove(S, netProceeds, `Sold ${prop.name} with ${name ? `${name} in place` : 'tenant in place'} (10% less, tenant in place)`, 'housing');
  const depNote = handed > 0 ? ` The ${formatMoney(handed, S.country)} deposit was handed to the new owner.` : '';
  recordJournal(S, `Sold ${prop.name} with ${name ? `${name} still living there` : 'the tenant still living there'} for ${formatMoney(netProceeds, S.country)} after fees${q.capitalGainsTax > 0 ? ` and ${formatMoney(q.capitalGainsTax, S.country)} capital gains tax (modelled)` : ''}, about 10% less than an empty sale, and the new owner takes over the rental contract.${depNote}`, 'money');
  return { ok: true, outcome: 'sold', msg: `Sold with the tenant in place for ${formatMoney(netProceeds, S.country)} after fees.${depNote}`, netProceeds, depositHanded: handed };
}

/* ------------------------------------------------------------------ *
   Maintenance — a real action with a real price, from the same
   value-based pricing as the renovation (a patch, not a full
   restoration: +10 condition for 0.8% of value).
   ------------------------------------------------------------------ */
export function maintainProperty(S, propId) {
  ensureExtendedState(S);
  const prop = findPropertyOrUnit(S, propId);
  if (!prop) return { ok: false, msg: 'Property not found.' };
  const soldRefusal = soldPlaceRefusal(S, prop) || convertingPlaceRefusal(S, prop);
  if (soldRefusal) return soldRefusal;
  const L = normalizeLandlordState(S, prop);
  const conditionPct = prop.conditionPct ?? 100;
  if (conditionPct >= 98) return { ok: false, msg: `${prop.name} is in good shape. Nothing to maintain yet.` };
  const cost = Math.max(250, Math.round((Number(prop.valueInPlayerMoney) || 0) * 0.008));
  if ((Number(S.money?.cash) || 0) < cost) {
    return { ok: false, msg: `Maintenance on ${prop.name} costs ${formatMoney(cost, S.country)} (wear and tear, condition +10), not enough cash.` };
  }
  walletMove(S, -cost, `Maintenance, ${prop.name} (wear and tear, condition +10)`, 'housing');
  prop.conditionPct = clamp(conditionPct + 10, 0, 100);
  L.monthsSinceMaintenance = 0;
  const askRent = L.tenant && prop.tenantMode !== 'short_term' ? ' It raises the rent you can ask at renewal; the rent your tenant pays now does not change.' : '';
  recordJournal(S, `Paid ${formatMoney(cost, S.country)} for maintenance on ${prop.name}, fresh paint, small fixes, condition back to ${Math.round(prop.conditionPct)}%.${askRent}`, 'housing');
  return { ok: true, msg: `Maintenance done for ${formatMoney(cost, S.country)}, condition ${Math.round(prop.conditionPct)}%.${askRent}` };
}

/* One property's landlord summary for the UI (pure read). */
export function landlordSummary(S, prop) {
  const L = normalizeLandlordState(S, prop);
  const market = marketStateFor(S, prop.country || S.country);
  const t = L.tenant;
  return {
    tenant: t,
    deposit: (() => {
      const dep = L.deposit;
      if (!dep || !dep.held || Number(dep.rentAtSigningLocal) > 0) return dep;
      const fromDiary = signingRentFromDiary(S, prop, t && t.name);
      return fromDiary > 0 ? { ...dep, rentAtSigningLocal: fromDiary } : dep;
    })(),
    depositSettlement: L.depositSettlement,
    noticeToLeave: L.noticeToLeave || null,
    lease: L.lease,
    damage: (L.damage || []).filter(d => d.status === 'open' || d.status === 'ignored' || d.status === 'cheap-fixed'),
    voidMonths: L.voidMonths,
    conditionPct: prop.conditionPct ?? 100,
    rentLocal: effectiveMonthlyRentLocal(S, prop),
    rentNet: rentNetOfManagement(S, prop),
    market,
    commercial: isShopOrOffice(prop),
    noticeMonths: leaseNoticeMonths(S, prop),
    law: { ...evictionLawFor(prop.country || S.country, S.year), noticeMonths: leaseNoticeMonths(S, prop) }
  };
}

function decorateLandlordScene(S,scene,q){scene.landlordSnapshot={...JSON.parse(JSON.stringify(q)),key:scene.key,title:scene.title,text:scene.text,labels:scene.choices.map(c=>c.label),recurring:scene.recurring===true};return restoreLandlordScene(S,scene);}
export function restoreLandlordScene(S,saved){
 const q=saved?.landlordSnapshot;if(!q)return null;const prop=findPropertyOrUnit(S,q.propId);if(!prop)return null;const L=normalizeLandlordState(S,prop),t=L.tenant;
 const valid=st=>{const p=findPropertyOrUnit(st,q.propId);if(!p)return false;const l=p.landlord;
 if(q.kind==='deposit')return l?.depositSettlement?.status==='pending'&&l.depositSettlement.tenantName===q.settlement.tenantName&&l.depositSettlement.depositLocal===q.settlement.depositLocal;
 if(q.kind==='damage'&&q.accident)return l.damage.some(d=>d.id===q.damageId&&d.status==='open');
 if(!l?.tenant||l.tenant.personId!==q.tenantId)return false;
 if(q.kind==='job')return l.tenant.jobLost&&!l.tenant.eviction;
 if(q.kind==='arrears')return !l.tenant.eviction&&tenantArrearsLocal(st,p,l.tenant)>0&&l.tenant.arrearsSceneKey===q.key;
 if(q.kind==='lease'){const line=tenancyOverLine(st,p,l.tenant);return l.lease.count===q.leaseCount&&l.lease.monthsLeft<=0&&line.payLocal>0&&!line.over;}
 if(q.kind==='lease_over'){const line=tenancyOverLine(st,p,l.tenant);return l.lease.count===q.leaseCount&&l.lease.monthsLeft<=0&&line.payLocal>0&&line.over;}
 if(q.kind==='lease_nopay')return l.lease.count===q.leaseCount&&l.lease.monthsLeft<=0&&!(tenancyOverLine(st,prop,l.tenant).payLocal>0)&&!l.tenant.eviction;
 return l.damage.some(d=>d.id===q.damageId&&d.status==='open');};
 if(!valid(S))return null;
 /* Full review A: an arrears card is rebuilt from the one current
    balance on restore, never replayed from its snapshot. */
 if(q.kind==='arrears'&&t){const parts=arrearsSceneParts(S,prop,t);q.title=parts.title;q.text=parts.text;q.labels=parts.labels;}
 const actions=q.kind==='arrears'?[st=>startEviction(st,q.propId),st=>agreePaymentPlan(st,q.propId),st=>writeOffArrears(st,q.propId)]:q.kind==='job'?[st=>giveTenantTime(st,q.propId),st=>startEviction(st,q.propId)]:q.kind==='lease'?[st=>renewLease(st,q.propId,'same'),st=>renewLease(st,q.propId,'raise',5),st=>renewLease(st,q.propId,'sell')]:q.kind==='lease_nopay'?(q.nopayFirst==='time'?[st=>giveTenantTime(st,q.propId),st=>renewLease(st,q.propId,'anyway'),st=>endTenancy(st,(findPropertyOrUnit(st,q.propId)),leaseOverReason(st,st.housing.properties.find(p=>p.id===q.propId),normalizeLandlordState(st,findPropertyOrUnit(st,q.propId)).tenant))]: [st=>startEviction(st,q.propId),st=>renewLease(st,q.propId,'anyway'),st=>endTenancy(st,(findPropertyOrUnit(st,q.propId)),leaseOverReason(st,st.housing.properties.find(p=>p.id===q.propId),normalizeLandlordState(st,findPropertyOrUnit(st,q.propId)).tenant))]):q.kind==='lease_over'?[st=>renewLease(st,q.propId,'carry'),st=>endTenancy(st,(findPropertyOrUnit(st,q.propId)),leaseOverReason(st,st.housing.properties.find(p=>p.id===q.propId),normalizeLandlordState(st,findPropertyOrUnit(st,q.propId)).tenant)),st=>renewLease(st,q.propId,'sell')]:q.kind==='damage'?(q.labels||[]).map(label=>/protect against the next one/.test(label)?(st=>fixDamage(st,q.propId,q.damageId,'adapt')):/basic home insurance/i.test(label)?(st=>{const r=setPropertyInsurance(st,q.propId,'basic');const pr=findPropertyOrUnit(st,q.propId);recordJournal(st,r?.ok?`Basic home insurance taken out on ${pr?.name||'the home'} for the next accident. This damage is still your bill.`:`Basic home insurance could not be taken out: ${r?.msg||'not available'}.`,'housing');return r;}):/cheaply/i.test(label)?(st=>fixDamage(st,q.propId,q.damageId,'cheap')):/leave it|ignore/i.test(label)?(st=>fixDamage(st,q.propId,q.damageId,'ignore')):(st=>fixDamage(st,q.propId,q.damageId,'full'))):['keep','return'].map(mode=>st=>settleDeposit(st,q.propId,mode));
 return{key:q.key,category:'money',title:q.title,text:q.text,landlordSnapshot:q,recurring:q.recurring===true,choices:(q.kind==='lease_nopay'&&q.labels.length===2?[actions[0],actions[2]]:actions.slice(0,q.labels.length)).map((act,i)=>({label:q.labels[i],available:valid,effect:st=>{if(!valid(st))return;st.housing.landlordSceneReplies??={};if(st.housing.landlordSceneReplies[q.key])return;const r=act(st);if(r?.ok)st.housing.landlordSceneReplies[q.key]=true;return r;}}))};
}

/* ============================================================================
   A BUILDING IS ITS UNITS. A custom-built apartment building / tower /
   mixed-use block / twin house / townhouse row used to land as ONE property
   record, so the whole building had one lease, one tenant, one Move In and
   one sale: a Cairo block of twelve flats behaved like a single flat.
   The building record now contains units[]; each unit is a full home record
   (floor, area, rooms, value, condition, status, tenant, lease, deposit)
   and every landlord rule above runs on the unit unchanged. The building's
   value, rent and condition are sums/averages of its units, written by
   syncBuildingTotals and by nothing else. Selling or moving into one unit
   touches only that unit. Old saves migrate in place: the sitting tenant,
   deposit, signed rent and total value move onto the first unit / across
   the units, nothing is dropped or re-priced.
   ========================================================================== */
export function buildingHouseholds(prop) {
  if (!prop || typeof prop !== 'object') return 1;
  if (Array.isArray(prop.units) && prop.units.length) return prop.units.length;
  if (prop.spec && prop.spec.typeId) {
    try {
      const n = specHouseholds({ ...prop.spec, floors: prop.spec.floors || prop.floors });
      /* Batch51 playtest: a flats type can hold exactly one home —
         shops below and a penthouse over them, or a one-floor
         penthouse. That count of 1 was ignored and the area guess
         below invented flats over the roof. A flats type derives
         its count from its floors, so 1 is a real answer there;
         a units type with no units stored still falls through. */
      if (Number.isFinite(n) && (n > 1 || specType(prop.spec.typeId).flatsPerFloor))
        return Math.max(1, Math.round(n));
    } catch (_) { /* fall through */ }
  }
  if (Number(prop.serviceHouseholds) > 1) return Math.round(Number(prop.serviceHouseholds));
  /* A building from before the spec (or bought/inherited as a whole block):
     no spec, but it is plainly not one flat - an apartment shape far bigger
     than one home, or named a building/block/tower. It opens to its flats
     like any other building; one ordinary flat never splits. */
  const area = Number(prop.areaM2) || 0;
  const namedBlock = /building|block|tower|عمارة/i.test(String(prop.name || ''));
  /* One big home is still one home: a 420 m2 penthouse or a tower flat
     must not split into flats. A legacy record splits only with real
     building evidence - named a building/block (and not a flat), or
     several floors of flats. */
  const singleHome = /penthouse|\bflat\b|studio|duplex|maisonette/i.test(String(prop.name || ''));
  const floors = Math.round(Number(prop.floors) || 0);
  /* A custom-built block on a small plot (150 m2 in Cairo, whole-building
     buttons in play) is named for what it is: that name is building
     evidence on its own, whatever the area threshold says. */
  const customBlock = /^custom-built\b/i.test(String(prop.name || '')) && namedBlock;
  /* Batch46 playtest: an old-save office block (shape office, no
     spec, 3 floors, a shop) split into one liveable "House 1" and
     the shop. Offices are one a floor, like a spec office building. */
  if (prop.shape === 'office' && (floors >= 2 || namedBlock || area >= 240))
    return Math.max(1, Math.min(24, floors || Math.round(area / 200) || 1));
  /* Batch47 playtest: an old-save tower (shape tower, 10 floors, shops)
     split into one 1,910 m2 "House 1" plus the shops. A tower is a
     building of flats, same evidence as an apartment block. */
  if ((prop.shape === 'apartment' || prop.shape === 'tower') && !singleHome
    && (customBlock || (namedBlock && area >= 240) || (floors >= 2 && area >= 350))) {
    const byArea = Math.max(2, Math.round(area / 110) || 2);
    /* Batch49 playtest: ground-floor shops take a floor, so a big
       old block split into flats above its own top floor (a
       10-floor block with shops got Flat 11A and Flat 11B). The
       flats fill the floors over the shops, like a mixed-use
       building; value and area still split whole. */
    const shops = Math.max(0, Math.round(Number(prop.shops) || 0));
    const homeFloors = shops > 0 && floors >= 2 ? floors - 1 : floors;
    if (customBlock && floors >= 2) return Math.max(2, Math.min(24, homeFloors * 2));
    return Math.max(2, Math.min(24, floors >= 2 ? Math.min(byArea, homeFloors * 2) : byArea));
  }
  return 1;
}
export function isMultiUnitBuilding(prop) { return buildingHouseholds(prop) > 1; }
/* Inherited or shared ownership: if the record says you own only part
   of the building, or names co-owners, you cannot sell or pull down the
   whole thing alone. Plain words, share in numbers.
   Batch13 slice B: there is now a way through. You ask the co-owners,
   each one answers from the record (how close you are, how big their
   share is, what you offer against what their share is worth, and what
   you want to do), or you buy their shares out at a named price. The
   answers are written on the record, per thing asked: agreeing to sell
   is not agreeing to pull the house down. */
export const CO_OWNER_ACTIONS = {
  sell: { id: 'sell', label: 'sell it', hard: 0 },
  demolish: { id: 'demolish', label: 'pull it down and build again', hard: -18 },
  build: { id: 'build', label: 'build on the plot', hard: -6 },
};
export function coOwnerShares(prop) {
  const others = (Array.isArray(prop?.coOwners) ? prop.coOwners : []).filter(Boolean)
    .map(o => (typeof o === 'string' ? { name: o } : o));
  if (!others.length) return { playerSharePct: 100, others: [] };
  const stated = Number(prop.ownershipSharePct);
  const playerSharePct = stated > 0 && stated < 100 ? stated : Math.round(100 / (others.length + 1));
  const rest = Math.max(0, 100 - playerSharePct);
  const known = others.reduce((n, o) => n + (Number(o.sharePct) > 0 ? Number(o.sharePct) : 0), 0);
  const unknown = others.filter(o => !(Number(o.sharePct) > 0)).length;
  const eachUnknown = unknown ? Math.max(0, rest - known) / unknown : 0;
  return {
    playerSharePct,
    others: others.map(o => ({ ...o, name: o.name || 'A co-owner', sharePct: +(Number(o.sharePct) > 0 ? Number(o.sharePct) : eachUnknown).toFixed(1) })),
  };
}
export function coOwnerConsentGranted(prop, action) {
  if (!prop) return true;
  if (prop.coOwnersConsented) return true; /* a record from before per-thing consent */
  const c = prop.coOwnerConsent;
  return !!(c && c.granted && (!action || c.action === action));
}
export function coOwnerBlocker(prop, action = null) {
  if (!prop) return null;
  const { playerSharePct, others } = coOwnerShares(prop);
  if (!others.length && !(playerSharePct > 0 && playerSharePct < 100)) return null;
  if (coOwnerConsentGranted(prop, action)) return null;
  const what = action && CO_OWNER_ACTIONS[action] ? ` to ${CO_OWNER_ACTIONS[action].label}` : '';
  if (playerSharePct > 0 && playerSharePct < 100) {
    return `You own ${Math.round(playerSharePct)}% of ${prop.name}. The other ${Math.round(100 - playerSharePct)}% belongs to ${others.length ? others.map(o => `${o.name} (${Math.round(o.sharePct)}%)`).join(', ') : 'your co-owners'}. They must agree first${what}: ask them, or buy their shares.`;
  }
  if (others.length) {
    return `${prop.name} is owned with ${others.map(o => o.name).join(', ')}. They must agree first${what}: ask them, or buy their shares.`;
  }
  return null;
}
/* How close this co-owner is to you, from their person record where the
   record names one, else from what the co-owner row itself holds. */
function coOwnerStanding(S, o) {
  const person = o.personId && S?.people ? S.people[o.personId] : null;
  const rel = person?.rel || o.rel || null;
  if (rel && Number.isFinite(Number(rel.affection))) {
    return Math.round((Number(rel.affection) || 0) * 0.35 + (Number(rel.trust ?? 60)) * 0.35
      + (Number(rel.respect ?? 60)) * 0.30 - (Number(rel.resentment) || 0) * 0.5);
  }
  if (Number.isFinite(Number(o.affection))) return Math.round(Number(o.affection));
  if (Number.isFinite(Number(o.relationship))) return Math.round(Number(o.relationship));
  return 55;
}
export function coOwnerConsentQuote(S, prop, action = 'sell', offerPlayer = null) {
  const act = CO_OWNER_ACTIONS[action] || CO_OWNER_ACTIONS.sell;
  const { playerSharePct, others } = coOwnerShares(prop);
  const valuePlayer = Math.max(0, Math.round(Number(prop?.valueInPlayerMoney) || 0));
  const rows = others.map(o => {
    const fairPlayer = Math.round(valuePlayer * o.sharePct / 100);
    const standing = coOwnerStanding(S, o);
    return { name: o.name, sharePct: o.sharePct, fairPlayer, standing, livesHere: !!o.livesHere, relation: o.relation || null };
  });
  const fairTotalPlayer = rows.reduce((n, r) => n + r.fairPlayer, 0);
  return { action: act.id, actionLabel: act.label, playerSharePct, others: rows, valuePlayer,
    fairTotalPlayer, offerPlayer: offerPlayer == null ? null : Math.max(0, Math.round(offerPlayer)),
    line: rows.length ? `You own ${Math.round(playerSharePct)}%. ${rows.map(r => `${r.name} owns ${Math.round(r.sharePct)}%, worth about ${aboutMoney(r.fairPlayer, S.country)}`).join('; ')}. Buying them all out at full price costs about ${aboutMoney(fairTotalPlayer, S.country)}.` : '' };
}
/* A consented sale pays each owner their share; the player never
   pockets a co-owner's part. */
export function coOwnerSaleSplit(prop, netProceeds) {
  const { playerSharePct, others } = coOwnerShares(prop);
  if (!others.length) return { playerNet: netProceeds, others: [], playerSharePct: 100 };
  const rows = others.map(o => ({ name: o.name, sharePct: o.sharePct,
    amount: Math.round(netProceeds * o.sharePct / 100) }));
  return { playerNet: netProceeds - rows.reduce((n, r) => n + r.amount, 0), others: rows, playerSharePct };
}
function findOwnedRecord(S, id) {
  return (S.housing.properties || []).find(p => p && p.id === id)
    || (S.housing.lands || []).find(l => l && l.id === id) || null;
}
/* Batch57 playtest: co-owners could be asked to pull down or build
   on a place already sold, and their shares could be bought out
   after the buyer agreed the price — 200,000 GBP paid for a share
   of a villa that closes next month, changing who the closing
   money is split between. Once a sale is agreed, asking and buying
   out are refused; a place only listed can still be bought out
   before any buyer is agreed. */
function soldCoOwnerRefusal(prop) {
  if (prop.salePending?.accepted)
    return { ok: false, msg: `${prop.name} is already sold and closes next month. Nothing was changed and nothing was paid.` };
  const soldUnit = (prop.units || []).find(u => u.salePending?.accepted);
  if (soldUnit)
    return { ok: false, msg: `${soldUnit.unitLabel} is already sold on its own and closes next month. Nothing was changed and nothing was paid.` };
  return null;
}
/* Ask. Each answer is worked out from the record, not rolled blind:
   closeness, share size, the offer against the fair price, whether
   they live there, and how hard the thing asked is. A refusal always
   carries its reason in plain words with the numbers in it. */
export function askCoOwners(S, propId, action = 'sell', { offerPlayer = null } = {}) {
  ensureExtendedState(S);
  const prop = findOwnedRecord(S, propId);
  if (!prop) return { ok: false, msg: 'That home or plot is not yours.' };
  const soldRefusal = soldCoOwnerRefusal(prop);
  if (soldRefusal) return soldRefusal;
  const q = coOwnerConsentQuote(S, prop, action, offerPlayer);
  if (!q.others.length) return { ok: true, granted: true, msg: `You own all of ${prop.name}. Nobody else has to agree.`, quote: q };
  if (coOwnerConsentGranted(prop, action)) return { ok: true, granted: true, msg: `Your co-owners already agreed to ${q.actionLabel}.`, quote: q };
  const hard = (CO_OWNER_ACTIONS[action] || CO_OWNER_ACTIONS.sell).hard;
  const answers = q.others.map(r => {
    const offerShare = offerPlayer == null || !q.fairTotalPlayer ? null
      : Math.round(offerPlayer * (r.fairPlayer / Math.max(1, q.fairTotalPlayer)));
    const offerRatio = offerShare == null || !r.fairPlayer ? null : offerShare / r.fairPlayer;
    let score = r.standing + hard - Math.max(0, r.sharePct - 25) * 0.4;
    if (offerRatio != null) score += (offerRatio - 0.7) * 90;
    if (r.livesHere && action !== 'build') score -= 35;
    const yes = score >= 50;
    let reason;
    if (yes) reason = offerRatio != null && offerRatio >= 0.95
      ? `the money is fair: ${formatMoney(offerShare, S.country)} for a share worth about ${aboutMoney(r.fairPlayer, S.country)}`
      : r.standing >= 70 ? 'you are close and they trust you with it'
      : action === 'build' ? 'building makes their share worth more and costs them nothing'
      : 'the price and the timing suit them';
    else if (r.livesHere && action !== 'build') reason = `they live in ${prop.name} and will not lose their home`;
    else if (offerRatio != null && offerRatio < 0.8) reason = `the offer is too low: ${formatMoney(offerShare, S.country)} for a share worth about ${aboutMoney(r.fairPlayer, S.country)}`;
    else if (action === 'demolish') reason = 'they will not see the family house pulled down';
    else if (r.standing < 45) reason = 'you are not close, and they do not trust this plan';
    else reason = `they want to keep their ${Math.round(r.sharePct)}% share`;
    return { name: r.name, sharePct: r.sharePct, fairPlayer: r.fairPlayer, standing: r.standing,
      offerPlayer: offerShare, yes, reason };
  });
  const granted = answers.every(a => a.yes);
  prop.coOwnerConsent = { action, granted, askedYear: S.year, askedMonth: S.month,
    offerPlayer: offerPlayer == null ? null : Math.round(offerPlayer), answers };
  const said = answers.map(a => `${a.name} said ${a.yes ? 'yes' : 'no'}: ${a.reason}`).join('. ');
  recordJournal(S, `Asked your co-owners about ${prop.name} (${q.actionLabel}). ${said}.${granted ? ' They all agreed.' : ' Without every yes, it cannot go ahead; buy their shares or ask again with a better offer.'}`, 'housing');
  return { ok: true, granted, answers, quote: q,
    msg: granted ? `They all agreed to ${q.actionLabel}. ${said}.`
      : `Not everyone agreed. ${said}. Buying them out at full price costs ${formatMoney(q.fairTotalPlayer, S.country)}.` };
}
/* Buy every other share. Full price always works if you have the cash;
   less only works where you are close. No money moves on a refusal. */
export function buyOutCoOwners(S, propId, { offerPlayer = null } = {}) {
  ensureExtendedState(S);
  const prop = findOwnedRecord(S, propId);
  if (!prop) return { ok: false, msg: 'That home or plot is not yours.' };
  const soldRefusal = soldCoOwnerRefusal(prop);
  if (soldRefusal) return soldRefusal;
  const q = coOwnerConsentQuote(S, prop, 'sell', offerPlayer);
  if (!q.others.length) return { ok: false, msg: `You already own all of ${prop.name}.` };
  const price = offerPlayer == null ? q.fairTotalPlayer : Math.max(0, Math.round(offerPlayer));
  const ratio = q.fairTotalPlayer ? price / q.fairTotalPlayer : 1;
  const cold = q.others.filter(r => ratio < 0.95 && !(ratio >= 0.8 && r.standing >= 70));
  if (cold.length) {
    return { ok: false, quote: q, msg: `${cold.map(r => r.name).join(' and ')} will not sell that cheap. Their shares together are worth about ${aboutMoney(q.fairTotalPlayer, S.country)}. You offered ${formatMoney(price, S.country)}. Nothing was paid.` };
  }
  if (S.money.cash < price) return { ok: false, quote: q, msg: `Buying out ${q.others.map(r => r.name).join(' and ')} costs ${formatMoney(price, S.country)}. You have ${formatMoney(Math.round(S.money.cash), S.country)}. Nothing was paid.` };
  walletMove(S, -price, `Bought out co-owners of ${prop.name}: ${q.others.map(r => `${r.name} ${Math.round(r.sharePct)}%`).join(', ')}`, 'housing');
  const names = q.others.map(r => r.name).join(' and ');
  prop.coOwners = []; prop.ownershipSharePct = 100; prop.coOwnersConsented = false; prop.coOwnerConsent = null;
  recordJournal(S, `Bought out ${names} at ${prop.name} for ${formatMoney(price, S.country)}. The whole place is yours now, 100%.`, 'milestone');
  return { ok: true, price, quote: q, msg: `${prop.name} is all yours now. Paid ${formatMoney(price, S.country)} to ${names}.` };
}

export function findPropertyOrUnit(S, id) {
  for (const prop of (S?.housing?.properties || [])) {
    if (!prop) continue;
    if (prop.id === id) return prop;
    const u = (prop.units || []).find(x => x && x.id === id);
    if (u) return u;
  }
  return null;
}
export function buildingOfUnit(S, unit) {
  if (!unit || !unit.buildingId) return null;
  return (S?.housing?.properties || []).find(p => p && p.id === unit.buildingId) || null;
}
export function allLettableHomes(S) {
  const out = [];
  for (const prop of (S?.housing?.properties || [])) {
    if (!prop) continue;
    if (Array.isArray(prop.units) && prop.units.length) out.push(...prop.units);
    else out.push(prop);
  }
  return out;
}
function unitStatusOf(u) {
  if (u.convertingToPenthouse) return 'converting';
  if (u.salePending) return 'for_sale';
  if (u.ownerOccupied) return 'owner_occupied';
  if (u.rentedOut && u.tenantMode === 'short_term') return 'holiday_let';
  if (u.rentedOut) return 'let';
  return 'vacant';
}
export function syncBuildingTotals(S, prop) {
  if (!prop || !Array.isArray(prop.units) || !prop.units.length) return prop;
  for (const u of prop.units) { setPropertyValueLocal(S, u); u.status = unitStatusOf(u); }
  prop.nativeValue = prop.units.reduce((n, u) => n + (Number(u.nativeValue) || 0), 0);
  prop.improvementNative = prop.units.reduce((n, u) => n + (Number(u.improvementNative) || 0), 0);
  prop.valueInPlayerMoney = prop.units.reduce((n, u) => n + (Number(u.valueInPlayerMoney) || 0), 0);
  prop.nativeMonthlyRent = prop.units.filter(u => u.rentedOut)
    .reduce((n, u) => n + Math.round(effectiveMonthlyRentNative(S, u)), 0);
  prop.conditionPct = Math.round(prop.units.reduce((n, u) => n + (Number(u.conditionPct ?? 100)), 0) / prop.units.length * 10) / 10;
  prop.rentedOut = prop.units.some(u => u.rentedOut);
  prop.areaM2 = prop.units.reduce((n, u) => n + (Number(u.areaM2) || 0), 0) || prop.areaM2;
  return prop;
}
export function buildingMonthlyIncomeLocal(S, prop) {
  if (!prop?.units?.length) return prop?.rentedOut ? effectiveMonthlyRentLocal(S, prop) : 0;
  return prop.units.filter(u => u.rentedOut)
    .reduce((n, u) => n + effectiveMonthlyRentLocal(S, u), 0);
}
function splitExact(total, n) {
  const base = Math.floor((Number(total) || 0) / n);
  return Array.from({ length: n }, (_, i) => i === n - 1 ? Math.round(Number(total) || 0) - base * (n - 1) : base);
}
/* Build the units for a finished (or migrated) building. Pure record work:
   no money moves, the totals before and after are the same figure. */
/* A building that already has flats but no shop units (built before shops
   were units): the shops were already inside the building value, so the
   value is shared out again by size and the total does not change. */
function addShopUnits(S, prop, shopCount) {
  const spec = prop.spec || {};
  const shopArea = Math.max(15, Math.round((Number(spec.shopFrontage) || 5) * (Number(spec.shopDepth) || 9)));
  const flats = prop.units.filter(u => u.kind !== 'shop');
  /* The shops were already inside the building value. If the flats alone
     add up to less than the building, the rest is the shops: the total
     after adding them is the building total, never less. */
  const totalNative = Math.max(flats.reduce((a, u) => a + (Number(u.nativeValue) || 0), 0), Number(prop.nativeValue) || 0);
  const totalPlayer = Math.max(flats.reduce((a, u) => a + (Number(u.valueInPlayerMoney) || 0), 0), Number(prop.valueInPlayerMoney) || 0);
  const weights = [...flats.map(u => Number(u.areaM2) || 90), ...Array(shopCount).fill(shopArea * 1.6)];
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  flats.forEach((u, i) => {
    u.nativeValue = Math.round(totalNative * weights[i] / sum);
    u.valueInPlayerMoney = Math.round(totalPlayer * weights[i] / sum);
  });
  for (let i = 0; i < shopCount; i += 1) {
    const label = `Shop ${i + 1}`;
    prop.units.push({
      id: `${prop.id}_s${i + 1}`, buildingId: prop.id, isUnit: true, kind: 'shop',
      name: `${label}, ${prop.name}`, unitLabel: label, floor: 0, unitNo: i + 1,
      shape: 'shop', country: prop.country, city: prop.city,
      areaM2: shopArea, indoorM2: shopArea, rooms: 1, bedrooms: 0, bathrooms: 1,
      shopFrontage: Number(spec.shopFrontage) || 5, shopDepth: Number(spec.shopDepth) || 9,
      finishing: prop.finishing, furnishedRooms: {}, upgrades: [],
      nativeValue: Math.round(totalNative * weights[flats.length + i] / sum),
      valueInPlayerMoney: Math.round(totalPlayer * weights[flats.length + i] / sum),
      improvementNative: 0, valueYear: prop.valueYear || S.year,
      purchaseYear: prop.purchaseYear, purchaseMonth: prop.purchaseMonth,
      boughtYear: prop.boughtYear, boughtMonth: prop.boughtMonth,
      conditionPct: prop.conditionPct ?? 100, specRentMult: prop.specRentMult || 1,
      canLive: false, status: 'vacant', rentedOut: false, tenantMode: 'long_term', ownerOccupied: false,
      landlord: null, nativeMonthlyRent: 0, salePending: null,
      nativeInstallmentRemaining: 0, installmentRemaining: 0, nativeMonthlyInstallment: 0, monthsLeft: 0
    });
  }
  for (const u of prop.units) { normalizeLandlordState(S, u); writeStoredRent(S, u); }
}

/* Flats in one building differ by where they sit, fixed by the building:
   position on the floor decides size (a corner flat has windows on two
   sides), floor decides value (top with a lift, worst at the top of a
   walk-up), and rent follows the flat's own value through the same rent
   path as every home. No randomness: floor and position are the inputs. */
/* Every flat on a floor has its own place on that floor. Two flats cannot
   both be the street-side corner: one faces the street, the other the rear
   (garden) side, and the rear flat is a little smaller and quieter. Ends
   are corners with windows on two sides and carry a bit more area. The
   position is stored on the unit at creation, so the card label, the unit
   record and the flat's plan all read the same words, and area, value and
   rent (which follows value) differ by a real amount, not by rounding. */
export function flatPosition(flatsPerFloor, onFloor) {
  const n = Math.round(Number(flatsPerFloor) || 0);
  const i = Math.round(Number(onFloor) || 1);
  if (n <= 1) return { position: 'whole_floor', positionLabel: 'whole floor', side: 'whole', corner: false, areaFactor: 1 };
  const table = {
    2: [['street_side', 'street side', 'street', false, 1.06],
        ['rear_side', 'rear side', 'rear', false, 0.98]],
    3: [['street_corner', 'street corner', 'street', true, 1.08],
        ['middle', 'middle flat', 'middle', false, 0.96],
        ['rear_corner', 'rear corner', 'rear', true, 1.04]],
    4: [['street_corner', 'street corner', 'street', true, 1.10],
        ['street_side', 'street side', 'street', false, 1.00],
        ['rear_side', 'rear side', 'rear', false, 0.96],
        ['rear_corner', 'rear corner', 'rear', true, 1.05]]
  };
  if (table[n]) {
    const [position, positionLabel, side, corner, areaFactor] = table[n][Math.min(n, Math.max(1, i)) - 1];
    return { position, positionLabel, side, corner, areaFactor };
  }
  const end = i === 1 || i === n;
  const front = i <= n / 2;
  const centre = n % 2 === 1 && i === Math.ceil(n / 2);
  const position = end ? (front ? 'street_corner' : 'rear_corner')
    : centre ? 'middle' : front ? 'street_side' : 'rear_side';
  const positionLabel = position.replace('_', ' ') + (position === 'middle' ? ' flat' : '');
  const areaFactor = (end ? 1.08 : centre ? 0.96 : 0.99) + (front ? 0.02 : -0.02)
    + (Math.ceil(n / 2) - i) * 0.005;
  return { position, positionLabel, side: centre ? 'middle' : front ? 'street' : 'rear', corner: end, areaFactor };
}
function flatAreaFactor(flatsPerFloor, onFloor) {
  return flatPosition(flatsPerFloor, onFloor).areaFactor;
}
function flatFloorFactor(floor, firstFloor, topFloor, hasLift) {
  if (topFloor <= firstFloor) return 1;
  if (floor <= firstFloor) return hasLift ? 0.94 : 0.96;
  if (floor >= topFloor) return hasLift ? 1.08 : 0.90;
  return 1;
}
function buildingHasLift(prop) {
  return (Array.isArray(prop.elevators) && prop.elevators.length > 0)
    || Math.round(Number(prop.spec?.liftCount) || 0) > 0;
}
/* Exact integer split by weight (largest remainder, ties by order), so a
   normalised total is the same figure to the digit before and after. */
function allocateExact(total, weights) {
  const t = Math.round(Number(total) || 0);
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map(w => t * w / sum);
  const out = raw.map(x => Math.floor(x));
  let left = t - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0 && order.length; k += 1) { out[order[k % order.length][1]] += 1; left -= 1; }
  return out;
}
function flatLayout(prop, households, flatsPerFloor, firstFloor) {
  const hasLift = buildingHasLift(prop);
  const floorsOfFlats = flatsPerFloor ? Math.ceil(households / flatsPerFloor) : 1;
  const topFloor = flatsPerFloor ? firstFloor + floorsOfFlats - 1 : firstFloor;
  return Array.from({ length: households }, (_, i) => {
    const floor = flatsPerFloor ? firstFloor + Math.floor(i / flatsPerFloor) : 1;
    const onFloor = flatsPerFloor ? (i % flatsPerFloor) + 1 : i + 1;
    const pos = flatPosition(flatsPerFloor, onFloor);
    const areaFactor = pos.areaFactor;
    const floorFactor = flatsPerFloor ? flatFloorFactor(floor, firstFloor, topFloor, hasLift) : 1;
    return { floor, onFloor, areaFactor, floorFactor, flatsPerFloor: flatsPerFloor || 0,
      position: pos.position, positionLabel: pos.positionLabel, side: pos.side, corner: pos.corner,
      firstFloor, topFloor, valueWeight: areaFactor * floorFactor };
  });
}
/* One phrase per flat, built from the same floor and position that set the
   price, so the words and the money cannot disagree. */
export function flatPhrase(unit, building) {
  if (['townhouse_row', 'twin_house'].includes(building?.spec?.typeId)) {
    return `Own door, ${Math.round(Number(unit.areaM2) || 0)} m²`;
  }
  const flats = (building?.units || []).filter(u => u.kind !== 'shop');
  const firstFloor = Number(unit.firstFloor) || Math.min(...flats.map(u => Number(u.floor) || 1), Number(unit.floor) || 1);
  const topFloor = Number(unit.topFloor) || Math.max(...flats.map(u => Number(u.floor) || 1), Number(unit.floor) || 1);
  const perFloor = Number(unit.flatsPerFloor)
    || flats.filter(u => Number(u.floor) === Number(unit.floor)).length || 1;
  const floor = Number(unit.floor) || 1;
  const onFloor = Number(unit.unitNo) || 1;
  const floorWord = floor >= topFloor && topFloor > firstFloor ? 'Top floor'
    : floor <= firstFloor ? (floor <= 1 ? 'Ground floor' : `Floor ${floor}`) : 'Middle floor';
  /* Stored position wins, so the words match the record and the plan.
     A legacy flat with no stored position keeps the old words until it is
     re-split vacant; a let or lived-in flat is never rewritten. */
  const positionWord = unit.positionLabel
    || (perFloor <= 1 ? ''
      : !(onFloor === 1 || onFloor === perFloor) ? 'middle flat'
      : floor <= firstFloor ? 'street side' : 'corner');
  return [floorWord, positionWord, `${Math.round(Number(unit.areaM2) || 0)} m²`].filter(Boolean).join(', ');
}
/* An existing building of identical flats is re-split once, only while
   every flat is still owned and vacant. A sold flat (fewer flats than the
   building was split into) or a let / lived-in / listed flat keeps the
   split it has: moving a tenant's rent under them is worse. Totals do
   not move either way; shop units are not touched. */
/* Flat counts are derived only when a flat is created. A flat that
   already carries bedrooms/bathrooms keeps them exactly; only a missing
   count is filled, from the building spec where it fits that flat's own
   size, so existing saves never have their numbers rewritten. A shop or
   office has no bedrooms, whatever an old record says. */
function fillMissingFlatRoomCounts(prop) {
  for (const u of (prop.units || [])) {
    if (u.kind === 'shop' || u.kind === 'office') {
      u.bedrooms = 0;
      if (!Number.isFinite(Number(u.bathrooms)) || Number(u.bathrooms) < 1) u.bathrooms = 1;
      continue;
    }
    const counts = (u.isPenthouse || u.kind === 'penthouse')
      ? flatRoomCounts(u.areaM2) : specUnitRoomCounts(prop.spec, u.areaM2);
    /* Stored flat counts are kept exactly (settled rule): counts are
       derived only when a flat is created, and migration never
       overwrites a stored count, even one the bands would not derive
       for a new flat of this size. Only a missing count is filled. */
    if (!Number.isFinite(Number(u.bedrooms)) || u.bedrooms == null) u.bedrooms = counts.bedrooms;
    if (!Number.isFinite(Number(u.bathrooms)) || u.bathrooms == null) u.bathrooms = counts.bathrooms;
    if (!Number.isFinite(Number(u.rooms)) || u.rooms == null) u.rooms = Number(u.bedrooms) + Number(u.bathrooms) + 2;
  }
}
function resplitExistingFlats(S, prop) {
  if (prop.flatVariation >= 2) return false;
  const flats = prop.units.filter(u => u.kind !== 'shop' && u.kind !== 'office');
  if (flats.length < 2) return false;
  const expected = (() => { try { return prop.spec?.typeId ? specHouseholds(prop.spec) : flats.length; } catch (_) { return flats.length; } })();
  if (flats.length < expected) return false; /* a flat was sold */
  if (flats.some(u => u.rentedOut || u.ownerOccupied || u.salePending || u.landlord?.tenant)) return false;
  const perFloor = Math.round(Number(prop.spec?.flatsPerFloor) || 0)
    || Math.max(...flats.map(u => flats.filter(x => x.floor === u.floor).length));
  if (!perFloor || perFloor < 1) return false;
  const firstFloor = Math.min(...flats.map(u => Number(u.floor) || 1));
  const layout = flatLayout(prop, flats.length, perFloor, firstFloor);
  const byKey = new Map(layout.map(l => [`${l.floor}:${l.onFloor}`, l]));
  const rows = flats.map(u => byKey.get(`${Number(u.floor) || 1}:${Number(u.unitNo) || 1}`));
  if (rows.some(r => !r)) return false;
  const totalArea = flats.reduce((a, u) => a + (Number(u.areaM2) || 0), 0);
  const areas = allocateExact(totalArea, rows.map(r => r.areaFactor));
  const weights = rows.map(r => r.valueWeight);
  const natives = allocateExact(flats.reduce((a, u) => a + (Number(u.nativeValue) || 0), 0), weights);
  const players = allocateExact(flats.reduce((a, u) => a + (Number(u.valueInPlayerMoney) || 0), 0), weights);
  const improvements = allocateExact(flats.reduce((a, u) => a + (Number(u.improvementNative) || 0), 0), weights);
  flats.forEach((u, i) => {
    u.areaM2 = areas[i]; u.indoorM2 = areas[i];
    u.nativeValue = natives[i]; u.valueInPlayerMoney = players[i]; u.improvementNative = improvements[i];
    u.areaFactor = rows[i].areaFactor; u.floorFactor = rows[i].floorFactor;
    u.position = rows[i].position; u.positionLabel = rows[i].positionLabel;
    u.side = rows[i].side; u.corner = rows[i].corner;
    u.flatsPerFloor = perFloor; u.firstFloor = rows[i].firstFloor; u.topFloor = rows[i].topFloor;
    writeStoredRent(S, u);
  });
  prop.flatVariation = 2;
  return true;
}
/* Old saves can hold every unit on the ground floor, and an office
   building split as flats/houses. Put units back on their floors by
   floors x per-floor, name them Flat/Office <floor><letter>, and make
   offices offices (no bedrooms, cannot live there). Money, tenants and
   a flat's stored bedroom/bathroom counts are never touched. */
function normalizeCommercialUnits(prop) {
  let shopNo = 0;
  for (const u of (prop.units || [])) {
    if (u.kind === 'shop' || u.shape === 'shop') {
      shopNo += 1;
      u.kind = 'shop'; u.shape = 'shop'; u.floor = 0; u.unitNo = shopNo;
      u.unitLabel = `Shop ${shopNo}`; u.name = `Shop ${shopNo}, ${prop.name}`;
      u.canLive = false; u.bedrooms = 0; u.bathrooms = 1; u.rooms = 1;
      if (u.ownerOccupied) u.ownerOccupied = false;
    } else if (u.kind === 'office' || u.shape === 'office') {
      u.kind = 'office'; u.shape = 'office'; u.canLive = false; u.bedrooms = 0;
      if (u.ownerOccupied) u.ownerOccupied = false;
    }
  }
}
function repairUnitFloors(prop, S = null) {
  normalizeCommercialUnits(prop);
  const units = (prop.units || []).filter(u => u.kind !== 'shop');
  if (!units.length) return;
  /* Attached homes stand side by side, each with its own door. They are
     houses, not flats stacked by floor. Batch52 playtest: a villa or
     chalet home over shops, and a legacy house over a shop, were
     renamed Flat 1A here on every render, so the card counted a flat
     where the split had made a house. Batch53 gate: a villa or chalet
     is one home (units [1] in the type table), so that branch holds
     only for the one house over its shops. A record carrying several
     stacked flats keeps its flats and their floors, whatever a stray
     villa spec on it says — flattening them to House 1..n on floor 1
     destroyed the floor count the penthouse refusal reads. */
  const attachedHomes = ['townhouse_row', 'twin_house'].includes(prop.spec?.typeId);
  const singleHouse = units.length === 1
    && (['detached_villa', 'chalet'].includes(prop.spec?.typeId)
      || (!prop.spec?.typeId && ['villa', 'house', 'chalet'].includes(prop.shape)));
  if ((attachedHomes || singleHouse)
    && units.every(u => u.kind !== 'office' && u.shape !== 'office')) {
    const word = prop.spec?.typeId === 'twin_house' ? 'Half' : 'House';
    units.forEach((u, i) => {
      u.floor = 1; u.unitNo = i + 1; u.flatsPerFloor = 0;
      u.unitLabel = `${word} ${i + 1}`; u.name = `${u.unitLabel}, ${prop.name}`;
    });
    return;
  }
  /* An old save can name it commercial_building: that is the office
     building, so its units are offices by floor, never liveable flats. */
  const isOfficeBuilding = specType(prop.spec?.typeId).id === 'office_building' && !!prop.spec?.typeId;
  const floors = Math.max(1, Math.round(Number(prop.spec?.floors) || 0),
    Math.round(Number(prop.floors) || 0));
  const perFloor = isOfficeBuilding ? 1
    : Math.max(1, Math.round(Number(prop.spec?.flatsPerFloor) || 0) || Math.ceil(units.length / floors));
  /* Elsayed's ruling: a flat above a shop is on floor 2 — shops take
     the ground floor, even in a one-floor old block. A save split
     while the flat stood beside the shop (batch50) moves up. */
  /* Shops take the ground floor in every spec type that can carry
     them, not only a shops-and-flats building: a spec block of flats
     or a tower with ground shops has its flats above, never beside
     the shops on floor 1. */
  const shopsBelow = !isOfficeBuilding
    && ((prop.units || []).some(u => u.kind === 'shop')
      || Math.round(Number(prop.spec?.shops ?? prop.shops) || 0) > 0);
  const firstFloor = shopsBelow ? 2 : 1;
  const topFloor = Math.max(floors, firstFloor);
  const penthouse = units.find(u => u.isPenthouse || u.kind === 'penthouse');
  const stacked = penthouse ? units.filter(u => u !== penthouse) : units;
  const flatTop = penthouse && topFloor > firstFloor ? topFloor - 1 : topFloor;
  /* An already-split save can hold flats beside the ground shops or
     above the building's own top floor. Those flats are put back
     inside the building, in their old order, over the floors that
     are really there. Money, tenants and stored room counts are
     never touched; only floor, place on the floor and the label. */
  const allGround = units.length > 1 && floors > 1 && units.every(u => (Number(u.floor) || 0) <= firstFloor);
  const outside = stacked.some(u => (Number(u.floor) || 0) < firstFloor || (Number(u.floor) || 0) > flatTop);
  const refloor = allGround || outside;
  const availFloors = Math.max(1, flatTop - firstFloor + 1);
  const fitPerFloor = refloor
    ? Math.max(isOfficeBuilding ? 1 : perFloor, Math.ceil(stacked.length / availFloors)) : perFloor;
  const ordered = [...stacked].sort((a, b) => (Number(a.floor) || 0) - (Number(b.floor) || 0)
    || (Number(a.unitNo) || 1) - (Number(b.unitNo) || 1));
  if (penthouse && refloor) { penthouse.floor = topFloor; penthouse.firstFloor = firstFloor; penthouse.topFloor = topFloor; }
  units.forEach((u) => {
    if (isOfficeBuilding) {
      u.kind = 'office'; u.shape = 'office'; u.canLive = false;
      u.bedrooms = 0; u.bathrooms = Math.max(1, Number(u.bathrooms) || 1);
      u.rooms = Math.max(1, Math.ceil((Number(u.areaM2) || 50) / 25));
      if (u.ownerOccupied) u.ownerOccupied = false;
    }
    const oldName = u.name;
    if (refloor && u !== penthouse) {
      const i = ordered.indexOf(u);
      u.floor = firstFloor + Math.floor(i / fitPerFloor);
      u.unitNo = (i % fitPerFloor) + 1;
      u.flatsPerFloor = fitPerFloor; u.firstFloor = firstFloor; u.topFloor = topFloor;
    }
    const word = isOfficeBuilding || u.kind === 'office' ? 'Office' : 'Flat';
    if (/^(Flat|House|Office|Half)\b/.test(String(u.unitLabel || '')) && !u.isPenthouse) {
      u.unitLabel = `${word} ${Number(u.floor) || 1}${'ABCDEFGH'[(Number(u.unitNo) || 1) - 1] || u.unitNo}`;
      u.name = `${u.unitLabel}, ${prop.name}`;
    }
    if (S && oldName && u.name !== oldName)
      for (const st of (S.housing?.staff || []))
        if (st.homeId === u.id && st.homeName === oldName) st.homeName = u.name;
  });
}
export function ensureBuildingUnits(S, prop) {
  if (!prop || typeof prop !== 'object') return null;
  if (prop.spec?.typeId === 'commercial_building') prop.spec.typeId = 'office_building';
  const shopCount = Math.max(0, Math.round(Number(prop.spec?.shops ?? prop.shops) || 0) - Math.round(Number(prop.shopsSold) || 0)); /* sold shops never come back */
  if (Array.isArray(prop.units) && prop.units.length) {
    normalizeCommercialUnits(prop); /* shape-only shops count, so none are added twice */
    if (shopCount > 0 && !prop.units.some(u => u.kind === 'shop')) addShopUnits(S, prop, shopCount);
    repairUnitFloors(prop, S); resplitExistingFlats(S, prop); fillMissingFlatRoomCounts(prop);    /* An old save can hold the tenant on the building and flats under it.
       The tenant, lease and deposit move onto the first empty flat, so
       rent and the deposit are never stranded on the building record. */
    const old = prop.landlord;
    if (old && (old.tenant || old.deposit?.held || old.depositSettlement?.status === 'pending')
      && !prop.units.some(u => u.landlord?.tenant && old.tenant && u.landlord.tenant.name === old.tenant.name)) {
      const u = prop.units.find(x => x.kind !== 'shop' && !x.ownerOccupied && !x.rentedOut && !x.landlord?.tenant);
      if (u) {
        u.landlord = old; u.rentedOut = true;
        u.tenantMode = prop.tenantMode === 'short_term' ? 'short_term' : 'long_term';
        u.nativeMonthlyRent = Number(old.lease?.rentNative) || Number(prop.nativeMonthlyRent) || 0;
        prop.landlord = null; normalizeLandlordState(S, prop); prop.tenantMode = null;
        normalizeLandlordState(S, u); writeStoredRent(S, u);
      }
    }
    /* Batch48: a save already split by the old shop-only fault holds
       an invented "House 1" beside the shop. Fold it back into the
       shop — value, area and any tenant move, nothing is lost. */
    if (!prop.spec?.typeId && prop.shape === 'shop'
      && Math.max(1, Math.round(Number(prop.floors) || 1)) < 2) {
      const homes = prop.units.filter(u => u.kind !== 'shop');
      const shops = prop.units.filter(u => u.kind === 'shop');
      if (homes.length === 1 && shops.length) {
        const [house] = homes, shop = shops[0];
        shop.nativeValue = (Number(shop.nativeValue) || 0) + (Number(house.nativeValue) || 0);
        shop.valueInPlayerMoney = (Number(shop.valueInPlayerMoney) || 0) + (Number(house.valueInPlayerMoney) || 0);
        shop.improvementNative = (Number(shop.improvementNative) || 0) + (Number(house.improvementNative) || 0);
        shop.areaM2 = (Number(shop.areaM2) || 0) + (Number(house.areaM2) || 0);
        shop.indoorM2 = shop.areaM2;
        if (house.landlord?.tenant && !shop.landlord?.tenant) {
          shop.landlord = house.landlord; shop.rentedOut = true;
          shop.nativeMonthlyRent = Number(house.nativeMonthlyRent) || 0;
        }
        if (S?.housing?.currentHomeUnitId === house.id) S.housing.currentHomeUnitId = null;
        prop.units = shops;
      }
    }
    syncBuildingTotals(S, prop); return prop.units;
  }
  const spec = prop.spec || {};
  const type = spec.typeId ? specType(spec.typeId) : null;
  /* Batch48 playtest: an old-save shop on its own (shape shop, one
     floor, one shop) split into an invented liveable "House 1" plus
     the shop. A shop record with no home over it is shops only; a
     shop shape over two floors keeps its flat over the shop. */
  const shopOnly = !type && prop.shape === 'shop' && shopCount > 0
    && Math.max(1, Math.round(Number(prop.floors) || 1)) < 2;
  const households = shopOnly ? 0 : buildingHouseholds(prop);
  if (households <= 1 && shopCount === 0) return null;
  const floors = Math.max(1, Math.round(Number(spec.floors || prop.floors) || 1));
  const isOfficeBuilding = type?.id === 'office_building'
    || (!type && prop.shape === 'office'); /* batch46: legacy office block, no spec */
  const flatsPerFloor = isOfficeBuilding ? 1 /* one office a floor */
    : type?.flatsPerFloor ? Math.max(1, Math.round(Number(spec.flatsPerFloor) || 2))
    : (!type && households > 1 ? 2
      /* Batch47: one flat over a shop is Flat 2A, not "House 1"
         while the home header called it Flat 1A. */
      : !type && shopCount > 0 && ['apartment', 'tower', 'shop'].includes(prop.shape) ? 1 : null);
  /* Batch46: a legacy office block's offices start on floor 1 like a
     spec office building, not above the shop on floors 2-4 of 3. */
  /* Elsayed's ruling: a flat above a shop is on floor 2. Shops take
     the ground floor even in a one-floor old block, so its flat is
     Flat 2A over the shop, never beside it on floor 1. */
  const firstResidentialFloor = (!isOfficeBuilding && shopCount > 0
    && (type?.flatsPerFloor || !type)) ? 2 : 1;
  const footprint = Number(prop.footprintM2) > 0 ? Number(prop.footprintM2)
    : Math.round((Number(prop.areaM2) || households * 90) / Math.max(1, floors));
  const shopAreaEarly = Math.max(15, Math.round((Number(spec.shopFrontage) || 5) * (Number(spec.shopDepth) || 9)));
  const unitArea = households < 1 ? 0
    : type && flatsPerFloor ? Math.max(25, Math.round(footprint / flatsPerFloor))
    : Math.max(25, Math.round(Math.max(0, (Number(prop.areaM2) || households * 90) - shopCount * shopAreaEarly) / households));
  /* Value split by size, shops worth more per metre: the total is the same
     before and after, so migration never creates or loses money. A
     shop on its own keeps its own area, not a standard 45 m² frontage. */
  const shopArea = shopOnly && Number(prop.areaM2) > 0
    ? Math.max(15, Math.round(Number(prop.areaM2) / shopCount))
    : Math.max(15, Math.round((Number(spec.shopFrontage) || 5) * (Number(spec.shopDepth) || 9)));
  const layout = flatLayout(prop, households, flatsPerFloor, firstResidentialFloor);
  const flatAreas = allocateExact(unitArea * households, layout.map(l => l.areaFactor));
  /* Penthouse: whole top floor, worth more per metre, total unchanged. */
  const hasPenthouse = !!spec.penthouse && ['apartment_building', 'residential_tower', 'mixed_use_building'].includes(type?.id) && flatsPerFloor > 0;
  const weights = [...layout.map(l => unitArea * l.valueWeight), ...Array(shopCount).fill(shopArea * 1.6)];  if (hasPenthouse) weights[households - 1] = unitArea * flatsPerFloor * 1.25;
  const splitWeighted = (total) => allocateExact(total, weights);
  const nativeShares = splitWeighted(prop.nativeValue);
  const playerShares = splitWeighted(prop.valueInPlayerMoney);
  const improvementShares = splitWeighted(prop.improvementNative || 0);
  const basisShares = splitWeighted(prop.taxBasisLocal || 0); /* Weak29-A: what you paid splits with the value */
  const livedHere = S?.housing?.currentHomeId === prop.id;
  const units = [];
  for (let i = 0; i < households; i += 1) {
    const isPenthouse = hasPenthouse && i === households - 1;
    const { onFloor } = layout[i];
    /* Batch50 playtest: in a shops-and-flats building the flats start
       on floor 2, so first floor + floors put the penthouse a floor
       over the roof (floor 4 of 3), sharing the top floor with a flat.
       The layout already knows the top floor. */
    const floor = isPenthouse ? layout[i].topFloor : layout[i].floor;
    const label = isPenthouse ? 'Penthouse'
      : isOfficeBuilding ? `Office ${floor}${'ABCDEFGH'[onFloor - 1] || onFloor}`
      : flatsPerFloor ? `Flat ${floor}${'ABCDEFGH'[onFloor - 1] || onFloor}`
      : type?.id === 'twin_house' ? `Half ${i + 1}` : `House ${i + 1}`;
    const thisArea = isPenthouse ? unitArea * flatsPerFloor : unitArea;
    units.push({
      id: `${prop.id}_u${i + 1}`, buildingId: prop.id, isUnit: true,
      kind: isPenthouse ? 'penthouse' : isOfficeBuilding ? 'office' : undefined, isPenthouse: isPenthouse || undefined,
      terraceM2: isPenthouse ? Math.round(thisArea * 0.25) : 0,
      name: `${label}, ${prop.name}`, unitLabel: label, floor, unitNo: isPenthouse ? 1 : onFloor,
      shape: isOfficeBuilding ? 'office' : 'apartment', country: prop.country, city: prop.city,
      areaM2: isPenthouse ? thisArea : flatAreas[i], indoorM2: isPenthouse ? thisArea : flatAreas[i],
      /* Bed/bath from the spec choice where it fits this unit's own size,
         else from the size bands; the penthouse keeps its band counts. */
      ...(isOfficeBuilding
        ? { bedrooms: 0, bathrooms: 1, rooms: Math.max(1, Math.ceil(flatAreas[i] / 25)) }
        : isPenthouse ? flatRoomCounts(thisArea)
        : specUnitRoomCounts(spec, flatAreas[i])),
      areaFactor: layout[i].areaFactor, floorFactor: layout[i].floorFactor,
      position: isPenthouse ? 'whole_floor' : layout[i].position,
      positionLabel: isPenthouse ? 'whole floor' : layout[i].positionLabel,
      side: isPenthouse ? 'whole' : layout[i].side, corner: isPenthouse ? false : layout[i].corner,
      flatsPerFloor: layout[i].flatsPerFloor, firstFloor: layout[i].firstFloor, topFloor: layout[i].topFloor,
      finishing: prop.finishing, furnishedRooms: {}, upgrades: [],
      nativeValue: nativeShares[i], valueInPlayerMoney: playerShares[i],
      improvementNative: improvementShares[i], taxBasisLocal: basisShares[i], valueYear: prop.valueYear || S.year,
      purchaseYear: prop.purchaseYear, purchaseMonth: prop.purchaseMonth,
      boughtYear: prop.boughtYear, boughtMonth: prop.boughtMonth,
      conditionPct: prop.conditionPct ?? 100,
      specRentMult: (prop.specRentMult || 1) * (isPenthouse ? 1.2 : 1),
      canLive: isOfficeBuilding ? false : prop.canLive !== false,
      status: 'vacant', rentedOut: false, tenantMode: 'long_term', ownerOccupied: false,
      landlord: null, nativeMonthlyRent: 0, salePending: null,
      nativeInstallmentRemaining: 0, installmentRemaining: 0, nativeMonthlyInstallment: 0, monthsLeft: 0
    });
  }
  /* Migration: a sitting tenant / deposit / signed rent / rent to holiday guests on the
     whole building moves, unchanged, onto the first flat. The player living
     in the building moves into the top flat; the rest become lettable. */
  const oldLandlord = prop.landlord && (prop.landlord.tenant || prop.landlord.deposit?.held || prop.landlord.depositSettlement?.status === 'pending')
    ? prop.landlord : null;
  if ((oldLandlord || prop.rentedOut) && units.length) {
    const u = units[0];
    u.landlord = oldLandlord || prop.landlord || null;
    u.rentedOut = true;
    u.tenantMode = prop.tenantMode === 'short_term' ? 'short_term' : 'long_term';
    u.nativeMonthlyRent = Number(prop.nativeMonthlyRent) || 0;
  }
  if (livedHere && !isOfficeBuilding && units.length) {
    const u = units[units.length - 1];
    if (!u.rentedOut) { u.ownerOccupied = true; S.housing.currentHomeUnitId = u.id; S.housing.currentHomeName = u.name; }
  }
  for (let i = 0; i < shopCount; i += 1) {
    const label = `Shop ${i + 1}`;
    units.push({
      id: `${prop.id}_s${i + 1}`, buildingId: prop.id, isUnit: true, kind: 'shop',
      name: `${label}, ${prop.name}`, unitLabel: label, floor: 0, unitNo: i + 1,
      shape: 'shop', country: prop.country, city: prop.city,
      areaM2: shopArea, indoorM2: shopArea, rooms: 1, bedrooms: 0, bathrooms: 1,
      shopFrontage: Number(spec.shopFrontage) || 5, shopDepth: Number(spec.shopDepth) || 9,
      finishing: prop.finishing, furnishedRooms: {}, upgrades: [],
      nativeValue: nativeShares[households + i], valueInPlayerMoney: playerShares[households + i],
      improvementNative: improvementShares[households + i], taxBasisLocal: basisShares[households + i], valueYear: prop.valueYear || S.year,
      purchaseYear: prop.purchaseYear, purchaseMonth: prop.purchaseMonth,
      boughtYear: prop.boughtYear, boughtMonth: prop.boughtMonth,
      conditionPct: prop.conditionPct ?? 100, specRentMult: prop.specRentMult || 1,
      canLive: false, status: 'vacant', rentedOut: false, tenantMode: 'long_term', ownerOccupied: false,
      landlord: null, nativeMonthlyRent: 0, salePending: null,
      nativeInstallmentRemaining: 0, installmentRemaining: 0, nativeMonthlyInstallment: 0, monthsLeft: 0
    });
  }
  /* A let shop on its own: its tenant, lease and deposit land on the
     shop unit, the only unit there is. */
  if (shopOnly && (oldLandlord || prop.rentedOut) && units.length) {
    const u = units[0];
    u.landlord = oldLandlord || prop.landlord || null;
    u.rentedOut = true;
    u.tenantMode = 'long_term';
    u.nativeMonthlyRent = Number(oldLandlord?.lease?.rentNative)
      || Number(prop.nativeMonthlyRent) || 0;
  }
  /* Batch38 playtest: an old save can hold the cover, an open repair
     bill and the furnished rooms on the building record. Splitting
     into flats stranded all three there — cover the player paid for
     read as no cover on every flat, the burst-pipe bill vanished,
     and the flat he lives in stood empty. They move onto the flats:
     cover onto each home (never a shop), the bill and the rooms
     onto the flat lived in, else the let flat, else the first flat.
     The building record then holds none of them, so nothing is
     charged or counted twice. */
  {
    const homes = units.filter(u => u.kind !== 'shop' && u.kind !== 'office');
    const home = homes.find(u => u.ownerOccupied) || homes.find(u => u.rentedOut) || homes[0];
    const cover = prop.insurance && HOME_COVER[prop.insurance.cover] ? prop.insurance : null;
    if (cover && cover.cover !== 'none') {
      for (const u of homes) u.insurance = { cover: cover.cover,
        sinceYear: cover.sinceYear ?? null, sinceMonth: cover.sinceMonth ?? null,
        claims: [], premiumsPaidLocal: 0,
        paidThroughIdx: Number(cover.paidThroughIdx) || 0,
        lastChargedIdx: Number(cover.lastChargedIdx) || 0,
        lapsed: !!cover.lapsed, migratedFromFlat: false };
      prop.insurance = { ...cover, cover: 'none', claims: [], premiumsPaidLocal: 0 };
    }
    if (home && !oldLandlord && Array.isArray(prop.landlord?.damage) && prop.landlord.damage.length) {
      home.landlord = { ...(home.landlord || {}), damage: prop.landlord.damage };
    }
    if (home && prop.furnishedRooms && Object.keys(prop.furnishedRooms).length
        && !Object.keys(home.furnishedRooms || {}).length) {
      home.furnishedRooms = prop.furnishedRooms; prop.furnishedRooms = {};
      if (prop.furnishingUpkeepByRoom) {
        home.furnishingUpkeepByRoom = prop.furnishingUpkeepByRoom;
        home.furnishingUpkeepPerYear = prop.furnishingUpkeepPerYear || 0;
        prop.furnishingUpkeepByRoom = {}; prop.furnishingUpkeepPerYear = 0;
      }
      if (prop.gehazInvestedLocal) {
        home.gehazInvestedLocal = (home.gehazInvestedLocal || 0) + prop.gehazInvestedLocal;
        prop.gehazInvestedLocal = 0;
      }
    }
  }
  prop.units = units; prop.flatVariation = 2;
  prop.landlord = null; normalizeLandlordState(S, prop);
  prop.tenantMode = null;
  for (const u of units) { normalizeLandlordState(S, u); writeStoredRent(S, u); }
  if (oldLandlord?.tenant && Number(oldLandlord.lease?.rentNative) > 0 && units.length) {
    units[0].nativeMonthlyRent = Math.round(Number(oldLandlord.lease.rentNative));
  }
  syncBuildingTotals(S, prop);
  return units;
}
/* Batch43 playtest: you live in one home. Moving into a flat in
   another building (or a standalone home, or a rental) left the old
   flat marked owner-occupied for good: it could never be let or
   sold, and the refusal said "You live in Flat 1A" while you lived
   across town. One lived-in mark, kept only on the home named. */
export function clearLivedInMarks(S, keepId = null) {
  for (const prop of (S?.housing?.properties || [])) {
    if (!prop) continue;
    if (prop.ownerOccupied && prop.id !== keepId) prop.ownerOccupied = false;
    for (const u of (prop.units || []))
      if (u.ownerOccupied && u.id !== keepId) { u.ownerOccupied = false; u.status = unitStatusOf(u); }
  }
}
export function migrateBuildingUnits(S) {
  let n = 0;
  for (const prop of (S?.housing?.properties || [])) {
    if (prop && (isMultiUnitBuilding(prop) || Math.round(Number(prop.spec?.shops ?? prop.shops) || 0) > 0) && !prop.units?.length) { ensureBuildingUnits(S, prop); n += 1; }
    else if (prop?.units?.length) ensureBuildingUnits(S, prop); /* shops added back, stranded tenant moved, totals synced */
  }
  /* Heal saves already stuck with two lived-in flats, and name
     building staff at the flat lived in after an old building
     splits (they were hired at the whole building's name). */
  if (S?.housing?.currentHomeUnitId) clearLivedInMarks(S, S.housing.currentHomeUnitId);
  for (const prop of (S?.housing?.properties || [])) {
    const lived = (prop?.units || []).find(u => u.ownerOccupied);
    if (!lived) continue;
    for (const st of (S.housing?.staff || []))
      if (st.homeId === prop.id && st.homeName === prop.name) st.homeName = lived.name;
  }
  return n;
}
export function removePropertyOrUnit(S, rec) {
  if (!rec) return false;
  if (rec.isUnit) {
    const b = buildingOfUnit(S, rec);
    if (b) {
      if (rec.kind === 'shop') b.shopsSold = Math.round(Number(b.shopsSold) || 0) + 1;
      b.units = b.units.filter(u => u.id !== rec.id);
      if (S.housing.currentHomeUnitId === rec.id) S.housing.currentHomeUnitId = null;
      if (!b.units.length) S.housing.properties = S.housing.properties.filter(p => p.id !== b.id);
      else syncBuildingTotals(S, b);
      return true;
    }
  }
  S.housing.properties = (S.housing.properties || []).filter(p => p.id !== rec.id);
  return true;
}

/* --- per-unit actions: rent, rent to holiday guests, stop, sell, move in ------------- */
function unitAndBuilding(S, unitId) {
  migrateBuildingUnits(S);
  const unit = findPropertyOrUnit(S, unitId);
  if (!unit || !unit.isUnit) return { unit: null, building: null };
  return { unit, building: buildingOfUnit(S, unit) };
}
/* The tenant chooses the business, not the owner. The trade must exist in
   that year and fit the shop width; a busy area draws higher-rent trades.
   The owner rents an empty shell. Who opens what in it is the tenant's
   choice, made before they offer, and the offer below carries it. */
export function tenantShopTrade(S, unit, rng = null) {
  const width = Number(unit.shopFrontage) || 5;
  const standing = districtStanding(unit.city || buildingOfUnit(S, unit)?.city || '', S.year);
  const pool = SHOP_TRADES.filter(x => S.year >= (x.from || 1960) && x.id !== 'office_first'
    && (x.frontages.includes(width) || Math.abs((x.frontages[0] || 5) - width) <= 2));
  const ranked = (pool.length ? pool : SHOP_TRADES.filter(x => S.year >= (x.from || 1960)))
    .slice().sort((a, b) => standing.index >= 1.15 ? b.rentMult - a.rentMult : a.rentMult - b.rentMult);
  const top = ranked.slice(0, Math.min(3, ranked.length));
  const pick = rng
    ? top[Math.floor(rng() * top.length)] || ranked[0]
    : ranked[Math.abs([...String(unit.id)].reduce((a, c) => a + c.charCodeAt(0), S.year)) % Math.min(3, ranked.length)] || ranked[0];
  /* A koshk is an Egyptian street kiosk; abroad the same tenant opens a grocery. */
  const trade = pick && pick.id === 'grocery' && (unit.country || S.country) !== 'egy'
    ? { ...pick, label: 'Grocery' } : pick;
  return { trade, standing };
}
export function shopRentNative(S, unit) {
  const y = residentialGrossYield(unit.country || S.country, S.year);
  return Math.max(1, Math.round((Number(unit.nativeValue) || 0) * y / 12 * 1.8));
}
/* batch11 - A SHOP TENANT IS A PERSON WHO OFFERS, NOT A TRADE THAT MOVES IN.
   Renting a shop used to sign itself: one click, a tenant named after the
   trade, reliability fixed at 85, rent accepted by nobody. Now the empty
   shell is offered, a named person who wants to open their own business
   in it makes an offer, and the owner accepts, asks for more, or says no.
   Nobody accepts a rent their own record cannot carry.

   The market rent for the shell is read from the record, in the open:
   the unit's value and the country's yield for the year (era), the trade
   the tenant chose, the rent cycle (market), the district standing for
   that year, and the shell's condition. The district enters as its square
   root, modelled: the unit's value already carries some of where it sits,
   so the full standing would count the street twice. A shell empty for
   half a year or more asks a little less, up to 10% at a year, because
   an empty shop earns nothing and the record says how long it has sat. */
export function shopMarketRentNative(S, unit, trade = null) {
  const building = buildingOfUnit(S, unit);
  const standing = districtStanding(unit.city || building?.city || '', S.year);
  const market = marketStateFor(S, unit.country || S.country);
  const L = normalizeLandlordState(S, unit);
  const voidDiscount = 1 - Math.min(0.10, Math.max(0, (Number(L.voidMonths) || 0) - 5) * 0.02);
  const rent = shopRentNative(S, unit) * (trade?.rentMult || 1)
    * (Number(market.rentIndex) || 1)
    * Math.sqrt(Math.max(0.25, Number(standing.index) || 1))
    * conditionRentFactor(unit.conditionPct)
    * voidDiscount;
  return Math.max(1, Math.round(rent));
}
const shopLocal = (S, unit, native) =>
  Math.round(convertCurrency(Math.round(native), unit.country || S.country, S.country, S.year));

/* One person, drawn from a seed built out of the shell, the month and how
   many people have already said no or been said no to, so the card does
   not change its name on every render and a declined person does not walk
   straight back in. Their income is the board's business-owner pay for
   the country and year, moved by their trade and by who they are
   (estimate); it is never set from the rent. The most they can pay is
   the lower of what the shell is worth to them and 40% of that income,
   the same line a home tenant is held to. They open below the market
   rent, as people do. */
function shopCandidate(S, unit, round) {
  const countryId = unit.country || S.country;
  const rng = candidateRng(seedFrom(`shop|${unit.id}|${S.year}|${S.month}|${round}`));
  const { trade, standing } = tenantShopTrade(S, unit, rng);
  const marketNative = shopMarketRentNative(S, unit, trade);
  const gender = rng() < 0.5 ? 'm' : 'f';
  const taken = Object.values(S.people || {}).filter(x => x && x.alive !== false).map(x => x.firstName);
  const firstName = pickFirstName(countryId, gender, rng, taken);
  const familyName = pickFamilyName(countryId, rng, tenantFamilyNameExcludes(S));
  const reliability = 40 + Math.floor(rng() * 56);
  const rung = reliability >= 80 ? 4 : reliability >= 60 ? 3 : 2;
  const boardPay = boardWageForRung(countryId, S.year, 'business', rung);
  const incomeNative = Math.max(1, Math.round(
    (boardPay > 0 ? boardPay : marketNative * 3) * (trade?.rentMult || 1) * (0.9 + rng() * 1.1)));
  const worthNative = Math.round(marketNative * (0.92 + rng() * 0.23));
  const maxRentNative = Math.max(1, Math.min(worthNative, Math.floor(incomeNative * TENANT_MAX_RENT_SHARE)));
  const offerNative = Math.max(1, Math.min(maxRentNative, Math.round(marketNative * (0.88 + rng() * 0.10))));
  /* A trade that costs more to fit out wants a longer lease to earn it back. */
  const termMonths = (trade?.fitRatio || 0) >= 0.010 ? 60 : (trade?.fitRatio || 0) >= 0.007 ? 36 : 24;
  return {
    firstName, familyName, fullName: `${firstName} ${familyName}`, gender,
    age: 26 + Math.floor(rng() * 30), reliability, incomeNative,
    trade: trade?.id || null, tradeLabel: trade?.label || 'Shop',
    standingLabel: standing.label, marketNative, maxRentNative, offerNative, termMonths
  };
}
export function shopOfferFor(S, unit) {
  const offer = unit?.landlord?.shopOffer;
  if (!offer || typeof offer !== 'object') return null;
  if (offer.year !== S.year || offer.month !== S.month) return null;
  return offer;
}
/* Batch44 playtest: after saying no (or a counter the business could
   not pay), the shop card still said "Empty shop room. Rent it out"
   with a live Rent button whose only answer was a refusal — the
   person had gone and nobody else asks this month. The card reads
   the same record the refusal reads. */
export function shopDeclinedThisMonth(S, unit) {
  const last = unit?.landlord?.shopLastDeclined;
  if (!last || last.year !== S.year || last.month !== S.month) return null;
  return last;
}
function shopOfferWords(S, unit, offer) {
  const rentLocal = shopLocal(S, unit, offer.offerNative);
  const marketLocal = shopLocal(S, unit, offer.marketNative);
  const years = Math.round(offer.termMonths / 12);
  return `${offer.fullName} wants to open ${/^[aeiou]/i.test(offer.tradeLabel) ? 'an' : 'a'} ${String(offer.tradeLabel).toLowerCase()} in ${unit.unitLabel} - their business, their choice. They offer ${formatMoney(rentLocal, S.country)} a month for ${years} year${years === 1 ? '' : 's'}. Shops like this here let for about ${aboutMoney(marketLocal, S.country)} a month. Accept, ask for more, or say no. Nothing is signed yet.`;
}
/* Ask who wants the shell. This never signs anything: it brings one
   person's offer to the owner. Asking again in the same month brings the
   same person back, not a new draw. */
export function openShopTenantNegotiation(S, unit) {
  ensureExtendedState(S);
  const L = normalizeLandlordState(S, unit);
  if (L.tenant) return { ok: false, msg: `${unit.unitLabel} already has a tenant (${L.tenant.name}).` };
  const live = shopOfferFor(S, unit);
  if (live) return { ok: true, msg: shopOfferWords(S, unit, live), offer: live };
  const last = L.shopLastDeclined;
  if (last && last.year === S.year && last.month === S.month) {
    return { ok: false, msg: `${last.name} has gone. Nobody else has asked about ${unit.unitLabel} this month. Ask again next month.` };
  }
  const round = Math.max(0, Math.round(Number(L.shopOfferRound) || 0));
  const cand = shopCandidate(S, unit, round);
  /* A person who cannot carry even three fifths of the market rent does
     not make an offer the owner could take. The shell stays empty and
     the reason is said, the same gate a home tenant is held to. */
  if (cand.maxRentNative < cand.marketNative * 0.6) {
    L.shopLastDeclined = { name: cand.fullName, offerNative: cand.offerNative, year: S.year, month: S.month, why: 'could not pay the rent here' };
    L.shopOfferRound = round + 1;
    return { ok: false, msg: `Nobody who wants ${unit.unitLabel} can pay about ${aboutMoney(shopLocal(S, unit, cand.marketNative), S.country)} a month for it this month. It stays empty. Ask again next month.` };
  }
  L.shopOffer = { ...cand, round, year: S.year, month: S.month, status: 'offered', counterNative: 0, history: [{ who: 'tenant', rentNative: cand.offerNative }] };
  return { ok: true, msg: shopOfferWords(S, unit, L.shopOffer), offer: L.shopOffer };
}
function closeShopOffer(S, unit, offer, why) {
  const L = normalizeLandlordState(S, unit);
  L.shopLastDeclined = { name: offer.fullName, offerNative: offer.offerNative, year: S.year, month: S.month, why };
  L.shopOfferRound = Math.max(0, Math.round(Number(L.shopOfferRound) || 0)) + 1;
  L.shopOffer = null;
}
/* The owner says no. The person leaves, the shell stays empty, no money
   moves, and the next person is next month's, not a fresh draw today. */
export function declineShopOffer(S, unitId) {
  ensureExtendedState(S);
  const { unit } = unitAndBuilding(S, unitId);
  if (!unit || unit.kind !== 'shop') return { ok: false, msg: 'That shop is not in your building.' };
  const offer = shopOfferFor(S, unit);
  if (!offer) return { ok: false, msg: `Nobody has offered on ${unit.unitLabel} this month.` };
  closeShopOffer(S, unit, offer, 'owner said no');
  const msg = `You said no to ${offer.fullName}. ${unit.unitLabel} stays empty. Nobody else has asked this month.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg };
}
/* Sign at a rent both sides have actually agreed. The gate is read again
   here: a rent over 40% of this person's income, or a trade that does not
   exist yet in this year, is refused however it was reached. */
function signShopTenant(S, unit, offer, rentNative) {
  const building = buildingOfUnit(S, unit);
  if (unit.landlord?.tenant) return { ok: false, msg: `${unit.unitLabel} already has a tenant (${unit.landlord.tenant.name}). Nothing is signed.` };
  if (unit.salePending) return { ok: false, msg: `${unit.unitLabel} ${saleStatePhrase(unit)}. A new tenant cannot sign now.` };
  if (building?.salePending) return { ok: false, msg: `The whole building ${saleStatePhrase(building)}. A new shop tenant cannot sign now.` };
  const countryId = unit.country || S.country;
  const trade = SHOP_TRADES.find(x => x.id === offer.trade);
  if (!trade || S.year < (trade.from || 1960)) {
    return { ok: false, msg: `A ${String(offer.tradeLabel).toLowerCase()} cannot open here in ${S.year}. Nothing is signed.` };
  }
  if (!(rentNative > 0) || rentNative > Math.floor(offer.incomeNative * TENANT_MAX_RENT_SHARE)) {
    return { ok: false, msg: `${offer.fullName} cannot pay ${formatMoney(shopLocal(S, unit, rentNative), S.country)} a month on what their business brings in. Nothing is signed.` };
  }
  const rentLocal = shopLocal(S, unit, rentNative);
  const depositLocal = rentLocal * 2;
  const person = createPerson(S, {
    role: 'tenant', relationLabel: 'Tenant',
    nationality: countryId, residenceCountry: countryId,
    city: unit.city || building?.city || S.city,
    age: offer.age, gender: offer.gender,
    firstName: offer.firstName, familyName: offer.familyName,
    jobTitle: 'Business Owner', employer: offer.tradeLabel,
    monthlyIncomeNative: offer.incomeNative,
    traits: { reliability: offer.reliability }
  });
  person.traits.reliability = offer.reliability;
  person.career.wageModel = 1;
  person.career.incomeSource = 'profit';
  if (!S.people) S.people = {};
  S.people[person.id] = person;
  const L = normalizeLandlordState(S, unit);
  L.tenant = { personId: person.id, name: person.fullName, business: true,
    trade: trade.id, tradeLabel: trade.label, reliability: offer.reliability,
    monthsHere: 0, lateMonths: 0, arrearsLocal: 0, arrearsNoted: false,
    jobLost: false, graceMonthsLeft: 0, eviction: null,
    jobTitle: 'Business Owner', employer: trade.label,
    relationship: clamp(35 + Math.round(offer.reliability / 2), 0, 100) };
  L.lease = { termMonths: offer.termMonths, monthsLeft: offer.termMonths,
    count: (L.lease?.count || 0) + 1, renewalOffered: false,
    rentNative: Math.round(rentNative), signedYear: S.year,
    signedRentNative: Math.round(rentNative), signedRentLocal: rentLocal };
  L.deposit = { months: 2, amountLocal: depositLocal, country: S.country, rentAtSigningLocal: rentLocal,
    held: true, returnedLocal: 0, keptLocal: 0 };
  if (S.housing) S.housing.depositLiabilityNoted = true;
  L.shopOffer = null;
  L.shopOfferRound = Math.max(0, Math.round(Number(L.shopOfferRound) || 0)) + 1;
  L.voidMonths = 0;
  unit.rentedOut = true; unit.tenantMode = 'long_term';
  writeRentInForce(S, unit, Math.round(rentNative));
  walletMove(S, depositLocal, `Deposit from ${person.fullName}, ${unit.name} (2 months' rent, held)`, 'housing');
  const years = Math.round(offer.termMonths / 12);
  recordJournal(S, `${person.fullName} rented ${unit.unitLabel} in ${building?.name || 'your building'} and chose to open ${/^[aeiou]/i.test(trade.label) ? 'an' : 'a'} ${trade.label.toLowerCase()} there - their business, their choice. Rent ${formatMoney(rentLocal, S.country)} a month for ${years} year${years === 1 ? '' : 's'}, deposit ${formatMoney(depositLocal, S.country)} held.`, 'money');
  if (building) syncBuildingTotals(S, building);
  return { ok: true, msg: `${unit.unitLabel} rented to ${person.fullName}. They will open ${/^[aeiou]/i.test(trade.label) ? 'an' : 'a'} ${trade.label.toLowerCase()} - they choose the business. Rent ${formatMoney(rentLocal, S.country)} a month, deposit ${formatMoney(depositLocal, S.country)} held.`, unit, person };
}
/* The owner accepts the rent on the table: the tenant's offer, or the
   tenant's last counter. An offer from last month has ended. */
export function acceptShopOffer(S, unitId) {
  ensureExtendedState(S);
  const { unit } = unitAndBuilding(S, unitId);
  if (!unit || unit.kind !== 'shop') return { ok: false, msg: 'That shop is not in your building.' };
  const L = normalizeLandlordState(S, unit);
  if (L.tenant) return { ok: false, msg: `${unit.unitLabel} already has a tenant (${L.tenant.name}).` };
  if (unit.salePending) return { ok: false, msg: `${unit.unitLabel} ${saleStatePhrase(unit)}.` };
  const building = buildingOfUnit(S, unit);
  if (building?.salePending) return { ok: false, msg: `The whole building ${saleStatePhrase(building)}. A new shop tenant cannot sign now.` };
  const offer = shopOfferFor(S, unit);
  if (!offer) {
    if (L.shopOffer) L.shopOffer = null;
    return { ok: false, msg: `That offer has ended. Ask who wants ${unit.unitLabel} now.` };
  }
  return signShopTenant(S, unit, offer, offer.offerNative);
}
/* The owner asks for more. The tenant answers from their own record:
   at or under the most they can pay, they accept and it signs; a little
   over it, they counter at that top figure and the owner decides; well
   over it, they walk away and the shell stays empty. They never accept
   a rent they cannot carry, and they never counter twice. */
export function counterShopOffer(S, unitId, counterNative) {
  ensureExtendedState(S);
  const { unit } = unitAndBuilding(S, unitId);
  if (!unit || unit.kind !== 'shop') return { ok: false, msg: 'That shop is not in your building.' };
  const offer = shopOfferFor(S, unit);
  if (!offer) return { ok: false, msg: `Nobody has offered on ${unit.unitLabel} this month.` };
  const building = buildingOfUnit(S, unit);
  if (unit.salePending || building?.salePending) {
    return { ok: false, msg: unit.salePending
      ? `${unit.unitLabel} ${saleStatePhrase(unit)}. A new tenant cannot sign now.`
      : `The whole building ${saleStatePhrase(building)}. A new shop tenant cannot sign now.` };
  }
  const ask = Math.round(Number(counterNative) || 0);
  if (!(ask > offer.offerNative)) {
    return { ok: false, msg: `Ask for more than ${formatMoney(shopLocal(S, unit, offer.offerNative), S.country)} a month, or accept it.` };
  }
  if (offer.status === 'countered') {
    return { ok: false, msg: `${offer.fullName} has already named their top rent, ${formatMoney(shopLocal(S, unit, offer.offerNative), S.country)} a month. Accept it or say no.` };
  }
  offer.history.push({ who: 'owner', rentNative: ask });
  if (ask <= offer.maxRentNative) {
    const signed = signShopTenant(S, unit, offer, ask);
    if (signed.ok) signed.msg = `${offer.fullName} accepted ${formatMoney(shopLocal(S, unit, ask), S.country)} a month. ${signed.msg}`;
    return signed;
  }
  if (ask <= Math.round(offer.maxRentNative * 1.10) && offer.maxRentNative > offer.offerNative) {
    offer.offerNative = offer.maxRentNative;
    offer.status = 'countered';
    offer.history.push({ who: 'tenant', rentNative: offer.offerNative });
    const msg = `${offer.fullName} cannot pay ${formatMoney(shopLocal(S, unit, ask), S.country)} a month. Their top rent is ${formatMoney(shopLocal(S, unit, offer.offerNative), S.country)} a month for ${Math.round(offer.termMonths / 12)} year${Math.round(offer.termMonths / 12) === 1 ? '' : 's'}. Accept it or say no. Nothing is signed yet.`;
    return { ok: true, msg, offer };
  }
  closeShopOffer(S, unit, offer, 'rent asked was too high');
  const msg = `${offer.fullName} walked away. ${formatMoney(shopLocal(S, unit, ask), S.country)} a month is more than their business can pay here. ${unit.unitLabel} stays empty. Nobody else has asked this month.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, walkedAway: true };
}
export function rentOutUnit(S, unitId, mode = 'long_term') {
  ensureExtendedState(S);
  const { unit, building } = unitAndBuilding(S, unitId);
  if (!unit) return { ok: false, msg: 'That flat is not in your building.' };
  const converting = convertingBlocker(S, unit, building);
  if (converting) return { ok: false, msg: converting };
  if (building?.salePending) return { ok: false, msg: building.salePending.accepted ? 'The whole building is already sold and closes next month. A new tenant cannot move in now.' : 'The whole building is listed for sale. A new tenant cannot move in until that sale closes or is called off.' };
  if (unit.ownerOccupied) return { ok: false, msg: `You live in ${unit.unitLabel}. Move into another flat first, then let this one.` };
  if (unit.salePending) return { ok: false, msg: `${unit.unitLabel} ${saleStatePhrase(unit)}.` };
  if (unit.rentedOut && unit.tenantMode === mode) return { ok: false, msg: `${unit.unitLabel} is already ${mode === 'short_term' ? 'on rent to holiday guests' : 'let'}.` };
  if (unit.landlord?.tenant || unit.landlord?.deposit?.held) return { ok: false, msg: `End the rental contract in ${unit.unitLabel} and settle its deposit before changing how it is let.` };
  if (unit.kind === 'office' && mode === 'short_term') return { ok: false, msg: 'An office cannot be let to holiday guests. Rent it to a business, or sell it.' };
  if (unit.kind === 'shop') {
    if (mode === 'short_term') return { ok: false, msg: 'A shop cannot be let to holiday guests. Rent it to a business, or sell it.' };
    /* batch11 - asking who wants the shell signs nothing. A named person
       offers; the owner accepts, asks for more, or says no. */
    const opened = openShopTenantNegotiation(S, unit);
    return { ...opened, unit };
  }
  unit.tenantMode = mode === 'short_term' ? 'short_term' : 'long_term';
  unit.rentedOut = true;
  writeStoredRent(S, unit);
  let msg = mode === 'short_term'
    ? `${unit.unitLabel} is on rent to holiday guests. ${holidayGuestsQuote(S, unit, marketMonthlyRentNative(S, { ...unit, tenantMode: 'long_term' })).line}`
    : `${unit.unitLabel} is listed for a tenant at about ${aboutMoney(effectiveMonthlyRentLocal(S, unit), S.country)} a month.`;
  let tenantSigned = false;
  if (unit.tenantMode === 'long_term') {
    const found = findTenant(S, unit, { postNow: true });
    tenantSigned = !!found?.ok;
    if (found?.msg) msg += ` ${found.msg}`;
    /* Batch41 playtest: a cleaner hired for the holiday-let flat
       kept that flat's name after it went to a long-term tenant,
       reading as staff in the tenant's home. Building staff are
       named at the flat you live in, or the building itself. */
    if (building) {
      const lived = (building.units || []).find(u => u.ownerOccupied
        || u.id === S.housing?.currentHomeUnitId);
      for (const st of [...(S.housing?.staff || [])]) {
        if (st.homeId === unit.id) {
          S.housing.staff = S.housing.staff.filter(x => x !== st);
          recordJournal(S, `The ${st.name || 'staff'} role${st.personName ? ` (${st.personName})` : ''} at ${unit.name} ended: a tenant lives there now, so the ${formatMoney(st.monthlyCostLocal || 0, S.country)} a month wage stops.`, 'housing');
        } else if (st.homeId === building.id && st.homeName === unit.name)
          st.homeName = lived ? lived.name : building.name;
      }
    }
  }
  if (building) syncBuildingTotals(S, building);
  /* Batch46: signTenant already journalled the tenancy in full;
     journalling the listing line too wrote the same move-in twice. */
  if (!tenantSigned) recordJournal(S, msg, 'housing');
  return { ok: true, msg, unit };
}
export function stopUnitLease(S, unitId) {
  ensureExtendedState(S);
  const { unit, building } = unitAndBuilding(S, unitId);
  if (!unit) return { ok: false, msg: 'That flat is not in your building.' };
  const converting = convertingBlocker(S, unit, building);
  if (converting) return { ok: false, msg: converting };
  /* Batch55 playtest: stopping the lease in a sold flat or shop
     sent away the tenant the card and the sale toast said stays
     under the new owner. Holiday guests have no such contract
     and can still be stopped. */
  if (unit.landlord?.tenant) {
    const soldRec = agreedSaleOf(S, unit);
    if (soldRec) return { ok: false, msg: `${unit.unitLabel} ${saleStatePhrase(soldRec)}. ${unit.landlord.tenant.name} stays there under the new owner, so the rental contract cannot be ended now. Nothing was changed.` };
  }
  if (!unit.rentedOut) {
    const offer = unit.kind === 'shop' ? shopOfferFor(S, unit) : null;
    return { ok: false, msg: offer
      ? `${unit.unitLabel} is not let yet. ${offer.fullName} has offered. Accept it, ask for more, or say no.`
      : `${unit.unitLabel} is not let.` };
  }
  let note = '';
  if (unit.landlord?.tenant) {
    /* "Stop the rent" is the explicit teardown: tenant leaves, deposit
       settles, shell is free to re-let at once. Notice by country is
       the separate "End the contract" path (endTenancy 'you ended…'),
       never a trap behind the stop button. */
    const ended = endTenancy(S, unit, 'you stopped the rent');
    note = ended?.msg ? ` ${ended.msg}` : '';
  }
  unit.rentedOut = false; unit.tenantMode = 'long_term';
  writeStoredRent(S, unit);
  if (building) syncBuildingTotals(S, building);
  const msg = `${unit.unitLabel} is off the rental market.${note}`;
  /* Batch46: endTenancy journalled the leaving and the deposit;
     the summary line here wrote the same leaving a second time. */
  if (!note) recordJournal(S, msg, 'housing');
  return { ok: true, msg, unit };
}
export function moveIntoUnit(S, unitId) {
  ensureExtendedState(S);
  const { unit, building } = unitAndBuilding(S, unitId);
  if (!unit) return { ok: false, msg: 'That flat is not in your building.' };
  const converting = convertingBlocker(S, unit, building);
  if (converting) return { ok: false, msg: converting };
  if (unit.kind === 'shop') return { ok: false, msg: 'You cannot live in a shop. Rent it to a business, or sell it.' };
  if (unit.kind === 'office' || unit.canLive === false) return { ok: false, msg: 'You cannot live in an office. Rent it to a business, or sell it.' };
  if (unit.country !== S.country) return { ok: false, msg: 'That flat is in another country.' };
  if (unit.ownerOccupied && S.housing.currentHomeId === building?.id) return { ok: false, msg: `You already live in ${unit.unitLabel}.` };
  /* Batch55 playtest: moving into a sold tenanted flat was refused
     with the lease months and "stop that lease first", a lease the
     agreed sale no longer lets the owner stop. The sale is the
     reason named first. */
  if (unit.salePending) return { ok: false, msg: `${unit.unitLabel} ${saleStatePhrase(unit)}.` };
  if (building?.salePending) return { ok: false, msg: `The whole building ${saleStatePhrase(building)}, so moving in now would mean moving straight back out. Wait for the sale to close.` };
  const let_ = unit.landlord?.tenant ? unit.landlord : null;
  if (let_ && Number(let_.lease?.monthsLeft) > 0) {
    const n = Math.round(Number(let_.lease.monthsLeft));
    return { ok: false, msg: `${let_.tenant.name} has ${n} month${n === 1 ? '' : 's'} left on the lease in ${unit.unitLabel}. Move in when it ends, or stop that lease first. The other flats stay as they are.` };
  }
  if (unit.landlord?.tenant) endTenancy(S, unit, 'you moved in');
  /* Batch42 playtest: moving into your holiday-let flat ended the
     holiday rent in silence — the words never said the guests stop. */
  const wasHoliday = unit.rentedOut && unit.tenantMode === 'short_term';
  /* the flat you leave, in this building or another, becomes
     vacant and lettable again */
  clearLivedInMarks(S, unit.id);
  unit.rentedOut = false; unit.tenantMode = 'long_term'; unit.ownerOccupied = true;
  /* Batch39 playtest: staff hired at Flat 1A kept that name after
     moving to Flat 1B and letting 1A — the cleaner read as working
     in the tenant's flat. Building staff follow the lived flat. */
  if (building) for (const st of (S.housing?.staff || [])) {
    if (st.homeId === building.id) { st.homeId = unit.id; st.homeName = unit.name; }
    else if (['cook','chef','driver','chauffeur','assistant','personal_assistant'].includes(st.roleKey)
      && (building.units || []).some(u => u.id === st.homeId) && st.homeId !== unit.id
      && !(S.housing.staff || []).some(x => x !== st && x.homeId === unit.id && x.roleKey === st.roleKey)) {
      st.homeId = unit.id; st.homeName = unit.name;
    }
  }
  closePlayerLease(S);
  S.housing.mode = 'owned';
  S.housing.currentHomeId = building ? building.id : unit.id;
  S.housing.currentHomeUnitId = unit.id;
  S.housing.currentHomeName = unit.name;
  S.housing.currentShape = 'apartment';
  S.housing.monthlyRent = 0;
  if (building) syncBuildingTotals(S, building);
  const others = (building?.units || []).filter(u => u.id !== unit.id);
  const letCount = others.filter(u => u.rentedOut).length;
  const otherFlats = others.filter(u => u.kind !== 'shop' && u.kind !== 'office').length;
  const otherShops = others.filter(u => u.kind === 'shop').length;
  const otherOffices = others.filter(u => u.kind === 'office').length;
  const othersWords = [otherFlats ? `${otherFlats} other flat${otherFlats === 1 ? '' : 's'}` : '',
    otherShops ? `${otherShops} shop${otherShops === 1 ? '' : 's'}` : '',
    otherOffices ? `${otherOffices} office${otherOffices === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
  const holidayNote = wasHoliday ? ` The holiday guests stop: ${unit.unitLabel} is your home now, not a holiday let.` : '';
  const msg = `Now living in ${unit.unitLabel}.${holidayNote} ${othersWords ? (letCount ? `Of the ${othersWords}, ${letCount} ${letCount === 1 ? 'stays' : 'stay'} rented out; the rest can be rented out or sold.` : `The ${othersWords} can ${others.length === 1 ? 'be' : 'each be'} rented out or sold.`) : 'There are no other flats, shops or offices in this building.'}`;
  recordJournal(S, `Moved into ${unit.name}.${holidayNote}${othersWords ? ` The ${othersWords} ${others.length === 1 ? 'stays' : 'stay'} yours to let or sell.` : ''}`, 'life');
  return { ok: true, msg, unit };
}
export function listUnitForSale(S, unitId, {asking}={}) {
  ensureExtendedState(S);
  const { unit, building } = unitAndBuilding(S, unitId);
  if (!unit) return { ok: false, msg: 'That flat is not in your building.' };
  const converting = convertingBlocker(S, unit, building);
  if (converting) return { ok: false, msg: converting };
  if (unit.salePending) return { ok: false, msg: unit.salePending.accepted ? `${unit.unitLabel} is already sold and closes next month.` : `${unit.unitLabel} is already listed for sale.` };
  if (building?.salePending) return { ok: false, msg: building.salePending.accepted ? `The whole building is already sold and closes next month, so this ${homeNoun(unit)} cannot be sold on its own as well.` : `The whole building is already listed for sale, so this ${homeNoun(unit)} cannot be sold on its own as well.` };
  if (unit.ownerOccupied) return { ok: false, msg: `You live in ${unit.unitLabel}. Move into another flat or another home before selling it.` };
  const coBlock = coOwnerBlocker(building, 'sell') || coOwnerBlocker(unit, 'sell');
  if (coBlock) return { ok: false, msg: coBlock };
  const tenant = unit.landlord?.tenant || null;
  const q = homeSaleQuote(S, unit, { withTenant: !!tenant });
  const cancelledOffer = unit.landlord?.shopOffer || null;
  if (cancelledOffer) unit.landlord.shopOffer = null; /* a shell listed for sale is not also being offered */
  unit.salePending = makeSaleListing(S, unit, asking, q.grossSale);
  if (tenant) notifyTenantOfSale(S, unit);
  if (building) syncBuildingTotals(S, building);
  const tenantNote = tenant
    ? ` ${tenant.name} stays in ${unit.unitLabel}: the new owner takes over the rental contract, so the price is about 10% less than an empty sale.`
    : unit.rentedOut && unit.tenantMode === 'short_term'
      ? ' Holiday guests keep paying until the sale closes, then the holiday rent stops.'
      : '';
  const offerNote = cancelledOffer ? ` ${cancelledOffer.fullName} wanted to rent it and open ${/^[aeiou]/i.test(cancelledOffer.tradeLabel || 'business') ? 'an' : 'a'} ${String(cancelledOffer.tradeLabel || 'business').toLowerCase()}; that offer is ended, nothing was signed.` : '';
  const est = saleEstimate(S, unit, q.grossSale); const msg = `${unit.unitLabel} listed for sale, asking about ${aboutMoney(unit.salePending.asking, S.country)}. ${saleLikeWords(unit)} sell for ${saleRangeWords(S, est)}; after the 2.5% closing fee and any capital gains tax (modelled)${est.debtPayoff>0?` and ${formatMoney(est.debtPayoff,S.country)} still owed`:''} you would keep roughly ${aboutMoney(roundSaleMoney(est.netLow), S.country)} to ${aboutMoney(roundSaleMoney(est.netHigh), S.country)}. Buyers offer over the coming months; you accept, ask for more, or wait.${tenantNote}${offerNote} The rest of the building stays yours.`;
  recordJournal(S, msg, 'housing');
  return { ok: true, msg, unit, quote: q };
}
export function completeUnitSale(S, unitId) {
  const { unit, building } = unitAndBuilding(S, unitId);
  if (!unit) return { ok: false, msg: 'That flat is not in your building.' };
  if (!unit.salePending && unit.kind !== 'shop') return { ok: false, msg: `${unit.unitLabel} is not listed for sale, so there is no sale to close.` };
  const converting = convertingBlocker(S, unit, building);
  if (converting) return { ok: false, msg: converting };
  if (unit.ownerOccupied || S.housing?.currentHomeUnitId === unit.id) {
    return { ok: false, msg: `You live in ${unit.unitLabel}. Move into another flat or another home first, then the sale can close.` };
  }
  const sittingTenant = unit.landlord?.tenant || null;
  /* Listed price closes as agreed; an unlisted tenanted sale is priced as one. */
  const q = unit.salePending ? homeSaleQuote(S, unit) : homeSaleQuote(S, unit, { withTenant: !!sittingTenant });
  if (q.netProceeds < 0 && S.money.cash + q.netProceeds < 0) return { ok: false, msg: 'The sale would not cover what is owed on that flat.' };
  let depNote = '';
  if (sittingTenant) {
    /* The tenant stays and the new owner takes over the contract, so the
       deposit you hold goes to the new owner - not back to the tenant,
       who still lives there, and not kept by you. */
    const held = handDepositToNewOwner(S, unit);
    depNote = `, ${sittingTenant.name} stays there under the new owner${held > 0 ? ` and their ${formatMoney(held, S.country)} deposit was handed to the new owner` : ''}`;
  } else {
    const dep = settleDepositOnSale(S, unit, 'sold');
    depNote = dep.tenantName ? `, ${dep.tenantName}'s deposit settled (${formatMoney(dep.kept, S.country)} kept for damage, ${formatMoney(dep.returned, S.country)} returned)` : '';
  }
  const name = unit.name, label = unit.unitLabel;
  /* An old save can hold both listings at once: the flat that just sold
     comes off the whole-building price, so it is never paid for twice. */
  if (building?.salePending && Number(building.salePending.grossSale) > 0) {
    building.salePending.grossSale = Math.max(0, Math.round(building.salePending.grossSale) - q.grossSale);
  }
  removePropertyOrUnit(S, unit);
  /* Batch41 playtest: building staff hired from the sold flat's card
     kept that flat's name for good, so the cleaner read as working
     in a home that is no longer yours while the wage ran on. Staff
     belong to the building; their named home becomes the flat you
     live in there, or the building itself. */
  if (building) {
    const lived = (building.units || []).find(u => u.ownerOccupied
      || u.id === S.housing?.currentHomeUnitId);
    for (const st of [...(S.housing?.staff || [])]) {
      if (st.homeId === unit.id) {
        S.housing.staff = S.housing.staff.filter(x => x !== st);
        recordJournal(S, `The ${st.name || 'staff'} role${st.personName ? ` (${st.personName})` : ''} at ${name} ended: that flat was sold, so the ${formatMoney(st.monthlyCostLocal || 0, S.country)} a month wage stops.`, 'housing');
      } else if (st.homeId === building.id && st.homeName === name)
        st.homeName = lived ? lived.name : building.name;
    }
  }
  if (q.basisKnown) settleCapitalGain(S, { country: unit.country || S.country, gainLocal: q.gainLocal, mainHome: q.mainHome });
  const split = coOwnerSaleSplit(building || unit, q.netProceeds);
  walletMove(S, split.playerNet, `Sold ${name}`, 'housing');
  const splitNote = split.others.length ? ` Your ${Math.round(split.playerSharePct)}% share is ${formatMoney(split.playerNet, S.country)}; ${split.others.map(o => `${o.name} got ${formatMoney(o.amount, S.country)} for their ${Math.round(o.sharePct)}%`).join(', ')}.` : '';
  recordJournal(S, `Closed the sale of ${name} at ${formatMoney(q.grossSale, S.country)}, netting ${formatMoney(q.netProceeds, S.country)} after the 2.5% fee${q.capitalGainsTax > 0 ? ` and ${formatMoney(q.capitalGainsTax, S.country)} capital gains tax (modelled)` : ''}${depNote}.${splitNote} The rest of the building stays yours.`, 'milestone');
  /* Batch54 playtest: a tenanted flat's toast said only "Netted X"
     while the cash rose by X less the deposit handed to the new
     owner, and never named the tenant staying. The toast carries
     the same deposit words the journal already had. */
  return { ok: true, msg: `Sold ${label}! Netted ${formatMoney(split.playerNet, S.country)}${depNote}.${splitNote}`, netProceeds: split.playerNet, building };
}

/* ==========================================================================
   PENTHOUSE CONVERSION (batch13): an existing building of flats, a tower,
   or shops with flats above can have its whole top floor made into one
   penthouse with a terrace, the same home a batch12 build gets when it
   asks for a penthouse from the start. The top flats are joined into one
   home, worth a quarter more than the flats were (the batch12 penthouse
   weight) and renting for more again on top of that (its 1.2 rent
   figure). It is real work, not a rename: a permit first, then months of
   building, priced off the same era build cost as every other build, and
   any tenant on the top floor must leave and be settled before it starts
   (deposit back less damage and rent owed, plus up to six months of the
   rent left on the lease - the same settlement pulling a building down
   uses). While the work runs the top flats cannot be rented, sold or
   lived in. A villa, an office building, a building under three floors,
   brick walls asked to carry more than they can, a building in poor
   condition, co-owners who have not agreed, a listed sale, or you living
   on the top floor each refuse in plain words with the numbers.
   Modelled figures, labelled as such where the player reads them: work
   at 30% of the new-build cost of the top floor, permit fee 1% of the
   work (PERMIT_MODEL), 2-4 months for the permit and 3-5 for the work.
   Old saves carry none of these fields and need none: the conversion
   record only exists while a conversion is running.
   ========================================================================== */
const PENTHOUSE_CONVERSION_TYPES = ['apartment_building', 'residential_tower', 'mixed_use_building'];
const PENTHOUSE_VALUE_UPLIFT = 0.25; /* batch12 penthouse weight, as a share */
const PENTHOUSE_RENT_MULT = 1.2;     /* batch12 penthouse rent figure */
const PENTHOUSE_WORK_RATIO = 0.30;   /* modelled: joining flats, terrace, new kitchen and bathrooms */

function convertingBlocker(S, unit, building) {
  const conv = building?.penthouseConversion;
  if (!unit?.convertingToPenthouse && !conv?.topUnitIds?.includes(unit?.id)) return null;
  const left = Math.max(1, Math.round(Number(conv?.monthsLeft) || 1));
  const stage = conv?.state === 'permit' ? 'waiting for the permit' : 'being built';
  return `${unit.unitLabel} is part of the top floor being made into a penthouse (${stage}, about ${left} month${left === 1 ? '' : 's'} left). It cannot be rented, sold or lived in until the penthouse is finished.`;
}

export function penthouseConversionQuote(S, propId) {
  ensureExtendedState(S); migrateBuildingUnits(S);
  const prop = (S.housing.properties || []).find(p => p && p.id === propId) || null;
  if (!prop) return { ok: false, blockers: ['That home is not yours.'], msg: 'That home is not yours.' };
  const blockers = [];
  const units = Array.isArray(prop.units) ? prop.units : [];
  const flats = units.filter(u => u.kind !== 'shop');
  const floors = Math.max(0, Math.round(Number(prop.spec?.floors || prop.floors) || 0),
    ...flats.map(u => Math.round(Number(u.floor) || 0)));
  const typeId = prop.spec?.typeId ? specType(prop.spec.typeId).id : null;
  const topFloor = flats.length ? Math.max(...flats.map(u => Math.round(Number(u.floor) || 0))) : 0;
  const topUnits = flats.filter(u => Math.round(Number(u.floor) || 0) === topFloor);
  const conv = prop.penthouseConversion || null;

  if (conv) {
    const left = Math.max(1, Math.round(Number(conv.monthsLeft) || 1));
    blockers.push(`The top floor of ${prop.name} is already being made into a penthouse (${conv.state === 'permit' ? 'waiting for the permit' : 'work under way'}, about ${left} month${left === 1 ? '' : 's'} left).`);
  }
  const existing = flats.find(u => u.isPenthouse || u.kind === 'penthouse');
  if (existing && !conv) {
    blockers.push(`${prop.name} already has a penthouse: the whole of floor ${existing.floor}, ${existing.areaM2} m² with a ${existing.terraceM2 || 0} m² terrace. One building, one penthouse.`);
  }
  /* What kind of building is this? A spec says so; an old save with no
     spec is read from what it plainly is - flats over floors, a villa
     shape, or offices in the name. */
  const legacyOffice = !typeId && /office/i.test(String(prop.name || ''));
  const legacyFlats = !typeId && flats.length >= 2 && prop.shape !== 'villa';
  if (typeId && !PENTHOUSE_CONVERSION_TYPES.includes(typeId)) {
    const label = specType(typeId).label.toLowerCase();
    blockers.push(typeId === 'office_building'
      ? `A penthouse is a home on the top floor of a building of flats or a tower. ${prop.name} is an office building of ${floors} floors, so its top floor is offices, not a home.`
      : `A penthouse is the top floor of a building of flats or a tower. ${prop.name} is a ${label} of ${floors} floor${floors === 1 ? '' : 's'}, so there is no top floor of flats to join into one.`);
  } else if (!typeId && !legacyFlats) {
    blockers.push(legacyOffice
      ? `A penthouse is a home on the top floor of a building of flats or a tower. ${prop.name} is offices over ${floors || 1} floors, so its top floor is not a home.`
      : prop.shape === 'villa'
        ? `A penthouse is the top floor of a building of flats or a tower. ${prop.name} is a villa of ${floors || 1} floor${floors === 1 ? '' : 's'} - one home already, with no flats above other homes to join.`
        : `You own one flat here, not the building. Making a penthouse joins the whole top floor, so you need to own the building and its ${topUnits.length || 1} top-floor flat${topUnits.length === 1 ? '' : 's'} first.`);
  }
  if (!blockers.length && topFloor < 3) {
    blockers.push(`${prop.name} is only ${floors} floors and its top flats are on floor ${topFloor}. A penthouse sits above other homes, so the building needs at least 3 floors. This one has ${floors}.`);
  }
  if (!blockers.length && prop.spec?.structure === 'brick' && floors > 3) {
    blockers.push(`The walls of ${prop.name} are brick, and brick walls hold up at most 3 floors. This building is ${floors} floors, and a terrace with new walls on top is more weight than brick can carry. It needs a concrete frame.`);
  }
  /* the building figure is the units averaged, so the top flats carry it */
  const condition = topUnits.length
    ? Math.round(topUnits.reduce((n, u) => n + Number(u.conditionPct ?? 100), 0) / topUnits.length)
    : Math.round(Number(prop.conditionPct ?? 100));
  if (!blockers.length && condition < 50) {
    blockers.push(`The top floor of ${prop.name} is in ${condition}% condition. It cannot be rebuilt that worn: repair the building to at least 50% condition first.`);
  }
  const areaM2 = topUnits.reduce((n, u) => n + (Number(u.areaM2) || 0), 0);
  if (!blockers.length && areaM2 < 50) {
    blockers.push(`The top floor of ${prop.name} is only ${areaM2} m² in all. A penthouse needs at least 50 m² to be one real home with a terrace.`);
  }
  const coBlock = coOwnerBlocker(prop); if (coBlock) blockers.push(coBlock);
  if (prop.salePending) blockers.push(prop.salePending.accepted ? `${prop.name} is already sold and closes next month. Let that sale close before making a penthouse.` : `${prop.name} is listed for sale. Let that sale close, or call it off, before making a penthouse.`);
  const listedTop = topUnits.find(u => u.salePending);
  if (listedTop) blockers.push(listedTop.salePending.accepted ? `${listedTop.unitLabel} on the top floor is already sold on its own and closes next month. Let that sale close first.` : `${listedTop.unitLabel} on the top floor is listed for sale on its own. Let that sale close first.`);
  const livedTop = topUnits.find(u => u.ownerOccupied || u.id === S.housing.currentHomeUnitId);
  if (livedTop) blockers.push(`You live in ${livedTop.unitLabel} on the top floor. Move into another flat first, then the top floor can be emptied and made into a penthouse.`);
  const biz = [...(S.career?.businesses || []), S.career?.business].filter(Boolean)
    .find(b => b.premises && topUnits.some(u => b.premises.unitId === `prop:${u.id}`));
  if (biz) blockers.push(`Your business ${biz.name || ''} uses a top-floor flat here. Move the business out first.`);
  const pendingDeposit = topUnits.find(u => u.landlord?.depositSettlement?.status === 'pending');
  if (pendingDeposit) blockers.push(`The deposit decision for ${pendingDeposit.unitLabel} is still waiting (${formatMoney(pendingDeposit.landlord.depositSettlement.totalLocal || 0, S.country)} of damage against a ${formatMoney(pendingDeposit.landlord.depositSettlement.depositLocal || 0, S.country)} deposit). Decide that first, then make the penthouse.`);

  /* Tenants on the top floor: they leave and are settled, at a price
     named before anything starts. Holiday guests simply stop. */
  const tenants = [];
  for (const u of topUnits) {
    const t = u.landlord?.tenant;
    if (!t) continue;
    const rentLocal = Math.max(0, Math.round(effectiveMonthlyRentLocal(S, u)));
    const monthsLeft = Math.max(0, Math.round(Number(u.landlord.lease?.monthsLeft) || 0));
    const compensation = rentLocal * Math.min(6, monthsLeft);
    const depositHeld = u.landlord.deposit?.held ? Math.max(0, Math.round(Number(u.landlord.deposit.amountLocal) || 0)) : 0;
    tenants.push({ unit: u, name: t.name, label: u.unitLabel, rentLocal, monthsLeft, compensation, depositHeld });
  }
  const tenantCost = tenants.reduce((n, x) => n + x.compensation + x.depositHeld, 0);
  const holidayTop = topUnits.filter(u => u.rentedOut && u.tenantMode === 'short_term' && !u.landlord?.tenant);

  const country = prop.country || S.country;
  const perM2 = eraBuildCostPerM2(country, S.year);
  const workNative = Math.round(perM2 * areaM2 * PENTHOUSE_WORK_RATIO);
  const toP = n => Math.round(convertCurrency(n, country, S.country, S.year));
  const workPlayer = toP(workNative);
  const permitFeePlayer = Math.max(1, Math.round(workPlayer * PERMIT_MODEL.feeRatio));
  const permitMonths = floors >= 7 ? 4 : floors >= 5 ? 3 : 2;
  const workMonths = areaM2 > 300 ? 5 : areaM2 > 150 ? 4 : 3;
  const terraceM2 = Math.round(areaM2 * 0.25);
  const topValuePlayer = topUnits.reduce((n, u) => n + (Number(u.valueInPlayerMoney) || 0), 0);
  const valueBefore = Math.round(Number(prop.valueInPlayerMoney) || 0);
  const valueAfter = valueBefore + Math.round(topValuePlayer * PENTHOUSE_VALUE_UPLIFT);
  const rentBeforeLocal = topUnits.reduce((n, u) => n + Math.round(convertCurrency(marketMonthlyRentNative(S, u), u.country || country, S.country, S.year)), 0);
  const rentAfterLocal = Math.round(rentBeforeLocal * (1 + PENTHOUSE_VALUE_UPLIFT) * PENTHOUSE_RENT_MULT);
  const totalPlayer = workPlayer + permitFeePlayer + tenantCost;
  return { ok: blockers.length === 0, blockers, msg: blockers[0] || null, prop, typeId,
    floors, topFloor, topUnits, areaM2, terraceM2, tenants, tenantCost, holidayTop,
    workNative, workPlayer, permitFeePlayer, permitMonths, workMonths,
    totalMonths: permitMonths + workMonths, totalPlayer,
    valueBefore, valueAfter, rentBeforeLocal, rentAfterLocal };
}

export function convertTopFloorToPenthouse(S, propId, { settleTenants = false } = {}) {
  const q = penthouseConversionQuote(S, propId);
  if (!q.prop) return { ok: false, msg: q.msg, quote: q };
  if (q.blockers.length) return { ok: false, msg: q.blockers[0], quote: q };
  const prop = q.prop;
  if (q.tenants.length && !settleTenants) {
    const names = q.tenants.map(x => `${x.name} (${x.label}, ${x.monthsLeft} month${x.monthsLeft === 1 ? '' : 's'} left)`).join(', ');
    return { ok: false, quote: q, msg: `${q.tenants.length} tenant${q.tenants.length === 1 ? '' : 's'} still live${q.tenants.length === 1 ? 's' : ''} on the top floor: ${names}. Settling ${q.tenants.length === 1 ? 'them' : 'them all'} costs about ${aboutMoney(q.tenantCost, S.country)} (deposits back, plus up to six months of rent left). Nothing was started.` };
  }
  if (S.money.cash < q.totalPlayer) {
    return { ok: false, quote: q, msg: `Making the top floor of ${prop.name} into a penthouse costs about ${aboutMoney(q.totalPlayer, S.country)} in all (${formatMoney(q.workPlayer, S.country)} work, ${formatMoney(q.permitFeePlayer, S.country)} permit fee${q.tenantCost ? `, ${formatMoney(q.tenantCost, S.country)} to settle tenants` : ''}). You have ${formatMoney(Math.round(S.money.cash), S.country)}. Nothing was started.` };
  }
  /* Settle in the open: tenants first, then the permit fee and the work. */
  for (const x of q.tenants) {
    if (x.compensation > 0) walletMove(S, -x.compensation, `Tenant settlement: ${x.name} leaves ${x.label} for the penthouse work`, 'housing');
    const ended = endTenancy(S, x.unit, 'the top floor is being made into a penthouse');
    /* Damage found as they leave is settled now, out of the deposit, so
       no deposit decision is left hanging on a flat that is about to be
       joined into the penthouse. */
    let depositBack = ended?.remainderLocal || 0;
    if (x.unit.landlord?.depositSettlement?.status === 'pending') {
      const settled = settleDeposit(S, x.unit.id, 'keep');
      depositBack = settled?.remainderLocal ?? depositBack;
      const stale = `deposit_${x.unit.id}_`;
      if (Array.isArray(S.sceneQueue)) S.sceneQueue = S.sceneQueue.filter(sc => !String(sc?.key || '').startsWith(stale));
      if (String(S.activeScene?.key || '').startsWith(stale)) S.activeScene = null;
    }
    recordJournal(S, `${x.name} left ${x.label} so the top floor can become a penthouse: ${formatMoney(x.compensation, S.country)} settlement${depositBack ? ` and ${formatMoney(depositBack, S.country)} deposit back` : ''}${ended?.totalLocal ? `, ${formatMoney(Math.min(ended.totalLocal, x.depositHeld), S.country)} kept for damage` : ''}.`, 'housing');
    x.unit.rentedOut = false; x.unit.tenantMode = 'long_term';
  }
  for (const u of q.holidayTop) { u.rentedOut = false; u.tenantMode = 'long_term'; writeStoredRent(S, u); }
  walletMove(S, -q.permitFeePlayer, `Penthouse permit fee at ${prop.name}`, 'housing');
  walletMove(S, -q.workPlayer, `Penthouse work on the top floor of ${prop.name}`, 'housing');
  for (const u of q.topUnits) u.convertingToPenthouse = true;
  prop.penthouseConversion = { state: 'permit', monthsLeft: q.permitMonths,
    permitMonths: q.permitMonths, workMonths: q.workMonths,
    topUnitIds: q.topUnits.map(u => u.id), topFloor: q.topFloor,
    areaM2: q.areaM2, terraceM2: q.terraceM2,
    workPlayer: q.workPlayer, permitFeePlayer: q.permitFeePlayer,
    startedYear: S.year, startedMonth: S.month };
  syncBuildingTotals(S, prop);
  const joined = q.topUnits.length > 1
    ? `Its ${q.topUnits.length} flats (${q.topUnits.map(u => u.unitLabel).join(', ')}) join into one home`
    : `Its one top flat (${q.topUnits[0].unitLabel}) becomes the whole floor's one home`;
  const msg = `Making the top floor of ${prop.name} into a penthouse: permit about ${q.permitMonths} months, then work about ${q.workMonths} months, about ${aboutMoney(q.totalPlayer, S.country)} in all. ${joined} of ${q.areaM2} m² with a ${q.terraceM2} m² terrace. The top floor stands empty until it is done; the rest of the building stays as it is.`;
  recordJournal(S, `${msg} When it is finished the building should be worth about ${aboutMoney(q.valueAfter, S.country)}, up from about ${aboutMoney(q.valueBefore, S.country)}. The penthouse should rent for about ${aboutMoney(q.rentAfterLocal, S.country)} a month, against about ${aboutMoney(q.rentBeforeLocal, S.country)} for the top flats (estimate).`, 'housing');
  return { ok: true, msg, quote: q, prop };
}

function finishPenthouseConversion(S, prop) {
  const conv = prop.penthouseConversion;
  const topUnits = (prop.units || []).filter(u => conv.topUnitIds.includes(u.id));
  prop.penthouseConversion = null;
  if (!topUnits.length) {
    recordJournal(S, `The penthouse work at ${prop.name} stopped: the top-floor flats are no longer yours.`, 'housing');
    return null;
  }
  const base = topUnits[0];
  const areaM2 = topUnits.reduce((n, u) => n + (Number(u.areaM2) || 0), 0);
  const nativeBefore = topUnits.reduce((n, u) => n + (Number(u.nativeValue) || 0), 0);
  /* one bedroom and bathroom more than a top flat had, as a built
     penthouse has; the rest of the joined space is living room and terrace */
  const { bedrooms, bathrooms } = flatRoomCounts(areaM2);
  const penthouse = {
    ...base,
    kind: 'penthouse', isPenthouse: true, convertingToPenthouse: undefined,
    name: `Penthouse, ${prop.name}`, unitLabel: 'Penthouse',
    floor: conv.topFloor, unitNo: 1,
    position: 'whole_floor', positionLabel: 'whole floor', side: 'whole', corner: false,
    areaM2, indoorM2: areaM2, terraceM2: conv.terraceM2 || Math.round(areaM2 * 0.25),
    bedrooms, bathrooms, rooms: bedrooms + bathrooms + 2,
    nativeValue: Math.round(nativeBefore * (1 + PENTHOUSE_VALUE_UPLIFT)),
    improvementNative: topUnits.reduce((n, u) => n + (Number(u.improvementNative) || 0), 0),
    conditionPct: 98,
    specRentMult: (Number(base.specRentMult) || 1) * PENTHOUSE_RENT_MULT,
    canLive: true, status: 'vacant', rentedOut: false, tenantMode: 'long_term',
    ownerOccupied: false, landlord: null, nativeMonthlyRent: 0, salePending: null,
    convertedYear: S.year, convertedMonth: S.month,
    convertedFromLabels: topUnits.map(u => u.unitLabel)
  };
  delete penthouse.convertingToPenthouse;
  prop.units = [...prop.units.filter(u => !conv.topUnitIds.includes(u.id)), penthouse];
  if (prop.spec?.typeId) prop.spec = { ...prop.spec, penthouse: true };
  else prop.hasPenthouse = true;
  prop.terraceM2 = Math.max(Number(prop.terraceM2) || 0, penthouse.terraceM2);
  normalizeLandlordState(S, penthouse);
  writeStoredRent(S, penthouse);
  syncBuildingTotals(S, prop);
  const rentLocal = effectiveMonthlyRentLocal(S, penthouse);
  recordJournal(S, `The penthouse at ${prop.name} is finished: the whole of floor ${penthouse.floor}, ${areaM2} m² with a ${penthouse.terraceM2} m² terrace, ${bedrooms} bedroom${bedrooms===1?'':'s'} and ${bathrooms} bathroom${bathrooms===1?'':'s'}. It is worth about ${aboutMoney(penthouse.valueInPlayerMoney, S.country)} and would rent for about ${aboutMoney(rentLocal, S.country)} a month. Rent it out, live in it, or sell it on its own - the rest of the building stays yours.`, 'milestone');
  return penthouse;
}

/* One month of every running conversion: permit first, then the work.
   Called from the monthly tick; a save made mid-work simply resumes. */
export function tickPenthouseConversions(S) {
  let finished = 0;
  for (const prop of [...(S?.housing?.properties || [])]) {
    const conv = prop?.penthouseConversion;
    if (!conv) continue;
    conv.monthsLeft = Math.max(0, Math.round(Number(conv.monthsLeft) || 0) - 1);
    if (conv.monthsLeft > 0) continue;
    if (conv.state === 'permit') {
      conv.state = 'work'; conv.monthsLeft = Math.max(1, Math.round(Number(conv.workMonths) || 3));
      recordJournal(S, `Penthouse permit granted at ${prop.name}. The work starts now and takes about ${conv.monthsLeft} months; the top floor stands empty until it is done.`, 'housing');
    } else if (finishPenthouseConversion(S, prop)) finished += 1;
  }
  return finished;
}
