import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(f, 'utf8');
for (const f of ['src/core/schema.js', 'src/data/megaCarsAndShop.js']) {
  const s = read(f);
  assert.ok(!s.includes('Dynasty Wealth') && !s.includes('Multi-Gen Dynasty') && !s.includes('Deluxe Edition'), f);
}
// Floor-plan grandeur and UI product phrasing stay plain.
for (const f of ['src/ui/planRoomLookup.js', 'src/ui/visualEngine3d.js']) {
  const s = read(f);
  assert.ok(!/Master Royal|Imperial Rotunda|VIP Guest|W\.I\.C\.|PALATIAL|OLYMPIAN/.test(s), f);
}
const views = read('src/ui/views.js');
for (const bad of ['All moments', 'Last Month at a Glance', 'Family fortune', 'Explore programmes',
  'Hawala Channels', 'Loan Facilities', 'Health Insights', 'Banks, CDs & Loans', 'Credit Cards & BNPL',
  'Active Portfolio', 'About these pathways']) {
  assert.ok(!views.includes(bad), bad);
}
// Catalogue puff and invented inflated property names stay plain.
assert.ok(!read('src/data/megaCareerEduMedical.js').includes('Curated '), 'curated travel tags');
const shop = read('src/data/megaCarsAndShop.js');
assert.ok(!/"desc":"(Iconic|Ultimate|Legendary|Stunning) /.test(shop), 'shop desc puff');
const estate = read('src/data/megaRealEstate.js');
for (const bad of ['Grand Luxury Villa', 'Royal Waterfront Mansion', 'Palatial Estate',
  'Gated Royal Compound Palace', 'Bespoke Smart-Home', 'Presidential Suite', 'CEO Suite']) {
  assert.ok(!estate.includes(bad), bad);
}
// Meta wording and placeholder actors stay out of player text.
for (const f of ['src/systems/businessExits.js', 'src/systems/businessDecisions.js',
  'src/systems/companyNpcControls.js', 'src/systems/economyEngine.js']) {
  const s = read(f);
  assert.ok(!/stays in the game as the new owner|A named (client|co-founder|buyer|senior|specialist)|Unknown NPC|simplified model/.test(s), f);
}
// Stat spoilers stay out of curated choice labels.
for (const f of ['src/systems/storyLibrary.js', 'src/systems/healthDirectorEngine.js']) {
  assert.ok(!/label:\s*'[^']*\(\+/.test(read(f)), f);
}
console.log('PASS remodel-remove-ai-slop');
