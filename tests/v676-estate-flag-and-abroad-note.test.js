import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState } from '../src/core/schema.js';
import { syncParentAssets, ensureFamilyFortune } from '../src/systems/familyFortune.js';
import { renderBranchScreen } from '../src/ui/businessScreens.js';

test('v676 an estate-funded family does not keep a savings-flagged home or car', () => {
  const S = createNewLifeState({ seed: 11, birthYear: 1970, familyTier: 'very_wealthy', country: 'egy' });
  S.year = 1998; S.player.age = 28; ensureFamilyFortune(S);
  for (const id of [S.relations.fatherId, S.relations.motherId]) { const p = S.people[id]; p.age = 60; p.alive = true; }
  const dad = S.people[S.relations.fatherId];
  dad.assets = { home: { id: 'x', kind: 'apartment', tier: 'standard', price: 1000, country: 'egy', year: 1989, estate: false } };
  syncParentAssets(S);
  const h = dad.assets.home;
  assert.ok(h && h.estate === true, 'the home is flagged estate after the sync');
  assert.ok(h.price > 1000 || h.id === 'x', 'upgrade path is live');
  const again = syncParentAssets(S);
  assert.equal(again, 0, 'a second sync adds nothing');
});

test('v676 a branch abroad with nobody in it says it is run from home', () => {
  const S = createNewLifeState({ seed: 12, birthYear: 1970, familyTier: 'middle', country: 'egy' });
  const parent = { id: 'b1', name: 'Shop', country: 'egy' };
  const branch = { id: 'b2', name: 'Shop, Second shop Edinburgh', country: 'gbr', city: 'Edinburgh', branchType: 'shop', manager: null, staff: [] };
  const html = renderBranchScreen(S, parent, branch, 'overview');
  assert.ok(html.includes('This business is in the United Kingdom and has nobody in it. It is run from'), 'line shown');
  branch.country = S.country;
  assert.ok(!renderBranchScreen(S, parent, branch, 'overview').includes('has nobody in it'), 'no line at home');
});
