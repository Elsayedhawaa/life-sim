// v2.45.x — Family company post: generic boss-NPC dismissal events no longer
// fire on it (his bug: "My family fired me from business fam" came from a
// generated manager running a corporate redundancy script inside the family
// firm). The family has its own plain-spoken dismissal scene, the boss at the
// family company is a parent, and the 887 EGP notice pay he saw is pinned as
// the era-correct 1995 Egyptian gross for a very_wealthy post.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const F = await import('../src/systems/familyFortune.js');
const { eventGatePasses } = await import('../src/systems/eventEngine.js');
const { EVENTS_EMPLOYMENT_DISPUTE } = await import('../src/data/eventsEmploymentDispute.js');
const { EVENTS_MONEY_HEALTH_CAREER } = await import('../src/data/eventsMoneyHealthCareer.js');
const { makeRedundant } = await import('../src/systems/careerConsequences.js');
const { usdMonthlyPayToLocal } = await import('../src/systems/careerEducationEngine.js');
const { loadGameFromStorage, saveGameToStorage } = await import('../src/core/gameLoop.js');

function life(tier, country = 'egy', birthYear = 1971, seed = 11) {
  const S = createNewLifeState({ seed, country, birthYear, familyTier: tier, gender: 'm' });
  ensureExtendedState(S);
  return S;
}
function putAtFamilyPost(S, year = 1995, month = 3) {
  S.year = year; S.month = month;
  S.player.age = year - S.player.birthYear;
  const f = F.ensureFamilyFortune(S);
  f.placeOffer = { kind: 'full', year };
  const r = F.resolvePlace(S, true);
  assert.ok(r.taken, 'family post taken');
  assert.equal(S.career.job.id, 'family_company_post');
  return f;
}

// 1. Generic dismissal events are gated out while the player holds the family post.
{
  const S = life('very_wealthy');
  putAtFamilyPost(S);
  const dismissal = EVENTS_EMPLOYMENT_DISPUTE.find(e => e.id === 'ev_career_documented_dismissal');
  const fired = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_career_fired');
  const restructure = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_career_restructure');
  const exitPkg = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_career_early_retirement');
  for (const [name, ev] of [['documented_dismissal', dismissal], ['fired', fired], ['restructure', restructure], ['early_retirement', exitPkg]]) {
    assert.ok(ev, name + ' exists');
    assert.equal(eventGatePasses(ev, S), false, name + ' must not fire on the family company post');
  }
  const r = makeRedundant(S, { force: true });
  assert.equal(r.ok, false, 'crisis redundancy never cuts the family post');
  assert.ok(S.career.job, 'family post survived the forced redundancy roll');

  // Same events still fire on an ordinary job (gate excludes only the family post).
  S.year = 1999; S.player.age = 28; // restructure and dismissal gates start at 26 and 24
  S.career.job = { id: 'egy_business_1', track: 'business', level: 1, employer: 'Ordinary Co', monthlyGross: 900, performance: 65 };
  S.career.employed = true;
  assert.equal(eventGatePasses(restructure, S), true, 'restructure still fires on a normal job');
}

// 2. At the family company the boss is a living parent, not a generated manager.
{
  const S = life('very_wealthy');
  putAtFamilyPost(S);
  const dad = S.people[S.relations.fatherId], mom = S.people[S.relations.motherId];
  const owner = (dad?.alive && dad) || (mom?.alive && mom);
  assert.ok(owner, 'a living parent runs the company');
  assert.equal(S.career.job.bossId, owner.id, 'boss at the family company is the parent');
}

// 3. The family dismissal scene: grace year, plain in-world text, consequences.
{
  const S = life('very_wealthy', 'egy', 1971, 7);
  const f = putAtFamilyPost(S, 1995, 3);
  assert.equal(F.offerFamilyDismissal(S), null, 'no dismissal inside the first year');
  // Walk months deterministically until the monthly draw fires.
  let firedAt = null;
  for (let m = 0; m < 600 && firedAt == null; m++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    S.player.age = S.year - S.player.birthYear;
    if (F.offerFamilyDismissal(S)) firedAt = S.year * 12 + S.month;
  }
  assert.ok(firedAt, 'the family dismissal eventually fires for a long-serving post');
  const scene = S.activeScene || S.sceneQueue[S.sceneQueue.length - 1];
  assert.equal(scene.key, 'family_dismissal');
  const dad = S.people[S.relations.fatherId], mom = S.people[S.relations.motherId];
  const owner = (dad?.alive && dad) || (mom?.alive && mom);
  assert.ok(scene.text.includes(owner.firstName), 'a parent delivers the news');
  assert.ok(!/Simulation:|No automatic extra damages/.test(scene.text), 'no system voice in the family scene');
  assert.ok(/service shares/.test(scene.text) && /one more chance/.test(scene.text) && /smaller role/.test(scene.text), 'consequences of each option are stated');
  assert.equal(scene.choices.length, 3); /* weak6 repin: smaller-role third choice */

  // Accept: the post ends, share vesting stays with checkWorkQuit.
  scene.choices[0].effect(S);
  assert.equal(S.career.job, null, 'post ends on accept');
  assert.equal(S.career.employed, false);
  F.checkWorkQuit(S, f);
  assert.equal(f.work.fullSince, null, 'service-share accrual stops');
  assert.ok(S.journal.some(j => /ended your post|left/.test(j.text || j)), 'leaving is journaled in plain words');
}

// 4. One more chance and the reload restore hook.
{
  const kept = life('very_wealthy', 'egy', 1971, 21);
  putAtFamilyPost(kept, 1995, 6);
  const r1 = F.resolveFamilyDismissal(kept, true);
  if (r1.kept) {
    assert.ok(kept.career.job, 'kept the post');
    assert.ok(kept.familyFortune.work.dismissalGraceUntilAbs > kept.year * 12 + kept.month, 'grace window set');
  } else {
    assert.equal(kept.career.job, null, 'failed plea ends the post');
  }
  // Restore hook: a saved open family_dismissal scene rebuilds after reload.
  const S2 = life('very_wealthy', 'egy', 1971, 33);
  putAtFamilyPost(S2, 1996, 1);
  const rebuilt = F.restoreKeysScene(S2, { key: 'family_dismissal' });
  assert.ok(rebuilt && rebuilt.key === 'family_dismissal' && rebuilt.choices.length === 3, 'saved family dismissal scene restores after reload'); /* weak6 repin */
}

// 5. Migration: an existing save's family post boss is repointed to a parent.
{
  const S = life('very_wealthy', 'egy', 1971, 44);
  putAtFamilyPost(S, 1995, 9);
  S.career.job.bossId = 'npc_generated_manager'; // what old saves carry
  S.migrations = {};
  saveGameToStorage(S);
  const loaded = loadGameFromStorage();
  const dad = loaded.people[loaded.relations.fatherId], mom = loaded.people[loaded.relations.motherId];
  const owner = (dad?.alive && dad) || (mom?.alive && mom);
  assert.equal(loaded.career.job.bossId, owner.id, 'migration repoints the boss to a parent');
  assert.ok(loaded.migrations.v245FamilyBoss, 'migration flag set');
}

// 6. The 887 EGP notice pay he saw: exactly the era-correct 1995 gross for a
//    very_wealthy family post (one month, as the contract promises).
{
  assert.equal(usdMonthlyPayToLocal('egy', 1995, 110e3 / 12), 887, '1995 Egypt very_wealthy family post pays 887 EGP/month');
  assert.equal(usdMonthlyPayToLocal('egy', 2026, 110e3 / 12), 24062, 'the same post in 2026 pays 24,062 EGP/month (era scaling intact)');
}

console.log('ok v246 family dismissal');
