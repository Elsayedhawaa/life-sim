// w421 - v405: durabilityMonths means WORKING LIFE in months (see the field
// comment in megaCarsAndShop.js). Per-category medians must sit inside honest
// ranges anchored to Vodafone Institute/Wuppertal 2024 and Consumer Reports
// appliance ranges; 9999 (effectively permanent) is allowed only for
// gold/jewelry/luxury or a jewelry subcat.
import assert from 'node:assert/strict';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const RANGES = {
  phone: [24, 96], laptop: [36, 96], tablet: [36, 96], desktop: [36, 120],
  tv: [60, 180], appliance: [60, 240], appliances: [72, 216],
  audio: [12, 96], electronics: [24, 240],
  furniture: [24, 240], fashion: [6, 120],
  /* essentials is a mixed starter-home block: consumables at 1mo plus real
     durables (bed frame, mattress, tools) at 24-120mo - the reviewer caught
     the block recorded in years, fixed in the v405 revision (w426) */
  watch: [24, 480], essentials: [12, 120],
};
const byCat = {};
for (const i of SHOP_MEGA_CATALOG) {
  assert.ok(Number.isFinite(i.durabilityMonths) && i.durabilityMonths > 0, `${i.id} has no durabilityMonths`);
  const permanentOk = ['gold', 'jewelry', 'luxury'].includes(i.category) || i.subcat === 'jewelry';
  assert.ok(i.durabilityMonths !== 9999 || permanentOk, `${i.id} (${i.category}/${i.subcat}) misuses 9999`);
  (byCat[i.category] = byCat[i.category] || []).push(i.durabilityMonths);
}
for (const [cat, [lo, hi]] of Object.entries(RANGES)) {
  const d = (byCat[cat] || []).filter(v => v !== 9999).sort((a, b) => a - b);
  assert.ok(d.length, `no items in ${cat}`);
  const med = d[Math.floor((d.length - 1) / 2)];
  assert.ok(med >= lo && med <= hi, `${cat} median durability ${med}mo outside honest range ${lo}-${hi}`);
}
/* spot checks: the mixed-unit bug this test guards against */
const smartphone = SHOP_MEGA_CATALOG.filter(i => i.subcat === 'smartphone').map(i => i.durabilityMonths).sort((a, b) => a - b);
const smMed = smartphone[Math.floor((smartphone.length - 1) / 2)];
assert.ok(smMed >= 36 && smMed <= 84, `smartphone median ${smMed}mo should read as years of working life`);
const fridge = SHOP_MEGA_CATALOG.filter(i => i.subcat === 'fridge').map(i => i.durabilityMonths).sort((a, b) => a - b);
assert.ok(fridge[Math.floor((fridge.length - 1) / 2)] >= 120, 'a fridge works for a decade-plus');

/* one product = one lifetime, in every category it appears in (main's bar,
   v405 revision: dish soap was 1mo in essentials and 12mo in furniture).
   Name key: lowercased, sizes/quantities and packaging words stripped. */
const consumableNameKey = name => name.toLowerCase().split(',')[0]
  .replace(/\b(starter|pack|set|roll|bottle|box|sachet|\d+\s?(kg|g|l|ml|pcs|pack))\b/g, '')
  .replace(/\s+/g, ' ').trim();
const lifeByProduct = {};
const lifeByTwoWords = {};
for (const i of SHOP_MEGA_CATALOG.filter(x => x.subcat === 'consumables' || x.consumable === true)) {
  const k = consumableNameKey(i.name);
  if (lifeByProduct[k] != null) {
    assert.equal(i.durabilityMonths, lifeByProduct[k].months,
      `"${i.name}" (${i.id}, ${i.durabilityMonths}mo) and "${lifeByProduct[k].name}" (${lifeByProduct[k].id}, ${lifeByProduct[k].months}mo) are the same product with two lifetimes`);
  } else lifeByProduct[k] = { id: i.id, name: i.name, months: i.durabilityMonths };
  /* second, wider net: consumables sharing their first two words are the
     same product family ("dish soap ...", "laundry detergent ...") and must
     share one lifetime, so a differently-worded duplicate cannot slip past
     the exact-name key above */
  const two = i.name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 2).join(' ');
  if (lifeByTwoWords[two] != null) {
    assert.equal(i.durabilityMonths, lifeByTwoWords[two].months,
      `"${i.name}" (${i.id}, ${i.durabilityMonths}mo) and "${lifeByTwoWords[two].name}" (${lifeByTwoWords[two].id}, ${lifeByTwoWords[two].months}mo) share the product family "${two}" but have two lifetimes`);
  } else lifeByTwoWords[two] = { id: i.id, name: i.name, months: i.durabilityMonths };
}
console.log('w421 ok - durabilityMonths medians honest across', Object.keys(byCat).length, 'categories');
