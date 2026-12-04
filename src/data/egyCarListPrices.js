/* v494 — EGYPTIAN PRICES FOR THE SHOWROOM, row by row, from the reviewer's Egyptian price file of 2 Dec 2026.
   Three kinds of figure, and the showroom says which one it is showing:
     official  the distributor's own published price in EGP, with the trim it belongs to and the date it took effect
     estimate  a market estimate, a range rather than a list price; the row is priced at its midpoint and labelled an estimate
     (none)    no Egyptian figure at all: the showroom falls back to the catalogue's dollar price times FX and labels it a
               converted price, never an Egyptian one
   The old class-based customs multiplier is gone. Comparing official prices with catalogue dollars times the 55.83 anchor
   gives a median ratio of 1.04 but a spread of 0.59 to 4.29 inside the same classes, so no single multiplier fits it and the
   distributor price is the only figure that does.
   Two flags travel with the rows: trimMatched means the catalogue name names a trim and the price is that trim's; baseTrimPriced
   means the price comes from the base model's entry trim because the catalogue row is a variant name, and the row says so. */

import { egyYearListRow } from './egyCarListByYear.js';

export const EGY_PRICE_SOURCE = 'Egyptian distributor price list and market pages, read 2 Dec 2026';

export const EGY_PRICE_ROWS = {
  "car_68": { kind: 'official', egp: 665000, trim: "Base MT", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/sunny" },
  "car_956": { kind: 'official', egp: 665000, trim: "Base MT", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/nissan/sunny" },
  "car_0": { kind: 'official', egp: 1280000, trim: "Active", effective: "October 8, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_846": { kind: 'official', egp: 1280000, trim: "Active", effective: "October 8, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_27": { kind: 'official', egp: 1060000, trim: "Baseline", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/elantra" },
  "car_887": { kind: 'official', egp: 1060000, trim: "Baseline", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/elantra" },
  "car_115": { kind: 'official', egp: 804900, trim: "LS", effective: "November 9, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chevrolet/optra" },
  "car_1037": { kind: 'official', egp: 804900, trim: "LS", effective: "November 9, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/chevrolet/optra" },
  "car_28": { kind: 'official', egp: 730000, trim: "GL", effective: "October 17, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/accent" },
  "car_889": { kind: 'official', egp: 730000, trim: "GL", effective: "October 17, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/accent" },
  "car_52": { kind: 'official', egp: 1850000, trim: "LX", effective: "October 27, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/sportage" },
  "car_929": { kind: 'official', egp: 1850000, trim: "LX", effective: "October 27, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/kia/sportage" },
  "car_170": { kind: 'official', egp: 1825000, trim: "Selection Loft", effective: "October 13, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/skoda/octavia" },
  "car_136": { kind: 'official', egp: 1220000, trim: "Dynamic", effective: "April 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/renault/prices" },
  "car_1074": { kind: 'official', egp: 1220000, trim: "Dynamic", effective: "April 15, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/renault/prices" },
  "car_33": { kind: 'official', egp: 1850000, trim: "Smart Shadow", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/tucson" },
  "car_899": { kind: 'official', egp: 1850000, trim: "Smart Shadow", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/tucson" },
  "car_815": { kind: 'official', egp: 1850000, trim: "Smart Shadow", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/tucson" },
  "car_73": { kind: 'official', egp: 1650000, trim: "N-Connecta", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/qashqai" },
  "car_965": { kind: 'official', egp: 1650000, trim: "N-Connecta", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/nissan/qashqai" },
  "car_147": { kind: 'official', egp: 2099990, trim: "Allure", effective: "June 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_785": { kind: 'official', egp: 2399990, trim: "GT", effective: "June 22, 2026", trimMatched: true, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_1093": { kind: 'official', egp: 2099990, trim: "Allure", effective: "June 22, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_161": { kind: 'official', egp: 770000, trim: "Entry", effective: "October 20, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/fiat/tipo" },
  "car_541": { kind: 'estimate', low: 1050000, high: 1190000, asOf: "October 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/opel/corsa" },
  "car_135": { kind: 'official', egp: 1195000, trim: "Authentic", effective: "April 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/renault/prices" },
  "car_1072": { kind: 'official', egp: 1195000, trim: "Authentic", effective: "April 15, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/renault/prices" },
  "car_69": { kind: 'official', egp: 1050000, trim: "Premium", effective: "April 10, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/sentra" },
  "car_958": { kind: 'official', egp: 1050000, trim: "Premium", effective: "April 10, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/nissan/sentra" },
  "car_180": { kind: 'official', egp: 2590000, trim: "R-Line", effective: "March 30, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volkswagen/tiguan" },
  "car_172": { kind: 'official', egp: 2625000, trim: "Selection Loft", effective: "October 13, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/skoda/kodiaq" },
  "car_240": { kind: 'official', egp: 715000, trim: "MT", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chery/arrizo-5" },
  "car_382": { kind: 'official', egp: 4350000, trim: "X3 20 xLine", effective: "June 1, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_178": { kind: 'official', egp: 1890000, trim: "Life", effective: "November 12, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volkswagen/golf" },
  "car_238": { kind: 'official', egp: 1125000, trim: "Comfort", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chery/tiggo-7" },
  "car_380": { kind: 'official', egp: 3200000, trim: "sDrive18i xLine", effective: "June 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_206": { kind: 'official', egp: 875000, trim: "GLX Single", effective: "June 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/suzuki/swift" },
  "car_384": { kind: 'official', egp: 7300000, trim: "xDrive40i xLine", effective: "June 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_53": { kind: 'official', egp: 3549900, trim: "Topline HEV", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/sorento" },
  "car_931": { kind: 'official', egp: 3549900, trim: "Topline HEV", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/kia/sorento" },
  "car_146": { kind: 'official', egp: 1499990, trim: "Allure", effective: "October 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_1091": { kind: 'official', egp: 1499990, trim: "Allure", effective: "October 4, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_76": { kind: 'official', egp: 1189999, trim: "Acenta", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/juke" },
  "car_971": { kind: 'official', egp: 1189999, trim: "Acenta", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/nissan/juke" },
  "car_545": { kind: 'official', egp: 2025000, trim: "Topline", effective: "October 28, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/opel/grandland" },
  "car_148": { kind: 'official', egp: 2275000, trim: "Allure", effective: "April 19, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_1095": { kind: 'official', egp: 2275000, trim: "Allure", effective: "April 19, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_277": { kind: 'official', egp: 1900000, trim: "Luxury", effective: "June 17, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/jetour/t2" },
  "car_9": { kind: 'official', egp: 3700000, trim: "Sport 4.0", effective: "October 8, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_863": { kind: 'official', egp: 3700000, trim: "Sport 4.0", effective: "October 8, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_243": { kind: 'official', egp: 2120000, trim: "Luxury", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chery/tiggo-9" },
  "car_171": { kind: 'official', egp: 2350000, trim: "Selection Suite 1.5 TSI", effective: "October 13, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/skoda/superb" },
  "car_385": { kind: 'official', egp: 7950000, trim: "xDrive40i M Sport", effective: "June 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_207": { kind: 'official', egp: 885000, trim: "GLX", effective: "June 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/suzuki/dzire" },
  "car_274": { kind: 'official', egp: 1095000, trim: "Comfort", effective: "June 17, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/jetour/x70" },
  "car_59": { kind: 'official', egp: 3849900, trim: "Topline HEV", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/carnival" },
  "car_941": { kind: 'official', egp: 3849900, trim: "Topline HEV", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/kia/carnival" },
  "car_412": { kind: 'official', egp: 9930000, trim: "GLS 580 4MATIC", effective: "January 15, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/gls" },
  "car_543": { kind: 'official', egp: 1600000, trim: "GS Line", effective: "October 27, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/opel/mokka" },
  "car_239": { kind: 'official', egp: 1210000, trim: "Comfort 7 Seats", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chery/tiggo-8" },
  "car_278": { kind: 'official', egp: 1480000, trim: "Luxury 1.6T", effective: "June 17, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/jetour/dashing" },
  "car_383": { kind: 'estimate', low: 6364000, high: 6894000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/x4" },
  "car_6": { kind: 'official', egp: 9500000, trim: "GXR", effective: "November 3, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_857": { kind: 'official', egp: 9500000, trim: "GXR", effective: "November 3, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_35": { kind: 'estimate', low: 1565000, high: 1695000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/creta" },
  "car_903": { kind: 'estimate', low: 1565000, high: 1695000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/creta" },
  "car_164": { kind: 'official', egp: 1100000, trim: "Cross", effective: "October 20, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/fiat/500x" },
  "car_106": { kind: 'official', egp: 1400000, trim: "Insport", effective: "January 23, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mitsubishi/eclipse-cross" },
  "car_1021": { kind: 'official', egp: 1400000, trim: "Insport", effective: "January 23, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/mitsubishi/eclipse-cross" },
  "car_151": { kind: 'official', egp: 1899990, trim: "Allure", effective: "June 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/peugeot/prices" },
  "car_410": { kind: 'official', egp: 4370000, trim: "GLC 200 4MATIC Avantgarde", effective: "September 24, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/glc" },
  "car_381": { kind: 'official', egp: 3600000, trim: "sDrive18i M Sport", effective: "June 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_237": { kind: 'official', egp: 915000, trim: "Comfort", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chery/tiggo-4-pro" },
  "car_252": { kind: 'official', egp: 999000, trim: "Comfort", effective: "November 18, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/geely/coolray" },
  "car_107": { kind: 'official', egp: 1350000, trim: "Midline", effective: "September 29, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mitsubishi/xpander" },
  "car_1023": { kind: 'official', egp: 1350000, trim: "Midline", effective: "September 29, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/mitsubishi/xpander" },
  "car_406": { kind: 'official', egp: 2890000, trim: "CLA 180", effective: "October 12, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/cla-180" },
  "car_104": { kind: 'official', egp: 740000, trim: "Highline", effective: "November 20, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mitsubishi/attrage" },
  "car_1018": { kind: 'official', egp: 740000, trim: "Highline", effective: "November 20, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/mitsubishi/attrage" },
  "car_275": { kind: 'official', egp: 1560000, trim: "Luxury", effective: "June 17, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/jetour/x90" },
  "car_31": { kind: 'official', egp: 1150000, trim: "Blaze Hatchback", effective: "October 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/i30" },
  "car_895": { kind: 'official', egp: 1150000, trim: "Blaze Hatchback", effective: "October 15, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/i30" },
  "car_7": { kind: 'official', egp: 7640000, trim: "All Rounder", effective: "November 3, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_262": { kind: 'official', egp: 1170000, trim: "Elite", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/changan/cs55" },
  "car_208": { kind: 'official', egp: 1090000, trim: "GLX", effective: "June 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/suzuki/baleno" },
  "car_246": { kind: 'official', egp: 1390000, trim: "Platinum", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/haval/h6" },
  "car_249": { kind: 'official', egp: 1390000, trim: "Platinum", effective: "November 6, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/haval/h6" },
  "car_177": { kind: 'estimate', low: 1300000, high: 1855000, asOf: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/skoda/karoq" },
  "car_245": { kind: 'official', egp: 1195000, trim: "High Deluxe", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/haval/jolion" },
  "car_232": { kind: 'official', egp: 1749900, trim: "Ultra", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/byd/song-plus" },
  "car_504": { kind: 'official', egp: 2800000, trim: "Sprint", effective: "December 1, 2025", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/alfa-romeo/prices" },
  "car_505": { kind: 'official', egp: 3390000, trim: "Sprint", effective: "November 14, 2025", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/alfa-romeo/prices" },
  "car_430": { kind: 'official', egp: 2525000, trim: "Sportback", effective: "April 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/audi/prices" },
  "car_432": { kind: 'official', egp: 3449000, trim: "Advanced", effective: "April 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/audi/prices" },
  "car_433": { kind: 'official', egp: 4749000, trim: "Advanced", effective: "April 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/audi/prices" },
  "car_437": { kind: 'official', egp: 2799000, trim: "Premium", effective: "April 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/audi/prices" },
  "car_439": { kind: 'official', egp: 5750000, trim: "S-Line 2.0L", effective: "April 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/audi/prices" },
  "car_440": { kind: 'official', egp: 7900000, trim: "S-Line Plus 3.0L", effective: "April 16, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/audi/prices" },
  "car_373": { kind: 'official', egp: 2650000, trim: "118 M Sport", effective: "", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/118" },
  "car_374": { kind: 'official', egp: 2750000, trim: "218i M Sport", effective: "", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/218i" },
  "car_375": { kind: 'official', egp: 3500000, trim: "320i Luxury Ultimate", effective: "", trimMatched: false, baseTrimPriced: false, source: ["https://hatgebk.com/en/catalog/bmw/316i", "https://hatgebk.com/en/catalog/bmw/318i", "https://hatgebk.com/en/catalog/bmw/320i", "https://hatgebk.com/en/catalog/bmw/328i", "https://hatgebk.com/en/catalog/bmw/330i", "https://hatgebk.com/en/catalog/bmw/335i", "https://hatgebk.com/en/catalog/bmw/340i"] },
  "car_376": { kind: 'official', egp: 4950000, trim: "420 420i Gran Coupé M Sport", effective: "", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/420" },
  "car_377": { kind: 'official', egp: 3990000, trim: "520i 520i Executive", effective: "", trimMatched: false, baseTrimPriced: false, source: ["https://hatgebk.com/en/catalog/bmw/520i", "https://hatgebk.com/en/catalog/bmw/523i", "https://hatgebk.com/en/catalog/bmw/525i", "https://hatgebk.com/en/catalog/bmw/528i", "https://hatgebk.com/en/catalog/bmw/530i", "https://hatgebk.com/en/catalog/bmw/535i"] },
  "car_390": { kind: 'official', egp: 11450000, trim: "M3 Competition M xDrive", effective: "June 1, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_391": { kind: 'official', egp: 11550000, trim: "M4 Competition M xDrive", effective: "June 1, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_392": { kind: 'official', egp: 13850000, trim: "M5", effective: "June 1, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_386": { kind: 'official', egp: 10200000, trim: "M60i xDrive", effective: "June 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_395": { kind: 'official', egp: 5100000, trim: "i4 eDrive40 M Sport", effective: "June 1, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_396": { kind: 'official', egp: 6250000, trim: "eDrive40 M Sport", effective: "June 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_397": { kind: 'official', egp: 11000000, trim: "i7 xDrive60", effective: "June 1, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/bmw/prices" },
  "car_229": { kind: 'official', egp: 949900, trim: "Standard", effective: "May 20, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/byd/prices" },
  "car_512": { kind: 'official', egp: 10950000, trim: "Escalade IQ", effective: "May 11, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/cadillac/prices" },
  "car_516": { kind: 'official', egp: 5649900, trim: "Luxury", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/cadillac/prices" },
  "car_261": { kind: 'official', egp: 1049000, trim: "Elite", effective: "October 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/changan/cs35" },
  "car_263": { kind: 'official', egp: 1550000, trim: "Premium", effective: "November 17, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/changan/cs75-plus" },
  "car_264": { kind: 'official', egp: 875000, trim: "Elite", effective: "October 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/changan/eado" },
  "car_241": { kind: 'official', egp: 1320000, trim: "Luxury", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/chery/arrizo-8" },
  "car_158": { kind: 'official', egp: 1169000, trim: "Plus", effective: "October 30, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/citroen/c3-aircross" },
  "car_154": { kind: 'official', egp: 1540000, trim: "Shine", effective: "October 30, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/citroen/c4" },
  "car_1106": { kind: 'official', egp: 1540000, trim: "Shine", effective: "October 30, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/citroen/c4" },
  "car_494": { kind: 'official', egp: 2080000, trim: "1.5 eTSI", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/cupra/prices" },
  "car_495": { kind: 'official', egp: 1880000, trim: "Cupra Leon e-Hybrid", effective: "October 22, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/cupra/prices" },
  "car_270": { kind: 'official', egp: 1440000, trim: "Luxury", effective: "June 8, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/exeed/prices" },
  "car_273": { kind: 'official', egp: 2050000, trim: "Luxury", effective: "June 8, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/exeed/prices" },
  "car_272": { kind: 'official', egp: 2620000, trim: "Luxury", effective: "June 8, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/exeed/prices" },
  "car_37": { kind: 'official', egp: 2200000, trim: "Connect Plus Long Range RWD", effective: "August 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/ioniq-5" },
  "car_816": { kind: 'official', egp: 2800000, trim: "Extreme Long Range AWD", effective: "August 1, 2026", trimMatched: true, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/ioniq-5" },
  "car_38": { kind: 'official', egp: 2150000, trim: "Connect Plus Long Range RWD", effective: "August 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/ioniq-6" },
  "car_34": { kind: 'official', egp: 2995000, trim: "Executive RWD", effective: "October 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/santa-fe" },
  "car_901": { kind: 'official', egp: 2995000, trim: "Executive RWD", effective: "October 7, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/santa-fe" },
  "car_39": { kind: 'official', egp: 3550000, trim: "Premium Lounge", effective: "October 12, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/staria" },
  "car_908": { kind: 'official', egp: 3550000, trim: "Premium Lounge", effective: "October 12, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/staria" },
  "car_41": { kind: 'official', egp: 899000, trim: "Blaze", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/hyundai/venue" },
  "car_912": { kind: 'official', egp: 899000, trim: "Blaze", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/hyundai/venue" },
  "car_715": { kind: 'official', egp: 1450000, trim: "Air", effective: "October 27, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/ev3" },
  "car_57": { kind: 'official', egp: 2350000, trim: "Earth", effective: "October 28, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/ev6" },
  "car_58": { kind: 'official', egp: 3750000, trim: "GT-line 7 Seats", effective: "October 27, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/ev9" },
  "car_821": { kind: 'official', egp: 3750000, trim: "GT-line 7 Seats", effective: "October 27, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/kia/ev9" },
  "car_54": { kind: 'official', egp: 1369900, trim: "EX", effective: "October 8, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/kia/seltos" },
  "car_933": { kind: 'official', egp: 1369900, trim: "EX", effective: "October 8, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/kia/seltos" },
  "car_218": { kind: 'official', egp: 899990, trim: "Comfort", effective: "November 25, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/5" },
  "car_226": { kind: 'official', egp: 2850000, trim: "Luxury Trophy RWD", effective: "August 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/cyberster" },
  "car_216": { kind: 'official', egp: 1525000, trim: "Luxury", effective: "August 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/hs" },
  "car_745": { kind: 'official', egp: 1150000, trim: "Luxury", effective: "August 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/zs" },
  "car_222": { kind: 'official', egp: 1425000, trim: "Luxury", effective: "October 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/one" },
  "car_217": { kind: 'official', egp: 1500000, trim: "Luxury", effective: "November 25, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/rx5" },
  "car_215": { kind: 'official', egp: 1150000, trim: "Luxury", effective: "August 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/zs" },
  "car_224": { kind: 'official', egp: 1150000, trim: "Luxury", effective: "August 5, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/mg/zs" },
  "car_363": { kind: 'official', egp: 2250000, trim: "C Classic", effective: "June 10, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mini/cooper" },
  "car_365": { kind: 'official', egp: 2630000, trim: "Classic", effective: "June 10, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mini/prices" },
  "car_311": { kind: 'official', egp: 1355000, trim: "Luxury", effective: "October 12, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mazda/prices" },
  "car_309": { kind: 'official', egp: 1609000, trim: "Skyactiv Sedan", effective: "October 12, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mazda/prices" },
  "car_419": { kind: 'official', egp: 17200000, trim: "AMG GT 63 4MATIC+ Coupé", effective: "January 15, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/amg-gt-63" },
  "car_417": { kind: 'official', egp: 3400000, trim: "eqa 250 EQA 250+ Progressive", effective: "", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/eqa-250" },
  "car_416": { kind: 'official', egp: 3420000, trim: "eqb 250 EQB 250+ Progressive", effective: "", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/eqb-250" },
  "car_415": { kind: 'official', egp: 5500000, trim: "eqe 350 suv EQE 350+ SUV AMG", effective: "", trimMatched: true, baseTrimPriced: false, source: ["https://hatgebk.com/en/catalog/mercedes/eqe-350", "https://hatgebk.com/en/catalog/mercedes/eqe-350-suv"] },
  "car_414": { kind: 'official', egp: 11800000, trim: "Maybach EQS 680", effective: "January 15, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/maybach-eqs-680" },
  "car_413": { kind: 'official', egp: 13390000, trim: "G580 EQ Technology Night Edition", effective: "October 12, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/g-class" },
  "car_762": { kind: 'official', egp: 18050000, trim: "AMG G63 Night Edition", effective: "January 15, 2026", trimMatched: true, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/mercedes/g63" },
  "car_408": { kind: 'official', egp: 3140000, trim: "gla 200 GLA 200 Progressive", effective: "", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/gla-200" },
  "car_411": { kind: 'official', egp: 7090000, trim: "GLE 450 4MATIC", effective: "January 15, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mercedes/gle" },
  "car_111": { kind: 'official', egp: 755000, trim: "Highline", effective: "November 20, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mitsubishi/mirage" },
  "car_1031": { kind: 'official', egp: 755000, trim: "Highline", effective: "November 20, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/mitsubishi/mirage" },
  "car_110": { kind: 'official', egp: 1275000, trim: "Midline", effective: "April 11, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mitsubishi/prices" },
  "car_716": { kind: 'official', egp: 860000, trim: "Visia", effective: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/magnite" },
  "car_75": { kind: 'official', egp: 8990000, trim: "XE", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/patrol" },
  "car_969": { kind: 'official', egp: 8990000, trim: "XE", effective: "November 5, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/nissan/patrol" },
  "car_74": { kind: 'official', egp: 2199990, trim: "Acenta Premium", effective: "October 20, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/nissan/x-trail" },
  "car_967": { kind: 'official', egp: 2199990, trim: "Acenta Premium", effective: "October 20, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/nissan/x-trail" },
  "car_556": { kind: 'official', egp: 12128300, trim: "Carrera", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/911" },
  "car_558": { kind: 'official', egp: 18263200, trim: "GT3 / GT3 Touring", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/911" },
  "car_559": { kind: 'official', egp: 18263200, trim: "GT3 / GT3 Touring", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/911" },
  "car_557": { kind: 'official', egp: 22753000, trim: "Turbo / Turbo S", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_560": { kind: 'official', egp: 6522600, trim: "Cayenne Electric", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_835": { kind: 'official', egp: 6522600, trim: "Cayenne Electric", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_561": { kind: 'official', egp: 4809400, trim: "Macan / Macan T", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_562": { kind: 'official', egp: 4809400, trim: "Macan / Macan T", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_563": { kind: 'official', egp: 11567700, trim: "Panamera / Panamera 4", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_564": { kind: 'official', egp: 7119800, trim: "Taycan / Taycan Cross Turismo", effective: "October 7, 2026", trimMatched: true, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/porsche/prices" },
  "car_139": { kind: 'official', egp: 1550000, trim: "Evolution", effective: "April 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/renault/prices" },
  "car_551": { kind: 'official', egp: 1350000, trim: "Style Plus", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/seat/arona" },
  "car_547": { kind: 'official', egp: 1160000, trim: "Edge", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/seat/ibiza" },
  "car_548": { kind: 'official', egp: 1530000, trim: "Advance", effective: "October 22, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/seat/leon" },
  "car_372": { kind: 'official', egp: 2140000, trim: "BRABUS", effective: "October 6, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/smart/prices" },
  "car_211": { kind: 'official', egp: 1185000, trim: "GLX 1.5L 4AT", effective: "July 12, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/suzuki/ertiga" },
  "car_727": { kind: 'official', egp: 1160000, trim: "GL 1.5L 6-speed AT", effective: "July 15, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/suzuki/fronx" },
  "car_2": { kind: 'official', egp: 6700000, trim: "High Line", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_850": { kind: 'official', egp: 6700000, trim: "High Line", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_8": { kind: 'official', egp: 1900000, trim: "Single Cabin 4x2 Diesel Full Option", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_861": { kind: 'official', egp: 1900000, trim: "Single Cabin 4x2 Diesel Full Option", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_4": { kind: 'official', egp: 5700000, trim: "Full Option", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_710": { kind: 'official', egp: 5700000, trim: "Full Option", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_853": { kind: 'official', egp: 5700000, trim: "Full Option", effective: "November 7, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_728": { kind: 'official', egp: 1430000, trim: "Active", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_12": { kind: 'official', egp: 2200000, trim: "Sport", effective: "October 9, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/toyota/prices" },
  "car_181": { kind: 'official', egp: 1850000, trim: "R-Line", effective: "March 30, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volkswagen/t-roc" },
  "car_186": { kind: 'official', egp: 4600000, trim: "R-Line", effective: "March 30, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volkswagen/touareg" },
  "car_797": { kind: 'official', egp: 4600000, trim: "R-Line", effective: "March 30, 2026", trimMatched: false, baseTrimPriced: true, source: "https://hatgebk.com/en/catalog/volkswagen/touareg" },
  "car_461": { kind: 'official', egp: 1790000, trim: "Plus Single Motor", effective: "April 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volvo/prices" },
  "car_462": { kind: 'official', egp: 4900000, trim: "AWD Twin Motor", effective: "September 3, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volvo/prices" },
  "car_453": { kind: 'official', egp: 2550000, trim: "Essential", effective: "April 7, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volvo/prices" },
  "car_454": { kind: 'official', egp: 3490000, trim: "Essential", effective: "August 18, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volvo/prices" },
  "car_455": { kind: 'official', egp: 4950000, trim: "B5 AWD 7-Seat", effective: "August 18, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volvo/prices" },
  "car_538": { kind: 'official', egp: 2790000, trim: "RWD Premium", effective: "October 23, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/xpeng/g9" },
  "car_537": { kind: 'official', egp: 2650000, trim: "RWD Flagship Ultra Range", effective: "October 23, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/xpeng/p7" },
  "car_539": { kind: 'official', egp: 2549000, trim: "Long Range", effective: "October 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/zeekr/prices" },
  "car_540": { kind: 'official', egp: 1699000, trim: "Premium", effective: "October 1, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/zeekr/prices" },
  "car_91": { kind: 'estimate', low: 2906000, high: 3465000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/honda/cr-v" },
  "car_804": { kind: 'estimate', low: 2906000, high: 3465000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/honda/cr-v" },
  "car_998": { kind: 'estimate', low: 2906000, high: 3465000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/honda/cr-v" },
  "car_333": { kind: 'estimate', low: 4936000, high: 5485000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/jeep/grand-cherokee" },
  "car_332": { kind: 'estimate', low: 4936000, high: 5485000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/jeep/grand-cherokee" },
  "car_219": { kind: 'estimate', low: 1028000, high: 1114000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/mg/6" },
  "car_549": { kind: 'estimate', low: 1800000, high: 1952000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/seat/ateca" },
  "car_184": { kind: 'estimate', low: 2031000, high: 2200000, asOf: "November 4, 2026", trimMatched: false, baseTrimPriced: false, source: "https://hatgebk.com/en/catalog/volkswagen/id4" },
};

/* c34: THE 1997 SHOWROOM. Egyptian new-car prices for the late 1990s come from the price guide of the magazine "Akhbar El Sayarat"
   (a new-car price list, quoted in full by Al Alam El Sayarat, 12 Oct 2018, and El Balad, 18 Nov 2020):
     https://www.alamelsyarat.net/Section-13/ (article 501983, "Prices of zero-km cars 20 years ago")
     https://www.elbalad.news/4578341
   Prices are in Egyptian pounds, fully equipped unless noted, and are for MODEL YEAR 1998 except the BMW 316i (model year 1997).
   That is the nearest published list; it is used for 1997 to 1999 and for no other year. No price here is derived or converted.
   "assembled" is only set where Les Echos, 21 Apr 1997 (https://www.lesechos.fr/1997/04/la-voiture-egyptienne-peine-a-se-frayer-un-chemin-812443)
   says so: Nasco builds the Fiats (the 128 and Shahin), and Peugeot built the 405 at AAV. */
export const EGY_LATE_90S_FIRST_YEAR = 1996; /* the 1998 guide prices its own year and two either side */
export const EGY_LATE_90S_LAST_YEAR = 2000;
/* the year the distributor rows above were read; an earlier year is priced from a list printed near it, or not at all */
export const EGY_CURRENT_LIST_YEAR = 2026;
const AKH = 'Akhbar El Sayarat price guide, via https://www.alamelsyarat.net/ (article 501983) and https://www.elbalad.news/4578341';
export const EGY_LATE_90S_PRICE_ROWS = {
  car_200: { kind: 'official', egp: 27000, trim: 'Fiat 128', assembled: true, modelYear: 1998, listYear: 1998, source: AKH },
  car_732: { kind: 'official', egp: 37500, trim: 'Shahin', assembled: true, modelYear: 1998, listYear: 1998, source: AKH },
  car_703: { kind: 'official', egp: 39000, trim: 'Felicia, fully equipped', assembled: false, modelYear: 1998, listYear: 1998, source: AKH },
  car_649: { kind: 'official', egp: 74900, trim: '405 GLX, fully equipped', assembled: true, modelYear: 1998, listYear: 1998, source: AKH },
  car_700: { kind: 'official', egp: 85000, trim: 'Vectra 1600, fully equipped', assembled: false, modelYear: 1998, listYear: 1998, source: AKH },
  car_282: { kind: 'official', egp: 160000, trim: '316i, fully equipped', assembled: false, modelYear: 1997, listYear: 1998, source: AKH }
};

/* The Egyptian figure for a catalogue row in a given year, or null when there is none. Without a year it is today's list. */
export function egyPriceForYear(catalogueId, year) {
  const y = Number(year);
  if (!Number.isFinite(y) || y >= 2026) return EGY_PRICE_ROWS[catalogueId] || null;
  if (y >= EGY_LATE_90S_FIRST_YEAR && y <= EGY_LATE_90S_LAST_YEAR) return EGY_LATE_90S_PRICE_ROWS[catalogueId] || egyYearListRow(catalogueId, y);
  return egyYearListRow(catalogueId, y);
}

/* The Egyptian figure for a catalogue row, or null when there is none. */
export function egyPriceFor(catalogueId) { return EGY_PRICE_ROWS[catalogueId] || null; }

/* The EGP figure to charge: the official price, or the midpoint of an estimate range. */
export function egyPriceEgp(row) {
  if (!row) return null;
  if (row.kind === 'official') return Math.round(row.egp);
  if (row.kind === 'estimate') return Math.round((row.low + row.high) / 2);
  return null;
}

/* The one short line the row carries, so a number is never shown without what it is. */
export function egyPriceLabel(row) {
  if (!row) return 'converted price, not an Egyptian list price';
  if (row.modelYear) return 'Egyptian list price, ' + row.trim + (row.assembled ? ', assembled in Egypt' : '') + (row.listYear ? ', from the ' + row.listYear + ' list' : '');
  if (row.kind === 'official') return row.trimMatched ? 'Egyptian list price, priced as ' + row.trim : 'Egyptian list price';
  if (row.kind === 'estimate') return 'Egyptian market estimate, not a list price';
  return 'converted price, not an Egyptian list price';
}
