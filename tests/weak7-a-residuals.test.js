/* Weak7 slice A: the five named weak6-D residuals, pinned biting.
   1. Passport renewal: issuing country's local counter fee, a share
      of its own monthly basket (modelled), Egypt anchored to the
      judge-pinned 936 EGP in 2012. Before: $145 at market FX in
      every country (Egypt 2025: 7,138 EGP = 1.38 baskets; UAE 0.12).
      After: 0.14-0.29 of the adult basket in all 18 in 2025.
   2. Parents' income: basket-scaled at Egypt's own basket multiple,
      Egypt unchanged to the pound. Before (same-year 2015, dad+mom
      over the local basket): Egypt 1.60/3.94/15.16/116.6 for
      poor/middle/rich/ultra, USA 2.62 baskets poor on the probe
      fixture and ultra 190. After: the Egypt multiples in all 18.
   3. Business exit: SDE valuation, greater of the 0.5x capital asset
      floor or 2.4x annualised average net, plus retained cash and
      assets. Before: 0.7x capital + 2.8yr profit (Saudi cafe sale
      1.92x capital after one year, 2.19x with the year's net).
      After: Saudi cafe sale 1.09x, total with net 1.36x; immediate
      sale at most 0.50x capital across every trade probed.
   4. Egypt minimum pension: era-scaled below 1997 on the wage
      index, through 138 EGP in 1997 and flat to 2010 as sourced.
      Before: flat 138 from 1975 (1980: 1.28x a 4x-basket gross).
      After: 1980 pays 10 EGP, 0.09x that gross, the 1997 share.
   5. Gold: fractional (two-decimal) buy/sell quotes. Before: 1965
      Egypt 10g bought for 4 EGP and sold back for 4, zero spread.
      After: buy 3.90, sell 3.84, spread 0.06 (1.5%).
   Run directly: node tests/weak7-a-residuals.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const e = await import('../src/data/economy.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { businessValueParts } = await import('../src/data/businessValuation.js');

const adult = (country, year = 2025) => {
  const S = createNewLifeState({ country, birthYear: Math.min(2015, year - 35), seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = year; S.month = 1; S.money.cash = 3e8; S.money.savings = 0;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: year - 2, expiresYear: year + 8 }];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
};
const adultBasket = S => econ.livingBasketPreview(S, 'comfortable');

/* ---- 1. passport fee: local basket share, Egypt 2012 anchor ---- */
{
  assert.equal(e.passportFeeLocal('egy', 2012), 936, 'Egypt 2012 fee is the judge-pinned 936 EGP');
  const S12 = adult('egy', 2012);
  assert.equal(visa.passportRenewalQuote(S12, 'egy').feeLocal, 936, 'the 2012 Egyptian quote is 936 EGP');
  for (const c of COUNTRY_IDS) {
    const S = adult(c);
    const q = visa.passportRenewalQuote(S, c);
    const share = q.feeLocal / adultBasket(S);
    assert.ok(share >= 0.10 && share <= 0.32, `${c} 2025 passport fee ${q.feeLocal} is ${share.toFixed(3)} baskets (band 0.10-0.32, was 0.12-1.38 at market FX)`);
    const c0 = S.money.cash;
    const r = visa.renewPassport(S, c);
    assert.equal(r.ok, true, `${c} renewal lands: ${r.msg}`);
    assert.equal(c0 - S.money.cash, q.feeLocal, `${c} quote equals charge exactly`);
  }
  /* Era sanity: no era prices the Egyptian fee at several baskets. */
  for (const y of [1965, 1980, 1995, 2012, 2025]) {
    const S = adult('egy', y);
    const share = visa.passportRenewalQuote(S, 'egy').feeLocal / adultBasket(S);
    assert.ok(share <= 1.40, `Egypt ${y} fee is ${share.toFixed(2)} baskets, not the old 5.70 (1965) / 3.85 (1980)`); /* weak15-d repin: 1965 basket 10 -> 9 EGP at the same 12 EGP fee, share 1.20 -> 1.33 */
  }
  /* The issuing country sets the fee: a British booklet renewed from
     Germany pays the British fee converted, not the German fee. */
  const S = adult('deu');
  S.legal.citizenships = ['deu', 'gbr'];
  S.legal.passports = [
    { country: 'deu', issuedYear: 2020, expiresYear: 2030 },
    { country: 'gbr', issuedYear: 2019, expiresYear: 2029 }];
  assert.equal(visa.passportRenewalQuote(S, 'deu').feeLocal, 133, 'German fee in Germany, 2025');
  assert.equal(visa.passportRenewalQuote(S, 'gbr').feeLocal, 135, 'British fee converted to EUR at the consulate, 2025');
}

/* ---- 2. parents' income: Egypt rent-included basket multiples in all 18 (Elsayed ruling 2026-12-21) ---- */
{
  const dadTotal = S => {
    const dad = S.people[S.relations.fatherId];
    return (Number(dad.career.monthlyIncomeNative) || 0) + (Number(dad.career.holdingsIncomeLocal) || 0);
  };
  for (const year of [1980, 2015]) {
    const egyMultiples = ['poor', 'middle', 'rich', 'ultra_rich'].map(w => {
      const S = createNewLifeState({ country: 'egy', birthYear: year, seed: 99, wealthClass: w });
      ensureExtendedState(S);
      return dadTotal(S) / e.monthlyBasketWithRentLocal('egy', year);
    });
    for (const c of COUNTRY_IDS) {
      ['poor', 'middle', 'rich', 'ultra_rich'].forEach((w, i) => {
        const S = createNewLifeState({ country: c, birthYear: year, seed: 99, wealthClass: w });
        ensureExtendedState(S);
        const mult = dadTotal(S) / e.monthlyBasketWithRentLocal(c, year);
        assert.ok(Math.abs(mult / egyMultiples[i] - 1) < 0.02,
          `${c} ${year} ${w} father earns ${mult.toFixed(2)} local baskets, Egypt's ${egyMultiples[i].toFixed(2)} (within 2%)`);
        const total = econ.parentsMonthlyIncomeLocal(S) / e.monthlyBasketWithRentLocal(c, year);
        assert.ok(total >= egyMultiples[i] * 0.98 && total <= egyMultiples[i] * 1.75,
          `${c} ${year} ${w} parents together ${total.toFixed(2)} baskets (father alone to father+working mother)`);
      });
    }
  }
  /* Egypt itself is unchanged to the pound on the probe fixture. */
  const egy = ['poor', 'middle', 'rich', 'ultra_rich'].map(w => {
    const S = createNewLifeState({ country: 'egy', birthYear: 2015, seed: 99, wealthClass: w });
    ensureExtendedState(S);
    return econ.parentsMonthlyIncomeLocal(S);
  });
  assert.deepEqual(egy, [2129, 5225, 20124, 154800], 'Egyptian parents earn exactly what they earned before');
}

/* ---- 3. business exit: SDE multiple, no double count, no flip ---- */
{
  /* Formula identity on a synthetic shop: value is the greater of
     the floor or 2.4x annual net, never floor-plus-multiple. */
  const shop = net => ({
    capitalInvested: 100000, retainedCash: 0, equityOwned: 100,
    history: Array.from({ length: 12 }, (_, i) => ({ year: 2025, month: i + 1, net })),
  });
  assert.equal(businessValueParts(shop(0)).value, 50000, 'a profitless shop is worth its 0.5x capital floor');
  assert.equal(businessValueParts(shop(10000)).value, 288000, 'a shop netting 10,000/mo is worth 2.4x annual net, not 0.7x capital plus 2.8 years');
  assert.equal(businessValueParts(shop(-5000)).value, 50000, 'a losing shop holds the floor, no negative earnings term');

  /* The named Saudi cafe, and the other probe countries. */
  const expected = { sau: [0.85, 1.45], egy: [0.85, 0.65], usa: [0.85, 0.60], deu: [0.85, 0.40] };
  for (const c of ['egy', 'usa', 'sau', 'deu']) {
    const S = adult(c);
    S.money.cash = adultBasket(S) * 12 * 30;
    const c0 = S.money.cash;
    assert.equal(biz.createBusiness(S, 'cafe', 'Weak7 Probe Cafe').ok, true, `${c} cafe launches`);
    const capital = c0 - S.money.cash;
    const imm = JSON.parse(JSON.stringify(S));
    const ci = imm.money.cash;
    assert.equal(biz.sellBusiness(imm, imm.career.businesses[0].id).ok, true, `${c} immediate sale lands`);
    const immRatio = (imm.money.cash - ci) / capital;
    assert.ok(immRatio <= expected[c][0], `${c} immediate cafe sale ${immRatio.toFixed(3)}x capital (band <=0.85, no flip printer)`);
    const n0 = S.money.cash;
    for (let i = 0; i < 12; i++) { S.month = i + 1; econ.settleHouseholdMonth(S); }
    const net = S.money.cash - n0;
    const c1 = S.money.cash;
    assert.equal(biz.sellBusiness(S, S.career.businesses[0].id).ok, true, `${c} year-one sale lands`);
    const total = (net + (S.money.cash - c1)) / capital;
    assert.ok(total <= expected[c][1], `${c} cafe year-one net+sale ${total.toFixed(3)}x capital (band <=${expected[c][1]}; Saudi was 2.19x)`);
  }

  /* Every trade that launches in Saudi Arabia: an immediate sale
     never prints, and the sale price never exceeds the SDE identity
     (2.4x the settled year's business net, or the floor, plus cash
     and assets, before exit bills). Trades whose own earnings exceed
     their capital in year one are an earnings residual, not a
     valuation one: the multiple is what is pinned here. */
  const types = biz.listAllBusinessVentures(adult('sau')).map(v => v.id);
  let launched = 0;
  for (const t of types) {
    const S = adult('sau');
    const c0 = S.money.cash;
    const r = biz.createBusiness(S, t, 'Weak7 Probe');
    if (!r.ok) continue;
    launched++;
    const capital = c0 - S.money.cash;
    const imm = JSON.parse(JSON.stringify(S));
    const ci = imm.money.cash;
    if (biz.sellBusiness(imm, imm.career.businesses[0].id).ok) {
      const immRatio = (imm.money.cash - ci) / capital;
      assert.ok(immRatio <= 0.85, `sau ${t} immediate sale ${immRatio.toFixed(3)}x capital (band <=0.85)`);
    }
    for (let i = 0; i < 12; i++) { S.month = i + 1; econ.settleHouseholdMonth(S); }
    const b = S.career.businesses[0];
    if (!b) continue;
    const parts = businessValueParts(b, S);
    assert.equal(parts.value, Math.max(parts.floor, parts.sdeValue) + parts.cash + parts.assets,
      `sau ${t} value is floor-or-SDE plus cash/assets, never both`);
    assert.ok(parts.sdeValue <= Math.round(Math.max(0, (b.history || []).reduce((n, h) => n + h.net, 0)) * 2.4) + 1,
      `sau ${t} SDE value ${parts.sdeValue} is at most 2.4x its settled year net`);
  }
  assert.ok(launched >= 40, `${launched} Saudi trades probed`);
}

/* ---- 4. Egypt minimum pension: era-scaled through 138 in 1997 ---- */
{
  assert.equal(e.statutoryMinPensionMonthly('egy', 1997).monthly, 138, '1997 passes through the judge-pinned 138 EGP');
  assert.equal(e.statutoryMinPensionMonthly('egy', 2010).monthly, 138, '2010 stays the sourced 138 EGP');
  assert.equal(e.statutoryMinPensionMonthly('egy', 2011).monthly, null, 'after 2010 the gap stays a gap');
  assert.equal(e.statutoryMinPensionMonthly('egy', 1980).monthly, 10, '1980 pays 10 EGP, not a flat 138');
  for (const y of [1975, 1980, 1990, 1997]) {
    const S = adult('egy', y);
    const repl = e.statutoryMinPensionMonthly('egy', y).monthly / (adultBasket(S) * 4);
    assert.ok(repl >= 0.05 && repl <= 0.15, `${y} minimum pension replaces ${repl.toFixed(3)} of a 4x-basket gross (band 0.05-0.15; 1980 was 1.28)`);
  }
  const ladder = [1975, 1980, 1985, 1990, 1995, 1997].map(y => e.statutoryMinPensionMonthly('egy', y).monthly);
  assert.ok(ladder.every((v, i) => i === 0 || v >= ladder[i - 1]), `the floor rises with the era: ${ladder.join('/')}`);
}

/* ---- 5. gold: fractional quotes, spread survives 1965 rounding ---- */
{
  const S = adult('egy', 1965);
  const buyQ = econ.goldBuyQuote(S, 10);
  assert.equal(buyQ.total, 3.9, '1965 Egypt 10g quotes 3.90 EGP, not a rounded 4');
  const c0 = S.money.cash;
  assert.equal(econ.buyGold21k(S, 10).ok, true, '1965 gold buys');
  assert.ok(Math.abs((c0 - S.money.cash) - buyQ.total) < 0.001, 'buy quote equals charge exactly');
  const sellQ = econ.goldSaleQuote(S, 10);
  assert.equal(sellQ.proceeds, 3.84, '1965 Egypt 10g sells back for 3.84 EGP');
  assert.equal(sellQ.spread, 0.06, 'the 1.5% spread is 0.06 EGP, not rounded to zero');
  const c1 = S.money.cash;
  assert.equal(econ.sellGold21k(S, 10).ok, true, '1965 gold sells');
  assert.ok(Math.abs((S.money.cash - c1) - sellQ.proceeds) < 0.001, 'sell quote equals payout exactly');
  assert.ok(S.money.cash < c0, 'a same-month gold round trip loses the spread, never prints');
  for (const [c, y] of [['egy', 1965], ['usa', 1965], ['ind', 1965], ['egy', 1980], ['egy', 2025], ['jpn', 2025]]) {
    const T = adult(c, y);
    const bq = econ.goldBuyQuote(T, 10), sq = econ.goldSaleQuote(T, 10);
    const spread = 1 - sq.proceeds / bq.total;
    assert.ok(spread >= 0.005 && spread <= 0.04, `${c} ${y} 10g spread ${spread.toFixed(4)} (band 0.005-0.04)`);
  }
}

console.log('weak7-a-residuals: all assertions passed (passport basket fee, parents basket multiples, SDE exit, pension era scale, fractional gold)');
