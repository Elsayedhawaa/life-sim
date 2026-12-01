// Car art treatment: sepia duotone.
//
// Why: the car photos shipped in w430-w432 are full-colour snapshots taken at
// different times of day, with different backgrounds and different camera
// angles. Dropped into the game's sepia paper world they read as pasted-in
// stock photos, which is the cheap look the visual pass is fixing.
//
// What this does: rewrites each assets/cars/<file>.jpg in place as a warm
// sepia duotone. The model, the angle and the credit stay exactly what
// credits.json records; only the tone changes. Nothing is redrawn, so era and
// model accuracy cannot drift.
//
// Tuning (not anchored to any source, safe to adjust):
//   -level 5%,95%          lifts the crushed blacks and blown highlights that
//                          a phone photo carries into a paper world
//   +level-colors #2A2118 -> #FBF4E6
//                          ink brown to paper cream, matching the card ink
//                          #141413 and the paper #FCF9F2 used across the app
//
// The original colour photo is not kept in the repo. It is recoverable from
// git history before this script first ran, and from the Commons pageUrl that
// credits.json records for every car.
//
// Run from the repo root:  node scripts/sepia-cars.mjs
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const INK = '#2A2118';
const PAPER = '#FBF4E6';
const dir = 'assets/cars';
const files = readdirSync(dir).filter(f => f.endsWith('.jpg'));
if (!files.length) { console.error('no jpgs in ' + dir); process.exit(1); }
for (const f of files) {
  const p = `${dir}/${f}`;
  execFileSync('magick', [p, '-colorspace', 'gray', '-auto-level', '-level', '5%,95%',
    '+level-colors', `${INK},${PAPER}`, '-quality', '86', p]);
  console.log('sepia ' + f);
}
console.log(files.length + ' car photos treated');
