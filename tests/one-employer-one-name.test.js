/* One job, one employer string. The payslip, the career line and the crisis warning all print the job record's own employer field,
   so a firm that the catalogue lists under two names (Concentrix Egypt in the track data, Concentrix Cairo in the company (since renamed in the data; an old save keeps its own string) pool)
   still reads as the one the job was taken at. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { warnCrisisYear, crisisInfo } = await import('../src/systems/careerConsequences.js');
const views = await import('../src/ui/views.js');
for (const employer of ['Concentrix Egypt', 'Concentrix Cairo']) {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
  ensureExtendedState(S); S.year = 2020; S.month = 3; S.player.age = 30;
  S.career.employed = true; S.career.job = { monthlyGross: 20000, employer, title: 'Customer Advisor', track: 'customer_service', workMode: 'standard' };
  settleHouseholdMonth(S);
  warnCrisisYear(S, crisisInfo(S));
  const slip = (S.ledger || []).map(l => l.label).find(l => /^Pay from /.test(l));
  const scene = S.activeScene || S.sceneQueue[0];
  const career = views.careerStatusWord(S);
  assert.ok(slip.includes('Pay from ' + employer + ','), 'payslip: ' + slip);
  assert.ok(scene.text.startsWith(employer + ' · '), 'crisis card: ' + scene.text);
  assert.equal(career, 'Customer Advisor · ' + employer);
  for (const other of ['Concentrix Egypt', 'Concentrix Cairo'].filter(x => x !== employer)) {
    assert.ok(!slip.includes(other) && !scene.text.includes(other), 'only ' + employer + ' is printed, not ' + other);
  }
}
console.log('one employer one name ok');
