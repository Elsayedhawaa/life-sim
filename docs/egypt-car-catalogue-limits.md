# What the Egyptian car catalogue cannot do

Written with the Egyptian year lists (patch egypt-year-lists-v4). Each line is a limit the data has today, not a promise to fix it.

## Coverage
- 1990 to 1995 and 2002 have no Egyptian new-car price list. The showroom says so and prices nothing. No price is made up to fill a gap.
- 1996 to 2002 hold 0 to 8 cars a year. 2003 to 2006 hold 12, 15, 17 and 13.
- Every used-lot price before 2003 is a converted-dollar figure from the catalogue, not an Egyptian price.

## Egyptian list price against the converted-dollar path (known limit)
For each year, the same car priced two ways: its Egyptian list price, and what the converted-dollar path gives. Ratio is converted over list. Rows whose catalogue dollar price was set to reproduce the list (the period rows) are left out, because they read 1.00 by construction. Nothing was changed.

| Year | Cars | Median | Lowest | Highest |
|---|---|---|---|---|
| 1996 | 6 | 0.68 | 0.23 | 0.74 |
| 1997 | 7 | 0.70 | 0.23 | 0.75 |
| 1998 | 7 | 0.71 | 0.23 | 0.80 |
| 1999 | 7 | 0.72 | 0.23 | 0.80 |
| 2000 | 7 | 0.72 | 0.24 | 0.81 |
| 2001 | 3 | 0.92 | 0.82 | 1.15 |
| 2002 | 0 | no list | | |
| 2003 | 10 | 1.30 | 0.88 | 1.71 |
| 2004 | 10 | 1.29 | 0.87 | 1.70 |
| 2005 | 10 | 1.28 | 0.87 | 1.69 |
| 2006 | 9 | 1.07 | 0.81 | 1.68 |

- Before 2001, used lots priced by the converted-dollar path sit about 30% under the Egyptian list price. In 2003 to 2005 they sit about 30% over.
- Two outliers: Fiat 128 in 1999 (list 27,000 EGP, converted 6,324, ratio 0.23) and Skoda Octavia I in 2003 (list 87,000, converted 149,046, ratio 1.71).
- Old cheap cars can be off by a factor of four. Mainstream cars land within about 30%.
- Left as a known limit. The per-car rows are in the CSV the audit produced, not in the repo.

## Specs
- A listed car takes the catalogue's blanket specs for the model, so a Corolla reads 140 hp in 2012. Specs by era are a separate task.
- Sunny N16, Golf Mk4 and Passat B5 carry a template 165 hp and safety 5.
- Safety, happiness, prestige, depreciation and fuel code on the 14 period rows (car_1111 to car_1124) are copied from a neighbour row, not sourced. The names are in EGY_PERIOD_COPIED_FIELDS and EGY_UNSOURCED_PERIOD_SPECS in src/data/egyCarListByYear.js.

## Prices and sources
- El Balad (the 2005 list) wins where it names a car. A forum list and the Daily News Egypt list of 2 Feb 2007 disagree with it on some 2005 and 2006 cars. That disagreement is unresolved and written on the row's source string.
- Prices are the lowest trim, or the low end of a range, as the press list prints them. A press list is not a dealer sheet.
- A pre-float July 2016 list prices 2016.
- The February 2024 Sayarat El Youm page may have been updated after its date.
- Spectra, Echo, Tucson, Rio and Ibiza were dropped for lack of a spec or price source.

## Honda City 2005 (car_1124: 1.5-litre manual, 91,500 EGP)
- Price: one source only, the shonline forum price list (shonline.ahlamontada.com/t1612-topic). No second source for a 2005 new City price was found.
- Engine power is not settled. The game's row says 88 hp (carspecsguru.com/honda/city/1166/1793, a website that collects specs from other places). Another site, hatgebk.com/en/catalog/honda/city/2006, says 109 hp for the same car (the 2002 to 2008 City with the 1.5-litre i-DSI engine). Honda's own 2002 launch release (global.honda/en/newsroom/worldnews/2002/4021112.html) names the engine but gives no hp. Both numbers stay as they are until a maker's sheet settles it.

## Not audited
- 29 rows in KEPT_UNAUDITED.
- Owned cars that read usedBookFraction.
