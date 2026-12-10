/* THE PAVEMENT: how many people walk past a shop's door in a day, by the format it is.
   A PLACE FACT IN PEOPLE. The band says how many people are on the pavement; it says nothing about money.
   Money enters through the trade's own prices and wages, which already differ by country, so a Cairo shop and a
   London shop on the same band sell the same number of items and earn different money. That is the decision of
   10 Dec 2026, and it is pinned by a test (tests/footfall-band.test.js): country must not change units, and must
   change money. Anyone adding a country multiplier here has to argue with that test first.

   The figures are London's, because London is where the passing-trade surveys are published; they are a PROXY for
   Cairo, not a measurement of it. What is Egyptian in this model is the district: chainPopulation reads the census
   population of the district the shop stands in and scales the band against the city's median district, clamped
   0.6 to 1.6, so a shop on a big Cairo district's high street reads above the band and one on a quiet district
   below it. A shop that never recorded a district reads at the city median (factor 1.0), and its screen says so.

   THE TABLE IS PINNED BY A TEST. A figure here that a later commit could halve without turning a test red is not
   sourced, it is decorated (tests/footfall-band.test.js asserts every value below). */
export const FOOTFALL_BAND = {
  kiosk: {
    day: 900,
    basis: 'Estimate for a kiosk pitch: a pitch on a busy Cairo street sees of the order of a thousand passers a day. No published survey of Egyptian pitch footfall was found; the figure is an estimate anchored low against the high-street band, not a measurement.',
  },
  neighbourhood: {
    day: 2600,
    basis: 'Fitzrovia, central London: about 946,000 visits in 2024, which is roughly 2,600 a day (The Fitzrovia Partnership, via langhamestate.com/industry-community/whats-good-footfall-for-a-shop/). A district high street away from the main drag reads at this level.',
  },
  high_street: {
    day: 6100,
    basis: 'CALIBRATED, NOT MEASURED: this figure is set so a 45 m2 shop on this band books the trade\'s own filed reference month (ventureCatalog anchor, turnover per full-time head). It is consistent with the sourced reference and it is not independent evidence of anything; the sanity checks in tests/footfall-band.test.js are the evidence. It sits below Regent Street\'s measured 57,000 a day and above Fitzrovia\'s 2,600, which is where a district high street belongs.',
  },
  prime: {
    day: 57000,
    basis: 'Regent Street, London: 57,000 visitors a day (The Crown Estate, via langhamestate.com/industry-community/whats-good-footfall-for-a-shop/). Oxford Street is quoted at 500,000 a day in the same piece and is not used: a single shopfront on a street that busy is not what this band is for.',
  },
};

/* WHICH BAND A SHOP IS ON, FROM THE FORMAT IT WAS BOUGHT AS. A kiosk is a pitch; a mall unit or a flagship is prime;
   everything else with a door is a high-street shop, and a home business keeps its own three-in-ten of a shopfront
   (HOME_SHARE) rather than a band of its own. */
export function footfallBandFor(b) {
  const kind = String(b?.premises?.kind || 'shop').toLowerCase();
  const area = Number(b?.premises?.areaM2) || 0;
  const id = kind === 'kiosk' ? 'kiosk'
    : kind === 'mall' || kind === 'flagship' || area >= 150 ? 'prime'
    : 'high_street';
  return { id, ...FOOTFALL_BAND[id] };
}
