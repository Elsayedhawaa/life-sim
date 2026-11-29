import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLifeReflection } from '../src/systems/lifeReflection.js';

function mkS(values = {}, people = {}, over = {}) {
  return {
    year: 2050, month: 6, turn: 100,
    player: { age: 52 },
    relations: { spouseIds: [], childIds: [], friendIds: [] },
    values: { integrity: 60, familyDevotion: 65, ambitionDrive: 60, ...values },
    career: {},
    people,
    ...over
  };
}
function fam(id, role, kinds) {
  return { id, alive: true, role, rel: { affection: 60, memories: kinds.map(kind => ({ kind })) } };
}

test('default values never accuse or praise (gating above/below defaults)', () => {
  const S = mkS({}, { fa: fam('fa', 'father', ['refused_help', 'neglected', 'refused_help']) });
  const ids = computeLifeReflection(S).threads.map(t => t.id);
  assert.ok(!ids.some(i => i.startsWith('values_')));
});

test('stated family devotion + record backs it', () => {
  const S = mkS({ familyDevotion: 72 }, { fa: fam('fa', 'father', ['visited', 'helped_money', 'gift']) });
  assert.ok(computeLifeReflection(S).threads.some(t => t.id === 'values_family_true'));
});

test('stated family devotion + record of turning family away', () => {
  const S = mkS({ familyDevotion: 74 }, { mo: fam('mo', 'mother', ['refused_help', 'neglected']) });
  const t = computeLifeReflection(S).threads.find(t => t.id === 'values_family_gap');
  assert.ok(t);
  assert.match(t.detail, /2 recorded times/);
  assert.ok(!/fail/i.test(t.title + t.detail));
});

test('family never professed + quiet record of showing up', () => {
  const S = mkS({ familyDevotion: 44 }, { fa: fam('fa', 'father', ['visited', 'visited', 'kept_promise']) });
  assert.ok(computeLifeReflection(S).threads.some(t => t.id === 'values_family_quiet'));
});

test('stated integrity + broken promises on the record', () => {
  const S = mkS({ integrity: 71 }, { fr: fam('fr', 'friend', ['broke_promise', 'broke_promise']) });
  assert.ok(computeLifeReflection(S).threads.some(t => t.id === 'values_integrity_gap'));
});

test('stated ambition + 8+ years in the same seat', () => {
  const S = mkS({ ambitionDrive: 72 }, {}, { career: { job: { monthsInRole: 100 } } });
  const t = computeLifeReflection(S).threads.find(t => t.id === 'values_work_gap');
  assert.ok(t);
  assert.match(t.detail, /8 years/);
});

test('same deeds on non-family people do not feed the family threads', () => {
  const S = mkS({ familyDevotion: 74 }, { fr: fam('fr', 'friend', ['refused_help', 'neglected', 'insulted']) });
  assert.ok(!computeLifeReflection(S).threads.some(t => t.id === 'values_family_gap'));
});
