# Shop era pass: category floors, and what stays undated

Repo base b8777511. Applied after the batch-1 appliance pass (48f0c790).
The rule: a row only counts as a leak if the thing could not be bought by a household in 1997.
Model years inside a category that existed in 1997 are not worth chasing; a 1997 shop with a
2019 toaster is invisible, a 1997 shop with a robot vacuum is slop.

## Undated rows: 604 of 1293

- 597 are undated in a category that existed in 1997 (furniture, bedding, tableware, textiles,
  housewares, jewelry, gold, classic watches, cookware, white goods, kettles, toasters, microwaves,
  ovens, dishwashers, split ACs, washers, fridges). Left on the 1960 default on purpose.
- 7 were the leak. Five are now dated, two families stay undated:

| Family | Rows | Item ids | Year | Source |
|---|---|---|---|---|
| LED household lighting | 2 | sh_482 LED ceiling light, sh_663 rechargeable LED lantern | 2009 (category floor) | Wikipedia, LED lamp: "Philips released its first LED lamp in 2009, followed by the world's first 60 W equivalent LED lamp in 2010." https://en.wikipedia.org/wiki/LED_lamp |
| IKEA IDASEN sit/stand desk | 1 | sh_433 | 2018 (model year) | wll.news, 24 Sep 2018, IKEA expanding its workplace range: https://wll.news/handel/ikea-baut-sortiment-fuer-den-arbeitsplatz-aus/ ; organized-home, 1 Oct 2018, "Introducing Idasen": https://www.organized-home.com/posts/idasen-ikea-new-office-storage-line/ |
| Secretlab MAGNUS Pro desk | 1 | sh_435 | 2022 (model year) | Hypebeast, 25 Aug 2022: https://hypebeast.com/2022/8/secretlab-magnus-magrgb-pro-sit-to-stand-metal-desk-info ; ComicBook, 25 Aug 2022: https://comicbook.com/gaming/news/secretlab-magnus-pro-desk/ |

## Still unsourced, deliberately left on 1960

Six rows, no year I can stand behind. A wrong year invented to close them is worse than a missing one.

| Family | Rows | Item ids | What was tried |
|---|---|---|---|
| Heat pump tumble dryer | 2 | sh_338, sh_338_sig | ACEEE/LBNL "Do Heat Pump Clothes Dryers Make Sense for the U.S. Market?" (2010) describes the type and gives no first year; Wikipedia clothes dryer describes it without a first year; general search found retail models from 2008 (Bosch EcoLogixx 7, presseportal 28 Aug 2008) and 2010 (Miele), but a retail model is not the category's first year. |
| Video baby monitor | 1 | sh_655 | Wikipedia baby monitor covers audio and video monitors without a first year; LA Times 2012 covers the Wi-Fi wave, not the start. |
| Water leak alarm | 2 | sh_583, sh_665 | No source either way on when a cheap household leak alarm existed. |
| Bottleless water cooler | 1 | sh_626 | Point-of-use coolers were sold to offices before 1997; a household unit is a judgment, not a fact. |

## Next

Brand floors: rows whose category existed in 1997 but whose brand did not. One sourced line per
brand covers whole families and is a better ratio than model dating. Table to be shown before it is applied.
