import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../src/systems/eventEngine.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  ALL_RANDOM_LIFE_EVENTS, eventGatePasses, getRandomLifeEventById,
  resolveEventCtx, sceneContradictions,
} from '../src/systems/eventEngine.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state({ age = 40, year = 2026, month = 6, country = 'egy' } = {}) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.country = country; S.homeCountry = country; S.year = year; S.month = month;
  S.pacing = 'monthly'; S.player.age = age;
  S.money.cash = 0; S.money.savings = 0;
  S.relations.childIds = []; S.relations.spouseIds = []; S.relations.partnerId = null;
  S.relations.siblingIds = []; S.relations.friendIds = [];
  if (S.relations.motherId && S.people[S.relations.motherId]) S.people[S.relations.motherId].alive = true;
  if (S.relations.fatherId && S.people[S.relations.fatherId]) S.people[S.relations.fatherId].alive = true;
  S.career.employed = false; S.career.job = null; S.cars = [];
  S.housing.mode = 'owned';
  S.player.vitals = { health: 85, happiness: 70, stress: 30, smarts: 60, looks: 60 };
  S.player.appearance.glasses = false;
  delete S.player.appearance.shavedHead;
  delete S.player.appearance.greyHair;
  S.skills.creativity = 30;
  S.insurance = { health: false, auto: false, home: false, employerHealth: false };
  S.medical.conditions = []; S.medical.healthInsurance = false;
  delete S.medical.lastCheckupPeriod;
  S.habitUse = {};
  return S;
}
const gate = (S, id) => eventGatePasses(getRandomLifeEventById(id), S, { ignoreHistory: true });
const build = (S, id) => getRandomLifeEventById(id).build(S, resolveEventCtx(S, getRandomLifeEventById(id)));

/* The 15 cards batch 5 left age-only. At this base (main 541555bf, before
   batch 5 lands) the age-only pool is 71 of 642; converting these 15 takes
   it to 56, and to 0 once batch 5's 56 conversions are also in. */
const CONVERTED = [
  'ev_life_bad_haircut', 'ev_life_new_shoes_blister', 'ev_life_old_song',
  'ev_life_first_grey_hair', 'ev_health_toothache', 'ev_health_checkup',
  'ev_health_food_poisoning', 'ev_health_sprained_ankle', 'ev_health_migraine',
  'ev_health_skin_rash', 'ev_health_broken_arm', 'ev_health_dental_check',
  'ev_health_hearing_test', 'ev_lived_cafe_notebook', 'ev_lived_repair_table',
];
for (const id of CONVERTED) {
  const ks = Object.keys(getRandomLifeEventById(id)?.gates || {})
    .filter((k) => !['minAge', 'maxAge'].includes(k));
  ok(ks.length > 0, `${id} gates on state, not age alone`);
}
const ageOnly = ALL_RANDOM_LIFE_EVENTS.filter((e) =>
  Object.keys(e.gates || {}).every((k) => ['minAge', 'maxAge'].includes(k)));
ok(ALL_RANDOM_LIFE_EVENTS.length === 642, `642 cards, got ${ALL_RANDOM_LIFE_EVENTS.length}`);
ok(ageOnly.length === 56, `age-only cards 71 -> 56 at this base, got ${ageOnly.length}`);
ok(!ageOnly.some((e) => CONVERTED.includes(e.id)), 'none of the 15 is age-only any more');

/* Hair: a shaved head has no trim to ruin and no first grey hair to find;
   the grey card writes the record it names. */
{
  const S = state();
  ok(gate(S, 'ev_life_bad_haircut'), 'hair on record, a bad haircut may land');
  ok(gate(S, 'ev_life_first_grey_hair'), 'no grey yet, the first may be found');
  build(S, 'ev_life_first_grey_hair').choices[0].effect(S);
  ok(S.player.appearance.greyHair === true, 'finding it writes greyHair');
  ok(!gate(S, 'ev_life_first_grey_hair'), 'grey on record, no first grey hair again');
  const S2 = state();
  build(S2, 'ev_health_hair_loss').choices[0].effect(S2);
  ok(S2.player.appearance.shavedHead === true, 'shaving it off writes shavedHead');
  ok(!gate(S2, 'ev_life_bad_haircut'), 'a shaved head gets no bad-trim card');
  ok(!gate(S2, 'ev_life_first_grey_hair'), 'a shaved head gets no first-grey card');
}

/* Feet and ankles follow the life on record: on your feet lately, or frail. */
{
  const S = state();
  ok(!gate(S, 'ev_life_new_shoes_blister'), 'no walking life lately, no blister card');
  ok(!gate(S, 'ev_health_sprained_ankle'), 'sedentary and healthy, no sprain card');
  ok(!gate(S, 'ev_health_broken_arm'), 'sedentary and healthy, no broken arm');
  S.habitUse.jog = { year: 2026, month: 5, count: 2, total: 4 };
  ok(gate(S, 'ev_life_new_shoes_blister'), 'a runner may blister in new shoes');
  ok(gate(S, 'ev_health_sprained_ankle'), 'a runner may sprain an ankle');
  ok(gate(S, 'ev_health_broken_arm'), 'an active life may break an arm');
  const frail = state({ age: 70 });
  frail.player.vitals.health = 40;
  ok(gate(frail, 'ev_health_sprained_ankle'), 'a frail life may sprain an ankle on a step');
  ok(gate(frail, 'ev_health_broken_arm'), 'a frail 70-year-old may break an arm (no 60 cap)');
  build(frail, 'ev_health_broken_arm').choices[0].effect(frail);
  ok(frail.medical.lastFractureYear === 2026, 'the fracture date goes on record');
}

/* The old song needs a past that is actually past: someone lost, or abroad. */
{
  const S = state();
  ok(!gate(S, 'ev_life_old_song'), 'parents alive, at home: no song from another life');
  S.people[S.relations.motherId].alive = false;
  ok(gate(S, 'ev_life_old_song'), 'someone lost, the song may land');
  const away = state();
  away.country = 'gbr';
  ok(gate(away, 'ev_life_old_song'), 'living abroad, the song may land');
}

/* Toothache is the untreated sequel, not a second copy of the life card. */
{
  const S = state();
  ok(!gate(S, 'ev_health_toothache'), 'no untreated tooth on record, no sequel');
  S.eventOutcomes = { ev_life_toothache: { choiceIndex: 0, year: 2026, month: 1 } };
  ok(!gate(S, 'ev_health_toothache'), 'saw the dentist, no sequel');
  S.eventOutcomes.ev_life_toothache.choiceIndex = 1;
  S.month = 2;
  ok(!gate(S, 'ev_health_toothache'), 'one month on is too soon');
  S.month = 6;
  ok(gate(S, 'ev_health_toothache'), 'left to painkillers, the tooth comes back');
  ok(/left to painkillers/.test(build(S, 'ev_health_toothache').text),
    'the sequel says what it is a sequel to');
}

/* Routine care needs reachable care: cover, a public system that covers
   most of it, or the cash. And not a check-up you just had. */
{
  const S = state(); // egy, uninsured, no cash
  ok(!gate(S, 'ev_health_checkup'), 'no cover, no cash, low public coverage: no routine check-up');
  ok(!gate(S, 'ev_health_dental_check'), 'no cover and no cash: no billed fillings');
  S.insurance.health = true;
  ok(gate(S, 'ev_health_checkup'), 'insured, the check-up may land');
  ok(gate(S, 'ev_health_dental_check'), 'insured, the dental check may land');
  build(S, 'ev_health_checkup').choices[0].effect(S);
  ok(S.medical.lastCheckupPeriod === 2026 * 12 + 6, 'the check-up date goes on record');
  ok(!gate(S, 'ev_health_checkup'), 'a check-up last month is not routine again yet');
  const pub = state({ country: 'gbr' });
  ok(gate(pub, 'ev_health_checkup'), 'a public system covering most care reaches the check-up');
  const cash = state();
  cash.money.cash = 10000000;
  ok(gate(cash, 'ev_health_checkup'), 'cash in hand reaches a private check-up');
  ok(gate(cash, 'ev_health_dental_check'), 'cash in hand reaches the dentist');
  const kid = state({ age: 14 });
  kid.insurance.health = true;
  ok(!gate(kid, 'ev_health_dental_check'), 'a child is not billed for fillings');
  build(cash, 'ev_health_dental_check').choices[2].effect(cash);
  ok(cash.medical.untreatedCavities === true, 'leaving both cavities goes on record');
  build(cash, 'ev_health_dental_check').choices[0].effect(cash);
  ok(cash.medical.untreatedCavities === false, 'getting the fillings clears it');
}

/* Seasons and triggers: summer food, a stressed or known migraine, skin
   on record or a new product or summer heat. */
{
  const winter = state({ month: 1 });
  ok(!gate(winter, 'ev_health_food_poisoning'), 'no summer-spoiled meal in January');
  ok(gate(state({ month: 7 }), 'ev_health_food_poisoning'), 'July food may turn');
  ok(gate(state({ month: 1, country: 'aus' }), 'ev_health_food_poisoning'),
    'January is summer in Australia');
  ok(!gate(state({ month: 7, country: 'aus' }), 'ev_health_food_poisoning'),
    'July is winter in Australia');
  const calm = state();
  ok(!gate(calm, 'ev_health_migraine'), 'calm, no migraine on record: no migraine card');
  calm.player.vitals.stress = 70;
  ok(gate(calm, 'ev_health_migraine'), 'a first migraine under real stress');
  build(calm, 'ev_health_migraine').choices[1].effect(calm);
  ok(calm.medical.conditions.some((c) => c.id === 'migraine' && c.managed === true),
    'migraine medicine writes the diagnosis, managed');
  calm.player.vitals.stress = 10;
  ok(gate(calm, 'ev_health_migraine'), 'a known migraineur may get another');
  const skin = state({ month: 1 });
  ok(!gate(skin, 'ev_health_skin_rash'), 'winter, no skin on record, no new product: no rash');
  skin.habitUse.skincare = { year: 2026, month: 1, count: 1, total: 1 };
  ok(gate(skin, 'ev_health_skin_rash'), 'a new product lately may bring a rash');
  const eczema = state({ month: 1 });
  eczema.medical.conditions = [{ id: 'eczema', label: 'Eczema' }];
  ok(gate(eczema, 'ev_health_skin_rash'), 'eczema on record may flare');
  ok(gate(state({ month: 7 }), 'ev_health_skin_rash'), 'summer heat may bring a rash');
}

/* Hearing: older ears or years of loud rooms; the loss goes on record. */
{
  const S = state({ age: 50 });
  ok(!gate(S, 'ev_health_hearing_test'), '50, no loud rooms on record: no hearing loss card');
  S.habitUse.club = { year: 2026, month: 5, count: 6, total: 9 };
  ok(gate(S, 'ev_health_hearing_test'), 'years of clubs may cost hearing');
  ok(gate(state({ age: 65 }), 'ev_health_hearing_test'), 'older ears may lose hearing');
  build(S, 'ev_health_hearing_test').choices[2].effect(S);
  const loss = S.medical.conditions.find((c) => c.id === 'hearing_loss');
  ok(loss && loss.managed === false, 'pretending records the loss untreated');
  ok(!gate(S, 'ev_health_hearing_test'), 'hearing loss on record is not diagnosed again');
}

/* Lived life: an idea following you around, and a 2010s repair session. */
{
  const S = state();
  ok(!gate(S, 'ev_lived_cafe_notebook'), 'calm and uncreative on record: no loose idea');
  S.player.vitals.stress = 55;
  ok(gate(S, 'ev_lived_cafe_notebook'), 'a stressed life may need the bench');
  const maker = state();
  maker.skills.creativity = 60;
  ok(gate(maker, 'ev_lived_cafe_notebook'), 'a creative life may sketch the idea');
  ok(!gate(state({ year: 1995, age: 30 }), 'ev_lived_repair_table'),
    'no community repair session in 1995');
  ok(gate(state({ year: 2026, age: 30 }), 'ev_lived_repair_table'),
    'a repair session may exist in 2026');
}

/* Contradiction gate and placeholder text. */
{
  const S = state();
  ok(sceneContradictions(S, { title: 'x', text: 'You clean your hearing aid.', choices: [] })
    .some((x) => /hearing aid/.test(x)), 'contradiction: hearing aid not on record');
  S.player.appearance.greyHair = true;
  ok(sceneContradictions(S, { title: 'x', text: 'Your first grey hair catches the light.', choices: [] })
    .some((x) => /grey/.test(x)), 'contradiction: first grey hair when grey is on record');
  for (const f of ['eventsBusiness.js', 'eventsMoneyHealthCareer.js']) {
    const src = fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8');
    ok(!/your city/.test(src), `${f} names the recorded city, not "your city"`);
  }
  for (const id of CONVERTED) {
    const S2 = state({ age: 65, month: 7 });
    S2.insurance.health = true;
    S2.habitUse = { jog: { year: 2026, month: 6, count: 2, total: 4 }, club: { year: 2026, month: 6, count: 6, total: 9 } };
    S2.eventOutcomes = { ev_life_toothache: { choiceIndex: 1, year: 2026, month: 1 } };
    const scene = build(S2, id);
    ok(scene && scene.text && !/your city/.test(scene.text), `${id} builds without placeholder city`);
    ok(!scene.choices.some((c) => /\([+-](happiness|health|stress|smarts|looks)/i.test(c.label)),
      `${id} labels carry no stat spoilers`);
  }
}

console.log(`fixed-cards-batch6-acute-gates: ${checks} checks pass`);
