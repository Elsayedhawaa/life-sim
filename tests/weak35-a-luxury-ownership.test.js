/* Weak35 slice A: luxury ownership / rich money sinks.
   Before (measured on weak34 dc8f3366, grep-verified): yacht
   in 3 files under src/, private jet in 1, racehorse in 0,
   art collection in 2, watch collection in 0. A rich life
   ended with tens of millions and no decision needing it.
   All figures added are modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines, computeNetWorthLocal } =
  await import('../src/core/schema.js');
const lx = await import('../src/systems/luxuryOwnership.js');
const data = await import('../src/data/luxuryOwnershipData.js');
const { estateValue } = await import('../src/systems/estateShares.js');
const { recordMarriageAssets, settleGameDivorce } = await import('../src/systems/divorceModel.js');
const { formatMoney } = await import('../src/data/countries.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1985, seed: opts.seed ?? 7, familyTier: 'wealthy' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 40; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 200000000; S.pacing = 'monthly';
  return S;
};
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    lx.tickLuxuryAfterSettlement(S);
  }
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);

/* 1. The catalogue covers every promised asset, era-gated. */
{
  const kinds = [...new Set(data.LUXURY_TIERS.map(t => t.kind))].sort();
  assert.deepEqual(kinds, ['art', 'charter', 'fraction', 'horse', 'jet', 'watch', 'wine', 'yacht'],
    'yacht, jet, fractional, charter, racehorse, art, watch and wine all stand');
  assert.equal(data.LUXURY_TIERS.filter(t => t.kind === 'yacht').length, 4, 'four yacht size tiers');
  assert.equal(data.LUXURY_TIERS.filter(t => t.kind === 'jet').length, 3, 'three jet tiers');
  assert.equal(data.LUXURY_TIER_BY_ID.fracLight.from, 1986, 'fractional shares from the NetJets era');
  assert.equal(data.LUXURY_TIER_BY_ID.charter25.from, 1965, 'charter hours before fractional');
  assert.equal(Object.keys(data.LUXURY_TAX).length, 18, 'all 18 countries carry a purchase-tax rule');
  for (const t of data.LUXURY_TIERS) {
    assert.ok(t.priceUsd2026 > 0 && t.upkeepParts.length > 10, `${t.id}: price and upkeep parts named`);
    assert.ok(t.charterCap < 1, `${t.id}: charter cap below upkeep, no printer by construction`);
  }
  assert.equal(data.luxuryTaxRule('uae', 2017).rate, 0, 'no UAE VAT before 2018');
  assert.equal(data.luxuryTaxRule('uae', 2025).rate, 0.05);
  assert.equal(data.luxuryTaxRule('egy', 2025).rate, 0.14);
  assert.equal(data.luxuryTaxRule('gbr', 1965).rate, 0.10, 'pre-VAT UK rate stands');
}

/* 2. Quote = charge exact, tax named, cash-only refusal whole. */
{
  const S = mk('gbr');
  const q = lx.luxuryBuyQuote(S, 'yacht24');
  assert.equal(q.ok, true);
  assert.equal(q.taxLocal, Math.round(q.priceLocal * 0.20), 'UK VAT modelled at 20%');
  assert.equal(q.totalLocal, q.priceLocal + q.taxLocal);
  assert.ok(q.line.includes(`price exactly ${formatMoney(q.priceLocal, 'gbr')} plus modelled VAT of exactly ${formatMoney(q.taxLocal, 'gbr')} (20%), ${formatMoney(q.totalLocal, 'gbr')} in all, charged now in cash.`),
    'quote names price, tax and total in one sentence');
  assert.ok(q.line.includes('Banks do not lend against this here, so it is cash only and savings are not touched.'),
    'cash-only sentence stands');
  assert.ok(q.line.includes(`Upkeep is exactly ${formatMoney(q.upkeepMonthlyLocal, 'gbr')} a month for crew, mooring, insurance and maintenance, locked at purchase and charged monthly.`),
    'upkeep quoted exact with its parts');
  const cash0 = S.money.cash;
  const r = lx.buyLuxury(S, 'yacht24');
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, q.totalLocal, 'charge equals quote to the unit');
  assert.equal(r.asset.upkeepMonthlyLocal, q.upkeepMonthlyLocal);
  assert.ok(journalHas(S, r.msg), 'purchase journalled whole');

  const poor = mk('gbr', { cash: 1000 });
  const refusal = lx.buyLuxury(poor, 'yacht24');
  assert.equal(refusal.ok, false);
  assert.equal(refusal.msg,
    `The 24-metre motor yacht costs ${formatMoney(q.totalLocal, 'gbr')} and you hold ${formatMoney(1000, 'gbr')} in cash. Nothing was charged.`,
    'affordability refusal is one whole sentence before money moves');
  assert.equal(poor.money.cash, 1000, 'refusal moved no money');
  assert.equal(poor.luxury.assets.length, 0);
}

/* 3. Era and country locks are honest sentences, no charge. */
{
  const S = mk('usa', { year: 1975 });
  const frac = lx.luxuryBuyQuote(S, 'fracLight');
  assert.equal(frac.ok, false);
  assert.equal(frac.lock,
    'A fractional jet share does not exist yet in 1975 (modelled from 1986, the NetJets era): before it, a private jet is owned whole or chartered by the hour. Nothing is charged.');
  assert.equal(lx.luxuryBuyQuote(S, 'charter25').ok, true, 'charter hours stand in 1975');
  assert.equal(lx.luxuryBuyQuote(S, 'jetLarge').ok, false, 'large-cabin jet not sold in 1975');
  const che = mk('che');
  const yacht = lx.luxuryBuyQuote(che, 'yacht12');
  assert.equal(yacht.ok, false);
  assert.equal(yacht.lock,
    'Switzerland is landlocked (modelled): a lake boat is not a yacht, and no sea berth is modelled here, so no yacht is sold to you here. Nothing is charged.');
  assert.equal(lx.luxuryBuyQuote(che, 'art250').ok, true, 'art still sells in Switzerland');
  const kid = mk('usa', { age: 16 });
  assert.equal(lx.luxuryBuyQuote(kid, 'watch15').lock, 'Luxury ownership in your own name opens at 18.');
}

/* 4. Monthly tick settles exactly the quoted upkeep; arrears
      stand named and net in net worth; forced sale past half. */
{
  const S = mk('usa');
  const r = lx.buyLuxury(S, 'jetLight');
  const upkeep = r.asset.upkeepMonthlyLocal;
  assert.ok(upkeep > 0);
  const cash0 = S.money.cash;
  advance(S, 1);
  assert.equal(cash0 - S.money.cash, upkeep, 'one tick charges exactly the quoted upkeep');
  advance(S, 11);
  assert.equal(r.asset.totalUpkeepLocal, upkeep * 12, 'a year of ticks is twelve quoted upkeeps');

  S.money.cash = 0;
  advance(S, 1);
  assert.equal(r.asset.arrearsLocal, upkeep, 'unpaid upkeep becomes arrears, not debt or forgiveness');
  const line = netWorthLines(S).find(l => l.id === 'luxury:' + r.asset.id);
  assert.equal(line.value, lx.luxuryValueLocal(S, r.asset) - upkeep,
    'net worth nets arrears against the named asset');
  const payRefusal = lx.payLuxuryArrears(S, r.asset.id);
  assert.equal(payRefusal.ok, false, 'arrears cannot be cleared without cash');
  S.money.cash = upkeep;
  assert.equal(lx.payLuxuryArrears(S, r.asset.id).ok, true);
  assert.equal(r.asset.arrearsLocal, 0);

  /* Arrears past half the value force a sale. */
  const S2 = mk('usa');
  const w = lx.buyLuxury(S2, 'watch15');
  w.asset.arrearsLocal = Math.round(lx.luxuryValueLocal(S2, w.asset) * 0.6);
  S2.money.cash = 0;
  advance(S2, 1);
  assert.equal(S2.luxury.assets.length, 0, 'forced sale removes the asset');
  assert.ok((S2.journal || []).some(j => j.text.startsWith(
    'Arrears on the watch collection piece, steel sports watch passed half its value, so it was sold to cover them (modelled):')),
    'forced sale journalled whole');
}

/* 5. Depreciation curve and resale spread with delay, exact. */
{
  const S = mk('usa');
  const r = lx.buyLuxury(S, 'yacht24');
  const dayOne = lx.luxuryValueLocal(S, r.asset);
  assert.equal(dayOne, Math.round(r.asset.priceLocal * 0.85), 'worth 85% of price the day you buy');
  advance(S, 12);
  const yearOne = lx.luxuryValueLocal(S, r.asset);
  assert.ok(yearOne < dayOne, 'value falls over the first year');
  assert.equal(yearOne, Math.round(r.asset.priceLocal * Math.max(0.22, 0.85 * 0.94)),
    'curve is the stated one');
  const q = lx.luxurySaleQuote(S, r.asset);
  assert.equal(q.proceedsLocal, q.valueLocal - Math.round(q.valueLocal * 0.08),
    'proceeds are value less the 8% spread');
  const listed = lx.listLuxuryForSale(S, r.asset.id);
  assert.equal(listed.ok, true);
  assert.ok(listed.delayMonths >= 2 && listed.delayMonths <= 6, 'sale waits the modelled delay');
  const cashBefore = S.money.cash;
  advance(S, listed.delayMonths - 1);
  assert.equal(S.luxury.assets.length, 1, 'not sold before the buyer lands');
  advance(S, 1);
  assert.equal(S.luxury.assets.length, 0, 'sold when the wait runs out');
  const soldLine = (S.journal || []).find(j => j.text.startsWith('The 24-metre motor yacht sold (modelled):'));
  assert.ok(soldLine, 'sale journalled');
  assert.ok(S.money.cash > cashBefore - r.asset.upkeepMonthlyLocal * listed.delayMonths,
    'proceeds landed net of upkeep during the wait');
}

/* 6. No money printer: charter income and prize money measured
      over many hashed months sit below upkeep. */
{
  const S = mk('usa');
  const yacht = lx.buyLuxury(S, 'yacht40').asset;
  lx.setLuxuryCharterOut(S, yacht.id, true);
  const horse = lx.buyLuxury(S, 'horseSole').asset;
  let charter = 0, prizes = 0, zeroPrizeMonths = 0;
  const base = S.year * 12 + S.month;
  for (let i = 1; i <= 6000; i++) {
    const c = lx.luxuryCharterIncomeLocal(S, yacht, base + i);
    assert.ok(c < yacht.upkeepMonthlyLocal, 'charter income never reaches upkeep in any month');
    charter += c;
    const p = lx.luxuryPrizeLocal(S, horse, base + i);
    if (p === 0) zeroPrizeMonths++;
    prizes += p;
  }
  const charterShare = charter / (6000 * yacht.upkeepMonthlyLocal);
  const prizeShare = prizes / (6000 * horse.baseUpkeepMonthlyLocal);
  console.log(`EV measured over 6000 hashed months: charter income ${(charterShare * 100).toFixed(1)}% of upkeep, ` +
    `prize money ${(prizeShare * 100).toFixed(1)}% of upkeep, zero-prize months ${(zeroPrizeMonths / 60).toFixed(1)}%`);
  assert.ok(charterShare < 0.35, `charter EV ${charterShare} well below upkeep`);
  assert.ok(prizeShare < 0.85, `prize EV ${prizeShare} below upkeep: most horses lose`);
  assert.ok(zeroPrizeMonths / 6000 > 0.65, 'most months pay no prize money');
}

/* 7. Fractional share, charter hours, horse retirement, wine. */
{
  const S = mk('usa', { year: 1990 });
  const frac = lx.buyLuxury(S, 'fracLight');
  assert.equal(frac.ok, true, 'fractional share sells in 1990');
  assert.equal(lx.setLuxuryCharterOut(S, frac.asset.id, true).msg,
    'The one-eighth share in a light jet cannot be chartered out (modelled). Nothing changed.');

  const block = lx.buyLuxury(S, 'charter25');
  assert.equal(block.asset.hoursLeft, 25);
  assert.equal(lx.flyCharterHours(S, block.asset.id).ok, true);
  assert.equal(block.asset.hoursLeft, 20);
  advance(S, 25);
  assert.equal(S.luxury.assets.some(a => a.id === block.asset.id), false,
    'unused charter hours expire and leave the record');
  assert.ok((S.journal || []).some(j => j.text.includes('prepaid charter hours expired unused (modelled)')),
    'expiry named, never silent');

  const S2 = mk('usa');
  const horse = lx.buyLuxury(S2, 'horseShare').asset;
  const racingUpkeep = horse.upkeepMonthlyLocal;
  advance(S2, 61);
  assert.equal(horse.retired, true, 'horse retires after about 5 years');
  assert.equal(horse.upkeepMonthlyLocal, Math.round(horse.baseUpkeepMonthlyLocal * 0.4));
  assert.ok(horse.upkeepMonthlyLocal < racingUpkeep);
  assert.equal(lx.luxuryPrizeLocal(S2, horse), 0, 'no prize money after retirement');

  const wine = lx.buyLuxury(S2, 'wine30').asset;
  const before = wine.valueLocal;
  assert.equal(lx.drinkWine(S2, wine.id).ok, true);
  assert.equal(wine.valueLocal, before - Math.round(before * 0.10), 'drinking destroys a tenth, exact');
}

/* 8. Net worth and estate name the asset; divorce settles it. */
{
  const S = mk('usa');
  const r = lx.buyLuxury(S, 'art2500');
  const line = netWorthLines(S).find(l => l.id === 'luxury:' + r.asset.id);
  assert.equal(line.label, 'art collection piece, blue-chip name');
  assert.equal(line.value, r.asset.valueLocal);
  const est = estateValue(S, 'player');
  const part = est.parts.find(p => p.id === 'luxury:' + r.asset.id);
  assert.equal(part.label, 'the sale of art collection piece, blue-chip name',
    'estate names the sale of the piece, not silent cash');
  assert.equal(part.amount, r.asset.valueLocal);
  assert.ok(computeNetWorthLocal(S) > 0);

  /* Marital luxury settles at divorce; premarital stays. */
  const D = mk('usa');
  const premarital = lx.buyLuxury(D, 'watch80').asset;
  const couple = { id: 'c1', stage: 'married', partners: ['player', 'sp1'], country: 'usa', money: {} };
  recordMarriageAssets(D, couple);
  const marital = lx.buyLuxury(D, 'yacht12').asset;
  const spouse = { id: 'sp1', firstName: 'Sam', alive: true, residenceCountry: 'usa',
    career: { savingsLocal: 0 }, rel: { trust: 60 }, vitals: { health: 80 }, traits: { warmth: 50 } };
  D.people.sp1 = spouse;
  D.marriage = D.marriage || {}; D.marriage.couples = [couple]; D.marriage.divorceOrders = [];
  D.relations.childIds = [];
  const order = settleGameDivorce(D, spouse, couple, {});
  assert.ok(order.soldAssets.some(a => a.id === marital.id && a.kind === 'luxury'),
    'marital yacht sold in the settlement and named on the order');
  assert.equal(D.luxury.assets.some(a => a.id === premarital.id), true,
    'premarital watch stays with the player');
  assert.equal(D.luxury.assets.some(a => a.id === marital.id), false);
}

/* 9. Old-save shapes never crash load, tick or render. */
{
  for (const garbage of ['a string', 42, [], { assets: 'nope' },
      { assets: [null, 'x', { tierId: 'nope' }, { tierId: 'yacht12', valueLocal: 'lots', arrearsLocal: -5, listedAbs: null }] }]) {
    const S = mk('usa');
    S.luxury = garbage;
    ensureExtendedState(S);
    lx.tickLuxuryAfterSettlement(S);
    const html = lx.renderLuxuryHtml(S, s => String(s));
    assert.ok(html.includes('Luxury ownership'), 'panel renders on garbage shapes');
    assert.ok(Array.isArray(S.luxury.assets));
    for (const a of S.luxury.assets) {
      assert.ok(Number.isFinite(a.valueLocal) && Number.isFinite(a.arrearsLocal));
      assert.equal(a.listedAbs, null, 'unlisted stays unlisted after repair');
    }
  }
  const fresh = mk('usa');
  delete fresh.luxury;
  ensureExtendedState(fresh);
  assert.deepEqual(fresh.luxury.assets, [], 'old save starts owning nothing');
  const cash0 = fresh.money.cash;
  advance(fresh, 3);
  assert.equal(fresh.money.cash, cash0, 'loading and ticking an old save moves no money');
}

/* 10. Panel wiring: owned asset, quotes and buttons stand. */
{
  const S = mk('usa');
  lx.buyLuxury(S, 'yacht12');
  const html = lx.renderLuxuryHtml(S, s => String(s).replace(/&/g, '&amp;'));
  assert.ok(html.includes('data-panel="fin-luxury"'));
  assert.ok(html.includes('What you own'));
  assert.ok(html.includes('data-action="luxury" data-kind="buy"'));
  assert.ok(html.includes('data-kind="sell"'));
  assert.ok(html.includes('data-kind="charter-out"'));
  assert.ok(html.includes('Modelled figures'));
  const kid = mk('usa', { age: 12 });
  assert.equal(lx.renderLuxuryHtml(kid, s => String(s)), '', 'no panel for a minor');
}

console.log('weak35-a luxury ownership: all assertions passed');
