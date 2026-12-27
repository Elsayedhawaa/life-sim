/* Weak21-C parenting / child development (living child).
   Probe before (Egypt 2026, executed): twelve months of teach +
   homework + play took one child smarts 50 -> 100 and happiness
   50 -> 100 for free; six children were each taught in one month;
   a resentful 16-year-old refused nothing; vitals and traits were
   identical after five years; exam standing was read by nobody, so
   free and paid-local schooling gave the same first job at the same
   pay (18,888); no teenager held part-time work; monthly support to
   a well-paid adult child farmed affection 40 -> 100; a newborn's
   smarts and faith came from country defaults; siblings gained
   nothing from each other; a jobless adult child never came home;
   a minor grandchild was visited over a resentful parent's head.
   No child-death content is built here; that design stays design. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  playWithChild, teachChild, helpChildWithHomework, takeChildOut,
  enrollChildInProgram, childOutingCostLocal,
} from '../src/systems/marriageFamilyEngine.js';
import { interactWithPerson, tickNpcAutonomyYearly, npcHaveChild } from '../src/systems/soulEngine.js';
import { tickChildSchooling, enrollChildSchoolYear } from '../src/systems/educationFunding.js';
import {
  ensureDevelopment, inheritNewborn, partTimeMinAge, schoolStandingBand,
  PARENTING_YEAR_CAPS,
} from '../src/systems/childDevelopment.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'egy', year = 2026, age = 38) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 11, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 9; S.player.age = age; S.player.gender = 'm';
  S.money.cash = 1e9; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function child(S, age, extra = {}) {
  const ch = createPerson(S, { age, role: 'child', nationality: S.country });
  ch.alive = true; ch.residenceCountry = S.country; ch.city = S.city;
  ch.householdWith = 'player';
  Object.assign(ch, extra);
  S.people[ch.id] = ch; S.relations.childIds.push(ch.id);
  return ch;
}

/* 1. The farm is closed: a year of monthly sessions is capped, the
      record shows it, and the words stop claiming gains. */
{
  const S = life(); S.player.vitals.smarts = 80;
  const ch = child(S, 10); ch.vitals.smarts = 50; ch.vitals.happiness = 50;
  let lastTeach;
  for (let m = 0; m < 12; m++) {
    S.turn++; S.month = (S.month % 12) + 1;
    lastTeach = teachChild(S, ch.id);
    helpChildWithHomework(S, ch.id);
    playWithChild(S, ch.id);
  }
  assert.equal(ch.vitals.smarts, 50 + PARENTING_YEAR_CAPS.smarts,
    'a year of monthly teaching and homework adds the modelled ceiling of smarts, not fifty points');
  assert.equal(ch.vitals.happiness, 50 + PARENTING_YEAR_CAPS.happiness,
    'a year of monthly play adds the modelled ceiling of happiness, not fifty points');
  assert.equal(ch.development.sessions.teach, 12,
    'every teaching session is on the development record');
  assert.equal(lastTeach.msg, `Taught ${ch.firstName}. No new ground this year, and the record says so plainly.`,
    'once the year has taken what teaching can give, the message stops claiming a gain');
  assert.ok(ch.schoolExamStanding > 70,
    'homework help feeds the exam standing it is helping with');
}

/* 2. A parent's evenings are finite across all the children. */
{
  const S = life(); S.player.vitals.smarts = 80;
  const kids = [...Array(6)].map(() => child(S, 10));
  kids.forEach(k => { k.vitals.smarts = 50; });
  const results = kids.map(k => teachChild(S, k.id));
  assert.equal(results.filter(r => r.ok).length, 4,
    'four proper sessions fit in a month, however many children there are');
  assert.equal(results[4].msg,
    'There are no evenings left this month. Your time with the children is spent, and it does not stretch to another session.',
    'the fifth session is refused in whole words, not silently dropped');
  assert.equal(kids[5].vitals.smarts, 50,
    'the child who got no evening gained nothing');
  S.month = 10;
  assert.equal(teachChild(S, kids[5].id).ok, true,
    'a new month brings new evenings');
}

/* 3. Teen agency: refusal is real, free, and reversible. */
{
  const S = life(); S.player.vitals.smarts = 80;
  const ch = child(S, 16); ch.vitals.smarts = 50;
  ch.rel.affection = 5; ch.rel.resentment = 95;
  const before = JSON.stringify(S);
  assert.equal(teachChild(S, ch.id).ok, false,
    'a resentful sixteen-year-old does not sit for lessons');
  assert.equal(playWithChild(S, ch.id).ok, false,
    'a resentful sixteen-year-old does not play on command');
  assert.equal(helpChildWithHomework(S, ch.id).ok, false,
    'a resentful sixteen-year-old does not do homework at your table');
  assert.equal(JSON.stringify(S), before,
    'a refused session changes nothing on the record and spends no evening');
  const cash = S.money.cash;
  assert.equal(enrollChildInProgram(S, ch.id, 'club', 'soccer').ok, false,
    'a resentful teenager refuses the club outright');
  assert.equal(S.money.cash, cash,
    'the refused club charges nothing');
  ch.rel.resentment = 10; ch.rel.affection = 70;
  assert.equal(teachChild(S, ch.id).ok, true,
    'repairing the relationship reopens the door');
}

/* 4. Siblings exist for each other. */
{
  const S = life();
  const a = child(S, 8); const b = child(S, 6);
  a.vitals.happiness = 50; b.vitals.happiness = 50;
  assert.equal(playWithChild(S, a.id).ok, true);
  assert.equal(b.vitals.happiness, 51,
    'an afternoon playing with one child lifts the sibling who was around for it');
  assert.equal(b.development.siblingSessions, 1,
    'the sibling afternoon is recorded');
}

/* 5. Outing quote is still the charge, for a minor and an adult. */
{
  const S = life();
  const ch = child(S, 9);
  const cost = childOutingCostLocal(S);
  const cash = S.money.cash;
  assert.equal(takeChildOut(S, ch.id).ok, true);
  assert.equal(cash - S.money.cash, cost,
    'the day out charges exactly its printed cost');
}

/* 6. Development drifts from the record, once a year, subtly. */
{
  const S = life();
  const ch = child(S, 8);
  ch.vitals.health = 60; ch.vitals.happiness = 90; ch.vitals.smarts = 60;
  ch.clubTerms = [{ id: 'soccer', label: 'Soccer', year: S.year }];
  tickNpcAutonomyYearly(S);
  const after = { ...ch.vitals };
  assert.ok(after.health > 60 && after.health <= 62,
    'health recovers a little toward an ordinary baseline over a year');
  assert.ok(after.happiness < 90 && after.happiness >= 88,
    'happiness settles a little toward the middle of the road over a year');
  assert.equal(after.smarts, 61,
    'a club year moves smarts by one, not by a farmable leap');
  tickNpcAutonomyYearly(S);
  assert.deepEqual({ ...ch.vitals }, after,
    'running the autonomy pass twice in one year drifts nothing twice');
}

/* 7. School choice has a consequence at the first job. */
{
  const pay = {};
  for (const tier of [null, 'standard', 'international']) {
    const S = life('egy', 2020, 40);
    const ch = child(S, 12);
    ch.vitals.smarts = 60; ch.schoolExamStanding = 70; ch.traits.ambition = 50;
    for (let y = 0; y < 6; y++) {
      S.year = 2020 + y; S.month = 9;
      if (tier) enrollChildSchoolYear(S, ch.id, tier);
      tickChildSchooling(S);
      ch.age++;
    }
    ch.age = 22; S.year = 2030;
    ch.career = { title: 'School Leaver', monthlyIncomeNative: 0, savingsLocal: 0 };
    tickNpcAutonomyYearly(S);
    pay[tier || 'free'] = ch.career.monthlyIncomeNative;
  }
  assert.ok(pay.standard > pay.free,
    'six paid local years now show in the first offer, where before they paid the same as free school');
  assert.ok(pay.international > pay.standard,
    'six international years show more than six paid local years');
  assert.equal(schoolStandingBand({ schoolExamStanding: 30 }).label, 'a weak school record',
    'a weak school record is named as what it is');
}

/* 8. Teen part-time work: era and country gates, recorded pay kept. */
{
  assert.equal(partTimeMinAge('egy', 2026), 15,
    'part-time work in Egypt starts at fifteen in this modelled table');
  assert.equal(partTimeMinAge('usa', 2026), 16,
    'part-time work in the USA starts at sixteen in this modelled table');
  assert.equal(partTimeMinAge('usa', 1965), 15,
    'a teenager in 1965 could start a year earlier, as teenagers then did');
  const S = life();
  const ch = child(S, 16);
  ch.traits.ambition = 80; ch.schoolExamStanding = 70;
  ch.career = { title: 'Secondary Student', monthlyIncomeNative: 0, savingsLocal: 0 };
  tickNpcAutonomyYearly(S);
  assert.ok(ch.development.partTimeJob,
    'an ambitious sixteen-year-old starts recorded part-time work');
  assert.ok(ch.career.savingsLocal > 0,
    'half the part-time pay is actually kept as savings');
  assert.equal(ch.schoolExamStanding, 69,
    'the part-time hours cost a point of exam standing, and the record shows the trade');
  assert.ok(S.journal.some(j => j.text.includes('part-time work') && !j.text.includes('modelled')),
    'the part-time job is journalled in plain words, no modelled label');
  ch.age = 18; S.year++;
  tickNpcAutonomyYearly(S);
  assert.equal(ch.development.partTimeJob, null,
    'part-time work ends with school at eighteen');
  assert.ok(ch.career.savingsLocal > 0,
    'what was saved from part-time work stays saved');
}

/* 9. Support to an adult child: agency and saturating warmth. */
{
  const S = life();
  const rich = child(S, 30, { leftHome: true });
  rich.career = { title: 'Engineer', monthlyIncomeNative: 50000, savingsLocal: 500000 };
  const cash = S.money.cash;
  const refused = interactWithPerson(S, rich.id, 'financial_support', {});
  assert.equal(refused.ok, false,
    'a grown child earning well refuses a monthly allowance from a parent');
  assert.equal(S.money.cash, cash,
    'the refused support takes no money');
  const needy = child(S, 28, { leftHome: true });
  needy.career = { title: 'Seeking Work', monthlyIncomeNative: 0, savingsLocal: 0 };
  needy.rel.affection = 40;
  for (let m = 0; m < 12; m++) {
    S.turn++;
    interactWithPerson(S, needy.id, 'financial_support', {});
  }
  assert.ok(needy.rel.affection <= 60,
    'a year of monthly support buys at most the modelled ceiling of warmth, not sixty points');
  assert.ok(needy.career.savingsLocal > 0,
    'the support money itself still arrives every month it is sent');
}

/* 10. A newborn resembles the parents on the record. */
{
  const S = life('gbr', 2026, 40);
  const mother = createPerson(S, { age: 34, gender: 'f', role: 'child', nationality: 'egy', residenceCountry: 'gbr' });
  mother.alive = true; mother.leftHome = true; mother.religion = 'muslim';
  mother.vitals.smarts = 90; mother.traits.warmth = 90;
  const father = createPerson(S, { age: 36, gender: 'm', role: 'in-law', nationality: 'gbr', residenceCountry: 'gbr' });
  father.alive = true; father.religion = 'christian';
  father.vitals.smarts = 90; father.traits.warmth = 90;
  mother.spouseIds = [father.id]; father.spouseIds = [mother.id];
  S.people[mother.id] = mother; S.people[father.id] = father;
  S.relations.childIds.push(mother.id);
  npcHaveChild(S, mother, father);
  const baby = Object.values(S.people).find(p => p.age === 0);
  assert.ok(baby, 'the grandchild is born into the family');
  assert.equal(baby.religion, 'muslim',
    'the baby is raised in the faith of the household on the record, not the country default');
  assert.deepEqual(baby.development.homeLanguages, ['Arabic', 'English'],
    'the baby hears both parents home languages, named');
  const raw = createPerson(S, { age: 0, role: 'grandchild', nationality: 'gbr' });
  raw.vitals.smarts = 40;
  inheritNewborn(raw, [mother, father], 'gbr');
  assert.equal(raw.vitals.smarts, 65,
    'a newborn of two sharp parents starts between their record and its own draw');
}

/* 11. A jobless grown child can come home, and is not bounced out. */
{
  const S = life();
  const ch = child(S, 28, { leftHome: true });
  ch.householdWith = undefined;
  ch.career = { title: 'Seeking Work', monthlyIncomeNative: 0, savingsLocal: 0 };
  ch.rel.affection = 80;
  ensureDevelopment(ch).joblessSinceYear = S.year - 1;
  tickNpcAutonomyYearly(S);
  assert.equal(ch.leftHome, false,
    'after a year without work and with nothing saved, a grown child moves back home');
  assert.equal(ch.householdWith, 'player',
    'the returned child lives in this household on the record');
  assert.ok(S.journal.some(j => j.text.includes('moved back home after a year without work')),
    'the return home is journalled in whole words');
}

/* 12. Grandchild access goes through the parent. */
{
  const S = life('egy', 2026, 65);
  const son = child(S, 38, { leftHome: true });
  son.rel.affection = 0; son.rel.resentment = 100;
  const gc = createPerson(S, { age: 8, role: 'grandchild', nationality: 'egy' });
  gc.alive = true; gc.residenceCountry = 'egy'; gc.parentIds = [son.id];
  S.people[gc.id] = gc;
  const refused = interactWithPerson(S, gc.id, 'talk_visit', {});
  assert.equal(refused.ok, false,
    'a minor grandchild is not visited over the head of a parent who wants no contact');
  assert.ok(refused.msg.includes('That door opens through'),
    'the refusal names whose door it is');
  son.rel.affection = 80; son.rel.resentment = 0;
  assert.equal(interactWithPerson(S, gc.id, 'talk_visit', {}).ok, true,
    'when the parent relationship is repaired, the visit happens');
}

/* 13. The children card shows the development record. */
{
  const S = life();
  const ch = child(S, 16);
  ch.schoolExamStanding = 82;
  ensureDevelopment(ch).partTimeJob = { kind: 'cafe counter', monthly: 3000, sinceYear: S.year, country: 'egy' };
  const html = text(renderPeopleTabHtml(S, { peopleSub: 'children' }));
  assert.ok(html.includes('Exam standing 82%'),
    'the card prints the exam standing that feeds the first job offer');
  assert.ok(html.includes('Part-time cafe counter'),
    'the card prints the teenager part-time job');
  assert.ok(!html.includes('NaN'), 'no NaN on the children card');
}

console.log('weak21-c parenting ok');
