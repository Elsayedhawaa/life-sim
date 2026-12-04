/* The At Stake line on a loan ended "Or foreclose on a home." on a business debt. The wording must follow what
   settleHouseholdMonth really does to that loan: run the engine and compare. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { computeStakes } = await import('../src/systems/progressEngine.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
function fresh() {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 0; S.money.savings = 0; S.money.loans = []; S.housing.properties = [];
  return S;
}
const loanStake = (S, label) => computeStakes(S).find(x => x.section === 'Money' && x.title.startsWith(label));
const missThree = (S) => { for (let i = 0; i < 3; i++) { S.month = (S.month % 12) + 1; settleHouseholdMonth(S); } };

/* 1. a business-exit shortfall: three misses really do send it to collections, so the line says collections and says nothing of a home */
let S = fresh();
S.money.loans.push({ id: 'loan_x', label: 'Business exit shortfall: Cafe', balance: 99941, monthlyPayment: 19990, annualRate: 0, remainingMonths: 6, country: 'egy', missedMonths: 0, purpose: 'business_exit' });
let line = loanStake(S, 'Business exit shortfall').consequence;
assert.ok(!/foreclose|home/i.test(line), 'no home on a business debt: ' + line);
assert.ok(/collections/.test(line), 'the line names what happens at three misses: ' + line);
missThree(S);
assert.ok(S.money.loans[0].inCollections, 'the engine did send it to collections after three misses');
/* 2. once in collections the line says that is where it is, and that nothing more is added */
line = loanStake(S, 'Business exit shortfall').consequence;
assert.ok(/Already in collections/.test(line) && !/Miss one payment/.test(line), 'a debt already in collections no longer warns of the chain: ' + line);
/* 3. a car loan: the engine takes the car, and the line says so */
S = fresh();
S.cars = [{ id: 'car_1', name: 'Fiat 128', valueLocal: 80000 }];
S.money.loans.push({ id: 'loan_c', label: 'Auto Loan: Fiat 128', balance: 90000, monthlyPayment: 9000, annualRate: 0.1, remainingMonths: 12, country: 'egy', missedMonths: 0, assetKind: 'car', carId: 'car_1' });
line = loanStake(S, 'Auto Loan').consequence;
assert.ok(/repossesses the car/.test(line) && !/foreclose/i.test(line), line);
missThree(S);
assert.equal(S.cars.length, 0, 'the engine repossessed the car');
console.log('v223 T9a: the loan consequence follows the engine - OK');
