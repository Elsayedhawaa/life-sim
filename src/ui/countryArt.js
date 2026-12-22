/* A banner that shows a recognisable place must belong to the country the player lives in.
   Only pictures of an identifiable place are tagged; interiors, objects and generic scenes carry no tag and fit everywhere.
   When a banner does not fit the country, the country's own scene replaces it, else a neutral picture for that section. No new art is introduced. */
/* Countries whose architecture the palm-and-terracotta courtyards actually draw:
   Mediterranean Europe and the Gulf. Used by the campus and graduation pictures. */
export const MED_PLACES = ['egy', 'sau', 'uae', 'qat', 'kwt', 'tur', 'mys', 'ita', 'fra'];
/* Countries the mashrabiya family courtyard draws: the Arab world and Turkey. */
export const MENA_PLACES = ['egy', 'sau', 'uae', 'qat', 'kwt', 'tur', 'mys'];
export const BANNER_PLACES = {
  'era_vintage_street_ink.jpg': ['gbr', 'fra', 'ita', 'deu', 'che', 'nld', 'swe'],
  'city_europe_west.jpg': ['gbr'],
  'autumn_park_boulevard_ink.jpg': ['fra'],
  'europe_old_town_ink.jpg': ['ita', 'fra'],
  'mediterranean_coast_ink.jpg': ['ita', 'fra', 'egy', 'tur'],
  'coastal_summer_chalet_ink.jpg': ['egy', 'ita', 'fra', 'tur'],
  'uni_campus_courtyard_ink.jpg': MED_PLACES, /* v445 follow-up (reviewer realism): palms and terracotta arches were untagged, so a DE, JP, SE, CA or UK save wore them on Education. */
  'graduation_ceremony_ink.jpg': MED_PLACES, /* v445 follow-up: the same courtyard architecture as the campus picture. */
  'family_kinship_ink.jpg': MENA_PLACES, /* v445 follow-up (reviewer realism): a mashrabiya, floor cushions and dates are a Middle Eastern scene, not a US or Japanese one. */
  'life_stages_ink.jpg': ['egy', 'ita', 'fra', 'tur'], /* v445 follow-up (reviewer realism): a Tuscan villa piazza. */
  'winter_city_ink.jpg': ['deu', 'fra', 'che', 'swe', 'nld', 'gbr', 'can'],
  'city_mena_cairo.jpg': ['egy'],
  'cairo_nile_felucca_ink.jpg': ['egy'],
  'ramadan_lantern_courtyard_ink.jpg': ['egy', 'sau', 'uae', 'qat', 'kwt', 'tur', 'mys'],
  'city_gulf_skyline.jpg': ['sau', 'uae', 'qat', 'kwt'],
  'red_sea_beach_vacation_ink.jpg': ['egy', 'sau'],
  'desert_oasis_ink.jpg': ['egy', 'sau', 'uae'],
  'desert_road_trip_ink.jpg': ['egy', 'sau', 'uae'],
  'east_asia_skyline_ink.jpg': ['jpn', 'sgp', 'mys'],
  'switzerland_alps_lake_ink.jpg': ['che'],
  'sweden_stockholm_archipelago_ink.jpg': ['swe'],
  'turkey_istanbul_bosphorus_ink.jpg': ['tur'],
  'north_america_skyline_ink.jpg': ['usa', 'can'],
  'home_villa_compound.jpg': ['egy', 'sau', 'uae', 'qat', 'kwt', 'ita', 'fra', 'tur'],
  /* v374 — the country neighbourhood/flat scenes shipped with the per-country
     interiors but were never tagged, so the rotation treated them as fitting
     every country. Tagged here to the country they actually draw. */
  'germany_berlin_neighborhood_ink.jpg': ['deu'],
  'germany_flat_evening_ink.jpg': ['deu'],
  'uk_terraced_neighborhood_ink.jpg': ['gbr'],
  'uk_flat_evening_ink.jpg': ['gbr'],
  'usa_chicago_neighborhood_ink.jpg': ['usa'],
  'usa_apartment_evening_ink.jpg': ['usa'],
  'canada_toronto_neighborhood_ink.jpg': ['can'],
  'canada_home_evening_ink.jpg': ['can'],
  'japan_neighborhood_ink.jpg': ['jpn'],
  'tokyo_apartment_evening_ink.jpg': ['jpn'],
  'riyadh_neighborhood_ink.jpg': ['sau'],
  'saudi_family_home_ink.jpg': ['sau'],
  'uae_city_neighborhood_ink.jpg': ['uae'],
  'uae_apartment_home_ink.jpg': ['uae'],
  'egypt_apartment_evening_ink.jpg': ['egy'],
  'alexandria_neighborhood_ink.jpg': ['egy'],
  /* The passport collage draws other countries' landmarks in one frame
     (the Burj Khalifa, Big Ben, the Brandenburg Gate), so it is no
     country's own banner: an empty list fits nowhere and every picker
     falls back to a neutral picture instead. */
  'passport_world_ink.jpg': []
};
/* Banners that draw one recognisable city, not just a country. When the
   player's city is known and is not the city in the picture, the picture
   is refused the same way a wrong-country banner is: an Alexandria life
   must not wear Cairo's pyramids and Nile, Dubai's marina or a Paris
   boulevard. Neighbourhood streets with no landmark (the Berlin, Toronto
   and Chicago streets, the terraced rows) stay country scenes, as the
   comment in views.js records. An unknown city refuses nothing. */
export const BANNER_CITIES = {
  'city_mena_cairo.jpg': ['Cairo', 'New Cairo', 'Sheikh Zayed'],
  'cairo_nile_felucca_ink.jpg': ['Cairo', 'New Cairo', 'Sheikh Zayed'],
  'alexandria_neighborhood_ink.jpg': ['Alexandria'],
  'city_gulf_skyline.jpg': ['Dubai'],
  'uae_city_neighborhood_ink.jpg': ['Dubai'],
  'autumn_park_boulevard_ink.jpg': ['Paris'],
  'city_europe_west.jpg': ['London'],
  'turkey_istanbul_bosphorus_ink.jpg': ['Istanbul'],
  'sweden_stockholm_archipelago_ink.jpg': ['Stockholm']
};
/* The player's own city picture, where one exists. */
export const CITY_BANNER = {
  alexandria: 'alexandria_neighborhood_ink.jpg',
  cairo: 'city_mena_cairo.jpg',
  'new cairo': 'city_mena_cairo.jpg',
  dubai: 'uae_city_neighborhood_ink.jpg',
  paris: 'autumn_park_boulevard_ink.jpg',
  london: 'city_europe_west.jpg',
  istanbul: 'turkey_istanbul_bosphorus_ink.jpg',
  stockholm: 'sweden_stockholm_archipelago_ink.jpg'
};
export function cityBannerFor(city) {
  return CITY_BANNER[String(city || '').trim().toLowerCase()] || null;
}
/* A placeholder is not a city: "Unspecified district" is the unknown-city
   record, and an unknown city refuses nothing (see BANNER_CITIES above).
   Treating the placeholder as a real place refused the country's own
   scene and dropped a Paris or Stockholm life to the neutral modern-city
   picture, while a named other city (Lyon, Abu Dhabi) is still refused. */
export function isUnknownCity(city) {
  return !String(city || '').trim() || /^(unspecified|unknown)\b/i.test(String(city).trim());
}
export function bannerFitsCity(file, city) {
  const cities = BANNER_CITIES[file];
  if (!cities || isUnknownCity(city)) return true;
  return cities.some(c => c.toLowerCase() === String(city).trim().toLowerCase());
}
/* Every picture in these pools carries no tag: it is an interior, an object or a generic scene, so it fits any country.
   v445 follow-up (design call, mine): the People and Education fallbacks used to be tagged pictures (the mashrabiya family
   courtyard, the Mediterranean campus), which handed a US or Japanese save the wrong region. They are now the newborn
   family interior and the study shelf. */
const NEUTRAL = { work: ['business_office_ink.jpg', 'career_enterprise_ink.jpg'], finance: ['finance_vault_ink.jpg'], realestate: ['architecture_studio_ink.jpg'], world: ['airport_departure_terminal_ink.jpg'], lifestyle: ['family_hearth_home_ink.jpg'], life: ['era_modern_city_ink.jpg'], people: ['newborn_family_ink.jpg'], education: ['career_enterprise_ink.jpg'] };
/* Each Lifestyle page has its own neutral picture. The section fallback used
   to be the finance vault, so Pets, Shopping, Cars, Looks and Trips all wore
   a picture of gold whenever their first-choice banner drew another country.
   Every picture here is untagged (an interior, an object or a generic scene),
   so it fits any country; the vault now belongs to Finance alone. */
const LIFESTYLE_NEUTRAL = {
  pets: ['family_hearth_home_ink.jpg'],
  shop: ['architecture_studio_ink.jpg', 'business_office_ink.jpg'],
  cars: ['showroom_automotive.jpg'],
  appearance: ['family_hearth_home_ink.jpg'],
  travel: ['airport_departure_terminal_ink.jpg', 'mountain_lake_ink.jpg', 'tropical_island_ink.jpg', 'safari_savanna_ink.jpg'],
  medical: ['medical_courts_ink.jpg'],
  legal: ['medical_courts_ink.jpg']
};
/* v445 (design call, mine): the country's own neighbourhood scene replaces a refused banner only on the Timeline. It used to replace it on every tab, which put the same street on Education, People and Finance. Each other tab now falls back to its own neutral picture. */
export function bannerFitsCountry(file, country) {
  const places = BANNER_PLACES[file];
  return !places || places.includes(String(country || '').toLowerCase());
}
export function fitBannerToCountry(file, country, section, ownScene, rot = 0, opts = {}) {
  if (file === 'pilgrimage_travel.jpg' && !opts.muslim) return 'airport_departure_terminal_ink.jpg';
  if (bannerFitsCountry(file, country) && bannerFitsCity(file, opts.city)) return file;
  if (file === 'era_vintage_street_ink.jpg') return opts.anyEraScene || 'career_enterprise_ink.jpg';
  if (ownScene && section === 'life' && bannerFitsCountry(ownScene, country) && bannerFitsCity(ownScene, opts.city)) return ownScene;
  const pool = (section === 'lifestyle' && LIFESTYLE_NEUTRAL[opts.sub]) || NEUTRAL[section] || NEUTRAL.life;
  return pool[Math.abs(rot) % pool.length];
}
