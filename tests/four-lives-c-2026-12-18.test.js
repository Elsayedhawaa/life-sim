import assert from 'node:assert/strict';
/* Slice C (four-lives playtest 2026-12-18): state / relationships /
   medical / estate. Whole-sentence assertions where the player reads
   a sentence. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { relationLabelText, handleNpcDeath, spawnWorkplaceCast } = await import('../src/systems/soulEngine.js');
const { tickPeopleAutonomy, answerPeopleDecision } = await import('../src/systems/peopleAutonomy.js');
const { renderPeopleTabHtml, renderMedicalAndSurgeriesSubtabHtml, renderDeedBoxHtml } = await import('../src/ui/views.js');
const { estateSettlement, estateValue, heirsOf } = await import('../src/systems/estateShares.js');
const { listEligibleHeirs, primaryHeirEffectText } = await import('../src/systems/businessLegacy.js');
const { visitHospitalCheckup, hospitalVisitCost, runDiagnosticTestOrMed } = await import('../src/systems/healthDirectorEngine.js');
const { treatmentCostLocal, runDiseaseTreatment } = await import('../src/systems/mortalityModel.js');
const { supportEligible } = await import('../src/data/childSupportTables.js');
const { settleChildSupportMonth } = await import('../src/systems/divorceModel.js');
const { operatingBusinessesOf } = await import('../src/systems/businessPremises.js');
const { goalStageProgress } = await import('../src/systems/goalFacts.js');
const { scoreJobInterview } = await import('../src/systems/careerEducationEngine.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const count = (h, s) => h.split(s).length - 1;

/* 1. Childhood requests survive the yearly turn. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 21, country: 'egy', birthYear: 2010 }));
  S.year = 2020; S.month = 9; S.player.age = 10;
  const mum = S.people[S.relations.motherId];
  mum.alive = true; mum.age = 36;
  mum.mind = { pending: { kind: 'call', at: 2019 * 12 + 9, expiresAt: 2019 * 12 + 9 + 13, amount: 0, country: 'egy' }, history: [] };
  tickPeopleAutonomy(S);
  assert.ok(mum.mind.pending, 'a request made in a yearly childhood turn is still answerable a year later');
  const res = answerPeopleDecision(S, mum.id, true);
  assert.equal(res.ok, true, res.msg);
}

/* 2. Fiancé is not a husband; possessive in-law label; own mother only. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 22, country: 'egy', birthYear: 1995 }));
  const partner = createPerson(S, { firstName: 'Mohamed', gender: 'm', role: 'partner', birthYear: 1993 });
  partner.relationLabel = 'Husband'; partner.maritalStatus = 'engaged';
  S.people[partner.id] = partner; S.relations.partnerId = partner.id;
  S.marriage.engagement = { partnerId: partner.id };
  assert.equal(relationLabelText(S, partner), 'Partner', 'a fiancé is not labelled husband');
  const wali = createPerson(S, { firstName: 'Karim', gender: 'm', role: 'in_law', birthYear: 1965 });
  wali.relationLabel = "Mohamed's Father";
  S.people[wali.id] = wali;
  assert.equal(relationLabelText(S, wali), "Mohamed's father"); /* weak18-A/E: father-in-law only after the wedding, not at engagement */
  const other = createPerson(S, { firstName: 'Hana', gender: 'f', role: 'mother', birthYear: 1960 });
  other.relationLabel = 'Mother';
  S.people[other.id] = other;
  assert.equal(relationLabelText(S, other), 'Family', 'another mother does not replace the player\'s mother');
  const own = S.people[S.relations.motherId];
  if (own) { own.relationLabel = 'Mother'; assert.equal(relationLabelText(S, own), 'Mother'); }
}

/* 3. No duplicate divorce/baby buttons; ex-spouse listed; grandchildren. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 23, country: 'gbr', birthYear: 1980 }));
  S.year = 2026; S.month = 6; S.player.age = 46; S.money.cash = 100000;
  const wife = createPerson(S, { firstName: 'Rosie', gender: 'f', role: 'spouse', birthYear: 1982 });
  wife.maritalStatus = 'married'; wife.spouseIds = ['player']; wife.residenceCountry = 'gbr';
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  const ex = createPerson(S, { firstName: 'Dana', gender: 'f', role: 'ex_spouse', birthYear: 1981 });
  ex.maritalStatus = 'divorced'; S.people[ex.id] = ex;
  const kid = createPerson(S, { firstName: 'Archie', gender: 'm', role: 'child', birthYear: 2002 });
  kid.parentIds = ['player', wife.id]; S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  const gkid = createPerson(S, { firstName: 'Amelia', gender: 'f', role: 'grandchild', birthYear: 2024 });
  gkid.parentIds = [kid.id]; S.people[gkid.id] = gkid;
  const html = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  assert.equal(count(html, 'data-action="divorce"'), 2, 'one sell and one buyout divorce button, not duplicates');
  assert.equal(count(html, 'data-action="toggle-baby"'), 1, 'one baby button');
  assert.ok(plain(html).includes('Former spouse') && plain(html).includes('Dana'), 'ex-spouse listed as former spouse');
  const kidsHtml = renderPeopleTabHtml(S, { peopleSub: 'children' });
  assert.ok(plain(kidsHtml).includes('Grandchildren (1)'), 'grandchildren listed');
  assert.ok(plain(kidsHtml).includes('Amelia'), 'grandchild named');
  const circle = renderPeopleTabHtml(S, { peopleSub: 'circle' });
  assert.ok(plain(circle).includes('Amelia'), 'grandchild on family tab');
  // ex-spouse stands on the marriage tab as former spouse (above)
}

/* 4. Family agreement counts the children even when support has ended. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 24, country: 'gbr', birthYear: 1980 }));
  S.year = 2026; S.month = 6; S.player.age = 46;
  const ex = createPerson(S, { firstName: 'Dana', gender: 'f', role: 'ex_spouse', birthYear: 1981 });
  S.people[ex.id] = ex;
  const kid = createPerson(S, { firstName: 'Archie', gender: 'm', role: 'child', birthYear: 2000 });
  kid.age = 26; S.people[kid.id] = kid; S.relations.childIds = [kid.id];
  S.marriage.divorceOrders = [{ id: 'o1', spouseId: ex.id, year: 2010, country: 'gbr', legalFees: 0, spouseAward: 0, soldAssets: [], keptAssets: [], financialTransfers: [], custody: 'shared', childIds: [kid.id], payer: 'player', monthlySupport: 100, arrears: 0, supportAgeLimit: 16, supportBasisLabel: 'test' }];
  const html = plain(renderPeopleTabHtml(S, { peopleSub: 'children' }));
  assert.ok(html.includes('Shared · 1 child, support still running for 0'), html.slice(0, 400));
}

/* 5. Renting finishes the home goal; rented home is not a deed. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 25, country: 'egy', birthYear: 1990 }));
  S.year = 2026; S.player.age = 36;
  S.housing.mode = 'rent'; S.housing.currentHomeId = 'rented1'; S.housing.monthlyRent = 5000;
  S.housing.properties = [{ id: 'rented1', name: 'Nasr City flat', city: 'Cairo', country: 'egy', rooms: 3 }];
  const goal = S.goals.find(g => g.id === 'g_home');
  assert.equal(goalStageProgress(S, goal)[0].done, true, 'renting a home of your own finishes the goal');
  assert.ok(!renderDeedBoxHtml(S).includes('Nasr City flat'), 'the landlord\'s flat is not in your property papers');
}

/* 6. Boss kept at same employer; doubled name redrawn. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 26, country: 'egy', birthYear: 1990 }));
  S.year = 2026; S.player.age = 36;
  const first = spawnWorkplaceCast(S, 'Acme', 'finance', 10000);
  S.career.job = { employer: 'Acme', bossId: first.boss.id };
  const second = spawnWorkplaceCast(S, 'Acme', 'finance', 12000);
  assert.equal(second.boss.id, first.boss.id, 'same employer keeps the same boss');
  const doubled = createPerson(S, { firstName: 'Mostafa', familyName: 'Mostafa', gender: 'm', birthYear: 1990 });
  assert.notEqual(doubled.fullName, 'Mostafa Mostafa');
}

/* 7. Closed business is not operating; interview reads job history. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 27, country: 'egy', birthYear: 1970 }));
  S.year = 2026; S.player.age = 56;
  S.career.businesses = [{ id: 'b1', name: 'Old Bookstore', dead: true }];
  assert.equal(operatingBusinessesOf(S).length, 0, 'closed bookstore runs no events');
  S.career.yearsExperience = 0;
  S.career.jobHistory = [{ employer: 'X', startYear: 1995, endYear: 2025 }];
  S.player.vitals.smarts = 80;
  const scored = scoreJobInterview(S, { employer: 'Y', title: 'Manager', track: 'finance' });
  assert.notEqual(scored.weakest, 'experience', 'thirty years of history is not the weakest area');
}

/* 8. Medical: checkup manages hypertension, fracture heals, scan words,
      NHS free, public care with negative cash. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 28, country: 'gbr', birthYear: 1965 }));
  S.year = 2026; S.month = 6; S.player.age = 61; S.money.cash = -80;
  S.legal.citizenships = ['gbr'];
  assert.equal(hospitalVisitCost(S, 'public'), 0, 'NHS visit free for a resident');
  S.medical.conditions = [
    { id: 'hypertension', label: 'Hypertension', chronic: true, managed: false, sinceYear: 2020 },
    { id: 'fracture', label: 'Fracture', chronic: false, managed: true, sinceYear: 2000 }
  ];
  const res = visitHospitalCheckup(S, 'public');
  assert.equal(res.ok, true, res.msg);
  assert.ok(S.medical.conditions.find(c => c.id === 'hypertension').managed, 'checkup puts hypertension under a plan');
  assert.ok(!S.medical.conditions.some(c => c.id === 'fracture'), 'a decades-old fracture is healed history');
  const html = renderMedicalAndSurgeriesSubtabHtml(S);
  assert.ok(plain(html).includes('NHS (public)'), 'UK public care named NHS');
  S.money.cash = 100000;
  const scan = runDiagnosticTestOrMed(S, 'test', 'ct_brain');
  if (scan.ok) assert.ok(scan.msg.startsWith('Scan done'), scan.msg);
  const cond = { id: 'heart_disease', label: 'Heart disease', treatmentUsd2026: 10000 };
  assert.equal(treatmentCostLocal(S, cond, 'public'), 0, 'NHS treatment free at point of use');
  S.country = 'usa'; S.legal.citizenships = ['usa']; S.money.cash = -80;
  assert.ok(hospitalVisitCost(S, 'public') > 0, 'US public hospital bills, it is not the NHS');
  S.medical.conditions = [{ id: 'heart_disease', label: 'Heart disease', managed: false, sinceYear: 2025, treatmentUsd2026: 10000 }];
  const treated = runDiseaseTreatment(S, 'heart_disease', 'public');
  assert.equal(treated.ok, true, 'public treatment not turned away for negative cash');
}

/* 9. Death records health 0. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 29, country: 'usa', birthYear: 1980 }));
  S.year = 2026; S.player.age = 46;
  const dana = createPerson(S, { firstName: 'Dana', gender: 'f', role: 'sibling', birthYear: 1982 });
  dana.vitals.health = 78; S.people[dana.id] = dana; S.relations.siblingIds = [dana.id];
  handleNpcDeath(S, dana);
  assert.equal(dana.alive, false);
  assert.equal(dana.vitals.health, 0, 'a dead person does not read Health 78');
}

/* 10. Child support: UK 17-year-old eligible; wealthy ex pays from income. */
{
  const kid = { alive: true, age: 17, education: {}, career: { title: 'Secondary Student' } };
  assert.equal(supportEligible('gbr', kid, { year: 2026, month: 6 }), true);
  const S = ensureExtendedState(createNewLifeState({ seed: 30, country: 'usa', birthYear: 1985 }));
  S.year = 2026; S.month = 6; S.player.age = 41;
  const ex = createPerson(S, { firstName: 'Rich', gender: 'm', role: 'ex_spouse', birthYear: 1983 });
  ex.career.savingsLocal = 0; ex.career.monthlyIncomeNative = 50000; ex.residenceCountry = 'usa';
  S.people[ex.id] = ex;
  const child = createPerson(S, { firstName: 'Kid', gender: 'f', role: 'child', birthYear: 2012 });
  child.age = 14; S.people[child.id] = child;
  S.marriage.divorceOrders = [{ id: 'o2', spouseId: ex.id, year: 2024, country: 'usa', custody: 'player', childIds: [child.id], payer: 'spouse', monthlySupport: 2000, arrears: 0 }];
  const settled = settleChildSupportMonth(S, 0);
  assert.equal(settled.incoming, 2000, 'support paid from income when savings are empty');
}

/* 11. Estate: wife not omitted, pension separate, England will decides,
       partner can be named heir. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 31, country: 'egy', birthYear: 1960 }));
  S.year = 2026; S.month = 6; S.player.age = 66; S.player.gender = 'm'; S.player.religion = 'muslim';
  S.money.cash = 800000; S.money.savings = 0;
  const wife = createPerson(S, { firstName: 'Fatima', gender: 'f', role: 'spouse', birthYear: 1963 });
  wife.maritalStatus = 'married'; S.people[wife.id] = wife;
  S.relations.spouseIds = []; /* the omission: wife only on her own record */
  const son = createPerson(S, { firstName: 'Mahmoud', gender: 'm', role: 'child', birthYear: 1990 });
  son.parentIds = ['player']; S.people[son.id] = son; S.relations.childIds = [];
  S.career.market = { pension: { pot: 200000 } };
  S.career.monthlyPension = 5000;
  const heirs = heirsOf(S, 'player');
  assert.ok(heirs.spouses.some(sp => sp.id === wife.id), 'wife found for the estate');
  assert.ok(heirs.children.some(c => c.id === son.id), 'child found by parentIds');
  const value = estateValue(S, 'player');
  assert.ok(value.survivorPension, 'pension reported separately');
  assert.equal(value.survivorPension.survivorName, wife.fullName);
  assert.ok(!value.parts.some(p => /pension/.test(p.label)), 'pension not an estate part');
  const st = estateSettlement(S, 'player');
  assert.ok(st.lines.some(l => l.id === wife.id), 'wife takes her share');
}
{
  const S = ensureExtendedState(createNewLifeState({ seed: 32, country: 'gbr', birthYear: 1965 }));
  S.year = 2026; S.month = 6; S.player.age = 61; S.money.cash = 500000; S.money.savings = 0;
  const archie = createPerson(S, { firstName: 'Archie', gender: 'm', role: 'child', birthYear: 1995 });
  const amelia = createPerson(S, { firstName: 'Amelia', gender: 'f', role: 'child', birthYear: 1998 });
  archie.parentIds = ['player']; amelia.parentIds = ['player'];
  S.people[archie.id] = archie; S.people[amelia.id] = amelia;
  S.relations.childIds = [archie.id, amelia.id];
  S.willPlan = { charityPct: 0, primaryHeirId: archie.id, draftedYear: 2024 };
  const st = estateSettlement(S, 'player');
  assert.equal(st.lines.length, 1);
  assert.equal(st.lines[0].id, archie.id, 'the will, not intestacy, decides in England');
  assert.ok(primaryHeirEffectText(S, 'Archie').includes('England and Wales lets your will decide'));
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  const intestate = estateSettlement(S, 'player');
  assert.equal(intestate.lines.length, 2, 'no will: England intestacy shares both children');
}
{
  const S = ensureExtendedState(createNewLifeState({ seed: 33, country: 'usa', birthYear: 1970 }));
  S.year = 2026; S.player.age = 56;
  const claire = createPerson(S, { firstName: 'Claire', gender: 'f', role: 'partner', birthYear: 1972 });
  S.people[claire.id] = claire; S.relations.partnerId = claire.id;
  S.relations.spouseIds = []; S.relations.childIds = []; S.relations.siblingIds = [];
  const father = S.people[S.relations.fatherId]; if (father) father.alive = false;
  const mother = S.people[S.relations.motherId]; if (mother) mother.alive = false;
  assert.ok(listEligibleHeirs(S).some(e => e.person.id === claire.id), 'Claire can be named heir');
}
console.log('four-lives-c ok');
