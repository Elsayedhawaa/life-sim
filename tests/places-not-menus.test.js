// Places, not menus: every major place screen opens with where you are
// (district/city/country/year from the record), who the record puts
// there, and the fact that changes the visit; actions group by purpose;
// nothing is invented for a record that does not hold it.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const { placeContextHtml, placeWhereText } = await import('../src/ui/placeContext.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { renderBusinessWorkspace } = await import('../src/ui/businessScreens.js');

/* The helper itself: record only, unknown silent, names escaped. */
assert.equal(placeWhereText({ city: 'Cairo', country: 'egy', year: 2026 }, { district: 'Nasr City' }), 'Nasr City · Cairo · Egypt · 2026');
assert.equal(placeWhereText({ country: 'egy', year: 1998 }, {}), 'Egypt · 1998', 'no city on record, none invented');
assert.equal(placeWhereText({ country: 'xxx', year: 2026 }, {}), '2026', 'unknown country is never guessed');
assert.equal(placeContextHtml({}, {}), '', 'an empty record prints no strip at all');
assert.ok(!placeContextHtml({ country: 'egy', year: 2026 }, { kind: 'shop', cues: ['', null] }).includes('place-fact'), 'empty cues stay silent');
assert.ok(placeContextHtml({ country: 'egy', year: 2026 }, { kind: 'x', place: '<script>alert(1)</script>' }).includes('&lt;script&gt;'), 'a name from a save is escaped');

const S = createNewLifeState({ country: 'egy', seed: 42 });
ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 34; S.money.cash = 500000;
const where = placeWhereText(S, {});
assert.ok(where.includes('Egypt') && where.includes('2026'), 'the life has a where: ' + where);

const screens = [
  ['shop', v.renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
  ['medical', v.renderMedicalTabHtml(S)],
  ['courts', v.renderCourtsAndCrimeSubtabHtml(S)],
  ['travel', v.renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
  ['education', v.renderEducationTabHtml(S, {})],
  ['showroom', v.renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
  ['cards', v.renderFinanceTabHtml(S, { finSub: 'cards' })],
  ['banks-purpose', v.renderFinanceTabHtml(S, { finSub: 'banks' })],
];
for (const [kind, html] of screens) {
  assert.ok(!/\bNaN\b|undefined|\[object Object\]/.test(html), kind + ' renders clean');
  if (kind === 'banks-purpose') {
    assert.ok(html.includes('Your bank — move your account'), 'bank switch row says what it is for');
    continue;
  }
  assert.ok(html.includes(`data-place-context="${kind}"`), kind + ' opens as a place');
  assert.ok(html.includes(where.split(' · ').slice(-2).join(' · ')), kind + ' names country and year from the record');
}

/* Purpose groups inside the place, and the purposeless lines are gone. */
const shop = screens[0][1];
assert.ok(shop.includes('On the shelves'), 'shop shelves are a purpose group');
assert.ok(shop.includes('Cash in hand'), 'the strip carries the cash that decides a purchase');
assert.ok(!shop.includes('shop-balance'), 'the duplicate cash line is cut');
assert.ok(!shop.includes('Cash · paid now'), 'the purposeless payment span is cut');
const medical = screens[1][1];
assert.ok(medical.includes('See a doctor') && medical.includes('Tests and prescriptions'), 'medical actions group by purpose');
assert.ok(!medical.includes('Checkups · Screenings · Prescriptions'), 'the purposeless medical line is cut');
assert.ok(screens[2][1].includes('Your cases and claims'), 'courts group your own cases first');

/* Your own premises: district/city from the business record, who runs
   it from the roster/manager record, nobody invented. */
S.money.cash = 1e9;
const r = createBusiness(S, 'cafe', 'Corner Cafe', { runBy: 'manager', mode: 'full_time', manager: { name: 'Mona Fahmy', skill: 60 } });
assert.ok(r.ok, r.msg);
const bizHtml = renderBusinessWorkspace(S, r.biz, 'overview');
assert.ok(bizHtml.includes('data-place-context="business"'), 'the business opens as a place');
assert.ok(bizHtml.includes('Run by Mona Fahmy'), 'who runs it comes from the record');
assert.ok(bizHtml.includes('Egypt'), 'the premises country is named');

console.log('PASS places-not-menus: 7 place strips + bank purpose, purpose groups, duplicates cut, record-only where/who');
