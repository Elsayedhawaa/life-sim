/* Weak21 slice A: citizenship / naturalisation / dual nationality /
   tax residence. Whole sentences and exact figures the player sees.
   Before this slice residence years alone granted a passport: no
   language, no income, no good-character check, and dual nationality
   kept even where the modelled law forbids it. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const { NATURALISATION_LAW, SKILLED_MIGRATION_RULES } = await import('../src/data/visasAndMarriage.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const resident = (country, months, opts = {}) => {
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: opts.seed ?? 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.money.cash = 5000000; S.country = country;
  S.legal.citizenships = opts.citizenships ?? ['egy'];
  S.legal.residency = { kind: opts.kind ?? 'work_visa', country, permitName: 'Residence permit', legalMonths: months, studentMonths: 0, expiresYear: 2030 };
  S.legal.passports = (opts.citizenships ?? ['egy']).map(c => ({ country: c, issuedYear: 2023, expiresYear: 2030 }));
  if (opts.languages) S.education.languages = opts.languages;
  if (opts.employed) { S.career.employed = true; S.career.job = { employer: 'Test BV', title: 'Analyst', monthlyGross: 4000 }; }
  return S;
};

/* 1. The law table covers exactly the 18 playable countries. */
{
  assert.deepEqual(Object.keys(NATURALISATION_LAW).sort(), Object.keys(SKILLED_MIGRATION_RULES).sort(),
    'naturalisation law covers the same 18 countries as the migration rules');
  assert.equal(Object.keys(NATURALISATION_LAW).length, 18, '18 countries, no more');
  for (const [c, law] of Object.entries(NATURALISATION_LAW))
    assert.equal(law.modelled, true, `${c} naturalisation figures are labelled modelled`);
  assert.equal(visa.naturalisationLawFor('nld', 2025, 6).dual, 'renounce', 'Netherlands route requires renouncing (modelled)');
  assert.equal(visa.naturalisationLawFor('jpn', 2025, 6).dual, 'renounce', 'Japan route requires renouncing (modelled)');
  assert.equal(visa.naturalisationLawFor('ind', 2025, 6).dual, 'renounce', 'India route requires renouncing (modelled)');
  assert.equal(visa.naturalisationLawFor('sgp', 2025, 6).dual, 'renounce', 'Singapore route requires renouncing (modelled)');
  assert.equal(visa.naturalisationLawFor('sau', 2025, 6).dual, 'no_route', 'Saudi Arabia has no citizenship-by-residence route');
  assert.equal(visa.naturalisationLawFor('uae', 2025, 6).dual, 'no_route', 'UAE has no citizenship-by-residence route');
  assert.equal(visa.naturalisationLawFor('deu', 2010, 6).dual, 'renounce', 'Germany before July 2024 required renouncing');
  assert.equal(visa.naturalisationLawFor('deu', 2024, 6).dual, 'renounce', 'Germany in June 2024 still required renouncing');
  assert.equal(visa.naturalisationLawFor('deu', 2024, 7).dual, 'allowed', 'Germany from July 2024 allows dual nationality');
}

/* 2. Residence years alone no longer grant: language, record, income, age. */
{
  const nl = resident('nld', 60);
  const e = visa.citizenshipEligibility(nl);
  assert.equal(e.ok, false, 'five counted years with no Dutch is not eligible');
  assert.equal(e.reason, 'Dutch citizenship needs Dutch at A2 level. Your recorded Dutch is 0/100 and the route asks for 35/100, so learn the language first.');
  assert.equal(visa.applyCitizenship(nl).ok, false, 'applying anyway is refused');
  assert.equal(nl.money.cash, 5000000, 'a refused application charges nothing');

  const jp = resident('jpn', 120, { languages: ['Arabic', 'Japanese (B2)'], employed: true });
  jp.legal.criminalRecord = true;
  assert.equal(visa.citizenshipEligibility(jp).reason,
    'A criminal record bars naturalisation here on good-character grounds. The residence years still count, but no application is taken while the record stands.');

  const de = resident('deu', 60, { languages: ['Arabic', 'German (B2)'] });
  assert.equal(visa.citizenshipEligibility(de).reason,
    'German citizenship asks you to support yourself. You have no job or business income on the record, so the application waits until you do.');
  de.career.employed = true; de.career.job = { employer: 'Test GmbH', title: 'Analyst', monthlyGross: 4000 };
  assert.equal(visa.citizenshipEligibility(de).ok, true, 'German B2 plus a job at five counted years is eligible');
  assert.deepEqual(visa.citizenshipEligibility(de).mustRenounce, [], 'Germany in 2025 keeps the Egyptian citizenship');

  const kid = resident('nld', 60, { languages: ['Arabic', 'Dutch (B1)'] });
  kid.player.age = 16;
  assert.equal(visa.citizenshipEligibility(kid).reason,
    "Naturalisation here is for adults. You are 16, so a parent's citizenship is the route that covers a child.");

  const sau = resident('sau', 240, { kind: 'gulf_iqama' });
  assert.equal(visa.citizenshipEligibility(sau).reason,
    'No citizenship-by-residence route is recorded here. Years living in Saudi Arabia do not become citizenship.');
}

/* 3. Quote is the charge; the oath in a renounce country drops the
      other citizenship and its passport, and says what it brings. */
{
  const S = resident('nld', 60, { languages: ['Arabic', 'Dutch (A2)'] });
  const e = visa.citizenshipEligibility(S);
  assert.equal(e.ok, true, e.reason);
  assert.deepEqual(e.mustRenounce, ['egy'], 'the Dutch route names the Egyptian citizenship to give up');
  const before = S.money.cash;
  const res = visa.applyCitizenship(S);
  assert.equal(res.ok, true, res.msg);
  assert.equal(before - S.money.cash, e.fee, 'the fee charged is the fee quoted');
  assert.ok(res.msg.includes('The Netherlands does not allow dual nationality on this route (modelled): taking the oath means giving up Egyptian citizenship.'),
    'the application warns about renunciation before the oath');
  const app = S.legal.pendingVisaApplications.at(-1);
  assert.equal(app.chargeLocal, e.fee, 'the pending record carries the charged fee');
  assert.equal(app.weeks, 8, 'the decision wait is 8 weeks');

  S.legal.pendingVisaApplications = [];
  S.legal.citizenshipCeremony = { country: 'nld', at: S.year * 12 + S.month };
  const scene = visa.buildMonthlyResidencyScene(S, { type: 'ceremony', country: 'nld', year: S.year, month: S.month });
  scene.choices[0].effect(S);
  assert.deepEqual(S.legal.citizenships, ['nld'], 'after the oath only Dutch citizenship is held');
  assert.deepEqual(S.legal.passports.map(p => p.country), ['nld'], 'the Egyptian passport is handed back');
  assert.equal(S.legal.renouncedCitizenships.at(-1).country, 'egy', 'the renunciation is on the record');
  assert.ok(S.journal.some(j => j.text === 'You gave up Egyptian citizenship, as the Netherlands does not allow dual nationality on this route (modelled).'),
    'the journal names the citizenship given up');
  assert.ok(S.journal.some(j => j.text.startsWith('You took the oath at the citizenship ceremony and received your Dutch passport. You can now vote in national elections in the Netherlands')),
    'the grant names the vote and the right to live there');
}

/* 4. A dual-allowed grant keeps both; US grant names worldwide tax. */
{
  const S = resident('usa', 120, { languages: ['Arabic', 'English (B2)'], employed: true });
  assert.equal(visa.citizenshipEligibility(S).ok, true, 'ten counted years, English and a job is eligible in the USA');
  S.legal.citizenshipCeremony = { country: 'usa', at: S.year * 12 + S.month };
  const scene = visa.buildMonthlyResidencyScene(S, { type: 'ceremony', country: 'usa', year: S.year, month: S.month });
  scene.choices[0].effect(S);
  assert.deepEqual(S.legal.citizenships, ['egy', 'usa'], 'both citizenships are kept where dual nationality is allowed');
  assert.ok(S.journal.some(j => j.text.includes('As a US citizen you file US taxes on worldwide income wherever you live (modelled).')),
    'the US grant names the worldwide tax duty');
}

/* 5. Renouncing: never into statelessness, quote is the charge,
      renouncing where you live leaves permanent residence. */
{
  const only = resident('egy', 0, { kind: 'citizen' });
  assert.equal(visa.renounceCitizenship(only, 'egy').msg,
    'That is your only citizenship. Giving it up would leave you stateless, with no passport and no country that must take you in, so it is refused.');
  assert.deepEqual(only.legal.citizenships, ['egy'], 'the last citizenship is still held');

  const dual = resident('gbr', 0, { kind: 'citizen', citizenships: ['egy', 'gbr'] });
  const q = visa.renounceCitizenshipQuote(dual, 'gbr');
  assert.equal(q.ok, true, 'a dual citizen may renounce one citizenship');
  const before = dual.money.cash;
  const res = visa.renounceCitizenship(dual, 'gbr');
  assert.equal(res.ok, true, res.msg);
  assert.equal(before - dual.money.cash, q.fee, 'the renunciation charge is the quote');
  assert.deepEqual(dual.legal.citizenships, ['egy'], 'British citizenship is gone');
  assert.deepEqual(dual.legal.passports.map(p => p.country), ['egy'], 'the British passport is handed back');
  assert.equal(dual.legal.residency.kind, 'permanent_resident', 'living there continues as a permanent resident');
  assert.ok(res.msg.includes('You now live in the United Kingdom as a permanent resident, not a citizen: no vote here, and long absence can end that residence (modelled).'),
    'the result names the residence left behind');
}

/* 6. Tax residence counts months present; US citizens file worldwide. */
{
  const S = resident('deu', 60, { languages: ['Arabic', 'German (B2)'], employed: true });
  delete S.legal.monthsPresentThisYear; /* old save: no counter yet */
  visa.tickVisaAndLegalMonthly(S);
  assert.equal(S.legal.monthsPresentThisYear.months, 1, 'one monthly tick counts one month present');
  S.legal.monthsPresentThisYear = { year: S.year, months: 7, country: 'deu' };
  const tax = visa.taxResidenceStatus(S);
  assert.equal(tax.daysThisYear, 210, 'seven months present is about 210 days');
  assert.equal(tax.taxResidentHere, true, '210 days clears the 183-day line');
  assert.equal(tax.text, 'You are tax resident in Germany: about 210 days here this year on the record, and 183 days is the usual line.');
  const us = resident('deu', 60, { citizenships: ['usa'], languages: ['English'] });
  us.legal.monthsPresentThisYear = { year: us.year, months: 2, country: 'deu' };
  const usTax = visa.taxResidenceStatus(us);
  assert.equal(usTax.taxResidentHere, false, 'two months present is under the line');
  assert.ok(usTax.text.includes('As a US citizen you also file US taxes on worldwide income wherever you live (modelled).'),
    'a US citizen abroad still files US taxes');
}

/* 7. A baby's citizenships: descent, birthright, settled parent,
      and never stateless. */
{
  assert.deepEqual(visa.childCitizenshipsAtBirth({ birthCountry: 'usa', parentCitizenships: ['egy'] }),
    ['egy', 'usa'], 'a baby born in the USA to Egyptian parents holds both');
  assert.deepEqual(visa.childCitizenshipsAtBirth({ birthCountry: 'sau', parentCitizenships: ['egy'] }),
    ['egy'], 'a baby born in Saudi Arabia to Egyptian parents is Egyptian only');
  assert.deepEqual(visa.childCitizenshipsAtBirth({ birthCountry: 'gbr', parentCitizenships: ['egy'], parentResidencyKind: 'permanent_resident' }),
    ['egy', 'gbr'], 'a baby born in the UK to a settled parent holds both');
  assert.deepEqual(visa.childCitizenshipsAtBirth({ birthCountry: 'gbr', parentCitizenships: ['egy'], parentResidencyKind: 'work_visa' }),
    ['egy'], 'a baby born in the UK to a work-visa parent is Egyptian only');
  assert.deepEqual(visa.childCitizenshipsAtBirth({ birthCountry: 'deu', parentCitizenships: [], otherParentCitizenships: [] }),
    ['deu'], 'a baby with no parent citizenship on the record is never stateless');
}

/* 8. The monthly offer and the Passport screen read the same owner. */
{
  const S = resident('nld', 60);
  const scene = visa.buildMonthlyResidencyScene(S, { type: 'citizenship', country: 'nld', year: S.year, fee: 999999, countedMonths: 60, studentMonths: 0 });
  assert.ok(scene.text.includes('Not yet: Dutch citizenship needs Dutch at A2 level.'),
    'the offer card names the missing language instead of inviting a doomed application');
  assert.equal(scene.choices[0].available(S), false, 'apply now is locked while the language is missing');
  assert.ok(scene.choices[0].lockReason().includes('Your recorded Dutch is 0/100'), 'the lock names the recorded level');
  assert.ok(!scene.text.includes('999999'), 'a stale saved fee never prints; the quote is read live');

  const dual = resident('gbr', 0, { kind: 'citizen', citizenships: ['egy', 'gbr'] });
  const html = views.renderWorldTabHtml(dual, {});
  assert.ok(html.includes('data-action="renounce-citizenship"'), 'a dual citizen is offered renouncing on the Passport screen');
  assert.ok(strip(html).includes('Dual nationality is allowed here.'), 'the screen prints the dual rule');
  assert.ok(strip(html).includes('tax resident in the United Kingdom'), 'the screen prints tax residence');
}

console.log('weak21-a-citizenship: all assertions passed');
