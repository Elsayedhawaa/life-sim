// v380: zero lines never show a minus; quiet-world summary dropped; rate row on its own line.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const d = fs.readFileSync(new URL('../src/ui/documents.js', import.meta.url), 'utf8');
const w = fs.readFileSync(new URL('../src/ui/worldEvents.js', import.meta.url), 'utf8');
assert.ok(d.includes("${sum.housing > 0 ? '−' : ''}"), 'housing zero has no minus');
assert.ok(d.includes("${sum.living > 0 ? '−' : ''}"), 'living zero has no minus');
assert.ok(w.includes('st.activeEvents.length ? `<p class="muted"'), 'summary only with an active event');
assert.ok(w.includes('display:block;margin-top:2px">Central bank rate:'), 'rate row separated');
console.log('w380 ok');
