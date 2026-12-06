/* A losing row on the Businesses list read "99 months left" on one shop and "losing money" on another. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { businessRunway } = await import('../src/systems/businessGrowth.js');
const { renderBusinessesScreen } = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5;
const mk = (id, net, capital) => ({ id, typeId: 'cafe', name: 'Shop ' + id, country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000, repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, capitalInvested: capital, totalCapitalIn: capital, retainedEarnings: 0, staff: [], history: [{ year: 1998, month: 4, revenue: 9000, costs: 9000 - net, tax: 0, net, profit: net }], lastPL: { year: 1998, month: 4, revenue: 9000, costs: 9000 - net, tax: 0, net, profit: net } });
const near = mk('near', -1000, 99000), far = mk('far', -100, 990000), up = mk('up', 500, 50000);
S.career.businesses = [near, far, up];
const rn = businessRunway(S, near), rf = businessRunway(S, far);
assert.ok(rn.losing && rn.months > 0 && rn.months <= 120, 'near runs out inside the horizon: ' + JSON.stringify(rn));
assert.ok(rf.losing && (rf.months === null || rf.months > 120), 'far is past the horizon: ' + JSON.stringify(rf));
/* v766 - the list now carries a week line above the cards, which names the shops nobody runs. These assertions are about the
   order of the ROWS, so they read the row list itself rather than the whole screen. */
const html = renderBusinessesScreen(S, [near, far, up], {});
const text = html.slice(html.indexOf('<div class="bd-biz-list">')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(new RegExp(`losing money, ${rn.months} months? left`).test(text), 'inside the horizon: losing money first, then the count: ' + text.slice(0, 500));
assert.ok(/Shop far[^]*?losing money(?! ,)/.test(text) && !/Shop far[^]*?months left[^]*?Shop up/.test(text), 'beyond it, just losing money');
assert.ok(/profit last month/.test(text), 'a profitable row is unchanged');
console.log('v223 T9b: a losing row always leads with losing money - OK');
