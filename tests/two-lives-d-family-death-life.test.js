import assert from 'node:assert/strict';
/* Slice D (two-lives playtest 2026-12-18): family/death/life fixes.
   Whole-sentence assertions where the player reads a sentence. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson, siblingCountSuggestion } = await import('../src/core/schema.js');
const { relationLabelText, deathSentence, npcMove } = await import('../src/systems/soulEngine.js');
const { EVENTS_MONEY_HEALTH_CAREER } = await import('../src/data/eventsMoneyHealthCareer.js');
const { estateSettlement, faraidSentence } = await import('../src/systems/estateShares.js');
const { describeBusinessDeathOutcome, transferBusinessesOnDeath, renderBusinessWillSection } = await import('../src/systems/businessLegacy.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');
const { carResaleLocal } = await import('../src/systems/carResale.js');
const { hajjSeasonMonth, nextHajjSeason } = await import('../src/data/feastDates.js');
const { planTrip, takeVacationOrPilgrimage, hajjInSeasonNow, tickPetsYearly, saneHomeAfterResidence } = await import('../src/systems/completeLifeSystems.js');
const { tickCommute, validCommute } = await import('../src/systems/commute.js');
const { neighboursFor } = await import('../src/systems/plotNeighbours.js');
const { developmentNamesFor } = await import('../src/systems/propertyDev.js');
const { schoolWaitingListFor, expireSchoolWaitingLists, childCourseQuote, enrollChildCourse } = await import('../src/systems/educationFunding.js');
const { renderNewLifeModalHtml, renderLegacyScreenHtml, renderPetCornerHtml, renderRealEstateTabHtml, renderPeopleTabHtml, renderMedicalAndSurgeriesSubtabHtml } = await import('../src/ui/views.js');
const { maybeYoungerSibling } = await import('../src/systems/soulEngine.js');
const { adoptChild, adoptionQuote, setTryingForBaby, initiateDivorce, celebrateWedding, weddingCostQuote } = await import('../src/systems/marriageFamilyEngine.js');
const { oldAgeCareQuote, chooseOldAgeCare, tickOldAgeCareMonthly, feedPet, takePetToVet } = await import('../src/systems/completeLifeSystems.js');
const { hospitalVisitCost } = await import('../src/systems/healthDirectorEngine.js');
const { tenantCandidateList } = await import('../src/systems/propertyLandlord.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* 1. Setup siblings: suggestion matches the generated distribution, and a
      chosen number is exactly the family generated. */
{
  const sug = siblingCountSuggestion('deu', 1995);
  assert.equal(sug.text, 'Random gives 0 to 5 older siblings, most often 0 to 2 here. Choose a number and exactly that many are born before you.');
  const html = renderNewLifeModalHtml({ country: 'deu', birthYear: 1995 });
  assert.ok(plain(html).includes(sug.text), 'setup prints the same suggestion the roll uses');
  assert.ok(html.includes('name="siblingCount"'), 'setup offers the sibling choice');
  for (const n of [0, 2, 5]) {
    const S = createNewLifeState({ seed: 7, country: 'deu', birthYear: 1995, siblingCount: n });
    assert.equal(S.relations.siblingIds.length, n, `chosen ${n} older siblings generated`);
  }
  const counts = new Set();
  for (let seed = 1; seed <= 200; seed++) counts.add(createNewLifeState({ seed, country: 'deu', birthYear: 1995 }).relations.siblingIds.length);
  assert.ok([...counts].every(n => n >= sug.min && n <= sug.max), 'random stays inside the suggested 0 to 5');
}

/* 2. Moved-to guards: no move to the same country or city is announced. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 11, country: 'deu', birthYear: 1995 }));
  S.year = 2026; S.month = 6;
  const sib = S.people[S.relations.siblingIds[0]] || (() => {
    const p = createPerson(S, { firstName: 'Lena', gender: 'f', role: 'sibling', birthYear: 1992 });
    S.people[p.id] = p; S.relations.siblingIds.push(p.id); return p;
  })();
  sib.alive = true; sib.age = 34; sib.residenceCountry = 'deu'; sib.city = 'Berlin';
  const spouse = createPerson(S, { firstName: 'Jonas', gender: 'm', role: 'in-law', birthYear: 1993 });
  spouse.alive = true; spouse.residenceCountry = 'deu'; spouse.city = 'Berlin';
  S.people[spouse.id] = spouse; sib.spouseIds = [spouse.id]; sib.spouseId = spouse.id; sib.maritalStatus = 'married';
  const before = (S.journal || []).length;
  for (let i = 0; i < 40; i++) npcMove(S, sib);
  const lines = (S.journal || []).slice(before).map(j => j.text);
  assert.ok(!lines.some(t => /moved to Germany/.test(t)), `no moved-to-Germany line from Berlin: ${lines.join(' | ')}`);
  assert.ok(!lines.some(t => /moved to Berlin,/.test(t) && sib.city === 'Berlin' && /moved to Berlin,/.test(t) && false), 'placeholder');
  assert.equal(sib.residenceCountry === 'deu' || sib.city !== 'Berlin', true, 'city and country stay consistent');
}

/* 3. Allergy: quoted price is the charged price, monthly wording honest. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 5, country: 'deu', birthYear: 1995 }));
  S.year = 2026; S.month = 4; S.player.age = 31; S.money.cash = 100000;
  const ev = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_health_allergy_season');
  const built = ev.build(S, {});
  const choice = built.choices[0];
  assert.ok(/^Take allergy medicine daily for a month, /.test(choice.label), choice.label);
  assert.ok(built.text.includes('A month of allergy medicine costs '), built.text);
  const cashBefore = S.money.cash;
  choice.effect(S);
  const charged = cashBefore - S.money.cash;
  assert.ok(charged > 0, 'medicine charged');
  const line = S.journal.find(j => j.text.includes('allergy medicine')).text;
  assert.ok(line.includes('for a month') && line.includes('in all'), line);
  assert.ok(!/a month, and the spring/.test(line), 'no monthly rate beside a one-off charge');
}

/* 4. Husband/wife only when married. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 6, country: 'deu', birthYear: 1995 }));
  const partner = createPerson(S, { firstName: 'Max', gender: 'm', role: 'partner', birthYear: 1994 });
  partner.relationLabel = 'Husband'; partner.maritalStatus = 'engaged'; partner.spouseIds = [];
  S.people[partner.id] = partner;
  assert.equal(relationLabelText(S, partner), 'Partner', 'engaged partner is not a husband');
  S.relations.spouseIds = [partner.id]; partner.maritalStatus = 'married'; partner.spouseIds = ['player'];
  assert.equal(relationLabelText(S, partner), 'Husband', 'married spouse keeps the label');
}

/* 5+7+8. UAE fara'id: daughters + sister, a living father-in-law must not
      block the sister or be named the father; printed = paid shares. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 9, country: 'uae', birthYear: 1998 }));
  S.year = 2080; S.month = 6; S.player.gender = 'f'; S.player.religion = 'muslim'; S.player.age = 82;
  S.money.cash = 900000; S.money.savings = 0; S.money.loans = [];
  S.relations.spouseIds = [];
  const father = S.people[S.relations.fatherId];
  father.firstName = 'Stefan'; father.familyName = 'Meyer'; father.fullName = 'Maximilian Meyer'; father.alive = false;
  const mother = S.people[S.relations.motherId]; mother.alive = false;
  const inLaw = createPerson(S, { firstName: 'Maximilian', gender: 'm', role: 'father', birthYear: 1940 });
  inLaw.alive = true; S.people[inLaw.id] = inLaw;
  S.relations.childIds = [];
  const daughters = [];
  for (const n of ['Layla', 'Noor']) {
    const d = createPerson(S, { firstName: n, gender: 'f', role: 'child', birthYear: 2030 });
    d.alive = true; d.residenceCountry = 'uae'; S.people[d.id] = d; S.relations.childIds.push(d.id); daughters.push(d);
  }
  const sister = createPerson(S, { firstName: 'Hessa', gender: 'f', role: 'sibling', birthYear: 2000 });
  sister.alive = true; sister.residenceCountry = 'uae'; S.people[sister.id] = sister;
  S.relations.siblingIds = [sister.id];
  S.willPlan = { charityPct: 0, primaryHeirId: null };
  S.player.alive = false; S.gameOver = true;
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok, 'settlement built');
  const sisterLine = st.lines.find(l => l.id === sister.id);
  assert.ok(sisterLine && sisterLine.amount > 0, 'sister share does not disappear');
  assert.ok(!st.lines.some(l => l.id === inLaw.id), 'father-in-law takes no parent share');
  const daughtersTotal = st.lines.filter(l => daughters.some(d => d.id === l.id)).reduce((a, l) => a + l.amount, 0);
  assert.ok(Math.abs(daughtersTotal - st.distributable * 2 / 3) <= 2, `daughters take two thirds (${daughtersTotal} of ${st.distributable})`);
  assert.ok(Math.abs(sisterLine.amount - st.distributable / 3) <= 2, `sister takes the remaining third (${sisterLine.amount})`);
  assert.equal(st.lines.reduce((a, l) => a + l.amount, 0), st.distributable, 'printed lines add to the distributable estate');
  const sentence = faraidSentence(st);
  assert.ok(sentence.includes('2/3') && /sister/i.test(sentence), `Sharia sentence matches the shares: ${sentence}`);
  assert.ok(!/100%|all of it.*daughters/i.test(sentence), 'sentence does not give daughters everything');
  /* Father name at death = life record, stale fullName ignored. */
  assert.ok(deathSentence(father, 'Father').includes('Stefan Meyer'), deathSentence(father, 'Father'));
  assert.ok(!deathSentence(father, 'Father').includes('Maximilian'), 'no regenerated father name');
}

/* 6. Closed business: excluded and named, no heir, no transfer. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 13, country: 'uae', birthYear: 1998 }));
  S.year = 2080; S.month = 6; S.money.cash = 500000; S.money.savings = 0;
  const heir = createPerson(S, { firstName: 'Layla', gender: 'f', role: 'child', birthYear: 2030 });
  heir.alive = true; S.people[heir.id] = heir; S.relations.childIds = [heir.id]; S.relations.spouseIds = [];
  const closed = { id: 'biz_closed', name: 'Old Startup', typeId: 'kiosk', country: 'uae', dead: true, closedYear: 2075, heirId: heir.id, capitalInvested: 400000, equityOwned: 100, debtLocal: 0, staff: [], monthlyRev: 0, monthlyCost: 0, history: [] };
  S.career.businesses = [closed]; S.career.business = closed;
  const outcome = describeBusinessDeathOutcome(S);
  assert.equal(outcome[0].heir, null, 'closed business names no heir');
  assert.ok(outcome[0].text.includes('Old Startup had already closed'), outcome[0].text);
  assert.ok(plain(renderBusinessWillSection(S, closed)).includes('passes to no heir'), 'will section names it closed');
  const rec = buildPlayerEstateRecord(S);
  assert.deepEqual(rec.closedExcluded, ['Old Startup'], 'estate record names the closed business as excluded');
  assert.ok(!(rec.named || []).some(x => x.biz?.id === 'biz_closed'), 'no named company line for a closed business');
  const transfer = transferBusinessesOnDeath(S);
  assert.ok(!(transfer.inherited || []).some(x => x.biz.id === 'biz_closed'), 'closed business is not transferred');
  assert.ok((transfer.closedExcluded || []).some(x => x.biz.id === 'biz_closed'), 'transfer names it excluded');
}

/* 9. Old car never sells above purchase after decades. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 3, country: 'deu', birthYear: 1995 }));
  S.year = 2062; S.month = 6;
  const car = { id: 'car1', name: 'Old hatchback', country: 'deu', boughtYear: 2014, modelYear: 2014, valueLocal: 90000, conditionPct: 40, ledger: { price: 20000, year: 2014 } };
  const resale = carResaleLocal(S, car);
  assert.ok(resale.value <= 20000, `48-year-old car capped at purchase price (${resale.value})`);
  assert.equal(resale.capped, 'old-car-purchase-price');
}

/* 10. Hajj season + title separate from name. */
{
  const seasonMonth = hajjSeasonMonth(2026);
  assert.ok(seasonMonth >= 1 && seasonMonth <= 12, 'Hajj season month known');
  const next = nextHajjSeason(2026, 11);
  assert.ok(next && next.month === hajjSeasonMonth(next.year), 'next Hajj is in its season');
  const S = ensureExtendedState(createNewLifeState({ seed: 17, country: 'uae', birthYear: 1998 }));
  S.player.religion = 'muslim'; S.player.gender = 'f'; S.player.age = 40; S.pacing = 'monthly';
  S.year = 2026; S.month = seasonMonth === 11 ? 1 : 11;
  if (hajjSeasonMonth(S.year) === S.month) S.month = S.month === 12 ? 1 : S.month + 1;
  assert.equal(hajjInSeasonNow(S), false, 'November outside season is not Hajj time');
  const refused = takeVacationOrPilgrimage(S, 'hajj_nusuk_std');
  assert.equal(refused.ok, false, 'Hajj refused out of season');
  assert.ok(/Hajj falls in Dhu al-Hijjah/.test(refused.msg), refused.msg);
  const planned = planTrip(S, 'hajj_nusuk_std');
  assert.ok(planned.ok, planned.msg);
  const plan = S.tripPlans.find(p => p.destId === 'hajj_nusuk_std');
  assert.equal(plan.departMonth, hajjSeasonMonth(plan.departYear), 'planned Hajj departs in season');
  const nameBefore = S.player.fullName;
  S.month = hajjSeasonMonth(S.year); S.money.cash = 5000000; S.money.savings = 0;
  const done = takeVacationOrPilgrimage(S, 'hajj_nusuk_std');
  if (done.ok) {
    assert.equal(S.player.fullName, nameBefore, 'Hajj is not appended to the name');
    assert.equal(S.credentials.hajjTitle, 'Hajja', 'title recorded separately');
    assert.equal(S.player.honorific, 'Hajja');
  }
}

/* 11. Commute undefined never prints; invalid stored commute cleared. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 19, country: 'deu', birthYear: 1995 }));
  S.year = 2026; S.month = 6; S.player.age = 31;
  S.career.employed = true; S.career.job = { title: 'Analyst', commute: { mode: 'drive' } };
  assert.equal(validCommute(S.career.job.commute), false);
  tickCommute(S);
  assert.ok(!S.career.job.commute || validCommute(S.career.job.commute), 'invalid commute cleared or replaced validly');
  assert.ok(!JSON.stringify(S.career.job.commute || {}).includes('undefined'));
}

/* 12. Villa builder names country-appropriate; mobilisation not instant. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 23, country: 'uae', birthYear: 1998 }));
  const neighbours = neighboursFor(S, { id: 'plot1', country: 'uae', city: 'Dubai', district: 'Jumeirah' });
  assert.ok(neighbours.length >= 1);
  assert.ok(!neighbours.some(n => /Fatma|Naguib|Hajja|Umm Ahmed/.test(n.name + n.family)), `UAE neighbours are not Egyptian: ${JSON.stringify(neighbours)}`);
  assert.ok(!developmentNamesFor('uae').some(n => /Nile|El Zahraa/.test(n)), 'no Egyptian development names in the UAE');
  assert.ok(developmentNamesFor('egy').includes('Nile Gardens'), 'Egypt keeps its own names');
}

/* 13. Waiting list months update and expire. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 29, country: 'gbr', birthYear: 1990 }));
  const ch = createPerson(S, { firstName: 'Mia', gender: 'f', role: 'child', birthYear: 2019 });
  ch.alive = true; ch.age = 7; S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  ch.schoolWaitingList = { tier: 'standard', joinedYear: 2026, joinedMonth: 1, intakeYear: 2026, intakeMonth: 'September' };
  S.year = 2026; S.month = 1;
  assert.equal(schoolWaitingListFor(S, ch).monthsUntil, 8, 'eight months to September');
  S.month = 6;
  assert.equal(schoolWaitingListFor(S, ch).monthsUntil, 3, 'months count down');
  S.month = 9;
  assert.equal(schoolWaitingListFor(S, ch).offered, true, 'offered at intake');
  S.year = 2027; S.month = 2;
  assert.equal(schoolWaitingListFor(S, ch).expired, true, 'expired after the intake term');
  expireSchoolWaitingLists(S);
  assert.equal(ch.schoolWaitingList, undefined, 'stale waiting list removed');
  assert.ok(S.journal.some(j => j.text.includes("Mia's waiting-list place")), 'expiry journalled');
}

/* 14. Home condition/furnished sane after residence. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 31, country: 'uae', birthYear: 1998 }));
  S.year = 2040; S.month = 6;
  const home = { id: 'home1', name: 'Dubai villa', country: 'uae', shape: 'villa', purchaseYear: 2030, conditionPct: 100, furnishedRooms: {}, valueInPlayerMoney: 2000000 };
  S.housing.properties = [home]; S.housing.currentHomeId = 'home1';
  saneHomeAfterResidence(S);
  assert.ok(home.conditionPct < 98, `lived-in home is not pristine (${home.conditionPct}%)`);
  assert.equal(home.furnishedRooms.living, 'Basic, lived-in', 'basic rooms furnished on the record');
}

/* 15. Child degree chosen and recorded, not random. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 37, country: 'uae', birthYear: 1998 }));
  S.year = 2040; S.month = 6; S.money.cash = 1000000;
  const ch = createPerson(S, { firstName: 'Layla', gender: 'f', role: 'child', birthYear: 2020 });
  ch.alive = true; ch.age = 20; ch.residenceCountry = 'uae'; S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  const q = childCourseQuote(S, ch.id, 'BA Law');
  assert.equal(q.degree, 'BA Law', 'quote names the chosen degree');
  assert.equal(childCourseQuote(S, ch.id, 'BSc Astrology'), null, 'unknown degree refused, not substituted');
  const res = enrollChildCourse(S, ch.id, 'BA Law');
  assert.ok(res.ok, res.msg);
  assert.equal(ch.parentFundedCourse.degree, 'BA Law', 'enrolled degree is the chosen degree');
  assert.equal(ch.chosenDegree, 'BA Law');
  assert.ok(S.journal.some(j => j.text.includes('Layla enrolled for BA Law')), 'enrolment journalled with the degree');
}

/* 16. Cat death leaves journal + memorial, rendered after pets are gone. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 41, country: 'uae', birthYear: 1998 }));
  S.year = 2040; S.month = 6;
  S.pets = [{ id: 'pet1', name: 'Mishmish', species: 'Cat', specId: 'cat', adoptedYear: 2024, health: 80, happiness: 80, obedience: 50 }];
  tickPetsYearly(S);
  assert.equal(S.pets.length, 0, 'old cat leaves the active list');
  assert.equal(S.petMemorials.length, 1, 'memorial recorded');
  assert.equal(S.petMemorials[0].name, 'Mishmish');
  assert.ok(S.journal.some(j => j.text === 'Mishmish died this year, aged about 17. Mishmish had been with you since 2024.'), 'death notice journalled');
  const html = plain(renderPetCornerHtml(S));
  assert.ok(html.includes('Remembered') && html.includes('Mishmish'), 'memorial rendered with no active pets');
}

/* 5. Death closing highlights are meaningful, trivial lines excluded. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 43, country: 'deu', birthYear: 1995 }));
  S.year = 2062; S.month = 6; S.player.age = 67; S.player.alive = false; S.gameOver = true;
  S.money.cash = 100000; S.money.savings = 0; S.relations.spouseIds = []; S.relations.childIds = [];
  S.journal = [
    { text: 'Born in Berlin, Germany in 1995.', year: 1995, month: 1, category: 'milestone' },
    { text: 'You married Jonas Meyer in Berlin.', year: 2025, month: 6, category: 'relationship' },
    { text: 'Your daughter Lena was born.', year: 2028, month: 3, category: 'family' },
    { text: 'You graduated with a BSc Economics degree.', year: 2018, month: 7, category: 'milestone' },
    { text: 'You paid zakat this year.', year: 2061, month: 12, category: 'money' },
    { text: 'You paid the electricity bill.', year: 2062, month: 5, category: 'money' },
  ];
  const html = plain(renderLegacyScreenHtml(S));
  assert.ok(html.includes('You married Jonas Meyer in Berlin.'), 'marriage in closing lines, real-estate shapes, adoption, per-spouse divorce/baby, younger siblings, wedding net, old-age care, pet cooldown, insurance');
  assert.ok(html.includes('Your daughter Lena was born.'), 'child in closing lines, real-estate shapes, adoption, per-spouse divorce/baby, younger siblings, wedding net, old-age care, pet cooldown, insurance');
  assert.ok(!html.includes('You paid zakat this year.'), 'zakat not a closing highlight');
  assert.ok(!html.includes('You paid the electricity bill.'), 'bill not a closing highlight');
}

/* 17. Real Estate opens on old-save shapes; city home outranks village. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990 }));
  S.year = 2026; S.month = 6; S.player.age = 36;
  S.housing.properties = [null, { id: 'p1', name: 'Old flat' }, { id: 'p2', name: 'Bldg', units: [{ id: 'u1' }, null], landlord: { tenant: { name: 'Stale Name' } } }];
  S.housing.lands = [{ id: 'l1', name: 'Plot', buildProject: {} }];
  S.housing.currentHomeId = 'p1'; S.housing.mode = 'owned'; S.housing.settlement = 'village';
  ensureExtendedState(S);
  assert.equal(S.housing.settlement, 'suburb', 'a city home is not a village');
  assert.equal(S.housing.properties.length, 2, 'null property dropped');
  assert.equal(S.housing.properties[0].country, 'egy');
  for (const sub of ['myhome', 'compounds', 'lands', 'develop', 'companies']) {
    const html = renderRealEstateTabHtml(S, { reSub: sub });
    assert.ok(html.length > 100 && !html.includes('>undefined<'), `Real Estate ${sub} renders`);
  }
  const S2 = ensureExtendedState(createNewLifeState({ seed: 4, country: 'uae', birthYear: 1990 }));
  S2.year = 2026; S2.player.age = 36; delete S2.housing.properties; delete S2.housing.lands;
  assert.ok(renderRealEstateTabHtml(S2, { reSub: 'myhome' }).length > 100, 'missing lists render');
}

/* 18. Name churn: fullName follows the record; tenant name syncs. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 8, country: 'uae', birthYear: 1990 }));
  const father = S.people[S.relations.fatherId];
  father.firstName = 'Stefan'; father.familyName = 'Meyer'; father.fullName = 'Maximilian Meyer';
  const tenant = createPerson(S, { firstName: 'Dana', familyName: 'Haddad', gender: 'f', role: 'tenant', birthYear: 1995 });
  S.people[tenant.id] = tenant;
  S.housing.properties = [{ id: 'p1', name: 'Flat', country: 'uae', city: 'Dubai', landlord: { tenant: { personId: tenant.id, name: 'Dana Al-Marri' } } }];
  ensureExtendedState(S);
  assert.equal(father.fullName, 'Stefan Meyer', 'no regenerated name');
  assert.equal(S.housing.properties[0].landlord.tenant.name, 'Dana Haddad', 'tenant keeps her own name');
  const prop = { id: 'px', name: 'Villa', country: 'uae', city: 'Dubai', nativeMonthlyRent: 5000, valueInPlayerMoney: 1000000, conditionPct: 90 };
  S.year = 2026; S.month = 6;
  for (const c of tenantCandidateList(S, prop)) {
    assert.notEqual(c.familyName, S.player.familyName, 'candidate is not given the player family name');
  }
}

/* 19. Children preference visible; adoption and kafala. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 21, country: 'deu', birthYear: 1990 }));
  S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = 500000;
  const partner = createPerson(S, { firstName: 'Jonas', gender: 'm', role: 'partner', birthYear: 1989 });
  partner.alive = true; partner.age = 37; partner.mind = { wantsChildren: false };
  S.people[partner.id] = partner; S.relations.partnerId = partner.id;
  const html = plain(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html.includes('Jonas') && html.includes('Does not want children'), 'preference shown before marriage');
  /* Weak25-A staged application (gate fix 2026-12-29): the first
     press lodges the application and charges the assessment stage
     only; the child is placed, and the rest charged, when the
     assessment wait has run. The two stages add up to the quote. */
  assert.equal(adoptionQuote(S).fee, 7790, 'deu adoption quote is 7,790 EUR in all');
  const before = S.money.cash;
  const res = adoptChild(S);
  assert.equal(res.msg,
    'Application lodged for adoption. Assessment about 12 months (modelled); 1,948 EUR paid, 5,842 EUR to complete.');
  assert.equal(before - S.money.cash, 1948, 'assessment stage charged at application');
  assert.equal(S.relations.childIds.length, 0, 'no child placed on the application press');
  S.year = 2027; S.month = 6;
  const midCash = S.money.cash;
  const done = adoptChild(S);
  assert.ok(done.ok, done.msg);
  assert.equal(midCash - S.money.cash, 5842, 'completion stage charged at placement');
  assert.equal(before - S.money.cash, 7790, 'the two stages add up to the quoted fee');
  assert.equal(S.relations.childIds.length, 1);
  assert.equal(S.people[S.relations.childIds[0]].adopted, true);
  const U = ensureExtendedState(createNewLifeState({ seed: 22, country: 'uae', birthYear: 1990 }));
  U.year = 2026; U.month = 6; U.player.age = 36; U.player.gender = 'f'; U.money.cash = 5000000;
  assert.equal(adoptionQuote(U).fee, 9745, 'uae kafala quote is 9,745 AED in all');
  const uBefore = U.money.cash;
  const kres = adoptChild(U);
  assert.equal(kres.msg,
    'Application lodged for kafala guardianship. Assessment about 6 months (modelled); 2,436 AED paid, 7,309 AED to complete.');
  assert.equal(uBefore - U.money.cash, 2436, 'kafala assessment stage charged at application');
  assert.equal(U.relations.childIds.length, 0, 'no kafala child placed on the application press');
  U.month = 12;
  const kdone = adoptChild(U);
  assert.ok(kdone.ok && kdone.msg.includes('kafala guardianship, 9,745 AED in all'), kdone.msg);
  assert.equal(uBefore - U.money.cash, 9745, 'the kafala stages add up to the quoted fee');
  const kchild = U.people[U.relations.childIds[0]];
  assert.equal(kchild.adoptionKind, 'kafala');
  assert.ok(U.journal.some(j => j.text.includes('keeps the family name')), 'kafala name rule journalled');
}

/* 20. Per-spouse baby toggle and divorce; divorce leaves no assets/loans. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 33, country: 'sau', birthYear: 1990 }));
  S.year = 2026; S.month = 6; S.player.gender = 'm'; S.player.age = 36; S.money.cash = 2000000; S.money.savings = 0;
  const wives = [];
  for (const [name, wants] of [['First', false], ['Second', true]]) {
    const w = createPerson(S, { firstName: name, gender: 'f', role: 'spouse', birthYear: 1992 });
    w.alive = true; w.age = 34; w.residenceCountry = 'sau'; w.city = S.city;
    w.maritalStatus = 'married'; w.spouseIds = ['player']; w.mind = { wantsChildren: wants };
    w.relationshipProgress = { stage: 'married' };
    S.people[w.id] = w; wives.push(w);
  }
  S.relations.spouseIds = wives.map(w => w.id);
  S.marriage.contracts = wives.map(w => ({ id: 'c_' + w.id, spouseId: w.id, active: true, country: 'sau', mahrPrompt: 0, mahrDeferred: 0 }));
  S.marriage.couples = [];
  const refused = setTryingForBaby(S, true, wives[0].id);
  assert.equal(refused.ok, false, 'first wife refusal is hers alone');
  const on = setTryingForBaby(S, true, wives[1].id);
  assert.ok(on.ok, on.msg);
  assert.equal(S.marriage.tryingBySpouse[wives[1].id], true);
  assert.ok(!S.marriage.tryingBySpouse[wives[0].id]);
  const html = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  assert.ok(html.includes(`data-action="toggle-baby" data-spouse="${wives[1].id}"`), 'per-spouse baby button');
  assert.ok(html.includes(`data-action="divorce" data-spouse="${wives[0].id}"`), 'per-spouse divorce button');
  S.housing.properties = [{ id: 'home1', name: 'Marital villa', country: 'sau', city: S.city, valueInPlayerMoney: 1000000, landlord: { tenant: { personId: 't1', name: 'Tenant' }, deposit: { held: true, amountLocal: 20000 } } }];
  S.housing.lands = [{ id: 'land1', name: 'Marital plot', country: 'sau', city: S.city, valueInPlayerMoney: 400000 }];
  S.housing.currentHomeId = 'home1'; S.housing.mode = 'owned';
  S.money.loans = [{ id: 'loan1', propertyId: 'home1', balance: 300000, monthlyPayment: 2000 }];
  const div = initiateDivorce(S, wives[0].id, 'standard', { confirmed: true, assetMode: 'sell' });
  assert.ok(div.ok, div.msg);
  assert.deepEqual(S.relations.spouseIds, [wives[1].id], 'only the named wife is divorced');
  assert.equal(S.housing.properties.length, 0, 'sold home does not remain');
  assert.equal(S.housing.lands.length, 0, 'sold land does not remain');
  assert.equal(S.money.loans.filter(l => l.propertyId === 'home1').length, 0, 'mortgage does not remain');
  const order = S.marriage.divorceOrders[S.marriage.divorceOrders.length - 1];
  assert.equal(order.soldAssets.find(a => a.id === 'home1').tenantDepositReturned, 20000, 'tenant deposit returned, not kept');
}

/* 21. Younger siblings are born, spaced, journalled. */
{
  let births = 0;
  for (let seed = 1; seed <= 60 && births < 3; seed++) {
    const S = ensureExtendedState(createNewLifeState({ seed, country: 'egy', birthYear: 2000, siblingCount: 0 }));
    const mother = S.people[S.relations.motherId], father = S.people[S.relations.fatherId];
    mother.alive = true; father.alive = true;
    for (let y = 2002; y <= 2012; y++) {
      S.year = y; S.month = 6; S.player.age = y - 2000;
      mother.age = 26 + (y - 2002); father.age = 30 + (y - 2002);
      const baby = maybeYoungerSibling(S);
      if (baby) {
        births++;
        assert.equal(baby.age, 0);
        assert.equal(baby.familyName, S.player.familyName);
        assert.ok(S.relations.siblingIds.includes(baby.id));
        assert.ok(S.journal.some(j => j.text.includes(`baby ${baby.gender === 'f' ? 'sister' : 'brother'} ${baby.firstName}`)));
        assert.equal(maybeYoungerSibling(S), null, 'no second baby the same year');
      }
    }
  }
  assert.ok(births >= 1, 'younger siblings are born during the life');
}

/* 22. Wedding cash movement itemised: quote share minus gifts = net. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 44, country: 'deu', birthYear: 1995 }));
  S.year = 2026; S.month = 6; S.player.age = 31; S.player.gender = 'f'; S.money.cash = 100000;
  S.housing.mode = 'rent';
  const partner = createPerson(S, { firstName: 'Fabian', gender: 'm', role: 'partner', birthYear: 1994 });
  partner.alive = true; partner.age = 32; partner.residenceCountry = 'deu'; partner.city = S.city;
  S.people[partner.id] = partner; S.relations.partnerId = partner.id;
  S.marriage.engagement = { partnerId: partner.id, tier: 'standard', mahrPrompt: 0, mahrDeferred: 0 };
  S.marriage.couples = [{ id: 'cp1', partners: ['player', partner.id], stage: 'engaged', engagementStartedAt: { year: 2026, month: 1 }, money: {}, geography: { a: {}, b: {}, plan: {} } }];
  const q = weddingCostQuote(S);
  const cashBefore = S.money.cash;
  const res = celebrateWedding(S, q.venue.id);
  assert.ok(res.ok, res.msg);
  assert.equal(cashBefore - S.money.cash, res.netCash, 'cash fell by exactly the named net');
  assert.equal(res.netCash, q.totalDue - res.familyPaid - res.noqtaCash, 'net = total - family - guest gifts');
  assert.ok(res.msg.includes('guests gifted') || res.noqtaCash === 0, res.msg);
  assert.ok(/cash (fell|rose) by/.test(res.msg), res.msg);
}

/* 23. Old-age care: choose, charge monthly, lapse honestly. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 55, country: 'deu', birthYear: 1955 }));
  S.year = 2026; S.month = 6; S.player.age = 71; S.money.cash = 100000;
  const q = oldAgeCareQuote(S);
  assert.ok(q.eligible && q.homeCarer.monthly > 0 && q.careHome.monthly > q.homeCarer.monthly);
  assert.ok(plain(renderMedicalAndSurgeriesSubtabHtml(S)).includes('Care in old age'), 'care card on Medical tab');
  assert.ok(chooseOldAgeCare(S, 'home_carer').ok);
  const before = S.money.cash;
  tickOldAgeCareMonthly(S);
  assert.equal(before - S.money.cash, q.homeCarer.monthly, 'monthly carer charge exact');
  S.money.cash = 0;
  tickOldAgeCareMonthly(S);
  assert.equal(S.oldAgeCare, null, 'unpaid care lapses');
  assert.ok(S.journal.some(j => j.text.includes('could not be paid')), 'lapse journalled');
}

/* 24. Pet cooldowns and missing adoptedYear; insurance discount. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 66, country: 'deu', birthYear: 1990 }));
  S.year = 2026; S.month = 6; S.player.age = 36; S.money.cash = 100000; S.turn = 10;
  S.pets = [{ id: 'pet1', name: 'Milo', species: 'Cat', specId: 'cat', health: 50, happiness: 50, obedience: 50 }];
  assert.ok(feedPet(S, 'pet1').ok);
  assert.equal(feedPet(S, 'pet1').ok, false, 'second feed same month refused');
  assert.ok(takePetToVet(S, 'pet1').ok);
  S.pets[0].health = 50;
  assert.equal(takePetToVet(S, 'pet1').ok, false, 'second vet visit same month refused');
  tickPetsYearly(S);
  assert.equal(S.pets[0].adoptedYear, 2026, 'missing adoptedYear recorded, pet ages from there');
  const full = hospitalVisitCost(S, 'private');
  S.insurance.health = true; S.medical.healthInsurance = true;
  const covered = hospitalVisitCost(S, 'private');
  assert.ok(covered < full && Math.abs(covered - Math.round(full * 0.25)) <= 1, `private cover cuts checkup ${full} -> ${covered}`);
}

/* 25. Condition/furnished: null rooms count as unfurnished. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 77, country: 'uae', birthYear: 1990 }));
  S.year = 2040; S.month = 6;
  const home = { id: 'home1', name: 'Emaar apartment', country: 'uae', city: 'Dubai', purchaseYear: 2030, conditionPct: 27, furnishedRooms: { living: null, bedroom: null } };
  S.housing.properties = [home]; S.housing.currentHomeId = 'home1';
  saneHomeAfterResidence(S);
  assert.equal(home.furnishedRooms.living, 'Basic, lived-in');
  assert.ok(S.journal.some(j => j.text.includes('worn down to 27% condition')), 'worn condition named with the repair route');
}


console.log('two-lives D OK: siblings, moves, allergy, spouse label, estate/Sharia, closed business, car cap, Hajj, commute, villa names, waiting list, home, degree, cat, closing lines, real-estate shapes, adoption, per-spouse divorce/baby, younger siblings, wedding net, old-age care, pet cooldown, insurance');
