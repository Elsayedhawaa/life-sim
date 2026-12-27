/* Weak20 slice E: the pure home-place wording, moved out of
   views.js byte-identical (the two functions gain only their
   exports). They read the housing record and the city and
   import nothing, so this leaf sits outside every import
   cycle; views.js imports the names back, so every render is
   unchanged and the export surface is unchanged. */
/* v704 THE PLACE AND THE CITY AGREE. A life is born in its country's first city
   (S.city) and its settlement size comes from the seed (schema), so a Cairo life
   can hold 'village'. The card used to say "You live in a village." under a Cairo
   header, which reads as the game not knowing where the player is. The sentence
   now names the settlement and the city together, which is what the two records
   together mean: a village near Cairo. */
/* v721 THE HOME'S NAME READS FROM THE RECORD. "(After Eviction)" was carried inside the free-text
   name, so a life that had never been evicted could still read "Family Home (After Eviction)".
   The suffix is added only when the record says an eviction happened, and taken off when it
   does not. */
export function homeNameFor(S) {
  const raw = String(S.housing?.currentHomeName || 'Family Home').replace(/\s*\(After Eviction\)\s*$/i, '');
  return (Number(S.housing?.evictionCount) || 0) > 0 && S.housing?.mode === 'parents' ? `${raw} (After Forcing out)` : raw;
}
export function settlementPhrase(S) {
  const city = String(S.city || '').trim();
  /* The home you actually moved into outranks the settlement you were
     born into: Agami is not the centre of Alexandria. Old saves carry
     no district, so the home's own name supplies it. */
  if (['owned', 'rent'].includes(S.housing?.mode) && city) {
    const named = String(S.housing?.currentHomeName || '').match(/^(.+?)\s+(Apartment|Flat|House|Villa|Studio|Penthouse|Townhouse|Duplex|Chalet|Mansion)$/i);
    const district = S.housing?.currentDistrict || (named && named[1].trim().split(/\s+/).length <= 2 ? named[1].trim() : null);
    if (district && district.toLowerCase() !== city.toLowerCase()) return `${district}, ${city}`;
  }
  const kind = S.housing?.settlement || 'suburb';
  const alone = { city_centre: 'the city centre', suburb: 'a suburb', small_town: 'a small town', village: 'a village' }[kind] || 'a suburb';
  if (!city) return alone;
  return { city_centre: `the centre of ${city}`, suburb: `a suburb of ${city}`, small_town: `a small town near ${city}`, village: `a village near ${city}` }[kind] || `a suburb of ${city}`;
}
