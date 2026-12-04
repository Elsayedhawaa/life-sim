// v670 - the Egyptian licence fee is the fee of the SAVE'S year. His play tester found a 2026 schedule (900 service fee,
// from 1 October 2026) converted into 1997 pounds and printed on a licence expiring in 1999: "Service fee 49.57 EGP".
// These pin the sourced schedule and the rule that a modern fee cannot appear in an old life.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { egyLicenceScheduleFor, egyLicenceCounterTotal, EGY_LICENCE_SCHEDULE } = await import('../src/data/egyptLicenceRenewal.js');
const { renderLicenceRenewalHtml } = await import('../src/ui/carDocuments.js');

/* the sourced schedule, oldest first */
assert.equal(egyLicenceScheduleFor(1983), null, 'no schedule is sourced before 1984');
assert.equal(egyLicenceScheduleFor(1984).serviceFee, 20, 'Law 147 of 1984: private licence 20 EGP');
assert.equal(egyLicenceScheduleFor(1997).serviceFee, 20, '1997 is the 1984 schedule');
assert.equal(egyLicenceScheduleFor(2018).serviceFee, 300, 'Law 153 of 2018: 300 EGP for a ten-year private licence');
assert.equal(egyLicenceScheduleFor(2026).serviceFee, 900, 'the 1 October 2026 schedule');
assert.equal(egyLicenceCounterTotal(1997), 20, 'counter total in 1997 is the fee alone: no taxes line is published for it');
assert.equal(egyLicenceCounterTotal(2026), 1530, '2026: 900 service fee plus 630 taxes');
assert.ok(EGY_LICENCE_SCHEDULE.every((e, i, a) => i === 0 || e.fromYear > a[i - 1].fromYear), 'the schedule is ordered');

const mk = (year) => { const S = createNewLifeState({ country: 'egy', seed: 11 }); ensureExtendedState(S); S.year = year; S.player.age = 30; return S; };

/* 1997: the fee of 1997, and no 2026 figure anywhere on the card */
const y97 = renderLicenceRenewalHtml(mk(1997));
assert.ok(y97.includes('20 EGP'), 'the 1997 card shows the 20 EGP fee');
assert.ok(!/900|630|1,530|49\.57|84\.27/.test(y97), 'no 2026 fee, tax or converted figure on a 1997 card: ' + y97.slice(0, 200));
assert.ok(y97.includes('4 October 1984'), 'the card says which schedule it is using, and from when');

/* 2018-2025: the 2018 schedule */
const y18 = renderLicenceRenewalHtml(mk(2018));
assert.ok(y18.includes('300 EGP') && !/900|630/.test(y18), 'the 2018 card shows 300 EGP and no 2026 line');

/* 2026: the modern schedule, all of it */
const y26 = renderLicenceRenewalHtml(mk(2026));
assert.ok(y26.includes('900 EGP') && y26.includes('630 EGP') && y26.includes('1,530 EGP'), 'the 2026 card shows the 2026 schedule');
assert.ok(y26.includes('300 EGP'), 'the medical exam line keeps its last published price in 2026');

/* a year before any sourced schedule shows no figure at all rather than a modern one */
const y80 = renderLicenceRenewalHtml(mk(1980));
assert.ok(!/EGP/.test(y80), 'no figure is printed for a year with no sourced schedule: ' + y80);
assert.ok(/No fee schedule is sourced for 1980/.test(y80), 'and the card says so');

console.log('v670 licence fee era: 1984 20 EGP, 2018 300 EGP, 2026 900+630, and no modern fee in an old life');
