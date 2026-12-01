// w441: car art treatment guard.
// The car photos are rewritten in place as sepia duotone by scripts/sepia-cars.mjs.
// Nothing else records that, so this test keeps the record honest: every credited
// car must carry the treatment note, its file must exist, and the script that
// produces the look must be in the repo. If a future photo is added without the
// treatment, this goes red instead of a full-colour snapshot quietly appearing in
// the sepia world.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const credits = JSON.parse(fs.readFileSync(path.join(root, 'assets/cars/credits.json'), 'utf8'));
const slugs = Object.keys(credits);
assert.ok(slugs.length >= 30, `expected the full car set, got ${slugs.length}`);

assert.ok(fs.existsSync(path.join(root, 'scripts/sepia-cars.mjs')), 'scripts/sepia-cars.mjs is missing');

let checked = 0;
for (const slug of slugs) {
  const e = credits[slug];
  assert.ok(e.file, `${slug} has no file`);
  assert.ok(fs.existsSync(path.join(root, 'assets/cars', e.file)), `${slug}: ${e.file} is missing on disk`);
  assert.ok(typeof e.treatment === 'string' && e.treatment.includes('scripts/sepia-cars.mjs'),
    `${slug}: credits.json must record the art treatment and the script that makes it`);
  assert.ok(e.author && e.license && e.pageUrl, `${slug}: the source photo must stay credited`);
  checked++;
}

const script = fs.readFileSync(path.join(root, 'scripts/sepia-cars.mjs'), 'utf8');
assert.ok(script.includes("'+level-colors'") || script.includes('+level-colors'), 'the treatment command must be visible in the script');
assert.ok(script.includes('#2A2118') && script.includes('#FBF4E6'), 'the ink and paper tones must be pinned in the script');

console.log(`w441 car art: ok (${checked} cars treated, credited and present)`);
