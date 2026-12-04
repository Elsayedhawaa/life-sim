import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v633 - THE MONEY CELL THAT ACTUALLY RENDERS KEEPS ITS FIGURE AND ITS CURRENCY TOGETHER.
   The statement's amount cell is <strong class="figs"> (documents.js:531-533), and the stylesheet's rule named .mono,
   so the rule matched nothing and the figure wrapped away from EGP under a long label at 390px. This test asserts on
   the element the row renders, not on the class someone expected, and it asserts the rule is not inside a media query
   where a narrow column on a wide screen would escape it. */
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const row = fs.readFileSync(new URL('../src/ui/documents.js', import.meta.url), 'utf8');
const amountCells = [...row.matchAll(/<div class="doc-slip-row"><span>[^`]*?<\/span><strong class="([a-z-]+)">/g)].map(m => m[1]);
assert.ok(amountCells.length >= 2, 'the statement still renders its amount cells as strongs inside .doc-slip-row');
for (const cls of new Set(amountCells)) {
  const rule = new RegExp('\\.doc-slip-row > \\.' + cls + '\\b[^{]*\\{[^}]*white-space:\\s*nowrap');
  assert.ok(rule.test(css), `the stylesheet keeps .${cls} whole inside a statement row (that is the class the row renders)`);
}
/* and the rule must not be trapped in a media query: cut every @media block out and it has to survive */
let stripped = css, i;
while ((i = stripped.indexOf('@media')) !== -1) {
  let depth = 0, j = stripped.indexOf('{', i);
  for (let k = j; k < stripped.length; k++) {
    if (stripped[k] === '{') depth++;
    else if (stripped[k] === '}') { depth--; if (!depth) { stripped = stripped.slice(0, i) + stripped.slice(k + 1); break; } }
  }
  if (stripped.indexOf('@media') === i) break;
}
assert.ok(/\.doc-slip-row > \.figs[^{]*\{[^}]*white-space:\s*nowrap/.test(stripped), 'the rule holds outside every media query');
assert.ok(!/\.doc-slip-row > \.mono\s*\{/.test(css.replace(/\.doc-slip-row > \.mono, \.doc-slip-row > \.figs[^{]*\{/g, '')), 'the rule is not back to naming .mono alone');
/* v635 - the estate column: the legacy screen's estate rows render <span class="figs">, and the 0099 rule named .mono, so
   the estate column was protected on paper and not on screen. Assert on the class the estate rows render. */
const estateRows = [...row.matchAll(/lp-estate[\s\S]{0,4000}?<span class="([a-z]+)">/g)].map(m => m[1]);
const legacy = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const estateClasses = [...new Set([...legacy.matchAll(/lp-estate/g)].flatMap(m => [...legacy.slice(m.index, m.index + 4000).matchAll(/<span class="(figs|mono)">/g)].map(x => x[1])))];
assert.ok(estateClasses.length >= 1, 'the estate block still renders figures');
for (const cls of estateClasses) {
  assert.ok(new RegExp('\\.lp-estate \\.lp-line > \\.' + cls + '\\b[^{]*\\{[^}]*white-space:\\s*nowrap').test(css), `the estate column keeps .${cls} whole (that is the class the estate rows render)`);
}
console.log('money cell: ' + [...new Set(amountCells)].join(', ') + ' and estate ' + estateClasses.join(', ') + ' kept whole, outside every media query');
