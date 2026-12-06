/* era-c1 0060: THE CORRECTION HAS TO REACH THE SAVE, NOT JUST THE SCREEN.
   On head 35f1ea2e the Egyptian pass ran, computed the right figure, and then had its work thrown away: the only writeSave
   on the load path happens before the migrations run, so the card showed a corrected value while the stored nativeValue,
   the flag and the journal line all stayed as they were. His net worth fell by 6,966,889 on load with no entry anywhere.
   This file asserts the guarantee that failure broke: after a load the stored value has moved and equals the card, the
   flag is set, exactly one entry names the home and both figures, and loading the same save again changes neither.
   The home is his own, field for field: Custom-Built Villa (Katameya / Eastern Cairo), 390 m2, super_lux, valueYear 1996,
   nativeValue 11,641,669, card 13,056,469 on a May 1998 save. */
import assert from 'node:assert/strict';
import { NEIGHBORHOODS_BY_COUNTRY, FINISHING_TIERS, EGY_BASE_CORRECTION } from '../src/data/megaRealEstate.js';
import { migrateEgyptBaseCorrection, migrateEgyptMarketSeries } from '../src/core/gameLoop.js';
import { propertyValueLocal } from '../src/systems/propertyValue.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const home = () => ({
  id: 'prop_1751', country: 'egy', city: 'Katameya / Eastern Cairo', shape: 'villa', finishing: 'super_lux',
  name: 'Custom-Built Villa (Katameya / Eastern Cairo)', catalogId: 'land_hs_egy_katameya-eastern-cairo',
  areaM2: 390, indoorM2: 390, plotM2: 400, nativeValue: 11641669, valueInPlayerMoney: 13056469, valueYear: 1996,
  valueBaseLocal: 8871112, baseValueLocal: 8871112, conditionPct: 84.9, rentedOut: true,
});
const save = () => ({ country: 'egy', year: 1998, month: 5, housing: { properties: [home()], lands: [] }, journal: [], migrations: { v245PpmRebase: true } });
const load = (S) => { migrateEgyptBaseCorrection(S); migrateEgyptMarketSeries(S); return S; };

/* 1. the district his home names now has a basis, and it is the tag's own midpoint after the published constant */
const district = NEIGHBORHOODS_BY_COUNTRY.egy.find((r) => r.id === 'nbh_egy_katameya');
assert.ok(district, 'Katameya / Eastern Cairo has a district row');
assert.ok(String('Custom-Built Villa (Katameya / Eastern Cairo)').includes(district.name), 'his home name finds it');
assert.equal(district.ppm2026, 139445, 'and it is the tag midpoint carried forward, not a fresh guess');

/* 2. one load moves the stored value and the card together */
const S = load(save());
const p = S.housing.properties[0];
assert.notEqual(p.nativeValue, 11641669, 'the stored value actually moved');
assert.equal(p.valueInPlayerMoney, propertyValueLocal(S, p), 'the card is the value the home is worth');
assert.equal(p.valueInPlayerMoney, p.nativeValue, 'and the card is the stored figure, not that figure grown a second time from valueYear');
const finish = FINISHING_TIERS.find((t) => t.id === 'super_lux');
const shell = Math.round(390 * district.ppm2026 * 0.05763 / 5) * 5;
assert.ok(Math.abs(p.nativeValue - shell * finish.costMult) < 2000, 'the home is 390 m2 of the district at the catalogue finishing multiplier (got ' + p.nativeValue + ')');
assert.ok(p.nativeValue > 3600000 && p.nativeValue < 3800000, 'and it lands near 3.7 million, not 6.5 (got ' + p.nativeValue + ')');

/* 3. the flag is set, so a second load cannot correct it again */
assert.equal(S.migrations.egyBaseCorrection, true, 'the correction records that it ran');

/* 4. exactly one entry, naming the home as his save names it and carrying both card figures */
const lines = S.journal.filter((j) => /Market correction/.test(j.text || ''));
assert.equal(lines.length, 1, 'one entry for one correction: ' + lines.map((j) => j.text).join(' | '));
const line = String(lines[0].text);
assert.ok(line.includes('Custom-Built Villa (Katameya / Eastern Cairo)'), 'the entry names the home as the save does: ' + line);
assert.ok(line.includes(fmt(13056469)), 'it carries the figure his card showed, 13,056,469: ' + line);
assert.ok(line.includes(fmt(p.valueInPlayerMoney)), 'and the figure it shows now: ' + line);
assert.ok(!line.includes(fmt(11641669)), 'and never the internal nativeValue his card never showed: ' + line);
assert.ok(!/balance|nothing is forgiven/i.test(line), 'no balance clause: his debt is zero');

/* 5. THE TEST THAT WOULD HAVE CAUGHT IT: a second load of the same save changes neither the value nor the journal */
const stored = JSON.parse(JSON.stringify(S));
const card = stored.housing.properties[0].valueInPlayerMoney;
const before = stored.journal.length;
load(stored);
assert.equal(stored.housing.properties[0].valueInPlayerMoney, card, 'a second load leaves the card alone');
assert.equal(stored.housing.properties[0].nativeValue, p.nativeValue, 'and the stored value alone');
assert.equal(stored.journal.length, before, 'and adds no entry');

/* 6. and the same holds for the plain written-then-read save, which is the shape that failed in the browser */
const reloaded = JSON.parse(JSON.stringify(load(save())));
assert.equal(reloaded.housing.properties[0].valueInPlayerMoney, p.valueInPlayerMoney, 'a written and re-read save holds the corrected card');
assert.equal(EGY_BASE_CORRECTION, 0.5016, 'the published catalogue constant is untouched by this pass');

console.log('era-c1 0060 pass: card ' + fmt(p.valueInPlayerMoney) + ', rent ' + Math.round(p.valueInPlayerMoney * 0.035 / 12) + ' a month, one entry, second load inert');
