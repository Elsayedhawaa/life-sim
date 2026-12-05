/* WHAT A CLEANING CONTRACTOR ACTUALLY RENTS.
   The back office sat on the office rate, so a London contractor paid 31.39 a square metre a month: the prime-office median
   for a unit with a shop window and a reception. What the firm rents is a secondary industrial unit with a desk, the rota and
   a store for the machines - the crews are out at the client's site all day - and that is a different market at a different
   price. Glenny's Industrial Databook for Q1 2026 puts Thurrock, the secondary industrial market on London's eastern edge, at
   a new high of 17.50 a square foot a year, against 27.50 for Charlton and Woolwich and a prime London headline well above
   both. 17.50 a square foot a year is 188.37 a square metre a year (10.7639 square feet to the metre), which is 15.70 a
   square metre a month: a 30 m2 back office is 471 a month, not 930.
   https://www.glenny.co.uk/dam/jcr:6c418241-77fd-48ae-be3f-b7c0da491845/databookpdf-q1-2026-industrial.pdf
   One row, one city, because one source covers one market. A city with no row keeps the office rate it had, which is honest
   about what it is and is the next thing to source. */
export const FACILITY_BACK_OFFICE_RENTS = {
  gbr: {
    london: {
      perSqmMonth: 15.7,
      basis: 'secondary industrial, Thurrock: 17.50 a square foot a year (asking)',
      date: '2026-Q1',
      source: 'Glenny, Industrial Databook Q1 2026',
      url: 'https://www.glenny.co.uk/dam/jcr:6c418241-77fd-48ae-be3f-b7c0da491845/databookpdf-q1-2026-industrial.pdf'
    }
  }
};

/* The row for a back office in a city, or null where nobody has sourced one. */
export function facilityBackOfficeRent(country, city) {
  const byCity = FACILITY_BACK_OFFICE_RENTS[String(country || '')];
  if (!byCity) return null;
  return byCity[String(city || '').toLowerCase().trim()] || null;
}
