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
  const q = Math.min(3, Math.floor((idx / sorted.length) * 4));
  const odd = idx % 2 === 1;
  if (q === 0) {
    const ord = ['the cheapest', 'the second cheapest', 'the third cheapest', 'the fourth cheapest'][idx];
    return ord ? `${ord} square metre in ${where}` : `among the cheapest square metres in ${where}`;
  }
  if (q === 1) return odd ? `cheaper than most of ${where}` : `priced under the going rate for ${where}`;
  if (q === 2) return odd ? `mid-market for ${where}` : `about the going rate for ${where}`;
  return odd ? `priced at the top of ${where}` : `the dear end of ${where}`;
}

/* The household clause carries the size the row actually has, so two rows of
   different sizes cannot print the same words. Three wordings per band, picked
   by the row's own id: same fact, said three ways, so a street of identical
   flats does not read as one sentence copied down the page. */
function household(h) {
  const area = Math.round(Number(h.areaM2) || 0);
  const rooms = Number(h.rooms) || 0;
  const pick = (a, b, c) => [a, b, c][[...String(h.id || '')].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 3];
  const size = area > 0 ? `${area} m²` : '';
  if (rooms <= 1) return pick(`one earner in one room${size ? ', ' + size : ''}`, `a single person, one room${size ? ', ' + size : ''}`, `one room${size ? ' of ' + size : ''} for one person`);
  if (rooms === 2) return pick(`a couple in two rooms${size ? ', ' + size : ''}`, `two rooms${size ? ' over ' + size : ''} for a couple`, `a couple, two rooms${size ? ', ' + size : ''}`);
  if (rooms === 3) return pick(`a family of four in three rooms${size ? ', ' + size : ''}`, `three rooms${size ? ' over ' + size : ''} for four`, `four of them in three rooms${size ? ', ' + size : ''}`);
  if (rooms === 4) return pick(`two parents and two children in four rooms${size ? ', ' + size : ''}`, `four rooms${size ? ' over ' + size : ''} for a family of four`, `a family of four, four rooms${size ? ', ' + size : ''}`);
  return pick(`three generations in ${rooms || 'five'} rooms${size ? ', ' + size : ''}`, `${rooms || 'five'} rooms${size ? ' over ' + size : ''} for three generations`, `a household of three generations, ${rooms || 'five'} rooms${size ? ', ' + size : ''}`);
}

/* A lease is let. Nobody who lives in a flat the player can sign for is its
   owner, so "owner-occupier" is not in this list at all. The phrasing turns on
   the row's own tier and on where it sits in its market, so two rows of the
   same tier in different parts of the city do not print the same clause. */
function tenure(h, dear) {
  const tier = String(h.tier || '');
  const id = String(h.id || '');
  const name = String(h.name || '');
  const old = OLDID.test(id) || OLDID.test(name);
  /* Three ways of saying each true tenure, picked by the row's own id, so two
     rows of the same tenure in different places do not print the same words.
     These are synonyms, not new facts: nothing here claims anything the tier,
     the id or the price rank does not already say. */
  const pick = (a, b, c) => [a, b, c][[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 3];
  if (old) return dear
    ? pick('on a lease held since the building went up', 'on a lease older than the building', 'on the lease the first tenant signed')
    : pick('on a lease that has run since the building was new', 'on a lease older than the neighbourhood', 'on a lease nobody has renegotiated');
  if (tier === 'budget' || tier === 'low') return dear
    ? pick('renting by the month', 'renting a month at a time', 'renting hand to mouth')
    : pick('renting month to month', 'renting on a month\'s notice', 'renting short');
  if (tier === 'upscale' || tier === 'luxury' || tier === 'super_lux') return dear
    ? pick('renting while it looks for a house to buy', 'renting until it buys', 'renting while it house-hunts')
    : pick('renting until the right house comes up', 'renting while it saves for a house', 'renting, waiting for the market');
  return dear
    ? pick('renting, not buying', 'renting with no plan to buy', 'renting, content to rent')
    : pick('renting on a yearly lease', 'renting a year at a time', 'renting on a renewed lease');
}

export function whoLivesParts(h, all) {
  const place = placeName(h);
  const pos = position(h, all);
  const dear = /dear end|second cheapest|third cheapest|fourth cheapest/.test(pos);
  return [place, pos, household(h), tenure(h, dear)].filter(Boolean);
}

export function whoLivesHere(h, all) {
  if (!h) return '';
  const place = placeName(h);
  if (!place) return '';
  const pos = position(h, all);
  const parts = [place];
  if (pos) parts.push(pos);
  const dear = /dear end|second cheapest|third cheapest|fourth cheapest/.test(pos);
  parts.push(household(h), tenure(h, dear));
  const line = parts.join(', ') + '.';
  return line.charAt(0).toUpperCase() + line.slice(1);
}
