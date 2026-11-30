// v379: age-locked gigs lose the repeated pill; one note per list; rows dimmed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const v = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const c = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(v.includes("const ageLock = !ev.available"), 'age-only lock detected');
assert.ok(v.includes("const btn = (ageLock || (!ev.available && ev.lockReason)) ? ''"), 'pill dropped for any lock, the reason shows once on the card face (v398)');
assert.ok(v.includes('Dimmed gigs open at'), 'single note');
assert.ok(v.includes("ageNote(ptEvs)") && v.includes("ageNote(cashEvs)"), 'note on both lists');
assert.ok(v.includes("ev.requirements.map"), 'requirements still listed');
assert.ok(c.includes('.gig-own-risk { font-size: 0.8rem'), 'risk line sized');
assert.ok(c.includes('.gig-age-locked > .item-row-main { opacity: .62; }'), 'dim rule');
console.log('w379 ok');
