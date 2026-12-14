// Batch24 family spacing: a birth used to cost the mother no time. Trying
// switched off at delivery, but one tap the next month restored the full
// monthly chance, so babies could arrive about ten months apart for years.
// Pins: six months with no new pregnancy after a birth, half chance to
// twelve months, the record is per mother, an old save derives it from the
// youngest child's birth month, the clinic waits too and takes no money,
// age/health/father's age lower the one monthly chance, twins on the
// pregnancy record are two children, and both screens say the wait.
import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import {
  setTryingForBaby, startPregnancy, tickMarriageAndFamilyMonthly,
  motherRecoveryMonthsLeft, monthsSinceLastBirth, conceptionChanceMonthly
} from '../src/systems/marriageFamilyEngine.js';
import { undergoSurgeryOrFertility } from '../src/systems/completeLifeSystems.js';
import { personMind } from '../src/systems/personMind.js';
import { tickSpouseAutonomy } from '../src/systems/spouseAutonomy.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const text = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function mk({ playerGender = 'm', motherAge = 30, fatherAge = 30 } = {}) {
  const s = createNewLifeState({ seed: 7, country: 'gbr', birthYear: 2000, gender: playerGender });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4;
  s.player.age = playerGender === 'f' ? motherAge : fatherAge;
  s.player.vitals.health = 85;
  const p = createPerson(s, {
    age: playerGender === 'f' ? fatherAge : motherAge,
    gender: playerGender === 'f' ? 'm' : 'f',
    role: 'spouse', nationality: 'gbr', residenceCountry: 'gbr'
  });
  p.vitals.health = 85;
  s.people[p.id] = p;
  s.relations.spouseIds = [p.id];
  personMind(s, p).wantsChildren = true;
  s.medical.fertilityScore = 85;
  s.money.cash = 1e8;
  return { s, p };
}
function advance(s, months) {
  for (let i = 0; i < months; i++) {
    s.month += 1;
    if (s.month > 12) { s.month = 1; s.year += 1; }
    tickMarriageAndFamilyMonthly(s);
  }
}
const motherOf = (s, p) => (s.player.gender === 'f' ? s.player : p);
const fatherOf = (s, p) => (s.player.gender === 'f' ? p : s.player);

// 1. A birth records the spacing, and no route conceives during recovery.
{
  const { s, p } = mk();
  s.marriage.pregnancy = { motherId: p.id, dueMonths: 1, babyCount: 1 };
  tickMarriageAndFamilyMonthly(s);
  assert.equal(s.relations.childIds.length, 1, 'the baby is born');
  assert.equal(s.marriage.lastBirthByMother[p.id], s.year * 12 + s.month, 'the birth month is recorded for the mother');
  assert.equal(motherRecoveryMonthsLeft(s, p.id), 6, 'six months of recovery start at the birth');
  const on = setTryingForBaby(s, true);
  assert.equal(on.ok, true, 'trying may be turned on during recovery');
  assert.equal(on.msg, `Trying is on. ${p.firstName} is still recovering from the last birth, so the chance starts again in 6 months.`);
  s.medical.fertilityScore = 10000; // even an absurd score cannot beat recovery
  advance(s, 5);
  assert.equal(s.marriage.pregnancy, null, 'no conception in the first six months after a birth');
  assert.equal(s.relations.childIds.length, 1, 'no second baby ten months after the first');
  assert.equal(startPregnancy(s, p.id).ok, false, 'the one pregnancy writer refuses during recovery');
  s.medical.fertilityScore = 0; // keep the next tick from conceiving on its own
  advance(s, 1);
  assert.equal(motherRecoveryMonthsLeft(s, p.id), 0, 'recovery ends six months after the birth');
  assert.equal(startPregnancy(s, p.id, { babyCount: 1 }).ok, true, 'a pregnancy may start once she has recovered');
}

// 2. The one monthly chance: spacing, health, father's age, mother's age.
{
  const { s, p } = mk();
  const mother = motherOf(s, p), father = fatherOf(s, p);
  assert.equal(conceptionChanceMonthly(s, mother, father), 0.18, 'full chance with no recent birth');
  s.marriage.lastBirthByMother = { [p.id]: s.year * 12 + s.month - 8 };
  assert.equal(conceptionChanceMonthly(s, mother, father), 0.09, 'half chance eight months after a birth');
  s.marriage.lastBirthByMother[p.id] -= 4;
  assert.equal(conceptionChanceMonthly(s, mother, father), 0.18, 'full chance again twelve months after a birth');
  mother.vitals.health = 30;
  assert.equal(conceptionChanceMonthly(s, mother, father), 0.09, 'poor health halves the chance');
  mother.vitals.health = 85; father.age = 65;
  assert.ok(Math.abs(conceptionChanceMonthly(s, mother, father) - 0.108) < 1e-9, "an older father lowers the chance");
  father.age = 30; mother.age = 46;
  assert.equal(conceptionChanceMonthly(s, mother, father), 0, 'no own-egg chance from 46');
  assert.equal(setTryingForBaby(s, true).msg, 'From 46, no baby with her own eggs. The switch stays off.');
  assert.equal(s.marriage.tryingForBaby, false, 'the switch did not turn on at 46');
}

// 3. An old save with no record derives recovery from the child's birth
//    month, and recovery belongs to the mother, not the household.
{
  const { s, p } = mk();
  delete s.marriage.lastBirthByMother;
  const baby = createPerson(s, { age: 0, gender: 'f', role: 'child', birthYear: 2030, birthMonth: 2 });
  baby.parentIds = ['player', p.id];
  s.people[baby.id] = baby;
  s.relations.childIds = [baby.id];
  assert.equal(monthsSinceLastBirth(s, p.id), 2, 'derived from the youngest child, nothing invented');
  assert.equal(motherRecoveryMonthsLeft(s, p.id), 4, 'four months of recovery remain');
  const secondWife = createPerson(s, { age: 28, gender: 'f', role: 'spouse', nationality: 'gbr' });
  s.people[secondWife.id] = secondWife;
  assert.equal(motherRecoveryMonthsLeft(s, secondWife.id), 0, "one wife recovering does not block another");
}

// 4. The clinic waits for recovery and for a together spouse, takes no
//    money when it refuses, and a cycle no longer raises the home score.
{
  const { s, p } = mk();
  s.marriage.lastBirthByMother = { [p.id]: s.year * 12 + s.month - 2 };
  const cash = s.money.cash;
  const refused = undergoSurgeryOrFertility(s, 'ivf', 'ivf');
  assert.equal(refused.ok, false, 'the clinic refuses during recovery');
  assert.equal(refused.msg, 'Still recovering from the last birth. A cycle can start again in 4 months.');
  assert.equal(s.money.cash, cash, 'no money moved');
  s.marriage.lastBirthByMother = {};
  p.relationshipProgress = { stage: 'separated' };
  assert.equal(undergoSurgeryOrFertility(s, 'ivf', 'ivf').ok, false, 'no clinic cycle with a separated spouse');
  assert.equal(s.money.cash, cash, 'still no money moved');
  p.relationshipProgress = { stage: 'together' };
  const score = s.medical.fertilityScore;
  assert.equal(undergoSurgeryOrFertility(s, 'ivf', 'ivf').ok, true, 'a cycle runs when she has recovered');
  assert.equal(s.medical.fertilityScore, score, 'a paid cycle does not permanently raise the chance at home');
}

// 5. Twins on the record are two children; a female player's baby records
//    both parents once, not the player twice.
{
  const { s, p } = mk({ playerGender: 'f' });
  s.marriage.pregnancy = { motherId: 'player', dueMonths: 1, babyCount: 2 };
  tickMarriageAndFamilyMonthly(s);
  assert.equal(s.relations.childIds.length, 2, 'twins are two children');
  const [a, b] = s.relations.childIds.map(id => s.people[id]);
  assert.notEqual(a.firstName, b.firstName, 'twins do not share a name');
  assert.deepEqual(a.parentIds, ['player', p.id], 'both parents, each once');
  assert.deepEqual(b.parentIds, ['player', p.id], 'both parents, each once');
  assert.ok(s.journal.some(j => String(j.text || j).includes(`Your twins ${a.fullName} and ${b.fullName} were born healthy in ${s.city}!`)), 'the journal names both twins');
  assert.equal(motherRecoveryMonthsLeft(s, 'player'), 6, 'the player mother recovers too');
}

// 6. The switch refuses plainly when it cannot mean anything.
{
  const { s, p } = mk();
  s.marriage.pregnancy = { motherId: p.id, dueMonths: 5, babyCount: 1 };
  assert.equal(setTryingForBaby(s, true).msg, 'Already expecting a baby.');
  s.marriage.pregnancy = null;
  s.player.age = 17;
  assert.equal(setTryingForBaby(s, true).msg, 'Trying for a baby opens at 18.');
  assert.equal(startPregnancy(s, 'player').ok, false, 'a male player cannot be recorded as the mother');
}

// 7. Both screens say the wait, in the same words.
{
  const { s, p } = mk();
  const baby = createPerson(s, { age: 0, gender: 'm', role: 'child', birthYear: 2030, birthMonth: 3 });
  baby.parentIds = ['player', p.id];
  s.people[baby.id] = baby;
  s.relations.childIds = [baby.id];
  s.marriage.lastBirthByMother = { [p.id]: s.year * 12 + s.month - 1 };
  setTryingForBaby(s, true);
  const sentence = `${p.firstName} is still recovering from the last birth, so the chance starts again in 5 months`;
  assert.ok(text(renderPeopleTabHtml(s, { peopleSub: 'marriage' })).includes(sentence), 'the marriage tab says the wait beside the switch');
  assert.ok(text(renderPeopleTabHtml(s, { peopleSub: 'children' })).includes(sentence), 'the Children tab says the same wait');
}

// 8. She stops asking for another child at the family size she wanted.
{
  const { s, p } = mk();
  const mind = personMind(s, p);
  mind.family = 60; // wanted size 3
  for (let i = 0; i < 3; i++) {
    const ch = createPerson(s, { age: 3 + i, gender: 'f', role: 'child' });
    s.people[ch.id] = ch;
    s.relations.childIds.push(ch.id);
  }
  for (let i = 0; i < 36; i++) {
    s.month += 1;
    if (s.month > 12) { s.month = 1; s.year += 1; }
    tickSpouseAutonomy(s);
    assert.notEqual(mind.pending?.kind, 'kids', 'she does not ask past the family size she wanted');
  }
}

console.log('Family spacing: recovery after a birth, half chance to a year, per-mother record, clinic waits, twins delivered, screens agree.');
