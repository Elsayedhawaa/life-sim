/* Weak33-D: equity pay and ownership forms — stock options and
   restricted stock units with cliff vesting, exercise and sale tax,
   leaving forfeits, private illiquidity; the employee share plan
   with match, lock and no join-leave farm; selling a business to
   its employees in deferred instalments that sum to the price and
   can default; social enterprise asset lock, unpaid charity
   trustee with conflict refusal and breach liability, and the
   cooperative share with capped dividend.
   Quote = charge everywhere; modelled figures labelled.
   Run: node tests/weak33-d-equity-ownership.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const EO = await import('../src/systems/equityOwnership.js');
const { COUNTRY_IDS, formatMoney } = await import('../src/data/countries.js');
const views = await import('../src/ui/views.js');

const mk = (country = 'usa', cash = 500000) => {
  const S = ensureExtendedState(createNewLifeState({ country, seed: 7 }));
  S.year = 2025; S.month = 6; S.player.age = 35; S.country = country;
  S.money.cash = cash; S.money.savings = 0;
  delete S.equityOwnership;
  ensureExtendedState(S);
  return S;
};
const employ = (S, employer = 'Nimbus Software', track = 'software', monthlyGross = 8000, title = 'Software Engineer') => {
  S.career.employed = true;
  S.career.job = { employer, title, track, monthlyGross, monthsAtFirm: 24, startYear: 2023 };
  return S;
};
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month += 1;
    if (S.month > 12) { S.month = 1; S.year += 1; }
    EO.tickEquityOwnership(S);
  }
};
const journalHas = (S, sentence) => (S.journal || []).some(e => e.text === sentence);
const addBiz = (S, o = {}) => {
  const biz = { id: o.id || 'biz1', name: o.name || 'Corner Bakery', country: S.country,
    capitalInvested: o.capital ?? 100000, retainedCash: 0,
    history: Array.from({ length: 12 }, (_, i) => ({ year: 2024, month: i + 1, net: o.net ?? 5000 })),
    lastPL: { net: o.net ?? 5000 } };
  S.career.businesses = [biz];
  S.career.business = biz;
  return biz;
};

/* 1. All 18 countries carry a profile; era locks are honest whole
      sentences; a cash-only job and no job grant nothing. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const c of COUNTRY_IDS) {
    const p = EO.equityProfile(c);
    assert.ok(p.optionsFrom >= 1960 && p.rsuFrom >= p.optionsFrom, `${c} grant eras sane`);
    assert.ok([36, 48].includes(p.vestMonths) && p.cliffMonths === 12, `${c} vesting shape sane`);
    assert.ok(p.matchRate > 0 && p.capPct > 0 && p.lockYears >= 2, `${c} share plan sane`);
    assert.ok(p.eotRelief >= 0 && p.eotRelief <= 1, `${c} employee-trust relief sane`);
    assert.ok(p.coopCap > 0 && p.coopCap <= 0.08, `${c} cooperative dividend capped`);
    assert.ok(p.note.includes('modelled') || p.note.includes('Modelled'), `${c} note labels modelled`);
  }
  assert.equal(EO.equityProfile('gbr').eotFrom, 2014, 'British Employee Ownership Trust from 2014');
  assert.equal(EO.equityProfile('gbr').cicFrom, 2005, 'Community Interest Company from 2005');
  assert.equal(EO.equityProfile('usa').rsuFrom, 2004, 'restricted stock units take over in 2004 (modelled)');
  assert.equal(EO.equityProfile('fra').vestMonths, 36, 'France vests over three years (modelled variant)');
  assert.equal(EO.equityProfile('sau').incomeTax, 0, 'no vesting tax modelled in Saudi Arabia');
  const egy2010 = employ(mk('egy'), 'Vertex Systems', 'software', 30000);
  egy2010.year = 2010;
  assert.equal(EO.grantQuote(egy2010).msg,
    'Broad stock options do not reach ordinary staff in Egypt in 2010; the modelled start is 2015. This job pays cash until then.');
  const noJob = mk('usa');
  assert.equal(EO.grantQuote(noJob).msg,
    'You have no employer, so there is no grant to take. A grant comes with a job at a firm that pays in shares.');
  const cashJob = employ(mk('usa'), 'Corner Grocer', 'retail', 3000, 'Shop Assistant');
  assert.equal(EO.employerKindOf(cashJob), 'cash_only');
  assert.equal(EO.grantQuote(cashJob).msg,
    'Corner Grocer pays cash only (modelled): no stock options and no restricted stock units come with this job, whatever the year.');
  const child = employ(mk('usa'));
  child.player.age = 16;
  assert.equal(EO.acceptGrant(child).ok, false, 'no grant for a child');
  console.log('profiles: 18 countries; era locks whole; cash-only and no-job grant nothing');
}

/* 2. Grant sizing against salary, options at a startup and
      restricted stock units at a listed firm, refresh cycle. */
{
  const listed = employ(mk('usa'), 'Nimbus Software');
  assert.equal(EO.employerKindOf(listed), 'listed_tech');
  const q = EO.grantQuote(listed);
  assert.equal(q.kind, 'rsu');
  assert.equal(q.totalShares, 480, '480 units: 20% of 96,000 salary at 40 a share');
  assert.equal(q.sharePrice, 40);
  assert.equal(q.grantValue, 19200);
  assert.equal(q.sentence,
    'Nimbus Software offers you 480 restricted stock units worth about 19,200 USD at today\'s modelled price of 40 USD a share (about 20% of one year of your salary). Nothing vests for the first 12 months, then the grant vests over 48 months in all. Each vesting is taxed as pay at a modelled 32% here, charged in cash the month it lands. The shares trade, so vested shares can be sold; the price can still fall. Leaving forfeits every unvested unit.');
  const startup = employ(mk('usa'), 'Vertex Systems');
  assert.equal(EO.employerKindOf(startup), 'startup');
  const oq = EO.grantQuote(startup);
  assert.equal(oq.kind, 'options');
  assert.equal(oq.totalShares, 960, '960 options: 40% of salary at the strike price');
  assert.equal(oq.liquid, false, 'startup shares are private');
  assert.ok(oq.sentence.endsWith('Leaving forfeits every unvested option.'), 'forfeit sentence whole');
  const cash0 = startup.money.cash;
  const accepted = EO.acceptGrant(startup);
  assert.equal(accepted.ok, true);
  assert.equal(startup.money.cash, cash0, 'taking a grant moves no money');
  assert.ok(journalHas(startup, accepted.msg), 'journal carries the whole grant sentence');
  assert.equal(EO.acceptGrant(startup).msg,
    'Vertex Systems granted you equity inside the last 12 months (modelled refresh cycle). The next grant is not due yet; the one you hold keeps vesting.');
  advance(startup, 12);
  assert.equal(EO.grantQuote(startup).ok, true, 'a refresh grant is due after 12 months');
  /* Finance pays in shares too; a pre-RSU listed firm pays options. */
  const bank = employ(mk('usa'), 'Thames Bank', 'finance', 8000, 'Analyst');
  assert.equal(EO.employerKindOf(bank), 'finance');
  assert.equal(EO.grantQuote(bank).kind, 'rsu');
  assert.equal(EO.grantQuote(bank).totalShares, 360, '360 units: 15% of salary for finance');
  const oldListed = employ(mk('usa'), 'Nimbus Software');
  oldListed.year = 1995;
  assert.equal(EO.grantQuote(oldListed).kind, 'options', 'listed firm pays options before the RSU era');
  console.log('grants: RSU 480 @ 40 = 19,200 (20% of salary); startup options 960 @ 40; finance 360; refresh yearly');
}

/* 3. Vesting by month, measured: nothing inside the cliff, a
      quarter at the cliff, all of it at four years; RSU tax exact
      in cash the month it lands; the price fell on the way. */
{
  const S = employ(mk('usa'), 'Nimbus Software');
  const g = EO.acceptGrant(S).grant;
  assert.equal(EO.vestedSharesAt(g, EO.equityMonthIdx(S) + 11), 0, 'nothing vests at 11 months');
  assert.equal(EO.vestedSharesAt(g, EO.equityMonthIdx(S) + 12), 120, 'a quarter vests at the cliff');
  assert.equal(EO.vestedSharesAt(g, EO.equityMonthIdx(S) + 13), 130);
  assert.equal(EO.vestedSharesAt(g, EO.equityMonthIdx(S) + 24), 240);
  assert.equal(EO.vestedSharesAt(g, EO.equityMonthIdx(S) + 48), 480, 'all of it at four years');
  assert.equal(EO.vestedSharesAt(g, EO.equityMonthIdx(S) + 60), 480, 'never more than the grant');
  advance(S, 11);
  assert.equal(g.vestedShares, 0);
  assert.equal(g.holdingsShares, 0);
  assert.equal(S.money.cash, 500000, 'no tax before anything vests');
  const cash0 = S.money.cash;
  advance(S, 1);
  assert.equal(g.vestedShares, 120);
  assert.equal(g.holdingsShares, 120);
  assert.equal(g.currentPrice, 37.23, 'the modelled price fell from 40 by the cliff');
  assert.equal(g.basisLocal, 4468, 'basis is 120 shares at 37.23, rounded');
  assert.equal(g.taxPaidLocal, 1430, 'tax is 32% of 4,468, rounded');
  assert.equal(S.money.cash, cash0 - 1430, 'vesting tax leaves cash exactly');
  assert.ok((S.journal || []).some(e => e.text.startsWith(
    '120 restricted stock units at Nimbus Software vested, worth 4,468 USD at the modelled price. Tax of 1,430 USD was charged in cash as pay')),
    'cliff vesting journalled whole');
  advance(S, 36);
  assert.equal(g.vestedShares, 480);
  assert.equal(g.holdingsShares, 480);
  assert.equal(g.status, 'fully_vested');
  assert.equal(g.taxPaidLocal, 5646, 'measured vesting tax over the whole grant');
  assert.equal(g.basisLocal, 17652);
  assert.equal(S.money.cash, 500000 - 5646, 'conservation: cash fell by the tax and nothing else');
  /* Selling the lot at a loss: no capital gains tax, exact net. */
  const sellQ = EO.sellSharesQuote(S, g.id);
  assert.equal(sellQ.gross, 17366);
  assert.equal(sellQ.gain, -286);
  assert.equal(sellQ.tax, 0);
  assert.equal(sellQ.sentence,
    'Selling 480 shares in Nimbus Software at the modelled price of 36 USD a share brings 17,366 USD. No capital gains tax: you made no gain on this sale (modelled). You receive 17,366 USD, exactly.');
  const cash1 = S.money.cash;
  const sold = EO.sellShares(S, g.id);
  assert.equal(sold.net, 17366);
  assert.equal(S.money.cash, cash1 + 17366, 'sale lands exactly as quoted');
  assert.equal(g.holdingsShares, 0);
  assert.equal(g.basisLocal, 0);
  assert.equal(S.money.taxLossCarryLocal, 286, 'the loss is carried forward by the tax record');
  console.log(`vesting: 0/120/240/480 by month; cliff tax 1,430 exact; whole grant tax 5,646; sold at a 286 loss, no CGT`);
}

/* 4. Options: exercise quote = charge with tax on the spread,
      underwater refusal, private shares unsellable, sale after a
      liquidity event taxed on the gain over basis. */
{
  const S = employ(mk('usa'), 'Vertex Systems');
  const g = EO.acceptGrant(S).grant;
  advance(S, 12);
  assert.equal(g.vestedShares, 240, 'a quarter of 960 options at the cliff');
  assert.equal(g.currentPrice, 34.97, 'the startup price fell below the strike');
  assert.equal(EO.exerciseQuote(S, g.id).msg,
    'Your Vertex Systems options are underwater: the modelled share price is 35 USD against a strike price of 40 USD. Exercising now would pay more than the shares are worth, so nothing was charged.');
  g.currentPrice = 80;
  const q = EO.exerciseQuote(S, g.id);
  assert.equal(q.shares, 240);
  assert.equal(q.strikeCost, 9600, '240 options at the 40 strike price');
  assert.equal(q.spread, 9600, '240 shares of 40 gain over the strike');
  assert.equal(q.tax, 3072, '32% tax on the spread');
  assert.equal(q.total, 12672);
  assert.equal(q.sentence,
    'Exercising 240 options at Vertex Systems costs 9,600 USD of strike price plus 3,072 USD of modelled 32% tax on the 9,600 USD gain over the strike: 12,672 USD in cash, exactly. The shares still cannot be sold until a modelled listing, takeover or buyback, so this cash is locked in a private firm.');
  const cash0 = S.money.cash;
  const ex = EO.exerciseOptions(S, g.id);
  assert.equal(ex.paid, 12672);
  assert.equal(S.money.cash, cash0 - 12672, 'exercise charge is the quote exactly');
  assert.equal(g.holdingsShares, 240);
  assert.equal(g.basisLocal, 19200, 'basis is strike plus spread: 240 at 80');
  assert.equal(EO.sellSharesQuote(S, g.id).msg,
    'Your 240 shares in Vertex Systems cannot be sold: the firm is private and no modelled listing, takeover or buyback has happened. Paper wealth is not money until someone will buy it.');
  /* A modelled takeover makes them sellable; gain over basis taxed. */
  g.liquid = true;
  g.liquidityKind = 'acquisition';
  g.currentPrice = 100;
  const sellQ = EO.sellSharesQuote(S, g.id);
  assert.equal(sellQ.gross, 24000);
  assert.equal(sellQ.gain, 4800, 'gain over the 19,200 basis');
  assert.equal(sellQ.tax, 720, '15% capital gains tax on 4,800');
  assert.equal(sellQ.net, 23280);
  const cash1 = S.money.cash;
  EO.sellShares(S, g.id);
  assert.equal(S.money.cash, cash1 + 23280, 'sale net lands exactly');
  /* Partial exercise and partial sale keep basis pro-rata exact. */
  const P = employ(mk('usa'), 'Vertex Systems');
  const pg = EO.acceptGrant(P).grant;
  advance(P, 48);
  pg.currentPrice = 80;
  const pq = EO.exerciseQuote(P, pg.id, 100);
  assert.equal(pq.total, 4000 + 1280, '100 options: 4,000 strike plus 1,280 tax');
  EO.exerciseOptions(P, pg.id, 100);
  assert.equal(pg.basisLocal, 8000);
  pg.liquid = true;
  const ps = EO.sellSharesQuote(P, pg.id, 40);
  assert.equal(ps.basisRemoved, 3200, 'basis leaves pro-rata: 40 of 100 shares');
  assert.equal(ps.gain, 0);
  EO.sellShares(P, pg.id, 40);
  assert.equal(pg.basisLocal, 4800);
  assert.equal(pg.holdingsShares, 60);
  console.log('options: exercise 9,600 strike + 3,072 tax = 12,672 exact; private unsellable; sale gain taxed 720');
}

/* 5. Leaving forfeits the unvested part in plain words, vested
      options get a three-month window then expire, vested shares
      stay. Concentration warning. Startup failure. */
{
  const S = employ(mk('usa'), 'Vertex Systems');
  const g = EO.acceptGrant(S).grant;
  advance(S, 12);
  S.career.employed = false;
  S.career.job = null;
  advance(S, 1);
  assert.equal(g.forfeitedShares, 720, '720 unvested options forfeited on leaving');
  assert.ok((S.journal || []).some(e => e.text ===
    'Leaving Vertex Systems forfeits 720 unvested shares of your stock options: they were never yours, and no money changes hands for them.'),
    'forfeit sentence whole in the journal');
  assert.ok((S.journal || []).some(e => e.text ===
    'Your 240 vested options at Vertex Systems can still be exercised for 3 months, at the strike price plus tax in cash; after that they expire worthless (modelled window).'),
    'exercise window sentence whole');
  advance(S, 4);
  assert.equal(g.expiredShares, 240, 'unexercised vested options expired after the window');
  assert.equal(g.vestedShares, 0);
  assert.ok((S.journal || []).some(e => e.text.startsWith(
    '240 vested options at Vertex Systems expired unexercised and are worth nothing.')),
    'expiry sentence whole');
  /* RSU leaver keeps vested shares. */
  const R = employ(mk('usa'), 'Nimbus Software');
  const rg = EO.acceptGrant(R).grant;
  advance(R, 12);
  R.career.employed = false;
  R.career.job = null;
  advance(R, 1);
  assert.equal(rg.forfeitedShares, 360);
  assert.equal(rg.holdingsShares, 120, 'vested shares stay yours after leaving');
  assert.equal(EO.sellSharesQuote(R, rg.id).ok, true, 'listed vested shares still sellable');
  /* Concentration: most liquid wealth in the employer's shares. */
  const C = employ(mk('usa', 1000), 'Nimbus Software');
  const cg = EO.acceptGrant(C).grant;
  advance(C, 48);
  const warn = EO.concentrationWarning(C);
  assert.ok(warn && warn.includes('of your liquid wealth sits in your employer\'s shares (modelled)'),
    'concentration warning fires');
  assert.ok(warn.endsWith('selling some vested shares when you can is the plain defence.'));
  const rich = employ(mk('usa', 5000000), 'Nimbus Software');
  EO.acceptGrant(rich);
  advance(rich, 48);
  assert.equal(EO.concentrationWarning(rich), null, 'no warning when the grant is a small share');
  console.log('leaving: 720 forfeited whole-sentence; 240 expired after window; RSU shares kept; concentration warned');
}

/* 6. Employee share plan: cap, match, conservation, early
      withdrawal forfeits the match, no join-leave farm, lock
      served pays the whole balance after tax. */
{
  const S = employ(mk('gbr'), 'Thames Bank', 'finance', 4000, 'Analyst');
  const q = EO.sharePlanQuote(S);
  assert.equal(q.cap, 400, 'cap is 10% of 4,000 gross pay');
  assert.equal(q.monthly, 200);
  assert.equal(q.match, 100, 'employer adds half again (modelled)');
  assert.equal(q.sentence,
    'The Save As You Earn / Share Incentive Plan (modelled) at Thames Bank takes 200 GBP a month from your pay (modelled cap 400 GBP, 10% of gross pay) and the employer adds 100 GBP a month beside it. The employer\'s money stays locked for 5 years: withdraw before then and the match is forfeited, and gains are taxed at a modelled 40% on the way out. The balance rides the share price and can fall below what you paid in.');
  assert.equal(EO.sharePlanQuote(S, 99999).monthly, 400, 'contribution is capped, never above it');
  EO.joinSharePlan(S);
  assert.equal(EO.joinSharePlan(S).ok, false, 'one plan at a time');
  const cash0 = S.money.cash;
  advance(S, 12);
  const plan = S.equityOwnership.sharePlan;
  assert.equal(plan.contributed, 2400, '12 months at 200');
  assert.equal(plan.matched, 1200, '12 months at 100 of match');
  assert.equal(plan.balance, 3576, 'measured balance after a modelled price fall');
  assert.equal(plan.gains, -24);
  assert.equal(plan.contributed + plan.matched + plan.gains, plan.balance,
    'conservation: balance is contributed plus matched plus gains, exactly');
  assert.equal(S.money.cash, cash0 - 2400, 'only the player contribution leaves cash');
  const wq = EO.sharePlanWithdrawQuote(S);
  assert.equal(wq.locked, true);
  assert.equal(wq.forfeited, 1200, 'early withdrawal forfeits the whole match');
  assert.equal(wq.net, 2376);
  assert.equal(wq.sentence,
    'Withdrawing from the share plan now, inside its 5 years lock, forfeits the employer\'s 1,200 GBP of match. The balance of 3,576 GBP pays 2,376 GBP before 0 GBP of modelled 40% tax on the gains, so you receive 2,376 GBP, exactly.');
  const cash1 = S.money.cash;
  const out = EO.withdrawSharePlan(S);
  assert.equal(out.net, 2376);
  assert.equal(S.money.cash, cash1 + 2376, 'withdrawal lands exactly as quoted');
  assert.equal(EO.joinSharePlan(S).msg,
    'You left a share plan inside the last 12 months. Joining again waits out the modelled year, so the employer match cannot be farmed by joining and leaving.');
  advance(S, 12);
  assert.equal(EO.sharePlanQuote(S).ok, true, 'joining again after the modelled year');
  /* Lock served: whole balance, tax on match and gains exact. */
  const L = employ(mk('usa'), 'Thames Bank', 'finance', 8000, 'Analyst');
  const lq = EO.sharePlanQuote(L);
  assert.equal(lq.cap, 800);
  assert.equal(lq.monthly, 400);
  assert.equal(lq.match, 60, '15% match modelled for the USA plan');
  EO.joinSharePlan(L);
  advance(L, 24);
  const lplan = L.equityOwnership.sharePlan;
  assert.equal(lplan.contributed, 9600);
  assert.equal(lplan.matched, 1440);
  assert.equal(lplan.contributed + lplan.matched + lplan.gains, lplan.balance, 'conservation holds');
  const lwq = EO.sharePlanWithdrawQuote(L);
  assert.equal(lwq.locked, false, 'two-year lock served');
  assert.equal(lwq.forfeited, 0);
  assert.equal(lwq.tax, Math.min(lwq.gross, Math.round(Math.max(0, lplan.gains + lplan.matched) * 0.32)),
    'withdrawal tax exact on match and gains');
  const cash2 = L.money.cash;
  EO.withdrawSharePlan(L);
  assert.equal(L.money.cash, cash2 + lwq.net, 'locked-served withdrawal lands exactly');
  /* Era lock and leaving freezes contributions. */
  const old = employ(mk('gbr'), 'Thames Bank', 'finance', 4000, 'Analyst');
  old.year = 1970;
  assert.equal(EO.sharePlanQuote(old).msg,
    'No Save As You Earn / Share Incentive Plan (modelled) is modelled in the United Kingdom in 1970; it starts in 1980.');
  const F = employ(mk('gbr'), 'Thames Bank', 'finance', 4000, 'Analyst');
  EO.joinSharePlan(F);
  advance(F, 3);
  F.career.employed = false;
  F.career.job = null;
  advance(F, 3);
  assert.equal(F.equityOwnership.sharePlan.frozen, true);
  assert.equal(F.equityOwnership.sharePlan.contributed, 600, 'contributions stop on leaving');
  console.log('share plan: cap 400, match 100, balance 3,576 = 2,400 + 1,200 - 24; early exit forfeits 1,200; no farm');
}

/* 7. Employee ownership: valuation, deferred instalments sum to
      the price exactly, relief by country, stay as manager,
      default recovery, era lock. */
{
  const S = mk('gbr');
  addBiz(S);
  const q = EO.eotQuote(S);
  assert.equal(q.price, 144000, 'valuation: 2.4 years of 60,000 profit');
  assert.equal(q.upfront, 28800, 'a fifth upfront');
  assert.equal(q.deferred, 115200);
  assert.equal(q.instalment, 1920);
  assert.equal(q.lastInstalment, 1920);
  assert.equal(q.upfront + q.instalment * 59 + q.lastInstalment, q.price,
    'upfront plus instalments sum to the price exactly');
  assert.equal(q.gain, 44000, 'gain over the 100,000 put in');
  assert.equal(q.cgtTax, 9866, 'modelled capital gains tax before relief');
  assert.equal(q.relief, 9866, 'British relief wipes it out (modelled)');
  assert.equal(q.tax, 0);
  assert.equal(q.netUpfront, 28800);
  assert.ok(q.sentence.includes('which sum to the price exactly.'), 'sum sentence whole');
  assert.ok(q.sentence.includes('The instalments are only as good as the business: if it fails, the rest can default and never arrive.'),
    'default risk named whole');
  const cash0 = S.money.cash;
  const sold = EO.sellToEmployeeTrust(S, 'biz1', { stayManager: true });
  assert.equal(sold.ok, true);
  assert.equal(S.money.cash, cash0 + 28800, 'upfront lands exactly');
  assert.equal(S.career.businesses.length, 0, 'the business belongs to its employees');
  assert.equal(sold.sale.managerMonthly, 576, 'manager salary modelled off the price');
  advance(S, 60);
  assert.equal(sold.sale.status, 'paid');
  assert.equal(sold.sale.paidCount, 60);
  assert.equal(sold.sale.paidTotal, 144000, 'every instalment landed: paid total is the price');
  assert.equal(sold.sale.remaining, 0);
  assert.equal(sold.sale.managerPaidTotal, 20760, '60 months at 576 less 40% tax, exact');
  assert.equal(S.money.cash, cash0 + 144000 + 20760, 'conservation over the whole sale');
  assert.ok((S.journal || []).some(e => e.text.startsWith(
    'The last employee-trust instalment from Corner Bakery landed. The 144,000 GBP price is paid in full')),
    'final instalment journalled whole');
  /* No relief modelled in Egypt: tax comes off the upfront money. */
  const E = mk('egy');
  addBiz(E, { capital: 1000000, net: 50000 });
  const eq = EO.eotQuote(E);
  assert.equal(eq.price, 1440000);
  assert.equal(eq.relief, 0);
  assert.ok(eq.tax > 0, 'tax is charged where no relief is modelled');
  assert.equal(eq.netUpfront, eq.upfront - eq.tax);
  assert.ok(eq.sentence.includes('No employee-ownership tax relief is modelled here'), 'no-relief sentence whole');
  /* Odd price: the last instalment absorbs the rounding, sum exact. */
  const O = mk('gbr');
  addBiz(O, { capital: 99991, net: 4999 });
  const oq = EO.eotQuote(O);
  assert.equal(oq.upfront + oq.instalment * 59 + oq.lastInstalment, oq.price,
    'odd price still sums exactly');
  /* Default: recovery once, the rest gone in plain words. */
  const D = mk('gbr');
  addBiz(D);
  const dsold = EO.sellToEmployeeTrust(D, 'biz1');
  advance(D, 10);
  assert.equal(dsold.sale.paidTotal, 28800 + 19200);
  assert.equal(dsold.sale.remaining, 96000);
  const cashD = D.money.cash;
  const def = EO.settleEotDefault(D, dsold.sale.id);
  assert.equal(def.recovered, 28800, '30% of the 96,000 still owed');
  assert.equal(def.lost, 67200);
  assert.equal(D.money.cash, cashD + 28800, 'recovery lands exactly');
  assert.equal(dsold.sale.status, 'defaulted');
  assert.ok(def.msg.includes('the other 67,200 GBP still owed to you will never arrive.'),
    'default loss sentence whole');
  advance(D, 12);
  assert.equal(dsold.sale.paidTotal, 28800 + 19200 + 28800, 'nothing more arrives after default');
  /* Era lock and no business. */
  const old = mk('gbr');
  addBiz(old);
  old.year = 2010;
  assert.equal(EO.eotQuote(old).msg,
    'No Employee Ownership Trust route is modelled in the United Kingdom in 2010; it starts in 2014. A trade sale or a manager buyout is the road before then.');
  assert.equal(EO.eotQuote(mk('gbr')).msg, 'You own no business to sell to its employees.');
  console.log('employee ownership: 144,000 = 28,800 + 60 x 1,920 exact; relief 9,866; manager 20,760; default recovers 30%');
}

/* 8. Social enterprise asset lock, charity trustee unpaid with
      conflict refusal and breach liability, cooperative capped
      dividend and share back at par. */
{
  const S = mk('gbr');
  const sq = EO.socialEnterpriseQuote(S);
  assert.ok(sq.cost > 0);
  assert.ok(sq.sentence.includes(
    'Its assets are locked: what the enterprise owns belongs to its community purpose for good, and you can never sell it, strip it or take its reserves back.'),
    'asset lock sentence whole');
  const cash0 = S.money.cash;
  const founded = EO.foundSocialEnterprise(S);
  assert.equal(founded.ok, true);
  assert.equal(S.money.cash, cash0 - sq.cost, 'founding charge is the quote exactly');
  assert.equal(EO.foundSocialEnterprise(S).ok, false, 'one social enterprise at a time');
  /* The founder cannot also trustee a charity that could fund it. */
  assert.equal(EO.becomeTrustee(S).msg,
    'The charity board refused you: you run Community Works, a social enterprise that could seek this charity\'s money, and that conflict of interest bars the seat (modelled). A trustee must be able to say no to their own interests.');
  advance(S, 7); /* to December 2025 and through the year close */
  advance(S, 12);
  assert.ok(S.equityOwnership.social.reserves >= 0, 'reserves are locked, never negative');
  assert.ok((S.journal || []).some(e => e.text.includes('locked reserves (modelled)')),
    'year close journalled with the lock named');
  const old = mk('gbr');
  old.year = 2000;
  assert.equal(EO.socialEnterpriseQuote(old).msg,
    'No Community Interest Company form is modelled in the United Kingdom in 2000; it starts in 2005.');
  /* Trustee: unpaid for a year, then breach liability exact. */
  const T = mk('gbr');
  const tq = EO.trusteeQuote(T);
  assert.ok(tq.sentence.startsWith('A charity trustee seat is unpaid, always:'),
    'unpaid sentence whole');
  EO.becomeTrustee(T);
  const cashT = T.money.cash;
  advance(T, 12);
  assert.equal(T.money.cash, cashT, 'a trustee year moves no money: unpaid means unpaid');
  assert.ok((S.journal || []).length >= 0);
  const breach = EO.settleTrusteeBreach(T);
  assert.ok(breach.liability > 0);
  assert.equal(T.money.cash, cashT - breach.liability, 'breach liability charged exactly');
  assert.equal(T.equityOwnership.trustee, null, 'the seat is gone after a breach');
  assert.ok(breach.msg.includes(
    'An honest trustee who keeps the duty owes nothing; the liability follows the breach, not the seat.'),
    'liability-only-for-breach sentence whole');
  EO.becomeTrustee(T);
  assert.equal(EO.resignTrustee(T).msg,
    'You resigned as a trustee of the Community Trust. The seat was unpaid to the end; nothing is owed either way.');
  /* Cooperative: share at par, capped dividend, lock, cooldown. */
  const C = mk('gbr');
  const cq = EO.cooperativeQuote(C);
  assert.ok(cq.share > 0);
  assert.equal(cq.capRate, 0.05);
  assert.ok(cq.sentence.includes('buys one vote, the same vote every member holds'),
    'one member one vote whole');
  assert.ok(cq.sentence.includes('capped at a modelled 5% of the share'),
    'dividend cap named');
  const cashC = C.money.cash;
  EO.joinCooperative(C);
  assert.equal(C.money.cash, cashC - cq.share, 'share charge is the quote exactly');
  assert.equal(EO.leaveCooperative(C).ok, false, 'share locked for its first year');
  advance(C, 12);
  const coop = C.equityOwnership.cooperative;
  assert.ok(coop.dividendsPaidLocal <= Math.floor(cq.share * 0.05),
    'dividend never above the cap');
  const cashC2 = C.money.cash;
  const left = EO.leaveCooperative(C);
  assert.equal(left.returned, cq.share, 'share comes back at par, no gain');
  assert.equal(C.money.cash, cashC2 + cq.share, 'par return lands exactly');
  assert.equal(EO.joinCooperative(C).ok, false, 'cooldown stops join-leave cycling');
  console.log(`ownership forms: CIC cost ${sq.cost} asset-locked; trustee unpaid 12 months, breach ${breach.liability}; coop share ${cq.share} back at par`);
}

/* 9. Old-save repair, net-worth line, panel and Finance tab. */
{
  const S = employ(mk('usa'), 'Nimbus Software');
  S.equityOwnership = 'broken';
  ensureExtendedState(S);
  assert.deepEqual(S.equityOwnership.grants, [], 'a broken record loads empty, nothing invented');
  assert.equal(S.equityOwnership.sharePlan, null);
  S.equityOwnership = { grants: [{ nope: true }, 'junk'], eotSales: 'junk', sharePlan: 42, valueLocal: 'x' };
  ensureExtendedState(S);
  assert.equal(S.equityOwnership.grants.length, 1, 'non-records dropped on load');
  assert.deepEqual(S.equityOwnership.eotSales, []);
  assert.equal(S.equityOwnership.sharePlan, null);
  assert.equal(S.equityOwnership.valueLocal, 0);
  const g = EO.acceptGrant(employ(mk('usa'), 'Nimbus Software')).grant;
  const W = employ(mk('usa'), 'Nimbus Software');
  const wg = EO.acceptGrant(W).grant;
  assert.equal(EO.refreshEquityValue(W), 0, 'unvested equity counts for nothing in net worth');
  advance(W, 48);
  const value = EO.refreshEquityValue(W);
  assert.equal(value, Math.round(wg.holdingsShares * wg.currentPrice),
    'vested listed shares count at the modelled price');
  const line = netWorthLines(W).find(l => l.id === 'equityOwnership');
  assert.ok(line, 'net worth carries the equity line');
  assert.equal(line.value, value);
  assert.equal(line.label, 'Employee shares, share plan and ownership forms');
  const html = EO.renderEquityOwnershipHtml(W);
  assert.ok(html.includes('Equity pay and ownership forms in the United States (modelled figures).'),
    'panel names modelled figures');
  assert.ok(html.includes('Equity is risky, not a printer:'), 'panel carries the risk warning');
  assert.ok(html.includes('data-action="equity-sell"'), 'sell button rendered for vested shares');
  const page = views.renderFinanceTabHtml(W, {});
  assert.ok(page.includes('data-panel="fin-equity-ownership"'), 'panel sits on the Finance tab');
  assert.ok(page.includes('Equity Pay &amp; Ownership Forms'), 'panel title whole');
  const fresh = employ(mk('egy'), 'Vertex Systems', 'software', 30000);
  const freshHtml = EO.renderEquityOwnershipHtml(fresh);
  assert.ok(freshHtml.includes('data-action="equity-grant"'), 'grant button rendered where a grant stands');
  assert.ok(freshHtml.includes('stock options'), 'Egyptian startup options named in 2025');
  console.log(`repair + net worth + panel: vested value ${value} on the equity line; Finance panel renders`);
}

console.log('weak33-d equity ownership: all checks passed');
