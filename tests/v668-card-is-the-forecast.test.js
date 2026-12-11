import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const B = await import('../src/systems/businessEngine.js'); const M = await import('../src/systems/businessManager.js'); const bm = await import('../src/systems/businessMonthly.js'); const C = await import('../src/data/countries.js');
/* v668 - A FOOTFALL SHOP'S LAUNCH CARD PRINTS THE MONTH THE TILL SETTLES. Parent ruling, 4 Dec 2026: one owner (launchOpeningRoster
   for the heads, forecastSteadyMonth for the month), no second wage estimate. Before: the card quoted a preview shop that hired no rota
   (egy manager-run cafe: sales 104,561 against costs 166,039 on the card's own wage lines, USA wages 4,915), and the real shop's steady
   month was 126,203 against 162,322. Now the card's manager-run sales and costs ARE that forecast, to the unit. */
for (const country of ['egy', 'usa']) {
  const S = sc.createNewLifeState({ country, seed: 5, familyTier: 'wealthy', birthYear: 1995 }); sc.ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 1e12;
  const bp = B.listAllBusinessVentures(S).find(b => b.id === 'cafe'); const ev = B.evaluateBusinessLaunch(S, bp);
  const sl = M.managerShortlist(S, { country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staffRoles: [], typeId: bp.id }) /* hire the manager the card quoted: counter-shop manager wage is entry-tier (margin rules) */;
  B.createBusiness(S, 'cafe', 'T', { runBy: 'manager', manager: sl[0], mode: 'full_time' });
  const f = bm.forecastSteadyMonth(S, S.career.businesses.at(-1));
  /* THE CARD CARRIES TWO MONTHS NOW, SO THE TEST PINS BOTH, EACH AGAINST ITS OWN. The card's headline is the FIRST month the
     press settles and the forecast is the STEADY month it settles into (parent ruling, 7 Dec 2026: the quote is the first month,
     the steady month stays a labelled projection). v668 was written when the card's manager-run figure WAS the forecast, so it
     compared one number to one number. It compares four now, and it is stricter, not looser: the manager-run steady month is the
     forecast's takings and the forecast's costs to the unit, AND the headline is a different figure from it, which is the whole
     point of carrying two months. Measured on the cafe, egy 2025: first month 195,575 against 150,559, steady month 133,929
     against 131,822. */
  assert.ok(ev.monthQuote && ev.monthQuote.steadyManager, `${country}: the card carries the manager-run steady month`);
  assert.equal(ev.monthQuote.steadyManager.revenue, f.revenue, `${country}: the manager-run steady month is the forecast's takings`);
  assert.equal(ev.monthQuote.steadyManager.costs, f.costs, `${country}: the manager-run steady month is the forecast's costs`);
  /* OLD ASSERTION, EDITED (11 Dec 2026): "assert.notEqual(ev.expectedRevFullTimeHome, f.revenue)" proved the card's headline was
     the first month rather than the steady month by requiring the two figures to differ. That held while every cafe opened with a
     crew larger than its door needed and ramped into its trade. The cafe's launch crew now follows the door (item 4), so a
     door-limited cafe is at its door from month one and the two months legitimately coincide - measured usa 2025, first month
     52,270 and steady month 52,270, both the catalogue's own figure. The rule the assertion protects is stated directly instead:
     the headline IS the first month the press settles, read off the press's own month, so it cannot be the forecast wearing the
     headline's name whatever the two figures happen to be. */
  assert.ok(ev.pressManagerMonth && Number(ev.pressManagerMonth.revenue) > 0, `${country}: the card carries the manager-run first month`);
  assert.equal(ev.expectedRevFullTimeHome, ev.pressManagerMonth.revenue, `${country}: the card's headline is the first month the press settles`);
  const html = B.ventureViabilityWarningHtml(S, bp, ev).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (f.net < 0) {
    assert.match(html, /Loses money if a manager runs it/);
    assert.equal((html.match(/gap of/g) || []).length, 1, `${country}: the gap prints once`);
    assert.doesNotMatch(html, /Thin margin/);
    /* v876 - AND THE GAP IS THE ONE THE STEADY MONTH RUNS, TO THE POUND. The sentence used to be reachable only when the FIRST
       month lost money, and a footfall shop's first month carries opening trade, so the card printed a steady row losing 3,050 a
       month on Egypt and said nothing about it. The figure asserted here is read off that month (costs less takings), not pinned
       from the catalogue, so a month that moves moves the sentence with it. */
    /* WHICH MONTH'S GAP THE SENTENCE NAMES. The card prints one loss sentence and it names the month it is about: the first
       month where that month loses, the steady month where the first earns and the steady one does not. The figure asserted is
       therefore read off the month the sentence is quoting, not off a fixed one, so a month that moves moves the assertion. */
    const first = ev.pressManagerMonth && Number(ev.pressManagerMonth.net) < 0 ? ev.pressManagerMonth : null;
    const quoted = first ? Math.round(first.costs - first.revenue) : Math.round(f.costs - f.revenue);
    const gap = C.formatMoney(quoted, country);
    assert.ok(html.includes(gap), `${country}: the card names the gap the month it quotes actually runs (${gap})`);
  }
}
console.log('Passed v668 card is the forecast');
