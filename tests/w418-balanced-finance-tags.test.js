// v404 fix: the banks and credit-cards subtabs render balanced HTML tags (reviewer caught leftover
// closing divs after the card conversion). Renders both subtabs with a real adult state and walks a
// tag stack: every open must close in order, and nothing may close without an open.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
const VOID = new Set(['br', 'img', 'input', 'hr', 'meta', 'link', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'use', 'source']);
function balance(html, label) {
  const stack = [];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let m;
  while ((m = re.exec(html))) {
    const [, closing, tag, attrs] = m;
    const t = tag.toLowerCase();
    if (VOID.has(t) || /\/\s*$/.test(attrs)) continue;
    if (!closing) {
      // containment: every exam-card must sit inside a card panel, never escape to the page root
      if (t === 'div' && /exam-card/.test(attrs)) {
        assert.ok(stack.some(f => f.t === 'div' && /class="[^"]*\bcard\b/.test(f.attrs)),
          `${label}: an exam-card opened outside any card panel near index ${m.index}`);
      }
      stack.push({ t, attrs });
    } else {
      assert.ok(stack.length, `${label}: closing </${t}> with empty stack near index ${m.index}`);
      const top = stack.pop();
      assert.equal(top.t, t, `${label}: </${t}> closes <${top.t}> near index ${m.index}`);
    }
  }
  assert.deepEqual(stack.map(f => f.t), [], `${label}: unclosed tags left: ${stack.map(f => f.t).join(', ')}`);
}
const S = createNewLifeState({ seed: 5150, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2020; S.money.cash = 50000; S.money.savings = 8000;
balance(renderFinanceTabHtml(S, { finSub: 'banks' }), 'banks subtab');
balance(renderFinanceTabHtml(S, { finSub: 'cards' }), 'cards subtab');
// also with an empty wallet and a minor, both gate branches
const S2 = createNewLifeState({ seed: 7, country: 'usa', birthYear: 2010, gender: 'f' });
ensureExtendedState(S2);
S2.player.age = 16; S2.year = 2026;
balance(renderFinanceTabHtml(S2, { finSub: 'banks' }), 'banks subtab (minor)');
balance(renderFinanceTabHtml(S2, { finSub: 'cards' }), 'cards subtab (minor)');
console.log('w418 ok');
