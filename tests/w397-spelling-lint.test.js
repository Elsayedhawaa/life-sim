// v392: one spelling for counseling in player text and code (the game's majority form).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const hits = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (p.endsWith('.js') && /ounsell/.test(fs.readFileSync(p, 'utf8'))) hits.push(p); } })('src');
assert.deepEqual(hits, [], 'use counseling / counselor');
console.log('w397 ok');
