import assert from 'node:assert/strict';
/* v223 - A SAVINGS RATE PRINTS AS THE SETTLEMENT PAYS IT. Egypt 2026 pays 9.157%. The tile and the cause row printed "9.2%"
   beside "about 763 a month", but 100,000 at 9.2% is 767 a month. Every place that prints the rate now prints two decimals,
   so the printed rate times the printed balance over 12 gives the printed monthly figure. The world-state key savingsRate is
   playerSavingsRate (it was policy x 0.6, which no settlement pays). Asserts the render, not the source. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const { playerSavingsRate, savingsRateCauseRows } = await import('../src/systems/economyEngine.js');
const { storyLines } = await import('../src/systems/lifeStory.js');
const { getMarketState } = await import('../src/systems/worldEvents.js');
const { renderWorldMarketPanelHtml } = await import('../src/ui/worldEvents.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
S.year = 2026; S.month = 6; S.player.age = 46; S.money.savings = 100000; S.money.bankName = S.money.bankName || 'Banque Misr';
const rate = playerSavingsRate(S) * 100;
const two = rate.toFixed(2);
assert.ok(Math.abs(rate * 10 - Math.round(rate * 10)) > 0.01, `fixture must pay a rate off the 0.1 step (got ${rate})`);

const row = savingsRateCauseRows(S).find(r => r.label === 'Your rate').detail;
assert.ok(row.startsWith(`${two}% a year`), `cause row prints ${two}%: ${row}`);
const monthly = Number(row.match(/about ([\d,]+) a month|about ([\d,]+) [A-Z]{3} a month/)?.slice(1).find(Boolean)?.replace(/,/g, ''));
assert.ok(monthly > 0, 'the row prints a monthly figure: ' + row);
assert.ok(Math.abs(Number(two) / 100 * 100000 / 12 - monthly) < 1, `printed rate x balance / 12 = ${Number(two) / 100 * 100000 / 12}, row says ${monthly}`);

const story = (storyLines(S).find(l => /is paying [\d.]+% on your/.test(l.text)) || {}).text;
assert.ok(story && story.includes(`paying ${two}% on`), 'life story line prints ' + two + ': ' + story);

const panel = plain(renderWorldMarketPanelHtml(S));
assert.ok(panel.includes(`Savings earn ${two}%/yr`), 'market panel prints ' + two);

const fin = plain(renderFinanceTabHtml(S, { finSub: 'banks' }));
assert.ok(fin.includes(`APY ${two}%`) || fin.includes(`${two}%`), 'bank tab tile prints ' + two);
assert.ok(!fin.includes(`APY ${rate.toFixed(1)}%`), 'tile no longer prints the one-decimal rate');

assert.equal(getMarketState(S, S.country).savingsRate, playerSavingsRate(S), 'world-state savingsRate is the rate the settlement pays');
console.log('Passed v223 savings rate two decimals');
