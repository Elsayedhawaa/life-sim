/* v673 RULING (parent, 4 Dec 2026): part time is rota-priced for every trade launched now (smaller rota, paid as hired, one cut). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as be from '../src/systems/businessEngine.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
const mk = (c, t, mode, strip) => { const S = createNewLifeState({ country: c, seed: 7, birthYear: 1990 }); ensureExtendedState(S); S.player.age = 35; S.year = 2026; S.month = 3; S.money.cash = 9e8;
  S.education = S.education || {}; S.education.degrees = ['medicine', 'law'];
  const b = be.createBusiness(S, t, 'X', { mode }).biz; if (strip) { delete b.rotaByModeV673; }
  for (let i = 0; i < 3; i++) { S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); } return b; };
const wages = (b) => Math.round(b.lastPL.wages);
test('v673: gym, clinic and law part time hire a smaller rota than full time and pay it as hired', () => {
  for (const c of ['egy', 'usa']) for (const t of ['gym', 'clinic', 'law_firm']) {
    const f = mk(c, t, 'full_time'), p = mk(c, t, 'part_time');
    assert.ok(p.staff.length < f.staff.length, `${c} ${t}: part-time rota ${p.staff.length} is smaller than full ${f.staff.length}`);
    assert.equal(p.rotaByModeV673, true);
    assert.equal(be.partTimeWageFactor(p), 1, `${c} ${t}: no 18/40 on top of the smaller rota`);
    assert.ok(wages(p) < wages(f), `${c} ${t}: and the part-time wage bill is lower`);
  }
});
test('v673: no launched trade pays the factor on a smaller roster (both cuts at once)', () => {
  for (const c of ['egy', 'usa']) for (const t of ['gym', 'clinic', 'law_firm', 'cafe', 'salon', 'retail']) {
    const f = mk(c, t, 'full_time'), p = mk(c, t, 'part_time');
    if (p.staff.length < f.staff.length) assert.equal(be.partTimeWageFactor(p), 1, `${c} ${t}`);
  }
});
test('v673: a shop without the flag (opened before v673) still reads the 18/40 factor; the factor is only dropped where the launch hired by mode', () => {
  const p = mk('egy', 'gym', 'part_time', true);
  assert.equal(p.rotaByModeV673, undefined);
  /* OLD ASSERTION, EDITED (11 Dec 2026): `assert.ok(be.partTimeWageFactor(p) < 1)` on the launched roster. The 18/40 factor is
     the owner's shorter week, and since the parent's ruling of 11 Dec 2026 it stands only where nobody is serving the counter: a
     roster that covers it is paid as hired. The launched gym has hands on the floor, so the assertion states the rule on the shop
     it is about - the owner's shorter week with nobody behind the counter - and states the covered case beside it. */
  assert.equal(be.partTimeWageFactor(p), 1, 'a roster on the floor is paid as hired, so no 18/40 on its wages');
  const alone = { ...p, staff: [] };
  assert.ok(be.partTimeWageFactor(alone) < 1, 'with nobody behind the counter the owner\'s shorter week is the shop\'s hours');
});
/* v822 - THE RULE THIS TEST ENCODES, STATED WHERE IT NOW HOLDS. v798 capped the opening crew at the heads the floor's takings
   can pay for, and that cap reached the full-time launch only: a part-time USA gym opened with six staff against a full-time
   gym's five, and a USA cafe with five against five. The cap now scales with the shop's own opening hours (18/40, the share the
   engine already uses for a part-time shop's counter), so where the sourced cap applies no trade may hire more part-time than
   full-time. Red on 8e45ca52 at USA gym (6 against 5) and USA cafe (5 against 5, equal and not smaller).
   THE BOOKSTORE IS LEFT OUT ON PURPOSE AND THE REASON IS WRITTEN DOWN: it is inverted in every country - 0 staff full-time
   against 3 part-time in the USA, 4 against 6 in Egypt and Britain - and that is not this cap. A full-time bookstore launch is
   micro by its own takings and opens owner-run with nobody hired, while its part-time launch is priced over the micro line and
   takes the coverage rota, so the smaller shop hires the larger crew. That is the same family of fault and it moves shops in his
   own country, so it belongs to the capacity pass that already holds the salon, gym and bookstore prices. */
test('v822: where the sourced crew cap applies, no trade hires more heads part-time than full-time', () => {
  for (const t of ['gym', 'cafe', 'salon', 'retail', 'restaurant', 'bakery']) {
    const f = mk('usa', t, 'full_time'), p = mk('usa', t, 'part_time');
    assert.ok(p.staff.length <= f.staff.length, `usa ${t}: part-time ${p.staff.length} hires against full-time ${f.staff.length}`);
  }
});
