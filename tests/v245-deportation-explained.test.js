/* v2.45: an immigration inspection on an undocumented life must EXPLAIN the
   forced move (user: 'I didn't click on anything to move') and offer
   realistic outs instead of instant silent deportation. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickVisaAndLegalMonthly } from '../src/systems/visaMigrationEngine.js';

function overstayLife(seed = 7) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1965, seed });
  ensureExtendedState(S);
  S.age = 45; S.currentYear = 2010; S.year = 2010; S.month = 3;
  S.country = 'gbr'; S.city = 'London';
  S.money.cash = 500000;
  S.legal.residency = { kind: 'undocumented', country: 'gbr', permitName: 'Expired Status (Overstay)', yearsInCountryLegally: 0 };
  return S;
}

function tickUntilInspection(S, cap = 400) {
  for (let i = 0; i < cap && !S.legal.deportationCase; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; S.currentYear = S.year; }
    tickVisaAndLegalMonthly(S);
  }
  return S.legal.deportationCase;
}

/* 1. An inspection queues an explaining scene; no instant move. */
{
  const S = overstayLife();
  const kase = tickUntilInspection(S);
  assert.ok(kase, 'inspection fires within the cap');
  assert.equal(S.country, 'gbr', 'no instant deportation: still in the UK');
  const scene = S.activeScene && S.activeScene.deportationSnapshot ? S.activeScene
    : S.sceneQueue.find(sc => sc.deportationSnapshot);
  assert.ok(scene, 'a deportation scene is waiting for the player');
  assert.ok(/expired/.test(scene.text) && /removal back to/.test(scene.text),
    'scene explains WHY in plain words');
  const labels = scene.choices.map(c => c.label).join(' | ');
  assert.ok(/on your own terms/.test(labels), 'voluntary departure offered');
  assert.ok(/lawyer/.test(labels), 'appeal route offered');
  assert.ok(/keep your head down/.test(labels), 'stay-and-hide option offered');
}

/* 2. "Keep your head down" clears the case without any move. */
{
  const S = overstayLife();
  tickUntilInspection(S);
  const scene = S.activeScene.deportationSnapshot ? S.activeScene : S.sceneQueue.find(sc => sc.deportationSnapshot);
  scene.choices.find(c => /head down/.test(c.label)).effect(S);
  assert.equal(S.country, 'gbr', 'no move');
  assert.equal(S.legal.deportationCase, null, 'case cleared');
  assert.equal(S.legal.residency.kind, 'undocumented', 'status unchanged');
}

/* 3. Voluntary departure with a business: the deferred business card
      carries the reason in plain words. */
{
  const S = overstayLife();
  S.career.businesses = [{
    id: 'biz1', name: 'Hawaa Specialty', country: 'gbr', figuresCurrency: 'gbr',
    monthlyRev: 20000, monthlyCost: 6610, staff: [{ id: 's1' }, { id: 's2' }],
    equipment: [], stock: 0
  }];
  tickUntilInspection(S);
  const scene = S.activeScene.deportationSnapshot ? S.activeScene : S.sceneQueue.find(sc => sc.deportationSnapshot);
  scene.choices.find(c => /own terms/.test(c.label)).effect(S);
  assert.ok(S.pendingRelocation, 'move deferred for the business decision');
  assert.equal(S.pendingRelocation.destCountry, 'egy', 'destination is the home country');
  assert.ok(/chose to leave/.test(S.pendingRelocation.reason), 'reason stored on the pending move');
  const bizScene = S.activeScene && S.activeScene.relocationBusinessSnapshot ? S.activeScene
    : S.sceneQueue.find(sc => sc.relocationBusinessSnapshot);
  assert.ok(bizScene, 'business decision card opened');
  assert.ok(bizScene.text.includes(S.pendingRelocation.reason),
    'business card leads with WHY the move is happening');
  assert.ok(!/move waits for 1\/1/.test(bizScene.text), 'old cryptic wording gone');
}

/* 4. Lawyer path: fee charged; win -> 60-day grace, lose -> deported + ban. */
{
  let sawGrace = false, sawDeported = false;
  for (let trial = 0; trial < 40 && !(sawGrace && sawDeported); trial++) {
    const S = overstayLife(100 + trial);
    tickUntilInspection(S);
    const scene = S.activeScene.deportationSnapshot ? S.activeScene : S.sceneQueue.find(sc => sc.deportationSnapshot);
    scene.choices.find(c => /lawyer/.test(c.label)).effect(S);
    assert.ok((S.ledger || []).some(e => e.label === 'Immigration lawyer appeal'), 'lawyer fee charged');
    if (S.legal.residency.kind === 'grace_period') sawGrace = true;
    if (S.country === 'egy' || (S.pendingRelocation && S.pendingRelocation.destCountry === 'egy')) {
      sawDeported = true;
      assert.ok(S.legal.entryBans?.gbr > S.year, 'failed appeal carries a 5-year re-entry ban');
    }
  }
  assert.ok(sawGrace, 'appeal can win a grace period');
  assert.ok(sawDeported, 'appeal can fail into deportation');
}

/* 5. No double-queue while a case is open. */
{
  const S = overstayLife();
  tickUntilInspection(S);
  const scenesBefore = S.sceneQueue.length;
  tickVisaAndLegalMonthly(S);
  assert.equal(S.sceneQueue.length, scenesBefore, 'no second scene while one is open');
}

console.log('v245-deportation-explained: all assertions passed');
