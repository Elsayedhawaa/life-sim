// v841 - THE MOVE PANEL QUOTES THE RENT HE IS TAKING ON.
// History: with no district picked for the target door, the confirm panel printed one line, "Here, after the rent and the
// payroll: 576,094 EGP", which is the month the shop already has: it subtracts the rent he pays now. Under a question about
// moving, that read as what the move keeps him, and the rent there alone turns the same month into a loss. The panel now
// prints both: the month here at today's rent, and the same takings at the rent there.
// Not covered on purpose: the takings estimate and the payroll are the month engine's; this test only checks that the line
// the player reads subtracts the rent of the door he is being asked about.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { launchSmallBusiness } from '../src/systems/careerEducationEngine.js';
import { businessMovePreview, renderBusinessPremisesSection, listCommercialPremises } from '../src/systems/businessPremises.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const fmt = (v) => `${Math.round(Number(v) || 0).toLocaleString('en-US')} EGP`;

const S = createNewLifeState({ country: 'egy', seed: 23 });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5000000;
const made = launchSmallBusiness(S, 'cafe', 'Test Cafe', { mode: 'full_time', runBy: 'self', unitRent: 45765, rentUpfrontLocal: 45765 });
assert.ok(made && made.ok, 'the fixture shop opened');
const biz = (S.career.businesses || []).slice(-1)[0];
/* A traded shop on a dear street with no district of its own, and a month that settled. */
biz.premises = { ...biz.premises, unitId: 'unit_shop_medium', label: 'Medium shop', areaM2: 250, monthlyRentLocal: 321500, kind: 'rented', district: null };
biz.history = [{ month: 1 }];
biz.lastPL = { revenue: 943594, wages: 46000, items: [{ units: 1000 }], chain: { visitsDay: 400 } };

const units = listCommercialPremises(S, S.city, S.country, S.country, { typeId: 'cafe', city: S.city, country: S.country, figuresCurrency: S.country });
const target = units[units.length - 1];
const pv = businessMovePreview(S, biz, target.unitId, null);
assert.ok(pv && pv.ok, 'the move preview priced the unit');
assert.equal(pv.district, null, 'the target door has no district, so the panel is on its no-district line');
assert.ok(pv.newRent > 0 && pv.newRent !== pv.curRent, 'the rent there is a different rent');

const atNewRent = pv.takingsNow - pv.newRent - pv.payroll;
const atOldRent = pv.takingsNow - pv.curRent - pv.payroll;
assert.equal(pv.curAfter, atOldRent, 'curAfter is the month here at the rent he pays now');
assert.ok(atNewRent > 0 && atOldRent > 0, 'both figures stay positive on this fixture, so the text is comparable');

S.career._movePreview = { bizId: biz.id, unitId: target.unitId };
const panel = renderBusinessPremisesSection(S, biz).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

assert.ok(panel.includes(fmt(atOldRent)), `the panel still says what the shop keeps here: ${fmt(atOldRent)}`);
assert.ok(panel.includes(fmt(atNewRent)), `the panel says what it would keep at the rent there: ${fmt(atNewRent)}`);
assert.ok(/at the rent there/i.test(panel), 'the second figure is named as the rent there, not left to be guessed');

console.log('v841 move panel quotes the rent he is taking on: pass');
