// Medical/visa desk text reads the record: pending lab results with their
// due month, plain gate reasons on locked screenings, active entry bans
// (country, until when, why), and the permit expiry/renewal window.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { runDiagnosticTestOrMed, deliverPendingMedicalResults, medicalPeriodLabel } = await import('../src/systems/healthDirectorEngine.js');
const { activeEntryBans, applyConsularTouristVisa } = await import('../src/systems/visaMigrationEngine.js');
const { renderMedicalAndSurgeriesSubtabHtml, renderWorldTabHtml } = await import('../src/ui/views.js');

/* period labels across the year boundary */
assert.equal(medicalPeriodLabel(2026 * 12 + 12), 'Dec 2026');
assert.equal(medicalPeriodLabel(2027 * 12 + 1), 'Jan 2027');

/* a lab test with a wait becomes a pending record, not an instant answer */
const s = createNewLifeState({ country: 'gbr', seed: 41 });
ensureExtendedState(s);
s.player.age = 30; s.player.gender = 'm'; s.money.cash = 100000;
s.year = 2026; s.month = 12;
s.medical.conditions = [{ id: 'leukemia', label: 'Leukemia', managed: false }];
const taken = runDiagnosticTestOrMed(s, 'test', 'cbc'); // waitMonths 1
assert.ok(taken.ok, taken.msg);
assert.match(taken.msg, /result expected Jan 2027/);
assert.equal(s.medical.pendingResults.length, 1);
assert.equal(s.medical.conditions[0].lastScreenedPeriod, undefined, 'not reviewed until the result lands');

/* booking the same test again while pending is refused, with the due month */
const cashBefore = s.money.cash;
const again = runDiagnosticTestOrMed(s, 'test', 'cbc');
assert.equal(again.ok, false);
assert.match(again.msg, /still pending, expected Jan 2027/);
assert.equal(s.money.cash, cashBefore, 'no second charge');

/* the Medical tab shows the pending result and the gate reasons */
let html = renderMedicalAndSurgeriesSubtabHtml(s);
assert.match(html, /Awaiting result: <strong>Complete Blood Count<\/strong>, sample taken Dec 2026, result expected <strong>Jan 2027<\/strong>/);
assert.match(html, /Result pending, expected Jan 2027/);
assert.match(html, /For women, does not apply to you/, 'sex-gated screening says why it is locked');

/* age gate in plain words (mammogram starts at 40) */
s.player.gender = 'f';
html = renderMedicalAndSurgeriesSubtabHtml(s);
assert.match(html, /Starts at age 40, you are 30/, 'age-gated screening says why it is locked');
s.player.gender = 'm';

/* delivery next month: journal line, review stamp, record cleared */
s.year = 2027; s.month = 1;
assert.equal(deliverPendingMedicalResults(s), 1);
assert.equal(s.medical.pendingResults.length, 0);
assert.equal(s.medical.conditions[0].lastScreenedPeriod, 2027 * 12 + 1);

/* entry bans: only active ones, with the recorded reason */
const v = createNewLifeState({ country: 'egy', seed: 7 });
ensureExtendedState(v);
v.player.age = 34; v.year = 2026; v.month = 6; v.money.cash = 500000;
v.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2034 }];
v.legal.entryBans = { gbr: 2031, usa: 2025 };
v.legal.entryBanReasons = { gbr: 'deportation after a failed appeal' };
assert.deepEqual(activeEntryBans(v), [{ country: 'gbr', untilYear: 2031, reason: 'deportation after a failed appeal' }]);

/* the consular desk refuses a banned country before taking any fee */
const vCash = v.money.cash;
const refused = applyConsularTouristVisa(v, 'uk_visitor');
assert.equal(refused.ok, false);
assert.match(refused.msg, /Entry ban: .* will not admit you until 2031 \(deportation after a failed appeal\)\. No fee taken\./);
assert.equal(v.money.cash, vCash);

/* permit expiry + renewal window on the passport desk */
v.legal.residency = { kind: 'work_visa', country: 'egy', permitName: 'Work Permit', expiresYear: 2027, expiresMonth: 3, yearsInCountryLegally: 3 };
html = renderWorldTabHtml(v, {});
assert.match(html, /Entry ban, .*you cannot come back until 2031 \(deportation after a failed appeal\)/);
assert.match(html, /expires March 2027/);
assert.match(html, /Renewal opens January 2027, two months before it ends/);
assert.match(html, /ENTRY BAN → 2031/);
assert.match(html, /Entry ban until 2031/);

/* inside the window the desk says renewal is open, with fee and years */
v.year = 2027; v.month = 2;
html = renderWorldTabHtml(v, {});
assert.match(html, /Renewal is open now/);
assert.match(html, /for 2 more years/);

console.log('medical-visa-desk-record-text ok: pending result Dec 2026 -> Jan 2027, gate reasons on locked screenings, entry ban gbr until 2031 with reason, renewal window Jan 2027 / open Feb 2027');
