// P4 ruling 3 (May 1998 save). A tenancy may only START where the rent is at most 40% of the tenant's income (the player's number,
// and a game number, not a law). The card offers the people who asked, each with their pay and the rent as a share of it; an empty
// home says what it would let for and what pay that needs; and a tenancy that already exists is never ended by the gate - it runs to
// its lease end and the renewal card settles it there.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';
import {
  findTenant, openTenantSearch, signTenantCandidate, closeTenantSearch, tenantSearchFor, tenantCandidateList,
  tenantLadder, tenantPayNeededNative, rentAffordability, tickLandlordMonth, normalizeLandlordState,
  effectiveMonthlyRentNative, TENANT_MAX_RENT_SHARE, countryTopIncomeNative
} from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function life(country, value, year = 1998) {
  const S = createNewLifeState({ country, seed: 77, birthYear: 1970 });
  ensureExtendedState(S);
  S.year = year; S.month = 5; S.player.age = 28; S.money.cash = 1e6;
  const p = { id: 'p1', name: 'Test Flat', shape: 'flat', country, nativeValue: value, valueLocal: value, conditionPct: 100, rentedOut: true, tenantMode: 'long_term' };
  S.housing.properties = [p];
  return { S, p };
}
const prop = S => S.housing.properties[0];
const text = S => renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',');

/* (a) the gate is one number, read by the ladder, the affordability read and the pay a rent needs */
assert.equal(TENANT_MAX_RENT_SHARE, 0.4, 'the share is 40%');

/* (b) the candidates: three people, each carrying the rent inside 40% of their pay, with their income on the button line */
{
  const { S, p } = life('gbr', 150000);
  const r = openTenantSearch(S, p);
  assert.ok(r.ok, 'a rent a tenant can carry offers candidates: ' + r.msg);
  assert.equal(r.list.length, 3, 'three people asked');
  const rent = effectiveMonthlyRentNative(S, p);
  for (const c of r.list) {
    assert.ok(c.wageNative >= rent / 0.4, `${c.fullName} earns ${c.wageNative} against a rent of ${rent}`);
    assert.equal(c.rentSharePct, Math.round((rent / c.wageNative) * 100), 'the share printed is the share computed');
    assert.ok(c.rentSharePct <= 40, 'no candidate is over the line: ' + c.rentSharePct);
  }
  const wages = r.list.map(c => c.wageNative);
  assert.ok(new Set(wages).size > 1, 'the list is a choice, not three copies of one wage');
  const shown = text(S);
  for (const c of r.list) assert.ok(shown.includes(c.fullName) && shown.includes(`${c.rentSharePct}%`), 'the card shows ' + c.fullName + ' and their share');
  assert.match(shown, /people asked about Test Flat/, 'the card says how many asked');
  /* signing the one picked is the one who moves in */
  const picked = r.list[1];
  const signed = signTenantCandidate(S, p, 1, { postNow: true });
  assert.ok(signed.ok, signed.msg);
  assert.equal(normalizeLandlordState(S, p).tenant.name, picked.fullName, 'the person on the button is the person who moved in');
  assert.equal(tenantSearchFor(S, p), null, 'the list is cleared once one signs');
  const t = normalizeLandlordState(S, p).tenant;
  const pay = S.people[t.personId].career.monthlyIncomeNative;
  assert.ok(pay >= effectiveMonthlyRentNative(S, p) / 0.4, 'the signed tenancy sits inside the line');
}

/* (c) nobody can afford it: no candidates, no tenancy, and the card says what rent the home would take and what pay that needs */
{
  /* v676y - with the senior titles in the pool a 900,000 EGP flat in Egypt is lettable again, so the fixture for "nobody can take it
     on" is a dearer home. v676al - and 4m EGP went the same way when v676af put the top of each distribution in the pool: 4m lets for
     11,025 and needs 27,563 a month, which the top of the Egyptian distribution carries on 88,789. The fixture is now 20m EGP, which
     lets for 55,125 and needs 137,813 a month, against 40% of the highest income in Egypt (100,590, so 40,236), measured on this
     tree, and it has no candidate in any month of the year rather than only the one the test picks. */
  const { S, p } = life('egy', 20000000);
  assert.equal(tenantCandidateList(S, p).length, 0, 'no candidate at this rent');
  /* the premise holds in every month, not only the one the test picks, and it is measured against the top of the whole
     distribution rather than the board: a fixture that only just fails in May is a fixture that passes in March. */
  const topIncome = countryTopIncomeNative(S, 'egy');
  assert.ok(tenantPayNeededNative(S, p) > topIncome * TENANT_MAX_RENT_SHARE,
    `the pay this rent needs (${tenantPayNeededNative(S, p)}) is above 40% of the highest income in Egypt (${topIncome})`);
  for (let m = 1; m <= 12; m += 1) {
    S.month = m;
    assert.equal(tenantCandidateList(S, p).length, 0, `nobody is offered the home in month ${m} either`);
  }
  S.month = 5;
  const r = openTenantSearch(S, p);
  assert.equal(r.ok, false, 'the search refuses');
  /* the affordability read and the candidate pool now share one ladder, so a rent no candidate can carry is refused here, with the
     country named: the two can no longer disagree as they did (a home called affordable with nobody able to take it). */
  assert.match(r.msg, /No tenant in Egypt can pay [\d,]+ EGP a month for Test Flat/, 'and says why: ' + r.msg);
  const refused = findTenant(S, p);
  assert.equal(refused.ok, false, 'the engine refuses too, so the monthly auto-find cannot slip a tenancy in');
  assert.equal(normalizeLandlordState(S, p).tenant, null, 'the home stays empty');
  const shown = text(S);
  const rentLocal = Math.round(effectiveMonthlyRentNative(S, p));
  assert.ok(shown.includes(`${rentLocal.toLocaleString('en-US')} EGP/mo`), 'the card names the rent it would let for: ' + shown.slice(0, 500));
  /* v676an - the sentence quotes the ceiling the ladder reads, which is the top of the whole distribution and not the board top,
     and it calls it income because the top of the distribution is not a wage. The figure is read here from the same function. */
  const ceiling = rentAffordability(S, p).topIncomeLocal;
  assert.ok(shown.includes(`can take this rent on: the best income in the country is ${ceiling.toLocaleString('en-US')} EGP/mo`),
    'and says no tenant can take it on, at the ceiling the ladder reads: ' + ceiling);
  assert.ok(shown.includes(`40% of it is ${Math.round(ceiling * TENANT_MAX_RENT_SHARE).toLocaleString('en-US')} EGP/mo`),
    'and prints the share of that ceiling');
  assert.ok(tenantPayNeededNative(S, p) > 0, 'the pay a tenant would need is a real number');
}

/* (d) an existing tenancy over the line is grandfathered: the gate never ends it, and the month still rolls */
{
  const { S, p } = life('egy', 4000000, 2026);
  const L = normalizeLandlordState(S, p);
  L.tenant = { personId: 'p_old', name: 'Old Tenant', jobTitle: 'Nurse', employer: 'Hospital', monthlyIncomeLocal: 500, reliability: 70, relationship: 60, monthsHere: 6, lateMonths: 0, arrearsLocal: 0, arrearsNoted: false, jobLost: false, graceMonthsLeft: 0, eviction: null };
  S.people.p_old = { id: 'p_old', firstName: 'Old', lastName: 'Tenant', fullName: 'Old Tenant', alive: true, age: 40, residenceCountry: 'egy', career: { employer: 'Hospital', title: 'Nurse', monthlyIncomeNative: 500 } };
  L.lease = { termMonths: 12, monthsLeft: 8, count: 1, renewalOffered: false, rentNative: effectiveMonthlyRentNative(S, p), signedYear: 2026 };
  const rent = effectiveMonthlyRentNative(S, p);
  assert.ok(rent > 500 / TENANT_MAX_RENT_SHARE, 'the fixture is genuinely over the line');
  tickLandlordMonth(S, p);
  assert.ok(normalizeLandlordState(S, p).tenant, 'the sitting tenant is still there after a month');
  assert.match(text(S), /Affordability: the rent is [\d.]+ times their pay/, 'and the card says how far over the line it is');
}

console.log('v676w a tenancy starts only inside 40% of the tenant income: OK');
