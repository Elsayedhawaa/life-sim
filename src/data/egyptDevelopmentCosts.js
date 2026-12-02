/* Egypt land, mall and construction costs, generated from the reviewer sheet egypt_land_and_mall_costs.json
   (2026-12-02). Numbers are copied, never retyped: regenerate rather than editing. Every row is an ASKING price,
   a classification or a stand-in, because Egypt publishes no free transaction series. */
export const META = {"id":"egypt_land_and_mall_costs","generated":"2026-12-02","currency":"EGP","purpose":"Sourced land, mall rent/sale and construction figures for the construction company (buy land, build, sell or rent). Replaces placeholder land and missing mall figures in src/data/propertyMarket.js.","shape":"rows carry one source each; game_block mirrors PROPERTY_MARKET egy_2026 field names so the publisher can paste it in"};

/* Land is quoted per PLOT sqm. The build area is plot sqm x floors, so a plot price is plot sqm x this figure and
   must never be multiplied by the floors again. */
export const LAND_ROWS = [
 {
  "place": "New Cairo / Fifth Settlement, Beit Al Watan, 8th district",
  "metric": "land",
  "low": 25000,
  "high": 27500,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "qawafil-eg",
  "date": "2026-01",
  "url": "https://www.qawafil-eg.com/ar/blogs/BEIT-ALWATAN-BLOGS/bait-al-watan-land-price-2026",
  "note": ""
 },
 {
  "place": "New Cairo / Fifth Settlement, Beit Al Watan, 2nd district",
  "metric": "land",
  "low": 27000,
  "high": 29000,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "qawafil-eg",
  "date": "2026-01",
  "url": "https://www.qawafil-eg.com/ar/blogs/BEIT-ALWATAN-BLOGS/bait-al-watan-land-price-2026",
  "note": ""
 },
 {
  "place": "New Cairo / Fifth Settlement, Beit Al Watan, 3rd district",
  "metric": "land",
  "low": 26000,
  "high": 27500,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "qawafil-eg",
  "date": "2026-01",
  "url": "https://www.qawafil-eg.com/ar/blogs/BEIT-ALWATAN-BLOGS/bait-al-watan-land-price-2026",
  "note": ""
 },
 {
  "place": "New Cairo / Fifth Settlement, Beit Al Watan, 4th district",
  "metric": "land",
  "low": 28000,
  "high": 32500,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "qawafil-eg",
  "date": "2026-01",
  "url": "https://www.qawafil-eg.com/ar/blogs/BEIT-ALWATAN-BLOGS/bait-al-watan-land-price-2026",
  "note": ""
 },
 {
  "place": "New Cairo / Fifth Settlement, Beit Al Watan, 5th district",
  "metric": "land",
  "low": 26000,
  "high": 28000,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "qawafil-eg",
  "date": "2026-01",
  "url": "https://www.qawafil-eg.com/ar/blogs/BEIT-ALWATAN-BLOGS/bait-al-watan-land-price-2026",
  "note": ""
 },
 {
  "place": "New Cairo / Fifth Settlement, Beit Al Watan, 6th district",
  "metric": "land",
  "low": 31500,
  "high": 33500,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "qawafil-eg",
  "date": "2026-01",
  "url": "https://www.qawafil-eg.com/ar/blogs/BEIT-ALWATAN-BLOGS/bait-al-watan-land-price-2026",
  "note": ""
 },
 {
  "place": "New Cairo / Fifth Settlement",
  "metric": "land",
  "low": 9650,
  "high": 21850,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "6 October",
  "metric": "land",
  "low": 2600,
  "high": 15200,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Sheikh Zayed",
  "metric": "land",
  "low": 14250,
  "high": 16550,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Heliopolis",
  "metric": "land",
  "low": 9050,
  "high": 66450,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Nasr City",
  "metric": "land",
  "low": 9200,
  "high": 42450,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Maadi",
  "metric": "land",
  "low": 11750,
  "high": 52000,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Obour",
  "metric": "land",
  "low": 7200,
  "high": 15200,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Zamalek",
  "metric": "land",
  "low": 43500,
  "high": null,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Mohandessin",
  "metric": "land",
  "low": 10800,
  "high": null,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "pricesworld.net",
  "date": "2025-08",
  "url": "https://www.pricesworld.net/سعر-متر-الأرض",
  "note": "published as two columns: value per m2 of flats vs of villas; single figure where the article gives one. 2025 article, older than the rest of this sheet."
 },
 {
  "place": "Alexandria, Smouha (villa district), 570 m2 plot",
  "metric": "land",
  "low": 87719,
  "high": 87719,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "beldo.com listing",
  "date": "undated (live 2026-12)",
  "url": "https://www.beldo.com/عقارات-الإسكندرية/أرض-سكنية-للبيع-في-سموحة.html",
  "note": "single listing: 570 m2 at 50,000,000 EGP. Premium villa street, not a district median."
 },
 {
  "place": "Alexandria, agricultural road, 500 m2 plot",
  "metric": "land",
  "low": 4500,
  "high": 4500,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "beldo.com listing",
  "date": "undated (live 2026-12)",
  "url": "https://www.beldo.com/عقارات-الإسكندرية/أرض-سكنية-للبيع-في-سموحة.html",
  "note": "single listing: 500 m2 at 2,250,000 EGP. Shows how wide Alexandria land spreads."
 }
];

export const RETAIL_RENT_ROWS = [
 {
  "place": "Cairo (governorate median)",
  "metric": "shop rent",
  "low": 1017,
  "high": 1017,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-21",
  "url": "https://www.ejarat.com",
  "note": "median of 495 live ads"
 },
 {
  "place": "New Cairo",
  "metric": "shop rent",
  "low": 1379,
  "high": 1379,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-21",
  "url": "https://www.ejarat.com",
  "note": "median of 271 live ads"
 },
 {
  "place": "Shorouk",
  "metric": "shop rent",
  "low": 812,
  "high": 812,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-21",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Heliopolis",
  "metric": "shop rent",
  "low": 658,
  "high": 658,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-21",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Maadi",
  "metric": "shop rent",
  "low": 615,
  "high": 615,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-21",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Nasr City",
  "metric": "shop rent",
  "low": 610,
  "high": 610,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-21",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Giza (governorate median)",
  "metric": "shop rent",
  "low": 936,
  "high": 936,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median of 352 live ads"
 },
 {
  "place": "Mohandessin",
  "metric": "shop rent",
  "low": 967,
  "high": 967,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "6 October",
  "metric": "shop rent",
  "low": 948,
  "high": 948,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Sheikh Zayed",
  "metric": "shop rent",
  "low": 900,
  "high": 900,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Faisal",
  "metric": "shop rent",
  "low": 778,
  "high": 778,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Dokki",
  "metric": "shop rent",
  "low": 477,
  "high": 477,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Haram",
  "metric": "shop rent",
  "low": 275,
  "high": 275,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-11-28",
  "url": "https://www.ejarat.com",
  "note": "median, ad count not stated on page"
 },
 {
  "place": "Alexandria (governorate median)",
  "metric": "shop rent",
  "low": 571,
  "high": 571,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-12-01",
  "url": "https://www.ejarat.com",
  "note": "median of 101 live ads"
 },
 {
  "place": "Alexandria, Smouha",
  "metric": "shop rent",
  "low": 839,
  "high": 839,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-12-01",
  "url": "https://www.ejarat.com",
  "note": "median of 18 live ads"
 },
 {
  "place": "Alexandria, Sporting",
  "metric": "shop rent",
  "low": 536,
  "high": 536,
  "unit": "EGP/m2/month",
  "priceType": "asking",
  "source": "ejarat.com price index",
  "date": "2026-12-01",
  "url": "https://www.ejarat.com",
  "note": "median of 6 live ads"
 },
 {
  "place": "Cairo super-regional malls (market-wide)",
  "metric": null,
  "low": null,
  "high": "EGP/m2/month",
  "unit": "contract, not published",
  "priceType": "JLL Cairo Retail Q3 2026",
  "source": "2026-11-17",
  "date": "https://www.jll.com/en-us/insights/market-dynamics/cairo-retail",
  "url": "JLL publishes the direction, not the level, on the free page: super-regional vacancy 4.1% (was 6.0%), super-regional rents +7.0% y/y, prime +7.9% y/y, stock 3.6m m2, 191,200 m2 GLA due Q4. Absolute rent is inside the paid report.",
  "note": ""
 }
];

export const MALL_SALE_ROWS = [
 {
  "place": "Egypt malls, commercial shop (index)",
  "metric": "mall unit sale",
  "low": 140000,
  "high": 140000,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "egypt-malls.com index",
  "date": "2026-08",
  "url": "https://egypt-malls.com/prices/",
  "note": "median asking across 2,923 listed units; administrative 92,150, medical 100,000 per m2 on the same index."
 },
 {
  "place": "Egypt malls, 200 m2 unit",
  "metric": "mall unit sale",
  "low": 180000,
  "high": 180000,
  "unit": "EGP/m2",
  "priceType": "asking",
  "source": "Togary price index",
  "date": "2026 (live)",
  "url": "https://togary-aqar.com/en/price-index",
  "note": "asking range 65,000 to 450,000 per m2 at 200 m2."
 }
];

export const CONSTRUCTION_ROWS = [
 {
  "place": "Egypt, residential building, structure only (عظم)",
  "metric": "build cost",
  "low": 3500,
  "high": 5500,
  "unit": "EGP/m2",
  "priceType": "contract/quote",
  "source": "aqaar24",
  "date": "2026-03-17",
  "url": "https://aqaar24.com/أسعار-متر-المقاولات-في-مصر-2026-تشطيب-عظم/",
  "note": "Cairo/Giza at the top of the band; other governorates 10-15% lower."
 },
 {
  "place": "Egypt, residential building, semi-finished (نصف تشطيب)",
  "metric": "build cost",
  "low": 5500,
  "high": 7500,
  "unit": "EGP/m2",
  "priceType": "contract/quote",
  "source": "aqaar24",
  "date": "2026-03-17",
  "url": "https://aqaar24.com/أسعار-متر-المقاولات-في-مصر-2026-تشطيب-عظم/",
  "note": "Article does not say whether stages are cumulative or additive."
 },
 {
  "place": "Egypt, residential building, final finishing (تشطيب نهائي)",
  "metric": "build cost",
  "low": 7500,
  "high": 12000,
  "unit": "EGP/m2",
  "priceType": "contract/quote",
  "source": "aqaar24",
  "date": "2026-03-17",
  "url": "https://aqaar24.com/أسعار-متر-المقاولات-في-مصر-2026-تشطيب-عظم/",
  "note": "If stages are cumulative this is the turnkey rate; if additive, turnkey is 16,500-25,000."
 },
 {
  "place": "Egypt, retail shop fit-out, basic",
  "metric": "build cost",
  "low": 6000,
  "high": 6000,
  "unit": "EGP/m2",
  "priceType": "contract/quote",
  "source": "Creative3Design",
  "date": "2026-06-23",
  "url": "https://creativedesignegypt.com/blog/taklifa-tashtib-mahal-matam-tijari-2026",
  "note": "Fit-out only, not structure. Mid 9,000-12,000; luxury 15,000-22,000; restaurant 10,000-30,000+."
 },
 {
  "place": "Egypt, retail shop fit-out, mid",
  "metric": "build cost",
  "low": 9000,
  "high": 12000,
  "unit": "EGP/m2",
  "priceType": "contract/quote",
  "source": "Creative3Design",
  "date": "2026-06-23",
  "url": "https://creativedesignegypt.com/blog/taklifa-tashtib-mahal-matam-tijari-2026",
  "note": "Fit-out only, not structure."
 },
 {
  "place": "Egypt, retail shop fit-out, luxury",
  "metric": "build cost",
  "low": 15000,
  "high": 22000,
  "unit": "EGP/m2",
  "priceType": "contract/quote",
  "source": "Creative3Design",
  "date": "2026-06-23",
  "url": "https://creativedesignegypt.com/blog/taklifa-tashtib-mahal-matam-tijari-2026",
  "note": "Fit-out only, not structure."
 }
];

export const DISTRICT_CLASSES = {
 "code_state": "propertyMarket.js is keyed by city slug (cairo, new_cairo, alexandria) and has NO district field. The district names in the game come from the property listings (institutions.js, megaRealEstate.js), so a district-level price or yield cannot attach to anything until a district dimension exists.",
 "new_business": [
  {
   "district": "New Cairo / Fifth Settlement",
   "basis": "measured: offices 158,100 sale / 1,200 monthly rent, 9.1% gross; Fifth Settlement 210,000 / 1,502, 8.6%",
   "source": "advert medians Nov 2026"
  },
  {
   "district": "Madinaty, Al Rehab, Fourteen Golf (New Cairo satellites)",
   "basis": "classification: master-planned after 2000, same submarket as New Cairo",
   "source": "classification, not measured"
  },
  {
   "district": "Sheikh Zayed / 6 October",
   "basis": "classification: planned west-Cairo business districts after 1995",
   "source": "classification, not measured"
  },
  {
   "district": "New Administrative Capital",
   "basis": "classification: built from 2016",
   "source": "classification, not measured"
  }
 ],
 "old": [
  {
   "district": "Smouha, Sidi Gaber, Sporting, Raml (Alexandria)",
   "basis": "measured: Alexandria shops 90,000 / 459 = 6.1%; offices 42,700 / 206 = 5.8%",
   "source": "advert medians Nov 2026"
  },
  {
   "district": "Maadi",
   "basis": "classification: laid out 1904, established low-rise",
   "source": "classification, not measured"
  },
  {
   "district": "Zamalek, Mohandessin, Dokki, Downtown",
   "basis": "classification: pre-1950 fabric",
   "source": "classification, not measured"
  },
  {
   "district": "Heliopolis, Nasr City",
   "basis": "classification: 1905 and 1960s respectively",
   "source": "classification, not measured"
  }
 ],
 "bands": {
  "new_business_yield_pct": [
   8.5,
   9.8
  ],
  "old_yield_pct": [
   4.6,
   7.3
  ]
 }
};

export const LAND_PER_BUILDABLE = {
 "note": "propertyDev.js plotPrice() charges landPricePerSqm x sizeSqm x floors, so the constant is spent per BUILDABLE m2. Every market source quotes land per PLOT m2. Buildable price = plot price / floors.",
 "formula": "landPerBuildable = plotAskingPerSqm / floors",
 "new_cairo_fifth_settlement": {
  "plot_asking_low": 25000,
  "plot_asking_high": 33500,
  "buildable_at_3_floors": [
   8333,
   11167
  ],
  "buildable_at_4_floors": [
   6250,
   8375
  ],
  "buildable_at_5_floors": [
   5000,
   6700
  ],
  "source": "qawafil-eg 2026-01"
 },
 "alexandria_smouha_villa_district": {
  "plot_asking_low": 87719,
  "plot_asking_high": 87719,
  "buildable_at_3_floors": [
   29240,
   29240
  ],
  "buildable_at_4_floors": [
   21930,
   21930
  ],
  "buildable_at_5_floors": [
   17544,
   17544
  ],
  "source": "beldo live listing 2026-12, single 570 m2 plot"
 },
 "alexandria_average": {
  "plot_asking_low": 4500,
  "plot_asking_high": 5000,
  "buildable_at_4_floors": [
   1125,
   1250
  ],
  "source": "beldo agricultural-road listing 4,500; existing constant 5,000"
 }
};

export const VERDICTS = {
 "residential_15000": "UNCONFIRMED as a turnkey rate, CONFIRMED as plausible. The only dated Egyptian source (aqaar24, 17 Mar 2026) publishes three stage rates and does not say whether they are cumulative or additive. Cumulative reading: turnkey 7,500-12,000, which puts 15,000 ABOVE the published band. Additive reading: turnkey 16,500-25,000, which puts 15,000 just BELOW it. Under either reading the existing band of 12,000-18,000 spans the join between the two readings rather than a measured range. Recommendation: keep 15,000 (it is the only figure that is plausible under both readings) but change the source string to say so.",
 "commercial_16200": "NOT CONFIRMED. No dated Egyptian source gives a per-m2 construction cost for a mall or large retail centre. 16,200 sits inside the published fit-out band (6,000-22,000) but fit-out excludes structure, so it cannot be a construction rate on that evidence. Keep as placeholder and label it in the UI.",
 "land_new_cairo": "CONFIRMED within the dated asking range. The existing 25,000 per sqm with a 18,500-33,500 band sits inside qawafil-eg's Jan 2026 Beit Al Watan asking prices of 25,000-33,500; the band's low end (18,500) is not supported by any dated source.",
 "land_alexandria": "PARTLY CONFIRMED. 5,000 per sqm is a plausible district average but the 12,000 top of the existing range is below a live Smouha villa-district asking price of 87,719 per sqm, so the range is too narrow at the top, not too wide."
};

export const GAPS = [
 "No dated absolute mall rent per sqm for Egypt. JLL, Colliers, Savills and Knight Frank free pages publish direction and vacancy, not the level; the level is in paid reports. Cheapest fix: buy or request the JLL Cairo Retail Q3 2026 report.",
 "No dated Egyptian mall construction cost per sqm from a contractor or cost consultancy (RLB, Turner & Townsend, Gleeds). The 16,200 has no sourced backing.",
 "No Alexandria land median by district from a listing index. beldo and aqarvalu give either single listings or built-property prices per sqm, which are not land.",
 "aqaar24 stage prices: cumulative vs additive is unresolved in the source. Any comparison against a turnkey rate must state which reading it uses."
];

/* The mall rent level is a SHOP ask standing in for a mall rent: the flag travels with the number so the card can
   label it, and the JLL direction block rides beside it so the card can say rents are rising on the measured side. */
export const MALL_RENT = {
 "perSqmMonth": 1379,
 "place": "New Cairo",
 "date": "2026-11-21",
 "source": "ejarat.com price index",
 "note": "median of 271 live ads",
 "priceType": "asking",
 "isStandIn": true
};

export const MALL_DIRECTION = {
 "superRegionalRentPct": 7,
 "primeRentPct": 7.9,
 "vacancyPct": 4.1,
 "vacancyWasPct": 6,
 "date": "2026-11-17",
 "source": "JLL Cairo Retail Q3 2026",
 "url": "https://www.jll.com/en-us/insights/market-dynamics/cairo-retail",
 "note": "JLL publishes the direction, not the level, on the free page; the absolute rent is inside the paid report."
};
