// Places, not menus, extended: the Work desk, Real Estate (My home) and
// the consular screens (passport desk, Gulf channels, study/skilled
// desks) open with where/who from the record, group actions by purpose,
// and no longer repeat lines the door strip now owns.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { placeContextHtml, placeWhereText, placePurposeHtml } = await import('../src/ui/placeContext.js');
const views = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');

/* The strip itself stays record-only. */
assert.equal(placeWhereText({ city: 'Cairo', country: 'egy', year: 2026 }, { district: 'Nasr City' }), 'Nasr City · Cairo · Egypt · 2026');
assert.equal(placeContextHtml({}, {}), '', 'an empty record prints no strip');
assert.ok(placePurposeHtml('Find work').includes('place-purpose'), 'purpose heading renders');

/* Each screen opens as a place, with who/cues read from the record. */
for (const kind of ['work', 'home', 'consular', 'consular-gulf', 'consular-global']) {
  assert.ok(views.includes(`kind: '${kind}'`), kind + ' opens with a door strip');
}
assert.ok(views.includes('Your manager ${b.fullName}'), 'work names the manager on the record');
assert.ok(views.includes('${S.career.job.title} at ${S.career.job.employer}'), 'work place is the post at the firm');
assert.ok(views.includes('Between jobs') && views.includes('Pay withheld until your status is regularised'), 'work cues are decision facts');
assert.ok(views.includes('Owned by your father ${fatherP.fullName}') && views.includes('Owned by your landlord'), 'home names its owner from the record');
assert.ok(views.includes('Citizen of ${S.legal.citizenships'), 'consular citizenship comes from the record');
assert.ok(views.includes('Status here:'), 'consular status comes from the record');

/* Purpose groups where actions were a numbered/flat run. */
for (const label of ['How finished the inside is', 'Furnish the rooms', 'Improvements to the house', 'Outside walls and stone', 'Change what a room is for', 'Study abroad', 'Work abroad']) {
  assert.ok(views.includes(`placePurposeHtml('${label}')`), label + ' is a purpose group');
}

/* Purposeless/duplicate lines the strip now owns are cut. */
assert.ok(!views.includes('Your pension lives in Your Standing'), 'pension pointer cut');
assert.ok(!views.includes('1. How finished the inside is:'), 'numbered menu heading cut');
assert.ok(!views.includes('<strong>Living in ${esc(countryNameInSentence(S.country))}</strong><br>Citizenship:'), 'consular notice no longer repeats the strip');
assert.ok(views.includes("S.country !== S.homeCountry || !S.legal.citizenships.includes(S.country) ? '<br>Moving does not grant"), 'moving warning only where it can apply');

console.log('PASS places-work-estate-consular: work/home/consular door strips from the record, purpose groups, duplicates cut');
