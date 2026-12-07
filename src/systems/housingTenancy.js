/* v678: who lives there.
   Item 37 of the content queue. The rental list said a place and a price and
   nothing about the household, which is what makes a district list read as a
   catalogue. This line is DERIVED from the row's own fields (tier, area,
   rooms, city) rather than written per row, so a row that changes price or
   size changes its sentence and a new row gets one without anyone typing it.

   Three parts, each from a different field:
     household - from areaM2 and rooms (how many people the place holds)
     tenure    - from tier and the older-building ids (who can afford to sit
                 on a lease rather than buy)
     district  - from the city name (what that part of the city is for)
   No country/year arithmetic: the row's price is already in era money by the
   time the screen draws it, so this reads structure, not money. */

const COASTAL = /stanley|corniche|north coast|sokhna|hurghada|sharm|marsa|beach/i;
const DOWNTOWN = /tahrir|talaat harb|fouad|ibrahimia|downtown|zamalek|garden city|helmiya/i;
const NEWBUILD = /fifth settlement|new cairo|tagamoa|rehab|sheikh zayed|6th of october|shorouk/i;
const OLDID = /_old$|older/i;

function household(h) {
  const area = Number(h.areaM2) || 0;
  const rooms = Number(h.rooms) || 0;
  if (area >= 170 || rooms >= 4) return 'three generations under one roof';
  if (area > 0 && area < 95) return 'a couple in their first flat';
  if (rooms <= 2) return 'a single earner and a short lease';
  return 'a family of four or five';
}

function tenure(h) {
  const tier = String(h.tier || '');
  const id = String(h.id || '');
  if (OLDID.test(id) || OLDID.test(String(h.name || ''))) return 'a tenant who has held the lease since the building went up';
  if (tier === 'upscale' || tier === 'luxury' || tier === 'super_lux') return 'an owner-occupier, the flat is the family asset';
  if (tier === 'budget' || tier === 'low') return 'a household renting month to month';
  return 'a salaried family that rents and does not buy';
}

function placeName(h) {
  const city = String(h.city || '');
  const name = String(h.name || '');
  if (name && city && !name.toLowerCase().includes(city.toLowerCase())) {
    // the row's name carries the district the city field generalises away
    const cleaned = name
      .replace(/\b(Central|Heritage|Older[- ]Building|Sea[- ]View|Sea View|Ready|Flat|Apartment|House|Villa|Studio|Modern|Courtyard)\b/gi, ' ')
      .replace(/\s{2,}/g, ' ').trim();
    if (cleaned && cleaned.length > 3) return cleaned;
  }
  return city;
}

function district(h) {
  const where = placeName(h);
  const probe = `${h.city || ''} ${h.name || ''}`;
  if (DOWNTOWN.test(probe)) return `in ${where}, close enough to walk to the office`;
  if (COASTAL.test(probe)) return `in ${where}, kept for the summer and let the rest of the year`;
  if (NEWBUILD.test(probe)) return `in ${where}, the new blocks on the desert road`;
  return `in ${where}`;
}

export function whoLivesHere(h) {
  if (!h || !h.city) return '';
  const line = `${tenure(h)}, ${household(h)}, ${district(h)}.`;
  return line.charAt(0).toUpperCase() + line.slice(1);
}
