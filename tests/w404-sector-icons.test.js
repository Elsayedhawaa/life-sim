// v395: every sector icon in the map is a real track id, and every real track resolves to a sector or the default.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getMergedCareerTracks } from '../src/systems/careerEducationEngine.js';
import { SECTOR_OF_TRACK, sectorOf, sectorIconHtml } from '../src/ui/jobIcons.js';
const real = new Set(); for (let y = 1900; y <= 2026; y += 2) for (const k of Object.keys(getMergedCareerTracks(y))) real.add(k);
for (const id of Object.keys(SECTOR_OF_TRACK)) assert.ok(real.has(id), 'mapped id is a real track: ' + id);
const sectors = new Set([...real].map(sectorOf));
for (const need of ['bank', 'hospital', 'pharmacy', 'teaching', 'tech', 'law', 'retail', 'trades', 'hospitality', 'transport', 'aviation', 'government', 'media', 'engineering']) assert.ok(sectors.has(need), 'a real track uses ' + need);
assert.equal(sectorOf('no_such_track'), 'default');
assert.ok(/<svg/.test(sectorIconHtml('finance')) && !/[\u{1F300}-\u{1FAFF}]/u.test(sectorIconHtml('finance')));
console.log('w404 ok (' + real.size + ' real tracks, ' + sectors.size + ' sectors)');
