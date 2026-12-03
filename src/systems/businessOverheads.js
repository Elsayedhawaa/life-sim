/* v554 — WHAT A SHOP SPENDS BESIDES RENT, WAGES AND GOODS, as named lines instead of one lump.
   The old model carried a single "other costs" figure about a tenth of takings, which is what left a cafe
   netting 27 percent: a real shop spends two to three times that on the card machine, power and water,
   repairs, insurance and accounting, the marketing it chooses, and what it throws away. Each line here is
   its own number on the card, each has a driver, and the percentage of takings is a result of them, never a
   target set by construction.
   Every rate is an ASSUMPTION with nothing measured behind it, stated here and in the line's own basis, and
   never printed as a rate on a player screen. The owner's ruling on the class of cost stands: nothing that
   scales with revenue may be hidden. These lines are printed one by one, so they are not hidden. */
export const OVERHEAD_RATES = {
  cardFees: { rate: 0.02, label: 'Card machine', basis: 'ASSUMPTION: 2% of takings, what a card acquirer keeps on a small merchant.' },
  utilities: { rate: 0.05, label: 'Power, water and gas', basis: 'ASSUMPTION: 5% of takings for a small shop trading a full month.' },
  repairs: { rate: 0.03, label: 'Repairs and upkeep', basis: 'ASSUMPTION: 3% of takings while the premises are in fair condition; worse condition costs more.' },
  insurance: { rate: 0.03, label: 'Insurance and accounting', basis: 'ASSUMPTION: 3% of takings, the fixed professional bills a licensed shop carries.' },
  waste: { rate: 0.04, label: 'Waste and spoilage', basis: 'ASSUMPTION: 4% of the goods bought, what does not sell before it turns.' },
  marketing: { rate: 0.03, label: 'Marketing', basis: 'ASSUMPTION: 3% of takings on the local advertising a shop needs to keep its regulars.' }
};

/* One function owns the overhead bill: the card, the settlement and any test read this, so the screen and the
   month cannot disagree. takings is the settled revenue, goods the cost of what was sold, condition the
   premises condition in percent. Returns the lines and their total. */
export function businessOverheads(S, biz, { takings = 0, goods = 0, condition = 90 } = {}) {
  const rev = Math.max(0, Math.round(Number(takings) || 0));
  const g = Math.max(0, Math.round(Number(goods) || 0));
  const cond = Number.isFinite(Number(condition)) ? Number(condition) : 90;
  /* Repairs scale with how worn the premises are: fair condition pays the stated rate, a worn one up to half as
     much again, a well-kept one a fifth less. The multiplier is bounded, so it can never run away. */
  const repairMult = cond >= 80 ? 0.8 : cond >= 60 ? 1 : cond >= 40 ? 1.25 : 1.5;
  const rows = [
    ['cardFees', Math.round(rev * OVERHEAD_RATES.cardFees.rate)],
    ['utilities', Math.round(rev * OVERHEAD_RATES.utilities.rate)],
    ['repairs', Math.round(rev * OVERHEAD_RATES.repairs.rate * repairMult)],
    ['insurance', Math.round(rev * OVERHEAD_RATES.insurance.rate)],
    ['waste', Math.round(g * OVERHEAD_RATES.waste.rate)],
    ['marketing', Math.round(rev * OVERHEAD_RATES.marketing.rate)]
  ];
  const lines = rows.map(([id, amount]) => ({ id, label: OVERHEAD_RATES[id].label, amount, basis: OVERHEAD_RATES[id].basis }));
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return { lines, total };
}
