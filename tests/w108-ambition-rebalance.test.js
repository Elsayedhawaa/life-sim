import test from 'node:test';
import assert from 'node:assert/strict';
import { ambitionProgress, hasHonoredParents } from '../src/core/schema.js';

function mkS(over = {}) {
  return {
    year: 2030, month: 6, country: 'egy', homeCountry: 'egy',
    ambition: 'family_dynasty',
    relations: { spouseIds: [], childIds: [], widowedSpouseIds: [], fatherId: 'fa', motherId: 'mo' },
    housing: { properties: [] },
    people: {
      fa: { id: 'fa', alive: true, rel: { memories: [] } },
      mo: { id: 'mo', alive: true, rel: { memories: [] } }
    },
    career: {}, money: { cash: 0, savings: 0, certificates: [], loans: [], personalReceivables: [] }, legal: {}, goals: [], cars: [], investments: [],
    ...over
  };
}

test('family_dynasty measures its own label: four quarters', () => {
  const S = mkS();
  let r = ambitionProgress(S);
  assert.equal(r.pct, 0);
  assert.equal(r.complete, false);
  assert.match(r.reason, /not a measure of a life/);
  S.relations.spouseIds = ['sp'];
  assert.equal(ambitionProgress(S).pct, 25);
  S.relations.childIds = ['k'];
  assert.equal(ambitionProgress(S).pct, 50);
  S.people.fa.rel.memories = [{ kind: 'visited' }];
  assert.equal(ambitionProgress(S).pct, 75);
  S.housing.properties = [{ id: 'h1' }];
  r = ambitionProgress(S);
  assert.equal(r.pct, 100);
  assert.equal(r.complete, true);
});

test('widowed counts as a real marriage; old kids+homes rule no longer completes it', () => {
  const S = mkS({ relations: { spouseIds: [], childIds: ['k'], widowedSpouseIds: ['sp'], fatherId: 'fa', motherId: 'mo' }, housing: { properties: [{ id: 'h' }] } });
  const r = ambitionProgress(S);
  assert.equal(r.pct, 75); // marriage + children + home; parents not honored
  assert.equal(r.complete, false);
});

test('hasHonoredParents reads recorded deeds on father or mother, alive or dead', () => {
  const S = mkS();
  assert.equal(hasHonoredParents(S), false);
  S.people.mo.alive = false;
  S.people.mo.rel.memories = [{ kind: 'supported_crisis' }];
  assert.equal(hasHonoredParents(S), true);
});

test('career_wealth is half net worth, half rank — never wealth-only', () => {
  const S = mkS({ ambition: 'career_wealth' });
  const r0 = ambitionProgress(S, null);
  assert.equal(r0.pct, 0);
  assert.match(r0.reason, /no current job/);
  const r = ambitionProgress(S, 50);
  assert.equal(r.pct, 25); // 0% wealth + 50% rank, halved
  assert.match(r.reason, /career rank 50%/);
  assert.match(r.reason, /not a measure of a life/);
  assert.equal(r.complete, false); // cannot complete on wealth alone
});
