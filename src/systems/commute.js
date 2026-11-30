/* ============================================================================
   v393 GETTING TO WORK
   A one-time choice per job: walk, bus, your own car, or taxis. The choice and the
   minutes each way are stored on the job record (job.commute) and then only read.

   DESIGN CALLS (mine, disclosed, tuning numbers and not statistics about any country):
   - Minutes each way depend on where you live (S.housing.settlement) and the mode,
     from the table COMMUTE_MIN below. They are the life's own made-up figures and the
     screen says "about", it never claims them for a real country.
   - Walking is only offered in a city centre or a small town. A village has few buses,
     so the bus there is the slowest way to get to work.
   - A car is offered only if you own one and hold a valid licence.
   - Taxis cost a monthly sum: 2.5 times the country's monthly transport basket for the
     year (my number). The bus is already inside the basket the monthly bill charges.
   - A long day on the road wears on you: when the two ways add up to 90 minutes or more,
     stress rises by 1 a month. A short day (40 minutes or less) takes 1 off. Both small.
   - If the car is sold or the licence lapses, the choice is cleared and asked again.
   ========================================================================== */
import { clamp } from '../core/rng.js';
import { queueScene, recordJournalCapped, walletMove } from '../core/schema.js';
import { eraLocalCost } from '../data/economy.js';
import { formatMoney, getCountry } from '../data/countries.js';

export const COMMUTE_MIN = {
  city_centre: { walk: 15, bus: 30, car: 30, taxi: 25 },
  suburb: { walk: null, bus: 40, car: 25, taxi: 25 },
  small_town: { walk: 20, bus: 35, car: 15, taxi: 15 },
  village: { walk: null, bus: 55, car: 25, taxi: 25 },
};
export const COMMUTE_LABEL = { walk: 'on foot', bus: 'by bus or train', car: 'in your own car', taxi: 'by taxi' };
const settlementOf = S => S.housing?.settlement || 'suburb';
export function commuteMinutes(S, mode) { return (COMMUTE_MIN[settlementOf(S)] || COMMUTE_MIN.suburb)[mode] ?? null; }
export function licenceOk(S) { return !!(S.drivingLicence?.valid && S.drivingLicence.expiresYear > S.year); }
export function commuteModes(S) {
  const out = [];
  for (const m of ['walk', 'bus', 'car', 'taxi']) {
    if (commuteMinutes(S, m) == null) continue;
    if (m === 'car' && !((S.cars || []).length > 0 && licenceOk(S))) continue;
    out.push(m);
  }
  return out;
}
export function taxiMonthly(S) {
  const basket = Number(getCountry(S.country)?.monthlyBasket2026?.transport) || 0;
  return Math.round(eraLocalCost(basket, S.country, S.year) * 2.5);
}

function buildScene(S) {
  const modes = commuteModes(S);
  const line = m => `${COMMUTE_LABEL[m]}, about ${commuteMinutes(S, m)} minutes each way${m === 'taxi' ? `, ${formatMoney(taxiMonthly(S), S.country)} a month` : ''}`;
  const where = { city_centre: 'in the city centre', suburb: 'in a suburb', small_town: 'in a small town', village: 'in a village' }[settlementOf(S)];
  const choose = m => st => {
    const j = st.career?.job; if (!j) return;
    const min = commuteMinutes(st, m);
    j.commute = { mode: m, minutesEach: min, since: st.year };
    recordJournalCapped(st, 'commute_choice', [`You decided to get to work ${COMMUTE_LABEL[m]}. It takes about ${min} minutes each way.`, `You settled on going to work ${COMMUTE_LABEL[m]}, about ${min} minutes each way.`, `Work is ${min} minutes away ${COMMUTE_LABEL[m]}, and that is how you go.`], 'career', 3);
  };
  return {
    key: 'commute_choice', baseId: 'commute_choice', maxPerLife: 12, category: 'career', title: 'Getting to Work',
    text: `You live ${where}, and the job is not next door. Every morning and evening, the way you get there takes a slice of your day. The times below are rough, and they are the same for the whole life: you will feel them in how tired you are.`,
    choices: modes.map(m => ({ label: line(m)[0].toUpperCase() + line(m).slice(1), effect: choose(m) })),
  };
}

export function tickCommute(S) {
  const j = S.career?.job;
  if (!S.career?.employed || !j) return;
  const c = j.commute;
  if (c && c.mode === 'car' && !((S.cars || []).length > 0 && licenceOk(S))) { j.commute = null; }
  if (!j.commute) {
    const pending = S.activeScene?.key === 'commute_choice' || (S.sceneQueue || []).some(x => x && x.key === 'commute_choice');
    if (!pending && S.player.age >= 16) queueScene(S, buildScene(S));
    return;
  }
  const total = j.commute.minutesEach * 2;
  if (j.commute.mode === 'taxi') {
    const fare = taxiMonthly(S);
    if (S.money.cash >= fare) walletMove(S, -fare, 'Taxi to work', 'general');
  }
  if (total >= 90) S.player.vitals.stress = clamp(S.player.vitals.stress + 1);
  else if (total <= 40) S.player.vitals.stress = clamp(S.player.vitals.stress - 1);
}
