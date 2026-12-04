import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { LAND_PLOTS } = await import('../src/data/megaRealEstate.js');
const { purchaseLandPlot } = await import('../src/systems/completeLifeSystems.js');

/* v222: a plot you own is under Owned Land Deeds only, never also in the market list with a Buy Plot button,
   and every "You hold" on the screen is the header's Liquid Cash (S.money.cash), not cash plus savings. */
const S = createNewLifeState({ country: 'egy', seed: 3, birthYear: 1990 }); ensureExtendedState(S);
S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 100000000; S.money.savings = 3000000;
const plot = LAND_PLOTS.find(l => l.country === 'egy' && /5th Settlement/.test(l.name));
assert.ok(purchaseLandPlot(S, plot.id).ok, 'the first purchase works');
const cash = S.money.cash;
const html = renderRealEstateTabHtml(S, { reSub: 'lands' });
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(text.includes('Owned Land Deeds'), 'the deed is listed under Owned Land Deeds');
assert.equal([...text.matchAll(/5th Settlement Plot \(500 m/g)].length, 1, 'the plot name appears once (the deed), not again in the market');
assert.ok(!html.includes(`data-action="buy-land" data-id="${plot.id}"`), 'no Buy Plot button for an owned plot');
assert.ok(html.includes('data-action="buy-land"'), 'other plots are still for sale');
const holds = [...text.matchAll(/you hold ([\d,]+) EGP/gi)].map(m => Number(m[1].replace(/,/g, '')));
assert.ok(holds.length >= 1 && holds.every(n => n === Math.round(cash)), `every You hold is the header cash ${Math.round(cash)}: ${holds}`);
{ const c = renderRealEstateTabHtml(S, { reSub: 'compounds' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); const h = [...c.matchAll(/you hold ([\d,]+) EGP/gi)].map(m => Number(m[1].replace(/,/g, ''))); assert.ok(h.length >= 1 && h.every(n => n === Math.round(cash)), 'Compounds: You hold is the header cash: ' + h + ' vs ' + Math.round(cash)); }
assert.equal(purchaseLandPlot(S, plot.id).ok, false, 'the engine also refuses a second deed for the same plot');
assert.equal(S.money.cash, cash, 'and charges nothing');
console.log('Passed v222 owned plot not for sale checks.');
