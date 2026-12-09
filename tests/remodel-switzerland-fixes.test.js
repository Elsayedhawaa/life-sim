import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPassportDocumentHtml } from '../src/ui/documents.js';
import { SCHOLARSHIPS } from '../src/data/educationExtras.js';
import { COUNTRIES } from '../src/data/countries.js';
import { publicConsultationFeeLocal } from '../src/data/consultationFees.js';
import { pickDynamicBanner } from '../src/ui/views.js';
import { lockReason } from '../src/ui/lockReason.js';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
function life(country, city) {
  const S = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.city = city; S.homeCity = city;
  return S;
}
const cheHtml = renderPassportDocumentHtml(life('che', 'Zurich'));
assert.ok(!/[\u0600-\u06FF]/.test(cheHtml), 'Swiss passport carries no Arabic labels');
assert.ok(cheHtml.includes('FEDPOL'), 'Swiss authority prints');
const egyHtml = renderPassportDocumentHtml(life('egy', 'Cairo'));
assert.ok(/[\u0600-\u06FF]/.test(egyHtml), 'Egypt passport keeps Arabic labels');
for (const id of Object.keys(COUNTRIES)) {
  assert.ok(SCHOLARSHIPS.some(s => s.country === id), `${id} has a named scholarship`);
}
assert.equal(publicConsultationFeeLocal('che', 2026), 50, 'Swiss public fee is patient share, not 2.50');
assert.equal(publicConsultationFeeLocal('swe', 2026), 60, 'Swedish public fee is patient share, not 3');
assert.equal(publicConsultationFeeLocal('egy', 2026), 15, 'Egypt sourced public fee unchanged');
for (let turn = 0; turn < 40; turn++) {
  const S = life('che', 'Zurich'); S.turn = turn;
  const img = pickDynamicBanner(S, 'life');
  assert.ok(!['autumn_park_boulevard_ink.jpg','uni_campus_courtyard_ink.jpg','city_mena_cairo.jpg'].includes(img), `che banner ${img} is not foreign`);
}
assert.ok(!lockReason('Planned departure is 2026/4.', 'Advance the month').includes('..'), 'no double period');
console.log('PASS remodel-switzerland-fixes');
