// The shop uncle dies with the player's stake still in his shop: his
// estate/heirs settle the recorded stake once, from recorded money.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx } from '../src/systems/eventEngine.js';
import { handleNpcDeath } from '../src/systems/soulEngine.js';
import { settleShopUncleEstate, loanOutstanding } from '../src/systems/familyLoans.js';
import { formatMoney } from '../src/data/countries.js';

const byId = (id) => ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === id);
function invested() {
  const S = createNewLifeState({ country: 'egy', seed: 7 });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2026; S.month = 3; S.money.cash = 1e7;
  byId('ev_family_uncle_investment').build(S, resolveEventCtx(S, byId('ev_family_uncle_investment'))).choices[0].effect(S);
  const uncle = Object.values(S.people).find((p) => p.role === 'uncle');
  S.eventOutcomes = { ev_family_uncle_investment: { cashDelta: -S.extendedKin.shopUncle.amount, year: 2026, month: 3 } };
  return { S, uncle, amount: S.extendedKin.shopUncle.amount };
}
const journalText = (S) => (S.journal || []).map((j) => (typeof j === 'string' ? j : j.text || '')).join('\n');

// Estate savings cover the stake: deducted from him, paid to the player,
// record + loan ledger closed, journal names amount and parties, once only.
{
  const { S, uncle, amount } = invested();
  uncle.career.savingsLocal = amount * 2;
  const cash = S.money.cash;
  handleNpcDeath(S, uncle);
  assert.equal(S.money.cash - cash, amount, 'stake paid back in full');
  assert.equal(uncle.career.savingsLocal, amount, 'estate savings actually deducted');
  assert.equal(S.extendedKin.shopUncle.outcome, 'settled from his estate after his death');
  assert.equal(S.extendedKin.shopUncle.returned, amount);
  assert.equal(S.extendedKin.shopUncle.settledYear, 2026);
  assert.deepEqual(S.extendedKin.shopUncle.estateSettlement.paidFromEstate, amount);
  assert.equal(S.extendedKin.shopUncle.estateSettlement.paidFromShop, 0);
  assert.equal(S.loanSettlements.ev_family_uncle_investment.how, 'estate_settlement');
  assert.equal(loanOutstanding(S, 'ev_family_uncle_investment'), false, 'loan ledger closed');
  const j = journalText(S);
  assert.ok(j.includes(`Your uncle ${uncle.firstName}'s estate settled your ${formatMoney(amount, 'egy')} stake`), 'journal names parties and amount: ' + j);
  const before = JSON.stringify(S);
  handleNpcDeath(S, uncle);
  assert.equal(settleShopUncleEstate(S, uncle), null, 'no second settlement');
  assert.equal(JSON.stringify(S), before, 'death replay changes nothing');
}

// Savings cover part; the heir taking the shop buys out the rest.
{
  const { S, uncle, amount } = invested();
  const widow = createPerson(S, { firstName: 'Widowheir', gender: 'f', age: 60, role: 'in-law', relationLabel: 'Aunt by marriage' });
  S.people[widow.id] = widow;
  uncle.spouseId = widow.id; uncle.spouseIds = [widow.id];
  uncle.career.savingsLocal = Math.floor(amount / 3);
  const cash = S.money.cash;
  handleNpcDeath(S, uncle);
  assert.equal(S.money.cash - cash, amount, 'full stake returned');
  assert.equal(uncle.career.savingsLocal, 0, 'estate savings spent first');
  assert.equal(S.extendedKin.shopUncle.estateSettlement.paidFromEstate, Math.floor(amount / 3));
  assert.equal(S.extendedKin.shopUncle.estateSettlement.paidFromShop, amount - Math.floor(amount / 3));
  assert.deepEqual(S.extendedKin.shopUncle.estateSettlement.heirIds, [widow.id]);
  assert.equal(S.extendedKin.shopUncle.outcome, 'bought out by his heirs after his death');
  const j = journalText(S);
  assert.ok(j.includes('Widowheir') && j.includes(formatMoney(amount, 'egy')), 'journal names heir and amount: ' + j);
}

// No savings, no heir on record: the shop is sold with the estate.
{
  const { S, uncle, amount } = invested();
  uncle.career.savingsLocal = 0;
  const cash = S.money.cash;
  handleNpcDeath(S, uncle);
  assert.equal(S.money.cash - cash, amount, 'stake settled from the shop sale');
  assert.equal(S.extendedKin.shopUncle.estateSettlement.paidFromShop, amount);
  assert.ok(journalText(S).includes('shop was sold with his estate'), 'journal says where it came from');
}

// Stake already settled while he lived: his death pays nothing again.
{
  const { S, uncle, amount } = invested();
  S.extendedKin.shopUncle.outcome = 'bought out at a profit';
  S.extendedKin.shopUncle.returned = amount + 100;
  S.extendedKin.shopUncle.settledYear = 2026;
  uncle.career.savingsLocal = amount * 2;
  const cash = S.money.cash;
  handleNpcDeath(S, uncle);
  assert.equal(S.money.cash, cash, 'no second payout');
  assert.equal(uncle.career.savingsLocal, amount * 2, 'estate untouched');
  assert.equal(S.extendedKin.shopUncle.outcome, 'bought out at a profit', 'record unchanged');
}

console.log('PASS shop-uncle-estate-settlement');
