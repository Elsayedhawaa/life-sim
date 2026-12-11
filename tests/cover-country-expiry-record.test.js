// Cover flags carry a country/expiry record, and the medical desk and
// illness pricing read that record. A policy for another country, or one
// past its term, must not silently pay; renewal and lapse are recorded
// once; older saves derive only from what the save holds.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';
import { healthCoverHere, syncHealthCoverRecords, coverPeriodOf } from '../src/systems/healthCover.js';
import { toggleInsurancePolicy } from '../src/systems/completeLifeSystems.js';
import { treatmentCostLocal } from '../src/systems/mortalityModel.js';
import { COUNTRIES } from '../src/data/countries.js';

assert.equal(Object.keys(COUNTRIES).length, 18, 'the class is all 18 countries');

function life(country, setup = () => {}) {
  const S = createNewLifeState({ country, seed: 42 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 34; S.money.cash = 10000000;
  setup(S);
  return S;
}
const desk = (S) => renderMedicalAndSurgeriesSubtabHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const journalCount = (S, re) => (S.journal || []).filter(e => re.test(e.text || e.label || '')).length;
const cond = { id: 'test_cond', treatmentUsd2026: 10000 };

/* Bought in Egypt: record carries country/start/expiry/source/scope, desk
   names them, pricing pays the private quarter. */
{
  const S = life('egy');
  const full = treatmentCostLocal(S, cond, 'private');
  const res = toggleInsurancePolicy(S, 'health');
  assert.equal(res.ok, true, res.msg);
  const rec = S.insurance.coverRecords.find(r => r.source === 'bought');
  assert.ok(rec, 'bought record exists');
  assert.equal(rec.country, 'egy');
  assert.equal(rec.startPeriod, coverPeriodOf(S));
  assert.equal(rec.expiryPeriod, rec.startPeriod + 12);
  assert.equal(rec.scope, 'private');
  assert.equal(rec.status, 'active');
  assert.equal(S.medical.healthInsurance, true, 'mirror flag: cover pays here');
  assert.ok(Math.abs(treatmentCostLocal(S, cond, 'private') - full * 0.25) <= 1, 'private quarter while in term, in country');
  const text = desk(S);
  assert.ok(text.includes('Health cover: Private policy (you pay for it), Egypt, covers through May 2027'), `desk names country and term: ${text.slice(text.indexOf('Health cover'), text.indexOf('Health cover') + 160)}`);

  /* Move to the USA: the Egypt policy does not pay, desk says so plainly,
     and the mirror flag drops instead of silently covering. */
  S.country = 'usa';
  assert.equal(healthCoverHere(S).best, null, 'wrong-country policy does not pay');
  assert.equal(S.medical.healthInsurance, false, 'mirror flag drops abroad');
  assert.ok(Math.abs(treatmentCostLocal(S, cond, 'private') - treatmentCostLocal(life('usa'), cond, 'private')) <= 1, 'full price abroad');
  const abroad = desk(S);
  assert.ok(abroad.includes('but it does not pay in United States'), 'desk names the wrong country plainly');
  assert.ok(abroad.includes('no cover, a serious illness is charged in full'), 'desk warning agrees with pricing');

  /* Pressing the toggle abroad replaces it with a USA policy. */
  toggleInsurancePolicy(S, 'health');
  const now = healthCoverHere(S).best;
  assert.equal(now?.source, 'bought'); assert.equal(now?.country, 'usa');
  assert.equal(rec.status, 'cancelled', 'old Egypt policy cancelled, not left paying');
}

/* Renewal at expiry, in country: recorded once, journalled once, and a
   second sync at the same clock does nothing. */
{
  const S = life('egy');
  toggleInsurancePolicy(S, 'health');
  const rec = S.insurance.coverRecords[0];
  S.year = 2027; S.month = 6; // expiry month
  syncHealthCoverRecords(S);
  assert.equal(rec.status, 'active');
  assert.equal(rec.renewals, 1);
  assert.equal(rec.expiryPeriod, rec.startPeriod + 24);
  assert.equal(journalCount(S, /private health policy renewed/), 1, 'renewal journalled once');
  syncHealthCoverRecords(S); syncHealthCoverRecords(S);
  assert.equal(rec.renewals, 1, 'no double renewal');
  assert.equal(journalCount(S, /private health policy renewed/), 1, 'no double journal');
  assert.equal(S.medical.healthInsurance, true);
}

/* Lapse at expiry, abroad: recorded once, flag off, full price, desk
   names the lapse. */
{
  const S = life('egy');
  toggleInsurancePolicy(S, 'health');
  const rec = S.insurance.coverRecords[0];
  S.country = 'usa'; S.year = 2027; S.month = 7;
  syncHealthCoverRecords(S);
  assert.equal(rec.status, 'lapsed');
  assert.equal(rec.lapsedPeriod, rec.expiryPeriod);
  assert.equal(S.insurance.health, false, 'lapsed policy flag off');
  assert.equal(journalCount(S, /private health policy in Egypt has lapsed/), 1, 'lapse journalled once');
  syncHealthCoverRecords(S);
  assert.equal(journalCount(S, /has lapsed/), 1, 'lapse not re-journalled');
  const text = desk(S);
  assert.ok(text.includes('private policy in Egypt lapsed in Jun 2027'), 'desk names the lapse');
  assert.ok(text.includes('no cover, a serious illness is charged in full'));
}

/* Work cover: mandatory country job creates a work record; losing the job
   lapses it once. Public cover through a UK job is unchanged; an Egypt
   job (limited) and a USA job (typical) still invent no cover. */
{
  const job = { title: 'Clerk', track: 'general', monthlyGross: 5000 };
  const che = life('che', S => { S.career.employed = true; S.career.job = job; });
  const full = treatmentCostLocal(life('che'), cond, 'private');
  assert.ok(Math.abs(treatmentCostLocal(che, cond, 'private') - full * 0.55) <= 1, 'work cover: 45% off');
  const rec = che.insurance.coverRecords.find(r => r.source === 'work');
  assert.ok(rec && rec.country === 'che' && rec.scope === 'standard', 'work record with country and scope');
  assert.ok(desk(che).includes('Switzerland, covers through May 2027'), 'desk names work cover country and term');
  che.career.employed = false; che.career.job = null;
  syncHealthCoverRecords(che);
  assert.equal(rec.status, 'lapsed', 'job loss lapses work cover');
  assert.equal(che.medical.healthInsurance, false);
  assert.equal(journalCount(che, /health cover through your employer in Switzerland has lapsed/), 1);
  syncHealthCoverRecords(che);
  assert.equal(journalCount(che, /has lapsed/), 1, 'work lapse recorded once');

  const gbr = life('gbr', S => { S.career.employed = true; S.career.job = job; });
  assert.equal(healthCoverHere(gbr).best?.source, 'public', 'UK public cover through a job, unchanged');
  assert.ok(desk(gbr).includes('Health cover: Health cover, the public system, United Kingdom, covers through May 2027'), 'desk names public cover country and term');

  for (const id of ['egy', 'usa']) {
    const S = life(id, s => { s.career.employed = true; s.career.job = job; });
    assert.equal(healthCoverHere(S).best, null, `${id} job invents no cover`);
    assert.equal(S.insurance.coverRecords.length, 0, `${id}: no record invented`);
  }
  const gbrNoJob = life('gbr');
  assert.equal(healthCoverHere(gbrNoJob).best, null, 'UK without the job: eligibility unchanged, no cover invented');
}

/* Older saves: flags backfill only from what the save holds. */
{
  const bought = life('egy', S => { S.insurance.health = true; S.medical.healthInsurance = true; });
  const rec = healthCoverHere(bought).best;
  assert.equal(rec?.source, 'bought'); assert.equal(rec?.country, 'egy'); assert.equal(rec?.backfilled, true);

  const staleEmployer = life('usa', S => {
    S.career.employed = true; S.career.job = { title: 'Clerk', track: 'general', monthlyGross: 3000 };
    S.insurance.employerHealth = true; S.medical.healthInsurance = true;
  });
  assert.equal(healthCoverHere(staleEmployer).best, null, 'stale employer flag in a typical-cover country invents nothing');
  assert.equal(staleEmployer.medical.healthInsurance, false);

  const loneFlag = life('egy', S => { S.medical.healthInsurance = true; });
  assert.equal(healthCoverHere(loneFlag).best, null, 'a lone cover flag with no source invents no cover');
  assert.equal(loneFlag.insurance.coverRecords.length, 0);
  assert.equal(loneFlag.medical.healthInsurance, false, 'lone flag re-derived away');
}

/* The lapse and renewal lines are capped at three sayings per source and
   country: job churn and yearly renewals still flip and renew the record
   every time, they just stop printing the same sentence. */
{
  const job = { title: 'Clerk', track: 'general', monthlyGross: 5000 };
  const che = life('che');
  for (let i = 0; i < 5; i++) {
    che.career.employed = true; che.career.job = job; che.month += 1;
    syncHealthCoverRecords(che);
    che.career.employed = false; che.career.job = null; che.month += 1;
    syncHealthCoverRecords(che);
  }
  assert.equal(che.insurance.coverRecords.filter(r => r.status === 'lapsed').length, 5, 'every job loss still lapses its record');
  assert.equal(journalCount(che, /health cover through your employer in Switzerland has lapsed/), 3, 'lapse line capped at three sayings');

  const egy = life('egy');
  toggleInsurancePolicy(egy, 'health');
  const rec = egy.insurance.coverRecords[0];
  for (let y = 2027; y <= 2031; y++) { egy.year = y; egy.month = 6; syncHealthCoverRecords(egy); }
  assert.equal(rec.renewals, 5, 'every year still renews the policy');
  assert.equal(rec.status, 'active');
  assert.equal(journalCount(egy, /private health policy renewed/), 3, 'renewal line capped at three sayings');
}

console.log('cover country/expiry record: all cases pass');
