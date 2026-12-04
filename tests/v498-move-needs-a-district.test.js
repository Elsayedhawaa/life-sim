// A move panel that asks for a district does not let the move go through without one.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { renderBusinessPremisesSection, listCommercialPremises, businessMovePreview } from '../src/systems/businessPremises.js';

const s = createNewLifeState({ country: 'egy', seed: 624 });
ensureExtendedState(s);
s.year = 1997; s.month = 4; s.player.age = 34; s.money.cash = 5e6; s.city = 'Cairo';
const r = createBusiness(s, 'cafe', 'Cafe Test', { mode: 'full_time' });
const biz = r.biz || s.career.businesses.find(b => b.typeId === 'cafe');
computeBusinessMonthFull(s, biz); // settles a month so the district rows exist
biz.history = biz.history && biz.history.length ? biz.history : [{ fixture: 'a settled month, so the panel prices doors' }];
const unit = listCommercialPremises(s, biz.city, 'egy', 'egy', biz, null).find(u => u.unitId !== biz.premises.unitId && !u.district);
assert.ok(unit, 'a unit with no district of its own exists');
const confirmButton = (html) => { const m = /<button[^>]*data-action="biz-premises-move-confirm"[^>]*>/.exec(html); assert.ok(m, 'the panel offers the move'); return m[0]; };
const district = biz.premises.district;
biz.premises.district = null;

s.career._movePreview = { bizId: biz.id, unitId: unit.unitId, district: null };
const pv = businessMovePreview(s, biz, unit.unitId, null);
assert.ok(pv.needsDistrict && pv.districtRows.length > 0, 'precondition: no district picked and districts to pick from');
const none = renderBusinessPremisesSection(s, biz);
assert.ok(/ disabled/.test(confirmButton(none)), 'no district picked: the move button is disabled');
assert.ok(none.includes('Pick the district above to move.'), 'the panel says what is needed');
assert.ok(!none.includes('Place the shop on the Places tab'), 'the panel does not give a second, contradicting instruction');

const pick = pv.districtRows[0].district;
s.career._movePreview = { bizId: biz.id, unitId: unit.unitId, district: pick };
assert.ok(!/ disabled/.test(confirmButton(renderBusinessPremisesSection(s, biz))), 'a district picked: the move button is live');
biz.premises.district = district;
console.log('ok');
