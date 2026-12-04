// c41: the sub-tab strip wraps instead of scrolling, so a tab word is never cut at the edge.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const block = css.slice(css.indexOf('.subtab-bar {'), css.indexOf('.subtab-bar::-webkit-scrollbar'));
assert.ok(/flex-wrap:\s*wrap/.test(block), 'strip must wrap');
assert.ok(!/overflow-x:\s*auto/.test(block), 'strip must not scroll sideways');
assert.ok(!/mask-image/.test(block), 'no edge mask cutting the last word');
console.log('c41 ok');
