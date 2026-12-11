// Places, not menus, third slice: Work Businesses (ventures) and
// Part-time work (gigs), Real Estate Where to live (compounds) and
// Land & building open with a record-only door strip, group by
// purpose, and stop repeating lines the strip now owns. Buying back
// home must not pair the residence city with the home country.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const { placeWhereText } = await import('../src/ui/placeContext.js');

/* Explicit null city: no residence city in another country's strip. */
assert.equal(placeWhereText({ city: 'Dubai', country: 'uae', year: 2026 }, { country: 'egy', city: null }), 'Egypt · 2026');
assert.equal(placeWhereText({ city: 'Cairo', country: 'egy', year: 2026 }, {}), 'Cairo · Egypt · 2026', 'residence city still prints at home');

const S = createNewLifeState({ country: 'egy', seed: 42 });
ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 34; S.money.cash = 500000;
const clean = (label, html) => assert.ok(!/\bNaN\b|undefined|\[object Object\]/.test(html), label + ' renders clean');

/* Ventures: each desk door is a place; purpose says what you came for. */
for (const [desk, purpose] of [['owned', 'Run what you own'], ['start', 'Open something new'], ['buy', 'Buy a going concern']]) {
  const html = v.renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: desk });
  clean('ventures-' + desk, html);
  assert.ok(html.includes('data-place-context="ventures"'), desk + ' opens as a place');
  assert.ok(html.includes('Egypt') && html.includes('2026'), desk + ' strip names country/year from the record');
  assert.ok(html.includes('place-purpose') && html.includes(purpose), desk + ' purpose group: ' + purpose);
  assert.ok(html.includes('Cash in hand'), desk + ' strip carries the cash a start/purchase spends');
  assert.ok(!html.includes('data-place-context="business"'), desk + ' door does not borrow a business strip');
}

/* Inside one business, its workspace strip owns where/who: the desk
   door strip must not repeat above it. */
{
  const { createBusiness } = await import('../src/systems/businessEngine.js');
  S.money.cash = 1e9;
  const r = createBusiness(S, 'cafe', 'Corner Cafe', { runBy: 'manager', mode: 'full_time', manager: { name: 'Mona Fahmy', skill: 60 } });
  assert.ok(r.ok, r.msg);
  const inside = v.renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'owned', bizView: 'detail', bizCompany: r.biz.id });
  clean('ventures-inside', inside);
  assert.ok(inside.includes('data-place-context="business"'), 'business workspace strip present inside');
  assert.ok(!inside.includes('data-place-context="ventures"'), 'desk door strip silent inside a business');
  S.money.cash = 500000;
}

/* Gigs: strip owns month/visa status; headings are purposes, no counts. */
const gigs = v.renderWorkTabHtml(S, { workSub: 'gigs' });
clean('gigs', gigs);
assert.ok(gigs.includes('data-place-context="gigs"'), 'gigs open as a place');
assert.ok(gigs.includes('No gig worked yet this month'), 'strip says the month is unspent');
assert.ok(gigs.includes('Part-time work — on the books') && gigs.includes('Cash-in-hand work — off the books'), 'gig lists group by purpose');
assert.ok(!/Part-time work \(\d+ in 2026\)|Cash-in-hand work \(\d+ in 2026\)/.test(gigs), 'catalogue counts cut from gig headings');
assert.ok(!gigs.includes('Off-the-books cash work'), 'duplicate off-the-books line cut');
assert.equal((gigs.match(/No gig worked yet this month/g) || []).length, 1, 'month status printed once, by the strip');

/* Compounds: market door, purpose groups, country/count duplicates cut,
   pinned cash line kept exactly once. */
const comp = v.renderRealEstateTabHtml(S, { reSub: 'compounds' });
clean('compounds', comp);
assert.ok(comp.includes('data-place-context="compounds"'), 'compounds open as a place');
assert.ok(comp.includes('Developments and districts — cheapest deposit first'), 'listings purpose names the sort');
assert.ok(!comp.includes('Where to live (Egypt)'), 'heading no longer repeats the strip country');
assert.ok(!/>\d+ places<\/span>/.test(comp), 'catalogue place count cut');
assert.ok(!comp.includes('Choose a home style'), 'purposeless style line cut');
assert.ok(comp.includes('You hold'), 'pinned cash/deposits line kept');

/* Land: market door, purpose, country duplicate cut, buttons match compounds. */
const land = v.renderRealEstateTabHtml(S, { reSub: 'lands' });
clean('land', land);
assert.ok(land.includes('data-place-context="land"'), 'land opens as a place');
assert.ok(land.includes('Freehold land plots — cheapest deed first'), 'plots purpose names the sort');
assert.ok(land.includes('No land in your name yet'), 'strip reads the deed record');
assert.ok(!land.includes('Freehold land plots in Egypt'), 'heading no longer repeats the strip country');
assert.ok(land.includes('You hold'), 'pinned cash/prices line kept');

/* Expat buying back home: strip is the home market, residence city
   is not transplanted into it, and the market buttons name countries
   the same way on both estate subtabs. */
const X = createNewLifeState({ country: 'uae', seed: 7 });
ensureExtendedState(X);
X.year = 2026; X.month = 6; X.player.age = 34; X.money.cash = 500000;
X.homeCountry = 'egy';
for (const [label, html] of [
  ['compounds-home', v.renderRealEstateTabHtml(X, { reSub: 'compounds', propMarket: 'home' })],
  ['land-home', v.renderRealEstateTabHtml(X, { reSub: 'lands', propMarket: 'home' })],
]) {
  clean(label, html);
  assert.ok(html.includes('Egypt · 2026'), label + ' strip is the home market');
  assert.ok(html.includes('Buying back home while you live in'), label + ' strip says why the market differs');
  assert.ok(html.includes('Expat Home (Egypt)'), label + ' market button names the home country');
  const strip = html.match(/data-place-context="(?:compounds|land)"[^>]*>(.*?)<\/div>/)?.[1] || '';
  assert.ok(!/Dubai|Abu Dhabi|Sharjah/.test(strip), label + ' residence city not paired with Egypt: ' + strip);
}

console.log('PASS places-ventures-gigs-estate: ventures/gigs/compounds/land door strips from the record, purpose groups, duplicates cut, expat market honest');
