// P4 item 4: a held tenant deposit was posted in the settlement's income bucket, so it printed inside Total income and read as money
// earned. It is the tenant's money, held and owed back. It now lands in cash on its own line, outside Total income, and net worth
// carries the matching liability so the cash and the debt cancel.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal, netWorthLines, netWorthComponents } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { findTenant, normalizeLandlordState } from '../src/systems/propertyLandlord.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function lifeWithNewTenant() {
  const S = createNewLifeState({ country: 'egy', seed: 31, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 3000000; S.pacing = 'monthly';
  S.housing.properties = [{ id: 'prop_x', name: 'Test Villa', shape: 'villa', country: 'egy', valueLocal: 400000, nativeValue: 400000, valueBaseLocal: 400000, conditionPct: 85, rentedOut: true, tenantMode: 'long_term', landlord: { tenant: null, deposit: { months: 0, amountLocal: 0, held: false, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 12, count: 1, renewalOffered: false }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } }];
  const prop = S.housing.properties[0];
  const r = findTenant(S, prop);
  assert.equal(r.ok, true, 'a tenant moves in');
  return { S, prop };
}

const { S, prop } = lifeWithNewTenant();
const L = normalizeLandlordState(S, prop);
const deposit = Math.round(L.deposit.amountLocal);
assert.ok(deposit > 0, 'the deposit is real money');
const cashBefore = S.money.cash;
const nwBefore = computeNetWorthLocal(S);
assert.equal(netWorthLines(S).find(l => l.id === 'tenantDeposits').value, -deposit, 'net worth carries the held deposit as a liability the moment it is taken');

settleHouseholdMonth(S);
S.month += 1;
const sum = S.money.lastMonthSummary;

/* Not income. (The fixture home is now one a tenant can actually carry: since v676w a tenancy does not start where the rent is
   over 40% of the tenant's pay, so the old unpayable villa can no longer be let. The month therefore earns its rent, and the check
   is that the income is the rent alone and nothing else.) */
const rentLine = (sum.incomeParts || []).find(p => /Rent from/.test(String(p.label)));
assert.ok(rentLine, 'the month\'s rent is income: ' + JSON.stringify(sum.incomeParts));
assert.equal(Math.round(sum.income), Math.round(rentLine.amount), 'income is the rent and nothing else, so the deposit is not in it: ' + JSON.stringify(sum.incomeParts));
assert.ok(!(sum.incomeParts || []).some(p => /deposit/i.test(String(p.label))), 'and no income line names it');
assert.equal(Math.round(sum.depositHeld), deposit, 'it has its own figure on the settlement');

/* It is cash, and the liability cancels it in net worth. */
const cashIn = S.money.cash - cashBefore;
const nwChange = computeNetWorthLocal(S) - nwBefore;
assert.ok(cashIn > 0, 'the deposit really lands in cash');
assert.equal(Math.round(cashIn - nwChange), 0, `the deposit moves cash without moving net worth: cash ${cashIn}, net worth ${nwChange}`);

/* The statement says what it is. */
const slip = renderMonthlyCashflowSlipHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(slip, /Deposit held from a tenant, you owe this back/, 'the statement has its own row for it: ' + slip.slice(0, 400));
assert.match(slip, /Held, not earned/, 'and says it is not earnings');
assert.ok(!/Total income[^+]*\+[\d,]*\s*EGP[^A-Za-z]*Deposit/i.test(slip), 'it is not inside the Total income row');

/* The components still add up with the new liability line in them. */
const comps = netWorthComponents(S);
assert.equal(comps.reduce((n, c) => n + c.value, 0), computeNetWorthLocal(S), 'the components still add up to net worth');
assert.equal(comps.find(c => c.id === 'everythingElse').value, 0, 'and the new line is placed, not left over');

console.log('P4 deposit: a held tenant deposit is cash and a liability, never income, and the statement says so - OK');
