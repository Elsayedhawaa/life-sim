// A renovation, a remodel, a wing and the December step change a home's value through the value owner, and say old and new once.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const { propertyValueLocal, setPropertyValueLocal } = await import('../src/systems/propertyValue.js');
const { formatMoney } = await import('../src/data/countries.js');

function fresh() {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1972 }); ensureExtendedState(S);
  S.year = 1999; S.month = 6; S.player.age = 27; S.money.cash = 900_000_000;
  const p = { id: 'h1', name: 'Garden House', country: 'gbr', shape: 'house', nativeValue: 400000, valueYear: 1995, valueInPlayerMoney: 0, conditionPct: 60, gardenM2: 200, footprintM2: 100, areaM2: 140, nativeMonthlyRent: 0 };
  S.housing.properties = [p]; setPropertyValueLocal(S, p);
  return { S, p };
}
const said = (S, re) => (S.journal || []).filter(e => re.test(e.text));

{ const { S, p } = fresh(); const was = p.valueInPlayerMoney; S.journal = [];
  const r = cls.renovateProperty(S, 'h1'); assert.ok(r.ok, r.msg);
  assert.equal(p.valueInPlayerMoney, propertyValueLocal(S, p), 'renovation leaves the owner and the stored value equal');
  assert.ok(Math.abs(p.valueInPlayerMoney / was - 1.055) < 0.0005);
  const l = said(S, /restoration/); assert.equal(l.length, 1);
  assert.ok(l[0].text.includes(formatMoney(was, 'egy')) && l[0].text.includes(formatMoney(p.valueInPlayerMoney, 'egy')), 'the line names old and new value'); }
{ const { S, p } = fresh(); const was = p.valueInPlayerMoney; S.journal = [];
  const r = cls.expandPropertyFootprint(S, 'h1'); assert.ok(r.ok, r.msg);
  const l = said(S, /wing/); assert.equal(l.length, 1);
  assert.ok(l[0].text.includes(formatMoney(was, 'egy')) && l[0].text.includes(formatMoney(p.valueInPlayerMoney, 'egy'))); }
{ const { S, p } = fresh(); const was = p.valueInPlayerMoney; S.journal = [];
  const r = cls.remodelPropertyRoomPurpose(S, 'h1', 'private_clinic'); assert.ok(r.ok, r.msg);
  const l = said(S, /Converted an interior wing/); assert.equal(l.length, 1);
  assert.ok(l[0].text.includes(formatMoney(was, 'egy')) && l[0].text.includes(formatMoney(p.valueInPlayerMoney, 'egy'))); }
{ /* a stored value that disagrees with the owner (a stale one) must not be what the change multiplies */
  const { S, p } = fresh(); p.valueInPlayerMoney = Math.round(p.valueInPlayerMoney * 0.5); const owner = propertyValueLocal(S, p);
  cls.renovateProperty(S, 'h1');
  assert.ok(Math.abs(p.valueInPlayerMoney / owner - 1.055) < 0.0005, `renovation lifts the owner's value, not the stale stored one: ${p.valueInPlayerMoney} vs ${owner}`); }
{ /* the December step adds no growth of its own */
  const { S, p } = fresh(); S.month = 12; const owner = propertyValueLocal(S, p); p.valueInPlayerMoney = owner;
  cls.tickMegaSystemsMonthly(S);
  assert.equal(p.valueInPlayerMoney, propertyValueLocal(S, p), 'December leaves the value at the owner figure');
  assert.equal(p.valueInPlayerMoney, owner, 'December adds no growth on top of the index'); }
console.log('property changes through owner: ok');
