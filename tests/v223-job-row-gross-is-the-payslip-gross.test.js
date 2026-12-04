import assert from 'node:assert/strict';
/* v223 - THE "THE JOB" ROW PRINTS THE PAYSLIP'S GROSS. salaryCauseRows printed job.monthlyGross, the stored contract figure, beside a payslip
   whose gross is salaryNetFor(S).gross: overtime added (25,000 against 29,219), a legal-floor repair (300 against 7,000). Same card, two
   grosses. The row now reads the payslip's own figure. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { salaryCauseRows } = await import('../src/systems/causeChains.js');
const { salaryNetFor } = await import('../src/systems/moneyTruth.js');
const { formatMoney } = await import('../src/data/countries.js');
const row = (mode, gross) => {
  const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 2026; S.month = 3;
  S.career.employed = true;
  S.career.job = { id: 'j1', employer: 'Vodafone Egypt', title: 'Advisor', track: 'tech', monthlyGross: gross, startYear: 2020, payIndexYear: 2020, performance: 68, workMode: mode, weeklyHours: 40 };
  return { S, text: salaryCauseRows(S)[0].detail, slip: salaryNetFor(S) };
};
for (const [name, mode, gross] of [['plain', 'normal', 25000], ['overtime', 'overtime', 25000], ['stored below the legal floor', 'normal', 300]]) {
  const { S, text, slip } = row(mode, gross);
  assert.ok(text.includes(`Your gross pay is ${formatMoney(slip.gross, S.country)} a month.`), `${name}: the row prints the payslip gross ${slip.gross}: ${text}`);
}
assert.notEqual(row('overtime', 25000).slip.gross, 25000, 'the overtime case does differ from the contract figure');
assert.notEqual(row('normal', 300).slip.gross, 300, 'the floor case does differ from the stored figure');
console.log('Passed v223 job row gross is the payslip gross');
