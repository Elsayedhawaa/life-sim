import assert from 'node:assert/strict';
/* v9xx - THE DISTRICT ROW IS THE SETTLED MONTH, FOR EVERY WAY THE ROW CAN BE RUN.
   The row used to do its own arithmetic for the first month: its own opening share, goods capped by the rota, and the
   owner-run coverage roster. By this build that arithmetic had drifted from the settlement in three places at once, and
   when the row was pointed at launchMonthPreview the figures still parted company for two further reasons, both now fixed
   at the source and pinned here:
     1. the quote carried no world-event revenue multiplier, so a row priced during an active event quoted takings the month
        could never pay. Cairo bookshop 2025, Nasr City, full-time self: row takings 208,243, goods 143,688, payroll 21,424,
        net +19,148 against a settled 187,269 / 129,215 / 21,424 / -8,078. 187,269 / 208,243 is 0.8993, the 0.9 the active
        event put on Egypt's business revenue (businessMonthly launchMonthPreview now asks worldEventEffects, as the month does);
     2. the row passed the street's unit id where the button carries none, so the row priced rent 21,202 and the press charged
        24,030: takings, goods and payroll agreed to the pound and the net read 15,428 against -8,078.
   What this pins: for every street the card lists, in both self ways, the row's first-month takings, goods, payroll and net
   are the settled first month for that same street - and, for the manager way, the month a chosen manager settles. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const bp_ = await import('../src/systems/businessPremises.js');
const be = await import('../src/systems/businessEngine.js');
const bm = await import('../src/systems/businessMonthly.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const gl = await import('../src/core/gameLoop.js');
const mgrMod = await import('../src/systems/businessManager.js');
const fresh = (seed) => {
  const S = sc.createNewLifeState({ seed, country: 'egy', birthYear: 1995, familyTier: 'wealthy', gender: 'm' });
  sc.ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 1e12;
  return S;
};
const settle = (S, opts) => {
  const made = ce.launchSmallBusiness(S, 'bookstore', '', opts);
  assert.ok(made && made.ok !== false, 'the press opens the shop: ' + JSON.stringify(made && made.msg));
  const nl = S.ledger.length;
  gl.advanceSingleTurn(S);
  if (S.activeScene) gl.resolveActiveSceneChoice(S, 0);
  return S.career.businesses[0].lastPL;
};
let checked = 0;
for (const mode of ['full_time', 'part_time']) {
  const S0 = fresh(5);
  const quote = bp_.launchDistrictQuote(S0, 'bookstore', null, S0.city, mode, null);
  assert.ok(quote && quote.ok !== false && quote.rows.length >= 4, `${mode}: the card lists the streets`);
  for (const row of quote.rows) {
    const pl = settle(fresh(5), { mode, runBy: 'self', district: row.district });
    for (const [name, mine, theirs] of [
      ['takings', row.firstMonth, Math.round(pl.revenue)],
      ['goods', row.firstGoods, Math.round(pl.goods)],
      ['payroll', row.payroll, Math.round(pl.wages)],
      ['net', row.net, Math.round(pl.net)]
    ]) {
      assert.equal(mine, theirs, `${mode} ${row.district} ${name}: the row says ${mine}, the settled month paid ${theirs}`);
    }
    checked++;
  }
}
/* THE MANAGER WAY. The district rows are owner-run by ruling - no manager's wage goes in them, because no manager has been
   chosen when the list is drawn - so the manager's own month is pinned through the quote and the settle directly: the month
   the card prices for a chosen manager is the month he settles. */
{
  const S = fresh(5);
  const bp = be.findVentureRow(S, 'bookstore');
  const ev = be.evaluateBusinessLaunch(S, bp);
  const mgr = mgrMod.managerShortlist(bm.cloneForPreview(S), { country: S.country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staff: [], mode: 'full_time', manager: null, typeId: 'bookstore' })[0];
  assert.ok(mgr && mgr.name, 'a manager is on the shortlist');
  const pick = { name: mgr.name, skill: mgr.skill, wage: mgr.wage, loyalty: mgr.loyalty, personId: mgr.personId || null };
  const q = bm.launchMonthPreview(S, bp, { district: 'Nasr City', mode: 'full_time', runBy: 'manager', manager: pick });
  assert.ok(q, 'the quote prices the manager month');
  const pl = settle(fresh(5), { mode: 'full_time', runBy: 'manager', manager: pick, district: 'Nasr City' });
  for (const [name, mine, theirs] of [
    ['takings', q.revenue, Math.round(pl.revenue)],
    ['goods', q.goods, Math.round(pl.goods)],
    ['payroll', q.wages, Math.round(pl.wages)],
    ['net', q.net, Math.round(pl.net)]
  ]) assert.equal(mine, theirs, `manager ${name}: the quote says ${mine}, the settled month paid ${theirs}`);
  checked++;
}
assert.ok(checked >= 9, 'every street in both ways, plus the manager way: ' + checked);
console.log('launch-district-row-equals-settled ok', checked, 'rows');
