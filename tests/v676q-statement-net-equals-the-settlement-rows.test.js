/* v676q: for every held month, the stored statement net equals the sum of the cash rows the settlement wrote for that month.
   Asserted in four runs that differ only in what the player does after the roll, so the check does not depend on the case:
   nothing, zakat, a plain purchase, a tenant's deposit returned. Everything the player does keeps its true month. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gl, hs, docs, openSave, closeScene, answerRenewals } from './fixtures/v676o-his-save.mjs';
const schema = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const views = await import('../src/ui/views.js');

const runs = {
  'control, nothing after the roll': () => {},
  'zakat paid after the roll': (S) => { assert.equal(cls.payAnnualZakat(S).ok, true); },
  'a plain purchase after the roll': (S) => { schema.walletMove(S, -1000, 'Bought a phone', 'shopping'); },
  'a tenant deposit returned after the roll': (S) => { schema.walletMove(S, -76091, 'Deposit returned to a tenant. Test Flat', 'tenant_deposit'); }
};
for (const [name, act] of Object.entries(runs)) {
  const S = openSave();
  /* the opening decision is answered first: with a renewal pending the advance does not move the month (v676t), so it is spent on
     the answer, not on a month */
  gl.advanceSingleTurn(S); await answerRenewals(S); closeScene(S);
  const stampedBefore = `${S.month}/${S.year}`;
  const ledgerBefore = S.ledger.length;
  act(S);
  const acted = S.ledger.slice(0, S.ledger.length - ledgerBefore);
  for (const r of acted) { assert.equal(`${r.month}/${r.year}`, stampedBefore, `${name}: the row keeps the month it happened in`); assert.notEqual(r.settlement, true, `${name}: a row the player caused is never tagged`); }
  /* two months that actually run: each advance answers what it opens, so both months close and hold a statement */
  gl.advanceSingleTurn(S); await answerRenewals(S); closeScene(S);
  gl.advanceSingleTurn(S); await answerRenewals(S); closeScene(S);
  const held = hs.heldStatements(S);
  assert.equal(held.length, 2, name);
  for (const st of held) {
    assert.equal(schema.settlementCashNet(S, st.month, st.year), st.netTotal, `${name}: ${st.month}/${st.year} statement net equals its settlement rows`);
  }
}
/* v676x - TWO GUARDS ON THE THING THAT WORRIED HIM. First: while a decision is open the month does not advance - the roll waits,
   it does not spend the month. Second: the month that does run holds its statement once and only once, and its net still equals
   its rows. (v676t makes a standing renewal hold the month, so a fixture that did not answer it never moved the month at all:
   that is why this file counted one statement where it expected two.) */
{
  const S = openSave();
  const before = `${S.month}/${S.year}`;
  assert.ok(S.activeScene && S.activeScene.choices && S.activeScene.choices.length, 'the save opens with a decision pending');
  gl.advanceSingleTurn(S);
  assert.equal(`${S.month}/${S.year}`, before, 'an advance with a decision pending does not move the month');
  assert.equal(hs.heldStatements(S).length, 0, 'and it holds no statement for a month that did not happen');
  await answerRenewals(S);
  /* a month runs when the decisions it opens are answered, so advance until the month actually moves */
  for (let i = 0; i < 6 && `${S.month}/${S.year}` === before; i += 1) { gl.advanceSingleTurn(S); await answerRenewals(S); closeScene(S); }
  assert.notEqual(`${S.month}/${S.year}`, before, 'the month moves once its decisions are answered');
  const held = hs.heldStatements(S);
  const thisMonth = held.filter(st => st.month === S.month && st.year === S.year);
  assert.equal(thisMonth.length, 1, 'the month that ran holds its statement once: ' + JSON.stringify(held.map(st => `${st.month}/${st.year}`)));
  assert.equal(schema.settlementCashNet(S, thisMonth[0].month, thisMonth[0].year), thisMonth[0].netTotal, 'and its net equals its settlement rows');
}
/* the real refund in July (a tenant leaves in the roll) is untagged and the invariant still holds: the case that was off by 76,091 */
{
  const S = openSave();
  /* the tenant who leaves in the roll leaves because the renewal went unanswered - that is the engine's own path, so this case
     answers nothing and lets the months run. */
  for (let i = 0; i < 3; i += 1) { gl.advanceSingleTurn(S); closeScene(S); }
  const refund = S.ledger.find(r => r.account === 'cash' && /^Deposit returned/.test(r.label));
  assert.ok(refund && refund.settlement !== true, 'the real deposit refund is in the ledger and is not a settlement row');
  /* the refund's own month, not a hard-coded 7/1998: with a renewal holding the month (v676t) the tenant leaves a month later than
     the old fixture assumed, and the invariant is about the month the row belongs to, not about which month that is. */
  const st = hs.findHeldStatement(S, refund.month, refund.year);
  assert.ok(st, 'the month the refund belongs to holds a statement: ' + refund.month + '/' + refund.year);
  assert.equal(schema.settlementCashNet(S, refund.month, refund.year), st.netTotal, 'and its net equals its rows');
}
/* a save from before the tag: no row carries it, so the month is "not known", never a zero to compare a statement against */
{
  const S = openSave(); gl.advanceSingleTurn(S); await answerRenewals(S); closeScene(S);
  for (const r of S.ledger) delete r.settlement;
  assert.equal(schema.settlementCashNet(S, 6, 1998), null, 'untagged rows are not known, not zero');
  assert.equal(schema.settlementCashNet(S, 1, 1990), null, 'a month with no rows is not known either');
}
/* one writer: the tag is set in schema.js alone, and only economyEngine opens the settlement */
{
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]).filter(f => f.endsWith('.js'));
  const files = walk(new URL('../src', import.meta.url).pathname);
  const setters = files.filter(f => /settlement\s*:\s*true/.test(readFileSync(f, 'utf8'))).map(f => f.split('/src/')[1]);
  assert.deepEqual(setters, ['core/schema.js'], 'only recordLedgerEntry writes the tag');
  const openers = files.filter(f => /runSettlementLedger\s*\(/.test(readFileSync(f, 'utf8'))).map(f => f.split('/src/')[1]).sort();
  assert.deepEqual(openers, ['core/schema.js', 'systems/economyEngine.js'], 'only settleHouseholdMonth opens the settlement');
}
/* the one plain line sits under a held month and never under the latest */
{
  /* three answered advances: with a renewal holding the opening month (v676t) it takes one more to have a held month behind the
     latest, which is what "under a held month, never under the latest" is about */
  const S = openSave();
  for (let i = 0; i < 3; i += 1) { gl.advanceSingleTurn(S); await answerRenewals(S); closeScene(S); }
  const LINE = 'Payments you made during the month, and deposits returned, are in the ledger, not on this statement.';
  /* the held month, not a hard-coded 6/1998: with a renewal holding the month (v676t) the first month that runs is not always June */
  const heldMonth = hs.heldStatements(S)[0];
  const stmtMonth = `${heldMonth.month}/${heldMonth.year}`;
  assert.equal((views.renderStatementWithHistoryHtml(S, { stmtMonth }).match(/are in the ledger, not on this statement/g) || []).length, 1);
  assert.ok(views.renderStatementWithHistoryHtml(S, { stmtMonth }).includes(LINE));
  assert.ok(!views.renderStatementWithHistoryHtml(S, {}).includes('not on this statement'), 'not under the latest month');
}
console.log('v676q statement net equals the settlement rows: ok');
