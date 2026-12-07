import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { launchDistrictQuote } = await import('../src/systems/businessPremises.js');
await import('../src/systems/businessMonthly.js');
const Ui = await import('../src/ui/businessScreens.js');
/* ONE RENT PER STREET, ON THE ROW AND IN THE MONTH. The district list resolved one unit for the street the card names and then
   printed that one rent on every row, so retail's four Cairo streets all read 152,500 while the month, built on the street it
   was asked for, charged 241,750 on Mohandessin, 164,500 on Heliopolis and 153,750 on Maadi. The row is a lease he is asked to
   judge, and a row that quotes a rent the month does not charge is the same defect as a card quoting a month the shop does not
   settle. This pins the two figures together on every street the card lists, and pins that they are not all one figure.
   Fixture: Egypt, Cairo, seed 5, March 2026, 30 years old, 500,000 EGP cash, retail_shop, self-run part-time. */
const mk = () => {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 500000; S.money.savings = 0; S.city = 'Cairo';
  return S;
};
const S = mk();
const q = launchDistrictQuote(S, 'retail_shop', null, S.city);
assert.ok(q && Array.isArray(q.rows) && q.rows.length >= 4, 'the card lists the Cairo streets for retail');
const rowRents = [];
for (const r of q.rows) {
  const pv = Ui.launchPreviewMonth(mk(), 'retail_shop', r.district, { mode: 'part_time', runBy: 'self' });
  assert.ok(pv && pv.pl, `${r.district}: the card prices a month`);
  const rowRent = Math.round(Number(r.rent) || 0);
  const monthRent = Math.round(Number(pv.pl.rent) || 0);
  assert.ok(rowRent > 0, `${r.district}: the row quotes a rent`);
  assert.equal(monthRent, rowRent, `${r.district}: the month charges the rent the row quotes (row ${rowRent}, month ${monthRent})`);
  rowRents.push(rowRent);
}
assert.ok(new Set(rowRents).size > 1, `the streets quote different rents, not one figure (${rowRents.join(' / ')})`);
console.log('retail street rent: row and month agree on', q.rows.length, 'streets:', rowRents.join(' / '));
