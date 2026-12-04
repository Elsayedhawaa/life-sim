import assert from 'node:assert/strict';
/* v223 - a player read "Reputation 3 of 100" and took it for a bar on bidding. One line on the Tenders card says what the figure does. Asserts the render. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { ensureConstruction } = await import('../src/systems/companyConstruction.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { renderSiteTabHtml } = await import('../src/ui/companyConstructionView.js');
const { formatMoney } = await import('../src/data/countries.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = createNewLifeState({ country: 'egy', seed: 223 });
ensureExtendedState(S);
S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 1e9;
const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
companyAction(S, b, 'niche', '0');
b.enterprise.stage = 'trading';
ensureConstruction(S, b);
const html = plain(renderSiteTabHtml(S, b));
const tenders = html.split('Tenders')[1] || '';
assert.match(tenders, /Reputation \d+ of 100 only tilts the chance of winning a bid\. It never stops you bidding\./, 'the Tenders card says what standing does: ' + tenders.slice(0, 300));
assert.equal((html.match(/never stops you bidding/g) || []).length, 1, 'said once');
console.log('v223 tender standing line - OK');
