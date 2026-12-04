// The Egyptian showroom of 2007 to 2025 is priced from price lists printed in those years, each row says which list year it uses,
// no list reaches across the 2003, 2016, 2022 or 2024 devaluations, and a model the 2026 lineup check dropped is still on the floor of the year it sold.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const cl = await import('../src/systems/completeLifeSystems.js');
const { EGY_YEAR_LISTS, egyYearListRow } = await import('../src/data/egyCarListByYear.js');
const { egyPriceForYear, egyPriceEgp, egyPriceLabel } = await import('../src/data/egyCarListPrices.js');
const { CARS_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
const show = (year) => { const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=year; const h=v.renderLifestyleTabHtml(s,{lifeSub:'cars'}); return { s, h, t: h.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&'), n: (h.match(/data-action="buy-showroom-car" data-id="[^"]+" data-loan="0"/g)||[]).length }; };

for (const y of [2007, 2009, 2012, 2014, 2016, 2018, 2020, 2022, 2023, 2025]) {
  const r = show(y);
  assert.ok(r.n >= 12, y + ': at least a dozen Egyptian models on the floor, got ' + r.n);
  assert.ok(!/converted price/.test(r.t) && !/availability unconfirmed/.test(r.t), y + ': every price is an Egyptian list price');
  assert.ok(/from the \d{4} list/.test(r.t), y + ': a row names its list year');
  assert.ok(/How this was priced/.test(r.t), y + ': the caveat is on the screen');
}

/* a list prices its own year and two either side, never across 2003, 2016 or 2022 */
const crosses = (a, b, before) => [2003, 2016, 2022, 2024].some((d) => (d === before ? Math.min(a, b) < d && d < Math.max(a, b) : Math.min(a, b) < d && d <= Math.max(a, b)));
for (const L of EGY_YEAR_LISTS) {
  assert.ok(L.from >= L.listYear - 2 && L.to <= L.listYear + 2, L.listYear + ': a list reaches two years either side at most');
  assert.ok(!crosses(L.from, L.listYear, L.beforeDevaluation) && !crosses(L.to, L.listYear, L.beforeDevaluation), L.listYear + ': a list does not cross a devaluation');
  assert.ok(/^.+https?:\/\//.test(L.source), L.listYear + ': the list names its source and where to read it');
  const seen = new Set();
  for (const [id, egp, trim] of L.rows) {
    assert.ok(Number.isInteger(egp) && egp >= 30000, L.listYear + ' car_' + id + ': a whole-pound figure, never a dollar price');
    assert.ok(trim && !seen.has(id), L.listYear + ' car_' + id + ': one row per car, with the trim it is priced as'); seen.add(id);
    assert.ok(CARS_MEGA_CATALOG.some((c) => c.id === 'car_' + id), 'car_' + id + ' exists');
  }
}
const beforeOf = (ly) => (EGY_YEAR_LISTS.find((L) => L.listYear === ly) || {}).beforeDevaluation;
for (const c of CARS_MEGA_CATALOG) for (let y = 2001; y <= 2025; y++) { const r = egyPriceForYear(c.id, y); if (r && r.listYear) assert.ok(!crosses(y, r.listYear, beforeOf(r.listYear)) && Math.abs(y - r.listYear) <= 2, c.id + ' ' + y + ' priced from a list across a devaluation or too far away'); }

/* the row says which list; the charge is that list's figure */
const s12 = show(2012).s;
assert.equal(egyYearListRow('car_0', 2012).egp, 154900);
assert.equal(egyYearListRow('car_0', 2013).egp, 162900, '2013 reads the list nearest to it, the 2014 one');
assert.ok(/from the 2014 list/.test(egyPriceLabel(egyPriceForYear('car_0', 2013))), 'the label names the list year, not the car year');
assert.equal(cl.showroomCarQuote(s12, 'car_0', 'base').fullPrice, 154900, 'the card and the charge are the 2012 list price');
assert.equal(egyPriceForYear('car_0', 2016).egp, 195000, '2016 reads the July 2016 list');
assert.equal(egyPriceForYear('car_0', 2017).egp, 321000, '2017 reads a list printed after the float, not the July 2016 one');

/* the 2026 lineup check does not remove a car from the year it sold */
assert.ok(show(2012).t.includes('Civic'), 'a 2012 Egyptian showroom has the Civic');
assert.ok(!show(2026).t.includes('Civic '), 'the 2026 showroom keeps the lineup check');

/* the 1998 guide now reaches 1996 to 2000, and no further */
assert.ok(show(1996).n >= 5 && show(2000).n >= 5, 'the 1998 guide prices 1996 and 2000');
assert.equal(show(1995).n, 0, '1995 has no list and shows none');
assert.equal(show(2002).n, 0, '2002 has no list and shows none');
console.log('egy-year-lists ok');

/* 6 March 2024 float (CBE special MPC release, https://www.cbe.org.eg/en/news-publications/news/2024/03/06/05/42/special-mpc-press-release-6-march-2024):
   the February 2024 list prices 2023 and 2024 only; 2025 reads lists printed after the float */
assert.equal(egyPriceForYear('car_136', 2025), null, 'a Megane priced only by the February 2024 list is not priced in 2025');
assert.ok(egyPriceForYear('car_136', 2024) && egyPriceForYear('car_136', 2024).listYear === 2024, 'and still priced in 2024');
assert.equal(egyPriceForYear('car_0', 2025).egp, 1400000, '2025 Corolla reads the March 2025 list');
console.log('2024 boundary ok');

/* period rows for 1999 to 2006: each has an Egyptian list price, a named spec source, and shows on the showroom of the years its list reaches */
import('../src/data/egyCarListByYear.js').then(async (m) => {
  const ids = ['car_1111', 'car_1112', 'car_1113', 'car_1114', 'car_1115', 'car_1116', 'car_1117', 'car_1118', 'car_1119', 'car_1120', 'car_1121', 'car_1122', 'car_1123', 'car_1124'];
  for (const id of ids) {
    assert.ok(/https?:\/\//.test(m.EGY_PERIOD_SPEC_SOURCES[id] || ''), id + ' names where its specs came from');
    assert.ok(CARS_MEGA_CATALOG.some((c) => c.id === id), id + ' is in the catalogue');
  }
  const { carSoldInCountry } = await import('../src/data/megaCarsAndShop.js');
  const { egyPriceEgp } = await import('../src/data/egyCarListPrices.js');
  const floor = (y) => CARS_MEGA_CATALOG.filter((c) => carSoldInCountry(c, 'egy') && c.yearFrom <= y && c.yearTo >= y && egyPriceEgp(egyPriceForYear(c.id, y)) != null).length;
  assert.ok(floor(2004) >= 12 && floor(2005) >= 12, '2004 and 2005 each show a dozen priced cars');
  assert.ok(floor(2003) >= 11 && floor(2006) >= 9 && floor(1999) >= 8, 'the thinner years keep what the lists support');
  assert.equal(floor(2002), 0, '2002 has no list and stays empty');
  assert.equal(egyPriceForYear('car_1111', 2005).egp, 89000, 'Corolla E120 2005 reads El Balad, which wins over the forum post where both name a car');
  assert.equal(egyPriceForYear('car_1111', 2006).egp, 98500, '2006 reads the newspaper list of Feb 2007 where it names the car');
  assert.equal(egyPriceForYear('car_1114', 1999).egp, 88000, 'Octavia 1999 reads the 1999 list');
  assert.equal(egyPriceForYear('car_1114', 2003).listYear, 2005, 'Octavia 2003 reads the 2005 list, not the 1999 one across the 2003 devaluation');
  assert.ok(!CARS_MEGA_CATALOG.find((c) => c.id === 'car_1111' && c.yearFrom < 2003), 'no period row reaches back before the first year a list prices it');
  /* the forum post prices only cars El Balad does not name, and says it is a forum post */
  const forum = m.EGY_YEAR_LISTS.find((L) => /FORUM POST/.test(L.source));
  const balad = m.EGY_YEAR_LISTS.find((L) => /elbalad/.test(L.source));
  assert.ok(forum && balad, 'both 2005 lists exist');
  for (const r of forum.rows) assert.ok(!balad.rows.some((b) => b[0] === r[0]), 'forum row car_' + r[0] + ' is one El Balad does not name');
  /* copied fields are recorded as copied, with the class named */
  assert.ok(m.EGY_PERIOD_COPIED_FIELDS && m.EGY_PERIOD_COPIED_FIELDS.econ && m.EGY_PERIOD_COPIED_FIELDS.compact && m.EGY_PERIOD_COPIED_FIELDS.sport, 'copied class values are recorded');
  /* lock-reason figures cannot split from their currency */
  const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
  const views = await import('../src/ui/views.js');
  const S = createNewLifeState({ country: 'egy', seed: 77 }); ensureExtendedState(S); S.player.age = 30; S.year = 2025;
  const h = views.renderCarShowroomSubtabHtml(S, {});
  const needs = h.match(/Need [0-9,]+\u00A0EGP more/g) || [];
  assert.ok(needs.length > 5, 'lock reasons print their figure with a non-breaking space before the currency');
  assert.ok(!/Need [0-9,]+ EGP more/.test(h), 'no lock reason has a breakable space before the currency');
  assert.ok(/retrospective/.test(balad.source) && /quarter/.test(balad.source) && /dailynewsegypt|Daily News Egypt/.test(balad.source), 'the El Balad source says it is a retrospective and that a 2007 newspaper prints figures up to a quarter away');
  assert.ok(m.EGY_UNSOURCED_PERIOD_SPECS.car_807 && m.EGY_UNSOURCED_PERIOD_SPECS.car_795 && m.EGY_UNSOURCED_PERIOD_SPECS.car_796, 'the three 165 hp rows are recorded as named unsourced items');
  for (const id of Object.keys(m.EGY_UNSOURCED_PERIOD_SPECS)) { const c = CARS_MEGA_CATALOG.find((r) => r.id === id); assert.equal(c.hp, 165, id + ' still carries the template value the record names'); }
  assert.equal(egyPriceForYear('car_1124', 2005).egp, 91500, 'City 2005 reads the forum post (El Balad does not name it)');
  assert.equal(egyPriceForYear('car_1124', 2006).egp, 97500, 'City 2006 reads the Feb 2007 newspaper');
  /* an Egyptian year with no list says so in the game's words, and shows no search box over nothing */
  for (const y of [1992, 2002]) {
    const G = createNewLifeState({ country: 'egy', seed: 77 }); ensureExtendedState(G); G.player.age = 30; G.year = y;
    const gh = views.renderCarShowroomSubtabHtml(G, {});
    assert.ok(gh.includes('The record has no Egyptian new-car price list for ' + y), y + ' says the record has no list');
    assert.ok(!gh.includes('Search car or brand'), y + ' shows no search box over an empty grid');
  }
  const P = createNewLifeState({ country: 'egy', seed: 77 }); ensureExtendedState(P); P.player.age = 30; P.year = 2005;
  assert.ok(views.renderCarShowroomSubtabHtml(P, {}).includes('Search car or brand'), '2005 keeps its search box');
  console.log('period rows ok');
});

/* the showroom card keeps a figure with its currency: the cash price and the down payment are each one unbreakable element (a 320 px card split "2.31M" from "EGP") */
{
  const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
  const views = await import('../src/ui/views.js');
  const S = createNewLifeState({ country: 'egy', seed: 77 }); ensureExtendedState(S); S.player.age = 30; S.year = 2025;
  const h = views.renderCarShowroomSubtabHtml(S, {});
  const lines = h.split('\n').filter((l) => /Auto Loan Down:/.test(l));
  assert.ok(lines.length > 5, 'showroom cards print a cash and a down-payment figure');
  for (const l of lines) {
    assert.ok(/<strong class="figs" style="white-space:nowrap">[^<]*<\/strong> · 25% Auto Loan Down: <span class="figs" style="white-space:nowrap">[^<]*<\/span>/.test(l), 'cash figure and down figure are each nowrap, currency inside: ' + l.slice(0, 160));
  }
  console.log('figure-with-currency ok');
}
