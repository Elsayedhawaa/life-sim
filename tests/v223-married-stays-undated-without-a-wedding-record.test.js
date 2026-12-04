// v223: a marriage with no wedding record (a bare spouse on the list, or a raw couple with no stage dates) is rebuilt on load
// without a date. It used to be stamped with the month it was rebuilt in, so the Married milestone read "May 1998" on a 1998 save
// and moved with the clock. A real wedding date (a contract's year, a couple's own history) is kept.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, migrateMarriageToCouples } = await import('../src/core/schema.js');
const { evaluateProgress } = await import('../src/systems/progressEngine.js');
const mk = () => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; return S; };
const married = S => (S.progress?.achievements || []).find(a => a && a.id === 'married');
for (const [label, setup] of [
  ['bare spouse', S => { S.relations.spouseIds = ['p_901']; S.marriage.couples = []; S.marriage.contracts = []; }],
  ['raw couple, no dates', S => { S.relations.spouseIds = ['p_901']; S.marriage.contracts = []; S.marriage.couples = [{ id: 'cpl_raw', partners: ['player', 'p_901'], stage: 'married', money: {}, geography: { a: {}, b: {} }, country: 'egy' }]; }],
  ['contract with no year', S => { S.relations.spouseIds = ['p_901']; S.marriage.couples = []; S.marriage.contracts = [{ id: 'k1', spouseId: 'p_901', active: true }]; }],
]) {
  const S = mk(); setup(S); migrateMarriageToCouples(S); evaluateProgress(S);
  let m = married(S); assert.ok(m, label + ': earned');
  assert.equal(m.year, null, label + ': undated, not ' + m.year); assert.equal(m.month, null, label + ': no month');
  S.month = 6; migrateMarriageToCouples(S); evaluateProgress(S);
  assert.equal(married(S).year, null, label + ': still undated after the next month');
}
{ const S = mk(); S.relations.spouseIds = ['p_901']; S.marriage.couples = []; S.marriage.contracts = [{ id: 'k1', spouseId: 'p_901', active: true, year: 1994, month: 8 }];
  migrateMarriageToCouples(S); evaluateProgress(S); const m = married(S);
  assert.deepEqual([m.year, m.month], [1994, 8], 'a contract that holds the year dates the wedding by it'); }
console.log('v223 married stays undated without a wedding record - OK');
