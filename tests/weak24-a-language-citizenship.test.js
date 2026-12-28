/* Weak24 slice A: language learning route for every citizenship
   language, and children at a parent's naturalisation.
   Before: Dutch, Turkish, Italian, Portuguese, Hindi, Swedish and
   Arabic were asked for at naturalisation with no in-game way to
   learn them ("learn the language first", nowhere to go), and a
   minor child silently gained the new citizenship while keeping the
   old one even where the parent had to renounce it. Prices and
   figures are modelled, labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const lei = await import('../src/systems/leisureLife.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const eco = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');
const { NATURALISATION_LAW } = await import('../src/data/visasAndMarriage.js');
const { LANGUAGE_EXAMS } = await import('../src/data/megaCareerEduMedical.js');
const { normalizeLanguages } = await import('../src/core/stateTruth.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const resident = (country, months, opts = {}) => {
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: opts.seed ?? 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.money.cash = 5000000; S.country = country; S.pacing = 'monthly';
  S.legal.citizenships = opts.citizenships ?? ['egy'];
  S.legal.residency = { kind: opts.kind ?? 'work_visa', country, permitName: 'Residence permit', legalMonths: months, studentMonths: 0, expiresYear: 2030 };
  S.legal.passports = (opts.citizenships ?? ['egy']).map(c => ({ country: c, issuedYear: 2023, expiresYear: 2030 }));
  S.education.languages = opts.languages ?? ['Arabic'];
  S.languageLearning = opts.languageLearning ?? {};
  S.habitUse = {};
  if (opts.employed) { S.career.employed = true; S.career.job = { employer: 'Test BV', title: 'Analyst', monthlyGross: 4000 }; }
  return S;
};
const kid = (S, id, firstName, age, citizenships, residenceCountry) => {
  S.people[id] = { id, firstName, alive: true, age, citizenships, residenceCountry, nationality: citizenships[0] };
  S.relations.childIds.push(id);
};
const oath = (S, country) => {
  S.legal.citizenshipCeremony = { country, at: S.year * 12 + S.month };
  const scene = visa.buildMonthlyResidencyScene(S, { type: 'ceremony', country, year: S.year, month: S.month });
  scene.choices[0].effect(S);
};

/* 1. Every citizenship language can be practised and examined. */
{
  const asked = [...new Set(Object.values(NATURALISATION_LAW).map(l => l.language.name))].sort();
  assert.deepEqual(asked, ['Arabic', 'Dutch', 'English', 'French', 'German', 'Hindi',
    'Italian', 'Japanese', 'Portuguese', 'Swedish', 'Turkish'],
    'the citizenship table asks for eleven languages');
  for (const name of asked) {
    const code = Object.keys(lei.LANGUAGE_NAMES).find(c => lei.LANGUAGE_NAMES[c] === name);
    assert.ok(code, `${name} is a learnable language`);
    assert.ok(cls.ALL_ACTIVITIES.some(a => a.id === `lang_${code}` && a.language === code),
      `Practise ${name} is a real habit button`);
    const examId = Object.keys(lei.EXAM_LANGUAGE_CODE).find(id => lei.EXAM_LANGUAGE_CODE[id] === code);
    assert.ok(examId && LANGUAGE_EXAMS.some(e => e.id === examId),
      `${name} has an exam that certifies it`);
  }
}

/* 2. The blocked Dutch screen names the route, and the route works:
      quote is the charge, six months of practice reach A2, then the
      same eligibility owner says yes. */
{
  const S = resident('nld', 60);
  const e = visa.citizenshipEligibility(S);
  assert.equal(e.ok, false, 'five counted years with no Dutch is not eligible');
  assert.equal(e.languageRoute,
    'Practise Dutch under Daily Routines & Habits on the Life tab, or with the button here: each month of practice moves your recorded Dutch toward A2 (35/100) at a modelled price for this country and year, six months away lets it slip, and the Dutch exam on the Education tab certifies the level.',
    'the blocked screen names the whole learning route');
  const html = views.renderWorldTabHtml(S, {});
  assert.ok(strip(html).includes('Practise Dutch under Daily Routines & Habits on the Life tab'),
    'the Passport screen signposts the route');
  assert.ok(html.includes('data-action="do-activity" data-id="lang_dutch"'),
    'the Passport screen carries a real Practise Dutch button');
  assert.ok(strip(html).includes('Practise Dutch · 25 EUR'),
    'the button prints the modelled Netherlands 2025 price');

  const quote = cls.activityCostLocal(S, 'lang_dutch');
  assert.equal(quote, 25, 'a month of Dutch practice in the Netherlands in 2025 is 25 EUR (modelled)');
  const before = S.money.cash;
  const r = cls.doDailyActivity(S, 'lang_dutch');
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - S.money.cash, quote, 'the practice charge is the quote');
  assert.equal(S.languageLearning.dutch.points, 6, 'one month of practice is 6/100 Dutch');
  for (let m = 0; m < 5; m++) {
    S.month = S.month === 12 ? 1 : S.month + 1;
    if (S.month === 1) S.year++;
    assert.equal(cls.doDailyActivity(S, 'lang_dutch').ok, true, 'practice stays open month by month');
  }
  assert.equal(S.languageLearning.dutch.points, 36, 'six months of practice is 36/100 Dutch (A2)');
  assert.equal(visa.languagePointsFor(S, 'Dutch'), 36, 'the citizenship check reads the practice record');
  assert.equal(visa.citizenshipEligibility(S).ok, true,
    'six months of Dutch practice clears the language block');
}

/* 3. Era and country price the course; broadband halves it. */
{
  assert.equal(cls.activityCostLocal(resident('usa', 0, { year: 2026 }), 'lang_dutch'), 35,
    'the USA 2026 price is the modelled $35 anchor');
  assert.equal(cls.activityCostLocal(resident('nld', 0, { year: 1975 }), 'lang_dutch'), 11,
    'the Netherlands in 1975 prices an evening class at 11 EUR (modelled)');
  assert.ok(cls.activityCostLocal(resident('tur', 0), 'lang_turkish') > 0,
    'Turkish practice is priced in Turkey in local money');
  const online = resident('nld', 0);
  online.leisureMemberships = { broadband: { monthlyUsd: 45, paidThrough: 0 } };
  assert.equal(cls.activityCostLocal(online, 'lang_dutch'), 13,
    'fast home internet halves the online-era Dutch price to 13 EUR (modelled)');
}

/* 4. Decay and old saves cover the new languages too. */
{
  const S = resident('nld', 60, { languageLearning: {
    dutch: { points: 40, sessions: 7, lastMonthIndex: (2025 - 1) * 12 + 6 } } });
  eco.settleHouseholdMonth(S);
  assert.equal(S.languageLearning.dutch.points, 39,
    'Dutch untouched for over six months slips a point');

  const old = resident('nld', 60, { languages: ['Arabic', 'Dutch B1'] });
  old.languageLearning = { turkish: { points: 'x' } };
  ensureExtendedState(old);
  assert.equal(old.languageLearning.dutch.points, 55,
    'a held Dutch B1 seeds B1 progress on an old save, not zero');
  assert.equal(old.languageLearning.turkish, undefined,
    'a junk Turkish record is dropped, not charged or read');
}

/* 5. The exam certifies the level it names, at the quoted fee. */
{
  let passed = null;
  for (let seed = 1; seed <= 40 && !passed; seed++) {
    const S = resident('nld', 60, { seed, languageLearning: {
      dutch: { points: 90, sessions: 20, lastMonthIndex: 2025 * 12 + 6 } } });
    const before = S.money.cash;
    const r = cls.sitExamOrLicensingBoard(S, 'language', 'dutch_nt2_b1');
    if (r.ok) passed = { S, before, r };
  }
  assert.ok(passed, 'a prepared learner passes the Dutch B1 exam');
  const { S, before } = passed;
  assert.ok(before - S.money.cash > 0, 'the exam fee was charged');
  assert.deepEqual(S.credentials.languageCerts.map(c => c.lang), ['Dutch B1'],
    'the certificate on record is Dutch B1');
  assert.deepEqual(S.education.languages.filter(l => /^Dutch\b/.test(l)), ['Dutch B1'],
    'Dutch is one entry at the certified level');
  assert.equal(lei.seededLanguagePoints(S, 'dutch'), 55,
    'a B1 certificate seeds B1 (55), not B2 (75)');
  assert.ok(visa.languagePointsFor(S, 'Dutch') >= 55,
    'the citizenship check accepts the certified Dutch');
  assert.deepEqual(normalizeLanguages(['Dutch (Basic)', 'Dutch B1']), ['Dutch B1'],
    'an exam level replaces a basic school entry for the same language');
  assert.deepEqual(normalizeLanguages(['Dutch B2', 'Dutch B1']), ['Dutch B2'],
    'a B1 exam entry never downgrades a held B2');
}

/* 6. Renounce country: the minor child gains with the parent and
      gives up what the parent gives up, recorded; an other-parent
      citizenship is kept; an adult child is not covered. */
{
  const S = resident('nld', 60, { languages: ['Arabic', 'Dutch (A2)'] });
  kid(S, 'kid1', 'Layla', 9, ['egy'], 'nld');
  kid(S, 'kid2', 'Omar', 20, ['egy'], 'nld');
  kid(S, 'kid3', 'Mina', 7, ['egy', 'gbr'], 'nld');
  assert.equal(visa.naturalisationChildrenSentence(S, 'nld'),
    'Layla (9) would gain Dutch citizenship with you and give up Egyptian citizenship, as dual nationality is not allowed on this route (modelled); a child is never left stateless. '
    + 'Mina (7) would gain Dutch citizenship with you and give up Egyptian citizenship, as dual nationality is not allowed on this route (modelled); a child is never left stateless. '
    + 'Omar (20) is an adult, so your citizenship does not cover them; they apply on their own record (modelled).',
    'the preview names each child and what happens to them');
  const offer = visa.buildMonthlyResidencyScene(S,
    { type: 'citizenship', country: 'nld', year: S.year, countedMonths: 60, studentMonths: 0 });
  assert.ok(offer.text.includes('Layla (9) would gain Dutch citizenship with you and give up Egyptian citizenship'),
    'the offer card previews the children outcome');
  const applied = visa.applyCitizenship(S);
  assert.equal(applied.ok, true, applied.msg);
  assert.ok(applied.msg.includes('Layla (9) would gain Dutch citizenship with you'),
    'the application message previews the children outcome before the oath');

  S.legal.pendingVisaApplications = [];
  oath(S, 'nld');
  assert.deepEqual(S.legal.citizenships, ['nld'], 'the parent holds Dutch only');
  assert.deepEqual(S.people.kid1.citizenships, ['nld'],
    'the minor child holds Dutch only, not Egyptian and Dutch');
  assert.deepEqual(S.people.kid3.citizenships, ['gbr', 'nld'],
    'the child keeps the other parent\'s British citizenship and gains Dutch');
  assert.deepEqual(S.people.kid2.citizenships, ['egy'],
    'the adult child keeps Egyptian citizenship only');
  assert.deepEqual(S.people.kid1.citizenshipHistory,
    [{ country: 'nld', year: 2025, month: 6, via: 'parent_naturalisation', gained: 'nld', renounced: ['egy'] }],
    'the child\'s gain and renunciation are on the child\'s record');
  assert.ok(S.journal.some(j => j.text ===
    'Layla gained Dutch citizenship with you and gave up Egyptian citizenship, as dual nationality is not allowed on this route (modelled).'),
    'the journal names the child\'s gain and renunciation');
  assert.ok(S.journal.some(j => j.text ===
    'Omar is an adult, so your Dutch citizenship does not cover them; they apply on their own record (modelled).'),
    'the journal names the adult child the oath does not cover');
}

/* 7. Dual country: the minor child gains and keeps; never stateless
      even with no citizenship on the child\'s record. */
{
  const S = resident('usa', 120, { languages: ['Arabic', 'English (B2)'], employed: true });
  kid(S, 'kid1', 'Layla', 9, ['egy'], 'usa');
  kid(S, 'kid2', 'Noor', 4, [], 'usa');
  assert.equal(visa.naturalisationChildrenSentence(S, 'usa'),
    'Layla (9) would gain American citizenship with you and keep Egyptian citizenship (modelled). '
    + 'Noor (4) would gain American citizenship with you (modelled).',
    'the dual-country preview says the child keeps the other citizenship');
  oath(S, 'usa');
  assert.deepEqual(S.legal.citizenships, ['egy', 'usa'], 'the parent keeps both');
  assert.deepEqual(S.people.kid1.citizenships, ['egy', 'usa'],
    'the minor child gains American and keeps Egyptian');
  assert.deepEqual(S.people.kid2.citizenships, ['usa'],
    'a child with no citizenship on record gains one, never stateless');
  assert.ok(S.journal.some(j => j.text ===
    'Layla gained American citizenship with you and keeps Egyptian citizenship (modelled).'),
    'the journal names the dual-country child outcome');
  assert.deepEqual(S.people.kid1.citizenshipHistory[0].renounced, [],
    'nothing was renounced for the child where dual nationality is allowed');
}

/* 8. Blocked offer card signposts the language route too. */
{
  const S = resident('tur', 60, { employed: true });
  const scene = visa.buildMonthlyResidencyScene(S,
    { type: 'citizenship', country: 'tur', year: S.year, countedMonths: 60, studentMonths: 0 });
  assert.ok(scene.text.includes('Turkish citizenship needs Turkish at A2 level. Your recorded Turkish is 0/100 and the route asks for 35/100, so learn the language first.'),
    'the Turkish offer names the missing language');
  assert.ok(scene.text.includes('Practise Turkish under Daily Routines & Habits on the Life tab'),
    'the Turkish offer signposts the practice route');
  assert.ok(scene.text.includes('Children under 18 who live with you would gain Turkish citizenship with you and keep their other citizenship (modelled).'),
    'the offer states the children rule where dual nationality is allowed');
}

console.log('weak24-a-language-citizenship: all assertions passed');
