// P4 item 6: the statement says what moved net worth, by component, and the components add up. If the rows do not sum to the figure
// the game reports, the block is wrong, not the net worth - so this test is a straight equality check, at month 1 and month 12.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal, netWorthLines, netWorthComponents, netWorthComponentOf } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function lifeWithEveryPart() {
  const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.pacing = 'monthly';
  S.money.cash = 900000; S.money.savings = 120000; S.money.certificates = [{ id: 'c1', principal: 60000, ratePct: 18, monthsLeft: 12 }];
  S.money.loans = [{ id: 'l1', balance: 250000, monthlyPayment: 12000, ratePct: 12, monthsLeft: 30 }];
  S.creditCards = [{ id: 'cc1', balance: 40000, limit: 60000, aprPct: 30, minPayPct: 5 }];
  S.bnplPlans = [{ id: 'b1', monthlyPay: 3000, monthsLeft: 4, balanceRemaining: 12000 }];
  S.people['p_t'] = { id: 'p_t', firstName: 'Sophie', lastName: 'Turner', alive: true, age: 34, career: { savingsLocal: 0 } };
  S.money.personalReceivables = [{ id: 'receivable_prop_x_1998_5', personId: 'p_t', principal: 80000, balance: 80000, country: 'egy', dueAt: 23983, status: 'open', repaid: 0 }];
  S.housing.properties = [
    { id: 'prop_a', name: 'A flat', shape: 'flat', country: 'egy', valueLocal: 2000000, nativeValue: 2000000, valueBaseLocal: 2000000, conditionPct: 70, rentedOut: false, tenantMode: 'long_term', landlord: { tenant: null, deposit: { months: 1, amountLocal: 0, held: false, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 12, count: 1, renewalOffered: false }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } },
  ];
  S.housing.lands = [{ id: 'lnd_1', name: 'A plot', country: 'egy', sizeM2: 300, purchasePriceLocal: 400000, valueLocal: 500000 }];
  S.cars = [{ id: 'car_1', name: 'A car', valueLocal: 300000, conditionPct: 80 }];
  S.career.businesses = [{ id: 'biz_1', name: 'A company', country: 'egy', cash: 100000, equityOwned: 100, figuresCurrency: 'egy', foundedYear: 1996, sector: 'retail', valuationBaseLocal: 500000 }];
  return S;
}

/* The game records the lines just before the turn (gameLoop advanceSingleTurn); the test does the same so the block has a baseline. */
function snapshotLines(S) {
  const nwl = netWorthLines(S);
  S.netWorthLastMonth = { year: S.year, month: S.month, lines: Object.fromEntries(nwl.map(l => [l.id, l.value])), labels: Object.fromEntries(nwl.map(l => [l.id, l.label])) };
}

function check(S, when) {
  const comps = netWorthComponents(S);
  const sum = comps.reduce((n, c) => n + c.value, 0);
  const nw = computeNetWorthLocal(S);
  assert.equal(sum, nw, `${when}: the components add up to the net worth the game reports (${sum} vs ${nw})`);
  assert.equal(comps.find(c => c.id === 'everythingElse').value, 0, `${when}: no line is unplaced - everything else must be 0`);
  const prev = S.netWorthLastMonth.lines;
  const prevTotal = Object.values(prev).reduce((n, v) => n + v, 0);
  const moved = comps.reduce((n, c) => n + (c.value - (Object.entries(prev).filter(([id]) => netWorthComponentOf(id) === c.id).reduce((m, [, v]) => m + (Number(v) || 0), 0))), 0);
  assert.equal(moved, nw - prevTotal, `${when}: and the rows add up to the change since last month (${moved} vs ${nw - prevTotal})`);
  const html = renderMonthlyCashflowSlipHtml(S);
  assert.ok(/What moved your net worth since/.test(html), `${when}: the statement carries the block`);
  assert.ok(html.includes(formatLocal(nw)), `${when}: and its total is the net worth figure`);
  return { nw, moved };
}
function formatLocal(v) { return Math.round(v).toLocaleString('en-US'); }


/* Nothing moved: a plain sentence, not a heading over an empty list. */
{
  const T = lifeWithEveryPart();
  settleHouseholdMonth(T); T.month += 1;   /* a settled month, so the statement prints at all */
  snapshotLines(T);                        /* and the baseline is exactly what is there now, so no component moved */
  const html = renderMonthlyCashflowSlipHtml(T);
  assert.ok(/Nothing moved your net worth since \d+\/\d+\. It stands at/.test(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')), 'an unchanged month says so in a sentence');
  assert.ok(!/What moved your net worth since/.test(html), 'and does not print the heading over nothing');
  assert.ok(!/Nothing moved<\/span><span class="figs">0 /.test(html), 'nor a zero row');
}

const S = lifeWithEveryPart();
snapshotLines(S);
settleHouseholdMonth(S); S.month += 1;
const m1 = check(S, 'month 1');
snapshotLines(S);
for (let i = 2; i <= 12; i++) { settleHouseholdMonth(S); S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } }
const m12 = check(S, 'month 12');
assert.notEqual(m1.nw, 0, 'net worth is a real figure');
console.log('P4 net worth by component: the block adds up to the reported net worth and to the change, at month 1 and month 12 - OK');
