/* v335 W104 — Parent housing agency: the player buys their parents a home.
   Before this there was no dedicated route: the only "housing" gestures were
   relationship-flavor events that moved no money and no title.

   DESIGN CALLS (all disclosed):
   1. CASH ONLY. A home still under the player's mortgage is the player's
      leveraged asset, not the parents' home — that route already exists via
      the ordinary property market (buyProperty, moveIn:false). A gift is a
      finished thing: full price, converted at the era rate, from the
      player's cash. No installment gifts.
   2. TITLE TRANSFERS to the parents for real. The home is recorded on the
      home-keeper parent's own assets (keeper.assets.home, the same shape
      syncParentAssets uses), in the parents' residence country and currency.
      It leaves the player's money entirely — no occupancy flag on the
      player's portfolio, no rental income, no quiet way to keep the asset.
   3. OCCUPANCY + UPKEEP are the parents'. They live in it; the recorded
      annual upkeep (0.5% of value, see revalueParentAssets) comes out of
      their own savings. The player is not billed afterwards.
   4. ESTATE TRANSFER uses the existing inheritance path: a surviving parent
      takes over the home; when the last parent dies, foldParentAssets folds
      its recorded value into the estate BEFORE the existing settlement
      (Sharia Al-Faraid / civil probate). The gift can come back to the
      player only as their real legal share — nothing is guaranteed.
   5. TRADE-IN: if the parents already own a recorded home, its current
      recorded value returns to their savings (the same rule syncParentAssets
      applies to its own upgrades). Nothing vanishes.
   6. A gifted home is marked giftedByPlayer; if the parents later trade up
      on their own savings (syncParentAssets), that is their right — the
      marker goes with the old home.
   7. The flavor event "Your Parents Are Selling the Family Home" is
      suppressed while a living parent owns a recorded home: the model says
      they own one, and an event that sells nothing on the record would be
      dishonest (eventsEverydayFamily.js). */

import { getHousingFor } from '../data/institutions.js';
import { eraLocalHouseCost, convertCurrency } from '../data/economy.js';
import { formatMoney, getCountry, countryNameInSentence } from '../data/countries.js';
import { recordJournal, walletMove } from '../core/schema.js';
import { clamp } from '../core/rng.js';
import { rememberDeed } from './soulEngine.js';
import { closingCostsQuote } from './economyEngine.js';
import { homeKeeper } from './familyFortune.js';

const UPKEEP_SHARE = 0.005; /* annual upkeep: 0.5% of the home's recorded value, a rule, not a study */

export function parentsHomeGiftOptions(S) {
  const father = S.people?.[S.relations?.fatherId], mother = S.people?.[S.relations?.motherId];
  const anyParent = [father, mother].find(p => p?.alive);
  if (!anyParent) return { ok: false, reason: 'No living parent.' };
  if ((S.player?.age ?? 0) < 18) return { ok: false, reason: 'You must be 18 to buy a home.' };
  const keeperId = homeKeeper(S);
  const keeper = keeperId ? S.people[keeperId] : null;
  if (!keeper) return { ok: false, reason: 'No living parent.' };
  const R = keeper.residenceCountry;
  if (!R) return { ok: false, reason: 'The record holds no country for your parents, so a home cannot be priced honestly.' };
  const options = getHousingFor(R, S.year)
    .filter(h => (h.launchYear || 0) <= S.year)
    .map(h => {
      const priceNative = Math.round(eraLocalHouseCost(h.price2026, R, S.year));
      /* Weak11-B: the deed's closing costs (modelled) are part of
         what signing takes, quoted here and charged below — this
         route used to hand over a title with no fees at all. */
      const closingNative = closingCostsQuote(S, priceNative, R).native;
      const pricePlayer = Math.round(convertCurrency(priceNative, R, S.country, S.year));
      const closingPlayer = Math.round(convertCurrency(closingNative, R, S.country, S.year));
      return { id: h.id, name: h.name, kind: h.kind, tier: h.tier, rooms: h.rooms, areaM2: h.areaM2, priceNative, closingNative, pricePlayer, closingPlayer, totalPlayer: pricePlayer + closingPlayer };
    })
    .filter(o => o.priceNative > 0)
    .sort((a, b) => a.priceNative - b.priceNative);
  return { ok: true, keeperId, keeperName: keeper.firstName, country: R, countryName: getCountry(R)?.name || R, options, currentHome: keeper.assets?.home || null };
}

export function buyParentsHomeGift(S, catalogId) {
  const q = parentsHomeGiftOptions(S);
  if (!q.ok) return { ok: false, msg: q.reason };
  const opt = q.options.find(o => o.id === catalogId);
  if (!opt) return { ok: false, msg: 'Property not found.' };
  if (S.money.cash < opt.totalPlayer) {
    return { ok: false, msg: `Need ${formatMoney(opt.totalPlayer, S.country)} cash: ${formatMoney(opt.pricePlayer, S.country)} price plus ${formatMoney(opt.closingPlayer, S.country)} closing costs (modelled). A home for your parents is bought outright, not on a plan you would still owe on.` };
  }
  const keeper = S.people[q.keeperId];
  const father = S.people?.[S.relations?.fatherId], mother = S.people?.[S.relations?.motherId];
  walletMove(S, -opt.pricePlayer, `Bought your parents a home: ${opt.name}`, 'family');
  if (opt.closingPlayer > 0) walletMove(S, -opt.closingPlayer, `Closing costs on your parents' home: ${opt.name} (notary, transfer tax, registration, modelled)`, 'family');
  keeper.career = keeper.career || {}; keeper.assets = keeper.assets || {};
  /* Trade-in: the old recorded home's value returns to their savings, the
     same rule syncParentAssets applies to its own upgrades (design call 5). */
  let traded = 0;
  if (keeper.assets.home) {
    traded = keeper.assets.home.country ? Math.round(convertCurrency(keeper.assets.home.price, keeper.assets.home.country, q.country, S.year)) : 0;
    keeper.career.savingsLocal = (Number(keeper.career.savingsLocal) || 0) + traded;
  }
  keeper.assets.home = { id: opt.id, kind: opt.kind, tier: opt.tier, price: opt.priceNative, closingCostsNative: opt.closingNative, closingCostsModelled: true, country: q.country, year: S.year, estate: false, giftedByPlayer: true };
  const downgrade = traded > opt.priceNative;
  for (const p of [father, mother]) {
    if (p?.alive) rememberDeed(S, p, 'gift', `You bought the family a home (${opt.name}).`, downgrade ? { affection: 4, trust: 4, respect: 2 } : { affection: 15, trust: 12, respect: 8 });
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 6);
  if (S.values) S.values.familyDevotion = clamp((S.values.familyDevotion || 65) + 3);
  recordJournal(S, `You bought your parents a home outright: ${opt.name} in ${countryNameInSentence(q.countryName)} for ${formatMoney(opt.pricePlayer, S.country)} plus ${formatMoney(opt.closingPlayer, S.country)} closing costs (modelled)${traded > 0 ? `; their old home's value (${formatMoney(traded, q.country)}) went back to their savings` : ''}. The title is theirs now.`, 'milestone');
  return { ok: true, msg: `Bought your parents ${opt.name}. The title is theirs.`, prop: keeper.assets.home };
}

/* Annual upkeep on recorded parent homes (design call 3) lives in
   familyFortune.revalueParentAssets — that module already touches every
   parent home once a year, and importing this file back would create a
   module cycle. UPKEEP_SHARE is exported so both sides state one number. */
export { UPKEEP_SHARE };
