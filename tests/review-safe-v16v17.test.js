// review-safe v16-v17: world-event journal gating, plain trade wording on
// the employer card, and generated roster names never repeating first=last.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickWorldEvents } = await import('../src/systems/worldEvents.js');
const { companyCauseRows } = await import('../src/systems/npcCompanies.js');
const { syncWorld } = await import('../src/systems/worldRoster.js');

function life(age, year = 1992, month = 10, country = 'egy') {
  const S = createNewLifeState({ seed: 3, country, birthYear: year - age, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = age; S.pacing = 'monthly';
  return S;
}
const worldLines = S => S.journal.filter(e => e.category === 'world').map(e => e.text);

/* A child under 10 is not handed the world-event journal line; at 10 the
   whole line lands once. */
{
  const young = life(9);
  tickWorldEvents(young);
  assert.deepEqual(worldLines(young), [], 'age 9: no world journal line');
  const ten = life(10);
  tickWorldEvents(ten);
  assert.deepEqual(worldLines(ten), [
    '1992, The Cairo Earthquake: The ground shook for half a minute at three in the afternoon and old buildings came down across the city. Families have been sleeping in the street since.',
  ], 'age 10: the earthquake line is journalled whole');
}

/* When the year's history headline already said it, the event does not
   repeat itself in the journal. */
{
  const S = life(20);
  S.cooldowns = { hist_egy_1992: 1 };
  tickWorldEvents(S);
  assert.deepEqual(worldLines(S), [], 'headline already said it: no repeat line');
}

/* Employer cause rows say trade is down/up in plain words, and the old
   direction-of-travel row is gone. */
{
  const down = life(30, 2020, 4);
  const rows = companyCauseRows(down, { sector: 'retail', country: 'egy', health: 60, monthsLow: 0, dead: false });
  assert.equal(rows.find(r => r.label === 'The Covid Pandemic')?.detail, 'Trade is down while it lasts.');
  assert.equal(rows.some(r => r.label === 'Direction of travel'), false, 'no direction-of-travel row');

  const up = life(30, 2014, 7, 'usa');
  const upRows = companyCauseRows(up, { sector: 'retail', country: 'usa', health: 60, monthsLow: 0, dead: false });
  assert.equal(upRows.find(r => r.label === 'The 2014 Oil Price Crash')?.detail, 'Trade is up while it lasts.');
}

/* Generated standalone roster people never get the same first and family
   name. */
{
  const S = life(30, 2020, 4);
  S.housing.mode = 'rent'; S.housing.monthlyRent = 200; S.housing.currentHomeId = 'flat-a';
  syncWorld(S);
  const generated = Object.values(S.world.entities).filter(e => e.kind === 'person' && e.generated);
  assert.ok(generated.length > 0, 'a generated person exists to check');
  for (const e of generated) {
    const parts = String(e.name).split(' ');
    assert.notEqual(parts[0], parts[parts.length - 1], `generated name does not repeat: ${e.name}`);
  }
}

console.log('review-safe-v16v17: ok');
