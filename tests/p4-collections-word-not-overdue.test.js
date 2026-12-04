// P4: loan_1773 "Business exit shortfall" carries inCollections true with missedMonths 0 every month and was paid to zero on time, while the
// Banks card printed "overdue, no new interest". The flag means frozen balance, no interest; it is not a missed payment.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as V from '../src/ui/views.js';
const { renderFinanceTabHtml } = V;
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
S.money.loans = [{ id: 'loan_1773', label: 'Business exit shortfall: Hawaa Specialty (closed 1997)', balance: 479760, monthlyPayment: 19990, annualRate: 0, remainingMonths: 24, country: 'egy', missedMonths: 0, inCollections: true, purpose: 'business_exit' }];
const f = o => renderFinanceTabHtml(S, o || {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
let t = f({ finSub: 'banks' });
assert.match(t, /Hawaa Specialty[^:]*: 479,760 EGP remaining \(19,990 EGP\/mo · unpaid bills from the closed shop, paid by instalment, no interest\)/, 'the card names what the loan is: ' + t.slice(t.indexOf('Hawaa'), t.indexOf('Hawaa') + 200));
assert.ok(!/479,760[^)]*overdue/.test(t), 'and never calls a loan paid on time overdue');
const loanCollectionsWord = V.loanCollectionsWord;
assert.equal(loanCollectionsWord({ inCollections: true, missedMonths: 0 }), 'in collections, being paid, no new interest');
assert.equal(loanCollectionsWord({ inCollections: true, missedMonths: 1 }), 'overdue, no new interest', 'overdue stays for a payment actually missed');
