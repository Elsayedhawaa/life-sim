/* v674f - A GENERIC SOFA IS NOT NAMED AFTER A SHOP.

   Fifteen furniture rows carried the brand "Home Centre". Home Centre is a retailer, not a maker: it opened its
   first store in Sharjah in 1995 (homecentre.in/in/en/about; landmarkrewards.in brand page) and its earliest
   Egyptian presence that can be sourced is 2011, in Alexandria City Centre (cairo360.com, 04/06/2011). So a 1997
   Cairo flat furnished "Home Centre - Leather Sofa" was wrong twice at once: the shop did not exist in the
   country, and the object has no maker to be dated to.

   None of the fifteen is a named design - they are a leather sofa, a marble table, a bed, a wardrobe, a chair, a
   rug, a lamp, a vase, a mirror and curtains - so putting a real maker on one would be the same lie in the other
   direction. They carry the catalogue's own house brand for generic goods instead, "Home basics", which most of
   the furniture catalogue already uses and which the era code already treats as timeless.

   Names, prices, descriptions, categories and durability are untouched. The year fields are not: a house brand has no launch date, so
   the fifteen are timeless (yearFrom 1900 with the flag set), the same shape the era code gives a freestanding oven. */
import assert from 'node:assert/strict';
import { SHOP_MEGA_CATALOG, shopAvailableIn } from '../src/data/megaCarsAndShop.js';
import { ROOM_FURNITURE_CATALOG } from '../src/data/megaRealEstate.js';

const RENAMED = {
  sh_409: 'L-Shaped Sofa',
  sh_410: 'Leather Sofa',
  sh_418: 'Marble Dining Table',
  sh_424: 'King Bed with Headboard',
  sh_429: 'Sliding Door Wardrobe',
  sh_442: 'Dining Chair (Single)',
  sh_445: 'Persian-Style Rug',
  sh_450: 'Floor Lamp',
  sh_454: 'Ceramic Vase',
  sh_461: 'Large Wall Mirror',
  sh_464: 'Blackout Curtains',
  /* the four Deluxe twins carry the same goods at a markup and had the same brand */
  sh_409_sig: 'L-Shaped Sofa Deluxe Edition',
  sh_410_sig: 'Leather Sofa Deluxe Edition',
  sh_418_sig: 'Marble Dining Table Deluxe Edition',
  sh_424_sig: 'King Bed with Headboard Deluxe Edition',
};

const byId = id => SHOP_MEGA_CATALOG.find(r => r.id === id);

for (const [id, name] of Object.entries(RENAMED)) {
  const row = byId(id);
  assert.ok(row, id + ' is in the catalogue');
  assert.equal(row.brand, 'Home basics', id + ' carries a house brand, not a retailer: ' + row.brand);
  assert.equal(row.name, name, id + ' keeps its name: ' + row.name);
}

/* and the retailer's name is gone from the catalogue entirely */
const left = SHOP_MEGA_CATALOG.filter(r => /home\s*centre/i.test(String(r.brand)));
assert.equal(left.length, 0, 'no row is branded Home Centre any more: ' + left.map(r => r.id).join(', '));

/* the rows are still the same goods: one sofa, one bed, one rug, with their prices and years as they were */
assert.equal(byId('sh_410').priceUsd2026, 1500, 'the leather sofa is still 1,500');
/* Recut on the ruling: these rows are a house brand now, so they are timeless rather than dated. A plain leather sofa is not an
   anachronism in a 1990 Egyptian flat, it is what a 1990 Egyptian flat has, and a house brand has no launch date to invent. Timeless
   in this catalogue means yearFrom 1900 with the flag set, the same shape the era patch gives a freestanding oven or a pedestal fan.
   (The era patch had dated these fifteen to 1995, the retailer's first store year, which is an anchor with nothing left to anchor it.) */
assert.equal(byId('sh_410').yearFrom, 1900, 'a house brand has no launch date: the row is timeless');
assert.equal(byId('sh_410').timeless, true, 'and the row says so');
assert.equal(byId('sh_410').yearTo, 9999, 'and never leaves the shelf');
assert.equal(byId('sh_410').durabilityMonths, 180, 'and its durability is untouched');
{
  const in1990 = SHOP_MEGA_CATALOG.filter(r => r.category === 'furniture' && shopAvailableIn(r, 1990));
  assert.ok(in1990.some(r => r.id === 'sh_410'), 'so a 1990 flat can furnish itself from the house brand');
}
/* The furnishing tier captions describe the goods, they do not name the shops: all three tiers, not only the budget one. */
{
  const names = Object.values(ROOM_FURNITURE_CATALOG).flatMap(r => (r.tiers || []).map(t => t.name));
  const named = names.filter(n => /IKEA|Home Centre|Ethan Allen|Pottery Barn|Crate & Barrel|Minotti|B&B Italia/.test(n));
  assert.equal(named.length, 0, 'no tier caption names a retailer: ' + named.join(' | '));
  assert.equal(ROOM_FURNITURE_CATALOG.living.tiers[0].name, 'Budget (flat-pack and high-street home stores)');
  assert.equal(ROOM_FURNITURE_CATALOG.living.tiers[1].name, 'Premium (mid-market home stores)');
  assert.equal(ROOM_FURNITURE_CATALOG.living.tiers[2].name, 'Luxury (Italian design showrooms)');
}
assert.equal(byId('sh_410').yearTo, 9999, 'and its year fields are untouched');
assert.equal(byId('sh_410').durabilityMonths, 180, 'and its durability is untouched');

/* the house brand is not a free-for-all: it is the brand the generic furniture rows already carry */
const generic = SHOP_MEGA_CATALOG.filter(r => r.brand === 'Home basics' && r.category === 'furniture');
assert.ok(generic.length > 180, 'the house brand covers the generic furniture tier: ' + generic.length);

console.log('v674f: the fifteen Home Centre rows carry a house brand and are timeless, the furnishing captions describe the goods instead of naming shops - OK');
