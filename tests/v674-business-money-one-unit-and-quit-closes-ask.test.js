/* v674 - TWO FAULTS FROM THE PLAY TESTER'S AUG 1998 RUN, ONE TEST EACH.

   (a) A BUSINESS'S CAPITAL IS ITS OWN COUNTRY'S MONEY. Manchester read "only 279,829 EGP of its capital is left" in the
   diary while the Business section printed "291,274 GBP (1,540,142 EGP)" for the same branch: the journal formatted the
   shop's pound balance with the household label. Both now read businessOwnMoney, so one figure has one unit, and the diary's
   capital figure is the same string the stake panel prints.

   (b) AN ASK DOES NOT OUTLIVE THE JOB. Edinburgh's August wages were 0 because all three staff quit in July (morale 8, 9 and
   7), and the diary still carried "is still waiting on the answer about the pay review" for people who had left. The quit
   line now names the ask left unanswered, the request is cleared with the job, and an ask that runs out is closed with its
   own line instead of leaving the present-tense waiting line dangling. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { checkDistressAndDeath, runningCapital, businessRunwayText, businessOwnMoney } from '../src/systems/businessGrowth.js';
import { computeStakes } from '../src/systems/progressEngine.js';
import { tickEmployeeChoice, answerEmployeeRequest } from '../src/systems/businessPeople.js';
import { monthlyStaffTick } from '../src/systems/businessStaff.js';
import { convertCurrency } from '../src/data/economy.js';

function egypt() {
  const S = createNewLifeState({ country: 'egy', seed: 674 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.player.age = 27; S.money.cash = 1e7;
  return S;
}

/* ---- (a) one figure, one unit ---- */
const S = egypt();
const launched = createBusiness(S, 'cafe', 'Hawaa Specialty', { mode: 'part_time' });
assert.ok(launched.ok, launched.msg);
const shop = launched.biz;
shop.name = 'Hawaa Specialty, Second shop Manchester';
shop.country = 'gbr'; shop.figuresCurrency = 'gbr'; shop.city = 'Manchester';
shop.capitalInvested = 181196; shop.totalCapitalIn = 181196; shop.retainedEarnings = 98633; shop.shelfValueLocal = 0;
shop.history = [{ net: -700 }, { net: -700 }, { net: -767 }];
shop.monthsLosing = 3; /* the stake panel lists a business that is losing */
const equity = runningCapital(shop);
assert.equal(equity, 279829, 'the shop holds 279,829 of its own money (pounds), not 279,829 EGP');
/* v889 RETARGETED THIS ASSERTION; IT DID NOT DELETE IT. v889 moved the serious-trouble warning off the shop's own balance and
   onto the owner's pocket: it now fires when the household cannot cover three months of the shop's burn, not when the shop's
   capital runs low, because a catalogue shop's equity is its stock float (v575/v578) and said nothing about whether the man
   could carry the shop. The capital-left sentence therefore no longer exists by design, and the promise it carried - a business
   in serious trouble says so in words, with its money in its own unit - now rides on the line that replaced it. The fixture
   puts the household short of cover, which is what serious trouble means under the new rule; the shop's own figures are the
   same ones v674 set. */
S.money.cash = 1500; /* 1.9 months of a 767 a month burn: serious trouble under the v889 cover rule */
checkDistressAndDeath(S, shop, { net: -767 });
/* recordJournal writes the newest entry first, so the line is found by text, not by position */
const line = S.journal.map(j => j.text).find(t => /has lost money \d+ months? in a row/.test(t));
assert.ok(line, 'the serious-trouble line was written');
assert.match(line, /has lost money 3 months in a row/, 'the warning names the run of losing months: ' + line);
assert.match(line, /It is losing 767 GBP \([\d,]+ EGP\) a month/, 'the burn is printed in pounds with the household equivalent: ' + line);
assert.ok(!/767 EGP/.test(line), 'and never with the household label on a pound balance');
const home = Math.round(convertCurrency(767, 'gbr', 'egy', S.year));
assert.ok(line.includes(home.toLocaleString('en-US')), 'the home figure is the conversion, not the pound figure relabelled: ' + home);
assert.match(line, /your own money covers 2 months of it/, 'and says how long the owner can carry it: ' + line);

/* the stake panel and the diary read the same string for the same figure */
const stake = computeStakes(S).find(s => /Manchester/.test(s.title || ''));
assert.ok(stake, 'the Business section carries the branch');
assert.ok((stake.detail + stake.consequence).includes(businessOwnMoney(S, shop, equity)), 'one owner for the figure, one unit: ' + stake.detail);
const words = businessRunwayText(S, shop);
assert.match(words.long, /GBP \(/, 'the runway sentence prints the shop money in pounds too: ' + words.long);

/* a business in the home country is unchanged */
const S0 = egypt();
const homeBiz = createBusiness(S0, 'cafe', 'Cairo shop', { mode: 'part_time' }).biz;
homeBiz.retainedEarnings = 50000;
assert.equal(businessOwnMoney(S0, homeBiz, 123456), '123,456 EGP', 'a home-country business reads exactly as before');

/* ---- (b) the ask does not outlive the job ---- */
function staffed(morale, requestKind) {
  const S2 = egypt();
  const b = createBusiness(S2, 'cafe', 'Hawaa Specialty, Second shop Edinburgh', { mode: 'part_time' }).biz;
  b.country = 'gbr'; b.figuresCurrency = 'gbr';
  b.staff = [{ id: 'emp_1', name: 'Clara Ward', role: 'waiter', wageLocal: 760, morale, fit: 'average', personId: 'person_emp_1', unhappyMonths: 2, request: requestKind ? { kind: requestKind, created: S2.year * 12 + S2.month - 1, expires: S2.year * 12 + S2.month + 2 } : null }];
  b.employees = 1;
  return { S2, b };
}

/* a quit names the ask left unanswered and clears it */
{
  const { S2, b } = staffed(9, 'raise');
  const emp = b.staff[0];
  const quitters = monthlyStaffTick(S2, b);
  assert.equal(quitters.length, 1, 'the waiter walked out at morale 9');
  const quit = S2.journal.map(j => j.text).find(t => /quit/.test(t));
  assert.match(quit, /Clara Ward \(waiter\) quit .*morale had sunk to 9/, 'the quit is stated: ' + quit);
  assert.match(quit, /The pay review they asked for was never answered\./, 'and the open ask is closed on the same line: ' + quit);
  assert.equal(emp.request, null, 'the pending request does not outlive the job');
  assert.equal(b.staff.length, 0, 'the roster is empty, which is why the next month wages nothing');
}

/* THE MERGED GATE, BOTH HALVES ON ONE LINE. p4d's half (one "still waiting" line per unanswered ask, cleared by
   answerEmployeeRequest) is pinned by p4c-one-waiting-line-per-ask. This pins v674's half: the person has to still be on
   this business's roster for the line to be written at all. An employee record that is not in biz.staff writes nothing,
   even with an ask due and the one-per-ask flag clear. */
{
  const { S2, b } = staffed(60, null);
  const emp = b.staff[0];
  emp.askRecorded = 1;            /* the first ask already has its record */
  emp.lastRequest = S2.year * 12 + S2.month - 13;  /* weak18-D: twelve months since the last ask: a new one is due */
  emp.waitingLoggedYear = undefined;             /* p4d's gate is open */
  b.staff = [];                   /* but they are no longer on this business's roster */
  emp.peopleTick = null;
  tickEmployeeChoice(S2, b, emp);
  assert.ok(emp.request, 'the ask is still raised on the record');
  assert.ok(!S2.journal.some(j => /is still waiting/.test(j.text || '')), 'v674 half: no waiting line for someone off the roster');
}

/* THE CASE THAT PROVES THE IDENTITY TEST WAS THE WRONG TEST. companyBranches.settleSites hands tickEmployeeChoice a fresh
   record for the site manager - {...site.manager.employee, role:'manager', wageLocal:m.wage} - so the object it receives is
   never an element of site.staff. biz.staff.includes(emp) answered false for a person who still works there, and the waiting
   line stopped writing with nothing on screen to say why. The line has to follow the person, not the object. */
{
  const { S2, b } = staffed(60, null);
  const emp = b.staff[0];
  emp.askRecorded = 1;
  emp.lastRequest = S2.year * 12 + S2.month - 13; /* weak18-D twelve-month repeat */
  emp.waitingLoggedYear = undefined;
  const handedOver = { ...emp };            /* a fresh record, same person, still on the roster */
  assert.notEqual(handedOver, emp, 'the copy is a different object, which is the whole point');
  tickEmployeeChoice(S2, b, handedOver);
  const line = S2.journal.map(j => j.text).find(t => /is still waiting/.test(t));
  assert.match(line || '', /Clara Ward at .* is still waiting on the answer about the (pay review|time off|training)\./, 'v674 half: the line follows the person, not the object: ' + line);
}

/* AND THE SITE MANAGER SHAPE ITSELF: a manager is not an element of site.staff, so he is found on the manager record */
{
  const { S2, b } = staffed(60, null);
  const record = b.staff[0];
  record.askRecorded = 1;
  record.lastRequest = S2.year * 12 + S2.month - 13; /* weak18-D twelve-month repeat */
  record.waitingLoggedYear = undefined;
  b.staff = [];                                   /* the manager sits in b.manager, not on the roster array */
  b.manager = { personId: record.personId, employee: record, wage: 900 };
  const handedOver = { ...record, role: 'manager', wageLocal: 900 };
  tickEmployeeChoice(S2, b, handedOver);
  const line = S2.journal.map(j => j.text).find(t => /is still waiting/.test(t));
  assert.match(line || '', /is still waiting on the answer about the (pay review|time off|training)\./, 'v674 half: a site manager handed over as a copy still writes the line: ' + line);
}

/* an ask that runs out is closed with its own line, so no present-tense waiting line dangles */
{
  const { S2, b } = staffed(60, 'rest');
  const emp = b.staff[0];
  emp.request.expires = S2.year * 12 + S2.month - 1; /* already past */
  emp.peopleTick = null;
  tickEmployeeChoice(S2, b, emp);
  const closed = S2.journal.map(j => j.text).find(t => /never got an answer/.test(t));
  assert.match(closed || '', /Clara Ward at .* never got an answer about the time off they asked for\./, 'the expired ask is closed: ' + closed);
}

console.log('v674: one figure one unit for a business money, and a staff ask does not outlive the job - OK');
