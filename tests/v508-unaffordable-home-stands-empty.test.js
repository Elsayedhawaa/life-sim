import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
/* v508 - A HOME NO TENANT CAN PAY FOR STANDS EMPTY. The module is imported for real, in both the engine and the card. */
const eng = await import('../src/systems/propertyLandlord.js');
const ui = await import('../src/ui/propertyLandlord.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
assert.equal(typeof eng.rentAffordability, 'function', 'rentAffordability is exported by the engine');
assert.equal(typeof ui.renderLandlordSectionHtml, 'function', 'the card module loads with its import');
function life(value) {
  const S = createNewLifeState({ country: 'egy', seed: 508, birthYear: 1970 });
  ensureExtendedState(S); S.year = 1997; S.month = 3; S.player.age = 27; S.money.cash = 1e6;
  const p = { id: 'villa', name: 'Fixture villa', country: 'egy', nativeValue: value, valueLocal: value, nativeMonthlyRent: 1000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100 };
  S.housing.properties = [p];
  return { S, p };
}
{ const { S, p } = life(10027692);
  const a = eng.rentAffordability(S, p);
  assert.equal(a.affordable, false, 'a 10m villa in 1997 is priced above a third of the top board pay');
  const r = eng.findTenant(S, p);
  assert.equal(r.ok, false); assert.match(r.msg, /priced above the local market/);
  const html = ui.renderLandlordSectionHtml(S);
  /* test updated for the one-button ruling (v223), not a fault fixed: the button stays on every empty property, disabled where it could only refuse */
  assert.match(html, /data-action="landlord-find-tenant"[^>]*disabled[^>]*>Find a tenant now/, 'the search button is shown disabled, never live, when it could only refuse');
  /* v676w - the card names the 40% line now: the best pay on the board, what 40% of it is, and the rent the home would let for. */
  const plainHtml = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(plainHtml, /can take this rent on: the best pay on the board is/, 'the card line still says why');
  assert.match(plainHtml, /under the [\d,]+ EGP\/mo this \w+ would let for/, 'and names the rent it would take'); }
{ const { S, p } = life(60000);
  assert.equal(eng.rentAffordability(S, p).affordable, true, 'a modest flat is affordable');
  assert.equal(eng.findTenant(S, p).ok, true);
  assert.doesNotMatch(ui.renderLandlordSectionHtml(S), /data-action="landlord-find-tenant"[^>]*disabled/, 'an affordable home keeps a live button'); }
console.log('v508 ok');
