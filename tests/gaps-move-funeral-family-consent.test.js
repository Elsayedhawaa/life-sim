// gaps/move: (1) attending a funeral abroad is a return trip — border
// lock, travel-calendar days, real leave with unpaid days charged, and a
// recorded return home; the player does not move. (2) Non-home country
// moves ask the family by the same stance the move home uses: a spouse
// who does not agree stays behind with the children instead of being
// teleported, and a single parent's children move with the player.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { buildBereavementScene } from '../src/systems/soulEngine.js';
import {
  executeCountryRelocation, recordRelocationBusinessDecision,
  applyGulfWorkChannel, spouseMoveStance, moveHomeSpouseStance
} from '../src/systems/visaMigrationEngine.js';

const journalText = S => (S.journal || []).map(j => j.text || '').join('\n');

/* ---------- funeral: the trip there and back ---------- */
function funeralState({ leaveUsed = 19, performance = 70, passportOk = true } = {}) {
  const S = createNewLifeState({ country: 'uae', seed: 2 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 35; S.money.cash = 100000;
  S.homeCountry = 'egy';
  S.legal.citizenships = ['egy'];
  S.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: passportOk ? 2031 : 2020 }];
  S.career.employed = true;
  S.career.job = { employer: 'Fixture', title: 'Analyst', monthlyGross: 10000, monthsInRole: 60, performance, leave: { year: 2026, annualDays: 21, usedDays: leaveUsed, extraDays: 0 } };
  const p = S.people[S.relations.fatherId];
  p.alive = false; p.residenceCountry = 'egy'; p.role = 'father';
  const scene = buildBereavementScene(S, {
    personId: p.id, year: 2026, month: 6, funeralShare: 1000, funeralShareNative: 5000,
    funeralCountry: 'egy', country: 'uae', estateCountry: 'egy', flightCost: 2000, abroad: true
  });
  return { S, p, scene };
}

{ /* 2 paid days left of the 5-day trip: 3 unpaid, lost pay charged once */
  const { S, p, scene } = funeralState();
  assert.match(scene.text, /A return flight there costs 2,000 AED and the trip is 5 days/);
  assert.match(scene.text, /3 of them unpaid/);
  assert.equal(scene.choices[0].available(), true);
  const cash0 = S.money.cash, city0 = S.city;
  scene.choices[0].effect(S);
  const reply = S.legal.bereavementReplies['bereavement_' + p.id];
  assert.ok(reply.travel.lostPay > 0, 'unpaid days lose pay');
  assert.equal(S.money.cash, cash0 - 2000 - 1000 - reply.travel.lostPay, 'return fare + share + lost pay, once');
  assert.equal(S.career.job.leave.usedDays, 21, 'the 2 paid days came off the real balance');
  assert.equal(S.travelCalendar.daysUsed, 5, 'the trip spends travel-calendar days');
  assert.equal(S.country, 'uae'); assert.equal(S.city, city0, 'attending did not move the player');
  assert.equal(reply.travel.fromCountry, 'uae');
  assert.equal(reply.travel.toCountry, 'egy');
  assert.equal(reply.travel.days, 5);
  assert.match(reply.travel.returnedTo, /United Arab Emirates/);
  assert.match(journalText(S), /return flight to Egypt/);
  assert.match(journalText(S), /you flew back to .*United Arab Emirates\. The trip was 5 days/);
  const cash1 = S.money.cash;
  scene.choices[0].effect(S);
  assert.equal(S.money.cash, cash1, 'answering twice charges nothing twice');
}

{ /* expired passport: attend is locked with the reason, stay still works */
  const { S, p, scene } = funeralState({ passportOk: false });
  assert.equal(scene.choices[0].available(), false);
  assert.match(scene.choices[0].lockReason(), /Your passport is expired\./);
  const cash0 = S.money.cash;
  scene.choices[0].effect(S);
  assert.equal(S.money.cash, cash0, 'a locked attend charges nothing');
  assert.equal(S.legal.bereavementReplies?.['bereavement_' + p.id], undefined);
  scene.choices[2].effect(S); /* stay and send the share */
  assert.equal(S.money.cash, cash0 - 1000);
  assert.equal(S.legal.bereavementReplies['bereavement_' + p.id].attended, false);
}

{ /* entry ban and a full travel calendar lock the same way */
  const a = funeralState();
  a.S.legal.entryBans = { egy: 2030 };
  const scA = buildBereavementScene(a.S, { personId: a.p.id, year: 2026, month: 6, funeralShare: 1000, funeralCountry: 'egy', country: 'uae', estateCountry: 'egy', flightCost: 2000, abroad: true });
  assert.equal(scA.choices[0].available(), false);
  assert.match(scA.choices[0].lockReason(), /Egypt will not admit you until 2030\./);

  const b = funeralState();
  b.S.travelCalendar = { at: 2026 * 12 + 6, daysUsed: 28 };
  const scB = buildBereavementScene(b.S, { personId: b.p.id, year: 2026, month: 6, funeralShare: 1000, funeralCountry: 'egy', country: 'uae', estateCountry: 'egy', flightCost: 2000, abroad: true });
  assert.equal(scB.choices[0].available(), false);
  assert.match(scB.choices[0].lockReason(), /Not enough travel days left this month for the 5-day trip there and back\./);
}

{ /* manager refuses the leave: going anyway is all unpaid, and remembered */
  const { S, p, scene } = funeralState({ leaveUsed: 0, performance: 30 });
  const cash0 = S.money.cash;
  scene.choices[1].effect(S); /* fly there and back, do not pay the share */
  const reply = S.legal.bereavementReplies['bereavement_' + p.id];
  assert.equal(reply.leave, 'refused-went');
  assert.equal(S.career.job.leave.usedDays, 0, 'refused leave spends no paid days');
  assert.equal(S.career.job.performance, 25);
  assert.ok(reply.travel.lostPay > 0);
  assert.equal(S.money.cash, cash0 - 2000 - reply.travel.lostPay);
  assert.match(journalText(S), /would not spare you this week\. You went anyway, and the 5 days are unpaid/);
}

{ /* answered after moving to the funeral country: no flight is charged */
  const { S, p } = funeralState({ leaveUsed: 0 });
  S.country = 'egy'; S.city = 'Cairo';
  const scene = buildBereavementScene(S, { personId: p.id, year: 2026, month: 6, funeralShare: 1000, funeralCountry: 'egy', country: 'uae', estateCountry: 'egy', flightCost: 2000, abroad: true });
  assert.match(scene.choices[0].label, /^Go to the burial and pay your share/);
  const cash0 = S.money.cash;
  scene.choices[0].effect(S);
  const reply = S.legal.bereavementReplies['bereavement_' + p.id];
  assert.equal(reply.flightPaid, 0, 'already there: no fare');
  assert.equal(reply.travel.days, 3, 'domestic attendance is the burial and the days after');
  assert.equal(reply.travel.returnedTo, null);
  assert.equal(S.travelCalendar, undefined, 'no travel-calendar days for a domestic funeral');
  assert.equal(S.career.job.leave.usedDays, 3);
  assert.ok(S.money.cash < cash0, 'the share is still paid, in the money now held');
}

/* ---------- non-home moves: family consent ---------- */
function moveState({ affection = 65, trust = 65, withSpouse = true, spouseCountry = 'egy', employed = false } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 3 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 35; S.money.cash = 100000;
  S.career.businesses = []; S.career.business = null;
  let sp = null;
  if (withSpouse) {
    sp = createPerson(S, { age: 33, role: 'spouse', nationality: 'egy', residenceCountry: spouseCountry });
    S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
    sp.rel.affection = affection; sp.rel.trust = trust;
    sp.mind = { ambition: 50, family: 50, independence: 10, thrift: 50, adventure: 50, loyalty: 50, wantsChildren: true, goal: null, history: [] };
    if (employed) { sp.career.employed = true; sp.career.employer = 'Fixture Co'; sp.career.monthlyIncomeNative = 5000; }
  }
  const kid = createPerson(S, { age: 10, role: 'child', nationality: 'egy', residenceCountry: 'egy' });
  S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  return { S, sp, kid };
}
const workVisa = { kind: 'work_visa', permitName: 'Work Permit', expiresYear: 2029, expiresMonth: 6, familySponsored: true };

{ /* refusing spouse: player moves, spouse and child stay, no fake sponsorship */
  const { S, sp, kid } = moveState({ affection: 5, trust: 5, employed: true });
  assert.equal(spouseMoveStance(S, sp, 'can'), 'refuse');
  executeCountryRelocation(S, 'can', { ...workVisa }, true);
  assert.equal(S.country, 'can');
  assert.equal(sp.residenceCountry, 'egy', 'a refusing spouse is not teleported');
  assert.equal(kid.residenceCountry, 'egy', 'the child stays with the staying parent');
  assert.equal(sp.career.employer, 'Fixture Co', 'the staying spouse keeps the job');
  assert.equal(sp.relationshipProgress.stage, 'separated');
  assert.equal(sp.relationshipProgress.separatedBy, 'move');
  assert.equal(S.legal.residency.familySponsored, false, 'no family was sponsored');
  assert.match(journalText(S), new RegExp(`${sp.firstName} did not agree to move to Canada and stayed in Egypt\\.`));
  assert.match(journalText(S), new RegExp(`${kid.firstName} stayed in Egypt with family\\.`));
}

{ /* consenting spouse and child move together, as before */
  const { S, sp, kid } = moveState();
  assert.equal(spouseMoveStance(S, sp, 'can'), 'consent');
  executeCountryRelocation(S, 'can', { ...workVisa }, true);
  assert.equal(sp.residenceCountry, 'can');
  assert.equal(kid.residenceCountry, 'can');
  assert.equal(S.legal.residency.familySponsored, true);
  assert.ok(sp.rel.memories.some(m => /Moved to Canada together, after talking it through\./.test(m.summary)));
}

{ /* reluctant: the bond decides, the move-home talk rule */
  const a = moveState({ affection: 55, trust: 20 }); /* 75: reluctant, close enough */
  assert.equal(spouseMoveStance(a.S, a.sp, 'can'), 'reluctant');
  executeCountryRelocation(a.S, 'can', { ...workVisa }, true);
  assert.equal(a.sp.residenceCountry, 'can', 'reluctant but close: agreed after the talk');
  assert.ok(a.sp.rel.memories.some(m => /Agreed, after a hard talk, to move to Canada together\./.test(m.summary)));

  const b = moveState({ affection: 40, trust: 35 }); /* 75: reluctant, not close */
  assert.equal(spouseMoveStance(b.S, b.sp, 'can'), 'reluctant');
  executeCountryRelocation(b.S, 'can', { ...workVisa }, true);
  assert.equal(b.sp.residenceCountry, 'egy', 'reluctant without the bond: stays');
  assert.equal(b.kid.residenceCountry, 'egy');
}

{ /* single parent: the child moves with the player */
  const { S, kid } = moveState({ withSpouse: false });
  executeCountryRelocation(S, 'can', { ...workVisa }, true);
  assert.equal(kid.residenceCountry, 'can');
  assert.match(journalText(S), new RegExp(`${kid.firstName} moved with you to Canada\\.`));
}

{ /* a spouse in a third country is not teleported either */
  const { S, sp, kid } = moveState({ spouseCountry: 'gbr' });
  executeCountryRelocation(S, 'can', { ...workVisa }, true);
  assert.equal(sp.residenceCountry, 'gbr');
  assert.equal(kid.residenceCountry, 'can', 'the child who lived with the player moves');
  assert.match(journalText(S), new RegExp(`${sp.firstName} stayed in .*; this move did not move ${sp.firstName} to Canada\\.`));
}

{ /* consent survives the business deferral, decided once */
  const { S, sp, kid } = moveState({ affection: 5, trust: 5 });
  const biz = { id: 'fixture_biz', name: 'Fixture Cafe', country: 'egy', typeId: 'cafe', capitalInvested: 10000, monthlyRev: 1000, monthlyCost: 500, staff: [], equityOwned: 100, debtLocal: 0, lastPL: { net: 500 } };
  S.career.businesses = [biz]; S.career.business = biz;
  const moved = executeCountryRelocation(S, 'can', { ...workVisa }, true);
  assert.equal(moved.deferred, true);
  assert.equal(S.country, 'egy', 'nothing moves before the business decision');
  assert.ok(S.pendingRelocation.familyMovePlan.stayBehindIds.includes(sp.id));
  assert.ok(S.pendingRelocation.familyMovePlan.stayBehindIds.includes(kid.id));
  /* even if the bond mends during the decision, the plan already made stands */
  sp.rel.affection = 90; sp.rel.trust = 90;
  recordRelocationBusinessDecision(S, 'fixture_biz', 'keep');
  assert.equal(S.country, 'can');
  assert.equal(sp.residenceCountry, 'egy');
  assert.equal(kid.residenceCountry, 'egy');
}

{ /* a caller that already talked it through is not second-guessed */
  const { S, sp, kid } = moveState({ affection: 5, trust: 5 });
  executeCountryRelocation(S, 'can', { ...workVisa }, true, { familyConsentDone: true, stayBehindIds: [] });
  assert.equal(sp.residenceCountry, 'can');
  assert.equal(kid.residenceCountry, 'can');
}

{ /* move-home stance is the same reading, aimed home */
  const { S, sp } = moveState({ affection: 30, trust: 30 });
  S.homeCountry = 'egy';
  assert.equal(moveHomeSpouseStance(S, sp), spouseMoveStance(S, sp, 'egy'));
}

{ /* Gulf offer card names a refusing spouse instead of promising the family */
  const { S, sp } = moveState({ affection: 5, trust: 5 });
  S.money.cash = 10000000;
  S.education.degrees = ['business'];
  S.career.yearsExperience = 5;
  S.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  const res = applyGulfWorkChannel(S, 'uae', 'headhunt');
  assert.equal(res.ok, true, res.msg);
  const options = S.legal.pendingVisaApplications[0].bundle.options;
  const multinational = options.find(o => o.sponsorArchId === 'multinational');
  assert.equal(multinational.moveFamilyNow, false);
  assert.match(multinational.familyStayedReason,
    new RegExp(`${sp.firstName} does not want to move to United Arab Emirates\\. Taking this contract means going without ${sp.firstName}; the family stays where it is\\.`));
}

console.log('gaps/move funeral return trip + non-home family consent pass');
