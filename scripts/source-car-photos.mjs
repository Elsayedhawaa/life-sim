// w430 — source free-licensed car photos from Wikimedia Commons.
//
// Rules enforced here, per main's brief:
//  - exact model only: the file title must name the brand and the model, and
//    must not be a variant we did not ask for (Sport, Abarth, Rally, pickup
//    when we want a sedan, etc.). A near-match is rejected, not substituted.
//  - free licences only: public domain, CC0, CC BY, CC BY-SA. Anything NC, ND
//    or unlicensed is rejected.
//  - every accepted file records author, licence, licence URL and the Commons
//    file page in assets/cars/credits.json.
//
// Usage: node scripts/source-car-photos.mjs [--limit N] [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const UA = 'WorldLifeGame/1.0 (free-licence car photos for an offline life-sim)';
const OUT_DIR = 'assets/cars';
const CREDITS = path.join(OUT_DIR, 'credits.json');

// Batch 1: the cheapest cars a new life sees in 1975/1990/2005/2015/2024.
const BATCH = [
  ['Fiat', '128'], ['Fiat', '127'], ['Volkswagen', 'Beetle'], ['Toyota', 'Corona'],
  ['Peugeot', '404'], ['Renault', '12'], ['Peugeot', '304'], ['Peugeot', '504'],
  ['Chevrolet', 'Impala'], ['Opel', 'Rekord'], ['Lada', '2101'], ['Opel', 'Kadett C'],
  ['Citroën', 'DS'], ['Volkswagen', 'Golf Mk1'], ['Lada', '2107'], ['Volkswagen', 'Beetle Classic'],
  ['Hyundai', 'Excel'], ['El Nasr Automotive', 'Nasr 128'], ['El Nasr Automotive', 'Nasr Polonez'],
  ['Chevrolet', 'Caprice'], ['Lada', 'Samara'], ['Škoda', 'Favorit 135'], ['Volkswagen', 'Golf Mk2'],
  ['El Nasr Automotive', 'Nasr Shahin 1400'], ['Fiat', 'Palio'], ['Chevrolet', 'Cavalier'],
  ['Fiat', 'Punto Sporting'], ['Hyundai', 'Matrix'], ['Kia', 'Spectra'], ['Nissan', 'Sunny N16'],
  ['Honda', 'Stream'], ['Honda', 'Element'], ['Lada', 'Granta'], ['Renault', 'Twingo'],
  ['Suzuki', 'Celerio'], ['Lada', 'Niva'], ['Hyundai', 'i10'], ['Mitsubishi', 'Mirage'],
  ['Renault', 'Logan'], ['Fiat', 'Panda'], ['Toyota', 'Aygo'], ['Kia', 'Picanto'],
  ['Mitsubishi', 'Attrage'], ['Chevrolet', 'Spark'], ['Citroën', 'C-Elysee'], ['Fiat', 'Punto'],
  ['Chery', 'eQ1'], ['Renault', 'Twingo Hybrid Touring'],
];

// words that mean "this is a different car than the one we asked for"
const VARIANT_REJECT = /\b(sport|sporting|abarth|rally|race|racing|cup|trophy|police|taxi|ambulance|fire|crash|wreck|junkyard|interior|dashboard|radio|climate|door|trim|panel|badge|emblem|wordmark|logo|grille|headlight|taillight|gauge|odometer|steering|seat|close-?up|detail|instrument|engine)\b/;
const NON_PHOTO = /\.(svg|png|gif|webp|tif|tiff|pdf)$/i; // a logo file is not a photo of the car
// a scenic shot puts the car too small in frame; deprioritised, not banned
const SCENIC = /\b(mountain|landscape|scenic|panorama|coast|beach|forest|sunset|view)\b/;
// body words that contradict the catalog body: a sedan card must not show a coupe.
// Tested against the accent-stripped, lowercased title, so "Coupé" and "Coupe"
// both count, and wagon synonyms in other languages (Break, Turnier, Kombi,
// Karavan, Variant) count as wagon.
const BODY_WORDS = {
  sedan: /\b(coupe|cabrio|cabriolet|convertible|roadster|wagon|estate|touring|avant|break|turnier|kombi|karavan|variant|pickup|truck|van|minivan|suv|hatchback|hatch)\b/,
  hatch: /\b(coupe|cabrio|cabriolet|convertible|roadster|pickup|truck|van|minivan|suv)\b/,
  suv: /\b(sedan|saloon|limousine|coupe|cabrio|cabriolet|convertible|roadster|pickup|truck|hatchback|hatch)\b/,
  wagon: /\b(sedan|saloon|limousine|coupe|cabrio|convertible|roadster|pickup|truck|hatchback|hatch)\b/,
  pickup: /\b(sedan|saloon|limousine|coupe|cabrio|convertible|roadster|hatchback|hatch|wagon|estate|suv)\b/,
  coupe: /\b(sedan|saloon|limousine|wagon|estate|pickup|truck|van|minivan|suv|hatchback|hatch)\b/,
  cabrio: /\b(sedan|saloon|limousine|wagon|estate|pickup|truck|van|minivan|suv|hatchback|hatch|coupe)\b/,
  minivan: /\b(sedan|saloon|limousine|coupe|cabrio|convertible|pickup|truck|hatchback|hatch|suv)\b/,
  van: /\b(sedan|saloon|limousine|coupe|cabrio|convertible|pickup|hatchback|hatch|suv|wagon|estate)\b/,
  cross: /\b(sedan|saloon|limousine|coupe|cabrio|convertible|pickup|truck|van|minivan)\b/,
};
function catalogBody(brand, model) {
  const row = CARS_MEGA_CATALOG.find(c => norm(c.brandName || c.brand) === norm(brand) && norm(c.model) === norm(model));
  return row?.body || null;
}
const LICENSE_RANK = [
  [/^(public domain|pd)\b/i, 3, 'Public domain'],
  [/^cc0/i, 3, 'CC0'],
  [/^cc[ -]?by[ -]?sa/i, 1, null],
  [/^cc[ -]?by\b/i, 2, null],
];
const stripHtml = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function api(url, attempt = 1) {
  const raw = execFileSync('curl', ['-s', '-A', UA, url], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (/^You are making too many requests/i.test(raw.trim()) || !raw.trim().startsWith('{')) {
    if (attempt > 3) throw new Error('Commons API rate limit persisted: ' + raw.slice(0, 80));
    const wait = 4000 * attempt; // 4s, 8s, 12s
    execFileSync('sleep', [String(wait / 1000)]);
    return api(url, attempt + 1);
  }
  return JSON.parse(raw);
}
function slugify(brand, model) {
  return norm(`${brand} ${model}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function licenseInfo(short) {
  for (const [re, rank, canon] of LICENSE_RANK) {
    if (re.test(short)) {
      if (/nc\b|-nc|_nc/i.test(short) || /\bnd\b|-nd/i.test(short)) return null;
      return { rank, name: canon || short };
    }
  }
  return null;
}

function candidates(brand, model, body) {
  const bodyReject = body ? BODY_WORDS[body] : null;
  const q = encodeURIComponent(`${brand} ${model}`);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=14&gsrsearch=${q}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=960`;
  const data = api(url);
  const pages = data?.query?.pages || {};
  const wantBrand = norm(brand).split(/[\s-]+/)[0];
  const modelTokens = norm(model).replace(/mk(\d)/g, 'mk$1').split(/[\s-]+/).filter(Boolean);
  const out = [];
  for (const p of Object.values(pages)) {
    const title = p.title || '';
    const t = norm(title);
    if (NON_PHOTO.test(title)) continue;
    if (!t.includes(wantBrand)) continue;
    if (!modelTokens.every(tok => t.includes(tok))) continue;
    if (VARIANT_REJECT.test(t) && !VARIANT_REJECT.test(norm(model))) continue;
    if (/classic/i.test(model) && /new beetle|rsi/.test(t)) continue; // classic Beetle is the 1938-2003 car
    if (bodyReject && bodyReject.test(t)) continue;
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    const md = ii.extmetadata || {};
    const short = stripHtml(md.LicenseShortName?.value || '');
    const lic = licenseInfo(short);
    if (!lic) continue;
    if (!(ii.width > ii.height)) continue; // landscape only, cards are 16:9
    const yearBonus = /\b(19|20)\d\d\b/.test(title) ? 1 : 0;
    const exactBonus = t.includes(norm(model)) ? 1 : 0;
    const scenicPenalty = SCENIC.test(t) ? 3 : 0;
    out.push({
      title: p.title,
      pageUrl: ii.descriptionurl,
      thumbUrl: ii.thumburl,
      width: ii.width, height: ii.height,
      license: lic.name, licenseRank: lic.rank,
      author: stripHtml(md.Artist?.value || 'Unknown'),
      licenseUrl: md.LicenseUrl?.value || '',
      score: lic.rank * 10 + yearBonus + exactBonus - scenicPenalty,
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

const limitArg = process.argv.indexOf('--limit');
const limit = limitArg > -1 ? Number(process.argv[limitArg + 1]) : BATCH.length;
const dry = process.argv.includes('--dry');
// CAR_SKIP="slug:1,other-slug:2" — take the Nth candidate for a model whose first
// pick failed visual review (interior shot, wrong body, badge close-up).
const SKIP = Object.fromEntries((process.env.CAR_SKIP || '').split(',').filter(Boolean).map(pair => {
  const [s, n] = pair.split(':');
  return [s.trim(), Number(n) || 0];
}));
const skipFor = slug => SKIP[slug] || 0;
fs.mkdirSync(OUT_DIR, { recursive: true });
const credits = fs.existsSync(CREDITS) ? JSON.parse(fs.readFileSync(CREDITS, 'utf8')) : {};
const report = [];

for (const [brand, model] of BATCH.slice(0, limit)) {
  const slug = slugify(brand, model);
  if (!dry && credits[slug] && fs.existsSync(path.join(OUT_DIR, credits[slug].file))) {
    report.push({ brand, model, slug, body: credits[slug].body, status: 'saved', title: credits[slug].commonsTitle, license: credits[slug].license, author: credits[slug].author });
    continue; // resume: already sourced in an earlier pass
  }
  execFileSync('sleep', ['1.5']); // be a good Commons citizen
  const body = catalogBody(brand, model);
  const cands = candidates(brand, model, body);
  if (!cands.length) { report.push({ brand, model, slug, status: 'no-free-photo' }); continue; }
  const best = cands[Math.min(skipFor(slug), cands.length - 1)];
  if (dry) { report.push({ brand, model, slug, body, status: 'saved', title: best.title, license: best.license, author: best.author }); continue; }
  const file = `${slug}-w640.jpg`;
  const raw = `/tmp/carphoto-${slug}.jpg`;
  execFileSync('curl', ['-s', '-A', UA, '-o', raw, best.thumbUrl], { maxBuffer: 32 * 1024 * 1024 });
  execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('${raw}').convert('RGB')
W,H = im.size
target = 16/9
if W/H > target:
    w = int(H*target); im = im.crop(((W-w)//2, 0, (W-w)//2+w, H))
else:
    h = int(W/target); im = im.crop((0, (H-h)//2, W, (H-h)//2+h))
im = im.resize((640,360), Image.LANCZOS)
im.save('${OUT_DIR}/${file}', 'JPEG', quality=72, optimize=True, progressive=True)
`], { stdio: 'inherit' });
  credits[slug] = {
    brand, model, body, file,
    commonsTitle: best.title, pageUrl: best.pageUrl,
    author: best.author, license: best.license, licenseUrl: best.licenseUrl,
    retrieved: new Date().toISOString().slice(0, 10),
    alternatives: cands.slice(1, 4).map(c => ({ title: c.title, license: c.license })),
  };
  report.push({ brand, model, slug, body, status: 'saved', title: best.title, license: best.license, author: best.author });
  fs.writeFileSync(CREDITS, JSON.stringify(credits, null, 1) + '\n'); // durable: a kill mid-run keeps what landed
  console.log(`OK   ${brand} ${model}  <- ${best.title}  [${best.license}]`);
}
if (!dry) fs.writeFileSync(CREDITS, JSON.stringify(credits, null, 1) + '\n');
const saved = report.filter(r => r.status === 'saved').length;
console.log(`\n${saved} saved, ${report.filter(r => r.status === 'no-free-photo').length} without a free photo`);
for (const r of report.filter(r => r.status !== 'saved')) console.log(`MISS ${r.brand} ${r.model}`);
fs.writeFileSync('/tmp/car-photo-report.json', JSON.stringify(report, null, 1));
