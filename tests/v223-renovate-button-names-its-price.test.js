import assert from 'node:assert/strict';
/* v223 A - THE RENOVATION PRICE SHOWS BEFORE THE PRESS. The property card's button said only
   "Renovate (+5.5%)": the tester's press took 317,749 EGP for 136,965 of value and nothing on the
   screen had named the price. The button now prints the price, and the toast says what it cost and
   what it added. The price itself is unchanged and has one owner: renovationCost(prop), which the
   charge also reads, so the button and the wallet cannot disagree. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renovateProperty } = await import('../src/systems/completeLifeSystems.js');
const v = await import('../src/ui/views.js');

const prop = { id: 'villa', name: 'Custom-Built Villa', country: 'egy', shape: 'villa', valueInPlayerMoney: 2490273, conditionPct: 42, finishing: 'standard', monthsLeft: 0, incidents: [] };
const scene = () => {
  const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1986, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 40; S.money.cash = 1000000;
  S.housing.properties = [{ ...prop }]; S.housing.currentHomeId = 'villa';
  return S;
};
const renovationCost = p => Math.round(p.valueInPlayerMoney * ((100 - p.conditionPct) * 0.0022)); // the unchanged formula, written out here so the test fails on the button text and not on a missing export
const num = n => Math.round(n).toLocaleString('en-US');

{ // the tester's villa: the price is on the button, and it is the price the press takes
  const S = scene();
  const price = renovationCost(S.housing.properties[0]);
  assert.equal(price, Math.round(2490273 * (58 * 0.0022)), 'the price is the unchanged formula: value x 0.22% per missing point of condition');
  const html = v.renderRealEstateTabHtml(S, { reSub: 'myhome' });
  const btn = (html.match(/<button[^>]*data-action="renovate-prop"[^>]*>[^<]*<\/button>/) || [''])[0];
  assert.ok(btn, 'the property card shows the Renovate button at 42% condition');
  assert.ok(btn.includes(`${num(price)} EGP`), 'the button names the price before the press');
  assert.ok(btn.includes('+5.5%'), 'the button still names the gain');
}
{ // the press takes exactly the figure the button printed, and the toast names cost and added value
  const S = scene();
  const shown = renovationCost(S.housing.properties[0]);
  const before = S.money.cash;
  const valueBefore = S.housing.properties[0].valueInPlayerMoney;
  const r = renovateProperty(S, 'villa');
  assert.ok(r.ok, 'the press succeeded');
  assert.equal(before - S.money.cash, shown, 'the cash taken equals the price the button showed');
  const valueAfter = S.housing.properties[0].valueInPlayerMoney;
  assert.ok(valueAfter > valueBefore, 'the villa is worth more');
  assert.ok(r.msg.includes(`${num(shown)} EGP`), 'the toast names what it cost');
  assert.ok(r.msg.includes(`${num(valueAfter)} EGP`) && r.msg.includes(`${num(valueBefore)} EGP`), 'the toast names the value added and where it started');
  assert.ok(!/^Restored .*\(\+5\.5% equity\)!$/.test(r.msg), 'the old toast named neither the cost nor the money');
}
{ // short of cash: the refusal still names the price, and no cash moves
  const S = scene(); S.money.cash = 100;
  const before = S.money.cash;
  const r = renovateProperty(S, 'villa');
  assert.ok(!r.ok && r.msg.includes(num(renovationCost(prop)) + ' EGP'), 'the refusal names the price it needs');
  assert.equal(S.money.cash, before, 'no cash moved');
}
console.log('v223 A: the renovation price shows before the press - OK');
