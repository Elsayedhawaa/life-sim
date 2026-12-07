/* v682: who lives there, second pass.
   Item 37, reworked after the play tester read it at 390 px. The first version
   was a template with a district name swapped in: three of four visible rows
   opened "A salaried family that rents and does not buy", two of them went on
   "a family of four or five", and one of them called a signable lease an
   owner-occupier, which is a sentence contradicting the button under it.

   Three rules now, and the derivation is built to satisfy them by shape:
     1. The line OPENS with the place, so no two rows on a list can share an
        opening clause unless they are the same district.
     2. The tenure is always a lease tenure. A row the player can sign is let,
        never owned by the people living in it.
     3. The place is not only named. Each line says where that place sits in
        the market it is in, computed from the row's own price per square metre
        against the other rows in the same city, so the sentence carries a fact
        about the district rather than a label for it.

   Every part comes from a field: the place from the name, the position from
   price2026 / areaM2 ranked within its own city, the household from areaM2 and
   rooms, the tenure from tier and the older-building ids. Nothing is typed per
   row and no money is invented: the ranking is a rank, and the figures the
   screen prints still come from the row. */

const OLDID = /_old$|older/i;

function placeName(h) {
  const city = String(h.city || '');
  const name = String(h.name || '');
  if (name && city && !name.toLowerCase().includes(city.toLowerCase())) {
    const cleaned = name
      .replace(/\b(Central|Heritage|Older[- ]Building|Sea[- ]View|Sea View|Ready|Flat|Apartment|House|Villa|Studio|Modern|Courtyard)\b/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/[\s:;,·-]+$/, '')
      .trim();
    if (cleaned && cleaned.length > 3) return cleaned;
  }
  return city || name;
}

/* Where this row sits in its own city, by price per square metre. A rank, not
   a figure: the numbers on the card stay the card's. */
function position(h, all) {
  const city = String(h.city || '');
  const pm2 = x => (Number(x.areaM2) > 0 ? Number(x.price2026) / Number(x.areaM2) : 0);
  const mine = pm2(h);
  if (!(mine > 0)) return '';
  const rows = all || [];
  const cityPeers = rows.filter(x => String(x.city || '') === city && pm2(x) > 0 && Number(x.price2026) > 0);
  /* A district with fewer than three comparable rows cannot rank honestly
     against itself, so it ranks against the whole country and still names its
     own city. A line that only names the place is the thing being fixed. */
  const pool = cityPeers.length >= 3 ? cityPeers : rows.filter(x => pm2(x) > 0 && Number(x.price2026) > 0);
  if (pool.length < 3) return '';
  const sorted = pool.map(pm2).sort((a, b) => a - b);
  const idx = sorted.findIndex(v => v >= mine);
  const where = city || 'this country';
  const ordinal = ['the cheapest', 'the second cheapest', 'the third cheapest', 'the fourth cheapest'][idx];
  if (ordinal) return `${ordinal} square metre in ${where}`;
  const rank = idx / (sorted.length - 1);
  if (rank <= 0.45) return idx % 2 ? `cheaper than most of ${where}` : `priced under the going rate for ${where}`;
  if (rank <= 0.7) return idx % 2 ? `mid-market for ${where}` : `about the going rate for ${where}`;
  return `the dear end of ${where}`;
}

function household(h) {
  const area = Number(h.areaM2) || 0;
  const rooms = Number(h.rooms) || 0;
  if (area >= 170 || rooms >= 4) return 'three generations under one roof';
  if (area > 0 && area < 95) return 'a couple in their first flat';
  if (rooms <= 2) return 'a single earner';
  return 'a family of four or five';
}

/* A lease is let. Nobody who lives in a flat the player can sign for is its
   owner, so "owner-occupier" is not in this list at all. */
function tenure(h) {
  const tier = String(h.tier || '');
  const id = String(h.id || '');
  const name = String(h.name || '');
  if (OLDID.test(id) || OLDID.test(name)) return 'on a lease held since the building went up';
  if (tier === 'budget' || tier === 'low') return 'renting month to month';
  if (tier === 'upscale' || tier === 'luxury' || tier === 'super_lux') return 'renting while it looks for a house to buy';
  return 'renting, not buying';
}

export function whoLivesHere(h, all) {
  if (!h) return '';
  const place = placeName(h);
  if (!place) return '';
  const pos = position(h, all);
  const parts = [place];
  if (pos) parts.push(pos);
  parts.push(household(h), tenure(h));
  const line = parts.join(', ') + '.';
  return line.charAt(0).toUpperCase() + line.slice(1);
}
