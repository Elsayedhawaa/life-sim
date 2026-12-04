import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { shelfOrder, catalogItemIds, counterRolesFor } from '../src/systems/businessCatalog.js';
import { ILLNESS, BAD_BATCH, mishapRoll, mishapsFor } from '../src/data/shopMishaps.js';

/* What goes wrong inside the shop: a person off the rota, and a bad batch on the shelf. Both move an input the month already
   reads - the counter's hours, the shelf's spoilage rate - so nothing is added to takings, and each line is the month
   replayed with that cause switched off. The numbers in ILLNESS and BAD_BATCH are proposals, not research, and the test
   asserts the mechanism rather than the size. */

function setup(staff, managed = false) {
  const s = createNewLifeState({ country: 'egy', seed: 771 }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  createBusiness(s, 'cafe', 'Test cafe', { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = s.career.businesses.find(b => b.typeId === 'cafe');
  biz.retainedCash = 2000000;
  biz.staff = [];
  for (const [role, n] of Object.entries(staff)) for (let i = 0; i < n; i++) biz.staff.push({ id: role + i, name: role + i, role, skill: 70, wageLocal: 3000, morale: 80 });
  /* the shop is busy enough that the counter is what stops the month, which is the case a sick rota has to hurt */
  biz.monthlyRev = 4e6;
  /* v656: the door of a shop launched now is the anchor for its heads, which one barista cannot be stopped by. A signed contract is the one lift allowed above that ceiling, bounded by the rota limit (parent ruling 4 Dec 2026), so the fixture signs one large enough that the counter binds; the test below still asserts chain.limit is 'service' */
  if (managed) { biz.standingClient = { mult: 40, fromIdx: 0, untilIdx: 1e9 }; biz.manager = { name: 'Test manager', skill: 70, wage: 5000, loyalty: 60, policy: 'safe' }; biz.ownerManaged = false; biz.ownerHoursPerWeek = 0; }
  for (const id of catalogItemIds(biz.typeId)) shelfOrder(s, biz, id, 45);
  return { s, biz };
}
const withRates = (fn, ill, cap, batch) => {
  const keep = { ill: ILLNESS.ratePerPersonMonth, cap: ILLNESS.maxPeople, batch: BAD_BATCH.chancePerMonth };
  try { ILLNESS.ratePerPersonMonth = ill; ILLNESS.maxPeople = cap; BAD_BATCH.chancePerMonth = batch; return fn(); }
  finally { ILLNESS.ratePerPersonMonth = keep.ill; ILLNESS.maxPeople = keep.cap; BAD_BATCH.chancePerMonth = keep.batch; }
};
const month = (s, biz, m = 4) => { s.month = m; biz.rngLock = 1; biz.supplierMonthStamp = s.year * 12 + s.month; return computeBusinessMonthFull(s, biz); };
const lineOf = (pl, id) => (pl.varianceLines || []).find(l => l.id === id);
const round = x => Math.round(Number(x) || 0);

/* 1. the roll is stable, inside 0-1, and never spends the game's stream */
{
  const s = createNewLifeState({ country: 'egy', seed: 991 }); ensureExtendedState(s);
  s.year = 2026; s.month = 7;
  const before = s.rngState, r = mishapRoll(s, { id: 'biz_x' }, 'batch');
  assert.equal(r, mishapRoll(s, { id: 'biz_x' }, 'batch'));
  assert.equal(s.rngState, before, 'the mishap roll does not spend the game stream');
  assert.ok(r >= 0 && r < 1);
  /* neighbouring months must not drift together: one key character apart has to scatter, or a person is off sick for a year */
  const rolls = [];
  for (let m = 1; m <= 12; m++) { s.month = m; rolls.push(mishapRoll(s, { id: 'biz_x' }, 'sick:A')); }
  const sorted = [...rolls].sort((a, b) => a - b);
  assert.ok(sorted[11] - sorted[0] > 0.5, 'twelve rolls should span the range, not crawl: ' + rolls.map(x => x.toFixed(3)).join(' '));
}

/* 2. only the roles the counter reads can be a cause: a roastery's counter is its baristas and its waiters, and a cleaner's
   week off moves nothing */
{
  const { biz } = setup({ barista: 5, waiter: 1, cashier: 1, cleaner: 1 });
  const roles = counterRolesFor(biz);
  assert.ok(roles.includes('barista') && roles.includes('waiter'), 'the counter reads ' + roles.join(','));
  assert.equal(roles.includes('cashier'), false);
  assert.equal(roles.includes('cleaner'), false);
  const s = { seed: 5, year: 2026, month: 5, country: 'egy' };
  const idle = mishapsFor(s, { id: 'b', country: 'egy', monthlyRev: 1, shelfValueLocal: 1, staff: [{ name: 'Ali', role: 'cleaner' }, { name: 'Omar', role: 'manager' }] }, [], 1, ['cleaner', 'manager']);
  assert.equal(idle.causes.length, 0, 'nobody off the counter is named as a cause');
}

/* 3. a person off the rota takes hours off the counter, so both the counter and the rush shrink, and the line is the
   replay. On a shop the rota is what stops, that is lost trade; on a shop the door stops, the month is unchanged and no
   line prints, which is the difference between a cause and a story. */
{
  const well = setup({ barista: 5, waiter: 1, cashier: 1, cleaner: 1 });
  const base = withRates(() => month(well.s, well.biz), 0, 2, 0);
  const sick = setup({ barista: 5, waiter: 1, cashier: 1, cleaner: 1 });
  const off = withRates(() => month(sick.s, sick.biz), 1, 1, 0);
  const drop = 1 - off.chain.rushUnits / base.chain.rushUnits;
  /* a week out of a month is a fifth of one hand, and one hand is a sixth of the rota: the rush loses a thirtieth */
  assert.ok(Math.abs(drop - (ILLNESS.daysOut / ILLNESS.daysInMonth) / 6) < 0.005, 'one of six hands takes a thirtieth of the rush: ' + drop.toFixed(3));
  assert.ok(off.chain.serviceUnits < base.chain.serviceUnits, 'the counter itself is shorter');
  assert.equal(round(off.revenue), round(base.revenue), 'this shop is stopped by the door, so a shorter rota costs it nothing');
  /* the event still prints, with no figure and not material: the shop does not hide that someone was off just because it
     was free */
  const quiet = lineOf(off, 'illness');
  assert.ok(quiet, 'a cause that costs nothing still prints');
  assert.equal(quiet.amountLocal, 0);
  assert.equal(quiet.material, false);
  assert.ok(/^\S+ was off sick for a week\.$/.test(quiet.label), 'and it stands alone: ' + quiet.label);
  assert.ok((off.variance.causes || []).some(c => c.id === 'illness'), 'the month still records who was off');

  /* the shop whose rota is the limit: one person on the counter, so a week off is a fifth of everything it sells */
  /* manager-run: the part-time cut is the owner's 18 hours, and it shrinks this shop's door under its one-man rota,
     so a self-run thin shop is stopped by the street, not the counter. With a manager the door is whole and the rota
     is the limit, which is the case this assertion is about. */
  const thin = setup({ barista: 1 }, true);
  const thinBase = withRates(() => month(thin.s, thin.biz), 0, 1, 0);
  /* v635: with each item drawing its own prepMinutes the minutes on the counter bind before the peak-hour cap, so the
     proxy for "the rota is the limit" is the chain's own limit, not rushUnits <= unitsMonth. Measured on this shop:
     wanted 5,160, sold 4,731, lost 429, rush 5,198, counter 4,731. */
  assert.equal(thinBase.chain.limit, 'service', 'the shop under test is at its rota limit');
  assert.ok(thinBase.chain.lostUnits > 0, 'and it turns trade away');
  const thinSick = setup({ barista: 1 }, true);
  const thinOff = withRates(() => month(thinSick.s, thinSick.biz), 1, 1, 0);
  assert.ok(thinOff.revenue < thinBase.revenue, 'a shop at its rota limit loses trade: ' + round(thinOff.revenue) + ' vs ' + round(thinBase.revenue));
  const line = lineOf(thinOff, 'illness');
  assert.ok(line, 'the month carries an illness line');
  assert.equal(line.measure, 'takings');
  /* the lines are priced one after another (businessMonthly priceVarianceLines): the season is switched off first, then the
     illness, so the illness line is the month replayed with the season already off, with and without the illness. Measured
     against a month with the season still on, the line differs once the door decides (v635). */
  const replay = (off) => { const r = setup({ barista: 1 }, true); return withRates(() => { r.s.month = 4; r.biz.rngLock = 1; r.biz.supplierMonthStamp = r.s.year * 12 + r.s.month; return computeBusinessMonthFull(r.s, r.biz, { varianceOff: off }); }, 1, 1, 0); };
  const seasonOff = replay(['season']), bothOff = replay(['season', 'illness']);
  assert.equal(round(line.amountLocal), round(seasonOff.revenue) - round(bothOff.revenue), 'the line is the month replayed without the illness, in the same peel order');
  assert.equal(line.material, true);
  assert.ok(/^\S+ was off sick for a week\.$/.test(line.label), 'the line is a sentence that stands alone: ' + line.label);
  /* two off is a shorter rush than one, and the cap holds however many are rolled sick */
  const two = setup({ barista: 5, waiter: 1 });
  const twoOff = withRates(() => month(two.s, two.biz), 1, 2, 0);
  assert.ok(twoOff.chain.rushUnits < off.chain.rushUnits, 'two hands off is a shorter rush than one');
  const capped = setup({ barista: 8, waiter: 1, cashier: 1, cleaner: 1 });
  const many = withRates(() => mishapsFor({ seed: 7, year: 2026, month: 5, country: 'egy' }, capped.biz, [], 1, counterRolesFor(capped.biz)), 1, 2, 0);
  assert.equal(many.people.length, 2, 'no month loses more than the cap');
}

/* 4. the share is of the role's own capacity, so a role of one loses a fifth of its counter and a role of six loses a
   thirtieth: the thinnest role on the counter is the one that can cap the shop. The owner's own hours stand on the counter
   too, so the loss is the role's share diluted by those hours in both cases. */
{
  const counterLoss = (staff, cap) => {
    const well = setup(staff);
    const base = withRates(() => month(well.s, well.biz), 0, cap, 0);
    const sick = setup(staff);
    const off = withRates(() => month(sick.s, sick.biz), 1, cap, 0);
    return 1 - off.chain.serviceUnits / base.chain.serviceUnits;
  };
  const thinLoss = counterLoss({ barista: 1 }, 1);
  const wideLoss = counterLoss({ barista: 5, waiter: 1 }, 1);
  assert.ok(thinLoss > 0.1, 'a role of one loses about a fifth of its counter: ' + thinLoss.toFixed(3));
  assert.ok(wideLoss < 0.05, 'a role of six loses about a thirtieth: ' + wideLoss.toFixed(3));
  assert.ok(thinLoss > wideLoss * 3, 'the thin role feels it far more: ' + thinLoss.toFixed(3) + ' vs ' + wideLoss.toFixed(3));
}

/* 5. the bad batch raises the shelf's spoilage rate: the Spoilage row carries it, takings and goods do not move, and the
   line is the month replayed without it */
{
  const clean = setup({ barista: 5, waiter: 1 });
  const base = withRates(() => month(clean.s, clean.biz), 0, 1, 0);
  const batched = setup({ barista: 5, waiter: 1 });
  const bad = withRates(() => month(batched.s, batched.biz), 0, 1, 1);
  assert.equal(round(bad.revenue), round(base.revenue), 'the bad batch does not move takings');
  assert.equal(round(bad.goods), round(base.goods), 'the bad batch does not move the goods line');
  assert.ok(bad.spoilage > base.spoilage, 'the shelf loses more: ' + round(bad.spoilage) + ' vs ' + round(base.spoilage));
  const line = lineOf(bad, 'bad_batch');
  assert.ok(line, 'the month carries a bad batch line');
  assert.equal(line.measure, 'spoilage');
  /* the line is priced cumulatively (the season is switched off before the batch), so it is the batch's own marginal loss and
     can differ from the plain difference by a few units of rounding: within a point of takings of the row it moved */
  assert.ok(Math.abs(round(line.amountLocal) - (round(bad.spoilage) - round(base.spoilage))) / round(base.revenue) < 0.01,
    'the line is the spoilage it caused: ' + round(line.amountLocal) + ' vs ' + (round(bad.spoilage) - round(base.spoilage)));
  assert.ok((bad.variance.causes || []).some(c => c.id === 'bad_batch'));
  /* the write-off is the proposal's points of takings, turned into a rate on the shelf the month actually reads */
  const share = (round(bad.spoilage) - round(base.spoilage)) / round(base.revenue);
  assert.ok(Math.abs(share - BAD_BATCH.pointsOfTakings) < 0.005, 'about two points of takings: ' + share.toFixed(4));
  /* and it cannot be pushed past its sanity stop */
  assert.ok(BAD_BATCH.maxRateAdd > 0 && BAD_BATCH.pointsOfTakings <= BAD_BATCH.maxPoints);
}

console.log('Mishap rolls stay off the game stream, only counter roles are named, a sick rota takes trade off a full shop and its line is the replay, the loss is sized per role, and a bad batch reads on the spoilage row alone.');
