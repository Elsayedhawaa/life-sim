import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const B = await import('../src/systems/businessEngine.js'); const M = await import('../src/systems/businessManager.js'); const bm = await import('../src/systems/businessMonthly.js');
/* v668 - A FOOTFALL SHOP'S LAUNCH CARD PRINTS THE MONTH THE TILL SETTLES. Parent ruling, 4 Dec 2026: one owner (launchOpeningRoster
   for the heads, forecastSteadyMonth for the month), no second wage estimate. Before: the card quoted a preview shop that hired no rota
   (egy manager-run cafe: sales 104,561 against costs 166,039 on the card's own wage lines, USA wages 4,915), and the real shop's steady
   month was 126,203 against 162,322. Now the card's manager-run sales and costs ARE that forecast, to the unit. */
for (const country of ['egy', 'usa']) {
  const S = sc.createNewLifeState({ country, seed: 5, familyTier: 'wealthy', birthYear: 1995 }); sc.ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 1e12;
  const bp = B.listAllBusinessVentures(S).find(b => b.id === 'cafe'); const ev = B.evaluateBusinessLaunch(S, bp);
  const sl = M.managerShortlist(S, { country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staffRoles: [] });
  B.createBusiness(S, 'cafe', 'T', { runBy: 'manager', manager: sl[0], mode: 'full_time' });
  const f = bm.forecastSteadyMonth(S, S.career.businesses.at(-1));
  assert.equal(ev.expectedRevFullTimeHome, f.revenue, `${country}: the card's sales are the forecast's takings`);
  assert.equal(ev.monthlyCostManagerRunHome, f.costs, `${country}: the card's costs are the forecast's costs`);
  const html = B.ventureViabilityWarningHtml(S, bp, ev).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (f.net < 0) { assert.match(html, /Loses money if a manager runs it/); assert.equal((html.match(/gap of/g) || []).length, 1, `${country}: the gap prints once`); assert.doesNotMatch(html, /Thin margin/); }
}
console.log('Passed v668 card is the forecast');
