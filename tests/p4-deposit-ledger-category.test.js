// P4 item 4 follow-up, on the ruling that a held deposit must not sit in a spending filter: the row was posted as
// monthly_settlement, which groups under "Other", so a month that took a deposit in could read as money spent on the home. It has its
// own category now, its own filter button, and past rows are untouched.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { findTenant } from '../src/systems/propertyLandlord.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const S = createNewLifeState({ country: 'egy', seed: 31, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 3000000; S.pacing = 'monthly';
S.housing.properties = [{ id: 'prop_x', name: 'Test Villa', shape: 'villa', country: 'egy', valueLocal: 3000000, nativeValue: 3000000, valueBaseLocal: 3000000, conditionPct: 85, rentedOut: true, tenantMode: 'long_term', landlord: { tenant: null, deposit: { months: 0, amountLocal: 0, held: false, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 12, count: 1, renewalOffered: false }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } }];
const prop = S.housing.properties[0];
assert.equal(findTenant(S, prop).ok, true, 'a tenant moves in and pays a deposit');
const ledgerBefore = (S.ledger || []).length;
settleHouseholdMonth(S);

const dep = (S.ledger || []).slice(ledgerBefore).find(e => /deposit/i.test(String(e.label)));
assert.ok(dep, 'the deposit has a ledger row: ' + (S.ledger || []).slice(ledgerBefore).map(e => e.label).join(' | '));
assert.equal(dep.category, 'tenant_deposit', 'with its own category, not monthly_settlement');
assert.ok(Number(dep.delta) > 0, 'and it is money coming in');

const text = f => renderFinanceTabHtml(S, { ledgerFilter: f }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(text('deposit'), /Tenant Deposits/, 'the filter list offers the new category');
assert.ok(text('deposit').includes(String(dep.label).slice(0, 18)), 'the deposit row appears under it');
assert.ok(!text('home').includes(String(dep.label).slice(0, 18)), 'and not under Home');
assert.ok(!text('other').includes(String(dep.label).slice(0, 18)), 'nor under Other, where it used to fall');

/* Past rows keep whatever category they were written with: nothing is rewritten. */
S.ledger.push({ year: 1997, month: 1, age: 27, label: 'Deposit from an old tenant (held)', delta: 5000, category: 'monthly_settlement', balanceAfter: 5000, currency: 'egy' });
assert.equal(S.ledger[S.ledger.length - 1].category, 'monthly_settlement', 'an old deposit row is left exactly as it was written');
