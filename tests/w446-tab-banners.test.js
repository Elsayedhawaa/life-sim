// w446: the Education, People and Finance tabs must not wear the country street scene that
// belongs to the Timeline, and must not repeat each other's picture for the same moment.
// (Reported: a US save showed the same Chicago brownstone on Education, People and Finance.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { pickDynamicBanner, COUNTRY_SCENES } = await import('../src/ui/views.js');
const { bannerFitsCountry, MED_PLACES } = await import('../src/ui/countryArt.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const artDir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'assets', 'banners');
const exists = f => fs.existsSync(path.join(artDir, f));
/* The two campus pictures draw Mediterranean and Gulf courtyards; the two People pictures draw a mashrabiya
   courtyard and a Tuscan villa. A save outside those countries must never be given one. */
const CAMPUS = ['graduation_ceremony_ink.jpg', 'uni_campus_courtyard_ink.jpg'];
const MENA_PEOPLE = ['family_kinship_ink.jpg', 'life_stages_ink.jpg'];
/* v446 follow-up: era rule and tie-break flip. On a Work/Education collision, a year up to 1985 never gets the modern city,
   and over consecutive turns of a modern save both Work pictures appear. */
for (const c of COUNTRY_IDS) {
  const seen = new Set();
  for (let turn = 0; turn < 40; turn++) for (const year of [1950, 1985, 2010]) {
    const S = { country: c, turn, month: 1 + turn % 12, year, seed: 5, player: { age: 40 }, education: { degrees: [], university: null }, career: {}, housing: {}, legal: {}, money: {} };
    const edu = pickDynamicBanner(S, 'education');
    for (const sub of ['', 'jobs', 'ventures', 'gigs', 'boards']) {
      const w = pickDynamicBanner(S, 'work', sub);
      if (year <= 1985) assert.notEqual(w, 'era_modern_city_ink.jpg', `${c} ${year} work/${sub} shows the modern city`);
      if (year === 2010 && sub === '' && w !== edu) seen.add(w);
    }
  }
}
let flipSeen = 0;
for (const c of COUNTRY_IDS) {
  const picks = new Set();
  for (let turn = 100; turn < 130; turn++) {
    const S = { country: c, turn, month: 1 + (turn % 12), year: 2010, seed: 5, player: { age: 40 }, education: { degrees: [], university: null }, career: {}, housing: {}, legal: {}, money: {} };
    if (pickDynamicBanner(S, 'work', 'jobs') === pickDynamicBanner(S, 'education')) continue;
    picks.add(pickDynamicBanner(S, 'work', 'jobs'));
  }
  if (picks.size > 1) flipSeen++;
}
assert.ok(flipSeen >= 1, 'work picture never rotates across consecutive turns');
/* The modern city can only come from the collision tie-break, which keys on turn alone: it must appear on odd turns only, and it must appear. */
let modernSeen = 0;
for (const c of COUNTRY_IDS) for (let turn = 0; turn < 120; turn++) for (const sub of ['', 'jobs', 'ventures', 'gigs', 'boards']) {
  const S = { country: c, turn, month: 1 + (turn % 12), year: 2010, seed: 5, player: { age: 40 }, education: { degrees: [], university: null }, career: {}, housing: {}, legal: {}, money: {} };
  if (pickDynamicBanner(S, 'work', sub) === 'era_modern_city_ink.jpg') { assert.equal(turn % 2, 1, `${c} turn ${turn} work/${sub}: modern city on an even turn, the tie-break is not keyed on turn`); modernSeen++; }
}
assert.ok(modernSeen > 20, `modern city never used by the tie-break (${modernSeen})`);
let n = 0, pairs = 0, med = 0, other = 0, workCases = 0, workMissing = 0;
for (const c of COUNTRY_IDS) for (let turn = 0; turn < 120; turn++) for (const age of [20, 40]) {
  const S = { country: c, turn, month: 1 + turn % 12, year: 2000 + (turn % 27), seed: 3 + turn, player: { age }, education: { degrees: turn % 2 ? ['x'] : [], university: turn % 3 ? 'u' : null }, career: {}, housing: {}, legal: {}, money: {} };
  const own = COUNTRY_SCENES[c] && COUNTRY_SCENES[c].scene;
  const edu = pickDynamicBanner(S, 'education'), peo = pickDynamicBanner(S, 'people', 'circle'), fin = pickDynamicBanner(S, 'finance', '');
  for (const [name, f] of [['education', edu], ['people', peo], ['finance', fin]]) {
    if (own) assert.notEqual(f, own, `${c} ${name} shows the Timeline street scene ${own} (turn ${turn})`);
    assert.ok(exists(f), `${c} ${name} points at a missing picture ${f} (turn ${turn})`);
    assert.ok(bannerFitsCountry(f, c), `${c} ${name} shows ${f}, which is tagged to another country (turn ${turn})`);
    n++;
  }
  /* v445 follow-up (reviewer: the degree/campus asserts were missing, so a mutation survived): on the countries
     the campus art fits, a save with a degree wears the graduation courtyard and one without wears the campus. */
  if (MED_PLACES.includes(c)) {
    const want = S.education.degrees.length ? 'graduation_ceremony_ink.jpg' : 'uni_campus_courtyard_ink.jpg';
    assert.equal(edu, want, `${c} turn ${turn}: Education should be ${want}, got ${edu}`);
    med++;
  } else {
    /* Everywhere else there is no campus art: the study shelf stands in, and no Mediterranean or MENA picture appears. */
    assert.equal(edu, 'career_enterprise_ink.jpg', `${c} turn ${turn}: Education has no campus art, expected the study shelf, got ${edu}`);
    assert.ok(!MENA_PEOPLE.includes(peo), `${c} turn ${turn}: People shows ${peo}, a Middle Eastern or Tuscan picture`);
    other++;
  }
  /* v446 (reviewer item 1): Work (every sub tab) never matches Education for the same country and moment. */
  for (const sub of ['', 'jobs', 'ventures', 'gigs', 'boards']) {
    const w = pickDynamicBanner(S, 'work', sub);
    assert.notEqual(w, edu, `${c} turn ${turn} age ${age} work/${sub} shows the Education picture ${edu}`);
    assert.ok(exists(w) && bannerFitsCountry(w, c), `${c} work/${sub} picture ${w} missing or mis-tagged`);
    workCases++;
  }
  // the three tabs must not be the same picture as each other on a country that has a street scene
  if (own) { assert.ok(!(edu === peo && peo === fin), `${c} turn ${turn}: all three tabs share ${edu}`); assert.notEqual(edu, peo, `${c} turn ${turn}: Education and People share ${edu}`); assert.notEqual(peo, fin, `${c} turn ${turn}: People and Finance share ${peo}`); assert.notEqual(edu, fin, `${c} turn ${turn}: Education and Finance share ${edu}`); pairs++; }
}
assert.ok(n > 1500 && pairs > 500, `exercised ${n} banners, ${pairs} country-scene cases`);
assert.ok(workCases > 10000, `exercised ${workCases} work cases`);
assert.ok(med > 200 && other > 800, `exercised ${med} Mediterranean campus cases and ${other} no-campus cases`);
/* Tag honesty (reviewer item 2): the countries the reviewer named must refuse these pictures, or the tag rule is a lie. */
for (const [f, refused] of [
  ['uni_campus_courtyard_ink.jpg', ['deu', 'jpn', 'swe', 'can', 'gbr', 'usa']],
  ['graduation_ceremony_ink.jpg', ['deu', 'jpn', 'swe', 'can', 'gbr', 'usa']],
  ['family_kinship_ink.jpg', ['usa', 'jpn', 'deu', 'swe', 'can', 'gbr', 'ita', 'fra']],
  ['life_stages_ink.jpg', ['usa', 'jpn', 'deu', 'swe', 'can', 'gbr']]
]) for (const c of refused) assert.ok(!bannerFitsCountry(f, c), `${f} must not fit ${c}, the tag rule says it does`);
console.log(`w446 tab banners: ok (${n} banners, ${pairs} street-scene cases, ${med} campus-fitting, ${other} no-campus)`);
