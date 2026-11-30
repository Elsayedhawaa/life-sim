// v390: an arrest opens a case with three ways to face it. No sentence length or court deadline is invented.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { commitRiskyCrime } from '../src/systems/completeLifeSystems.js';
import { resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { V1_CRIMES } from '../src/data/megaCareerEduMedical.js';
const crime = V1_CRIMES.find(c => c.id === 'assault') || V1_CRIMES[0];
const outcomes = new Set();
for (let seed = 1; seed < 400 && outcomes.size < 3; seed++) {
  for (const pick of [0, 1, 2]) {
    const s = createNewLifeState({ country: 'usa', seed }); ensureExtendedState(s); s.player.age = 30; s.money.cash = 1e6; s.player.vitals.health = 90;
    const c = { ...crime, risk: 1 }; V1_CRIMES.splice(0, 0, c); const idx = V1_CRIMES.indexOf(c);
    const r = commitRiskyCrime(s, c.id); V1_CRIMES.splice(idx, 1);
    assert.equal(r.ok, false); assert.equal(s.legal.cases.length, 1); assert.equal(s.legal.cases[0].status, 'charged');
    assert.equal(s.legal.criminalRecord, false, 'nothing is decided before the choice');
    const sc = s.activeScene || s.sceneQueue?.[0]; assert.ok(sc && sc.title === 'The Charge', 'charge scene queued');
    const cash = s.money.cash; sc.choices[pick].effect(s);
    const k = s.legal.cases[0]; outcomes.add(k.outcome + ':' + k.lawyer);
    assert.ok(['dropped', 'convicted'].includes(k.outcome)); assert.equal(s.legal.criminalRecord, k.outcome === 'convicted');
    assert.ok(s.money.cash < cash, 'every route costs money');
    assert.ok(!/\u2014/.test(s.journal[0].text));
    if (pick === 2) assert.equal(k.lawyer, false);
  }
}
assert.ok(outcomes.has('dropped:true') && outcomes.has('convicted:true') && outcomes.has('convicted:false'), [...outcomes].join());
console.log('w394 ok');
