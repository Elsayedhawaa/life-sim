import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

/* W134 — Diary pages: ruled-paper journal, year headers as tabs, filters
   and search preserved, verbatim text only; dark-mode ink fixes. */
const mk = () => {
  const s = createNewLifeState({ seed: 91, country: 'deu', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2024; s.player.age = 34;
  s.journal = [];
  return s;
};

// 1) diary structure: tab strip (All + each recorded year), page per group,
//    ribbon per page, month dates in the margin, verbatim text
{
  const s = mk();
  recordJournal(s, 'Started a new job as a junior analyst.', 'money');
  s.journal[0].year = 2022; s.journal[0].age = 32; s.journal[0].month = 3;
  recordJournal(s, 'Moved into a small flat near the river.', 'life');
  s.journal[0].year = 2024; s.journal[0].age = 34; s.journal[0].month = 7;
  const html = renderLifeTabHtml(s, {});
  assert.ok(html.includes('dj-tabs'), 'tab strip rendered');
  assert.ok(html.includes('data-action="set-journal-year" data-year="all"'), 'All-years tab');
  assert.ok(html.includes('data-action="set-journal-year" data-year="2022"'), '2022 tab');
  assert.ok(html.includes('data-action="set-journal-year" data-year="2024"'), '2024 tab');
  assert.equal((html.match(/<section class="dj-page">/g) || []).length, 2, 'one page per year-age group');
  assert.ok(html.includes('>2022 · Age 32<'), 'ribbon carries the year and age');
  assert.ok(html.includes('<span class="dj-date mono">Mar</span>'), 'month date in the margin');
  assert.ok(html.includes('Started a new job as a junior analyst.'), 'verbatim first line');
  assert.ok(html.includes('Moved into a small flat near the river.'), 'verbatim second line');
  assert.ok(!html.includes('journal-year-head'), 'old group header gone');
  assert.ok(!html.includes('data-filter="journalYear"'), 'old year select gone (tabs replace it)');
}

// 2) filters and search still drive the listing through the same state
{
  const s = mk();
  recordJournal(s, 'Bought a small flat near the river.', 'money');
  s.journal[0].year = 2023; s.journal[0].age = 33; s.journal[0].month = 5;
  recordJournal(s, 'Adopted a shy street cat.', 'life');
  s.journal[0].year = 2024; s.journal[0].age = 34; s.journal[0].month = 9;
  /* assertions are scoped to the diary card: the same journal lines can
     legitimately appear in other Timeline cards (e.g. "This month"). */
  const diaryOnly = (html) => html.slice(html.indexOf('dj-book'));
  const byYear = diaryOnly(renderLifeTabHtml(s, { journalYear: '2023' }));
  assert.ok(byYear.includes('Bought a small flat'), 'year tab state filters the page');
  assert.ok(!byYear.includes('Adopted a shy street cat'), 'other year hidden');
  assert.ok(byYear.includes('dj-tab active" data-action="set-journal-year" data-year="2023"'), 'active tab marked');
  const byQuery = diaryOnly(renderLifeTabHtml(s, { journalQuery: 'cat' }));
  assert.ok(byQuery.includes('Adopted a shy street cat'), 'search finds the entry');
  assert.ok(!byQuery.includes('Bought a small flat'), 'search hides non-matches');
  assert.ok(byQuery.includes('data-action="clear-journal-filters"'), 'clear button while filtered');
  const byType = diaryOnly(renderLifeTabHtml(s, { journalType: 'money' }));
  assert.ok(byType.includes('Bought a small flat'), 'type filter keeps money entries');
  assert.ok(!byType.includes('Adopted a shy street cat'), 'type filter hides life entries');
}

// 3) empty result keeps the existing message; no page renders
{
  const s = mk();
  recordJournal(s, 'A quiet month passed.', 'life');
  s.journal[0].year = 2024; s.journal[0].age = 34;
  const html = renderLifeTabHtml(s, { journalQuery: 'zzz-no-match' });
  assert.ok(html.includes('No moments match this filter yet'), 'empty-filter message kept');
  assert.ok(!html.includes('<section class="dj-page">'), 'no empty page');
}

// 4) dark-mode ink fixes are in the stylesheet
{
  const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.grg-plate, .pcr-tag { color: #141413; }'), 'plate/tag ink explicit');
  assert.ok(css.includes('#app[data-theme="dark"] .dj-page'), 'diary dark page');
  assert.ok(css.includes('#app[data-theme="dark"] .world-cast .cast-chip'), 'cast chips dark');
}
console.log('w134-diary: all 4 cases passed');
