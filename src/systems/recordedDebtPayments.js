import { moneyEvent } from '../core/schema.js';
import { convertCurrency } from '../data/economy.js';
import { stampRecordCountry, householdAmount } from './recordCountry.js';
import { recordRepaidLoan } from './deedRecords.js';
import { closeCollectionsDebt } from './collectionsDebt.js';
import { convertEnforcementFees } from './creditEnforcement.js'; /* Weak37-B */

/* Pay a recorded debt: the balance is in the debt's own country money, the
   cash is household money, and the two meet at the exchange rate - the same
   rule the monthly settlement and the property instalment already use. The
   old body moved both 1:1, so a GBP balance paid from EGP cash cleared at a
   fifth of its cost. A legacy record with no country is stamped with the
   household's once, so a later move cannot reprice it. */
export function payRecordedDebt(S, kind, id, fraction = 1) {
  const list = kind === 'card' ? S.creditCards : S.money.loans;
  const debt = (list || []).find(x => x.id === id);
  if (!debt || !Number.isFinite(debt.balance) || debt.balance <= 0 || ![.1, .5, 1].includes(fraction)) return { ok: false };
  const country = stampRecordCountry(S, debt);
  const target = fraction === .1 ? Math.min(debt.balance, Math.max(10, Math.round(debt.balance * .1))) : Math.ceil(debt.balance * fraction);
  const cashDue = householdAmount(S, target, country);
  if (S.money.cash < cashDue) return { ok: false };
  moneyEvent(S, -cashDue, { line: m => `You paid ${m} toward ${debt.name || debt.label}.`, label: 'Debt payment: ' + (debt.name || debt.label), category: 'bank' });
  debt.balance = Math.max(0, debt.balance - target);
  if (kind !== 'card' && debt.creditorPersonId && S.people[debt.creditorPersonId]) {
    const person = S.people[debt.creditorPersonId];
    person.career ??= {};
    person.career.savingsLocal = (person.career.savingsLocal || 0) + convertCurrency(target, country, person.residenceCountry || S.country, S.year);
  }
  if (kind !== 'card' && debt.balance === 0 && !convertEnforcementFees(debt)) { /* Weak37-B: fees beside the balance stay owed */
    /* Weak11-A: a collections debt cleared here ends the same way as
       one cleared by the settlement — said once, +10, repaid record. */
    if (debt.inCollections) closeCollectionsDebt(S, debt); else recordRepaidLoan(S, debt);
    if (debt.narrativeKind) { S.money.narrativeLoanHistory ??= []; S.money.narrativeLoanHistory.push({ ...debt, settled: true }); }
    S.money.loans = S.money.loans.filter(x => x !== debt);
  }
  return { ok: true, paid: target, paidHousehold: cashDue, country };
}
