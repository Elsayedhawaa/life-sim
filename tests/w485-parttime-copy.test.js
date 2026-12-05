// w485: render-time copy only. A part-time business that lost money last month does not tell the player to hire; everything else keeps its words.
import assert from 'node:assert/strict';
import { catalogCardHtml } from '../src/systems/businessCatalog.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';
const S = { country: 'usa', year: 2026, month: 3 };
const line = 'Short of barista hours: 440 h of work this month, 238 h available. About 202 h more, so hire a barista.';
const mk = (mode, profit) => ({ typeId: 'cafe', staff: [], mode, lastPL: { revenue: 1000, profit, items: [], capacity: [{ role: 'barista', line }] } });
const lossPT = catalogCardHtml(S, mk('part_time', -50));
assert.ok(lossPT.includes('About 202 h more, but this month is already losing money, so fix the month before you hire.'), 'part-time loss copy');
assert.ok(lossPT.includes('440 h of work this month, 238 h available'), 'numbers kept');
assert.ok(!lossPT.includes('so hire a barista'), 'no hire advice in a losing part-time month');
for (const [mode, profit] of [['part_time', 50], ['full_time', -50], ['full_time', 50]]) assert.ok(catalogCardHtml(S, mk(mode, profit)).includes('About 202 h more, so hire a barista.'), mode + ' ' + profit + ' unchanged');
/* The Next review paragraphs were replaced by the business desk, so the old source-text check is gone.
   test updated for the desk, not a fault fixed: the rendered next action is the copy under test.
   A losing month opens the costs, a profitable one opens the price list, and neither tells him to hire. */
const state = createNewLifeState({ country: 'usa', seed: 485 });
ensureExtendedState(state);
state.player.age = 30; state.year = 2026; state.money.cash = 1e8;
const opened = createBusiness(state, 'cafe', 'Copy test');
const biz = opened && opened.biz ? opened.biz : opened;
assert.ok(biz && biz.id, 'a cafe to look at');
const nextAction = (html) => (html.match(/<button class="bd-cta"[^>]*>[^<]*<\/button>/) || [])[0] || '';
for (const mode of ['part_time', 'full_time']) {
  for (const net of [-50, 50]) {
    biz.mode = mode;
    biz.lastPL = { year: 2026, month: 2, revenue: 1000, costs: 1000 - net, tax: 0, net };
    const cta = nextAction(renderBusinessWorkspace(state, biz, 'overview'));
    assert.ok(cta, `${mode} ${net}: the overview has its next action`);
    assert.ok(cta.includes(net < 0 ? 'data-area="money"' : 'data-area="products"'), `${mode} ${net}: opens ${net < 0 ? 'the costs' : 'the price list'}`);
    assert.ok(cta.includes(net < 0 ? 'Open the costs' : 'Open the price list'), `${mode} ${net}: says where it goes`);
    assert.ok(!/hire/i.test(cta), `${mode} ${net}: the next action does not tell him to hire`);
  }
}
console.log('w485 ok');
