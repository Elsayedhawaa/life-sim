import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } from '../src/core/schema.js';
import { executeCountryRelocation, sponsorFamilyReunification } from '../src/systems/visaMigrationEngine.js';
import { movePlayerToCity } from '../src/systems/householdMove.js';
import { moveInTogetherCohabitation } from '../src/systems/marriageFamilyEngine.js';
import { moveIntoOwnedProperty } from '../src/systems/economyEngine.js';
import { acceptHeadhunterOffer, ensureCareerMarket } from '../src/systems/careerMarket.js';

function life(country = 'egy') {
  const s = createNewLifeState({ country, seed: 42 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 38; s.money.cash = 10000000;
  s.career.businesses = []; s.career.business = null;
  s.activeScene = null; s.sceneQueue = [];
  return s;
}
function add(s, opts, list) {
  const p = createPerson(s, opts);
  s.people[p.id] = p;
  if (list) s.relations[list].push(p.id);
  return p;
}

/* Country move with the household: spouse, minor and at-home adult
   child follow to the new city and country; the ex, the adult child
   with their own home, and the minor living with the ex stay, each
   with the reason on their record. */
{
  const s = life('egy');
  const wife = add(s, { age: 35, gender: 'f', role: 'spouse', residenceCountry: 'egy', city: s.city }, 'spouseIds');
  const couple = newCoupleRecord(s, 'player', wife.id, { stage: 'married' });
  s.marriage.couples.push(couple); syncCoupleToLegacy(s, couple);
  const ex = add(s, { age: 36, gender: 'f', role: 'ex_spouse', residenceCountry: 'egy', city: s.city }, 'exSpouseIds');
  const minor = add(s, { age: 9, role: 'child', residenceCountry: 'egy', city: s.city }, 'childIds');
  minor.householdWith = 'player';
  minor.schoolEnrollment = { country: 'egy', status: 'prepaid', until: 2027 * 12 };
  const withEx = add(s, { age: 12, role: 'child', residenceCountry: 'egy', city: s.city }, 'childIds');
  withEx.householdWith = ex.id;
  withEx.custody = { arrangement: 'spouse', otherParentId: ex.id, playerNightsPer14: 3 };
  const adultHome = add(s, { age: 21, role: 'child', residenceCountry: 'egy', city: s.city }, 'childIds');
  adultHome.leftHome = false; adultHome.householdWith = 'player';
  const adultAway = add(s, { age: 25, role: 'child', residenceCountry: 'egy', city: 'Alexandria' }, 'childIds');
  adultAway.leftHome = true; adultAway.householdWith = adultAway.id;

  executeCountryRelocation(s, 'gbr', { kind: 'work_visa', permitName: 'Work', expiresYear: 2029, expiresMonth: 1 }, true);

  assert.equal(s.country, 'gbr');
  for (const p of [wife, minor, adultHome]) {
    assert.equal(p.residenceCountry, 'gbr', `${p.firstName} country follows the move`);
    assert.equal(p.city, s.city, `${p.firstName} city follows the move`);
    assert.equal(p.lastHouseholdMove.moved, true);
  }
  assert.equal(minor.schoolEnrollment.status, 'ended_move', 'prepaid school in the old country ends on the record');
  assert.equal(couple.geography.a.city, s.city);
  assert.equal(couple.geography.b.city, s.city);
  assert.equal(couple.geography.b.country, 'gbr');
  assert.equal(ex.residenceCountry, 'egy', 'ex never moves');
  assert.equal(withEx.residenceCountry, 'egy', 'minor living with the ex stays with the ex');
  assert.match(withEx.lastHouseholdMove.reason, /other parent/);
  assert.equal(adultAway.city, 'Alexandria', 'adult child with their own home stays');
  assert.match(adultAway.lastHouseholdMove.reason, /own home/);
}

/* Single parent, no spouse: the minor still moves (the old code only
   moved children inside the spouse branch). An adult child whose home
   an older save never recorded is not guessed at. */
{
  const s = life('egy');
  const minor = add(s, { age: 7, role: 'child', residenceCountry: 'egy', city: s.city }, 'childIds');
  const adultUnknown = add(s, { age: 23, role: 'child', residenceCountry: 'egy', city: s.city }, 'childIds');
  delete adultUnknown.leftHome; delete adultUnknown.householdWith;
  executeCountryRelocation(s, 'deu', { kind: 'work_visa', permitName: 'Work', expiresYear: 2029, expiresMonth: 1 }, true);
  assert.equal(minor.residenceCountry, 'deu');
  assert.equal(minor.city, s.city);
  assert.equal(adultUnknown.residenceCountry, 'egy');
  assert.match(adultUnknown.lastHouseholdMove.reason, /not recorded/);
}

/* Solo move (study / solo visa): nobody moves, and the stay-behind
   reason is on each record instead of silence. A separated spouse
   does not move even on a household move. */
{
  const s = life('egy');
  const wife = add(s, { age: 35, gender: 'f', role: 'spouse', residenceCountry: 'egy', city: s.city }, 'spouseIds');
  const minor = add(s, { age: 9, role: 'child', residenceCountry: 'egy', city: s.city }, 'childIds');
  minor.householdWith = 'player';
  executeCountryRelocation(s, 'gbr', { kind: 'student_visa', permitName: 'Student', expiresYear: 2029, expiresMonth: 1 }, false);
  assert.equal(wife.residenceCountry, 'egy');
  assert.equal(minor.residenceCountry, 'egy');
  assert.match(wife.lastHouseholdMove.reason, /stayed behind/);
  assert.match(minor.lastHouseholdMove.reason, /stayed behind/);
}
{
  const s = life('egy');
  const wife = add(s, { age: 35, gender: 'f', role: 'spouse', residenceCountry: 'egy', city: s.city }, 'spouseIds');
  wife.householdWith = wife.id;
  wife.relationshipProgress = { stage: 'separated' };
  executeCountryRelocation(s, 'gbr', { kind: 'work_visa', permitName: 'Work', expiresYear: 2029, expiresMonth: 1 }, true);
  assert.equal(wife.residenceCountry, 'egy', 'separated spouse stays');
  assert.match(wife.lastHouseholdMove.reason, /separated/);
}

/* Partner: a dating partner with their own home stays; a live-in
   partner moves, and moving in together puts the partner's record in
   your city and household. */
{
  const s = life('gbr');
  s.housing.mode = 'rent';
  const partner = add(s, { age: 33, gender: 'f', role: 'partner', residenceCountry: 'gbr', city: 'Manchester' });
  s.relations.partnerId = partner.id;
  movePlayerToCity(s, 'Edinburgh');
  assert.equal(partner.city, 'Manchester', 'dating partner keeps their own home');
  assert.match(partner.lastHouseholdMove.reason, /does not live with you/);
  const res = moveInTogetherCohabitation(s);
  assert.ok(res.ok, res.msg);
  assert.equal(partner.city, 'Edinburgh', 'moving in updates the partner city');
  assert.equal(partner.householdWith, 'player');
  movePlayerToCity(s, 'London');
  assert.equal(partner.city, 'London', 'live-in partner follows the next move');
}

/* Domestic moves: a job in another city and moving into an owned home
   in another city both carry the co-resident household; a spouse
   recorded in a different city keeps that home. */
{
  const s = life('gbr');
  const wife = add(s, { age: 35, gender: 'f', role: 'spouse', residenceCountry: 'gbr', city: s.city }, 'spouseIds');
  const minor = add(s, { age: 9, role: 'child', residenceCountry: 'gbr', city: s.city }, 'childIds');
  minor.householdWith = 'player';
  s.career.employed = true;
  s.career.job = { employer: 'Firm A', title: 'Engineer', track: 'engineering', level: 1, monthlyGross: 4000, monthsInRole: 24, monthsAtFirm: 24, performance: 90 };
  const m = ensureCareerMarket(s);
  m.offer = { status: 'open', employer: 'Firm C', title: 'Senior Engineer', track: 'engineering', level: 2, monthlyGross: 6000, recruiterName: 'R', expiresTurn: s.turn + 3, fromEmployer: 'Firm A', fromTrack: 'engineering', city: 'Manchester' };
  const res = acceptHeadhunterOffer(s);
  assert.ok(res.ok, res.msg);
  assert.equal(s.city, 'Manchester');
  assert.equal(wife.city, 'Manchester', 'spouse city follows the job move');
  assert.equal(minor.city, 'Manchester', 'minor city follows the job move');

  wife.city = 'Leeds'; /* recorded separate home from here on */
  const prop = { id: 'home1', name: 'Edinburgh flat', country: 'gbr', city: 'Edinburgh', rentedOut: true, shape: 'apartment' };
  s.housing.properties = [prop];
  const mv = moveIntoOwnedProperty(s, 'home1');
  assert.ok(mv.ok, mv.msg);
  assert.equal(s.city, 'Edinburgh', 'moving into the home moves the player city');
  assert.equal(minor.city, 'Edinburgh');
  assert.equal(wife.city, 'Leeds', 'spouse recorded in another city is not teleported');
  assert.match(wife.lastHouseholdMove.reason, /different city/);
}

/* Reunification: spouse abroad and the minor living with her join;
   the minor living with an ex abroad and the adult child abroad do
   not, and the journal names only who landed. It also works when the
   spouse is already here and only the children are abroad. */
{
  const s = life('gbr');
  const wife = add(s, { age: 35, gender: 'f', role: 'spouse', residenceCountry: 'egy', city: 'Cairo' }, 'spouseIds');
  const minor = add(s, { age: 9, role: 'child', residenceCountry: 'egy', city: 'Cairo' }, 'childIds');
  minor.householdWith = wife.id;
  const withEx = add(s, { age: 12, role: 'child', residenceCountry: 'egy', city: 'Cairo' }, 'childIds');
  withEx.householdWith = 'ex_person';
  withEx.custody = { arrangement: 'spouse', otherParentId: 'ex_person', playerNightsPer14: 3 };
  const adult = add(s, { age: 24, role: 'child', residenceCountry: 'egy', city: 'Cairo' }, 'childIds');
  const res = sponsorFamilyReunification(s);
  assert.ok(res.ok, res.msg);
  assert.equal(wife.residenceCountry, 'gbr');
  assert.equal(wife.city, s.city);
  assert.equal(minor.residenceCountry, 'gbr');
  assert.equal(minor.city, s.city);
  assert.equal(withEx.residenceCountry, 'egy');
  assert.match(withEx.lastHouseholdMove.reason, /other parent/);
  assert.equal(adult.residenceCountry, 'egy');
  const line = s.journal.find(j => /landed in/.test(j.text))?.text || '';
  assert.ok(line.includes(wife.firstName) && line.includes(minor.firstName), 'journal names who landed');
  assert.ok(!line.includes(withEx.firstName), 'journal does not claim the child who stayed landed');
}
{
  const s = life('gbr');
  const wife = add(s, { age: 35, gender: 'f', role: 'spouse', residenceCountry: 'gbr', city: s.city }, 'spouseIds');
  const minor = add(s, { age: 9, role: 'child', residenceCountry: 'egy', city: 'Cairo' }, 'childIds');
  minor.householdWith = 'player';
  const res = sponsorFamilyReunification(s);
  assert.ok(res.ok, res.msg);
  assert.equal(minor.residenceCountry, 'gbr', 'children abroad reunify even when the spouse is already here');
  assert.equal(minor.city, s.city);
  void wife;
}

console.log('Partner/spouse/children city and country follow every player move from the record; exes, separated, separate-home and other-parent cases stay with a recorded reason; reunification and journal name only who moved. Pass.');
