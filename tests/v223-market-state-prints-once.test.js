// v223: the World & Your Money panel prints the property-market state once. The header pill repeated
// the state the row below already prints with its sentence and figures; the pill is cut.
// Fixture only - a fresh life, no external save file.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
const S = createNewLifeState({ seed: 223, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 27;
const html = renderFinanceTabHtml(S, { finSub: 'cashflow' });
const panel = html.slice(html.indexOf('data-world-market-panel'));
const n = (panel.slice(0, panel.indexOf('World events you have lived through')).match(/Property market:/g) || []).length;
assert.equal(n, 1, 'the state prints once in the panel, got ' + n);
console.log('v223 market state prints once - OK');
