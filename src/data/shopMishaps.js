/* ============================================================================
   v615 - WHAT GOES WRONG INSIDE THE SHOP. Stage two of the variance work: a person off sick, and a bad batch.

   WHY THESE ARE NOT THE WEATHER
   The street's causes move the people who walk past. These two move things the shop owns: the rota's hours, and the shelf.
   That is why they are here and not in the seasonal table, and why they are the only causes that can hurt a shop that is
   already full: a full shop has no room on the door, but it has a rota, and taking a person off it takes items off the
   counter.

   THE RULE, THE SAME AS STAGE ONE
   Nothing is added to takings. A sick person removes hours from the role they work, so the counter can hand over fewer
   items and the rush falls. A bad batch raises the shelf's spoilage rate for the month, so the Spoilage row carries it and
   nothing else moves. Both are rolled from a hash of the life, the business, the person and the month, so they never touch
   the game's random stream and the same month always plays the same way.

   WHAT IS SOURCED
   Nothing. Every number below is a PROPOSAL by the reviewer and is labelled as one. Do not present them as research.
   ========================================================================== */
import { rollOf, monthKey } from './lifeRoll.js';

export const ILLNESS = {
  ratePerPersonMonth: 0.04, /* PROPOSAL: one person in twenty-five is off in a month */
  daysOut: 7,               /* PROPOSAL: about a week, so about a fifth of that person's month */
  daysInMonth: 30.4,
  maxPeople: 2,             /* PROPOSAL: no month loses more than two people at once */
  basis: 'PROPOSAL, not researched: one person in twenty-five is off for about a week in a month, and no more than two at once.'
};
export const BAD_BATCH = {
  chancePerMonth: 0.04,     /* PROPOSAL: one month in twenty-five */
  pointsOfTakings: 0.02,    /* PROPOSAL: the write-off rises by about two in a hundred of the month's takings */
  maxPoints: 0.03,
  maxRateAdd: 0.30,         /* a sanity stop: the spoilage rate cannot be pushed past this in one month */
  basis: 'PROPOSAL, not researched: a bad batch one month in twenty-five, costing about two in a hundred of the month\'s takings in spoiled stock.'
};
/* Roles that never serve a customer: their absence is not a cause the counter can feel. */
const NOT_SERVING = ['manager', 'cleaner', 'security', 'driver', 'accountant', 'admin'];

/* A stable 0-1 roll for one thing going wrong, from the life, the business, the person (or the shelf) and the month. */
export function mishapRoll(S, biz, salt) {
  return rollOf(`wrong:${S?.seed ?? 0}:${biz?.id ?? ''}:${salt}:${monthKey(S)}`);
}
const firstName = w => String((w && (w.name || w.fullName)) || 'Someone').split(' ')[0];
const roleOf = w => String((w && w.role) || '').toLowerCase();

/* THE MONTH'S MISHAPS. Returns the causes to name on the month and the inputs they move: `staffOut` is the share of one
   person's month missing from each role, `batchPoints` is how much of the month's takings the shelf is set to lose. `offIds`
   switches a cause
   off, which is how its screen line is priced. */
export function mishapsFor(S, biz, offIds = [], shelfValueIn = 0, counterRoles = null) {
  const off = Array.isArray(offIds) ? offIds : (offIds ? [offIds] : []);
  const country = String(biz?.country || S?.country || '').toUpperCase();
  const empty = { causes: [], staffOut: {}, batchPoints: 0, people: [] };
  if (!['EG', 'EGY'].includes(country) || !Number(S?.year) || !Number(S?.month)) return empty;
  const causes = [];
  const staffOut = {};
  const people = [];
  const share = ILLNESS.daysOut / ILLNESS.daysInMonth;
  if (!off.includes('illness')) {
    /* Only the people the counter reads can be a cause the counter feels. `counterRoles` comes from counterRolesFor, the
       same rule the month's service cap uses, so a shop never names a person whose week off cannot move a single item. */
    const serving = Array.isArray(counterRoles) && counterRoles.length ? counterRoles.map(r => String(r).toLowerCase()) : null;
    const pool = (Array.isArray(biz?.staff) ? biz.staff : []).filter(w => w && !NOT_SERVING.includes(roleOf(w)) && (!serving || serving.includes(roleOf(w))));
    for (let i = 0; i < pool.length && people.length < ILLNESS.maxPeople; i++) {
      const w = pool[i];
      if (mishapRoll(S, biz, `sick:${w.id || w.name || i}`) >= ILLNESS.ratePerPersonMonth) continue;
      people.push({ name: firstName(w), role: roleOf(w), share });
      staffOut[roleOf(w)] = Math.round(((staffOut[roleOf(w)] || 0) + share) * 1000) / 1000;
    }
    /* One cause for the month, named after the person when there is only one. The label is a sentence that stands on its own,
       because this line prints with no figure beside it when the rota was not what limited the month: a fragment would read
       as a number that failed to load. `always` is what tells the month to print it even when it priced to nothing. */
    if (people.length === 1) causes.push({ id: 'illness', label: `${people[0].name} was off sick for a week.`, measure: 'takings', always: true });
    else if (people.length > 1) causes.push({ id: 'illness', label: `${people[0].name} and ${people[1].name} were off sick for a week.`, measure: 'takings', always: true });
  }
  /* THE BAD BATCH IS NAMED HERE AND SIZED WHERE THE TAKINGS ARE KNOWN. Two in a hundred of the month is the proposal; the
     rate that costs the shelf that much is worked out inside catalogMonth, which is the one function that knows what the
     month took. */
  let batchPoints = 0;
  if (!off.includes('bad_batch')) {
    const shelfValue = Number(shelfValueIn) || Number(biz?.shelfValueLocal) || 0;
    if (shelfValue > 0 && mishapRoll(S, biz, 'batch') < BAD_BATCH.chancePerMonth) {
      batchPoints = BAD_BATCH.pointsOfTakings;
      causes.push({ id: 'bad_batch', label: 'A bad batch spoiled part of the shelf.', measure: 'spoilage', always: true });
    }
  }
  return { causes, staffOut, batchPoints, people };
}
