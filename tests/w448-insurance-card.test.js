// w448: the Insurance Policies & Estate Will card has no orphan label, and the chosen (disabled navy) option looks chosen in Light as well as Dark.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
let n = 0;
for (const c of COUNTRY_IDS) for (const religion of ['muslim', 'christian']) {
  const S = createNewLifeState({ country: c, seed: 7, birthYear: 1990, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S);
  S.player.age = 35; S.player.religion = religion; S.year = 2026;
  const html = renderFinanceTabHtml(S, {});
  assert.ok(html.includes('Insurance Policies'), `${c}: card missing`);
  assert.ok(!/<strong>\s*:\s*<\/strong>/.test(html), `${c}/${religion}: orphan "<strong>:</strong>" label`);
  assert.ok(html.includes('<strong>Estate:</strong>'), `${c}/${religion}: estate rules lost their label`);
  n++;
}
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
/* a Light (unscoped) rule must exist, else the chosen tier is drawn pale and dashed like a locked button */
assert.match(css, /(^|\n)\.btn-navy:disabled\s*\{[^}]*background:\s*var\(--brand-navy\)[^}]*border-style:\s*solid/, 'no Light rule making a chosen navy button look chosen');
/* the business workspace has its own generic disabled grey (more specific than the global rule), so it needs its own chosen-button rule */
assert.match(css, /\.biz-workspace \.btn-navy:disabled\s*\{[^}]*background:\s*var\(--brand-navy\)[^}]*border-style:\s*solid/, 'business workspace chosen button (premises In use) stays pale in Light');
console.log(`w448 insurance card: ok (${n} renders)`);
