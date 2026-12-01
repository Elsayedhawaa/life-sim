// w417 (kept from v402, trimmed in v417): the showroom photo stage CSS contains its
// photo so the beige stage cannot push past its preview panel at 390px. The drawn
// car art and its stroke/svg rules are gone with the art itself (see w431).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.car-stage\s*\{[^}]*min-width:\s*0/.test(css), 'stage may shrink below its flex basis');
assert.ok(/\.car-stage\s*\{[^}]*max-width:\s*100%/.test(css), 'stage capped at its panel');
console.log('w417 ok');
