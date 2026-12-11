import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { eventGatePasses, getRandomLifeEventById, resolveEventCtx, restoreRandomLifeScene } from '../src/systems/eventEngine.js';
import { eidMonth } from '../src/data/ramadanDates.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state({ country = 'egy', home = 'egy', age = 40, year = 2026, religion = 'muslim' } = {}) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.country = country; S.homeCountry = home; S.year = year; S.month = 6; S.pacing = 'monthly';
  S.player.age = age; S.player.religion = religion;
  S.money.cash = 1000; S.money.savings = 0;
  S.relations.childIds = []; S.relations.spouseIds = []; S.relations.partnerId = null;
  S.career.employed = false; S.career.job = null; S.cars = [];
  return S;
}
function add(S, role, list, age, firstName) {
  const p = createPerson(S, { role, age, firstName });
  p.residenceCountry = S.country;
  S.people[p.id] = p; S.relations[list] = [...(S.relations[list] || []), p.id];
  return p;
}
const gate = (S, id) => eventGatePasses(getRandomLifeEventById(id), S, { ignoreHistory: true });
const build = (S, id) => { const ev = getRandomLifeEventById(id); return ev.build(S, resolveEventCtx(S, ev)); };

/* The converted batch: every one declares the child's age on the record. */
const CONVERTED = [
  'ev_child_bad_grades','ev_child_top_marks','ev_child_wants_bicycle','ev_child_wants_phone',
  'ev_child_wants_trainers','ev_child_falls_bike','ev_child_where_babies','ev_child_wants_pet',
  'ev_child_bullied','ev_child_bullied_followup','ev_child_bullies_other','ev_child_wins_race',
  'ev_child_loses_race','ev_child_teacher_praise','ev_child_teacher_trouble','ev_child_pocket_money_rise',
  'ev_child_spends_all_sweets','ev_child_saves_for_toy','ev_child_asks_grandparents_far',
  'ev_child_language_fading','ev_child_birthday_party','ev_child_hides_report',
  'ev_child_wants_change_school','ev_child_friends_parents_divorce','ev_child_learn_instrument',
  'ev_child_caught_lying','ev_child_bullied_followup_l2','ev_child_teen_party_followup_l2',
  'ev_money_school_fees_due','ev_money_uniform_cost','ev_money_baby_costs','ev_money_child_phone',
  'ev_money_child_tutor','ev_money_school_trip_fee','ev_money_baby_costs_l1','ev_money_eid_children',
  'ev_health_child_fever','ev_health_dentist_child','ev_back_child_thanks',
];
ok(CONVERTED.length >= 20, 'batch is 20+ cards');
for (const id of CONVERTED) {
  const g = getRandomLifeEventById(id)?.gates?.people?.child;
  ok(g && Number.isFinite(g.minAge) && Number.isFinite(g.maxAge) && g.sameCountry === true,
    `${id} gates on child age + same country`);
}

/* An adult child brings no report card, pays no school fees, wears no nappies. */
{
  const S = state();
  add(S, 'spouse', 'spouseIds', 38, 'Mona');
  add(S, 'child', 'childIds', 30, 'Omar');
  for (const id of ['ev_child_bad_grades','ev_child_top_marks','ev_money_school_fees_due',
    'ev_money_uniform_cost','ev_money_baby_costs','ev_money_child_tutor','ev_money_school_trip_fee',
    'ev_child_wants_phone','ev_child_bullied','ev_child_saves_for_toy','ev_health_dentist_child']) {
    ok(!gate(S, id), `${id} refused for a 30-year-old child`);
  }
}
/* A school-age child in the same country passes; abroad, the same card stays silent. */
{
  const S = state();
  const kid = add(S, 'child', 'childIds', 10, 'Layla');
  for (const id of ['ev_child_bad_grades','ev_money_school_fees_due','ev_money_uniform_cost',
    'ev_money_child_tutor','ev_money_school_trip_fee','ev_child_bullied']) {
    ok(gate(S, id), `${id} offered for a 10-year-old at home`);
  }
  kid.residenceCountry = 'usa';
  ok(!gate(S, 'ev_child_bad_grades'), 'school card refused when the child lives in another country');
}
/* Mixed ages: the cast is the child who fits, not whichever child is first. */
{
  const S = state();
  add(S, 'child', 'childIds', 30, 'Omar');
  const kid = add(S, 'child', 'childIds', 9, 'Layla');
  ok(gate(S, 'ev_child_bad_grades'), 'mixed-age family still gets the school card');
  const scene = build(S, 'ev_child_bad_grades');
  ok(scene.text.includes('Layla') && !scene.text.includes('Omar'), 'card names the school-age child');
  ok(resolveEventCtx(S, getRandomLifeEventById('ev_child_bad_grades')).child.id === kid.id, 'ctx child is the fitting child');
}
/* Baby cards need a baby; the first-birthday follow-up needs a near-one-year-old. */
{
  const S = state({ age: 30 });
  add(S, 'spouse', 'spouseIds', 29, 'Mona');
  const baby = add(S, 'child', 'childIds', 1, 'Noor');
  S.sceneCounts.ev_money_baby_costs = 1; /* the follow-up's parent is on record */
  ok(gate(S, 'ev_money_baby_costs'), 'baby costs offered with a 1-year-old');
  ok(gate(S, 'ev_money_baby_costs_l1'), 'first birthday offered at age 1');
  baby.age = 6;
  ok(!gate(S, 'ev_money_baby_costs'), 'baby costs refused at age 6');
  ok(!gate(S, 'ev_money_baby_costs_l1'), 'first birthday refused at age 6');
}
/* Teen curfew follow-up needs a teen, not a younger child. */
{
  const S = state({ age: 45 });
  const kid = add(S, 'child', 'childIds', 12, 'Karim');
  S.sceneCounts.ev_child_teen_party_followup = 1;
  ok(!gate(S, 'ev_child_teen_party_followup_l2'), 'curfew card refused at 12');
  kid.age = 16;
  ok(gate(S, 'ev_child_teen_party_followup_l2'), 'curfew card offered at 16');
}
/* Eid cards: Muslim household, in Eid month; prices on the money buttons. */
{
  const S = state();
  add(S, 'child', 'childIds', 8, 'Layla');
  S.month = eidMonth(S.year);
  ok(build(S, 'ev_family_eid_gathering'), 'Eid gathering builds for a Muslim household in Eid month');
  const eidMoney = build(S, 'ev_money_eid_children');
  ok(eidMoney && eidMoney.choices.slice(0, 2).every(c => /\(/.test(c.label)), 'Eid money buttons carry prices');
  S.player.religion = 'secular';
  ok(build(S, 'ev_family_eid_gathering') === null, 'Eid gathering silent for a secular household');
  ok(build(S, 'ev_money_eid_children') === null, 'Eid money silent for a secular household');
  S.player.religion = 'muslim';
  S.month = eidMonth(S.year) === 6 ? 1 : 6;
  if (S.month !== eidMonth(S.year)) ok(build(S, 'ev_family_eid_gathering') === null, 'Eid gathering silent outside Eid month');
}
/* Gulf Eid cards: in the Gulf, Muslim, Eid month; flight needs cash, holiday pay needs a job. */
{
  const S = state({ country: 'usa', home: 'egy' });
  add(S, 'friend', 'friendIds', 40, 'Sami');
  ok(!gate(S, 'ev_gulf_homesick'), 'Gulf homesick card refused outside the Gulf');
  S.country = 'sau'; S.month = eidMonth(S.year);
  ok(gate(S, 'ev_gulf_homesick'), 'Gulf homesick offered in Saudi Arabia');
  const scene = build(S, 'ev_gulf_homesick');
  const flight = scene.choices.find(c => /flight home/.test(c.label));
  ok(flight && flight.available(S) === false, 'flight home unavailable without the cash');
  const eidAbroad = build(S, 'ev_gulf_eid_abroad');
  const work = eidAbroad.choices.find(c => /Work through Eid/.test(c.label));
  ok(work && work.available(S) === false, 'working through Eid unavailable with no job');
  S.player.religion = 'secular';
  ok(build(S, 'ev_gulf_homesick') === null, 'Gulf Eid card silent for a secular household');
  ok(build(S, 'ev_gulf_eid_abroad') === null, 'Eid abroad silent for a secular household');
}
/* Grandparents on a video call: a living grandparent, and the era for video calls. */
{
  const S = state({ country: 'usa', home: 'egy', year: 2026 });
  add(S, 'child', 'childIds', 7, 'Layla');
  ok(gate(S, 'ev_child_asks_grandparents_far'), 'video-call card offered in 2026 abroad');
  S.year = 1990;
  ok(!gate(S, 'ev_child_asks_grandparents_far'), 'video-call card refused in 1990');
  S.year = 2026;
  S.people[S.relations.motherId].alive = false;
  S.people[S.relations.fatherId].alive = false;
  ok(build(S, 'ev_child_asks_grandparents_far') === null, 'no living grandparent, no call');
  ok(build(S, 'ev_child_language_fading') === null, 'language card silent when grandmother has died');
}
/* No assumed car in the where-babies card; no stat spoilers in curated health labels. */
{
  const S = state();
  add(S, 'child', 'childIds', 6, 'Layla');
  ok(!/\bcar\b/i.test(build(S, 'ev_child_where_babies').text), 'where-babies text assumes no car');
  const health = fs.readFileSync(new URL('../src/systems/healthDirectorEngine.js', import.meta.url), 'utf8');
  ok(!/label:[^\n]*\([+-](happiness|smarts|stress)/i.test(health), 'curated health labels carry no stat spoilers');
}
/* A choice on a converted card writes outcome, history and the child's memory. */
{
  const S = state();
  const kid = add(S, 'child', 'childIds', 10, 'Layla');
  const scene = restoreRandomLifeScene(S, { eventId: 'ev_child_bad_grades', eventBuildRngState: S.rngState });
  ok(scene, 'converted card builds through the engine');
  scene.choices[0].effect(S);
  ok(S.eventOutcomes.ev_child_bad_grades?.choiceIndex === 0, 'choice recorded as outcome');
  ok(S.eventHistory.length === 1, 'choice recorded in history');
  ok((kid.mind?.history || []).length >= 1, 'child remembers the decision');
  scene.choices[0].effect(S);
  ok(S.eventHistory.length === 1, 'same resolution cannot be applied twice');
}

console.log(`fixed-cards batch2 state gates ok (${checks} checks, ${CONVERTED.length} child cards converted)`);
