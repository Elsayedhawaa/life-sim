// v528: a plan that discloses its down payment is charged that figure. The FHA plan said "3.5% down" and the
// charge and preview clamped it to 5%. One function (planDownPct) now owns the share for the label check, the preview and the charge.
import assert from 'node:assert/strict';
import { PAYMENT_PLANS, planDownPct } from '../src/data/megaRealEstate.js';

/* every plan whose label names a down payment is charged exactly that share */
let named = 0;
for (const p of PAYMENT_PLANS) {
  const m = /(\d+(?:\.\d+)?)% down/.exec(p.label || '');
  if (!m) continue;
  named++;
  assert.equal(planDownPct(p), Number(m[1]) / 100, `${p.id}: label says ${m[1]}% down, charged ${planDownPct(p) * 100}%`);
}
assert.ok(named >= 15, 'the labelled plans were found');
assert.equal(planDownPct(PAYMENT_PLANS.find(p => p.id === 'usa_fha_30')), 0.035, 'FHA is 3.5%');
/* a plan that discloses no figure keeps the default and is never below the 5% floor */
assert.equal(planDownPct({ years: 20 }), 0.10);
assert.ok(planDownPct({ years: 20, downPct: 0 }) >= 0.05);
assert.equal(planDownPct({ years: 0 }), 1);

/* the real purchase charges it */
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyCompoundOrDistrictUnit } from '../src/systems/completeLifeSystems.js';
import { COMPOUNDS_BY_COUNTRY, PROPERTY_UNITS } from '../src/data/megaRealEstate.js';
const paid = {};
for (const planId of ['usa_fha_30', 'usa_fixed_30']) {
  const S = createNewLifeState({ seed: 4, country: 'usa', birthYear: 1990, gender: 'm' }); ensureExtendedState(S);
  S.year = 2024; S.player.age = 34; S.finance = S.finance || {}; S.money.cash = 1e9;
  const dev = (COMPOUNDS_BY_COUNTRY.usa || [])[0];
  const unit = PROPERTY_UNITS.find(u => !u.countries || u.countries.includes('usa'));
  const before = S.money.cash;
  const r = buyCompoundOrDistrictUnit(S, { country: 'usa', devId: dev?.id, unitId: unit.id, planId });
  assert.ok(r.ok, `${planId}: ${r.msg}`);
  const prop = S.housing.properties.at(-1);
  paid[planId] = before - S.money.cash;
}
/* same unit, same price: FHA's cash down is 3.5/20 of the conventional plan's 20% down (a 5% clamp would make it 5/20) */
assert.ok(Math.abs(paid.usa_fha_30 / paid.usa_fixed_30 - 0.035 / 0.20) < 0.001, `FHA charged ${paid.usa_fha_30} against ${paid.usa_fixed_30}`);
console.log('v528 ok', named);
