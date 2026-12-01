// v414: the Hard life events toggle must appear once per Lifestyle tab, on the subtab the tab
// opens to, not repeated at the top of every subtab.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifestyleTabHtml } from '../src/ui/views.js';

const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.money.cash = 100000;

const subs = ['cars', 'appearance', 'shop', 'pets', 'travel', 'medical', 'legal'];
for (const sub of subs) {
  const html = renderLifestyleTabHtml(S, { lifeSub: sub });
  const n = html.split('Hard life events').length - 1;
  if (sub === subs[0]) {
    assert.equal(n, 1, `toggle should render once on the default subtab, got ${n}`);
    assert.ok(html.includes('data-action="toggle-hard-life"'), 'toggle button missing on the default subtab');
  } else {
    assert.equal(n, 0, `toggle repeated on the ${sub} subtab`);
  }
}
// default render (no lifeSub) also shows it once
const def = renderLifestyleTabHtml(S, {});
assert.equal(def.split('Hard life events').length - 1, 1, 'default render must show the toggle once');
// off state still renders the same single row with the Off label
S.prefs = S.prefs || {}; S.prefs.hardLifeEvents = false;
const off = renderLifestyleTabHtml(S, {});
assert.ok(off.includes('aria-pressed="false"'), 'off state not reflected');
assert.equal(off.split('Hard life events').length - 1, 1, 'off state must still render once');

console.log('w428 ok');
