// w430 - real car photos (batch 1): every photo file on disk carries a
// credits.json row with an author, a free licence (PD / CC0 / CC BY /
// CC BY-SA) and its Wikimedia Commons source page; no orphan files and no
// orphan credit rows; carPhotoFor only hands a photo to a catalog car whose
// body matches and whose years sit inside the photo's recorded generation
// span; every credited photo maps onto at least one real catalog row.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { CAR_PHOTOS, carPhotoFor, carPhotoCreditText } from '../src/data/carPhotos.js';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const credits = JSON.parse(readFileSync(new URL('../assets/cars/credits.json', import.meta.url), 'utf8'));
const photoFiles = readdirSync(new URL('../assets/cars', import.meta.url)).filter(f => f.endsWith('.jpg'));
const ALLOWED = /^(Public domain|CC0|CC BY \d|CC BY-SA \d)/;
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* 1. every photo file has a complete credits row */
{
  assert.equal(photoFiles.length, Object.keys(credits).length, 'one credits row per photo file');
  for (const [slug, r] of Object.entries(credits)) {
    assert.ok(photoFiles.includes(r.file), slug + ': file on disk');
    assert.ok(String(r.author || '').trim().length > 0, slug + ': author recorded');
    assert.ok(ALLOWED.test(r.license), slug + ': free licence, got ' + r.license);
    assert.ok(String(r.pageUrl).startsWith('https://commons.wikimedia.org/wiki/File:'), slug + ': Commons source page');
    assert.ok(String(r.commonsTitle).startsWith('File:'), slug + ': Commons file title');
    const bytes = statSync(new URL('../assets/cars/' + r.file, import.meta.url)).size;
    assert.ok(bytes > 8000 && bytes < 400000, slug + ': 640px jpeg weight sane (' + bytes + 'b)');
  }
}

/* 2. no orphan files, no orphan credit rows, data module in step with credits */
{
  const credited = new Set(Object.values(credits).map(r => r.file));
  for (const f of photoFiles) assert.ok(credited.has(f), f + ': no orphan photo files');
  assert.deepEqual(Object.keys(CAR_PHOTOS).sort(), Object.keys(credits).sort(), 'carPhotos.js mirrors credits.json');
}

/* 3. carPhotoFor gates on body and on recorded generation years */
{
  const impala = CAR_PHOTOS['chevrolet-impala'];
  assert.deepEqual(impala.years, [1958, 1985], 'Impala photo pinned to the classic row');
  assert.ok(carPhotoFor({ brandName: 'Chevrolet', model: 'Impala', body: 'sedan', yearFrom: 1958, yearTo: 1985 }), 'classic Impala row gets the photo');
  assert.equal(carPhotoFor({ brandName: 'Chevrolet', model: 'Impala', body: 'sedan', yearFrom: 2007, yearTo: 2020 }), null, 'modern Impala row never shows the 1968 photo');
  const i10 = CAR_PHOTOS['hyundai-i10'];
  assert.equal(carPhotoFor({ brandName: 'Hyundai', model: 'i10', body: 'hatch', yearFrom: 1991, yearTo: 2004 }), null, '90s i10-era row never shows the 2020 photo');
  assert.ok(carPhotoFor({ brandName: 'Hyundai', model: 'i10', body: 'hatch', yearFrom: 2007, yearTo: 9999 }), 'current i10 row gets its photo');
  const niva = CAR_PHOTOS['lada-niva'];
  assert.equal(carPhotoFor({ brandName: 'Lada', model: 'Niva', body: 'sedan', yearFrom: 2007, yearTo: 9999 }), null, 'wrong body never shows a photo');
  assert.equal(carPhotoFor(null), null, 'no car, no photo');
}

/* 4. every credited photo maps onto at least one catalog row it can actually serve */
{
  for (const [slug, e] of Object.entries(CAR_PHOTOS)) {
    const serves = CARS_MEGA_CATALOG.some(c =>
      norm((c.brandName || c.brand) + ' ' + c.model) === slug &&
      c.body === e.body &&
      (!e.years || (c.yearFrom >= e.years[0] && c.yearTo <= e.years[1])));
    assert.ok(serves, slug + ': maps to a catalog row with matching body and years');
    const credit = carPhotoCreditText(e);
    assert.ok(credit.includes(e.license), slug + ': credit line carries the licence');
  }
}

console.log('w430 car photos: ok (' + photoFiles.length + ' photos, all credited, gated by body + years)');
