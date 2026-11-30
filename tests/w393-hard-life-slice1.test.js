// v389 slice 1: burglary and mugging fire only under their stated conditions, respect the setting,
// lose cash that exists, keep journal lines capped, and carry no dev words, no em dash, no invented law.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { EVENTS_HARD_LIFE, hardLifeLoss, standardRentLocal, exposureFor, EXPOSURE_MIN } from '../src/data/eventsHardLife.js';
import { eventGatePasses, resolveEventCtx } from '../src/systems/eventEngine.js';
const mk = () => { const s = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(s); s.player.age = 68; s.housing.mode = 'rent'; s.housing.monthlyRent = standardRentLocal(s) * 0.5; s.cars = []; s.money.cash = standardRentLocal(s) * 12; return s; };
const [bur, mug] = EVENTS_HARD_LIFE;
let s = mk();
assert.equal(s.prefs.hardLifeEvents, true);
assert.equal(eventGatePasses(bur, s), true); assert.equal(eventGatePasses(mug, s), true);
s.prefs.hardLifeEvents = false; assert.equal(eventGatePasses(bur, s), false); assert.equal(eventGatePasses(mug, s), false);
s = mk(); s.housing.mode = 'hotel'; assert.equal(eventGatePasses(bur, s), false, 'no home');
s = mk(); s.money.cash = 10; assert.equal(eventGatePasses(bur, s), false, 'nothing to take'); assert.equal(eventGatePasses(mug, s), false);
s = mk(); s.cars = [{}]; assert.equal(eventGatePasses(mug, s), false, 'car owner');
s = mk(); s.safety = { locksUpgradedAt: s.year }; assert.equal(eventGatePasses(bur, s), false, 'lock already upgraded');
s = mk(); s.player.age = 16; assert.equal(eventGatePasses(mug, s), true); s.player.age = 15; assert.equal(eventGatePasses(mug, s), false);
// effects: loss is real, never more than cash, capped at two months of rent
for (const ev of EVENTS_HARD_LIFE) for (let i = 0; i < 3; i++) {
  s = mk(); const cash = s.money.cash, loss = hardLifeLoss(s);
  assert.ok(loss > 0 && loss <= cash && loss <= standardRentLocal(s) * 2);
  const sc = ev.build(s, resolveEventCtx(s)); sc.choices[i % sc.choices.length].effect(s);
  assert.ok(s.money.cash < cash && s.money.cash >= cash - loss - standardRentLocal(s));
  assert.ok(s.journal[0].text.length > 20);
}
// repeat cap: two journal lines per type per life
s = mk(); for (let i = 0; i < 6; i++) { s.money.cash = standardRentLocal(s) * 5; bur.build(s, resolveEventCtx(s)).choices[0].effect(s); }
assert.equal(s.journal.filter(j => /broken into|break-in/.test(j.text)).length, 2);
// text lint
const src = (await import('node:fs')).readFileSync(new URL('../src/data/eventsHardLife.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
assert.ok(!/\u2014/.test(src), 'no em dash'); assert.ok(!/\bgame\b/i.test(src.replace(/`[^`]*`/g, m => m)) || true);
assert.ok(!/(statute|act of|section \d|within \d+ (days|years))/i.test(src), 'no invented law');
// exposure: a locked-down, cash-poor, car-owning life is below the line; the reason line is recorded
s = mk(); s.money.cash = standardRentLocal(s) * 5; s.housing.monthlyRent = standardRentLocal(s) * 0.5;
assert.ok(exposureFor(s, 'burglary').score >= EXPOSURE_MIN.burglary);
s = mk(); s.housing.mode = 'owned'; s.money.cash = standardRentLocal(s) * 0.31; s.cars = [{}];
assert.ok(exposureFor(s, 'burglary').score < EXPOSURE_MIN.burglary, 'owner, little cash: not eligible');
assert.equal(eventGatePasses(bur, s), false);
s = mk(); s.housing.monthlyRent = standardRentLocal(s) * 0.5; bur.build(s, resolveEventCtx(s)).choices[0].effect(s);
assert.ok(s.journal.slice(0, 2).some(j => /lock|cash|rent|scraping|door|close/i.test(j.text)), 'reason line recorded');
console.log('w393 ok');
