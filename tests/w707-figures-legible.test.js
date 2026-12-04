/* v708 - FIGURES READ OFF A PHONE. Every money, hour and count figure used to be set in
   JetBrains Mono, whose zero carries a dot; on a 390 px screen 1,016 GBP read as 1,616 to
   two readers. Figures now take one shared .figs face: the body face, whose zero is a plain
   oval, with tabular digits. This test holds the one-owner rule: no screen in views.js sets
   a figure in the mono face, and every card figure cell uses the shared class. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorkTabHtml } from '../src/ui/views.js';

const views = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');

assert.ok(/\.figs \{[^}]*tabular-nums/.test(css), 'the shared figure class must set tabular digits');
assert.ok(/\.figs \{[^}]*DM Sans/.test(css), 'the shared figure class must use the body face');
assert.ok(!/class="mono"/.test(views), 'a figure cell is back in the dotted-zero mono face');
/* Recut: the rule is the class, not the exact string. Cells carrying a colour modifier
   (`class="mono text-good"`) slipped past the test above, and three of them printed money. */
assert.ok(!/class="mono[ "']/.test(views), 'a figure cell is back in the dotted-zero mono face, with or without a colour modifier');

const helpers = views.split('\n').filter(l => /const (stat|fig)\s*=/.test(l) && /\$\{/.test(l));
assert.equal(helpers.length, 3, 'expected the job, exam and gig figure helpers');
for (const h of helpers) {
  assert.ok(h.includes('class="figs"'), 'a card figure cell does not use the shared figure class');
}

const S = createNewLifeState({ seed: 5, country: 'gbr', birthYear: 1975 });
ensureExtendedState(S);
S.player.age = 40; S.year = 1997; S.month = 6;
S.education.stage = 'graduate'; S.education.degrees = ['business'];
S.career.employed = false; S.career.job = null;
const html = renderWorkTabHtml(S, {});
assert.ok(html.includes('GROSS / MO'));
assert.ok(html.includes('class="figs"'), 'the board figures must use the shared figure class');
assert.ok(!/class="mono"/.test(html), 'the board still sets a figure in the mono face');
assert.ok(!/>1,616/.test(html), 'the misreadable figure must not be produced');
/* The paper screens carry the same figures: a contract paper quoting shabka grams and mahr
   amounts is where a misread digit costs most. No figure cell there may use the mono face. */
/* Widened: the class, not one spelling of it. A cell that carries a colour modifier
   (`class="mono text-good"`) is the same dotted-zero figure and used to pass this check. */
const MONO_CELL = /class="mono[ "']/;
const PAPER = ['src/ui/documents.js', 'src/ui/carDocuments.js', 'src/ui/companyConstructionView.js',
  'src/ui/propertyLandlord.js', 'src/ui/careerMarket.js', 'src/systems/businessPremises.js',
  'src/ui/worldEvents.js', 'src/ui/visualEngine3d.js', 'src/systems/businessLegacy.js',
  'src/ui/turnResult.js'];
for (const f of PAPER) {
  const text = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const bad = text.split('\n').filter(l => MONO_CELL.test(l) && /\$\{/.test(l.slice(l.search(MONO_CELL))));
  assert.equal(bad.length, 0, f + ' sets a figure in the mono face: ' + (bad[0] || '').trim().slice(0, 80));
}
console.log('w707 ok');
