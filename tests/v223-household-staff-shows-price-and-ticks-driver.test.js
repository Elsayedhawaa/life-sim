import assert from 'node:assert/strict';
/* v223 C - THE HOUSEHOLD STAFF PANEL SHOWS WHAT EACH ROLE COSTS AND READS ONE LIST. Eight toggles carried no price, and the
   driver row never ticked: the catalogue keys it "chauffeur" while a hire is stored as "driver", so the header counted two
   active while one row still read "+ Driver". Each toggle now prints its monthly cost (the hired row what it is paid),
   the header prints the total of the active ones, and the row state is read from the same list as the count. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { toggleHouseholdStaff, householdStaffQuote } = await import('../src/systems/completeLifeSystems.js');
const v = await import('../src/ui/views.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1986, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 40; S.money.cash = 5000000;
const num = n => Math.round(n).toLocaleString('en-US');
const render = () => v.renderRealEstateTabHtml(S, { reSub: 'myhome' });
const btns = h => [...h.matchAll(/<button[^>]*data-action="toggle-staff" data-role="([a-z_]+)"[^>]*>([^<]*)<\/button>/g)].map(m => ({ role: m[1], text: m[2].trim() }));
const head = h => (h.match(/<h3>Household Staff \(([^)]*)\)/) || [])[1];

let b = btns(render());
assert.ok(b.length >= 4, 'the panel has toggles');
for (const x of b) assert.ok(/ · [\d,]+ EGP\/mo$/.test(x.text), `${x.role} toggle names its monthly cost, got "${x.text}"`);
assert.equal(head(render()), '0 Active', 'nothing hired: no total');

assert.ok(toggleHouseholdStaff(S, 'chauffeur').ok, 'hired the driver');
assert.ok(toggleHouseholdStaff(S, 'maid').ok, 'hired the maid');
const html = render();
b = btns(html);
assert.equal(S.housing.staff.length, 2, 'two on the books');
assert.equal(b.filter(x => x.text.startsWith('✓')).length, 2, 'two rows tick, the same two the header counts');
const driver = b.find(x => x.role === 'chauffeur');
assert.ok(driver.text.startsWith('✓'), 'the driver row ticks once the driver is hired');
const total = S.housing.staff.reduce((t, x) => t + x.monthlyCostLocal, 0);
assert.equal(head(html), `2 Active · ${num(total)} EGP/mo`, 'the header totals the active wages');
assert.ok(driver.text.includes(num(householdStaffQuote(S, 'driver').monthlyLocal)), 'the hired row prints the wage it pays');
console.log('v223 C: household staff prices and ticks - OK');
