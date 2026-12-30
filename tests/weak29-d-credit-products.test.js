/* Weak29 slice D: credit products depth / arbitrage closure.
   Before (base weak28 d4424b0a): no balance transfer, no arranged
   overdraft limit, no pawn, no rent-to-own anywhere in src; BNPL had
   splits + late fee + score hit but no affordability cap and neither
   figure was named before signing. Now, in the banking owner
   (economyEngine), one ledger: balance transfer (fee quote=charge,
   promo then revert APR named, score eligibility, 12-month cooldown,
   minimum still due), arranged overdraft (limit by income/score,
   interest only on the used part, unarranged fee bounded, extends
   the weak10 price honestly), BNPL affordability + named fee/score,
   pawn (loan vs value, redemption window, loss plain), rent-to-own
   (total vs cash price named, repossession plain). All modelled,
   era-gated, 18 countries. Run: node tests/weak29-d-credit-products.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const EE = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const mk = (country = 'usa', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = 6; S.country = country;
  S.money.cash = opts.cash ?? 0; S.money.savings = opts.savings ?? 0;
  S.money.creditScore = opts.score ?? 750; S.money.bankruptUntilYear = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  if (opts.income != null) { S.career.employed = true; S.career.job = { monthlyGross: opts.income, salaryLocal: opts.income, track: 'finance', title: 'Analyst', employer: 'Bank' }; }
  return S;
};
const card = (id, balance, limit, country = 'usa', apr = 0.24) =>
  ({ id, name: `Card ${id}`, balance, limit, country, apr, minPaymentPct: 0.05, missedMonths: 0 });

/* 1. Balance transfer: fee quote=charge, promo, revert named,
      minimum still due, cooldown kills the loop. */
{
  const S = mk('usa', { cash: 5000, income: 6000 });
  S.creditCards = [card('a', 4000, 6000), card('b', 0, 8000, 'usa', 0.199)];
  const q = EE.balanceTransferQuote(S, 'a', 'b');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.amountLocal, 4000);
  assert.equal(q.feePct, 0.03); assert.equal(q.feeLocal, 120);
  assert.equal(q.promoMonths, 12); assert.equal(q.promoApr, 0);
  assert.equal(q.revertApr, 0.199);
  assert.ok(q.minDueLocal > 0, 'minimum still due in the quote');
  assert.match(q.words, /Fee 3% = 120 USD, added to Card b \(modelled\)/);
  assert.match(q.words, /0% interest for 12 months, then 19\.9% a year/);
  assert.match(q.words, /minimum payment still falls due every month/);
  const r = EE.doBalanceTransfer(S, 'a', 'b');
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.creditCards[0].balance, 0);
  assert.equal(S.creditCards[1].balance, 4120, 'amount + quoted fee, exact');
  assert.equal(S.creditCards[1].transferBalance, 4000);
  assert.equal(EE.cardMonthlyInterest(S, S.creditCards[1]), Math.round(120 * 0.199 / 12),
    'promo part pays 0%, only the fee part pays APR');
  /* Loop printer check: straight back is refused (cooldown), and
     after 12 months the round trip only adds fees. */
  assert.match(EE.balanceTransferQuote(S, 'b', 'a').words, /next transfer opens after 12 months/);
  S.year += 1; S.month = 7; /* 13 months on, promo over */
  assert.equal(EE.cardMonthlyInterest(S, S.creditCards[1]), Math.round(4120 * 0.199 / 12),
    'after the promo the whole balance pays the revert APR');
  const owedBefore = S.creditCards.reduce((n, c) => n + c.balance, 0);
  const back = EE.doBalanceTransfer(S, 'b', 'a', 4000);
  assert.equal(back.ok, true, back.msg);
  const owedAfter = S.creditCards.reduce((n, c) => n + c.balance, 0);
  assert.ok(owedAfter > owedBefore, `round trip loses: owed ${owedBefore} -> ${owedAfter} (fees only)`);
  console.log(`BT printer check: round trip owed ${owedBefore} -> ${owedAfter}, loss ${owedAfter - owedBefore}`);
  /* Eligibility + era + limit. */
  const low = mk('usa', { score: 600 }); low.creditCards = [card('a', 1000, 2000), card('b', 0, 2000)];
  assert.match(EE.balanceTransferQuote(low, 'a', 'b').words, /credit score of 620 or more \(modelled\) and yours is 600/);
  const old = mk('usa', { year: 1985 }); old.creditCards = [card('a', 1000, 2000), card('b', 0, 2000)];
  assert.match(EE.balanceTransferQuote(old, 'a', 'b').words, /do not exist yet in 1985 \(modelled from 1990\)/);
  const tight = mk('usa'); tight.creditCards = [card('a', 4000, 6000), card('b', 7500, 8000)];
  assert.match(EE.balanceTransferQuote(tight, 'a', 'b', 4000).words, /has 500 USD of limit left/);
  const fx = mk('usa'); fx.creditCards = [card('a', 1000, 2000), card('b', 0, 2000, 'gbr')];
  assert.match(EE.balanceTransferQuote(fx, 'a', 'b').words, /different money/);
}

/* 2. Arranged overdraft: limit by income/score, interest only on
      used part, unarranged bounded, quote=charge in settlement. */
{
  const S = mk('gbr', { income: 3000, score: 750 });
  const q = EE.arrangedOverdraftQuote(S);
  assert.equal(q.ok, true, q.words);
  assert.equal(q.limitLocal, 3000, 'one month of income at score 750');
  assert.ok(q.annualRate < q.unarrangedRate, 'arranged cheaper than unarranged');
  assert.match(q.words, /charged only on the part you use, and no monthly fee inside the limit/);
  assert.match(q.words, /Past the limit it is unarranged/);
  const r = EE.arrangeOverdraft(S);
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.arrangedOverdraft.limitLocal, 3000);
  const inside = EE.overdraftChargeFor(S, 2000);
  assert.equal(inside.arrangedUsed, 2000); assert.equal(inside.unarranged, 0);
  assert.equal(inside.fee, 0, 'no fee inside the limit');
  assert.equal(inside.interest, Math.round(2000 * q.annualRate / 12), 'interest only on used part');
  const past = EE.overdraftChargeFor(S, 5000);
  assert.equal(past.arrangedUsed, 3000); assert.equal(past.unarranged, 2000);
  assert.ok(past.fee > 0 && past.fee <= EE.overdraftQuote(S).monthlyFeeLocal, 'unarranged fee bounded at the modelled monthly fee');
  assert.equal(past.interest, Math.round(3000 * q.annualRate / 12) + Math.round(2000 * q.unarrangedRate / 12));
  /* No arrangement = the weak10 charge, unchanged. */
  const T = mk('gbr', { income: 3000 });
  const plain = EE.overdraftChargeFor(T, 5000);
  assert.equal(plain.arrangedUsed, 0);
  assert.equal(plain.interest, Math.round(5000 * EE.overdraftQuote(T).annualRate / 12));
  /* Settlement charges the quoted split, ledger lines sum exact. */
  const U = mk('gbr', { income: 3000, score: 750, cash: -2500 });
  EE.arrangeOverdraft(U);
  const ledgerBefore = U.ledger.length;
  EE.settleHouseholdMonth(U);
  const lines = U.ledger.slice(ledgerBefore).filter(e => /overdraft (interest|fee)/i.test(e.label));
  const charge = U.money.lastMonthSummary.overdraftCharge;
  assert.ok(charge && charge.arrangedUsed > 0, 'settlement read the arrangement');
  assert.equal(-lines.reduce((n, e) => n + e.delta, 0), charge.interest + charge.fee,
    'ledger lines sum exactly to the recorded charge');
  /* Low income/score: no offer, plain words. */
  const poor = mk('gbr', { income: 0, score: 500 });
  assert.equal(EE.arrangedOverdraftQuote(poor).ok, false);
  assert.match(EE.arrangedOverdraftQuote(poor).words, /will not agree an overdraft today/);
}

/* 3. BNPL: named fee/score, era gate at the choke point, no
      stacking past affordability, on-time completion lifts score. */
{
  const S = mk('usa', { cash: 10000, income: 4000 });
  const q = EE.bnplQuote(S, 1200);
  assert.match(q.words, /late fee and takes 12 points off your credit score/);
  assert.match(q.words, /paying every split on time adds 4 points/);
  assert.equal(q.lateFeeLocal, EE.bnplLateFeeLocal(S, { monthlyPay: q.splitLocal, country: 'usa' }),
    'quoted late fee is the charged late fee formula');
  const old = mk('egy', { year: 2010, cash: 100000, income: 50000 });
  assert.match(EE.bnplQuote(old, 1000).words, /did not exist in 2010 \(modelled from 2018\)/);
  const eraRefusal = EE.purchase(old, 1000, 'Phone', 'bnpl',
    { bnpl: { providerName: 'ValU', markup: 1.16, months: 12, availableFrom: 2018 } });
  assert.equal(eraRefusal.ok, false);
  /* Stacking farm: income 4000 caps splits at 1000/mo; cash spent
     down so the cash-cover escape does not apply. */
  const F = mk('usa', { cash: 300, income: 4000 });
  F.bnplPlans = [{ id: 'p1', label: 'Klarna: TV', country: 'usa', monthlyPay: 900, monthsLeft: 5, balanceRemaining: 4500, missedMonths: 0 }];
  const farm = EE.purchase(F, 1200, 'Sofa', 'bnpl',
    { bnpl: { providerName: 'Klarna', markup: 1.04, months: 6, availableFrom: 2015 } });
  assert.equal(farm.ok, false, 'stacking past 25% of income refused');
  assert.match(farm.msg, /modelled limit is 25% of your income/);
  /* On-time completion: +4, journal names it. */
  const C = mk('usa', { cash: 50000, income: 8000, score: 700 });
  C.bnplPlans = [{ id: 'p2', label: 'Klarna: Bike', country: 'usa', monthlyPay: 100, monthsLeft: 1, balanceRemaining: 100, missedMonths: 0, everMissed: false }];
  EE.settleHouseholdMonth(C);
  assert.equal(C.bnplPlans.length, 0);
  assert.ok(C.money.creditScore >= 704, `on-time BNPL lifted score to ${C.money.creditScore}`);
  /* Missed split: quoted fee lands exact, score -12. */
  const M = mk('usa', { cash: 0, income: 0, score: 700 });
  M.bnplPlans = [{ id: 'p3', label: 'Klarna: Bike', country: 'usa', monthlyPay: 100, monthsLeft: 3, balanceRemaining: 300, missedMonths: 0, everMissed: false }];
  const fee = EE.bnplLateFeeLocal(M, M.bnplPlans[0]);
  EE.settleHouseholdMonth(M);
  assert.equal(M.bnplPlans[0].balanceRemaining, 300 + fee, 'late fee charged is the quoted fee');
  assert.equal(M.bnplPlans[0].everMissed, true);
}

/* 4. Pawn: loan vs value, redemption window, loss plain, no
      buy-pawn-rebuy printer. */
{
  const S = mk('usa', { cash: 1000 });
  S.inventory = [{ id: 'inv1', catalogId: 'x', name: 'Gold watch', category: 'jewelry', valueLocal: 600, appreciates: true }];
  const q = EE.pawnQuote(S, 'inv1');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.loanLocal, 300, 'half the value');
  assert.equal(q.monthlyInterestLocal, 9);
  assert.equal(q.redeemAtTermLocal, 327);
  assert.match(q.words, /Miss the date and the shop keeps and sells it/);
  assert.match(q.words, /credit score is not touched/);
  const r = EE.pawnItem(S, 'inv1');
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, 1300);
  assert.equal(S.inventory.length, 0);
  S.month += 2;
  const due = EE.pawnRedeemDue(S, S.money.pawnTickets[0]);
  assert.equal(due.dueLocal, 318, 'loan + 2 months interest, exact');
  const back = EE.redeemPawn(S, r.ticket.id);
  assert.equal(back.ok, true, back.msg);
  assert.equal(back.chargedLocal, 318);
  assert.equal(S.inventory.length, 1);
  console.log(`Pawn printer check: borrow 300, redeem 318 after 2 months, loss 18 per loop`);
  /* Forfeit: item gone, no debt, journal plain. */
  const F = mk('usa', { cash: 0 });
  F.inventory = [{ id: 'inv2', catalogId: 'y', name: 'Camera', category: 'electronics', valueLocal: 400 }];
  EE.pawnItem(F, 'inv2');
  F.month += 4; EE.tickPawnMonth(F);
  assert.equal(F.money.pawnTickets.length, 0);
  assert.equal(F.inventory.length, 0);
  assert.ok(F.journal.some(j => /shop kept and sold Camera/.test(j.text || '')));
  assert.equal(EE.redeemPawn(F, 'gone').ok, false);
  /* Net worth counts only the equity share. */
  const N = mk('usa', { cash: 0 });
  N.inventory = [{ id: 'inv3', catalogId: 'z', name: 'Ring', category: 'jewelry', valueLocal: 600 }];
  EE.pawnItem(N, 'inv3');
  const line = netWorthLines(N).find(l => l.id === 'pawnEquity');
  assert.equal(line.value, 600 - 300 - 9);
}

/* 5. Rent-to-own: total vs cash named, first payment today,
      repossession after two misses, completion owns it. */
{
  const S = mk('usa', { cash: 5000, income: 6000 });
  const q = EE.rentToOwnQuote(S, 1000);
  assert.equal(q.months, 24);
  assert.equal(q.totalLocal, q.monthlyLocal * 24, 'quoted total is the sum of payments');
  assert.ok(q.totalLocal >= 1800, `total ${q.totalLocal} over cash price 1000`);
  assert.match(q.words, /against a cash price of 1,000 USD \(modelled\)/);
  assert.match(q.words, /miss two and the shop takes it back and keeps every payment/);
  const old = mk('usa', { year: 1975, cash: 5000, income: 6000 });
  assert.match(EE.rentToOwnQuote(old, 1000).words, /do not exist yet in 1975 \(modelled from 1980\)/);
  S.inventory = [{ id: 'inv9', catalogId: 'tv', name: 'TV', category: 'electronics', valueLocal: 600 }];
  const r = EE.startRentToOwn(S, { label: 'TV', priceLocal: 1000, itemInvId: 'inv9' });
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, 5000 - q.monthlyLocal, 'first payment today, exact');
  assert.equal(S.inventory[0].rtoPlanId, r.plan.id);
  assert.match(EE.pawnQuote(S, 'inv9').words, /not yours yet/);
  const nw = netWorthLines(S).find(l => l.id === 'rentToOwn');
  assert.equal(nw.value, -r.plan.balanceRemaining);
  /* Two misses: repossessed, payments kept, nothing more owed. */
  const M = mk('usa', { cash: 200, income: 6000 });
  M.inventory = [{ id: 'inv10', catalogId: 'tv', name: 'TV', category: 'electronics', valueLocal: 600 }];
  const started = EE.startRentToOwn(M, { label: 'TV', priceLocal: 1000, itemInvId: 'inv10' });
  assert.equal(started.ok, true, started.msg);
  M.money.cash = 0; M.career.job = null; M.career.employed = false;
  EE.settleHouseholdMonth(M);
  assert.equal(M.money.rentToOwnPlans[0].missedMonths, 1);
  M.month++; EE.settleHouseholdMonth(M);
  assert.equal(M.money.rentToOwnPlans.length, 0, 'plan closed on repossession');
  assert.equal(M.inventory.length, 0, 'item taken back');
  assert.ok(M.journal.some(j => /shop took TV back and kept/.test(j.text || '')));
  /* Completion owns it and clears the flag. */
  const C = mk('usa', { cash: 50000, income: 8000 });
  C.inventory = [{ id: 'inv11', catalogId: 'tv', name: 'TV', category: 'electronics', valueLocal: 600 }];
  const cp = EE.startRentToOwn(C, { label: 'TV', priceLocal: 1000, itemInvId: 'inv11' }).plan;
  cp.balanceRemaining = cp.monthlyPay; cp.monthsLeft = 1;
  EE.settleHouseholdMonth(C);
  assert.equal(C.money.rentToOwnPlans.length, 0);
  assert.equal(C.inventory[0].rtoPlanId, undefined);
  assert.ok(C.journal.some(j => /It is yours now/.test(j.text || '')));
  console.log(`RTO EV check: cash 1000 vs rent-to-own total ${q.totalLocal} over 24 months`);
  /* Shop route end to end: pay method rto delivers the item and
     starts the plan; resell is refused while the shop owns it. */
  const { purchaseShopCatalogItem, resellInventoryItem } = await import('../src/systems/completeLifeSystems.js');
  const { SHOP_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
  const shop = mk('usa', { cash: 100000, income: 8000 });
  const item = SHOP_MEGA_CATALOG.find(i => i.yearFrom <= 2020 && i.yearTo >= 2025 && i.priceUsd2026 > 300 && i.priceUsd2026 < 900 && !i.consumable);
  const bought = purchaseShopCatalogItem(shop, item.id, 'rto');
  assert.equal(bought.ok, true, bought.msg);
  assert.equal(shop.money.rentToOwnPlans.length, 1);
  assert.equal(shop.inventory[0].rtoPlanId, shop.money.rentToOwnPlans[0].id);
  assert.match(resellInventoryItem(shop, shop.inventory[0].id).msg, /not yours yet/);
}

/* 6. All 18 countries: every quote labelled modelled, in local
      money, no crash; UI panel names the products. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const c of COUNTRY_IDS) {
    const S = mk(c, { cash: 100000000, income: 100000, score: 750 });
    S.creditCards = [card('a', 4000, 9000, c), card('b', 0, 9000, c)];
    S.inventory = [{ id: 'i1', catalogId: 'x', name: 'Watch', category: 'jewelry', valueLocal: 6000 }];
    for (const [name, q] of [['BT', EE.balanceTransferQuote(S, 'a', 'b')],
      ['OD', EE.arrangedOverdraftQuote(S)], ['BNPL', EE.bnplQuote(S, 1200)],
      ['RTO', EE.rentToOwnQuote(S, 1000)], ['pawn', EE.pawnQuote(S, 'i1')]]) {
      assert.equal(q.modelled, true, `${c} ${name} labelled modelled`);
      assert.match(q.words, /modelled/, `${c} ${name} says modelled: ${q.words}`);
    }
  }
  const S = mk('usa', { cash: 5000, income: 6000 });
  S.creditCards = [card('a', 4000, 6000), card('b', 0, 8000)];
  const html = strip(views.renderFinanceTabHtml(S, { finSub: 'cards' }));
  assert.match(html, /More credit, priced plainly \(modelled\)/);
  assert.match(html, /Move 4,000 USD from Card a to Card b/);
  assert.match(html, /Agree an arranged overdraft|arranged overdraft of/);
  assert.match(html, /Rent to own: 24 payments/);
}
console.log('weak29-d credit products: all checks passed');
