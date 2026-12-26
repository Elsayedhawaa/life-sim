/* Weak16-C military/national service + public services/utilities.
   Conscription is a country-and-era fact for all 18 countries
   (modelled windows in countries.js): Germany/France/Netherlands/
   Italy called men in their eras and then stopped, Sweden took men
   until 2009 and everyone selectively from 2017, the UAE only from
   2014, Brazil selects a small share, Saudi/Canada/Japan/India never
   in the playable era. Student deferment, citizenship, age caps,
   one selective board decision, era terms, home-country stipend and
   a veteran record all read that table. Utility event bills are the
   extra over an ordinary month priced off the country's own basket
   (modelled), quote equals charge, and the unpaid part becomes
   arrears the settlement collects — two missed months disconnect. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS, conscriptionRuleFor, conscriptionCohortApplies } from '../src/data/countries.js';
import { evaluateConscriptionCheck, militaryTermMonths, tickUniversityAndConscriptionMonthly } from '../src/systems/careerEducationEngine.js';
import { utilityExtraQuote, deferUtilityBill, payUtilityArrears, utilityArrearsLocal, tickUtilityArrearsMonthly } from '../src/systems/utilityBills.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { eventGatePasses } from '../src/systems/eventEngine.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country, birthYear, gender = 'm', seed = 7) => {
  const S = createNewLifeState({ country, birthYear, seed, gender });
  ensureExtendedState(S);
  S.money.cash = 100000000; S.money.savings = 0;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
const atAge = (S, age, year) => { S.player.age = age; S.year = year; S.month = 6; return S; };

/* All 18 countries carry a conscription record; four never conscript. */
assert.equal(COUNTRY_IDS.length, 18);
for (const id of ['sau', 'can', 'jpn', 'ind'])
  for (const y of [1965, 1990, 2026])
    assert.equal(conscriptionRuleFor(id, y), null, `${id} has no conscription in ${y}`);

/* Era windows: who is called, and when it stops. */
assert.ok(conscriptionRuleFor('deu', 1990), 'Germany called men in 1990');
assert.equal(conscriptionRuleFor('deu', 2026), null, 'Germany suspended conscription');
assert.ok(conscriptionRuleFor('fra', 1980) && !conscriptionRuleFor('fra', 2000), 'France stopped in the 1990s');
assert.ok(conscriptionRuleFor('nld', 1990) && !conscriptionRuleFor('nld', 2000), 'Netherlands stopped in the 1990s');
assert.ok(conscriptionRuleFor('ita', 2000) && !conscriptionRuleFor('ita', 2010), 'Italy stopped in 2004');
assert.equal(conscriptionRuleFor('uae', 2010), null, 'no UAE service before the 2014 law');
assert.ok(conscriptionRuleFor('uae', 2020), 'UAE service from 2014');
assert.equal(conscriptionRuleFor('sgp', 1965), null, 'no Singapore NS before 1967');
assert.ok(conscriptionRuleFor('bra', 2026), 'Brazil still registers and selects');
assert.equal(conscriptionRuleFor('swe', 2013), null, 'Sweden suspended 2010-2016');
assert.equal(conscriptionRuleFor('swe', 2000).gender, 'm', 'Sweden took men before 2010');
assert.equal(conscriptionRuleFor('swe', 2026).gender, 'all', 'Sweden takes everyone selectively now');

/* Cohort applicability at birth: gender and era both bite. */
assert.equal(life('deu', 1970).legal.military.applicable, true, 'German born 1970 faces a board');
assert.equal(life('deu', 2000).legal.military.applicable, false, 'German born 2000 never does');
assert.equal(life('swe', 2000, 'f').legal.military.applicable, true, 'Swedish woman born 2000 is liable');
assert.equal(life('swe', 1980, 'f').legal.military.applicable, false, 'Swedish woman born 1980 was not');
assert.equal(life('uae', 1980).legal.military.applicable, false, 'Emirati born 1980 aged out before the law');
assert.equal(life('egy', 2000, 'f').legal.military.applicable, false, 'Egyptian women are not conscripted');
assert.equal(conscriptionCohortApplies('fra', 1960, 'm'), true);

/* Era terms differ: a German graduate in 1990 serves the era term. */
{
  const S = atAge(life('deu', 1968), 22, 1990);
  S.education.degrees = ['engineering'];
  assert.equal(militaryTermMonths(S), 12, 'German term in 1990 is the modelled 12 months');
  const T = atAge(life('tur', 1990), 20, 2010);
  assert.equal(militaryTermMonths(T), 15, 'Turkish non-graduate term before 2019');
  T.year = 2026; T.player.age = 36;
  assert.equal(militaryTermMonths(T), 6, 'Turkish term from 2019 is 6 months');
}

/* Student deferment outside Egypt, then the board at graduation age. */
{
  const S = atAge(life('deu', 1970), 21, 1991);
  S.legal.military.status = 'liable';
  S.education.university = { name: 'TU Berlin', majorId: 'engineering', totalYears: 4, yearInProgram: 2, elapsedMonths: 12 };
  evaluateConscriptionCheck(S);
  assert.equal(S.legal.military.status, 'deferred_student', 'a German student is deferred, not drafted mid-degree');
  S.education.university = null; S.education.degrees = ['engineering'];
  S.player.vitals.health = 100;
  evaluateConscriptionCheck(S);
  assert.ok(['active_duty', 'exempt'].includes(S.legal.military.status), 'the board decides after the degree');
  if (S.legal.military.status === 'active_duty')
    assert.equal(S.legal.military.termMonths, 12, 'induction stamps the era term');
}

/* Selective board decides once: not selected closes the file. */
{
  let exempt = 0, served = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = atAge(life('bra', 2000, 'm', seed), 20, 2020);
    S.legal.military.status = 'liable'; S.player.vitals.health = 100;
    evaluateConscriptionCheck(S);
    if (S.legal.military.status === 'exempt') { exempt++; assert.equal(S.legal.military.exemptionReason, 'Not selected at the board'); }
    else if (S.legal.military.status === 'active_duty') served++;
    const again = S.legal.military.status;
    evaluateConscriptionCheck(S);
    assert.equal(S.legal.military.status, again, 'the board does not roll again');
  }
  assert.ok(exempt > served, `Brazil selects a minority (exempt ${exempt}, served ${served})`);
}

/* Age cap and dead law: nobody is drafted late or under a suspension. */
{
  const S = atAge(life('ita', 1970), 30, 2000);
  S.legal.military.status = 'liable'; S.player.vitals.health = 100;
  evaluateConscriptionCheck(S);
  assert.equal(S.legal.military.status, 'exempt', 'past the liability age the file closes');
  const D = atAge(life('deu', 1990), 22, 2012);
  D.legal.military.applicable = true; D.legal.military.status = 'liable';
  evaluateConscriptionCheck(D);
  assert.equal(D.legal.military.status, 'exempt', 'suspension before call-up closes the file');
  assert.equal(D.legal.military.exemptionReason, 'Service ended before call-up');
}

/* Citizen-only service skips a man who lost the citizenship. */
{
  const S = atAge(life('sgp', 2000), 20, 2020);
  S.legal.military.status = 'liable'; S.player.vitals.health = 100;
  S.legal.citizenships = ['gbr'];
  evaluateConscriptionCheck(S);
  assert.equal(S.legal.military.status, 'liable', 'not a citizen: not taken, not exempted');
  S.legal.citizenships = ['sgp'];
  evaluateConscriptionCheck(S);
  assert.equal(S.legal.military.status, 'active_duty', 'a Singaporean citizen serves');
  assert.equal(S.legal.military.monthsRemaining, 24);
}

/* Monthly call-up catches a liable drifter outside Egypt; completion
   leaves a veteran record. */
{
  const S = atAge(life('che', 2000), 20, 2020);
  S.legal.military.status = 'liable'; S.player.vitals.health = 100;
  S.education.stage = 'completed';
  tickUniversityAndConscriptionMonthly(S);
  assert.ok(['active_duty', 'exempt'].includes(S.legal.military.status), 'the board reaches him without a graduation');
  if (S.legal.military.status === 'active_duty') {
    S.legal.military.monthsRemaining = 1;
    tickUniversityAndConscriptionMonthly(S);
    assert.equal(S.legal.military.status, 'completed');
    assert.equal(S.legal.military.veteran, true, 'completion stamps the veteran record');
    assert.equal(S.legal.military.servedMonths, S.legal.military.termMonths);
    assert.equal(S.legal.military.dischargeYear, 2020);
  }
}

/* Old-save repair: flag follows the cohort, history is untouched. */
{
  const S = atAge(life('deu', 1970), 25, 1995);
  S.legal.military = { applicable: false, status: 'not_applicable', monthsRemaining: 0, exemptionReason: null, travelPermitted: true };
  ensureExtendedState(S);
  assert.equal(S.legal.military.applicable, true, 'old German save regains its board');
  assert.equal(S.legal.military.status, 'liable');
  const W = atAge(life('swe', 1980, 'f'), 30, 2010);
  W.legal.military = { applicable: true, status: 'liable', monthsRemaining: 0, exemptionReason: null, travelPermitted: true };
  ensureExtendedState(W);
  assert.equal(W.legal.military.applicable, false, 'a cohort never called loses the flag');
  const V = atAge(life('egy', 1970), 40, 2010);
  V.legal.military = { applicable: true, status: 'completed', monthsRemaining: 0, exemptionReason: null, travelPermitted: true };
  ensureExtendedState(V);
  assert.equal(V.legal.military.status, 'completed', 'finished service is history');
  assert.equal(V.legal.military.veteran, true, 'old completed record reads as veteran');
  assert.equal(V.legal.military.servedMonths, undefined, 'no served months are invented');
}

/* Utility quotes read the country's own basket, in era money. */
{
  const egy = atAge(life('egy', 1990), 36, 2026);
  egy.housing.mode = 'rent';
  assert.equal(utilityExtraQuote(egy, 'spike'), 1400, 'Egypt spike extra is one basket utilities month');
  const usa = atAge(life('usa', 1990), 36, 2026);
  usa.housing.mode = 'rent';
  assert.equal(utilityExtraQuote(usa, 'spike'), 260, 'US spike extra is its own basket, not a flat 300 dollars');
  const homeless = atAge(life('egy', 1990), 36, 2026);
  homeless.housing.mode = 'homeless';
  assert.equal(utilityExtraQuote(homeless, 'spike'), 0, 'no home, no utility bill');
  const old = atAge(life('egy', 1960), 30, 1990);
  old.housing.mode = 'rent';
  assert.ok(utilityExtraQuote(old, 'spike') < 1400, 'era money: a 1990 bill is not a 2026 bill');
}

/* Event gates: home, hot country, hot month, AC era. */
{
  const spike = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_electricity_spike');
  const ac = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_ac_bill');
  const S = atAge(life('egy', 1990), 36, 2026);
  S.money.cash = 5000;
  S.housing.mode = 'parents'; S.housing.properties = [];
  assert.equal(eventGatePasses(spike, S), false, 'no electricity bill at the parents\' home');
  S.housing.mode = 'rent';
  assert.equal(eventGatePasses(spike, S), true, 'a renter gets the bill');
  const swe = atAge(life('swe', 1990), 36, 2026);
  swe.money.cash = 5000;
  swe.housing.mode = 'rent'; swe.month = 8;
  assert.equal(eventGatePasses(ac, swe), false, 'no August cooling bill in Sweden');
  const aus = atAge(life('aus', 1990), 36, 2026);
  aus.money.cash = 5000;
  aus.housing.mode = 'rent'; aus.month = 8;
  assert.equal(eventGatePasses(ac, aus), false, 'August is winter in Australia');
  aus.month = 1;
  assert.equal(eventGatePasses(ac, aus), true, 'January cooling bill in Australia');
  const oldEgy = atAge(life('egy', 1960), 25, 1985);
  oldEgy.money.cash = 5000;
  oldEgy.housing.mode = 'rent'; oldEgy.month = 8; oldEgy.year = 1980;
  assert.equal(eventGatePasses(ac, oldEgy), false, 'no AC bill before the AC era');
}

/* Quote equals charge; the unpaid half becomes arrears the
   settlement collects; two missed months disconnect. */
{
  const S = atAge(life('egy', 1990), 36, 2026);
  S.housing.mode = 'rent';
  const spike = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_electricity_spike');
  const scene = spike.build(S, {});
  const cash0 = S.money.cash;
  scene.choices[1].effect(S); /* pay half, plan for the rest */
  assert.equal(cash0 - S.money.cash, 700, 'half of the quoted 1,400 extra is charged');
  assert.equal(utilityArrearsLocal(S), 700, 'the other half is arrears, not air');
  const paid = tickUtilityArrearsMonthly(S, amt => S.money.cash >= amt);
  assert.equal(paid, 350, 'the plan collects a share each month');
  assert.equal(utilityArrearsLocal(S), 350);
  tickUtilityArrearsMonthly(S, () => false);
  assert.equal(S.utilityAccount.disconnected, false, 'one missed month warns');
  tickUtilityArrearsMonthly(S, () => false);
  assert.equal(S.utilityAccount.disconnected, true, 'two missed months disconnect');
  const cash1 = S.money.cash;
  const res = payUtilityArrears(S);
  assert.equal(res.paid, 350, 'reconnection charges exactly the quoted arrears');
  assert.equal(cash1 - S.money.cash, 350);
  assert.equal(S.utilityAccount.disconnected, false, 'paying in full reconnects');
  assert.equal(utilityArrearsLocal(S), 0);
}

/* An old save with no utility account owes nothing. */
{
  const S = atAge(life('egy', 1970), 40, 2010);
  delete S.utilityAccount;
  assert.equal(utilityArrearsLocal(S), 0);
  assert.equal(tickUtilityArrearsMonthly(S, () => true), 0, 'no arrears are invented for old saves');
  deferUtilityBill(S, 500, 'electricity bill');
  assert.equal(utilityArrearsLocal(S), 500);
}

/* Settlement collects the plan and pays the home stipend. */
{
  const S = atAge(life('egy', 1990), 36, 2026);
  S.housing.mode = 'rent'; S.housing.monthlyRent = 0;
  deferUtilityBill(S, 700, 'electricity bill');
  settleHouseholdMonth(S);
  assert.equal(utilityArrearsLocal(S), 350, 'the monthly settlement collects the arrears share');
  const T = atAge(life('sgp', 2000), 20, 2020);
  T.housing.mode = 'parents'; T.housing.monthlyRent = 0;
  T.legal.military.status = 'active_duty'; T.legal.military.monthsRemaining = 12;
  settleHouseholdMonth(T);
  const lines = JSON.stringify(T.money.lastMonthSummary);
  assert.ok(/Army service pay/.test(lines), 'service pay lands as its own settlement line');
}

console.log('weak16-c military eras/gender/deferment/pay/veteran + utility bills/arrears/outage ok');
