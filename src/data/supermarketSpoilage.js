/* v504 SPOILAGE: a read-only account of what the audited margin already carries. Nothing here moves money.
   US benchmarks, shrink as a share of department sales (ShelfLifePro, 24 Jan 2026, citing FMI and USDA). No Egyptian
   figure exists in what was found, so the card labels them modelled. */
export const SPOILAGE_BENCH = {
  rows: [
    { id: 'produce', label: 'Fruit and vegetables', low: 8, high: 12 },
    { id: 'bakery', label: 'Bakery', low: 6, high: 10 },
    { id: 'deli', label: 'Deli', low: 4, high: 8 },
    { id: 'meat', label: 'Meat and seafood', low: 3, high: 5 },
    { id: 'dairy', label: 'Dairy', low: 2, high: 4 }
  ],
  source: 'ShelfLifePro, Fresh Department Waste Benchmarks, 24 Jan 2026',
  url: 'https://shelflifepro.net/blog/fresh-department-waste-industry-benchmarks/',
  contrast: 'Dutch supermarkets lose 1.2% of all food bought by weight (WUR, 9 Jul 2026), measured another way, so the two are not blended',
  contrastUrl: 'https://www.wur.nl/en/news/food-waste-supermarkets-annual-Dutch-survey',
  refused: [
    'Stock level as a lever: no source ties days of cover to the out-of-stock rate, so there is no lost-sales side and less cover would always win.',
    'Spoilage in EGP per department: no source gives each department\'s share of an Egyptian supermarket\'s sales.',
    'A chiller failure\'s stock loss: no dated figure for how much stock a chiller holds.'
  ]
};
