// v677: an Egyptian 1997 housing list must not offer a compound that had no
// lettable presence that year. Al Rehab, Al Rabwa, Virginia Beach, May Fair and
// the Al Rehab ready flat are all post-1997 branded compounds; the era list is
// the district list. Same standard as Beverly Hills/SODIC and iVilla.
import { getHousingFor } from '../src/data/institutions.js';
const banned = ['comp_egy_rehab','comp_egy_al_rabwa','comp_egy_virginia_beach','comp_egy_may_fair','lm_rehab_ready'];
const rows = getHousingFor('egy', 1997).map(h => h.id);
const leaked = rows.filter(id => banned.includes(id));
if (leaked.length) { console.error('post-1997 compounds still in the 1997 list: ' + leaked.join(', ')); process.exit(1); }
if (!rows.length) { console.error('1997 Egypt housing list is empty'); process.exit(1); }
console.log('ok: ' + rows.length + ' Egyptian 1997 housing rows, none of the five branded compounds');
