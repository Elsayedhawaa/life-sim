// The board stops at the top of the salaried ladder, and the top of a country's distribution does not live on a salary. A second tier
// of households, few and not always looking, earns a multiple of the board's top rung on profit: two to ten times it, with the very
// top rare. A villa that no wage earner could carry is let to one of them, in the month one is looking; a flat still lets to a wage.
import assert from 'node:assert/strict';
import { openSave } from './fixtures/v676o-his-save.mjs';
import * as PL from '../src/systems/propertyLandlord.js';

const S = openSave();
const villa = S.housing.properties.find(p => p.id === 'prop_1751');
const terrace = S.housing.properties.find(p => p.id === 'prop_84');
const flat = S.housing.properties.find(p => p.id === 'prop_275');

/* 1. the anchor is the board's own top rung, and the board does not move for this */
S.year = 1998; S.month = 5;
const egyTop = PL.tenantTopPayNative(S, 'egy');
const gbrTop = PL.tenantTopPayNative(S, 'gbr');
assert.equal(PL.countryTopOnePercentNative(S, 'egy'), egyTop, 'the anchor is the board top in Egypt');
assert.equal(PL.countryTopOnePercentNative(S, 'gbr'), gbrTop, 'and the board top in the UK');
assert.equal(egyTop, 10059, 'Egypt 1998 board top is untouched: ' + egyTop);

/* 2. the tier itself: few, on profit, two to ten times the anchor, the very top rare */
for (const cid of ['egy', 'gbr']) {
  const anchor = PL.countryTopOnePercentNative(S, cid);
  const homes = PL.topTierHouseholds(S, cid);
  assert.equal(homes.length, 6, `six households in ${cid}, not a crowd`);
  for (const h of homes) {
    const mult = h.incomeNative / anchor;
    assert.ok(mult >= 2 - 1e-9 && mult <= 10 + 1e-9, `income is two to ten times the anchor: ${h.fullName} at ${mult.toFixed(2)}x`);
    assert.equal(h.household, true, 'flagged as a household');
    assert.match(String(h.incomeSource), /profit|share|fees/, 'the income comes from profit, not a wage: ' + h.incomeSource);
    assert.ok(h.lookMonths.length >= 1 && h.lookMonths.length <= 5, 'they are not always looking');
  }
  const top = homes.filter(h => h.incomeNative / anchor >= 8);
  assert.equal(top.length, 1, `exactly one household at the very top in ${cid}, the rest in the body of the band`);
}

/* 3. a flat still lets to wage earners: no household is offered where the board can carry the rent */
for (const p of [terrace, flat]) {
  S.month = 5;
  const list = PL.tenantCandidateList(S, p, 3);
  assert.ok(list.length >= 1, `${p.name} has candidates`);
  assert.ok(list.every(c => !c.household), `${p.name} is offered to wage earners: ${list.map(c => c.fullName).join(', ')}`);
  assert.equal(PL.rentAffordability(S, p).carriedBy, 'wage', `${p.name} is carried by the wage ladder`);
}

/* 4. the villa: no wage on the board reaches it, a household does, and only in the months one is looking */
const aff = PL.rentAffordability(S, villa);
assert.equal(aff.carriedBy, 'household', 'the villa needs the top of the distribution');
assert.ok(aff.needNative > aff.topPayNative, 'no wage on the board carries it');
assert.ok(aff.affordable, 'but it is lettable, which is the whole point');
let offered = 0, empty = 0;
for (let m = 1; m <= 12; m += 1) {
  S.month = m;
  const list = PL.tenantCandidateList(S, villa, 3);
  if (!list.length) { empty += 1; continue; }
  offered += 1;
  for (const c of list) {
    assert.equal(c.household, true, 'only a household is offered for the villa');
    assert.ok(c.incomeNative >= aff.needNative, 'and only one whose income carries the rent');
    assert.ok(c.rentSharePct <= 40, 'at or under 40% of that income: ' + c.rentSharePct);
  }
}
/* RE-MEASURED 5 Dec 2026 on the tree that carries the Egyptian era correction. The villa was 4,600,000 EGP when this test was
   written and the board top was the only comparison; the correction prices it at 3,698,049, so its market rent is 9,250 EGP a month
   and the income it needs is 23,125. The top tier in Egypt runs 26,885 to 88,789 across six households, and their look months cover
   nine of the twelve, so the villa is offered in nine months instead of the one to four the old value left it. Nothing about the
   villa or the tenancy rule moved to keep the old number: the villa is still carried only by a household, every one of them clears
   the 40% share, and it still waits three months of the year. */
assert.equal(offered, 9, `the villa is offered in nine months of the year: ${offered}`);
assert.equal(empty, 3, `and waits the other three: ${empty} empty months`);

/* 5. the same month draws the same household, whatever else the player's household looks like */
S.month = 5;
const first = PL.tenantCandidateList(S, villa, 3).map(c => c.fullName).join('|');
S.people = { ...(S.people || {}), fake1: { firstName: 'Habiba', alive: true }, fake2: { firstName: 'Rania', alive: true } };
const again = PL.tenantCandidateList(S, villa, 3).map(c => c.fullName).join('|');
assert.equal(first, again, 'the household does not change under the player between two renders');

/* 6. signing one records what kind of household it was, and the rent share is honest */
S.month = 5;
const cand = PL.tenantCandidateList(S, villa, 3)[0];
assert.ok(cand, 'a household is looking in May 1998');
/* the villa is let in his save: an empty home is what the search is for, so the sitting tenancy ends first */
const L0 = PL.normalizeLandlordState(S, villa);
if (L0.tenant) { L0.tenant = null; L0.lease = { ...(L0.lease || {}), rentNative: 0, monthsLeft: 0, renewalOffered: false }; L0.deposit = null; }
const signed = PL.signTenant(S, villa, cand, { postNow: true });
assert.ok(signed.ok, 'the household signs: ' + JSON.stringify(signed.msg));
const t = PL.normalizeLandlordState(S, villa).tenant;
assert.equal(t.incomeSource, 'profit', 'the tenancy records profit, not a wage');
assert.ok(t.householdKind, 'and what kind of household: ' + t.householdKind);
/* v676af: the tenancy keeps no copy of the pay since v676bc deleted it (the one source is the person's career income), so the
   guard reads the single source. It failed before only because the deleted field reads undefined, and undefined is not greater
   than a number. */
assert.ok(Number(S.people[t.personId]?.career?.monthlyIncomeNative) >= aff.needNative, 'on an income that carries the rent');

console.log('v676af the top of the distribution can take the villa: OK');
