/* Playtest bugs slice D: city art, hospital cities, portrait age and style.
   Every assertion is a whole sentence about what the player sees. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { bannerFitsCity, bannerFitsCountry, cityBannerFor } = await import('../src/ui/countryArt.js');
const { getHospitalsFor, hospitalNameWithPlace } = await import('../src/data/institutions.js');
const { resolveInkPortraitFile, renderPortraitSvg, INK_PORTRAIT_ARCHETYPES, inkArchetypeFits } = await import('../src/ui/portraits.js');
const { customizePlayerAppearance } = await import('../src/systems/completeLifeSystems.js');

function life(country, city, age = 12, gender = 'f') {
  const S = createNewLifeState({ country, city, seed: 9, gender });
  ensureExtendedState(S);
  S.city = city; S.year = 2026; S.player.age = age; S.player.gender = gender;
  return S;
}

/* --- City art --- */
const WRONG_FOR_ALEXANDRIA = ['passport_world_ink.jpg', 'city_gulf_skyline.jpg', 'uae_city_neighborhood_ink.jpg',
  'autumn_park_boulevard_ink.jpg', 'city_europe_west.jpg', 'city_mena_cairo.jpg', 'cairo_nile_felucca_ink.jpg'];
const SECTIONS = [['life', ''], ['people', 'circle'], ['people', 'marriage'], ['people', 'children'],
  ['education', ''], ['work', ''], ['finance', ''], ['lifestyle', 'pets'], ['lifestyle', 'appearance'],
  ['lifestyle', 'shop'], ['lifestyle', 'travel'], ['lifestyle', 'medical'], ['world', ''], ['world', 'gulf'],
  ['world', 'global'], ['realestate', 'compounds']];
for (let turn = 0; turn < 80; turn++) {
  const S = life('egy', 'Alexandria');
  S.turn = turn; S.month = 1 + turn % 12;
  for (const [section, sub] of SECTIONS) {
    const file = v.pickDynamicBanner(S, section, sub);
    assert.ok(!WRONG_FOR_ALEXANDRIA.includes(file),
      `An Alexandria life never wears another city's landmark banner, but ${section}/${sub} on turn ${turn} showed ${file}.`);
    assert.ok(bannerFitsCountry(file, 'egy') && bannerFitsCity(file, 'Alexandria'),
      `Every Alexandria banner fits Egypt and Alexandria, but ${section}/${sub} on turn ${turn} showed ${file}.`);
  }
}
assert.equal(v.pickDynamicBanner(life('egy', 'Alexandria'), 'life'),
  'egypt_apartment_evening_ink.jpg',
  'The Alexandria Timeline opens on a neutral Egyptian home, not on Cairo.');
assert.ok(v.renderStorybookHeroHtml(life('egy', 'Alexandria')).includes('alexandria_neighborhood_ink.jpg'),
  'The Alexandria chapter hero shows the Alexandria street.');
assert.ok(!v.renderNavTabsHtml(life('egy', 'Alexandria', 30), 'life').includes('passport_world_ink.jpg'),
  'The Passport nav tile no longer shows the Burj Khalifa collage to an Alexandria life.');
assert.equal(cityBannerFor('Alexandria'), 'alexandria_neighborhood_ink.jpg',
  'Alexandria has its own city picture on the record.');
assert.equal(bannerFitsCity('autumn_park_boulevard_ink.jpg', 'Lyon'), false,
  'The Paris boulevard does not fit a Lyon life.');
assert.equal(bannerFitsCity('city_gulf_skyline.jpg', 'Abu Dhabi'), false,
  'The Dubai marina skyline does not fit an Abu Dhabi life.');
assert.equal(bannerFitsCountry('passport_world_ink.jpg', 'uae'), false,
  'The landmark collage fits no country, not even the country of one landmark in it.');
for (const [country, city, wrong] of [
  ['fra', 'Lyon', 'autumn_park_boulevard_ink.jpg'],
  ['uae', 'Abu Dhabi', 'city_gulf_skyline.jpg'],
  ['sau', 'Jeddah', 'city_gulf_skyline.jpg'],
  ['tur', 'Ankara', 'turkey_istanbul_bosphorus_ink.jpg'],
  ['swe', 'Gothenburg', 'sweden_stockholm_archipelago_ink.jpg'],
  ['gbr', 'Manchester', 'city_europe_west.jpg'],
  ['egy', 'Mansoura', 'city_mena_cairo.jpg']
]) {
  for (let turn = 0; turn < 40; turn++) {
    const S = life(country, city, 30);
    S.turn = turn; S.month = 1 + turn % 12;
    for (const [section, sub] of SECTIONS) {
      assert.notEqual(v.pickDynamicBanner(S, section, sub), wrong,
        `A ${city} life never wears the ${wrong} banner, but ${section}/${sub} on turn ${turn} showed it.`);
    }
  }
}

/* --- Hospitals by city --- */
const alexHospitals = getHospitalsFor('egy', 2026, 'Alexandria');
assert.equal(hospitalNameWithPlace(alexHospitals.find(h => h.sector === 'public'), 'Alexandria'),
  'Nasser Institute Hospital, Cairo (referral from Alexandria)',
  'The Alexandria public hospital button names Cairo as a referral, not as a local hospital.');
assert.equal(hospitalNameWithPlace(alexHospitals.find(h => h.sector === 'private'), 'Alexandria'),
  'Dar Al Fouad Hospital, 6th of October City (referral from Alexandria)',
  'The Alexandria private specialist button names 6th of October City as a referral.');
const alexMedical = v.renderMedicalAndSurgeriesSubtabHtml(life('egy', 'Alexandria', 0));
assert.ok(alexMedical.includes('No hospital in Alexandria is listed yet, so the named hospitals here are referrals in other cities, not in Alexandria.'),
  'The Medical tab tells an Alexandria child plainly that the named hospitals are referrals in other cities.');
assert.ok(alexMedical.includes('Public Hospital — Nasser Institute Hospital, Cairo (referral from Alexandria)'),
  'The Medical tab public button carries the referral city in full.');
const jeddahHospitals = getHospitalsFor('sau', 2026, 'Jeddah');
assert.equal(hospitalNameWithPlace(jeddahHospitals.find(h => h.sector === 'private'), 'Jeddah'),
  'Saudi German Hospital',
  'A Jeddah life is offered the Jeddah private hospital first, with no referral label.');
assert.equal(hospitalNameWithPlace(jeddahHospitals.find(h => h.sector === 'public'), 'Jeddah'),
  'King Khalid University Hospital, Riyadh (referral from Jeddah)',
  'A Jeddah life sees the Riyadh public hospital labelled as a referral.');
const abuDhabiHospitals = getHospitalsFor('uae', 2026, 'Abu Dhabi');
assert.equal(abuDhabiHospitals.find(h => h.sector === 'public').city, 'Abu Dhabi',
  'An Abu Dhabi life is offered an Abu Dhabi public hospital before any Dubai one.');
assert.equal(hospitalNameWithPlace(getHospitalsFor('egy', 2026, 'Cairo').find(h => h.sector === 'private'), 'Cairo'),
  'Dar Al Fouad Hospital',
  'A Cairo life sees Dar Al Fouad as a local Greater Cairo hospital, with no referral label.');

/* --- Portraits: age, sex and continuity of the chosen style --- */
const girl = (age, appearance = {}) => ({ id: 'player', firstName: 'A', gender: 'f', age, nationality: 'egy', alive: true, appearance: { seed: 5, ...appearance } });
const boy = (age, appearance = {}) => ({ id: 'player', firstName: 'A', gender: 'm', age, nationality: 'sau', alive: true, appearance: { seed: 5, ...appearance } });
assert.equal(resolveInkPortraitFile(girl(5, { inkArchetype: 'p_young_woman' })), 'p_child_girl.jpg',
  'A five-year-old is a child in her portrait even when an adult drawing is on her record.');
assert.equal(resolveInkPortraitFile(girl(12, { inkArchetype: 'p_young_woman' })), 'p_child_girl.jpg',
  'A twelve-year-old is not an adult woman in her portrait.');
assert.equal(resolveInkPortraitFile(girl(25, { inkArchetype: 'p_young_woman' })), 'p_young_woman.jpg',
  'The chosen adult drawing returns when the player is old enough for it.');
assert.equal(resolveInkPortraitFile(boy(12, { inkArchetype: 'p_ym_beard_exec' })), 'p_child_boy.jpg',
  'A twelve-year-old boy is never the bearded executive in his portrait.');
for (const age of [12, 13, 16, 18]) {
  const person = girl(age, { wearsHijab: true, headwearMode: 'hijab', inkArchetype: 'p_woman_hijab' });
  const file = resolveInkPortraitFile(person);
  assert.ok(file === null || /hijab/.test(file),
    `A girl who wears hijab stays covered at ${age}, but her portrait was ${file}.`);
  assert.ok(!renderPortraitSvg(person, 64).includes('p_teen_girl.jpg'),
    `The rendered portrait at ${age} never swaps a hijab girl to the uncovered teenage plate.`);
}
assert.equal(resolveInkPortraitFile(girl(50, { wearsHijab: true })), 'p_mw_hijab_mother.jpg',
  'A woman who wears hijab is still covered in the mature portrait band.');
assert.equal(resolveInkPortraitFile(girl(50, { wearsHijab: false, headwearMode: 'none' })), 'p_mature_woman.jpg',
  'A woman who does not wear hijab is not given a hijab portrait at fifty.');
assert.ok(['p_man_shemagh.jpg', 'p_gulf_businessman.jpg'].includes(resolveInkPortraitFile(boy(50, { wearsGulfAttire: true }))),
  'A man who wears Gulf headwear keeps a covered portrait in the mature band.');
assert.equal(resolveInkPortraitFile(girl(20)), resolveInkPortraitFile(girl(40)),
  'The same woman keeps the same portrait face from twenty to forty.');
for (const ia of INK_PORTRAIT_ARCHETYPES) {
  if (ia.id === 'auto') continue;
  assert.ok(ia.gender === 'm' || ia.gender === 'f',
    `Every portrait drawing says whose it is, but ${ia.id} names no sex.`);
  assert.equal(inkArchetypeFits(ia, girl(12)), ia.id === 'p_teen_girl',
    `The picker offers a twelve-year-old girl only her own drawing, but ${ia.id} broke that rule.`);
}
const picker12 = v.renderLifestyleTabHtml(life('egy', 'Alexandria', 12, 'f'), { lifeSub: 'appearance' });
assert.ok(!picker12.includes('Beard and blazer') && !picker12.includes('Older man, grey beard'),
  'The portrait picker shows no beard drawings to a twelve-year-old girl.');
assert.ok(!picker12.includes('4. Beard:'),
  'The appearance studio shows no beard section to a twelve-year-old girl.');
const pickerMan = v.renderLifestyleTabHtml(life('egy', 'Alexandria', 30, 'm'), { lifeSub: 'appearance' });
assert.ok(pickerMan.includes('Beard and blazer') && pickerMan.includes('4. Beard:'),
  'A thirty-year-old man still sees the beard drawings and the beard section.');
const beardRefused = customizePlayerAppearance(life('egy', 'Alexandria', 12, 'f'), 'beardStyleIdx', 4);
assert.equal(beardRefused.ok, false,
  'The appearance engine refuses a full beard for a twelve-year-old girl.');
const hijabRefused = customizePlayerAppearance(life('egy', 'Alexandria', 30, 'm'), 'headwearMode', 'hijab');
assert.equal(hijabRefused.ok, false,
  'The appearance engine refuses hijab headwear for a man.');

console.log('playtest-bugs-d ok: Alexandria art, hospital referrals and portrait age/style all hold.');
