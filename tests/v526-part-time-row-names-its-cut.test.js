import assert from 'node:assert/strict';
/* v526 - THE PART-TIME ROW SAYS WHAT THE PART-TIME CUT IS. A row that goes from +55,591 to -9,066 has to explain itself on the card:
   "the shop sells 60% of what it would full-time" (the share read from BUSINESS_PART_TIME_REV_MULT, not typed). It is one
   label, so the row reads the same whether he has the free hours or not; the lack of hours adds only its reason. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js');
const mk = (job) => {
  const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
  if (job) { S.career.employed = true; S.career.job = job; }
  const card = bs.renderLaunchScreen(S, be.findVentureRow(S, 'cafe'), { bizLaunchDistrict_cafe: 'Heliopolis' });
  return [...card.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
};
const pct = Math.round(be.BUSINESS_PART_TIME_REV_MULT * 100);
const bm = await import('../src/systems/businessMonthly.js');
/* v222: the row states three things from the engine's constants and no more: the owner's hours, the takings share, the wage share. Nothing about a lighter roster or fewer staff: the roster is the same. */
/* v806 moved this pin, it did not fix a fault: the part-time row now states the hours it takes against the 40 a full-time shop
   takes and says the other 22 come back to him, because the hours are the reason the part-time way exists at all. The sentence
   that changed is the label's middle, and the cut's own words are still pinned below. */
const phrase = `Myself, part-time · ${be.BUSINESS_PART_TIME_HOURS} h of your ${be.BUSINESS_FULL_TIME_HOURS}, ${be.BUSINESS_FULL_TIME_HOURS - be.BUSINESS_PART_TIME_HOURS} left · ${bm.launchRowWords('part_time').partTime}`;
/* test updated for v669/v672, not a fault fixed: the wage-share clause is false after the one-cut ruling, so the row now prints launchRowWords' own words, and this pins that they still carry the engine's takings share */
/* test updated for the v673 wording ruling (parent, 4 Dec 2026), not a fault fixed: the old words said "takings 60% of full-time", which is false for a counter-bound shop. The part-time demand is cut to 0.6, but a gym's sold items fall to 0.816 because the staff on the counter set the month (min of market and service). So the words no longer print a percentage; they say what is true, fewer owner hours, a smaller rota, takings following what the counter can serve. Pinned instead: no takings percentage, and the three claims are present. */
const words = bm.launchRowWords('part_time').partTime;
assert.ok(!/\d+%/.test(words), 'no takings percentage the counter can contradict');
/* OLD ASSERTION, EDITED (11 Dec 2026): `assert.ok(/owner hours/.test(words) && /smaller rota/.test(words) && /counter can
   serve/.test(words), 'the words name the owner hours, the smaller rota and the counter')`. The label no longer names the roster
   or the trade: on a covered counter part-time costs no trade at all (parent ruling, 11 Dec 2026), so "takings follow what the
   counter can serve" was false there and true only where nobody serves. That sentence moved into the row itself, where the
   shop is known (partTimeOwnerHoursLine, pinned in tests/part-time-owner-hours-line.test.js), and the label carries the one
   thing true of every part-time shop: fewer owner hours. */
assert.ok(/owner hours/.test(words), 'the words name the owner hours');
assert.ok(!/smaller rota|counter can serve/.test(words), 'the label makes no claim about the roster or the trade, because the row says which shop this is');
assert.ok(!/wages \d+%/.test(bm.launchRowWords('part_time').partTime), 'no wage-bill ratio');
const free = mk();
assert.ok(free[1].startsWith(phrase), free[1]);
assert.ok(!/fewer staff|lighter roster/.test(free[1]), 'the row says nothing false about the roster');
assert.ok(!/takings \d+% of full-time/.test(free[0]) && !/takings \d+% of full-time/.test(free[2]), 'only the part-time row carries the cut');
const busy = mk({ title: 'Fixture', employer: 'Fixture Co', monthlyGross: 20000, hoursPerWeek: 60, workMode: 'overtime' });
assert.match(busy[1], /not enough for it/, 'the fixture has no free hours: ' + busy[1]);
assert.ok(busy[1].startsWith(phrase), 'the same words with no free hours: ' + busy[1]);
console.log('v526 ok');
