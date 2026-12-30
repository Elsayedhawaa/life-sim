/* Realistic sale: rounded estimate range, asking price, buyer offers
   over months, accept/counter/wait, fees plain. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { saleEstimate, saleRangeWords, roundSaleMoney, tickSaleOffers, acceptSaleOffer, counterSaleOffer, waitSaleOffer, setSaleAsking } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
function life(seed = 7) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 34; S.age = 34; S.year = 1996; S.month = 4; S.pacing = 'monthly';
  S.money.cash = 5000000;
  S.housing.properties = [{ id: 'h1', name: 'Flat in Nasr City', shape: 'apartment', country: 'egy', city: 'Cairo', district: 'Nasr City',
    areaM2: 100, bedrooms: 2, bathrooms: 1, finishing: 'standard', nativeValue: 315432, valueInPlayerMoney: 315432,
    valueYear: 1996, conditionPct: 90, canLive: true, rentedOut: false, landlord: null, salePending: null, installmentRemaining: 20000 }];
  return S;
}
{ const S = life(); const est = saleEstimate(S, S.housing.properties[0]);
  ok(est.low < est.market && est.high > est.market, `range around market ${est.low}-${est.high}`);
  ok(est.low % 5000 === 0 && est.high % 5000 === 0, 'range rounded, never exact pound');
  ok(/about .* to /.test(saleRangeWords(S, est)), 'range words: ' + saleRangeWords(S, est));
  ok(est.netLow < est.low && est.feeLow > 0 && est.debtPayoff === 20000, 'fees and debt in net range');
  ok(roundSaleMoney(307312) === 305000, '307,312 rounds to about 305,000');
  const poor = life(); poor.housing.properties[0].conditionPct = 40;
  ok(saleEstimate(poor, poor.housing.properties[0]).market < est.market, 'worse condition, lower estimate');
  const tenanted = life(); tenanted.housing.properties[0].landlord = { tenant: { name: 'Mona' } };
  ok(saleEstimate(tenanted, tenanted.housing.properties[0]).market < est.market, 'tenant in place lowers estimate');
  const winter = life(); winter.month = 12;
  ok(saleEstimate(winter, winter.housing.properties[0]).demand < est.demand, 'winter demand lower than spring');
}
function offersInMonths(askingMult, seeds = 40) {
  let got = 0, totalOffer = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const S = life(seed); const est = saleEstimate(S, S.housing.properties[0]);
    sellOwnedProperty(S, 'h1', { asking: est.market * askingMult });
    for (let m = 0; m < 3 && !S.housing.properties[0].salePending.bestOffer; m++) { S.month++; tickSaleOffers(S); }
    const o = S.housing.properties[0].salePending.bestOffer;
    if (o) { got++; totalOffer += o.amount; }
  }
  return { got, avg: got ? totalOffer / got : 0 };
}
{ const cheap = offersInMonths(0.92), dear = offersInMonths(1.18);
  ok(cheap.got > dear.got, `below market sells faster (${cheap.got}/40 vs ${dear.got}/40 in 3 months)`);
  ok(cheap.avg > 0, 'offers arrive over time, avg about ' + Math.round(cheap.avg));
}
{ const S = life(3); const est = saleEstimate(S, S.housing.properties[0]);
  const res = sellOwnedProperty(S, 'h1', { asking: est.market });
  /* Weak29-A repin: the listing now names the tax it actually
     charges — 'any capital gains tax (modelled)' — where it used to
     claim the 2.5% fee covered unnamed 'seller taxes'. */
  ok(res.ok && /asking about/.test(res.msg) && /sell for about/.test(res.msg) && /2.5% closing fee and any capital gains tax \(modelled\)/.test(res.msg), 'listing msg plain: ' + res.msg);
  ok(!S.housing.properties[0].salePending.accepted && S.housing.properties[0].salePending.grossSale === 0, 'not sold at listing, no fixed price');
  for (let m = 0; m < 12 && !S.housing.properties[0].salePending.bestOffer; m++) { S.month++; tickSaleOffers(S); }
  const offer = S.housing.properties[0].salePending.bestOffer;
  ok(!!offer && offer.amount % 5000 === 0, 'buyer offer rounded about ' + offer?.amount);
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('sale-accept') && html.includes('Ask for more') && html.includes('Wait for another buyer'), 'card shows accept/counter/wait');
  const wait = waitSaleOffer(S, 'h1');
  ok(wait.ok && !S.housing.properties[0].salePending.bestOffer && S.housing.properties[0].salePending.asking > 0, 'wait turns offer down, listing stays');
  S.housing.properties[0].salePending.bestOffer = { amount: roundSaleMoney(est.market * 0.9), buyer: 'Test Buyer', at: 0 };
  const counter = counterSaleOffer(S, 'h1');
  ok(counter.ok && /counter|raised|walked away/.test(counter.msg), 'counter answered: ' + counter.msg);
  if (!S.housing.properties[0].salePending.accepted) {
    if (!S.housing.properties[0].salePending.bestOffer) S.housing.properties[0].salePending.bestOffer = { amount: roundSaleMoney(est.market * 0.95), buyer: 'Test Buyer', at: 0 };
    const acc = acceptSaleOffer(S, 'h1');
    ok(acc.ok && S.housing.properties[0].salePending.accepted && S.housing.properties[0].salePending.dueAt === S.year * 12 + S.month + 1, 'accept closes next month');
  }
  const reprice = setSaleAsking(S, 'h1', est.market * 0.9);
  ok(!reprice.ok, 'accepted sale cannot be repriced');
}
{ /* The card range is the range offers land in, never a floor an
     offer then goes under: sweep condition, tenant and asking price. */
  const S0 = life(); const est0 = saleEstimate(S0, S0.housing.properties[0], 100000);
  ok(est0.low === 88000 && est0.high === 105000, `100,000 market range is 88,000 to 105,000, so a 91,000 offer is inside it (${est0.low}-${est0.high})`);
  let checked = 0;
  for (const cond of [40, 70, 90]) for (const tenant of [false, true]) for (const mult of [0.8, 0.95, 1, 1.07, 1.18]) {
    for (let seed = 1; seed <= 20; seed++) {
      const S = life(seed); const prop = S.housing.properties[0];
      prop.conditionPct = cond; if (tenant) prop.landlord = { tenant: { name: 'Mona' } };
      const est = saleEstimate(S, prop);
      const res = sellOwnedProperty(S, 'h1', { asking: est.market * mult });
      if (!res.ok) continue;
      for (let m = 0; m < 24 && !prop.salePending.bestOffer; m++) { S.month = (S.month % 12) + 1; tickSaleOffers(S); }
      const o = prop.salePending.bestOffer;
      if (!o) continue;
      checked++;
      assert.ok(o.amount >= est.low && o.amount <= est.high,
        `offer ${o.amount} inside printed range ${est.low}-${est.high} (cond ${cond}, tenant ${tenant}, asking x${mult}, seed ${seed})`);
    }
  }
  ok(checked > 100, `every one of ${checked} swept offers landed inside its printed range`);
}
console.log('realistic-sale-logic: all assertions passed');
