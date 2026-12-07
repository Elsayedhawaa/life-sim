import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateBusinessLaunch, findVentureRow } from '../src/systems/businessEngine.js';
import { launchDistrictQuote } from '../src/systems/businessPremises.js';
import { launchPreviewMonth, startRowFacts } from '../src/ui/businessScreens.js';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

const source = readFileSync(new URL('../src/ui/businessScreens.js', import.meta.url), 'utf8');
assert.ok(!/function projectMonth/.test(source), 'the second pricer is gone');

for (const id of ['cafe', 'restaurant', 'bakery', 'salon', 'gym', 'retail', 'retail_shop', 'bookstore', 'fruit_stall']) {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e12; S.city = 'Cairo';
  const bp = findVentureRow(S, id);
  const uiState = { [`bizLaunchDistrict_${id}`]: 'Heliopolis', [`bizLaunchUnit_${id}`]: 'comm_shop' };
  const start = startRowFacts(S, bp, evaluateBusinessLaunch(S, bp), uiState).first;
  const quote = launchDistrictQuote(S, id, 'Heliopolis', 'Cairo', null, 'comm_shop');
  const card = launchPreviewMonth(S, id, 'Heliopolis', {
    mode: 'full_time', runBy: 'self', unitId: 'comm_shop',
    unitRent: quote.rent, unitLabel: quote.unit && quote.unit.label, unitCondition: 90
  }).pl;
  for (const field of ['revenue', 'wages', 'costs', 'net']) {
    assert.equal(Math.round(start[field]), Math.round(card[field]), `${id} ${field}: Start row ${start[field]}, launch card ${card[field]}`);
  }
}
console.log('PASS one-pricer-per-business');
