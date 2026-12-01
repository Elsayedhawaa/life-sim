// w466 (v466): Egypt class-B first licence was 2,800 EGP (2026), about 2.2x the reported real total
// (about 1,140 to 1,500; itemised about 1,260). Now 1,250 with its sources. The other classes were not verified and must not move.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAR_LICENCE_RULES } from '../src/data/megaCarsAndShop.js';
import { eraLocalCost } from '../src/data/economy.js';
const egy = CAR_LICENCE_RULES.egy;
assert.equal(egy.costs.B, 1250, 'egy B fee');
assert.ok(egy.costs.B >= 1140 && egy.costs.B <= 1500, 'inside the reported range');
assert.ok(Array.isArray(egy.src?.B) && egy.src.B.length >= 3 && egy.src.B.every(u => /^https:\/\//.test(u)), 'sources recorded');
assert.deepEqual({ A: egy.costs.A, C: egy.costs.C, D: egy.costs.D, taxi: egy.costs.taxi, intl: egy.costs.intl }, { A: 3200, C: 6500, D: 8000, taxi: 4500, intl: 1200 }, 'unverified classes unchanged');
assert.equal(Math.round(eraLocalCost(egy.costs.B, 'egy', 2026)), 1250, '2026 is the anchor');
assert.ok(eraLocalCost(egy.costs.B, 'egy', 2033) > eraLocalCost(egy.costs.B, 'egy', 2026), 'era scaling still moves the fee up with the years');
assert.ok(eraLocalCost(egy.costs.B, 'egy', 2005) < eraLocalCost(egy.costs.B, 'egy', 2026), 'and down for earlier years');
const views = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(!views.includes('TEST FEE') && views.includes('LICENCE FEE'), 'card label says licence fee');
console.log('w466 ok');
