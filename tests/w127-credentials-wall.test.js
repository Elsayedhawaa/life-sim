import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderEducationTabHtml, renderCredentialsWallHtml } from '../src/ui/views.js';

/* W127 — the Qualifications wall: earned degrees as framed diplomas, every
   word from the record; nothing invented for legacy saves. */
const s = createNewLifeState({ seed: 41, country: 'usa', birthYear: 2000, gender: 'm' });
ensureExtendedState(s);
s.year = 2030; s.player.age = 30;
s.education.stage = 'completed';
s.education.highSchoolScore = 88;
s.education.degrees = ['cs'];
s.education.degreeCountries = { cs: 'usa' };
s.journal = [];
recordJournal(s, 'Graduated from State University with a degree in Computer Science!', 'milestone');

const html = renderEducationTabHtml(s, {});
assert.ok(html.includes('cw-wall'), 'wall renders on the education tab');
/* test updated for the wall's current heading, not a fault fixed: the card now heads itself 'Qualifications' with the count beside it */
assert.ok(html.includes('Qualifications'), 'heading');
assert.ok(html.includes('2 earned'), 'degree + certificate counted');
assert.ok(html.includes('Computer Science'), 'recorded degree label');
assert.ok(html.includes('State University'), 'university from the verbatim line');
assert.ok(html.includes('2030'), 'graduation year from the recorded entry');
assert.ok(html.includes('United States'), 'recorded degree country');
assert.ok(html.includes('Secondary School'), 'high-school certificate');
assert.ok(html.includes('Recorded score 88%'), 'recorded score shown as a fact');

// legacy save: degree recorded, no journal line — label and country only, no invented school
const s2 = createNewLifeState({ seed: 42, country: 'egy', birthYear: 1990, gender: 'f' });
ensureExtendedState(s2);
s2.year = 2020; s2.player.age = 30;
s2.education.stage = 'completed';
s2.education.degrees = ['medicine'];
s2.education.degreeCountries = { medicine: 'gbr' };
s2.journal = [];
const html2 = renderEducationTabHtml(s2, {});
assert.ok(html2.includes('Medicine'), 'label from the catalog');
assert.ok(html2.includes('United Kingdom'), 'recorded country');
assert.ok(!html2.includes('cw-uni'), 'no university invented without the recorded line');
assert.ok(!html2.includes('Secondary School'), 'no certificate without a recorded score');

// nothing earned: no wall at all
const s3 = createNewLifeState({ seed: 43, country: 'usa', birthYear: 2010, gender: 'm' });
ensureExtendedState(s3);
assert.equal(renderCredentialsWallHtml(s3), '');

// a degree in progress is not on the wall
assert.ok(!html.includes('cw-in-progress'), 'no in-progress framing');

console.log('w127 credentials wall: ok');
