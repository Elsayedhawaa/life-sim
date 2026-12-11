import assert from 'node:assert/strict';
import '../src/systems/eventEngine.js';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { eventGatePasses, getRandomLifeEventById, resolveEventCtx } from '../src/systems/eventEngine.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state({ age = 40, year = 2026 } = {}) {
  const S = createNewLifeState({ country: 'egy', birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.country = 'egy'; S.homeCountry = 'egy'; S.year = year; S.month = 6; S.pacing = 'monthly';
  S.player.age = age;
  S.money.cash = 2000000; S.money.savings = 0;
  S.relations.childIds = []; S.relations.spouseIds = []; S.relations.partnerId = null;
  S.relations.siblingIds = []; S.relations.friendIds = [];
  S.career.employed = false; S.career.job = null; S.cars = [{ id: 'c1' }];
  S.housing.mode = 'owned';
  return S;
}
function add(S, role, list, age, firstName, extra = {}) {
  const p = createPerson(S, { role, age, firstName });
  p.residenceCountry = S.country;
  Object.assign(p, extra);
  S.people[p.id] = p;
  if (list) S.relations[list] = [...(S.relations[list] || []), p.id];
  return p;
}
function parents(S, momAge, dadAge) {
  const mom = add(S, 'mother', null, momAge, 'Fatma');
  const dad = add(S, 'father', null, dadAge, 'Hassan');
  S.relations.motherId = mom.id; S.relations.fatherId = dad.id;
  return { mom, dad };
}
const gate = (S, id) => eventGatePasses(getRandomLifeEventById(id), S, { ignoreHistory: true });

/* The converted batch declares a person rule, not just the player's age. */
const CONVERTED = [
  'ev_family_dad_health_scare','ev_family_mom_wants_grandkids','ev_family_parents_sell_home',
  'ev_family_parents_move_in','ev_family_will_discussion','ev_family_mom_checkup',
  'ev_health_parent_falls','ev_money_parent_medicine','ev_family_sib_tuition',
  'ev_family_sib_engaged','ev_family_sib_wedding','ev_family_sib_lost_job',
  'ev_family_sib_baby_born','ev_family_sib_breaks_thing','ev_family_sib_babysit_niece',
  'ev_marriage_baby_question','ev_marriage_spouse_loses_job','ev_marriage_spouse_promotion',
  'ev_marriage_inlaws_visit','ev_marriage_renew_vows','ev_marriage_wedding_album',
  'ev_marriage_spouse_study_again','ev_friend_engaged_first','ev_friend_best_man',
  'ev_friend_wedding_invite','ev_friend_divorce_secret','ev_friend_becomes_parent',
  'ev_friend_godparent','ev_friend_childhood_visit','ev_friend_loses_job_depressed',
  'ev_school_best_friend_fight','ev_uni_roommate','ev_lived_mom_tea','ev_lived_partner_team',
];
for (const id of CONVERTED) {
  ok(getRandomLifeEventById(id)?.gates?.people, `${id} gates on the person's own record`);
}

/* Young parents do not sell up over the stairs, move in frail, or discuss
   the will; old parents do. */
{
  const S = state({ age: 45 }); parents(S, 62, 64);
  ok(gate(S, 'ev_family_parents_sell_home'), 'parents in their sixties may sell the family home');
  ok(!gate(S, 'ev_family_parents_move_in'), 'parents of 62/64 are not yet asking to move in');
  const S2 = state({ age: 45 }); parents(S2, 52, 54);
  ok(!gate(S2, 'ev_family_parents_sell_home'), 'parents of 52/54 keep the house');
  ok(!gate(S2, 'ev_family_will_discussion'), 'a father of 54 is not settling the will');
  const S3 = state({ age: 50 }); parents(S3, 74, 76);
  ok(gate(S3, 'ev_family_parents_move_in'), 'parents in their seventies may ask to move in');
  ok(gate(S3, 'ev_family_will_discussion'), 'a father of 76 may talk about the will');
}
/* Grandchildren pressure needs a mother old enough to ask and no child yet. */
{
  const S = state({ age: 30 }); parents(S, 55, 58);
  S.marriage = { status: 'married' }; add(S, 'spouse', 'spouseIds', 29, 'Mona');
  ok(gate(S, 'ev_family_mom_wants_grandkids'), 'childless married player, mother of 55 asks');
  add(S, 'child', 'childIds', 2, 'Omar');
  ok(!gate(S, 'ev_family_mom_wants_grandkids'), 'she already has a grandchild');
}
/* A sibling's stage is the sibling's: a child does not get engaged, a
   married sibling does not announce an engagement, tuition is for a
   student-aged sibling, and the cast picks the sibling who fits. */
{
  const S = state({ age: 30 }); parents(S, 58, 60);
  const kid = add(S, 'sibling', 'siblingIds', 12, 'Youssef');
  ok(!gate(S, 'ev_family_sib_engaged'), 'a 12-year-old sibling is not engaged');
  ok(!gate(S, 'ev_family_sib_tuition'), 'programme tuition is not for a 12-year-old');
  kid.age = 19;
  ok(gate(S, 'ev_family_sib_tuition'), 'a 19-year-old sibling may need programme tuition');
  kid.age = 12;
  kid.age = 27; kid.maritalStatus = 'married';
  ok(!gate(S, 'ev_family_sib_engaged'), 'an already-married sibling announces no engagement');
  const SY = state({ age: 12 }); parents(SY, 38, 40);
  const young = add(SY, 'sibling', 'siblingIds', 9, 'Youssef');
  ok(gate(SY, 'ev_family_sib_breaks_thing'), 'a 9-year-old sibling breaks things');
  young.age = 27;
  ok(!gate(SY, 'ev_family_sib_breaks_thing'), 'a 27-year-old is not the child who broke it');
  const sis = add(S, 'sibling', 'siblingIds', 24, 'Nour');
  ok(gate(S, 'ev_family_sib_engaged'), 'the unmarried 24-year-old sister may get engaged');
  ok(resolveEventCtx(S, getRandomLifeEventById('ev_family_sib_engaged')).sib.id === sis.id,
    'card casts the sibling who fits, not the first sibling');
  sis.age = 53; kid.age = 52;
  ok(!gate(S, 'ev_family_sib_baby_born'), 'no sibling baby at 48 (sister) / married brother is not cast either');
}
/* Spouse cards read the spouse: baby question stops at her age, job cards
   need a recorded job, in-laws need a spouse young enough to have living
   parents, vows need years actually married. */
{
  const S = state({ age: 32 }); parents(S, 60, 62);
  S.marriage = { status: 'married' }; const sp = add(S, 'spouse', 'spouseIds', 55, 'Mona');
  ok(!gate(S, 'ev_marriage_baby_question'), 'no baby question from a spouse of 55');
  /* v9xx - THE VISIT NEEDS A FATHER ON RECORD, NOT A NAME BUILT FROM THE SPOUSE'S. Parent's ruling, 11 Dec 2026:
     the in-law stays required and the branch's spouse gate is an extra condition, never a replacement, because a
     scene that names a person who does not exist in state is the fault the placeholder-kin work removed this
     morning. This assertion used to read "in-laws may still visit at 55" with nobody on record; it is now the
     opposite, and the pair is pinned together - no in-law, no visit at 55; an in-law on record, the visit at 55. */
  ok(!gate(S, 'ev_marriage_inlaws_visit'), 'no in-law on record, no visit at 55');
  const fil = add(S, 'in_law', 'inLawIds', 80, 'Hassan');
  ok(gate(S, 'ev_marriage_inlaws_visit'), 'an in-law on record, the visit fires at 55');
  fil.alive = false;
  ok(!gate(S, 'ev_marriage_inlaws_visit'), 'a dead in-law is not a visit');
  const fil2 = add(S, 'in_law', 'inLawIds', 80, 'Hassan');
  sp.age = 68;
  ok(!gate(S, 'ev_marriage_inlaws_visit'), 'no in-law visit implied at 68');
  sp.age = 30;
  ok(gate(S, 'ev_marriage_baby_question'), 'baby question at 30');
  ok(!gate(S, 'ev_marriage_spouse_loses_job'), 'no job on record, no job to lose');
  sp.career.employer = 'Cairo Bank'; sp.career.monthlyIncomeNative = 20000;
  ok(gate(S, 'ev_marriage_spouse_loses_job'), 'employed spouse may lose the job');
  ok(gate(S, 'ev_marriage_spouse_promotion'), 'employed spouse may be promoted');
  const S2 = state({ age: 45 }); parents(S2, 72, 74);
  S2.marriage = { status: 'married' }; const sp2 = add(S2, 'spouse', 'spouseIds', 43, 'Mona', { marriageYear: 2024 });
  ok(!gate(S2, 'ev_marriage_renew_vows'), 'two years married is not a vow renewal');
  ok(!gate(S2, 'ev_marriage_wedding_album'), 'the album is not a lifetime ago at two years');
  sp2.marriageYear = 2010;
  ok(gate(S2, 'ev_marriage_renew_vows'), 'sixteen years married may renew vows');
  delete sp2.marriageYear;
  ok(gate(S2, 'ev_marriage_renew_vows'), 'older save without marriageYear is not silenced');
}
/* Friend stage: engagement/wedding/divorce/baby follow the friend's own
   record, and a school friend is a peer in the same country. */
{
  const S = state({ age: 30 }); parents(S, 58, 60);
  const fr = add(S, 'friend', 'friendIds', 29, 'Karim', { maritalStatus: 'married' });
  ok(!gate(S, 'ev_friend_engaged_first'), 'a married friend does not announce an engagement');
  ok(!gate(S, 'ev_friend_wedding_invite'), 'a married friend sends no wedding invitation');
  ok(gate(S, 'ev_friend_divorce_secret'), 'a married friend may confide a divorce');
  fr.maritalStatus = 'single';
  ok(gate(S, 'ev_friend_engaged_first'), 'a single friend may get engaged');
  ok(!gate(S, 'ev_friend_divorce_secret'), 'a single friend has no divorce to confide');
  fr.age = 58;
  ok(!gate(S, 'ev_friend_becomes_parent'), 'no new baby for a friend of 58');
  const S2 = state({ age: 12 }); parents(S2, 38, 40); S2.education = { stage: 'middle' };
  const peer = add(S2, 'friend', 'friendIds', 40, 'Karim');
  ok(!gate(S2, 'ev_school_best_friend_fight'), 'a 40-year-old is not a school friend');
  peer.age = 12;
  ok(gate(S2, 'ev_school_best_friend_fight'), 'a 12-year-old peer is a school friend');
  peer.residenceCountry = 'usa';
  ok(!gate(S2, 'ev_school_best_friend_fight'), 'school friend abroad does not fight at school');
}
/* In-person cards need the person in the country; abroad cards need them out. */
{
  const S = state({ age: 35 }); S.country = 'uae'; S.homeCountry = 'egy';
  const { mom } = parents(S, 62, 64);
  mom.residenceCountry = 'egy';
  ok(gate(S, 'ev_family_mom_abroad_call'), 'mother back home calls the player abroad');
  ok(!gate(S, 'ev_lived_mom_tea'), 'no tea together across countries');
  mom.residenceCountry = 'uae';
  ok(!gate(S, 'ev_family_mom_abroad_call'), 'mother in the same country is not calling from home');
  ok(gate(S, 'ev_lived_mom_tea'), 'tea together in the same country');
}

console.log(`fixed-cards-batch3-relationship-gates: ${checks} checks pass`);
