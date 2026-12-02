/* v515 SHOP DEMAND for the cafe, with the bakery and the mobile shop refused by name. Same survey, same census and the
   same growth as the supermarket (supermarketDemand.js); what changes is the line of the survey and the share.

   Spend per head: CAPMAS HIECS 2021/22, "Catering services expenditures" (CATSER): meals, snacks and drinks from
   restaurants, cafes and the like. 11,396 of the 12,463 households reported any, and the mean among those is 2,362.69
   EGP a year. The rest are counted as spending nothing (the portal does not say whether a blank is a zero), which is an
   assumption and the cautious one. Per head: that mean x 11,396/12,463 / 4.049 persons. */
export const CATERING = {
  edition: 'CAPMAS HIECS 2021/22, catering services line (CATSER)',
  moneyYear: 2022,
  reporting: 11396,
  households: 12463,
  meanReporting: 2362.691,
  householdSize: 4.049,
  perHeadYear: 2362.691 * 11396 / 12463 / 4.049,
  url: 'https://erfdataportal.com/index.php/catalog/309/variable/V1594?name=CATSER',
  urlSize: 'https://erfdataportal.com/index.php/catalog/309/variable/F11/V1456'
};

/* Cafes are 37 percent of Egypt's consumer foodservice sales: USD 1.34 billion of USD 3.8 billion in 2016 (Euromonitor
   figures in the USDA FAS Egypt Food Service report of 31 December 2017). A 2016 share applied to later years. */
export const CAFE_POOL = {
  share: 1.34 / 3.8,
  basis: 'Cafes were USD 1.34 billion of USD 3.8 billion of Egypt consumer foodservice sales in 2016 (Euromonitor, in the USDA FAS Food Service report, 31 December 2017)',
  url: 'https://apps.fas.usda.gov/newgainapi/api/report/downloadreportbyfilename?filename=Food+Service+-+Hotel+Restaurant+Institutional_Cairo_Egypt_1-21-2018.pdf'
};

/* The most of the district's cafe spend one cafe can win. No cafe count per district is published. One press piece puts
   Alexandria governorate at "more than 12,000 cafes" (Al-Araby Al-Jadeed, 3 April 2015), against 5,163,750 people in the
   2017 census: 2.3 cafes per 1,000 people, so the average cafe wins well under 1 percent. A cafe that runs well wins a
   good deal more than the average, so the ceiling is an ASSUMPTION: no single cafe takes more than a tenth of what the
   district spends in cafes. */
export const CAFE_CAP = {
  share: 0.10,
  assumption: 'ASSUMPTION, not sourced: no cafe count per district was found, so no single cafe is taken to win more than a tenth of what its district spends in cafes',
  pressCafes: 12000,
  pressPeople: 5163750,
  pressUrl: 'https://www.aajeg.com/%D9%85%D9%82%D8%A7%D9%87%D9%8A-%D8%A7%D9%84%D8%A5%D8%B3%D9%83%D9%86%D8%AF%D8%B1%D9%8A%D8%A9-%D9%86%D9%88%D8%A7%D8%AF-%D8%A7%D8%AC%D8%AA%D9%85%D8%A7%D8%B9%D9%8A%D8%A9-%D9%88%D8%B5%D8%A7%D9%84%D9%88%D9%86%D8%A7%D8%AA-%D8%B3%D9%8A%D8%A7%D8%B3%D9%8A%D8%A9',
  censusUrl: 'https://www.citypopulation.de/en/egypt/admin/'
};

/* Trades with no honest demand figure, and why, in the player's words. They stay on the old basis. */
export const SHOP_REFUSED = {
  bakery: 'The 2021/22 household survey prints bread and cakes as an empty line and keeps bread only inside one total with rice, pasta and flour, and nothing found splits what goes to subsidised bakeries from what a bakery like yours sells. No district figure is shown rather than a guess.',
  mobile_shop: 'The 2021/22 household survey has a telephone equipment line, but only 396 of 12,463 households report any spend on it, at a mean of 363 EGP, which cannot be a handset market. No share of sales through shops was found for a district. No district figure is shown rather than a guess.'
};
export const SHOP_REFUSED_URLS = {
  bakery: 'https://erfdataportal.com/index.php/catalog/309/variable/F11/V1531?name=CEREXP',
  mobile_shop: 'https://erfdataportal.com/index.php/catalog/309/variable/F11/V1581'
};
