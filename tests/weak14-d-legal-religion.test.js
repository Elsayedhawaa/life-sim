/* Weak14-D: legal / court / religion / community decisions.
   Measured before: shoplifting 50 times in one month paid out 38
   times; hacking a bank worked in 1965 with smarts 10 and from a
   cell; 15 half-zakat payments took happiness 10 -> 70; a Christian
   and a 12-year-old could pay zakat; a Christian could plan Umrah;
   a 34-year-old deposit loss was still claimable with the money
   'held back'. Each assert below is the whole sentence. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  commitRiskyCrime, crimeBlock, crimeRiskFor, crimeSentenceFor,
  payAnnualZakat, payPartialZakat, computeZakatDueLocal,
  tripOnOffer, planTrip, takeVacationOrPilgrimage, doDailyActivity,
} from '../src/systems/completeLifeSystems.js';
import { recordCivilLoss, civilClaimQuote, fileCivilClaim } from '../src/systems/civilClaims.js';
import { ALL_VACATIONS, V1_CRIMES } from '../src/data/megaCareerEduMedical.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { EVENTS_EVERYDAY_FAMILY } from '../src/data/eventsEverydayFamily.js';

function mk(o = {}) {
  const s = createNewLifeState({ country: o.country || 'egy', seed: o.seed || 7 });
  ensureExtendedState(s);
  s.player.age = o.age ?? 30; s.year = o.year ?? 2024; s.month = 6;
  s.money.cash = o.cash ?? 1000000;
  if (o.religion) s.player.religion = o.religion;
  return s;
}
const crime = id => V1_CRIMES.find(c => c.id === id);

/* Crime: one risky act per period, gates, era, prison, pending case. */
{
  const s = mk();
  commitRiskyCrime(s, 'shoplift');
  const cash = s.money.cash;
  const again = commitRiskyCrime(s, 'pickpocket');
  assert.equal(again.ok, false);
  assert.ok(
    again.msg === 'You already took that risk this month. Lying low is part of it.'
    || again.msg === 'You are already charged. Decide how to face that case first.',
    `second crime in one month refused in plain words, got: ${again.msg}`);
  assert.equal(s.money.cash, cash, 'a refused crime charges and pays nothing');
  assert.equal(s.legal.crimeAttempts.length, 1, 'only the real attempt is on record');
}
{
  const s = mk({ age: 16 }); s.player.vitals.smarts = 10;
  assert.equal(commitRiskyCrime(s, 'hack').msg,
    'Not open to you: this is not something you work out on a borrowed laptop.');
  const old = mk({ year: 1965 }); old.player.vitals.smarts = 90;
  assert.equal(commitRiskyCrime(old, 'hack').msg,
    'Banks do not run on computers you can reach yet. This opens in 1990 (modelled).');
  const inside = mk(); inside.legal.jail = { charge: 'x', months: 3, monthsLeft: 3 };
  assert.equal(commitRiskyCrime(inside, 'shoplift').msg,
    'You are inside. Nothing on this card is available until you are out.');
  const young = mk({ age: 9 });
  assert.equal(crimeBlock(young, crime('shoplift')), 'This opens at 10. You are 9.');
}
/* Police attention: recent attempts raise the catch chance, and the
   country's own police weight is read, not one risk for the world. */
{
  const s = mk();
  const base = crimeRiskFor(s, crime('shoplift'));
  s.legal.crimeAttempts = [{ id: 'shoplift', at: s.year * 12 + s.month - 1, year: s.year, month: 5, country: 'egy' }];
  assert.ok(Math.abs(crimeRiskFor(s, crime('shoplift')) - base - 0.05) < 1e-9,
    'one attempt last month adds five points of catch chance');
  const sau = mk({ country: 'sau' });
  assert.ok(crimeRiskFor(sau, crime('shoplift')) > crimeRiskFor(mk({ country: 'nld' }), crime('shoplift')),
    'the modelled police weight differs by country');
  assert.ok(crimeSentenceFor(sau, 'robbery').fine > 0 && crimeSentenceFor(sau, 'robbery').months === 36,
    'severity scales the fine, the ladder keeps the months');
}

/* Zakat: adult Muslim only in the charge, and splitting the payment
   cannot farm mood — the parts give about the full payment's +8. */
{
  const christian = mk({ religion: 'christian', cash: 2000000 });
  assert.equal(payAnnualZakat(christian).msg,
    'Zakat is shown only where it is your own obligation. Nothing was charged.');
  assert.equal(christian.money.cash, 2000000);
  const child = mk({ religion: 'muslim', age: 12, cash: 2000000 });
  assert.equal(payPartialZakat(child).msg,
    'Zakat is paid from your own wealth as an adult. Nothing was charged.');
  const s = mk({ religion: 'muslim', cash: 2000000 });
  s.player.vitals.happiness = 10; s.player.vitals.stress = 90;
  let n = 0; while (n < 40 && payPartialZakat(s).ok) n++;
  assert.ok(n > 5, `the split-payment path still works (${n} parts)`);
  assert.ok(s.player.vitals.happiness <= 19,
    `fifteen parts give about one payment's mood, not +60 (happiness ${s.player.vitals.happiness})`);
  assert.ok(s.player.vitals.stress >= 79,
    `and about one payment's calm, not -75 (stress ${s.player.vitals.stress})`);
  assert.ok(computeZakatDueLocal(s).due <= 1, 'the parts still add up to the estimate');
}

/* Pilgrimage: offer, plan, take and the Gulf scene all say no to a
   non-Muslim, and yes stays open to a Muslim. */
{
  const umrah = ALL_VACATIONS.find(v => v.pilgrimage === 'umrah');
  const hajj = ALL_VACATIONS.find(v => v.pilgrimage === 'hajj');
  const christian = mk({ religion: 'christian', cash: 5000000 });
  assert.equal(tripOnOffer(christian, umrah), false);
  assert.equal(tripOnOffer(christian, hajj), false);
  assert.equal(planTrip(christian, umrah.id).msg, 'That trip is not on offer to you.');
  assert.equal(takeVacationOrPilgrimage(christian, umrah.id).msg,
    'That trip is not on offer to you. Nothing was charged.');
  assert.equal(christian.money.cash, 5000000);
  const muslim = mk({ religion: 'muslim', cash: 5000000 });
  assert.equal(tripOnOffer(muslim, umrah), true);
  const scene = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_gulf_umrah_trip');
  const expat = mk({ country: 'sau', religion: 'christian', cash: 5000000 });
  expat.relations.spouseIds = ['x']; expat.people.x = { id: 'x', alive: true, age: 30, firstName: 'A' };
  assert.equal(scene.build(expat, { spouse: expat.people.x }), null,
    'the Gulf Umrah scene does not open for a Christian expat');
}

/* Civil claims: the modelled six-year window, and a fresh loss
   still files exactly once. */
{
  const s = mk({ year: 1990 });
  recordCivilLoss(s, 'deposit', 5000, 'landlord', { frozenLocal: 5000, defendantName: 'L' });
  s.year = 2024;
  const q = civilClaimQuote(s, 'sue_landlord_deposit');
  assert.equal(q.available, false);
  assert.equal(q.reason,
    'This loss is more than 6 years old, so the court will not take it now (modelled limit). Nothing is charged.');
  const fresh = mk();
  recordCivilLoss(fresh, 'deposit', 100000, 'landlord', { frozenLocal: 100000, defendantName: 'L' });
  assert.equal(civilClaimQuote(fresh, 'sue_landlord_deposit').available, true);
  assert.equal(fileCivilClaim(fresh, { id: 'sue_landlord_deposit', lawyerFeeUsd: 450 }).ok, true);
  assert.equal(fileCivilClaim(fresh, { id: 'sue_landlord_deposit', lawyerFeeUsd: 450 }).ok, false,
    'one case per loss, never a second retainer for the same loss');
}

/* Voting: citizens in a country that holds elections only. */
{
  const vote = EVENTS_EVERYDAY_FAMILY.find(e => e.id === 'ev_life_voting_day');
  assert.ok(vote, 'voting scene exists');
  const sau = mk({ country: 'sau' });
  assert.equal(vote.build(sau, {}), null, 'no general election to queue for in Saudi Arabia');
  const resident = mk({ country: 'gbr' });
  resident.legal.citizenships = ['egy'];
  assert.equal(vote.build(resident, {}), null, 'a resident on a visa does not vote');
  const citizen = mk({ country: 'gbr' });
  assert.ok(vote.build(citizen, {}), 'a citizen at home still gets election day');
  const jpn = mk({ country: 'jpn', age: 18, year: 2010 });
  assert.equal(vote.build(jpn, {}), null, 'Japan voted at 20 until 2016');
}

/* Volunteering stays a capped habit, not a reputation farm. */
{
  const s = mk({ age: 20 });
  assert.equal(doDailyActivity(s, 'volunteer').ok, true);
  assert.equal(doDailyActivity(s, 'volunteer').ok, false,
    'the second volunteer shift in the same period gives nothing');
}

console.log('weak14-d legal/religion/community ok');
