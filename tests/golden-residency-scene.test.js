// Repinned (Elsayed ruling): golden/premium residency is no longer instant.
// Paying lodges the papers; the status lands at the decision weeks later.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { premiumResidencyQuote, applyPremiumOrGoldenResidency, processPendingVisaApplications, pendingApplicationsView } from '../src/systems/visaMigrationEngine.js';
import { EVENTS_MONEY_HEALTH_CAREER as es } from '../src/data/eventsMoneyHealthCareer.js';

for (const country of ['sau', 'uae']) {
  const s = createNewLifeState({ country, seed: 2 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 35;
  s.legal.citizenships = ['egy'];
  s.money.cash = 0; s.money.savings = 0;
  const q = premiumResidencyQuote(s);
  assert(q.ok && !q.eligible);
  assert(!applyPremiumOrGoldenResidency(s, country).ok);
  s.money.cash = q.fee + q.capital; s.money.savings = 0;
  const before = s.money.cash;
  const ev = es.find(x => x.id === 'ev_gulf_golden_visa');
  ev.build(s, {}).choices[0].effect(s);
  assert.equal(s.money.cash, before - q.fee, 'fee taken when papers lodged');
  assert.notEqual(s.legal.residency.kind, 'golden_visa', 'no status before the decision');
  assert.equal(pendingApplicationsView(s).length, 1, 'the waiting clock is visible');
  assert(!applyPremiumOrGoldenResidency(s, country).ok, 'no second application while waiting');
  assert.equal(s.money.cash, before - q.fee, 'and no second charge');
  s.month += 3; if (s.month > 12) { s.month -= 12; s.year += 1; }
  processPendingVisaApplications(s);
  assert.equal(s.legal.residency.kind, 'golden_visa', 'status lands at the decision');
  assert.equal(s.legal.residency.sponsorName, null);
  assert.equal(ev.build(s, {}), null);
  assert(!applyPremiumOrGoldenResidency(s, country).ok);
}
console.log('Golden scene: fee/capital enforced, papers wait with a visible clock, status/sponsor removal at the decision, repeated application no charge pass');
