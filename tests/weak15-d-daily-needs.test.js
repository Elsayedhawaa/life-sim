/* Weak15-D daily needs / food / commute / transport / leisure /
   hobbies / fitness.
   The basket is era- and household-shaped (a 1960 landline share, not
   broadband; utilities/phone/transport grow with the household; a
   baby eats a baby's share; prison and homelessness remove the bills
   they remove in life); transport follows the recorded way to work
   (a taxi fare replaces the usual spend instead of riding on top of
   it, walking keeps other trips, a broken car puts you back on
   buses and burns no fuel); the lifestyle standard is a trade, not
   a free saving; habits are priced at local cost of living, gated
   by country/era/age/health/jail, capped at four a month, and their
   gains diminish; a bet stakes a day's pay at losing odds; gym and
   streaming memberships are recurring records the settlement
   charges; the weekly focus pays only for months lived in it. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  livingBasketParts, livingBasketPreview, settleHouseholdMonth,
  monthlyCarFuelCost, leisureMonthlyLocal, childcareMonthlyCost,
} from '../src/systems/economyEngine.js';
import {
  doDailyActivity, activityAvailability, activityCostLocal,
  setWeeklyTimeFocus, weeklyFocusLabel, WEEKLY_FOCUS_MODES,
  tickMegaSystemsMonthly,
} from '../src/systems/completeLifeSystems.js';
import { tickCommute, taxiMonthly, jobReach, commuteModes } from '../src/systems/commute.js';
import { householdSeason } from '../src/data/seasonCalendar.js';
import { childFoodAgeShare } from '../src/systems/custodyCosts.js';
import { renderGettingAroundHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country = 'egy', year = 2026, month = 6, age = 36) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = age;
  S.money.cash = 100000000; S.money.savings = 0;
  S.housing.mode = 'rent'; S.housing.monthlyRent = 0;
  S.cars = []; S.activeScene = null; S.sceneQueue = [];
  if (age >= 18) S.pacing = 'monthly';
  return S;
};
const addChild = (S, age) => {
  const ch = createPerson(S, { age, role: 'child', nationality: S.country });
  ch.alive = true; ch.residenceCountry = S.country; ch.householdWith = 'player';
  S.people[ch.id] = ch; S.relations.childIds = [...(S.relations.childIds || []), ch.id];
  return ch;
};
const addSpouse = (S, religion) => {
  const sp = createPerson(S, { age: 34, role: 'spouse', nationality: S.country });
  sp.alive = true; sp.residenceCountry = S.country; sp.religion = religion;
  S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
  return sp;
};

/* Era phone share and household scaling. */
{
  const old = life('egy', 1960);
  const now = life('egy', 2026);
  assert.ok(livingBasketParts(old, 'comfortable').phone
    < livingBasketParts(old, 'comfortable').food * 0.1,
    'a 1960 household pays a landline share, not the broadband basket');
  assert.equal(Math.round(livingBasketParts(now, 'comfortable').phone), 650,
    'the 2026 phone basket is the printed basket');
  const single = livingBasketParts(now, 'comfortable');
  addSpouse(now, 'christian'); addChild(now, 10);
  const family = livingBasketParts(now, 'comfortable');
  assert.ok(family.utilities > single.utilities,
    'a household of three uses more utilities than a household of one');
  assert.ok(family.phone > single.phone,
    'a household of three pays more for phones than a household of one');
  assert.ok(family.transport > single.transport,
    'a household of three spends more getting around than a household of one');
}

/* Child food age bands. */
{
  assert.equal(childFoodAgeShare(1), 0.35, 'a baby eats a baby share of the child basket');
  assert.equal(childFoodAgeShare(16), 1, 'a teenager eats the whole child basket');
  const baby = life(); addChild(baby, 1);
  const teen = life(); addChild(teen, 16);
  assert.ok(livingBasketParts(baby, 'comfortable').food
    < livingBasketParts(teen, 'comfortable').food,
    'the basket feeds a baby for less than it feeds a teenager');
}

/* Prison and homelessness remove the bills they remove in life. */
{
  const S = life();
  S.legal.jail = { monthsLeft: 3, charge: 'theft' };
  const parts = livingBasketParts(S, 'comfortable');
  assert.equal(parts.flat, 0,
    'a prisoner living alone is fed and housed by the state, so the basket is empty');
  const H = life(); H.housing.mode = 'homeless';
  const hp = livingBasketParts(H, 'comfortable');
  assert.equal(Math.round(hp.utilities), 0, 'no home means no utility bill');
  assert.ok(hp.food > 0, 'a homeless household still eats');
  const J = life(); addSpouse(J, 'christian');
  J.legal.jail = { monthsLeft: 3, charge: 'theft' };
  assert.ok(livingBasketParts(J, 'comfortable').food > 0,
    'the spouse at home still eats while the player is inside');
}

/* Transport follows the recorded way to work; quote is charge. */
{
  const S = life();
  S.career.employed = true;
  S.career.job = { id: 'j1', employer: 'Acme', monthlyGross: 20000, commute: { mode: 'taxi', minutesEach: 25 } };
  const parts = livingBasketParts(S, 'comfortable');
  assert.equal(Math.round(parts.transport), taxiMonthly(S),
    'the basket transport part is exactly the quoted taxi fare, not the fare on top of the usual spend');
  assert.equal(Math.round(livingBasketParts(S, 'lavish').transport), taxiMonthly(S),
    'the taxi fare does not scale with the lifestyle standard');
  const cash0 = S.money.cash;
  settleHouseholdMonth(S);
  const afterSettle = S.money.cash;
  tickCommute(S);
  assert.equal(S.money.cash, afterSettle,
    'the commute tick does not charge the taxi fare a second time after the settlement carried it');
  assert.ok(cash0 > afterSettle, 'the settlement month still cost money');
  S.career.job.commute = { mode: 'walk', minutesEach: 15 };
  assert.ok(livingBasketParts(S, 'comfortable').transport < 1100,
    'walking to work keeps only other trips in the transport basket');
  S.career.job.employmentFraction = 0.45;
  S.career.job.commute = { mode: 'taxi', minutesEach: 25 };
  assert.ok(taxiMonthly(S) < 2750, 'a part-time contract rides fewer taxi days');
}

/* A broken car: back on buses, no fuel; a usable car replaces it. */
{
  const S = life();
  S.cars = [{ id: 'c1', name: 'Old Sedan', country: 'egy', brokenUntil: 999999, monthlyUpkeep: 500, valueLocal: 100000 }];
  assert.ok(livingBasketParts(S, 'comfortable').transport > 0,
    'a car left broken in the drive puts the household back on buses');
  assert.equal(monthlyCarFuelCost(S, S.cars[0]), 0,
    'a broken car burns no fuel that month');
  S.cars[0].brokenUntil = 0;
  assert.equal(Math.round(livingBasketParts(S, 'comfortable').transport), 0,
    'a usable car here replaces the transport basket with fuel and upkeep');
  assert.ok(monthlyCarFuelCost(S, S.cars[0]) > 0, 'a driven car burns fuel');
  const two = life();
  two.cars = [
    { id: 'a', name: 'First', country: 'egy', monthlyUpkeep: 500, valueLocal: 100000 },
    { id: 'b', name: 'Second', country: 'egy', monthlyUpkeep: 500, valueLocal: 100000 },
  ];
  assert.ok(monthlyCarFuelCost(two, two.cars[1]) < monthlyCarFuelCost(two, two.cars[0]),
    'the second car is driven less than the first, not a second full mileage');
  const html = renderGettingAroundHtml(life());
  assert.ok(html.includes('1,100'), 'the getting-around card prints the basket transport figure it charges');
}

/* Commute reach reads a usable car here, and Singapore has no village. */
{
  const S = life('egy', 2026, 6, 30);
  S.housing.settlement = 'village';
  S.drivingLicence = { valid: true, expiresYear: 2030, country: 'egy' };
  S.cars = [{ id: 'c1', name: 'Stored', country: 'egy', moveDecision: 'store' }];
  assert.equal(jobReach(S, { track: 'software' }).met, false,
    'a car stored abroad does not open city work from a village');
  S.cars = [{ id: 'c1', name: 'Broken', country: 'egy', brokenUntil: 999999 }];
  assert.equal(jobReach(S, { track: 'software' }).met, false,
    'a broken car does not open city work from a village');
  assert.ok(!commuteModes(S).includes('car'),
    'a broken car is not offered as the way to work');
  const SG = life('sgp', 2026, 6, 30);
  SG.housing.settlement = 'village';
  assert.equal(jobReach(SG, { track: 'software' }).met, true,
    'Singapore is one city, so a legacy village settlement cuts nobody off');
}

/* Season shape is the country's own; a Muslim spouse's Ramadan counts. */
{
  const parts = { food: 1000, utilities: 500, transport: 200, phone: 100, schoolAgeChildren: 1 };
  const aus = life('aus', 2026, 1); aus.player.religion = 'christian';
  const jan = householdSeason(aus, parts);
  assert.ok(jan.lines.some(l => l.id === 'school'),
    'an Australian school year starts in January, and the basket says so');
  const egy = life('egy', 2026, 9); egy.player.religion = 'christian';
  addSpouse(egy, 'muslim');
  const sep = householdSeason(egy, parts);
  assert.ok(sep.lines.some(l => l.id === 'school'),
    'an Egyptian school year still starts in September');
  let ramadanSeen = false;
  for (let m = 1; m <= 12; m++) {
    egy.month = m;
    if (householdSeason(egy, parts).lines.some(l => l.id === 'ramadan')) ramadanSeen = true;
  }
  assert.ok(ramadanSeen,
    "a Muslim spouse's Ramadan table shapes the household month even when the player is not Muslim");
}

/* Lifestyle standard is a trade. */
{
  const frugal = life(); frugal.money.lifestyleMode = 'frugal';
  frugal.player.vitals.happiness = 60;
  const frugalTwin = life(); frugalTwin.money.lifestyleMode = 'comfortable';
  frugalTwin.player.vitals.happiness = 60;
  settleHouseholdMonth(frugal); settleHouseholdMonth(frugalTwin);
  assert.equal(frugal.player.vitals.happiness, frugalTwin.player.vitals.happiness - 1,
    'living frugal while the money could plainly carry more wears a little');
  const lavish = life(); lavish.money.lifestyleMode = 'lavish';
  lavish.player.vitals.happiness = 60; lavish.player.vitals.stress = 50;
  const plain = life(); plain.money.lifestyleMode = 'comfortable';
  plain.player.vitals.happiness = 60; plain.player.vitals.stress = 50;
  settleHouseholdMonth(lavish); settleHouseholdMonth(plain);
  assert.equal(lavish.player.vitals.happiness, plain.player.vitals.happiness + 1,
    'living lavish while the cash is there lifts a little against the comfortable twin');
  assert.equal(lavish.player.vitals.stress, plain.player.vitals.stress - 1,
    'living lavish while the cash is there eases stress a little against the comfortable twin');
  const broke = life(); broke.money.lifestyleMode = 'lavish'; broke.money.cash = -5000;
  broke.player.vitals.happiness = 60;
  settleHouseholdMonth(broke);
  assert.equal(broke.player.vitals.happiness, 60,
    'lavish on overdraft lifts nothing');
}

/* Recurring leisure memberships charge monthly after the first month. */
{
  const S = life();
  S.leisureMemberships = { gym: { monthlyUsd: 50, paidThrough: S.year * 12 + S.month } };
  const monthly = leisureMonthlyLocal(S);
  assert.ok(monthly > 0, 'a gym membership has a monthly figure');
  assert.equal(activityCostLocal(S, 'gym'), 0,
    'a gym member is not charged again for a gym session');
  settleHouseholdMonth(S);
  assert.equal(S.money.lastMonthSummary.leisure || 0, 0,
    'the joining month is not charged twice');
  S.month += 1;
  settleHouseholdMonth(S);
  assert.equal(S.money.lastMonthSummary.leisure, monthly,
    'the next month charges the quoted membership figure');
}

/* Habit pricing, gates, budget and diminishing gains. */
{
  const egy = life('egy'), usa = life('usa'), sau = life('sau');
  assert.equal(activityCostLocal(usa, 'gym'), 60,
    'a gym session in New York is priced at New York cost of living');
  assert.ok(activityCostLocal(egy, 'gym') > 200,
    'a gym session in Cairo is priced at Cairo cost of living, not converted at the exchange rate');
  assert.equal(activityAvailability(sau, 'drink').ok, false,
    'there is no legal night out drinking to buy in Saudi Arabia');
  assert.match(activityAvailability(sau, 'drink').reason, /Saudi Arabia/,
    'the lock names the country rule');
  const young = life('gbr', 2026, 6, 17);
  assert.equal(activityAvailability(young, 'smoke').ok, false,
    'smoking is an adult purchase');
  const old = life('egy', 1965, 6, 30);
  assert.equal(activityAvailability(old, 'lottery').ok, false,
    'there is no state lottery ticket to buy in 1965');
  const jailed = life(); jailed.legal.jail = { monthsLeft: 2 };
  assert.equal(activityAvailability(jailed, 'gym').ok, false,
    'the gym is not available inside');
  assert.equal(activityAvailability(jailed, 'read').ok, true,
    'reading is still available inside');
  const S = life();
  for (const id of ['jog', 'gym', 'swim', 'read'])
    assert.equal(doDailyActivity(S, id).ok, true, `${id} fits in the month`);
  const fifth = doDailyActivity(S, 'meditate');
  assert.equal(fifth.ok, false, 'a fifth distinct habit does not fit in the month');
  assert.match(fifth.msg, /Four habits already fill this month/,
    'the refusal names the month being full');
  const fit = life(); fit.skills.fitness = 95; fit.player.vitals.health = 95;
  const before = fit.skills.fitness;
  doDailyActivity(fit, 'gym');
  assert.ok(fit.skills.fitness - before <= 1,
    'a gym session at fitness 95 adds a point at most, not the full gain');
  const bet = life();
  bet.career.employed = true;
  bet.career.job = { id: 'j', employer: 'Acme', monthlyGross: 30000 };
  assert.equal(activityCostLocal(bet, 'gamble'), 1000,
    "a bet stakes about a day's pay, as its label says");
}

/* Weekly focus: adult, era-true label, prorated payoff. */
{
  const kid = life('egy', 2026, 6, 12);
  assert.equal(setWeeklyTimeFocus(kid, 'wellness_longevity').ok, false,
    'a weekly schedule of your own starts at 16');
  const S = life('egy', 1975, 6, 30);
  const mastery = WEEKLY_FOCUS_MODES.find(m => m.id === 'mastery_iq');
  assert.ok(!/code/.test(weeklyFocusLabel(S, mastery)),
    'a 1975 study week is not reading and code');
  const late = life('egy', 2026, 11, 30);
  late.player.vitals.health = 50; late.skills.fitness = 50;
  setWeeklyTimeFocus(late, 'wellness_longevity');
  late.month = 12;
  tickMegaSystemsMonthly(late);
  assert.ok(late.skills.fitness <= 51,
    'switching to a health week in November does not collect a full year of fitness in December');
  const noJob = life('egy', 2026, 12, 30);
  noJob.timeBudget = { focus: 'career_surge' };
  const wasta = noJob.skills.wasta;
  tickMegaSystemsMonthly(noJob);
  assert.equal(noJob.skills.wasta, wasta,
    'long hours with no job meet nobody and gain nothing');
}

/* Childcare follows custody nights and working days. */
{
  const S = life();
  S.career.employed = true;
  S.career.job = { id: 'j', employer: 'Acme', monthlyGross: 20000 };
  const kid = addChild(S, 3);
  const full = childcareMonthlyCost(S).total;
  assert.ok(full > 0, 'a working parent of a three-year-old pays for nursery');
  const other = createPerson(S, { age: 34, role: 'ex_spouse', nationality: 'egy' });
  other.alive = true; S.people[other.id] = other;
  kid.custody = { otherParentId: other.id, playerNightsPer14: 7 };
  assert.equal(childcareMonthlyCost(S).total, Math.round(full / 2),
    'a child here half the nights costs half a month of nursery');
  kid.custody = null;
  S.career.job.employmentFraction = 0.45;
  assert.ok(childcareMonthlyCost(S).total < full,
    'a part-time contract needs fewer nursery days');
}

console.log('weak15-d daily needs ok');
