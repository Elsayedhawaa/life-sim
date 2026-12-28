/* Weak24-E leaf: the plot-spec art bands and picker out of
   views.js, byte-identical apart from the table and picker
   gaining their exports. Pure table and pure predicate;
   imports nothing. views.js imports plotSpecArt back, so its
   export surface is unchanged. */
/* Painted art by picked building type AND build year, from assets/homes.
   Year bands are the publisher's, set from reading the Egyptian pictures;
   they are not adjusted here. Each entry is [picture, firstYear, lastYear]
   in preference order. A year inside a band picks that picture; a year in
   a gap between bands (1961-64 flats) picks the nearest band, so the card
   is never without a picture and never shows a form decades out of its
   time. The standalone villa's band runs back to 1960 so a 1960s villa
   is a rendered house, not the Nubian mud-brick courtyard. egy-duplex.jpg gets no band: it is a cutaway
   of two floors with the furniture showing, not a street elevation, and
   nothing on this card can pick it. egy-townhouse.jpg was given no band,
   so the townhouse keeps it at every year. */
export const PLOT_SPEC_ART_BANDS = {
  detached_villa: [['egy-mashrabiya-house.jpg', -Infinity, 1949], ['egy-nubian-courtyard.jpg', -Infinity, 1959],
    ['egy-pool-villa.jpg', 1990, Infinity], ['egy-modern-villa.jpg', 1990, Infinity], ['egy-standalone.jpg', 1960, Infinity]],
  twin_house: [['egy-nubian-courtyard.jpg', -Infinity, 1959], ['egy-twin-house.jpg', 1990, Infinity]],
  townhouse_row: [['egy-townhouse.jpg', -Infinity, Infinity]],
  apartment_building: [['egy-heritage-flat.jpg', 1900, 1960], ['egy-balcony-flat.jpg', 1965, 1995],
    ['egypt-apartment.jpg', 1980, 2005], ['egy-family-apartment.jpg', 2000, Infinity],
    ['egy-garden-apartment.jpg', 2000, Infinity], ['egy-penthouse.jpg', 2000, Infinity], ['egy-studio.jpg', 2000, Infinity]],
  residential_tower: [['egy-balcony-flat.jpg', 1965, 1995], ['egypt-apartment.jpg', 1980, 2005],
    ['egy-family-apartment.jpg', 2000, Infinity]],
  office_building: [['egy-heritage-flat.jpg', 1900, 1960], ['egy-balcony-flat.jpg', 1965, 1995],
    ['egypt-apartment.jpg', 1980, 2005], ['egy-family-apartment.jpg', 2000, Infinity]],
  mixed_use_building: [['egy-heritage-flat.jpg', 1900, 1960], ['egy-balcony-flat.jpg', 1965, 1995],
    ['egypt-apartment.jpg', 1980, 2005], ['egy-family-apartment.jpg', 2000, Infinity]],
  chalet: [['egy-coastal-chalet.jpg', 1955, Infinity], ['egy-chalet-1br.jpg', 1955, Infinity],
    ['egy-chalet-beach.jpg', 1995, Infinity], ['egy-chalet-garden.jpg', 1995, Infinity]],
};
export function plotSpecArt(spec, year) {
  /* The style overrides the year: a player who picks neo-Islamic gets the
     mashrabiya look whatever the game year is, because that is the thing
     they chose. The mashrabiya band itself still ends before 1950; the
     year decides the picture only when the style does not. */
  if (spec.styleId === 'neo_islamic') return 'egy-mashrabiya-house.jpg';
  let bands = PLOT_SPEC_ART_BANDS[spec.typeId] || PLOT_SPEC_ART_BANDS.apartment_building;
  /* Within one band, the record chooses: a pool villa only with a pool,
     the modern villa for a Mediterranean style, the small chalet for one
     bedroom, the beach chalet from 1995. */
  const drop = f => { bands = bands.filter(b => b[0] !== f); };
  if (!(spec.poolSize && spec.poolSize !== 'none')) drop('egy-pool-villa.jpg');
  if (spec.styleId !== 'mediterranean') drop('egy-modern-villa.jpg');
  if (spec.bedrooms !== 1) drop('egy-chalet-1br.jpg');
  if (spec.typeId === 'chalet' && year >= 1995) drop('egy-coastal-chalet.jpg'), drop('egy-chalet-1br.jpg');
  if (spec.typeId === 'apartment_building' && year >= 2000) drop('egypt-apartment.jpg');
  const dist = b => year < b[1] ? b[1] - year : year > b[2] ? year - b[2] : 0;
  return bands.slice().sort((a, b) => dist(a) - dist(b))[0][0];
}
