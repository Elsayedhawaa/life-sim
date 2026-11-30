// v408 (w422): the passport map legend must not contradict the status box. The home country is
// always classified 'home', so the blue legend row lists only citizenships BEYOND home;
// its old label "Citizenship held" printed "none yet" for a home-only life while the box
// above said "Citizenship: Egypt". The row now reads "Other citizenship held".
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorldTabHtml } from '../src/ui/views.js';
import { MAP_STATUS, getCountryMapStatus } from '../src/ui/worldMap.js';

const strip = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// the label itself
assert.equal(MAP_STATUS.citizen.label, 'Other citizenship held', 'citizen legend row lost its scope word');

// home-only life: home row names the country, citizen row claims nothing beyond it
const S = createNewLifeState({ seed: 777, country: 'egy', birthYear: 1996, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2026; S.month = 1; S.player.age = 30; S.country = 'egy';
const status = getCountryMapStatus(S);
assert.equal(status.egy, 'home', 'home country must classify as home');
assert.ok(!Object.values(status).includes('citizen'), 'home-only life must have no citizen-classified country');
const text = strip(renderWorldTabHtml(S, { worldSub: 'passports' }));
assert.ok(text.includes('Home country , Egypt'), 'legend must name the home country on the home row');
assert.ok(text.includes('Other citizenship held , none yet'), 'citizen row must scope its none-yet to other citizenships');
assert.ok(!text.includes('Citizenship held , none yet'), 'old unscoped wording is back');

// dual-citizen life: the second citizenship appears on the citizen row
const D = createNewLifeState({ seed: 777, country: 'egy', birthYear: 1996, familyTier: 'middle', gender: 'm' });
ensureExtendedState(D);
D.year = 2026; D.month = 1; D.player.age = 30; D.country = 'egy';
D.legal.citizenships = ['egy', 'gbr'];
D.legal.passports.push({ country: 'gbr', issuedYear: 2020, expiresYear: 2030 });
const textD = strip(renderWorldTabHtml(D, { worldSub: 'passports' }));
assert.ok(textD.includes('Other citizenship held , United Kingdom'), 'second citizenship must appear on the citizen row');

console.log('w422 ok');
