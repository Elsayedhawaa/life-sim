/* Weak16-A childcare / schooling decisions.
   Before: a paid nursery year and the monthly childcare bill charged
   for the same care twice; nursery/club buttons printed no price; every
   nursery tier gave identical stats; a child abroad could be enrolled
   at home; six clubs could stack in one year and a camp priced by an
   annual figure fell through to a cheap monthly default; the first
   spouse decided childcare cover even when a second was home; only the
   0.45 employment fraction prorated; a paid September-August school
   year gained its effect twice (autumn and January) and the free-local
   slip also landed twice in one school year; the paid standard year
   called itself the state/public school while naming Harrow/Dalton and
   charging for it; a computer-science degree was on offer in 1965. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { enrollChildInProgram, childProgramQuote } from '../src/systems/marriageFamilyEngine.js';
import { childcareMonthlyCost } from '../src/systems/economyEngine.js';
import {
  childSchoolQuote, enrollChildSchoolYear, tickChildSchooling,
  childCourseQuote, enrollChildCourse, childDegreeAvailable,
} from '../src/systems/educationFunding.js';
import { personMind } from '../src/systems/personMind.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'egy', year = 2026, month = 6, age = 36) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 11, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = age; S.player.gender = 'm';
  S.money.cash = 1e9; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function child(S, age) {
  const ch = createPerson(S, { age, role: 'child', nationality: S.country });
  ch.alive = true; ch.residenceCountry = S.country; ch.city = S.city; ch.householdWith = 'player';
  S.people[ch.id] = ch; S.relations.childIds.push(ch.id);
  return ch;
}
function spouse(S, income) {
  const sp = createPerson(S, { age: 32, role: 'spouse', gender: 'f', nationality: S.country });
  sp.alive = true; sp.residenceCountry = S.country; sp.city = S.city;
  sp.career = { monthlyIncomeNative: income };
  S.people[sp.id] = sp; S.relations.spouseIds.push(sp.id);
  personMind(S, sp).wantsChildren = true;
  return sp;
}
const working = S => { S.career.employed = true; S.career.job = { title: 'Engineer', monthlyGross: 20000 }; };

/* Nursery quote = charge, tiers differ, repeats teach less, gates hold. */
{
  for (const tier of ['minimal', 'standard', 'premium', 'luxury', 'organic']) {
    const S = life(); const ch = child(S, 3);
    const q = childProgramQuote(S, ch.id, 'nursery', tier);
    const cash = S.money.cash;
    assert.equal(enrollChildInProgram(S, ch.id, 'nursery', tier).ok, true, tier);
    assert.equal(cash - S.money.cash, q.cost, tier + ' charges its quote exactly');
    assert.ok(q.modelled, tier + ' quote is labelled modelled');
  }
  const a = life(); const ca = child(a, 3);
  const b = life(); const cb = child(b, 3);
  assert.ok(childProgramQuote(b, cb.id, 'nursery', 'luxury').effect.smarts
    > childProgramQuote(a, ca.id, 'nursery', 'minimal').effect.smarts,
    'a luxury nursery year teaches more than a basic one');
  enrollChildInProgram(a, ca.id, 'nursery', 'standard');
  a.year += 1;
  assert.ok(childProgramQuote(a, ca.id, 'nursery', 'standard').effect.smarts < 4,
    'a later nursery year teaches less that is new');
  const baby = life(); const nb = child(baby, 0);
  assert.equal(enrollChildInProgram(baby, nb.id, 'nursery', 'standard').ok, false,
    'a baby under one has no nursery place');
  const abroad = life(); const ab = child(abroad, 3); ab.residenceCountry = 'gbr';
  assert.equal(enrollChildInProgram(abroad, ab.id, 'nursery', 'standard').ok, false,
    'a child living abroad is not enrolled at home');
}

/* Clubs: two a year, camps priced by their annual figure, era gates. */
{
  const S = life(); const ch = child(S, 8);
  assert.equal(enrollChildInProgram(S, ch.id, 'club', 'soccer').ok, true);
  assert.equal(enrollChildInProgram(S, ch.id, 'club', 'swimming').ok, true);
  const cash = S.money.cash;
  assert.equal(enrollChildInProgram(S, ch.id, 'club', 'karate').ok, false, 'a third club in one year is refused');
  assert.equal(S.money.cash, cash, 'the refused club charges nothing');
  const camp = life('usa'); const cc = child(camp, 10);
  const q = childProgramQuote(camp, cc.id, 'club', 'nasa_space_camp');
  assert.ok(q.cost > 5000, 'NASA space camp is priced by its annual figure, not a monthly default: ' + q.cost);
  assert.ok(q.effect.smarts <= 6, 'one camp term does not grant smarts +25');
  const old = life('usa', 1970); const oc = child(old, 10);
  assert.equal(enrollChildInProgram(old, oc.id, 'club', 'nasa_space_camp').ok, false,
    'space camp does not exist in 1970');
}

/* Childcare bill: paid nursery not billed twice, any stay-home spouse
   covers, fractions prorate, parental-leave month is covered at home. */
{
  const S = life(); const ch = child(S, 3); working(S); spouse(S, 5000);
  const before = childcareMonthlyCost(S);
  assert.ok(before.total > 0, 'both parents working bills childcare');
  enrollChildInProgram(S, ch.id, 'nursery', 'standard');
  const after = childcareMonthlyCost(S);
  assert.equal(after.total, 0, 'a paid nursery year is not billed monthly a second time');
  assert.equal(after.coveredKids, 1, 'the covered child is counted as covered');
}
{
  const S = life(); child(S, 3); working(S); spouse(S, 5000); spouse(S, 0);
  assert.equal(childcareMonthlyCost(S).total, 0,
    'a second spouse at home covers care even when the first works');
  const P = life(); child(P, 3); working(P); spouse(P, 5000);
  const full = childcareMonthlyCost(P).total;
  P.career.job.employmentFraction = 0.2;
  assert.equal(childcareMonthlyCost(P).total, Math.round(full * 0.2),
    'a 0.2 contract buys a fifth of the care, not a full month');
  P.career.job.employmentFraction = 1;
  P.career.job.actionState = { parentalLeavePeriod: P.year * 12 + P.month };
  assert.equal(childcareMonthlyCost(P).total, 0, 'a parental-leave month bills no nursery');
  assert.match(childcareMonthlyCost(life('jpn')).sourceNote, /modelled/,
    'the unsourced-country anchor is labelled modelled');
}

/* School year: effect once per paid year, slip once per school year,
   honest label in every country, upgrade pays the difference. */
{
  const S = life('gbr', 2026, 9); const ch = child(S, 10);
  ch.schoolExamStanding = 70;
  assert.equal(childSchoolQuote(S, ch.id, 'standard').systemLabel, 'Paid local school',
    'the paid year no longer calls itself the state school');
  assert.equal(enrollChildSchoolYear(S, ch.id, 'standard').ok, true);
  tickChildSchooling(S);
  assert.equal(ch.schoolExamStanding, 72, 'the paid year gains its +2');
  S.year = 2027; S.month = 1; tickChildSchooling(S);
  assert.equal(ch.schoolExamStanding, 72, 'January inside the same paid year gains nothing again');
  const F = life('gbr', 2026, 9); const fc = child(F, 10);
  fc.schoolExamStanding = 70;
  tickChildSchooling(F);
  assert.equal(fc.schoolExamStanding, 67, 'the free-local slip lands once');
  F.year = 2027; F.month = 1; tickChildSchooling(F);
  assert.equal(fc.schoolExamStanding, 67, 'January inside the same school year slips nothing again');
  for (const c of COUNTRY_IDS) {
    const L = life(c, 2026, 9); const lc = child(L, 10);
    assert.equal(childSchoolQuote(L, lc.id, 'standard').systemLabel, 'Paid local school', c);
    assert.ok(childSchoolQuote(L, lc.id, 'international').cost > childSchoolQuote(L, lc.id, 'standard').cost, c);
  }
}
{
  const S = life('gbr', 2026, 9); const ch = child(S, 10);
  ch.schoolExamStanding = 70;
  enrollChildSchoolYear(S, ch.id, 'standard');
  tickChildSchooling(S);
  const diff = childSchoolQuote(S, ch.id, 'international').cost
    - childSchoolQuote(S, ch.id, 'standard').cost;
  const cash = S.money.cash;
  const up = enrollChildSchoolYear(S, ch.id, 'international');
  assert.equal(up.ok, true, up.msg);
  assert.equal(cash - S.money.cash, diff, 'the upgrade charges the difference exactly');
  assert.equal(ch.schoolEnrollment.tier, 'international');
  assert.equal(ch.schoolExamStanding, 74, 'the upgrade gains the effect difference once');
  assert.equal(enrollChildSchoolYear(S, ch.id, 'standard').ok, false,
    'moving back down refunds nothing and is refused');
}

/* Child course degree era. */
{
  const S = life('egy', 1965, 6, 40); const ch = child(S, 18);
  assert.equal(childDegreeAvailable(S, 'BSc Computer Science'), false);
  assert.equal(childCourseQuote(S, ch.id, 'BSc Computer Science'), null,
    'no computer-science degree is quoted in 1965');
  assert.equal(enrollChildCourse(S, ch.id, 'BSc Computer Science').ok, false);
  assert.ok(childCourseQuote(S, ch.id), 'another degree is quoted instead');
}

/* The children screen prints nursery/club prices. */
{
  const S = life(); child(S, 3); child(S, 8);
  const html = text(renderPeopleTabHtml(S, { peopleSub: 'children' }));
  assert.ok(html.includes('Standard nursery'), 'nursery buttons render');
  assert.ok(html.includes('modelled'), 'nursery/club prices are labelled modelled');
  assert.ok(!html.includes('NaN'), 'no NaN on the children card');
}

console.log('weak16-a childcare/schooling ok');
