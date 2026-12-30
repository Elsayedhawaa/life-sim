/* Weak6 slice C (2026-12-21): the land floor and the pre-existing non-gate
   reds, investigated one by one.
   Fixed in code: country-only-presentation. "Unspecified district" is the
   unknown-city record, but bannerFitsCity treated the placeholder as a real
   place, so a French or Swedish life with no named city lost its own country
   scene and dropped to the neutral modern-city picture. An unknown city now
   refuses nothing and falls back to the capital scene that a Paris or
   Stockholm life already gets, while a named other city (Lyon, Gothenburg)
   is still refused the capital picture.
   The other reds are stale judge pins against newer, gate-pinned behaviour,
   left untouched for Elsayed's ruling and locked here as the measured truth:
   - era-c1-land-below-built line 32: every UAE plot above 0.103x the city
     built rate. That denominator is the dearest compound in the city (Palm
     Jumeirah Frond Villas at 52,000 AED/m2 for Dubai), so an Al Warqa plot
     would need 4,821+ AED/m2 against its modelled range top of 1,633 and
     about half the built rate of its own district. The parity plots sit at
     roughly 0.15x their own district, inside the 0.10-0.175 derivation band
     the era-c1 comment records, and inside their modelled ranges.
   - w722 lines 21-22 and 55: the estate and funeral regexes name wording the
     probate and funeral lines no longer use (both still name the amount),
     and the student loan is driven in Egypt, which has no student-loan
     product (four-lives-a pins that refusal; the loan books in Britain).
   - v246-family-dismissal lines 87 and 113: the dismissal scene has three
     choices since weak4 added the smaller role on lower pay, which
     weak4-a-choice-text pins in the gate.
   - v246-lifestyle-preview was already green on the base. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { pickDynamicBanner } = await import('../src/ui/views.js');
const { bannerFitsCity } = await import('../src/ui/countryArt.js');
const { LAND_PLOTS, NEIGHBORHOODS_BY_COUNTRY, COMPOUNDS_BY_COUNTRY } = await import('../src/data/megaRealEstate.js');
const { bookNarrativeLoan, studentLoanOpen } = await import('../src/systems/narrativeLoans.js');
const F = await import('../src/systems/familyFortune.js');
const { livingBasketPreview } = await import('../src/systems/economyEngine.js');

/* --- country-only banner: unknown city keeps the country's own scene --- */
for (const [country, city, art] of [
  ['fra', 'Paris', 'autumn_park_boulevard_ink.jpg'],
  ['swe', 'Stockholm', 'sweden_stockholm_archipelago_ink.jpg'],
]) {
  const s = createNewLifeState({ country, seed: 23 });
  s.year = 2026;
  assert.equal(s.city, city, `The seeded ${country} life starts in ${city}.`);
  assert.equal(pickDynamicBanner(s, 'life'), art, `The ${city} Timeline wears its own picture.`);
  s.city = 'Unspecified district';
  assert.equal(pickDynamicBanner(s, 'life'), art,
    `The same ${country} life with an unspecified district keeps the country picture instead of dropping to the neutral modern city.`);
}
assert.equal(bannerFitsCity('autumn_park_boulevard_ink.jpg', 'Unspecified district'), true,
  'An unspecified district refuses no banner, because it names no place.');
assert.equal(bannerFitsCity('autumn_park_boulevard_ink.jpg', 'Lyon'), false,
  'The Paris boulevard still does not fit a named Lyon life.');
{
  const s = createNewLifeState({ country: 'fra', seed: 23 });
  s.year = 2026; s.city = 'Lyon';
  assert.notEqual(pickDynamicBanner(s, 'life'), 'autumn_park_boulevard_ink.jpg',
    'A Lyon life does not wear the Paris boulevard.');
  const g = createNewLifeState({ country: 'swe', seed: 23 });
  g.year = 2026; g.city = 'Gothenburg';
  assert.notEqual(pickDynamicBanner(g, 'life'), 'sweden_stockholm_archipelago_ink.jpg',
    'A Gothenburg life does not wear the Stockholm archipelago.');
}

/* --- UAE land: priced off its own district, inside its modelled range --- */
const cityMax = (country, city) => Math.max(0,
  ...(NEIGHBORHOODS_BY_COUNTRY[country] || []).filter(r => r.city === city).map(r => r.ppm2026 || 0),
  ...(COMPOUNDS_BY_COUNTRY[country] || []).filter(c => c.city === city).map(c => c.ppm2026 || 0));
assert.equal(cityMax('uae', 'Dubai'), 52000,
  'The Dubai built rate in the era-c1 test is the Palm Jumeirah Frond Villas compound at 52,000 AED per square metre.');
const uaeModelled = LAND_PLOTS.filter(p => p.country === 'uae' && p.modelled);
assert.equal(uaeModelled.length, 13, 'Thirteen UAE plots carry the modelled parity pricing.');
for (const p of uaeModelled) {
  assert.ok(p.ppm2026 >= p.ppmRange2026[0] && p.ppm2026 <= p.ppmRange2026[1],
    `${p.name} is charged ${p.ppm2026} AED per square metre, inside its modelled range ${p.ppmRange2026[0]} to ${p.ppmRange2026[1]}.`);
  assert.ok(p.ppm2026 / cityMax('uae', p.city) <= 0.2575,
    `${p.name} sits below the era-c1 ceiling against the dearest built rate in ${p.city}.`);
}
for (const [id, hood, ratio] of [
  ['land_uae_exp_0', 'Al Qasimia', 0.15],
  ['land_uae_exp_1', 'Al Rashidiya', 0.15],
  ['land_uae_w4_al_khalidiya', 'Al Khalidiyah', 0.15],
  ['land_uae_w4_dubai_marina', 'Dubai Marina', 0.17],
]) {
  const plot = LAND_PLOTS.find(p => p.id === id);
  const built = NEIGHBORHOODS_BY_COUNTRY.uae.find(r => r.name === hood).ppm2026;
  assert.ok(Math.abs(plot.ppm2026 / built - ratio) < 0.005,
    `${plot.name} at ${plot.ppm2026} is ${ratio} of the ${hood} built rate ${built}, inside the 0.10 to 0.175 land-share band.`);
}
{
  const warqa = LAND_PLOTS.find(p => p.id === 'land_uae_w4_al_warqa');
  assert.ok(0.103 * 0.9 * 52000 > warqa.ppmRange2026[1],
    'Meeting the era-c1 UAE floor in Dubai would price the Al Warqa plot above the top of its modelled range, which is why that pin needs a ruling rather than a reprice.');
}

/* --- student loan: no Egyptian product, a British one that names its sum --- */
{
  const egy = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(egy);
  egy.year = 2026; egy.player.age = 30; egy.money.cash = 0; egy.education.university = { id: 'u1' };
  assert.equal(studentLoanOpen(egy), false, 'Egypt has no student-loan product in 2026.');
  assert.equal(bookNarrativeLoan(egy, 'student', 5000).ok, false,
    'An Egyptian student loan is refused rather than booked.');
  assert.equal(egy.money.cash, 0, 'The refused Egyptian student loan pays out nothing.');

  const gbr = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(gbr);
  gbr.year = 2026; gbr.player.age = 30; gbr.money.cash = 0; gbr.education.university = { id: 'u1' };
  assert.equal(bookNarrativeLoan(gbr, 'student', 5000).ok, true, 'A British student loan books in 2026.');
  assert.equal(gbr.money.cash, 5000, 'The British student loan pays the 5,000 GBP out.');
  /* weak30-on-main repin 2026-12-30: exact sentence re-measured.
     Weak30-B replaced the flat 6%/60-payment student loan with
     per-country repayment systems: bookNarrativeLoan
     (src/systems/narrativeLoans.js) now takes studentLoanTerms /
     studentLoanTermsWords (src/systems/studentLoanRepayment.js),
     and a 2026 British loan is UK Plan 5 income-contingent
     (9% above 25,000 GBP, 4.5% modelled interest, write-off
     modelled at 30 years), so the journal line names those terms
     whole instead of the old fixed schedule. */
  assert.equal(String(gbr.journal[0].text),
    'You took 5,000 GBP as a student loan. UK Plan 5 income-contingent loan (modelled; write-off modelled at 30 years): you repay 9% of income above 25,000 GBP a year (modelled threshold), nothing while you study or earn under it, interest 4.5% a year (modelled), and whatever is left is written off after 30 years of repayment. Payments and interest wait while you are enrolled in this degree, then start after you leave it.',
    'The student loan journal line names the amount and the whole UK Plan 5 income-contingent terms exactly.');
}

/* --- family dismissal: three choices, the third a smaller role --- */
{
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1971, familyTier: 'very_wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1995; S.month = 3; S.player.age = 24;
  const f = F.ensureFamilyFortune(S);
  f.placeOffer = { kind: 'full', year: 1995 };
  assert.ok(F.resolvePlace(S, true).taken, 'The family post is taken.');
  const scene = F.buildFamilyDismissalScene(S);
  assert.deepEqual(scene.choices.map(c => c.label),
    ['Accept it and clear your desk', 'Ask for one more chance', 'Take a smaller role on lower pay'],
    'The family dismissal offers accepting, asking for one more chance, or taking a smaller role on lower pay.');
  const rebuilt = F.restoreKeysScene(S, { key: 'family_dismissal' });
  assert.equal(rebuilt.choices.length, 3,
    'A saved family dismissal scene restores after reload with all three choices.');
}

/* --- lifestyle preview: already green on the base, kept honest here --- */
{
  const S = createNewLifeState({ seed: 5, country: 'gbr', birthYear: 1965, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1989; S.month = 10; S.player.age = 24;
  assert.ok(livingBasketPreview(S, 'frugal') < livingBasketPreview(S, 'lavish'),
    'The lavish living basket costs more than the frugal one in the same month.');
}

console.log('weak6-c ok: unknown-city banner fixed; UAE land, student loan and family dismissal pins measured against the newer gate behaviour.');
