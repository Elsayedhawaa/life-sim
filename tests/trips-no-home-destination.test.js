// v681 (item 35): "Visit Family (Home)" must not be offered as a trip to a
// player who lives in that country. Source assertion: the guard is the only
// thing between the catalogue row and the trips list, and this test fails if
// it is removed.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
if (!/v\.id === 'home' && v\.country === S\.country/.test(src)) {
  console.error('the home-country guard is missing from the leisure trip list'); process.exit(1);
}
const m = src.match(/const leisure = ALL_VACATIONS\.filter\(([^\n]*)\)/);
if (!m || !/v\.id === 'home'/.test(m[1])) { console.error('guard is not on the leisure filter'); process.exit(1); }
console.log('ok: a trip home is not offered in the country he lives in');
