import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { businessCostTotal, businessCostLines } = await import('../src/systems/businessCostLines.js');
/* v222: part-time means the shop opens fewer hours. The owner works 18 of 40, takings run at 0.6 (a labelled design estimate) and the
   team's paid hours fall with the owner's: the wage rows are the full-time bill x 18/40 from the two constants, and the printed cost
   lines still add to the month's costs and to revenue minus profit. */
const month = (mode) => {
  const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1990 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 3; S.money.cash = 5e7;
  const b = be.createBusiness(S, 'cafe', 'Corner', { mode }).biz;
  for (let i = 0; i < 3; i++) { S.activeScene = null; advanceSingleTurn(S); }
  return b.lastPL;
};
const full = month('full_time'), part = month('part_time');
const ratio = be.BUSINESS_PART_TIME_HOURS / be.BUSINESS_FULL_TIME_HOURS;
const wageRow = (pl) => businessCostLines(pl).find(l => l.id === 'wages').amount;
assert.ok(Math.abs(wageRow(part) - Math.round(wageRow(full) * ratio)) <= 1, `part-time wage row ${wageRow(part)} is ${wageRow(full)} x ${ratio}`);
for (const [label, pl] of [['full time', full], ['part time', part]]) {
  assert.equal(businessCostTotal(pl), pl.costs, `${label}: the printed cost lines add to the month's costs`);
  assert.equal(pl.revenue - pl.profit, pl.costs, `${label}: revenue minus profit is the costs`);
}
assert.ok(part.net > full.net * 0.4, `part-time net ${part.net} against full-time ${full.net}: the owner works fewer hours, the team is paid for fewer, the shop does not collapse to a tenth`);
console.log('Passed v222 part-time wage bill: wages', wageRow(full), '->', wageRow(part), '| net', full.net, '->', part.net);
