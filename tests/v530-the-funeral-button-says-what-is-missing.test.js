// v530: the Contribute button on the funeral card is disabled with a reason that names the amount short and whether savings cover it.
// The estate sentence no longer says the share is "paid when you settle the funeral" (under fixed shares it is yours either way).
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buildBereavementScene } from '../src/systems/soulEngine.js';
const mk = (cash, savings) => {
  const S = createNewLifeState({ country: 'usa', seed: 2 }); ensureExtendedState(S);
  S.money.cash = cash; S.money.savings = savings;
  const p = S.people[S.relations.fatherId]; p.alive = false; p.career.savingsLocal = 600;
  return { S, sc: buildBereavementScene(S, { personId: p.id, year: S.year, funeralShare: 1500, country: 'usa', estateCountry: 'usa', inheritedAmount: 300 }) };
};
let { S, sc } = mk(1000, 5000);
const c = sc.choices[0];
assert.equal(c.available(S), false);
let why = c.lockReason(S);
assert.match(why, /1,000/); assert.match(why, /1,500/); assert.match(why, /500 USD short/); assert.match(why, /savings cover it/i);
({ S, sc } = mk(1000, 100));
why = sc.choices[0].lockReason(S);
assert.match(why, /500 USD short/); assert.doesNotMatch(why, /savings/i, 'savings that cannot cover it are not offered');
({ S, sc } = mk(5000, 0));
assert.equal(sc.choices[0].available(S), true);
assert.match(sc.text, /It is yours whether or not you contribute to the funeral\./);
assert.doesNotMatch(sc.text, /paid when you settle/);
console.log('v530 ok');
