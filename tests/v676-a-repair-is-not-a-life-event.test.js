// v676 (parent ruling, 5 Dec 2026): a repair or a migration is never a life event. It does not enter the month feed, and a
// save written before that rule still holds its sentences, so the feed refuses them too. A repair that has something to say
// keeps its words once, in the repair log, with no reaction buttons and no page in the diary.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, recordJournal, noteRepair, isRepairEntry, sweepRepairEntries } = await import('../src/core/schema.js');
const { renderLifeTabHtml } = await import('../src/ui/views.js');

const s = createNewLifeState({ seed: 4, country: 'egy', birthYear: 1970 });
ensureExtendedState(s); s.year = 1998; s.month = 5; s.player.age = 28;
const GOAL = 'A goal was counted as finished without the step it needs: Establish Legal Residency (still open: hold a second passport or permanent residency). It now counts only when that step holds.';
const DEPOSIT = 'Your net worth is 20,666,100 EGP. That is 238,109 EGP lower than it would read if the deposits still counted as yours, and nothing was lost: your cash has not moved. The deposits your tenants paid (1,000 EGP on Flat 2) were being counted as yours. They are theirs to get back when they leave, so they now count as money you owe.';

/* a repair that tags itself never reaches the journal */
recordJournal(s, GOAL, 'life', { repair: true, repairKey: 'goal' });
assert.ok(!s.journal.some(j => j.text.includes('counted as finished')), 'a tagged repair is not a journal entry');
assert.ok(s.repairLog.some(r => r.key === 'goal' && r.text.includes('counted as finished')), 'it is kept once in the repair log');
noteRepair(s, GOAL, 'goal');
assert.equal(s.repairLog.filter(r => r.key === 'goal').length, 1, 'the same repair is not recorded twice');

/* a save written before the rule still holds both sentences: the feed refuses them and keeps the real pages */
recordJournal(s, 'You started at the family shop.', 'career');
recordJournal(s, DEPOSIT, 'money');
s.journal.unshift({ id: 'j_legacy1', turn: 1, year: 1998, month: 5, age: 28, category: 'life', text: GOAL });
assert.ok(isRepairEntry(s.journal.find(j => j.text === GOAL)), 'a legacy repair entry is recognised');
const swept = sweepRepairEntries(s);
assert.equal(swept, 2, 'the load lifts both repair sentences out of the journal');
assert.ok(!s.journal.some(j => j.text === GOAL), 'and the journal holds pages only');
assert.ok(s.repairLog.some(r => r.text === GOAL), 'the words are kept in the repair log');
const html = renderLifeTabHtml(s);
assert.ok(!html.includes('counted as finished without the step'), 'the month feed prints no goal repair');
assert.ok(!html.includes('count as money you owe'), 'the month feed prints no deposit repair');
assert.ok(html.includes('You started at the family shop.'), 'and the real month still prints');
assert.ok(html.includes('Cherish'), 'the real entry keeps its reaction buttons');
assert.ok(html.includes('1 moments recorded') || html.includes('2 moments recorded'), 'the count is the pages it prints');

/* no repair anywhere in the tree still writes a journal line */
for (const [file, needle] of [['src/systems/goalFacts.js', 'counted as finished without the step it needs'], ['src/systems/propertyLandlord.js', 'count as money you owe']]) {
  const src = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const at = src.indexOf(needle);
  assert.ok(at > -1, file + ' still holds its sentence');
  const line = src.slice(src.lastIndexOf('\n', at) + 1, src.indexOf('\n', at));
  assert.ok(!line.includes('recordJournal('), file + ' does not journal its repair: ' + line.slice(0, 120));
  assert.ok(line.includes('noteRepair('), file + ' keeps the words in the repair log: ' + line.slice(0, 120));
}
/* v676b - THE LOAD ITSELF IS THE BOUNDARY: whatever sentence the next migration invents, a load writes it into the repair log,
   never into the month feed, and the journal holds pages only afterwards. */
const pagesBefore = s.journal.length;
ensureExtendedState(s);
assert.equal(s.journal.length, pagesBefore, 'a load adds no month page');
assert.ok(!s.journal.some(j => isRepairEntry(j)), 'the journal holds no repair after a load');

/* the maintenance lines and the revaluation notice a save already holds are lifted by the same sweep */
s.journal.unshift({ id: 'j_legacy2', turn: 1, year: 1998, month: 5, age: 28, category: 'money', text: 'Fixed burst pipe / plumbing leak at New Town Georgian Terrace properly (cost 19,236 EGP).' });
s.journal.unshift({ id: 'j_legacy3', turn: 1, year: 1998, month: 5, age: 28, category: 'money', text: "Property values now follow United Kingdom's and Egypt's house-price history. That takes your net worth up from 18,233,796 EGP to 24,555,204 EGP." });
assert.equal(sweepRepairEntries(s), 2, 'the maintenance line and the revaluation notice are lifted');
assert.ok(s.repairLog.some(r => /Fixed burst pipe/.test(r.text)), 'the maintenance line is kept once in the repair log');
assert.ok(s.repairLog.some(r => /Property values now follow/.test(r.text)), 'the notice is kept once in the repair log');
const html2 = renderLifeTabHtml(s);
assert.ok(!html2.includes('Property values now follow'), 'the month feed prints no revaluation notice');
assert.ok(!html2.includes('Fixed burst pipe'), 'the month feed prints no maintenance line');

console.log('v676 a repair is not a life event: ok');
