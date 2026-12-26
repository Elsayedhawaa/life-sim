/* Weak16 slice E: pure new-life banner, family-tier notes,
   drop-cap name check and era art, moved out of views.js
   byte-identical. Imports are the same leaves views.js already
   read (country art, country scenes, name pools, era names);
   this leaf sits outside every import cycle and views.js
   imports the names back, re-exporting the public ones by
   identity, so every render is unchanged. */
import { bannerFitsCountry, bannerFitsCity, cityBannerFor } from './countryArt.js';
import { COUNTRY_SCENES } from './viewHelpers.js';
import { NAME_POOLS } from '../data/names.js';
import { eraNameForYear } from './eraAndLedger.js';

/* v374 — the new-life hero, and the Chapter One card that follows it, pick the
   birth country's OWN painted scene, and a NEUTRAL picture when the country has
   none. The old map covered ten codes and fell back to city_europe_west.jpg,
   which is the UK's Oxford-and-London scene (countryArt.js tags it ['gbr']), so
   Germany and Brazil opened on a British city. Two of the ten keys (qat, kwt)
   were not countries in the roster at all.
   Countries with their own scene: egy, sau, uae, gbr, usa, deu, can, jpn, che,
   swe, tur. Countries with none (aus, nld, fra, ita, sgp, bra, ind) share
   new_life_beginnings_ink.jpg — a road to the horizon with no city in it, so no
   country is shown another country's place. The caption names the country
   either way. No new art was made for this. */
export const NL_COUNTRY_BANNER = {
  egy: 'cairo_nile_felucca_ink.jpg',
  sau: 'riyadh_neighborhood_ink.jpg',
  uae: 'uae_city_neighborhood_ink.jpg',
  gbr: 'uk_terraced_neighborhood_ink.jpg',
  usa: 'usa_chicago_neighborhood_ink.jpg',
  deu: 'germany_berlin_neighborhood_ink.jpg',
  can: 'canada_toronto_neighborhood_ink.jpg',
  jpn: 'japan_neighborhood_ink.jpg',
  che: 'switzerland_alps_lake_ink.jpg',
  swe: 'sweden_stockholm_archipelago_ink.jpg',
  tur: 'turkey_istanbul_bosphorus_ink.jpg'
};
export const NL_NEUTRAL_BANNER = 'new_life_beginnings_ink.jpg';
function nlHeroBanner(country) {
  return NL_COUNTRY_BANNER[String(country || '').toLowerCase()] || NL_NEUTRAL_BANNER;
}
/* A hero that draws one city must be the player's city: Alexandria does
   not open on Cairo's Nile and Abu Dhabi does not open on Dubai's
   skyline. Where the country banner already fits the city it stands;
   where it does not, the city's own picture, else the country's neutral
   scene, else the neutral road. */
function heroBannerFor(country, city, homeCountry) {
  const base = NL_COUNTRY_BANNER[String(homeCountry || '').toLowerCase()] || nlHeroBanner(country);
  if (bannerFitsCity(base, city)) return base;
  const ownCity = cityBannerFor(city);
  if (ownCity && bannerFitsCountry(ownCity, country)) return ownCity;
  const scene = COUNTRY_SCENES[String(country || '').toLowerCase()]?.scene;
  if (scene && bannerFitsCity(scene, city)) return scene;
  return NL_NEUTRAL_BANNER;
}

/* Family-tier one-liners: plain statements of what each tier's recorded
   fields already mean (salaryMult / schoolPref / homeMode in FAMILY_TIERS,
   schema.js) — a description of the starting position, never a promise of
   outcomes. GAME DESIGN copy, disclosed. */
const NL_TIER_NOTES = {
  poor: 'Money is tight. State school and a rented home. Your parents help only if they truly have it spare. No trust fund.',
  middle: 'A steady family home and private school. Your parents can help with real limits, and set aside a small trust fund.',
  rich: 'Real family money: a villa, top schools, a trust fund, and parents who can cover a fair ask.',
  ultra_rich: 'Old family money: a palace, top schools and a full trust fund. Money is never the problem.'
};

/* The painted era scenes exist for two stretches only: the old tram street (the sixties to the mid eighties) and the modern skyline (2010 on). Between them
   there is no picture that fits, so callers draw a year card or nothing. */
/* ---- the drop cap and names ------------------------------------------------
   A spread card sets the first letter of its body as a drop cap (CSS
   .spread .scene-body::first-letter). That is right for "School starts in
   September" and wrong for "Ibrahim, your friend from school": the name prints
   a huge I and "brahim, your friend..." beside it, which reads as a lowercased
   name. Sixty-nine scene bodies in real lives open on a name, so the fix lives
   here, once, instead of in sixty-nine strings: where the body opens on a first
   name from the same pools the people are drawn from, the drop cap is off and
   the name prints normally. */
const DROP_CAP_NAMES = (() => {
  const set = new Set();
  for (const pool of Object.values(NAME_POOLS || {})) {
    for (const sex of ['male', 'female']) for (const n of pool[sex] || []) set.add(String(n));
  }
  return set;
})();
export function sceneBodyOpensOnName(text) {
  const m = String(text || '').trim().match(/^[^\p{L}]*([\p{L}][\p{L}'\u2019-]*)/u);
  return !!m && DROP_CAP_NAMES.has(m[1]);
}
export function sceneBodyDropCapClass(text) {
  return sceneBodyOpensOnName(text) ? ' no-drop-cap' : '';
}

export function eraArtFor(year, country) {
  const y = Number(year) || 0;
  if (y <= 1985) return (!country || bannerFitsCountry('era_vintage_street_ink.jpg', country)) ? 'era_vintage_street_ink.jpg' : null;
  if (y >= 2010) return 'era_modern_city_ink.jpg';
  return null;
}
function eraLower(year) { return eraNameForYear(year).toLowerCase(); }

export { heroBannerFor, NL_TIER_NOTES, eraLower };
