import assert from 'node:assert/strict';
import '../src/systems/eventEngine.js';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import {
  ALL_RANDOM_LIFE_EVENTS, eventGatePasses, getRandomLifeEventById,
  resolveEventCtx, sceneContradictions,
} from '../src/systems/eventEngine.js';
import { COUNTRY_IDS } from '../src/data/countries.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state({ age = 40, year = 2026, month = 6, country = 'egy' } = {}) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.country = country; S.homeCountry = country; S.year = year; S.month = month;
  S.pacing = 'monthly'; S.player.age = age;
  S.money.cash = 2000000; S.money.savings = 0; S.money.goldGrams21k = 0;
  S.relations.childIds = []; S.relations.spouseIds = []; S.relations.partnerId = null;
  S.relations.siblingIds = []; S.relations.friendIds = [];
  S.career.employed = false; S.career.job = null; S.cars = [];
  S.housing.mode = 'owned';
  S.player.vitals = { health: 85, happiness: 70, stress: 30, smarts: 60, looks: 60 };
  S.player.appearance.glasses = false;
  S.medical.conditions = []; S.habitUse = {};
  return S;
}
const gate = (S, id) => eventGatePasses(getRandomLifeEventById(id), S, { ignoreHistory: true });
const build = (S, id) => getRandomLifeEventById(id).build(S, resolveEventCtx(S, getRandomLifeEventById(id)));

/* The batch: every converted card declares more than the player's age,
   except the dental check, whose conversion is the adult billing age. */
const CONVERTED = [
  'ev_life_found_wallet','ev_life_stray_cat','ev_life_puncture','ev_life_taxi_overcharge',
  'ev_life_bus_breakdown','ev_life_queue_jumper','ev_life_stranger_directions',
  'ev_life_cafe_closes','ev_life_new_cafe','ev_life_twisted_ankle','ev_life_wallet_stolen',
  'ev_life_pickpocket_caught','ev_life_toothache','ev_life_headache_pharmacy',
  'ev_life_oversleep_weekend','ev_life_lottery_win_small','ev_life_lottery_nothing',
  'ev_life_charity_door','ev_life_local_match','ev_life_street_festival',
  'ev_life_birthday_forgotten','ev_life_reading_glasses','ev_life_new_year_resolution',
  'ev_life_found_old_letter','ev_life_childhood_toy','ev_money_gold_rise','ev_money_zakat_due',
  'ev_health_common_cold','ev_health_flu','ev_health_gym_injury','ev_health_eye_test',
  'ev_health_blood_pressure','ev_health_insomnia','ev_health_weight_gain',
  'ev_health_smoking_cough','ev_health_knee_pain','ev_health_vitamin_deficiency',
  'ev_health_appendicitis','ev_health_gym_membership','ev_health_running_habit',
  'ev_health_yoga_class','ev_health_meditation','ev_health_therapy_first',
  'ev_health_lasik','ev_health_braces_adult','ev_health_vaccination',
  'ev_health_allergy_season','ev_health_diabetes_scare','ev_health_cholesterol',
  'ev_health_cancer_screening','ev_health_quit_sugar','ev_health_swimming',
  'ev_health_old_age_aches','ev_lived_rooftop_sky','ev_lived_future_letter','ev_health_hair_loss',
];
for (const id of CONVERTED) {
  const ks = Object.keys(getRandomLifeEventById(id)?.gates || {})
    .filter((k) => !['minAge', 'maxAge'].includes(k));
  ok(ks.length > 0, `${id} gates on state, not age alone`);
}
/* Age-only pool: 71 of 642 before this batch, 15 after. The 15 left are
   generic acute cards (toothache, sprain, migraine, rash...) plus the two
   whose build reads the record in its words: the haircut and the check-up. */
const ageOnly = ALL_RANDOM_LIFE_EVENTS.filter((e) =>
  Object.keys(e.gates || {}).every((k) => ['minAge', 'maxAge'].includes(k)));
ok(ageOnly.length === 15, `age-only cards down to 15, got ${ageOnly.length}`);
ok(getRandomLifeEventById('ev_health_dental_check').gates.minAge === 18,
  'a child is not billed for fillings');

/* Habits are the record: injury cards need the habit, offer cards need
   its absence, the smoker's cough needs a recent smoking record. */
{
  const S = state();
  ok(!gate(S, 'ev_health_gym_injury'), 'no gym habit, no gym injury');
  ok(gate(S, 'ev_health_gym_membership'), 'no gym habit, the offer may land');
  S.habitUse.gym = { year: 2026, month: 5, count: 3, total: 9 };
  ok(gate(S, 'ev_health_gym_injury'), 'a gym habit can pull a shoulder');
  ok(!gate(S, 'ev_health_gym_membership'), 'a regular is not sold a first membership');
  ok(!gate(S, 'ev_life_twisted_ankle'), 'no running habit, no run to twist an ankle on');
  S.habitUse.jog = { year: 2026, month: 5, count: 2, total: 4 };
  ok(gate(S, 'ev_life_twisted_ankle'), 'a runner may twist an ankle');
  ok(!gate(S, 'ev_health_running_habit'), 'a runner is not invited to start running');
  ok(!gate(S, 'ev_health_smoking_cough'), 'never smoked, no smoker cough');
  S.habitUse.smoke = { year: 2024, month: 1, count: 1, total: 20 };
  ok(!gate(S, 'ev_health_smoking_cough'), 'quit two years ago, no morning cough card');
  S.habitUse.smoke = { year: 2026, month: 4, count: 2, total: 20 };
  ok(gate(S, 'ev_health_smoking_cough'), 'a current smoker may get the cough');
}

/* Glasses are worn or not, on the record, and buying writes the flag. */
{
  const S = state({ age: 45 });
  ok(gate(S, 'ev_health_eye_test'), 'no glasses yet, eyes may worsen');
  ok(!gate(S, 'ev_health_lasik'), 'no glasses, no laser surgery to remove them');
  ok(gate(S, 'ev_life_reading_glasses'), 'no glasses, print may shrink');
  const scene = build(S, 'ev_health_eye_test');
  scene.choices[0].effect(S);
  ok(S.player.appearance.glasses === true, 'buying glasses writes the flag');
  ok(!gate(S, 'ev_health_eye_test'), 'glasses on record, no first eye test again');
  ok(gate(S, 'ev_health_lasik'), 'glasses on record, laser surgery may be offered');
  build(S, 'ev_health_lasik').choices[0].effect(S);
  ok(S.player.appearance.glasses === false, 'laser surgery clears the flag');
  const old = state({ age: 45, year: 1990 });
  old.player.appearance.glasses = true;
  ok(!gate(old, 'ev_health_lasik'), 'no LASIK card in 1990');
}

/* A diagnosis already on record is not diagnosed again, and the card
   writes it there in the health director's shape. */
{
  const S = state({ age: 50 });
  ok(gate(S, 'ev_health_blood_pressure'), 'no hypertension on record yet');
  build(S, 'ev_health_blood_pressure').choices[2].effect(S);
  const cond = S.medical.conditions.find((c) => c.id === 'hypertension');
  ok(cond && cond.managed === false && cond.treatmentStatus === 'untreated'
    && cond.sinceYear === 2026 && cond.label, 'refused tablets: condition recorded untreated');
  ok(!gate(S, 'ev_health_blood_pressure'), 'hypertension on record is not re-diagnosed');
  const S2 = state({ age: 50 });
  build(S2, 'ev_health_cholesterol').choices[0].effect(S2);
  const chol = S2.medical.conditions.find((c) => c.id === 'high_cholesterol');
  ok(chol && chol.managed === true, 'statins: cholesterol recorded managed');
  ok(!gate(S2, 'ev_health_cholesterol'), 'cholesterol on record is not re-diagnosed');
  /* The check-up reads the record instead of always saying all is fine. */
  ok(/high cholesterol/i.test(build(S2, 'ev_health_checkup').text),
    'check-up names the condition on record');
  ok(/Everything looks fine/.test(build(state({ age: 50 }), 'ev_health_checkup').text),
    'check-up with a clean record may say so');
}

/* Dates are state: birthday in the birth month, resolutions in January,
   winter illness in winter, flipped south of the equator. */
{
  const S = state({ month: 6 });
  S.player.birthMonth = 3;
  ok(!gate(S, 'ev_life_birthday_forgotten'), 'no forgotten birthday in June for a March birth');
  S.month = 3;
  ok(gate(S, 'ev_life_birthday_forgotten'), 'the birth month may be forgotten');
  ok(!gate(S, 'ev_life_new_year_resolution'), 'no resolution in March');
  S.month = 1;
  ok(gate(S, 'ev_life_new_year_resolution'), 'resolution in January');
  ok(gate(S, 'ev_health_flu'), 'flu in a northern January');
  S.month = 7;
  ok(!gate(S, 'ev_health_flu'), 'no flu card in a northern July');
  const south = state({ country: 'aus', month: 7 });
  ok(gate(south, 'ev_health_flu'), 'flu in an Australian July');
  south.month = 1;
  ok(!gate(south, 'ev_health_flu'), 'no flu card in an Australian January');
  ok(gate(south, 'ev_health_allergy_season') === false, 'no spring allergy in an Australian January');
  south.month = 10;
  ok(gate(south, 'ev_health_allergy_season'), 'spring allergy in an Australian October');
}

/* Money cards gate on the holding their build already required. */
{
  const S = state();
  ok(!gate(S, 'ev_money_gold_rise'), 'no gold, no gold sale quote');
  S.money.goldGrams21k = 40;
  ok(gate(S, 'ev_money_gold_rise'), 'gold held, quote may be offered');
  S.player.religion = 'christian';
  ok(!gate(S, 'ev_money_zakat_due'), 'zakat card needs a Muslim player');
  S.player.religion = 'muslim'; S.money.cash = 10; S.money.goldGrams21k = 0;
  ok(!gate(S, 'ev_money_zakat_due'), 'below the nisab, no zakat card');
  S.money.cash = 5000000;
  ok(gate(S, 'ev_money_zakat_due'), 'above the nisab, zakat may be due');
  S.credentials.zakatLastYearPaid = S.year;
  ok(!gate(S, 'ev_money_zakat_due'), 'already paid this year, no second card');
  const poor = state(); poor.money.cash = 100;
  ok(!gate(poor, 'ev_life_wallet_stolen'), 'a wallet cannot lose cash the player does not carry');
}

/* All 18 countries: lottery only where a kiosk lottery exists, and the
   converted pool builds without placeholder or stat-spoiler text. */
{
  ok(COUNTRY_IDS.length === 18, '18 countries');
  for (const c of COUNTRY_IDS) {
    const S = state({ country: c });
    S.money.cash = 3000; /* poor/middle band in every currency here */
    S.habitUse.lottery = { year: 2026, month: 5, count: 1, total: 3 };
    const allowed = !['sau', 'uae', 'ind'].includes(c);
    ok(gate(S, 'ev_life_lottery_nothing') === allowed, `lottery gate in ${c}`);
  }
  const S = state({ age: 45, month: 1 });
  S.player.birthMonth = 1; S.money.goldGrams21k = 40;
  S.habitUse = { gym: { year: 2026, month: 1, count: 1, total: 9 },
    jog: { year: 2026, month: 1, count: 1, total: 4 },
    smoke: { year: 2026, month: 1, count: 1, total: 9 },
    lottery: { year: 2026, month: 1, count: 1, total: 2 } };
  const fr = createPerson(S, { role: 'friend', age: 44, firstName: 'Karim' });
  S.people[fr.id] = fr; S.relations.friendIds = [fr.id];
  for (const id of CONVERTED) {
    const scene = build(S, id);
    if (!scene) continue;
    const said = [scene.title, scene.text, ...scene.choices.map((c) => c.label)].join(' ');
    ok(!/your city|undefined|NaN|\[object/.test(said), `${id} names the real city, no placeholder`);
    ok(!/[+−-]\s?\d+\s*(health|happiness|stress|smarts|looks)/i.test(said),
      `${id} does not spoil its stat deltas`);
  }
}

/* Named people and asserted facts: meditation names a friend who exists;
   contradiction gates refuse a birthday/glasses the record denies. */
{
  const S = state();
  S.player.vitals.stress = 70;
  ok(!gate(S, 'ev_health_meditation'), 'no friend on record, no friend who meditates');
  const fr = createPerson(S, { role: 'friend', age: 39, firstName: 'Karim' });
  S.people[fr.id] = fr; S.relations.friendIds = [fr.id];
  ok(gate(S, 'ev_health_meditation'), 'a friend on record may swear by meditation');
  S.player.birthMonth = 3; S.month = 6;
  ok(sceneContradictions(S, { title: 'x', text: 'It is your birthday today.', choices: [] })
    .some((x) => /birthday/.test(x)), 'contradiction: birthday outside the birth month');
  ok(sceneContradictions(S, { title: 'x', text: 'You clean your glasses.', choices: [] })
    .some((x) => /glasses/.test(x)), 'contradiction: glasses not worn');
  /* Haircut and hair-loss words follow the player on record. */
  S.player.gender = 'f';
  ok(/salon/.test(build(S, 'ev_life_bad_haircut').text), 'a woman is sent to a salon, not a barber');
  ok(/parting/.test(build(S, 'ev_health_hair_loss').text), 'hair loss text fits a woman');
  S.player.gender = 'm';
  ok(/barber/.test(build(S, 'ev_life_bad_haircut').text), 'a man is sent to a barber');
  ok(/hairline/.test(build(S, 'ev_health_hair_loss').text), 'hair loss text fits a man');
}

/* Batch 5 slice: the hijab on record, and a work choice only with work. */
{
  const S = state();
  S.player.gender = 'f'; S.player.appearance.wearsHijab = true;
  ok(!gate(S, 'ev_health_hair_loss'), 'a hijab wearer is not told to shave it off or wear a cap');
  ok(build(S, 'ev_life_bad_haircut').choices.some((c) => /covered/.test(c.label)),
    'a hijab wearer keeps a bad haircut covered, not under a hat');
  S.player.appearance.wearsHijab = false;
  ok(gate(S, 'ev_health_hair_loss'), 'without hijab the hair-loss card may land');
  ok(build(S, 'ev_life_bad_haircut').choices.some((c) => /hat/.test(c.label)),
    'without hijab the hat choice stands');
  ok(!build(S, 'ev_health_broken_arm').choices.some((c) => /work through/.test(c.label)),
    'no job on record, no working through the cast');
  S.career.employed = true;
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 40, monthsAtFirm: 60, performance: 70 };
  ok(build(S, 'ev_health_broken_arm').choices.some((c) => /work through/.test(c.label)),
    'with a job the work-through choice stands');
}

console.log(`fixed-cards-batch5-player-gates: ${checks} checks pass`);
