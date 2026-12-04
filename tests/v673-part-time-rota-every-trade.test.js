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
  assert.ok(be.partTimeWageFactor(p) < 1);
});
