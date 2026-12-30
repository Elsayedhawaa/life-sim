/* ============================================================================
   Weak30-A — FAMILY MONEY: loans both ways, co-signing, standing support.

   Before this slice the theme was thin: co-sign 0 files, a family loan only
   as a one-off event outcome (familyLoans.js reads cash that left the wallet
   in a resolved scene), a guarantor only as a friend event with no record,
   and standing support only as one unnamed monthly amount to "parents"
   (remittanceMonthlyLocal, still running beside this). None of it was a
   connected system: no term, no repayment, no default, no named person.

   ONE OWNER, THREE RECORDS, all on S.money.familyMoney (old saves default
   empty in ensureFamilyMoney and in schema's ensureExtendedState):
     loans[]      { id, personId, direction: 'owed_to_player'|'owed_by_player',
                    kind: 'family'|'recovery', principal, balance, monthlyPay,
                    annualRate, termMonths, monthsPaid, missed, totalMissed,
                    country (the money the balance is counted in: the player's
                    country at signing), status: 'open'|'estate'|'closed',
                    outcome, startAbs, closedAbs }
     guarantees[] { id, personId, kind: 'loan'|'rent', balance, monthlyDue,
                    annualRate, termMonths, monthsPaid, missed, country
                    (the kin member's country: their bank/landlord money),
                    status: 'open'|'closed', outcome, startAbs, closedAbs }
     support[]    { id, personId, monthlyLocal (what leaves the player),
                    status: 'active'|'paused'|'stopped', monthsPaid, missed,
                    needLevel, startAbs, lastGratitudeAbs }
     lastClosedAbsByPerson / lastBadAbsByPerson / refusedGuaranteeAbsByPerson
                    cooldown and refusal memory, by person id.

   DESIGN CALLS (modelled numbers, labelled modelled in player text):
   1. KIN ONLY: a parent, a sibling, or an adult child. A spouse shares the
      household money already; friends keep their event scenes.
   2. CAPS BY RELATIONSHIP AND MEANS. Borrowing: at most half the kin
      member's savings and 2/4/6 months of their income by how close you are
      (affection+trust average under 45: they will not lend). Lending: at
      most 6 months of their income, and the monthly repayment must fit in
      40% of their income. Your own repayment must fit in 35% of your income.
   3. INTEREST IS A CHOICE, ONE RATE BOTH WAYS: interest-free, or a modelled
      6% a year informal rate, whichever direction the money flows. The same
      rate both ways, one open loan per person, no lending while you owe
      family money, and a modelled 6-month cooldown after a loan closes:
      borrow-cheap/lend-dear cannot print money, and the loop test proves
      the bound.
   4. QUOTE = CHARGE. The monthly payment is amortised once at signing; the
      quote simulates the whole schedule, so the total named before signing
      is the total the monthly settlement takes if every month is paid. The
      final month takes the exact balance left, never a rounded-up extra.
   5. MISSED MONTHS ARE REAL. Kin who cannot pay pay what their savings and
      40% of their income hold; the shortfall is a missed month: affection
      and trust fall, family pressure is journalled at the second miss, and
      three misses mean no new family loan with that person for a modelled
      12 months after this one closes. Your own missed month costs the same
      regard and the same refusal. Interest, where agreed, keeps running.
   6. FORGIVENESS IS A CHOICE BOTH WAYS. You may forgive what kin owe you
      (the amount is named, regard rises). You may ask kin to forgive what
      you owe after missed months; close kin (affection 75+, trust 60+)
      forgive once per loan, anyone else refuses and remembers being asked.
   7. DEATH SETTLES AGAINST THE ESTATE. Kin who owed you: their savings pay
      what they hold, the shortfall is written off in plain words, nothing
      is invented. Kin you owed: the debt is owed to their estate and the
      monthly payment keeps leaving until it is done. Support stops at
      death. A guarantee on a dead kin member is called against their
      savings first; you pay only the exact shortfall left.
   8. CO-SIGNING IS A REAL LIABILITY. You guarantee a kin member's bank loan
      (6 months of their income over 24 months at a modelled 10% a year) or
      their rent (a modelled 6 months of rent at 30% of their income, over
      12 months). They pay each month from savings and 40% of income; two
      missed months and the bank/landlord calls you: you pay the exact
      balance left that month, your credit score falls a modelled 40
      points, and the amount becomes a recovery claim they repay you
      interest-free over 24 months. Total guaranteed exposure is capped at
      a modelled 12 months of your income; no income, no signature. The
      warning sentence is printed before signing, and refusing is a real
      button with a real relationship cost and a 12-month memory.
   9. STANDING SUPPORT IS NAMED AND PRICED. A monthly amount to one named
      kin member. Same country: no fee. Abroad: it rides the cheapest
      licensed remittance channel of the era (the REMITTANCE_CHANNELS table
      completeLifeSystems already prices; hawala is never used for standing
      support), the fee percent and the amount they receive are named, and
      the charge is exactly the amount set. Affordability guard: all active
      support together at most a modelled 40% of your income, unless your
      cash could pay a year of it. Need is read from the person (retired,
      ill, income under the household basket) and a rise in need is
      journalled once. Twelve paid months earn gratitude; twelve months of
      support make them dependent, so pausing or stopping then costs more
      regard. Three missed months pause it. It stops at their death.
   10. ERA AND COUNTRY. Family loans, guarantees and support exist in every
      era and all 18 countries, in each place's own money. Only the
      remittance channel is era-gated, by its own availableFrom year, with a
      modelled bank-wire fee before the first licensed channel exists.
   ============================================================================ */

import { recordJournal, walletMove, moneyEvent, nextId } from '../core/schema.js';
import { esc } from '../core/htmlEscape.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { convertCurrency, eraLocalCost } from '../data/economy.js';
import { REMITTANCE_CHANNELS } from '../data/megaFinanceAndMarkets.js';
import { rememberDeed } from './soulEngine.js';
import { adjustCreditScore } from './creditScoreScale.js';
import { totalMonthlyIncomeLocal } from './personIncome.js';

export const FAMILY_INFORMAL_RATE = 0.06;      /* modelled, both directions */
export const FAMILY_LOAN_COOLDOWN_MONTHS = 6;  /* modelled */
export const FAMILY_BAD_MEMORY_MONTHS = 12;    /* modelled: refusal after 3 misses */
export const GUARANTEE_BANK_RATE = 0.10;       /* modelled kin bank-loan rate */
export const GUARANTEE_DEFAULT_SCORE_HIT = 40; /* modelled */
export const SUPPORT_INCOME_SHARE = 0.40;      /* modelled affordability guard */

const absMonth = S => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const num = v => Number(v) || 0;
const monthWord = n => `${n} month${n === 1 ? '' : 's'}`;

export function ensureFamilyMoney(S) {
  if (!S.money || typeof S.money !== 'object') S.money = {};
  const fm = S.money.familyMoney;
  if (!fm || typeof fm !== 'object' || Array.isArray(fm))
    S.money.familyMoney = { loans: [], guarantees: [], support: [], lastClosedAbsByPerson: {}, lastBadAbsByPerson: {}, refusedGuaranteeAbsByPerson: {}, lastTickAbs: null };
  const out = S.money.familyMoney;
  for (const k of ['loans', 'guarantees', 'support']) if (!Array.isArray(out[k])) out[k] = [];
  for (const k of ['lastClosedAbsByPerson', 'lastBadAbsByPerson', 'refusedGuaranteeAbsByPerson'])
    if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
  return out;
}

/* The kin this system serves: parents, siblings, adult children, alive. */
export function familyMoneyKin(S) {
  const ids = [S?.relations?.fatherId, S?.relations?.motherId,
    ...(S?.relations?.siblingIds || []), ...(S?.relations?.childIds || [])];
  return [...new Set(ids)].map(id => S?.people?.[id])
    .filter(p => p && p.alive && (p.age == null || p.age >= 18));
}
export function kinRoleWord(S, p) {
  if (!p) return 'family member';
  if (p.id === S?.relations?.fatherId) return 'father';
  if (p.id === S?.relations?.motherId) return 'mother';
  if ((S?.relations?.siblingIds || []).includes(p.id)) return p.gender === 'f' ? 'sister' : 'brother';
  if ((S?.relations?.childIds || []).includes(p.id)) return p.gender === 'f' ? 'daughter' : 'son';
  return p.role || 'family member';
}
function kinOf(S, personId) {
  return familyMoneyKin(S).find(p => p.id === personId) || null;
}
const kinCountry = (S, p) => p.residenceCountry || p.nationality || S.homeCountry || S.country;
const kinIncomeNative = p => Math.max(0, Math.round(totalMonthlyIncomeLocal(p)));
const kinSavingsNative = p => Math.max(0, Math.round(num(p.career?.savingsLocal)));
/* The player's monthly income, the same read creditIncomeLocal makes in
   economyEngine (job gross or salary, plus pension); duplicated in two
   lines because economyEngine imports this file for the monthly tick. */
export function playerIncomeLocal(S) {
  return Math.max(0, Math.round(num(S.career?.job?.monthlyGross ?? S.career?.job?.salaryLocal)
    + num(S.career?.monthlyPension)));
}
const closeness = p => ((num(p.rel?.affection) + num(p.rel?.trust)) / 2);

/* Amortised monthly payment, rounded up so the term holds; the final month
   takes the exact balance left. */
export function familyMonthlyPay(principal, annualRate, termMonths) {
  const P = Math.max(0, Math.round(principal)), n = Math.max(1, Math.round(termMonths));
  if (P <= 0) return 0;
  const r = Math.max(0, num(annualRate)) / 12;
  if (r === 0) return Math.ceil(P / n);
  return Math.ceil(P * r / (1 - Math.pow(1 + r, -n)));
}
/* The whole schedule, simulated once: what the quote names is what the
   settlement takes, month by month, if every month is paid in full. */
export function familySchedule(principal, annualRate, termMonths) {
  let balance = Math.max(0, Math.round(principal));
  const monthlyPay = familyMonthlyPay(balance, annualRate, termMonths);
  let total = 0, months = 0;
  while (balance > 0 && months < 600) {
    const interest = Math.round(balance * Math.max(0, num(annualRate)) / 12);
    const due = Math.min(monthlyPay, balance + interest);
    total += due; balance = balance + interest - due; months += 1;
  }
  return { monthlyPay, total, months, interestTotal: total - Math.round(principal) };
}

const openLoanWith = (fm, personId) =>
  fm.loans.find(l => l && l.personId === personId && (l.status === 'open' || l.status === 'estate')) || null;
const openGuaranteeWith = (fm, personId) =>
  fm.guarantees.find(g => g && g.personId === personId && g.status === 'open') || null;
const supportFor = (fm, personId) =>
  fm.support.find(s => s && s.personId === personId && (s.status === 'active' || s.status === 'paused')) || null;

function loanGate(S, p) {
  const fm = ensureFamilyMoney(S);
  if ((S.player?.age ?? 0) < 18) return 'Family loans are for adults. Nothing was signed.';
  if (openLoanWith(fm, p.id)) return `A family loan with ${p.firstName} is already open. Settle that one first.`;
  const now = absMonth(S);
  const bad = fm.lastBadAbsByPerson[p.id];
  if (bad != null && now - bad < FAMILY_BAD_MEMORY_MONTHS)
    return `After the missed months last time, no new family loan with ${p.firstName} for ${monthWord(FAMILY_BAD_MEMORY_MONTHS - (now - bad))} more (modelled).`;
  const closed = fm.lastClosedAbsByPerson[p.id];
  if (closed != null && now - closed < FAMILY_LOAN_COOLDOWN_MONTHS)
    return `The last family loan with ${p.firstName} closed recently. The next opens in ${monthWord(FAMILY_LOAN_COOLDOWN_MONTHS - (now - closed))} (modelled cooldown).`;
  return '';
}

/* ---- 1. Family loans, both ways ---- */

export function familyLoanQuote(S, personId, direction, amountLocal, opts = {}) {
  const p = kinOf(S, personId);
  if (!p) return { ok: false, words: 'No living parent, sibling or adult child by that name.' };
  const gate = loanGate(S, p);
  if (gate) return { ok: false, words: gate };
  const fm = ensureFamilyMoney(S);
  const termMonths = [6, 12, 24].includes(opts.termMonths) ? opts.termMonths : 12;
  const annualRate = opts.withInterest ? FAMILY_INFORMAL_RATE : 0;
  const amount = Math.round(num(amountLocal));
  const role = kinRoleWord(S, p);
  const kc = kinCountry(S, p);
  const kinIncomePlayer = Math.round(convertCurrency(kinIncomeNative(p), kc, S.country, S.year));
  const kinSavingsPlayer = Math.round(convertCurrency(kinSavingsNative(p), kc, S.country, S.year));
  const income = playerIncomeLocal(S);
  let cap, capWords;
  if (direction === 'borrow') {
    const close = closeness(p);
    if (close < 45) return { ok: false, words: `${p.firstName} will not lend to you: affection and trust are too low (modelled). Mend the relationship first.` };
    const incomeMonths = close >= 75 ? 6 : close >= 60 ? 4 : 2;
    cap = Math.min(Math.floor(kinSavingsPlayer / 2), kinIncomePlayer * incomeMonths);
    capWords = `at most half of what ${p.firstName} holds and ${monthWord(incomeMonths)} of their income at your closeness (modelled)`;
    if (cap <= 0) return { ok: false, words: `${p.firstName} has nothing spare to lend: no savings or income to lend from.` };
  } else if (direction === 'lend') {
    if (fm.loans.some(l => l.direction === 'owed_by_player' && l.status !== 'closed'))
      return { ok: false, words: 'You still owe family money. Settle that before lending family money on: borrowed money is not lent on.' };
    const cash = Math.max(0, Math.round(num(S.money.cash)));
    cap = kinIncomePlayer > 0
      ? Math.min(cash, kinIncomePlayer * 6)
      : Math.min(cash, income);
    capWords = kinIncomePlayer > 0
      ? `at most 6 months of ${p.firstName}'s income, and never more than your cash (modelled)`
      : `${p.firstName} has no income, so at most 1 month of your income, and repayment depends on work coming back (modelled)`;
    if (cap <= 0) return { ok: false, words: cash <= 0 ? 'You hold no cash to lend.' : 'There is nothing sensible to lend here yet.' };
  } else return { ok: false, words: 'Choose lend or borrow.' };
  if (!(amount > 0)) return { ok: false, cap, words: `Choose an amount up to ${formatMoney(cap, S.country)}: ${capWords}.` };
  if (amount > cap) return { ok: false, cap, words: `That is over the limit of ${formatMoney(cap, S.country)}: ${capWords}.` };
  if (direction === 'borrow' && income > 0) {
    const owed = fm.loans.filter(l => l.direction === 'owed_by_player' && l.status !== 'closed')
      .reduce((n, l) => n + Math.round(convertCurrency(num(l.balance), l.country || S.country, S.country, S.year)), 0);
    if (owed + amount > income * 12)
      return { ok: false, cap, words: `That would take what you owe family past 12 months of your income (modelled limit). Pay family down first.` };
  }
  const sched = familySchedule(amount, annualRate, termMonths);
  if (direction === 'borrow' && income > 0 && sched.monthlyPay > Math.floor(income * 0.35))
    return { ok: false, cap, words: `Repaying ${formatMoney(sched.monthlyPay, S.country)} a month is over 35% of your income of ${formatMoney(income, S.country)} (modelled). Borrow less or take a longer term.` };
  if (direction === 'lend' && kinIncomePlayer > 0 && sched.monthlyPay > Math.floor(kinIncomePlayer * 0.40))
    return { ok: false, cap, words: `${p.firstName} could not repay ${formatMoney(sched.monthlyPay, S.country)} a month: over 40% of their income (modelled). Lend less or take a longer term.` };
  const rateWords = annualRate > 0
    ? `at ${Math.round(annualRate * 100)}% a year informal interest (modelled, the same rate either way), so ${formatMoney(sched.total, S.country)} is repaid in all`
    : `interest-free, so exactly ${formatMoney(amount, S.country)} is repaid in all`;
  const who = direction === 'borrow'
    ? `Borrow ${formatMoney(amount, S.country)} from your ${role} ${p.firstName}`
    : `Lend ${formatMoney(amount, S.country)} to your ${role} ${p.firstName}`;
  return {
    ok: true, personId: p.id, direction, amount, cap, termMonths, annualRate,
    monthlyPay: sched.monthlyPay, totalRepaid: sched.total,
    words: `${who}, repaid ${formatMoney(sched.monthlyPay, S.country)} a month for ${monthWord(termMonths)}, ${rateWords}. A missed month hurts the relationship, and 3 missed months mean no new family loan with ${p.firstName} for ${monthWord(FAMILY_BAD_MEMORY_MONTHS)} after this one closes (modelled).`,
  };
}

export function takeFamilyLoan(S, personId, direction, amountLocal, opts = {}) {
  const q = familyLoanQuote(S, personId, direction, amountLocal, opts);
  if (!q.ok) return { ok: false, msg: q.words };
  const p = kinOf(S, personId);
  const fm = ensureFamilyMoney(S);
  const kc = kinCountry(S, p);
  const role = kinRoleWord(S, p);
  const loan = {
    id: nextId(S, 'famloan'), personId: p.id,
    direction: direction === 'borrow' ? 'owed_by_player' : 'owed_to_player',
    kind: 'family', principal: q.amount, balance: q.amount,
    monthlyPay: q.monthlyPay, annualRate: q.annualRate, termMonths: q.termMonths,
    monthsPaid: 0, missed: 0, totalMissed: 0, country: S.country,
    status: 'open', outcome: null, startAbs: absMonth(S), closedAbs: null,
    forgivenAsked: false,
  };
  p.career ??= {};
  if (direction === 'borrow') {
    p.career.savingsLocal = Math.max(0, kinSavingsNative(p)
      - Math.round(convertCurrency(q.amount, S.country, kc, S.year)));
    fm.loans.push(loan);
    moneyEvent(S, q.amount, {
      label: `Family loan from ${p.firstName}`, category: 'family', journalCategory: 'family',
      line: m => `Your ${role} ${p.firstName} lent you ${m}, repaid ${formatMoney(q.monthlyPay, S.country)} a month for ${monthWord(q.termMonths)}${q.annualRate > 0 ? ` at ${Math.round(q.annualRate * 100)}% a year` : ', interest-free'}.`,
    });
    rememberDeed(S, p, 'helped_money', `Lent you ${formatMoney(q.amount, S.country)} as a family loan.`, { affection: 4, trust: 4 });
  } else {
    walletMove(S, -q.amount, `Family loan to ${p.firstName}`, 'family');
    p.career.savingsLocal = kinSavingsNative(p)
      + Math.round(convertCurrency(q.amount, S.country, kc, S.year));
    fm.loans.push(loan);
    recordJournal(S, `You lent your ${role} ${p.firstName} ${formatMoney(q.amount, S.country)}, repaid ${formatMoney(q.monthlyPay, S.country)} a month for ${monthWord(q.termMonths)}${q.annualRate > 0 ? ` at ${Math.round(q.annualRate * 100)}% a year` : ', interest-free'}.`, 'family');
    rememberDeed(S, p, 'helped_money', `You lent them ${formatMoney(q.amount, S.country)} as a family loan.`, { affection: 6, trust: 4, resentment: -4 });
  }
  return { ok: true, loan, msg: q.words };
}

function closeLoan(S, loan, outcome) {
  const fm = ensureFamilyMoney(S);
  loan.status = 'closed'; loan.outcome = outcome; loan.balance = 0;
  loan.closedAbs = absMonth(S);
  fm.lastClosedAbsByPerson[loan.personId] = loan.closedAbs;
  if ((loan.totalMissed || 0) >= 3) fm.lastBadAbsByPerson[loan.personId] = loan.closedAbs;
}

export function forgiveFamilyLoan(S, loanId) {
  const fm = ensureFamilyMoney(S);
  const loan = fm.loans.find(l => l.id === loanId && l.status === 'open');
  if (!loan || loan.direction !== 'owed_to_player')
    return { ok: false, msg: 'No open family loan owed to you by that name.' };
  const p = S.people?.[loan.personId];
  const amount = Math.round(convertCurrency(num(loan.balance), loan.country || S.country, S.country, S.year));
  const name = p?.firstName || 'your family member';
  closeLoan(S, loan, 'forgiven by you');
  if (p?.alive) rememberDeed(S, p, 'gift', `You forgave the ${formatMoney(amount, S.country)} they still owed you.`, { affection: 10, trust: 8, resentment: -10 });
  recordJournal(S, `You forgave ${name} the ${formatMoney(amount, S.country)} still owed on the family loan. It is a gift now, not a debt.`, 'family');
  return { ok: true, msg: `Forgiven: ${formatMoney(amount, S.country)} owed by ${name} is a gift now.` };
}

export function askFamilyForgiveness(S, loanId) {
  const fm = ensureFamilyMoney(S);
  const loan = fm.loans.find(l => l.id === loanId && l.status === 'open');
  if (!loan || loan.direction !== 'owed_by_player')
    return { ok: false, msg: 'No open family loan you owe by that name.' };
  const p = S.people?.[loan.personId];
  if (!p?.alive) return { ok: false, msg: 'There is nobody living to ask.' };
  if (loan.forgivenAsked) return { ok: false, msg: `You already asked ${p.firstName} once on this loan.` };
  if (!(loan.totalMissed > 0)) return { ok: false, msg: 'You are paying on time. There is nothing to ask forgiveness for yet.' };
  loan.forgivenAsked = true;
  const amount = Math.round(convertCurrency(num(loan.balance), loan.country || S.country, S.country, S.year));
  if (num(p.rel?.affection) >= 75 && num(p.rel?.trust) >= 60) {
    closeLoan(S, loan, 'forgiven by them');
    rememberDeed(S, p, 'helped_money', `Forgave the ${formatMoney(amount, S.country)} you still owed them.`, { affection: 4, trust: 2 });
    recordJournal(S, `Your ${kinRoleWord(S, p)} ${p.firstName} forgave the ${formatMoney(amount, S.country)} you still owed. The family loan is closed.`, 'family');
    return { ok: true, msg: `${p.firstName} forgave the ${formatMoney(amount, S.country)} you still owed.` };
  }
  rememberDeed(S, p, 'refused_help', 'You asked them to forgive the family loan, and they said no.', { affection: -4, trust: -4, resentment: 4 });
  recordJournal(S, `You asked ${p.firstName} to forgive the ${formatMoney(amount, S.country)} you still owe, and they said no. The payments stand.`, 'family');
  return { ok: false, msg: `${p.firstName} said no. The ${formatMoney(amount, S.country)} still stands.` };
}

/* ---- 2. Co-signing / guarantor ---- */

export function guaranteeExposureLocal(S) {
  const fm = ensureFamilyMoney(S);
  return fm.guarantees.filter(g => g.status === 'open')
    .reduce((n, g) => n + Math.round(convertCurrency(num(g.balance), g.country || S.country, S.country, S.year)), 0);
}

export function guaranteeQuote(S, personId, kind) {
  const p = kinOf(S, personId);
  if (!p) return { ok: false, words: 'No living parent, sibling or adult child by that name.' };
  if ((S.player?.age ?? 0) < 18) return { ok: false, words: 'A guarantor must be an adult with an income. Nothing was signed.' };
  const fm = ensureFamilyMoney(S);
  const role = kinRoleWord(S, p);
  if (openGuaranteeWith(fm, p.id)) return { ok: false, words: `You already guarantee something for ${p.firstName}. One guarantee per person (modelled).` };
  if (fm.guarantees.filter(g => g.status === 'open').length >= 2)
    return { ok: false, words: 'You already guarantee 2 family members. That is the modelled limit.' };
  const refused = fm.refusedGuaranteeAbsByPerson[p.id];
  if (refused != null && absMonth(S) - refused < 12)
    return { ok: false, words: `You refused to sign for ${p.firstName} within the last year. They will not ask again for ${monthWord(12 - (absMonth(S) - refused))} (modelled).` };
  const income = playerIncomeLocal(S);
  if (income <= 0) return { ok: false, words: 'No bank or landlord takes a guarantor with no income. Nothing was signed.' };
  const kc = kinCountry(S, p);
  const kinIncome = kinIncomeNative(p);
  if (kinIncome <= 0) return { ok: false, words: `${p.firstName} has no income, so there is no loan or rent to guarantee.` };
  let balance, monthlyDue, termMonths, annualRate, what;
  if (kind === 'rent') {
    const rent = Math.round(kinIncome * 0.30);
    balance = rent * 6; monthlyDue = rent; termMonths = 12; annualRate = 0;
    what = `their rent of ${formatMoney(rent, kc)} a month`;
  } else if (kind === 'loan') {
    balance = kinIncome * 6; termMonths = 24; annualRate = GUARANTEE_BANK_RATE;
    monthlyDue = familyMonthlyPay(balance, annualRate, termMonths);
    what = `their bank loan of ${formatMoney(balance, kc)}`;
  } else return { ok: false, words: 'Choose a loan or rent guarantee.' };
  const exposure = guaranteeExposureLocal(S)
    + Math.round(convertCurrency(balance, kc, S.country, S.year));
  if (exposure > income * 12)
    return { ok: false, words: `That would take what you guarantee past 12 months of your income of ${formatMoney(income, S.country)} (modelled limit). Nothing was signed.` };
  const balancePlayer = Math.round(convertCurrency(balance, kc, S.country, S.year));
  return {
    ok: true, personId: p.id, kind, balance, monthlyDue, termMonths, annualRate, country: kc,
    balancePlayer,
    words: `Sign as guarantor for your ${role} ${p.firstName}: ${what}, ${formatMoney(monthlyDue, kc)} a month for ${monthWord(termMonths)}. Warning: if ${p.firstName} misses 2 months, you pay the exact balance left at once, up to ${formatMoney(balance, kc)}${kc !== S.country ? `, about ${formatMoney(balancePlayer, S.country)} at today's rate` : ''}, and your credit score falls ${GUARANTEE_DEFAULT_SCORE_HIT} points (modelled). What you pay becomes money ${p.firstName} owes you back.`,
  };
}

export function signGuarantee(S, personId, kind) {
  const q = guaranteeQuote(S, personId, kind);
  if (!q.ok) return { ok: false, msg: q.words };
  const p = kinOf(S, personId);
  const fm = ensureFamilyMoney(S);
  const g = {
    id: nextId(S, 'famguarantee'), personId: p.id, kind: q.kind,
    balance: q.balance, monthlyDue: q.monthlyDue, annualRate: q.annualRate,
    termMonths: q.termMonths, monthsPaid: 0, missed: 0, country: q.country,
    status: 'open', outcome: null, startAbs: absMonth(S), closedAbs: null,
  };
  fm.guarantees.push(g);
  rememberDeed(S, p, 'helped_money', `You signed as their guarantor for ${q.kind === 'rent' ? 'their rent' : 'their bank loan'}.`, { affection: 8, trust: 10 });
  recordJournal(S, `You signed as guarantor for your ${kinRoleWord(S, p)} ${p.firstName}: ${q.kind === 'rent' ? 'their rent' : 'their bank loan'}, up to ${formatMoney(q.balance, q.country)} if they cannot pay.`, 'family');
  return { ok: true, guarantee: g, msg: `Signed. You guarantee up to ${formatMoney(q.balance, q.country)} for ${p.firstName}.` };
}

export function refuseGuarantee(S, personId) {
  const p = kinOf(S, personId);
  if (!p) return { ok: false, msg: 'No living parent, sibling or adult child by that name.' };
  const fm = ensureFamilyMoney(S);
  fm.refusedGuaranteeAbsByPerson[p.id] = absMonth(S);
  rememberDeed(S, p, 'refused_help', 'You would not sign as their guarantor.', { affection: -6, trust: -5, resentment: 5 });
  recordJournal(S, `Your ${kinRoleWord(S, p)} ${p.firstName} asked you to sign as guarantor, and you said you could not put your name on it.`, 'family');
  return { ok: true, msg: `You refused to sign for ${p.firstName}. They remember it.` };
}

/* The guarantee is called: the player pays the exact balance left (less any
   estate savings already taken off it), the score falls, and the amount
   becomes an interest-free recovery claim on the kin member. Returns the
   charge in the player's money; the caller decides how it leaves (the
   monthly settlement bucket, or walletMove on a death). */
function callGuarantee(S, g, estatePaidNative = 0) {
  const fm = ensureFamilyMoney(S);
  const p = S.people?.[g.personId];
  const name = p?.firstName || 'your family member';
  const remainingNative = Math.max(0, Math.round(num(g.balance)) - Math.max(0, Math.round(estatePaidNative)));
  const charge = Math.round(convertCurrency(remainingNative, g.country || S.country, S.country, S.year));
  g.status = 'closed'; g.outcome = 'called: you paid'; g.balance = 0; g.closedAbs = absMonth(S);
  adjustCreditScore(S, -GUARANTEE_DEFAULT_SCORE_HIT);
  if (charge > 0 && p?.alive) {
    fm.loans.push({
      id: nextId(S, 'famloan'), personId: p.id, direction: 'owed_to_player',
      kind: 'recovery', principal: charge, balance: charge,
      monthlyPay: Math.ceil(charge / 24), annualRate: 0, termMonths: 24,
      monthsPaid: 0, missed: 0, totalMissed: 0, country: S.country,
      status: 'open', outcome: null, startAbs: absMonth(S), closedAbs: null,
      forgivenAsked: false,
    });
  }
  if (p?.alive) rememberDeed(S, p, 'helped_money', `You paid ${formatMoney(charge, S.country)} when their ${g.kind === 'rent' ? 'rent' : 'loan'} guarantee was called.`, { affection: 4, trust: -4, resentment: 2 });
  recordJournal(S, `${name} could not pay, so the guarantee was called: you pay the exact ${formatMoney(remainingNative, g.country || S.country)} left${(g.country || S.country) !== S.country ? `, ${formatMoney(charge, S.country)} in your money` : ''}, and your credit score falls ${GUARANTEE_DEFAULT_SCORE_HIT} points.${charge > 0 && p?.alive ? ` ${name} now owes you that money back, interest-free over 24 months.` : ''}`, 'family');
  return charge;
}

/* ---- 3. Standing support to parents/kin ---- */

export function kinNeedLevel(S, p) {
  const kc = kinCountry(S, p);
  const basket = getCountry(kc)?.monthlyBasket2026 || {};
  const basketLocal = eraLocalCost((num(basket.foodAdult) + num(basket.rentModest)), kc, S.year);
  const income = kinIncomeNative(p);
  const ill = num(p.vitals?.health) > 0 && num(p.vitals?.health) < 50;
  const retired = p.career?.title === 'Retired' || (p.age ?? 0) >= 65;
  if (ill || (retired && income < basketLocal)) return 'high';
  if (retired || income < basketLocal) return 'medium';
  return 'low';
}
function needWords(S, p) {
  const level = kinNeedLevel(S, p);
  const ill = num(p.vitals?.health) > 0 && num(p.vitals?.health) < 50;
  const retired = p.career?.title === 'Retired' || (p.age ?? 0) >= 65;
  if (ill) return `${p.firstName} is ill, so the need is high`;
  if (retired) return `${p.firstName} is retired, so the need is ${level}`;
  return `the need is ${level} on their income`;
}

/* The licensed channel standing support rides abroad: the cheapest of the
   era's licensed channels for this corridor, never hawala. Before the first
   licensed channel exists, a modelled bank wire. */
export function supportChannelFor(S, recipientCountry) {
  if (recipientCountry === S.country) return { id: 'home', label: 'same country, no fee', feePct: 0 };
  const licensed = REMITTANCE_CHANNELS.filter(ch => ch.id !== 'informal_hawala'
    && S.year >= (ch.availableFrom || 0)
    && (ch.id !== 'instapay_official' || recipientCountry === 'egy'))
    .sort((a, b) => a.feePct - b.feePct);
  if (licensed.length) {
    const ch = licensed[0];
    return { id: ch.id, label: ch.id === 'exchange_house' ? 'licensed exchange house' : ch.id === 'instapay_official' ? 'InstaPay' : 'SWIFT bank wire', feePct: ch.feePct };
  }
  return { id: 'bank_wire_modelled', label: 'bank wire (modelled)', feePct: 0.03 };
}
export function supportQuote(S, personId, monthlyLocal) {
  const p = kinOf(S, personId);
  if (!p) return { ok: false, words: 'No living parent, sibling or adult child by that name.' };
  if ((S.player?.age ?? 0) < 18) return { ok: false, words: 'Standing support is set by an adult. Nothing was set.' };
  const amount = Math.round(num(monthlyLocal));
  if (!(amount > 0)) return { ok: false, words: 'Choose a monthly amount above zero.' };
  const fm = ensureFamilyMoney(S);
  const income = playerIncomeLocal(S);
  const others = fm.support.filter(s => s.status === 'active' && s.personId !== p.id)
    .reduce((n, s) => n + num(s.monthlyLocal), 0);
  const total = others + amount;
  const cash = Math.max(0, Math.round(num(S.money.cash)));
  if (total > Math.floor(income * SUPPORT_INCOME_SHARE) && cash < total * 12)
    return { ok: false, words: `That would make your standing support ${formatMoney(total, S.country)} a month, over the modelled 40% of your income of ${formatMoney(income, S.country)}, and your cash could not pay a year of it. Set less.` };
  const kc = kinCountry(S, p);
  const ch = supportChannelFor(S, kc);
  const fee = Math.round(amount * ch.feePct);
  const received = Math.round(convertCurrency(amount - fee, S.country, kc, S.year));
  return {
    ok: true, personId: p.id, monthlyLocal: amount, fee, feePct: ch.feePct,
    channelLabel: ch.label, received, recipientCountry: kc,
    needLevel: kinNeedLevel(S, p),
    words: kc === S.country
      ? `Send your ${kinRoleWord(S, p)} ${p.firstName} ${formatMoney(amount, S.country)} every month. ${needWords(S, p)}. Pause or stop any month; after 12 months they count on it, and stopping then hurts more (modelled).`
      : `Send your ${kinRoleWord(S, p)} ${p.firstName} ${formatMoney(amount, S.country)} every month by ${ch.label}: fee ${formatMoney(fee, S.country)} (${(ch.feePct * 100).toFixed(1)}%, modelled), so they receive ${formatMoney(received, kc)} at today's rate. The charge is exactly ${formatMoney(amount, S.country)}; what arrives moves with the exchange rate. ${needWords(S, p)}.`,
  };
}

export function setFamilySupport(S, personId, monthlyLocal) {
  const q = supportQuote(S, personId, monthlyLocal);
  if (!q.ok) return { ok: false, msg: q.words };
  const p = kinOf(S, personId);
  const fm = ensureFamilyMoney(S);
  let rec = supportFor(fm, p.id);
  const wasPaused = rec?.status === 'paused';
  if (rec && rec.status === 'active' && q.monthlyLocal < rec.monthlyLocal / 2)
    rememberDeed(S, p, 'refused_help', 'You cut the monthly support by more than half.', { affection: -4, trust: -3, resentment: 3 });
  if (!rec) {
    rec = { id: nextId(S, 'famsupport'), personId: p.id, monthlyLocal: q.monthlyLocal,
      status: 'active', monthsPaid: 0, missed: 0, needLevel: q.needLevel,
      startAbs: absMonth(S), lastGratitudeAbs: null };
    fm.support.push(rec);
    rememberDeed(S, p, 'helped_money', `You set up monthly support of ${formatMoney(q.monthlyLocal, S.country)}.`, { affection: 8, trust: 6, respect: 4 });
  } else {
    rec.monthlyLocal = q.monthlyLocal; rec.status = 'active'; rec.missed = 0;
    if (wasPaused) rememberDeed(S, p, 'helped_money', 'You restarted the monthly support.', { affection: 4, trust: 3 });
  }
  recordJournal(S, `Monthly support to your ${kinRoleWord(S, p)} ${p.firstName} is set at ${formatMoney(q.monthlyLocal, S.country)}${q.recipientCountry !== S.country ? ` by ${q.channelLabel}, fee ${formatMoney(q.fee, S.country)}, so they receive ${formatMoney(q.received, q.recipientCountry)} at today's rate` : ''}.`, 'family');
  return { ok: true, support: rec, msg: q.words };
}

export function pauseFamilySupport(S, personId) {
  const fm = ensureFamilyMoney(S);
  const rec = supportFor(fm, personId);
  const p = S.people?.[personId];
  if (!rec || rec.status !== 'active' || !p) return { ok: false, msg: 'No running monthly support to pause.' };
  rec.status = 'paused';
  const dependent = (rec.monthsPaid || 0) >= 12;
  rememberDeed(S, p, 'refused_help', 'You paused the monthly support.', dependent
    ? { affection: -8, trust: -6, resentment: 6 } : { affection: -4, trust: -3, resentment: 3 });
  recordJournal(S, `You paused the monthly support to ${p.firstName}.${dependent ? ' They had come to count on it.' : ''}`, 'family');
  return { ok: true, msg: `Monthly support to ${p.firstName} is paused.` };
}

export function stopFamilySupport(S, personId) {
  const fm = ensureFamilyMoney(S);
  const rec = supportFor(fm, personId);
  const p = S.people?.[personId];
  if (!rec || !p) return { ok: false, msg: 'No monthly support to stop.' };
  rec.status = 'stopped';
  const dependent = (rec.monthsPaid || 0) >= 12;
  if (p.alive) rememberDeed(S, p, 'refused_help', 'You stopped the monthly support for good.', dependent
    ? { affection: -14, trust: -10, resentment: 10 } : { affection: -8, trust: -6, resentment: 6 });
  recordJournal(S, `You stopped the monthly support to ${p.firstName} for good.${dependent ? ' They had come to count on it.' : ''}`, 'family');
  return { ok: true, msg: `Monthly support to ${p.firstName} is stopped.` };
}

export function activeSupportMonthlyLocal(S) {
  return ensureFamilyMoney(S).support.filter(s => s.status === 'active')
    .reduce((n, s) => n + num(s.monthlyLocal), 0);
}

/* ---- Death: settle against the estate, stop support, call guarantees ---- */

export function settleFamilyMoneyOnDeath(S, person) {
  if (!person || person.alive) return null;
  const fm = ensureFamilyMoney(S);
  const out = { loanPaidFromEstate: 0, loanWrittenOff: 0, supportStopped: false, guaranteeCharge: 0 };
  let touched = false;
  for (const loan of fm.loans) {
    if (loan.personId !== person.id || loan.status === 'closed') continue;
    touched = true;
    if (loan.direction === 'owed_to_player') {
      const kc = kinCountry(S, person);
      const balancePlayer = Math.round(convertCurrency(num(loan.balance), loan.country || S.country, S.country, S.year));
      const estatePlayer = Math.round(convertCurrency(kinSavingsNative(person), kc, S.country, S.year));
      const paid = Math.min(balancePlayer, estatePlayer);
      if (paid > 0) {
        person.career ??= {};
        person.career.savingsLocal = Math.max(0, kinSavingsNative(person)
          - Math.round(convertCurrency(paid, S.country, kc, S.year)));
        moneyEvent(S, paid, {
          label: `Estate settlement of family loan from ${person.firstName}`,
          category: 'family', journalCategory: 'family',
          line: m => `${person.firstName}'s estate settled ${m} of the family loan they owed you${paid < balancePlayer ? `; the ${formatMoney(balancePlayer - paid, S.country)} left could not be paid and is written off` : ''}.`,
        });
      } else {
        recordJournal(S, `${person.firstName} died owing you ${formatMoney(balancePlayer, S.country)} on the family loan, and the estate held nothing to pay it with. It is written off.`, 'family');
      }
      out.loanPaidFromEstate += paid;
      out.loanWrittenOff += balancePlayer - paid;
      closeLoan(S, loan, paid >= balancePlayer ? 'settled from their estate' : 'part paid from their estate, rest written off');
    } else {
      /* You owe the estate now; the monthly payment keeps leaving. */
      loan.status = 'estate';
      recordJournal(S, `You still owe ${formatMoney(Math.round(convertCurrency(num(loan.balance), loan.country || S.country, S.country, S.year)), S.country)} on the family loan from ${person.firstName}. It is owed to their estate now, and the monthly payment stands.`, 'family');
    }
  }
  for (const g of fm.guarantees) {
    if (g.personId !== person.id || g.status !== 'open') continue;
    touched = true;
    const kc = g.country || kinCountry(S, person);
    const estateNative = Math.min(Math.round(num(g.balance)),
      Math.round(convertCurrency(kinSavingsNative(person), kc, kc, S.year)));
    if (estateNative > 0) {
      person.career ??= {};
      person.career.savingsLocal = Math.max(0, kinSavingsNative(person) - estateNative);
    }
    out.guaranteeCharge += callGuarantee(S, g, estateNative);
    if (out.guaranteeCharge > 0)
      walletMove(S, -out.guaranteeCharge, `Guarantee called after ${person.firstName}'s death`, 'family');
  }
  for (const rec of fm.support) {
    if (rec.personId !== person.id || rec.status === 'stopped') continue;
    touched = true;
    rec.status = 'stopped';
    out.supportStopped = true;
    recordJournal(S, `The monthly support to ${person.firstName} stops with their death. Nothing more is sent.`, 'family');
  }
  return touched ? out : null;
}

/* ---- The monthly tick, inside the ONE household settlement ----
   availableLocal is cash plus the settlement's running net at this point.
   Returns the delta and the buckets the settlement posts: incomeParts are
   named income lines, supportOut and debtOut are the support and debt
   buckets, so the statement rows still sum to the net. A guarantee call is
   charged even past the available cash: that is what a guarantee is. */
export function tickFamilyMoneyMonth(S, availableLocal) {
  const fm = ensureFamilyMoney(S);
  const out = { delta: 0, incomeParts: [], supportOut: 0, debtOut: 0 };
  if ((S.player?.age ?? 0) < 18) return out;
  const now = absMonth(S);
  if (fm.lastTickAbs === now) return out;
  fm.lastTickAbs = now;
  let available = Math.max(0, Math.round(num(availableLocal)));

  /* Dead kin with open records settle first (a death the hook missed, an
     old save): support never leaves for the dead. */
  const deadIds = [...new Set([...fm.loans, ...fm.guarantees, ...fm.support]
    .filter(r => r.status !== 'closed' && r.status !== 'stopped')
    .map(r => r.personId))].filter(id => S.people?.[id] && !S.people[id].alive);
  for (const id of deadIds) settleFamilyMoneyOnDeath(S, S.people[id]);

  /* 1. Kin repay you: from their savings, topped up by 40% of their income. */
  for (const loan of fm.loans) {
    if (loan.status !== 'open' || loan.direction !== 'owed_to_player') continue;
    const p = S.people?.[loan.personId];
    if (!p?.alive) continue;
    if (loan.startAbs === now) continue; /* first payment next month */
    const interest = Math.round(num(loan.balance) * num(loan.annualRate) / 12);
    const due = Math.min(num(loan.monthlyPay), num(loan.balance) + interest);
    const kc = kinCountry(S, p);
    const abilityNative = kinSavingsNative(p) + Math.round(kinIncomeNative(p) * 0.40);
    const ability = Math.round(convertCurrency(abilityNative, kc, loan.country || S.country, S.year));
    const paid = Math.max(0, Math.min(due, ability));
    loan.balance = num(loan.balance) + interest - paid;
    if (paid > 0) {
      p.career ??= {};
      p.career.savingsLocal = Math.max(0, kinSavingsNative(p)
        - Math.round(convertCurrency(paid, loan.country || S.country, kc, S.year)));
      const paidPlayer = Math.round(convertCurrency(paid, loan.country || S.country, S.country, S.year));
      out.incomeParts.push({ label: loan.kind === 'recovery'
        ? `Guarantee money repaid by ${p.firstName}` : `Family loan repaid by ${p.firstName}`, amount: paidPlayer });
      out.delta += paidPlayer; available += paidPlayer;
    }
    if (paid < due) {
      loan.missed = (loan.missed || 0) + 1;
      loan.totalMissed = (loan.totalMissed || 0) + 1;
      rememberDeed(S, p, 'broke_promise', 'They missed a family loan payment to you.', { affection: -3, trust: -4, resentment: 2 });
      if (loan.missed === 2)
        recordJournal(S, `${p.firstName} has missed 2 family loan payments. The family is starting to talk about it, and ${formatMoney(Math.round(num(loan.balance)), loan.country || S.country)} is still owed to you.`, 'family');
      if (loan.missed === 3)
        recordJournal(S, `${p.firstName} has missed 3 family loan payments. No new family loan with them for ${monthWord(FAMILY_BAD_MEMORY_MONTHS)} after this one closes (modelled), and ${formatMoney(Math.round(num(loan.balance)), loan.country || S.country)} is still owed to you.`, 'family');
    } else {
      loan.missed = 0; loan.monthsPaid = (loan.monthsPaid || 0) + 1;
    }
    if (loan.balance <= 0) {
      closeLoan(S, loan, 'repaid in full');
      rememberDeed(S, p, 'kept_promise', 'They repaid the family loan in full.', { affection: 6, trust: 8, resentment: -6 });
      recordJournal(S, `${p.firstName} repaid the family loan in full. Nothing is owed either way.`, 'family');
    }
  }

  /* 2. You repay kin (or their estate): exact due, or a missed month. */
  for (const loan of fm.loans) {
    if ((loan.status !== 'open' && loan.status !== 'estate') || loan.direction !== 'owed_by_player') continue;
    if (loan.startAbs === now) continue;
    const p = S.people?.[loan.personId];
    const interest = Math.round(num(loan.balance) * num(loan.annualRate) / 12);
    const dueNative = Math.min(num(loan.monthlyPay), num(loan.balance) + interest);
    const due = Math.round(convertCurrency(dueNative, loan.country || S.country, S.country, S.year));
    if (available >= due) {
      available -= due; out.delta -= due; out.debtOut += due;
      loan.balance = num(loan.balance) + interest - dueNative;
      loan.missed = 0; loan.monthsPaid = (loan.monthsPaid || 0) + 1;
      if (p?.alive) {
        p.career ??= {};
        p.career.savingsLocal = kinSavingsNative(p)
          + Math.round(convertCurrency(dueNative, loan.country || S.country, kinCountry(S, p), S.year));
      }
      if (loan.balance <= 0) {
        const wasEstate = loan.status === 'estate';
        closeLoan(S, loan, 'repaid in full');
        if (p?.alive) rememberDeed(S, p, 'kept_promise', 'You repaid their family loan in full.', { affection: 6, trust: 8, resentment: -6 });
        recordJournal(S, wasEstate
          ? `The family loan owed to ${p?.firstName || 'their'}'s estate is repaid in full.`
          : `You repaid ${p?.firstName || 'your family member'}'s family loan in full. Nothing is owed either way.`, 'family');
      }
    } else {
      loan.balance = num(loan.balance) + interest;
      loan.missed = (loan.missed || 0) + 1;
      loan.totalMissed = (loan.totalMissed || 0) + 1;
      if (p?.alive) {
        rememberDeed(S, p, 'broke_promise', 'You missed a family loan payment to them.', { affection: -4, trust: -5, resentment: 4 });
        if (loan.missed === 2)
          recordJournal(S, `You have missed 2 payments on the family loan from ${p.firstName}. The family is starting to talk about it.`, 'family');
        if (loan.missed === 3)
          recordJournal(S, `You have missed 3 payments on the family loan from ${p.firstName}. No new family loan with them for ${monthWord(FAMILY_BAD_MEMORY_MONTHS)} after this one closes (modelled).`, 'family');
      }
    }
  }

  /* 3. Guarantees: kin pay their bank/landlord; 2 misses call you. */
  for (const g of fm.guarantees) {
    if (g.status !== 'open') continue;
    const p = S.people?.[g.personId];
    if (!p?.alive) continue;
    if (g.startAbs === now) continue;
    const interest = Math.round(num(g.balance) * num(g.annualRate) / 12);
    const due = Math.min(num(g.monthlyDue), num(g.balance) + interest);
    const ability = kinSavingsNative(p) + Math.round(kinIncomeNative(p) * 0.40);
    const paid = Math.max(0, Math.min(due, ability));
    g.balance = num(g.balance) + interest - paid;
    if (paid > 0) {
      p.career ??= {};
      p.career.savingsLocal = Math.max(0, kinSavingsNative(p) - paid);
    }
    if (paid < due) {
      g.missed = (g.missed || 0) + 1;
      if (g.missed === 1)
        recordJournal(S, `${p.firstName} missed a payment on the ${g.kind === 'rent' ? 'rent' : 'bank loan'} you guarantee. One more missed month and you pay the exact ${formatMoney(Math.round(num(g.balance)), g.country || S.country)} left.`, 'family');
      if (g.missed >= 2) {
        const charge = callGuarantee(S, g);
        out.delta -= charge; out.debtOut += charge; available -= charge;
        continue;
      }
    } else {
      g.missed = 0; g.monthsPaid = (g.monthsPaid || 0) + 1;
    }
    if (g.balance <= 0 || g.monthsPaid >= g.termMonths) {
      g.status = 'closed'; g.outcome = 'finished, never called'; g.balance = 0; g.closedAbs = now;
      rememberDeed(S, p, 'kept_promise', 'They paid every month on what you guaranteed.', { affection: 6, trust: 6 });
      recordJournal(S, `The ${g.kind === 'rent' ? 'rent' : 'bank loan'} you guaranteed for ${p.firstName} is finished. The guarantee was never called.`, 'family');
    }
  }

  /* 4. Standing support: exact charge, fee named, stops at death. */
  for (const rec of fm.support) {
    if (rec.status !== 'active') continue;
    const p = S.people?.[rec.personId];
    if (!p?.alive) continue; /* death settlement above already stopped it */
    const amount = Math.round(num(rec.monthlyLocal));
    if (!(amount > 0)) continue;
    const need = kinNeedLevel(S, p);
    if (need !== rec.needLevel) {
      const rank = { low: 0, medium: 1, high: 2 };
      if (rank[need] > rank[rec.needLevel || 'low'])
        recordJournal(S, `${needWords(S, p)}. The monthly support to ${p.firstName} is still ${formatMoney(amount, S.country)}; raise it on their card if you can.`, 'family');
      rec.needLevel = need;
    }
    if (available >= amount) {
      available -= amount; out.delta -= amount; out.supportOut += amount;
      const kc = kinCountry(S, p);
      const ch = supportChannelFor(S, kc);
      const fee = Math.round(amount * ch.feePct);
      const received = Math.round(convertCurrency(amount - fee, S.country, kc, S.year));
      p.career ??= {};
      p.career.savingsLocal = kinSavingsNative(p) + received;
      if (kc !== S.country)
        S.money.remittedHomeEgpTotal = num(S.money.remittedHomeEgpTotal)
          + Math.round(convertCurrency(amount, S.country, 'egy', S.year));
      rec.missed = 0; rec.monthsPaid = (rec.monthsPaid || 0) + 1;
      if (rec.monthsPaid % 12 === 0 && rec.lastGratitudeAbs !== now) {
        rec.lastGratitudeAbs = now;
        rememberDeed(S, p, 'helped_money', `Sent steady monthly support for ${rec.monthsPaid / 12} year${rec.monthsPaid === 12 ? '' : 's'}.`, { affection: 6, respect: 4, resentment: -6 });
      }
    } else {
      rec.missed = (rec.missed || 0) + 1;
      if (rec.missed === 1)
        rememberDeed(S, p, 'refused_help', 'The monthly support did not arrive this month.', { trust: -4, resentment: 3 });
      if (rec.missed >= 3) {
        rec.status = 'paused';
        rememberDeed(S, p, 'refused_help', 'The monthly support stopped arriving, so it is paused.', { affection: -8, trust: -8, resentment: 8 });
        recordJournal(S, `Three missed months: the monthly support to ${p.firstName} is paused until you restart it on their card.`, 'family');
      }
    }
  }
  return out;
}

export function isFamilyMoneyKin(S, p) {
  return !!p && familyMoneyKin(S).some(x => x.id === p.id);
}
export function openFamilyMoneyFor(S, personId) {
  const fm = ensureFamilyMoney(S);
  return {
    loan: openLoanWith(fm, personId),
    guarantee: openGuaranteeWith(fm, personId),
    support: supportFor(fm, personId),
  };
}

/* Plain lines for the person card and the Finance card. */
export function familyMoneyLinesFor(S, personId) {
  const fm = ensureFamilyMoney(S);
  const p = S.people?.[personId];
  const name = p?.firstName || 'them';
  const lines = [];
  for (const loan of fm.loans) {
    if (loan.personId !== personId || loan.status === 'closed') continue;
    const bal = formatMoney(Math.round(convertCurrency(num(loan.balance), loan.country || S.country, S.country, S.year)), S.country);
    const pay = formatMoney(Math.round(convertCurrency(num(loan.monthlyPay), loan.country || S.country, S.country, S.year)), S.country);
    lines.push(loan.direction === 'owed_to_player'
      ? `${name} owes you ${bal}${loan.kind === 'recovery' ? ' from the guarantee you paid' : ' on the family loan'}, repaid ${pay} a month${loan.missed ? `, ${monthWord(loan.missed)} missed` : ''}.`
      : loan.status === 'estate'
        ? `You owe ${name}'s estate ${bal} on the family loan, repaid ${pay} a month.`
        : `You owe ${name} ${bal} on the family loan, repaid ${pay} a month${loan.missed ? `, ${monthWord(loan.missed)} missed` : ''}.`);
  }
  for (const g of fm.guarantees) {
    if (g.personId !== personId || g.status !== 'open') continue;
    lines.push(`You guarantee ${name}'s ${g.kind === 'rent' ? 'rent' : 'bank loan'}: ${formatMoney(Math.round(num(g.balance)), g.country || S.country)} still covered, ${formatMoney(Math.round(num(g.monthlyDue)), g.country || S.country)} a month${g.missed ? `, ${monthWord(g.missed)} missed` : ''}.`);
  }
  for (const rec of fm.support) {
    if (rec.personId !== personId || rec.status === 'stopped') continue;
    lines.push(rec.status === 'active'
      ? `Monthly support to ${name}: ${formatMoney(Math.round(num(rec.monthlyLocal)), S.country)} a month, ${monthWord(rec.monthsPaid || 0)} paid${(rec.monthsPaid || 0) >= 12 ? ', and they count on it' : ''}.`
      : `Monthly support to ${name} is paused at ${formatMoney(Math.round(num(rec.monthlyLocal)), S.country)} a month.`);
  }
  return lines;
}
export function familyMoneySummaryLines(S) {
  const fm = ensureFamilyMoney(S);
  const lines = [];
  for (const loan of fm.loans) {
    if (loan.status === 'closed') continue;
    lines.push(...familyMoneyLinesFor(S, loan.personId).filter(l => /owes you|You owe/.test(l)));
  }
  for (const g of fm.guarantees) if (g.status === 'open')
    lines.push(...familyMoneyLinesFor(S, g.personId).filter(l => /guarantee/.test(l)));
  for (const rec of fm.support) if (rec.status !== 'stopped')
    lines.push(...familyMoneyLinesFor(S, rec.personId).filter(l => /Monthly support/.test(l)));
  return [...new Set(lines)];
}

/* Person-card and Finance-card HTML, kept with the owner (the company*
   render pattern) so views.js only calls it. Two taps for money leaving
   or a signature: the first names it on the button, the second does it;
   main.js re-reads the quote at the second tap. */
export function renderFamilyMoneyCard(S, p, pending) {
  if (!isFamilyMoneyKin(S, p) || (S.player?.age ?? 0) < 18) return '';
  const open = openFamilyMoneyFor(S, p.id);
  const lines = familyMoneyLinesFor(S, p.id);
  const btn = (op, label, o = {}) => {
    const key = `fam:${op}:${p.id}:${o.amt || ''}:${o.rate || ''}:${o.kind || ''}`;
    const attrs = `data-action="family-money" data-op="${op}" data-id="${esc(p.id)}" data-amt="${o.amt || ''}" data-rate="${o.rate || ''}" data-kind="${o.kind || ''}"`;
    return pending === key
      ? `<button class="btn btn-sm btn-primary" ${attrs}>Confirm: ${esc(label)}</button> <button class="btn btn-sm" data-action="family-money-cancel">Cancel</button>`
      : `<button class="btn btn-sm" ${attrs}>${esc(label)}</button>`;
  };
  const money = n => formatMoney(n, S.country);
  let h = `<div class="muted ui-note-xs ui-mt-1"><strong>Family money.</strong>${lines.length ? ' ' + lines.map(esc).join(' ') : ''}`;
  if (open.loan?.direction === 'owed_to_player')
    h += ` ${btn('forgive', `Forgive the rest owed by ${p.firstName}`)}`;
  if (open.loan?.direction === 'owed_by_player' && open.loan.status === 'open' && (open.loan.totalMissed || 0) > 0 && !open.loan.forgivenAsked)
    h += ` ${btn('ask-forgive', `Ask ${p.firstName} to forgive the rest`)}`;
  if (!open.loan) {
    for (const dir of ['lend', 'borrow']) {
      const capQ = familyLoanQuote(S, p.id, dir, 0);
      const cap = capQ.cap || 0;
      if (!cap) { h += ` ${esc(capQ.words)}`; continue; }
      for (const amt of [...new Set([Math.max(1, Math.round(cap / 2)), cap])]) {
        const q = familyLoanQuote(S, p.id, dir, amt);
        if (q.ok) h += ` ${btn(dir, `${dir === 'lend' ? 'Lend' : 'Borrow'} ${money(amt)}, 12 months, no interest`, { amt })}`;
      }
      const qi = familyLoanQuote(S, p.id, dir, cap, { withInterest: true });
      if (qi.ok) h += ` ${btn(dir, `${dir === 'lend' ? 'Lend' : 'Borrow'} ${money(cap)}, 12 months, 6% a year`, { amt: cap, rate: 'interest' })}`;
      const qFull = familyLoanQuote(S, p.id, dir, cap);
      if (qFull.ok) h += ` <span>${esc(qFull.words)}</span>`;
    }
  }
  if (!open.guarantee) {
    const gq = guaranteeQuote(S, p.id, 'loan');
    const rq = guaranteeQuote(S, p.id, 'rent');
    if (gq.ok || rq.ok) {
      h += ` <span>${esc((gq.ok ? gq : rq).words)}</span>`;
      if (gq.ok) h += ` ${btn('guarantee', 'Sign as guarantor for their bank loan', { kind: 'loan' })}`;
      if (rq.ok) h += ` ${btn('guarantee', 'Sign as guarantor for their rent', { kind: 'rent' })}`;
      h += ` ${btn('refuse-guarantee', `Refuse to sign for ${p.firstName}`)}`;
    } else h += ` ${esc(gq.words)}`;
  }
  const income = playerIncomeLocal(S);
  if (open.support?.status === 'active')
    h += ` ${btn('support-pause', `Pause support to ${p.firstName}`)} ${btn('support-stop', `Stop support to ${p.firstName}`)}`;
  else if (open.support?.status === 'paused')
    h += ` ${btn('support-set', `Restart support at ${money(open.support.monthlyLocal)} a month`, { amt: open.support.monthlyLocal })} ${btn('support-stop', `Stop support to ${p.firstName}`)}`;
  if (income > 0) {
    /* Dedupe amounts: on a tiny income the three shares round to
       the same 1-unit support button three times. */
    for (const amt of [...new Set([0.05, 0.10, 0.20].map(share => Math.max(1, Math.round(income * share))))]) {
      const sq = supportQuote(S, p.id, amt);
      if (sq.ok && amt !== open.support?.monthlyLocal)
        h += ` ${btn('support-set', `Support ${money(amt)} a month${sq.fee ? `, fee ${money(sq.fee)}` : ''}`, { amt })}`;
    }
    const sq10 = supportQuote(S, p.id, Math.max(1, Math.round(income * 0.10)));
    if (sq10.ok && !open.support) h += ` <span>${esc(sq10.words)}</span>`;
  }
  return h + '</div>';
}
export function renderFamilyMoneyFinanceCard(S) {
  const lines = familyMoneySummaryLines(S);
  if (!lines.length) return '';
  return `<div class="card"><h3>Family Money</h3>${lines.map(l => `<div class="muted">${esc(l)}</div>`).join('')}<div class="muted">Lend, borrow, sign as guarantor, forgive, or set monthly support on each family member's card in People.</div></div>`;
}
