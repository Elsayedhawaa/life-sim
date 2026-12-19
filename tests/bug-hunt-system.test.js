/* Automated bug-hunting system (2026-12-19): the harness itself is
   gated — action-matrix probes pass on the current tree, invariants
   catch planted corruption, the ledger dedupes, and two short seeded
   lives run birth-to-death without the harness crashing. Full hunts
   are `node scripts/bug-hunt.mjs` (docs/BUG-HUNT.md). */
import assert from 'node:assert/strict';
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');

/* 1. Action matrix: 50 probes across every major action family.
   Every probe passes except the documented known game bugs in
   KNOWN_PROBE_BUGS — a new failure breaks this gate, and so does
   fixing a known bug without removing its entry. */
{
  const probes = hunt.runActionMatrix();
  assert.ok(probes.length >= 50, `action matrix has ${probes.length} probes`);
  const families = ['takePersonalLoan', 'payRecordedDebt', 'openCreditCard', 'closeCreditCard',
    'buyBankCertificate', 'toggleInsurancePolicy', 'payCarInsurance', 'rentHousingUnit',
    'buyProperty', 'applyForJob', 'applyPromotion', 'createBusiness/closeBusiness',
    'proposeEngagement', 'celebrateWedding', 'setTryingForBaby', 'initiateDivorce',
    'planTrip/takeVacationOrPilgrimage', 'purchaseShopCatalogItem/resellInventoryItem',
    'adoptCompanionPet', 'undergoSurgeryOrFertility', 'enrollPostgraduateProgram',
    'payAnnualZakat', 'sendInternationalRemittance', 'setEstateWillPlan'];
  for (const name of families)
    assert.ok(probes.some(p => p.name === name), `action matrix covers ${name}`);
  const failing = probes.filter(p => !p.pass).map(p => `${p.name} (${p.variant})`);
  const known = hunt.KNOWN_PROBE_BUGS.map(b => `${b.name} (${b.variant})`);
  assert.deepEqual(failing, known,
    `failing probes are exactly the known game bugs; got ${JSON.stringify(probes.filter(p => !p.pass))}`);
}

/* 2. Invariants catch planted corruption, whole findings named. */
{
  const S = createNewLifeState({ country: 'usa', birthYear: 1990, seed: 5, wealthClass: 'middle' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 6;
  assert.deepEqual(hunt.checkInvariants(S), [], 'a clean adult state has no invariant findings');
  S.money.cash = NaN;
  S.legal.pendingVisaApplications = [{ kind: 'tourist', key: 'tourist_visit_gbr', readyMonth: 2020 * 12 + 1 }];
  S.journal.push({ text: 'You live undefined and owe NaN.' });
  S.journal.push({ text: 'The shabka and mahr were agreed.' });
  const kinds = hunt.checkInvariants(S).map(f => f.kind);
  assert.ok(kinds.includes('money-not-finite'), 'NaN cash is caught');
  assert.ok(kinds.includes('visa-open-past-deadline'), 'a visa OPEN years past its deadline is caught');
  assert.ok(kinds.includes('journal-garbage'), 'undefined/NaN journal text is caught');
  assert.ok(kinds.includes('template-leak'), 'shabka/mahr in a USA life is caught');
}

/* 3. Ledger dedupes by kind + normalised detail, severity first. */
{
  const ledger = hunt.buildLedger([
    { kind: 'age-dob', detail: 'age 40 but born 1990-5', country: 'egy', wealthClass: 'poor', birthYear: 1990, seed: 1 },
    { kind: 'age-dob', detail: 'age 41 but born 1991-5', country: 'usa', wealthClass: 'rich', birthYear: 1991, seed: 2 },
    { kind: 'crash', detail: 'boom at age 30', country: 'egy', wealthClass: 'poor', birthYear: 1990, seed: 1 },
  ]);
  assert.equal(ledger.length, 2, 'the two age findings dedupe to one bug');
  assert.equal(ledger[0].kind, 'crash', 'critical sorts before medium');
  assert.equal(ledger[1].count, 2, 'occurrences are counted');
  assert.equal(ledger[1].lives.length, 2, 'both lives are named for reproduction');
}

/* 4. Two short seeded lives run to death, harness never crashes. */
for (const spec of [
  { country: 'egy', wealthClass: 'poor', birthYear: 1995, seed: 4242, gender: 'm' },
  { country: 'che', wealthClass: 'ultra_rich', birthYear: 1975, seed: 777, gender: 'f' },
]) {
  const r = hunt.runLife(spec);
  assert.ok(r.diedAge !== null && r.diedAge > 18, `${spec.country} life reached death at ${r.diedAge}`);
  assert.ok(!r.findings.some(f => f.kind === 'crash'), `${spec.country} life had no crash: ${JSON.stringify(r.findings.filter(f => f.kind === 'crash'))}`);
}
console.log('ok bug-hunt system');
