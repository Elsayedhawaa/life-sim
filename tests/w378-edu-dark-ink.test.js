// v378: the white university card keeps explicit dark ink for its budget line,
// and the programme count says what it counts ("9 programmes").
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(/\.edu-university \{[^}]*background:#fff/.test(css.replace(/\.edu-university\{/, '.edu-university {')) || /\.edu-university\{[^}]*background:#fff/.test(css), 'card is hardcoded light');
assert.ok(/\.edu-university > \.item-row-main > span \{ color: #524C43; \}/.test(css), 'budget line has explicit ink');
assert.ok(/programme\$\{n === 1 \? "" : "s"\}/.test(views), 'count is labelled with its noun');
console.log('w378 ok');
