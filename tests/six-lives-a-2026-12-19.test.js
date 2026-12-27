/* Six-lives playtest slice A (2026-12-19): visa outcomes resolve, no
   own-country visitor visas, citizenship button at threshold, family
   route, residence counter, expired passport, repeat-apply locks;
   Egypt/Gulf/Muslim template gating; era naming. Whole sentences and
   exact figures the player sees. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const views = await import('../src/ui/views.js');
const docs = await import('../src/ui/documents.js');
const marriage = await import('../src/systems/marriageFamilyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const fresh = (country = 'egy', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 7, familyTier: 'middle', ...opts });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 6; S.money.cash = 5000000;
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2030, renewals: 1 }];
  return S;
};
const resident = (country, kind, months) => {
  const S = fresh('egy');
  S.country = country; S.city = 'Amsterdam';
  S.legal.citizenships = ['egy'];
  S.legal.residency = { kind, country, permitName: 'Residence permit', sinceYear: 2018, expiresYear: 2030, legalMonths: months, studentMonths: 0 };
  S.legal.passports = [{ country: 'egy', issuedYear: 2023, expiresYear: 2030, renewals: 1 }];
  S.education.languages = ['Arabic', 'Dutch (B1)', 'Turkish (B1)']; /* weak21: naturalisation language gate, recorded */
  S.career.employed = true; S.career.job = { title: 'Clerk', monthlyGross: 3000 }; /* weak21: self-support gate */
  return S;
};

/* 1. A generic visit visa resolves by its deadline, journal + status. */
{
  const S = fresh('egy');
  const spec = visa.visitVisaSpecFor('gbr');
  const res = visa.applyConsularTouristVisa(S, spec.id);
  assert.equal(res.ok, true, res.msg);
  assert.equal(S.legal.pendingVisaApplications.length, 1, 'one application is pending');
  const app = S.legal.pendingVisaApplications[0];
  S.month = ((app.readyMonth - 1) % 12) + 1; S.year = Math.floor((app.readyMonth - 1) / 12);
  visa.processPendingVisaApplications(S);
  assert.equal(S.legal.pendingVisaApplications.length, 0, 'the application is not left OPEN past its deadline');
  assert.equal(S.legal.visaDecisions.length, 1, 'the decision is recorded');
  assert.ok(['granted', 'refused'].includes(S.legal.visaDecisions[0].outcome), 'the outcome is grant or refuse, never silence');
  assert.ok(S.journal.some(j => /UK Standard Visitor/.test(j.text)), 'the journal names the decided visa');
  /* An old application with no deadline still resolves. */
  S.legal.pendingVisaApplications.push({ key: 'tourist_visit_can', kind: 'tourist', specId: 'visit_can', lodgedAbs: 1 });
  visa.processPendingVisaApplications(S);
  assert.equal(S.legal.pendingVisaApplications.length, 0, 'a deadline-less application resolves instead of staying OPEN');
  assert.equal(S.legal.visaDecisions.length, 2, 'its decision is recorded too');
  /* An unknown kind refuses loudly, never vanishes. */
  S.legal.pendingVisaApplications.push({ key: 'mystery', kind: 'mystery', label: 'Mystery application', readyMonth: S.year * 12 + S.month });
  visa.processPendingVisaApplications(S);
  assert.equal(S.legal.pendingVisaApplications.length, 0, 'an unknown application kind is closed');
  assert.equal(S.legal.visaDecisions.at(-1).outcome, 'refused', 'the unknown kind is refused on the record');
}

/* 2. Citizens are not offered a visitor visa to their own country. */
{
  const S = fresh('fra');
  S.legal.citizenships = ['fra'];
  assert.ok(!visa.embassyDeskSpecs(S).some(s => (s.countries || [s.country]).includes('fra')),
    'a French citizen is offered no Schengen visitor visa at the desk');
  const res = visa.applyConsularTouristVisa(S, 'schengen_c');
  assert.equal(res.ok, false, 'applying anyway is refused');
  assert.equal(res.msg, 'You are a citizen there. Citizens do not apply for a visitor visa to their own country. No fee is due.');
}

/* 3. Citizenship button at the residence threshold; counter in months. */
{
  const S = resident('nld', 'work_visa', 60); /* Netherlands: 5 years */
  const elig = visa.citizenshipEligibility(S);
  assert.equal(elig.ok, true, elig.reason || 'eligible at five counted years without waiting for PR first');
  const html = views.renderWorldTabHtml(S, {});
  assert.ok(html.includes('data-action="apply-citizenship"'), 'the World tab shows the citizenship button at the threshold');
  assert.ok(strip(html).includes('60 counted months'), 'the residence counter prints counted months, not only whole years');
  const res = visa.applyCitizenship(S);
  assert.equal(res.ok, true, res.msg);
  assert.equal(visa.citizenshipEligibility(S).ok, false, 'a second application is locked while one is pending');
  const tur = resident('tur', 'work_visa', 60); tur.city = 'Istanbul';
  assert.equal(visa.citizenshipEligibility(tur).ok, true, 'Turkey citizenship at 5 years does not wait for 8-year PR');
  const under = resident('nld', 'work_visa', 59);
  assert.equal(visa.citizenshipEligibility(under).ok, false, 'one month under the threshold is not eligible');
}

/* 4. Family route recognizes a spouse living here. */
{
  const S = resident('gbr', 'work_visa', 12); S.city = 'London';
  const spouse = Object.values(S.people).find(p => p.role === 'mother') || Object.values(S.people)[0];
  spouse.alive = true; spouse.residenceCountry = 'gbr'; delete spouse.country;
  S.relations.spouseIds = [spouse.id];
  assert.equal(visa.spouseHereForFamilyRoute(S)?.id, spouse.id, 'a spouse recorded by residenceCountry is recognized');
  assert.equal(visa.familyRouteLock(S), '', 'the family route is open');
  const res = visa.applyFamilyRoute(S);
  assert.equal(res.ok, true, res.msg);
  const app = S.legal.pendingVisaApplications.at(-1);
  S.month = ((app.readyMonth - 1) % 12) + 1; S.year = Math.floor((app.readyMonth - 1) / 12);
  visa.processPendingVisaApplications(S);
  assert.equal(S.legal.residency.familySponsored, true, 'the family route grants family residence');
  assert.equal(S.legal.visaDecisions.at(-1).outcome, 'granted', 'the grant is on the record');
}

/* 5. Expired passport blocks every desk the same way. */
{
  const S = resident('nld', 'work_visa', 60);
  S.legal.passports[0].expiresYear = 2025; S.legal.residency.expiresYear = 2025; S.legal.residency.expiresMonth = 7;
  assert.match(visa.citizenshipEligibility(S).reason, /passport is expired/, 'citizenship needs a valid passport');
  assert.match(visa.renewCurrentPermit(S).msg, /passport is expired/, 'permit renewal needs a valid passport');
  assert.equal(visa.premiumResidencyQuote(S, 'nld').ok, false, 'golden/premium needs a valid passport');
  const sp = Object.values(S.people).find(p => p.alive); sp.residenceCountry = 'nld'; S.relations.spouseIds = [sp.id];
  assert.match(visa.familyRouteLock(S) || '', /passport is expired/, 'the family route needs a valid passport');
}

/* 6. Repeat apply buttons are disabled while pending. */
{
  const S = fresh('egy');
  const spec = visa.visitVisaSpecFor('gbr');
  assert.equal(visa.applyConsularTouristVisa(S, spec.id).ok, true, 'first application lodges');
  assert.equal(visa.applyConsularTouristVisa(S, spec.id).ok, false, 'the same visa cannot be applied for twice at once');
  const html = views.renderWorldTabHtml(S, {});
  assert.ok(strip(html).includes('Application pending'), 'the pending button says so instead of inviting a repeat');
  assert.ok(visa.visaApplicationBlock(S, `tourist_${spec.id}`, spec.label), 'the pending block is named');
}

/* 7. Shabka/mahr/Qa'ima only in Egypt/Gulf/Muslim contexts. */
{
  for (const country of ['tur', 'ind', 'sgp']) {
    const S = fresh(country);
    S.player.religion = 'none';
    const q = marriage.engagementQuote(S);
    assert.equal(q.shabkaGrams, 0, `${country}: no shabka outside Egypt/Gulf`);
    assert.equal(q.mahrPrompt + q.mahrDeferred, 0, `${country}: no mahr for a non-Muslim`);
    assert.equal(marriage.qaimaQuote(S).signed, false, `${country}: no Qa'ima outside Egypt`);
    assert.ok(q.ringCost > 0, `${country}: a ring is priced instead`);
  }
  const london = fresh('gbr'); london.player.religion = 'muslim';
  const q = marriage.engagementQuote(london);
  assert.ok(q.mahrPrompt > 0, 'a Muslim marriage in London can agree mahr');
  assert.equal(q.shabkaGrams, 0, 'but shabka stays an Egypt/Gulf custom');
  assert.equal(marriage.qaimaQuote(london).signed, false, 'and Qa\'ima stays Egyptian');
  const cairo = fresh('egy'); cairo.player.religion = 'muslim';
  assert.ok(marriage.engagementQuote(cairo).shabkaGrams > 0, 'Egypt keeps the shabka');
  assert.equal(marriage.qaimaQuote(cairo).signed, true, 'Egypt keeps the Qa\'ima');
}

/* 8. Hawala only on Egypt/Gulf corridors or for a Muslim sender. */
{
  const mk = (from, to, religion) => {
    const S = fresh(from); S.player.religion = religion;
    const rec = S.people[S.relations.motherId]; rec.alive = true; rec.age = 60;
    rec.country = to; rec.residenceCountry = to;
    return cls.remittanceChannelsFor(S, rec.id).channels.map(c => c.id);
  };
  assert.ok(!mk('usa', 'deu', 'none').includes('informal_hawala'), 'USA to Germany, non-Muslim: no hawala desk');
  assert.ok(mk('usa', 'egy', 'none').includes('informal_hawala'), 'USA to Egypt: hawala is offered');
  assert.ok(mk('uae', 'ind', 'none').includes('informal_hawala'), 'UAE corridor: hawala is offered');
  assert.ok(mk('usa', 'deu', 'muslim').includes('informal_hawala'), 'a Muslim sender may use hawala');
}

/* 9. Deferred mahr and UK divorce law do not leak. */
{
  const { deferredMahrDebt } = await import('../src/systems/estateShares.js');
  const S = fresh('gbr'); S.player.religion = 'none';
  S.player.gender = 'm';
  S.marriage.couples = [{ id: 'c1', stage: 'married', country: 'gbr', partners: ['player', 'wife1'], money: { mahrDeferred: 5000, mahrDeferredPaid: 0 } }];
  assert.equal(deferredMahrDebt(S, 'player').owed, 0, 'no deferred mahr debt for a non-Muslim English marriage');
  S.player.religion = 'muslim';
  assert.equal(deferredMahrDebt(S, 'player').owed, 5000, 'a Muslim marriage elsewhere still owes its deferred mahr');
}

/* 10. Era naming. */
{
  assert.equal(docs.passportAuthorityFor('can', 1972), 'DEPT OF EXTERNAL AFFAIRS · OTTAWA', 'no IRCC on a 1972 Canadian booklet');
  assert.equal(docs.passportAuthorityFor('can', 2020), 'IRCC · OTTAWA', 'IRCC once it exists');
  const { clubsOpenIn } = await import('../src/data/educationExtras.js');
  assert.ok(!clubsOpenIn('school', 1979).some(c => c.id === 'coding'), 'no Coding Club in 1979');
  assert.ok(clubsOpenIn('school', 1995).some(c => c.id === 'coding'), 'Coding Club once home computers spread');
  const { formatMoney, currencyForCountryYear, setMoneyYear } = await import('../src/data/countries.js');
  assert.equal(currencyForCountryYear('nld', 1990).code, 'NLG', 'Netherlands 1990 money is guilders, not EUR');
  assert.equal(currencyForCountryYear('fra', 1990).code, 'FRF', 'France 1990 money is francs, not EUR');
  assert.equal(formatMoney(100, 'fra', false, 1990), '656 FRF', 'a 1990 French amount prints in francs at the fixed rate');
  assert.equal(formatMoney(100, 'fra', false, 2025), '100 EUR', 'a 2025 French amount prints in euros');
  setMoneyYear(null);
  const { MAJORS, majorLabelFor, getSchoolsFor, getHospitalsFor } = await import('../src/data/institutions.js');
  const cs = MAJORS.find(m => m.id === 'cs');
  assert.ok(!/AI|Cybersecurity/.test(majorLabelFor(cs, 1990)), 'no AI/cybersecurity degree name in 1990');
  const { GLOBAL_MARKET_ASSETS, marketAssetName } = await import('../src/data/megaFinanceAndMarkets.js');
  const sp = GLOBAL_MARKET_ASSETS.find(a => a.id === 'idx_sp500');
  assert.match(marketAssetName(sp, 1994), /SPY/, 'SPY is the 1994 name');
  assert.match(marketAssetName(sp, 2015), /SPY/, 'SPY is still SPY in 2015, not renamed VOO');
  for (const c of ['can', 'tur']) {
    assert.ok(!getSchoolsFor(c, 2025).some(s => /^(Canada|Turkey) Public School$/.test(s.name)), `${c}: no generic country-named public school`);
  }
  for (const [c, city] of [['jpn', 'Osaka'], ['bra', 'Rio de Janeiro'], ['fra', 'Toulouse']]) {
    assert.ok(getHospitalsFor(c, 2025, city).some(h => h.city === city), `${city} has a hospital in ${city}`);
  }
}

/* 11. A Sorbonne postgraduate lives in Paris, not Toulouse. */
{
  const S = fresh('fra'); S.city = 'Toulouse'; S.player.age = 24;
  S.education.degrees = ['cs']; S.education.stage = 'completed';
  const { getUniversitiesFor } = await import('../src/data/institutions.js');
  const sorbonne = getUniversitiesFor('fra', 2025).find(u => /Sorbonne/.test(u.name));
  assert.ok(sorbonne, 'Sorbonne is in the French list');
  const res = cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash', sorbonne.id, 'cs');
  assert.equal(res.ok, true, res.msg);
  assert.equal(S.city, 'Paris', 'enrolling at Sorbonne moves the student to Paris');
}

console.log('six-lives-a-2026-12-19: all assertions passed');
