import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPeopleTabHtml, renderWorkTabHtml, renderFinanceTabHtml } from '../src/ui/views.js';

/* W367 — the sub-tab row as a ruled two-column index.
   The same component draws the sections in People, Career and Finance. These
   checks pin the two things a restyle can break without noticing: the labels
   (they come from the record and are not rewritten here) and the rules that
   make a wrapped row read as an index instead of a list of headings. */

const mk = () => {
  const s = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40; s.pacing = 'monthly';
  return s;
};

const labels = (html) => [...html.matchAll(/class="subtab-pill[^"]*"[^>]*>\s*([^<]*?)\s*<\/button>/g)]
  .map(m => m[1].replace(/&amp;/g, '&'));

{
  const s = mk();
  const html = renderPeopleTabHtml(s);
  const l = labels(html);
  assert.ok(l.includes('Circle & Soul'), 'People keeps its first section label');
  assert.ok(l.some(x => x.startsWith('Children & Nurseries (')), 'the children section keeps its real count');
  assert.match(html, /subtab-pill active/, 'the current section is still marked');
}

{
  const s = mk();
  const l = labels(renderWorkTabHtml(s));
  assert.ok(l.some(x => /^Job Market \(\d+ Tracks\)$/.test(x)), 'the job market keeps its real track count');
  assert.ok(l.includes('Part-Time & Cash Gigs'), 'the gigs section keeps its label');
}

{
  const s = mk();
  const l = labels(renderFinanceTabHtml(s));
  assert.ok(l.some(x => /^Cashflow/.test(x)), 'the cashflow section keeps its label');
  assert.ok(l.some(x => /^Credit Cards & BNPL \(\d+\)$/.test(x)), 'the cards section keeps its real count');
}

{
  const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  const bar = css.match(/\.subtab-bar \{[\s\S]*?\n\}/)[0];
  assert.match(bar, /grid-template-columns: 1fr 1fr/, 'the strip is a two-column grid');
  const pill = css.match(/\n\.subtab-pill \{[\s\S]*?\n\}/)[0];
  assert.match(pill, /border-bottom: 1px solid var\(--line-strong\)/, 'every tab carries the row rule');
  const active = css.match(/\.subtab-pill\.active \{[\s\S]*?\n\}/)[0];
  assert.match(active, /border-bottom: 2px solid var\(--brand-terracotta/, 'the current tab is the accent rule');
  assert.ok(css.includes('.subtab-pill:last-child:nth-child(odd)'), 'an odd last tab spans the row');
}

console.log('w367 section row: ok');
