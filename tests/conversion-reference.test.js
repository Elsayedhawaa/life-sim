import assert from 'node:assert';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { anchoredShopMonthlyDemand } = await import('../src/data/ventureCatalog.js');
const { CONVERSION } = await import('../src/systems/companyDemandChain.js');

/* TWO THINGS THAT RESTED ON READING CODE AND NOW RUN, THROUGH THE REAL PATH.
   1. A trade with no filed reference derives no conversion and keeps the level it had: the bookstore files nothing.
   2. A trade that does file one derives its conversion from it, and the derived conversion is the one its own month implies. */

const build = (typeId) => {
  const S = createNewLifeState({ country: 'egy', seed: 5, familyTier: 'wealthy', birthYear: 1995 }); ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.player.age = 30; S.money.cash = 1e9; S.city = 'Cairo'; S.country = 'egy';
  B.createBusiness(S, typeId, 'T', { mode: 'full_time' });
  const biz = S.career.businesses.at(-1);
  const pl = computeBusinessMonthFull(S, biz);
  return { S, biz, pl };
};

/* 1. The bookstore files no reference, so nothing is derived for it. */
{
  assert.equal(Math.max(0, Number(anchoredShopMonthlyDemand('egy', 1998, 'bookstore', 45)) || 0), 0, 'the bookstore files no monthly reference');
  const { pl } = build('bookstore');
  assert.equal(pl.chain.baseConversion, CONVERSION.base, 'with no reference the conversion is the plain default');
  assert.equal(pl.chain.footfallBand, null, 'and no band is applied to it');
}

/* 2. The roastery chain files a month, and its conversion is derived from that month rather than defaulted. */
{
  const reference = Math.max(0, Number(anchoredShopMonthlyDemand('egy', 1998, 'roastery_chain', 45)) || 0);
  assert.ok(reference > 1000, `the roastery chain files a month (${reference})`);
  const { pl } = build('roastery_chain');
  assert.ok(pl.chain.baseConversion > 0, 'a conversion is derived for it');
  assert.notEqual(pl.chain.baseConversion, CONVERSION.base, 'and it is not the plain default');
  assert.ok(pl.chain.footfallBand && pl.chain.footfallBand.id, 'the band is applied to it');
  /* the derived conversion, on the band, books the trade's own filed month */
  const units = pl.chain.unitsMonth;
  const price = pl.revenue / Math.max(1, units);
  const wanted = reference / Math.max(0.01, price);
  assert.ok(Math.abs(units - wanted) / wanted < 0.35, `the band and the derived conversion book the filed month (${Math.round(units)} against ${Math.round(wanted)})`);
}
