// P4 item 3 follow-up (play tester, May 1998 save): the People > tenants line printed the count of missed months only when nothing was
// owed, so Sophie Turner read as "owes 536,702 EGP" with no count behind it. The diary is deliberately quiet about a run of misses at
// the six-month cap, so the card has to carry the counter that silence belongs to.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
S.people.p_sophie = { id: 'p_sophie', firstName: 'Sophie', lastName: 'Turner', fullName: 'Sophie Turner', alive: true, age: 34, residenceCountry: 'gbr', career: { employer: 'John Lewis', jobTitle: 'Shop assistant', monthlyIncomeNative: 43563 } };
S.housing.properties = [{
  id: 'prop_84', name: 'New Town Georgian Terrace', shape: 'terrace', country: 'gbr', valueLocal: 900000, rentedOut: true, tenantMode: 'long_term', conditionPct: 60,
  landlord: { tenant: { personId: 'p_sophie', name: 'Sophie Turner', jobTitle: 'Shop assistant', employer: 'John Lewis', monthlyIncomeLocal: 43563, reliability: 52, relationship: 63, monthsHere: 40, lateMonths: 9, arrearsLocal: 536702, jobLost: false, eviction: null, graceMonthsLeft: 0 }, deposit: { months: 1, amountLocal: 11643, held: true }, lease: { termMonths: 12, monthsLeft: 3, count: 1, renewalOffered: false }, damage: [], pendingMoves: [] }
}];

const text = renderPeopleTabHtml(S, {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/* v676co - the larger total names the deposit it includes, so the balance, the deposit share and the count all sit on the line */
assert.match(text, /Rents New Town Georgian Terrace, 40 months, owes 536,702 EGP, with the 11,643 EGP deposit you hold against it, which would leave 525,059 EGP if they went, 9 late payments\./, 'the tenants line carries the balance, the deposit share and the count of missed months: ' + text.slice(0, 600));
assert.ok(!/owes 536,702 EGP\./.test(text), 'and not the balance on its own with the count left off');

/* A tenant who owes nothing still reads the count, as before. */
S.housing.properties[0].landlord.tenant.arrearsLocal = 0;
const text2 = renderPeopleTabHtml(S, {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(text2, /9 late payments, paid up/, 'a tenant with nothing owed keeps "9 late payments, paid up"');
