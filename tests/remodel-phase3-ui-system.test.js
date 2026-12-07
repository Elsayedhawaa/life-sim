import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const views = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const sketches = readFileSync(new URL('../src/ui/editorialSketches.js', import.meta.url), 'utf8');
const rooms = readFileSync(new URL('../src/ui/planRoomLookup.js', import.meta.url), 'utf8');
const company = readFileSync(new URL('../src/ui/companyConstructionView.js', import.meta.url), 'utf8');

/* One tap-target rule: the token exists and the small button uses it. */
assert.ok(css.includes('--tap-min: 44px'), 'tap token is 44px');
assert.ok(/\.btn-sm \{[^}]*min-height: var\(--tap-min\)/.test(css), 'btn-sm keeps the 44px tap target');
assert.ok(/\.subtab-pill \{[^}]*min-height: var\(--tap-min\)/.test(css), 'subtabs keep the 44px tap target');
assert.ok(css.includes('.ui-cluster') && css.includes('.ui-row') && css.includes('.ui-progress'), 'shared components exist');

/* Plain labels: the cringe list does not come back as player-facing words. */
for (const bad of ['Gold Vault', 'Gold Bullion Vault', 'Vault Valuation', 'Custom Combinatorial Vector',
  'Character Anatomy', 'Bespoke Wardrobe', 'Portrait Rendering Medium', 'Career, Enterprises']) {
  assert.ok(!views.includes(bad) && !company.includes(bad), `label gone: ${bad}`);
}
assert.ok(!rooms.includes('Sovereign Master Wing'), 'room name is plain');
assert.ok(!sketches.includes('4D Kinship'), 'family diagram label is plain');
assert.ok(!/\bXP\b/.test(views.replace(/\/\*[\s\S]*?\*\//g, '')), 'no XP wording on screen');

/* Inline styles in the biggest screen stay under the Phase 3 ceiling
   (649 before, 441 after migrating repeated patterns to ui-* classes). */
const inline = (views.match(/style=/g) || []).length;
assert.ok(inline <= 450, `views.js inline styles ${inline} <= 450`);

/* Selected state is readable: nav and subtabs carry aria-pressed. */
assert.ok(views.includes('aria-pressed="${activeTab === t.id}"'), 'nav tabs carry aria-pressed');
assert.ok(views.includes('aria-pressed="${currentSub === st.id}"'), 'subtabs carry aria-pressed');

console.log('PASS remodel-phase3-ui-system');
