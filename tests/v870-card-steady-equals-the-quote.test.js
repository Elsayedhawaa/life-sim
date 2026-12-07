// v870 - THE CARD'S STEADY MONTH AND THE QUOTE'S STEADY MONTH ARE ONE NUMBER.
// History: the card's "Steady month" row and the district rows' forecast were two builds of the same projection. The card
// stepped the copy past the first month and restocked it to the standing order the shop itself keeps (v858); the rows settled
// forecastSteadyMonth on the shop exactly as it was created, carrying the opening cover. On the v668 fixture that was 42,508
// against 52,214 in Egypt and 18,832 against 18,926 in the USA for one cafe in one state.
// What this holds: the figure the card prints and the figure the quote gives for the same street are the same figure, on two
// countries, so the recipe cannot be built twice again. Not covered on purpose: the projection itself is the builder's; this
// only checks that both readers get the same one.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findVentureRow } from '../src/systems/businessEngine.js';
import { launchDistrictQuote, defaultLaunchStreet, steadyMonthForLaunch } from '../src/systems/businessPremises.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { cloneForPreview } from '../src/systems/businessMonthly.js';
import { renderLaunchScreen } from '../src/ui/businessScreens.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const numberIn = (text) => {
  const m = String(text || '').replace(/[\u2212]/g, '-').match(/-?[\d,]+/);
  return m ? Number(m[0].replace(/,/g, '')) : null;
};

for (const country of ['egy', 'usa']) {
  const S = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 5000000;
  const bp = findVentureRow(S, 'cafe');
  assert.ok(bp, `${country}: the cafe is on the ladder`);

  const html = renderLaunchScreen(S, bp, {});
  const printed = numberIn(((html.match(/Steady month[\s\S]{0,220}?bd-row-value">([^<]*)</) || [])[1] || ''));
  assert.ok(printed !== null, `${country}: the card prints a steady month`);

  /* the quote's own shop: the street the card names, the unit it quotes, run the way the card's headline runs it */
  const street = defaultLaunchStreet(S, 'cafe', S.city);
  const q = launchDistrictQuote(S, 'cafe', street, S.city);
  const S2 = cloneForPreview(S);
  const made = createBusiness(S2, 'cafe', 'Quote', { district: street, unitId: q.unitId, unitLabel: q.unit && q.unit.label, unitRent: q.rent, unitCondition: 90, mode: 'full_time', runBy: 'self' });
  assert.ok(made && made.biz, `${country}: the quote builds its shop`);
  const quoted = steadyMonthForLaunch(S2, made.biz);
  assert.ok(quoted, `${country}: the quote prices a steady month`);
  assert.equal(printed, Math.round(quoted.net),
    `${country}: the card prints ${printed}, the quote gives ${quoted.net} for the same shop on the same street`);
}
console.log('v870 card steady month = quote steady month');
