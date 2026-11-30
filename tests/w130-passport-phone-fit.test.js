import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPassportDocumentHtml, renderPassportVisualHtml } from '../src/ui/documents.js';

/* W130 — the passport booklet must fit a 390px phone: class hooks for the
   stacking rules exist in the markup, and the W130 media layer in
   main.css carries the overrides. He plays on iPhone; the right edge was
   clipped (Citizenships held, Nationality, Issuing authority, Global
   mobility). */
const s = createNewLifeState({ seed: 77, country: 'usa', birthYear: 1990, gender: 'm' });
ensureExtendedState(s);

const visual = renderPassportVisualHtml(s);
assert.ok(visual.includes('wl-passport-visual'), 'holder card keeps its root class');
assert.ok(visual.includes('class="ps-info"'), 'info column carries the min-width-release hook');

const doc = renderPassportDocumentHtml(s);
assert.ok(doc.includes('passport-spread'), 'spread keeps its root class');
assert.ok(doc.includes('class="ps-datagrid"'), 'data grid carries the two-column hook');

const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const w130 = css.slice(css.indexOf('W130'));
assert.ok(w130.includes('@media (max-width: 640px)'), 'phone media query present');
assert.ok(w130.includes('.wl-passport-visual') && w130.includes('grid-template-columns: minmax(0, 1fr) !important'), 'holder card stacks');
assert.ok(w130.includes('.passport-spread > div:first-child'), 'spread cover border moves to the bottom edge');
assert.ok(w130.includes('.ps-info { min-width: 0 !important; }'), 'info min-width released');
assert.ok(w130.includes('.ps-datagrid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important;'), 'data grid two columns on phone');

console.log('w130 passport phone fit: all cases pass');

/* second pass: the minmax(0,1fr) fix and the MRZ shrink — a bare 1fr kept
   the column at the MRZ's content width and clipped the data page. */
assert.ok(w130.includes('grid-template-columns: minmax(0, 1fr) !important'), 'columns may shrink below content width');
assert.ok(w130.includes('.ps-mrz { font-size: 0.6rem !important;'), 'MRZ shrinks to fit on phone');
assert.ok(renderPassportDocumentHtml(s).includes('class="ps-mrz"'), 'MRZ carries its hook');
console.log('w130 second pass: minmax + mrz rules present');
