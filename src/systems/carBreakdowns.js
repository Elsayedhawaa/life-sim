/* ============================================================================
   v394 CAR BREAKDOWNS
   A car you own can break down. How often depends on its condition (the game already wears
   condition down 5 points a year, floor 20). Each month there is a deterministic roll from a hash of the
   life's seed, the car, and the year and month, so no draw is taken from the life's random stream.

   DESIGN CALLS (mine, tuning numbers, not statistics about any country or model):
   - Monthly chance = 0.4% at condition 100, rising linearly to about 2.8% at condition 20.
   - A patched car (cheap fix) carries +50% chance for the next 6 months.
   - Repair cost = the car's own monthly upkeep x 3, rising to x 6 at condition 20.
   - A cheap patch costs 40% of the repair and does not raise condition. A proper repair raises it by 10.
   - Going without leaves the car in the drive for a month: no cost, stress +2, and the commute by car
     is cleared so the way to work is asked again.
   Nothing here claims how often real cars fail.
   ========================================================================== */
import { clamp } from '../core/rng.js';
import { queueScene, recordJournalCapped, walletMove } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';

function roll(S, car) {
  const key = `${S.seed}|${car.id}|${S.year}|${S.month}|breakdown`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return (h % 100000) / 100000;
}
export function breakdownChance(S, car) {
  const cond = clamp(Number(car.condition ?? 95), 20, 100);
  let p = 0.004 + (100 - cond) / 80 * 0.024;
  if (car.patchedUntil && (S.year * 12 + S.month) < car.patchedUntil) p *= 1.5;
  return p;
}
export function repairCost(S, car) {
  const cond = clamp(Number(car.condition ?? 95), 20, 100);
  return Math.round((Number(car.monthlyUpkeep) || 0) * (3 + (100 - cond) / 80 * 3));
}
export function buildBreakdownScene(S, carId) {
  const car = (S.cars || []).find(c => c.id === carId);
  if (!car) return null;
  const cost = repairCost(S, car), patch = Math.round(cost * 0.4);
  const money = n => formatMoney(n, S.country);
  const pay = (st, n, label) => { walletMove(st, -n, label, 'lifestyle'); if (car.ledger) car.ledger.repairs = (car.ledger.repairs || 0) + n; };
  return {
    key: 'car_breakdown', baseId: 'car_breakdown', carId, maxPerLife: 12, category: 'money', title: 'The Car Broke Down',
    text: `Your ${car.name} stopped on the way home and would not start again. The garage looked at it and gave you three ways forward.`,
    choices: [
      { label: `Repair it properly, ${money(cost)}`, available: () => S.money.cash >= cost, effect: st => {
        pay(st, cost, `Repair on ${car.name}`); car.condition = clamp((car.condition ?? 95) + 10, 20, 100); car.patchedUntil = 0; car.brokenUntil = 0;
        recordJournalCapped(st, 'car_repair', [`The ${car.name} was repaired properly for ${money(cost)}.`, `You paid ${money(cost)} and the ${car.name} runs as it should again.`], 'money', 3);
      } },
      { label: `Patch it cheaply, ${money(patch)}`, available: () => S.money.cash >= patch, effect: st => {
        pay(st, patch, `Cheap fix on ${car.name}`); car.patchedUntil = st.year * 12 + st.month + 6; car.brokenUntil = 0;
        recordJournalCapped(st, 'car_patch', [`A cheap fix for ${money(patch)} got the ${car.name} going. It may not last.`, `You paid ${money(patch)} for a quick patch on the ${car.name}.`], 'money', 3);
      } },
      { label: 'Leave it in the drive this month', effect: st => {
        st.player.vitals.stress = clamp(st.player.vitals.stress + 2);
        car.brokenUntil = st.year * 12 + st.month + 1;
        if (st.career?.job?.commute?.mode === 'car') st.career.job.commute = null;
        recordJournalCapped(st, 'car_leave', [`You left the ${car.name} where it stopped and found another way around for a month.`, `The ${car.name} stayed in the drive and you made do without it.`], 'life', 3);
      } },
    ],
  };
}
/* v402 - a car left in the drive after a breakdown is unusable for the rest
   of that month (reviewer follow-up): the commute prompt must not offer it.
   A proper repair or a cheap patch makes it usable again at once. */
export function carUsable(S, car) {
  return !!car && !(car.brokenUntil && (S.year * 12 + S.month) < car.brokenUntil);
}
export function tickCarBreakdowns(S) {
  for (const car of S.cars || []) {
    if (!carUsable(S, car)) continue;
    if (S.player.age < 16) return;
    const pending = S.activeScene?.key === 'car_breakdown' || (S.sceneQueue || []).some(x => x && x.key === 'car_breakdown');
    if (pending) return;
    if (roll(S, car) < breakdownChance(S, car)) { queueScene(S, buildBreakdownScene(S, car.id)); return; }
  }
}
