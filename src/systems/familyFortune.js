/* ============================================================================
   World Life — Family fortune (v2.21)
   A rich family is a fortune, not a salary multiplier. Three tracked
   quantities per family (net worth, liquid fund, yearly inflow), a children's
   trust, and real cash that leaves the fund: allowance, asks, trust releases.
   Everything is derived from the live state and era-scaled through the same
   CPI / FX helpers the rest of the economy uses. The numbers are dial
   defaults (see DIALS), not constants of the game.
   Tiers: upper_middle, wealthy, very_wealthy. Every other tier is untouched.
   ========================================================================== */
import { recordJournal, recordJournalCapped, seedJournalCapFromJournal, walletMove, recordLedgerEntry, queueScene, wealthClassOf, ensureWealthClass, nextId, MONTH_NAMES } from '../core/schema.js';
import { parentsWording } from '../core/stateTruth.js';
import { pruneMemories } from './npcMemory.js';
import { eraLocalCost, eraLocalHouseCost, eraLocalRentCost, eraUsdCost, inflationRate, eraDepositRates, convertCurrency } from '../data/economy.js';
import { NEIGHBORHOODS_BY_COUNTRY } from '../data/megaRealEstate.js';
import { estateChargePlan } from './companyEstate.js';
import { estateSettlement } from './estateShares.js';
import { formatMoney, getCountry, aboutMoney } from '../data/countries.js';
import { CARS_MEGA_CATALOG, CAR_COLORS, carSoldInCountry, carOnShowroomFloor } from '../data/megaCarsAndShop.js';
import { propertyMarketYear } from './propertyMarketRisk.js';
import { getHousingFor, getCarsForYear } from '../data/institutions.js';
import { shapeForKind } from '../data/propertyShape.js';
import { finalizePropertyPurchase } from './economyEngine.js';
import { showroomCarQuote } from './completeLifeSystems.js';
import { hireIntoJob, usdMonthlyPayToLocal, internMonthlyPayToLocal } from './careerEducationEngine.js';
import { syncSiblingCompanies } from './siblingCompanies.js';
import { accrueParentalSavings } from './educationFunding.js';

export const FORTUNE_TIERS = ['upper_middle', 'wealthy', 'very_wealthy'];

/* The fortune's yearly lines (a record year, a tight year, a dividend, service shares) are the same
   sentence with new figures for as long as the company stands. Each kind is said three times for one
   company and then stops; the money, the state and the ledger rows behind it keep happening every year,
   and the family card carries the current year. Old saves seed the counter from the lines already said. */
function fortuneYearLine(S, kind, companyName, text, match, category = 'money') {
  const key = `fortune_${kind}:${companyName}`;
  seedJournalCapFromJournal(S, key, match);
  recordJournalCapped(S, key, [text], category, 3);
}

/* Anchors are 2026 USD, scaled to the player's country and year. */
const ANCHORS = {
  upper_middle: { netWorth: 400e3, fund: 150e3, inflow: 180e3 },
  wealthy:      { netWorth: 12e6,  fund: 1.5e6,  inflow: 900e3 },
  very_wealthy: { netWorth: 1.2e9, fund: 40e6,   inflow: 30e6 }
};
const DIALS = {
  fundRetention: 0.6,
  annualGiftShareCap: 0.25,       /* gifts + granted asks per year, share of that year's inflow */
  allowancePctOfMonthlyInflow: { upper_middle: 0.045, wealthy: 0.075, very_wealthy: 0.0075 },
  askCeiling: {                   /* per ask */
    upper_middle: { of: 'monthlyInflow', pct: 0.015 },
    wealthy:      { of: 'fund', pct: 0.00375 },
    very_wealthy: { of: 'fund', pct: 0.02 }
  },
  askCooldownMonths: 1, /* one household decision a month, not a blanket three-month wait */
  /* Birthday car target price (2026 USD): upper_middle is a modest first car, wealthy a German-class car, very_wealthy a dream-garage car. */
  carTargetUsd: { upper_middle: 9000, wealthy: 65000, very_wealthy: 250000 },
  carGiftAge: 18,
  fundMaxShareOfNetWorth: 0.35, /* cash the family holds is part of its net worth; anything above this share is reinvested (already inside net worth) */
  /* Company link (wealthy, very_wealthy): the family company is worth this share of net worth; the player gets service shares from the children's pool. */
  companyShareOfNetWorth: { wealthy: 0.55, very_wealthy: 0.7 },
  sharesPerChildCapPct: 10, sharesGrantAge: 21, sharesPctRange: [0.5, 1.0], dividendYield: 0.03, dividendCapPctOfInflow: 0.10,
  /* First home (wealthy, very_wealthy): an estate asset, so it leaves net worth, not the cash fund. At most this share of net worth, aimed at this share of that ceiling. */
  homeGiftAge: 22, homeCapPctOfNetWorth: 0.08, homeAimShare: { wealthy: 0.6, very_wealthy: 1.0 },
  trustYearlyPct: 0.0025,         /* of net worth, each childhood year */
  trustPerChildCapPct: 0.05,
  /* One child's trust, as a share of what his parents actually hold. Keeps the parents' holdings above the child's. */
  trustShareOfParentsHold: 0.2,
  trustAllChildrenCapPct: 0.15,
  trustRelease: [[18, 0.25], [21, 0.25], [25, 0.5]]
};

/* Variety only: among the few dearest cars this person can already afford, a per-person seeded pick. Budget, room and upgrade rules are applied before this and unchanged. */
function pickCar(S, cars, p, wider) {
  let k = 0; for (const ch of String(p?.id || '')) k = (Math.imul(k, 31) + ch.charCodeAt(0)) | 0;
  const first = Math.floor(hash01(S, k ^ 0x51ed) * Math.min(3, cars.length));
  /* A mother and father do not both buy the very same model: if the other parent already holds it, take the next one down the list. */
  const others = (S.people ? Object.values(S.people) : []).filter(x => x && x !== p && (x.role === 'mother' || x.role === 'father') && x.assets && x.assets.car).map(x => x.assets.car.id);
  /* Walk the whole affordable list, not only the first three: with a short list the three-name window could contain
     nothing but the car the other parent already drives, and both were handed the same model. */
  for (let i = 0; i < cars.length; i++) { const c = cars[(first + i) % cars.length]; if (!others.includes(c.c.id)) return c; }
  /* Every car inside this parent's own price band is the one the other parent already drives. Rather than hand him a
     matching model, take the dearest car he can still afford that nobody else in the house drives; if even that is
     impossible he keeps what he has. */
  if (Array.isArray(wider) && wider.length) {
    const free = wider.filter(x => !others.includes(x.c.id)).sort((a, b) => b.price - a.price);
    if (free.length) return free[0];
  }
  return null;
}
/* Slice E bounded support (modelled caps, in months of standard rent so they
   scale with country and era): ultra-rich help arrives as a capped trust, a
   home, a car and family-business shares - not an unbounded cash allowance
   or ask. Old saves keep what was already funded or paid (grandfathered);
   the caps bind new funding, allowance and asks. */
export function allowanceCapMonthly(S, tier) {
  const rent = standardRentLocal(S);
  return Math.round(rent * ({ upper_middle: 1.5, wealthy: 4, very_wealthy: 8 }[tier] ?? 1.5));
}
export function trustCapLocal(S, tier) {
  const rent = standardRentLocal(S);
  return Math.round(rent * ({ upper_middle: 120, wealthy: 300, very_wealthy: 2400 }[tier] ?? 120));
}
export function askCapLocal(S, tier) {
  const rent = standardRentLocal(S);
  return Math.round(rent * ({ upper_middle: 6, wealthy: 12, very_wealthy: 60 }[tier] ?? 6));
}
function hash01(S, salt) {
  let h = (Math.trunc(Number(S.seed) || 17) ^ Math.imul(salt | 0, 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* A 2026-USD anchor in this country's money, priced for `year`.
   Scaled by the country's cost level vs the US — the same basket share
   the game prices events with (economy.js eraUsdCost), so a fortune
   buys the same LOCAL lifestyle everywhere. Raw FX made a US-anchored
   "upper middle" fortune absurdly rich in low-cost countries: an
   Egyptian upper-middle family drew ~837k EGP/month (~$15k, top
   0.01%) and a child's allowance (~38k EGP) beat a senior engineer's
   salary. With the basket share they draw ~84k EGP/month and the
   allowance ~3.8k — upper-middle for Egypt. The US is unchanged.
   GAME DESIGN (mine, unsourced): wealth follows the same
   local-purchasing rule as prices. Cars are exempt by construction —
   they are picked from the catalog in USD (carTargetUsd) and priced
   by the showroom quote, never converted here. */
export function fortuneLocal(S, usd2026, year = S.year) {
  return eraUsdCost(usd2026, fortuneCountryOf(S, S.familyFortune), year);
}

/* Full review A: the family fortune is money in one country - the
   family's country, stamped on the record at creation (f.currency).
   Every amount on the fortune record (fund, company, inflow, trust,
   year gifts) is in that money. Readers convert at read time and
   payouts convert once into the player's money: a trust stage of
   88,462 EGP pays its GBP figure to a player in the UK, never
   88,462 GBP. A legacy record with no stamp is grandfathered as
   family-home money (the parents' residence, else the home country),
   never as wherever the player happens to be living now. */
export function fortuneCountryOf(S, f) {
  if (f?.currency) return f.currency;
  const dad = S?.relations?.fatherId ? S.people?.[S.relations.fatherId] : null;
  const mom = S?.relations?.motherId ? S.people?.[S.relations.motherId] : null;
  return dad?.residenceCountry || mom?.residenceCountry || S?.homeCountry || S?.country;
}
export function fortuneInPlayerMoney(S, amount, f = S?.familyFortune) {
  return Math.round(convertCurrency(Number(amount) || 0, fortuneCountryOf(S, f), S.country, S.year));
}
export function playerMoneyInFortune(S, amount, f = S?.familyFortune) {
  return Math.round(convertCurrency(Number(amount) || 0, S.country, fortuneCountryOf(S, f), S.year));
}
/* Pay a fortune amount into the player's wallet, converted once.
   Returns the player-money figure that landed. */
function payFromFortune(S, f, amountFortune, label, category = 'family') {
  const paid = fortuneInPlayerMoney(S, amountFortune, f);
  if (paid !== 0) walletMove(S, paid, label, category);
  return paid;
}

export function hasFortune(S) { return !!S && FORTUNE_TIERS.includes(S.familyTier); }

const SECTORS = ['trading and logistics', 'manufacturing', 'real estate and construction', 'retail and distribution', 'food and agriculture', 'shipping', 'financial services'];

function aliveSiblings(S) { return (S.relations?.siblingIds || []).filter(id => S.people?.[id]?.alive); }
function siblingCount(S) { return aliveSiblings(S).length; }

/* Estate model. netWorthLocal = company (whole, at 100%) + cash fund + other assets. Owners of the company are tracked separately and always sum to 100%. */
function sync(f) { f.netWorthLocal = Math.max(0, Math.round((f.companyLocal || 0) + (f.fundLocal || 0) + (f.otherLocal || 0))); return f; }
/* Cash leaves the estate (a gift, a fee, a dividend, an inheritance paid out). */
function spend(f, amount) { f.fundLocal = Math.max(0, f.fundLocal - amount); sync(f); }
/* Value earmarked or handed over comes from other assets first, then cash. */
function takeFromEstate(f, amount, S) {
  /* Money leaves the unallocated part of otherLocal first (otherLocal less the parents' recorded home and cars), then the liquid fund; only if both are empty are the parents' assets sold, scaled down together. */
  const held = S ? estateAssetSum(S, fortuneCountryOf(S, f)) : 0, free = Math.max(0, f.otherLocal - held);
  const o = Math.min(free, amount); f.otherLocal -= o; let rest = amount - o;
  if (rest > 0) { const fu = Math.min(f.fundLocal, rest); f.fundLocal -= fu; rest -= fu; }
  if (rest > 0) f.otherLocal = Math.max(0, f.otherLocal - rest);
  sync(f); if (S) protectParentAssets(S); return amount;
}
/* The recorded home and cars of the parents are a subset of otherLocal. If the estate shrinks below them (gifts, trust, a sale), the shortfall is met by REAL sales, in this order (simplified, not instructed):
   a car is sold first (the smallest one that covers the shortfall, else the dearest, repeating); if that is still not enough the family home is downsized to the dearest smaller home they can keep, or sold outright if none fits (they rent).
   The sale price is the recorded value, so what is not needed to cover the shortfall stays in the estate as unallocated money: nothing is erased or created. Each sale is journalled. */
export function protectParentAssets(S) {
  const f = S.familyFortune; if (!f) return 0; const R = fortuneCountryOf(S, f); let sum = estateAssetSum(S, R); if (sum <= f.otherLocal || sum <= 0) return 0;
  let n = 0, d = Math.ceil(sum - Math.max(0, f.otherLocal));
  const ownerCars = () => parentIds(S).map(id => S.people?.[id]).filter(p => p?.assets?.car?.estate).map(p => ({ p, v: assetIn(p.assets.car, R, S.year) }));
  while (d > 0) {
    const cars = ownerCars().sort((x, y) => x.v - y.v); if (!cars.length) break;
    const c = cars.find(x => x.v >= d) || cars[cars.length - 1];
    const nm = c.p.assets.car.name || 'car'; delete c.p.assets.car; d -= c.v; n++;
    recordJournal(S, `Your ${roleWord(c.p)} sold the ${nm} to cover the family's costs.`, 'family');
  }
  if (d > 0) {
    const holder = parentIds(S).map(id => S.people?.[id]).find(p => p?.assets?.home?.estate);
    if (holder) {
      const v = assetIn(holder.assets.home, R, S.year), budget = v - d;
      const opt = getHousingFor(R, S.year).map(h => ({ h, price: Math.round(eraLocalHouseCost(h.price2026, R, S.year)) })).filter(x => x.price > 0 && x.price <= budget && x.price < v).sort((x, y) => y.price - x.price)[0];
      if (opt) { holder.assets.home = { id: opt.h.id, kind: opt.h.kind, tier: opt.h.tier, price: opt.price, country: R, year: S.year, estate: true }; recordJournal(S, `${parentsWording(S).replace(/^your/,'Your').replace(/^the family$/,'The family')} sold the family home and moved to a smaller one, to cover the family's costs.`, 'family'); }
      else { delete holder.assets.home; recordJournal(S, `${parentsWording(S).replace(/^your/,'Your').replace(/^the family$/,'The family')} sold the family home to cover the family's costs and now rent.`, 'family');
        if (S.housing?.mode === 'parents') { S.housing.mode = 'rent'; S.housing.currentHomeId = null; S.housing.currentHomeName = 'Rented home'; S.housing.monthlyRent = Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year)); recordJournal(S, 'You were living in that home. You rent from now, at ' + formatMoney(S.housing.monthlyRent, S.country) + ' a month.', 'family'); } }
      n++;
    }
  }
  return n;
}
function ownSum(f) { return Math.round(((f.own.outside || 0) + (f.own.parents || 0) + (f.own.pool || 0) + (f.own.player || 0) + (f.own.heirs || 0) + Object.values(f.own.siblings || {}).reduce((a, b) => a + b, 0)) * 1e6) / 1e6; }
/* A fortune heir who is not a sibling (a grandfather under fara'id, a
   named heir under a will) holds their company stake by name in
   own.heirStakes; own.heirs stays the aggregate ownSum counts, kept
   equal to the map. An older save settled into the aggregate alone:
   the holders are rebuilt once from the succession record it kept,
   scaled to the aggregate still held, so their stake is theirs again
   for dividends, a sale, or their own death. */
function heirStakesOf(S, f) {
  if (!f?.own) return {};
  f.own.heirStakes ??= {};
  if (!Object.keys(f.own.heirStakes).length && (f.own.heirs || 0) > 0 && f.lastSuccession?.heirShares?.length) {
    const sibs = S.relations?.siblingIds || [];
    const rows = f.lastSuccession.heirShares.filter(x => x.id !== 'player' && !sibs.includes(x.id) && (x.stakePct || 0) > 0);
    const total = rows.reduce((a, x) => a + x.stakePct, 0);
    if (total > 0) {
      let left = f.own.heirs;
      rows.forEach((x, i) => {
        const pct = i === rows.length - 1 ? Math.round(left * 1e6) / 1e6 : Math.round(f.own.heirs * x.stakePct / total * 1e6) / 1e6;
        f.own.heirStakes[x.id] = pct; left -= pct;
      });
    }
  }
  return f.own.heirStakes;
}
function syncHeirAggregate(f) { f.own.heirs = Math.round(Object.values(f.own.heirStakes || {}).reduce((a, b) => a + b, 0) * 1e6) / 1e6; }

/* v495 PARENTS HOLD MORE THAN THE CHILD. A child's trust is carved out of the same estate, but the estate's headline
   net worth is a dynasty anchor while the parents' recorded savings come from their own income, career and age. Taken
   at face value the two disagree and a 20 year old with no job ends up holding more than his father. One child's trust
   is therefore never more than a fifth of what his parents actually hold, so the ordering can never invert. */
export function parentsHoldLocal(S) {
  const ids = [S.relations?.fatherId, S.relations?.motherId].filter(Boolean);
  /* What the parents hold of the family fund, in the player's money. The
     hold is display only; their personal savings are a separate pool. */
  if (ids.some(id => S.people?.[id]?.fortuneHoldLocal != null)) {
    return Math.round(ids.reduce((t, id) => {
      const par = S.people?.[id];
      if (!par?.alive) return t;
      return t + convertCurrency(Math.max(0, Number(par.fortuneHoldLocal) || 0), par.residenceCountry || S.country, S.country, S.year);
    }, 0));
  }
  /* Fallback: parents' savings are in each parent's residence money,
     converted at read, never summed raw as the player's money. */
  return Math.round(ids.reduce((t, id) => {
    const par = S.people?.[id];
    if (!par?.alive) return t;
    return t + convertCurrency(Math.max(0, Number(par.career?.savingsLocal ?? par.savingsLocal) || 0), par.residenceCountry || S.country, S.country, S.year);
  }, 0));
}

/* The parents' recorded holdings are the family's liquid fund, split between them. A dynasty estate of twelve million
   with both parents shown holding nothing is the same inconsistency seen from the other side: the home, the cars and
   the fund are theirs, so what they hold comes from that fund and not from a birth-year salary formula alone. */
export function syncParentHoldings(S, f) {
  if (!S?.people || !f) return 0;
  const fund = Math.max(0, Math.round(Number(f.fundLocal) || 0));
  const dad = S.people[S.relations?.fatherId], mom = S.people[S.relations?.motherId];
  const dadAlive = !!(dad && dad.alive), momAlive = !!(mom && mom.alive);
  if (!dadAlive && !momAlive) return 0;
  const dadShare = dadAlive && momAlive ? 0.6 : dadAlive ? 1 : 0;
  /* ORDERING (game design, disclosed): the parents' recorded hold is never
     less than three times what the player holds. That floor is a display
     hold only: it is tagged fortuneHoldLocal and taken out again before
     probate, so it invents no estate money. */
  const floor = Math.round((Math.max(0, Number(S.money?.cash) || 0) + Math.max(0, Number(S.money?.savings) || 0)) * 3);
  const held = Math.max(fund, floor);
  /* The hold sits inside the recorded savings so the People card shows one
     figure, but it is tagged, in the parent's own residence money, and
     their personal savings underneath it are preserved: a survivor taking
     the whole hold no longer wipes money that was really theirs. An old
     save with no tag had its savings overwritten by the old hold, so the
     first sync treats the old share as the tag and personal as the rest. */
  const setHold = (par, share) => {
    const residence = par.residenceCountry || S.country;
    const hold = Math.round(convertCurrency(held * share, fortuneCountryOf(S, f), residence, S.year));
    par.career = par.career || {};
    const recorded = Math.max(0, Number(par.career.savingsLocal) || 0);
    const oldHold = par.fortuneHoldLocal != null
      ? Math.max(0, Number(par.fortuneHoldLocal) || 0)
      : Math.min(recorded, hold);
    const personal = Math.max(0, recorded - oldHold);
    par.fortuneHoldLocal = hold;
    par.fortuneHoldCountry = residence;
    par.savingsLocal = personal + hold;
    par.career.savingsLocal = personal + hold;
  };
  if (dadAlive) setHold(dad, dadShare);
  if (momAlive) setHold(mom, 1 - dadShare);
  return parentsHoldLocal(S);
}

function perChildTrustCapPct(S) {
  const children = 1 + siblingCount(S);
  return Math.min(DIALS.trustPerChildCapPct, DIALS.trustAllChildrenCapPct / children);
}

/* The player's one-time first-home grant is scaled by the number of living children: min(8%, 15% / children) of net worth. This borrows the trust cap's 15% figure as provisional balance tuning (not a rule the user gave). It is NOT a lifetime all-children ledger: siblings receive no estate homes, and nothing tracks gifts across deaths or net-worth changes. */
export function perChildHomeCapPct(S) {
  const children = 1 + siblingCount(S);
  return Math.min(DIALS.homeCapPctOfNetWorth, DIALS.trustAllChildrenCapPct / children);
}

/* A fortune saved before the estate split gets its parts derived once from the total, with owners summing to 100%. */
function upgradeEstate(S, f) {
  if (f.companyLocal != null && f.own) return f;
  const c = DIALS.companyShareOfNetWorth[f.tier] || 0;
  const nw = f.netWorthLocal || 0;
  f.companyLocal = Math.round(nw * c); f.otherLocal = Math.max(0, nw - f.companyLocal - (f.fundLocal || 0));
  const sibs = aliveSiblings(S).length, p = f.shares?.pct || 0;
  const own = { parents: 0, pool: 0, player: p, siblings: {}, heirs: 0 };
  if (f.company) { for (const id of aliveSiblings(S)) if (p) own.siblings[id] = p; own.pool = f.shares ? Math.max(0, 20 - p * (1 + sibs)) : 20; }
  const rest = Math.max(0, 100 - own.pool - p - Object.values(own.siblings).reduce((a, b) => a + b, 0));
  if (f.inherited) own.heirs = rest; else own.parents = rest;
  if (!f.company) { own.parents = f.inherited ? 0 : 100; own.heirs = f.inherited ? 100 : 0; own.pool = 0; own.player = 0; own.siblings = {}; }
  f.own = own; sync(f);
  return f;
}

/* Create the fortune the first time it is needed (new life or an existing save). */
export function ensureFamilyFortune(S) {
  if (!hasFortune(S)) return null;
  if (S.familyFortune && S.familyFortune.schemaVersion === 1) {
    const f = upgradeEstate(S, S.familyFortune);
    if (!f.currency) f.currency = fortuneCountryOf(S, f); /* grandfathered as family-home money, once */
    fortuneGrandfatherCheck(S);
    /* A rich/ultra-rich life must actually have the trust fund: an older save
       whose trust was never funded gets it seeded once from the estate,
       unless trust money was already paid out. Adults only: a child's trust
       is funded year by year in the yearly tick, so seeding here would take
       the whole amount out of the estate on a mere look at the record. */
    if (['wealthy', 'very_wealthy'].includes(f.tier) && f.trust && !(f.trust.fundedLocal > 0) && !(f.trust.releasedTotal > 0)
      && !(f.grants || []).some(g => g.kind === 'trust') && !f.inherited && (S.player?.age ?? 0) >= 18) {
      syncParentHoldings(S, f);
      const full = Math.min(Math.round(f.netWorthLocal * perChildTrustCapPct(S) * 0.9), Math.round(playerMoneyInFortune(S, parentsHoldLocal(S), f) * DIALS.trustShareOfParentsHold), trustCapLocal(S, f.tier));
      if (full > 0) {
        f.trust.fundedLocal = full; f.trust.totalLocal = full;
        f.trust.payouts = Array.isArray(f.trust.payouts) ? f.trust.payouts : [];
        f.trust.conditions = f.trust.conditions || 'Pays 25% at 18, 25% at 21, the rest at 25.';
        takeFromEstate(f, full, S);
        const age = S.player?.age ?? 0;
        for (const [releaseAge, share] of DIALS.trustRelease) if (age >= releaseAge && !f.trust.released['at' + releaseAge]) releaseTrust(S, f, 'at' + releaseAge, share);
      }
    }
    return f;
  }
  const tier = S.familyTier, a = ANCHORS[tier], year = S.year;
  const jitter = 0.8 + hash01(S, 11) * 0.45;
  const dad = S.relations?.fatherId ? S.people?.[S.relations.fatherId] : null;
  const surname = (dad?.fullName || S.player?.fullName || 'Family').split(' ').slice(-1)[0];
  const sector = SECTORS[Math.floor(hash01(S, 5) * SECTORS.length)];
  const foreign = ['usa', 'gbr', 'deu', 'uae', 'sau', 'can', 'egy', 'tur'].filter(c => c !== S.country);
  const siteCount = tier === 'very_wealthy' ? 2 + Math.floor(hash01(S, 7) * 4) : tier === 'wealthy' ? 1 : 0;
  const sites = [{ country: S.country, shareOfProfit: 1 }];
  for (let i = 1; i < siteCount; i++) sites.push({ country: foreign[Math.floor(hash01(S, 20 + i) * foreign.length)], shareOfProfit: 0 });
  const w = 1 / sites.length; sites.forEach(s => { s.shareOfProfit = Math.round(w * 100) / 100; });
  const f = S.familyFortune = {
    schemaVersion: 1,
    currency: fortuneCountryOf(S, null),
    tier,
    netWorthLocal: 0,
    fundLocal: Math.round(fortuneLocal(S, a.fund * jitter, year)),
    yearlyInflowLocal: Math.round(fortuneLocal(S, a.inflow * jitter, year)),
    baseInflowLocal: Math.round(fortuneLocal(S, a.inflow * jitter, year)),
    company: tier === 'upper_middle' ? null : { name: `${surname} ${tier === 'very_wealthy' ? 'Group' : 'Trading'}`, sector, sites, holdingGroup: tier === 'very_wealthy' },
    trust: { fundedLocal: 0, totalLocal: null, releasedTotal: 0, released: { at18: false, at21: false, at25: false }, payouts: [], conditions: 'Pays 25% at 18, 25% at 21, the rest at 25.' },
    childrenPoolPct: 20,
    own: { parents: tier === 'upper_middle' ? 100 : 80, pool: tier === 'upper_middle' ? 0 : 20, player: 0, siblings: {}, heirs: 0 },
    grants: [],
    yearGifts: 0,
    lastAskIndex: null,
    lastTickYear: year,
    lastYearSwing: 0,
    carGifted: false,
    homeGifted: false,
    shares: null,
    dividendsPaid: 0,
    inherited: false
  };
  { const nw = Math.round(fortuneLocal(S, a.netWorth * jitter, year)); const c = DIALS.companyShareOfNetWorth[tier] || 0; f.companyLocal = Math.round(nw * c); f.otherLocal = Math.max(0, nw - f.companyLocal - f.fundLocal); sync(f); }
  syncParentHoldings(S, f);
  /* An existing life gets the one computed at-18 release, not backfilled years. */
  const age = S.player?.age ?? 0;
  if (age >= 18) {
    /* Pro-rated: the trust the family would have funded by 18, carved out of the estate once. Only the stages the player has already reached are paid. */
    const full = Math.min(Math.round(f.netWorthLocal * perChildTrustCapPct(S) * 0.9), Math.round(playerMoneyInFortune(S, parentsHoldLocal(S), f) * DIALS.trustShareOfParentsHold), trustCapLocal(S, f.tier));
    f.trust.fundedLocal = full;
    takeFromEstate(f, full, S);
    f.carGifted = true; f.homeGifted = true; f.inherited = (S.relations?.motherId ? !S.people?.[S.relations.motherId]?.alive : true) && (S.relations?.fatherId ? !S.people?.[S.relations.fatherId]?.alive : true); /* no retroactive gifts for an existing save */
    recordJournal(S, 'Your family fortune is now on your record. Gifts are not backdated: no car, trust stage or allowance is added for years already lived, only the trust stages you have already reached are paid once.', 'money');
    for (const [releaseAge, share] of DIALS.trustRelease) {
      if (age >= releaseAge) releaseTrust(S, f, 'at' + releaseAge, share);
    }
  }
  return f;
}

/* Grants record what the player received, in the player's money at the
   time, with its country - the ledger never relabels a past grant. */
function addGrant(f, S, kind, amountPlayer, note) {
  f.grants.push({ year: S.year, kind, amountLocal: Math.round(amountPlayer), country: S.country, note });
  if (f.grants.length > 120) f.grants.splice(0, f.grants.length - 120);
}

function releaseTrust(S, f, key, share) {
  if (f.trust.released[key]) return 0;
  f.trust.released[key] = true;
  if (f.trust.totalLocal == null) f.trust.totalLocal = f.trust.fundedLocal; /* shares apply to the amount funded by 18, not to what is left */
  /* Money set aside in the trust is the child's. It was taken out of the
     estate when it was set aside, so a later fall in the family fund does
     not shrink it or strand it: each stage pays its share, and the last
     stage pays everything left. The parents-hold-more cap sizes the trust
     when it is seeded, it does not claw back a payout. */
  const amount = key === 'at25'
    ? Math.max(0, Math.round(f.trust.fundedLocal || 0))
    : Math.min(Math.round(f.trust.totalLocal * share), Math.max(0, Math.round(f.trust.fundedLocal || 0)));
  if (amount <= 0) return 0;
  f.trust.fundedLocal = Math.max(0, f.trust.fundedLocal - amount);
  f.trust.releasedTotal = (f.trust.releasedTotal || 0) + amount;
  f.trust.payouts = Array.isArray(f.trust.payouts) ? f.trust.payouts : [];
  const paid = payFromFortune(S, f, amount, 'Family trust release');
  f.trust.payouts.push({ age: Number(key.replace('at', '')) || null, amountLocal: paid, country: S.country, year: S.year, month: S.month });
  f.trust.conditions = f.trust.conditions || 'Pays 25% at 18, 25% at 21, the rest at 25.';
  addGrant(f, S, 'trust', paid, `${key.replace('at', 'At ')} release`);
  recordJournal(S, `A family trust set aside for you released ${formatMoney(paid, S.country)}. It was funded by the family over your childhood and is paid out in stages.`, 'money');
  return paid;
}

/* An older save can hold trust money whose stages were all marked paid
   while part of it was held back. That money is still the child's: pay
   what is left once, on a tick, and say so plainly. */
function releaseTrustRemainder(S, f) {
  const age = S.player?.age ?? 0;
  if (age < 25 || !f.trust?.released?.at18 || !f.trust?.released?.at21 || !f.trust?.released?.at25) return 0;
  const amount = Math.max(0, Math.round(f.trust.fundedLocal || 0));
  if (amount <= 0) return 0;
  f.trust.fundedLocal = 0;
  f.trust.releasedTotal = (f.trust.releasedTotal || 0) + amount;
  f.trust.payouts = Array.isArray(f.trust.payouts) ? f.trust.payouts : [];
  const paid = payFromFortune(S, f, amount, 'Family trust release');
  f.trust.payouts.push({ age: 25, amountLocal: paid, country: S.country, year: S.year, month: S.month });
  addGrant(f, S, 'trust', paid, 'At 25 release, the rest of the trust');
  recordJournal(S, `The rest of your family trust, ${formatMoney(paid, S.country)}, was paid to you. It was set aside for you, so it is yours in full.`, 'money');
  return paid;
}

export function monthlyInflow(f) { return f.yearlyInflowLocal / 12; }

/* Gift totals are per calendar year, rolled by the year on the clock, so a charge made before the January tick lands in the right year. */
function giftRoom(f, S) {
  if (S && f.giftYear !== S.year) { f.yearGifts = 0; f.yearEducation = 0; f.yearUpkeep = 0; f.yearDividend = 0; f.giftYear = S.year; }
  return Math.max(0, f.yearlyInflowLocal * DIALS.annualGiftShareCap - f.yearGifts);
}

/* --- yearly tick (January) ---------------------------------------------- */
export function tickFamilyFortuneYearly(S) {
  const f = ensureFamilyFortune(S);
  if (!f) { accrueParentalSavings(S); revalueParentAssets(S); return; }
  if (f.lastTickYear === S.year) return;
  const fc = fortuneCountryOf(S, f);
  const infl = inflationRate(fc, S.year) / 100;
  const mkt = propertyMarketYear(S, fc).realChange;          /* the same country-year housing shock the player's own property feels */
  const swingNW = (hash01(S, S.year * 3 + 1) - 0.45) * 0.07 + mkt * 0.6;
  /* Each part of the estate moves on its own: the company with the market and its own year, other assets with property, cash with deposit rates plus what the year's profit leaves behind. */
  const swing = (hash01(S, S.year * 3 + 2) - 0.42) * 0.5 + mkt * 1.5; /* company year: own result plus the shared economy */
  f.companyLocal = Math.max(0, Math.round((f.companyLocal || 0) * (1 + infl + swingNW)));
  f.otherLocal = Math.max(0, Math.round((f.otherLocal || 0) * (1 + infl + mkt)));
  revalueParentAssets(S);
  f.baseInflowLocal = Math.round(f.baseInflowLocal * (1 + infl));
  f.yearlyInflowLocal = f.company?.sold ? 0 : Math.max(Math.round(f.baseInflowLocal * 0.3), Math.round(f.baseInflowLocal * (1 + swing)));
  const dep = eraDepositRates(fc, S.year).savings || 0;
  if (!f.inherited) f.fundLocal = Math.max(0, Math.round(f.fundLocal * (1 + dep) + f.yearlyInflowLocal * DIALS.fundRetention));
  /* Two-lives Slice C (2026-12-18): a family also spends. Homes, staff,
     tax, school fees and living costs ate none of the inflow before, so
     60% of profit compounded untouched for decades and estates reached
     hundreds of millions by retirement. Modelled upkeep: 45% of the
     year's inflow plus 0.5% of the estate, paid from the fund. */
  if (!f.inherited) {
    const estateNow = (f.companyLocal || 0) + (f.otherLocal || 0) + (f.fundLocal || 0);
    const upkeep = Math.min(f.fundLocal, Math.round(f.yearlyInflowLocal * 0.45 + estateNow * 0.005));
    f.fundLocal -= upkeep;
    f.lastFamilyUpkeep = upkeep;
  }
  /* Cash above the share the family keeps liquid is reinvested: it moves into other assets, so net worth does not change. */
  sync(f);
  { const keep = Math.round(f.netWorthLocal * DIALS.fundMaxShareOfNetWorth); if (f.fundLocal > keep) { f.otherLocal += f.fundLocal - keep; f.fundLocal = keep; } }
  sync(f);
  f.lastYearSwing = swing;
  if (f.giftYear !== S.year) { f.yearGifts = 0; f.yearEducation = 0; f.yearUpkeep = 0; f.yearDividend = 0; f.giftYear = S.year; } /* already rolled by an earlier charge this year */
  f.lastTickYear = S.year;
  const age = S.player?.age ?? 0;
  /* Trust funding each childhood year, within the per-child cap. */
  if (age < 18) {
    const cap = Math.min(f.netWorthLocal * perChildTrustCapPct(S), trustCapLocal(S, f.tier));
    const before = f.trust.fundedLocal;
    f.trust.fundedLocal = Math.round(Math.min(cap, before + f.netWorthLocal * DIALS.trustYearlyPct));
    takeFromEstate(f, f.trust.fundedLocal - before, S); /* trust money is earmarked outside the estate when it is set aside */
  }
  /* Record year / tight year: a real state that changes what the family gives, with the reason shown in the ledger. */
  f.yearState = null;
  if (f.company && !f.inherited && age >= 0) {
    if (swing > 0.2) {
      const roll = hash01(S, S.year * 5 + 9);
      const kind = roll < 0.4 ? 'allowance' : roll < 0.75 ? 'gift' : 'property';
      f.yearState = { year: S.year, kind: 'record', outcome: kind };
      fortuneYearLine(S, 'record_year', f.company.name, `${f.company.name} had a record year. The fund is fuller.`, `${f.company.name} had a record year.`);
      if (kind === 'gift' && age >= 18) {
        const amt = Math.min(Math.round(f.fundLocal * 0.004), Math.round(giftRoom(f, S)));
        if (amt > 0) { spend(f, amt); f.yearGifts += amt; const paid = payFromFortune(S, f, amt, 'Record-year gift from your family'); addGrant(f, S, 'gift', paid, `${f.company.name} record year`); fortuneYearLine(S, 'record_gift', f.company.name, `Because of the record year your family sent you a one-time gift of ${formatMoney(paid, S.country)}.`, 'Because of the record year your family sent you a one-time gift of '); }
        else f.yearState.outcome = 'allowance';
      } else if (kind === 'gift') f.yearState.outcome = 'allowance';
      if (kind === 'property') {
        const buy = Math.round(f.fundLocal * 0.08); f.fundLocal -= buy; f.otherLocal += buy; sync(f);
        fortuneYearLine(S, 'record_property', f.company.name, `The family put ${formatMoney(fortuneInPlayerMoney(S, buy, f), S.country)} of the record-year profit into property. It stays in the family estate.`, t => t.startsWith('The family put ') && t.includes('of the record-year profit into property'));
      }
      /* v676 - THE ALLOWANCE ENDS AT 18 (familyAllowanceMonthly). A record year cannot raise something that is not being paid, so for an adult the
         outcome is the fuller fund the line above already says, and no journal line or ledger sentence claims a higher allowance. */
      if (f.yearState.outcome === 'allowance' && age >= 18) f.yearState.outcome = 'fund';
      if (f.yearState.outcome === 'allowance') fortuneYearLine(S, 'record_allowance', f.company.name, 'Because of the record year the family allowance is higher this year.', 'Because of the record year the family allowance is higher');
    } else if (swing < -0.15) {
      f.yearState = { year: S.year, kind: 'tight' };
      fortuneYearLine(S, 'tight_year', f.company.name, f.tier === 'very_wealthy'
        ? `${f.company.name} had a tight year. The family fortune is still far more than a fair ask, so your allowance and asks do not change.`
        : age >= 18 ? `${f.company.name} had a tight year. This year asks are capped at half the usual amount and planned gifts wait until it recovers.` : `${f.company.name} had a tight year. This year the allowance is cut, asks are capped at half the usual amount and planned gifts wait until it recovers.`, `${f.company.name} had a tight year.`);
    }
  }
  payDividends(S, swing);
  /* Trust releases at 18 / 21 / 25 */
  for (const [releaseAge, share] of DIALS.trustRelease) {
    const key = 'at' + releaseAge;
    if (age >= releaseAge && !f.trust.released[key]) releaseTrust(S, f, key, share);
  }
  releaseTrustRemainder(S, f);
  giftBirthdayCar(S);
  offerFirstHome(S);
  grantServiceShares(S);
  settleSuccession(S);
  syncParentHoldings(S, f);
}

/* The keys: a real owned car at the birthday, paid from the fund and counted in the annual gift share. */
function quietMonth(S) { return !S.activeScene && !(S.sceneQueue || []).length; }
export function giftBirthdayCar(S) {
  const f = ensureFamilyFortune(S);
  if (!f || f.carGifted || isTightYear(f, S) || !quietMonth(S)) return null; /* one decision at a time: wait for a quiet month */ /* planned gifts wait out a tight year */
  const age = S.player?.age ?? 0;
  if (age < DIALS.carGiftAge || age > 25) return null;
  const pool = CARS_MEGA_CATALOG.filter(c => carSoldInCountry(c, S.country) && S.year >= c.yearFrom && S.year <= c.yearTo && carOnShowroomFloor(c, S.year) && !(f.tier !== 'very_wealthy' && c.priceUsd2026 > 120000));
  if (!pool.length) return null;
  const target = DIALS.carTargetUsd[f.tier];
  const ranked = pool.map(c => ({ c, d: Math.abs(Math.log(c.priceUsd2026 / target)) + hash01(S, c.id.length * 31 + c.priceUsd2026 % 97) * 0.05 })).sort((a, b) => a.d - b.d);
  const room = giftRoom(f, S);
  let pick = null, q = null;
  for (const { c } of ranked.slice(0, 40)) {
    const qq = showroomCarQuote(S, c.id, 'base');
    if (qq.ok && playerMoneyInFortune(S, qq.fullPrice, f) <= room && playerMoneyInFortune(S, qq.fullPrice, f) <= f.fundLocal) { pick = c; q = qq; break; }
  }
  if (!pick) return null; /* postponed: not enough room this year, tried again the next tick */
  f.carGifted = true;
  const ci = Math.floor(hash01(S, 41) * CAR_COLORS.length);
  f.carOffer = { catalogId: pick.id, fullPrice: q.fullPrice, monthlyUpkeep: q.monthlyUpkeep, trimLabel: q.trim.label, colorIdx: ci, age };
  queueScene(S, buildKeysScene(S), true);
  return f.carOffer;
}

/* --- company shares, dividends, succession ------------------------------ */
/* The company has its own valuation (f.companyLocal). Owners hold percentages that always sum to 100. */
function companyValue(f) { return f.companyLocal || 0; }
export function ownershipView(S) {
  const f = ensureFamilyFortune(S);
  if (!f?.own) return null;
  return { own: f.own, sum: ownSum(f), company: companyValue(f), stakeValue: pct => Math.round(companyValue(f) * (pct || 0) / 100) };
}
/* Service shares, yearly. Each living child who is of age and working that year earns 0.5-1% of the company from the children's pool, at most 10% per child. A child's own age counts, so later-born siblings start later. If the pool cannot cover a year, the shortfall is paid as a cash bonus. The player works when they hold a job; a sibling works by a fixed per-sibling-year draw. STAND-IN: this is not yet tied to a job inside the family company itself. */
/* Summer stints are real time: in June, July and August the stint takes the free time, a small bounded happiness cost each month (-1, at most -3 a summer), the price of the early stake. */
export function stintSummerCost(S, f) {
  const w = f?.work, age = S.player?.age ?? 0;
  if (!w || !w.stint || age < 16 || age >= DIALS.sharesGrantAge || ![6, 7, 8].includes(S.month)) return 0;
  const key = S.year * 12 + S.month;
  if (w.costAbs === key) return 0;
  w.costAbs = key;
  if (S.player?.vitals) S.player.vitals.happiness = Math.max(0, Math.min(100, S.player.vitals.happiness - 1));
  if (S.month === 6) fortuneYearLine(S, 'summer', f.company.name, `Your summer at ${f.company.name} begins. It takes your free time until the end of August.`, `Your summer at ${f.company.name} begins.`, 'family');
  return 1;
}
export function checkWorkQuit(S, f) {
  const w = f?.work;
  if (!w || !w.fullSince) return;
  const atCompany = !!(S.career?.employed && S.career?.job?.employer === f.company?.name);
  if (atCompany) return;
  /* Accrued service is owed and vests once, now, for the months actually worked up to the month before leaving. No future grants. */
  const nowAbs = S.year * 12 + (S.month || 1);
  const from = Math.max(w.hiredAbs ?? nowAbs, (w.vestedThroughAbs ?? ((w.hiredAbs ?? nowAbs) - 1)) + 1);
  const months = Math.max(0, nowAbs - 1 - from + 1);
  let vested = 0, vestedWorth = 0;
  if (months > 0 && f.own && !f.inherited && (S.player?.age ?? 0) >= DIALS.sharesGrantAge) {
    const [lo, hi] = DIALS.sharesPctRange;
    const held = f.own.player;
    const want = Math.min(Math.max(0, DIALS.sharesPerChildCapPct - held), Math.round((lo + hash01(S, S.year * 19 + 3) * (hi - lo)) * (months / 12) * 100) / 100);
    const each = Math.min(want, Math.floor(f.own.pool * 100) / 100);
    if (each > 0) { const worth = Math.round(companyValue(f) * each / 100); f.own.pool = r6(f.own.pool - each); f.own.player = r6(f.own.player + each); addGrant(f, S, 'shares', fortuneInPlayerMoney(S, worth, f), `${each}% of ${f.company.name}, service up to leaving`); vested = each; vestedWorth = worth; f.shares = { pct: f.own.player, since: f.shares?.since || S.year }; }
    const short = Math.round((want - each) * 100) / 100;
    if (short > 0 && f.fundLocal > 0) { const bonus = Math.min(Math.round(short * companyValue(f) / 100), Math.round(f.fundLocal)); if (bonus > 0) { spend(f, bonus); const paid = payFromFortune(S, f, bonus, `Cash bonus from ${f.company.name}`); addGrant(f, S, 'bonus', paid, 'the share pool was used up'); } }
  }
  w.vestedThroughAbs = nowAbs - 1;
  w.fullSince = null; w.hiredAbs = null; w.quitYear = S.year; w.askedFull = Math.min(w.askedFull || 0, 1); w.lastAskYear = S.year;
  recordJournal(S, `You left ${f.company.name}.${vested > 0 ? ` The service you had completed was vested once: ${vested}% of the company, worth about ${aboutMoney(fortuneInPlayerMoney(S, vestedWorth, f), S.country)}.` : ''} Service shares stop from here, and the door stays open: your family may offer a place again.`, 'family');
}
const r6 = x => Math.round(x * 1e6) / 1e6;
export function grantServiceShares(S) {
  const f = ensureFamilyFortune(S);
  if (!f || !f.company || !f.own) return null;
  if (f.inherited) return null; /* the pool was shared out at succession: no grant path, so no work year is counted */
  if (f.shareYear === S.year) return null;
  f.shareYear = S.year;
  const [lo, hi] = DIALS.sharesPctRange;
  const heirs = [];
  /* The player earns shares only for real work in the family company: a full-time post there (hired through "A place at the table"), or, before 21, summer stints (half rate). */
  /* Service years are paid for completed work: the grant for year Y covers the months actually worked in year Y-1, so a late-year hire gets a prorated slice, not a full year. Quitting ends the work and re-opens the door. */
  { const w = f.work || (f.work = { stint: false, fullSince: null, askedStint: false, askedFull: 0 }), age = S.player?.age ?? 0;
    const atCompany = !!(S.career?.employed && S.career?.job?.employer === f.company.name);
    checkWorkQuit(S, f);
    const lastYearStart = (S.year - 1) * 12 + 1, lastYearEnd = (S.year - 1) * 12 + 12;
    if (age >= DIALS.sharesGrantAge && w.fullSince && atCompany && w.hiredAbs != null) {
      /* months of completed service not yet vested, up to the end of last year */
      const from = Math.max(w.hiredAbs, (w.vestedThroughAbs ?? (w.hiredAbs - 1)) + 1);
      const n = Math.max(0, lastYearEnd - from + 1);
      if (n > 0) heirs.push({ id: 'player', salt: 61, rate: n / 12, months: n, vestMonths: n });
    } else if (age >= 16 && age < DIALS.sharesGrantAge && w.stint && w.stintAbs != null && w.stintAbs <= lastYearStart + 5 && (w.stintVestedYear ?? 0) < S.year - 1) {
      /* the summer of last year was worked and is complete: brief event 2, small early shares at half rate */
      heirs.push({ id: 'player', salt: 61, rate: 0.5, months: 12, stintSummer: S.year - 1 });
    } }
  for (const id of aliveSiblings(S)) {
    const p = S.people[id];
    if ((p.age ?? 0) >= DIALS.sharesGrantAge && hash01(S, S.year * 13 + id.length * 7 + (p.age | 0) * 3 + 5) < 0.7) heirs.push({ id, salt: 71 });
  }
  /* Every qualifying child is treated the same way. All wants are worked out first, the pool is split in proportion if it cannot cover them, and each child's shortfall is paid as a cash bonus. */
  const rows = heirs.map(h => {
    const held = h.id === 'player' ? f.own.player : (f.own.siblings[h.id] || 0);
    const room = DIALS.sharesPerChildCapPct - held;
    const want = room > 0 ? Math.min(room, Math.round((lo + hash01(S, S.year * 17 + h.salt + h.id.length) * (hi - lo)) * 100) / 100) : 0;
    return { id: h.id, want: Math.round(want * (h.rate || 1) * 100) / 100, each: 0, short: 0 };
  }).filter(r => r.want > 0);
  const totalWant = rows.reduce((a, r) => a + r.want, 0);
  const pool = Math.floor(f.own.pool * 100) / 100;
  const scale = totalWant > pool ? pool / totalWant : 1;
  for (const r of rows) { r.each = Math.floor(r.want * scale * 100) / 100; r.short = Math.round((r.want - r.each) * 100) / 100; }
  let granted = null;
  for (const r of rows) {
    if (r.each > 0) {
      f.own.pool = r6(f.own.pool - r.each);
      if (r.id === 'player') f.own.player = r6(f.own.player + r.each); else f.own.siblings[r.id] = r6((f.own.siblings[r.id] || 0) + r.each);
    }
    if (r.id === 'player') {
      const hr = heirs.find(h => h.id === 'player');
      if (hr?.vestMonths) f.work.vestedThroughAbs = Math.max(f.work.vestedThroughAbs ?? 0, (S.year - 1) * 12 + 12);
      if (hr?.stintSummer) f.work.stintVestedYear = hr.stintSummer;
      f.workYears = (f.workYears || 0) + 1;
      if (r.each > 0) { const worth = Math.round(companyValue(f) * r.each / 100); addGrant(f, S, 'shares', fortuneInPlayerMoney(S, worth, f), `${r.each}% of ${f.company.name}`); fortuneYearLine(S, 'service_shares', f.company.name, `A year of work earned you ${r.each}% of ${f.company.name}, worth about ${aboutMoney(fortuneInPlayerMoney(S, worth, f), S.country)}. The family gives service shares to children who work, up to ${DIALS.sharesPerChildCapPct}% each.`, 'A year of work earned you ', 'family'); granted = f.own.player; }
    }
  }
  /* Cash bonuses for the shortfall: the same rule for every child, from the fund, scaled equally if the fund cannot cover them all. */
  const owed = rows.filter(r => r.short > 0).map(r => ({ ...r, cash: Math.round(r.short * companyValue(f) / 100) }));
  const totalOwed = owed.reduce((a, r) => a + r.cash, 0);
  if (totalOwed > 0 && f.fundLocal > 0 && !f.inherited) {
    const k = Math.min(1, Math.floor(f.fundLocal) / totalOwed);
    f.bonusesPaid = f.bonusesPaid || {};
    for (const r of owed) {
      const bonus = Math.floor(r.cash * k);
      if (bonus <= 0) continue;
      spend(f, bonus);
      if (r.id === 'player') { const paid = payFromFortune(S, f, bonus, `Cash bonus from ${f.company.name}`); addGrant(f, S, 'bonus', paid, 'the share pool was used up'); fortuneYearLine(S, 'share_bonus', f.company.name, `The shares set aside for the children are used up, so ${f.company.name} paid you a cash bonus of ${formatMoney(paid, S.country)} instead.`, 'The shares set aside for the children are used up, so '); }
      else { const p = S.people[r.id]; p.career = p.career || {}; p.career.savingsLocal = (Number(p.career.savingsLocal) || 0) + Math.round(convertCurrency(bonus, fortuneCountryOf(S, f), p.residenceCountry || S.country, S.year)); }
      f.bonusesPaid[r.id] = (f.bonusesPaid[r.id] || 0) + bonus;
    }
  }
  if (granted != null) f.shares = { pct: f.own.player, since: f.shares?.since || S.year };
  else if (!f.shares && f.own.player > 0) f.shares = { pct: f.own.player, since: S.year };
  return f.shares;
}
/* Dividends: one profit stream. The company's yearly distribution is its value x yield, cut in a losing year, and never more than a set share of the year's modelled inflow (its actual profit). Every owner who holds shares gets their percentage of it: the player to their wallet, each living sibling to their savings. Parents' and pool shares are not paid out. While the parents are alive it comes out of the family fund (their cash); after the estate is settled it is the company's own profit. */
export function payDividends(S, swing) {
  const f = S.familyFortune;
  if (!f?.own || !f.company) return 0;
  const holders = [];
  if (f.own.player > 0) holders.push({ id: 'player', pct: f.own.player });
  for (const id of Object.keys(f.own.siblings || {})) if ((f.own.siblings[id] || 0) > 0 && S.people?.[id]?.alive) holders.push({ id, pct: f.own.siblings[id] });
  for (const [id, pct] of Object.entries(heirStakesOf(S, f))) if (pct > 0 && S.people?.[id]?.alive) holders.push({ id, pct });
  if (!holders.length) return 0;
  const good = swing >= 0 ? 1 : Math.max(0, 1 + swing * 2);
  const cap = Math.round(f.yearlyInflowLocal * DIALS.dividendCapPctOfInflow);
  let rows = holders.map(h => ({ ...h, amt: Math.round(companyValue(f) * h.pct / 100 * DIALS.dividendYield * good) }));
  let total = rows.reduce((a, r) => a + r.amt, 0);
  const limit = f.inherited ? cap : Math.min(cap, Math.round(f.fundLocal));
  if (total > limit) { const k = limit / total; rows = rows.map(r => ({ ...r, amt: Math.floor(r.amt * k) })); total = rows.reduce((a, r) => a + r.amt, 0); }
  if (total <= 0) return 0;
  if (!f.inherited) spend(f, total);
  f.dividendsOut = (f.dividendsOut || 0) + total;
  let mine = 0;
  for (const r of rows) {
    if (r.amt <= 0) continue;
    if (r.id === 'player') { mine = payFromFortune(S, f, r.amt, `Share of profit paid to owners from ${f.company.name}`); }
    else { const p = S.people[r.id]; p.career = p.career || {}; p.career.savingsLocal = (Number(p.career.savingsLocal) || 0) + Math.round(convertCurrency(r.amt, fortuneCountryOf(S, f), p.residenceCountry || S.country, S.year)); }
  }
  f.lastDividend = { total, rows: rows.map(r => ({ id: r.id, amt: r.amt })), limit, fromFund: !f.inherited };
  if (mine > 0) {
    f.dividendsPaid = (f.dividendsPaid || 0) + mine; f.yearDividend = playerMoneyInFortune(S, mine, f);
    addGrant(f, S, 'dividend', mine, f.company.name);
    fortuneYearLine(S, 'dividend', f.company.name, [`${f.company.name} paid you a share of profit paid to owners of ${formatMoney(mine, S.country)}.`,`Your share of profit paid to owners from ${f.company.name} came to ${formatMoney(mine, S.country)}.`,`${formatMoney(mine, S.country)} arrived from ${f.company.name} as your share of profit.`][Math.abs(S.year) % 3], t => t.startsWith(`${f.company.name} paid you a share of profit`) || t.startsWith(`Your share of profit paid to owners from ${f.company.name}`) || t.includes(` arrived from ${f.company.name} as your share of profit.`)); /* v385 ROTATION, now also capped: three wordings in turn still repeat in a long ownership */
  }
  return mine;
}

/* Succession, once, when both parents are gone. Everything the parents held passes to the living children (you and your living siblings), equally:
   - the company stake moves as ownership, the company value is untouched;
   - the cash fund and the other assets (properties, investments) are valued, the game's estate tax rule is applied to the whole estate (the same rule the player's own estate uses; only some countries levy it), the tax is paid out of the cash and assets, and the rest is paid out equally. You get your part as cash; each sibling's part is added to their own savings.
   What is left in the family afterwards is the company, owned by the children. */
/* The succession is frozen into the death record when the second parent
   dies: amounts, heirs, stake, tax share and due date are fixed then, the
   card prints them exactly, and probate pays them on that date. Nothing
   is re-read at payment, so the fund moving in between cannot change
   what was printed. The fortune follows the same inheritance law as
   the rest of the estate (Elsayed ruling, relayed 2026-12-16), not an
   equal split; the rounding remainder goes to the player, named. */
export function fortuneGrandfatherCheck(S, opts = {}) {
  const f = S?.familyFortune;
  if (!f || f.inherited !== undefined) return false;
  /* A parent dying now, in this session, settles the fortune at probate
     even on an old save that never wrote the flag. Grandfathering is
     only for a death that was already over when the save was loaded. */
  if (opts.deceasedId) { f.inherited = false; return false; }
  const alive = id => !!id && !!S.people?.[id]?.alive;
  const pending = (S.money?.pendingEstates || []).some(e => e.settlement?.fortune || e.fortune);
  if (!alive(S.relations?.motherId) && !alive(S.relations?.fatherId)
    && (S.relations?.motherId || S.relations?.fatherId) && !pending && !f.successionFrozen) {
    /* An old save: both parents already dead and no inherited flag was
       ever written. That death was settled in its own time; marking it
       settled now pays nothing retroactively. */
    f.inherited = true; f.grandfathered = true;
    return true;
  }
  f.inherited = false;
  return false;
}
/* Ruling (Elsayed, relayed 2026-12-16): the family fortune follows the
   SAME inheritance law as the rest of the estate, not an equal split.
   The shares are read from estateSettlement for the parent whose death
   settles the fortune, so fara'id, England and Wales, Turkish civil and
   will shares divide the fortune exactly as they divide the probate
   pool. Equal split remains only as the fallback where the save holds
   no law lines at all. */
function fortuneLawShares(S, opts, payable, passing, stakeValueAll) {
  const sibs = aliveSiblings(S);
  let deceasedId = opts?.deceasedId || null;
  if (!deceasedId) {
    const parents = [S.relations?.fatherId, S.relations?.motherId].filter(id => id && S.people?.[id]);
    parents.sort((a, b) => (S.people[b].deathYear || 0) - (S.people[a].deathYear || 0));
    deceasedId = parents[0] || null;
  }
  const pool = payable > 0 ? payable : Math.max(1, stakeValueAll);
  const st = deceasedId ? estateSettlement(S, deceasedId, { pool, chargesApplied: true, mahrApplied: true }) : null;
  let shares = null, law = null, lawLabel = null;
  if (st?.ok && st.lines?.length) {
    law = st.law; lawLabel = st.lawLabel;
    shares = st.lines.map(l => ({ id: l.id, name: l.name, relation: l.relation,
      fraction: pool ? l.amount / pool : 0,
      cash: payable > 0 ? l.amount : 0,
      stakePct: passing * (pool ? l.amount / pool : 0) }));
  } else {
    const ids = ['player', ...sibs];
    shares = ids.map(id => ({ id, name: id === 'player' ? S.player.firstName : (S.people[id]?.firstName || id),
      relation: id === 'player' ? 'child' : 'sibling', fraction: 1 / ids.length,
      cash: Math.floor(payable / ids.length), stakePct: passing / ids.length }));
  }
  const paid = shares.reduce((n, x) => n + x.cash, 0);
  const mine = shares.find(x => x.id === 'player') || shares[0];
  if (mine) mine.cash += payable - paid; /* rounding remainder to the player, named on the card */
  return { shares, law, lawLabel, deceasedId, sibs };
}
/* The fortune home at probate. The home is part of the fortune's other
   assets, so its value is already inside the cash the shares divide.
   Selling it is one choice, not the only one: keep it and co-own it
   with the other heirs (each heir's cash falls by their share of the
   home), buy the other heirs out (your cash falls by the whole home
   and it is yours alone), or sell it and split the money as before.
   The figures for all three are frozen with the shares, printed on
   the card, and paid exactly as printed. If nobody chooses, the
   default is the sensible one: a player living in the home keeps it
   with the other heirs, anyone else sells it, and a child sells it
   because a child decides nothing. A sole heir simply keeps it. */
function fortuneHomeQuote(S, shares, cashAssets) {
  const holder = parentIds(S).map(id => S.people?.[id]).find(p => p?.assets?.home?.estate && Number(p.assets.home.price) > 0);
  if (!holder) return null;
  const asset = { ...holder.assets.home };
  const value = Math.min(cashAssets, Math.round(convertCurrency(Number(asset.price) || 0, asset.country || S.country, S.country, S.year)));
  if (!(value > 0)) return null;
  const label = `the family home, the ${asset.tier ? asset.tier + ' ' : ''}${String(asset.kind || 'home').replace(/_/g, ' ')}`;
  const mine = shares.find(x => x.id === 'player') || { cash: 0, fraction: 0 };
  const keepCash = {};
  let taken = 0;
  for (const x of shares) {
    if (x.id === 'player') continue;
    const cut = Math.round(value * (Number(x.fraction) || 0));
    keepCash[x.id] = x.cash - cut;
    taken += cut;
  }
  keepCash.player = mine.cash - (value - taken); /* rounding remainder to the player, as with the shares */
  const adult = (S.player?.age ?? 0) >= 18;
  const defaultChoice = shares.length <= 1 ? 'keep'
    : adult && S.housing?.mode === 'parents' ? 'keep' : 'sell';
  return {
    label, value, asset, holderId: holder.id,
    choice: defaultChoice, defaultChoice, answered: false,
    playerFraction: Number(mine.fraction) || 0,
    sellCash: mine.cash, keepCash, keepCashPlayer: keepCash.player,
    buyoutCashPlayer: mine.cash - value,
    buyoutPay: Math.max(0, value - mine.cash)
  };
}
export function chooseFortuneHome(S, choice) {
  const f = S.familyFortune;
  const frozen = f?.successionFrozen;
  const home = frozen?.home;
  if (!home || frozen.paid || home.answered) return null;
  if (!['keep', 'buyout', 'sell'].includes(choice)) return null;
  if ((S.player?.age ?? 0) < 18) return null; /* a child decides nothing; the default stands */
  if (choice === 'buyout' && (Number(S.money?.cash) || 0) < home.buyoutPay) return null;
  home.choice = choice;
  home.answered = true;
  /* The same frozen record sits in the pending probate entry, and a
     save and reload makes it two copies: write the choice to both,
     so the copy probate pays is the copy the player answered. */
  for (const e of S.money?.pendingEstates || []) {
    const h = e?.settlement?.fortune?.home;
    if (h && !e.settlement.fortune.paid) { h.choice = choice; h.answered = true; }
  }
  S.legal.fortuneHomeReply = { choice, year: S.year, month: S.month };
  const cashAfter = choice === 'keep' ? home.keepCashPlayer : choice === 'buyout' ? home.buyoutCashPlayer : home.sellCash;
  recordJournal(S, choice === 'keep'
    ? `You chose to keep ${home.label} with the other heirs. At probate your cash from the fortune is ${formatMoney(cashAfter, S.country)} and the home stays in the family.`
    : choice === 'buyout'
      ? `You chose to buy the other heirs out of ${home.label}. At probate it is yours alone and your cash from the fortune is ${formatMoney(cashAfter, S.country)}.`
      : `You chose to sell ${home.label} with the rest of the fortune. At probate your cash from the fortune is ${formatMoney(cashAfter, S.country)}.`, 'inheritance');
  return { ok: true, choice };
}
export function buildFortuneHomeScene(S) {
  const f = S.familyFortune;
  const frozen = f?.successionFrozen;
  const home = frozen?.home;
  if (!home || frozen.paid || home.answered) return null;
  if ((S.player?.age ?? 0) < 18) return null;
  const n = frozen.heirShares?.length || frozen.n || 1;
  if (n <= 1) return null; /* a sole heir keeps it; there is nothing to decide */
  const money = v => formatMoney(v, S.country);
  const defaultWords = home.defaultChoice === 'keep'
    ? 'If you do not choose, you keep it with the other heirs, because you live there.'
    : 'If you do not choose, it is sold and the money is split.';
  return {
    key: 'family_fortune_home', category: 'family', title: 'The family home',
    text: `The fortune holds ${home.label}, worth ${money(home.value)}. That value is already inside the fortune shares shown. Keep it and each heir owns their share of it, and your cash from the fortune is ${money(home.keepCashPlayer)}. Buy the other heirs out and it is yours alone${home.buyoutPay > 0 ? `, and you pay ${money(home.buyoutPay)} of your own money on top of your share` : ', paid from your share alone'}. Sell it and your cash from the fortune is ${money(home.sellCash)}. ${defaultWords}`,
    choices: [
      { label: `Keep it with the other heirs · your cash ${money(home.keepCashPlayer)}`, effect: st => chooseFortuneHome(st, 'keep') },
      { label: home.buyoutPay > 0 ? `Buy the other heirs out · pay ${money(home.buyoutPay)} more` : 'Buy the other heirs out from your share',
        available: () => (Number(S.money?.cash) || 0) >= home.buyoutPay,
        lockReason: () => `You need ${money(home.buyoutPay)} in cash to buy the other heirs out.`,
        effect: st => chooseFortuneHome(st, 'buyout') },
      { label: `Sell it and split the money · your cash ${money(home.sellCash)}`, effect: st => chooseFortuneHome(st, 'sell') }
    ]
  };
}
/* Delivered in a quiet month before probate pays, like the succession
   talk. If probate pays first, the printed default is what happens. */
export function deliverFortuneHomeChoice(S, f) {
  const frozen = f?.successionFrozen;
  if (!frozen?.home || frozen.paid || frozen.home.answered) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  if ((S.sceneQueue || []).some(x => x?.key === 'family_fortune_home')) return null;
  if (frozen.dueYear && S.year * 12 + (S.month || 1) >= frozen.dueYear * 12 + (frozen.dueMonth || 1)) return null;
  const scene = buildFortuneHomeScene(S);
  if (!scene) return null;
  queueScene(S, scene, true);
  return true;
}
export function freezeSuccession(S, opts = {}) {
  const f = S.familyFortune;
  if (!f || f.inherited) return null;
  if (f.successionFrozen && !f.successionFrozen.paid) return f.successionFrozen;
  fortuneGrandfatherCheck(S, opts);
  if (f.inherited) return null;
  const alive = id => !!id && !!S.people?.[id]?.alive;
  if (alive(S.relations?.motherId) || alive(S.relations?.fatherId)) return null;
  if (!S.relations?.motherId && !S.relations?.fatherId) return null;
  const sibs = aliveSiblings(S);
  const n = 1 + sibs.length;
  const cashAssets = Math.max(0, Math.round((f.fundLocal || 0) + (f.otherLocal || 0)));
  const passing = f.company ? (f.own?.parents || 0) + (f.own?.heirs || 0) + (f.own?.pool || 0) : 0;
  const stakeValueAll = Math.round(companyValue(f) * passing / 100);
  let tax = opts.tax;
  if (tax == null) {
    const plan = estateChargePlan({ ...S, willPlan: { charityPct: 0 } }, cashAssets + stakeValueAll, []);
    tax = Math.min(plan.tax || 0, cashAssets);
  }
  tax = Math.max(0, Math.min(Math.round(tax), cashAssets));
  /* The charity share of the whole estate reaches the fortune too: the
     estate record allocates it here and it leaves the cash before the
     shares, like the tax. */
  const charity = Math.max(0, Math.min(Math.round(Number(opts.charity) || 0), cashAssets - tax));
  const payable = cashAssets - tax - charity;
  const lawShares = fortuneLawShares(S, opts, payable, passing, stakeValueAll);
  const heirShares = lawShares.shares;
  const mine = heirShares.find(x => x.id === 'player') || { cash: 0, stakePct: 0 };
  const each = Math.floor(payable / n);
  const frozen = {
    frozen: true, paid: false, n: heirShares.length, cashAssets, tax, charity, payable, each, remainder: 0,
    remainderTo: 'player', playerCash: mine.cash,
    heirs: heirShares.map(x => x.id), heirShares, law: lawShares.law, lawLabel: lawShares.lawLabel,
    stakePassingPct: passing, stakeEachPct: f.company ? mine.stakePct : 0,
    stakeValueEach: Math.round(companyValue(f) * mine.stakePct / 100),
    companyName: f.company?.name || null,
    dueYear: opts.dueYear ?? null, dueMonth: opts.dueMonth ?? null,
    hadFortuneHome: [S.relations?.fatherId, S.relations?.motherId].some(id => S.people?.[id]?.assets?.home?.estate),
    home: fortuneHomeQuote(S, heirShares, cashAssets),
    country: S.country, year: S.year, month: S.month
  };
  f.successionFrozen = frozen;
  return frozen;
}
export function successionPreview(S, opts = {}) {
  const f = S.familyFortune;
  if (!f || f.inherited) return null;
  if (f.successionFrozen && !f.successionFrozen.paid) return f.successionFrozen;
  fortuneGrandfatherCheck(S, opts);
  if (f.inherited) return null;
  const alive = id => !!id && !!S.people?.[id]?.alive;
  if (alive(S.relations?.motherId) || alive(S.relations?.fatherId)) return null;
  if (!S.relations?.motherId && !S.relations?.fatherId) return null;
  const sibs = aliveSiblings(S);
  const n = 1 + sibs.length;
  const cashAssets = Math.max(0, Math.round((f.fundLocal || 0) + (f.otherLocal || 0)));
  const passing = f.company ? (f.own?.parents || 0) + (f.own?.heirs || 0) + (f.own?.pool || 0) : 0;
  if (cashAssets <= 0 && passing <= 0) return null;
  const stakeValueAll = Math.round(companyValue(f) * passing / 100);
  const plan = estateChargePlan({ ...S, willPlan: { charityPct: 0 } }, cashAssets + stakeValueAll, []);
  const tax = Math.min(plan.tax || 0, cashAssets);
  const payable = cashAssets - tax;
  const lawShares = fortuneLawShares(S, opts, payable, passing, stakeValueAll);
  const heirShares = lawShares.shares;
  const mine = heirShares.find(x => x.id === 'player') || { cash: 0, stakePct: 0 };
  return {
    n: heirShares.length, cashAssets, tax, charity: 0, payable, each: Math.floor(payable / n), remainder: 0, remainderTo: 'player',
    playerCash: mine.cash, cashEach: mine.cash, heirShares, law: lawShares.law, lawLabel: lawShares.lawLabel,
    stakeEachPct: f.company ? mine.stakePct : 0,
    companyName: f.company?.name || null,
    home: fortuneHomeQuote(S, heirShares, cashAssets)
  };
}
export function payFrozenSuccession(S, frozenArg) {
  const f = S.familyFortune;
  if (!f || f.inherited) return null;
  const frozen = frozenArg || f.successionFrozen;
  if (!frozen || frozen.paid) return null;
  f.inherited = true;
  frozen.paid = true;
  /* Law shares frozen at the death; old saves frozen before the ruling
     carry only the equal figures, and those pay as printed. */
  const shares = (frozen.heirShares?.length ? frozen.heirShares
    : (frozen.heirs || ['player']).map(id => ({ id, relation: id === 'player' ? 'child' : 'sibling',
        fraction: 1 / (frozen.n || 1), cash: id === 'player' ? (frozen.each || 0) + (frozen.remainder || 0) : (frozen.each || 0),
        stakePct: frozen.stakeEachPct || 0 }))).map(x => ({ ...x }));
  const sibs = shares.map(x => x.id).filter(id => id !== 'player' && (S.relations?.siblingIds || []).includes(id));
  const n = shares.length;
  /* The fortune home choice, paid as printed: keeping it takes each
     heir's share of the home out of their cash, buying the others
     out takes the whole home out of yours, selling changes nothing.
     An old frozen record with no home on it pays as it always did. */
  const home = frozen.home?.value > 0 ? frozen.home : null;
  const homeChoice = home ? (home.choice || home.defaultChoice || 'sell') : null;
  if (home && homeChoice === 'keep') {
    for (const x of shares) if (home.keepCash?.[x.id] != null) x.cash = home.keepCash[x.id];
  } else if (home && homeChoice === 'buyout') {
    const mineShare = shares.find(x => x.id === 'player');
    if (mineShare) mineShare.cash = home.buyoutCashPlayer;
  }
  const before = { nw: f.netWorthLocal, company: f.companyLocal, other: f.otherLocal, fund: f.fundLocal, own: ownSum(f) };
  const redirected = [];
  /* An heir who died during the wait keeps their printed share, and it
     goes to their own heirs, like every other probate pool: the cash is
     returned in `redirected` for a supplemental probate on their own
     estate, and their company stake is divided among their own heirs
     below. It is not also handed to the living heirs; that paid the
     same cash twice. */
  const living = shares.filter(x => x.id === 'player' || S.people?.[x.id]?.alive);
  const dead = shares.filter(x => !living.includes(x));
  for (const x of dead) if (x.cash > 0) redirected.push({ id: x.id, amountNative: fortuneInPlayerMoney(S, x.cash, f), country: S.country });
  const mine = living.find(x => x.id === 'player') || { cash: 0, stakePct: 0 };
  const stakeEach = r6(mine.stakePct || 0);
  if (f.company) {
    const otherHeirs = living.filter(x => x.id !== 'player' && !sibs.includes(x.id) && (x.stakePct || 0) > 0);
    f.own.parents = 0; f.own.pool = 0;
    /* A non-sibling heir's stake is held by that heir, by name — not
       folded into an anonymous aggregate nobody is paid from. */
    f.own.heirStakes = {};
    const holdStake = (id, pct) => {
      if (!(pct > 0)) return;
      if (id === 'player') f.own.player = r6(f.own.player + pct);
      else if ((S.relations?.siblingIds || []).includes(id)) f.own.siblings[id] = r6((f.own.siblings[id] || 0) + pct);
      else f.own.heirStakes[id] = r6((f.own.heirStakes[id] || 0) + pct);
    };
    for (const x of otherHeirs) holdStake(x.id, x.stakePct);
    f.own.player = r6(f.own.player + stakeEach);
    for (const x of living) if (sibs.includes(x.id)) holdStake(x.id, x.stakePct || 0);
    for (const x of otherHeirs) recordJournal(S, `${S.people[x.id]?.fullName || x.name || 'An heir'} holds ${Math.round(x.stakePct * 10) / 10}% of ${f.company.name} by the same inheritance law.`, 'family');
    /* A dead heir's stake, divided by their own law among their own
       heirs, held by name. With no heir recorded it passes to the
       living fortune heirs in their shares, named, never stranded. */
    const allocateDeadStake = (deadId, pct, depth) => {
      if (!(pct > 0)) return;
      const sub = depth < 4 && S.people?.[deadId]
        ? estateSettlement(S, deadId, { pool: 1000000, chargesApplied: true, mahrApplied: true }) : null;
      const lines = sub?.ok ? sub.lines.filter(l => l.amount > 0) : [];
      const deadName = S.people?.[deadId]?.fullName || 'An heir';
      if (!lines.length) {
        const targets = living.length ? living : [{ id: 'player', fraction: 1 }];
        const weight = targets.reduce((a, x) => a + (x.fraction || 0), 0);
        for (const x of targets) holdStake(x.id, pct * (weight > 0 ? (x.fraction || 0) / weight : 1 / targets.length));
        recordJournal(S, `${deadName}\u2019s ${Math.round(pct * 10) / 10}% of ${f.company.name} went to the living heirs, because they died before it was paid and left no heir recorded.`, 'family');
        return;
      }
      for (const l of lines) {
        const part = pct * l.amount / 1000000;
        if (l.id === 'player' || S.people?.[l.id]?.alive) holdStake(l.id, part);
        else allocateDeadStake(l.id, part, depth + 1);
      }
      recordJournal(S, `${deadName}\u2019s ${Math.round(pct * 10) / 10}% of ${f.company.name} went to their own heirs, because they died before it was paid.`, 'family');
    };
    for (const x of dead) allocateDeadStake(x.id, x.stakePct || 0, 0);
    syncHeirAggregate(f);
    f.own.player = r6(f.own.player + (100 - ownSum(f))); /* rounding remainder goes to you, never lost */
    f.shares = { pct: f.own.player, since: f.shares?.since || S.year };
  }
  const { cashAssets, tax } = frozen;
  const charity = Math.max(0, Number(frozen.charity) || 0);
  const out = living.reduce((a, x) => a + x.cash, 0);
  f.fundLocal = 0; f.otherLocal = 0; sync(f);
  f.taxPaid = tax;
  const per = [];
  for (const x of living) {
    if (x.id === 'player') continue;
    const person = S.people[x.id]; if (!person) continue;
    person.career = person.career || {}; const cur = person.residenceCountry || S.country;
    const amt = Math.round(convertCurrency(x.cash, fortuneCountryOf(S, f), cur, S.year));
    const next = (Number(person.career.savingsLocal) || 0) + amt;
    if (next < 0) { /* their share of a kept home cost more than their cash: estate debt, not negative savings */
      person.estateDebtLocal = (Number(person.estateDebtLocal) || 0) - next;
      person.career.savingsLocal = 0;
    } else person.career.savingsLocal = next;
    per.push({ id: x.id, amount: amt });
    if ((Number(person.age) || 0) < 18 && x.cash > 0) person.career.estateHeldFrom = { fromId: 'family_fortune', year: S.year, untilAge: 18 };
  }
  const playerCash = mine.cash;
  const playerCashPaid = playerCash !== 0 ? payFromFortune(S, f, playerCash, playerCash > 0 ? 'Inheritance from your parents' : 'Paid the other heirs for the family home') : 0;
  const stakeValue = fortuneInPlayerMoney(S, Math.round(companyValue(f) * stakeEach / 100), f);
  addGrant(f, S, 'inheritance', playerCashPaid + stakeValue, `divided by ${frozen.lawLabel || 'the inheritance law of the estate'} with ${n - 1} other heir${n - 1 === 1 ? '' : 's'}`);
  f.lastSuccession = { before, after: { nw: f.netWorthLocal, company: f.companyLocal, own: ownSum(f) }, cashAssets, tax, payout: out, cashOut: out + redirected.reduce((a, x) => a + x.amountNative, 0), charity, toSiblings: per, redirected, n, stakeEach, heirShares: living, law: frozen.law || null, lawLabel: frozen.lawLabel || null, remainder: 0, remainderTo: 'player', remainderPaid: 0, homeChoice, homeValue: home?.value || 0 };
  recordJournal(S, `Your parents' estate was settled by the same inheritance law as the rest of the estate${frozen.lawLabel ? ` (${frozen.lawLabel})` : ''}, between ${n === 1 ? 'you alone' : n + ' heirs'}. ${home && homeChoice !== 'sell' ? 'The other properties and investments were sold.' : 'Properties and investments were sold.'} Your part: ${formatMoney(playerCashPaid, S.country)} in cash${f.company && stakeEach > 0 ? ` and ${Math.round(stakeEach * 10) / 10}% of ${f.company.name}, worth about ${aboutMoney(stakeValue, S.country)}` : ''}.${tax > 0 ? ` Estate tax of ${formatMoney(fortuneInPlayerMoney(S, tax, f), S.country)} was paid first (simplified; real estate-tax rules vary).` : ''}${charity > 0 ? ` ${formatMoney(fortuneInPlayerMoney(S, charity, f), S.country)} went to charity.` : ''}`, 'family');
  if (home && homeChoice !== 'sell') {
    /* The home itself, as a real property record: yours alone after a
       buy-out, or your share of it with the other heirs named. */
    const asset = home.asset || {};
    const propId = 'prop_inherited_fortune_home';
    const sharePct = homeChoice === 'buyout' ? 100 : Math.round((home.playerFraction || 0) * 10000) / 100;
    S.housing.properties ??= [];
    if (!S.housing.properties.some(x => x.id === propId)) {
      S.housing.properties.push({
        id: propId, catalogId: asset.id || null,
        name: home.label.replace(/^the family home, the /, '').replace(/^./, c => c.toUpperCase()),
        shape: asset.kind || 'apartment', finishing: null, furnishedRooms: {}, upgrades: [],
        country: asset.country || S.country, city: S.people[home.holderId]?.city || S.city, tier: asset.tier || null,
        rooms: null, areaM2: null, gardenM2: 0, poolM2: 0, terraceM2: 0, courtyardM2: 0, parkingM2: 0,
        footprintM2: 0, plotM2: 0, outdoorAnnualNative: 0, unitId: null, styleId: null,
        hasGarden: false, hasPool: false,
        nativeValue: Math.round((Number(asset.price) || home.value) * sharePct / 100),
        fullNativeValue: Math.round(Number(asset.price) || home.value),
        valueInPlayerMoney: Math.round(home.value * sharePct / 100),
        valueYear: S.year, purchaseYear: null, purchaseMonth: null, boughtYear: null, boughtMonth: null,
        nativeMonthlyRent: 0, rentedOut: false,
        nativeInstallmentRemaining: 0, installmentRemaining: 0, nativeMonthlyInstallment: 0,
        installmentMarkupShare: 0, monthsLeft: 0, missedMonths: 0, bankLoan: null,
        coOwners: homeChoice === 'keep' ? shares.filter(x => x.id !== 'player').map(x => ({ personId: x.id, name: x.name || S.people[x.id]?.fullName || x.id, sharePct: Math.round((Number(x.fraction) || 0) * 10000) / 100 })) : [],
        ownershipSharePct: sharePct, inheritedFrom: home.holderId || null
      });
    }
    recordJournal(S, homeChoice === 'buyout'
      ? `You bought the other heirs out of ${home.label}, worth ${formatMoney(home.value, S.country)}. It is yours alone now.`
      : `You kept ${home.label}, worth ${formatMoney(home.value, S.country)}, with the other heirs. Your share is ${sharePct}%.`, 'inheritance');
    if (S.housing.mode === 'parents' && (asset.country || S.country) === S.country) {
      S.housing.mode = 'owned'; S.housing.currentHomeId = propId;
      S.housing.currentHomeName = S.housing.properties.find(x => x.id === propId)?.name || S.housing.currentHomeName;
      S.housing.monthlyRent = 0;
    }
  } else if (frozen.hadFortuneHome && S.housing?.mode === 'parents'
    && ![S.relations?.fatherId, S.relations?.motherId].some(id => S.people?.[id]?.alive)) {
    /* The fortune home was sold with the other assets. Living in it
       rent free as your parents' home cannot continue past the sale. */
    S.housing.mode = 'rent'; S.housing.currentHomeId = null;
    S.housing.currentHomeName = 'Rented home';
    S.housing.monthlyRent = Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year));
    recordJournal(S, 'The family home was sold with the rest of the estate. You rent from now, at ' + formatMoney(S.housing.monthlyRent, S.country) + ' a month.', 'inheritance');
  }
  /* The recorded home leaves the dead parents' record either way: it
     was sold, or it is the property record above now. */
  for (const id of parentIds(S)) { const p = S.people?.[id]; if (p?.assets?.home?.estate) delete p.assets.home; }
  if (f.company && (sibs.length || Object.entries(f.own.heirStakes || {}).some(([id, pct]) => pct > 0 && S.people?.[id]?.alive)) && !f.successionTalkDone) { f.successionTalk = { year: S.year }; redistributeDeadStakes(S, f); deliverSuccessionTalk(S, f); }
  return { share: playerCash + stakeValue, cash: playerCash, stakePct: stakeEach, redirected };
}
export function settleSuccession(S) {
  const f = S.familyFortune;
  if (!f || f.inherited) return null;
  if (f.successionFrozen && !f.successionFrozen.paid) return null; /* probate pays it on the printed date */
  fortuneGrandfatherCheck(S);
  if (f.inherited) return null;
  const frozen = freezeSuccession(S);
  if (!frozen) return null;
  return payFrozenSuccession(S, frozen);
}

/* v2.45: a gifted home is valued as area x district per-m2 price on the
   house-price curve, NOT as a scaled catalog 2026 value (catalog anchors can
   be inflated, which put a 1989 Notting Hill gift over GBP 1.3M). District
   ppm comes from the neighborhood table when the listing's own name IS the
   district, and otherwise from the catalog's own price-per-m2.
   v456 design call: the district price is used only on an exact district name
   ("Maadi"), never on a name that merely contains one. The old substring match
   plus city fallback quietly repriced 46 listings in 8 countries: "Madinaty
   (New Cairo)" took ordinary-building New Cairo's price, "Al Rabwa (Sheikh
   Zayed)" fell to 30% of its own catalog value, and a Palm Jumeirah villa was
   valued at 35% of its catalog. A compound square metre is not an ordinary one
   (the Aqarmap sample for October 2026 lists compound flats at about twice
   ordinary buildings in the same district), and the city fallback handed a
   listing the first district row of its city, which is why it had to go too. */
export function districtPpmFor(country, listing) {
  const rows = NEIGHBORHOODS_BY_COUNTRY[country] || [];
  const name = String(listing?.name || '');
  if (!name) return 0;
  const match = rows.find(r => name.includes(r.name));
  if (!match) return 0;
  const ppm = Number(match.ppm2026) || 0;
  if (!(ppm > 0)) return 0;
  /* v456 design call: the district figure wins only when it agrees with the
     listing's own catalog price-per-m2 within 2x. A district row that
     contradicts its own city's listings by more than that is a placeholder
     (every USA and Saudi district was 25,000, which valued a Round Rock
     suburban house at $2.75M against its own $374k catalog) or a compound-heavy
     sample, and the catalog is the better anchor there. Within 2x the district
     is kept, which is the v2.45 rule: a street flat takes its district's price,
     not an inflated catalog anchor. */
  const area = Math.max(30, Number(listing.areaM2) || 100);
  const catalogPpm = (Number(listing.price2026) || 0) / area;
  if (catalogPpm > 0) {
    const ratio = ppm / catalogPpm;
    if (ratio > 2 || ratio < 0.5) return 0;
  }
  return ppm;
}
export function giftedHomeEraPrice(country, year, h) {
  const area = Math.max(30, Number(h.areaM2) || 100);
  const ppm2026 = districtPpmFor(country, h) || (Number(h.price2026) || 0) / area;
  return Math.round(eraLocalHouseCost(ppm2026 * area, country, year));
}

/* First home: offered at 22 to wealthy and very_wealthy families. The family hands over a finished asset from the estate. */
export function offerFirstHome(S) {
  const f = ensureFamilyFortune(S);
  if (!f || f.homeGifted || f.tier === 'upper_middle' || isTightYear(f, S) || !quietMonth(S)) return null;
  const age = S.player?.age ?? 0;
  if (age < DIALS.homeGiftAge || age > 30) return null;
  const ceiling = f.netWorthLocal * perChildHomeCapPct(S) * DIALS.homeAimShare[f.tier];
  const list = getHousingFor(S.country, S.year);
  const priced = list.map(h => ({ h, price: giftedHomeEraPrice(S.country, S.year, h) })).filter(x => x.price > 0 && playerMoneyInFortune(S, x.price, f) <= ceiling).sort((a, b) => b.price - a.price);
  if (!priced.length) return null;
  const top = priced[0];
  f.homeGifted = true;
  f.homeOffer = { catalogId: top.h.id, price: top.price, age };
  queueScene(S, buildHomeScene(S), true);
  return f.homeOffer;
}
export function buildHomeScene(S) {
  const f = S.familyFortune, o = f?.homeOffer;
  const h = o && getHousingFor(S.country, S.year).find(x => x.id === o.catalogId);
  if (!h) return null;
  return {
    key: 'family_home', category: 'family', title: 'A home of your own',
    text: `Your family has bought you ${h.name} (worth about ${aboutMoney(o.price, S.country)}) and is putting it in your name. It comes out of the family estate, free and clear. You can move in, keep living where you are and rent it out, or thank them and leave it in the estate.`,
    choices: [
      { label: 'Move in', effect: st => resolveHome(st, 'live') },
      { label: 'Keep it as a rental', effect: st => resolveHome(st, 'rent') },
      { label: 'Thank them and leave it in the estate', effect: st => resolveHome(st, 'decline') }
    ]
  };
}
export function restoreHomeScene(S, saved) {
  if (saved && saved.key === 'family_place' && S.familyFortune?.placeOffer) return buildPlaceScene(S);
  if (saved && saved.key === 'family_seed' && S.familyFortune?.seedOffer) return buildSeedScene(S);
  if (saved && saved.key === 'family_intro' && S.familyFortune?.introOffer) return buildIntroScene(S);
  if (saved && saved.key === 'family_wedding' && S.familyFortune?.weddingOffer) return buildWeddingScene(S);
  if (saved && saved.key === 'family_deposit' && S.familyFortune?.depositOffer) return buildDepositScene(S);
  if (saved && saved.key === 'family_bigask' && S.familyFortune?.bigAskOffer) return buildBigAskScene(S);
  if (saved && saved.key === 'family_venture' && S.familyFortune?.ventureOffer) return buildVentureScene(S);
  if (saved && saved.key === 'family_succession' && S.familyFortune?.successionTalk) return buildSuccessionScene(S);
  if (saved && saved.key === 'family_fortune_home' && S.familyFortune?.successionFrozen?.home) return buildFortuneHomeScene(S);
  if (saved && saved.key === 'family_intern' && S.familyFortune?.internOffer) return buildInternScene(S);
  if (saved && saved.key === 'family_intern_offer' && S.familyFortune?.internConvert) return buildInternConvertScene(S);
  return saved && saved.key === 'family_home' && S.familyFortune?.homeOffer ? buildHomeScene(S) : null;
}

/* --- A place at the table: the family company as real work --------------
   16-20: spend summers there (a small early stake, less free time). 21+: a full-time post in the family company when the player has no job. Shares only follow actual work there. Declining costs nothing and the door stays open. */
function companyPost(S, f) {
  const usd = f.tier === 'very_wealthy' ? 110e3 : 65e3;
  const gross = usdMonthlyPayToLocal(S.country, S.year, usd / 12);
  return { employer: f.company.name, title: f.tier === 'very_wealthy' ? 'Associate, Group Strategy' : 'Management Trainee', track: 'business', level: 1, monthlyGross: gross, id: 'family_company_post' };
}
export function offerPlaceAtTable(S) {
  const f = ensureFamilyFortune(S);
  if (!f || !f.company || f.inherited || f.placeOffer) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  f.work = f.work || { stint: false, fullSince: null, askedStint: false, askedFull: 0 };
  const age = S.player?.age ?? 0;
  let kind = null;
  if (age >= 16 && age < 21 && !f.work.askedStint && !(f.work.stintRetryYear && S.year < f.work.stintRetryYear)) kind = 'stint';
  else if (age >= 21 && age <= 35 && !f.work.fullSince && f.work.askedFull < 2 && !(S.career?.employed && S.career?.job) && !S.education?.university && (f.work.lastAskYear == null || S.year - f.work.lastAskYear >= 4)) kind = 'full';
  if (!kind) return null;
  f.placeOffer = { kind, year: S.year };
  queueScene(S, buildPlaceScene(S), true);
  return f.placeOffer;
}
export function buildPlaceScene(S) {
  const f = S.familyFortune, o = f?.placeOffer;
  if (!o) return null;
  const co = f.company.name;
  if (o.kind === 'stint') return {
    key: 'family_place', category: 'family', title: 'A place at the table',
    text: `Your parents invite you to spend your summers learning ${co}: the warehouse, the books, the people. It means less free time, and you would earn a small early stake in the company for the work. You can say no without any cost. The door stays open.`,
    choices: [
      { label: 'Spend the summers at the company', effect: st => resolvePlace(st, true) },
      { label: 'Not now', effect: st => resolvePlace(st, false) },
      { label: 'Ask me again next summer', effect: st => resolvePlace(st, 'defer') }
    ]
  };
  const post = companyPost(S, f);
  return {
    key: 'family_place', category: 'family', title: 'A place at the table',
    text: `Your family offers you a real job at ${co}: ${post.title}, ${formatMoney(post.monthlyGross, S.country)} a month gross. You would earn service shares for every year you work there. It is your choice, and saying no costs nothing between you.`,
    choices: [
      { label: `Join ${co} as ${post.title}`, effect: st => resolvePlace(st, true) },
      { label: 'Keep building my own path', effect: st => resolvePlace(st, false) },
      { label: 'Ask me again in a year', effect: st => resolvePlace(st, 'defer') }
    ]
  };
}
export function resolvePlace(S, yes) {
  const f = S.familyFortune, o = f?.placeOffer;
  if (!o) return null;
  f.placeOffer = null; f.work = f.work || { stint: false, fullSince: null, askedStint: false, askedFull: 0 };
  if (o.kind === 'stint') {
    if (yes === 'defer') { f.work.stintRetryYear = S.year + 1; recordJournal(S, `You asked your parents to ask again next summer about ${f.company.name}. Nothing is promised either way.`, 'family'); return { ok: true, taken: false, deferred: true }; }
    f.work.askedStint = true; f.work.stint = !!yes; if (yes) f.work.stintAbs = S.year * 12 + (S.month || 1);
    recordJournal(S, yes ? `You will spend your summers at ${f.company.name}. Each completed summer earns a small early stake. There is less free time.` : `You told your parents not now. The door at ${f.company.name} stays open.`, 'family');
    return { ok: true, taken: !!yes };
  }
  f.work.askedFull += 1; f.work.lastAskYear = yes === 'defer' ? S.year - 3 : S.year;
  if (yes === 'defer') { recordJournal(S, `You asked your family to ask again in a year about the post at ${f.company.name}. The door stays open, and so does your own path meanwhile.`, 'family'); return { ok: true, taken: false, deferred: true }; }
  if (!yes) { recordJournal(S, `You chose your own path. The door at ${f.company.name} stays open.`, 'family'); return { ok: true, taken: false }; }
  if (S.career?.employed && S.career?.job) { recordJournal(S, 'You took another job first, so the family post is not taken. The door stays open.', 'family'); return { ok: false, taken: false }; }
  hireIntoJob(S, companyPost(S, f), { partTimeOnly: false }, {});
  /* v2.45.x — at the family company your boss is the parent who runs it, so
     work events name your mother or father, not a generated manager. */
  const dadP = S.people?.[S.relations?.fatherId], momP = S.people?.[S.relations?.motherId];
  const ownerP = (dadP?.alive && dadP) || (momP?.alive && momP) || null;
  if (ownerP && S.career?.job) S.career.job.bossId = ownerP.id;
  f.work.fullSince = S.year; f.work.hiredAbs = S.year * 12 + (S.month || 1); f.work.stint = false;
  recordJournal(S, `You joined ${f.company.name} full time. Each completed year you work there earns service shares, prorated by the months worked.`, 'career');
  return { ok: true, taken: true };
}

/* --- Your own door: a seed gift when the player starts their own company (wealthy tiers) ---
   One time, the family backs it with cash from the fund. Declining costs nothing and changes no warmth. */
function seedAmount(S, f) {
  const usd = { upper_middle: [5e3, 10e3], wealthy: [50e3, 100e3], very_wealthy: [1e6, 5e6] }[f.tier];
  const x = usd[0] + hash01(S, 77) * (usd[1] - usd[0]);
  return Math.round(fortuneLocal(S, x));
}
export function offerSeedGift(S) {
  const f = ensureFamilyFortune(S);
  if (!f || isTightYear(f, S) || f.seedDone || f.seedOffer || (f.seedRetryYear && S.year < f.seedRetryYear)) return null;
  if ((S.player?.age ?? 0) < 19 || !(S.career?.businesses || []).some(b => b && !b.dead)) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null; /* wait for a quiet month */
  const room = Math.round(f.fundLocal * 0.5);
  const amount = Math.min(seedAmount(S, f), room, Math.round(giftRoom(f, S) + 0));
  if (amount <= 0) return null;
  f.seedOffer = { amount, year: S.year };
  queueScene(S, buildSeedScene(S), true);
  return f.seedOffer;
}
export function buildSeedScene(S) {
  const f = S.familyFortune, o = f?.seedOffer;
  if (!o) return null;
  return {
    key: 'family_seed', category: 'family', title: 'Your own door',
    text: `You have started a company of your own. Your family hears about it and offers ${formatMoney(fortuneInPlayerMoney(S, o.amount, f), S.country)} to help your company start, a one-time gift from the family fund. It goes into the company's reserve, not your personal cash, and clears any unpaid company bills first. It is a gift, with no strings. Taking your own path changes nothing between you and them.`,
    choices: [
      { label: `Accept ${formatMoney(fortuneInPlayerMoney(S, o.amount, f), S.country)} to start`, effect: st => resolveSeed(st, true) },
      { label: 'Thank them and do it on your own', effect: st => resolveSeed(st, false) },
      { label: `Accept half, ${formatMoney(fortuneInPlayerMoney(S, Math.round(o.amount / 2), f), S.country)}, and prove the rest yourself`, effect: st => resolveSeed(st, true, 0.5) }
    ]
  };
}
export function resolveSeed(S, take, fraction = 1) {
  const f = S.familyFortune, o = f?.seedOffer;
  if (!o) return null;
  f.seedOffer = null;
  if (!take) { f.seedDone = true; recordJournal(S, 'You thanked your family for the offer and are building your company on your own. They are proud, and the door stays open.', 'family'); return { ok: true, taken: false }; }
  /* Re-check both limits at the moment of acceptance: the fund and this year's gift room, so pending choices cannot stack past the cap. */
  const amt = Math.min(Math.round(o.amount * fraction), Math.round(f.fundLocal), Math.round(giftRoom(f, S)));
  if (amt <= 0) { f.seedRetryYear = S.year + 1; recordJournal(S, 'Your family wanted to back your company, but they cannot give it this year: the fund is committed to other gifts or is too low. Nothing was paid. They will raise it again later.', 'family'); return { ok: false, taken: false, reason: 'no room' }; }
  if (amt < Math.round(o.amount * fraction)) recordJournal(S, `The family can give only part of what it offered this year: ${formatMoney(fortuneInPlayerMoney(S, amt, f), S.country)} instead of ${formatMoney(fortuneInPlayerMoney(S, o.amount, f), S.country)}.`, 'family');
  f.seedDone = true;
  spend(f, amt); f.yearGifts += amt;
  /* The gift is company money: it lands in the newest live company's
     reserve (clearing its unpaid bills first), never in personal cash.
     An ordinary business with no reserve keeps it as company cash. */
  const paid = fortuneInPlayerMoney(S, amt, f);
  const biz = [...(S.career?.businesses || [])].reverse().find(b => b && !b.dead);
  let arrearsPaid = 0, reserveAfter = null;
  if (biz) {
    const book = biz.figuresCurrency || biz.country || S.country;
    const inBook = Math.round(convertCurrency(paid, S.country, book, S.year));
    const pot = biz.tech || biz.enterprise || null;
    if (pot) {
      arrearsPaid = Math.min(Math.max(0, Math.round(Number(pot.arrears) || 0)), inBook);
      pot.arrears = Math.max(0, Math.round(Number(pot.arrears) || 0)) - arrearsPaid;
      pot.reserve = Math.max(0, Math.round(Number(pot.reserve) || 0)) + (inBook - arrearsPaid);
      reserveAfter = pot.reserve;
    } else {
      biz.retainedCash = Math.max(0, Math.round(Number(biz.retainedCash) || 0)) + inBook;
      reserveAfter = biz.retainedCash;
    }
    recordLedgerEntry(S, paid, `Seed gift from your family into ${biz.name}'s reserve`, 'family', 'business', 0);
  } else {
    walletMove(S, paid, 'Seed gift from your family', 'family');
  }
  addGrant(f, S, 'seed', paid, 'starting money for your own company');
  recordJournal(S, biz
    ? `Your family put ${formatMoney(paid, S.country)} behind ${biz.name}. It went into the company's reserve, not your personal cash${arrearsPaid > 0 ? `; ${formatMoney(convertCurrency(arrearsPaid, biz.figuresCurrency || biz.country || S.country, S.country, S.year), S.country)} of it cleared unpaid company bills first` : ''}, and the reserve now holds ${formatMoney(convertCurrency(reserveAfter, biz.figuresCurrency || biz.country || S.country, S.country, S.year), S.country)}. It is a gift, not a loan.`
    : `Your family put ${formatMoney(paid, S.country)} behind your own company. It is a gift, not a loan.`, 'family');
  return { ok: true, taken: true, amount: paid, businessId: biz?.id || null, arrearsPaid, reserveAfter };
}

/* --- Upper middle: help with the deposit on a first home -----------------
   20-40% of the deposit-size price of an entry home, one time, between 24 and 30 and only while the player owns no property. */
export function offerDepositHelp(S) {
  const f = ensureFamilyFortune(S);
  if (!f || isTightYear(f, S) || f.tier !== 'upper_middle' || f.depositDone || f.depositOffer || (f.depositRetryYear && S.year < f.depositRetryYear)) return null;
  const age = S.player?.age ?? 0;
  if (age < 24 || age > 30) return null;
  if ((S.housing?.properties || []).length) { f.depositDone = true; return null; }
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  const list = getHousingFor(S.country, S.year).map(h => Math.round(eraLocalHouseCost(h.price2026, S.country, S.year))).filter(x => x > 0).sort((a, b) => a - b);
  if (!list.length) return null;
  const entry = list[Math.floor(list.length * 0.25)];
  const pct = 0.2 + hash01(S, 83) * 0.2;
  const amount = Math.min(playerMoneyInFortune(S, Math.round(entry * 0.2 * pct), f), Math.round(f.fundLocal * 0.25), Math.round(giftRoom(f, S)));
  if (amount <= 0) return null;
  f.depositOffer = { amount, entryPrice: entry, pct: Math.round(fortuneInPlayerMoney(S, amount, f) / (entry * 0.2) * 100), year: S.year }; /* shown share is the real amount over the real deposit, even when the fund caps it */
  queueScene(S, buildDepositScene(S), true);
  return f.depositOffer;
}
export function buildDepositScene(S) {
  const f = S.familyFortune, o = f?.depositOffer;
  if (!o) return null;
  return {
    key: 'family_deposit', category: 'family', title: 'Help with a deposit',
    text: `Your parents know a first home is a big step. They offer ${formatMoney(fortuneInPlayerMoney(S, o.amount, f), S.country)} toward the deposit, about ${o.pct}% of what a deposit would be on an entry-level home (around ${aboutMoney(o.entryPrice, S.country)}). It is a gift from the family fund. You decide when and what to buy.`,
    choices: [
      { label: `Accept ${formatMoney(fortuneInPlayerMoney(S, o.amount, f), S.country)} for a deposit`, effect: st => resolveDeposit(st, true) },
      { label: 'Not now, thank them', effect: st => resolveDeposit(st, false) },
      { label: `Accept half, ${formatMoney(fortuneInPlayerMoney(S, Math.round(o.amount / 2), f), S.country)}, and save the rest yourself`, effect: st => resolveDeposit(st, true, 0.5) }
    ]
  };
}
export function resolveDeposit(S, take, fraction = 1) {
  const f = S.familyFortune, o = f?.depositOffer;
  if (!o) return null;
  f.depositOffer = null;
  if (!take) { f.depositDone = true; recordJournal(S, 'You thanked your parents and said you will save for the deposit yourself.', 'family'); return { ok: true, taken: false }; }
  const amt = Math.min(Math.round(o.amount * fraction), Math.round(f.fundLocal), Math.round(giftRoom(f, S)));
  if (amt <= 0) { f.depositRetryYear = S.year + 1; recordJournal(S, 'Your parents wanted to help with a deposit, but they cannot this year: the family money is committed to other gifts or is too low. Nothing was paid. They will offer again if they can.', 'family'); return { ok: false, taken: false, reason: 'no room' }; }
  if (amt < Math.round(o.amount * fraction)) recordJournal(S, `Your parents can give only part of what they offered this year: ${formatMoney(fortuneInPlayerMoney(S, amt, f), S.country)} instead of ${formatMoney(fortuneInPlayerMoney(S, o.amount, f), S.country)}.`, 'family');
  f.depositDone = true;
  spend(f, amt); f.yearGifts += amt;
  const paid = payFromFortune(S, f, amt, 'Family help with a home deposit');
  addGrant(f, S, 'deposit', paid, 'toward a first home deposit');
  recordJournal(S, `Your parents gave you ${formatMoney(paid, S.country)} toward a home deposit.`, 'family');
  return { ok: true, taken: true, amount: paid };
}

/* --- The big ask (rare, adult): startup capital or a house -------------------
   Rare, tied to the player's real situation (no property -> a house; no company -> startup money). The answer is a real yes, part or no from the
   actual fund, this year's gift room, the tight-year state and the parent's real feelings, and the reason is shown. Asking never costs warmth. */
function bigAskParent(S) {
  const ids = [S.relations?.motherId, S.relations?.fatherId].filter(Boolean);
  return ids.map(id => S.people?.[id]).find(x => x && x.alive) || null;
}
function bigAskWant(S, f, kind) {
  if (kind === 'house') {
    const list = getHousingFor(S.country, S.year).map(h => Math.round(eraLocalHouseCost(h.price2026, S.country, S.year))).filter(x => x > 0).sort((a, b) => a - b);
    if (!list.length) return 0;
    return playerMoneyInFortune(S, Math.round(list[Math.floor(list.length * 0.4)] * 0.5), f);
  }
  const usd = { upper_middle: 25e3, wealthy: 250e3, very_wealthy: 5e6 }[f.tier] || 0;
  return Math.round(fortuneLocal(S, usd));
}
export function offerBigAsk(S) {
  const f = ensureFamilyFortune(S);
  if (!f || f.bigAskOffer) return null;
  const age = S.player?.age ?? 0;
  if (age < 24 || age > 45 || !bigAskParent(S)) return null;
  if (f.bigAskYear != null && S.year - f.bigAskYear < 4) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  const hasProp = (S.housing?.properties || []).length > 0;
  const hasCo = (S.career?.businesses || []).some(b => b && !b.dead);
  const kind = !hasProp ? 'house' : (!hasCo ? 'startup' : null);
  if (!kind) return null;
  if (hash01(S, 191 + (S.month || 1)) > 0.03) return null; /* rare: about one month in thirty */
  const want = bigAskWant(S, f, kind);
  if (want <= 0) return null;
  f.bigAskOffer = { kind, want, year: S.year };
  queueScene(S, buildBigAskScene(S), true);
  return f.bigAskOffer;
}
export function buildBigAskScene(S) {
  const f = S.familyFortune, o = f?.bigAskOffer;
  if (!o) return null;
  const par = bigAskParent(S);
  const what = o.kind === 'house' ? `a house of your own. About ${aboutMoney(fortuneInPlayerMoney(S, o.want, f), S.country)} would make a real difference` : `a business of your own. About ${aboutMoney(fortuneInPlayerMoney(S, o.want, f), S.country)} would get it started`;
  return {
    key: 'family_bigask', category: 'family', title: 'A big question',
    text: `You have been thinking about ${what}. ${par ? par.firstName : 'Your parent'} would be the one to ask. It is a real question: the answer depends on what the family can spare this year and how ${par ? par.firstName : 'they'} feel${par ? 's' : ''} about it. Asking will not change how they see you.`,
    choices: [
      { label: `Ask for about ${aboutMoney(fortuneInPlayerMoney(S, o.want, f), S.country)}`, effect: st => resolveBigAsk(st, true) },
      { label: 'Not now', effect: st => resolveBigAsk(st, false) },
      { label: `Ask for about half, ${aboutMoney(fortuneInPlayerMoney(S, Math.round(o.want / 2), f), S.country)}, and carry the rest yourself`, effect: st => resolveBigAsk(st, true, 0.5) }
    ]
  };
}
export function resolveBigAsk(S, ask, fraction = 1) {
  const f = S.familyFortune, o = f?.bigAskOffer;
  if (!o) return null;
  f.bigAskOffer = null;
  f.bigAskYear = S.year;
  if (!ask) { recordJournal(S, 'You decided not to bring it up with your family yet.', 'family'); return { ok: true, asked: false }; }
  const p = bigAskParent(S);
  const why = (msg) => { recordJournal(S, msg, 'family'); return { ok: false, asked: true, msg }; };
  if (!p) return why('There was no one to ask any more.');
  if (isTightYear(f, S)) return why(`${p.firstName} said it is a tight year for the family company and they cannot take on something this big now. Asking cost you nothing with them.`);
  const rel = p.rel || {}, tr = p.traits || {};
  const will = (rel.affection || 0) * 0.45 + (rel.trust || 0) * 0.35 + (tr.warmth || 0) * 0.25 - (rel.resentment || 0) * 0.6 - (tr.materialism || 0) * 0.2;
  if (will < 50) return why(`${p.firstName} listened and said no this time. It was about the request, not about you. Asking did not change how they feel.`);
  const share = Math.round(f.fundLocal * 0.2); /* no single ask takes more than a fifth of the fund */
  const room = Math.round(giftRoom(f, S));
  const want = Math.round(o.want * fraction);
  const amt = Math.min(want, share, room, Math.round(f.fundLocal));
  if (amt <= 0) return why(`${p.firstName} would like to help, but the family fund is committed to other gifts this year. Nothing was paid.`);
  spend(f, amt); f.yearGifts += amt;
  const paid = payFromFortune(S, f, amt, `Help from ${p.fullName} for ${o.kind === 'house' ? 'a house' : 'a business'}`);
  addGrant(f, S, 'bigask', paid, o.kind === 'house' ? 'toward a house' : 'startup capital');
  const full = amt >= want;
  const msg = full ? `${p.firstName} said yes and gave you ${formatMoney(paid, S.country)}.` : `${p.firstName} could give ${formatMoney(paid, S.country)} of the ${formatMoney(fortuneInPlayerMoney(S, want, f), S.country)} you asked for. That is what the fund can spare without leaving the family short.`;
  recordJournal(S, msg, 'family');
  return { ok: true, asked: true, amount: paid, full, msg };
}

/* --- The sibling venture (18+): a brother or sister invites you to co-invest ------------
   Your own money goes in and is locked for three years. The outcome is shared and not promised (half back up to double, fixed when it matures).
   Working it together makes you closer either way. Passing changes nothing. */
const VENTURE_MONTHS = 36;
function ventureStake(S, f) {
  const cash = Number(S.money?.cash) || 0;
  const cap = fortuneInPlayerMoney(S, Math.round(fortuneLocal(S, { upper_middle: 8e3, wealthy: 40e3, very_wealthy: 250e3 }[f.tier] || 0)), f);
  return Math.min(Math.round(cash * 0.15), cap);
}
export function offerSiblingVenture(S) {
  const f = ensureFamilyFortune(S);
  if (!f || f.ventureOffer || f.venture) return null;
  const age = S.player?.age ?? 0;
  if (age < 20 || age > 45) return null;
  if (f.ventureYear != null && S.year - f.ventureYear < 4) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  const sibs = aliveSiblings(S).filter(id => { const q = S.people[id]; return (q.birthYear != null ? S.year - q.birthYear : (q.age ?? 99)) >= 18; });
  if (!sibs.length || hash01(S, 233 + (S.month || 1)) > 0.03) return null;
  const sib = S.people[sibs[Math.floor(hash01(S, 239) * sibs.length)]];
  const stake = ventureStake(S, f);
  if (stake <= 0 || (Number(S.money?.cash) || 0) < stake * 3) return null; /* only offered when you can afford to lock it away */
  f.ventureOffer = { sibId: sib.id, stake, year: S.year };
  queueScene(S, buildVentureScene(S), true);
  return f.ventureOffer;
}
export function buildVentureScene(S) {
  const f = S.familyFortune, o = f?.ventureOffer;
  const sib = o && S.people?.[o.sibId];
  if (!sib) return null;
  return {
    key: 'family_venture', category: 'family', title: `${sib.firstName}'s venture`,
    text: `${sib.firstName} is starting a project and asks you to put in ${formatMoney(o.stake, S.country)} of your own money. It would be locked for three years and the result is shared: you could get back as little as half or as much as double. Either way you would have worked on something together. If you pass, nothing changes between you.`,
    choices: [
      { label: `Put in ${formatMoney(o.stake, S.country)}`, effect: st => resolveVenture(st, true) },
      { label: 'Pass, wish them well', effect: st => resolveVenture(st, false) },
      { label: `Put in half, ${formatMoney(Math.round(o.stake / 2), S.country)}, and keep the rest liquid`, effect: st => resolveVenture(st, true, 0.5) }
    ]
  };
}
export function resolveVenture(S, join, fraction = 1) {
  const f = S.familyFortune, o = f?.ventureOffer;
  if (!o) return null;
  f.ventureOffer = null; f.ventureYear = S.year;
  const sib = S.people?.[o.sibId];
  if (!join || !sib) { recordJournal(S, `You passed on ${sib ? sib.firstName + "'s" : 'the'} venture. They understood.`, 'family'); return { ok: true, joined: false }; }
  const stake = Math.round(o.stake * fraction);
  if ((Number(S.money?.cash) || 0) < stake) { recordJournal(S, `You could not put in the money for ${sib.firstName}'s venture after all. Nothing was paid.`, 'family'); return { ok: false, joined: false, reason: 'no cash' }; }
  walletMove(S, -stake, `Co-invested in ${sib.fullName}'s venture`, 'family');
  f.venture = { sibId: o.sibId, stake, dueAbs: S.year * 12 + (S.month || 1) + VENTURE_MONTHS };
  recordJournal(S, `You put ${formatMoney(stake, S.country)} into ${sib.fullName}'s venture. It is locked for three years.`, 'family');
  return { ok: true, joined: true };
}
export function checkVentureMaturity(S, f) {
  const v = f?.venture;
  if (!v || S.year * 12 + (S.month || 1) < v.dueAbs) return null;
  f.venture = null;
  const sib = S.people?.[v.sibId];
  const mult = Math.round((0.5 + hash01(S, 241 + v.dueAbs) * 1.5) * 100) / 100;
  const back = Math.round(v.stake * mult);
  walletMove(S, back, `Return from ${sib ? sib.fullName : 'the'} venture`, 'family');
  if (sib) { sib.rel = sib.rel || {}; sib.rel.affection = Math.min(100, (sib.rel.affection || 0) + 4); sib.rel.trust = Math.min(100, (sib.rel.trust || 0) + 3); }
  recordJournal(S, `${sib ? sib.firstName + "'s" : 'The'} venture ran its three years. You got back ${formatMoney(back, S.country)} of the ${formatMoney(v.stake, S.country)} you put in (${mult < 1 ? 'a loss' : 'a gain'}). Working on it together brought you closer.`, 'family');
  return { back, mult };
}

/* --- The succession talk: after the estate is settled the company belongs to the children in equal parts. What happens next is a real family conversation.
   Keep it together (nothing changes), buy your siblings out to lead it (each sibling must agree; you pay their stake in cash), or propose selling it and splitting
   the proceeds (every sibling must agree; a sale costs 4%). A sibling who says no is not angry: they simply decline, but being pressed costs a little warmth. */
const SALE_COST = 0.04;
/* The talk is delivered in the first quiet month: a busy scene at settlement only delays it, never loses it. */
function talkInPlay(S) { const k = x => x && x.key === 'family_succession'; return k(S.activeScene) || (S.sceneQueue || []).some(k); }
export function deliverSuccessionTalk(S, f) {
  if (!f?.successionTalk || !f.company || f.company.sold || talkInPlay(S)) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  redistributeDeadStakes(S, f);
  if (!talkOwners(S, f).length) { f.successionTalk = null; f.successionTalkDone = true; return null; } /* nobody left to talk to */
  queueScene(S, buildSuccessionScene(S), true);
  return true;
}
/* A holder who has died (a sibling) is settled once, in the monthly tick or whenever the talk is built, using the game's NPC heir rule (companyEstate.inheritNpcCompanies):
   their living children (people whose parentIds include them) inherit the stake in equal parts and hold it as owners (dividends, buyout and sale all reach them). With no living child it passes to the other living owners in equal parts, as civil probate does for siblings. Idempotent: a settled holder has 0%. */
export function deadHolderPct(S, f) {
  if (!f?.own) return 0;
  return r6(Object.keys(f.own.siblings || {}).filter(id => !S.people?.[id]?.alive).reduce((a, id) => a + (f.own.siblings[id] || 0), 0)
    + Object.entries(heirStakesOf(S, f)).filter(([id]) => !S.people?.[id]?.alive).reduce((a, [, pct]) => a + pct, 0));
}
export function redistributeDeadStakes(S, f) {
  if (!f?.own || !f.company || f.company.sold) return 0;
  let moved = 0;
  const heirStakes = heirStakesOf(S, f);
  /* Both holder maps settle the same way: a dead sibling holder and a
     dead non-sibling heir holder alike. Children hold in the map the
     stake came from (a sibling's child in siblings, an heir's child in
     heirStakes), unless they are the player or a sibling themselves. */
  for (const [map, isHeirMap] of [[f.own.siblings, false], [heirStakes, true]]) {
    for (const id of Object.keys(map)) {
      const pct = map[id] || 0;
      if (pct <= 0 || S.people?.[id]?.alive) continue;
      const heirs = Object.values(S.people || {}).filter(q => q && q.alive && (q.parentIds || []).includes(id)).map(q => q.id);
      map[id] = 0;
      const first = S.people[id]?.firstName || (isHeirMap ? 'an heir' : 'a sibling');
      if (heirs.length) {
        const each = r6(pct / heirs.length);
        heirs.forEach((h, i) => {
          const amt = each + (i === 0 ? pct - each * heirs.length : 0);
          if (h === 'player') f.own.player = r6(f.own.player + amt);
          else if (!isHeirMap || (S.relations?.siblingIds || []).includes(h)) f.own.siblings[h] = r6((f.own.siblings[h] || 0) + amt);
          else heirStakes[h] = r6((heirStakes[h] || 0) + amt);
        });
        recordJournal(S, `The ${pct}% of ${f.company.name} held by ${first} who has died passed to ${heirs.length === 1 ? 'their child' : 'their children'}.`, 'family');
      } else {
        const livingSibs = Object.keys(f.own.siblings).filter(k => (f.own.siblings[k] || 0) > 0 && S.people?.[k]?.alive);
        const livingHeirs = Object.keys(heirStakes).filter(k => (heirStakes[k] || 0) > 0 && S.people?.[k]?.alive);
        const each = r6(pct / (1 + livingSibs.length + livingHeirs.length));
        f.own.player = r6(f.own.player + each + (pct - each * (1 + livingSibs.length + livingHeirs.length)));
        for (const l of livingSibs) f.own.siblings[l] = r6(f.own.siblings[l] + each);
        for (const l of livingHeirs) heirStakes[l] = r6(heirStakes[l] + each);
        recordJournal(S, `${S.people[id]?.firstName || (isHeirMap ? 'An heir' : 'A sibling')} left no children, so their ${pct}% of ${f.company.name}, worth about ${aboutMoney(fortuneInPlayerMoney(S, Math.round(companyValue(f) * pct / 100), f), S.country)}, passed in equal parts to you and the other living owners.`, 'family');
      }
      moved += pct;
    }
  }
  if (moved > 0) { syncHeirAggregate(f); f.shares = { pct: f.own.player, since: f.shares?.since || S.year }; }
  return moved;
}
function sibWilling(p) { const r = p.rel || {}; return (r.affection || 0) * 0.5 + (r.trust || 0) * 0.4 - (r.resentment || 0) * 0.6 >= 40; }
function talkSibs(S, f) { return Object.keys(f.own.siblings || {}).filter(id => (f.own.siblings[id] || 0) > 0 && S.people?.[id]?.alive); }
/* Every living owner besides you sits at this table, sibling or not:
   a non-sibling heir who holds a stake by the inheritance law is
   asked, can refuse a sale, and is offered the buy-out like anyone
   else. Before this they were paid in a sale they never agreed to,
   and with no sibling at all the talk never happened. */
function talkOwners(S, f) {
  const sibIds = talkSibs(S, f);
  const heirIds = Object.entries(heirStakesOf(S, f)).filter(([id, pct]) => pct > 0 && S.people?.[id]?.alive && !sibIds.includes(id)).map(([id]) => id);
  return [
    ...sibIds.map(id => ({ id, sibling: true, pct: f.own.siblings[id], map: f.own.siblings })),
    ...heirIds.map(id => ({ id, sibling: false, pct: heirStakesOf(S, f)[id], map: heirStakesOf(S, f) }))
  ];
}
function equalParts(S, f) { const v = [f.own.player, ...talkSibs(S, f).map(id => f.own.siblings[id]), ...Object.entries(heirStakesOf(S, f)).filter(([id, pct]) => pct > 0 && S.people?.[id]?.alive).map(([, pct]) => pct)]; return deadHolderPct(S, f) === 0 && Math.max(...v) - Math.min(...v) < 0.01; }
export function buyoutCost(S) {
  const f = S.familyFortune; if (!f?.own) return 0;
  return fortuneInPlayerMoney(S, Math.round(talkOwners(S, f).reduce((a, o) => a + companyValue(f) * o.pct / 100, 0)), f);
}
export function buildSuccessionScene(S) {
  const f = S.familyFortune;
  if (!f?.successionTalk || !f.company) return null;
  redistributeDeadStakes(S, f);
  const sibIds = talkSibs(S, f);
  const owners = talkOwners(S, f);
  const heirs = owners.filter(o => !o.sibling);
  const n = sibIds.length;
  const who = [n ? (n === 1 ? 'your sibling' : 'your ' + n + ' siblings') : null,
    ...heirs.map(o => S.people[o.id].fullName || S.people[o.id].firstName)].filter(Boolean).join(' and ');
  const sibPct = r6(sibIds.reduce((a, id) => a + f.own.siblings[id], 0));
  const shares = equalParts(S, f) ? ' in equal parts'
    : `: you hold ${f.own.player}%, worth about ${aboutMoney(fortuneInPlayerMoney(S, Math.round(companyValue(f) * f.own.player / 100), f), S.country)}${n ? `, and your siblings hold ${sibPct}%, worth about ${aboutMoney(fortuneInPlayerMoney(S, Math.round(companyValue(f) * sibPct / 100), f), S.country)}, between them` : ''}${deadHolderPct(S, f) > 0 ? `, and ${deadHolderPct(S, f)}% stays with the family of a sibling who has died` : ''}${heirs.length ? `, and ${heirs.map(o => `${S.people[o.id].fullName || S.people[o.id].firstName} holds ${r6(o.pct)}%, worth about ${aboutMoney(fortuneInPlayerMoney(S, Math.round(companyValue(f) * o.pct / 100), f), S.country)}`).join(' and ')} by the inheritance law` : ''}`;
  return {
    key: 'family_succession', category: 'family', title: `The future of ${f.company.name}`,
    text: `With your parents gone, ${f.company.name} belongs to you and ${who}${shares}. You sit down together to decide what comes next. Keeping it as it is changes nothing. Leading it alone means buying them out, about ${aboutMoney(buyoutCost(S), S.country)} in cash if everyone agrees. Selling it and splitting the money costs ${Math.round(SALE_COST * 100)}% in fees and needs every one of you to agree.`,
    choices: [
      { label: 'Keep it together as it is', effect: st => resolveSuccessionTalk(st, 'keep') },
      { label: heirs.length ? `Offer to buy the other owners out (${formatMoney(buyoutCost(S), S.country)})` : `Offer to buy your siblings out (${formatMoney(buyoutCost(S), S.country)})`, effect: st => resolveSuccessionTalk(st, 'lead') },
      { label: 'Propose selling it and splitting the money', effect: st => resolveSuccessionTalk(st, 'sell') }
    ]
  };
}
export function resolveSuccessionTalk(S, how) {
  const f = S.familyFortune;
  if (!f?.successionTalk) return null;
  redistributeDeadStakes(S, f);
  f.successionTalk = null; f.successionTalkDone = true;
  const name = f.company?.name || 'the company';
  const sibIds = talkSibs(S, f);
  const owners = talkOwners(S, f);
  const hasHeirs = owners.some(o => !o.sibling);
  const withWhom = hasHeirs ? 'the other owners' : 'your siblings';
  const press = (ids) => { for (const id of ids) { const q = S.people[id]; q.rel = q.rel || {}; q.rel.affection = Math.max(0, (q.rel.affection || 0) - 4); } };
  if (how === 'keep' || !owners.length) { recordJournal(S, equalParts(S, f) ? `You agreed with ${withWhom} to keep ${name} together, in equal parts.` : `You agreed with ${withWhom} to keep ${name} together as it is: you hold ${f.own.player}%, worth about ${aboutMoney(fortuneInPlayerMoney(S, Math.round(companyValue(f) * f.own.player / 100), f), S.country)}.`, 'family'); return { ok: true, how: 'keep' }; }
  const no = owners.filter(o => !sibWilling(S.people[o.id]));
  const noIds = no.map(o => o.id);
  if (how === 'lead') {
    const yes = owners.filter(o => !noIds.includes(o.id));
    let bought = 0, paid = 0, stopped = false;
    for (const o of yes) {
      const costFortune = Math.round(companyValue(f) * o.pct / 100);
      const cost = fortuneInPlayerMoney(S, costFortune, f);
      if ((Number(S.money.cash) || 0) < cost) { stopped = true; continue; }
      walletMove(S, -cost, `Bought out ${S.people[o.id].fullName}'s share of ${name}`, 'family');
      const q = S.people[o.id]; q.career = q.career || {}; q.career.savingsLocal = (Number(q.career.savingsLocal) || 0) + Math.round(convertCurrency(costFortune, fortuneCountryOf(S, f), q.residenceCountry || S.country, S.year));
      f.own.player = r6(f.own.player + o.pct); o.map[o.id] = 0; bought++; paid += cost;
    }
    syncHeirAggregate(f);
    f.shares = { pct: f.own.player, since: f.shares?.since || S.year };
    press(noIds);
    const ctl = f.own.player > 50;
    const boughtWord = hasHeirs ? `${bought} other owner${bought > 1 ? 's' : ''}` : `${bought} sibling${bought > 1 ? 's' : ''}`;
    const refusedWord = hasHeirs ? (no.length === 1 ? 'One owner' : no.length + ' owners') : (no.length === 1 ? 'One sibling' : no.length + ' siblings');
    recordJournal(S, `${bought ? `You bought out ${boughtWord} for ${formatMoney(paid, S.country)}. You now hold ${Math.round(f.own.player * 10) / 10}% of ${name}${ctl ? ' and lead it' : ', not enough for control'}.` : `Nobody sold you their share of ${name}.`}${no.length ? ` ${refusedWord} turned you down and it cost a little warmth.` : ''}${stopped ? ' You could not afford every share.' : ''}`, 'family');
    return { ok: true, how: 'lead', bought, paid, control: ctl };
  }
  /* sell: everyone must agree, sibling or not */
  if (no.length) { press(noIds); recordJournal(S, `You proposed selling ${name}. ${hasHeirs ? (no.length === 1 ? `${S.people[no[0].id].fullName || S.people[no[0].id].firstName}` : 'Some of the other owners') : (no.length === 1 ? 'One of your siblings' : 'Some of your siblings')} would not agree, so it stays in the family. It cost a little warmth.`, 'family'); return { ok: true, how: 'sell', sold: false }; }
  const value = companyValue(f), net = Math.round(value * (1 - SALE_COST));
  let mine = 0;
  for (const id of sibIds) { const q = S.people[id]; const amt = Math.round(net * f.own.siblings[id] / 100); q.career = q.career || {}; q.career.savingsLocal = (Number(q.career.savingsLocal) || 0) + Math.round(convertCurrency(amt, fortuneCountryOf(S, f), q.residenceCountry || S.country, S.year)); f.own.siblings[id] = 0; }
  /* A non-sibling heir holder is paid their share of the sale like
     every other owner; only a holder who is not alive, or an old
     aggregate with no holder recorded, is stray. */
  const heirStakes = heirStakesOf(S, f);
  const unidentifiedHeirPct = Math.max(0, (f.own.heirs || 0) - Object.values(heirStakes).reduce((a, b) => a + b, 0));
  for (const [id, pct] of Object.entries(heirStakes)) {
    if (!(pct > 0) || !S.people?.[id]?.alive) continue;
    const q = S.people[id]; const amt = Math.round(net * pct / 100);
    q.career = q.career || {}; q.career.savingsLocal = (Number(q.career.savingsLocal) || 0) + Math.round(convertCurrency(amt, fortuneCountryOf(S, f), q.residenceCountry || S.country, S.year));
    heirStakes[id] = 0;
    recordJournal(S, `${q.fullName || q.firstName} received ${formatMoney(fortuneInPlayerMoney(S, amt, f), S.country)} for their ${r6(pct)}% of ${name} in the sale.`, 'family');
  }
  let stray = 0; /* safety: any holder left who is not alive (settlement normally clears them) goes to you, never deleted */
  for (const id of Object.keys(f.own.siblings || {})) { if (sibIds.includes(id)) continue; stray += f.own.siblings[id] || 0; f.own.siblings[id] = 0; }
  for (const id of Object.keys(heirStakes)) { stray += heirStakes[id] || 0; heirStakes[id] = 0; }
  stray += unidentifiedHeirPct;
  f.own.player = r6((f.own.player || 0) + stray);
  mine = Math.round(net * f.own.player / 100);
  f.own.player = 0; f.own.pool = 0; f.own.parents = 0; f.own.heirs = 0; f.own.outside = 0; f.companyLocal = 0; f.company.sold = true; f.company.soldYear = S.year; f.yearlyInflowLocal = 0; f.baseInflowLocal = 0; f.yearDividend = 0; f.yearState = null; f.shares = { pct: 0, since: S.year }; sync(f); syncSiblingStanding(S, f);
  const minePaid = mine > 0 ? payFromFortune(S, f, mine, `Your share of the sale of ${name}`) : 0;
  if (S.career?.employed && S.career?.job?.employer === name) { S.career.job = null; S.career.employed = false; }
  addGrant(f, S, 'sale', minePaid, `sale of ${name}`);
  recordJournal(S, `${name} was sold. After ${Math.round(SALE_COST * 100)}% in fees your part was ${formatMoney(minePaid, S.country)}. The company, and any job there, is gone.`, 'family');
  return { ok: true, how: 'sell', sold: true, mine: minePaid };
}


/* --- Introductions (event 10, own-way path): the family opens a door to a first real customer ---------------
   Once you own a product or service company with an active line, a family friend at a partner firm becomes a customer: a real signed order in your own contract book
   (same shape, deposit and penalty as any customer contract, at the line's normal price). The family adds no money and no discount. Declining costs nothing. */
function introTarget(S) {
  for (const b of (S.career?.businesses || [])) {
    if (!b || b.dead || !b.enterprise || !b.catalog || b.inputs?.metered) continue;
    const item = (b.catalog.items || []).find(i => i.active); if (item) return { b, item };
  }
  return null;
}
export function offerIntroduction(S) {
  const f = ensureFamilyFortune(S);
  if (!f || f.introDone || f.introOffer || f.seedOffer || isTightYear(f, S)) return null;
  if ((S.player?.age ?? 0) < 19 || S.activeScene || (S.sceneQueue || []).length) return null;
  const t = introTarget(S); if (!t) return null;
  const { b, item } = t;
  const qty = Math.max(1, Math.floor(b.enterprise.capacity * 0.25 / Math.max(0.01, item.load)));
  f.introOffer = { bizId: b.id, itemId: item.id, customer: PARTNERS[Math.floor(hash01(S, 412) * PARTNERS.length)], qty, year: S.year };
  queueScene(S, buildIntroScene(S), true);
  return f.introOffer;
}
export function buildIntroScene(S) {
  const f = S.familyFortune, o = f?.introOffer; if (!o) return null;
  const b = (S.career.businesses || []).find(x => x && x.id === o.bizId); const item = b?.catalog?.items?.find(i => i.id === o.itemId);
  if (!b || !item) return null;
  const total = o.qty * item.price;
  return {
    key: 'family_intro', category: 'family', title: 'A door opens',
    text: `A friend of your family at ${o.customer} hears about ${b.name} and offers to be your first customer: ${o.qty} x ${item.name} at your normal price, ${formatMoney(total, b.figuresCurrency || b.country || S.country)} in all. They pay a 30% deposit up front. It is a normal customer contract, with a deadline and a penalty if you cannot deliver. Your family adds nothing but the introduction.`,
    choices: [
      { label: 'Take the order', effect: st => resolveIntroduction(st, true) },
      { label: 'Thank them and find customers yourself', effect: st => resolveIntroduction(st, false) },
      { label: `Take a half order first, ${Math.max(1, Math.floor(o.qty / 2))} x ${item.name}, and prove you can deliver`, effect: st => resolveIntroduction(st, true, 0.5) }
    ]
  };
}
export function resolveIntroduction(S, yes, fraction = 1) {
  const f = S.familyFortune, o = f?.introOffer; if (!o) return null;
  const b = (S.career.businesses || []).find(x => x && x.id === o.bizId); const item = b?.catalog?.items?.find(i => i.id === o.itemId);
  f.introOffer = null; f.introDone = true;
  if (!yes || !b || !item) { recordJournal(S, 'You thanked your family friend and chose to find customers yourself.', 'family'); return { ok: true, taken: false }; }
  b.contracts ??= { orders: [], serial: 0, lastMonth: null };
  const c = b.contracts, now = S.year * 12 + S.month, quantity = Math.max(1, Math.floor(o.qty * fraction)), price = item.price, total = quantity * price, deposit = Math.floor(total * 0.3);
  c.serial++;
  c.orders.push({ id: b.id + '_contract_' + c.serial, customer: o.customer, itemId: item.id, name: item.name, quantity, price, total, deposit, escrow: deposit, accepted: now, due: now + Math.max(2, (item.cycle || 1) + 1), load: item.load, months: Math.max(1, item.cycle || 1), progress: 0, materialReady: false, status: 'backlog', penalty: Math.ceil(total * 0.1), introduced: true });
  recordJournal(S, `${o.customer} signed a contract with ${b.name} for ${quantity} x ${item.name}, through your family.`, 'business');
  return { ok: true, taken: true, orderId: b.id + '_contract_' + c.serial };
}

/* --- A hand with the wedding (wealth event: the wedding ask) -------------------------------------------
   When you are engaged and a parent is alive, the family offers to cover a share of the wedding venue from the family fund: 25% (upper middle),
   50% (wealthy) or 75% (very wealthy). These shares are a game balance choice. The pledge is paid when the wedding is actually held, on the venue you
   really chose, from the fund, inside the annual gift cap (a partial payment is explained). It is tied to the person you are engaged to. Declining costs nothing. */
const WEDDING_SHARE = { upper_middle: 0.25, wealthy: 0.5, very_wealthy: 0.75 };
export function offerWeddingHelp(S) {
  const f = ensureFamilyFortune(S);
  const eng = S.marriage?.engagement;
  if (f) { /* a pledge or offer tied to someone you are no longer engaged to (broken off, or they died) lapses, so a new engagement can be offered help */
    const stale = x => x && (!eng || eng.partnerId !== x.partnerId || !S.people?.[x.partnerId]?.alive);
    if (stale(f.weddingPledge)) f.weddingPledge = null;
    if (stale(f.weddingOffer)) { f.weddingOffer = null; if (S.activeScene?.key === 'family_wedding') S.activeScene = null; S.sceneQueue = (S.sceneQueue || []).filter(x => x?.key !== 'family_wedding'); }
  }
  if (!f || !eng || f.weddingOffer || f.weddingPledge || isTightYear(f, S) || (f.weddingDoneFor && f.weddingDoneFor === eng.partnerId)) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  const parentAlive = [S.relations?.fatherId, S.relations?.motherId].some(id => id && S.people?.[id]?.alive);
  const partner = S.people?.[eng.partnerId]; if (!parentAlive || !partner || !partner.alive) return null;
  if (f.fundLocal <= 0) return null;
  f.weddingOffer = { partnerId: eng.partnerId, share: WEDDING_SHARE[f.tier] || 0.25, year: S.year };
  queueScene(S, buildWeddingScene(S), true);
  return f.weddingOffer;
}
export function buildWeddingScene(S) {
  const f = S.familyFortune, o = f?.weddingOffer; if (!o) return null;
  const partner = S.people?.[o.partnerId]; if (!partner) return null;
  return {
    key: 'family_wedding', category: 'family', title: 'A hand with the wedding',
    text: `Your family is glad about you and ${partner.firstName}. They offer to cover ${Math.round(o.share * 100)}% of the wedding venue from the family fund, paid on the day you hold it, for the venue you choose. It counts toward what the family can give you this year, so if the fund is stretched they may only manage part. You pay the rest, as with any wedding.`,
    choices: [
      { label: 'Accept their help with the venue', effect: st => resolveWeddingHelp(st, true) },
      { label: 'Thank them, we will pay for it ourselves', effect: st => resolveWeddingHelp(st, false) },
      { label: `Accept half their share, ${Math.round(o.share * 50)}% of the venue, and carry the rest yourselves`, effect: st => resolveWeddingHelp(st, true, 0.5) }
    ]
  };
}
export function resolveWeddingHelp(S, yes, fraction = 1) {
  const f = S.familyFortune, o = f?.weddingOffer; if (!o) return null;
  f.weddingOffer = null;
  if (!yes) { f.weddingDoneFor = o.partnerId; recordJournal(S, 'You thanked your family and said you would pay for the wedding yourselves.', 'family'); return { ok: true, taken: false }; }
  f.weddingPledge = { partnerId: o.partnerId, share: o.share * fraction };
  recordJournal(S, `Your family will cover ${Math.round(o.share * fraction * 100)}% of the wedding venue.`, 'family');
  return { ok: true, taken: true };
}
/* Ordinary parents help too, from their own savings: a share of the
   venue, capped at a fifth of what they hold. One family, one answer. */
function parentsWeddingHelp(S, venueCost) {
  const parents = [S.relations?.fatherId, S.relations?.motherId]
    .map(id => S.people?.[id]).filter(x => x && x.alive);
  if (!parents.length) return { amount: 0, parents };
  const held = parents.reduce((n, x) => n + Math.max(0, convertCurrency(
    Number(x.career?.savingsLocal) || 0, x.residenceCountry || S.country, S.country, S.year)), 0);
  const share = { poor: 0.1, middle: 0.3, rich: 0.5, ultra_rich: 0.75 }[wealthClassOf(S)] ?? 0.3;
  return { amount: Math.max(0, Math.min(Math.round(venueCost * share), Math.round(held * 0.2))), parents, held };
}
/* What the family would pay right now for this venue, without paying it: the same cap and fund checks as the payment. */
export function weddingHelpQuote(S, venueCost, partnerId) {
  const f = S.familyFortune, pl = f?.weddingPledge;
  if (pl && pl.partnerId === partnerId)
    return Math.max(0, Math.min(Math.round(venueCost * pl.share), fortuneInPlayerMoney(S, Math.min(Math.round(f.fundLocal), Math.round(giftRoom(f, S))), f)));
  if (f?.weddingDoneFor && f.weddingDoneFor === partnerId) return 0;
  return parentsWeddingHelp(S, venueCost).amount;
}
/* Called by the wedding itself, before the venue is charged, so the family portion settles directly. Returns what the family really paid. */
export function payWeddingHelp(S, venueCost, partnerId) {
  const f = S.familyFortune, pl = f?.weddingPledge;
  if (!pl || pl.partnerId !== partnerId) {
    if (f?.weddingDoneFor === partnerId) return 0;
    const help = parentsWeddingHelp(S, venueCost);
    if (!(help.amount > 0)) return 0;
    let left = help.amount;
    for (const parent of help.parents) {
      const heldLocal = Math.max(0, convertCurrency(Number(parent.career?.savingsLocal) || 0,
        parent.residenceCountry || S.country, S.country, S.year));
      const part = help.held > 0 ? Math.min(left, Math.round(help.amount * heldLocal / help.held)) : 0;
      if (part > 0) {
        parent.career.savingsLocal = Math.max(0, (Number(parent.career.savingsLocal) || 0)
          - convertCurrency(part, S.country, parent.residenceCountry || S.country, S.year));
        left -= part;
      }
    }
    walletMove(S, help.amount, 'Parents help with the wedding venue', 'family');
    recordJournal(S, `Your parents paid ${formatMoney(help.amount, S.country)} toward the wedding venue, from their savings.`, 'family');
    return help.amount;
  }
  f.weddingPledge = null;
  if (pl.partnerId !== partnerId) return 0;
  f.weddingDoneFor = partnerId;
  const want = Math.round(venueCost * pl.share);
  const amtFortune = Math.max(0, Math.min(playerMoneyInFortune(S, want, f), Math.round(f.fundLocal), Math.round(giftRoom(f, S))));
  if (amtFortune <= 0) { recordJournal(S, 'Your family wanted to help with the wedding, but the family money was committed this year. Nothing was paid.', 'family'); return 0; }
  spend(f, amtFortune); f.yearGifts += amtFortune;
  const amt = payFromFortune(S, f, amtFortune, 'Family help with the wedding venue');
  addGrant(f, S, 'wedding', amt, 'toward the wedding venue');
  recordJournal(S, amt < want ? `Your family paid ${formatMoney(amt, S.country)} toward the wedding venue, less than the ${formatMoney(want, S.country)} they promised, because the family money was stretched.` : `Your family paid ${formatMoney(amt, S.country)} toward the wedding venue.`, 'family');
  return amt;
}

/* --- Rich siblings as people (not just a bank balance) ------------------------------------------------------
   Whether an adult sibling works in the family company is decided once, at about the same 70% rate as the service-share draw. A sibling who has a job
   and is in that group is moved into the family company ONCE: their employer becomes the company and their own title, pay and history are kept. After that the
   ordinary NPC career machinery owns them: a lost job ends the post (title "Seeking Work", no pay, no employer, and they are not re-stamped), a promotion
   changes the title as it always does, and retirement is left alone. Nothing here restores a title or pay. Siblings who only hold shares keep their real
   occupation; their shareholding is shown on its own line. No money is created or moved. */
export function siblingWorksInCompany(S, id) {
  const p = S.people?.[id]; if (!p) return false;
  p.career = p.career || {};
  if (typeof p.career.familyWorks !== 'boolean') p.career.familyWorks = hash01(S, id.length * 31 + (p.birthYear | 0) * 3 + 5) < 0.7; /* decided once, so a title never flips year to year */
  return p.career.familyWorks;
}
export function syncSiblingStanding(S, f) {
  if (!f || !f.company) return 0;
  let n = 0;
  const live = !f.company.sold, co = f.company.name;
  for (const id of aliveSiblings(S)) {
    const p = S.people[id]; if (!p || (p.age ?? 0) < 22) continue;
    p.career = p.career || {};
    const c = p.career, income = Number(c.monthlyIncomeNative) || 0;
    /* titles stamped by the first version of this feature are put back to the plain starting role, once */
    if (!c.familyMigrated && (c.familyPostSince || c.familyStanding === 'holder' || c.familyStanding === 'investor' || c.familyStanding === 'post')) {
      c.familyMigrated = true; c.familyStanding = undefined; c.familyPostSince = undefined; if (c.employer === co) c.employer = null;
      if (c.title !== 'Retired') c.title = income > 0 ? 'Operations Coordinator' : 'Seeking Work';
      n++;
    }
    if (c.title === 'Retired') continue;
    if (c.familyStanding === 'works' && !live) { /* the company was sold: the sale rule says any job there is gone, for a sibling as for you. Pay stops with it; nothing is invented in its place and the NPC career machinery takes over from Seeking Work. */
      c.familyStanding = 'left'; if (c.employer === co) c.employer = null; c.monthlyIncomeNative = 0; c.title = 'Seeking Work'; n++;
      recordJournal(S, `${p.firstName || 'Your sibling'} lost the job at ${co} when it was sold and is looking for work.`, 'family');
      continue;
    }
    if (c.familyStanding === 'works') {
      if (income <= 0 || c.title === 'Seeking Work' || c.title === 'Unemployed') { c.familyStanding = 'left'; if (c.employer === co) c.employer = null; n++; }
      continue;
    }
    if (c.familyStanding === 'left') continue;
    if (live && income > 0 && c.title !== 'Seeking Work' && c.title !== 'Unemployed' && siblingWorksInCompany(S, id)) { c.familyStanding = 'works'; c.employer = co; c.familyPostSince = S.year; c.familyMigrated = true; n++; }
  }
  return n;
}
/* Sibling homes and cars (rich siblings as people). They are bought from the sibling's own savings, and upgraded only to something more than twice the price of what they hold (the old one is taken back at its recorded value), in the currency they live in:
   the price leaves their savings and becomes an asset of the same value, so nothing is created. A home is the dearest property in their country
   that costs at most a quarter of their savings, only when savings are at least four times its price; a car is the dearest that costs at most 3% of savings.
   If the sibling dies, the assets go back into their savings at the same value before the existing estate handling runs, so nothing is stranded or lost. */
const assetIn = (a, R, year) => a ? Math.round(convertCurrency(a.price, a.country || R, R, year)) : 0; /* an asset keeps the currency it was bought in; it is valued in the sibling's current currency */
export function syncSiblingAssets(S) {
  const f = S.familyFortune; if (!f || !hasFortune(S)) return 0;
  let n = 0;
  for (const id of S.relations?.siblingIds || []) {
    const p = S.people?.[id]; if (!p) continue;
    p.career = p.career || {}; const a = p.assets;
    if (!p.alive) { if (a && (a.home || a.car)) { const R0 = p.residenceCountry || S.country; p.career.savingsLocal = (Number(p.career.savingsLocal) || 0) + assetIn(a.home, R0, S.year) + assetIn(a.car, R0, S.year); p.assets = {}; n++; } continue; }
    if ((p.age ?? 0) < 26) continue;
    const R = p.residenceCountry || S.country, sav = Number(p.career.savingsLocal) || 0;
    p.assets = p.assets || {};
    if (sav > 0) {
      const curH = assetIn(p.assets.home, R, S.year), sa = sav + curH; /* upgrading sells the old one at its recorded value, so nothing is created */
      const up = getHousingFor(R, S.year).map(h => ({ h, price: Math.round(eraLocalHouseCost(h.price2026, R, S.year)) })).filter(x => x.price > curH * 2 && x.price > 0 && x.price <= sa * 0.25 && sa >= x.price * 4).sort((x, y) => y.price - x.price);
      if (up.length) { const t = up[0]; p.career.savingsLocal = sa - t.price; p.assets.home = { id: t.h.id, kind: t.h.kind, tier: t.h.tier, price: t.price, country: R, year: S.year }; n++; }
    }
    const sav2 = Number(p.career.savingsLocal) || 0;
    if (sav2 > 0) {
      const cars = getCarsForYear(S.year).filter(c => carSoldInCountry(c, R)).map(c => ({ c, price: Math.round(convertCurrency(eraLocalCost(c.priceUsd2026, 'usa', S.year), 'usa', R, S.year)) })).filter(x => x.price > assetIn(p.assets.car, R, S.year) * 2 && x.price > 0 && x.price <= (sav2 + assetIn(p.assets.car, R, S.year)) * 0.03).sort((x, y) => y.price - x.price);
      const wider = getCarsForYear(S.year).filter(c => carSoldInCountry(c, R)).map(c => ({ c, price: Math.round(convertCurrency(eraLocalCost(c.priceUsd2026, 'usa', S.year), 'usa', R, S.year)) })).filter(x => x.price > 0 && x.price <= sav2);
      const t = cars.length ? pickCar(S, cars, p, wider) : null;
      if (t) { p.career.savingsLocal = sav2 + assetIn(p.assets.car, R, S.year) - t.price; p.assets.car = { id: t.c.id, name: t.c.name, price: t.price, country: R, year: S.year }; n++; }
    }
  }
  return n;
}
export function siblingAssetsLine(S, id) {
  const p = S.people?.[id]; const a = p?.assets; if (!p?.alive || !a || (!a.home && !a.car)) return '';
  const R = p.residenceCountry || S.country; const bits = [];
  if (a.home) { const d = `${a.home.tier ? a.home.tier + ' ' : ''}${String(a.home.kind || 'home').replace(/_/g, ' ')}`; bits.push(`${/^[aeiou]/i.test(d) ? 'an' : 'a'} ${d} worth about ${aboutMoney(a.home.price, a.home.country || R)}`); }
  if (a.car) bits.push(`drives a ${a.car.name || 'car'}`);
  return `Owns ${bits.join(' and ')}.`;
}

/* Parents' home and car. A couple shares ONE household home (held by the living father, else the mother); each living parent has a car.
   Rich tiers: the home and car are a recorded SUBSET of the estate's otherLocal (marked estate:true). Buying or replacing one moves value inside the estate,
   so net worth and cash are unchanged, and the total of recorded assets never exceeds otherLocal. Other tiers pay from the parent's own savings and take the old one back at its recorded value.
   Choices that are game rules, not instructed: a home costs at most 25% and a car at most 3% of the pool (otherLocal, or savings), only to something over twice what they hold (same as siblings) — except a FIRST non-estate home, which costs at most 60% of savings (v320, see below);
   each year a home is revalued with the country's inflation and housing market (the same factor as otherLocal) and a car loses 10% (taken out of otherLocal for estate cars).
   When a parent dies the car, and the home if no parent survives, goes back to the estate (nothing to do, it was inside otherLocal) or to the parent's savings, BEFORE the existing settlement; a surviving parent takes over the home. */
const CAR_DEPRECIATION = 0.10;
const parentIds = S => [S.relations?.fatherId, S.relations?.motherId].filter(Boolean);
const roleWord = p => p.role === 'mother' ? 'mother' : 'father';
/* v335 W104: exported so the parent-housing gift route (parentHousing.js)
   records a bought home on the same keeper this module's own flows use. */
export const homeKeeper = S => { const ids = parentIds(S).filter(id => S.people?.[id]?.alive); return ids.length ? ids.sort((a, b) => (S.people[a].role === 'father' ? 0 : 1) - (S.people[b].role === 'father' ? 0 : 1))[0] : null; };
const estateAssetSum = (S, R) => parentIds(S).reduce((t, id) => { const a = S.people?.[id]?.assets; return t + [a?.home, a?.car].reduce((u, x) => u + (x && x.estate ? assetIn(x, R, S.year) : 0), 0); }, 0);
export function foldParentAssets(S, p) {
  const a = p?.assets; if (!a || (!a.home && !a.car)) return 0;
  if (!parentIds(S).includes(p.id)) return 0; /* only the player's own parents: siblings keep their own asset flow */
  const R = p.residenceCountry || S.country; let n = 0;
  const back = x => { if (x.estate) return; p.career = p.career || {}; p.career.savingsLocal = (Number(p.career.savingsLocal) || 0) + assetIn(x, R, S.year); };
  /* An asset held for probate stays a thing until the heirs choose to
     sell, keep or co-own it. Only a home the surviving parent lives in
     moves now, to that parent. */
  if (p.estateHeld) {
    if (a.home && !a.home.estate) {
      const heir = parentIds(S).map(id => S.people?.[id]).find(q => q && q.alive && q.id !== p.id);
      /* Only a home the survivor will live in moves now. If they already
         have a home, this one is a probate part and stays until probate
         pays it; deleting it here would lose its value. */
      if (heir && !heir.assets?.home) { heir.assets = heir.assets || {}; heir.assets.home = a.home; delete a.home; n++; }
    }
    return n;
  }
  if (a.car) { back(a.car); delete a.car; n++; }
  if (a.home) {
    const heir = parentIds(S).map(id => S.people?.[id]).find(q => q && q.alive && q.id !== p.id);
    if (heir) { heir.assets = heir.assets || {}; if (!heir.assets.home) { heir.assets.home = a.home; delete a.home; n++; return n; } }
    /* A fortune home whose fortune has not settled yet stays on the
       record until probate: the keep, buy-out or sell choice is made
       from this record, and deleting it here would sell the home by
       default before anyone was asked. */
    if (a.home.estate && S.familyFortune && !S.familyFortune.inherited) return n;
    back(a.home); delete a.home; n++;
  }
  return n;
}
export function syncParentAssets(S) {
  if (!S?.relations || !S.people) return 0;
  const f = hasFortune(S) ? S.familyFortune : null; let n = 0;
  const seeded = !!S.parentAssetsSeeded;
  for (const id of parentIds(S)) { const p = S.people[id]; if (p && !p.alive && p.assets && (p.assets.home || p.assets.car)) n += foldParentAssets(S, p); }
  const keeper = homeKeeper(S);
  for (const id of parentIds(S)) {
    const p = S.people[id]; if (!p?.alive || (p.age ?? 0) < 30) continue;
    p.career = p.career || {}; p.assets = p.assets || {};
    const R = p.residenceCountry || S.country, est = !!(f && !f.inherited && R === fortuneCountryOf(S, f));
    /* v676: a family that lives off an estate cannot hold a home or car flagged savings-funded: the mism() guard below froze them
       for the whole life, so a 200M family sat in a 432K flat. Re-flag them once; the existing 25% / 3% rules then pick the upgrade,
       and the old value is a subset of otherLocal like any estate asset (nothing is created, nothing paid out). */
    if (est) for (const k of ['home', 'car']) if (p.assets[k] && !p.assets[k].estate) p.assets[k].estate = true;
    const pool = () => est ? Number(f.otherLocal) || 0 : Number(p.career.savingsLocal) || 0;
    const room = (price, held) => est ? estateAssetSum(S, R) - held + price <= f.otherLocal : true;
    const word = `Your ${roleWord(p)}`;
    const mism = x => !!x && !!x.estate !== est; /* never replace an estate asset with a savings-funded one or the reverse: the trade-in would be credited to the wrong pool */
    if (id === keeper && !mism(p.assets.home)) {
      const cur = assetIn(p.assets.home, R, S.year), base = pool() + (est ? 0 : cur);
      /* v320 GAME DESIGN: a FIRST family home is not an upgrade. Ordinary
         parents put what they have into it, so a first home costs at most
         60% of the keeper's savings (the 25% / 4x rule still governs every
         later upgrade, and estate homes are unchanged). Before this, the
         recorded family home was unreachable for non-estate parents: the
         4x bar never clears on NPC incomes, so the whole home path in this
         function was dead for ordinary families — no home seeded, none
         ever bought, whatever their savings or the player's gifts. */
      const firstHome = !p.assets.home && !est;
      /* v676: the over-twice rule is a savings guard (no jump from a flat to a mansion on a thin deposit). An estate-funded family is
         capped by 25% of the liquid estate instead; it only needs a real step up (1.5x) so yearly drift is not a move each year. */
      const up = getHousingFor(R, S.year).map(h => ({ h, price: Math.round(eraLocalHouseCost(h.price2026, R, S.year)) })).filter(x => (est ? x.price > cur * 1.5 && x.h.id !== p.assets.home?.id : x.price > cur * 2) && x.price > 0 && (firstHome ? x.price <= base * 0.60 : (x.price <= base * 0.25 && (est || base >= x.price * 4))) && room(x.price, cur)).sort((x, y) => y.price - x.price);
      /* v676: the family's home is in the family's city. Another city's home is taken only when none here fits, and the line says where. */
      const famCity = String(p.city || S.city || ''), local = up.filter(x => x.h.city && x.h.city === famCity), elsewhere = !local.length && up.length && up[0].h.city && up[0].h.city !== famCity;
      /* a family already housed in its own city does not move to another city for a dearer home */
      const curCat = p.assets.home?.id ? getHousingFor(R, S.year).find(h => h.id === p.assets.home.id) : null;
      if (local.length || (curCat && curCat.city === famCity)) up.splice(0, up.length, ...local);
      if (up.length) { const t = up[0]; if (!est) p.career.savingsLocal = base - t.price; const had = !!p.assets.home; p.assets.home = { id: t.h.id, kind: t.h.kind, tier: t.h.tier, price: t.price, country: R, year: S.year, estate: est };
        n++; if (seeded) { const d = `${t.h.tier ? t.h.tier + ' ' : ''}${String(t.h.kind || 'home').replace(/_/g, ' ')}`; recordJournal(S, `${word} ${had ? 'moved the family into a better home' : 'bought a home'}: ${/^[aeiou]/i.test(d) ? 'an' : 'a'} ${d}${elsewhere ? ` in ${t.h.city}` : ''} worth about ${aboutMoney(t.price, R)}${est ? ' (part of the family estate, no cash paid out)' : ''}.`, 'family'); } }
    }
    if (mism(p.assets.car)) continue;
    const curC = assetIn(p.assets.car, R, S.year), baseC = pool() + (est ? 0 : curC);
    /* A car is replaced by a different car, and not before it has been driven a while. Prices in a high-inflation currency
       (the lira) double every few years, so "the new one costs over twice what the recorded one did" was true each time and
       the same Porsche 911 replaced itself nine to eleven times in one life. */
    const owned = p.assets.car;
    if (owned && owned.year && S.year - owned.year < 5) continue;
    const cars = getCarsForYear(S.year).filter(c => carSoldInCountry(c, R)).filter(c => !owned || c.id !== owned.id).map(c => ({ c, price: Math.round(convertCurrency(eraLocalCost(c.priceUsd2026, 'usa', S.year), 'usa', R, S.year)) })).filter(x => x.price > curC * 2 && x.price > 0 && x.price <= baseC * 0.03 && room(x.price, curC)).sort((x, y) => y.price - x.price);
    const wider = getCarsForYear(S.year).filter(c => carSoldInCountry(c, R)).filter(c => !owned || c.id !== owned.id).map(c => ({ c, price: Math.round(convertCurrency(eraLocalCost(c.priceUsd2026, 'usa', S.year), 'usa', R, S.year)) })).filter(x => x.price > 0 && x.price <= baseC);
    const t = cars.length ? pickCar(S, cars, p, wider) : null;
    if (t) { if (!est) p.career.savingsLocal = baseC - t.price; const had = !!p.assets.car; p.assets.car = { id: t.c.id, name: t.c.name, price: t.price, country: R, year: S.year, estate: est };
      n++; if (seeded) {
        /* A CAR THAT KEEPS BEING REPLACED IS NOT THE SAME NEWS EVERY TIME. A parent living forty years replaces a car every
           few of them, and each replacement wrote the same sentence again: the census caught "Your mother replaced her car
           with a Mercedes-Benz E-Class" four times in one Turkish life. The count is the new fact, so the line carries it in
           words - her second car, her third - and each saying is its own record a player can read the history off. */
        const OWN = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
        const cars = (Number(p.carPurchases) || 0) + 1;
        p.carPurchases = cars;
        const ord = OWN[Math.min(cars - 1, OWN.length - 1)] || 'next';
        const own = p.role === 'mother' ? 'her' : 'his';
        const tail = `${formatMoney(t.price, R)}${est ? ', from the family estate' : ''}`;
        const line = had
          ? (cars >= 2
            ? `${word} replaced ${own} car again, the ${ord} one, with a ${t.c.name} (${tail}).`
            : `${word} replaced ${own} car with a ${t.c.name} (${tail}).`)
          : `${word} bought a ${t.c.name} (${tail}).`;
        recordJournal(S, line, 'family');
      } }
  }
  /* v676: living with his parents, his own housing IS the family's recorded home. currentHomeName / currentShape were set at
     birth and never followed an upgrade, so a villa sat behind a card that read "Family Home" and an apartment. */
  if (S.housing && S.housing.mode === 'parents' && !(Number(S.housing.evictionCount) > 0)) {
    const kp = S.people[keeper], rec = kp?.alive ? kp.assets?.home : null;
    if (rec && rec.id) {
      const cat = getHousingFor(rec.country || S.country, S.year).find(h => h.id === rec.id);
      const nm0 = cat?.name || String(rec.kind || 'home').replace(/_/g, ' '), nm = cat?.city && cat.city !== String(kp.city || S.city || '') ? `${nm0}, ${cat.city}` : nm0; /* another city's home carries its city, never its bare area name */
      const sh = rec.kind || cat?.kind;
      if (S.housing.currentHomeName !== nm) { S.housing.currentHomeName = nm; n++; }
      if (sh && S.housing.currentShape !== sh) S.housing.currentShape = sh;
    }
  }
  if (!seeded) S.parentAssetsSeeded = true;
  return n;
}
/* once a year: homes follow the housing market, cars lose value (estate cars come out of otherLocal, so the subset stays inside it) */
export function revalueParentAssets(S) {
  const f = hasFortune(S) ? S.familyFortune : null; let n = 0;
  for (const id of parentIds(S)) {
    const p = S.people?.[id]; const a = p?.assets; if (!p?.alive || !a || (!a.home && !a.car)) continue;
    if (a.revalYear === S.year) continue; a.revalYear = S.year;
    const R = p.residenceCountry || S.country, infl = inflationRate(R, S.year) / 100, mkt = propertyMarketYear(S, R).realChange;
    if (a.home) { const old = a.home.price; a.home.price = Math.max(1, Math.round(old * (1 + infl + mkt))); n++;
      /* v335 W104 DESIGN CALL: a recorded home costs real upkeep — 0.5% of
         its recorded value a year, paid from the owning parent's own
         savings, floored at zero (parents do not go into upkeep debt in
         this model; the number is a game rule, not a study). Estate homes
         are exempt: their costs sit inside the estate's own books. */
      if (!a.home.estate) {
        const due = Math.round(a.home.price * 0.005);
        if (due > 0) { p.career = p.career || {}; const sav = Math.max(0, Number(p.career.savingsLocal) || 0); p.career.savingsLocal = sav - Math.min(sav, due); }
      }
    }
    if (a.car) { const old = a.car.price, nv = Math.round(old * (1 - CAR_DEPRECIATION)); a.car.price = nv; if (a.car.estate && f) { f.otherLocal = Math.max(0, f.otherLocal - Math.round(convertCurrency(old - nv, a.car.country || R, fortuneCountryOf(S, f), S.year))); sync(f); } n++; }
  }
  return n;
}
export function parentAssetsLine(S, id) {
  const p = S.people?.[id]; if (!p?.alive || (p.role !== 'father' && p.role !== 'mother')) return '';
  const R = p.residenceCountry || S.country, a = p.assets || {}, bits = [];
  if (a.home) { const d = `${a.home.tier ? a.home.tier + ' ' : ''}${String(a.home.kind || 'home').replace(/_/g, ' ')}`; bits.push(`the family home, ${/^[aeiou]/i.test(d) ? 'an' : 'a'} ${d} worth about ${aboutMoney(assetIn(a.home, R, S.year), R)}`); }
  else { const k = homeKeeper(S); const h = k && S.people[k]?.assets?.home; if (h && k !== id) bits.push('the family home they share'); }
  if (a.car) bits.push(`drives a ${a.car.name || 'car'}`);
  return bits.length ? `Lives in ${bits.join(' and ')}.`.replace('Lives in drives', 'Drives').replace(/ and drives/, ', drives') : '';
}

export function siblingEmployerLine(S, id) {
  const c = S.people?.[id]?.career; return c && c.familyStanding === 'works' && c.employer ? ` at ${c.employer}` : '';
}
export function siblingStakeLine(S, id) {
  const f = S.familyFortune; const pct = f?.own?.siblings?.[id] || 0;
  if (!f?.company || f.company.sold || pct <= 0) return '';
  return `Owns ${Math.round(pct * 100) / 100}% of ${f.company.name}, about ${aboutMoney(fortuneInPlayerMoney(S, Math.round(companyValue(f) * pct / 100), f), S.country)} of its value.`;
}

/* --- The connected internship (17-23): a paid summer at a partner company -------------------
   The family's connections open a three-month paid internship at a partner firm (a real employer record, paid monthly through the summer,
   less free time). At the end you earn a reference (a few interview points) and, if you are free to work, may convert it into a first job there. Declining costs nothing. */
const PARTNERS = ['Halden & Rowe Partners', 'Northgate Capital', 'Meridian Group', 'Alder Freight', 'Corvale Holdings', 'Tolland Advisory'];
const INTERN_MONTHS = 3;
function internPay(S, f) { return internMonthlyPayToLocal(S.country, S.year, f.tier === 'very_wealthy' ? 3000 : 1800); }
export function offerConnectedInternship(S) {
  const f = ensureFamilyFortune(S);
  if (!f || f.internDone || f.internOffer || f.intern || S.month !== 6) return null;
  const age = S.player?.age ?? 0;
  if (age < 17 || age > 23 || S.country !== S.homeCountry) return null;
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  if (f.work?.stint && f.work.stintAbs != null) return null; /* already spending summers at the family company */
  if (S.career?.employed && S.career?.job) return null; /* a summer internship is for someone not already in full work */
  f.internOffer = { employer: PARTNERS[Math.floor(hash01(S, 311) * PARTNERS.length)], pay: internPay(S, f), year: S.year };
  queueScene(S, buildInternScene(S), true);
  return f.internOffer;
}
export function buildInternScene(S) {
  const f = S.familyFortune, o = f?.internOffer;
  if (!o) return null;
  return {
    key: 'family_intern', category: 'family', title: 'A connected training job',
    text: `A friend of the family runs ${o.employer}. Through that connection you are offered a paid summer training job there: ${formatMoney(o.pay, S.country)} a month for ${INTERN_MONTHS} months. It takes your summer, so there is less free time. At the end you leave with a reference, and a job offer if you are free to take one.`,
    choices: [
      { label: `Take the training job at ${o.employer}`, effect: st => resolveIntern(st, true) },
      { label: 'Thank them, not this summer', effect: st => resolveIntern(st, false) },
      { label: 'Ask me again next summer', effect: st => resolveIntern(st, 'defer') }
    ]
  };
}
export function resolveIntern(S, yes) {
  const f = S.familyFortune, o = f?.internOffer;
  if (!o) return null;
  f.internOffer = null;
  if (yes === 'defer') { recordJournal(S, `You asked the family friend at ${o.employer} to ask again next summer, if the training job is still open then. Nothing is promised.`, 'family'); return { ok: true, taken: false, deferred: true }; }
  if (!yes) { f.internDone = true; recordJournal(S, `You thanked the family friend at ${o.employer} and skipped the training job.`, 'family'); return { ok: true, taken: false }; }
  f.intern = { employer: o.employer, pay: o.pay, startAbs: S.year * 12 + (S.month || 1), months: 0, paid: 0 };
  recordJournal(S, `You started a summer training job at ${o.employer}, paid ${formatMoney(o.pay, S.country)} a month.`, 'career');
  return { ok: true, taken: true };
}
export function tickConnectedInternship(S, f) {
  const it = f?.intern;
  if (!it) return null;
  const now = S.year * 12 + (S.month || 1);
  if (now <= it.startAbs + it.months) return null; /* one month's work each tick, never twice in a month */
  it.months++;
  walletMove(S, it.pay, `${it.employer} training job pay`, 'career'); it.paid += it.pay;
  S.player.vitals.happiness = Math.max(0, S.player.vitals.happiness - 1);
  if (it.months < INTERN_MONTHS) return null;
  f.intern = null; f.internDone = true; f.reference = { employer: it.employer, year: S.year };
  const free = !(S.career?.employed && S.career?.job) && !S.education?.university && (S.player?.age ?? 0) >= 19;
  recordJournal(S, `You finished your summer at ${it.employer}, earned ${formatMoney(it.paid, S.country)} and a reference from them.`, 'career');
  /* The offer is recorded now and shown in the first quiet month (offerInternConvert), never on top of another decision. */
  if (free) f.internConvert = { employer: it.employer, year: S.year, shown: false };
  return { done: true, convert: free };
}
export function offerInternConvert(S) {
  const f = S.familyFortune, o = f?.internConvert;
  if (!o || o.shown || !quietMonth(S)) return null;
  const free = !(S.career?.employed && S.career?.job) && !S.education?.university;
  if (!free) { f.internConvert = null; return null; } /* they found work meanwhile: the offer lapses, the reference stays */
  o.shown = true;
  queueScene(S, buildInternConvertScene(S), true);
  return o;
}
export function buildInternConvertScene(S) {
  const f = S.familyFortune, o = f?.internConvert;
  if (!o) return null;
  return {
    key: 'family_intern_offer', category: 'career', title: `${o.employer} wants you`,
    text: `Your training job at ${o.employer} went well and they offer you a first job there as an analyst. Or you can walk away with your reference and look elsewhere.`,
    choices: [
      { label: `Take the job at ${o.employer}`, effect: st => resolveInternConvert(st, true) },
      { label: 'Keep the reference and look elsewhere', effect: st => resolveInternConvert(st, false) },
      { label: `Start part-time at ${o.employer} and build up`, effect: st => resolveInternConvert(st, 'parttime') }
    ]
  };
}
export function resolveInternConvert(S, yes) {
  const f = S.familyFortune, o = f?.internConvert;
  if (!o) return null;
  f.internConvert = null;
  if (!yes) { recordJournal(S, `You kept the reference from ${o.employer} and went looking elsewhere.`, 'career'); return { ok: true, taken: false }; }
  if (S.career?.employed && S.career?.job) { recordJournal(S, `You already have a job, so the offer from ${o.employer} could not be taken.`, 'career'); return { ok: false, taken: false }; }
  const usd = f.tier === 'very_wealthy' ? 80e3 : 55e3;
  const partTime = yes === 'parttime';
  hireIntoJob(S, { employer: o.employer, title: 'Analyst', track: 'business', level: 1, monthlyGross: usdMonthlyPayToLocal(S.country, S.year, usd / 12), id: 'family_intern_convert' }, { partTimeOnly: partTime }, {});
  recordJournal(S, partTime ? `You joined ${o.employer} as a part-time analyst, on part-time pay, and kept the rest of the week for your own plans.` : `You joined ${o.employer} as an analyst.`, 'career');
  return { ok: true, taken: true };
}
export function resolveHome(S, how) {
  const f = S.familyFortune, o = f?.homeOffer;
  if (!o) return null;
  const h = getHousingFor(S.country, S.year).find(x => x.id === o.catalogId);
  f.homeOffer = null;
  if (!h) return null;
  if (how === 'decline') { recordJournal(S, `You thanked your family and left ${h.name} in the estate. It stays theirs to sell or keep; nothing was put in your name.`, 'family'); return { ok: true, declined: true }; }
  takeFromEstate(f, playerMoneyInFortune(S, o.price, f), S);
  const res = finalizePropertyPurchase(S, {
    catalogId: h.id, name: h.name, country: S.country, city: h.city, tier: h.tier, rooms: h.rooms,
    shape: shapeForKind(h.kind), areaM2: h.areaM2,
    nativeValue: o.price, nativeMonthlyRent: Math.round(eraLocalRentCost(h.monthlyRent2026 || 0, S.country, S.year)),
    downInPlayerLocal: 0, happinessBoost: (h.happinessBoost || 4) + 4
  }, null, { moveIn: how === 'live', gift: true });
  if (!res.ok) return res;
  res.prop.gifted = true;
  addGrant(f, S, 'home', o.price, h.name);
  recordJournal(S, `Your family put ${h.name} (${formatMoney(o.price, S.country)}) in your name. ${how === 'live' ? 'You moved in.' : 'You are keeping it as a rental.'}`, 'family');
  return res;
}

/* The keys: one real choice. The offer lives in state, so a reload rebuilds the same decision. */
export function buildKeysScene(S) {
  const f = S.familyFortune, o = f?.carOffer;
  if (!o) return null;
  const pick = CARS_MEGA_CATALOG.find(c => c.id === o.catalogId);
  if (!pick) return null;
  const name = `${pick.brandName} ${pick.model}`;
  const covered = f.tier === 'very_wealthy';
  const choices = [{ label: `Take the ${name}`, effect: st => resolveKeys(st, 'car') }];
  if (!o.asked) choices.push({ label: 'Ask for a better car', effect: st => resolveKeys(st, 'ask') });
  return {
    key: 'family_keys', category: 'family', title: 'The keys',
    text: `For your ${o.age}th birthday your family has chosen a ${name} for you (${formatMoney(o.fullPrice, S.country)}). ${covered ? 'The family would also cover its running costs while you keep it.' : 'Running costs would be yours.'} ${o.asked ? 'You already asked once, so this is the car on offer.' : `You can take it, or ask for a better one. They may agree or say no, and if they say no the ${name} stays on offer.`}`,
    choices
  };
}
export function restoreKeysScene(S, saved) {
  if (saved && saved.key === 'family_dismissal' && S.familyFortune?.company && (S.career?.job?.id === 'family_company_post' || S.career?.job?.employer === S.familyFortune.company.name)) return buildFamilyDismissalScene(S);
  return saved && saved.key === 'family_keys' && S.familyFortune?.carOffer ? buildKeysScene(S) : null;
}

/* Asking for more: a pricier car, granted or refused by what the family can spare and how close you are. One ask, no warmth cost either way. */
function parentWarmth(S) {
  let best = 0;
  for (const id of [S.relations?.fatherId, S.relations?.motherId]) {
    const p = id && S.people?.[id];
    if (p && p.alive && p.rel) best = Math.max(best, ((p.rel.affection || 0) + (p.rel.trust || 0)) / 200);
  }
  return Math.min(1, Math.max(0, best));
}
function betterCarQuote(S, f, o) {
  const pool = CARS_MEGA_CATALOG.filter(c => carSoldInCountry(c, S.country) && S.year >= c.yearFrom && S.year <= c.yearTo && carOnShowroomFloor(c, S.year) && !(f.tier !== 'very_wealthy' && c.priceUsd2026 > 160000));
  const cur = CARS_MEGA_CATALOG.find(c => c.id === o.catalogId);
  const target = (cur?.priceUsd2026 || DIALS.carTargetUsd[f.tier]) * 1.8;
  const ranked = pool.filter(c => c.priceUsd2026 > (cur?.priceUsd2026 || 0) * 1.3).map(c => ({ c, d: Math.abs(Math.log(c.priceUsd2026 / target)) })).sort((a, b) => a.d - b.d);
  for (const { c } of ranked.slice(0, 30)) {
    const q = showroomCarQuote(S, c.id, 'base');
    if (q.ok) return { car: c, q };
  }
  return null;
}
export function resolveKeys(S, how) {
  const f = S.familyFortune, o = f?.carOffer;
  if (!o) return null;
  let chosen = CARS_MEGA_CATALOG.find(c => c.id === o.catalogId);
  let price = o.fullPrice, upkeep = o.monthlyUpkeep, trim = o.trimLabel;
  if (how === 'ask' && !o.asked) {
    const better = betterCarQuote(S, f, o);
    const room = Math.min(giftRoom(f, S), f.fundLocal);
    const warmth = parentWarmth(S);
    const afford = better && playerMoneyInFortune(S, better.q.fullPrice, f) <= room;
    const prob = afford ? Math.min(0.85, 0.25 + 0.6 * warmth) : 0;
    const agreed = !!better && hash01(S, 77) < prob;
    if (agreed) {
      chosen = better.car; price = better.q.fullPrice; upkeep = better.q.monthlyUpkeep; trim = better.q.trim.label;
      recordJournal(S, `You asked your family for something better than the car they picked. They agreed: a ${better.car.brandName} ${better.car.model}.`, 'family');
    } else {
      recordJournal(S, `You asked your family for something better than the car they picked. ${!better || !afford ? 'They said it was too much this year' : 'They said no'}, and the first car stays on offer. Asking did not change how they feel about you.`, 'family');
      f.carOffer = { ...o, asked: true };
      queueScene(S, buildKeysScene(S), true); /* the original offer comes back, one ask used */
      return { how, agreed: false };
    }
  }
  f.carOffer = null;
  price = Math.min(price, fortuneInPlayerMoney(S, Math.round(f.fundLocal), f));
  spend(f, playerMoneyInFortune(S, price, f)); f.yearGifts += playerMoneyInFortune(S, price, f);
  const color = CAR_COLORS[o.colorIdx % CAR_COLORS.length] || { name: 'Midnight Blue', hex: '#1D3557' };
  const covered = f.tier === 'very_wealthy';
  const owned = {
    id: nextId(S, 'car_gift'), catalogId: chosen.id, name: `${chosen.brandName} ${chosen.model}`, tier: chosen.tier, class: chosen.class, body: chosen.body,
    colorHex: color.hex || '#1D3557', colorName: color.label || color.name || 'Metallic', trimLabel: trim, mods: [],
    boughtYear: S.year, boughtMonth: S.month, manufYear: S.year, country: S.country, valueLocal: Math.round(price * 0.88), nativeValue: Math.round(price * 0.88), monthlyUpkeep: upkeep, condition: 100,
    gifted: true, familyCoversUpkeep: covered
  };
  S.cars.push(owned);
  addGrant(f, S, 'car', price, owned.name);
  recordJournal(S, `Your family gave you the keys to ${/^[aeiou]/i.test(owned.colorName) ? 'an' : 'a'} ${owned.colorName} ${owned.name} (${formatMoney(price, S.country)}). ${covered ? 'The family also covers its running costs while you keep it.' : 'Running costs are yours.'}`, 'family');
  return { how, owned, agreed: how === 'ask' };
}

/* v2.45.x — The family can end the player's post at the family company.
   Before this, generic employer-dismissal events fired on the family post with a
   generated NPC manager as the actor ("your boss, Heba" firing you from your own
   family's firm). Those events are now gated out (familyPost:false in
   eventEngine.js), and this scene is the only involuntary way the post ends: a
   parent does it, in plain words. Leaving cleanup (service-share vesting) stays
   with checkWorkQuit, which keys off no longer working at the company. */
export function offerFamilyDismissal(S) {
  const f = S.familyFortune;
  if (!f || !f.company || f.inherited) return null;
  if (S.career?.job?.id !== 'family_company_post' && S.career?.job?.employer !== f.company.name) return null; /* id OR employer: saves from before the id was kept match by name */
  if (S.activeScene || (S.sceneQueue || []).length) return null;
  const w = f.work;
  if (!w || !w.fullSince || w.hiredAbs == null) return null;
  const nowAbs = S.year * 12 + (S.month || 1);
  if (nowAbs - w.hiredAbs < 12) return null; /* a year of grace before the family can lose patience */
  if (w.dismissalGraceUntilAbs != null && nowAbs < w.dismissalGraceUntilAbs) return null; /* promised one more chance, still inside it */
  const tight = isTightYear(f, S);
  const perf = Number(S.career.job.performance) || 65;
  let p = tight ? 0.02 : 0.004;
  if (perf < 50) p += 0.01;
  if (hash01(S, 913 + nowAbs) >= p) return null; /* one deterministic draw per month, so a tight year genuinely raises the odds */
  queueScene(S, buildFamilyDismissalScene(S), true);
  return true;
}
export function buildFamilyDismissalScene(S) {
  const f = S.familyFortune;
  const co = f.company.name;
  const dadP = S.people?.[S.relations?.fatherId], momP = S.people?.[S.relations?.motherId];
  const parent = (dadP?.alive && dadP) || (momP?.alive && momP) || null;
  if (!parent) return null;
  const tight = isTightYear(f, S);
  const reason = tight
    ? `${co} has had a hard year, and the family is cutting costs. Your post is one of the cuts.`
    : `The family has talked it over: they want you to build your own path, not coast on the family name at ${co}.`;
  return {
    key: 'family_dismissal', category: 'family', title: 'A hard conversation',
    text: `${parent.firstName} asks you to sit down after work. ${reason} Your post ends this month. The service shares you have already earned stay yours; no new ones build up. ${parent.firstName} is clear that this is business, not family: nothing changes between you at home. You can accept it and leave with your head up, ask for one more chance, or take a smaller role on lower pay. But if the answer is no, the conversation is harder next time at the dinner table.`,
    choices: [
      { label: 'Accept it and clear your desk', effect: st => resolveFamilyDismissal(st, false) },
      { label: 'Ask for one more chance', effect: st => resolveFamilyDismissal(st, true) },
      { label: 'Take a smaller role on lower pay', effect: st => resolveFamilyDismissal(st, 'smaller') }
    ]
  };
}
export function resolveFamilyDismissal(S, plead) {
  const f = S.familyFortune;
  const co = f?.company?.name || 'the family company';
  const dadP = S.people?.[S.relations?.fatherId], momP = S.people?.[S.relations?.motherId];
  const parent = (dadP?.alive && dadP) || (momP?.alive && momP) || null;
  const endJob = st => { st.career.job = null; st.career.employed = false; st.career.unemployedMonths = 0; };
  if (plead === 'smaller' && S.career.job) {
    const before = Number(S.career.job.monthlyGross) || 0;
    S.career.job.monthlyGross = Math.round(before * 0.7);
    S.career.job.level = Math.max(0, (Number(S.career.job.level) || 1) - 1);
    if (f.work) f.work.dismissalGraceUntilAbs = S.year * 12 + (S.month || 1) + 12;
    recordJournal(S, `You took a smaller role at ${co} instead of leaving: pay down from ${formatMoney(before, S.country)} to ${formatMoney(S.career.job.monthlyGross, S.country)} a month, a step down in level, and twelve months before the conversation comes back.`, 'family');
    return { ok: true, kept: true, smaller: true };
  }
  if (!plead) {
    endJob(S);
    recordJournal(S, `${parent ? parent.firstName : 'Your family'} ended your post at ${co}. You accepted it and cleared your desk. The service shares you earned stay yours, and nothing changes at home.`, 'family');
    return { ok: true, kept: false };
  }
  /* One more chance: a coin the family flips on how convincing you are. A win
     buys twelve months with a warning flag; a loss ends the post and costs a
     little trust with the parent who had to say no twice. */
  if (hash01(S, 917 + S.year * 12 + (S.month || 1)) < 0.5) {
    if (f.work) f.work.dismissalGraceUntilAbs = S.year * 12 + (S.month || 1) + 12;
    if (S.career.job) S.career.job.performance = Math.max(Number(S.career.job.performance) || 65, 55);
    recordJournal(S, `You asked for one more chance at ${co}, and ${parent ? parent.firstName : 'the family'} gave it: twelve months to prove the post earns its keep. There will not be a third conversation.`, 'family');
    return { ok: true, kept: true };
  }
  endJob(S);
  if (parent?.rel) parent.rel.trust = Math.max(0, (parent.rel.trust ?? 50) - 4);
  recordJournal(S, `You asked for one more chance at ${co}, but the answer was no. The post ends. The service shares you earned stay yours; the ask cost a little of ${parent ? parent.firstName : 'the family'}'s patience.`, 'family');
  return { ok: true, kept: false };
}

/* The three releases are checked every year; this also covers a birthday that lands mid-year. */
export function tickFamilyFortuneMonthly(S) {
  ensureWealthClass(S);
  { const f0 = hasFortune(S) ? S.familyFortune : null; if (f0) protectParentAssets(S); }
  syncParentAssets(S);
  const f = ensureFamilyFortune(S);
  if (!f) { accrueParentalSavings(S); tickMiddleTrust(S); return; }
  checkWorkQuit(S, f); syncSiblingStanding(S, f); syncSiblingAssets(S); syncSiblingCompanies(S); stintSummerCost(S, f); offerPlaceAtTable(S); offerFamilyDismissal(S); offerSeedGift(S); offerIntroduction(S); offerWeddingHelp(S); offerDepositHelp(S); offerBigAsk(S); offerSiblingVenture(S); checkVentureMaturity(S, f); offerConnectedInternship(S); tickConnectedInternship(S, f); offerInternConvert(S); deliverFortuneHomeChoice(S, f); deliverSuccessionTalk(S, f);
  const age = S.player?.age ?? 0;
  for (const [releaseAge, share] of DIALS.trustRelease) {
    const key = 'at' + releaseAge;
    if (age >= releaseAge && !f.trust.released[key]) releaseTrust(S, f, key, share);
  }
  releaseTrustRemainder(S, f);
  giftBirthdayCar(S);
  offerFirstHome(S);
  syncParentHoldings(S, f); /* monthly: the parents' recorded holdings stay above anything the family has handed the player */
  grantServiceShares(S);
  settleSuccession(S);
}

/* --- funded education ---------------------------------------------------- */
/* Admitted study (home, abroad or private) is paid from the fund and counts toward the annual gift share. Admission itself is never bought. */
export function fortuneEducationRoom(S) {
  const f = S.familyFortune?.schemaVersion === 1 ? S.familyFortune : null; /* never creates the fortune: the monthly tick does that, so a read can't pay out a trust */
  if (!f) return 0;
  return fortuneInPlayerMoney(S, Math.max(0, Math.min(f.fundLocal, giftRoom(f, S))), f);
}
export function fortuneChargeEducation(S, amount) {
  const f = S.familyFortune?.schemaVersion === 1 ? S.familyFortune : null;
  if (!f || !(amount > 0) || fortuneEducationRoom(S) + 0.01 < amount) return false;
  const amtFortune = playerMoneyInFortune(S, amount, f);
  spend(f, amtFortune); f.yearGifts += amtFortune; f.yearEducation = (f.yearEducation || 0) + amtFortune;
  addGrant(f, S, 'education', amount, 'school or university fees');
  return true;
}

/* Running costs of a gifted car at very_wealthy are paid out of the fund each month. If the fund is short, the player pays. */
export function familyPaysCarUpkeep(S, amount) {
  const f = S.familyFortune?.schemaVersion === 1 ? S.familyFortune : null;
  if (!f || !(amount > 0)) return false;
  const amtFortune = playerMoneyInFortune(S, amount, f);
  if (f.fundLocal < amtFortune) return false;
  spend(f, amtFortune);
  f.yearUpkeep = (f.yearUpkeep || 0) + amtFortune;
  return true;
}

/* --- allowance ----------------------------------------------------------- */
function familyAllowanceMonthlyFortune(S, f) {
  const age = S.player?.age ?? 0;
  if (age < 6 || age >= 18) return 0;
  const dad = S.relations?.fatherId ? S.people?.[S.relations.fatherId] : null;
  const mom = S.relations?.motherId ? S.people?.[S.relations.motherId] : null;
  if (!((dad && dad.alive) || (mom && mom.alive))) return 0;
  const ramp = age >= 13 ? 1 : 0.4;
  let monthly = Math.max(0, Math.round(monthlyInflow(f) * DIALS.allowancePctOfMonthlyInflow[f.tier] * ramp));
  /* One reader for the amount shown and the amount paid. A tight year cuts
     a rich family's allowance; an ultra-rich family's money is never the
     problem, so a tight company year does not cut the child's allowance. */
  const ys = f.yearState && f.yearState.year === S.year ? f.yearState : null;
  if (ys?.kind === 'record' && ys.outcome === 'allowance') monthly = Math.round(monthly * 1.25);
  if (ys?.kind === 'tight' && f.tier !== 'very_wealthy') monthly = Math.round(monthly * 0.6);
  return Math.min(monthly, allowanceCapMonthly(S, f.tier));
}
export function familyAllowanceMonthly(S) {
  const f = ensureFamilyFortune(S);
  if (!f) return null;
  return fortuneInPlayerMoney(S, familyAllowanceMonthlyFortune(S, f), f);
}

/* Pay a year of allowance out of the fund. Returns the amount paid. */
export function payFamilyAllowanceYear(S) {
  const f = ensureFamilyFortune(S);
  if (!f) return null;
  const monthly = familyAllowanceMonthlyFortune(S, f);
  if (!(monthly > 0)) return 0;
  /* Ultra-rich: the estate covers the allowance even if the cash fund or
     this year's gift share is used up. Rich and upper-middle stay capped
     by the fund and the gift share, and the shortfall is a real limit. */
  const ultra = f.tier === 'very_wealthy';
  const annual = ultra ? monthly * 12 : Math.min(monthly * 12, f.fundLocal, giftRoom(f, S));
  if (annual <= 0) return 0;
  if (ultra && annual > f.fundLocal) takeFromEstate(f, annual, S); else spend(f, annual);
  f.yearGifts += annual;
  const paid = payFromFortune(S, f, Math.round(annual), `Allowance from ${parentsWording(S)} (${formatMoney(fortuneInPlayerMoney(S, monthly, f), S.country)}/month × 12)`, 'allowance');
  addGrant(f, S, 'allowance', paid, 'yearly allowance');
  return paid;
}

/* --- asking a parent ----------------------------------------------------- */
export function isFortuneParent(S, p) {
  return !!p && hasFortune(S) && (p.id === S.relations?.fatherId || p.id === S.relations?.motherId);
}

export function isTightYear(f, S) { return !!(f && f.yearState && f.yearState.kind === 'tight' && f.yearState.year === S.year); }
export function askCeiling(S) {
  const f = ensureFamilyFortune(S);
  if (!f) return 0;
  const d = DIALS.askCeiling[f.tier];
  const base = d.of === 'fund' ? f.fundLocal : monthlyInflow(f);
  let v = Math.round(base * d.pct);
  if (f.tier === 'very_wealthy') {
    /* A fair ultra-rich ask does not shrink to nothing because the cash
       fund is low, and a tight company year does not halve it: the estate
       behind the fund is the money. The floor is the same order as the
       usual ceiling (2% of a fund that is a few percent of net worth). */
    v = Math.max(v, Math.round((Number(f.netWorthLocal) || 0) * 0.0005));
  } else if (isTightYear(f, S)) v = Math.round(v * 0.5); /* big asks are capped in a tight year */
  /* Reconciled with main: upper_middle never gets less than the pre-wealth rule (1.5 x standard rent). */
  v = fortuneInPlayerMoney(S, v, f);
  if (f.tier === 'upper_middle') {
    const c = getCountry(S.country);
    const rent = c?.monthlyBasket2026?.rentStandard;
    if (rent) v = Math.max(v, Math.round(eraLocalCost(rent * 1.5, S.country, S.year)));
  }
  return Math.min(v, askCapLocal(S, f.tier));
}

/* --- one parents' household ---------------------------------------------
   Father and mother are one household with one pot of money and one
   standing with their child. Asking either parent reads the SAME decision:
   if mother gives, father does not refuse the same need, and the other way
   round. A refusal always names its reason (the relationship, repeated
   asks, the amount against what the household holds, independence, prior
   misuse) - never a bare random no, and never one parent's mood.
   An ultra-wealthy (very_wealthy) household has no money limit on a
   reasonable ask at all: it always covers it. The only limit there is
   non-money - being cut off entirely - and that is stated as such.
   One decision a month: asking again the same month returns that decision,
   it does not start a three-month wait. Next month you can ask again. */
export function parentsDivorced(S) {
  const dad = S.relations?.fatherId ? S.people?.[S.relations.fatherId] : null;
  const mom = S.relations?.motherId ? S.people?.[S.relations.motherId] : null;
  return S.familyStructure === 'divorced' || !!(dad?.divorcedFromMother || mom?.divorcedFromFather)
    || (dad && mom && dad.householdWith && mom.householdWith && dad.householdWith !== mom.householdWith
      && (dad.maritalStatus === 'divorced' || mom.maritalStatus === 'divorced'));
}
export function parentsHousehold(S, askedParent = null) {
  const dad0 = S.relations?.fatherId ? S.people?.[S.relations.fatherId] : null;
  const mom0 = S.relations?.motherId ? S.people?.[S.relations.motherId] : null;
  const absentSlot = (p, slot) => !p || p.absent
    || (slot === 'father' && ['single_mother', 'orphan'].includes(S.familyStructure))
    || (slot === 'mother' && ['single_father', 'orphan'].includes(S.familyStructure));
  const dad = absentSlot(dad0, 'father') ? null : dad0;
  const mom = absentSlot(mom0, 'mother') ? null : mom0;
  const divorced = parentsDivorced(S);
  /* Divorced parents are two households with two pots: asking mother
     reads mother's money and standing only, never father's. */
  const asked = askedParent && [dad, mom].some(x => x && x.id === askedParent.id) ? askedParent : null;
  const parents = (divorced && asked ? [asked] : [dad, mom]).filter(x => x && x.alive !== false && !x.absent);
  const avg = (fn) => parents.length ? parents.reduce((n, x) => n + fn(x), 0) / parents.length : 0;
  /* Respect is 30, not 50: it is what a parent thinks of you, so it must
     move the answer, but affection and trust together still say more about
     whether money moves than respect alone. */
  const standing = parents.length
    ? Math.round(avg(x => (x.rel?.affection ?? 50) * 0.35 + (x.rel?.trust ?? 50) * 0.35 + (x.rel?.respect ?? 50) * 0.30)
      - avg(x => x.rel?.resentment ?? 0) * 0.5)
    : 0;
  if (!S.parentsHousehold || typeof S.parentsHousehold !== 'object') {
    S.parentsHousehold = { lastDecision: null, asksByYear: {}, grantedByYear: {}, misuse: false };
  }
  const rec = S.parentsHousehold;
  rec.asksByYear = rec.asksByYear || {}; rec.grantedByYear = rec.grantedByYear || {};
  return { parents, dad, mom, divorced, askedParent: asked, standing, resentment: Math.round(avg(x => x.rel?.resentment ?? 0)),
    tier: S.familyTier, wealthClass: wealthClassOf(S), ultra: wealthClassOf(S) === 'ultra_rich', rich: ['rich', 'ultra_rich'].includes(wealthClassOf(S)), rec };
}
function householdSavingsLocal(S, hh, accrue = false) {
  /* Parents save from their pay as the years pass, the same model that
     funds school and university. Without this their savings stayed a
     birth-year figure while the ask was priced in today's money, so a
     middle family in Egypt looked like it held 574 EGP in 1996 and could
     help only once. The ask and the yearly/monthly ticks accrue it; a
     plain read of the pot does not move money. Fortune families read
     the fund instead, not savings. */
  if (accrue && !hasFortune(S)) accrueParentalSavings(S);
  return hh.parents.reduce((n, x) => n + Math.max(0, convertCurrency(Number(x.career?.savingsLocal) || 0, x.residenceCountry || S.country, S.country, S.year)), 0);
}
function standardRentLocal(S) {
  const c = getCountry(S.country);
  return Math.max(1, Math.round(eraLocalCost(c?.monthlyBasket2026?.rentStandard || 1000, S.country, S.year)));
}
function askBand(amount, rent) {
  if (amount <= Math.round(rent * 1.5)) return { name: 'small', need: 30, limit: Math.round(rent * 1.5) };
  if (amount <= Math.round(rent * 6)) return { name: 'medium', need: 55, limit: Math.round(rent * 6) };
  return { name: 'large', need: 80, limit: Infinity };
}
function askCapacity(S, hh) {
  const savings = Math.round(householdSavingsLocal(S, hh));
  if (hasFortune(S)) {
    const f = ensureFamilyFortune(S);
    const fund = Math.max(0, Math.round(f.fundLocal || 0));
    const room = Math.max(0, Math.round(giftRoom(f, S)));
    /* Ultra-rich keeps the existing trust rule: the estate covers a named
       ask even when the liquid fund is empty. Other fortune households are
       capped by both the fund and this year's gift room. */
    const capacity = hh.ultra
      ? fortuneInPlayerMoney(S, Math.min(Math.max(fund, askCapLocal(S, f.tier)), askCapLocal(S, f.tier) * 1.5), f)
      : fortuneInPlayerMoney(S, Math.min(fund, room), f);
    return { capacity, holdings: Math.max(savings, fortuneInPlayerMoney(S, fund, f)), savings, fortune: f };
  }
  return { capacity: Math.floor(savings * (hh.wealthClass === 'poor' ? 0.10 : 0.35)), holdings: savings, savings, fortune: null };
}
/* Ask amounts carry their money, like every other money line: a bare
   100,000 does not say 100,000 of what. */
const askMoney = (S, n) => formatMoney(Math.round(Number(n) || 0), S.country);
function parentWord(S, hh, p) {
  const speaker = hh.parents.includes(p) ? p : (hh.dad?.alive ? hh.dad : hh.mom);
  const mother = speaker?.id === S.relations?.motherId;
  return { speaker, noun: mother ? 'mother' : 'father', subject: mother ? 'she' : 'he', object: mother ? 'her' : 'him' };
}
function writeAskDeed(S, hh, kind, amount, purpose, impact, remember) {
  const month = MONTH_NAMES[(S.month || 1) - 1] || '';
  const summary = kind === 'helped_money'
    ? `Gave you ${askMoney(S, amount)} in ${month} for ${purpose}.`
    : `Refused to give you ${askMoney(S, amount)} in ${month} for ${purpose}.`;
  for (const parent of hh.parents) {
    if (!parent.rel) continue;
    if (typeof remember === 'function') {
      remember(S, parent, kind, summary, { ...impact, amountLocal: Math.round(amount) });
    } else {
      parent.rel.memories = Array.isArray(parent.rel.memories) ? parent.rel.memories : [];
      parent.rel.memories.unshift({ id: nextId(S, 'mem'), year: S.year, month: S.month, turn: S.turn,
        kind, summary, weight: 1, amountLocal: Math.round(amount) });
      pruneMemories(parent);
      const clamp = (v) => Math.max(0, Math.min(100, v));
      if (impact.respect) parent.rel.respect = clamp((parent.rel.respect ?? 50) + impact.respect);
      if (impact.resentment) parent.rel.resentment = clamp((parent.rel.resentment ?? 0) + impact.resentment);
    }
  }
}
function rememberedHelp(S, hh) {
  const now = S.year * 12 + (S.month || 1);
  let best = null;
  for (const parent of hh.parents) {
    for (const mem of parent.rel?.memories || []) {
      if (mem.kind !== 'helped_money' || !(Number(mem.amountLocal) > 0)) continue;
      const then = (Number(mem.year) || 0) * 12 + (Number(mem.month) || 1);
      if (now - then >= 0 && now - then <= 24 && (!best || then > best.then)) best = { mem, then, parent };
    }
  }
  return best;
}
/* The repeated-ask limit counts asks that were granted, with the money
   given. A refusal is not help given, so six refusals do not block a
   later ask, and the reason never claims money was given when none was. */
function repeatedAsksRefused(S, hh) {
  if (hh.ultra) return false;
  return (hh.rec.asksByYear[S.year] || 0) >= 6 && (hh.rec.grantedByYear[S.year] || 0) > 0;
}
/* How much of their savings poor or middle parents can spare in one ask.
   Middle parents can spare a real share. Poor parents cannot: a third of
   everything they have saved is not spare money, so their help is small
   and runs out fast. One formula for the preview and the ask. */
function spareAskHigh(hh, target, savings) {
  const share = hh.wealthClass === 'poor' ? 0.10 : 0.35;
  return Math.round(Math.min(target, savings * share));
}/* What the ask screen shows before the player commits. Same for either parent. */
export function askPreview(S, p) {
  const hh = parentsHousehold(S, p);
  const idx = S.year * 12 + S.month;
  const decided = hh.rec.lastDecision && hh.rec.lastDecision.index === idx ? hh.rec.lastDecision : null;
  const rent = standardRentLocal(S);
  const capInfo = askCapacity(S, hh);
  const quickPicks = [
    { label: 'A small ask', amount: Math.round(rent * 1.5) },
    { label: 'Six months of rent', amount: Math.round(rent * 6) },
    { label: 'A big ask', amount: Math.round(rent * 12) },
  ];
  /* Batch12: the screen must not promise what the ask will refuse. */
  const refused = decided || (S.player?.age ?? 0) < 18 || (!hh.parents.length && !hasFortune(S))
    || capInfo.fortune?.inherited || repeatedAsksRefused(S, hh)
    || (hh.parents.length && !hh.ultra && (hh.resentment >= 85 || hh.standing <= 0))
    || (hh.parents.length && !hh.rich && hh.standing < 25);
  const capacity = refused ? 0 : hh.ultra && hasFortune(S) ? askCeiling(S) : capInfo.capacity;
  return { low: refused ? 0 : Math.min(quickPicks[0].amount, capacity), high: capacity, capacity, rentStandard: rent, quickPicks,
    question: 'How much do you ask for?', cooldown: !!decided, monthsLeft: decided ? 1 : 0,
    decidedThisMonth: decided, standing: hh.standing, ultra: hh.ultra };
}

export function askParentsHousehold(S, p, options = {}) {
  const hh = parentsHousehold(S, p);
  /* No parent alive: a poor or middle family has nobody to ask. A rich or
     ultra-rich trust does not die with the parents - the fund still pays a
     fair ask until the estate is shared out. */
  if (!hh.parents.length && !hasFortune(S)) return { ok: false, msg: 'Neither parent is alive to ask.' };
  if (S.player.age < 18) return { ok: false, msg: 'Your parents already pay for everything you need as a child.' };
  const idx = S.year * 12 + S.month;
  const prev = hh.divorced && p?.id ? (hh.rec.lastDecisionByParent || {})[p.id] : hh.rec.lastDecision;
  if (prev && prev.index === idx) {
    return { ok: !!prev.ok, alreadyDecided: true, amount: prev.amount || 0,
      msg: hh.divorced ? 'That parent already decided this month. You can ask again next month.'
        : 'Your parents already decided this month. Asking the other one does not change it. You can ask again next month.' };
  }
  const opts = typeof options === 'number' ? { amountLocal: options } : (options || {});
  const rent = standardRentLocal(S);
  const asked = Math.round(Number(opts.amountLocal ?? opts.amount) || 0);
  /* No amount named (old routes/tests): a fair ask scaled by class, capped
     by capacity. A named amount is granted exactly as named. */
  const fairAsk = () => {
    const cap = askCapacity(S, hh).capacity;
    if (hasFortune(S)) {
      const frac = hh.ultra ? 1 : hh.rich ? 0.85 : Math.max(0.5, Math.min(1, hh.standing / 80));
      return Math.max(0, Math.min(Math.round(askCeiling(S) * frac), hh.ultra ? Infinity : cap));
    }
    return Math.max(0, Math.min(Math.round(spareAskHigh(hh, rent * 1.5, householdSavingsLocal(S, hh))
      * Math.max(0.5, Math.min(1, hh.standing / 80))), cap));
  };
  const amount = asked > 0 ? asked : Math.max(1, fairAsk());
  if (opts.amountLocal != null && !(asked > 0)) {
    return { ok: false, invalidAmount: true, msg: 'Enter an amount above 0, or pick one of the three amounts.' };
  }
  const purpose = String(opts.purpose || 'the money you asked for').trim() || 'the money you asked for';
  const band = askBand(amount, rent);
  const who = parentWord(S, hh, p);
  const decide = (ok, granted, reason) => {
    hh.rec.lastDecision = { index: idx, ok, amount: granted || 0, askedAmount: amount, band: band.name,
      reason: reason || '', askedVia: p?.id || null };
    if (hh.divorced && p?.id) { hh.rec.lastDecisionByParent = hh.rec.lastDecisionByParent || {}; hh.rec.lastDecisionByParent[p.id] = hh.rec.lastDecision; }
    if (ok) { hh.rec.asksByYear[S.year] = (hh.rec.asksByYear[S.year] || 0) + 1; hh.rec.grantedByYear[S.year] = (hh.rec.grantedByYear[S.year] || 0) + granted; }
    return hh.rec.lastDecision;
  };
  const refuse = (reason, ordinary = false) => {
    let msg = reason;
    if (ordinary) {
      const deed = rememberedHelp(S, hh);
      if (deed) {
        const deedWho = parentWord(S, hh, deed.parent);
        msg = `Your ${deedWho.noun} said no. ${deedWho.subject === 'she' ? 'She' : 'He'} has not forgotten the ${askMoney(S, deed.mem.amountLocal)} ${deedWho.subject} gave you in ${MONTH_NAMES[(Number(deed.mem.month) || 1) - 1]}, and ${deedWho.subject} is not doing it again this year.`;
      }
    }
    decide(false, 0, msg);
    writeAskDeed(S, hh, 'refused_help', amount, purpose,
      band.name === 'large' ? { respect: -6, resentment: 3 } : { respect: -4, resentment: 2 }, opts.rememberDeed);
    recordJournal(S, `You asked your parents for ${askMoney(S, amount)}. ${msg}`, 'relationship');
    return { ok: false, amount: 0, askedAmount: amount, band: band.name, standing: hh.standing, msg, reason: msg };
  };

  /* 1. Cut off. Ultra-rich keeps the existing trust exception. */
  if (hh.parents.length && !hh.ultra && (hh.resentment >= 85 || hh.standing <= 0)) {
    return refuse(`Your ${who.noun} said no. The two of you are cut off from each other, and no money moves until that is repaired. This is not about what ${who.subject} can afford.`);
  }

  /* 2. Capacity. */
  const cap = askCapacity(S, hh);
  if (cap.fortune?.inherited) {
    return refuse("Your parents' money has already been shared out. What you got from them replaces asking.", true);  }
  if (!hh.ultra && amount > cap.capacity) {
    return refuse(hh.divorced
      ? `Your ${who.noun} said no. ${who.subject === 'she' ? 'She' : 'He'} holds about ${askMoney(S, cap.holdings)} and you asked for ${askMoney(S, amount)}. There is nothing spare to send.`
      : `Your ${who.noun} said no. Together your parents hold about ${askMoney(S, cap.holdings)} and you asked for ${askMoney(S, amount)}. There is nothing spare to send.`);
  }

  /* 3. The size of the ask against standing. */
  if (hh.parents.length && !hh.ultra && hh.standing < band.need) {
    const couldHave = hh.standing >= 80 ? cap.capacity
      : hh.standing >= 55 ? Math.min(Math.round(rent * 6), cap.capacity)
      : hh.standing >= 30 ? Math.min(Math.round(rent * 1.5), cap.capacity) : 0;
    return refuse(`Your ${who.noun} said no. You asked for ${askMoney(S, amount)} and the two of you are not close enough for that. ${who.subject === 'she' ? 'She' : 'He'} would have given ${askMoney(S, couldHave)}.`);
  }

  /* The existing ordinary refusal reasons, unchanged. A remembered grant
     replaces their wording, not the decision rules above. */
  const asksThisYear = hh.rec.asksByYear[S.year] || 0;
  if (!hh.ultra && hh.rec.misuse) {
    return refuse(`Your parents said no because you have already asked ${asksThisYear} ${asksThisYear === 1 ? 'time' : 'times'} this year and they have given ${formatMoney(hh.rec.grantedByYear[S.year] || 0, S.country)}. They want to see the money you have stretch first.`, true);
  }
  if (repeatedAsksRefused(S, hh)) {
    return refuse(`Your parents said no because they have already helped you ${asksThisYear} ${asksThisYear === 1 ? 'time' : 'times'} this year and given ${formatMoney(hh.rec.grantedByYear[S.year] || 0, S.country)}. They want to see the money you have stretch first. You can ask again next year.`, true);
  }
  if (hh.parents.length && !hh.rich && hh.standing < 25) {
    return refuse(`Your parents said no because things between you are strained right now. Clear the air with them first; the money itself is not the whole story.`, true);
  }
  if (!cap.fortune) {
    const own = (Number(S.money?.cash) || 0) + (Number(S.money?.savings) || 0);
    const target = Math.round(rent * 1.5);
    if (S.player.age >= 35 && own > target * 12) {
      return refuse(`Your parents said no because you can cover this yourself: you hold ${formatMoney(Math.round(own), S.country)} and the ask is about ${aboutMoney(amount, S.country)}. They are keeping their savings for their own old age.`, true);
    }
  }
  /* 4. Grant exactly the amount named. */
  let source = '';
  if (cap.fortune) {
    const f = cap.fortune;
    const amtFortune = playerMoneyInFortune(S, amount, f);
    if (hh.ultra && amtFortune > f.fundLocal) takeFromEstate(f, amtFortune, S); else spend(f, amtFortune);
    f.yearGifts += amtFortune;
    addGrant(f, S, 'ask', amount, `asked ${p?.firstName || 'parents'} (parents' decision)`);
    source = hh.ultra ? 'from the family fund and your trust arrangements' : 'from the family fund';
    syncParentHoldings(S, f);
  } else {
    let left = amount;
    for (const parent of hh.parents) {
      const held = Math.max(0, convertCurrency(Number(parent.career?.savingsLocal) || 0, parent.residenceCountry || S.country, S.country, S.year));
      const share = cap.savings > 0 ? Math.min(left, Math.round(amount * held / cap.savings)) : 0;
      if (share > 0) {
        parent.career.savingsLocal = Math.max(0, (Number(parent.career.savingsLocal) || 0)
          - Math.round(convertCurrency(share, S.country, parent.residenceCountry || S.country, S.year)));
        left -= share;
      }
    }
    source = 'from their savings';
  }
  decide(true, amount, '');
  writeAskDeed(S, hh, 'helped_money', amount, purpose, { respect: -1 }, opts.rememberDeed);
  const names = hh.parents.map(x => x.firstName).join(' and ');
  walletMove(S, amount, names ? `Help from your parents (${names})` : 'Help from the family trust', 'family');
  const msg = !names
    ? `The family trust paid you ${askMoney(S, amount)}. Your parents set it up so it still helps after them.`
    : band.name === 'small'
    ? `Your ${who.noun} gave you ${askMoney(S, amount)}. It was a small ask and ${who.subject} did not think twice.`
    : band.name === 'large'
      ? `Your ${who.noun} gave you ${askMoney(S, amount)}. It is a big ask, and ${who.subject} said yes because of how things stand between you.`
      : `Your ${who.noun} gave you ${askMoney(S, amount)}. It was a medium ask, and ${who.subject} said yes because of how things stand between you.`;
  const partialNote = !asked && amount < Math.round(rent * 1.5)
    ? ` That is part of a fair ask: it is what they can spare right now, not a refusal.` : '';
  recordJournal(S, hh.divorced ? `${msg}${partialNote} The money came ${source}. Your parents keep separate households, so this was ${who.noun === 'mother' ? 'her' : 'his'} decision and ${who.noun === 'mother' ? 'her' : 'his'} money.` : `${msg}${partialNote} The money came ${source}. Asking either parent gets the same answer.`, 'relationship');
  return { ok: true, amount, askedAmount: amount, band: band.name, standing: hh.standing, msg: msg + partialNote };
}
export function askFortuneParent(S, p) {
  if (!isFortuneParent(S, p)) return null;
  return askParentsHousehold(S, p);
}

/* --- trust fund by class --------------------------------------------------
   Ultra-rich: full trust (family fortune). Rich: smaller trust (fortune).
   Middle: a small trust the parents set aside from their own savings, with
   real limits - it can never take more than a fifth of what they hold, and
   it pays out 25% at 18, 25% at 21, the rest at 25. Poor: no trust fund,
   because there is no spare money to set aside; help is only what the
   household truly has spare, said plainly when they are asked. */
export function familyTrustRecord(S) {
  ensureWealthClass(S);
  const cls = wealthClassOf(S);
  if (hasFortune(S)) {
    const f = ensureFamilyFortune(S);
    return { cls, kind: 'fortune', trust: f.trust, fundedLocal: fortuneInPlayerMoney(S, f.trust.fundedLocal || 0, f),
      conditions: f.trust.conditions || '25% at 18, 25% at 21, the rest at 25.',
      payouts: f.trust.payouts || [], released: f.trust.released };
  }
  if (cls !== 'middle') return { cls, kind: 'none', fundedLocal: 0, payouts: [],
    conditions: 'No trust fund: no spare money to set aside.' };
  if (!S.familyTrust || typeof S.familyTrust !== 'object') {
    S.familyTrust = { fundedLocal: 0, totalLocal: null, releasedTotal: 0, currency: fortuneCountryOf(S, null),
      released: { at18: false, at21: false, at25: false }, payouts: [],
      conditions: "Small fund from your parents' savings. Pays 25% at 18, 25% at 21, the rest at 25." };
  }
  /* Batch20 cut this to the payout line alone, losing the real limit a
     middle trust carries; a save written then gets the limit back. */
  if (S.familyTrust.conditions === 'Pays 25% at 18, 25% at 21, the rest at 25.')
    S.familyTrust.conditions = "Small fund from your parents' savings. Pays 25% at 18, 25% at 21, the rest at 25.";
  if (!S.familyTrust.currency) S.familyTrust.currency = fortuneCountryOf(S, null);
  return { cls, kind: 'middle', trust: S.familyTrust, fundedLocal: Math.round(convertCurrency(S.familyTrust.fundedLocal || 0, S.familyTrust.currency, S.country, S.year)),
    conditions: S.familyTrust.conditions, payouts: S.familyTrust.payouts || [], released: S.familyTrust.released };
}
export function tickMiddleTrust(S) {
  if (wealthClassOf(S) !== 'middle' || hasFortune(S)) return 0;
  const rec = familyTrustRecord(S), tr = rec.trust, hh = parentsHousehold(S);
  const trustCountry = tr.currency || fortuneCountryOf(S, null);
  const toTrust = (playerAmt) => Math.round(convertCurrency(playerAmt, S.country, trustCountry, S.year));
  const toPlayer = (trustAmt) => Math.round(convertCurrency(trustAmt, trustCountry, S.country, S.year));
  /* Money already set aside is the child's: it still pays out at 18/21/25
     if both parents die first. Only new set-asides need living parents. */
  /* Set-aside money keeps its value: revalue once a year with inflation,
     so a trust funded in 1980s pounds is not paid in 1980s pounds in 2003. */
  if (tr.fundedLocal > 0 && tr._revalueYear !== S.year) {
    if (tr._revalueYear) {
      const f = 1 + Math.max(0, inflationRate(trustCountry, S.year)) / 100;
      tr.fundedLocal = Math.round(tr.fundedLocal * f);
      if (tr.totalLocal != null) tr.totalLocal = Math.round(tr.totalLocal * f);
    }
    tr._revalueYear = S.year;
  }
  const age = S.player?.age ?? 0;
  const savings = householdSavingsLocal(S, hh);
  if (age < 18) {
    if (!hh.parents.length) return 0;
    /* set aside a little each year, never more than a fifth of their savings in total */
    const cap = Math.round(savings * 0.2);
    const add = Math.max(0, Math.min(Math.round(savings * 0.02), cap - toPlayer(tr.fundedLocal + (tr.releasedTotal || 0))));
    if (add > 0 && tr._fundedYear !== S.year) {
      tr._fundedYear = S.year;
      tr.fundedLocal += toTrust(add);
      tr.totalLocal = (tr.totalLocal || 0) + toTrust(add);
      let left = add;
      for (const parent of hh.parents) {
        const held = Math.max(0, convertCurrency(Number(parent.career?.savingsLocal) || 0, parent.residenceCountry || S.country, S.country, S.year));
        const share = savings > 0 ? Math.min(left, Math.round(add * held / savings)) : 0;
        if (share > 0) { parent.career.savingsLocal = Math.max(0, (Number(parent.career.savingsLocal) || 0) - Math.round(convertCurrency(share, S.country, parent.residenceCountry || S.country, S.year))); left -= share; }
      }
    }
    return 0;
  }
  if (tr.totalLocal == null) {
    if (!hh.parents.length) return 0; /* no living parents, no new fund from their savings */
    /* an adult middle life with no trust yet: seed the small fund once, capped
       by what they hold - and take it out of their savings, like the yearly
       set-asides, so the money is never created from nothing */
    const seed = Math.round(Math.min(savings * 0.2, eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard * 6, S.country, S.year)));
    tr.fundedLocal = Math.max(0, toTrust(seed)); tr.totalLocal = Math.max(0, toTrust(seed));
    let left = seed;
    for (const parent of hh.parents) {
      const held = Math.max(0, convertCurrency(Number(parent.career?.savingsLocal) || 0, parent.residenceCountry || S.country, S.country, S.year));
      const share = savings > 0 ? Math.min(left, Math.round(seed * held / savings)) : 0;
      if (share > 0) { parent.career.savingsLocal = Math.max(0, (Number(parent.career.savingsLocal) || 0) - Math.round(convertCurrency(share, S.country, parent.residenceCountry || S.country, S.year))); left -= share; }
    }
  }
  let paid = 0;
  for (const [releaseAge, share] of DIALS.trustRelease) {
    const key = 'at' + releaseAge;
    if (age >= releaseAge && !tr.released[key]) {
      tr.released[key] = true;
      /* The last stage pays everything left, so no rounding coin is stranded. */
      const amount = releaseAge === 25 ? Math.max(0, Math.round(tr.fundedLocal || 0))
        : Math.min(Math.round((tr.totalLocal || 0) * share), tr.fundedLocal);
      if (amount > 0) {
        tr.fundedLocal -= amount; tr.releasedTotal = (tr.releasedTotal || 0) + amount;
        const paidNow = toPlayer(amount); paid += paidNow;
        tr.payouts.push({ age: releaseAge, amountLocal: paidNow, country: S.country, year: S.year, month: S.month });
        walletMove(S, paidNow, 'Family trust release', 'family');
        recordJournal(S, `Your small family trust paid out ${formatMoney(paidNow, S.country)} at ${releaseAge}. Your parents set it aside from their savings over the years.`, 'money');
      }
    }
  }
  if (age >= 25 && tr.released.at18 && tr.released.at21 && tr.released.at25 && tr.fundedLocal > 0) {
    const amount = Math.round(tr.fundedLocal);
    tr.fundedLocal = 0; tr.releasedTotal = (tr.releasedTotal || 0) + amount;
    const paidNow = toPlayer(amount); paid += paidNow;
    tr.payouts.push({ age: 25, amountLocal: paidNow, country: S.country, year: S.year, month: S.month });
    walletMove(S, paidNow, 'Family trust release', 'family');
    recordJournal(S, `The rest of your small family trust, ${formatMoney(paidNow, S.country)}, was paid to you. Your parents set it aside for you, so it is yours in full.`, 'money');
  }
  return paid;
}

/* --- ledger view model --------------------------------------------------- */
export function familyLedgerView(S) {
  const f = ensureFamilyFortune(S);
  if (!f) return null;
  const pf = Math.max(0.0001, eraLocalCost(1000, S.country, S.year) / 1000);
  const real = (n) => Math.round(n / pf); /* in 2026 money */
  return { f, real, allowance: familyAllowanceMonthly(S), ask: askPreview(S, null), askCeiling: askCeiling(S) };
}

export { DIALS as FORTUNE_DIALS };

/* When the player dies, their stake in the family company is sold for real cash, so the estate holds cash that someone actually paid:
   1. each living sibling may buy an equal part of it at full value, as far as their own savings go (their savings fall by exactly what they pay);
   2. whatever they cannot pay for goes to outside investors at full value, and leaves the family.
   The company itself is untouched; ownership moves. Net worth is unchanged: the stake became cash. */
export function liquidateFamilyStakeOnDeath(S) {
  const f = S.familyFortune;
  if (!f?.own || !f.company || f.company.sold) return 0;
  const p = Number(f.own.player) || 0;
  if (p <= 0) return 0;
  const value = companyValue(f), living = aliveSiblings(S);
  let cash = 0, left = p, siblingPaid = 0, outsideCash = 0;
  const part = living.length ? r6(p / living.length) : 0;
  for (const id of living) {
    const cost = Math.round(value * part / 100); if (cost <= 0) continue;
    const q = S.people[id]; q.career = q.career || {};
    const cur = q.residenceCountry || S.country;
    const savOwn = Number(q.career.savingsLocal) || 0;
    const sav = convertCurrency(savOwn, cur, fortuneCountryOf(S, f), S.year); /* their savings in the fortune's money, to compare with the price */
    const frac = Math.max(0, Math.min(1, sav / cost));
    if (frac <= 0) continue;
    const pct = r6(part * frac), pay = Math.round(cost * frac);
    q.career.savingsLocal = Math.max(0, Math.round(savOwn - convertCurrency(pay, fortuneCountryOf(S, f), cur, S.year))); /* debited in their own currency */
    f.own.siblings[id] = r6((f.own.siblings[id] || 0) + pct); left = r6(left - pct); cash += pay; siblingPaid += pay;
  }
  if (left > 0) { const gross = Math.round(value * left / 100), net = gross; f.own.outside = r6((f.own.outside || 0) + left); cash += net; outsideCash = net; }
  f.own.player = 0; f.shares = { pct: 0, since: S.year }; sync(f);
  const cashPaid = cash > 0 ? payFromFortune(S, f, cash, `Your stake in ${f.company.name} was sold (${formatMoney(fortuneInPlayerMoney(S, siblingPaid, f), S.country)} from your siblings, ${formatMoney(fortuneInPlayerMoney(S, outsideCash, f), S.country)} from outside investors)`) : 0;
  recordJournal(S, `Your stake in ${f.company.name} was sold for ${formatMoney(cashPaid, S.country)}: your siblings bought what their savings allowed and outside investors bought the rest at full value.`, 'family');
  return cashPaid;
}
export const __takeFromEstate = takeFromEstate;
