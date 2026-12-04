/* The payslip line names the employer and the job in plain words. It carries no internal field (the year pay was last indexed) and no bracket. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { financeSalaryLine } = await import('../src/systems/moneyTruth.js');
const run = (job) => {
  const S = createNewLifeState({ seed: 777, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
  ensureExtendedState(S); S.year = 2026; S.month = 1; S.player.age = 35; S.money.cash = 5_000_000;
  S.career.employed = true; S.career.job = { monthlyGross: 100000, employer: 'Test Bank', title: 'Clerk', track: 'finance', workMode: 'standard', payIndexYear: 2019, ...job };
  settleHouseholdMonth(S);
  return { S, label: ((S.ledger || []).find(l => /Test Bank/.test(l.label || ''))?.label || '').replace(/ \(\d+\/\d+\)$/, '') };
};
const a = run({});
assert.equal(a.label, 'Pay from Test Bank, where you work as Clerk', a.label);
assert.ok(!/2019|\(|\)|\[|\]/.test(a.label), 'no index year, no brackets');
assert.equal(financeSalaryLine(a.S)?.label, a.label, 'the Finance tab reads the same line');
const g = run({ track: 'aviation', title: 'First Officer', actionState: { licence: { medicalDueYear: 2020 } } });
assert.equal(g.label, 'Pay from Test Bank, where you work as First Officer, on ground duty at half base pay', g.label);
console.log('payslip line plain words ok');
