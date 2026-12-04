import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v223 - with no gold the vault said "0g Held" twice, offered a disabled "Sell 0g" and a note that he holds nothing to sell. His May 1998 save holds none. */
const raw = JSON.parse(fs.readFileSync('/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json', 'utf8'));
const store = new Map(Object.entries(raw));
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const t = x => x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
S.money.goldGrams21k = 0;
const none = t(renderFinanceTabHtml(S, { finSub: 'markets' }));
assert.ok(!/Sell 0g|no gold to sell/.test(none), 'no dead sell button with nothing to sell');
assert.equal((none.match(/(^|\s)0g(\s|$)/g) || []).length, 1, 'the held grams print once: ' + '');
S.money.goldGrams21k = 25;
const some = t(renderFinanceTabHtml(S, { finSub: 'markets' }));
assert.match(some, /Sell 10g/, 'with gold held the sell button is there');
assert.equal((some.match(/(^|\s)25g(\s|$)/g) || []).length, 1, 'grams print once with gold held');
console.log('v223 gold vault - OK');
