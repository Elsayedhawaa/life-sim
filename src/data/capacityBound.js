/* WHAT THE PEOPLE IN A BUSINESS CAN ACTUALLY DELIVER, AND WHAT THAT IS WORTH.
   A service business's month is bounded by a chain of four figures, not by a constant: the heads doing the work, the hours each
   head is paid to work, the labour minutes one unit takes, and the price of that unit in the country. Units a month =
   heads x paid hours x 60 / labour minutes; the revenue bound is those units at the unit's own price. Until now every sector
   carried a flat capacity constant (food 3,300 orders, clinic 580 appointments, logistics 300 deliveries) that nothing derived
   and no source supported, so a business could not say why it could serve what it served.
   TWO KINDS OF MINUTES, AND THEY ARE NOT THE SAME NUMBER. The minutes on a unit price row are the service touch - two minutes at
   a counter for a cafe order - which is what the customer waits, not what the trade spends. Three people at 169 paid hours and
   two minutes an order would serve 15,210 orders a month; the trade's real figure is about nine. The bound therefore reads a
   labour-minutes figure of its own and never the touch.
   A DEFAULT SAYS IT IS A DEFAULT. Where a country or a sector has no sourced figure, the row carries the game's default with the
   word DEFAULT on it, and the card prints that word. What must never happen is a default printing as though a survey produced it. */

/* The hours one head is paid for in a month, per country. A week x 52 / 12. */
export const PAID_HOURS_PER_MONTH = {
  gbr: { hours: 169, basis: 'a 39-hour contracted week, 39 x 52 / 12', source: 'the same week the facility cost stack is priced on', date: '2026' },
  usa: { hours: 173, basis: 'DEFAULT: a 40-hour week, 40 x 52 / 12, with no paid-hours source read for the country', source: null, date: '2026' },
  deu: { hours: 169, basis: 'DEFAULT: a 39-hour week, 39 x 52 / 12, with no paid-hours source read for the country', source: null, date: '2026' },
  egy: { hours: 208, basis: 'DEFAULT: a 48-hour week, 48 x 52 / 12, with no paid-hours source read for the country', source: null, date: '2026' }
};
export function paidHoursFor(country) {
  return PAID_HOURS_PER_MONTH[String(country || '').toLowerCase().trim()] || { hours: 169, basis: 'DEFAULT: a 39-hour week, 39 x 52 / 12, and no figure for this country at all', source: null };
}

/* The labour minutes one unit takes for the whole trade. Food first: the other sectors follow with their own rows. */
export const SECTOR_LABOUR_MINUTES = {
  food: { minutes: 9, basis: 'DEFAULT: about nine minutes of total labour an order, which is what a three-person cafe needs to serve the orders it can take (3 heads x 169 hours x 60 / 3,300 orders = 9.2)', source: null }
};
export function labourMinutesFor(sector, unitRow) {
  if (unitRow && Number(unitRow.labourMinutes) > 0) return { minutes: Number(unitRow.labourMinutes), basis: unitRow.labourMinutesBasis || 'the unit row', source: unitRow.source || null };
  const row = SECTOR_LABOUR_MINUTES[String(sector || '')];
  return row ? { ...row } : null;
}

/* The chain, for one business. Null when the trade has no labour-minutes figure at all, so a caller can say so rather than
   print a capacity nobody stands behind. */
export function capacityBoundFor(S, b) {
  const t = b && b.enterprise;
  if (!t || !t.sector) return null;
  const _mins = labourMinutesFor(t.sector, t.priceUnitPriceRow);
  const minutes = _mins ? { ..._mins, minutes: _mins.minutes / Math.max(0.01, Number(t.volumeMult) || 1) } : null; /* brief volume multiplier is labour minutes per unit, inverted */
  if (!minutes) return null;
  const country = b.figuresCurrency || b.country || S.country;
  const hours = paidHoursFor(country);
  const staff = (b.staff || []).filter(w => w && w.wageLocal !== undefined);
  const heads = staff.length + ((!b.manager && b.mode === 'full_time') ? 1 : 0);
  const unitsPerMonth = heads > 0 ? Math.floor(heads * hours.hours * 60 / minutes.minutes) : 0;
  const price = Number(t.price) || 0;
  const revenueBound = unitsPerMonth * price;
  const labour = staff.reduce((sum, w) => sum + (Number(w.wageLocal) || 0), 0);
  const labourShare = revenueBound > 0 ? labour / revenueBound : null;
  const sold = Number(b.lastPL && b.lastPL.units) || 0;
  return {
    heads, paidHoursPerHead: hours.hours, paidHoursBasis: hours.basis, paidHoursSource: hours.source,
    labourMinutesPerUnit: minutes.minutes, labourMinutesBasis: minutes.basis, labourMinutesSource: minutes.source,
    unitsPerMonth, price, revenueBound, labour, labourShare, soldLastMonth: sold,
    wall: sold >= unitsPerMonth ? 'capacity' : 'demand',
    wallSentence: sold >= unitsPerMonth
      ? 'You sell everything your people can make: the trade is capped by the hours you pay for, not by the customers.'
      : 'You cannot sell what your people can make: the trade is capped by demand, and there are hours going unused.'
  };
}
