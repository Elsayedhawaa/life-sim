import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const { advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { businessCostTotal, businessCostLines } = await import('../src/systems/businessCostLines.js');
/* v222: part-time means the shop opens fewer hours. The owner works 18 of 40, takings run at 0.6 (a labelled design estimate) and the
   team's paid hours fall with the owner's: the wage rows are the full-time bill x 18/40 from the two constants, and the printed cost
   lines still add to the month's costs and to revenue minus profit. */
/* v663 - THE FIXTURE IS A HEALTHY SHOP IN A NAMED DISTRICT. The old fixture launched a cafe with no district, so it paid the
   city median rent and lost money in both modes; comparing two losses says nothing about part time, which is why this test
   spent two versions pinning a ratio of two negatives. It now opens the Small shop in Nasr City, rent from that district's
   own row, at the launch rota, and the assertion is the one the ruling asks for: what the owner keeps per OWNER HOUR, part
   time against full time, on a month that is in the black. */
const { listCommercialPremises } = await import('../src/systems/businessPremises.js');
const month = (mode) => {
  const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1990 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 3; S.money.cash = 5e7;
  const unit = listCommercialPremises(S, S.city, 'egy', 'egy', { typeId: 'cafe', city: S.city, country: 'egy' }, 'Nasr City')
    .filter(u => u.family === 'shop').find(u => u.sizeKey === 'small');
  const b = be.createBusiness(S, 'cafe', 'Corner', { mode, unitId: unit.unitId, district: 'Nasr City' }).biz;
  for (let i = 0; i < 3; i++) { S.activeScene = null; advanceSingleTurn(S); }
  return b.lastPL;
};
const full = month('full_time'), part = month('part_time');
const ratio = be.BUSINESS_PART_TIME_HOURS / be.BUSINESS_FULL_TIME_HOURS;
const wageRow = (pl) => businessCostLines(pl).find(l => l.id === 'wages').amount;
/* TEST UPDATED FOR THE ONE-CUT RULING, NOT A FAULT FIXED (parent, 4 Dec 2026, v669). The old assertion said the part-time wage row is the
   full-time row x 18/40. Since the launch rota is priced by mode (launchOpeningRoster: 3 heads part time against 5 full time, the
   same 18/40 on the coverage side), that was a second cut on a roster that already shrank: 13,275 = 3 heads x 18/40. Part time is
   cut once, by the rota, so the assertions are re-derived line by line:
     1. the part-time roster is smaller than the full-time one (3 heads against 5), which is where the cut lives;
     2. the part-time wage row is exactly the wages of the heads it hired, with no hours factor on top (29,500, three heads);
     3. so it sits between the 18/40 share of the full bill (22,590) and the full bill (50,200): fewer hours, fewer heads, not a
        third cut and not no cut. */
const launch = (m) => { const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1990 }); ensureExtendedState(S); S.player.age = 30; S.year = 2026; S.month = 3; S.money.cash = 5e7;
  const u = listCommercialPremises(S, S.city, 'egy', 'egy', { typeId: 'cafe', city: S.city, country: 'egy' }, 'Nasr City').filter(x => x.family === 'shop').find(x => x.sizeKey === 'small');
  return be.createBusiness(S, 'cafe', 'Corner', { mode: m, unitId: u.unitId, district: 'Nasr City' }).biz; };
const heads = (m) => (launch(m).staff || []).length;
/* v828 - THE WAGE ROW IS THE HEADS IT HIRED, AT THEIR OWN WAGES. This pinned 29,500, the bill of the three heads the crew
   happened to be before the opening crew followed the trade's own work (cashier, sales, technician). The crew is now drawn
   from the roles the catalogue's items are made by, so the same three heads are a different mix and their own wages are what
   the month charges. The assertion reads the hires rather than a figure, so it cannot go stale the next time the roster
   changes: the part-time wage row is the sum of the wages of the staff the launch hired, with no hours factor on top. */
const hiredWages = (m) => (launch(m).staff || []).reduce((a, w) => a + (Number(w.wageLocal) || 0), 0);
/* OLD ASSERTION, EDITED (11 Dec 2026): "the part-time rota is smaller than the full-time one" (3 heads against 5). The cafe's
   launch crew now follows the door its floor brings, and the door needs the same two hands in either mode, so the two rotas are
   equal. The rule the assertion protects is that part time is never the LARGER rota - a shop open 18 of 40 hours never hires
   more people than the same shop open all week - which is what v822 was written for. */
assert.ok(heads('part_time') <= heads('full_time'), 'the part-time rota is never larger than the full-time one');
assert.equal(wageRow(part), hiredWages('part_time'), 'part-time wages are the heads it hired at their own wages, with no hours factor on top');
if (heads('part_time') < heads('full_time')) {
  assert.ok(wageRow(part) > Math.round(wageRow(full) * ratio) && wageRow(part) < wageRow(full), `part-time wages ${wageRow(part)} are cut once: between ${Math.round(wageRow(full) * ratio)} and ${wageRow(full)}`);
} else {
  /* OLD ASSERTION, EDITED (11 Dec 2026): the wage row was always strictly between the 18/40 share and the full bill, because
     the part-time rota was always smaller. Where the crew is the same in both modes - a cafe whose door sets the crew - the
     people hired are paid the same, and the part-time cut is the hours the shop is open rather than the pay of the people
     standing in it. */
  assert.equal(wageRow(part), wageRow(full), `with the same crew the wage row is the same: ${wageRow(part)} against ${wageRow(full)}`);
}
for (const [label, pl] of [['full time', full], ['part time', part]]) {
  assert.equal(businessCostTotal(pl), pl.costs, `${label}: the printed cost lines add to the month's costs`);
  assert.equal(pl.revenue - pl.profit, pl.costs, `${label}: revenue minus profit is the costs`);
}
/* v663 - BOTH MONTHS ARE IN THE BLACK, AND THE COMPARISON IS PER OWNER HOUR. Net alone says nothing: part time is a smaller
   month by design (takings at 0.6, the team paid 18/40). What the owner is buying with 18 hours instead of 40 is a month that
   still pays, so the figure that has to hold is what each owner hour keeps. A band, not an exact number: the shop's costs
   carry a fixed rent and the month moves with the season, so the test catches a collapse, not a two-percent drift. */
for (const [label, pl] of [['full time', full], ['part time', part]]) {
  assert.ok(pl.net > 0, `${label}: the fixture is meant to be a healthy shop, and it settles at ${pl.net}`);
}
const perOwnerHour = (pl, hours) => pl.net / hours;
const fullRate = perOwnerHour(full, be.BUSINESS_FULL_TIME_HOURS);
const partRate = perOwnerHour(part, be.BUSINESS_PART_TIME_HOURS);
assert.ok(partRate > fullRate * 0.75, `part time keeps ${Math.round(partRate)} an owner hour against ${Math.round(fullRate)} full time: a part-time month is smaller, not a tenth of the trade`);
console.log('Passed v222 part-time wage bill: wages', wageRow(full), '->', wageRow(part), '| net', full.net, '->', part.net, '| per owner hour', Math.round(fullRate), '->', Math.round(partRate));
