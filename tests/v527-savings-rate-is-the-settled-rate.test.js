import assert from 'node:assert/strict';
/* v527 - ONE SAVINGS RATE. The Finance panel printed "Savings earn about 8.6%/yr" (the policy rate x 0.6) while the Home line printed 3.8%
   and the settlement paid 3.8%. The panel now prints playerSavingsRate(S), the function the settlement pays from. Played save: read the
   panel, the Home line and the first "Bank savings interest" ledger entry, and compare the entry with the rate printed. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const gl = await import('../src/core/gameLoop.js');
const wv = await import('../src/ui/worldEvents.js');
const ls = await import('../src/systems/lifeStory.js');
const we = await import('../src/systems/worldEvents.js');
let checked = 0;
for (const [country, year] of [['egy', 2025], ['egy', 2012], ['usa', 2025], ['gbr', 2019]]) {
  const S = sc.createNewLifeState({ seed: 11, country, birthYear: year - 30, familyTier: 'wealthy', gender: 'm' });
  sc.ensureExtendedState(S); S.year = year; S.month = 3; S.player.age = 30;
  S.money.savings = 1000000; S.money.cash = 500000;
  const panel = wv.renderWorldMarketPanelHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const m = panel.match(/Savings earn (?:about )?([\d.]+)%\/yr/);
  assert.ok(m, `${country} ${year}: the panel prints a savings rate: ` + panel.slice(0, 200));
  const printed = Number(m[1]);
  /* the mortgage the panel prints is the rate a bank mortgage is amortised at (economyEngine and completeLifeSystems both read eraLoanRates) */
  const mort = panel.match(/costs about ([\d.]+)%\/yr/);
  assert.ok(mort, 'the panel prints a mortgage rate');
  assert.equal(Number(mort[1]), Number((we.eraLoanRates(country, year).mortgageRate * 100).toFixed(1)), `${country} ${year}: the mortgage rate on the panel is the one a mortgage is charged`);
  const home = (ls.storyLines(S).find(l => /is paying [\d.]+% on your/.test(l.text)) || {}).text;
  assert.ok(home, `${country} ${year}: the Home line is there`);
  if (home) assert.equal(Number(home.match(/paying ([\d.]+)%/)[1]), printed, `${country} ${year}: the Home line and the panel agree`);
  const before = S.ledger.length, sav0 = S.money.savings;
  gl.advanceSingleTurn(S); if (S.activeScene) gl.resolveActiveSceneChoice(S, 0);
  const e = S.ledger.slice(0, S.ledger.length - before).find(x => /Bank savings interest/.test(x.label));
  assert.ok(e, `${country} ${year}: the month paid interest`);
  const paidRate = e.delta / sav0 * 12 * 100;
  assert.ok(Math.abs(paidRate - printed) < 0.06, `${country} ${year}: the panel says ${printed}%, the ledger paid ${paidRate.toFixed(2)}%`);
  checked++;
}
console.log('v527 ok', checked);
