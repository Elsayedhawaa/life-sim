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

/* 1b. the generated module never drifts from its source of truth (credits.json) */
{
  for (const [slug, r] of Object.entries(credits)) {
    assert.ok(CAR_PHOTOS[slug], slug + ': present in carPhotos.js');
    assert.deepEqual(CAR_PHOTOS[slug].years, r.appliesToYears, slug + ': carPhotos.js years equal credits.json appliesToYears');
    assert.equal(CAR_PHOTOS[slug].generation, r.generation, slug + ': generation text equal');
    for (const [k, ck] of [['file', 'file'], ['author', 'author'], ['license', 'license'], ['pageUrl', 'pageUrl'], ['body', 'body']]) assert.equal(CAR_PHOTOS[slug][k], r[ck], slug + ': ' + k + ' equal');
  }
}

/* 2. no orphan files, no orphan credit rows, data module in step with credits */
{
  const credited = new Set(Object.values(credits).map(r => r.file));
  for (const f of photoFiles) assert.ok(credited.has(f), f + ': no orphan photo files');
  assert.deepEqual(Object.keys(CAR_PHOTOS).sort(), Object.keys(credits).sort(), 'carPhotos.js mirrors credits.json');
}

/* 3. carPhotoFor gates on body, row overlap and the game year against the recorded generation span */
{
  const row = (brandName, model, body, yearFrom, yearTo) => ({ brandName, model, body, yearFrom, yearTo });
  const show = (slug, car, year) => carPhotoFor(car, year);
  /* every multi-generation photo: [span] -> shown at the span edges, hidden one year outside */
  const cases = [
    ['hyundai-i10', row('Hyundai', 'i10', 'hatch', 2007, 9999), [2019, 9999]],
    ['kia-picanto', row('Kia', 'Picanto', 'hatch', 2007, 9999), [2017, 9999]],
    ['toyota-aygo', row('Toyota', 'Aygo', 'hatch', 2007, 9999), [2014, 2021]],
    ['renault-twingo', row('Renault', 'Twingo', 'hatch', 2007, 9999), [2007, 2014]],
    ['fiat-panda', row('Fiat', 'Panda', 'hatch', 2007, 9999), [2003, 2011]],
    ['lada-granta', row('Lada', 'Granta', 'sedan', 2011, 9999), [2018, 9999]],
    ['chevrolet-spark', row('Chevrolet', 'Spark', 'hatch', 2013, 2022), [2016, 2022]],
    ['fiat-punto', row('Fiat', 'Punto', 'hatch', 2007, 2018), [2009, 2012]],
    ['citroen-c-elysee', row('Citroën', 'C-Elysee', 'sedan', 2013, 9999), [2016, 9999]],
    ['chevrolet-impala', row('Chevrolet', 'Impala', 'sedan', 1958, 1985), [1958, 1985]]
  ];
  /* Logan: photo dropped (generation unverified as Logan III), so it stays a silhouette in every year */
  assert.ok(!CAR_PHOTOS['renault-logan'], 'no Logan photo');
  for (const [slug, car, span] of cases) {
    assert.deepEqual(CAR_PHOTOS[slug].years, span, slug + ': span recorded as the generation shown');
    const lo = Math.max(span[0], car.yearFrom), hi = Math.min(span[1], car.yearTo, 2100);
    assert.ok(show(slug, car, lo), slug + ': shown in its first year ' + lo);
    assert.ok(show(slug, car, hi), slug + ': shown in its last year ' + hi);
    if (span[0] > car.yearFrom) assert.equal(show(slug, car, span[0] - 1), null, slug + ': hidden one year before the generation (' + (span[0] - 1) + ')');
    if (span[1] < car.yearTo) assert.equal(show(slug, car, span[1] + 1), null, slug + ': hidden one year after the generation (' + (span[1] + 1) + ')');
  }
  assert.equal(carPhotoFor(row('Chevrolet', 'Impala', 'sedan', 2007, 2020), 2015), null, 'modern Impala row never shows the 1968 photo');
  assert.equal(carPhotoFor(row('Hyundai', 'i10', 'hatch', 1991, 2004), 2000), null, '90s i10-era row never shows the 2020 photo');
  assert.equal(carPhotoFor(row('Hyundai', 'i10', 'hatch', 2007, 9999), 2012), null, 'i10 in 2012 is a first/second-generation car: no 2020 photo');
  assert.ok(carPhotoFor(row('Hyundai', 'i10', 'hatch', 2007, 9999), 2024), 'i10 in 2024 gets its photo');
  assert.equal(carPhotoFor(row('Lada', 'Niva', 'sedan', 2007, 9999), 2024), null, 'wrong body never shows a photo');
  assert.equal(carPhotoFor(null), null, 'no car, no photo');
}

/* 4. every credited photo maps onto at least one catalog row it can actually serve */
{
  for (const [slug, e] of Object.entries(CAR_PHOTOS)) {
    const serves = CARS_MEGA_CATALOG.some(c =>
      norm((c.brandName || c.brand) + ' ' + c.model) === slug &&
      c.body === e.body &&
      (!e.years || (c.yearFrom <= e.years[1] && c.yearTo >= e.years[0])));
    assert.ok(serves, slug + ': maps to a catalog row with matching body and years');
    const credit = carPhotoCreditText(e);
    assert.ok(credit.includes(e.license), slug + ': credit line carries the licence');
  }
}

console.log('w430 car photos: ok (' + photoFiles.length + ' photos, all credited, gated by body + years)');
