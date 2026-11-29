// v3 S4b — the home landlord's life: yearly capped rent reviews named with
// their reason, death, a named heir who inherits with a real choice scene,
// and the moving-out reminder.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickHomeLandlord, restoreHomeLandlordScene, homeLandlordId } = await import('../src/systems/homeLandlord.js');
const { syncWorld, castMembers } = await import('../src/systems/worldRoster.js');

function renter(seed = 5, year = 2015) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1980, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = year - 1980;
  S.housing.mode = 'rent'; S.housing.monthlyRent = 1000; S.housing.currentHomeId = 'flat-a'; S.housing.currentHomeName = 'a Raml flat';
  S.pacing = 'monthly';
  syncWorld(S);
  return S;
}

// 1. Rent review: over 12 years the rent rises sometimes, always within the
//    Egypt old-law cap, and every rise is a journal line naming the landlord
//    and the reason.
{
  const S = renter();
  const landlordName = S.world.entities[homeLandlordId(S)].name;
  let rises = 0;
  for (let y = 0; y < 12; y++) {
    const before = S.housing.monthlyRent;
    S.year += 1;
    tickHomeLandlord(S);
    if (S.housing.monthlyRent > before) {
      rises++;
      const pct = (S.housing.monthlyRent - before) / before * 100;
      assert.ok(pct <= 2.6, `Egypt old-law cap respected: +${pct.toFixed(1)}%`);
    }
  }
  assert.ok(rises >= 1, 'at least one rise in 12 years');
  const line = S.journal.find(j => j.text.includes('raised the rent'));
  assert.ok(line, 'journal records the rise');
  assert.ok(line.text.includes(landlordName), 'the landlord is named');
  assert.ok(/prices rose/.test(line.text), 'the reason is named');
}

// 2. Death and the heir: an old landlord dies, the heir inherits, the player
//    gets a scene naming both, and the cast follows the heir.
{
  const S = renter(5, 2015);
  const id = homeLandlordId(S);
  S.world.entities[id].bornYear = S.year - 90; // 90 years old
  let died = false;
  for (let m = 0; m < 600 && !died; m++) {
    S.month = (S.month % 12) + 1;
    if (S.month === 1) S.year += 1;
    tickHomeLandlord(S);
    died = S.world.entities[id].alive === false;
  }
  assert.ok(died, 'a 90-year-old landlord dies within 50 years');
  assert.equal(S.world.entities[id].deathYear, S.year, 'death year recorded');
  const heirId = S.housing.landlordEntityId;
  assert.ok(heirId && heirId !== id, 'landlord slot moved to the heir');
  const heir = S.world.entities[heirId];
  assert.ok(heir && heir.alive, 'heir is a living roster person');
  const scene = (S.sceneQueue || []).concat(S.activeScene ? [S.activeScene] : []).filter(Boolean).find(sc => sc.baseId?.startsWith('home_landlord_heir_'));
  assert.ok(scene, 'inheritance scene queued');
  assert.ok(scene.text.includes(heir.name), 'scene names the heir');
  assert.ok(scene.text.includes(S.world.entities[id].name.split(' ')[0]) || scene.title.includes(S.world.entities[id].name), 'scene names the dead landlord');
  syncWorld(S);
  assert.equal(castMembers(S).find(c => c.role === 'Your landlord')?.name, heir.name, 'cast follows the heir');

  // 3. The choices are real: accept raises the rent 10%.
  const rent = S.housing.monthlyRent;
  scene.choices[0].effect(S);
  assert.equal(S.housing.monthlyRent, Math.max(rent + 1, Math.round(rent * 1.1)), 'accept books the new rent');

  // 4. Notice sets a six-month deadline, and the reminder fires once after it.
  S.housing.monthlyRent = rent;
  scene.choices[2].effect(S);
  assert.ok(S.housing.movingOutByMonth > S.year * 12, 'deadline set');
  S.year += 1; S.month = 12;
  tickHomeLandlord(S);
  assert.ok(S.housing.movingOutReminded, 'reminder fired after the deadline');
}

// 5. Save/load: the queued heir scene restores from live state.
{
  const S = renter(5, 2015);
  const id = homeLandlordId(S);
  S.world.entities[id].bornYear = S.year - 95;
  for (let m = 0; m < 600 && S.world.entities[id].alive !== false; m++) {
    S.month = (S.month % 12) + 1;
    if (S.month === 1) S.year += 1;
    tickHomeLandlord(S);
  }
  const scene = (S.sceneQueue || []).concat(S.activeScene ? [S.activeScene] : []).filter(Boolean).find(sc => sc.baseId?.startsWith('home_landlord_heir_'));
  assert.ok(scene, 'scene queued before restore');
  const { choices, ...shape } = scene; // functions do not survive a save
  const restored = restoreHomeLandlordScene(S, shape);
  assert.ok(restored, 'scene restores');
  assert.equal(restored.title, scene.title, 'same title');
  assert.equal(restored.choices.length, 3, 'choices rebuilt');
}

// 6. Owners are untouched.
{
  const S = renter();
  S.housing.mode = 'own'; S.housing.monthlyRent = 0;
  const snap = JSON.stringify([S.housing.monthlyRent, S.journal.length]);
  tickHomeLandlord(S);
  assert.equal(JSON.stringify([S.housing.monthlyRent, S.journal.length]), snap, 'no rent, no journal for owners');
}

console.log('v3 S4b home landlord: all checks passed');
