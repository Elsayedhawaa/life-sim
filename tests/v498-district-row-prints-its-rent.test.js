// Each district row carries its own rent, and rent + payroll + net reconcile with the takings it prints.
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
computeBusinessMonthFull(s, biz);
const unit = listCommercialPremises(s, biz.city, 'egy', 'egy', biz, null).find(u => u.unitId !== biz.premises.unitId && !u.district);
assert.ok(unit);
biz.premises.district = null;
s.career._movePreview = { bizId: biz.id, unitId: unit.unitId, district: null };
const pv = businessMovePreview(s, biz, unit.unitId, null);
assert.ok(pv.districtRows.length > 0);
const html = renderBusinessPremisesSection(s, biz);
assert.ok(!html.includes('wherever in'), 'no claim that the rent is one figure everywhere');
const fmt = (n) => Math.round(n).toLocaleString('en-US');
for (const row of pv.districtRows) {
  assert.equal(row.takings - row.rent - row.payroll, row.after, row.district + ': the net is takings less rent less payroll');
  assert.ok(html.includes('rent ') && html.includes(fmt(row.rent)), row.district + ': its rent is printed on its row');
}
console.log('ok');
