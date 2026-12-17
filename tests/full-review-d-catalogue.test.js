/* Slice D catalogue: category-first, paged.
   Before (origin/main 12ceb41f, adult 30, 2026, seed 777, cash 100,000):
     Shop Egypt     1,634,068 bytes, 6,335 buttons, 902 item rows
     Travel Egypt     167,051 bytes,   342 buttons
     Showroom USA     689,664 bytes, 1,302 buttons
     Showroom Egypt   262,708 bytes,   392 buttons
   After: initial renders are category/region/type cards only, under
   100 buttons; a chosen category/class/region/search pages 12 rows. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');

function life(country) {
  const S = createNewLifeState({ seed: 777, country, birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 30; S.money.cash = 100000;
  return S;
}
const buttons = html => (html.match(/<button/g) || []).length;

/* Shop initial: category cards, no item rows, under 100 buttons. */
{
  const html = views.renderLifestyleTabHtml(life('egy'), { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  assert.ok(buttons(html) < 100, `shop initial buttons ${buttons(html)} (before 6,335)`);
  assert.ok(Buffer.byteLength(html) < 100000, `shop initial bytes ${Buffer.byteLength(html)} (before 1,634,068)`);
  assert.equal((html.match(/data-shop-item=/g) || []).length, 0, 'no item rows before a category is chosen');
  assert.match(html, /Choose a category, or search, to see items\./);
  assert.equal((html.match(/Paying: cash now/g) || []).length, 1, 'payment boilerplate once');
}
/* Shop chosen category: one page of 12, pager, price once, variant row. */
{
  const p0 = views.renderLifestyleTabHtml(life('egy'), { lifeSub: 'shop', shopCat: 'furniture', shopQuery: '', shopPage: 0 });
  const ids0 = [...p0.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids0.length > 0 && ids0.length <= 12, `one page of items (${ids0.length})`);
  assert.equal(new Set(ids0).size, ids0.length, 'no duplicate item rows');
  assert.ok(!ids0.some(id => id.endsWith('_sig')), 'better-finish variants are not separate rows');
  assert.match(p0, /Showing 1–\d+ of \d+ items · page 1 of \d+/);
  assert.ok(!/>Buy ·/.test(p0), 'price is not repeated on the Buy button');
  const p1 = views.renderLifestyleTabHtml(life('egy'), { lifeSub: 'shop', shopCat: 'furniture', shopQuery: '', shopPage: 1 });
  const ids1 = [...p1.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids1.length && ids1[0] !== ids0[0], 'page 2 shows different items');
}
/* Travel initial: region cards only. Chosen region pages. */
{
  const html = views.renderLifestyleTabHtml(life('egy'), { lifeSub: 'travel', vacQuery: '' });
  assert.ok(buttons(html) < 100, `travel initial buttons ${buttons(html)} (before 342)`);
  assert.match(html, /Choose a region, or search, to see destinations\./);
  assert.ok(!html.includes('Travel cost:'), 'no leisure destination rows before a region is chosen');
  const eu = views.renderLifestyleTabHtml(life('egy'), { lifeSub: 'travel', vacQuery: '', vacRegion: 'europe', vacPage: 0 });
  assert.ok((eu.match(/Travel cost:/g) || []).length <= 12, 'one page of destinations');
  assert.match(eu, /Showing 1–\d+ of \d+ destinations · page 1 of \d+/);
}
/* Showroom initial: type cards only, Luxury class once. Chosen class pages. */
for (const country of ['usa', 'egy']) {
  const html = views.renderCarShowroomSubtabHtml(life(country), {});
  assert.ok(buttons(html) < 100, `showroom ${country} initial buttons ${buttons(html)} (before ${country === 'usa' ? '1,302' : '392'})`);
  assert.ok(!html.includes('data-action="buy-car"'), 'no car rows before a type is chosen');
  assert.equal((html.match(/Luxury cars/g) || []).length <= 2, true, 'Luxury class is not duplicated as two groups');
}
{
  const html = views.renderCarShowroomSubtabHtml(life('usa'), { carClass: 'suv', carPage: 0 });
  assert.match(html, /Showing 1–\d+ of \d+ cars · page 1 of \d+/);
  assert.ok(buttons(html) < 120, `showroom chosen page buttons ${buttons(html)}`);
}
console.log('ok full-review-d catalogue');
