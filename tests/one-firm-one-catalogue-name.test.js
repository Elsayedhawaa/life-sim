/* One firm, one name. Concentrix was listed as "Concentrix Egypt" in the track employer data and as "Concentrix Cairo" in the bpo company
   pool, so two jobs at the same firm printed two names. Its own press release (concentrix.com/about/press-release/prime-minister-witnesses-
   signing-between-itida-concentrix-expand-operations-egypt/) says "Concentrix Egypt", and its locations page lists four Egyptian cities
   (Alexandria, Cairo, Hurghada, Maadi), so a city name was the wrong one. The audit's two names on one screen were probably two different
   months (a job record keeps the name it was taken under), not two names in one month. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { employerCandidates } = await import('../src/systems/careerEducationEngine.js');
const { employerFoundedYear } = await import('../src/data/employerFounded.js');
const names = employerCandidates('egy', 2024, 'bpo').filter(n => /Concentrix/.test(n));
assert.deepEqual(names, ['Concentrix Egypt'], 'one Concentrix entry in the Egyptian bpo pool: ' + names);
for (const f of ['src/data/institutions.js', 'src/data/megaCareerEduMedical.js', 'src/data/employerFounded.js']) {
  assert.ok(!/Concentrix Cairo/.test(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), f + ' does not carry the city variant');
}
assert.equal(employerFoundedYear('Concentrix Egypt'), 2020, 'the founding-year placeholder follows the name');
console.log('one firm one catalogue name ok');
