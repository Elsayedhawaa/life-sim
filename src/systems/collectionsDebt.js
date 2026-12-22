/* Weak11-A: ONE collections plan per real overdraft debt, and one way a
   collections debt ends, whichever door paid it.

   The diary repeats were not a journal problem. A fresh plan (with its
   own journal line and its own -120 credit hit) was opened whenever the
   standing-plan lookup missed: a plan from before a move sat in another
   country's money, an old save carried dozens of duplicate plans from
   before the merge existed and only the first ever absorbed new
   overdraft while the rest kept billing and clearing one by one, and a
   plan was recognised by its display label alone. Capping the journal
   at three lines hid all of that and then silenced a genuinely new
   plan years later. The fix is identity, not a cap: the plan carries
   purpose 'overdraft_collections' (legacy plans are recognised by
   label + inCollections), every duplicate folds into the one plan at
   its converted value, and the journal speaks once per real event —
   opened, topped up, combined, cleared — because repeat events no
   longer happen. Other collections debts (a business exit shortfall, a
   divorce cost, a cancelled BNPL balance, a loan sent to collections)
   are different real debts and are never folded into this plan. */
import { recordJournal } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { householdAmount, stampRecordCountry } from './recordCountry.js';
import { recordRepaidLoan } from './deedRecords.js';
import { adjustCreditScore } from './creditScoreScale.js';

export const OVERDRAFT_PLAN_LABEL = 'Collections repayment plan';
export const OVERDRAFT_PLAN_PURPOSE = 'overdraft_collections';
export const COLLECTIONS_PLAN_TERM_MONTHS = 60;
/* The insolvency card has always promised the court plan after 24
   months deep in the red; the settlement fired it at 6 and the journal
   still said "after two years". One number, read by both. */
export const COURT_PLAN_SEVERE_MONTHS = 24;

export function isOverdraftCollectionsPlan(loan) {
  if (!loan || typeof loan !== 'object') return false;
  if (loan.purpose === OVERDRAFT_PLAN_PURPOSE) return true;
  /* Legacy saves: the plan predates the purpose field and is known by
     its label. A business-exit or divorce debt never carries it. */
  return !!loan.inCollections && loan.label === OVERDRAFT_PLAN_LABEL;
}

export function liveOverdraftCollectionsPlans(S) {
  return (S?.money?.loans || []).filter(l => isOverdraftCollectionsPlan(l) && (Number(l.balance) || 0) > 0);
}

/* What the plan will look like if `amount` of new overdraft (household
   money) is folded in. Pure: the insolvency card quotes this and
   applyCollectionsPlan charges this, so quote and charge cannot drift.
   Standing duplicates and a standing plan in another country's money
   are valued in household money at today's rate; nothing is created or
   forgiven by the fold. */
export function collectionsPlanQuote(S, amount) {
  const plans = liveOverdraftCollectionsPlans(S);
  const standingBalance = plans.reduce((n, l) => n + householdAmount(S, Number(l.balance) || 0, stampRecordCountry(S, l)), 0);
  const standingMonthly = plans.reduce((n, l) => n + householdAmount(S, Math.max(0, Number(l.monthlyPayment) || 0), stampRecordCountry(S, l)), 0);
  const standingRemaining = plans.reduce((n, l) => Math.max(n, Number(l.remainingMonths) || 0), 0);
  const balance = standingBalance + Math.max(0, Number(amount) || 0);
  let remainingMonths;
  if (!plans.length) {
    remainingMonths = COLLECTIONS_PLAN_TERM_MONTHS;
  } else {
    /* Re-spread over the longer of the term left and the term the
       standing payment would need, never past the plan term. A legacy
       plan whose remainingMonths was never counted down (it stayed at
       60 for its whole life) re-spreads from its payment instead. */
    const byPayment = Math.ceil(balance / Math.max(1, standingMonthly));
    const termLeft = standingRemaining > 0 && standingRemaining < COLLECTIONS_PLAN_TERM_MONTHS ? standingRemaining : 0;
    remainingMonths = Math.max(1, Math.min(COLLECTIONS_PLAN_TERM_MONTHS, Math.max(termLeft, byPayment)));
  }
  return {
    merged: plans.length > 0,
    duplicates: plans.length,
    standingBalance,
    balance,
    remainingMonths,
    monthlyPayment: Math.max(1, Math.ceil(balance / remainingMonths)),
    creditHit: plans.length ? 0 : -120,
  };
}

/* Fold every live overdraft plan into one record in household money.
   Returns the keeper, or null when no plan stands. Journals only when
   records actually combined or changed currency — a real event, once,
   because afterwards there is one plan. The total owed is the sum of
   the parts at today's rate; consolidation neither creates nor
   forgives money, and takes no second credit hit. */
export function consolidateOverdraftCollectionsPlans(S) {
  if (!S?.money) return null;
  S.money.loans = S.money.loans || [];
  const plans = liveOverdraftCollectionsPlans(S);
  if (!plans.length) return null;
  const quote = collectionsPlanQuote(S, 0);
  const keeper = plans[0];
  const changedCurrency = plans.some(l => stampRecordCountry(S, l) !== S.country);
  if (plans.length === 1 && !changedCurrency) {
    /* One plan, already in household money: stamp its identity and
       leave its figures exactly as they stand. */
    keeper.purpose = OVERDRAFT_PLAN_PURPOSE;
    keeper.inCollections = true;
    return keeper;
  }
  keeper.purpose = OVERDRAFT_PLAN_PURPOSE;
  keeper.label = OVERDRAFT_PLAN_LABEL;
  keeper.inCollections = true;
  keeper.annualRate = 0;
  keeper.country = S.country;
  keeper.balance = quote.balance;
  keeper.monthlyPayment = quote.monthlyPayment;
  keeper.remainingMonths = quote.remainingMonths;
  keeper.courtOrdered = plans.some(l => l.courtOrdered);
  keeper.collectionsMonths = plans.reduce((n, l) => Math.max(n, Number(l.collectionsMonths) || 0), 0);
  keeper.missedMonths = plans.reduce((n, l) => Math.max(n, Number(l.missedMonths) || 0), 0);
  if (plans.length > 1) S.money.loans = S.money.loans.filter(l => l === keeper || !plans.includes(l));
  if (plans.length > 1 || changedCurrency) {
    recordJournal(S, plans.length > 1
      ? `Your ${plans.length} collections repayment plans were combined into one plan: ${formatMoney(keeper.balance, S.country)} owed at ${formatMoney(keeper.monthlyPayment, S.country)} a month. The total owed did not change; it is one debt now, paid once a month.`
      : `Your collections repayment plan was converted into ${formatMoney(keeper.balance, S.country)} at today's rate, paid at ${formatMoney(keeper.monthlyPayment, S.country)} a month. The debt is the same; only its currency changed.`, 'money');
  }
  return keeper;
}

/* The one ending for a collections debt, whichever path paid the last
   of it — scheduled payment, garnish, a collector scene, a closure
   card. Before this, the count of "cleared" lines and the credit gain
   depended on the path: the scheduled path capped the line at three
   for life, the garnish path never capped it, and scene payments
   cleared in silence with no credit gain. Now each real debt clears
   exactly once, says so once, and gains the same +10. The caller has
   already taken the balance to zero and removes the record. */
export function closeCollectionsDebt(S, loan, { journal = true } = {}) {
  if (!S || !loan || loan.__collectionsClosed) return false;
  loan.__collectionsClosed = true;
  recordRepaidLoan(S, loan);
  /* Paths whose own line already says the debt is paid in full pass
     journal:false, so one clearing is still one diary line. */
  if (journal) recordJournal(S, `Cleared collections debt in full: ${loan.label}.`, 'money');
  adjustCreditScore(S, 10);
  return true;
}
