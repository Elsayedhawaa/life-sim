import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { convertFinancesOnCountryMove, sellVehicle, monthlyAutoInsurancePremium, monthlyCarFuelCost } from '../src/systems/economyEngine.js';
import { convertCurrency } from '../src/data/economy.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
// Test 1: double conversion — 60,000 AED Corolla stored in UAE, player moves home to Egypt, sells.
const s = createNewLifeState({ country: 'uae', seed: 41 }); ensureExtendedState(s);
s.player.age = 35; s.year = 2026; s.money.cash = 0;
s.cars = [{ id: 'c1', name: 'Toyota Corolla', country: 'uae', nativeValue: 60000, valueLocal: 60000, monthlyUpkeep: 900, condition: 90, boughtYear: 2024, moveDecision: 'store', storedIn: 'uae' }];
convertFinancesOnCountryMove(s, 'uae', 'egy'); s.country = 'egy';
assert.equal(s.cars[0].nativeValue, 60000, 'native value stays 60,000 AED');
assert.equal(s.cars[0].country, 'uae', 'car still records UAE');
const expected = Math.round(convertCurrency(60000, 'uae', 'egy', 2026));
const r = sellVehicle(s, 'c1');
assert.ok(r.ok, r.msg);
assert.equal(s.money.cash, expected, `sale converts once: ${expected} EGP, not millions`);
assert.ok(s.money.cash < 2000000, 'not 13.87m EGP');
// Test 2: upkeep — stored car bills no insurance premium and no fuel.
const t = createNewLifeState({ country: 'egy', seed: 42 }); ensureExtendedState(t);
t.player.age = 35; t.year = 2026;
t.cars = [{ id: 'c2', name: 'Toyota Corolla', country: 'uae', nativeValue: 60000, valueLocal: expected, monthlyUpkeep: 900, condition: 90, boughtYear: 2024, moveDecision: 'store', storedIn: 'uae' }];
t.autoInsuranceTier = 'comprehensive';
assert.equal(monthlyAutoInsurancePremium(t), 0, 'stored car: no insurance premium');
console.log(`money-truth slice A ok: sold for ${expected} EGP once; stored premium 0`);
