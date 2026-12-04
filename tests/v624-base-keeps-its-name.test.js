import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { siteBase } from '../src/systems/companyConstruction.js';
/* v624 - A SAVE'S OWN NAME IS NOT REWRITTEN BY THE LOADER. siteBase mapped a legacy label to a rung and then wrote the rung's
   words back over the label, so the player's "Regional depot" came back as "Very large unit" and the screen printed that.
   A legacy word still tells the loader which rung the base is; only a word that no longer means anything (v562 made "Home
   office" false) is brought up to the current words. */
function company(label) {
  const S = createNewLifeState({ country: 'egy', seed: 3 }); ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 30; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
  b.premises.label = label; b.enterprise.office = 0;
  return b;
}
const depot = company('Regional depot');
const d = siteBase(depot);
assert.equal(depot.premises.label, 'Regional depot', 'the saved name is not rewritten');
assert.equal(d.label, 'Regional depot', 'and the card prints the saved name');
assert.equal(d.level, 3, 'the legacy word still says which rung the base is');
assert.equal(d.crews, 4, 'and the crews that rung allows');
const yard = company('Contractor yard');
assert.equal(siteBase(yard).label, 'Contractor yard', 'a contractor yard keeps its name too');
assert.equal(siteBase(yard).level, 2, 'and its rung');
const home = company('Home office');
assert.equal(siteBase(home).label, 'Small unit', 'a home office is renamed: home is not a trading address');
assert.equal(siteBase(home).level, 0, 'and it stays at the bottom rung');
const blank = company('');
assert.equal(siteBase(blank).label, 'Small unit', 'an empty label is filled in');
console.log('ok v624 base keeps its name');
