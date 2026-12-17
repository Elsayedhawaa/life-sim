// Slice B health/life state truth: one condition/checkup record, laser,
// child gates, pet aging/death, phone replace, pilot warning gate.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { headlineHealth, normalizeConditions, conditionTreated, childActionGate } = await import('../src/core/stateTruth.js');
const { buildDiagnosisScene } = await import('../src/systems/healthDirectorEngine.js');
const { sceneContradictions } = await import('../src/systems/eventEngine.js');
const complete = await import('../src/systems/completeLifeSystems.js');
const { repairShopItem, replaceShopItem } = await import('../src/systems/shopWearOut.js');
const soul = await import('../src/systems/soulEngine.js');
const v = await import('../src/ui/views.js');

const life = (age = 40, year = 2024) => {
  const S = createNewLifeState({ country: 'egy', seed: 11, gender: 'm', birthYear: year - age });
  ensureExtendedState(S); S.player.age = age; S.year = year; S.money.cash = 10000000;
  return S;
};

// No Clear Bill with hypertension; headline health reflects the record.
{
  const S = life();
  S.player.vitals.health = 100;
  S.medical.conditions = [{ id: 'hypertension', label: 'Hypertension', severity: 'moderate', chronic: true, sinceYear: 2020, managed: true, treatmentStatus: 'treated' }];
  const h = v.renderMedicalAndSurgeriesSubtabHtml(S);
  assert.ok(h.includes('1 active condition'));
  assert.ok(!h.includes('Clear Bill of Health'));
  assert.equal(headlineHealth(S), 96);
  assert.deepEqual(sceneContradictions(S, { title: 'Check-up', text: 'Everything looks fine, clear bill of health.', choices: [] }),
    ['clear bill named, condition on record']);
}

// Duplicate fracture/osteoporosis rows merge; treated record fires no second card.
{
  const S = life(60);
  S.medical.conditions = [
    { id: 'osteoporosis', label: 'Osteoporosis', chronic: true, sinceYear: 2022, managed: false },
    { id: 'osteoporosis', label: 'Osteoporosis', chronic: true, sinceYear: 2022, managed: true, treatmentStatus: 'treated' },
    { id: 'fracture', label: 'Broken arm (fracture)', chronic: false, sinceYear: 2024, managed: true, treatmentStatus: 'treated' },
    { id: 'fracture', label: 'Broken arm (fracture)', chronic: false, sinceYear: 2024, managed: false }
  ];
  normalizeConditions(S);
  assert.equal(S.medical.conditions.length, 2);
  assert.ok(S.medical.conditions.every(conditionTreated));
  assert.equal(buildDiagnosisScene(S, { conditionId: 'osteoporosis', sinceYear: 2022, year: 2024, country: 'egy' }), null);
}

// Checkup one record: year + period together.
{
  const S = life(); S.month = 6;
  const { visitHospitalCheckup } = await import('../src/systems/healthDirectorEngine.js');
  const r = visitHospitalCheckup(S, 'public');
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.medical.lastCheckupYear, 2024);
  assert.equal(S.medical.lastCheckupPeriod, 2024 * 12 + 6);
}

// Laser persists: glasses cards contradict the record afterwards.
{
  const S = life(30);
  S.medical.eyesight = { laserYear: 2023, needsGlasses: false };
  S.player.appearance.glasses = false;
  assert.deepEqual(sceneContradictions(S, { title: 'x', text: 'Your glasses snap at the hinge.', choices: [] }),
    ['glasses named, laser on record']);
}

// Child age gates: engine and wording.
{
  const S = life(0, 2024);
  const father = S.people[S.relations.fatherId];
  assert.equal(childActionGate(S, 'call').reason, 'Calling on your own starts at age 4. You are 0.');
  assert.equal(soul.callPerson(S, father.id).msg, 'Calling on your own starts at age 4. You are 0.');
  assert.equal(soul.visitPerson(S, father.id).msg, 'Visiting on your own starts at age 6. You are 0.');
  assert.equal(soul.interactWithPerson(S, father.id, 'family_meal').msg,
    'Sitting through the family meal as your own choice starts at age 4. You are 0.');
  // Adult clothing locked for a child, in engine and presentation.
  const S12 = life(12, 2024);
  assert.equal(complete.buyOutfit(S12, 'power').msg,
    'The Business Power Suit is adult clothing. It opens at 18; you are 12.');
  // Adult medical collapsed/locked for a child.
  const h = v.renderMedicalAndSurgeriesSubtabHtml(S12);
  assert.ok(h.includes('Operations and help having a baby · adult care, opens at 18'));
}

// Pet aging and death.
{
  const S = life(40, 2034);
  S.pets = [{ id: 'pet_1', specId: 'cat_mau', name: 'Faris', species: 'Egyptian Mau / Shirazi Cat', upkeepUsd: 22, adoptedYear: 2016, adoptedAgeYears: 1, health: 80, happiness: 75, obedience: 45 }];
  complete.tickPetsYearly(S);
  assert.equal(S.pets.length, 0);
  assert.equal(S.petMemorials[0].name, 'Faris');
  const line = S.journal.find(j => j.text.includes('Faris died'));
  assert.equal(line.text, 'Faris died this year, aged about 19. Faris had been with you since 2016.');
}

// Phone repair limit and replace path.
{
  const S = life(30, 2024);
  S.inventory = [{ id: 'inv_1', catalogId: 'phone_iphone7', name: 'Apple iPhone 7', category: 'phone', boughtYear: 2018, boughtMonth: 1, valueLocal: 5000, repairCount: 3 }];
  const refused = repairShopItem(S, 'inv_1');
  assert.equal(refused.ok, false);
  assert.equal(refused.msg, 'Apple iPhone 7 has been repaired 3 times. The shop will not repair it again; replace it instead.');
  const replaced = replaceShopItem(S, 'inv_1');
  assert.equal(replaced.ok, true, replaced.msg);
  assert.equal(S.inventory[0].repairCount, 0);
  assert.equal(S.inventory[0].boughtYear, 2024);
  assert.notEqual(S.inventory[0].name, 'Apple iPhone 7');
}

console.log('full-review-b health/life ok: condition record, checkup, laser, child gates, pet death, phone replace');
