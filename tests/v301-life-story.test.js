// v3 S2 — This month in your life: story lines are honest derivations
// (journal entries + live world state), capped at three, each with a valid
// Why tab.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, recordJournal } = await import('../src/core/schema.js');
const { storyLines } = await import('../src/systems/lifeStory.js');
const { syncWorld } = await import('../src/systems/worldRoster.js');

const TABS = new Set(['life', 'education', 'people', 'work', 'realestate', 'finance', 'lifestyle', 'world']);

const { tickEducationYearly } = await import('../src/systems/careerEducationEngine.js');

function life(seed = 3) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1955, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  /* test updated for v711, not a fault fixed: a school belongs to an age now, so a life that skips straight to age 8 by hand has no school. The fixture takes the real path, the yearly tick at six that enrols him, then moves on to 1963 at eight. */
  S.year = 1961; S.month = 4; S.player.age = 6; tickEducationYearly(S);
  S.year = 1963; S.month = 4; S.player.age = 8;
  return S;
}

// 1. A schoolchild gets the school state line — the strip is never empty.
{
  const S = life();
  const lines = storyLines(S);
  assert.ok(lines.length >= 1, 'at least one line');
  assert.ok(lines[0].text.includes(S.education.schoolName), 'school named');
  assert.ok(TABS.has(lines[0].tab), 'valid tab');
}

// 2. A journal entry from this year leads, mapped to its tab.
{
  const S = life();
  recordJournal(S, 'Your uncle Gamal taught you to swim at the club.', 'family');
  const lines = storyLines(S);
  assert.equal(lines[0].text, 'Your uncle Gamal taught you to swim at the club.');
  assert.equal(lines[0].tab, 'people');
  assert.ok(lines.length <= 3, 'cap of three');
}

// 3. Old journal entries do not crowd out this year's state.
{
  const S = life();
  recordJournal(S, 'Something that happened this year.', 'life');
  S.journal[1] && (S.journal[1].year = 1950);
  S.journal.push({ id: 'jx', turn: 0, year: 1950, month: null, age: 3, category: 'life', text: 'Ancient history from age three.' });
  const texts = storyLines(S).map(l => l.text);
  assert.ok(!texts.includes('Ancient history from age three.'), 'old journal stays out');
}

// 4. Renting adult: the landlord line names the roster landlord.
{
  const S = life();
  S.player.age = 25; S.year = 1980;
  S.housing.mode = 'rent'; S.housing.monthlyRent = 200; S.housing.currentHomeId = 'flat-a'; S.housing.currentHomeName = 'a Raml flat';
  syncWorld(S);
  const landlord = S.world.entities['person:landlord:flat-a'];
  const lines = storyLines(S);
  const ll = lines.find(l => l.tab === 'realestate');
  assert.ok(ll, 'landlord line present');
  assert.ok(ll.text.includes(landlord.name), 'landlord named from the roster');
  assert.ok(ll.text.includes('200'), 'rent amount named');
}

// 5. Savings adult: the bank line carries the bank's own effective rate.
{
  const S = life();
  S.player.age = 40; S.year = 2010;
  S.money.savings = 100000;
  const lines = storyLines(S);
  const bank = lines.find(l => l.tab === 'finance');
  assert.ok(bank && bank.text.includes(S.money.bankName), 'bank named');
  assert.ok(/%/.test(bank.text), 'rate shown');
}

console.log('v3 S2 life story: all checks passed');
