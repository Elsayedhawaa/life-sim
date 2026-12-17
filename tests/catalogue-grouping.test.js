/* Catalogue grouping, category-first (slice D): shop and travel open
   on category / region cards only — zero item rows and zero folds
   before a choice — and a chosen category, region, era filter or
   search pages its rows 12 at a time without dropping a row or
   changing a price. The header count, the card counts and the rows
   reached by paging stay one list. */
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
const shopIds = html => [...html.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
const categoryCards = html => [...html.matchAll(/data-action="shop-category" data-cat="([^"]+)">[\s\S]*?<span>([^<]+)<\/span><span class="muted">(\d+) items?<\/span>/g)]
  .map(m => ({ cat: m[1], label: m[2], count: Number(m[3]) }));
const regionCards = html => [...html.matchAll(/data-action="travel-region" data-region="([^"]+)"><span>([^<]+)<\/span><span class="muted">(\d+) destinations?<\/span>/g)]
  .map(m => ({ region: m[1], label: m[2], count: Number(m[3]) }));

/* Shop, Egypt 2026: category cards first, zero rows, zero folds, and
   the card counts add up to the header count. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  const pill = Number((html.match(/hud-pill">(\d+) items/) || [])[1]);
  assert.ok(pill > 500, `the unfiltered shop is hundreds of rows (${pill})`);
  assert.equal(shopIds(html).length, 0, 'no item rows before a category is chosen');
  assert.ok(!html.includes('data-catalogue-group="shop"'), 'no catalogue folds before a category is chosen');
  assert.ok(!html.includes('data-panel="shop-cat-fold'), 'no category folds before a category is chosen');
  assert.ok(html.includes(`Choose a category, or search, to see items. ${pill} items on sale in 2026.`),
    'the opening page says, in one whole sentence, how to reach the items and how many there are');
  const cats = categoryCards(html);
  assert.ok(cats.length > 10, `category cards to choose from (${cats.length})`);
  assert.ok(cats.every(c => c.count > 0), 'every category card counts at least one item');
  assert.equal(cats.reduce((a, c) => a + c.count, 0), pill, 'category counts add up to the header count');
}

/* Shop, one big category chosen: its rows page 12 at a time and every
   counted row is reachable by paging, prices unchanged. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'furniture', shopQuery: '', shopPage: 0 });
  const pill = Number((html.match(/hud-pill">(\d+) items/) || [])[1]);
  const ids = shopIds(html);
  assert.ok(pill > 100, `furniture alone is over a hundred rows (${pill})`);
  assert.equal(ids.length, 12, 'the chosen category shows one page of 12 rows');
  assert.ok(!html.includes('data-catalogue-group="shop"'), 'the chosen category is paged, not folded');
  assert.ok(html.includes(`Showing 1–12 of ${pill} items · page 1 of ${Math.ceil(pill / 12)}`),
    'the pager says, in one whole line, which rows of how many this page holds');
  const all = [];
  for (let page = 0; page < Math.ceil(pill / 12); page++) {
    all.push(...shopIds(renderLifestyleTabHtml(S,
      { lifeSub: 'shop', shopCat: 'furniture', shopQuery: '', shopPage: page })));
  }
  assert.equal(all.length, pill, 'every counted furniture row is reachable by paging');
  assert.equal(new Set(all).size, all.length, 'no item is printed twice across the pages');
  /* Prices unchanged: the first card prints its catalogue price. */
  const first = SHOP_MEGA_CATALOG.find(i => i.id === ids[0]);
  const priceTxt = formatMoney(shopItemPriceLocal(S, first), S.country);
  assert.ok(html.includes(`<div class="shop-price">${priceTxt}</div>`), 'first card price is the catalogue price');
  /* A search reaches rows the same way, without choosing a category. */
  const found = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: 'vacuum' });
  assert.ok(shopIds(found).length > 0 && found.includes('Dyson'), 'a search shows its matching rows');
  assert.ok(!found.includes('data-catalogue-group="shop"'), 'a search result is not folded');
}

/* New this year, 1998: zero rows until the era filter is chosen, then
   every new row prints with its badge. */
{
  const S = life('egy', 1998);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  const pill = Number((html.match(/hud-pill">(\d+) items/) || [])[1]);
  assert.equal(shopIds(html).length, 0, 'no item rows before a category or era is chosen');
  assert.ok(html.includes(`Choose a category, or search, to see items. ${pill} items on sale in 1998.`),
    'the 1998 opening page says, in one whole sentence, how to reach the items and how many there are');
  const chosen = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '', shopEra: 'new' });
  const newPill = Number((chosen.match(/hud-pill">(\d+) items/) || [])[1]);
  const ids = shopIds(chosen);
  assert.ok(newPill > 0, `1998 has new-this-year rows (${newPill})`);
  assert.equal(ids.length, newPill, 'every new-this-year row prints once the era is chosen');
  assert.ok(!chosen.includes('data-catalogue-group="shop"'), 'a short chosen list is not folded');
  const badges = (chosen.match(/<span class="shop-era">New this year<\/span>/g) || []).length;
  assert.equal(badges, ids.length, 'every printed new-this-year row carries its badge');
}

/* Travel, Egypt 2026: region cards first, zero destination rows, zero
   folds, home first, and the card counts add up to the header count. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: '' });
  const total = Number((html.match(/(\d+) destinations? · calendar/) || [])[1]);
  assert.ok(total > 100, `travel is over a hundred destinations (${total})`);
  assert.equal((html.match(/data-action="take-trip"/g) || []).length, 0,
    'no destination rows before a region is chosen');
  assert.ok(!html.includes('Travel cost:'), 'no destination prices before a region is chosen');
  assert.ok(!html.includes('data-catalogue-group="travel"'), 'no catalogue folds before a region is chosen');
  assert.ok(html.includes('Choose a region, or search, to see destinations.'),
    'the opening page says, in one whole sentence, how to reach the destinations');
  const regions = regionCards(html);
  assert.ok(regions.length > 5, `region cards to choose from (${regions.length})`);
  assert.equal(regions[0].label, 'At home', 'home leads the region cards');
  assert.equal(regions.reduce((a, r) => a + r.count, 0), total, 'region counts add up to the header count');

  /* The home region chosen: its destinations page 12 at a time,
     cheapest first, and every one is reachable by paging. */
  const homeCount = regions[0].count;
  const home = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: '', vacRegion: 'home', vacPage: 0 });
  assert.equal((home.match(/data-action="take-trip"/g) || []).length, 12,
    'the chosen region shows one page of 12 destinations');
  assert.ok(!home.includes('data-catalogue-group="travel"'), 'the chosen region is paged, not folded');
  assert.ok(home.includes(`Showing 1–12 of ${homeCount} destinations · page 1 of ${Math.ceil(homeCount / 12)}`),
    'the pager says, in one whole line, which destinations of how many this page holds');
  const prices = [...home.matchAll(/Travel cost: <strong class="figs">([\d,]+) EGP<\/strong>/g)]
    .map(m => Number(m[1].replace(/,/g, '')));
  assert.equal(prices.length, 12, 'every destination on the page prints its travel cost');
  assert.ok(prices.every((p, i) => i === 0 || prices[i - 1] <= p), 'destinations are cheapest first');
  const all = [];
  for (let page = 0; page < Math.ceil(homeCount / 12); page++) {
    const h = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: '', vacRegion: 'home', vacPage: page });
    all.push(...[...h.matchAll(/data-action="take-trip" data-id="([^"]+)"/g)].map(m => m[1]));
  }
  assert.equal(all.length, homeCount, 'every counted home destination is reachable by paging');
  assert.equal(new Set(all).size, all.length, 'no destination is printed twice across the pages');
}

/* A narrow travel search shows its rows, not folded. */
{
  const S = life('egy', 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: 'Maldives' });
  const rows = (html.match(/data-action="take-trip"/g) || []).length;
  assert.ok(rows > 0, 'a search shows its matching destinations');
  assert.ok(!html.includes('data-catalogue-group="travel"'), 'a short search list is not folded');
  assert.ok(html.includes(`>${rows} destination${rows === 1 ? '' : 's'}.</p>`),
    'the search page says, in one whole sentence, how many destinations matched');
}

console.log('catalogue grouping ok');
