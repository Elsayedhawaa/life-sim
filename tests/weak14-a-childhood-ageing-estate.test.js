import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { settleChildAllowanceYear, childPocketMoneyMonthly } from '../src/systems/economyEngine.js';
import { restoreChildhoodScene } from '../src/systems/childhoodScenes.js';
import { oldAgeCareQuote, chooseOldAgeCare, tickOldAgeCareMonthly, setEstateWillPlan } from '../src/systems/completeLifeSystems.js';
import { setWillPrimaryHeir, listEligibleHeirs } from '../src/systems/businessLegacy.js';
import { fundParentRetirement, cancelParentRetirementSupport } from '../src/systems/parentRetirement.js';
import { triggerPlayerDeath, computeLiveLegacyScore, legacyScoreReasons } from '../src/systems/healthDirectorEngine.js';
import { retireFromCareer } from '../src/systems/careerEducationEngine.js';
import { restoreAgingSignScene } from '../src/systems/mortalityModel.js';

/* Weak14-A — childhood / ageing / retirement / death-estate-legacy.
   Audit probes on the base (Egypt/Germany, seed 11) found:
   1. The yearly child allowance paid again on every call in the same
      year: three calls paid three years of pocket money.
   2. A saved nursery, summer or arcade card rebuilt for a 30-year-old,
      and the Egyptian cards rebuilt outside Egypt and outside their era.
   3. Old-age care: a child with health under 40 could hire a home
      carer; ending care that did not exist journalled a change; the
      price froze at the choosing year (1,056 charged in 2036 against
      a 1,288 quote); a family carer who moved abroad kept caring
      daily, free, for ever.
   4. A 10-year-old could notarize a will (reputation +6, legacy
      charity points) and name a primary heir; pressing the same
      share or heir again journalled a fresh change each time.
   5. Promise, cancel, promise again farmed a parent's respect
      (+8 a cycle): each promise paid the full deed bonus.
   6. Death could be triggered twice, overwriting the cause; a
      newborn scored legacy points for "some schooling done"; and
      retiring from no recorded work relieved 25 stress under a
      journal line about "0 working years". */
function mk(country = 'egy', birthYear = 1990, seed = 11) {
  const s = createNewLifeState({ country, seed, birthYear });
  ensureExtendedState(s);
  return s;
}
const journalCount = s => s.journal.length;

/* 1. One yearly allowance per year. */
{
  const s = mk();
  s.year = 2000; s.month = 9; s.player.age = 10;
  const monthly = childPocketMoneyMonthly(s);
  assert.ok(monthly > 0, 'the fixture child has pocket money');
  const cash0 = s.money.cash;
  assert.equal(settleChildAllowanceYear(s), monthly * 12);
  assert.equal(settleChildAllowanceYear(s), 0, 'the same year does not pay twice');
  assert.equal(settleChildAllowanceYear(s), 0);
  assert.equal(s.money.cash - cash0, monthly * 12, 'one year of pocket money landed, not three');
  s.year = 2001; s.player.age = 11;
  assert.ok(settleChildAllowanceYear(s) > 0, 'the next year pays again');
}

/* 2. Childhood cards do not follow the player past childhood. */
{
  const s = mk('egy', 1990);
  s.year = 2020; s.player.age = 30;
  for (const key of ['childhood_nursery', 'childhood_age_four', 'childhood_summer', 'childhood_game_shop']) {
    assert.equal(restoreChildhoodScene(s, { key }), null, `${key} does not rebuild at 30`);
  }
  const child = mk('deu', 2018);
  child.year = 2026; child.player.age = 8;
  assert.equal(restoreChildhoodScene(child, { key: 'childhood_summer' }), null,
    'the Egyptian summer does not rebuild in Germany');
  const egyChild = mk('egy', 2018);
  egyChild.year = 2026; egyChild.player.age = 8;
  assert.equal(restoreChildhoodScene(egyChild, { key: 'childhood_game_shop' }), null,
    'the arcade card does not rebuild outside its era');
  assert.ok(restoreChildhoodScene(egyChild, { key: 'childhood_summer' }),
    'the summer card still rebuilds for an Egyptian child');
}

/* 3. Old-age care: adult health route, honest repeats, January price,
      family carer in this country. */
{
  const s = mk('deu', 2016);
  s.year = 2026; s.player.age = 10; s.player.vitals.health = 30; s.money.cash = 100000;
  assert.equal(oldAgeCareQuote(s).eligible, false, 'a child is not offered a care home');
  assert.equal(chooseOldAgeCare(s, 'home_carer').msg,
    'Care plans open at 65, or sooner for an adult whose health falls below 40%.');
}
{
  const s = mk('deu', 1955);
  s.year = 2026; s.month = 6; s.player.age = 71; s.money.cash = 1000000;
  const j0 = journalCount(s);
  assert.equal(chooseOldAgeCare(s, 'none').msg, 'No care arrangement to end.');
  assert.equal(journalCount(s), j0, 'ending nothing writes no journal line');
  const q2026 = oldAgeCareQuote(s).homeCarer.monthly;
  assert.equal(chooseOldAgeCare(s, 'home_carer').msg, 'Care arranged.');
  const j1 = journalCount(s);
  assert.equal(chooseOldAgeCare(s, 'home_carer').msg, 'That care is already arranged.');
  assert.equal(journalCount(s), j1, 'choosing the same care again writes no journal line');
  assert.equal(s.oldAgeCare.sinceYear, 2026, 'the start date stands');
  /* January reprices to the quote the card prints that year. */
  s.year = 2036; s.month = 1;
  const q2036 = oldAgeCareQuote(s).homeCarer.monthly;
  assert.ok(q2036 > q2026, `the quote rose with the era (${q2026} to ${q2036})`);
  const cash0 = s.money.cash;
  tickOldAgeCareMonthly(s);
  assert.equal(cash0 - s.money.cash, q2036, 'the January bill is the quoted price, not the 2026 price');
  assert.equal(s.journal[0].text, `The home carer now costs ${q2036.toLocaleString('en-US')} EUR a month.`);
}
{
  const s = mk('deu', 1955);
  s.year = 2026; s.month = 6; s.player.age = 71; s.money.cash = 100000;
  const spouse = createPerson(s, { age: 70, role: 'spouse', gender: 'f', residenceCountry: 'deu' });
  s.people[spouse.id] = spouse; s.relations.spouseIds = [spouse.id];
  assert.equal(chooseOldAgeCare(s, 'family').msg, 'Care arranged.');
  spouse.residenceCountry = 'fra';
  tickOldAgeCareMonthly(s);
  assert.equal(s.oldAgeCare, null, 'daily family care ends when the carer leaves the country');
  assert.equal(s.journal[0].text,
    `${spouse.firstName} no longer lives in this country, so the daily family care has ended. Choose a new arrangement on the Medical tab.`);
}

/* 4. A will is for an adult; the same share or heir again is no change. */
{
  const s = mk();
  s.year = 2000; s.player.age = 10; s.money.cash = 5000;
  const rep0 = s.reputation;
  assert.equal(setEstateWillPlan(s, 33).msg,
    'A will is for an adult. Your parents hold what is yours until you are 18.');
  assert.equal(s.reputation, rep0, 'no reputation award for a child will');
  assert.equal(s.willPlan.charityPct, 0, 'no charity share was set');
  const heir = listEligibleHeirs(s)[0];
  assert.equal(setWillPrimaryHeir(s, heir.person.id).msg,
    'A will is for an adult. Naming an heir opens at 18.');
}
{
  const s = mk();
  s.year = 2026; s.player.age = 36;
  assert.equal(setEstateWillPlan(s, 10).ok, true);
  const j0 = journalCount(s);
  assert.equal(setEstateWillPlan(s, 10).ok, true, 'the same share still answers');
  assert.equal(journalCount(s), j0, 'the same share writes no new journal line');
  assert.equal(setEstateWillPlan(s, 25).ok, true, 'a changed share still writes');
  assert.equal(journalCount(s), j0 + 1);
  const heir = listEligibleHeirs(s)[0];
  assert.equal(setWillPrimaryHeir(s, heir.person.id).ok, true);
  const j1 = journalCount(s);
  assert.equal(setWillPrimaryHeir(s, heir.person.id).ok, true);
  assert.equal(journalCount(s), j1, 'naming the same heir again writes no new journal line');
}

/* 5. Re-promising a parent's retirement pays no fresh deed bonus. */
{
  const s = mk();
  s.year = 2026; s.player.age = 36;
  const dad = s.people[s.relations.fatherId];
  dad.age = 62;
  dad.career = { title: 'Clerk', monthlyIncomeNative: 10000, savingsLocal: 0 };
  assert.equal(fundParentRetirement(s, dad.id).ok, true);
  const afterFirst = { ...dad.rel };
  assert.equal(cancelParentRetirementSupport(s, dad.id).ok, true);
  const afterCancel = { ...dad.rel };
  assert.equal(fundParentRetirement(s, dad.id).ok, true, 'the pledge can be made again');
  assert.equal(dad.rel.respect, afterCancel.respect,
    'the second promise pays no fresh respect bonus');
  assert.equal(dad.rel.affection, afterCancel.affection);
  assert.equal(dad.rel.trust, afterCancel.trust);
  assert.ok(afterFirst.respect > 0, 'the first promise still counted');
}

/* 6. Death once, schooling points for schooling, honest retirement. */
{
  const s = mk();
  s.year = 2060; s.player.age = 70;
  triggerPlayerDeath(s, 'peacefully of old age');
  const j0 = journalCount(s);
  triggerPlayerDeath(s, 'in a car accident');
  assert.equal(s.player.deathCause, 'peacefully of old age', 'the cause of death stands');
  assert.equal(journalCount(s), j0, 'no second death is journalled');
}
{
  const s = mk();
  s.player.age = 0;
  const line = legacyScoreReasons(s).find(r => /schooling/.test(r.text));
  assert.equal(line.text, 'No schooling done yet');
  assert.equal(line.points, 0, 'a newborn earns no schooling points');
  const parts = legacyScoreReasons(s).reduce((n, r) => n + r.points, 0);
  assert.equal(parts, computeLiveLegacyScore(s), 'the parts still add to the score');
  s.player.age = 50;
  const adult = legacyScoreReasons(s).find(r => /schooling/.test(r.text));
  assert.equal(adult.text, 'No degree yet, some schooling done');
  assert.equal(adult.points, 2, 'an adult without a degree keeps the schooling points');
}
{
  const s = mk();
  s.year = 2055; s.player.age = 65; s.player.vitals.stress = 90;
  s.career.employed = false; s.career.job = null; s.career.yearsExperience = 0;
  assert.equal(retireFromCareer(s).ok, true);
  assert.equal(s.player.vitals.stress, 90, 'retiring from no work relieves no stress');
  assert.equal(s.journal[0].text,
    'You reached pension age with no recorded work, so no state pension is recorded for you.');
  const t = mk();
  t.year = 2055; t.player.age = 65; t.career.yearsExperience = 1;
  t.career.employed = true;
  t.career.job = { title: 'Clerk', track: 'entry', employer: 'Test Co', monthlyGross: 5000, performance: 70, monthsInRole: 12, monthsAtFirm: 12, level: 0 };
  assert.equal(retireFromCareer(t).ok, true);
  assert.equal(t.journal[0].text,
    'Retired after 1 year of work, with a pension of 125 EGP a month before income tax.',
    'one year reads as one year; weak15-a taxed-pension wording and figure');
}

/* 7. Ageing cards keep their era and their family. */
{
  const s = mk('egy', 1930);
  s.year = 1995; s.player.age = 65; s.relations.childIds = [];
  const eyes = restoreAgingSignScene(s, { key: 'aging_eyesight_1995', baseId: 'aging_eyesight' });
  assert.equal(eyes.text,
    'Reading a menu in a dim restaurant has become a performance: arm stretched out, squinting. Small print swims, and driving at night feels less safe than it used to.');
  s.year = 2020; s.player.age = 90;
  const eyesNow = restoreAgingSignScene(s, { key: 'aging_eyesight_2020', baseId: 'aging_eyesight' });
  assert.match(eyesNow.text, /phone torch on/, 'the phone torch belongs to its era');
  const hearing = restoreAgingSignScene(s, { key: 'aging_hearing_2020', baseId: 'aging_hearing' });
  assert.equal(hearing.text,
    'In a busy room you catch half of what people say. Everyone mumbles, apparently. The television volume creeps up a notch every few months, and your family has started noticing.');
}

console.log('Weak14-A: allowance pays once a year, childhood cards stay in childhood, care prices follow the quote and family care needs the carer here, wills are for adults and repeat presses write nothing, re-promising a parent pays no fresh bonus, death happens once, legacy schooling points need schooling, and retirement from no work says so.');
