// v730 (play tester, on the pin): the Places card on a shop in a city with no district rows showed a select reading "No
// districts" and one control, Place it, which answered "pick the district it stands in from the list" with nothing to pick.
// Fifteen districts are on record and all of them are Egyptian, so every shop outside Egypt was a dead end on the only
// control that card has. Nothing is invented for those cities: the card says no districts are on record, and Place it puts
// the shop in the city itself. Where rows do exist, the control asks for a choice instead of pointing at a list it cannot see.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/businessPremises.js');
const B = await import('../src/ui/businessScreens.js');

const S = openSave();
const shop = (S.career.businesses || []).find(b => b.name === 'Testfield Tech');
assert.ok(shop && !shop.isBranch, 'the fixture holds a shop of his own, not a branch');
/* a city the census has never covered */
shop.city = 'Manchester'; shop.country = 'gbr'; shop.figuresCurrency = 'gbr';
assert.equal(P.districtsForCity('Manchester', 'gbr').length, 0, 'no districts are on record for Manchester');

let html = B.renderBusinessWorkspace(S, shop, 'places');
assert.ok(!/biz-district-/.test(html), 'the card does not offer an empty select');
assert.match(html.replace(/<[^>]+>/g, ' '), /No districts are on record for Manchester\./, 'and it says plainly that none are on record');
assert.match(html, /Place it/, 'the one control is still there to press');

const placed = P.setBusinessDistrict(S, shop, '');
assert.ok(placed.ok, 'pressing it places the shop rather than refusing: ' + JSON.stringify(placed));
assert.match(placed.msg, /stands in Manchester/, 'and says where it stands: ' + placed.msg);
html = B.renderBusinessWorkspace(S, shop, 'places');
assert.match(html.replace(/<[^>]+>/g, ' '), /so Testfield Tech trades from the city itself/, 'the card says what it did');
assert.ok(!/Place it/.test(html), 'and stops asking');

/* where rows exist, the control wants a choice, and never sends him to a list he cannot see */
const cairo = (S.career.businesses || []).find(b => b.name === 'Testfield Tech' && b.city === 'Cairo') || shop;
cairo.city = 'Cairo'; cairo.country = 'egy'; cairo.figuresCurrency = 'egy'; cairo.premises.districtCityOnly = false;
assert.ok(P.districtsForCity('Cairo', 'egy').length > 0, 'Cairo has districts on record');
const asked = P.setBusinessDistrict(S, cairo, '');
assert.equal(asked.ok, false, 'pressing Place it with nothing chosen does not place it');
assert.match(asked.msg, /Choose a district first/, 'it asks for the choice: ' + asked.msg);
assert.ok(!/from the list/.test(asked.msg), 'and does not point at a list that is already on the screen');
console.log('ok v730 district card');
