/* Batch 11: a tenant at the player's own shop negotiates. The owner rents
   an empty shell, a named person chooses the business and offers a rent
   from the record, the market, the era and the district; the owner
   accepts, asks for more, or says no. Nothing signs itself. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, rentOutUnit, acceptShopOffer, counterShopOffer,
  declineShopOffer, shopOfferFor, shopMarketRentNative, stopUnitLease, tickLandlordMonth } from '../src/systems/propertyLandlord.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life({ city = 'Cairo', year = 1996, conditionPct = 96, value = 1200000 } = {}) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.pacing = 'monthly'; S.player.age = 34; S.age = 34;
  S.money.cash = 900000; S.activeScene = null;
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city, areaM2: 960, footprintM2: 240, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: value, valueInPlayerMoney: value, valueYear: year,
    conditionPct, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return { S, b, shop: b.units.find(u => u.kind === 'shop') };
}

/* ---- asking signs nothing; the offer is a person, not a trade ---- */
{
  const { S, shop } = life();
  const html0 = renderRealEstateTabHtml(S, {});
  ok(html0.includes('Rent to a business') && html0.includes('the tenant chooses the business'),
    'empty shell offers Rent to a business, tenant chooses');
  const cash0 = S.money.cash;
  const r = rentOutUnit(S, shop.id, 'long_term');
  ok(r.ok && /Nothing is signed yet/.test(r.msg), 'asking brings an offer, signs nothing: ' + r.msg);
  const offer = shopOfferFor(S, shop);
  ok(!!offer && offer.fullName.includes(' ') && offer.fullName !== offer.tradeLabel,
    `offer is from a named person (${offer.fullName}), not the trade`);
  ok(!shop.landlord.tenant && !shop.rentedOut && S.money.cash === cash0 && !shop.landlord.deposit.held,
    'no tenant, no rent, no deposit before the owner answers');
  ok(offer.offerNative > 0 && offer.offerNative <= offer.marketNative,
    `offer ${offer.offerNative} opens at or under market ${offer.marketNative}`);
  ok(offer.offerNative <= Math.floor(offer.incomeNative * 0.4),
    'offer is at most 40% of the person\'s income');
  ok(offer.reliability >= 40 && offer.reliability <= 95 && offer.termMonths >= 24,
    `person carries reliability ${offer.reliability} and a ${offer.termMonths}-month term`);
  const again = rentOutUnit(S, shop.id, 'long_term');
  ok(again.msg === r.msg && shopOfferFor(S, shop).fullName === offer.fullName,
    'asking again in the same month brings the same person, not a new draw');
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes(offer.fullName) && html.includes('Nothing is signed yet')
    && html.includes('shop-offer-accept') && html.includes('shop-offer-counter')
    && html.includes('shop-offer-decline') && html.includes('Ask for the market rent'),
    'screen shows the person, the offer, and accept / ask / say no');

  /* accept: a real person record moves in, at the agreed rent */
  const a = acceptShopOffer(S, shop.id);
  ok(a.ok && /they choose the business/.test(a.msg), 'owner accepts: ' + a.msg);
  const t = shop.landlord.tenant;
  ok(t.name === offer.fullName && t.personId && S.people[t.personId]?.fullName === offer.fullName,
    'tenant is a real person record with the offered name');
  ok(t.trade === offer.trade && t.reliability === offer.reliability,
    'tenant kept the business they chose and their own reliability');
  ok(shop.landlord.lease.rentNative === offer.offerNative
    && shop.landlord.lease.termMonths === offer.termMonths
    && shop.nativeMonthlyRent === offer.offerNative,
    'lease stands at the agreed rent and term');
  ok(shop.landlord.deposit.held && shop.landlord.deposit.amountLocal === offer.offerNative * 2
    && S.money.cash === cash0 + offer.offerNative * 2,
    'deposit is two months of the agreed rent and lands once');
  ok(!acceptShopOffer(S, shop.id).ok, 'a second accept signs nothing twice');

  /* stop, then a new negotiation is a new person, not the same draw */
  const stopShop = stopUnitLease(S, shop.id);
  ok(stopShop.ok && stopShop.notice && shop.rentedOut, 'stop the shop lease gives notice first (weak14-c)');
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickLandlordMonth(S, shop);
  ok(!shop.rentedOut && !shop.landlord?.tenant, 'notice runs out: tenant leaves, shell empty');
  const r2 = rentOutUnit(S, shop.id, 'long_term');
  ok(r2.ok && shopOfferFor(S, shop), 'shell can be offered again: ' + r2.msg);
}

/* ---- counter at a rent they can carry signs; over their top, they counter ---- */
{
  const { S, shop } = life();
  rentOutUnit(S, shop.id);
  const offer = shopOfferFor(S, shop);
  const ask = Math.min(offer.maxRentNative, offer.offerNative + 10);
  const c = counterShopOffer(S, shop.id, ask);
  ok(c.ok && shop.landlord.tenant && shop.landlord.lease.rentNative === ask,
    `counter they can carry is accepted and signs at ${ask}: ` + c.msg);
}
{
  const { S, shop } = life();
  rentOutUnit(S, shop.id);
  const offer = shopOfferFor(S, shop);
  offer.maxRentNative = offer.offerNative + 10; /* their top, on the record */
  const c = counterShopOffer(S, shop.id, Math.round(offer.maxRentNative * 1.05));
  ok(c.ok && !shop.landlord.tenant && shopOfferFor(S, shop).status === 'countered'
    && shopOfferFor(S, shop).offerNative === offer.maxRentNative,
    'a little over their top, they counter at their top and nothing signs: ' + c.msg);
  ok(!counterShopOffer(S, shop.id, offer.maxRentNative + 50).ok,
    'they do not counter twice');
  const a = acceptShopOffer(S, shop.id);
  ok(a.ok && shop.landlord.lease.rentNative === offer.maxRentNative,
    'owner accepts their top rent: ' + a.msg);
}

/* ---- a silly ask walks away; saying no leaves the shell empty ---- */
for (const mode of ['walk', 'decline']) {
  const { S, shop } = life();
  rentOutUnit(S, shop.id);
  const offer = shopOfferFor(S, shop);
  const cash0 = S.money.cash;
  const r = mode === 'walk'
    ? counterShopOffer(S, shop.id, offer.marketNative * 3)
    : declineShopOffer(S, shop.id);
  ok(r.ok && !shop.landlord.tenant && !shop.rentedOut && S.money.cash === cash0,
    `${mode}: shell stays empty, no money moves: ` + r.msg);
  ok(!rentOutUnit(S, shop.id).ok, `${mode}: nobody new is drawn the same month`);
  S.month += 1;
  const next = rentOutUnit(S, shop.id);
  ok(next.ok && shopOfferFor(S, shop) && shopOfferFor(S, shop).round > offer.round,
    `${mode}: next month a new person can ask: ` + next.msg);
}

/* ---- stale and illogical offers never sign ---- */
{
  const { S, shop } = life();
  rentOutUnit(S, shop.id);
  S.month += 1;
  ok(!acceptShopOffer(S, shop.id).ok && !shop.landlord.tenant,
    'last month\'s offer has ended and signs nothing');
}
{
  const { S, shop } = life();
  rentOutUnit(S, shop.id);
  const offer = shopOfferFor(S, shop);
  offer.incomeNative = Math.floor(offer.offerNative / 0.4) - 1000; /* rent now over the line */
  const people0 = Object.keys(S.people).length;
  ok(!acceptShopOffer(S, shop.id).ok && !shop.landlord.tenant
    && Object.keys(S.people).length === people0,
    'a rent the person cannot carry is refused, no person created');
}
{
  /* a shell priced far past what anyone here earns stays empty, with a reason */
  const { S, shop } = life({ year: 1970 });
  const r = rentOutUnit(S, shop.id);
  ok(!r.ok && !shop.landlord.tenant && /stays empty/.test(r.msg),
    'nobody who can pay, nobody auto-accepts: ' + r.msg);
}

/* ---- market rent reads district, condition, era and the empty record ---- */
{
  const prime = life({ city: 'Zamalek' });
  const quiet = life({ city: 'Shubra' });
  ok(shopMarketRentNative(prime.S, prime.shop, { rentMult: 1 })
    > shopMarketRentNative(quiet.S, quiet.shop, { rentMult: 1 }),
    'same shell lets for more in a prime district than a quiet one');
  const worn = life({ conditionPct: 40 });
  const sound = life({ conditionPct: 96 });
  ok(shopMarketRentNative(worn.S, worn.shop, { rentMult: 1 })
    < shopMarketRentNative(sound.S, sound.shop, { rentMult: 1 }),
    'a worn shell lets for less than a sound one');
  const emptyLong = life();
  emptyLong.shop.landlord.voidMonths = 12;
  ok(shopMarketRentNative(emptyLong.S, emptyLong.shop, { rentMult: 1 })
    < shopMarketRentNative(sound.S, sound.shop, { rentMult: 1 }),
    'a shell empty a year asks less than a fresh one');
  const later = life({ year: 2020 });
  ok(shopMarketRentNative(later.S, later.shop, { rentMult: 1 })
    !== shopMarketRentNative(sound.S, sound.shop, { rentMult: 1 }),
    'market rent moves with the era, not one typed figure');
  const early = life({ year: 1990, value: 300000 });
  const r = rentOutUnit(early.S, early.shop.id);
  ok(!r.ok || shopOfferFor(early.S, early.shop).trade !== 'mobile',
    'no mobile phone shop is chosen before it exists (1990)');
}

console.log('batch11 shop tenant negotiation: all assertions passed');
