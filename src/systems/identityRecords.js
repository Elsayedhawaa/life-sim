import { missingCountry } from '../data/countries.js';
/* v624 - A DOCUMENT PRINTS WHAT THE RECORD HOLDS, AND A RECORD HOLDS WHAT IT WAS GIVEN ONCE.
   The renderers were filling gaps in the player's identity: the licence number was derived in views.js from the holder's
   name, birth year and country, the passport number was derived in documents.js from the save seed, the birthplace printed
   the city he lives in now, and the face and clothes were derived from the portrait seed whenever the record held no choice.
   None of that was wrong to look at, but none of it was the player's: two screens could disagree, an export could not carry
   it, and a change to the derivation would redraw a face that had been the same for years.
   So each value is written into the record once, at the first load that finds it missing, and printed from the record from
   then on. The values are the ones the renderers were already showing, copied exactly, so nothing on his documents moves. */
import { IRIS_COLORS, WARDROBE_STYLES } from '../ui/portraits.js';

/* the same hash the licence card was drawing from (src/ui/carDocuments.js) */
function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

/* The number a traffic department files a holder under, exactly as the licence card derived it: name, birth year, country. */
export function licenceNumberFor(S) {
  const seed = hash32(String(S.player?.fullName || '') + '|' + String(S.player?.birthYear || 0) + '|' + String(S.country));
  return String(seed % 100000000).padStart(8, '0');
}

/* The passport number the data page and the MRZ strip were drawing: the issuing country's two letters and seven digits. */
export function passportNumberFor(S, pIdx = 0, country = null) {
  const icaoCode = country === 'uae' ? 'ARE' : String(country || missingCountry()).toUpperCase().slice(0, 3);
  const seed = Number(S && S.seed) || 0;
  return `${icaoCode.slice(0, 2)}${String(((seed + pIdx * 9137) % 8999999) + 1000000)}`;
}

/* Fills only what a record lacks, and says whether it wrote anything, so the caller can persist the repair once. */
export function backfillIdentityRecords(S) {
  if (!S || !S.player) return false;
  let changed = false;
  const app = S.player.appearance;
  if (app && typeof app === 'object') {
    const seed = Number(app.seed) || 0;
    if (app.irisIdx === undefined || app.irisIdx === null) { app.irisIdx = seed % IRIS_COLORS.length; changed = true; }
    if (app.wardrobeIdx === undefined || app.wardrobeIdx === null) { app.wardrobeIdx = seed % WARDROBE_STYLES.length; changed = true; }
  }
  if (!S.player.birthCity) {
    const city = S.homeCity || S.city || null;
    if (city) { S.player.birthCity = city; changed = true; }
  }
  if (!S.drivingLicence || typeof S.drivingLicence !== 'object') { S.drivingLicence = {}; changed = true; }
  if (!S.drivingLicence.number) { S.drivingLicence.number = licenceNumberFor(S); changed = true; }
  const pps = (S.legal && Array.isArray(S.legal.passports)) ? S.legal.passports : [];
  pps.forEach((pp, i) => {
    if (pp && !pp.number) { pp.number = passportNumberFor(S, i, pp.country); changed = true; }
  });
  return changed;
}
