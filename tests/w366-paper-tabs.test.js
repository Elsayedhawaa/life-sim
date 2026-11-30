import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderHudHtml, renderLifestyleTabHtml } from '../src/ui/views.js';
import { buildTurnResult, renderTurnResultCardHtml, snapshotTurn } from '../src/ui/turnResult.js';

/* W366 — three dressing passes: the Gazette dateline band, the midpoint tick on
   the four stat bars, and the sub-tab row as a paper tab strip.
   Nothing here adds data: the tick marks the middle of the scale, the dateline
   prints the same recorded line, the strip shows the same tabs. */

const mk = () => {
  const s = createNewLifeState({ seed: 91, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40; s.pacing = 'monthly';
  return s;
};

{
  const s = mk();
  const before = snapshotTurn(s);
  s.month = 5;
  const r = buildTurnResult(s, before, 'fastforward', 1);
  const html = renderTurnResultCardHtml(s, { turnResult: r });
  assert.match(html, /class="gz-band"><div class="gz-kicker">/, 'the kicker is wrapped in the dateline band');
  assert.match(html, /1 month later/, 'the recorded span still prints');
  const iBand = html.indexOf('gz-band');
  const iName = html.indexOf('gz-name');
  assert.ok(iName > 0 && iBand > iName, 'the band sits under the masthead');
}

{
  const s = mk();
  const hud = renderHudHtml(s, null);
  const bars = hud.match(/class="vital-item/g) || [];
  assert.equal(bars.length, 4, 'four stat bars');
  for (const label of ['Health', 'Happiness', 'Smarts', 'Peace of Mind']) {
    assert.ok(hud.includes(label), `${label} still labelled`);
  }
  assert.ok(!/target|goal/i.test(hud), 'the midpoint tick is not described as a target');
}

{
  const s = mk();
  const html = renderLifestyleTabHtml(s);
  assert.match(html, /class="subtab-bar"/);
  const pills = html.match(/class="subtab-pill[^"]*" data-action="switch-subtab"/g) || [];
  assert.ok(pills.length >= 4, `sub-tabs still render (${pills.length})`);
  assert.match(html, /subtab-pill active/, 'the current sub-tab is still marked');
}

console.log('w366 paper tabs: ok');
