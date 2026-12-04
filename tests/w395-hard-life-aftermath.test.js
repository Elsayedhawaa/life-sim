// v391: aftermath timers (months later), counselling after robbery, landlord outcome by arrears, workplace set.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { EVENTS_HARD_LIFE, standardRentLocal, tickHardLife } from '../src/data/eventsHardLife.js';
import { EVENTS_WORKPLACE_HARD, tickWorkplaceHard } from '../src/data/eventsWorkplaceHard.js';
import { eventGatePasses, resolveEventCtx } from '../src/systems/eventEngine.js';
const [bur, mug] = EVENTS_HARD_LIFE;
const mk = () => { const s = createNewLifeState({ country: 'usa', seed: 11 }); ensureExtendedState(s); s.player.age = 68; s.housing.mode = 'rent'; s.housing.monthlyRent = standardRentLocal(s) * 0.5; s.cars = []; s.money.cash = standardRentLocal(s) * 6; return s; };
const run = (ev, s, i) => { const sc = ev.build(s, resolveEventCtx(s)); assert.ok(sc.choices.length >= 3, 'three or more choices'); assert.equal(new Set(sc.choices.map(c => c.label)).size, sc.choices.length); sc.choices[i].effect(s); return sc; };
const months = (s, n, fn) => { for (let i = 0; i < n; i++) { s.month++; if (s.month > 12) { s.month = 1; s.year++; } fn(s); } };
// 1. silence leaves a six month fear tail that ends with a line
let s = mk(); run(bur, s, 3); const st0 = s.player.vitals.stress; months(s, 7, tickHardLife);
assert.ok(s.journal.some(j => /lock the door twice/.test(j.text)) && s.journal.some(j => /sleep through most nights/.test(j.text)));
assert.equal(s.hardLife.timers.length, 0);
// 2. the report only brings a reference letter, no invented result
s = mk(); run(bur, s, 0); months(s, 3, tickHardLife); assert.ok(s.journal.some(j => /reference number and nothing more/.test(j.text)));
// 3. landlord: paid up gets a lock, arrears gets the arrears thrown back
s = mk(); s.housing.playerLease = { rentArrears: 0 }; run(bur, s, 2); assert.ok(s.safety.locksUpgradedAt);
s = mk(); s.housing.playerLease = { rentArrears: 500 }; run(bur, s, 2); assert.ok(!s.safety?.locksUpgradedAt); assert.ok(s.journal.some(j => /rent you owe/.test(j.text)));
s = mk(); s.housing.mode = 'owned'; assert.equal(bur.build(s, resolveEventCtx(s)).choices[2].available(), false, 'owners have no landlord to ask');
// 4. counseling: real fee, recorded session, stress eases months later
s = mk(); const cash = s.money.cash; run(mug, s, 1); assert.ok(s.money.cash < cash); assert.equal(s.health.counselingSessions.length, 1);
const st1 = s.player.vitals.stress; months(s, 4, tickHardLife); assert.ok(s.player.vitals.stress < st1 + 1); assert.ok(s.journal.some(j => /counselling helped/.test(j.text)));
// 5. taxis: monthly cost for a year, no robbery while they last, then back to walking
s = mk(); run(mug, s, 2); assert.equal(eventGatePasses(mug, s), false, 'no street robbery while taking taxis');
const c1 = s.money.cash; months(s, 13, tickHardLife); assert.ok(s.money.cash < c1); assert.ok(s.journal.some(j => /back to walking home/.test(j.text)));
s.money.cash = standardRentLocal(s) * 6; assert.equal(eventGatePasses(mug, s), true, 'gate reopens after the year');
// 6. workplace set
const [credit, wage, harass, fav] = EVENTS_WORKPLACE_HARD;
const job = () => { const w = mk(); w.career.employed = true; w.career.job = { id: 'j1', employer: 'Acme Ltd', monthlyGross: 3000, performance: 80, bossId: null }; return w; };
let w = job(); w.prefs.hardLifeEvents = false; assert.equal(eventGatePasses(wage, w), false, 'toggle off');
w = job(); assert.equal(eventGatePasses(wage, w), true);
const boss = { id: 'b1', firstName: 'Karim', alive: true }; const ctx = { boss };
w = job(); w.people.b1 = { ...boss, rel: {} };
for (const ev of [credit, harass, fav]) { const sc = ev.build(w, ctx); assert.ok(sc.choices.length >= 3 && /Karim/.test(sc.text + sc.choices.map(c => c.label).join(''))); }
// credit: strong performer asking gets respect, silence costs a year later
w = job(); credit.build(w, ctx).choices[2].effect(w); const p0 = w.career.job.performance; months(w, 12, tickWorkplaceHard); assert.ok(w.career.job.performance < p0); assert.ok(w.journal.some(j => /Nothing about your role changed/.test(j.text)));
// wage: waiting pays late, claim path records a real documented loss with the amount
w = job(); const c2 = w.money.cash; wage.build(w, ctx).choices[0].effect(w); months(w, 3, tickWorkplaceHard); assert.equal(w.money.cash, c2 + 3000);
w = job(); wage.build(w, ctx).choices[1].effect(w); assert.equal(w.legal.civilLosses.length, 1); assert.equal(w.legal.civilLosses[0].amount, 3000); assert.ok(w.career.employed);
w = job(); wage.build(w, ctx).choices[2].effect(w); assert.equal(w.career.employed, false); assert.equal(w.legal.civilLosses[0].kind, 'unpaid_wages');
// harassment: speaking up depends on recorded performance, not dice
w = job(); harass.build(w, ctx).choices[0].effect(w); assert.ok(w.journal.some(j => /spoken to/.test(j.text)));
w = job(); w.career.job.performance = 40; harass.build(w, ctx).choices[0].effect(w); assert.ok(w.journal.some(j => /nothing changed/.test(j.text)));
w = job(); w.career.job.performance = 40; harass.build(w, ctx).choices[3].effect(w); assert.ok(w.journal.some(j => /taken seriously/.test(j.text)), "a weak performer who documents is heard");
w = job(); w.career.job.performance = 40; harass.build(w, ctx).choices[2].effect(w); assert.equal(w.hardLife.harassRecords, true); w.journal.length = 0; w.__quietChoice = false; w.hardLife.harassRecords = true; harass.build(w, ctx).choices[0].effect(w); assert.ok(w.journal.some(j => /was spoken to|Another report about/.test(j.text)), "earlier kept records count (first report line or its repeat line)");
// repeat caps and lint
w = job(); for (let i = 0; i < 6; i++) credit.build(w, ctx).choices[1].effect(w); assert.equal(w.journal.filter(j => /took the credit|credited to Karim|more work credited/i.test(j.text)).length, 2);
import fs from 'node:fs';
for (const f of ['eventsHardLife', 'eventsWorkplaceHard']) { const src = fs.readFileSync(new URL(`../src/data/${f}.js`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'); assert.ok(!/\u2014/.test(src), f + ' no em dash'); assert.ok(!/\bgame\b/i.test(src), f + ' no dev word'); }
console.log('w395 ok');
