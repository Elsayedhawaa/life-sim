// v677: a shop category with nothing on sale in the year the player is living in says so in the shop's own voice.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLifestyleTabHtml } = await import('../src/ui/views.js');

const s = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1965 });
ensureExtendedState(s); s.year = 1997; s.month = 5; s.player.age = 32; s.money.cash = 5e6;
const shop = (cat, extra = {}) => renderLifestyleTabHtml(s, Object.assign({ lifeSub: 'shop', shopCat: cat }, extra));

const audio = shop('audio');
assert.ok(audio.includes('Nothing in audio is on sale in 1997.'), 'an empty category says so plainly');
assert.ok(!/reaches the shelves in 20/.test(audio), 'and never promises a year it cannot know');
assert.ok(audio.includes('class="shop-empty"'), 'in its own block, not a bare muted line');

const watch = shop('watch');
assert.ok(!watch.includes('class="shop-empty"'), 'a category with stock prints no empty block');
assert.ok(watch.includes('data-action="buy-shop-item"'), 'and its items still print');
assert.ok(watch.includes('data-cat="audio"'), 'a category that has been and gone stays in the row');
assert.ok(!watch.includes('data-cat="tablet"'), 'a category whose every item is ahead of him is not shown');

const tablet = shop('tablet');
assert.ok(tablet.includes('Nothing in tablet is on sale in 1997.'), 'asked for directly it says the same thing');
assert.ok(!/reaches the shelves in 20/.test(tablet), 'the shop does not tell him what has not been made yet');

const miss = shop('watch', { shopQuery: 'zzzz' });
assert.ok(miss.includes('No item in watch matches'), 'a search miss says it is the search');
console.log('v677 empty shop category says so: ok');
