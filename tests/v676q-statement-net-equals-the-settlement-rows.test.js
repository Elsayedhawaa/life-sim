/* v676q: for every held month, the stored statement net equals the sum of the cash rows the settlement wrote for that month.
   Asserted in four runs that differ only in what the player does after the roll, so the check does not depend on the case:
   nothing, zakat, a plain purchase, a tenant's deposit returned. Everything the player does keeps its true month. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gl, hs, docs, openSave, closeScene } from './fixtures/v676o-his-save.mjs';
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
  gl.advanceSingleTurn(S); closeScene(S);
  const stampedBefore = `${S.month}/${S.year}`;
  const ledgerBefore = S.ledger.length;
  act(S);
  const acted = S.ledger.slice(0, S.ledger.length - ledgerBefore);
  for (const r of acted) { assert.equal(`${r.month}/${r.year}`, stampedBefore, `${name}: the row keeps the month it happened in`); assert.notEqual(r.settlement, true, `${name}: a row the player caused is never tagged`); }
  gl.advanceSingleTurn(S); closeScene(S);
  const held = hs.heldStatements(S);
  assert.equal(held.length, 2, name);
  for (const st of held) {
    assert.equal(schema.settlementCashNet(S, st.month, st.year), st.netTotal, `${name}: ${st.month}/${st.year} statement net equals its settlement rows`);
  }
}
/* the real refund in July (a tenant leaves in the roll) is untagged and the invariant still holds: the case that was off by 76,091 */
{
  const S = openSave(); gl.advanceSingleTurn(S); closeScene(S); gl.advanceSingleTurn(S); closeScene(S);
  const refund = S.ledger.find(r => r.account === 'cash' && /^Deposit returned/.test(r.label));
  assert.ok(refund && refund.settlement !== true, 'the real deposit refund is in the ledger and is not a settlement row');
  assert.equal(schema.settlementCashNet(S, 7, 1998), hs.findHeldStatement(S, 7, 1998).netTotal);
}
/* a save from before the tag: no row carries it, so the month is "not known", never a zero to compare a statement against */
{
  const S = openSave(); gl.advanceSingleTurn(S); closeScene(S);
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
  const S = openSave(); gl.advanceSingleTurn(S); closeScene(S); gl.advanceSingleTurn(S); closeScene(S);
  const LINE = 'Payments you made during the month, and deposits returned, are in the ledger, not on this statement.';
  assert.equal((views.renderStatementWithHistoryHtml(S, { stmtMonth: '6/1998' }).match(/are in the ledger, not on this statement/g) || []).length, 1);
  assert.ok(views.renderStatementWithHistoryHtml(S, { stmtMonth: '6/1998' }).includes(LINE));
  assert.ok(!views.renderStatementWithHistoryHtml(S, {}).includes('not on this statement'), 'not under the latest month');
}
console.log('v676q statement net equals the settlement rows: ok');
