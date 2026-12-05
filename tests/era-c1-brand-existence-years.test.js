/* era-c1 0037: BRAND-EXISTENCE BOUND. A shop row cannot be sold before the brand that sells it exists, so a row's
   yearFrom may be set to the brand's own sourced founding year. This is NOT the product's launch year and says nothing
   about when the item was designed: the row still opens at the earliest year the brand could sell anything.
   Only brands whose sourced founding year is later than the 1960 floor are touched; a brand founded before 1960 keeps
   its rows exactly as they were. One company or regulator source per brand, listed in the commit message.
   A row that already carries its own later year (PAMP Suisse Lady Fortuna, 1979) keeps that year: the brand bound is a floor. */
import assert from 'node:assert/strict';
const { SHOP_MEGA_CATALOG: C, SHOP_YEAR_FROM_UNSOURCED: U } = await import('../src/data/megaCarsAndShop.js');
const get = id => C.find(i => i.id === id);

const MOVED = {
  "De'Longhi": [1974, 'sh_363', 'sh_363_sig'],
  "Gree": [1991, 'sh_390', 'sh_390_sig'],
  "Midea": [1968, 'sh_391', 'sh_391_sig'],
  "Cattelan Italia": [1979, 'sh_421', 'sh_421_sig'],
  "Fendi Casa": [1987, 'sh_426'],
  "The Rug Company": [1997, 'sh_447'],
  "Jonathan Adler": [1993, 'sh_455'],
  "LC Waikiki": [1988, 'sh_700', 'sh_701'],
  "Pull and Bear": [1991, 'sh_709', 'sh_710'],
  "Zara": [1975, 'sh_711', 'sh_712', 'sh_713'],
  "Tommy Hilfiger": [1985, 'sh_736', 'sh_737'],
  "Calvin Klein": [1968, 'sh_741', 'sh_742'],
  "Armani Exchange": [1991, 'sh_745'],
  "Emporio Armani": [1981, 'sh_746'],
  "Michael Kors": [1981, 'sh_749'],
  "Alexander McQueen": [1992, 'sh_754'],
  "Bottega Veneta": [1966, 'sh_756', 'sh_776', 'sh_777'],
  "Versace": [1978, 'sh_782', 'sh_783'],
  "Valcambi": [1961, 'sh_796', 'sh_797', 'sh_798', 'sh_804'],
  "PAMP Suisse": [1977, 'sh_801', 'sh_802', 'sh_803'],
  "L'azurde": [1980, 'sh_818', 'sh_819', 'sh_824', 'sh_825', 'sh_827', 'sh_831', 'sh_833', 'sh_836', 'sh_840', 'sh_843', 'sh_844'],
};
for (const [brand, [year, ...ids]] of Object.entries(MOVED)) {
  assert.ok(year > 1960, brand + ' is only here because it postdates the floor');
  for (const id of ids) {
    const r = get(id);
    assert.equal(r.brand, brand, id + ' brand');
    assert.equal(r.yearFrom, year, `${brand} ${id} ${r.name}`);
    assert.ok(!U.has(id), id + ' is no longer an unsourced floor row');
  }
  for (const r of C.filter(i => i.brand === brand)) assert.ok(!U.has(r.id), `${brand} ${r.id} still an unsourced floor row`);
}
/* a brand bound is a floor: a row with its own later year keeps it */
assert.equal(get('sh_cur_19').yearFrom, 1979, 'PAMP Lady Fortuna keeps its own 1979');
/* brands founded before 1960 are untouched */
/* era-c1 0053: these four rows are no longer unsourced floor rows. Damas is a timeless form (1900), Rolex and its
   twin take the year the family began (1931), and the Samsung grill microwave takes the type year (1947). The
   guarantee kept here: each carries a decided year and none of them sits on the 1960 default. */
for (const [id, brand, year] of [['sh_828', 'Damas', 1900], ['sh_207', 'Rolex', 1931], ['sh_348', 'Samsung', 1947], ['sh_207_sig', 'Rolex', 1931]]) {
  assert.equal(get(id).yearFrom, year, brand + ' ' + id + ' carries its decided year');
  assert.notEqual(get(id).yearFrom, 1960, id + ' no longer sits on the 1960 default');
}
console.log('brand existence years ok');
