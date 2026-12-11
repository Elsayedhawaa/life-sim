// Both halves of the health desk run on a real turn, not only when a
// caller asks them to: the lab result due this month is delivered and
// journalled, the course that expires this month lapses, and neither
// touches a result that is not due yet.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';

const S = createNewLifeState({ country: 'egy', seed: 11 });
ensureExtendedState(S);
S.player.age = 40; S.money.cash = 5e6;
const period = S.year * 12 + S.month;
S.medical = S.medical || {};
S.medical.conditions = S.medical.conditions || [];
S.medical.conditions.push({ id: 'cond_turn', label: 'Raised blood pressure', managed: true });
S.medical.pendingResults = [
  { label: 'Lipid panel', duePeriod: period, matchIds: ['cond_turn'] },
  { label: 'Thyroid panel', duePeriod: period + 3, matchIds: [] },
];
S.medical.prescriptions = [{
  id: 'rx_turn', medId: 'concor', label: 'Concor',
  conditionIds: ['cond_turn'], conditionLabels: ['Raised blood pressure'],
  issuedPeriod: period - 1, expiryPeriod: period, status: 'active'
}];

advanceSingleTurn(S);
const journal = (S.journal || []).map(x => (typeof x === 'string' ? x : x.text || '')).join('\n');

// the lab result due this month was delivered by the turn, and journalled
assert.ok(!(S.medical.pendingResults || []).some(r => r.label === 'Lipid panel'), 'the due result left pendingResults on the turn');
assert.ok(/Lipid panel result is back/.test(journal), 'the turn journalled the result: ' + journal.slice(0, 300));
// a result that is not due yet stays
assert.ok((S.medical.pendingResults || []).some(r => r.label === 'Thyroid panel'), 'a result that is not due yet stays pending');
// the screening was recorded against the condition it matched
assert.ok(Number(S.medical.conditions[0].lastScreenedPeriod) >= period, 'the matched condition records the screening month');

// the course that expires this month lapsed on the same turn, and the
// condition it was managing is no longer managed by it
assert.equal(S.medical.prescriptions[0].status, 'lapsed', 'the expiring course lapsed on the turn');
assert.ok(/has lapsed/.test(journal), 'the turn journalled the lapse');

console.log('PASS medical-desk-runs-on-the-turn');
