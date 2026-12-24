/* 72-life hunt fixes (2026-12-19): dead non-spouse partner cleared at
   death and on load; country-as-city std_* housing rows and the North
   Coast region stamp; applyForJob repeat-same-job refusal; harness
   no-death / A-B alternation findings and the true alive age. */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { handleNpcDeath } = await import('../src/systems/soulEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const econ = await import('../src/systems/economyEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const { COUNTRY_IDS, COUNTRIES, cityBelongsToCountry, homePlaceForRegion } = await import('../src/data/countries.js');
const { HOUSING_CATALOG, getHousingFor } = await import('../src/data/institutions.js');
const hunt = await import('../scripts/bug-hunt-lib.mjs');

function adult(country = 'egy', cash = 20000000) {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 99, wealthClass: 'middle' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 6; S.money.cash = cash;
  S.legal.citizenships = [country];
  return S;
}
function hireBest(S) {
  const offer = career.listAvailableJobs(S)
    .filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross)[0];
  assert.ok(offer, 'fixture has an eligible job');
  assert.equal(career.applyForJob(S, offer).ok, true, 'fixture hire succeeds');
  return offer;
}
function engagedAdult() {
  const S = adult('egy');
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
  if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
  partner.mind = { ...(partner.mind || {}), wantsChildren: true };
  hireBest(S);
  S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
  assert.equal(econ.rentHousingUnit(S, getHousingFor('egy', S.year)[0].id).ok, true, 'fixture rent succeeds');
  assert.equal(fam.proposeEngagement(S).ok, true, 'fixture engagement succeeds');
  return { S, partner };
}

/* 1. A dating partner who dies is cleared in the same death: no dead
   partnerId, no widowhood, couple ended, invariant clean, and a new
   relationship is possible again. */
{
  const S = adult('egy');
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  assert.equal(S.marriage.status, 'dating', 'fixture starts dating');
  handleNpcDeath(S, partner);
  assert.equal(partner.alive, false, 'the partner died');
  assert.equal(S.relations.partnerId, null, 'dead dating partner is no longer the partner');
  assert.equal(S.marriage.status, 'single', 'a dead dating partner leaves the player single, not widowed');
  assert.deepEqual(S.relations.widowedSpouseIds, [], 'no widowed-spouse entry for a non-spouse');
  const couple = S.marriage.couples.find(c => c.partners.includes(partner.id));
  assert.equal(couple.stage, 'ended', 'the dating couple record ended');
  assert.equal(couple.endedReason, 'partner_died', 'the couple ended because the partner died');
  assert.equal(partner.role, 'ex_partner', 'the dead partner is a former partner on the record');
  assert.equal(partner.relationLabel, 'Late Partner', 'the dead partner reads as late, not current');
  assert.ok(!hunt.checkInvariants(S).some(f => f.kind === 'dead-spouse-active'),
    'no dead-spouse-active finding after the death');
  assert.equal(fam.introducePartnerProspect(S).ok, true, 'a new partner can be met after the death');
}

/* 2. An engaged partner who dies: engagement and partnerId clear, the
   couple ends, still no widowhood. */
{
  const { S, partner } = engagedAdult();
  assert.equal(S.marriage.status, 'engaged', 'fixture starts engaged');
  handleNpcDeath(S, partner);
  assert.equal(S.relations.partnerId, null, 'dead fiancé(e) is no longer the partner');
  assert.equal(S.marriage.engagement, null, 'the engagement record is cleared at the death');
  assert.equal(S.marriage.status, 'single', 'a dead fiancé(e) leaves the player single, not widowed');
  assert.deepEqual(S.relations.widowedSpouseIds, [], 'no widowed-spouse entry for a fiancé(e)');
  const couple = S.marriage.couples.find(c => c.partners.includes(partner.id));
  assert.equal(couple.stage, 'ended', 'the engaged couple record ended');
  assert.equal(couple.endedReason, 'partner_died', 'the engagement ended because the partner died');
  assert.ok(/^Late Fiancé/.test(partner.relationLabel), `the dead fiancé(e) reads as late (${partner.relationLabel})`);
}

/* 3. Load repair: an old save carrying a dead dating partner (and a
   dead engagement) opens cleared, not re-stamped by the couple sync. */
{
  const S = adult('egy');
  fam.introducePartnerProspect(S);
  const pid = S.relations.partnerId;
  const C = JSON.parse(JSON.stringify(S));
  C.people[pid].alive = false; C.people[pid].deathYear = 2025;
  ensureExtendedState(C);
  assert.equal(C.relations.partnerId, null, 'load clears a dead dating partnerId');
  assert.equal(C.marriage.status, 'single', 'load leaves the player single, not dating a dead partner');
  assert.equal(C.marriage.couples.find(c => c.partners.includes(pid)).stage, 'ended',
    'load ends the dead dating couple instead of re-syncing it');
  assert.equal(C.people[pid].relationLabel, 'Late Partner', 'load labels the dead partner late');
}
{
  const { S, partner } = engagedAdult();
  const C = JSON.parse(JSON.stringify(S));
  C.people[partner.id].alive = false; C.people[partner.id].deathYear = 2025;
  ensureExtendedState(C);
  assert.equal(C.relations.partnerId, null, 'load clears a dead fiancé(e) partnerId');
  assert.equal(C.marriage.engagement, null, 'load clears a dead engagement');
  assert.equal(C.marriage.status, 'single', 'load leaves the player single, not engaged to a dead partner');
  assert.equal(C.marriage.couples.find(c => c.partners.includes(partner.id)).stage, 'ended',
    'load ends the dead engaged couple instead of re-syncing it');
}

/* 4. Housing cities: no std_* row sits in a country name, the 21 fixed
   rows sit in their main city, and every housing row's city either
   belongs to its country or is the North Coast region (mapped). */
{
  const expected = { aus: 'Sydney', nld: 'Amsterdam', fra: 'Paris', jpn: 'Tokyo', ita: 'Milan', bra: 'São Paulo', ind: 'Bengaluru' };
  let fixed = 0;
  for (const country of COUNTRY_IDS)
    for (const row of HOUSING_CATALOG[country] || []) {
      if (row.id.startsWith('std_')) {
        if (country !== 'sgp') assert.notEqual(row.city, COUNTRIES[country].name,
          `${row.id} city is not the country name ${COUNTRIES[country].name} (Singapore is a city-state)`);
        assert.equal(cityBelongsToCountry(row.city, country), true,
          `${row.id} sits in ${row.city}, which belongs to ${country}`);
        if (expected[country]) { assert.equal(row.city, expected[country], `${row.id} sits in ${expected[country]}`); fixed++; }
      }
      assert.ok(cityBelongsToCountry(row.city, country) || homePlaceForRegion(row.city),
        `${row.id} city ${row.city} belongs to ${country} or is a mapped region`);
    }
  assert.equal(fixed, 21, 'exactly the 21 country-as-city std rows were fixed');
}

/* 5. North Coast is a region, not a city stamp: renting there puts the
   player in El Alamein with North Coast as the district, and an old
   save stamped North Coast / Italy opens in the real city. */
{
  const S = adult('egy', 50000000);
  assert.equal(econ.rentHousingUnit(S, 'prop_11h-marassi-bay').ok, true, 'North Coast rent succeeds');
  assert.equal(S.city, 'El Alamein', 'moving to the North Coast stamps El Alamein, not the region');
  assert.equal(S.housing.currentDistrict, 'North Coast', 'North Coast stays as the district');
  assert.ok(!hunt.checkInvariants(S).some(f => f.kind === 'city-country'),
    'living on the North Coast raises no city-country finding');

  const C = JSON.parse(JSON.stringify(adult('egy')));
  C.city = 'North Coast'; C.housing.currentDistrict = null;
  ensureExtendedState(C);
  assert.equal(C.city, 'El Alamein', 'load repairs a North Coast city stamp to El Alamein');
  assert.equal(C.housing.currentDistrict, 'North Coast', 'load keeps North Coast as the district');

  const I = JSON.parse(JSON.stringify(adult('ita')));
  I.city = 'Italy';
  ensureExtendedState(I);
  assert.equal(I.city, 'Milan', 'load repairs a country-as-city stamp to the main city');
}

/* 6. applyForJob repeat-same-job refuses and resets nothing; the gate
   list of known probe bugs is empty because the probe now passes. */
{
  const S = adult('egy', 100000);
  const offer = hireBest(S);
  S.career.job.monthsInRole = 30; S.career.job.monthsAtFirm = 30;
  const jobBefore = JSON.stringify(S.career.job);
  const r = career.applyForJob(S, offer);
  assert.equal(r.ok, false, 're-applying for your own job is refused');
  assert.equal(r.msg, `You already hold this job: ${S.career.job.title} at ${offer.employer}. Applying for your own seat changes nothing, so nothing was reset.`,
    'the refusal says you already hold the job');
  assert.equal(S.career.job.monthsInRole, 30, 'tenure in role is not reset by a repeat application');
  assert.equal(JSON.stringify(S.career.job), jobBefore, 'the job record is untouched by a repeat application');
  assert.equal(career.checkJobApplication(S, offer).ok, false, 'the listing gate agrees the seat is already held');
  const otherLevel = career.checkJobApplication(S, { ...offer, level: (offer.level || 0) + 1 });
  assert.ok(!/already hold this job/.test(otherLevel.msg || ''),
    'a different level at the same firm is not refused as the same seat');
  assert.deepEqual(hunt.KNOWN_PROBE_BUGS, [], 'no known probe bugs remain after the fix');
}

/* 7. Harness: A/B alternation is a ledger finding, maxSteps without
   death is a no-death finding, the age cap is not, and finalAge is
   the age the life actually stopped at. */
{
  const alt = Array.from({ length: 12 }, (_, i) => ({ key: i % 2 ? 'Card B' : 'Card A', absMonth: 100 }));
  assert.deepEqual(hunt.alternatingSceneRun(alt), { a: 'Card A', b: 'Card B', count: 12 },
    'twelve A/B presentations in a month are an alternation loop');
  assert.equal(hunt.alternatingSceneRun(alt.slice(0, 11)), null, 'eleven presentations are not yet a loop');
  assert.equal(hunt.alternatingSceneRun(alt.map((e, i) => ({ ...e, absMonth: 100 + i }))), null,
    'two recurring monthly cards over a year are not a loop');
  assert.equal(hunt.alternatingSceneRun(alt.map(e => ({ ...e, key: 'Card A' }))), null,
    'one card repeated is the repeat run, not alternation');

  const spec = { country: 'egy', wealthClass: 'poor', birthYear: 1995, seed: 4242, gender: 'm' };
  const stalled = hunt.runLife(spec, { maxSteps: 5 });
  assert.equal(stalled.diedAge, null, 'a step-exhausted life has no death age');
  assert.equal(stalled.endedBy, 'maxSteps', 'a step-exhausted life ends by maxSteps');
  assert.equal(stalled.finalAge, 3, 'finalAge is the age actually reached, not the age cap');
  const noDeath = stalled.findings.find(f => f.kind === 'no-death');
  assert.ok(noDeath, 'maxSteps without death is a ledger finding, not a silent pass');
  assert.equal(noDeath.severity, 'high', 'no-death is high severity');
  assert.equal(noDeath.detail, 'life did not die: 5 steps exhausted at age 3 (1998-9), before the age cap 105',
    'the no-death finding names steps, age and cap');

  const capped = hunt.runLife(spec, { maxAge: 1 });
  assert.equal(capped.endedBy, 'maxAge', 'reaching the age cap alive ends by maxAge');
  assert.equal(capped.finalAge, 1, 'the capped life stops at the cap age');
  assert.ok(!capped.findings.some(f => f.kind === 'no-death'), 'the age cap working is not a no-death bug');
}
/* 8. Picker parity + ledger dedupe: alternating cards must not share
   salt parity (UAE study-abroad loop: "who pays?" always picked back,
   parents-pay never chosen), one A/B loop is one ledger entry in
   either order, and that exact UAE life now dies clean. */
{
  const S = adult('uae', 100000);
  const whoPays = { title: 'Study abroad: who pays?', choices: [{ label: 'Parents pay' }, { label: 'Back' }] };
  const picked = new Set();
  for (let salt = 1; salt < 40; salt += 2) picked.add(hunt.pickSceneChoiceIndex(S, whoPays, salt));
  assert.deepEqual([...picked].sort(), [0, 1],
    'odd salts on the same 2-choice card reach both choices, not always back');

  const ledger = hunt.buildLedger([
    { kind: 'scene-repeat', detail: 'scenes "Study abroad: subject" and "Study abroad: who pays?" alternated 12 times in a row within a month (A/B loop)', country: 'uae', wealthClass: 'middle', birthYear: 1980, seed: 20524328 },
    { kind: 'scene-repeat', detail: 'scenes "Study abroad: who pays?" and "Study abroad: subject" alternated 12 times in a row within a month (A/B loop)', country: 'uae', wealthClass: 'middle', birthYear: 1980, seed: 20524328 },
  ]);
  assert.equal(ledger.length, 1, 'one A/B loop is one ledger entry in either order');
  assert.equal(ledger[0].count, 2, 'both presentations count as occurrences of the one entry');

  const uae = hunt.runLife({ country: 'uae', wealthClass: 'middle', birthYear: 1980, seed: 20524328, gender: 'm' });
  assert.equal(uae.endedBy, 'death', 'the UAE middle b1980 life dies instead of looping at 18');
  assert.equal(uae.diedAge, 78, 'the UAE life dies at 78'); /* mortality keyed-draws repin: counter-based uniforms replaced the sequential stream, seeded death 79 -> 78, probabilities unchanged, still no findings */
  assert.deepEqual(uae.findings, [], 'the UAE life has no findings');
}
console.log('ok bug-hunt 72 fixes');
