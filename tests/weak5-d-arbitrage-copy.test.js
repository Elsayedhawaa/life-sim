/* Weak5 slice D: borrow-then-switch-bank arbitrage + dead-parents copy.
   Before the fix (probed 18 countries x 1965/1980/1995/2005/2015/2025/
   2026, cheapest cash loan at any bank vs the best certificate rate at
   any bank, either term): EVERY country arbitraged in 2025. The weak4
   floors read the borrower's OWN bank, and switching banks is free, so
   borrow at a low-factor bank, switch, lock a certificate: Egypt 2025
   staff 16.92% / personal 27.54% against a 27.66% certificate at
   National Bank of Egypt; USA staff 2.97% against 4.37%; Egypt 2026
   business 9.34% against 19.46%. Fix: every cash-loan rate floors over
   bestBankCdRate (best certificate in the country, any bank/term) plus
   its margin — staff +0.5pp, business +1pp, personal +1.5pp — so the
   cheapest loan now sits exactly 0.50pp over the best certificate.
   Dead parents: the family ledger head read "parents hold about 0 EGP
   · trust fund paid out in full" with both parents dead and the estate
   settled; it now names them deceased and the estate settled, alive
   wording unchanged.
   Run directly: node tests/weak5-d-arbitrage-copy.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const bizLoans = await import('../src/systems/businessLoans.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { getBanksFor } = await import('../src/data/institutions.js');
const { renderFamilyLedgerCardHtml } = await import('../src/ui/views.js');

function adult(country, year, wealthClass = 'rich') {
  const S = createNewLifeState({ country, birthYear: year - 35, seed: 99, wealthClass });
  ensureExtendedState(S);
  S.player.age = 35; S.year = year; S.month = 1;
  S.legal.citizenships = [country];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
}
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const headOf = h => strip(h.slice(h.indexOf('<summary>'), h.indexOf('</summary>')));

/* 1. No borrow-then-switch arbitrage anywhere: at every bank in every
   country and era, the cheapest cash loan (personal, staff, business)
   prices over the best certificate rate reachable by switching. */
let probed = 0;
for (const year of [1965, 1980, 1995, 2005, 2015, 2025]) {
  for (const country of COUNTRY_IDS) {
    const S = adult(country, year);
    const banks = getBanksFor(country, year);
    /* Best certificate, measured independently by switching to each
       bank and reading the rate the Lock button quotes. */
    let bestCd = Math.max(...[1, 2, 3, 5, 10].map((term) => econ.bankEffectiveCdRate(S, term))); /* weak9 repin: best scans 10y term */
    for (const b of banks) {
      const T = structuredClone(S); T.money.bankName = b.name; T.money.bankId = b.id;
      bestCd = Math.max(bestCd, ...[1, 2, 3, 5, 10].map((term) => econ.bankEffectiveCdRate(T, term)));
    }
    assert.ok(Math.abs(econ.bestBankCdRate(S) - bestCd) < 1e-9,
      `${country} ${year}: bestBankCdRate ${econ.bestBankCdRate(S)} is the switched-to best ${bestCd}`);
    const pers = econ.personalLoanRate(S);
    assert.ok(pers >= bestCd + 0.014, `${country} ${year}: personal ${pers} floors 1.5pp over best certificate ${bestCd}`);
    for (const b of banks.length ? banks : [null]) {
      const T = structuredClone(S);
      if (b) { T.money.bankName = b.name; T.money.bankId = b.id; }
      const staff = career.staffLoanTerms(T);
      const biz = bizLoans.businessLoanTerms(T, 1000000).annualRate;
      const cheapest = Math.min(pers, staff.staffRate, biz);
      assert.ok(cheapest >= bestCd + 0.004,
        `${country} ${year} at ${b?.name || 'no bank'}: cheapest loan ${cheapest} (personal ${pers}, staff ${staff.staffRate}, business ${biz}) over best certificate ${bestCd}`);
      assert.ok(staff.staffRate < staff.standardRate,
        `${country} ${year} at ${b?.name || 'no bank'}: staff perk survives (${staff.staffRate} < ${staff.standardRate})`);
      assert.equal(staff.standardRate, pers,
        `${country} ${year}: staff card standard rate is personalLoanRate itself`);
      probed++;
    }
  }
}
assert.ok(probed >= 18 * 6, `probed ${probed} country-era-bank combinations`);

/* 2. Egypt 2025, the named marginal case, pinned whole. */
{
  const S = adult('egy', 2025);
  assert.equal(Math.round(econ.bestBankCdRate(S) * 10000) / 10000, 0.2766, 'Egypt 2025 best certificate 27.66%');
  assert.equal(econ.personalLoanRate(S), 0.2916, 'Egypt 2025 personal loan 29.16% (was 27.54%, under the certificate)');
  assert.equal(career.staffLoanTerms(S).staffRate, 0.2816, 'Egypt 2025 staff loan 28.16% (was 16.92% at a low bank)');
  const biz = bizLoans.businessLoanTerms(S, 1000000);
  assert.equal(biz.annualRate, 0.2866, 'Egypt 2025 business loan 28.66% (table 5% floored over best certificate + 1pp)');
  assert.ok(biz.source.includes("the table's subsidised 5.0% sits below the best certificate rate in the country, so the loan prices over the deposit rate"),
    `business source names the floor: ${biz.source}`);
  /* Weak9: the 10y certificate term lifts the USA floor, so it now binds. */
  const usa = adult('usa', 2025);
  assert.equal(econ.personalLoanRate(usa), 0.0857, 'USA 2025 personal loan 8.57% (best 10y certificate + 1.5pp floor binds)'); /* weak9 repin */
  assert.equal(career.staffLoanTerms(usa).staffRate, 0.0498, 'USA 2025 staff loan 4.98%, still a real perk under 8.57%'); /* weak9 repin */
}

/* 3. Quote = charge, played in order: borrow at the lowest-factor
   bank, switch to the best-certificate bank, lock the certificate.
   The certificate must pay less than the loan costs, and every booked
   rate must equal the rate quoted before booking. */
{
  const S = adult('egy', 2025);
  S.money.cash = 5000000; S.money.savings = 0;
  const banks = getBanksFor('egy', 2025);
  const byFactor = banks.map(b => {
    const T = structuredClone(S); T.money.bankName = b.name; T.money.bankId = b.id;
    return { b, cd: econ.bankEffectiveCdRate(T, 1) };
  }).sort((x, y) => x.cd - y.cd);
  const low = byFactor[0].b, best = byFactor[byFactor.length - 1].b;
  S.money.bankName = low.name; S.money.bankId = low.id;
  const quotedLoan = econ.personalLoanRate(S);
  const loanRes = econ.takePersonalLoan(S, 100000, 3);
  assert.ok(loanRes.ok, `personal loan at ${low.name} approved: ${loanRes.msg}`);
  const loan = S.money.loans[S.money.loans.length - 1];
  assert.equal(loan.annualRate, quotedLoan, 'booked loan rate is the quoted personalLoanRate');
  assert.equal(loan.monthlyPayment, econ.loanMonthlyPayment(100000, quotedLoan, 3), 'booked monthly payment is the quoted payment');
  S.money.bankName = best.name; S.money.bankId = best.id;
  const quotedCd = econ.bankEffectiveCdRate(S, 1);
  const cdRes = econ.buyBankCertificate(S, 100000, 1);
  assert.ok(cdRes.ok, `certificate at ${best.name} opened: ${cdRes.msg}`);
  const cert = S.money.certificates[S.money.certificates.length - 1];
  assert.equal(cert.annualRate, Math.round(quotedCd * 10000) / 10000, 'booked certificate rate is the quoted bankEffectiveCdRate');
  assert.ok(cert.annualRate < loan.annualRate,
    `borrow-then-switch loses money now: certificate ${cert.annualRate} < loan ${loan.annualRate}`);
}
{
  /* Staff loan booked at the quoted staff rate, under standard. */
  const S = adult('usa', 2025);
  S.money.cash = 1000000;
  S.career.employed = true;
  S.career.job = { track: 'finance', monthlyGross: 8000, employer: 'Probe Bank' };
  const terms = career.staffLoanTerms(S);
  assert.ok(terms.eligible, 'finance job is staff-loan eligible');
  const res = econ.takeStaffLoan(S, 20000, 3, terms.staffRate);
  assert.ok(res.ok, `staff loan approved: ${res.msg}`);
  const loan = S.money.loans[S.money.loans.length - 1];
  assert.equal(loan.annualRate, terms.staffRate, 'booked staff rate is the quoted staff rate');
  assert.ok(loan.annualRate < terms.standardRate, 'staff loan still beats the standard rate');
}

/* 4. Dead-parents copy. Alive wording unchanged; both dead names the
   deceased and, once inherited, the settled estate. */
{
  const S = adult('egy', 2025);
  const alive = renderFamilyLedgerCardHtml(S);
  assert.ok(headOf(alive).includes('parents hold about'), `alive head unchanged: ${headOf(alive)}`);
  assert.ok(strip(alive).includes('Your parents hold (the family cash fund, split between them)'), 'alive row unchanged');
  assert.ok(strip(alive).includes('Asking your mother or your father gets the same answer.'), 'alive asking line unchanged');

  const oneDead = structuredClone(S);
  oneDead.people[oneDead.relations.fatherId].alive = false;
  const oneHtml = renderFamilyLedgerCardHtml(oneDead);
  assert.ok(headOf(oneHtml).includes('parents hold about') && !headOf(oneHtml).includes('deceased'),
    `one parent alive keeps alive wording: ${headOf(oneHtml)}`);

  const dead = structuredClone(S);
  dead.people[dead.relations.fatherId].alive = false;
  dead.people[dead.relations.motherId].alive = false;
  dead.familyFortune.inherited = true;
  dead.familyFortune.trust.fundedLocal = 0;
  dead.familyFortune.trust.payouts = [{ age: 25, amountLocal: 1000, country: 'egy', year: 2015 }];
  const deadHtml = renderFamilyLedgerCardHtml(dead);
  assert.equal(headOf(deadHtml), "Parents' money Rich · both parents deceased · estate settled · trust fund paid out in full",
    'both dead, estate settled, trust paid out: the whole head sentence');
  assert.ok(!strip(deadHtml).includes('parents hold about 0'), 'no "parents hold about 0" for dead parents');
  assert.ok(strip(deadHtml).includes('Your parents held (estate settled; the family cash fund was shared out)'),
    'row names the settled estate in the past tense');
  assert.ok(!strip(deadHtml).includes('Asking your mother or your father'), 'dead parents cannot be asked');

  const unsettled = structuredClone(dead);
  unsettled.familyFortune.inherited = false;
  assert.equal(headOf(renderFamilyLedgerCardHtml(unsettled)),
    "Parents' money Rich · both parents deceased · trust fund paid out in full",
    'both dead before succession: deceased named, estate not yet called settled');
}
{
  /* No-fortune family: same dead-parents wording on the trust card. */
  const S = adult('egy', 2025, 'middle');
  const alive = renderFamilyLedgerCardHtml(S);
  assert.ok(strip(alive).includes('Asking your mother or your father gets the same answer. They are one household with one pot of money.'),
    'middle family alive asking line unchanged');
  S.people[S.relations.fatherId].alive = false;
  S.people[S.relations.motherId].alive = false;
  const deadHtml = renderFamilyLedgerCardHtml(S);
  assert.ok(headOf(deadHtml).includes('both parents deceased'), `middle family dead head: ${headOf(deadHtml)}`);
  assert.ok(strip(deadHtml).includes('Both of your parents are deceased, so there is no one left to ask.'),
    'middle family dead asking line replaced whole');
  assert.ok(!strip(deadHtml).includes('Asking your mother or your father'), 'no asking dead parents');
}

console.log(`weak5-d-arbitrage-copy: all assertions passed (${probed} country-era-bank probes)`);
