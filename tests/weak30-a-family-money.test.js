/* Weak30-A: family money — loans both ways, co-signing, standing support.
   Before (base weak29 7e09665f): co-sign 0 files, family loan only as a
   one-off event outcome, guarantor only as a friend event with no record,
   standing support one unnamed amount to "parents". Now one owner
   (systems/familyMoney.js), wired into the monthly settlement, the death
   hook, net worth, the person card and the Finance card. Modelled numbers
   labelled modelled; quote = charge exact; default pays the exact balance
   left; support stops at death; the borrow-lend loop is bounded.
   Run: node tests/weak30-a-family-money.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const FM = await import('../src/systems/familyMoney.js');
const EE = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS, formatMoney } = await import('../src/data/countries.js');
const { convertCurrency } = await import('../src/data/economy.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country = 'usa', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = 6; S.country = country;
  S.money.cash = opts.cash ?? 20000; S.money.savings = 0;
  S.money.creditScore = opts.score ?? 750; S.money.bankruptUntilYear = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  const income = opts.income ?? 6000;
  if (income > 0) { S.career.employed = true; S.career.job = { monthlyGross: income, salaryLocal: income, track: 'finance', title: 'Analyst', employer: 'Bank' }; }
  return S;
};
const setKin = (S, id, o = {}) => {
  const p = S.people[id];
  p.alive = true; p.age = o.age ?? 40;
  p.residenceCountry = o.country ?? S.country;
  p.career = { ...p.career, title: o.title ?? 'Worker', monthlyIncomeNative: o.income ?? 3000, savingsLocal: o.savings ?? 10000 };
  delete p.career.holdingsIncomeLocal;
  p.rel.affection = o.affection ?? 80; p.rel.trust = o.trust ?? 80; p.rel.resentment = o.resentment ?? 0;
  if (o.health != null) p.vitals.health = o.health;
  return p;
};
const father = S => setKin(S, S.relations.fatherId, { age: 65, income: 4000, savings: 30000 });
const mother = S => setKin(S, S.relations.motherId, { age: 63, income: 2000, savings: 8000 });
const sibling = S => setKin(S, S.relations.siblingIds[0], { age: 32, income: 3000, savings: 1000 });
const nextMonth = S => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } };
const tick = (S, available = 100000) => { nextMonth(S); return FM.tickFamilyMoneyMonth(S, available); };
const journalHas = (S, text) => S.journal.some(e => e.text === text);

/* 1. Lend interest-free: quote = charge, exact, to the unit. */
{
  const S = mk(); const sib = sibling(S);
  const q = FM.familyLoanQuote(S, sib.id, 'lend', 6000);
  assert.equal(q.ok, true, q.words);
  assert.equal(q.monthlyPay, 500); assert.equal(q.totalRepaid, 6000);
  assert.match(q.words, /interest-free, so exactly 6,000 USD is repaid in all/);
  const cashBefore = S.money.cash;
  const r = FM.takeFamilyLoan(S, sib.id, 'lend', 6000);
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, cashBefore - 6000);
  assert.equal(sib.career.savingsLocal, 7000, 'the money lands in their savings');
  let repaid = 0;
  for (let i = 0; i < 12; i++) repaid += tick(S).incomeParts.reduce((n, p) => n + p.amount, 0);
  assert.equal(repaid, 6000, 'twelve exact payments, quote = charge');
  assert.equal(r.loan.status, 'closed'); assert.equal(r.loan.balance, 0);
  assert.equal(sib.career.savingsLocal, 1000, 'their savings end where they started');
  assert.ok(journalHas(S, `${sib.firstName} repaid the family loan in full. Nothing is owed either way.`));
  /* Cooldown: no immediate re-lend to the same person. */
  assert.match(FM.familyLoanQuote(S, sib.id, 'lend', 1000).words, /next opens in 6 months \(modelled cooldown\)/);
  console.log('lend interest-free: 6000 out, 6000 back in 12 x 500, cooldown named');
}

/* 2. Borrow at informal interest: the schedule total is the charge. */
{
  const S = mk(); const dad = father(S);
  const q = FM.familyLoanQuote(S, dad.id, 'borrow', 12000, { withInterest: true });
  assert.equal(q.ok, true, q.words);
  assert.equal(q.cap, 15000, 'half his savings binds before 6 months of income');
  const sched = FM.familySchedule(12000, 0.06, 12);
  assert.equal(q.monthlyPay, sched.monthlyPay);
  assert.equal(q.totalRepaid, sched.total);
  assert.match(q.words, new RegExp(`at 6% a year informal interest \\(modelled, the same rate either way\\), so ${formatMoney(sched.total, 'usa')} is repaid in all`));
  const cashBefore = S.money.cash;
  const r = FM.takeFamilyLoan(S, dad.id, 'borrow', 12000, { withInterest: true });
  assert.equal(S.money.cash, cashBefore + 12000);
  assert.equal(dad.career.savingsLocal, 18000, 'his savings actually paid for it');
  let paid = 0;
  for (let i = 0; i < 12; i++) paid += tick(S).debtOut;
  assert.equal(paid, sched.total, 'quote = charge with interest, exact');
  assert.equal(r.loan.status, 'closed');
  assert.equal(dad.career.savingsLocal, 18000 + sched.total, 'principal and interest land back with him');
  console.log(`borrow 12000 at 6%: monthly ${sched.monthlyPay}, total repaid ${sched.total}, interest ${sched.interestTotal}`);
}

/* 3. Caps and gates: relationship, means, affordability, one per person. */
{
  const S = mk(); const dad = father(S); const sib = sibling(S);
  setKin(S, dad.id, { age: 65, income: 4000, savings: 30000, affection: 30, trust: 40 });
  assert.match(FM.familyLoanQuote(S, dad.id, 'borrow', 1000).words, /will not lend to you: affection and trust are too low \(modelled\)/);
  setKin(S, dad.id, { age: 65, income: 4000, savings: 30000, affection: 80, trust: 80 });
  assert.match(FM.familyLoanQuote(S, dad.id, 'borrow', 99999).words, /over the limit of 15,000 USD/);
  assert.match(FM.familyLoanQuote(S, sib.id, 'lend', 99999).words, /over the limit of 18,000 USD: at most 6 months of/);
  /* Repayment must fit the borrower's income, both ways. */
  const poor = mk('usa', { income: 1000 }); const pd = father(poor);
  assert.match(FM.familyLoanQuote(poor, pd.id, 'borrow', 12000, { termMonths: 12 }).words, /over 35% of your income/);
  const S2 = mk(); const sib2 = setKin(S2, S2.relations.siblingIds[0], { age: 32, income: 1000, savings: 0 });
  assert.match(FM.familyLoanQuote(S2, sib2.id, 'lend', 6000, { termMonths: 12 }).words, /over 40% of their income \(modelled\)/);
  /* One open loan per person; no lending while you owe family. */
  const r = FM.takeFamilyLoan(S, dad.id, 'borrow', 6000);
  assert.equal(r.ok, true, r.msg);
  assert.match(FM.familyLoanQuote(S, dad.id, 'lend', 1000).words, /already open\. Settle that one first/);
  assert.match(FM.familyLoanQuote(S, sib.id, 'lend', 1000).words, /borrowed money is not lent on/);
  /* Total family borrowing capped at 12 months of income. */
  const S3 = mk('usa', { income: 1000, cash: 0 }); const d3 = father(S3); const m3 = mother(S3);
  setKin(S3, m3.id, { age: 63, income: 4000, savings: 40000 });
  assert.equal(FM.takeFamilyLoan(S3, d3.id, 'borrow', 6000, { termMonths: 24 }).ok, true);
  assert.match(FM.familyLoanQuote(S3, m3.id, 'borrow', 7000, { termMonths: 24 }).words, /past 12 months of your income \(modelled limit\)/);
}

/* 4. Missed months by kin: pressure, refusal memory, then forgiveness. */
{
  const S = mk(); const sib = sibling(S);
  const r = FM.takeFamilyLoan(S, sib.id, 'lend', 6000);
  sib.career.savingsLocal = 0; sib.career.monthlyIncomeNative = 0; /* the money is spent, work gone */
  const affBefore = sib.rel.affection;
  tick(S); tick(S);
  assert.ok(S.journal.some(e => e.text.startsWith(`${sib.firstName} has missed 2 family loan payments. The family is starting to talk about it`)));
  tick(S);
  assert.equal(r.loan.totalMissed, 3);
  assert.ok(sib.rel.affection < affBefore, 'missed months cost affection');
  assert.ok(S.journal.some(e => e.text.startsWith(`${sib.firstName} has missed 3 family loan payments. No new family loan with them for 12 months`)));
  const f = FM.forgiveFamilyLoan(S, r.loan.id);
  assert.equal(f.ok, true, f.msg);
  assert.ok(journalHas(S, `You forgave ${sib.firstName} the 6,000 USD still owed on the family loan. It is a gift now, not a debt.`));
  assert.match(FM.familyLoanQuote(S, sib.id, 'lend', 1000).words, /no new family loan with .* for 12 months more \(modelled\)/);
}

/* 5. Your missed month, and asking forgiveness both ways. */
{
  const S = mk(); const dad = father(S);
  const r = FM.takeFamilyLoan(S, dad.id, 'borrow', 6000);
  tick(S, 0); /* nothing available: a missed month, no charge */
  assert.equal(r.loan.totalMissed, 1); assert.equal(r.loan.balance, 6000);
  const aff = dad.rel.affection;
  const ask = FM.askFamilyForgiveness(S, r.loan.id);
  assert.equal(ask.ok, true, ask.msg);
  assert.equal(r.loan.status, 'closed');
  assert.ok(journalHas(S, `Your father ${dad.firstName} forgave the 6,000 USD you still owed. The family loan is closed.`));
  assert.ok(dad.rel.affection >= aff);
  /* A less close parent refuses, and remembers being asked. */
  const S2 = mk(); const d2 = setKin(S2, S2.relations.fatherId, { age: 65, income: 4000, savings: 30000, affection: 50, trust: 50 });
  const r2 = FM.takeFamilyLoan(S2, d2.id, 'borrow', 4000, { termMonths: 24 });
  assert.equal(r2.ok, true, r2.msg);
  tick(S2, 0);
  const ask2 = FM.askFamilyForgiveness(S2, r2.loan.id);
  assert.equal(ask2.ok, false);
  assert.match(ask2.msg, /said no\. The 4,000 USD still stands/);
  assert.match(FM.askFamilyForgiveness(S2, r2.loan.id).msg, /already asked .* once/);
}

/* 6. Co-signing: warning first, default pays the exact balance left,
      credit hit, recovery claim repaid. */
{
  const S = mk(); const sib = setKin(S, S.relations.siblingIds[0], { age: 32, income: 2000, savings: 5000 });
  const q = FM.guaranteeQuote(S, sib.id, 'loan');
  assert.equal(q.ok, true, q.words);
  assert.equal(q.balance, 12000, '6 months of their income');
  assert.match(q.words, /Warning: if .* misses 2 months, you pay the exact balance left at once, up to 12,000 USD, and your credit score falls 40 points \(modelled\)/);
  const scoreBefore = S.money.creditScore;
  const r = FM.signGuarantee(S, sib.id, 'loan');
  assert.equal(r.ok, true, r.msg);
  sib.career.savingsLocal = 0; sib.career.monthlyIncomeNative = 0; /* job lost */
  const t1 = tick(S);
  assert.equal(t1.debtOut, 0, 'first miss warns, does not charge');
  assert.ok(S.journal.some(e => e.text.includes('missed a payment on the bank loan you guarantee. One more missed month and you pay the exact 12,100 USD left')));
  const t2 = tick(S);
  assert.equal(t2.debtOut, 12201, 'exact balance left: 12000 + 100 + 101 interest, no rounding extra');
  assert.equal(S.money.creditScore, scoreBefore - 40);
  assert.equal(r.guarantee.status, 'closed');
  const recovery = S.money.familyMoney.loans.find(l => l.kind === 'recovery');
  assert.ok(recovery, 'recovery claim created');
  assert.equal(recovery.balance, 12201);
  assert.equal(recovery.monthlyPay, 509, 'ceil(12201/24)');
  assert.ok(S.journal.some(e => e.text.startsWith(`${sib.firstName} could not pay, so the guarantee was called: you pay the exact 12,201 USD left, and your credit score falls 40 points.`)));
  /* They repay the recovery claim when work returns. */
  sib.career.monthlyIncomeNative = 3000; sib.career.savingsLocal = 20000;
  let back = 0;
  for (let i = 0; i < 24; i++) back += tick(S).incomeParts.reduce((n, p) => n + p.amount, 0);
  assert.equal(back, 12201, 'recovery repaid exact, interest-free');
  assert.equal(recovery.status, 'closed');
  console.log('guarantee default: paid exact 12201, score -40, recovery 24 x 509 (last exact) repaid 12201');
}

/* 7. Guarantee refusal, caps, and a rent guarantee that finishes clean. */
{
  const S = mk(); const sib = sibling(S); const dad = father(S);
  const aff = sib.rel.affection;
  assert.equal(FM.refuseGuarantee(S, sib.id).ok, true);
  assert.equal(sib.rel.affection, aff - 6);
  assert.match(FM.guaranteeQuote(S, sib.id, 'loan').words, /refused to sign for .* within the last year/);
  const noIncome = mk('usa', { income: 0 }); const ns = sibling(noIncome);
  assert.match(FM.guaranteeQuote(noIncome, ns.id, 'loan').words, /No bank or landlord takes a guarantor with no income/);
  const small = mk('usa', { income: 1000 }); const sd = setKin(small, small.relations.fatherId, { age: 65, income: 4000, savings: 30000 });
  assert.match(FM.guaranteeQuote(small, sd.id, 'loan').words, /past 12 months of your income/);
  /* Rent guarantee: 30% of income rent, 6 months covered, paid down clean. */
  const rq = FM.guaranteeQuote(S, dad.id, 'rent');
  assert.equal(rq.ok, true, rq.words);
  assert.equal(rq.monthlyDue, 1200); assert.equal(rq.balance, 7200);
  const rr = FM.signGuarantee(S, dad.id, 'rent');
  for (let i = 0; i < 6; i++) assert.equal(tick(S).debtOut, 0);
  assert.equal(rr.guarantee.status, 'closed');
  assert.ok(journalHas(S, `The rent you guaranteed for ${dad.firstName} is finished. The guarantee was never called.`));
}

/* 8. Standing support at home: exact charge, pause/stop reactions,
      dependence after 12 months, gratitude. */
{
  const S = mk(); const mom = setKin(S, S.relations.motherId, { age: 70, income: 800, savings: 1000, title: 'Retired' });
  const q = FM.supportQuote(S, mom.id, 500);
  assert.equal(q.ok, true, q.words);
  assert.equal(q.fee, 0); assert.equal(q.received, 500); assert.equal(q.needLevel, 'high');
  assert.match(q.words, /is retired, so the need is high/);
  assert.equal(FM.setFamilySupport(S, mom.id, 500).ok, true);
  let charged = 0;
  for (let i = 0; i < 12; i++) charged += tick(S).supportOut;
  assert.equal(charged, 6000, '12 exact charges of 500');
  assert.equal(mom.career.savingsLocal, 7000);
  assert.ok(mom.rel.memories.some(m => /Sent steady monthly support for 1 year/.test(m.summary)), 'gratitude recorded');
  const aff = mom.rel.affection;
  assert.equal(FM.stopFamilySupport(S, mom.id).ok, true);
  assert.equal(mom.rel.affection, aff - 14, 'stopping after dependence costs more');
  assert.ok(S.journal.some(e => e.text === `You stopped the monthly support to ${mom.firstName} for good. They had come to count on it.`));
  /* Affordability guard and missed-month pause. */
  const S2 = mk('usa', { income: 1000, cash: 100 }); const m2 = mother(S2);
  assert.match(FM.supportQuote(S2, m2.id, 500).words, /over the modelled 40% of your income/);
  const S3 = mk(); const m3 = mother(S3);
  FM.setFamilySupport(S3, m3.id, 500);
  tick(S3, 0); tick(S3, 0); tick(S3, 0);
  assert.equal(FM.openFamilyMoneyFor(S3, m3.id).support.status, 'paused');
  assert.ok(S3.journal.some(e => e.text.startsWith(`Three missed months: the monthly support to ${m3.firstName} is paused`)));
  /* Need rises with illness and is journalled once. */
  const S4 = mk(); const m4 = setKin(S4, S4.relations.motherId, { age: 63, income: 5000, savings: 8000, health: 90 });
  FM.setFamilySupport(S4, m4.id, 300);
  m4.vitals.health = 40;
  tick(S4);
  assert.ok(S4.journal.some(e => e.text.includes(`${m4.firstName} is ill, so the need is high`)));
}

/* 9. Support abroad: remittance fee/FX named, charge exact, era channels. */
{
  const S = mk('uae', { income: 8000, cash: 50000 });
  const mom = setKin(S, S.relations.motherId, { age: 70, income: 8000, savings: 0, country: 'egy', title: 'Retired' });
  const q = FM.supportQuote(S, mom.id, 1000);
  assert.equal(q.ok, true, q.words);
  assert.equal(q.channelLabel, 'InstaPay', 'cheapest licensed Egypt channel in 2025');
  assert.equal(q.fee, 5, '0.5% of 1000');
  assert.equal(q.received, Math.round(convertCurrency(995, 'uae', 'egy', 2025)));
  assert.match(q.words, /fee .* \(0\.5%, modelled\), so they receive .* at today's rate\. The charge is exactly/);
  FM.setFamilySupport(S, mom.id, 1000);
  const t = tick(S);
  assert.equal(t.supportOut, 1000, 'charge is exactly the amount set');
  assert.equal(mom.career.savingsLocal, q.received, 'she receives the quoted amount at this rate');
  /* Era: 1990 Egypt-bound rides the exchange house at 1.2%; 1965 a modelled wire. */
  const S90 = mk('uae', { year: 1990, income: 8000, cash: 50000 });
  const m90 = setKin(S90, S90.relations.motherId, { age: 70, income: 8000, savings: 0, country: 'egy' });
  const q90 = FM.supportQuote(S90, m90.id, 1000);
  assert.equal(q90.channelLabel, 'licensed exchange house'); assert.equal(q90.fee, 12);
  const S65 = mk('uae', { year: 1965, income: 8000, cash: 50000 });
  const m65 = setKin(S65, S65.relations.motherId, { age: 70, income: 8000, savings: 0, country: 'egy' });
  const q65 = FM.supportQuote(S65, m65.id, 1000);
  assert.equal(q65.channelLabel, 'bank wire (modelled)'); assert.equal(q65.fee, 30);
  console.log(`support abroad 1000 AED: fee ${q.fee}, mother receives ${q.received} EGP; 1990 fee ${q90.fee}, 1965 fee ${q65.fee}`);
}

/* 10. Death: estate pays what it holds, shortfall written off; you owe the
       estate; support stops; guarantee called against savings first. */
{
  const S = mk(); const sib = sibling(S);
  const r = FM.takeFamilyLoan(S, sib.id, 'lend', 6000);
  sib.career.savingsLocal = 2500;
  sib.alive = false;
  const cashBefore = S.money.cash;
  const out = FM.settleFamilyMoneyOnDeath(S, sib);
  assert.equal(out.loanPaidFromEstate, 2500);
  assert.equal(out.loanWrittenOff, 3500);
  assert.equal(S.money.cash, cashBefore + 2500);
  assert.equal(r.loan.status, 'closed');
  assert.ok(S.journal.some(e => e.text.includes(`estate settled 2,500 USD of the family loan they owed you; the 3,500 USD left could not be paid and is written off`)));
  assert.equal(FM.settleFamilyMoneyOnDeath(S, sib), null, 'idempotent: never paid twice');

  const S2 = mk(); const dad = father(S2); const mom = mother(S2);
  const r2 = FM.takeFamilyLoan(S2, dad.id, 'borrow', 6000);
  FM.setFamilySupport(S2, mom.id, 400);
  dad.alive = false; mom.alive = false;
  FM.settleFamilyMoneyOnDeath(S2, dad);
  FM.settleFamilyMoneyOnDeath(S2, mom);
  assert.equal(r2.loan.status, 'estate');
  const t = tick(S2);
  assert.equal(t.debtOut, 500, 'the estate payment keeps leaving');
  assert.equal(t.supportOut, 0, 'support stops at death, nothing sent');
  assert.ok(journalHas(S2, `The monthly support to ${mom.firstName} stops with their death. Nothing more is sent.`));

  const S3 = mk(); const s3 = setKin(S3, S3.relations.siblingIds[0], { age: 32, income: 2000, savings: 9000 });
  FM.signGuarantee(S3, s3.id, 'loan'); /* balance 12000 */
  s3.alive = false;
  const cash3 = S3.money.cash;
  const out3 = FM.settleFamilyMoneyOnDeath(S3, s3);
  assert.equal(out3.guaranteeCharge, 3000, 'estate savings pay 9000 first, you pay the exact 3000 shortfall');
  assert.equal(S3.money.cash, cash3 - 3000);
}

/* 11. No money-printer: same rate both ways, lend-while-owing blocked,
       cooldown, and the interest extractable is bounded. */
{
  const S = mk(); const dad = father(S); const sib = sibling(S);
  const borrowQ = FM.familyLoanQuote(S, dad.id, 'borrow', 12000, { withInterest: true });
  const lendQ = FM.familyLoanQuote(S, sib.id, 'lend', 12000, { withInterest: true });
  assert.equal(borrowQ.annualRate, lendQ.annualRate, 'one informal rate either way: no spread to farm');
  FM.takeFamilyLoan(S, dad.id, 'borrow', 12000); /* interest-free in */
  assert.equal(FM.familyLoanQuote(S, sib.id, 'lend', 12000, { withInterest: true }).ok, false,
    'cannot lend borrowed family money on at interest');
  for (let i = 0; i < 12; i++) tick(S);
  assert.match(FM.familyLoanQuote(S, dad.id, 'borrow', 12000).words, /modelled cooldown/,
    'cannot immediately borrow again after repaying');
  const maxInterest = FM.familySchedule(18000, 0.06, 12).interestTotal;
  assert.ok(maxInterest < 18000 * 0.07, `a year of lending the cap earns ${maxInterest}, under 7% of principal`);
  console.log(`loop bound: max interest on cap-sized 12-month lend = ${maxInterest} on 18000 principal`);
}

/* 12. Old saves, all 18 countries, net worth, settlement and UI wiring. */
{
  const S = mk(); sibling(S);
  delete S.money.familyMoney;
  ensureExtendedState(S);
  assert.deepEqual(S.money.familyMoney.loans, []);
  assert.equal(FM.tickFamilyMoneyMonth(S, 1000).delta, 0, 'empty record ticks clean');
  S.money.familyMoney = 'damaged';
  ensureExtendedState(S);
  assert.deepEqual(S.money.familyMoney.guarantees, []);
  assert.equal(COUNTRY_IDS.length, 18);
  for (const c of COUNTRY_IDS) {
    const T = mk(c, { cash: 1000000, income: 100000 });
    const sib = setKin(T, T.relations.siblingIds[0] || T.relations.fatherId, { age: 32, income: 50000, savings: 100000, country: c });
    const q = FM.familyLoanQuote(T, sib.id, 'lend', 10000);
    assert.equal(q.ok, true, `${c}: ${q.words}`);
  }
  /* Net worth carries both directions. */
  const N = mk(); const ns = sibling(N); const nd = father(N);
  FM.takeFamilyLoan(N, ns.id, 'lend', 6000);
  const lines = netWorthLines(N);
  assert.equal(lines.find(l => l.id === 'familyOwedToYou')?.value, 6000);
  const N2 = mk(); const nd2 = father(N2);
  FM.takeFamilyLoan(N2, nd2.id, 'borrow', 6000);
  assert.equal(netWorthLines(N2).find(l => l.id === 'familyYouOwe')?.value, -6000);
  /* The monthly settlement itself charges support and collects repayment. */
  const M = mk(); const ms = sibling(M); const mm = mother(M);
  FM.takeFamilyLoan(M, ms.id, 'lend', 6000);
  FM.setFamilySupport(M, mm.id, 400);
  nextMonth(M);
  EE.settleHouseholdMonth(M);
  assert.ok(M.money.lastMonthSummary.support >= 400, 'support in the settlement support bucket');
  assert.equal(FM.openFamilyMoneyFor(M, ms.id).loan.balance, 5500, 'one repayment collected by the settlement');
  /* UI: person card carries the buttons and warning; Finance carries the card. */
  const U = mk(); const us = sibling(U);
  FM.takeFamilyLoan(U, us.id, 'lend', 6000);
  const people = strip(views.renderPeopleTabHtml(U, {}));
  assert.match(people, /Family money\./);
  assert.match(people, new RegExp(`${us.firstName} owes you 6,000 USD on the family loan, repaid 500 USD a month`));
  assert.match(people, /Warning: if .* misses 2 months, you pay the exact balance left/);
  const fin = strip(views.renderFinanceTabHtml(U, {}));
  assert.match(fin, /Family Money/);
  assert.match(fin, /owes you 6,000 USD/);
}

console.log('weak30-a family money: all assertions passed');
