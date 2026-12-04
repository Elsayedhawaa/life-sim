import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, hasHonoredParents } = await import('../src/core/schema.js');
const { parentsHomeGiftOptions, buyParentsHomeGift } = await import('../src/systems/parentHousing.js');
const { handleNpcDeath } = await import('../src/systems/soulEngine.js');
const { revalueParentAssets, homeKeeper } = await import('../src/systems/familyFortune.js');
const { EVENTS_EVERYDAY_FAMILY } = await import('../src/data/eventsEverydayFamily.js');
const { eventGatePasses, resolveEventCtx } = await import('../src/systems/eventEngine.js');
const { convertCurrency } = await import('../src/data/economy.js');

const mk = () => { const s = createNewLifeState({ country: 'usa', seed: 41, birthYear: 1990 }); ensureExtendedState(s); s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5_000_000; return s; };

/* Gates: underage and no-living-parent refuse; a normal life quotes real homes in the parents' country. */
{
  const s = mk(); s.player.age = 16;
  assert.equal(parentsHomeGiftOptions(s).ok, false, 'under 18 cannot buy');
  const s2 = mk();
  for (const id of [s2.relations.fatherId, s2.relations.motherId]) s2.people[id].alive = false;
  assert.equal(parentsHomeGiftOptions(s2).ok, false, 'no living parent');
  const s3 = mk();
  const q = parentsHomeGiftOptions(s3);
  assert.ok(q.ok && q.options.length > 0, 'quote lists homes');
  assert.equal(q.country, 'usa');
  assert.equal(q.keeperId, homeKeeper(s3));
  for (let i = 1; i < q.options.length; i++) assert.ok(q.options[i].priceNative >= q.options[i - 1].priceNative, 'sorted by price');
  console.log('gates pass');
}

/* Purchase: exact cash moves, title is recorded on the keeper parent as their own asset, deeds recorded. */
{
  const s = mk();
  const q = parentsHomeGiftOptions(s);
  const opt = q.options[0];
  const cash0 = s.money.cash;
  const r = buyParentsHomeGift(s, opt.id);
  assert.ok(r.ok, r.msg);
  assert.equal(s.money.cash, cash0 - opt.pricePlayer, 'exact converted price left the player wallet');
  const keeper = s.people[q.keeperId];
  assert.equal(keeper.assets.home.id, opt.id);
  assert.equal(keeper.assets.home.giftedByPlayer, true);
  assert.equal(keeper.assets.home.estate, false);
  assert.equal(keeper.assets.home.country, 'usa');
  assert.equal(keeper.assets.home.price, opt.priceNative, 'recorded in the parents currency at the era price');
  assert.equal(s.housing.properties.length, 0, 'never touches the player portfolio');
  for (const id of [s.relations.fatherId, s.relations.motherId]) {
    const mems = s.people[id].rel.memories;
    assert.ok(mems.some(m => m.kind === 'gift' && /bought the family a home/.test(m.summary)), 'gift deed recorded on both parents');
  }
  assert.ok(hasHonoredParents(s), 'counts as recorded honoring');
  console.log('purchase pass');
}

/* Insufficient cash: no mutation anywhere. */
{
  const s = mk(); s.money.cash = 100;
  const q = parentsHomeGiftOptions(s);
  const before = JSON.stringify({ cash: s.money.cash, dad: s.people[s.relations.fatherId].assets, mom: s.people[s.relations.motherId].assets });
  const r = buyParentsHomeGift(s, q.options[0].id);
  assert.equal(r.ok, false);
  assert.match(r.msg, /outright/);
  assert.equal(JSON.stringify({ cash: s.money.cash, dad: s.people[s.relations.fatherId].assets, mom: s.people[s.relations.motherId].assets }), before);
  console.log('atomicity pass');
}

/* Trade-in: an existing recorded home's value returns to the parents' savings. */
{
  const s = mk();
  const keeper = s.people[homeKeeper(s)];
  keeper.career = keeper.career || {}; keeper.career.savingsLocal = 50000;
  keeper.assets = { home: { id: 'old', kind: 'apartment', tier: 'modest', price: 120000, country: 'usa', year: 2020, estate: false } };
  const sav0 = keeper.career.savingsLocal;
  const q = parentsHomeGiftOptions(s);
  const r = buyParentsHomeGift(s, q.options[0].id);
  assert.ok(r.ok, r.msg);
  assert.equal(keeper.career.savingsLocal, sav0 + 120000, 'old home value back in savings');
  assert.equal(keeper.assets.home.id, q.options[0].id);
  console.log('trade-in pass');
}

/* Estate transfer: the surviving parent keeps the home; when the last parent dies its recorded value folds into their estate (savings) before settlement. */
{
  const s = mk();
  const q = parentsHomeGiftOptions(s);
  {const _r=buyParentsHomeGift(s, q.options[0].id);assert.ok(_r.ok,"buyParentsHomeGift(s, q.options[0].id) refused: "+_r.msg);}
  const keeperId = q.keeperId;
  const otherId = keeperId === s.relations.fatherId ? s.relations.motherId : s.relations.fatherId;
  const homePrice = s.people[keeperId].assets.home.price;
  handleNpcDeath(s, s.people[otherId]);
  assert.equal(s.people[keeperId].assets.home?.price, homePrice, 'surviving keeper keeps the recorded home');
  const keeperSavBefore = s.people[keeperId].career.savingsLocal || 0;
  handleNpcDeath(s, s.people[keeperId]);
  assert.ok(!s.people[keeperId].assets?.home, 'home leaves the record at death');
  assert.ok((s.people[keeperId].career.savingsLocal || 0) >= keeperSavBefore + homePrice, 'recorded value folded into the estate');
  console.log('estate transfer pass');
}

/* Event coherence: the sell-the-family-home flavor event is suppressed while a parent owns a recorded home. */
{
  const ev = EVENTS_EVERYDAY_FAMILY.find(e => e.id === 'ev_family_parents_sell_home');
  const s = mk(); s.player.age = 40;
  const ctx = resolveEventCtx(s);
  assert.ok(ev.build(s, ctx), 'fires when no recorded home exists');
  const keeper = s.people[homeKeeper(s)];
  keeper.assets = { home: { id: 'x', kind: 'apartment', price: 100000, country: 'usa', year: 2024, estate: false } };
  assert.equal(ev.build(s, ctx), null, 'suppressed while a recorded home exists');
  console.log('event suppression pass');
}

/* Upkeep: a recorded non-estate home costs the owning parent 0.5% of its value a year from their own savings, floored at zero. */
{
  const s = mk();
  const keeper = s.people[homeKeeper(s)];
  keeper.career = keeper.career || {}; keeper.career.savingsLocal = 10000;
  keeper.assets = { home: { id: 'x', kind: 'apartment', price: 200000, country: 'usa', year: 2024, estate: false } };
  revalueParentAssets(s);
  /* upkeep is charged on the home's recorded value after that year's revaluation */
  assert.equal(keeper.career.savingsLocal, 10000 - Math.round(keeper.assets.home.price * 0.005), 'upkeep paid from own savings');
  assert.ok(keeper.assets.home.price !== 200000, 'the home revalued with the market first');
  keeper.career.savingsLocal = 100; s.year = 2027;
  revalueParentAssets(s);
  assert.ok(keeper.career.savingsLocal >= 0, 'never below zero');
  assert.equal(keeper.career.savingsLocal, 0, 'partial upkeep floors at zero savings');
  const s2 = mk();
  const k2 = s2.people[homeKeeper(s2)];
  k2.career = { savingsLocal: 10000 };
  k2.assets = { home: { id: 'x', kind: 'apartment', price: 200000, country: 'usa', year: 2024, estate: true } };
  revalueParentAssets(s2);
  assert.equal(k2.career.savingsLocal, 10000, 'estate homes pay no upkeep from savings');
  console.log('upkeep pass');
}
console.log('w104 parent housing gift: all pass');
