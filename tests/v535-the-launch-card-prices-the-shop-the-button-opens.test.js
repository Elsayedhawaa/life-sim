// v535: the launch card prices the shop Open will make, in every path. No district picked: the card prices the engine's default
// unit and the Open button carries it. District picked: the row for a district prints the same month as the card after picking it.
// Measured on the real button: cash paid equals the "to open" figure and the first settled month equals the headline.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { findVentureRow } = await import('../src/systems/businessEngine.js');
const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { worldEventEffects } = await import('../src/systems/worldEvents.js');
const { launchSmallBusiness } = await import('../src/systems/careerEducationEngine.js');
const mk = () => { const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000; return S; };
const num = t => Number(String(t).replace(/[^\d−-]/g, '').replace('−', '-'));
const text = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
/* test updated for the hero now saying what it costs to open (v672b), not a fault fixed: the month figure prints once in the table's bottom line, so it is read there and "to open" is read from the hero */
const heroOf = h => num((h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/First month ([+\u2212-][\d,]+)/) || [])[1]);
const press = (S, h) => {
  /* OLD SELECTOR, EDITED (11 Dec 2026): the press read the button with data-mode="full_time" data-runby="self" and required it to
     exist. The cafe's launch crew now follows its door, so its two ways settle the same month and the card offers part-time
     instead of the longer week (the identical-settlement rule). The subject of this test is that the card prices the shop the
     button opens, not which mode the button carries, so it presses whichever self-run button the card actually offers and
     reads the mode off that button. */
  const btn = (h.match(/<button class="bd-mini" data-action="launch-business"[^>]*data-runby="self"[^>]*>/) || [''])[0];
  const btnMode = (btn.match(/ data-mode="([^"]*)"/) || [])[1] || 'full_time';
  const at = n => (btn.match(new RegExp(' data-' + n + '="([^"]*)"')) || [])[1];
  assert.ok(at('unit'), 'the Open button carries the unit the card priced');
  const cash0 = S.money.cash;
  const r = launchSmallBusiness(S, 'cafe', '', { mode: btnMode, runBy: 'self', district: at('district') || null, unitId: at('unit'), unitLabel: at('unit-label'), unitRent: Number(at('unit-rent')), rentUpfrontLocal: Number(at('unit-rent')), unitCondition: Number(at('unit-cond')), stockMonthUnits: Number(at('stock-month')) });
  assert.ok(r && r.ok !== false, 'it opened');
  const biz = S.career.businesses.slice(-1)[0]; S.month += 1; biz.rngLock = 1;
  const pl = computeBusinessMonthFull(S, biz, { worldRevenueMult: worldEventEffects(S, S.country).businessRevenue });
  return { paid: Math.round(cash0 - S.money.cash), net: Math.round(pl.net), district: biz.premises.district || null };
};
for (const d of [null, 'Heliopolis', 'Nasr City']) {
  const S = mk(), bp = findVentureRow(S, 'cafe');
  const h = renderLaunchScreen(S, bp, d ? { bizLaunchDistrict_cafe: d } : {});
  const toOpen = num((h.match(/To open<\/span><strong>([^<]*)/) || [])[1]);
  const o = press(S, h);
  assert.equal(heroOf(h), o.net, `${d || 'no district'}: the headline is the month the opened shop settles`);
  assert.equal(toOpen, o.paid, `${d || 'no district'}: "to open" is what the press charged`);
  if (d) assert.equal(o.district, d);
  if (d) { /* the row for this district prints what Open there gives */
    const T = mk(); const hh = renderLaunchScreen(T, findVentureRow(T, 'cafe'), {});
    const row = (hh.match(new RegExp(`data-district="${d}">[\\s\\S]*?<strong class="[^"]*">([^<]*)`)) || [])[1];
    assert.equal(num(row), o.net, `${d}: the row is the month pressing Open there gives`);
  }
}
const T = mk(); const hh = text(renderLaunchScreen(T, findVentureRow(T, 'cafe'), { bizLaunchDistrict_cafe: 'Heliopolis' }));
assert.ok(!/opening share of/.test(hh), 'the takings caption no longer calls 77% "the opening share"');
console.log('v535 ok');
