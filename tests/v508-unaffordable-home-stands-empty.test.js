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
/* v676af - A DEAR HOME IS NO LONGER UNLETTABLE BY DEFINITION. The top of each country's income distribution is households on profit,
   and a villa only they could carry waits for one of them instead of being called impossible. The 10m villa in 1997 is that case:
   no wage on the board reaches it, it is carried by the top of the distribution, and it is offered only in a month one is looking. */
{ const { S, p } = life(10027692);
  const a = eng.rentAffordability(S, p);
  assert.equal(a.carriedBy, 'household', 'a 10m villa in 1997 is carried by the top of the distribution, not by a wage');
  assert.equal(a.affordable, true, 'so it is lettable, which is the point of the tier');
  assert.ok(a.needNative > a.topPayNative, 'and no wage on the board reaches it');
  const r = eng.findTenant(S, p);
  assert.equal(r.ok, false, 'in a month nobody in that tier is looking, it waits');
  assert.match(r.msg, /waits for the household that can carry it/);
  const plainHtml = ui.renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(plainHtml, /it takes the top of the distribution, so a home like this waits for one/, 'the card says what kind of household it takes');
  assert.match(plainHtml, /it takes a household earning [\d,]+ EGP\/mo/, 'and the income it would take');
}
/* and a home above even the top of the distribution still stands empty, with the button disabled and the reason beside it */
{ const { S, p } = life(60000000);
  const a = eng.rentAffordability(S, p);
  assert.equal(a.carriedBy, 'none', 'nothing in the country carries 60m of villa');
  assert.equal(a.affordable, false);
  const r = eng.findTenant(S, p);
  assert.equal(r.ok, false); assert.match(r.msg, /priced above the local market/);
  const html = ui.renderLandlordSectionHtml(S);
  /* test updated for the one-button ruling (v223), not a fault fixed: the button stays on every empty property, disabled where it could only refuse */
  assert.match(html, /data-action="landlord-find-tenant"[^>]*disabled[^>]*>Find a tenant now/, 'the search button is shown disabled, never live, when it could only refuse');
  const plainHtml = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  /* v676an - the ceiling the card quotes is the top of the whole distribution, read from the same ladder, not the board top */
  const ceiling = a.topIncomeLocal;
  assert.ok(plainHtml.includes(`can take this rent on: the best income in the country is ${ceiling.toLocaleString('en-US')} EGP/mo`),
    'the card line still says why, at the ceiling the ladder reads: ' + ceiling);
  assert.match(plainHtml, /under the [\d,]+ EGP\/mo this \w+ would let for/, 'and names the rent it would take'); }
{ const { S, p } = life(60000);
  assert.equal(eng.rentAffordability(S, p).affordable, true, 'a modest flat is affordable');
  assert.equal(eng.findTenant(S, p).ok, true);
  assert.doesNotMatch(ui.renderLandlordSectionHtml(S), /data-action="landlord-find-tenant"[^>]*disabled/, 'an affordable home keeps a live button'); }
console.log('v508 ok');
