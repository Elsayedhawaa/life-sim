// item 31: a sub-tab heading is a place in a life, not a keyword string.
// "ICAO Doc 9303 Biometric Passports & Border Stamps" is a document standard,
// not something a person says. Read the source: the phrase must be gone.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const banned = [/ICAO Doc 9303/, /Biometric Passports &amp; Border Stamps/, /Consular Visa Stamps/];
const hits = banned.filter(re => re.test(src));
if (hits.length) { console.error('keyword heading still in views.js: ' + hits.map(String).join(', ')); process.exit(1); }
if (!/Your passport and visas/.test(src)) { console.error('plain heading not found'); process.exit(1); }
console.log('ok: passport tab heading is plain words');
