/* WHAT A CONTRACT CLEANING HOUR HAS TO RECOVER, BUILT ON ONE WAGE.
   A price made of a fraction of a salary base was not a price: it was a number that happened to sit near one, and it left the
   month carrying a full-time back office, a rent line and a flat overhead that the contract never paid for.
   SEBIDS' worked tender (2026) builds the charge-out rate from the wage up, with every percentage taken of DIRECT LABOUR
   rather than of revenue, so the lines stack on one wage and one contract sits at one coherent point:
     wage 12.71 (National Living Wage from 1 Apr 2026) + holiday 12.07% 1.53 + employer NI 15% above 5,000 a year 1.33 +
     employer pension 3% 0.24 = direct labour 15.81; supervision 8% 1.26; materials and consumables 6% 0.95; overheads
     10% 1.58 = total cost 19.60; charge-out about 21.00, a 7 per cent margin.
   https://sebids.co.uk/how-to-price-a-cleaning-tender-in-2026-with-a-worked-example/
   The multiple that falls out of it is 21.00 / 15.81 = 1.327 on loaded direct labour. Cleanflo's UK tender calculator builds
   the same shape (12.60 an hour plus 29 per cent on-costs, then supervision, materials, machinery, 11 per cent overhead, 9
   per cent margin), which is why the UK carries this row and no other country does.
   THE OVERHEAD IS THE PREMISES SHARE'S HOME, NOT A SECOND RENT. The source's 10 per cent is what pays for admin, insurance
   and management, and the part of premises a contract carries. Premises stays a separate line because the player chooses
   where to operate and the shop rows exist to price that choice, so the overhead charged here is the source's 10 per cent
   with the premises share named as what it is, not a second rent on top of one.
   THE BACK OFFICE IS NOT COMPULSORY. The source's overhead is what pays the back office, so a crew of two does not carry a
   salaried bookkeeper at any honest multiple. A player who hires one is choosing to eat the margin, which is a real choice.
   A COUNTRY WITH NO ROW FAILS CLOSED. Supervision and materials as percentages are country facts; one country's 8 and 6
   wearing four names is the fault this file exists to end. Until a country has its own source, its facility trade does not
   open rather than opening on the UK's numbers. */
export const FACILITY_COST_STACK = {
  gbr: {
    supervision: 0.08,
    materials: 0.06,
    overhead: 0.10,
    margin: 0.07,
    basis: 'supervision 8%, materials and consumables 6%, overheads 10%, all of direct labour, charge-out at a 7% margin',
    date: '2026',
    source: 'SEBIDS, How to price a cleaning tender in 2026 (worked example); Cleanflo UK tender calculator'
  }
};

export function facilityStackFor(country) {
  const row = FACILITY_COST_STACK[String(country || '')];
  if (!row) return null;
  const multiple = (1 + row.supervision + row.materials + row.overhead) * (1 + row.margin);
  return { ...row, multiple };
}

/* The charge-out rate for one billed hour: the sourced multiple times the loaded direct labour cost of that hour. */
export function facilityPricePerHour(country, loadedDirectLabourPerHour) {
  const stack = facilityStackFor(country);
  const perHour = Number(loadedDirectLabourPerHour) || 0;
  if (!stack || !(perHour > 0)) return null;
  return Math.max(1, Math.round(perHour * stack.multiple));
}
