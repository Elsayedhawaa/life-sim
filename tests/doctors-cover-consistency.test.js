// Doctors cover consistency: a minor's lab tests are free because of the
// under-18 rule, not because of insurance cover. The screen used to print
// "Health cover: None" over 36 buttons labelled "Covered" (Switzerland,
// 1998). The header label, the sentence under it and the ONE cover flag
// (S.medical.healthInsurance) must also agree, even on a stale save.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';
import { COUNTRIES } from '../src/data/countries.js';
import { V1_MED_TESTS } from '../src/data/megaCareerEduMedical.js';

function doctors(country, setup) {
  const S = createNewLifeState({ country, seed: 42 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 6; S.money.cash = 10000000;
  setup(S);
  const html = renderMedicalAndSurgeriesSubtabHtml(S);
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  return { S, html, text };
}
const count = (html, needle) => html.split(needle).length - 1;

assert.equal(V1_MED_TESTS.length, 36, 'the lab catalogue still holds 36 tests');
assert.equal(Object.keys(COUNTRIES).length, 18, 'the class is all 18 countries');

/* Every country, a minor with no cover: header None, every lab button
   says Free under 18, none says Covered, and the header explains both
   halves (routine care free, serious illness still charged in full). */
for (const id of Object.keys(COUNTRIES)) {
  const { html, text } = doctors(id, S => { S.player.age = 12; });
  assert.ok(text.includes('Health cover: None'), `${id} minor header says None`);
  assert.equal(count(html, '· Free under 18<'), 36, `${id} minor: all 36 lab buttons say Free under 18`);
  assert.equal(count(html, '· Covered<'), 0, `${id} minor: no lab button claims cover`);
  assert.ok(text.includes('checkups, lab tests and prescriptions are free while you are under 18'),
    `${id} minor header explains the free routine care`);
  assert.ok(text.includes('a serious illness is charged in full'),
    `${id} minor header keeps the serious-illness warning`);
}

/* Switzerland, an adult with no cover: labs are priced, nothing is
   free, and the header says None with the no-cover warning. */
{
  const { html, text } = doctors('che', S => { S.player.age = 30; });
  assert.ok(text.includes('Health cover: None'), 'che adult header says None');
  assert.equal(count(html, '· Free under 18<'), 0, 'che adult: no free-under-18 buttons');
  assert.equal(count(html, '· Covered<'), 0, 'che adult: no Covered buttons');
  assert.ok(!text.includes('free while you are under 18'), 'che adult: no minor wording');
  assert.ok(text.includes('no cover, a serious illness is charged in full'), 'che adult warning stands');
}

/* Switzerland, employed where cover is mandatory but the saved flag is
   stale: the label, the sentence and the ONE flag agree after render. */
{
  const { S, text } = doctors('che', S => {
    S.player.age = 30;
    S.career.employed = true;
    S.career.job = { title: 'Clerk', track: 'general', monthlyGross: 5000 };
    S.insurance.employerHealth = false;
    S.medical.healthInsurance = false;
  });
  assert.ok(text.includes('Health cover: Health insurance, through your employer'),
    'che employed header names the job cover');
  assert.ok(text.includes('your cover cuts treatment bills'), 'che employed sentence agrees with the label');
  assert.ok(!text.includes('no cover, a serious illness'), 'che employed: no contradicting warning');
  assert.equal(S.insurance.employerHealth, true, 'che employed: employer flag re-derived');
  assert.equal(S.medical.healthInsurance, true, 'che employed: the ONE cover flag is set');
}

/* A private policy with a stale derived flag: same agreement. */
{
  const { S, text } = doctors('che', S => {
    S.player.age = 30;
    S.insurance.health = true;
    S.medical.healthInsurance = false;
  });
  assert.ok(text.includes('Health cover: Private policy (you pay for it)'), 'che private header');
  assert.ok(text.includes('your cover cuts treatment bills'), 'che private sentence agrees');
  assert.equal(S.medical.healthInsurance, true, 'che private: the ONE cover flag is set');
}

/* Public system through a job (GBR) and no cover from a job (USA):
   label and sentence stay on the same side. */
{
  const gbr = doctors('gbr', S => {
    S.player.age = 30;
    S.career.employed = true;
    S.career.job = { title: 'Clerk', track: 'general', monthlyGross: 3000 };
  });
  assert.ok(gbr.text.includes('Health cover: Health cover, the public system'), 'gbr employed header');
  assert.ok(gbr.text.includes('your cover cuts treatment bills'), 'gbr employed sentence agrees');

  const usa = doctors('usa', S => {
    S.player.age = 30;
    S.career.employed = true;
    S.career.job = { title: 'Clerk', track: 'general', monthlyGross: 3000 };
  });
  assert.ok(usa.text.includes('Health cover: No cover from this job'), 'usa employed header');
  assert.ok(usa.text.includes('no cover, a serious illness is charged in full'), 'usa employed warning agrees');
  assert.equal(usa.S.medical.healthInsurance, false, 'usa employed: no cover flag invented');
}

console.log('doctors cover consistency: all cases pass');
