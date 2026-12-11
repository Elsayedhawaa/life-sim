import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { runDiagnosticTestOrMed, syncPrescriptionLapses, prescriptionDeskRows } from '../src/systems/healthDirectorEngine.js';
import { renderPrescriptionDeskHtml, renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';

/* A filled course is one month. The record now says so (issued, expiry,
   condition, prescriber only if one is on record), the lapse is written
   once when the clock crosses expiry, the Medical desk shows it plainly
   with the refill, and an older save backfills without a journal claim. */
const hyp = (extra = {}) => ({ id: 'hypertension', label: 'Hypertension', managed: false, chronic: true, sinceYear: 2029, ...extra });
const mk = (conds = [hyp()]) => {
  const s = createNewLifeState({ country: 'gbr', seed: 77 });
  ensureExtendedState(s);
  s.player.age = 30; s.money.cash = 100000; s.year = 2030; s.month = 4;
  s.medical.conditions = conds;
  return s;
};
const lapseLines = (s) => s.journal.filter(j => /prescription.*has lapsed/.test(j.text));

// 1) fill writes the record; desk shows active with the refill due month
{
  const s = mk();
  assert.equal(renderPrescriptionDeskHtml(s), '', 'no record, no desk block');
  assert.ok(runDiagnosticTestOrMed(s, 'med', 'concor').ok);
  assert.equal(s.medical.prescriptions.length, 1, 'one record per fill, no phantom backfill');
  const r = s.medical.prescriptions[0];
  assert.equal(r.medId, 'concor');
  assert.deepEqual(r.conditionIds, ['hypertension']);
  assert.equal(r.issuedPeriod, 2030 * 12 + 4);
  assert.equal(r.expiryPeriod, 2030 * 12 + 5, 'expiry is the first month not covered');
  assert.equal(r.status, 'active');
  assert.equal(r.prescriber, null, 'no prescriber on record, none invented');
  assert.equal(s.medical.conditions[0].managed, true);
  assert.equal(s.medical.conditions[0].managedByPrescriptionId, r.id);
  const desk = renderPrescriptionDeskHtml(s);
  assert.ok(desk.includes('active, filled April 2030, covers April 2030. Refill due May 2030.'), desk);
  assert.ok(!desk.includes('Prescribed by'), 'no invented prescriber on the desk');
  assert.ok(renderMedicalAndSurgeriesSubtabHtml(s).includes('Prescriptions'), 'desk sits on the Medical subtab');
}

// 2) the lapse is a recorded transition: once, journalled once, un-manages
{
  const s = mk();
  runDiagnosticTestOrMed(s, 'med', 'concor');
  s.month = 5;
  assert.equal(syncPrescriptionLapses(s).length, 1);
  const r = s.medical.prescriptions[0];
  assert.equal(r.status, 'lapsed');
  assert.equal(r.lapsedPeriod, 2030 * 12 + 5);
  assert.equal(s.medical.conditions[0].managed, false, 'the one-month course no longer manages');
  assert.equal(lapseLines(s).length, 1);
  assert.ok(lapseLines(s)[0].text.includes('Concor (bisoprolol) prescription for Hypertension has lapsed'), lapseLines(s)[0].text);
  assert.equal(syncPrescriptionLapses(s).length, 0, 'second sync at the same clock writes nothing');
  assert.equal(lapseLines(s).length, 1, 'and journals nothing');
  const desk = renderPrescriptionDeskHtml(s);
  assert.ok(desk.includes('<strong>lapsed</strong>, filled April 2030, ran out before May 2030.'), desk);
  assert.ok(desk.includes('data-action="med-diag" data-kind="med" data-id="concor"'), 'refill reuses the pharmacy action');
  assert.ok(desk.includes('Refill ·'), desk);
}

// 3) refill is a new record; the lapsed one stays, marked renewed
{
  const s = mk();
  runDiagnosticTestOrMed(s, 'med', 'concor');
  s.month = 6; // two months on, no turn sync in between
  assert.ok(runDiagnosticTestOrMed(s, 'med', 'concor').ok, 'refill after lapse');
  assert.equal(s.medical.prescriptions.length, 2);
  const [old, fresh] = s.medical.prescriptions;
  assert.equal(old.status, 'lapsed', 'the refill wrote the crossed lapse first');
  assert.equal(old.renewedById, fresh.id);
  assert.equal(fresh.status, 'active');
  assert.equal(fresh.issuedPeriod, 2030 * 12 + 6);
  assert.equal(s.medical.conditions[0].managed, true);
  assert.equal(lapseLines(s).length, 1);
  assert.equal(prescriptionDeskRows(s).length, 1, 'desk shows the latest course per medicine');
  assert.equal(prescriptionDeskRows(s)[0].status, 'active');
}

// 4) a condition managed another way is never un-managed by a lapse
{
  const s = mk([hyp({ managed: true, treatmentStatus: 'treated' })]);
  runDiagnosticTestOrMed(s, 'med', 'concor');
  assert.equal(s.medical.conditions[0].managedByPrescriptionId, undefined, 'no provenance taken');
  s.month = 5;
  syncPrescriptionLapses(s);
  assert.equal(s.medical.conditions[0].managed, true, 'specialist-managed stays managed');
}

// 5) December course lapses in January, labels across the year boundary
{
  const s = mk();
  s.month = 12;
  runDiagnosticTestOrMed(s, 'med', 'concor');
  assert.ok(renderPrescriptionDeskHtml(s).includes('covers December 2030. Refill due January 2031.'));
  s.year = 2031; s.month = 1;
  syncPrescriptionLapses(s);
  assert.equal(s.medical.prescriptions[0].status, 'lapsed');
  assert.equal(s.medical.conditions[0].managed, false);
}

// 6) condition no longer on the record: lapse still recorded, no refill offered
{
  const s = mk();
  runDiagnosticTestOrMed(s, 'med', 'concor');
  s.medical.conditions = [];
  s.month = 5;
  syncPrescriptionLapses(s);
  assert.equal(lapseLines(s).length, 1);
  assert.ok(!lapseLines(s)[0].text.includes('Refill it'), 'no refill claim without a condition');
  const desk = renderPrescriptionDeskHtml(s);
  assert.ok(desk.includes('No matching condition on your record now'), desk);
  assert.ok(!desk.includes('Refill ·'), 'desk does not offer what the engine would refuse');
}

// 7) a prescriber on record is carried and shown
{
  const s = mk();
  s.medical.prescriber = { name: 'Dr. Example' };
  runDiagnosticTestOrMed(s, 'med', 'concor');
  assert.equal(s.medical.prescriptions[0].prescriber, 'Dr. Example');
  assert.ok(renderPrescriptionDeskHtml(s).includes('Prescribed by Dr. Example.'));
}

// 8) older save: backfilled lapsed, no journal claim, managed untouched
{
  const s = mk([hyp({ managed: true })]);
  delete s.medical.prescriptions;
  s.medical.servicePeriods = { med_concor: 2030 * 12 + 1 };
  s.medical.conditions[0].lastPrescriptionPeriod = 2030 * 12 + 1;
  ensureExtendedState(s);
  const journalBefore = s.journal.length;
  const desk = renderPrescriptionDeskHtml(s);
  assert.equal(s.medical.prescriptions.length, 1, 'backfilled from servicePeriods');
  const r = s.medical.prescriptions[0];
  assert.equal(r.backfilled, true);
  assert.equal(r.status, 'lapsed');
  assert.deepEqual(r.conditionIds, ['hypertension'], 'linked by lastPrescriptionPeriod');
  assert.ok(desk.includes('<strong>lapsed</strong>, filled January 2030'), desk);
  assert.ok(desk.includes('Refill ·'), 'refill offered on the desk');
  assert.equal(s.journal.length, journalBefore, 'no journal claim for a lapse before the record existed');
  assert.equal(s.medical.conditions[0].managed, true, 'provenance unknown in an old save, so managed is untouched');
  assert.equal(syncPrescriptionLapses(s).length, 0, 'already-lapsed backfill never journals');
  assert.equal(s.journal.length, journalBefore);
  assert.ok(runDiagnosticTestOrMed(s, 'med', 'concor').ok, 'refill from a backfilled record works');
  assert.equal(s.medical.prescriptions.length, 2);
  assert.equal(s.medical.prescriptions[0].renewedById, s.medical.prescriptions[1].id);
}

// 9) a refused fill writes no record and no lapse
{
  const s = mk();
  runDiagnosticTestOrMed(s, 'med', 'concor');
  const journalBefore = s.journal.length;
  assert.equal(runDiagnosticTestOrMed(s, 'med', 'concor').ok, false, 'same-month repeat refused');
  assert.equal(s.medical.prescriptions.length, 1);
  assert.equal(s.journal.length, journalBefore);
}

// 10) the real turn writes the lapse
{
  const s = mk();
  runDiagnosticTestOrMed(s, 'med', 'concor');
  advanceSingleTurn(s);
  assert.equal(s.month, 5);
  assert.equal(s.medical.prescriptions[0].status, 'lapsed', 'turn crossing expiry records the lapse');
  assert.equal(s.medical.conditions[0].managed, false);
  assert.equal(lapseLines(s).length, 1);
}

console.log('prescription lapse record: 10 cases pass');
