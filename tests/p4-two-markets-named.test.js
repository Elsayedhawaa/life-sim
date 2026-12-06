// P4 item 9 (play tester, May 1998 save): the villa's card said "strong housing market (+7% real)" while the panel under it said
// "Market Falling (×0.88)". Both numbers are right about different things - the home's value follows Egypt's house prices, which rose
// 7% real in 1998, while the rent cycle sits 12% below its baseline - but one word for two numbers reads as a contradiction.
// The words now name their subject: house prices on the value, rents on the rent.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { marketStateFor } from '../src/systems/propertyLandlord.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
S.housing.properties = [{
  id: 'prop_1751', name: 'Custom-Built Villa', shape: 'villa', country: 'egy', valueLocal: 13056469, nativeValue: 13056469, valueBaseLocal: 9000000,
  rentedOut: true, tenantMode: 'long_term', conditionPct: 85, nativeMonthlyRent: 73513,
  /* the label as his save carries it, written by an older build */
  lastMarketChange: { year: 1998, realChange: 0.07, label: 'strong housing market' },
  landlord: { tenant: { personId: 'p_karim', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad', monthlyIncomeLocal: 112069, reliability: 48, relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: 446698, jobLost: false, eviction: null, graceMonthsLeft: 0 }, deposit: { months: 2, amountLocal: 140086, held: true }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false }, damage: [], pendingMoves: [] }
}];
S.people.p_karim = { id: 'p_karim', firstName: 'Karim', lastName: 'Soliman', fullName: 'Karim Soliman', alive: true, age: 40, career: { employer: 'Dar Al Fouad', jobTitle: 'Nurse', monthlyIncomeNative: 112069 } };

/* The card names house prices, and it derives them from the number it stores, so a save written by an older build reads right now. */
const card = strip(renderRealEstateTabHtml(S, {}));
assert.match(card, /house prices strong \(\+7% real\)/, 'the property card says which prices moved: ' + card.slice(0, 400));
assert.ok(!/strong housing market/.test(card), 'and no longer calls it the housing market');

/* The panel names rents, on the same screen. */
const panel = strip(renderLandlordSectionHtml(S, S.housing.properties[0]));
const mk = marketStateFor(S, 'egy');
assert.ok(mk.rentIndex !== 1, 'the Egypt rent cycle is off its baseline in this year: ' + mk.rentIndex);
/* v676aq - the cycle is said as rents with its effect, never as a bare multiplier: "Rents falling: 12% below the baseline". */
assert.match(panel, new RegExp(`Rents ${mk.state === 'falling' ? 'falling' : mk.state === 'rising' ? 'rising' : 'steady'}`), 'the panel calls the rent cycle rents: ' + panel.slice(0, 600));
assert.ok(!/×\s*\d/.test(panel), 'no bare multiplier on the panel: ' + panel.slice(0, 600));
assert.ok(!panel.includes(`Market ${mk.label}`), 'and no longer calls it the market');
/* v676dm - the note names the scale and the market in words: "its condition, 85 out of 100, and the fall in rents are already
   reflected in that rent". */
assert.ok(panel.includes('the fall in rents are already reflected in that rent'), 'the lease line names what is already in the rent: ' + panel.slice(0, 900));
assert.ok(!/falling market|rising market/.test(panel), 'and no longer says "the falling market"');
