/* Weak10 slice B: overdraft pricing + premium positioning (2026-12-22).
   Residuals from weak9-E, named there and fixed here:
   - "overdraft interest-free until collections": negative cash sat
     unpriced until six severe months converted it to a frozen
     collections plan. It now accrues modelled interest (personal-loan
     rate for the borrower/country/era + 8 points) and a modelled
     monthly fee (waived inside a small buffer) every month it stands,
     as two ledger lines summing exactly to the cash movement, with a
     journal warning. One quote owner: overdraftQuote.
   - "premium pricing trails doing nothing": the weak9-E probe's
     premium is the business run-op, not insurance. A catalogue shop's
     takings come from the door chain, which never read pricingDir, so
     the +9% never landed while +3% costs and repeat erosion did
     (Egypt -0.059x capital in the first settled year, all eight
     probe countries negative). Positioning now has one owner
     (PRICING_POSITIONING): catalogue months take it as wanted units
     under the service/rush/shelf caps, non-catalogue months as the
     takings multiplier, costs and the quote read the same table.
   Run directly: node tests/weak10-b-overdraft-premium.test.js */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const EE = await import('../src/systems/economyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const { PRICING_POSITIONING, pricingPositioningFor } = await import('../src/systems/businessCatalog.js');
const { ensureBusinessContract } = await import('../src/systems/businessPremises.js');

const mk = (country, year, score = 700) => {
  const S = createNewLifeState({ country, seed: 7, birthYear: year - 35, wealthClass: 'rich' });
  ensureExtendedState(S); S.year = year; S.month = 1; S.player.age = 35;
  S.money.creditScore = score; S.money.bankruptUntilYear = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
};

/* --- Overdraft quote: era/country/score priced, never the cheapest
       money in the bank (no borrow-to-print against certificates) --- */
{
  for (const [c, y] of [['egy', 2025], ['usa', 2025], ['usa', 1981], ['jpn', 2025], ['bra', 2015], ['egy', 1970]]) {
    const S = mk(c, y);
    const q = EE.overdraftQuote(S);
    assert.equal(q.modelled, true, `${c} ${y}: labelled modelled`);
    assert.ok(q.annualRate > EE.personalLoanRate(S), `${c} ${y}: overdraft ${q.annualRate} over personal loan ${EE.personalLoanRate(S)}`);
    assert.ok(q.annualRate > EE.bestBankCdRate(S) + 0.05, `${c} ${y}: overdraft ${q.annualRate} clears best certificate ${EE.bestBankCdRate(S)} by over 5 points`);
    assert.ok(q.monthlyFeeLocal >= 1 && q.bufferLocal > q.monthlyFeeLocal, `${c} ${y}: fee ${q.monthlyFeeLocal} inside buffer ${q.bufferLocal}`);
  }
  assert.ok(EE.overdraftQuote(mk('usa', 1981)).annualRate > EE.overdraftQuote(mk('usa', 2012)).annualRate + 0.05,
    'era prices the overdraft: 1981 dearer than 2012');
  assert.ok(EE.overdraftQuote(mk('egy', 2025)).annualRate > EE.overdraftQuote(mk('usa', 2025)).annualRate + 0.1,
    'country prices the overdraft: Egypt dearer than USA');
  assert.ok(EE.overdraftQuote(mk('usa', 2025, 500)).annualRate > EE.overdraftQuote(mk('usa', 2025, 850)).annualRate,
    'the borrower prices the overdraft: a weak score pays more');
  assert.ok(EE.overdraftQuote(mk('jpn', 2025)).monthlyFeeLocal > 100, 'Tokyo fee is not five yen');
  assert.ok(EE.overdraftQuote(mk('egy', 1970)).monthlyFeeLocal <= 5, '1970 Cairo fee is not five 2025 dollars');
}

/* --- The charge lands before collections, ledger lines sum exact --- */
{
  const S = mk('egy', 2025);
  delete S.rules; /* old-save shape: no credit-limit cap in the way of the exact figures */
  S.money.cash = -100000; S.money.savings = 0;
  S.career.employed = false; S.career.job = null;
  const q = EE.overdraftQuote(S);
  const cashBefore = S.money.cash, ledgerBefore = S.ledger.length;
  EE.settleHouseholdMonth(S);
  const lines = S.ledger.slice(ledgerBefore).filter(e => /Overdraft (interest|fee)/.test(e.label));
  assert.equal(lines.length, 2, `interest and fee are separate lines: ${lines.map(l => l.label).join(' | ')}`);
  const interest = Math.round(100000 * q.annualRate / 12);
  /* The month's own living costs deepen the hole before the charge, so
     the charged base is at least the opening overdraft; the lines
     still sum exactly to the summary's recorded charge. */
  const interestLine = lines.find(e => /Overdraft interest/.test(e.label));
  const feeLine = lines.find(e => /Overdraft fee/.test(e.label));
  assert.ok(-interestLine.delta >= interest, `interest ${-interestLine.delta} at least the opening-balance figure ${interest}`);
  assert.equal(-feeLine.delta, q.monthlyFeeLocal, 'fee charged is the quoted fee');
  assert.equal(S.money.lastMonthSummary.overdraftCharge.interest + S.money.lastMonthSummary.overdraftCharge.fee,
    -(lines[0].delta + lines[1].delta), 'ledger lines sum exactly to the recorded charge');
  assert.equal(S.money.lastMonthSummary.overdraftCharge.annualRate, q.annualRate, 'charged rate is the quoted rate');
  assert.ok(S.journal.some(j => /overdraft is not free/.test(j.text || '')), 'the player is warned, with the rate');
  assert.ok(!(S.money.loans || []).some(l => l.inCollections), 'charged in month one, long before any collections plan');
  assert.ok(S.money.cash < cashBefore, 'the hole deepens by living costs plus the charge, it does not fill itself');
}

/* --- Buffer, savings cover, and relief freeze --- */
{
  /* Land the month-end balance inside the buffer: the fee reads the
     balance the month ends on, and living costs move it, so the
     fixture walks the opening cash to the target on fresh clones. */
  const q = EE.overdraftQuote(mk('usa', 2025));
  const target = -Math.floor(q.bufferLocal / 2);
  let opening = target, S = null;
  for (let i = 0; i < 6; i++) {
    S = mk('usa', 2025);
    S.money.cash = opening; S.money.savings = 0;
    S.career.employed = true;
    S.career.job = { monthlyGross: 8000, salaryLocal: 8000, track: 'finance', title: 'Analyst', employer: 'Bank' };
    EE.settleHouseholdMonth(S);
    if (Math.abs(S.money.cash - target) <= 2) break;
    opening += target - S.money.cash;
  }
  assert.ok(S.money.cash < 0 && -S.money.cash <= q.bufferLocal, `month ends inside the buffer: ${S.money.cash}`);
  assert.ok(!S.ledger.some(e => /Overdraft fee/.test(e.label)), 'no fee inside the modelled buffer');

  const T = mk('usa', 2025);
  T.money.cash = -5000; T.money.savings = 100000;
  EE.settleHouseholdMonth(T);
  assert.ok(!T.ledger.some(e => /Overdraft (interest|fee)/.test(e.label)),
    'savings cover the month first: no overdraft charge while savings stand');

  const R = mk('egy', 2025);
  R.money.bankruptUntilYear = 2028; R.money.cash = -80000; R.money.savings = 0;
  EE.settleHouseholdMonth(R);
  assert.ok(!R.ledger.some(e => /Overdraft (interest|fee)/.test(e.label)),
    'charges freeze inside debt relief, where no new credit runs');
}

/* --- At the credit limit the charge is not forgiven with the living
       costs: the debt keeps costing money month after month --- */
{
  const S = mk('egy', 2028);
  S.money.cash = -5e6; S.money.savings = 0;
  EE.settleHouseholdMonth(S);
  const cap = S.money.creditCap;
  assert.ok(cap > 0 && S.money.cash < -cap, `cash sits past the cap by its charges: ${S.money.cash} vs cap ${cap}`);
  const afterFirst = S.money.cash;
  S.month = 2; EE.settleHouseholdMonth(S);
  assert.ok(S.money.cash < afterFirst, `a second month at the limit deepens the debt by its charge: ${afterFirst} -> ${S.money.cash}`);
  assert.ok(S.money.overdraftChargesOwed > 0, 'unpaid charges are carried, not forgiven');
  S.money.cash = 1000000; S.month = 3; EE.settleHouseholdMonth(S);
  assert.equal(S.money.overdraftChargesOwed, 0, 'clearing the overdraft clears the carried charges');
}

/* --- Premium positioning: one owner, quote equals charge --- */
{
  assert.deepEqual(PRICING_POSITIONING.premium, { dir: 1, revMult: 1.09, costMult: 1.03 });
  assert.deepEqual(PRICING_POSITIONING.value, { dir: -1, revMult: 0.93, costMult: 0.97 });
  assert.equal(pricingPositioningFor({ buffs: { pricingDir: 1 } }), PRICING_POSITIONING.premium);
  assert.equal(pricingPositioningFor({ buffs: { pricingDir: 0 } }), null);
  assert.match(biz.businessOpEffectText('pricing'), /modelled/, 'the quote labels the figures modelled');
  assert.match(biz.businessOpEffectText('pricing'), /up to \+9%/, 'the quote says up to, because caps bind');
  const legacy = ensureBusinessContract(mk('egy', 2025), { typeId: 'cafe' });
  assert.equal(legacy.buffs.pricingDir, 0, 'a shop with no buff record is balanced, not silently premium');
}

/* --- Settled year: premium no longer trails doing nothing, and does
       not print; value is a real trade-off, not a second printer --- */
{
  const settleYear = (country, op) => {
    const S = mk(country, 2025);
    S.money.cash = EE.livingBasketPreview(S, 'comfortable') * 12 * 30; S.money.savings = 0;
    const r = biz.createBusiness(S, 'cafe', 'Probe Cafe');
    assert.ok(r.ok, r.msg);
    const capital = EE.livingBasketPreview(S, 'comfortable') * 12 * 30 - S.money.cash;
    if (op) {
      const b = S.career.businesses[0];
      if (op === 'value') { b.buffs.pricingDir = 1; } /* toggle premium -> value through the real op */
      const or = biz.runBusinessOp(S, b.id, 'pricing');
      assert.ok(or.ok, or.msg);
      assert.equal(b.pricingMode, op, `positioning reads ${op}`);
    }
    let net = 0;
    for (let m = 0; m < 12; m++) { S.month = m + 1; EE.settleHouseholdMonth(S); net += S.money.lastMonthSummary?.net || 0; }
    return { net, capital };
  };
  for (const country of ['egy', 'usa', 'deu']) {
    const base = settleYear(country, null);
    const prem = settleYear(country, 'premium');
    const dPrem = (prem.net - base.net) / prem.capital;
    assert.ok(dPrem >= 0, `${country}: premium no longer trails doing nothing (${dPrem.toFixed(3)}x capital)`);
    assert.ok(dPrem <= 0.2, `${country}: premium does not print (${dPrem.toFixed(3)}x capital)`);
    const val = settleYear(country, 'value');
    const dVal = (val.net - base.net) / val.capital;
    assert.ok(dVal >= -0.2 && dVal <= 0.2, `${country}: value stays inside the sane band (${dVal.toFixed(3)}x capital)`);
    console.log(`${country}: premium ${dPrem.toFixed(3)}x capital, value ${dVal.toFixed(3)}x capital against doing nothing, first settled year`);
  }
}

console.log('weak10-b overdraft/premium ok');
