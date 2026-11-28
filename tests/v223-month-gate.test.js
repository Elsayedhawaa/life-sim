/* v2.23 R1-1: month-of-year gates for seasonal scenes (eventEngine
   gates.months / gates.monthsSouth) + habit journal line rotation now
   covers every habit that journals a line. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { eventGatePasses } from '../src/systems/eventEngine.js';
import { EVENTS_LIVED_LIFE } from '../src/data/eventsLivedLife.js';
import { doDailyActivity } from '../src/systems/completeLifeSystems.js';

function mkState(country, month) {
  const S = createNewLifeState({ country, seed: 1, familyTier: 'middle', birthYear: 2000 });
  ensureExtendedState(S);
  S.year = 2025; S.month = month; S.player.age = 25;
  return S;
}
const ev = (gates) => ({ id: 't', gates });

test('months gate: blocked out of season, allowed in season', () => {
  const g = { months: [11, 12, 1, 2, 3] };
  assert.equal(eventGatePasses(ev(g), mkState('gbr', 7)), false, 'winter scene fires in July');
  assert.equal(eventGatePasses(ev(g), mkState('gbr', 1)), true, 'winter scene blocked in January');
});

test('monthsSouth: southern countries use the southern list', () => {
  const g = { months: [5, 6, 7, 8, 9], monthsSouth: [11, 12, 1, 2, 3] };
  assert.equal(eventGatePasses(ev(g), mkState('egy', 7)), true, 'Egypt July heatwave blocked');
  assert.equal(eventGatePasses(ev(g), mkState('egy', 1)), false, 'Egypt January heatwave allowed');
  assert.equal(eventGatePasses(ev(g), mkState('aus', 1)), true, 'Sydney January heatwave blocked');
  assert.equal(eventGatePasses(ev(g), mkState('aus', 7)), false, 'Sydney July heatwave allowed');
  assert.equal(eventGatePasses(ev(g), mkState('bra', 12)), true, 'Brazil (southern) December heatwave blocked');
});

test('real scene: Canada wet-boots entry fires only Oct-Apr', () => {
  const scene = EVENTS_LIVED_LIFE.find(e => e.id === 'ev_can_winter_entry');
  assert.ok(scene, 'scene exists');
  assert.equal(eventGatePasses(scene, mkState('can', 7)), false, 'fires in July');
  assert.equal(eventGatePasses(scene, mkState('can', 2)), true, 'blocked in February');
});

test('habit journal lines rotate for every habit with a line', () => {
  for (const id of ['smoke', 'party', 'course', 'dentist']) {
    const S = mkState('egy', 1);
    S.money.cash = 1e9;
    const lines = new Set();
    for (let m = 0; m < 4; m++) {
      S.month = (S.month % 12) + 1; S.year++; /* year too: some habits are once-a-year */
      const r = doDailyActivity(S, id);
      assert.ok(r.ok, id + ' month ' + m + ': ' + r.msg);
      const j = (S.journal || []).filter(e => e.category === 'lifestyle');
      if (j.length) lines.add(j[0].text);
    }
    assert.ok(lines.size >= 3, id + ' repeated the same journal line: ' + [...lines].join(' | '));
  }
});
