/* v588 — A NOTE THAT GENERALISES MUST BE TRUE OF EVERY ROW IT SITS UNDER.
   The premises desk printed "Every street pays the same this month: something other than the address is capping this
   shop" whenever any one street tied the top street. His own shop showed Mohandessin 65,841, Nasr City 65,841,
   Heliopolis 54,114, Maadi 48,745: two of four tied and the sentence was false against the rows directly above it.
   The note now needs every row to pay the same, and it names the cap the month can show - the rota, the shelf, or the
   premises level - or prints nothing at all. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { rentBusinessPremises } from '../src/systems/businessPremises.js';
import { shelfOrder, catalogItemIds } from '../src/systems/businessCatalog.js';
import { hireBusinessEmployee } from '../src/systems/businessStaff.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';
import { districtMonthQuote } from '../src/systems/districtQuote.js';

function shop(seed, hires) {
  const S = createNewLifeState({ country: 'egy', seed });
  ensureExtendedState(S);
  S.year = 1997; S.month = 4; S.player.age = 26; S.money.cash = 5e7; S.city = 'Cairo';
  createBusiness(S, 'cafe', 'Hawaa Specialty', {});
  const biz = S.career.businesses.find(b => b.typeId === 'cafe');
  assert.ok(rentBusinessPremises(S, biz, 'comm_shop').ok, 'rented a shop');
  for (let i = 0; i < hires; i++) hireBusinessEmployee(S, biz, 'barista');
  for (const id of catalogItemIds(biz.typeId)) shelfOrder(S, biz, id, 45);
  S.month = 5; biz.rngLock = 1;
  computeBusinessMonthFull(S, biz);
  return { S, biz };
}

/* v640 - THE NOTE IS CHECKED AGAINST THE TAKINGS IT IS ABOUT, NOT AGAINST THE ROWS. The rows used to print "would take X"
   and the test scraped those; the desk now prints each district's net for the month, and equal nets do not imply equal
   takings (each street carries its own rent), so scraping the rows could never prove the sentence true. The districts the
   screen shows are read off the markup, and each one's takings come from the model's own quote for that district. */
const shownDistricts = (html) => {
  const block = html.slice(html.indexOf('What each district would take'));
  return [...block.matchAll(/<div class="bd-person"><span><strong>([^<]+)<\/strong>/g)]
    .map(m => m[1].replace(/ · best net$/, '').trim())
    .filter(name => name !== 'Where it is now');
};
const takingsFor = (S, biz, names) => {
  const unitId = String(biz.premises?.unitId || '');   /* the unit the shop occupies, the id the desk quotes each street at */
  return names
    .map(district => districtMonthQuote(S, biz, { unitId, district }))
    .filter(Boolean)
    .map(q => Math.round(q.revenue));
};

let sawDiffering = false;
for (const [seed, hires] of [[588, 2], [589, 6], [590, 12]]) {
  const { S, biz } = shop(seed, hires);
  const html = renderBusinessWorkspace(S, biz, 'places');
  const names = shownDistricts(html);
  assert.ok(names.length > 1, `the desk prints more than one street (${names.length})`);
  const rows = takingsFor(S, biz, names);
  assert.ok(rows.length > 1 && rows.every(n => Number.isFinite(n)), `the model prices every shown street (${rows.length} of ${names.length})`);
  assert.ok(!/something other than the address/.test(html), 'no note claims a cap it cannot name');
  const generalises = /Every street pays the same/.test(html);
  if (generalises) {
    assert.equal(new Set(rows).size, 1, `the same-everywhere note prints only when every street pays the same: ${rows.join(', ')}`);
    assert.match(html, /team is the limit|on the shelf|ceiling/, 'and it names the cap that binds');
  }
  if (new Set(rows).size > 1) sawDiffering = true;
}
assert.ok(sawDiffering, 'at least one fixture has streets that differ, which is the case the old note got wrong');

console.log('v588: the same-street note only prints when every row pays the same, and it names the cap.');
