import assert from 'node:assert/strict';
/* v223 - THE LAUNCH CARD IS THE SETTLE, IN EVERY COUNTRY AND EVERY SHOP. THIS FILE IS THE SECOND HALF OF
   tests/v223-launch-card-is-the-settle-everywhere.test.js, split at the country seam on 6 Dec 2026 because the one file ran past
   two minutes and the publisher could not run it before a push. This half covers sau, gbr, deu, aus, fra, ita, bra, che and tur;
   the first half (tests/v223-launch-card-is-the-settle-everywhere-part1.test.js) covers egy, uae, usa, can, nld, jpn, sgp, ind
   and swe. The two halves together are the whole original: same loop, same assertions, same uncovered counts. The whole original
   asserted 216 staged companies (12 a country), 360 gated ventures and 576 shops pressed; PART1 below is the first half's share of
   those three, written out so this half asserts the remainder and the two files still have to add up to the original totals.
   The original header, kept: In the 17 countries with no district table (and on the no-district path in Egypt) the card threw its
   quote away and priced a different shop: gbr cafe printed "A month -9,972" and "108,896 to open" while the press charged 124,775
   and the first month settled -11,464 (stock 1,913 on the card against 6,768 bought, hiring 10,304 and rent 720 left off the bill).
   Measured the way v535 measures Egypt: render the card, press the full-time self-run Open button with the data it carries, settle
   one month, compare headline with the settled month and "to open" with the cash paid. Every country, every venture the engine
   lets a fresh life press. NOT COVERED, and counted: the staged companies (enterprise_*, tech_founder: the card prints no month
   for them) and the ventures the engine refuses a fresh life (degree or licence gates); the count of each is asserted so a change
   in what is uncovered is seen. */
const COUNTRIES = ['sau', 'gbr', 'deu', 'aus', 'fra', 'ita', 'bra', 'che', 'tur'];
const PART1 = { companies: 108, gated: 189, pressed: 288 };
const WHOLE = { companies: 216, gated: 378, pressed: 576 }; /* 378, not 360: the repair counter is a catalogue-only row refused a fresh-life launch in each of the eighteen countries, so eighteen more gated ventures across the whole original and none more pressed. */
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { worldEventEffects } = await import('../src/systems/worldEvents.js');
const { launchSmallBusiness } = await import('../src/systems/careerEducationEngine.js');
const mk = (c) => { const S = createNewLifeState({ seed: 7, country: c, birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e12; /* v789 - enough cash that capital can never decide which trades count as gated. At 90,000,000 three Japanese trades were refused for startup capital alone, so the "gated" set the comment describes as degree-or-licence was partly a set of trades that were merely expensive, and when v768 corrected Japan cold_logistics to 86,999,219 JPY the count moved without a gate changing. */ return S; };
const num = t => Number(String(t).replace(/[^\d−-]/g, '').replace('−', '-'));
const only = process.env.ONLY_COUNTRY;
let pressed = 0, companies = 0, gated = 0;
for (const c of (only ? [only] : COUNTRIES)) {
  for (const r of be.listAllBusinessVentures(mk(c))) {
    const S = mk(c);
    const h = renderLaunchScreen(S, be.findVentureRow(S, r.id), {});
    /* test updated for the hero now saying what it costs to open (v672b), not a fault fixed: the month figure prints once in the table's bottom line, so it is read there and "to open" is read from the hero */
    const hm0 = (h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/First month ([+\u2212-][\d,]+)/) || [])[1];
    const hm = hm0 === undefined ? '\u2014' : hm0; /* a card that prices no month (a degree-locked trade) prints none */
    if (/Sells nothing until it is fitted out/.test(h)) { companies++; continue; }
    const btn = (h.match(/<button class="bd-mini" data-action="launch-business"[^>]*data-mode="full_time" data-runby="self"[^>]*>/) || [''])[0];
    const at = n => (btn.match(new RegExp(' data-' + n + '="([^"]*)"')) || [])[1];
    const toOpen = num((h.match(/To open<\/span><strong>([^<]*)/) || [])[1]);
    const cash0 = S.money.cash;
    const res = launchSmallBusiness(S, r.id, '', { mode: 'full_time', runBy: 'self', district: at('district') || null,
      ...(at('unit') ? { unitId: at('unit'), unitLabel: at('unit-label'), unitRent: Number(at('unit-rent')), rentUpfrontLocal: Number(at('unit-rent')), unitCondition: Number(at('unit-cond')), stockMonthUnits: Number(at('stock-month')) } : {}) });
    if (!res || res.ok === false) { gated++; continue; }
    const paid = Math.round(cash0 - S.money.cash);
    const biz = S.career.businesses.slice(-1)[0]; S.month += 1; biz.rngLock = 1;
    const net = Math.round(computeBusinessMonthFull(S, biz, { worldRevenueMult: worldEventEffects(S, S.country).businessRevenue }).net);
    assert.equal(num(hm), net, `${c} ${r.id}: the headline is the month the opened shop settles`);
    assert.equal(toOpen, paid, `${c} ${r.id}: "to open" is the cash the press charged`);
    pressed++;
  }
}
assert.ok(pressed > 0, 'the sweep pressed shops');
assert.equal(companies, WHOLE.companies - PART1.companies, 'uncovered: staged companies, the whole original\'s 204 less the first half');
assert.equal(gated, WHOLE.gated - PART1.gated, 'uncovered: ventures the engine refuses a fresh life, the whole original\'s 360 less the first half');
assert.equal(pressed, WHOLE.pressed - PART1.pressed, 'covered: shops pressed, the whole original\'s 576 less the first half');
if (!only) console.log(`launch card = settle, second half: ${pressed} shops pressed, ${companies} staged companies and ${gated} gated ventures not covered`);
else console.log(`launch card = settle, second half (${only}): ${pressed} pressed, ${companies} companies, ${gated} gated`);
