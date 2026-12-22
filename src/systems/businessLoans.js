/* v670 - HOW MANY PAYMENTS A BALANCE STILL BUYS AT THIS PAYMENT AND THIS RATE.
   Zero rate: ceil(balance / payment), which is exact. With a rate: the standard amortisation count,
   n = -ln(1 - r*B/P) / ln(1 + r). If the payment cannot even cover the month's interest the debt never amortises, so the
   term is not a number the loan can give; that case returns 0 and the caller keeps the loan open (balance > 0 keeps it in
   the wallet), rather than inventing a finite term that would clear a debt that is actually growing. */
export function remainingTermAfterPaydown(balance, payment, annualRate) {
  const B = Math.max(0, Number(balance) || 0);
  const P = Math.max(0, Number(payment) || 0);
  if (B <= 0) return 0;
  if (P <= 0) return 0;
  const r = (Number(annualRate) || 0) / 12;
  if (r <= 0) return Math.ceil(B / P);
  const x = 1 - (r * B) / P;
  if (x <= 0) return 0;
  return Math.max(1, Math.ceil(-Math.log(x) / Math.log(1 + r)));
}

/* ============================================================================
   World Life 2.0 — Business Loans (v2.11 W2, Overnight Round 3)
   Borrow to start or expand a business, through the EXISTING loan system —
   no parallel system is invented.
   ----------------------------------------------------------------------------
   - Record shape is the game's own loan record (S.money.loans):
     { id, label, balance, monthlyPayment, annualRate, remainingMonths,
       country, missedMonths, purpose: 'business', businessId,
       assetKind: 'business', productId }.
     The monthly payment therefore runs through the existing settlement
     loop (economyEngine.js §14): miss 1 -> late fee + credit hit,
     miss 2 -> warning scene, miss 3 -> collections (balance frozen,
     credit −30). A business loan has no car to repossess, so miss 3
     lands in collections like any other unsecured loan.
   - Rate and term come from the country's real SME product in
     V1_LOAN_PRODUCTS (purpose 'business'): Egypt SME Commercial
     Expansion Loan (table 5%, floored over the deposit rate — weak4) / 2–5y, USA SBA 7(a) 9.5% / 5–10y, Saudi
     Monsha'at SME 4% / 3–7y, Egypt doctor/clinic finance 18% / 2–6y
     (used when the venture is a medical one). Countries with NO
     business product in the table fall back to the personal-loan
     pricing rule (eraDepositRates cd1Yr + 7.5pp — the personal loan is
     cd1Yr + 5.5pp, plus a 2pp business premium), 5-year term.
     Product min/max amounts and reqIncome are era-scaled with
     eraLocalCost, because the table is 2026 local currency.
   - Gates reuse the existing credit rules (takePersonalLoan's gates):
     age 21+, valid residence for banking, no bankruptcy flag, credit
     score at or above the product's reqScore (620 fallback), and the
     existing cap of 2 active loans. The player also needs a business
     already — or be launching one (biz = null + opts.typeId).
   - The loan is linked to the business via biz.loanId (and the loan's
     businessId). If the business closes or fails, THE LOAN REMAINS a
     personal debt: the player still owes it. The card says so plainly.
   - takeBusinessLoan(S, biz, amountLocal, opts): biz may be null for a
     launch loan; pass opts.typeId then, and call linkBusinessLoan(S,
     biz, loanId) once the business exists.
   ========================================================================== */

import { creditScore } from './familyName.js';
import { clamp } from '../core/rng.js';
import { nextId, recordJournal, walletMove } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraDepositRates, eraLocalCost, convertCurrency } from '../data/economy.js';
import { V1_LOAN_PRODUCTS } from '../data/megaFinanceAndMarkets.js';
import { hasValidResidenceForBanking, bestBankCdRate } from './economyEngine.js';
/* v2.12 Worker 3 — the one central disabled-button reason helper. */
import { lockReason } from '../ui/lockReason.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { recordRepaidLoan } from './deedRecords.js';

const MAX_ACTIVE_LOANS = 2; // same cap as takePersonalLoan
const FALLBACK_REQ_SCORE = 620;
const FALLBACK_TERM_YEARS = 5;

/* The country's business-purpose loan product, preferring a medical
   product for medical ventures. Null where the table has none. */
export function findBusinessLoanProduct(countryId, typeId = null) {
  const products = (V1_LOAN_PRODUCTS || {})[countryId] || [];
  const business = products.filter(p => p.purpose === 'business');
  if (business.length === 0) return null;
  const hay = String(typeId || '').toLowerCase();
  if (/(clinic|dental|pharmacy|medical|vet|physio|diagnostic)/.test(hay)) {
    const medical = business.find(p => /clinic|medical|doctor/i.test(p.name || ''));
    if (medical) return medical;
  }
  return business[0];
}

/* Pure terms calculation (for the card UI and probes): rate, term,
   monthly payment. `years` is clamped into the product's term range. */
export function businessLoanTerms(S, amountLocal, opts = {}) {
  const countryId = S.country;
  const product = findBusinessLoanProduct(countryId, opts.typeId || null);
  let annualRate;
  let termYears;
  let source;
  if (product) {
    /* Weak4 balance probes: a subsidised table rate below what
       certificates pay is a borrow-to-print arbitrage (Egypt SME 5%
       against a 24.8% certificate: borrow 1,000,000, buy
       certificates, pocket the spread). Weak5-D: the floor reads the
       BEST certificate rate in the country, not the borrower's
       current bank — switching banks after borrowing is free, so the
       own-bank floor still printed (Egypt 2026 business 9.3% at a
       low bank against a 19.5% certificate one switch away). The
       product keeps its name and term; the rate floors at best
       certificate + 1pp, and the source line says so. */
    const depositFloor = bestBankCdRate(S) + 0.01;
    annualRate = Math.max(Number(product.rate), Number(depositFloor.toFixed(4)));
    const minT = Number(product.minTerm) || 1;
    const maxT = Number(product.maxTerm) || 10;
    termYears = clamp(Number(opts.years) || FALLBACK_TERM_YEARS, minT, maxT);
    source = annualRate > Number(product.rate)
      ? `${product.name} (${(annualRate * 100).toFixed(1)}% APR; the table's subsidised ${(Number(product.rate) * 100).toFixed(1)}% sits below the best certificate rate in the country, so the loan prices over the deposit rate)`
      : `${product.name} (${(annualRate * 100).toFixed(1)}% APR)`;
  } else {
    const rates = eraDepositRates(countryId, S.year);
    /* Same floor on the fallback: cd1Yr + 7.5pp alone can sit under
       the best certificate rate where deposit rates are high. */
    annualRate = Number(Math.max(rates.cd1Yr + 0.075, bestBankCdRate(S) + 0.01).toFixed(4));
    termYears = FALLBACK_TERM_YEARS;
    source = `Bank business loan, no dedicated SME product in ${countryNameInSentence(countryId) || countryId}, priced at deposit rate + 7.5pp (${(annualRate * 100).toFixed(1)}% APR)`;
  }
  const amt = Math.max(0, Math.round(Number(amountLocal) || 0));
  const months = termYears * 12;
  const r = annualRate / 12;
  const monthlyPayment = r > 0
    ? Math.round((amt * r) / (1 - Math.pow(1 + r, -months)))
    : Math.round(amt / months);
  /* No dedicated product still means a bank will lend: the fallback
     carries era-priced amounts, so the card is never a dead end. */
  const minAmount = Math.round(eraLocalCost(product ? product.minAmount : 10000, countryId, S.year));
  const maxAmount = Math.round(eraLocalCost(product ? product.maxAmount : 250000, countryId, S.year));
  const reqScore = product ? Number(product.reqScore) || FALLBACK_REQ_SCORE : FALLBACK_REQ_SCORE;
  const reqIncome = product && product.reqIncome
    ? Math.round(eraLocalCost(product.reqIncome, countryId, S.year))
    : 0;
  return { product, annualRate, termYears, months, monthlyPayment, source, minAmount, maxAmount, reqScore, reqIncome };
}

export function takeBusinessLoan(S, biz, amountLocal, opts = {}) {
  const typeId = biz?.typeId || opts.typeId || null;
  if (!biz && !typeId) {
    return { ok: false, msg: 'A business loan needs a business. Or a venture type to launch.' };
  }
  if (S.player.age < 21) return { ok: false, msg: 'Must be at least 21 for bank credit.' };
  if (!hasValidResidenceForBanking(S)) return { ok: false, msg: 'New bank credit requires a valid residence status. Regularise your visa first.' };
  if (S.year <= S.money.bankruptUntilYear) {
    return { ok: false, msg: `Not being able to pay debts flag blocks new credit until ${S.money.bankruptUntilYear}.` };
  }
  if ((S.money.loans || []).length >= MAX_ACTIVE_LOANS) {
    return { ok: false, msg: 'Maximum active loans reached (2), clear one first.' };
  }
  const amt = Math.round(Number(amountLocal) || 0);
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false, msg: 'Invalid loan amount.' };
  const terms = businessLoanTerms(S, amt, { typeId, years: opts.years });
  if (creditScore(S) < terms.reqScore) {
    return { ok: false, msg: `Credit score (${creditScore(S)}) is below the ${terms.reqScore} this business loan requires.` };
  }
  if (terms.minAmount > 0 && amt < terms.minAmount) {
    return { ok: false, msg: `This loan starts at ${formatMoney(terms.minAmount, S.country)}.` };
  }
  if (terms.maxAmount > 0 && amt > terms.maxAmount) {
    return { ok: false, msg: `This loan caps at ${formatMoney(terms.maxAmount, S.country)}.` };
  }
  /* No income gate: the table's reqIncome is not consistently annual vs
     monthly across countries (Egypt personal 8,000 reads monthly, USA SBA
     75,000 reads annual), and the existing loan gate (takePersonalLoan)
     checks credit score only. The score + the 2-loan cap are the gates. */
  if (biz && getBusinessLoan(S, biz)) return { ok: false, msg: `${biz.name} already carries a business loan. Clear it before borrowing again; a second loan would leave the first one orphaned.` };
  const bizName = biz?.name || (typeId ? `your planned ${typeId.replace(/_/g, ' ')}` : 'your business');
  const loan = {
    id: nextId(S, 'loan'),
    label: `Business Loan, ${bizName} (${terms.termYears}y)`,
    balance: amt,
    monthlyPayment: terms.monthlyPayment,
    annualRate: terms.annualRate,
    remainingMonths: terms.months,
    country: S.country,
    missedMonths: 0,
    purpose: 'business',
    businessId: biz ? biz.id : null,
    assetKind: 'business',
    productId: terms.product ? terms.product.id : null
  };
  S.money.loans.push(loan);
  if (biz) {
    biz.loanId = loan.id;
    loan.businessId = biz.id;
  }
  /* Borrowed for a running business, the money lands in that business's
     own reserve, not personal cash the month then cannot find. A launch
     loan with no business yet pays out to cash and is linked at launch. */
  let reserveNote = '';
  if (biz && (biz.tech || biz.enterprise)) {
    const pot = biz.tech || biz.enterprise;
    const book = biz.figuresCurrency || biz.country || S.country;
    const inBook = Math.round(convertCurrency(amt, S.country, book, S.year));
    const arrearsPaid = Math.min(Math.max(0, Math.round(Number(pot.arrears) || 0)), inBook);
    if (arrearsPaid > 0) pot.arrears -= arrearsPaid;
    pot.reserve = Math.max(0, Math.round(Number(pot.reserve) || 0)) + (inBook - arrearsPaid);
    reserveNote = ` The money went into ${bizName}'s reserve${arrearsPaid > 0 ? `, clearing ${formatMoney(Math.round(convertCurrency(arrearsPaid, book, S.country, S.year)), S.country)} of unpaid company bills first` : ''}, not your personal cash.`;
  } else if (biz) {
    const book = biz.figuresCurrency || biz.country || S.country;
    biz.retainedCash = Math.max(0, Math.round(Number(biz.retainedCash) || 0)) + Math.round(convertCurrency(amt, S.country, book, S.year));
    reserveNote = ` The money went into ${bizName}'s own cash, not your personal cash.`;
  } else {
    walletMove(S, amt, `Business loan money paid out, ${bizName}`, 'bank');
  }
  recordJournal(S, `Took a ${formatMoney(amt, S.country)} business loan for ${bizName} at ${(terms.annualRate * 100).toFixed(1)}% (${formatMoney(terms.monthlyPayment, S.country)}/mo for ${terms.termYears} year${terms.termYears === 1 ? '' : 's'}).${reserveNote} The payments run through your normal debts. Miss one and the usual fee, warning, then collections follow. If the business closes, the loan stays yours.`, 'money');
  return { ok: true, msg: `Business loan approved: ${formatMoney(amt, S.country)} at ${(terms.annualRate * 100).toFixed(1)}%.`, loan, terms };
}

/* Link an already-taken launch loan to the business once it exists. */
export function linkBusinessLoan(S, biz, loanId) {
  if (!biz || !loanId) return { ok: false, msg: 'Need a business and a loan to link.' };
  const loan = (S.money.loans || []).find(l => l.id === loanId);
  if (!loan) return { ok: false, msg: 'That loan no longer exists.' };
  loan.businessId = biz.id;
  biz.loanId = loan.id;
  return { ok: true, msg: `Linked ${loan.label} to ${biz.name}.`, loan };
}

/* The loan attached to a business, if any (null when paid off / none). */
export function getBusinessLoan(S, biz) {
  if (!biz || !biz.loanId) return null;
  return (S.money.loans || []).find(l => l.id === biz.loanId) || null;
}

/* Extra principal payment from personal cash. The normal monthly payment
   still runs through the settlement; this only shortens the loan. */
export function payExtraOnBusinessLoan(S, biz, amountLocal) {
  const loan = getBusinessLoan(S, biz);
  if (!loan) return { ok: false, msg: 'This business has no loan to pay down.' };
  if (loan.inCollections) return { ok: false, msg: 'This loan is in collections. Pay it through the normal monthly payments.' };
  const amt = Math.min(Math.round(Number(amountLocal) || 0), loan.balance);
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false, msg: 'Invalid amount.' };
  if ((Number(S.money.cash) || 0) < amt) {
    return { ok: false, msg: `Need ${formatMoney(amt, S.country)} in cash for that extra payment.` };
  }
  walletMove(S, -amt, `Extra payment on ${loan.label}`, 'bank');
  loan.balance = Math.max(0, Math.round(loan.balance - amt));
  /* v670 - THE TERM AFTER A PAYDOWN IS WHAT THE PAYMENT STILL BUYS, NOT A DIVISION. Dividing the balance by the payment
     ignores that the payment carries interest, so it always understates an amortised loan: 12,000 over 290 is 42 months on
     paper against a real 60-month term that has only lost the two payments the lump sum actually bought. A flat-markup or
     collections loan accrues no interest, so there the division is right and the helper returns it unchanged. */
  loan.remainingMonths = remainingTermAfterPaydown(loan.balance, loan.monthlyPayment, (loan.flatMarkup || loan.inCollections) ? 0 : loan.annualRate);
  if (loan.balance <= 0) {
    loan.balance = 0;
    recordRepaidLoan(S, loan);
    S.money.loans = (S.money.loans || []).filter(l => l.id !== loan.id);
    biz.loanId = null;
    adjustCreditScore(S, 18);
    recordJournal(S, `Cleared the business loan for ${biz.name} in full with an extra payment.`, 'money');
    return { ok: true, msg: `Business loan for ${biz.name} cleared in full.`, cleared: true };
  }
  recordJournal(S, `Paid an extra ${formatMoney(amt, S.country)} off the ${biz.name} business loan, ${formatMoney(loan.balance, S.country)} left.`, 'money');
  return { ok: true, msg: `Paid ${formatMoney(amt, S.country)} extra. ${formatMoney(loan.balance, S.country)} left on the loan.`, loan };
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* The buttons carry a choice, never an amount: the figure is re-quoted
   from today's terms at the press, so a stale button cannot borrow or
   pay yesterday's number. */
export function businessLoanChoiceAmount(S, biz, choice) {
  const terms = businessLoanTerms(S, 0, { typeId: biz?.typeId || null });
  if (!(terms.maxAmount > 0)) return 0;
  const sample = [terms.minAmount, Math.round((terms.minAmount + terms.maxAmount) / 2), terms.maxAmount];
  return sample[Number(choice)] || 0;
}
export function businessLoanExtraChoiceAmount(S, biz, choice) {
  const loan = getBusinessLoan(S, biz);
  if (!loan) return 0;
  const extraOne = Math.min(loan.balance, Math.round(loan.monthlyPayment));
  return choice === 'ten' ? Math.min(loan.balance, Math.max(extraOne, Math.round(loan.balance * 0.1))) : extraOne;
}

export function renderBusinessLoanSection(S, biz) {
  const countryId = S.country;
  const loan = biz ? getBusinessLoan(S, biz) : null;
  if (loan) {
    const extraOne = Math.min(loan.balance,Math.round(loan.monthlyPayment));
    const extraTen = Math.min(loan.balance,Math.max(extraOne, Math.round(loan.balance * 0.1)));
    return `
  <div class="biz-loan-section" style="margin-top:10px;">
    <h4>Business loan</h4>
    <div>${escHtml(loan.label)}</div>
    <div class="muted">Balance ${formatMoney(loan.balance, countryId)} · ${formatMoney(loan.monthlyPayment, countryId)}/month · ${(loan.annualRate * 100).toFixed(1)}% APR · ${loan.remainingMonths} months left${loan.missedMonths > 0 ? ` · <strong style="color:#b3261e;">${loan.missedMonths} missed payment${loan.missedMonths === 1 ? '' : 's'}</strong>` : ''}</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
      <button class="btn btn-sm" data-action="biz-loan-extra" data-biz="${escHtml(biz.id)}" data-choice="one">Pay extra ${formatMoney(extraOne, countryId)}</button>
      <button class="btn btn-sm" data-action="biz-loan-extra" data-biz="${escHtml(biz.id)}" data-choice="ten">Pay extra ${formatMoney(extraTen, countryId)}</button>
    </div>
    <div class="muted" style="font-size:12px;margin-top:4px;">If ${escHtml(biz.name)} closes or fails, this loan stays. You still owe it, as a personal debt.</div>
  </div>`;
  }
  /* No loan (yet): show the product on offer and the take-loan buttons. */
  const terms = businessLoanTerms(S, 0, { typeId: biz?.typeId || null });
  const sample = terms.maxAmount > 0
    ? [terms.minAmount, Math.round((terms.minAmount + terms.maxAmount) / 2), terms.maxAmount]
    : [];
  const canBorrow = creditScore(S) >= terms.reqScore && (S.money.loans || []).length < MAX_ACTIVE_LOANS;
  const buttons = sample.map(amt => {
    const t = businessLoanTerms(S, amt, { typeId: biz?.typeId || null });
    return `<button class="btn btn-sm" data-action="biz-loan-take" data-biz="${biz ? escHtml(biz.id) : ''}" data-type="${biz ? escHtml(biz.typeId) : ''}" data-choice="${sample.indexOf(amt)}" ${canBorrow ? '' : 'disabled'}>Borrow ${formatMoney(amt, countryId)} (${formatMoney(t.monthlyPayment, countryId)}/mo)</button>`;
  }).join(' ');
  /* v2.18 W3 — the lock reason next to the disabled buttons (above) is
     the one statement of why borrowing is blocked; the second copy of
     the same sentence that used to sit here is deleted. */
  return `
  <div class="biz-loan-section" style="margin-top:10px;">
    <h4>Business loan</h4>
    <div class="muted">${escHtml(terms.source)}${terms.maxAmount > 0 ? ` · ${formatMoney(terms.minAmount, countryId)}–${formatMoney(terms.maxAmount, countryId)} · up to ${terms.termYears} years` : ''}</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${buttons || '<span class="muted">No loan amounts available.</span>'}${!canBorrow ? lockReason(creditScore(S) < terms.reqScore ? `Credit score ${S.money.creditScore}${creditScore(S) > S.money.creditScore ? ` (${creditScore(S)} to lenders with your family name)` : ''} is below the ${terms.reqScore} this loan requires` : 'You already have the maximum 2 active loans', creditScore(S) < terms.reqScore ? 'Raise your credit score first' : 'Pay a loan off first') : ''}</div>
    <div class="muted" style="font-size:12px;margin-top:4px;">Payments run through your normal debts: miss one and there is a fee, miss two and you get a warning, miss three and it goes to collections. If the business closes, the loan stays. You still owe it.</div>
  </div>`;
}

/* v567 - A DEBT'S LABEL AND ITS COUNT MUST MATCH THE DEBT. An older build wrote exit-shortfall loans as
   "Business exit shortfall: <name>" with no year and left remainingMonths at 24 for ever, so a debt with 18 payments
   left said 24 and a closed shop's debt carried the name of a live one. This repairs the wording and the count from the
   balance and the payment; it never touches either of them, the terms or the amount. */
export function repairExitDebtLabels(S) {
  const loans = S && S.money && Array.isArray(S.money.loans) ? S.money.loans : [];
  for (const loan of loans) {
    /* v670 - THE REPAIR IS FOR THE LOANS IT WAS WRITTEN FOR, AND ONLY THOSE. The term rewrite used to run on every loan in
       the wallet before this guard, so a 60-month student loan was recalculated as ceil(balance / payment) on the first
       settle: 15,000 over 290 is 52, and the loan lost eight months of its own term in one month. A straight-line division
       is not an amortisation: the payment carries interest, so dividing the balance by it always understates the term of an
       amortised loan, and with the final-payment rule keyed on remainingMonths === 1 it would also clear the loan early.
       The wording and count this repairs belong to business exit shortfalls; everything else keeps the term its own terms
       set. */
    if (loan.purpose !== 'business_exit') continue;
    const pay = Math.max(1, Number(loan.monthlyPayment) || 1);
    const bal = Math.max(0, Number(loan.balance) || 0);
    loan.remainingMonths = bal > 0 ? Math.max(1, Math.ceil(bal / pay)) : 0;
    const name = String(loan.label || '').replace(/^Business exit shortfall:\s*/, '').replace(/\s*\(closed[^)]*\)\s*$/, '').trim();
    if (!name) continue;
    /* v622 - A LOAN CLOSES ON A REPAYMENT THAT TAKES IT TO ZERO, AND ON NOTHING ELSE. The repair used to look for any
       journal line naming the venture and take its year as the closure, and the line that creates the debt ("unpaid bills
       remains in collections") names the venture too. So a debt with 359,811 still owed and 18 payments left was marked
       closed in November 1996, back-dated eight months, and its label started claiming the shop had closed: the "Cleared
       collections debt in full: ... (closed 1996)" line on his statement, on a debt he was still paying.
       Two rules now. A balance means the debt is live, and a live debt carries no closure date at all. And when a debt
       really is closed, the record that created it is never taken as the record that settled it. */
    if (bal > 0) {
      delete loan.closedYear;
      delete loan.closedMonth;
      loan.label = `Business exit shortfall: ${name}`;
      continue;
    }
    if (/closed \d{4}/.test(String(loan.label || ''))) continue;
    /* the closure is the line that says it closed, never the line that opened the debt */
    const hit = (Array.isArray(S.journal) ? S.journal : []).find((x) => {
      const t2 = typeof x === 'string' ? x : String((x && x.text) || '');
      return t2.includes(`${name} closed`);
    });
    const year = Number(loan.closedYear) || Number(hit && hit.year) || null;
    if (year) { loan.closedYear = year; loan.closedMonth = Number(loan.closedMonth) || Number(hit && hit.month) || null; }
    loan.label = year ? `Business exit shortfall: ${name} (closed ${year})` : `Business exit shortfall: ${name} (closed, year not recorded)`;
  }
  return loans;
}
