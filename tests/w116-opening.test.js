import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderNewLifeModalHtml, renderChapterOneHtml } from '../src/ui/views.js';

/* W116 — the opening experience: 3-step new-life flow + Chapter One card. */

const s1 = renderNewLifeModalHtml({ country: 'egy', birthYear: 1998, gender: 'm', step: 1 });
const s2 = renderNewLifeModalHtml({ country: 'egy', birthYear: 1998, gender: 'm', step: 2 });
const s3 = renderNewLifeModalHtml({ country: 'egy', birthYear: 1998, gender: 'm', step: 3 });

/* Every field is present in the DOM at every step (progressive disclosure
   over one form — the main.js draft sync reads the whole FormData). */
for (const html of [s1, s2, s3]) {
  for (const f of ['name="country"', 'name="birthYear"', 'name="familyTier"', 'name="gender"', 'name="firstName"', 'name="familyName"', 'name="ambition"']) {
    assert.ok(html.includes(f), `field ${f} present at every step`);
  }
  /* Opening pass: the start screen asks only what a life needs. Complexion and
     face shape were two more fields on the last step and were cut; the portrait
     is drawn from the life, not picked at birth. */
  for (const gone of ['name="skinToneIdx"', 'name="faceShapeIdx"']) {
    assert.ok(!html.includes(gone), `field ${gone} is gone from the wizard`);
  }
}

/* Step visibility: only the active panel is unhidden. */
assert.ok(!/data-step="1" hidden/.test(s1) && /data-step="2" hidden/.test(s1) && /data-step="3" hidden/.test(s1), 'step 1 shows only panel 1');
assert.ok(/data-step="1" hidden/.test(s2) && !/data-step="2" hidden/.test(s2), 'step 2 shows only panel 2');
assert.ok(/data-step="1" hidden/.test(s3) && /data-step="2" hidden/.test(s3) && !/data-step="3" hidden/.test(s3), 'step 3 shows only panel 3');

/* Navigation: Continue on steps 1-2, submit only on step 3 (Enter-guard in main.js covers implicit submits). */
assert.ok(s1.includes('data-action="nl-step-next"') && !s1.includes('type="submit"'), 'step 1: continue only');
assert.ok(s2.includes('data-action="nl-step-back"') && s2.includes('data-action="nl-step-next"') && !s2.includes('type="submit"'), 'step 2: back + continue');
assert.ok(s3.includes('data-action="nl-step-back"') && s3.includes('type="submit"') && s3.includes('Start This Life'), 'step 3: back + start');

/* Family tier is a radio group with the SAME name the old select used, default checked. */
assert.ok((s2.match(/type="radio" name="familyTier"/g) || []).length === 6, 'six tier radios');
assert.ok(s2.includes('value="middle" checked'), 'middle tier checked by default');
const s2w = renderNewLifeModalHtml({ familyTier: 'wealthy', step: 2 });
assert.ok(s2w.includes('value="wealthy" checked'), 'draft tier pre-checked');

/* Step labels and dots render. */
assert.ok(s1.includes('Where your story begins') && s2.includes('The family you are born into') && s3.includes('Your name &amp; your dream'), 'step labels');

/* Chapter One: built only from recorded state. */
const S = createNewLifeState({ seed: 424242, country: 'egy', birthYear: 1998, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
const card = renderChapterOneHtml(S);
const birthEntry = S.journal[S.journal.length - 1];
assert.equal(birthEntry.category, 'milestone', 'birth entry is the first milestone');
assert.ok(card.includes('Chapter One'), 'kicker');
assert.ok(card.includes(S.player.fullName), 'player name on card');
assert.ok(card.includes(S.city) && card.includes(String(S.year)), 'city and year on card');
assert.ok(card.includes(birthEntry.text), 'birth line is the recorded journal entry verbatim');
assert.ok(card.includes('data-action="close-chapter-one"'), 'dismiss action');
assert.ok(!card.includes('undefined') && !card.includes('NaN'), 'no undefined/NaN on card');
/* The father named in the birth line is the real generated father. */
const father = S.people[S.relations.fatherId];
assert.ok(birthEntry.text.includes(father.firstName), 'birth line names the recorded father');

console.log('Passed W116 opening-experience checks.');
