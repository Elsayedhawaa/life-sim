// v3 S5a — cause chains: vitals, rent, salary and bonds answer "what
// caused this?" from honest live state, each block with its disclosure.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, recordJournal } = await import('../src/core/schema.js');
const { vitalCauseRows, rentCauseRows, salaryCauseRows, relationshipCauseRows } = await import('../src/systems/causeChains.js');
const { ensureWorld } = await import('../src/systems/worldRoster.js');
const views = await import('../src/ui/views.js');

function life(seed = 7, country = 'egy') {
  const S = createNewLifeState({ seed, country, birthYear: 1955, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1990; S.month = 3; S.player.age = 35;
  return S;
}

// 1. Vitals: every chip yields at least one honest driver row.
{
  const S = life();
  for (const key of ['health', 'happiness', 'smarts', 'peace']) {
    const rows = vitalCauseRows(S, key);
    assert.ok(rows.length >= 1, `${key} has a driver`);
    assert.ok(rows.every(r => r.label && r.detail), `${key} rows are labelled`);
  }
  // Age row matches the age band.
  assert.ok(vitalCauseRows(S, 'health')[0].detail.includes('35'), 'age named');
  S.player.age = 55;
  assert.ok(/fitness/i.test(vitalCauseRows(S, 'health')[0].detail), '50+ names fitness');
}

// 2. Health names each condition, managed costing less than unmanaged.
{
  const S = life();
  S.medical.conditions = [{ id: 'hypertension', label: 'Hypertension', annualHealthHit: 6, annualHappinessHit: 2, managed: false }];
  let rows = vitalCauseRows(S, 'health');
  assert.ok(rows.some(r => r.label === 'Hypertension' && /6/.test(r.detail) && /unmanaged/.test(r.detail)), 'unmanaged full hit');
  S.medical.conditions[0].managed = true;
  rows = vitalCauseRows(S, 'health');
  assert.ok(rows.some(r => r.label === 'Hypertension' && /2/.test(r.detail) && /managed/.test(r.detail)), 'managed third');
  assert.ok(vitalCauseRows(S, 'happiness').some(r => r.label === 'Hypertension'), 'mood hit listed');
}

// 3. Rent: nothing when not renting; regime cap per country when renting.
{
  const S = life();
  assert.equal(rentCauseRows(S).length, 0, 'no rent rows without rent');
  S.housing.mode = 'rent'; S.housing.monthlyRent = 900; S.housing.currentHomeName = 'Cairo Flat';
  ensureWorld(S);
  let rows = rentCauseRows(S);
  assert.ok(rows[0].detail.includes('Cairo Flat'), 'home named');
  assert.ok(/never more than 2%/.test(rows[1].detail), 'egy cap 2%');
  const G = life(9, 'gbr');
  G.housing.mode = 'rent'; G.housing.monthlyRent = 500; G.housing.currentHomeName = 'Leeds House';
  ensureWorld(G);
  rows = rentCauseRows(G);
  assert.ok(/never more than 8%/.test(rows[1].detail), 'gbr cap 8%');
  // A recorded raise shows with its year.
  recordJournal(G, 'Your landlord raised the rent on Leeds House from 500 GBP to 540 GBP a month — prices rose about 8% this year.', 'money');
  rows = rentCauseRows(G);
  assert.ok(rows.some(r => /raised the rent/.test(r.detail)), 'past raise shown');
}

// 4. Salary: nothing without a job; employed names employer and start year.
{
  const S = life();
  assert.equal(salaryCauseRows(S).length, 0, 'no salary rows without a job');
  S.career.employed = true;
  S.career.job = { id: 'j1', employer: 'Vodafone Egypt', title: 'Advisor', monthlyGross: 1200, startYear: 1988, payIndexYear: 1990, performance: 68 };
  const rows = salaryCauseRows(S);
  assert.ok(rows[0].detail.includes('Vodafone Egypt') && rows[0].detail.includes('1988'), 'job named');
  assert.ok(rows.some(r => /re-indexed in 1990/.test(r.detail)), 're-index named');
  assert.ok(rows.some(r => /68\/100/.test(r.detail)), 'performance named');
}

// 5. Bonds: silence cools, memories are the causes, resentment is named.
{
  const S = life();
  const mom = S.people[S.relations.motherId];
  mom.rel.affection = 78;
  mom.rel.resentment = 25;
  mom.rel.lastContactYear = S.year - 2; mom.rel.lastContactMonth = 1;
  mom.rel.memories = [{ kind: 'contact', summary: 'You called her on her birthday.', year: S.year - 2 }];
  const rows = relationshipCauseRows(S, mom);
  assert.ok(rows.some(r => /silence/.test(r.detail)), 'drift named');
  assert.ok(rows.some(r => /closest/.test(r.detail)), 'affection band named');
  assert.ok(rows.some(r => /resentment/i.test(r.detail)), 'resentment named');
  assert.ok(rows.some(r => /birthday/.test(r.detail)), 'memory shown');
}

// 6. Render smoke: the Timeline carries "Your numbers" and every block is clean.
{
  const S = life();
  const h = views.renderLifeTabHtml(S, {});
  assert.ok(h.includes('Your numbers'), 'numbers card rendered');
  assert.ok((h.match(/cause-block/g) || []).length >= 4, 'four vital blocks');
  assert.ok(!/NaN|\[object|undefined/.test(h), 'no invalid display');
}

console.log('v308 cause chains (vitals, rent, salary, bonds) pass');
