/* Playtest bugs, slice B — Shaimaa, Alexandria, poor, born 2000.
   Each assertion is the whole sentence the player reads, or the whole
   record the game keeps, not a substring that could pass on the wrong line. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, queueScene, netWorthLines, ensureExtendedState } from '../src/core/schema.js';
import { schoolYearLine } from '../src/systems/schoolCalendar.js';
import { getSchoolsFor } from '../src/data/institutions.js';
import { schoolAnnualFee, ensureSchoolLanguage, trackMinAge, setTrack, tickEducationYearly } from '../src/systems/careerEducationEngine.js';
import { childPocketMoneyMonthly, universityPocketMoneyMonthly } from '../src/systems/economyEngine.js';
import { partnerLabelFor, parentsSubjectVerb } from '../src/core/stateTruth.js';
import { eventGatePasses, sceneContradictions } from '../src/systems/eventEngine.js';
import * as marriage from '../src/systems/marriageFamilyEngine.js';
import { EVENTS_EVERYDAY_FAMILY } from '../src/data/eventsEverydayFamily.js';

/* Setup: typing a birth year re-reads the preset chips (DOM behaviour is
   asserted at the wiring, the one place it can be checked headlessly). */
const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.ok(mainSrc.includes("form.querySelectorAll('.nl-year-chip').forEach(c => c.classList.toggle('on', Number(c.dataset.year) === Number(d.birthYear)));"),
  'typing a birth year must move the highlighted chip to the typed year');

/* Newborn: home language only, no intake before she is a year old. */
const baby = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', familyTier: 'struggling', city: 'Alexandria' });
assert.deepEqual(baby.education.languages, ['Arabic'], 'a newborn in Alexandria knows Arabic, not English (Basic)');
assert.equal(schoolYearLine(baby),
  'School starts at age 6, in September 2006, and runs 3 terms a year. There is nothing to choose yet.');

/* One fee truth: the Experimental fee for the starting year is one number,
   whichever tab or card quotes it, and it is not the birth-year price. */
const experimental = getSchoolsFor('egy', 2006).find(s => s.id === 'egy_experimental_lang');
assert.equal(schoolAnnualFee(baby, experimental, 2006), 325,
  'the Experimental Language School fee for September 2006, the year she starts, is 325 EGP a year');
assert.notEqual(schoolAnnualFee(baby, experimental, 2006), schoolAnnualFee(baby, experimental, 2000),
  'the starting-year fee must not be the birth-year fee the Education tab used to quote');

/* English grows with the language school; no Thanaweya track at 12. */
const pupil = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', familyTier: 'struggling', city: 'Alexandria' });
pupil.player.age = 6; pupil.year = 2006; ensureSchoolLanguage(pupil, experimental);
assert.deepEqual(pupil.education.languages, ['Arabic', 'English (Basic)'],
  'a six-year-old starting at a language school has English (Basic)');
pupil.player.age = 12; pupil.year = 2012; ensureSchoolLanguage(pupil, experimental);
assert.deepEqual(pupil.education.languages, ['Arabic', 'English (Fluent)'],
  'six years at an Experimental Language School leaves her English fluent at 12, not still Basic');
assert.equal(trackMinAge(pupil), 15, 'an Egyptian pupil picks a Thanaweya track at 15');
assert.deepEqual(setTrack(pupil, 'thanaweya_science'),
  { ok: false, msg: 'You pick a school track in secondary school, from age 15 to 17.' });

/* Grammar: one parent covers, two parents cover, the family covers. */
const oneParent = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', city: 'Alexandria' });
oneParent.people[oneParent.relations.fatherId].alive = false;
assert.equal(parentsSubjectVerb(oneParent, 'cover', 'covers'), 'your mother covers');
const twoParents = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', city: 'Alexandria' });
assert.equal(parentsSubjectVerb(twoParents, 'cover', 'covers'), 'your parents cover');

/* Pocket money follows the parents' income, and a poor student's pocket
   money is not most of an adult food basket on top of paid fees. */
const student = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', familyTier: 'struggling', city: 'Alexandria' });
student.player.age = 19; student.year = 2019;
const pocket19 = universityPocketMoneyMonthly(student);
assert.ok(pocket19 > 0 && pocket19 < 300,
  `a poor student whose parents pay her fees gets ${pocket19} EGP a month pocket money at 19, not 870`);
student.people[student.relations.fatherId].career.monthlyIncomeNative = 0;
student.people[student.relations.motherId].career.monthlyIncomeNative = 0;
assert.equal(universityPocketMoneyMonthly(student), 0,
  'when both parents bring in nothing, pocket money stops instead of rising with prices');
student.player.age = 12; student.year = 2012;
assert.equal(childPocketMoneyMonthly(student), 0,
  'a child whose parents bring in nothing is not handed pocket money from nowhere');

/* Smarts cannot sit at 100 through childhood while the score reads 70. */
const bright = createNewLifeState({ seed: 5, country: 'egy', birthYear: 2000, city: 'Alexandria' });
bright.player.age = 8; bright.year = 2008;
bright.education.stage = 'primary'; bright.education.schoolId = 'egy_experimental_lang';
bright.education.academicSkill = 70; bright.player.vitals.smarts = 100;
tickEducationYearly(bright);
assert.equal(bright.player.vitals.smarts, 90, 'smarts at age 8 is capped at 90, not pinned at 100');
assert.ok(bright.education.academicSkill > 70,
  'a bright child\'s school score is pulled up toward her ability instead of lagging 30 points behind');

/* Pet cards need the pet; dorm cards need a student who left home. */
const adult = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', familyTier: 'struggling', city: 'Alexandria' });
adult.player.age = 24; adult.year = 2024;
assert.equal(eventGatePasses({ id: 'x', gates: { hasPet: 'cat' } }, adult), false,
  'the cat vet card does not fire in a home with no cat');
adult.pets = [{ specId: 'cat_mau', species: 'cat' }];
assert.equal(eventGatePasses({ id: 'x', gates: { hasPet: 'cat' } }, adult), true,
  'the cat vet card fires when a cat is owned');
adult.pets = [];
assert.deepEqual(
  sceneContradictions(adult, { title: 'The Cat Needs the Vet', build: () => ({ title: 'The Cat Needs the Vet', text: 'The cat is ill.' }) }),
  ['cat named, none owned']);
adult.education.university = { id: 'egy_alex', country: 'egy' };
assert.equal(eventGatePasses({ id: 'x', gates: { universityAway: true } }, adult), false,
  'studying at Alexandria University while living in Alexandria is not far from home');
adult.education.university = { id: 'egy_cairo', country: 'egy' };
assert.equal(eventGatePasses({ id: 'x', gates: { universityAway: true } }, adult), true,
  'studying in Cairo while living in Alexandria is away from home');

/* Location: a friend in Mansoura is not at an Alexandria door, and one
   person cannot star in card after card. */
adult.people.habiba = { id: 'habiba', firstName: 'Habiba', fullName: 'Habiba X', alive: true, age: 24, gender: 'f', city: 'Mansoura', residenceCountry: 'egy', role: 'friend', rel: { affection: 60, trust: 60 } };
adult.relations.friendIds = ['habiba'];
assert.equal(eventGatePasses({ id: 'x', gates: { requiredPeople: ['friend'], people: { friend: { sameCity: true } } } }, adult), false,
  'Habiba in Mansoura does not turn up at a door in Alexandria');
adult.people.habiba.city = 'Alexandria';
assert.equal(eventGatePasses({ id: 'x', gates: { requiredPeople: ['friend'], people: { friend: { sameCity: true } } } }, adult), true,
  'Habiba in Alexandria can turn up at the door');
adult.eventHistory = Array.from({ length: 6 }, () => ({ participants: { friend: 'habiba' } }));
assert.equal(eventGatePasses({ id: 'x', gates: { requiredPeople: ['friend'] } }, adult), false,
  'the same friend does not star in a seventh card in a row');
adult.eventHistory = [];

/* Repeats expire even when the amount changes, and say so in plain words. */
const loop = createNewLifeState({ seed: 3, country: 'egy', birthYear: 2000 });
const presentations = [];
for (let i = 0; i < 5; i++) {
  loop.activeScene = null; loop.sceneQueue = [];
  presentations.push(queueScene(loop, {
    key: 'ib' + i, title: 'A message from Ibrahim', maxPerLife: 99,
    text: `Ibrahim asks about the ${1000 + i * 137} pounds again.`,
    choices: [{ label: 'Reply' }],
  }));
}
assert.deepEqual(presentations, [true, true, true, false, false],
  'the same card with a changing amount is presented three times and then expires');
assert.equal(loop.journal[0].text,
  '"A message from Ibrahim" came up again and again without being settled, so it was closed. Life moved on.');

/* A girl of 13 goes to a salon, not a barber. */
const girl = createNewLifeState({ seed: 11, country: 'egy', birthYear: 2000, gender: 'f', city: 'Alexandria' });
girl.player.age = 13; girl.year = 2013;
const haircut = EVENTS_EVERYDAY_FAMILY.find(e => e.id === 'ev_life_bad_haircut');
const haircutScene = haircut.build(girl, {});
assert.equal(haircutScene.text,
  `You asked for a trim at a new salon in ${girl.city}. What you got is uneven on one side and far shorter than you asked for on the other. You stare at the mirror, unsure whether to say something.`);

/* A prospective match is not a boyfriend, and the engagement money is
   itemised: gold received, mahr agreed, screening paid. */
const bride = createNewLifeState({ country: 'egy', seed: 7, gender: 'f', birthYear: 1990, city: 'Alexandria' });
ensureExtendedState(bride); bride.player.age = 30; bride.year = 2020; bride.money.cash = 500000;
const intro = marriage.introducePartnerProspect(bride, 'family_intro');
assert.equal(intro.ok, true);
assert.equal(partnerLabelFor(bride, intro.partner), 'prospective match',
  'a man the family introduced is a prospective match, not a boyfriend');
intro.partner.courtship.startedAt = bride.year * 12 + bride.month - 6;
intro.partner.rel.affection = 95; intro.partner.rel.trust = 95;
const quote = marriage.engagementQuote(bride, 'standard');
assert.equal(quote.goldCash, 0, 'the bride does not pay cash for her own shabka');
const engaged = marriage.proposeEngagement(bride, 'standard', true);
assert.equal(engaged.ok, true);
assert.equal(bride.money.goldGrams21k, quote.shabkaGrams,
  'the shabka gold lands in her holdings, where net worth can name it');
assert.equal(netWorthLines(bride).find(l => l.id === 'gold').label,
  `Gold, ${quote.shabkaGrams}g of 21K`,
  'net worth names the gold by its grams instead of an unexplained jump');
const journalLine = bride.journal[0].text;
assert.ok(journalLine.startsWith(`Officially engaged to ${intro.partner.fullName}! ${intro.partner.firstName} presented you ${quote.shabkaGrams}g of 21K gold shabka,`),
  'the journal says who presented the gold and that it is hers');
assert.ok(journalLine.includes('Prompt mahr of ') && journalLine.includes('is agreed and due to you at the wedding, not paid today.'),
  'the journal says the prompt mahr is due at the wedding, not paid today');
assert.ok(journalLine.includes('Deferred mahr of ') && journalLine.includes('comes due only on divorce or death.'),
  'the journal says the deferred mahr is contingent');
assert.ok(journalLine.includes('You paid ') && journalLine.includes('for the premarital screening.'),
  'the journal says the screening is the money she paid today');

console.log('playtest-bugs-b ok');
