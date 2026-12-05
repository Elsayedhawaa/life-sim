/* v676bc: the hero names the month it read, and the tense follows that month. A business closed in July 1997 must not print
   "is running at a profit" over a figure from 1997, and the figure stays on the card. */
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';

const S = openSave();
closeScene(S);

const hero = (biz) => {
  const html = renderBusinessWorkspace(S, biz, 'overview');
  const m = html.match(/<div class="bd-hero[^"]*">\s*<div><span>([^<]*)<\/span><strong>([^<]*)<\/strong><\/div>\s*<em>([^<]*)<\/em>/);
  return m ? { label: m[1], figure: m[2], note: m[3] } : null;
};

const list = S.career?.businesses || S.businesses || S.ventures || [];
const open = list.find(b => b.id === 'biz_1897');
const closed = list.find(b => b.id === 'biz_486');
if (!open || !closed) throw new Error('fixture lost the two businesses');

const o = hero(open);
if (!o) throw new Error('no hero on the open business');
if (!/^(This month|Last month|Last settled month), /.test(o.label)) throw new Error(`open business names the month it read: ${o.label}`);
if (!/^(profit|lost money) /.test(o.note)) throw new Error(`open business reads its tense: ${o.note}`);
if (!/this month|last month|in \w+ 19/.test(o.note)) throw new Error(`the tense follows the month: ${o.note}`);

const c = hero(closed);
if (!c) throw new Error('no hero on the closed business');
if (!/^Last settled month, /.test(c.label)) throw new Error(`a closed business names the month it read: ${c.label}`);
if (c.note !== 'closed; nothing has settled since') throw new Error(`a closed business says closed, not that it is running: ${c.note}`);
if (!/[0-9]/.test(c.figure)) throw new Error('a closed business keeps its figure');

/* no month settled at all is its own state, not a blank */
const fresh = { ...open, id: 'biz_fresh_test', profitLoss: [], lastPL: null, monthlyPL: [] };
const f = hero(fresh);
if (!f || f.label !== 'No month settled yet') throw new Error(`a business with no settled month says so: ${JSON.stringify(f)}`);
console.log('v676bc hero tense ok');
