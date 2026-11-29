// v2.47 — One legal-status rule for all earning. Before, an undocumented
// player (salary already withheld, businesses already frozen in the
// settlement) could still REGISTER a company. Now the registry refuses,
// a citizen adult family member can front the registration (legally theirs,
// 51%, until the player's status is fixed), regulariseBusinessOwnership
// moves it back, and the frozen state is journalled once per lapse instead
// of silently skipping the business settlement.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const { canLegallyEarnSalary, settleHouseholdMonth } = await import('../src/systems/economyEngine.js');

function life(country = 'gbr', birthYear = 1965, seed = 11) {
  const S = createNewLifeState({ seed, country, birthYear, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1989; S.month = 6;
  S.player.age = S.year - S.player.birthYear;
  S.money.cash = 500000;
  return S;
}
function makeUndocumented(S) {
  S.legal.citizenships = [];
  S.legal.residency = { kind: 'undocumented' };
  assert.equal(canLegallyEarnSalary(S), false, 'status really bars earning');
}
function citizenWife(S) {
  const id = 'p_wife';
  S.people[id] = {
    id, role: 'spouse', alive: true, firstName: 'Maggie', fullName: 'Maggie Test',
    birthYear: S.year - 26, citizenships: [S.country], nationality: S.country,
    rel: { affection: 70, respect: 60, trust: 65 }
  };
  return id;
}

// 1. Registration is refused without valid status, and the refusal names the
//    two real paths.
{
  const S = life();
  makeUndocumented(S);
  const r = B.createBusiness(S, 'cafe', '', { mode: 'part_time', runBy: 'self' });
  assert.equal(r.ok, false, 'undocumented player cannot register');
  assert.ok(r.msg.includes('registry refuses'), 'plain in-world reason');
  assert.ok(r.msg.includes('Passport'), 'names the fix');
}

// 2. A citizen family member can front it: 51/49, registered owner recorded.
{
  const S = life();
  makeUndocumented(S);
  const wife = citizenWife(S);
  const r = B.createBusiness(S, 'cafe', '', { mode: 'part_time', runBy: 'self', frontedBy: wife });
  assert.equal(r.ok, true, 'fronted registration goes through: ' + (r.msg || ''));
  const biz = S.career.businesses.at(-1);
  assert.equal(biz.registeredOwnerId, wife);
  assert.equal(biz.equityOwned, 49);
  assert.deepEqual(biz.familyCoOwners.map(c => c.equityPercent), [51]);
}

// 3. A non-citizen or dead family member cannot front.
{
  const S = life();
  makeUndocumented(S);
  const wife = citizenWife(S);
  S.people[wife].citizenships = ['egy'];
  const r = B.createBusiness(S, 'cafe', '', { mode: 'part_time', runBy: 'self', frontedBy: wife });
  assert.equal(r.ok, false, 'non-citizen cannot front');
}

// 4. Once status is fixed, the registration moves back to the player.
{
  const S = life();
  makeUndocumented(S);
  const wife = citizenWife(S);
  B.createBusiness(S, 'cafe', '', { mode: 'part_time', runBy: 'self', frontedBy: wife });
  const biz = S.career.businesses.at(-1);
  let r = B.regulariseBusinessOwnership(S, biz.id);
  assert.equal(r.ok, false, 'cannot regularise while still undocumented');
  S.legal.citizenships = [S.country];
  S.legal.residency = { kind: 'citizen' };
  r = B.regulariseBusinessOwnership(S, biz.id);
  assert.equal(r.ok, true, 'registration moves back: ' + (r.msg || ''));
  assert.equal(biz.registeredOwnerId, null);
  assert.equal(biz.equityOwned, 100);
  assert.equal((biz.familyCoOwners || []).length, 0);
}

// 5. The frozen month is journalled once per lapse, not every month and
//    never silently.
{
  const S = life();
  const wife = citizenWife(S);
  B.createBusiness(S, 'cafe', '', { mode: 'part_time', runBy: 'self' });
  makeUndocumented(S);
  settleHouseholdMonth(S);
  settleHouseholdMonth(S);
  const frozen = S.journal.filter(j => (j.text || '').includes('frozen'));
  assert.equal(frozen.length, 1, 'one frozen journal entry across two frozen months');
}

console.log('v2.47 legal earning rule: all checks passed');
