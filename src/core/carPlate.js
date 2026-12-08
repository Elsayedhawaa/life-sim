/* Phase 5 consolidation: plate issuing moved down from ui/carDocuments so
   core/schema no longer imports a UI file to register a car. Same seed,
   same plate. Leaf module: imports nothing. */

export function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const DIGITS = '0123456789';

/* A plate is issued once, from the car's own id, in the country's own shape. Where the country prints a second
   script on its plates, the same seed produces that line too, so the two lines always describe one plate. */
const AR_DIGITS = ['\u0660', '\u0661', '\u0662', '\u0663', '\u0664', '\u0665', '\u0666', '\u0667', '\u0668', '\u0669'];
/* Egypt prints Arabic letters with the Latin ones, and only a fixed set of pairs is used (Wikipedia, Vehicle
   registration plates of Egypt, quoting the traffic department's letter set). An Egyptian plate therefore draws its
   Latin letters from these 17 only, so every letter on it has an Arabic counterpart. */
const EGY_LETTERS = 'ABGDRSCTEFKLMNHWY';
const EGY_ARABIC = { A: '\u0623', B: '\u0628', G: '\u062c', D: '\u062f', R: '\u0631', S: '\u0633', C: '\u0635', T: '\u0637', E: '\u0639', F: '\u0641', K: '\u0642', L: '\u0644', M: '\u0645', N: '\u0646', H: '\u0647\u0640', W: '\u0648', Y: '\u06cc' };

export function plateParts(country, seed) {
  const spec = PLATE_SPECS[country] || PLATE_SPECS.default;
  const pool = spec.pool || LETTERS;
  let n = hash32(String(country) + '|' + String(seed));
  let letters = '', digits = '';
  for (let i = 0; i < spec.letters; i++) { letters += pool[n % pool.length]; n = Math.floor(n / pool.length) + 7; }
  for (let i = 0; i < spec.digits; i++) { digits += DIGITS[n % DIGITS.length]; n = Math.floor(n / DIGITS.length) + 3; }
  const latin = spec.order === 'digits-first' ? `${digits} ${letters}` : `${letters} ${digits}`;
  let second = null;
  if (spec.script2) {
    const l2 = [...letters].map(ch => spec.script2.letters[ch] || '').filter(Boolean).join(' ');
    const d2 = [...digits].map(ch => spec.script2.digits[Number(ch)]).join('');
    second = { letters: l2, digits: d2 };
  }
  return { latin, second, spec };
}

export function plateFor(country, seed) { return plateParts(country, seed).latin; }

/* The second script printed on the plate, or null where the country prints only one. */
export function plateSecondLine(country, seed) { return plateParts(country, seed).second; }

/* The shape of a plate by country: letters then digits, how many of each, and the note printed under it. */
export const PLATE_SPECS = {
  /* Egypt: four digits and three letters for a governorate plate, digits on the left, with the Arabic line above. */
  egy: { letters: 3, digits: 4, order: 'digits-first', pool: EGY_LETTERS, note: 'Private passenger plate', script2: { letters: EGY_ARABIC, digits: AR_DIGITS } },
  jpn: { letters: 2, digits: 4, order: 'digits-first', note: 'Private use, 3-series plate' },
  gbr: { letters: 2, digits: 4, order: 'letters-first', note: 'Current series, rear plate' },
  ind: { letters: 2, digits: 4, order: 'letters-first', note: 'State series plate' },
  default: { letters: 3, digits: 4, order: 'letters-first', note: 'Private plate' }
};

