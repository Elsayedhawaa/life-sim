import { readHisSave } from './helpers/hisSave.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave('/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map(Object.entries(raw));
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const V = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const T = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const { buyGold21k } = await import('../src/systems/economyEngine.js');
/* v223 - Gold Vault and markets: the buy buttons printed no price (now the price the purchase settles at); "Ticket: 635 EGP" sat over five buttons that each said it; "Avg Return ~22.5% / Yield 22.5%" said one figure twice. */
S.money.goldGrams21k = 0;
const t = T(V.renderFinanceTabHtml(S, { finSub: 'markets' }));
for (const g of [5, 20, 100]) {
  const m = new RegExp(`Buy ${g}g(?: Bar)? · ([\\d,]+) EGP`).exec(t);
  assert.ok(m, `Buy ${g}g prints its price`);
  const before = S.money.cash; const r = buyGold21k(S, g);
  assert.ok(r.ok, 'the purchase went through');
  assert.equal(before - S.money.cash, Number(m[1].replace(/,/g, '')), `the printed price for ${g}g is what leaves the cash`);
}
const t2 = T(V.renderFinanceTabHtml(S, { finSub: 'markets' }));
assert.ok(!/Ticket:/.test(t2), 'no Ticket line over the buttons');
assert.equal((t2.match(/Invest [\d,]+ EGP/g) || []).length, 5, 'each button still names what it spends');
assert.ok(!/Avg Return: ~22\.5%\/yr · Yield: 22\.5%/.test(t2), 'one figure once');
assert.match(t2, /Egyptian Treasury Bills[^·]*Avg Return: ~22\.5%\/yr · Risk: Low/);
assert.match(t2, /S&P 500[^·]*Avg Return: ~10\.2%\/yr · Yield: 1\.5% · Risk/, 'a differing yield still prints');
console.log('v223 gold price and market repeats - OK');
