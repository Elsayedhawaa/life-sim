/* Catalogue grouping: shop and travel fold hundreds of rows into
   expandable sections (category / region, cheapest first, first section
   open) without dropping a row or changing a price. The header count and
   the rows on the page stay one list; only what is shown unfolded shrinks. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLifestyleTabHtml } = await import('../src/ui/views.js');
const { SHOP_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
const { shopItemPriceLocal } = await import('../src/systems/completeLifeSystems.js');
const { formatMoney } = await import('../src/data/countries.js');

function life(country, year) {
  const S = createNewLifeState({ seed: 777, country, birthYear: year - 30, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = 30; S.money.cash = 100000;
  S.player.religion = 'christian';
  return S;
}
const groups = (html, kind) => [...html.matchAll(new RegExp(`data-catalogue-group="${kind}"( open)?><summary>([^<]+)`, 'g'))]
  .map(m => ({ open: !!m[1], summary: m[2], count: Number((m[2].match(/· (\d+) (?:items?|destinations?)/) || [])[1]) }));

/* Shop, Egypt 2026: every counted item is still on the page, folded. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  const pill = Number((html.match(/hud-pill">(\d+) items/) || [])[1]);
  const ids = [...html.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  assert.ok(pill > 500, `the unfiltered shop is hundreds of rows (${pill})`);
  assert.equal(ids.length, pill, 'every counted item is still reachable on the page');
  assert.equal(new Set(ids).size, ids.length, 'no item is printed twice');
  const g = groups(html, 'shop');
  assert.ok(g.length > 10, `folded into sections (${g.length})`);
  assert.equal(g.filter(x => x.open).length, 1, 'only the first section is open');
  assert.ok(g[0].open && g[0].count <= 24, `first section shows at most 24 rows (${g[0].count})`);
  assert.ok(g.every(x => x.count <= 24), 'no section holds more than 24 rows');
  assert.equal(g.reduce((a, x) => a + x.count, 0), pill, 'section counts add up to the header count');
  /* Prices unchanged: the first card prints its catalogue price. */
  const first = SHOP_MEGA_CATALOG.find(i => i.id === ids[0]);
  const priceTxt = formatMoney(shopItemPriceLocal(S, first), S.country);
  assert.ok(html.includes(`<div class="shop-price">${priceTxt}</div>`), 'first card price is the catalogue price');
}

/* Shop, one big category: still folded, still complete. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'furniture', shopQuery: '' });
  const pill = Number((html.match(/hud-pill">(\d+) items/) || [])[1]);
  const ids = [...html.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  assert.ok(pill > 100, `furniture alone is over a hundred rows (${pill})`);
  assert.equal(ids.length, pill, 'every furniture row is still on the page');
  const g = groups(html, 'shop');
  assert.ok(g.length > 1 && g.every(x => x.count <= 24), 'furniture folds into sections of at most 24');
  assert.equal(g.reduce((a, x) => a + x.count, 0), pill, 'section counts add up');
}

/* New this year leads, open, in a year that has launches. */
{
  const S = life('egy', 1998);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  const g = groups(html, 'shop');
  assert.ok(g[0].open && g[0].summary.startsWith('New this year'), `new rows lead (${g[0].summary})`);
  const badges = (html.match(/<span class="shop-era">New this year<\/span>/g) || []).length;
  assert.equal(badges, g[0].count, 'the open first section holds every new-this-year row');
}

/* A short list is not folded: the new filter prints plainly. */
{
  const S = life('egy', 1998);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '', shopEra: 'new' });
  assert.ok(!html.includes('data-catalogue-group="shop"'), 'a short filtered list is not folded');
  assert.ok((html.match(/data-shop-item="/g) || []).length > 0, 'and its rows still print');
}

/* Travel, Egypt 2026: home first and open, every destination reachable. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: '' });
  const total = Number((html.match(/(\d+) destinations?/) || [])[1]);
  const rows = (html.match(/data-action="take-trip"/g) || []).length;
  assert.ok(total > 100, `travel is over a hundred destinations (${total})`);
  assert.equal(rows, total, 'every destination is still reachable on the page');
  const g = groups(html, 'travel');
  assert.ok(g.length > 5, `folded into sections (${g.length})`);
  assert.equal(g.filter(x => x.open).length, 1, 'only the first section is open');
  assert.ok(g[0].open && g[0].summary.startsWith('At home'), `home leads (${g[0].summary})`);
  assert.ok(g.every(x => x.count <= 20), 'no section holds more than 20 destinations');
  assert.equal(g.reduce((a, x) => a + x.count, 0), total, 'section counts add up to the header count');
}

/* A narrow travel search is not folded. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: 'Maldives' });
  assert.ok(!html.includes('data-catalogue-group="travel"'), 'a short search list is not folded');
  assert.ok(html.includes('data-action="take-trip"'), 'and its rows still print');
}

console.log('catalogue grouping ok');
