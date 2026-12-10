// Slice D: every action sits in the tab a player expects. Medical is its
// own tab, courts live under Passport, Lifestyle is buy/wear/keep/travel,
// duplicates have one owner, and no excluded tab returns.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const { actionRowHtml } = await import('../src/ui/actionRow.js');

const mk = (country = 'egy', age = 30) => {
  const s = createNewLifeState({ country, seed: 77, birthYear: 2026 - age });
  ensureExtendedState(s); s.player.age = age; s.year = 2026; s.money.cash = 10000000;
  return s;
};
const pills = h => [...h.matchAll(/subtab-pill[^>]*data-sub="([^"]+)"[^>]*>\s*([^<]*)/g)].map(m => [m[1], m[2].trim()]);

// Top nav: 9 tabs, Medical present, excluded tabs absent, short labels.
{
  const nav = v.renderNavTabsHtml(mk(), 'life');
  const tabs = [...nav.matchAll(/data-action="switch-tab" data-tab="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(tabs, ['life', 'education', 'people', 'work', 'realestate', 'finance', 'medical', 'lifestyle', 'world']);
  for (const banned of ['Messages', 'Life in Motion', 'Life Management', 'Era &amp; Prices', 'inbox'])
    assert.ok(!nav.includes(banned), `excluded tab ${banned}`);
  const labels = [...nav.matchAll(/nav-tile-art[^>]*>\s*<span>([^<]+)<\/span>/g)].map(m => m[1]);
  assert.ok(labels.every(l => l.length <= 12), `phone-width nav labels: ${labels}`);
  // child: no Career/Finance, Medical still reachable
  const kid = [...v.renderNavTabsHtml(mk('egy', 8), 'life').matchAll(/data-tab="([^"]+)"/g)].map(m => m[1]);
  assert.ok(kid.includes('medical') && !kid.includes('work') && !kid.includes('finance'));
}

// Lifestyle pills carry no medical/legal; order is cars, trips, shop, looks, pets.
{
  const h = v.renderLifestyleTabHtml(mk(), {});
  assert.deepEqual(pills(h).map(p => p[0]), ['cars', 'travel', 'shop', 'appearance', 'pets']);
  assert.ok(!/data-sub="(medical|legal)"/.test(h));
  // legacy deep links still render their content
  assert.ok(v.renderLifestyleTabHtml(mk(), { lifeSub: 'medical' }).includes('Doctors and hospitals'));
  assert.ok(v.renderLifestyleTabHtml(mk(), { lifeSub: 'legal' }).includes('Courts and the law'));
}

// Medical tab: content, no Lifestyle pill strip, no duplicate gym/run habits.
{
  const h = v.renderMedicalTabHtml(mk());
  assert.ok(h.includes('Doctors and hospitals') && h.includes('data-action="visit-hospital"'));
  assert.ok(!h.includes('subtab-pill') && !h.includes('Hit the Gym') && !h.includes('Go for a Run'));
}

// Courts under Passport, plain subtab labels everywhere checked here.
{
  const s = mk();
  assert.deepEqual(pills(v.renderWorldTabHtml(s, {})).map(p => p[0]), ['passports', 'gulf', 'global', 'legal']);
  const courts = v.renderWorldTabHtml(s, { worldSub: 'legal' });
  assert.ok(courts.includes('Courts and the law') && courts.includes('data-action="commit-crime"'));
  assert.deepEqual(pills(v.renderFinanceTabHtml(s, {})).map(p => p[1].replace(/&amp;/g, '&')),
    ['Cashflow & Zakat', 'Banks & loans', 'Cards & instalments (0)', 'Gold & investments']);
}

// Deep links name their subtab; main.js honours data-sub.
{
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes("renderMedicalTabHtml") && main.includes("activeTab === 'medical'"));
  assert.ok(main.includes('btn.dataset.sub') && main.includes("world: 'worldSub'"));
  const kids = v.renderPeopleTabHtml(mk(), { peopleSub: 'children' });
  assert.ok(kids.includes('data-action="switch-tab" data-tab="medical"'), 'IVF pointer is a button to Medical');
  assert.ok(!kids.includes('Lifestyle →'));
}

// Timeline duplicates have one owner: zakat once, Legacy Score once.
{
  const s = mk(); s.player.religion = 'muslim';
  const h = v.renderLifeTabHtml(s, {});
  assert.ok((h.match(/data-action="pay-zakat"/g) || []).length <= 1, 'zakat paid from one button');
  assert.ok((h.match(/Legacy Score:/g) || []).length <= 1, 'Legacy Score printed once');
  assert.ok(!h.includes('Your Progress') && !h.includes('What Is At Stake'));
}

// People: actionable person cards before the money ledger and portrait wall.
{
  const h = v.renderPeopleTabHtml(mk(), {});
  const card = h.indexOf('npc-grid'), ledger = h.indexOf('family-ledger'), wall = h.indexOf('pw-wall');
  assert.ok(card > -1 && (ledger === -1 || card < ledger) && (wall === -1 || card < wall));
}

// Shared action row: one pattern, escaped title, caller's action contract.
{
  const row = actionRowHtml({ title: '<b>x</b>', detailHtml: '<span>cost</span>', action: 'commit-crime', id: 'a1', label: 'Go', disabled: true });
  assert.ok(row.includes('&lt;b&gt;') && row.includes('data-action="commit-crime" data-id="a1" disabled'));
  const courts = v.renderWorldTabHtml(mk(), { worldSub: 'legal' });
  assert.ok(/class="item-row" style="flex-wrap:wrap"><div class="item-row-main" style="min-width:180px;flex:1"><strong>[^<]+<\/strong><span>You would be caught/.test(courts), 'crime rows use the shared pattern');
}

// Every tab renders clean across countries and ages (incl. new Medical + courts).
let n = 0;
for (const country of COUNTRY_IDS) for (const age of [8, 30, 65]) {
  const s = mk(country, age);
  const pages = [v.renderLifeTabHtml(s, {}), v.renderEducationTabHtml(s, {}), v.renderPeopleTabHtml(s, {}),
    v.renderWorkTabHtml(s, {}), v.renderRealEstateTabHtml(s, {}), v.renderFinanceTabHtml(s, {}),
    v.renderMedicalTabHtml(s), v.renderLifestyleTabHtml(s, {}), v.renderWorldTabHtml(s, {}),
    v.renderWorldTabHtml(s, { worldSub: 'legal' })];
  for (const h of pages) { assert.ok(h.length > 40 && !/\bNaN\b|undefined|\[object Object\]/.test(h), `${country}/${age}`); n++; }
}
console.log(`remodel-logic-d placement ok (${n} tab renders)`);
