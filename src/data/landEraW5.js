/* Weak5 slice C (2026-12-20): pre-1975 land for Egypt and USA.
   Measured on d4239a0e, Egypt (33 plots) and USA (23 plots) had NO
   plot on sale before 1975: landPlotsOnMarket returned 0 for both in
   1960, 1965, 1970 and 1974, while every other country already had
   3-16 plots in 1960. A life starting in the 1960s in the two
   most-played countries could not buy land at all for fifteen years.
   This pack adds 12 real-district plots per country, every one with
   a 1960s launchYear (the catalogue's available-from field; both
   names are carried, equal, so the era gate reads the same either
   way): 11 per country from 1960, Nasr City from 1964 (the district
   was built in the 1960s) and Silver Spring from 1965 (its suburban
   growth decade). Districts are real and existed then; no New
   Capital, no Williamsburg-in-1960 anachronism.
   Prices are modelled 2026 ranges in local money (EGP for Egypt,
   USD for USA), labelled modelled:true / priceBasis:'modelled',
   charged at the midpoint ppm2026 inside ppmRange2026, set at
   roughly 0.13x the district's own built rate in
   NEIGHBORHOODS_BY_COUNTRY and in every case under the era-c1
   ceiling of 0.2575x the city's built rate. No two plots in either
   country share a ppm, and no added row carries a district key, so
   the listing quote, the cash charged and the deed's stored value
   are one figure (eraLocalHouseCost(ppm2026 x minArea)).
   Elsayed ruled 2026-12-20: the four Egypt commercial plots are
   repriced to that ceiling (floor of 0.2575x built rate) in
   megaRealEstate.js: Cairo 12,627->10,763, New Cairo
   59,176->35,907, Alexandria 12,424->10,591, 6th of October
   26,482->12,270 EGP/m2. */

const range = ppm => [Math.round(ppm * 0.85), Math.round(ppm * 1.15)];

/* [id slug, district, city, launchYear, modelled land ppm2026,
    zoning, minArea, maxArea] */
const PACK = {
  egy: [
    ['garden_city', 'Garden City', 'Cairo', 1960, 5040, 'residential', 350, 900],
    ['maadi', 'Maadi', 'Cairo', 1960, 2410, 'residential_villas', 500, 1500],
    ['korba', 'Korba', 'Cairo', 1960, 2500, 'residential', 300, 800],
    ['mohandessin', 'Mohandessin', 'Cairo', 1960, 2445, 'residential', 300, 800],
    ['dokki', 'Dokki', 'Cairo', 1960, 2670, 'residential', 300, 800],
    ['nasr_city', 'Nasr City', 'Cairo', 1964, 1990, 'residential', 350, 1000],
    ['shubra', 'Shubra', 'Cairo', 1960, 1225, 'mixed_use', 250, 700],
    ['helwan', 'Helwan', 'Cairo', 1960, 880, 'residential', 400, 1200],
    ['ain_shams', 'Ain Shams', 'Cairo', 1960, 835, 'residential', 300, 900],
    ['gleem', 'Gleem', 'Alexandria', 1960, 2390, 'residential', 300, 800],
    ['sidi_gaber', 'Sidi Gaber', 'Alexandria', 1960, 2145, 'mixed_use', 300, 800],
    ['miami_alexandria', 'Miami', 'Alexandria', 1960, 1630, 'residential', 300, 900],
  ],
  usa: [
    ['brooklyn_heights', 'Brooklyn Heights', 'New York', 1960, 1820, 'apartment_block', 250, 700],
    ['upper_east_side', 'Upper East Side', 'New York', 1960, 2470, 'apartment_block', 250, 700],
    ['dorchester', 'Dorchester', 'Boston', 1960, 860, 'single_family', 350, 900],
    ['fishtown', 'Fishtown', 'Philadelphia', 1960, 546, 'single_family', 250, 700],
    ['canton', 'Canton', 'Baltimore', 1960, 455, 'single_family', 250, 700],
    ['clintonville', 'Clintonville', 'Columbus', 1960, 395, 'single_family', 400, 1100],
    ['seminole_heights', 'Seminole Heights', 'Tampa', 1960, 416, 'single_family', 400, 1100],
    ['riverside', 'Riverside', 'Jacksonville', 1960, 364, 'single_family', 400, 1100],
    ['lents', 'Lents', 'Portland', 1960, 494, 'single_family', 400, 1100],
    ['brookside', 'Brookside', 'Kansas City', 1960, 425, 'single_family', 400, 1100],
    ['silver_spring', 'Silver Spring', 'Washington DC', 1965, 690, 'single_family', 400, 1100],
    ['temescal', 'Temescal', 'Oakland', 1960, 975, 'single_family', 300, 800],
  ],
};

export const EXTRA_LAND_PLOTS_W5 = [];
for (const [country, rows] of Object.entries(PACK)) {
  for (const [slug, district, city, launchYear, ppm, zoning, minArea, maxArea] of rows) {
    EXTRA_LAND_PLOTS_W5.push({
      id: `land_${country}_w5_${slug}`, name: `${district} Plot`, country, city,
      ppm2026: ppm, ppmRange2026: range(ppm),
      minArea, maxArea, zoning,
      launchYear, availableFrom: launchYear,
      modelled: true, priceBasis: 'modelled',
    });
  }
}
