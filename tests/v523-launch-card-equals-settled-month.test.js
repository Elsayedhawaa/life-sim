import assert from 'node:assert/strict';
/* v523 - THE LAUNCH CARD'S FIGURE IS THE FIRST SETTLED MONTH, TO THE UNIT, FOR EACH OF THE THREE WAYS.
   Measured on 9c996f3: the card printed +55,591 on every row, the first settled month paid 54,839 (a 752 gap), part-time paid what
   full-time did, and the manager row charged 16,480 against a chosen manager on 19,611. Four causes, each pinned here:
   1. a launch seeded a roster 'manager', so every self-run shop was 'managed' and the part-time cut never fired (seedStartingStaff, noManager);
   2. the part-time cut sat on revMult, which a catalogue shop's chain never reads, so it also had to ride demandMult (businessEngine);
   3. the one-time wage correction (v557) overwrote the chosen manager's wage on the first turn (createBusiness sets wageRepriceV557);
   4. the preview did not hand the month the world's revenue multiplier, and did not buy the stock its own row needs (launchPreviewMonth, the row's data-stock-month).
   For each shop, district and seed: render the card, read each row's figure and the launch button's own attributes, launch through
   those attributes, play one turn, and read the ledger. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const gl = await import('../src/core/gameLoop.js');
const bs = await import('../src/ui/businessScreens.js');
const fresh = (seed) => { const S = sc.createNewLifeState({ seed, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000; return S; };
let checked = 0;
for (const [seed, type, district] of [[7, 'cafe', 'Heliopolis'], [11, 'cafe', 'Heliopolis'], [7, 'gym', 'Heliopolis']]) {
  const S0 = fresh(seed);
  const bp = be.findVentureRow(S0, type);
  const card = bs.renderLaunchScreen(S0, bp, { ['bizLaunchDistrict_' + type]: district });
  const rows = [...card.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const btns = [...card.matchAll(/<button[^>]*data-action="launch-business"[^>]*>/g)].map(m => m[0]);
  /* v799e, ruled by the owner: a price that belongs to a person he has not chosen is not a price, so the manager row carries no figure until a manager is picked. The card now offers two priced ways and a chooser, and this test pins that shape end to end. */
  assert.equal(btns.length, 2, `${type}: two priced ways on the card`);
  assert.equal(rows.length, 3);
  assert.ok(/Choose a manager/.test(rows[2]), `${type}: the third way is the manager chooser: ${rows[2]}`);
  assert.ok(!/EGP/.test(rows[2]), `${type}: the manager chooser prints no figure: ${rows[2]}`);
  const settled = [], printed = [];
  btns.forEach((btn, i) => {
    const d = k => { const m = btn.match(new RegExp('data-' + k + '="([^"]*)"')); return m ? m[1] : undefined; };
    const fig = rows[i].match(/([+\u2212-])\s?([\d,]+)\s*EGP/);
    assert.ok(fig, 'the row prints a figure: ' + rows[i]);
    const cardNet = (fig[1] === '+' ? 1 : -1) * Number(fig[2].replace(/,/g, ''));
    const S = fresh(seed);
    const mgr = d('runby') === 'manager' ? { name: d('mgr-name'), skill: +d('mgr-skill') || 50, wage: +d('mgr-wage') || 0, loyalty: +d('mgr-loyalty') || 60, personId: d('mgr-person') || null } : null;
    const r = ce.launchSmallBusiness(S, d('type'), '', { mode: d('mode'), runBy: mgr ? 'manager' : 'self', ...(mgr ? { manager: mgr } : {}), district: d('district'), unitId: d('unit') || null, unitLabel: d('unit-label') || '', unitRent: +d('unit-rent'), rentUpfrontLocal: +d('unit-rent'), unitCondition: +d('unit-cond') || 90, stockMonthUnits: +d('stock-month') || 0 });
    assert.ok(r.ok, r.msg);
    const biz0 = S.career.businesses[0];
    if (!mgr) {
      assert.equal(biz0.manager, null, 'a self-run launch has no manager');
      assert.ok(!biz0.staff.some(e => e.role === 'manager'), 'and no manager on the roster');
    } else assert.ok(!biz0.staff.some(e => e.role === 'manager'), 'the manager way keeps one manager record, not a roster row as well');
    const nl = S.ledger.length;
    gl.advanceSingleTurn(S); if (S.activeScene) gl.resolveActiveSceneChoice(S, 0);
    /* test updated for the v658 tax-row label, not a fault fixed: live's v658 renamed the tax row to 'Company profit tax (Egypt), ...', which the old label match missed, so the sum left the tax out (14,489 card against 18,695 pre-tax on seed 7). */
    /* v674i recut: the sole-trade row is renamed again to 'Profit tax (Egypt personal bands on the year's profit)' and now leads with the shop name, so the match follows the row by its tax wording in either case. Same filter intent, same assertion, not weakened. */
    const L = S.ledger.slice(0, S.ledger.length - nl).filter(e => /Business (revenue|costs)|[Pp]rofit tax/.test(e.label));
    const net = Math.round(L.reduce((n, e) => n + e.delta, 0));
    assert.equal(net, cardNet, `${seed} ${type} ${d('mode')}/${d('runby')}: the card says ${cardNet}, the first settled month paid ${net}`);
    if (mgr) {
      const pl = S.career.businesses[0].lastPL;
      assert.equal(Math.round(pl.manager), mgr.wage, 'the manager line is the chosen manager\'s wage');
      assert.ok(L.some(e => e.label.includes('manager ' + mgr.wage.toLocaleString('en-US'))), 'and the ledger line names it');
      assert.equal(S.career.businesses[0].manager.wage, mgr.wage, 'his wage was not repriced on the first turn');
    }
    settled.push(net); printed.push(cardNet); checked++;
  });
  assert.equal(new Set(printed).size, 2, `${type}: the two priced rows print two different numbers: ${printed}`);
}
assert.equal(checked, 6);
console.log('v523 ok', checked, 'launches, card = settled month to the unit');
