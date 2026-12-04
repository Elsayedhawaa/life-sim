// A settled month that carries revenue but no door chain (every roastery, tech firm and builder in the save) must still
// price the move panel: the district rows, the last month's takings, the payroll, and the gate on the move button.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { renderBusinessPremisesSection, listCommercialPremises, businessMovePreview } from '../src/systems/businessPremises.js';

const s = createNewLifeState({ country: 'egy', seed: 631 });
ensureExtendedState(s);
s.year = 1997; s.month = 4; s.player.age = 34; s.money.cash = 5e6; s.city = 'Cairo';
const r = createBusiness(s, 'cafe', 'Cafe Test', { mode: 'full_time' });
const biz = r.biz || s.career.businesses.find(b => b.typeId === 'cafe');
computeBusinessMonthFull(s, biz);
biz.history = [{ fixture: 'a settled month' }];
/* the shape every roastery, tech firm and builder month has: revenue and wages, no chain and no items */
const revenue = Math.round(Number(biz.lastPL.revenue));
assert.ok(revenue > 0, 'the month settled with takings');
const chain = biz.lastPL.chain, items = biz.lastPL.items;
biz.lastPL.chain = null; biz.lastPL.items = null;

const unit = listCommercialPremises(s, biz.city, 'egy', 'egy', biz, null).find(u => u.unitId !== biz.premises.unitId && !u.district);
assert.ok(unit, 'a unit with no district of its own exists');
const confirmButton = (html) => { const m = /<button[^>]*data-action="biz-premises-move-confirm"[^>]*>/.exec(html); assert.ok(m, 'the panel offers the move'); return m[0]; };

s.career._movePreview = { bizId: biz.id, unitId: unit.unitId, district: null };
const pv = businessMovePreview(s, biz, unit.unitId, null);
assert.equal(pv.takingsNow, revenue, 'last month here is the revenue the save holds, not zero');
assert.ok(pv.districtRows.length > 0, 'a city with districts shows its rows even with no chain in the month');
assert.equal(pv.doorBasis, 'districts');
assert.ok(pv.payroll > 0, 'the payroll is the one the month charged');
const none = renderBusinessPremisesSection(s, biz);
assert.ok(/ disabled/.test(confirmButton(none)), 'no district picked: the move button is disabled');
assert.ok(none.includes('Pick the district above to move.'), 'the panel says what is needed');

const pick = pv.districtRows[0].district;
s.career._movePreview = { bizId: biz.id, unitId: unit.unitId, district: pick };
const picked = businessMovePreview(s, biz, unit.unitId, pick);
assert.equal(picked.district, pick);
assert.ok(picked.takingsThere > 0, 'a picked district prices the door there');
assert.ok(!/ disabled/.test(confirmButton(renderBusinessPremisesSection(s, biz))), 'a district picked: the move button is live');

/* a venture whose door no district prices: no picker, and the panel says why instead of asking for a pick it cannot take */
const t = createNewLifeState({ country: 'egy', seed: 632 });
ensureExtendedState(t);
t.year = 1997; t.month = 4; t.player.age = 34; t.money.cash = 5e6; t.city = 'Cairo';
const tr = createBusiness(t, 'tech_founder', 'Tech Test', { mode: 'full_time' });
if (tr.ok) {
  const tech = tr.biz || t.career.businesses.find(b => b.typeId === 'tech_founder');
  computeBusinessMonthFull(t, tech);
  tech.history = [{ fixture: 'a settled month' }];
  const tu = listCommercialPremises(t, tech.city, 'egy', 'egy', tech, null).find(u => u.unitId !== tech.premises.unitId);
  if (tu) {
    t.career._movePreview = { bizId: tech.id, unitId: tu.unitId, district: null };
    const tp = businessMovePreview(t, tech, tu.unitId, null);
    if (tp.districtRows.length === 0) {
      assert.equal(tp.doorBasis, 'no-ticket');
      const html = renderBusinessPremisesSection(t, tech);
      assert.ok(html.includes("its trade comes from its own customers"), 'the panel says why there is no picker');
      assert.ok(!/ disabled/.test(confirmButton(html)), 'nothing to pick, so nothing to block the move');
    }
  }
}
biz.lastPL.chain = chain; biz.lastPL.items = items;
console.log('ok w631 move panel without a chain');
