// Local master's/doctorate institution picker: every local institution is
// offered as a quote, the fee on the card is the fee enrolment charges at
// that institution, the fee source (modelled minimum vs the institution's
// yearly study budget) is named honestly, and no pick / a stale pick keeps
// the old default institution (old saves grandfathered).
import assert from 'node:assert/strict';
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { localPostgradQuote, localPostgradOptions, postgradFee, enrollPostgraduateProgram } =
  await import('../src/systems/completeLifeSystems.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const { getUniversitiesFor, universityCity } = await import('../src/data/institutions.js');

function grad(country, majorId, university) {
  const S = createNewLifeState({ seed: 7, country, birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 28; S.money.cash = 1e9;
  S.education.degrees = [majorId];
  S.education.degreeRecords = [{ majorId, university, country, year: 2022 }];
  return S;
}

/* 1. Options: all local institutions, default first, then cheapest first,
      and each option's fee is that institution's quote fee. */
{
  const egy = grad('egy', 'business', 'Alexandria University');
  const opts = localPostgradOptions(egy, 'masters_mba');
  const local = getUniversitiesFor('egy', 2026).filter(u => universityCity(u));
  assert.equal(opts.length, local.length, 'every local institution is offered');
  assert.equal(opts[0].uniName, 'Alexandria University', 'the degree university is the default, first');
  assert.equal(opts[0].isDefault, true);
  for (let i = 2; i < opts.length; i++) assert.ok(opts[i].fee >= opts[i - 1].fee, 'cheapest first after the default');
  for (const o of opts) {
    assert.equal(o.fee, localPostgradQuote(egy, 'masters_mba', o.uniId).fee, `${o.uniName}: card fee is the quote fee`);
    assert.equal(o.fee, postgradFee(egy, 'masters_mba', o.uniId), `${o.uniName}: card fee is the charged fee`);
    assert.ok(o.city, `${o.uniName} shows its real city`);
  }
  console.log(`options OK: ${opts.length} institutions, default ${opts[0].uniName}`);
}

/* 2. Fee source is named honestly: the modelled minimum where it binds,
      the institution's yearly study budget where that is higher. */
{
  const egy = grad('egy', 'business', 'Alexandria University');
  const pub = localPostgradQuote(egy, 'masters_mba');
  assert.equal(pub.feeSource, 'minimum', 'a public Egyptian master’s sits on the modelled minimum');
  assert.equal(pub.feeNote,
    'Modelled minimum fee: study after a first degree costs more than a first degree, so the fee does not go below this. It is not a fee Alexandria University published.');
  assert.ok(pub.feeLine.endsWith('upfront (modelled estimate, not a fee quote)'), 'fee line says modelled, not a quote');

  const auc = localPostgradOptions(egy, 'masters_mba').find(o => o.uniName === 'American University in Cairo');
  assert.equal(auc.feeSource, 'budget', 'an expensive private institution costs its own budget');
  assert.equal(auc.feeNote,
    "Modelled fee: American University in Cairo's yearly study budget for 2 years. It is not a fee American University in Cairo published.");
  assert.ok(auc.fee > pub.fee, 'picking the expensive institution really costs more');
  console.log(`fee source OK: minimum ${pub.fee}, budget ${auc.fee}`);
}

/* 3. Enrolling at the picked institution charges exactly the shown fee
      and records that institution; Egypt's absent student-loan product refuses. */
{
  const egy = grad('egy', 'business', 'Alexandria University');
  const auc = localPostgradOptions(egy, 'masters_mba').find(o => o.uniName === 'American University in Cairo');
  const cash0 = egy.money.cash;
  const r = enrollPostgraduateProgram(egy, 'masters_mba', 'cash', auc.uniId);
  assert.ok(r.ok, r.msg);
  assert.equal(cash0 - egy.money.cash, auc.fee, 'cash charged is the picked card fee');
  assert.equal(egy.postgrad.active.uniName, 'American University in Cairo');
  assert.equal(egy.postgrad.active.city, 'New Cairo');
  assert.equal(egy.postgrad.active.feePaid, auc.fee);
  assert.equal(egy.postgrad.active.feeSource, 'budget');

  const borrower = grad('egy', 'business', 'Alexandria University');
  borrower.money.cash = 0;
  const lr = enrollPostgraduateProgram(borrower, 'masters_mba', 'loan', auc.uniId);
  /* Four-lives repin: Egypt has no student-loan product in 2026, so the
     loan route refuses in plain words and enrols/charges nothing. */
  assert.equal(lr.ok, false, 'Egypt student-loan route is refused, not invented');
  assert.equal(lr.msg, 'There is no student-loan product in Egypt in 2026. Pay from cash, family or a scholarship.');
  assert.equal(borrower.money.cash, 0, 'refused loan charges nothing');
  assert.ok(!borrower.money.loans.some(x => x.narrativeKind === 'student'), 'no student loan is created');
  assert.ok(!borrower.postgrad?.active, 'refused loan does not enrol');
  console.log('picked enrolment OK');
}

/* 4. Old saves grandfathered: no pick and a stale/foreign pick both quote
      the same default institution as before the picker existed. */
{
  const egy = grad('egy', 'business', 'Alexandria University');
  const before = localPostgradQuote(egy, 'masters_mba');
  for (const stale of [null, undefined, '', 'no-such-university', 'usa_harvard']) {
    const q = localPostgradQuote(egy, 'masters_mba', stale);
    assert.equal(q.uniId, before.uniId, `pick ${String(stale)} falls back to the default`);
    assert.equal(q.fee, before.fee, 'fallback fee is the old fee');
  }
  const r = enrollPostgraduateProgram(egy, 'masters_mba', 'cash', 'no-such-university');
  assert.ok(r.ok, r.msg);
  assert.equal(egy.postgrad.active.uniName, 'Alexandria University', 'stale pick enrols at the default, never refused');
  console.log('grandfathered default OK');
}

/* 5. The screen wires the picker: one card per institution, the pick is
      marked, enrol buttons carry the picked institution, and the
      doctorate picker opens only after a master’s. */
{
  const egy = grad('egy', 'business', 'Alexandria University');
  const opts = localPostgradOptions(egy, 'masters_mba');
  const html = renderEducationTabHtml(egy, {});
  assert.equal((html.match(/data-action="pick-postgrad-uni" data-tier="masters_mba"/g) || []).length, opts.length,
    'one picker card per local institution for the master’s');
  assert.ok(html.includes('Master’s: choose university'), 'picker is named in plain words');
  assert.ok(!html.includes('data-action="pick-postgrad-uni" data-tier="fellowship_phd"'),
    'no doctorate picker before a master’s');
  assert.ok(html.includes('Modelled minimum fee: study after a first degree costs more than a first degree, so the fee does not go below this. It is not a fee Alexandria University published.'),
    'fee source sentence is on the screen, whole');

  const auc = opts.find(o => o.uniName === 'American University in Cairo');
  const picked = renderEducationTabHtml(egy, { postgradUni: { masters_mba: auc.uniId } });
  assert.ok(picked.includes(`data-action="enroll-postgrad" data-tier="masters_mba" data-uid="${auc.uniId}"`),
    'enrol button carries the picked institution');
  assert.ok(picked.includes(auc.feeLine), 'enrol button shows the picked institution’s fee line');
  assert.ok(picked.includes('✓ picked'), 'the picked card is marked');

  /* The pick saved on the life survives reload: no uiState, same pick. */
  egy.education.postgradUniPick = { masters_mba: auc.uniId };
  const reloaded = renderEducationTabHtml(egy, {});
  assert.ok(reloaded.includes(`data-action="enroll-postgrad" data-tier="masters_mba" data-uid="${auc.uniId}"`),
    'saved pick still quoted after reload, no session state');
  assert.ok(reloaded.includes('✓ picked'), 'saved pick is marked after reload');

  egy.postgrad.completed = [{ tier: 'masters_mba', label: 'Executive MBA', year: 2025 }];
  const docHtml = renderEducationTabHtml(egy, {});
  assert.ok(docHtml.includes('Doctorate: choose university'), 'doctorate picker opens after a master’s');
  assert.equal((docHtml.match(/data-action="pick-postgrad-uni" data-tier="fellowship_phd"/g) || []).length,
    localPostgradOptions(egy, 'fellowship_phd').length, 'one picker card per local institution for the doctorate');
  console.log('picker screen OK');
}
console.log('postgrad-institution-picker OK');
