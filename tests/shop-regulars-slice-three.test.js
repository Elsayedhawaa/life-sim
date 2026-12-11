// Item 1, slice three: the regulars. The shop's repeat rate is already real - businessCatalog
// hands it to the demand chain as the shop's quality, so it moves the door every month - and
// this puts faces to it without inventing a second figure. The count and the state are readings
// of biz.repeatRate, and the month must settle identically whether or not anyone has read them.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { regularsFor, regularCountFor, regularsNote } = await import('../src/systems/shopRegulars.js');

const life = () => {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000; S.city = 'Cairo';
  const r = createBusiness(S, 'cafe', 'Regulars Fixture', { runBy: 'self', mode: 'full_time' });
  assert.ok(r.ok, r.msg);
  return S;
};
const bizOf = S => S.career.businesses[0];

/* 1. the shop has regulars, each with a name, how long they have been coming, and how often */
{
  const S = life(); const b = bizOf(S);
  b.repeatRate = 0.62;
  const list = regularsFor(S, b);
  assert.equal(list.length, regularCountFor(0.62), 'the count is the rate\'s own reading');
  for (const r of list) {
    assert.ok(r.name && /\s/.test(r.name), 'a regular has a full name: ' + r.name);
    assert.ok(r.years >= 1 && r.years <= 12, 'and a plausible number of years: ' + r.years);
    assert.ok(r.frequency, 'and how often they come in: ' + r.frequency);
  }
  assert.equal(new Set(list.map(r => r.name)).size, list.length, 'no regular is listed twice');
}

/* 2. the list is a reading of the rate: a shop that keeps more of its trade knows more people */
{
  const S = life(); const b = bizOf(S);
  b.repeatRate = 0.2; const few = regularsFor(S, b).length;
  b.repeatRate = 0.9; const many = regularsFor(S, b).length;
  assert.ok(many > few, `a shop keeping 90 per cent of its trade knows more regulars than one keeping 20: ${many} against ${few}`);
  assert.ok(regularsFor(S, b).every(r => r.frequency === 'in most weeks'), 'and the rate\'s own words for how often they come');
}

/* 3. who has stopped is a reading of the rate, not a story: below a third, the newest has not been in */
{
  const S = life(); const b = bizOf(S);
  b.repeatRate = 0.2;
  const list = regularsFor(S, b);
  assert.equal(list.filter(r => r.lapsed).length, 1, 'a shop losing its trade has one regular who has stopped');
  assert.ok(list[list.length - 1].lapsed, 'and it is the newest one');
  b.repeatRate = 0.8;
  assert.equal(regularsFor(S, b).filter(r => r.lapsed).length, 0, 'a shop that keeps its trade has none');
}

/* 4. stable: the same shop at the same rate has the same regulars, across reads and a save round trip */
{
  const S = life(); const b = bizOf(S);
  b.repeatRate = 0.55;
  const once = regularsFor(S, b);
  assert.deepEqual(regularsFor(S, b), once, 'the same shop has the same regulars');
  const reloaded = JSON.parse(JSON.stringify(S));
  assert.deepEqual(regularsFor(reloaded, reloaded.career.businesses[0]), once, 'and they survive the save round trip');
}

/* 5. NO ECONOMICS: the month settles identically whether the regulars have been read or not */
{
  const S = life();
  const withRead = JSON.parse(JSON.stringify(S));
  const without = JSON.parse(JSON.stringify(S));
  regularsFor(withRead, withRead.career.businesses[0]);
  const a = computeBusinessMonthFull(without, without.career.businesses[0], { varianceOff: true });
  const b2 = computeBusinessMonthFull(withRead, withRead.career.businesses[0], { varianceOff: true });
  assert.deepEqual(
    { revenue: Math.round(b2.revenue), net: Math.round(b2.net), limit: b2.chain && b2.chain.limit },
    { revenue: Math.round(a.revenue), net: Math.round(a.net), limit: a.chain && a.chain.limit },
    'the regulars are a reading of the repeat rate, not a second model',
  );
}

/* 6. the note names the rate it stands for and says nothing here is a second number */
{
  assert.match(regularsNote(0.62), /62 per cent of your trade that comes back/, regularsNote(0.62));
  assert.match(regularsNote(0.62), /nothing here is a second number/);
}
console.log('shop-regulars ok');
