// v372: the People tab's readiness list and proposeEngagement's wali refusals
// read the same standings. This test drives BOTH from the same state, so a
// rule change on one side fails here instead of drifting silently.
import assert from 'node:assert';
import {
  marriageReadinessChecks, marriageSteadyStanding, marriageMilitaryStanding,
  marriageIntegrityStanding, proposeEngagement
} from '../src/systems/marriageFamilyEngine.js';
import { getMarriageProfile } from '../src/data/visasAndMarriage.js';

const prof = getMarriageProfile('egy', 2030);

function baseState() {
  return {
    country: 'egy', year: 2030,
    player: { gender: 'm', age: 18, religion: 'muslim', firstName: 'Youssef' },
    career: { employed: true, job: { title: 'Bank Teller' }, business: null },
    housing: { properties: [], mode: 'parents' },
    money: { cash: 1000 },
    legal: { military: { applicable: true, status: 'deferred_minor', monthsRemaining: 0 }, citizenships: ['egy'] },
    values: { integrity: 60 },
    reputation: 55,
    credentials: { hajjCompleted: false },
    relations: { partnerId: 'p_x' },
    people: {
      p_x: { id: 'p_x', alive: true, firstName: 'Mariam', citizenships: ['egy'], age: 18, waliId: 'w_x', career: { title: 'Teacher' }, nationality: 'egy' },
      w_x: { id: 'w_x', alive: true, firstName: 'Hassan', traits: { traditionalism: 80 } }
    },
    marriage: { engagement: null, couples: [], contracts: [] },
    journal: []
  };
}

// 1. The list's three rows come from the standings, in order.
let S = baseState();
let c = marriageReadinessChecks(S, prof);
assert.deepStrictEqual(c.map(x => x.id), ['steady', 'military', 'integrity']);
assert.strictEqual(c.find(x => x.id === 'military').ok, false);

// 2. proposeEngagement refuses on the same fact the list flags.
let refusal = proposeEngagement(S, 'modest', true);
assert.strictEqual(refusal.ok, false);
assert.match(refusal.msg, /military service certificate/i);
assert.strictEqual(marriageMilitaryStanding(S).ok, false);

// 3. Clear the certificate: the list ticks, and that refusal is gone.
S.legal.military.status = 'completed';
assert.strictEqual(marriageReadinessChecks(S, prof).find(x => x.id === 'military').ok, true);
refusal = proposeEngagement(S, 'modest', true);
assert.doesNotMatch(String(refusal.msg || ''), /military service certificate/i);

// 4. Low integrity: the list flags it, and a traditional father refuses.
S = baseState();
S.values.integrity = 20;
assert.strictEqual(marriageReadinessChecks(S, prof).find(x => x.id === 'integrity').ok, false);
refusal = proposeEngagement(S, 'modest', true);
assert.strictEqual(refusal.ok, false);
assert.match(refusal.msg, /reputation/i);

// 5. No job, no business, no deed, thin cash: the list says the bar is cash,
//    and the same father refuses Al-Fatiha.
S = baseState();
S.career = { employed: false, job: null, business: null };
S.money.cash = 0;
const steady = marriageSteadyStanding(S);
assert.strictEqual(steady.ok, false);
assert.strictEqual(steady.from, 'cash');
const steadyRow = marriageReadinessChecks(S, prof).find(x => x.id === 'steady');
assert.strictEqual(steadyRow.ok, false);
assert.match(steadyRow.detail, /the bar is/);
refusal = proposeEngagement(S, 'modest', true);
assert.strictEqual(refusal.ok, false);
assert.match(refusal.msg, /Al-Fatiha/);

// 6. Where the engine does not vet a wali, the list stays empty.
assert.deepStrictEqual(marriageReadinessChecks({ ...baseState(), country: 'usa' }, prof), []);
assert.deepStrictEqual(marriageReadinessChecks({ ...baseState(), player: { gender: 'f', age: 18 } }, prof), []);

// 7. Integrity bar is one number, exported and used by both sides.
assert.strictEqual(marriageIntegrityStanding({ values: { integrity: 27 } }).ok, false);
assert.strictEqual(marriageIntegrityStanding({ values: { integrity: 28 } }).ok, true);

console.log('w372 ok');
