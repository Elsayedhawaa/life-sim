// Item 1, slice two: the rival is one of the shops on his own block, not a stranger from
// nowhere. The block already lists five neighbours by name; the competitor event now names
// the one he trades against, and NOTHING ELSE MOVES - the takings shifts this event applies
// are the ones it has always applied, asserted here so a later edit cannot change the
// economics while it is busy improving the sentence.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const root = '..';
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { streetNeighbours, blockCompetitor, blockTradeFor } = await import('../src/systems/streetNeighbours.js');
const ev = await import('../src/systems/eventEngine.js');

const life = (type = 'cafe', street = 'Heliopolis') => {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000; S.city = 'Cairo';
  createBusiness(S, type, 'Hawaa Specialty', { runBy: 'self', mode: 'full_time' });
  const b = S.career.businesses[0];
  b.premises = { ...(b.premises || {}), kind: 'rented', unitId: 'comm_shop', district: street, rentDistrict: street, city: 'Cairo' };
  b.city = 'Cairo';
  return S;
};
const rivalEvent = () => (ev.ALL_RANDOM_LIFE_EVENTS || []).find(e => e && e.id === 'ev_biz_competitor_next_door');

/* 1. the rival comes off the block, in his own line of business where the block has one */
{
  const S = life('cafe');
  const block = streetNeighbours(S, S.career.businesses[0]);
  const rival = blockCompetitor(S, S.career.businesses[0]);
  assert.ok(rival, 'a shop with a street has a rival on it');
  assert.ok(block.some(n => n.name === rival.name), 'the rival is one of the shops the block lists: ' + rival.name);
  const want = blockTradeFor('cafe');
  assert.equal(want, 'cafe', 'a cafe trades against a cafe');
  assert.equal(rival.tradeId, want, 'the rival is in the same line of business where the block has one: ' + rival.name);
}

/* 2. the event names that shop, in its title and in its text, and says how long it has been there */
{
  const S = life('cafe');
  const b = S.career.businesses[0];
  const rival = blockCompetitor(S, b);
  const sc = rivalEvent().build(S, {});
  assert.ok(sc.title.includes(rival.name), `the title names the shop: ${sc.title}`);
  assert.ok(sc.text.includes(rival.name), `the text names it: ${sc.text}`);
  assert.ok(sc.text.includes(`${rival.years} years`), 'and how long it has been on the block: ' + sc.text);
  assert.ok(!/^A rival has opened/.test(sc.text), 'and it no longer opens with a rival from nowhere');
}

/* 3. NO ECONOMICS MOVED: the three choices still shift the takings by the shares this event
      has always applied (0.92 undercut, 1.05 out-spend, 0.88 ignore) */
{
  const shares = [];
  for (const idx of [0, 1, 2]) {
    const S = life('cafe');
    const b = S.career.businesses[0];
    /* the event shifts biz.monthlyRev (shiftRevenue in eventsBusiness.js), so that is what is measured */
    b.monthlyRev = 100000;
    const sc = rivalEvent().build(S, {});
    sc.choices[idx].effect(S);
    shares.push(Math.round((Number(b.monthlyRev) / 100000) * 1000) / 1000);
  }
  assert.deepEqual(shares, [0.92, 1.05, 0.88], 'the three ways still move the takings by the shares they always did: ' + JSON.stringify(shares));
}

/* 4. a shop with no street gets NO COMPETITOR EVENT AT ALL (defect three, 12 Dec 2026).
      The old assertion here was assert.match(sc.text, /^A rival has opened right next door/) - the event
      fell back to announcing a rival the shop's own card says does not exist. The fallback is gone, so
      the assertion is now the opposite: the build returns nothing, and no card can announce a rival
      that is not on the block. */
{
  const S = life('cafe');
  const b = S.career.businesses[0];
  b.premises = { kind: 'home' };
  assert.equal(blockCompetitor(S, b), null, 'a shop run from home has no block and so no rival on it');
  const sc = rivalEvent().build(S, {});
  assert.equal(sc, null, 'and the event does not fire at all rather than inventing a rival next door');
}
console.log('block-competitor ok');
