import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { continueAsChild, triggerPlayerDeath } from '../src/systems/healthDirectorEngine.js';
import { familyTreeRows } from '../src/ui/familyTree.js';
import { formatMoney } from '../src/data/countries.js';
import { monthlyUniversityTuition } from '../src/systems/educationFunding.js';

/* Weak23-B continue-as-child / second-generation integrity.
   Probe before: grandparents and aunts flattened to "Family
   acquaintance" and off the tree, the heir's child named only on
   childIds lost, ex-spouse and spouse's parents cut, wedding re-dated
   to the death month, inheritance ledger dated at birth, orphan with
   an aunt left in parentless "parents" housing, parent-funded course
   and education fund vanishing, "German Citizenship" residency on an
   Egyptian passport, investments/debts silently becoming cash/no
   loan, generation 1's journal replaced at generation 3. */

function base(country = 'egy', seed = 7) {
  const s = createNewLifeState({ country, seed, birthYear: 1960 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 5; s.player.age = 66; s.money.cash = 800000;
  return s;
}
function add(s, opts, extra = {}) {
  const p = createPerson(s, opts);
  Object.assign(p, extra);
  s.people[p.id] = p;
  return p;
}
function journalHas(n, sentence) {
  assert.ok(n.journal.some(j => j.text === sentence),
    `whole journal sentence missing: ${sentence}\nactual:\n${n.journal.map(j => j.text).join('\n')}`);
}

/* 1. Family tree: grandparents, aunts/uncles, spouse's family, ex,
      stepchild, childIds-only child, wedding year, ledger date. */
{
  const s = base();
  const gf = s.people[s.relations.fatherId], gm = s.people[s.relations.motherId];
  gf.alive = false; gf.deathYear = 2010; gm.alive = false; gm.deathYear = 2015;
  const wife = add(s, { age: 63, gender: 'f', role: 'spouse', relationLabel: 'Wife', nationality: 'egy', residenceCountry: 'egy' });
  s.relations.spouseIds = [wife.id]; s.player.spouseIds = [wife.id];
  const son = add(s, { age: 38, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy', familyName: s.player.familyName },
    { parentIds: ['player', wife.id], leftHome: true, marriageYear: 2016 });
  const dilDad = add(s, { age: 65, gender: 'm', role: 'in-law', relationLabel: 'Father-in-law', nationality: 'egy', residenceCountry: 'egy' });
  const dil = add(s, { age: 36, gender: 'f', role: 'in-law', relationLabel: 'Daughter-in-law', nationality: 'egy', residenceCountry: 'egy' },
    { spouseIds: [son.id], parentIds: [dilDad.id], waliId: dilDad.id, marriageYear: 2016 });
  const dilSis = add(s, { age: 33, gender: 'f', role: 'in-law', relationLabel: 'Sister-in-law', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [dilDad.id] });
  son.spouseIds = [dil.id]; son.maritalStatus = 'married';
  const gc = add(s, { age: 12, gender: 'f', role: 'grandchild', relationLabel: 'Granddaughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [son.id, dil.id] });
  const gc2 = add(s, { age: 9, gender: 'm', role: 'friend', relationLabel: "Son's Son", nationality: 'egy', residenceCountry: 'egy' });
  son.childIds = [gc.id, gc2.id];
  const ex = add(s, { age: 37, gender: 'f', role: 'in-law', relationLabel: 'Ex-Daughter-in-law', nationality: 'egy', residenceCountry: 'egy' });
  son.partnerHistory = [{ partnerId: ex.id, stageReached: 'married', marriedYear: 2012, endedYear: 2015, reason: 'divorce' }];
  const step = add(s, { age: 16, gender: 'f', role: 'grandchild', relationLabel: 'Granddaughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [dil.id, ex.id] });
  dil.childIds = [gc.id, step.id];
  const friend = add(s, { age: 66, gender: 'm', role: 'friend', relationLabel: 'Friend', nationality: 'egy', residenceCountry: 'egy' });
  s.relations.friendIds = [friend.id];
  s.relations.childIds = [son.id];
  son.career = { title: 'Senior Engineer', employer: 'Nile Works', monthlyIncomeNative: 20000, savingsLocal: 50000 };
  triggerPlayerDeath(s, 'a heart attack');
  const n = continueAsChild(s, son.id);
  assert.ok(n, 'heir continues');
  assert.equal(n.people[gf.id].role, 'grandfather');
  assert.equal(n.people[gf.id].relationLabel, 'Grandfather');
  assert.equal(n.people[gm.id].relationLabel, 'Grandmother');
  for (const sibId of s.relations.siblingIds)
    assert.ok(['aunt', 'uncle'].includes(n.people[sibId].role), 'old sibling is an aunt or uncle');
  const ancestor = n.people[`ancestor_1_${s.player.birthYear}`];
  assert.equal(ancestor.role, 'father');
  assert.equal(ancestor.alive, false);
  assert.equal(ancestor.deathCause, 'a heart attack');
  assert.deepEqual([...ancestor.parentIds].sort(), [gf.id, gm.id].sort(), 'dead parent stands under their own parents');
  assert.ok(ancestor.spouseIds.includes(wife.id), 'dead parent spouse link stands');
  assert.ok(n.people[wife.id].spouseIds.includes(ancestor.id), 'widow spouse link is reciprocal');
  assert.equal(n.people[dilDad.id].relationLabel, 'Father-in-law');
  assert.ok(n.relations.inLawIds.includes(dilDad.id));
  assert.equal(n.people[dilSis.id].relationLabel, 'Sister-in-law');
  assert.equal(n.people[ex.id].role, 'ex_spouse');
  assert.equal(n.people[ex.id].relationLabel, 'Ex-wife');
  assert.deepEqual(n.relations.exSpouseIds, [ex.id]);
  assert.equal(n.people[step.id].role, 'stepchild');
  assert.equal(n.people[step.id].relationLabel, 'Stepdaughter');
  assert.ok(n.relations.childIds.includes(gc.id) && n.relations.childIds.includes(gc2.id),
    'both recorded children of the heir are his children');
  assert.equal(n.people[gc2.id].relationLabel, 'Son');
  assert.equal(n.people[friend.id].relationLabel, 'Family friend');
  assert.deepEqual(n.relations.friendIds, [], "the dead parent's friend is not the heir's friend");
  const rows = familyTreeRows(n);
  const labels = rows.flatMap(r => r.entries.map(e => `${r.id}:${e.label}`));
  assert.ok(labels.includes('grandparents:Grandfather'), 'tree shows the grandfather row');
  assert.ok(labels.some(l => l.startsWith('parents:') && /^(Aunt|Uncle)$/.test(l.slice(8))), 'tree shows aunts/uncles');
  assert.ok(labels.includes('yours:Ex-wife'), 'tree shows the ex-wife');
  const couple = n.marriage.couples[0];
  assert.equal(couple.year, 2016, 'the wedding year is the recorded one, not the death year');
  assert.equal(couple.stageSince.year, 2016);
  const tx = n.ledger.find(x => x.label === 'Generational family inheritance');
  assert.equal(tx.year, 2026); assert.equal(tx.month, 5); assert.equal(tx.age, 38);
  assert.equal(tx.delta, n.money.cash, 'ledger amount is the cash that arrived');
  journalHas(n, `Milestones and Legacy: ${s.player.fullName} finished with a Legacy Score of 34/100 and 1 of 5 life goals finished. The score now scores the life you are living, so it starts again from your own record: 5 of 5 life goals finished (+60); 38 years lived (+9); 2 close bonds (people who trust you deeply) (+4); No degree yet, some schooling done (+2). The goals list is a fresh starter list scored on the record you already carry, so any goal already met was met before this life began. The ambition carried over is the previous generation's (balanced); the will on record is a fresh one, not your parent's. The finished life stays in the dynasty history and its journal stays readable as the previous generation.`);
  assert.equal(n.dynastyHistory[0].cause, 'a heart attack');
  assert.equal(n.dynastyHistory[0].estateDebts, 0);
}

/* 2. Orphan minor: aunt is guardian; no kin at all is modelled care. */
{
  const s = base();
  s.people[s.relations.fatherId].alive = false;
  s.people[s.relations.motherId].alive = false;
  const auntId = s.relations.siblingIds[0];
  for (const id of s.relations.siblingIds.slice(1)) s.people[id].alive = false;
  const aunt = s.people[auntId];
  aunt.gender = 'f'; aunt.age = 45; aunt.alive = true;
  const wife = add(s, { age: 40, gender: 'f', role: 'spouse', relationLabel: 'Wife', nationality: 'egy', residenceCountry: 'egy' },
    { alive: false, deathYear: 2024 });
  const kid = add(s, { age: 9, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player', wife.id] });
  s.relations.childIds = [kid.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, kid.id);
  assert.equal(n.housing.mode, 'guardian');
  assert.equal(n.relations.guardianId, auntId);
  assert.equal(n.people[auntId].relationLabel, 'Aunt');
  journalHas(n, `With both parents gone, ${kid.firstName} lives with ${aunt.fullName}, who is the guardian on record.`);
}
{
  const s = base();
  for (const p of Object.values(s.people)) if (p.id !== 'player') p.alive = false;
  const wife = add(s, { age: 40, gender: 'f', role: 'spouse', relationLabel: 'Wife', nationality: 'egy', residenceCountry: 'egy' },
    { alive: false, deathYear: 2024 });
  const kid = add(s, { age: 9, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player', wife.id] });
  s.relations.childIds = [kid.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, kid.id);
  assert.equal(n.housing.mode, 'guardian', 'never parentless parents housing');
  assert.equal(n.relations.guardianId, null);
  assert.equal(n.housing.currentHomeName, `Family care in ${n.city} (modelled)`);
  journalHas(n, `With both parents gone and no adult kin on record to take ${kid.firstName} in, home is family care in ${n.city}, modelled. There is no guardian on record and no parent to live with; the estate share is hers, with no trustee holding it.`);
}

/* 3. Minor with a living mother: her home, a school, the fund, the share. */
{
  const s = base(); s.money.cash = 1000000;
  const wife = add(s, { age: 45, gender: 'f', role: 'spouse', relationLabel: 'Wife', nationality: 'egy', residenceCountry: 'egy' });
  s.relations.spouseIds = [wife.id];
  const kid = add(s, { age: 11, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player', wife.id] });
  kid.educationFund = { balance: 50000, country: 'egy' };
  kid.schoolHistory = [{ tier: 'private', year: 2025 }];
  s.relations.childIds = [kid.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, kid.id);
  assert.equal(n.housing.mode, 'parents');
  assert.equal(n.housing.currentHomeName, `${wife.firstName}'s home`);
  journalHas(n, `${kid.firstName} lives in ${wife.fullName}'s home. The family home was sold into the estate; this roof is the living parent's, modelled, and no rent is charged to ${kid.firstName}.`);
  assert.ok(n.education.schoolName, 'a school-age heir is at a school');
  assert.equal(n.education.stage, 'primary');
  journalHas(n, `${kid.firstName} is at ${n.education.schoolName} in ${n.city} (modelled enrolment carried over; the school record starts here).`);
  assert.equal(n.money.savings, 50000, 'education fund lands in savings, exact');
  journalHas(n, `The education fund held for ${kid.firstName}, ${formatMoney(50000, 'egy')}, is his and now sits in savings for school and university fees. It was never part of the estate shares.`);
  journalHas(n, `Your share of the estate, ${formatMoney(n.money.cash, 'egy')}, is in your cash now. Nobody holds it for you: there is no trustee, modelled, so it stays yours until you are 18 and after.`);
}

/* 4. Parent-funded course + fund continue; residency is not citizenship. */
{
  const s = base();
  const son = add(s, { age: 20, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'deu', city: 'Berlin' },
    { parentIds: ['player'], leftHome: true, citizenships: ['egy'] });
  son.career = { title: 'University Student', monthlyIncomeNative: 0, savingsLocal: 1000 };
  son.parentFundedCourse = { monthsRemaining: 30, monthlyTuition: 500, country: 'deu', paid: 9000, paused: false, degree: 'BSc Computer Science', chosenDegree: 'BSc Computer Science', university: 'TU Berlin' };
  son.educationFund = { balance: 12000, country: 'deu' };
  s.relations.childIds = [son.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, son.id);
  assert.equal(n.country, 'deu');
  assert.deepEqual(n.legal.citizenships, ['egy']);
  assert.equal(n.legal.residency.kind, 'permanent_resident');
  assert.equal(n.legal.residency.permitName, 'Permanent residence (modelled)');
  journalHas(n, `${son.firstName} lives in Germany without its citizenship: the passports on record are Egypt. No visa record was carried over, so residence there is treated as permanent residence, modelled, not citizenship.`);
  assert.deepEqual(n.education.languages, ['Arabic', 'German']);
  assert.equal(n.education.stage, 'university');
  assert.equal(n.education.university.name, 'TU Berlin');
  assert.equal(n.education.university.majorLabel, 'BSc Computer Science');
  assert.equal(n.education.university.elapsedMonths, 18);
  assert.equal(monthlyUniversityTuition(n), 500, 'quote is charge: monthly tuition is the course quote');
  assert.equal(n.money.savings, 13000, 'own savings plus education fund, exact');
  journalHas(n, `The BSc Computer Science course at TU Berlin continues: 30 months remain, at ${formatMoney(500, 'deu')} a month, now paid by ${son.firstName}, the parent who funded it is gone, the enrolment is not.`);
}

/* 5. Debts and converted assets are named; no personal loan follows. */
{
  const s = base(); s.money.cash = 100000;
  s.investments = [{ assetId: 'x', name: 'Fund', kind: 'etf', valueLocal: 200000, costBasisLocal: 150000 }];
  s.money.loans = [{ id: 'l1', label: 'Bank loan', balance: 900000, monthlyPayment: 10000, annualRate: 0.1, remainingMonths: 90, country: 'egy' }];
  const son = add(s, { age: 35, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  son.career = { title: 'Teacher', monthlyIncomeNative: 9000, savingsLocal: 20000 };
  s.relations.childIds = [son.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, son.id);
  assert.equal(n.money.cash, 0, 'insolvent estate pays no share');
  assert.deepEqual(n.money.loans, [], 'the shortfall is not the heir loan');
  journalHas(n, `From ${s.player.fullName}'s estate: investments (${formatMoney(200000, 'egy')}) was converted into estate cash before the shares were paid, modelled. It does not pass to you as a holding; your share is the cash.`);
  journalHas(n, `${s.player.fullName}'s debts of ${formatMoney(900000, 'egy')} were larger than the estate, so there was nothing to divide, modelled. The shortfall does not become a loan in your name.`);
  assert.equal(n.dynastyHistory[0].estateDebts, 900000);
  assert.ok(n.dynastyHistory[0].netEstate < 0, 'dynasty record keeps the negative net estate');
}
{
  const s = base(); s.money.cash = 1000000;
  s.money.loans = [{ id: 'l1', label: 'Bank loan', balance: 200000, monthlyPayment: 5000, annualRate: 0.1, remainingMonths: 40, country: 'egy' }];
  const son = add(s, { age: 35, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  son.career = { title: 'Teacher', monthlyIncomeNative: 9000, savingsLocal: 0 };
  s.relations.childIds = [son.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, son.id);
  assert.deepEqual(n.money.loans, []);
  journalHas(n, `${s.player.fullName}'s debts of ${formatMoney(200000, 'egy')} were paid from the estate before the shares were divided, modelled. No part of that debt becomes a loan in your name; a named company's estate charge, where one exists, is the only estate debt that follows its heir.`);
}

/* 6. Divorced and widowed heirs keep their status. */
{
  const s = base();
  const son = add(s, { age: 40, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true, maritalStatus: 'divorced' });
  const ex = add(s, { age: 38, gender: 'f', role: 'in-law', relationLabel: 'Ex-Daughter-in-law', nationality: 'egy', residenceCountry: 'egy' });
  son.partnerRecord = { partnerId: ex.id, stage: 'divorced', marriedYear: 2014, endedYear: 2022 };
  s.relations.childIds = [son.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, son.id);
  assert.equal(n.marriage.status, 'divorced');
  assert.deepEqual(n.relations.exSpouseIds, [ex.id]);
  assert.equal(n.relations.partnerId, null);
}
{
  const s = base();
  const son = add(s, { age: 40, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true, maritalStatus: 'widowed', spouseIds: [] });
  const deadWife = add(s, { age: 38, gender: 'f', role: 'in-law', relationLabel: 'Daughter-in-law', nationality: 'egy', residenceCountry: 'egy' },
    { alive: false, deathYear: 2023 });
  son.partnerRecord = { partnerId: deadWife.id, stage: 'widowed', marriedYear: 2014, endedYear: 2023 };
  s.relations.childIds = [son.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, son.id);
  assert.equal(n.marriage.status, 'widowed');
  assert.deepEqual(n.relations.widowedSpouseIds, [deadWife.id]);
}

/* 7. Generation 3: both earlier journals and the great-grandparents. */
{
  const s = base();
  const son = add(s, { age: 50, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  const gc = add(s, { age: 25, gender: 'f', role: 'grandchild', relationLabel: 'Granddaughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [son.id] });
  s.relations.childIds = [son.id];
  triggerPlayerDeath(s, 'first death');
  const n2 = continueAsChild(s, son.id);
  n2.year = 2050; n2.player.age = 74; n2.money.cash = 600000;
  n2.people[gc.id].age = 49;
  triggerPlayerDeath(n2, 'second death');
  const n3 = continueAsChild(n2, gc.id);
  assert.equal(n3.generation, 3);
  assert.equal(n3.dynastyHistory.length, 2);
  assert.equal(n3.dynastyHistory[0].cause, 'first death');
  assert.equal(n3.dynastyHistory[1].cause, 'second death');
  assert.ok(n3.previousGenerationJournal.some(j => j.generation === 1 && j.ofName === s.player.fullName),
    'generation 1 journal still readable at generation 3');
  assert.ok(n3.previousGenerationJournal.some(j => j.generation === 2),
    'generation 2 journal readable at generation 3');
  const ancestor1 = Object.values(n3.people).find(p => p.fullName === s.player.fullName);
  assert.equal(ancestor1.relationLabel, 'Grandfather');
  const great = Object.values(n3.people).filter(p => /^Great-grand/.test(p.relationLabel));
  assert.ok(great.length >= 1, 'great-grandparents keep their generation');
}

console.log('ok weak23-b continue-as-child');
