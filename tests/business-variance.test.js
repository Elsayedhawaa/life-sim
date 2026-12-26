import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { shelfOrder, catalogItemIds } from '../src/systems/businessCatalog.js';
import { seasonVector, seasonName, varianceFor, weatherFor, weatherRoll, SEASON, WEATHER, VARIANCE_CAP } from '../src/data/seasonCalendar.js';
import { ramadanDaysByMonth, eidDate } from '../src/data/ramadanDates.js';
import { ILLNESS, BAD_BATCH } from '../src/data/shopMishaps.js';

/* Variance, stage one: the year has a shape and a month has a sky. Both are one multiplier on the people past the door, so
   nothing is added to takings, and each one's screen line is the month replayed without it, measured, not asserted. */

/* The index has to average to one, or every shop in the game slowly drifts. Checked across the years that matter: the
   calendar moves, so a fixed table cannot be trusted to average out on its own. */
for (const y of [1997, 1998, 1999, 2001, 2010, 2026, 2030]) {
  const v = seasonVector(y);
  const mean = v.reduce((a, x) => a + x, 0) / 12;
  assert.ok(Math.abs(mean - 1) < 1e-6, `season ${y} averages ${mean}`);
  assert.equal(v.length, 12);
}
/* Ramadan is placed by the calendar, not by a month number: 1998 opens in January and Eid falls on the 30th, so January is
   the dipped month and it is named. A year whose Ramadan never touches a month must leave that month at the plain season. */
assert.equal(seasonName(1998, 1), 'Ramadan');
assert.ok(seasonVector(1998)[0] < 0.95, 'January 1998 carries the Ramadan dip');
assert.ok(ramadanDaysByMonth(1998)[0] >= 20);
assert.equal(eidDate(1998).month, 1);
assert.equal(seasonName(1998, 6), 'Season');
/* the shape itself, with no Ramadan and no Eid, is what normalisation returns to */
{
  const keep = { base: { ...SEASON.base }, dip: SEASON.ramadanDip, lift: SEASON.eidLift };
  try {
    for (let m = 1; m <= 12; m++) SEASON.base[m] = 1; SEASON.ramadanDip = 0; SEASON.eidLift = 0;
    for (const y of [1997, 1998, 2026]) for (const f of seasonVector(y)) assert.ok(Math.abs(f - 1) < 1e-9, 'a flat table is flat');
  } finally { for (let m = 1; m <= 12; m++) SEASON.base[m] = keep.base[m]; SEASON.ramadanDip = keep.dip; SEASON.eidLift = keep.lift; }
}
/* The sky is rolled from its own deck: same life, same business, same month, same weather, and the game's random stream is
   never touched, so a month's luck is not spent on whether it rained. */
{
  const s = createNewLifeState({ country: 'egy', seed: 991 }); ensureExtendedState(s);
  s.year = 2026; s.month = 7;
  const biz = { id: 'biz_x' };
  const before = s.rngState;
  assert.equal(weatherRoll(s, biz), weatherRoll(s, biz));
  assert.equal(s.rngState, before, 'the weather roll does not spend the game stream');
  assert.equal(WEATHER.filter(w => w.months.includes(7)).length, 1, 'one weather cause per month, in its own season');
  for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    s.month = m;
    const w = weatherFor(s, biz);
    if (!w) continue;
    const table = WEATHER.find(x => x.id === w.id);
    assert.ok(table.months.includes(m), `${w.id} cannot happen in month ${m}`);
    assert.ok(w.factor < 1);
  }
  /* one cause out at a time, and the cap holds whatever the table says */
  s.month = 1;
  const both = varianceFor(s, biz);
  assert.ok(both.causes.length >= 1 && both.causes.length <= 2);
  assert.ok(both.mult >= VARIANCE_CAP.low && both.mult <= VARIANCE_CAP.high);
  assert.equal(varianceFor(s, biz, 'season').causes.some(c => c.id === 'season'), false);
  assert.equal(varianceFor(s, biz, 'weather').causes.some(c => c.id !== 'season'), false);
  const sky = both.causes.find(c => c.id !== 'season');
  if (sky) assert.equal(varianceFor(s, biz, sky.id).causes.some(c => c.id === sky.id), false);
  /* Weak16-D repin: a shop outside Egypt used to get no cause at all
     (17 of 18 countries flat all year). It now gets its own country's
     season and sky - a British January is named Winter, not Cairo's
     season - while an unknown country code still gets no cause. */
  const gbr = varianceFor({ ...s, country: 'gbr' }, { ...biz, country: 'gbr' });
  assert.ok(gbr.causes.length >= 1, 'a British shop has a season now');
  assert.equal(gbr.causes[0].label, 'Winter', 'and it is a British winter, not a Cairo season');
  assert.equal(varianceFor({ ...s, country: 'xxx' }, { ...biz, country: 'xxx' }).causes.length, 0,
    'an unknown country still gets no borrowed season');
}
/* THE LINE IS THE REPLAY. A settled month carries its causes and, for each one, the takings difference measured by running
   the same month again with that cause removed. The lines add up to the whole difference, and the state is not disturbed. */
{
  const s = createNewLifeState({ country: 'egy', seed: 4471 }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  createBusiness(s, 'cafe', 'Test cafe', { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = s.career.businesses.find(b => b.typeId === 'cafe');
  biz.retainedCash = 2000000;
  for (const id of catalogItemIds(biz.typeId)) shelfOrder(s, biz, id, 45);
  const clone = () => JSON.parse(JSON.stringify(s));
  const settle = (state, neutralise, month) => {
    /* v615: a flat month is flat of every cause, including the ones that come from inside the shop */
    const keep = { base: { ...SEASON.base }, dip: SEASON.ramadanDip, lift: SEASON.eidLift, chance: WEATHER.map(w => w.chance), ill: ILLNESS.ratePerPersonMonth, batch: BAD_BATCH.chancePerMonth };
    try {
      if (neutralise) { for (let m = 1; m <= 12; m++) SEASON.base[m] = 1; SEASON.ramadanDip = 0; SEASON.eidLift = 0; for (const w of WEATHER) w.chance = 0; ILLNESS.ratePerPersonMonth = 0; BAD_BATCH.chancePerMonth = 0; }
      state.month = month;
      return computeBusinessMonthFull(state, state.career.businesses.find(b => b.typeId === 'cafe'));
    } finally {
      for (let m = 1; m <= 12; m++) SEASON.base[m] = keep.base[m]; SEASON.ramadanDip = keep.dip; SEASON.eidLift = keep.lift;
      WEATHER.forEach((w, i) => { w.chance = keep.chance[i]; });
      ILLNESS.ratePerPersonMonth = keep.ill; BAD_BATCH.chancePerMonth = keep.batch;
    }
  };
  let checked = 0;
  for (let m = 4; m <= 15; m++) {
    const mm = ((m - 1) % 12) + 1, yy = m > 12 ? 2027 : 2026;
    const priced = settle(clone(), false, mm);
    const flat = settle(clone(), true, mm);
    assert.ok(priced.variance && Array.isArray(priced.variance.causes), 'the month names its causes');
    const lines = priced.varianceLines || [];
    for (const l of lines) {
      /* a cause that costs nothing still prints when the event happened (someone off sick on a quiet month); the sky does not */
      if (!l.amountLocal) assert.ok(!l.material, 'a line with no difference is never material');
      assert.equal(typeof l.material, 'boolean');
    }
    /* v615 - A CAUSE CAN BE A TAKINGS CAUSE OR A SPOILAGE CAUSE, and each line is priced on the row it moves. The takings
       lines add up to the takings difference and the spoilage lines to the spoilage difference; a line is never counted
       against the wrong row. */
    const sumT = lines.filter(l => l.measure !== 'spoilage').reduce((a, l) => a + l.amountLocal, 0);
    const sumS = lines.filter(l => l.measure === 'spoilage').reduce((a, l) => a + l.amountLocal, 0);
    assert.equal(sumT, Math.round(priced.revenue) - Math.round(flat.revenue), `month ${mm}: the takings lines add up to the takings`);
    /* A TAKINGS CAUSE ALSO SHIFTS THE WRITE-OFF: the shelf that sells more has less left to expire, so the Spoilage row moves
       without a cause of its own. The spoilage lines account for the spoilage difference apart from that shelf response,
       which is what is left over here and never more than a couple of per cent of the takings difference. */
    const spoilDiff = Math.round(priced.spoilage || 0) - Math.round(flat.spoilage || 0);
    assert.ok(Math.abs(sumS - spoilDiff) <= Math.max(1, Math.round(Math.abs(sumT) * 0.03)),
      `month ${mm}: the spoilage lines add up to the spoilage apart from the shelf's response (${sumS} vs ${spoilDiff})`);
    if (lines.length) checked++;
    /* the same month, priced and unpriced, leaves the life in the same place */
    const a = settle(clone(), false, mm), b = settle(clone(), false, mm);
    assert.deepEqual(a.varianceLines, b.varianceLines, 'pricing is deterministic');
    void yy;
  }
  assert.ok(checked >= 6, 'at least half the months carry a priced cause');
  /* pricing is a replay, not a second month: the shop's own books are the same whether the lines are priced or not */
  const withLines = clone(); settle(withLines, false, 6);
  const withoutLines = clone(); withoutLines.month = 6; computeBusinessMonthFull(withoutLines, withoutLines.career.businesses.find(b => b.typeId === 'cafe'), { varianceOff: 'no cause by that name' });
  delete withLines.rngState; delete withoutLines.rngState;
  withLines.career.businesses.forEach(b => { delete b.lastPL; delete b.history; });
  withoutLines.career.businesses.forEach(b => { delete b.lastPL; delete b.history; });
  assert.deepEqual(withLines.career.businesses, withoutLines.career.businesses, 'pricing does not move the shop');
  console.log('Season averages to one every year, Ramadan lands on the calendar, the sky rolls off its own deck, and every cause line equals a replay without it.');
}
