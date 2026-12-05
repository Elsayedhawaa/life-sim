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
  /* test updated for the section's current label, not a fault fixed: the People row's first section is now 'Family & friends' */
  assert.ok(l.includes('Family & friends'), 'People keeps its first section label');
  assert.ok(l.some(x => x.startsWith('Children & Nurseries (')), 'the children section keeps its real count');
  assert.match(html, /subtab-pill active/, 'the current section is still marked');
}

{
  const s = mk();
  const l = labels(renderWorkTabHtml(s));
  /* test updated for the c31 label pass, not a fault fixed: the counts came off every tab on purpose
     ("a tab is a place, not a catalogue number"), and the sections read Jobs, Businesses, Part-time work */
  assert.ok(l.includes('Jobs'), 'the job market keeps its label');
  assert.ok(l.includes('Part-time work'), 'the gigs section keeps its label');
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
  /* test updated for the c41 row, not a fault fixed: the two-column grid wrapped a three-tab bar and
     left the last tab alone above the card, so the strip is one wrapping row of pills now */
  assert.match(bar, /display: flex/, 'the strip is a flex row');
  assert.match(bar, /flex-wrap: wrap/, 'it wraps instead of scrolling a word off the edge');
  const pill = css.match(/\n\.subtab-pill \{[\s\S]*?\n\}/)[0];
  assert.match(pill, /border-bottom: 1px solid var\(--line-strong\)/, 'every tab carries the row rule');
  const active = css.match(/\.subtab-pill\.active \{[\s\S]*?\n\}/)[0];
  assert.match(active, /border-bottom: 2px solid var\(--brand-terracotta/, 'the current tab is the accent rule');
  /* the odd-last span rule went with the grid: a wrapped row needs no spanning pill */
  assert.match(pill, /white-space: nowrap/, 'a label never wraps into a second line');
}

console.log('w367 section row: ok');
