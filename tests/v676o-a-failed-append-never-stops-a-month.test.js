/* v676o condition 1: the history entry can fail and the month still closes. lastMonthSummary is written, the turn finishes, and
   the failure is counted, not raised. Forced three ways: the build throws (unit), the store write throws inside a real roll,
   and the build throws inside a real roll. Each real roll is compared with a control roll on an identical load. */
import assert from 'node:assert/strict';
import { gl, hs, openSave, closeScene } from './fixtures/v676o-his-save.mjs';

/* the control: a clean roll of his save */
const control = openSave(); closeScene(control);
gl.advanceSingleTurn(control);
assert.equal(control.money.householdStatementFailures, 0, 'the control roll fails nothing');
assert.equal(hs.heldStatements(control).length, 1, 'the control roll holds its month');
const closed = (S) => ({ month: S.month, year: S.year, cash: S.money.cash, savings: S.money.savings, summary: JSON.stringify(S.money.lastMonthSummary) });

/* 1. the build throws: nothing is stored, the failure is counted, the state is otherwise untouched */
{
  const S = openSave(); closeScene(S);
  const before = JSON.stringify(S.money.householdStatements);
  const ok = hs.recordHouseholdStatement(S, () => { throw new Error('forced'); });
  assert.equal(ok, false, 'it reports failure instead of throwing');
  assert.equal(S.money.householdStatementFailures, 1, 'and counts it');
  assert.equal(JSON.stringify(S.money.householdStatements), before, 'nothing half-written');
  const ok2 = hs.recordHouseholdStatement(S, () => ({ month: 6, year: 1998, country: 'egy', junk: true }));
  assert.equal(ok2, false, 'a statement that is not storable is refused the same way');
  assert.equal(S.money.householdStatementFailures, 2);
}

/* 2. the store throws inside a real roll: the property cannot be assigned */
{
  const S = openSave(); closeScene(S);
  Object.defineProperty(S.money, 'householdStatements', { value: [], writable: false, configurable: true, enumerable: true });
  let threw = null;
  try { gl.advanceSingleTurn(S); } catch (e) { threw = e; }
  assert.equal(threw, null, 'the turn does not throw because the store did');
  assert.deepEqual(closed(S), closed(control), 'the month closed exactly as it does on a clean roll: same month, cash, savings and lastMonthSummary');
  assert.equal(S.money.householdStatementFailures, 1, 'the failure is counted once');
  assert.equal(S.money.householdStatements.length, 0, 'and no entry was written');
}

/* 3. the build throws inside a real roll: the school fee list is read only by the statement build */
{
  const S = openSave(); closeScene(S);
  S.education = S.education || {};
  let reads = 0;
  Object.defineProperty(S.education, 'feeCharges', { get() { reads += 1; throw new Error('forced inside the build'); }, set() {}, configurable: true, enumerable: false });
  let threw = null;
  try { gl.advanceSingleTurn(S); } catch (e) { threw = e; }
  assert.equal(threw, null, 'the turn does not throw because the build did');
  assert.ok(reads > 0, 'the forced failure was actually reached');
  assert.deepEqual(closed(S), closed(control), 'the month closed exactly as it does on a clean roll');
  assert.equal(S.money.householdStatementFailures, 1);
}
console.log('a failed append never stops a month (build throws, store throws, both inside a real roll)');
