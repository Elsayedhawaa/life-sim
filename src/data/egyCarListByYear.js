/* EGYPTIAN NEW-CAR PRICES BY YEAR, 2007 to 2025, from Egyptian price lists printed in their own year.
   Before this file the showroom had an Egyptian price for 1997 to 1999 (the 1998 guide) and for 2026 only, so every year
   in between opened an empty Egyptian showroom. Each block below is ONE printed list: its source, the date it ran, the
   years it is allowed to price, and one row per catalogue car that the list names.
   A row is [catalogue id, EGP, the trim or line the number belongs to, model year when the list prints one].
   Rules, all of them the reviewer's:
     - a list prices its own year and at most two years either side;
     - a list never prices across the 2003, 2016, 2022 or 2024 (6 March) devaluations (the 2016 list, which is the July one, runs
       before the November float, so it prices 2015 and 2016 only; 2017 comes from lists printed after it);
     - a row says which list its number comes from, so a 2008 price on a 2009 car reads as a 2007 list price;
     - where two lists reach the same year, the one printed nearest to that year wins;
     - the figure is the one the list printed, in pounds. Nothing is converted from dollars, rounded or filled in.
   Where a list gives a range ("from X to Y") the row carries the low end and says so in its trim. Where a list prints
   several trims the row carries the lowest-priced trim it printed unless the trim says otherwise.
   Years with no list here (1990 to 1996 apart from the 1998 guide's reach, and 2001 to 2006) are not priced, and the
   showroom shows no Egyptian car for them. That is a gap in the sources, not a decision about the market. */

const LOW = 'lowest-priced trim on the list';

export const EGY_YEAR_LISTS = [
  {
    listYear: 1999, from: 1997, to: 2001,
    source: 'Autozone Egypt, "Egyptian car prices in 1999 against 2024", 31 Dec 2024, the 1999 column (https://autozone-mag.com/news/9877); Golf is the fourth generation, top trim as the page prints it',
    rows: [
      [1114, 88000, 'Octavia'], [795, 84000, 'Golf (4th generation), highest trim'], [796, 118000, 'Passat']
    ]
  },
  {
    listYear: 2007, from: 2006, to: 2006,
    source: 'Daily News Egypt, "Easy payments means more cars on the road", 2 Feb 2007, prices for the 2007 models which the article calls "very comparative to 2006"; used for 2006 only, manual gearbox, 1300 cc where it prints two engines (https://dailynewsegypt.com/2007/02/02/easy-payments-means-more-cars-on-the-road/)',
    rows: [
      [1111, 98500, 'Corolla 1300 cc manual'], [1117, 88000, 'Lancer 1300 cc manual'], [1119, 89900, 'Elantra manual'], [807, 89500, 'Sunny'],
      [698, 81900, 'Matrix manual'], [1120, 84900, 'Yaris'], [1124, 97500, 'City 1.5 manual']
    ]
  },
  {
    listYear: 2005, from: 2003, to: 2006,
    source: 'El Balad, "Know the prices of new cars in 2005" (a look back at what the same models cost 15 years before), printed 17 Oct 2019 (https://www.elbalad.news/4022152); it prints no trims. A retrospective, not a 2005 price sheet, and a 2007 newspaper (Daily News Egypt, 2 Feb 2007) prints figures up to a quarter away from it for the same car (Lancer 1300 cc 88,000 against 71,000 here, Corolla 1300 cc 98,500 against 89,000). Where it and the forum list both name a car this list wins; the 2003 devaluation is its floor',
    rows: [
      [698, 62000, 'Matrix'], [796, 163000, 'Passat'], [1118, 53000, 'Getz'], [1114, 87000, 'Octavia'], [1111, 89000, 'Corolla'], [1112, 119000, 'Civic'],
      [1115, 57000, 'Corsa'], [1116, 80000, 'Astra'], [1117, 71000, 'Lancer'], [1119, 67000, 'Elantra'], [807, 91000, 'Sunny'], [1120, 69000, 'Yaris'], [1121, 65000, 'Nubira']
    ]
  },
  {
    listYear: 2005, from: 2003, to: 2006,
    source: 'FORUM POST, not a publication: "Egyptian car prices for 2004/2005 models", posted by a member of shonline.ahlamontada.com, 2 Jul 2008 (https://shonline.ahlamontada.com/t1612-topic). Used only for cars the El Balad list does not name; trims as the post prints them',
    rows: [
      [1113, 51975, 'Accent', 2005], [1122, 104900, 'Jazz', 2005], [1123, 129900, 'Coupe', 2005], [1124, 91500, 'City, manual, 2005 model', 2005]
    ]
  },
  {
    listYear: 2007, from: 2007, to: 2009,
    source: 'Egyptian new-car price list for model years 2007 and 2008, carmool.blogspot.com, "Encyclopedia of car prices in Egypt", 6 Dec 2010 (https://carmool.blogspot.com/2010/12/encyclopedia-of-car-prices-in-egypt.html)',
    rows: [
      [0, 104500, 'Corolla 1.3 A/C P/S', 2007], [1, 81900, 'Yaris 1.3 A/C P/S R/C M/T', 2007], [807, 86000, 'Sunny 1.6 M/T', 2007],
      [28, 76990, 'Accent 1.4 F/O M/T', 2007], [105, 89000, 'Lancer 1.3 F/O M/T', 2007], [89, 139900, 'Civic 1.6 A/T', 2007],
      [170, 121900, 'Octavia 1.6 F/O M/T', 2007], [169, 94900, 'Fabia 1.4 F/O A/T hatchback', 2007], [319, 111900, 'Impreza 1.6 F/O M/T', 2007],
      [209, 142900, 'Vitara 1.6 F/O M/T', 2007], [206, 105000, 'Swift 1.5 A/T', 2007], [547, 93000, 'Ibiza 1.4 F/O M/T', 2007],
      [548, 145000, 'Leon 1.6 F/O A/T', 2007], [115, 85990, 'Optra 1.6 M/T', 2007], [179, 210000, 'Passat 1.6 M/T', 2007],
      [204, 169990, 'Jetta 1.6 A/T', 2008], [166, 89990, 'Punto 1.4 M/T', 2007], [695, 115000, 'Tiida sedan 1.6 F/O M/T', 2007],
      [136, 114900, 'Megane 1.6 sedan M/T', 2007], [178, 170000, 'Golf 1.6 A/T', 2008], [2, 560000, 'Camry 2.4 F/O A/T', 2007]
    ]
  },
  {
    listYear: 2012, from: 2010, to: 2012,
    source: 'Masrawy, "Car prices in Egypt 2012", 6 Aug 2012 (https://www.masrawy.com/autos/autos_news/details/2012/8/6/47081/)',
    rows: [
      [89, 157900, 'Civic 1.6 A/T', 2010], [812, 96000, 'Accent RB 1.6 M/T', 2012], [692, 68000, 'Verna 1.6 A/C R/C P/S M/T', 2012],
      [813, 116000, 'Elantra 1.6 M/T', 2012], [29, 64500, 'i10 1.1 A/C P/S R/C M/T'], [30, 89900, 'i20 1.4 F/O M/T', 2012],
      [31, 105500, 'i30 1.6 M/T', 2012], [48, 105000, 'Cerato 1.6 LX F/O M/T', 2012], [50, 73500, 'Picanto 1.3 M/T', 2012],
      [49, 92000, 'Rio 1.6 F/O A/T', 2012], [52, 173000, 'Sportage 1.6 A/T', 2012], [115, 92000, 'Optra 1.6 M/T'],
      [117, 273990, 'Captiva 3.2 F/O A/T', 2012], [166, 73900, 'Punto 1.3 M/T'], [162, 133900, '500 1.3 F/O A/T'],
      [291, 157000, 'Focus 1.6 F/O A/T'], [292, 129000, 'Fiesta 1.4 F/O A/T 5-door'], [293, 200000, 'Mondeo 1.6 F/O M/T S/R'],
      [360, 64000, 'Niva 1.7 P/S R/C C/L'], [44, 137900, 'Veloster 1.6 F/O M/T', 2012], [32, 320000, 'Sonata 2.0 A/T', 2012],
      [34, 525000, 'Santa Fe 3.5 F/O A/T 4x4'], [33, 333000, 'ix35 2.0 2WD F/O A/T', 2012], [430, 230000, 'A3 1.4 F/O A/T'],
      [431, 299000, 'A4 1.8 A/T'], [433, 620000, 'A6 2.0 F/O A/T', 2012], [438, 510000, 'Q5 2.0 F/O A/T'],
      [439, 1280000, 'Q7 3.0 F/O A/T'], [375, 239900, '316i 1.6 F/O A/T Premium'], [373, 235000, '116i 1.6 F/O A/T Premium'],
      [380, 289000, 'X1 2.0 F/O A/T', 2012], [382, 480000, 'X3 3.0 A/T', 2012], [377, 535000, '523i 2.5 F/O A/T'],
      [59, 425000, 'Carnival 2.7 EX F/O A/T'], [53, 465000, 'Sorento 2.4 F/O A/T'], [331, 269900, 'Wrangler 3.8 F/O A/T Unlimited'],
      [333, 354900, 'Cherokee 3.7 F/O A/T LX'], [332, 730000, 'Grand Cherokee 5.7 F/O A/T Panorama'], [309, 129900, 'Mazda3 1.6 F/O A/T'],
      [154, 148800, 'C4 1.6 A/T', 2012], [157, 138800, 'Berlingo 1.6 F/O M/T', 2012], [105, 99900, 'Lancer 1.3 F/O M/T'],
      [73, 165000, 'Qashqai 1.6 F/O M/T', 2012], [74, 225000, 'X-Trail 2.5 F/O A/T', 2012], [76, 225000, 'Juke Platinum 1.6 F/O A/T', 2012],
      [807, 89000, 'Sunny 1.6 M/T', 2012], [695, 115000, 'Tiida 1.6 A/T sedan'], [541, 109000, 'Corsa 1.4 F/O M/T', 2012],
      [542, 179900, 'Astra 1.6 F/O A/T', 2012], [147, 199900, '3008 1.6 A/T'], [135, 126000, 'Duster 1.6 2WD F/O M/T', 2012],
      [136, 135000, 'Megane 1.6 hatchback A/T', 2012], [547, 134888, 'Ibiza 1.6 F/O A/T hatchback', 2012], [548, 168888, 'Leon 1.6 F/O A/T', 2012],
      [171, 213000, 'Superb F/O M/T', 2012], [170, 158000, 'Octavia 1.6 F/O M/T Fantasia', 2012], [319, 149900, 'Impreza 1.5 F/O A/T'],
      [693, 205000, 'Avensis 1.6 F/O M/T', 2012], [1, 132900, 'Yaris 1.5 F/O A/T'], [0, 154900, 'Corolla 1.6 F/O A/T', 2012],
      [194, 290000, 'Scirocco 1.4 F/O A/T'], [190, 228000, 'Touran 1.4 F/O A/T', 2012], [183, 132000, 'Polo 1.4 F/O A/T', 2012],
      [178, 176000, 'Golf 1.6 A/T', 2012], [179, 235000, 'Passat 1.4 F/O A/T', 2012], [204, 160000, 'Jetta 1.6 A/T'],
      [454, 398000, 'XC60 2.0 F/O A/T'], [455, 680000, 'XC90 3.2 F/O A/T'], [363, 225000, 'Cooper 1.6 A/T'],
      [365, 280000, 'Countryman 1.6 F/O A/T Comfort Edition'], [403, 333000, 'C180 1.6 F/O A/T Kompressor Classic', 2012],
      [404, 578000, 'E 250 1.8 F/O A/T Elegance'], [425, 438000, 'GLK 300 3.0 F/O A/T', 2010], [560, 1275000, 'Cayenne 3.6 F/O A/T']
    ]
  },
  {
    listYear: 2014, from: 2013, to: 2015,
    source: 'Al Borsa News, "The full list of car prices in Egypt", 22 Apr 2014, model-year 2014 rows (https://www.alborsaanews.com/2014/04/21/549586)',
    rows: [
      [692, 75500, 'Verna 1.6 manual', 2014], [29, 81900, 'i10, ' + LOW, 2014], [812, 119000, 'Accent, ' + LOW, 2014], [813, 140900, 'Elantra, ' + LOW, 2014],
      [46, 510000, 'i40', 2014], [32, 400000, 'Sonata, ' + LOW, 2014], [34, 630000, 'Santa Fe, ' + LOW, 2014], [33, 202000, 'ix35, ' + LOW, 2014],
      [44, 155000, 'Veloster, ' + LOW, 2014], [50, 85900, 'Picanto, ' + LOW, 2014], [49, 113000, 'Rio, ' + LOW, 2014], [48, 134000, 'Cerato, ' + LOW, 2014],
      [52, 208000, 'Sportage, ' + LOW, 2014], [68, 104500, 'Sunny, ' + LOW, 2014], [695, 120000, 'Tiida, ' + LOW, 2014], [76, 177000, 'Juke', 2014],
      [73, 190000, 'Qashqai', 2014], [74, 225000, 'X-Trail', 2014], [82, 730000, 'Pathfinder', 2014], [1, 139900, 'Yaris, ' + LOW, 2014],
      [0, 162900, 'Corolla, ' + LOW, 2014], [693, 236000, 'Avensis', 2014], [9, 310000, 'Fortuner, ' + LOW, 2014], [2, 764000, 'Camry', 2014],
      [6, 1600000, 'Land Cruiser, ' + LOW, 2014], [105, 118000, 'Lancer, ' + LOW, 2014], [108, 840000, 'Pajero', 2014], [89, 198500, 'Civic, ' + LOW, 2014],
      [115, 117000, 'Optra', 2014], [117, 280000, 'Captiva', 2014], [166, 110000, 'Punto Evo, ' + LOW, 2014], [292, 158000, 'Fiesta', 2014],
      [291, 178000, 'Focus, ' + LOW, 2014], [206, 93500, 'Swift', 2014], [214, 79000, 'Celerio', 2014], [170, 223000, 'Octavia, ' + LOW, 2014],
      [183, 149900, 'Polo, ' + LOW, 2014], [178, 200000, 'Golf, ' + LOW, 2014], [204, 226000, 'Jetta, ' + LOW, 2014], [179, 266000, 'Passat', 2014],
      [180, 322000, 'Tiguan', 2014], [186, 890000, 'Touareg', 2014], [194, 295000, 'Scirocco', 2014], [547, 142000, 'Ibiza, ' + LOW, 2014],
      [548, 160000, 'Leon, ' + LOW, 2014], [541, 137500, 'Corsa, ' + LOW, 2014], [542, 176000, 'Astra, ' + LOW, 2014], [546, 245000, 'Insignia', 2014],
      [135, 139000, 'Duster, ' + LOW, 2014], [136, 159900, 'Megane, ' + LOW, 2014], [145, 150000, '208', 2014], [149, 107900, '301, ' + LOW, 2014],
      [147, 207900, '3008', 2014], [148, 231000, '5008, ' + LOW, 2014], [150, 241000, '508, ' + LOW, 2014], [154, 169000, 'C4, ' + LOW, 2014],
      [309, 160000, 'Mazda3, ' + LOW, 2014], [319, 159900, 'Impreza, ' + LOW, 2014], [323, 194900, 'XV', 2014], [322, 419000, 'Forester', 2014],
      [320, 439000, 'Legacy', 2014], [326, 459000, 'BRZ', 2014], [363, 225000, 'Cooper, ' + LOW, 2014], [365, 285000, 'Countryman, ' + LOW, 2014],
      [402, 298000, 'A 200, ' + LOW, 2014], [406, 294000, 'CLA, ' + LOW, 2014], [403, 349000, 'C 180', 2014], [404, 508000, 'E 200, ' + LOW, 2014],
      [425, 428000, 'GLK, ' + LOW, 2014], [373, 264000, '116, ' + LOW, 2014], [375, 304000, '316, ' + LOW, 2014], [380, 330000, 'X1, ' + LOW, 2014],
      [382, 475000, 'X3, ' + LOW, 2014], [377, 528000, '520, ' + LOW, 2014], [378, 1200000, '740', 2014], [430, 235000, 'A3, ' + LOW, 2014],
      [431, 485000, 'A4', 2014], [432, 480000, 'A5', 2014], [433, 599000, 'A6', 2014], [437, 340000, 'Q3, ' + LOW, 2014], [438, 630000, 'Q5', 2014],
      [331, 299900, 'Wrangler', 2014], [333, 355000, 'Cherokee, ' + LOW, 2014], [332, 790000, 'Grand Cherokee, ' + LOW, 2014], [454, 398000, 'XC60', 2014],
      [455, 740000, 'XC90', 2014], [484, 890000, 'Range Rover, ' + LOW, 2014], [479, 1200000, 'Discovery (LR4)', 2014], [488, 690000, 'XF', 2014],
      [489, 1290000, 'XJ', 2014], [563, 1921000, 'Panamera, ' + LOW, 2014], [560, 1235000, 'Cayenne, ' + LOW, 2014], [556, 2615000, '911, ' + LOW, 2014]
    ]
  },
  {
    listYear: 2016, from: 2015, to: 2016, beforeDevaluation: 2016, /* printed in July, before the November float: it may price the year of the float, as the old side of it */
    source: 'Al Anba (Kuwait), "Learn the prices of the new 2016 cars in Egypt", 2 Jul 2016, from Egyptian dealer sources, printed before the November 2016 float (https://www.alanba.com.kw/ar/arabic-international-news/egypt-news/664203/)',
    rows: [
      [692, 93000, 'Verna manual, "starts from"', 2016], [29, 88000, 'i10 manual', 2016], [813, 165000, 'Elantra, "starts from"', 2016],
      [812, 146000, 'Accent, "starts from"', 2016], [32, 520000, 'Sonata Top Line automatic', 2016], [33, 259000, 'ix35 automatic full option', 2016],
      [135, 145000, 'Duster', 2016], [206, 117000, 'Swift automatic 1200cc hatchback', 2016], [68, 105000, 'Sunny manual', 2016],
      [74, 240000, 'X-Trail', 2016], [695, 165000, 'Tiida automatic hatchback', 2016], [73, 190000, 'Qashqai automatic', 2016],
      [9, 385000, 'Fortuner automatic 2700cc', 2016], [0, 195000, 'Corolla, "starts from"', 2016], [1, 142000, 'Yaris', 2016],
      [6, 1700000, 'Land Cruiser 4700cc', 2016], [115, 125000, 'Optra automatic', 2016], [49, 137000, 'Rio manual', 2016],
      [50, 98000, 'Picanto manual', 2016], [48, 147000, 'New Cerato manual', 2016], [170, 223000, 'Octavia A7 automatic', 2016],
      [169, 160000, 'Fabia automatic', 2016], [183, 165000, 'Polo full-option sedan automatic', 2016], [178, 249000, 'Golf automatic', 2016],
      [179, 225000, 'Passat automatic, "starts from"', 2016], [204, 222000, 'Jetta automatic', 2016], [105, 131500, 'Lancer JT, "starts from"', 2016],
      [108, 750000, 'Pajero', 2016]
    ]
  },
  {
    listYear: 2018, from: 2017, to: 2018,
    source: 'Al Watan, "Want to buy a car? Your guide to car prices in the Egyptian market", 13 Nov 2018 (https://www.elwatannews.com/news/details/3795573)',
    rows: [
      [149, 269990, '301 Active', 2018], [150, 479990, '508 Active', 2018], [146, 379990, '2008 Active Pack', 2018], [147, 539990, '3008 Active', 2018],
      [148, 619990, '5008 Active', 2018], [375, 780000, '3 Series 320i LCI', 2018], [380, 760000, 'X1 sDrive20i xLine', 2018], [382, 1375000, 'X3 xDrive30i xLine', 2018],
      [377, 1250000, '5 Series G30 520i Luxury Line, CBU', 2018], [374, 600000, '2 Series Active Tourer', 2018], [376, 900000, '4 Series Gran Coupe 418i Exclusive', 2018],
      [383, 1425000, 'X4 xDrive35i M Sport', 2018], [385, 2050000, 'X6 xDrive50i M Sport', 2018], [135, 322000, 'Duster, low end of 322,000 to 366,000', 2018],
      [136, 333000, 'Megane Grand Coupe, low end of 333,000 to 466,000', 2018], [541, 289990, 'Corsa facelift base', 2018], [542, 342990, 'Astra NB Highline', 2018],
      [546, 538000, 'Insignia Grand Sport Elegance', 2018], [544, 439000, 'Crossland X Innovation', 2018], [115, 223900, 'Optra GP52', 2018],
      [215, 279990, 'ZS Classic', 2018]
    ]
  },
  {
    listYear: 2019, from: 2017, to: 2019,
    source: 'Al Ain News, "Car prices in Egypt 2019", written 17 Oct 2018 and updated 6 Jun 2019 (https://al-ain.com/article/car-prices-in-egypt-2019)',
    rows: [
      [0, 321000, 'Corolla automatic, base trim', 2019], [1, 230000, 'Yaris automatic 3-door 1000cc', 2019], [692, 180500, 'Verna GL manual', 2019],
      [812, 262500, 'Accent RB hatchback GL automatic', 2019], [27, 255900, 'Elantra HD CKD GL automatic', 2019], [33, 465000, 'Tucson 1.6 GL automatic', 2019],
      [52, 455000, 'Sportage LX 1.6 automatic', 2019], [48, 330000, 'Cerato LX automatic', 2019], [50, 285000, 'Picanto Highline automatic', 2019]
    ]
  },
  {
    listYear: 2020, from: 2018, to: 2021,
    source: 'Yalla Business, "Car prices 2020: new developments in the May lists", 15 May 2020 (https://yalla.business/article/17734/)',
    rows: [
      [29, 229900, 'i10, low end of 229,900 to 249,900', 2020], [27, 432900, 'Elantra', 2020], [35, 405000, 'Creta', 2020], [33, 560000, 'Tucson', 2020],
      [812, 339900, 'Accent', 2020], [135, 346000, 'Duster', 2020], [136, 386000, 'Megane', 2020], [91, 759000, 'CR-V', 2020], [89, 459000, 'Civic', 2020],
      [50, 285000, 'Picanto', 2020], [48, 389900, 'Cerato', 2020], [49, 340000, 'Rio', 2020], [52, 519900, 'Sportage', 2020], [53, 849900, 'Sorento', 2020],
      [14, 570000, 'C-HR, top trim', 2020], [10, 395000, 'Rush', 2020], [9, 925000, 'Fortuner', 2020], [0, 450000, 'Corolla', 2020], [1, 305000, 'Yaris', 2020],
      [148, 665000, '5008', 2020], [149, 260000, '301', 2020], [146, 315000, '2008', 2020], [147, 600000, '3008', 2020], [150, 600000, '508', 2020],
      [207, 210000, 'Swift Dzire', 2020], [68, 180000, 'Sunny, low end of 180,000 to 221,000', 2020], [73, 461000, 'Qashqai', 2020], [69, 317000, 'Sentra', 2020],
      [108, 1650000, 'Pajero', 2020], [542, 300000, 'Astra', 2020], [546, 490000, 'Insignia', 2020], [545, 490000, 'Grandland', 2020], [544, 345000, 'Crossland', 2020],
      [115, 215500, 'Optra', 2020]
    ]
  },
  {
    listYear: 2021, from: 2019, to: 2021,
    source: 'Yalla Business, "Car prices in Egypt 2021: latest prices updated", 15 Jan 2021 (https://yalla.business/article/26565/); each row is the low end of the range the page prints',
    rows: [
      [215, 254990, 'ZS', 2021], [216, 399990, 'HS', 2021], [217, 319990, 'RX5', 2021], [218, 216990, 'MG5', 2021], [148, 564990, '5008', 2021],
      [149, 226000, '301', 2021], [146, 344990, '2008', 2021], [147, 509990, '3008', 2021], [0, 295000, 'Corolla', 2021], [10, 340000, 'Rush', 2021],
      [9, 750000, 'Fortuner', 2021], [812, 210900, 'Accent', 2021], [27, 238900, 'Elantra', 2021], [35, 360000, 'Creta', 2021], [33, 414900, 'Tucson', 2021],
      [136, 279000, 'Megane', 2021], [135, 288000, 'Duster', 2021], [48, 309900, 'Cerato', 2021], [52, 399900, 'Sportage', 2021], [206, 206900, 'Swift', 2021],
      [207, 204900, 'Swift Dzire', 2021], [68, 179900, 'Sunny', 2021], [73, 370000, 'Qashqai', 2021], [69, 266000, 'Sentra', 2021], [76, 352500, 'Juke', 2021]
    ]
  },
  {
    listYear: 2022, from: 2022, to: 2023,
    source: 'Egy-Car, "New car prices in Egypt after the latest increases, November 2022", 25 Nov 2022 (https://www.egy-car.com/cars-prices-egypt-november-2022); each row is the low end of the range the page prints',
    rows: [
      [181, 800000, 'T-Roc', 2022], [179, 990000, 'Passat', 2022], [180, 1075000, 'Tiguan', 2022], [186, 2400000, 'Touareg', 2022], [178, 950000, 'Golf', 2022],
      [547, 555000, 'Ibiza', 2022], [551, 625000, 'Arona', 2022], [548, 830000, 'Leon', 2022], [549, 800000, 'Ateca', 2022], [550, 1100000, 'Tarraco', 2022],
      [136, 534000, 'Megane', 2022], [135, 444000, 'Duster', 2022], [115, 358500, 'Optra', 2022], [812, 360000, 'Accent RB', 2022], [27, 430000, 'Elantra HD', 2022],
      [215, 490000, 'ZS', 2022], [217, 650000, 'RX5', 2022], [216, 730000, 'HS', 2022], [219, 560000, '6', 2022], [218, 420000, '5', 2022],
      [69, 451500, 'Sentra', 2022], [68, 306400, 'Sunny', 2022], [52, 790000, 'Sportage', 2022], [48, 540000, 'Cerato', 2022], [552, 590000, 'Tivoli', 2022],
      [430, 990000, 'A3', 2022], [431, 1350000, 'A4', 2022], [440, 3300000, 'Q8', 2022], [439, 2550000, 'Q7', 2022], [437, 1150000, 'Q3', 2022],
      [436, 880000, 'Q2', 2022], [432, 1700000, 'A5', 2022], [433, 2150000, 'A6', 2022], [246, 735000, 'H6', 2022], [245, 595000, 'Jolion', 2022],
      [261, 589000, 'CS35 Plus', 2022], [253, 650000, 'Okavango', 2022], [252, 570000, 'Coolray', 2022], [161, 500000, 'Tipo sedan', 2022]
    ]
  },
  {
    listYear: 2024, from: 2023, to: 2024, beforeDevaluation: 2024, /* printed 17 Feb 2024, before the 6 Mar 2024 float: it may price 2024 as the old side, never 2025 */
    source: 'Sayarat El Youm, "New car prices, February 2024", dated 17 Feb 2024, model-year 2024 rows (https://sayaratelyoum.com/), a page its publisher has kept updating; rows state their model year',
    rows: [
      [812, 860000, 'Accent RB Tinted Glass', 2024], [27, 890000, 'Elantra HD GL Highline 15 inch', 2024], [48, 1449000, 'Grand Cerato LX FO', 2024],
      [52, 2099900, 'Sportage LX CAM', 2024], [53, 3749900, 'Sorento Top Line 7 seats', 2024], [0, 1475000, 'Corolla Active', 2024], [9, 3500000, 'Fortuner', 2022],
      [252, 1249900, 'Coolray Comfort', 2024], [253, 1599900, 'Okavango Premium', 2024], [135, 1110000, 'Duster Vision', 2024], [136, 1290000, 'Megane Vision', 2024],
      [139, 1750000, 'Austral Evolution', 2024], [239, 1335000, 'Tiggo 8 5 seats, first trim', 2024], [240, 740000, 'Arrizo 5 1.5 MT Baseline', 2024],
      [238, 1125000, 'Tiggo 7 first trim', 2024], [149, 1099990, '301 Active', 2024], [151, 2609990, '408 Allure Pack', 2024], [146, 1979990, '2008 Allure', 2024],
      [148, 2569990, '5008 1.6 A/T Active', 2024], [153, 1230000, 'C3 Feel', 2024], [154, 1725000, 'C4 Feel', 2024], [158, 1440000, 'C3 Aircross Feel', 2024],
      [544, 1849990, 'Crossland Topline', 2024], [543, 2099990, 'Mokka GS Line', 2024], [545, 2349990, 'Grandland Highline+', 2024], [161, 1800000, 'Tipo Highline', 2024],
      [218, 1000000, 'MG 5 Standard', 2023], [219, 1400000, 'MG 6 Luxury, black interior', 2024], [215, 1150000, 'ZS Comfort', 2024], [217, 1700000, 'RX5 Comfort accessorized', 2024],
      [291, 1390000, 'Focus Trend', 2024], [373, 2200000, '116i Sport Line', 2024], [374, 2400000, '218i Sport Line', 2024], [375, 2900000, '320i Advantage', 2024],
      [376, 3700000, '4 Series M Sport', 2024], [378, 9900000, '740i', 2024], [380, 2750000, 'X1 xLine', 2024], [382, 4600000, 'X3 xLine', 2024],
      [274, 1259000, 'X70 first trim', 2024], [278, 1489000, 'Dashing first trim', 2024]
    ]
  },
  {
    listYear: 2025, from: 2025, to: 2025,
    source: 'Al Masry Al Youm, "New car prices in Egypt 2025", 21 Jun 2025 (https://www.almasryalyoum.com/news/details/3481036); where the page prints a range the row carries the low end',
    rows: [
      [68, 695000, 'Sunny, low end of 695,000 to 795,000', 2025], [28, 689000, 'Accent RB, first trim', 2025], [170, 2000000, 'Octavia, low end of 2,000,000 to 3,000,000', 2025],
      [481, 4600000, 'Range Rover Evoque 2024, "starts from"', 2024], [482, 5035000, 'Range Rover Velar 2025, "starts from"', 2025], [385, 9250000, 'X6 4.4 A/T M60i', 2025],
      [551, 1319000, 'Arona crossover', 2025], [549, 1749000, 'Ateca, first of two trims', 2025], [548, 1499000, 'Leon hatchback, single trim', 2025], [453, 2450000, 'XC40 Essential, after the cut', 2025]
    ]
  },
  {
    listYear: 2025, from: 2025, to: 2025,
    source: 'Al Ain News, "New car prices in Egypt 2025", 4 Mar 2025, quoting Yallamotor (https://al-ain.com/article/new-car-prices-egypt-2025)',
    rows: [
      [403, 2350000, 'C-Class C 180', 2025], [406, 1950000, 'CLA 200', 2025], [404, 3350000, 'E-Class E 200', 2025], [27, 1375000, 'Elantra 1.6L Shadow', 2025],
      [33, 1890000, 'Tucson 1.6L T-GDI Blaze FWD', 2025], [0, 1400000, 'Corolla 1.6L Active', 2025], [9, 3300000, 'Fortuner 2.7L Smart 4x2', 2025],
      [48, 1249500, 'Cerato 1.6L LX Full Option', 2025]
    ]
  }
];

/* RECORDED AS COPIED, NOT SOURCED: safety, happiness (hap), prestige and depreciationPct on car_1111 to car_1124, and the fuel code 'E' on all of them, are the
   values of the nearest existing catalogue rows of the same class. The class is named here so nobody reads them as sourced:
     econ    (Accent LC, Corsa C, Getz, Yaris I):                      safety 7, hap 1, prestige 0, depreciationPct 10  (copied from Lanos, car_699)
     compact (Corolla E120, Civic ES, Octavia I, Astra G, Lancer CS, Elantra XD, Nubira III, Jazz I, City IV): safety 8, hap 2, prestige 1, depreciationPct 11  (copied from Matrix, car_698)
     sport   (Coupe, Tiburon GK):                                      safety 5, hap 3, prestige 2, depreciationPct 12  (copied from Civic Si EK, car_801)
   fuel code 'E' copied from Lanos, Corolla E100 and Civic EG. */
export const EGY_PERIOD_COPIED_FIELDS = { econ: 'car_699', compact: 'car_698', sport: 'car_801' };

/* Where each period row added with these lists got its specs (horsepower, mpg from the printed combined l/100 km or EPA city/highway, seats, years on sale).
   Horsepower is the figure printed, PS counted as hp. Safety, happiness, prestige and depreciation are NOT sourced: they are the values of the nearest
   existing row of the same class and are flagged for the reviewer. priceUsd2026 on these rows is the Egyptian list price taken through the game's own
   exchange rate, never a dollar source. Years on sale are the years a printed Egyptian list names the car, inside the model's own run. */
export const EGY_PERIOD_SPEC_SOURCES = {
  car_1111: 'Corolla E120 1.6 sedan, 110 hp, 7.8 l/100 km: https://cc.autodana.eu/toyota/corolla/e120/60261-toyota-corolla-e120-sedan-1-6-at-110-hp-2000-2008/',
  car_1112: 'Civic ES 1.7, 115 hp @ 6,100, EPA 29/38 automatic: https://hondanews.com/en-US/honda-automobiles/releases/release-db716ff6ead21e5b8aa11d004c34c4cb-2004-honda-civic-sedan-specifications ; built 2001 to 2005: https://carbuzz.com/cars/honda/civic-es-en-em2-7th-generation/',
  car_1113: 'Accent LC 1.5, 75 kW (102 PS), 6.8 l/100 km: https://www.autokostencheck.de/Hyundai/Hyundai-Accent/Accent/accent-1-5-fliessheck-lc_12654/verbrauch/ ; https://autogidas.lt/en/auto-katalogas/hyundai/accent/lc-1.5-gls-2000-2003-k72936',
  car_1114: 'Octavia I 1.6, 102 PS: https://www.ultimatespecs.com/car-specs/Skoda/5640/Skoda-Octavia-1-16.html ; 7.3 l/100 km NEDC: https://wyborkierowcow.pl/danetechniczne/technical-data/skoda/octavia/1-gen-octavia/octavia-i-sedan-09-00-09-04/skoda-octavia-1-6-generation-i-2000-2004-dane-techniczne/',
  car_1115: 'Corsa C 1.4 Twinport, 90 PS: https://www.car.info/en-se/opel/corsa/corsa-5-door-14-twinport-m5-2004-121450 ; 5.9 l/100 km mixed: https://www.carsplusplus.com/specs2004/opel_corsa_14_twinport.php',
  car_1116: 'Astra G 1.6 16V, 101 hp, 7.5 l/100 km: https://www.autodata1.com/en/car/opel/astra/astra-g-16-16v-101-hp',
  car_1117: 'Lancer CS 1.6, 72 kW (98 PS), 6.8 l/100 km: https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/mitsubishi/lancer/7generation/996194/',
  car_1118: 'Getz 1.4 16V, 97 hp, 7 l/100 km, built 2004 to 2009: https://www.auto-data.net/en/hyundai-getz-1.4-i-16v-97hp-13783',
  car_1120: 'Yaris I facelift 1.3 VVT-i, 87 hp, 5.6 l/100 km, built 2003 to 2005: https://www.auto-data.net/en/toyota-yaris-i-facelift-2003-3-door-1.3-vvt-i-87hp-50706',
  car_1121: 'Nubira III 1.6 16V automatic, 110 hp, 8.1 l/100 km, built 2004 to 2005: https://www.auto-data.net/en/daewoo-nubira-iii-1.6-i-16v-110hp-automatic-23981',
  car_1122: 'Jazz 1.4 i-DSI, 83 PS, 49.6 UK mpg combined (41 US mpg): https://en.club-honda.eu/manual_download.php?id=3614',
  car_1123: 'Hyundai Tiburon GK facelift coupe 2.0 AT, 140 hp, 9.4 l/100 km, 4 seats, built 2005 to 2006: https://cc.autodana.eu/hyundai/tiburon/gk-f-l-redesign/28439-hyundai-tiburon-gk-f-l-redesign-coupe-2-0-at-140-hp-2005-2006/',
  car_1124: 'City IV (2002 to 2008) 1.5 MT 88 hp, 8.3 l/100 km: https://www.carspecsguru.com/honda/city/1166/1793 (a catalogue aggregator, not a maker sheet)',
  car_1119: 'Elantra XD 1.6, 107 PS, 7.4 l/100 km: https://autokarma.pl/hyundai-elantra-xd-16/ (one source; 105 hp on https://carlook.net/db/hyundai/elantra_xd/3rd/sedan4d/16_at/)'
};

/* The printed list that prices catalogue row `id` in `year`, or null: the list nearest to that year among those allowed to reach it. */
export function egyYearListRow(id, year) {
  const y = Number(year);
  if (!Number.isFinite(y)) return null;
  const key = String(id).replace(/^car_/, '');
  let best = null;
  for (const L of EGY_YEAR_LISTS) {
    if (y < L.from || y > L.to) continue;
    const hit = L.rows.find((r) => String(r[0]) === key);
    if (!hit) continue;
    const gap = Math.abs(L.listYear - y);
    if (!best || gap < best.gap) best = { gap, L, hit };
  }
  if (!best) return null;
  const [, egp, trim, modelYear] = best.hit;
  return { kind: 'official', egp, trim, modelYear: modelYear || best.L.listYear, listYear: best.L.listYear, assembled: false, source: best.L.source };
}

/* The lists that priced the cars on a year's Egyptian showroom, for the one caveat line on that screen. */
export function egyListYearsUsed(rows) {
  return [...new Set(rows.filter(Boolean).map((r) => r.listYear).filter(Boolean))].sort((a, b) => a - b);
}

/* NAMED UNSOURCED ITEMS, left as they are on purpose. Do not re-derive: the dead end is that no Egyptian list names the engine.
   Sunny N16 (car_807), Golf Mk4 (car_795) and Passat B5 (car_796) carry hp 165 and safety 5. Those are the catalogue's template for G-fuel rows
   (Civic Si EK, S2000 carry the same two numbers), not figures for these cars. The Egyptian lists print them as "Sunny", "Golf (4th generation),
   highest trim" and "Passat" with no engine, so the right hp cannot be picked without guessing which engine Egypt sold. */
export const EGY_UNSOURCED_PERIOD_SPECS = {
  car_807: { fields: ['hp', 'safety'], now: { hp: 165, safety: 5 }, why: 'template values; no Egyptian list names the engine' },
  car_795: { fields: ['hp', 'safety'], now: { hp: 165, safety: 5 }, why: 'template values; the 1999 list names only the highest trim, not the engine' },
  car_796: { fields: ['hp', 'safety'], now: { hp: 165, safety: 5 }, why: 'template values; no Egyptian list names the engine' }
};
