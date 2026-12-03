/* v554 — WHAT A SHOP SPENDS BESIDES RENT, WAGES AND GOODS, as named lines instead of one lump.
   The old model carried a single "other costs" figure of about a tenth of takings, which is what left a cafe
   netting a quarter of what it took. The owner's ruling on this class of cost stands and is the reason for the
   shape below: a line that rises because the shop sold more is the volume cost in a suit. So only three of these
   lines move with trade, and each one genuinely does in a real shop: the card machine keeps a share of what is
   taken, waste is a share of the goods bought, and marketing is the player's own spend. The rest are driven by
   the premises and the size of the business, never by takings:
     utilities  - from the premises: floor area and the hours it is open, priced per square metre-hour
     repairs    - from the premises' condition and what it costs to keep the place standing
     insurance and accounting - a fixed monthly bill that steps with the size of the business
   Every rate is an ASSUMPTION with nothing measured behind it, stated here and in the line's own basis, and never
   printed as a rate on a player screen. */
import { eraSalary } from '../data/economy.js';
import { getCountry } from '../data/countries.js';

export const OVERHEAD = {
  cardFees: { rate: 0.02, label: 'Card machine', basis: 'ASSUMPTION: 2% of takings, what a card acquirer keeps on a small merchant.' },
  waste: { rate: 0.04, label: 'Waste and spoilage', basis: 'ASSUMPTION: 4% of the goods bought, what does not sell before it turns.' },
  utilitiesPerSqmHour: { rate: 0.42, label: 'Power, water and gas', basis: 'ASSUMPTION: 0.42 EGP of 2026 money per square metre per open hour, for lights, coffee machines, refrigeration and water.' },
  repairsShareOfPremises: { rate: 0.30, label: 'Repairs and upkeep', basis: 'ASSUMPTION: repairs run at 30% of what the premises cost a month while it is in good condition, and more as it wears.' },
  utilities: { label: 'Power, water and gas', basis: 'ASSUMPTION: 0.42 EGP of 2026 money per square metre per open hour, for lights, coffee machines, refrigeration and water.' },
  repairs: { label: 'Repairs and upkeep', basis: 'ASSUMPTION: repairs run at 30% of what the premises cost a month while it is in good condition, and more as it wears.' },
  insurance: { label: 'Insurance and accounting', basis: 'ASSUMPTION: a fixed monthly bill of 0.22 of the country mid monthly salary for a small shop, stepping with the size of the business.' },
  marketing: { rate: 0, label: 'Marketing', basis: 'What the player chooses to spend promoting the shop this month, never a share of takings.' },
  insuranceBase: { rate: 0.22, label: 'Insurance and accounting', basis: 'ASSUMPTION: a fixed monthly bill of 0.22 of the country mid monthly salary for a small shop, stepping with the size of the business.' }
};

/* Premises as a size and a condition. A venture carries the label of its premises and the rent it pays; the size
   band comes from that label, because a home kitchen and a full restaurant are not the same bill to run. */
export function premisesSize(biz) {
  const label = String(biz?.premises?.label || '').toLowerCase();
  const kind = biz?.premises?.kind || 'home';
  if (kind === 'home' || /home|kitchen at home|run from home/.test(label)) return { band: 0, area: 18, hours: 200, name: 'home' };
  if (/stall|kiosk|cart|market/.test(label)) return { band: 1, area: 12, hours: 220, name: 'stall' };
  if (/warehouse|depot|yard|factory|production|farm|estate/.test(label)) return { band: 3, area: 400, hours: 260, name: 'large' };
  if (/restaurant|centre|center|campus|clinic|hotel|showroom/.test(label)) return { band: 3, area: 220, hours: 320, name: 'large' };
  return { band: 2, area: 70, hours: 300, name: 'shop' };
}

/* One function owns the overhead bill: the settlement and the screen both read it, so they cannot disagree.
   takings and goods are the settled month; marketing is what the player chose to spend. */
export function businessOverheads(S, biz, { takings = 0, goods = 0, marketing = 0 } = {}) {
  const rev = Math.max(0, Math.round(Number(takings) || 0));
  const g = Math.max(0, Math.round(Number(goods) || 0));
  const size = premisesSize(biz);
  const cond = Number(biz?.premises?.conditionPct ?? 90);
  const condMult = cond >= 80 ? 1 : cond >= 60 ? 1.25 : cond >= 40 ? 1.6 : 2;
  /* The utilities rate is stated in 2026 money and lifted to the year by the same salary index the rest of the
     economy uses, so it does not drift away from what power costs that year. */
  const yearIndex = (() => {
    try {
      const mid = getCountry(S.country).annualSalaryTiers2026.mid / 12;
      const now = eraSalary(mid, S.country, S.year);
      return mid > 0 ? Math.max(0.2, Math.min(6, now / mid)) : 1;
    } catch (e) { return 1; }
  })();
  const utilities = Math.round(size.area * size.hours * OVERHEAD.utilitiesPerSqmHour.rate * yearIndex);
  const premisesCost = Math.max(0, Math.round(Number(biz?.premises?.monthlyRentLocal) || 0));
  /* A shop that owns nothing still repairs something: the floor of the bill is the home-sized premises cost. */
  const repairBase = Math.max(premisesCost, Math.round(eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year) * 0.12));
  const repairs = Math.round(repairBase * OVERHEAD.repairsShareOfPremises.rate * condMult);
  const insurance = Math.round(eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year) * OVERHEAD.insuranceBase.rate * (1 + size.band * 0.45));
  const rows = [
    ['cardFees', Math.round(rev * OVERHEAD.cardFees.rate)],
    ['utilities', utilities],
    ['repairs', repairs],
    ['insurance', insurance],
    ['waste', Math.round(g * OVERHEAD.waste.rate)],
    ['marketing', Math.max(0, Math.round(Number(marketing) || 0))]
  ];
  const lines = rows.map(([id, amount]) => ({ id, label: OVERHEAD[id].label, amount, basis: OVERHEAD[id].basis })).filter(l => l.id !== 'marketing' || l.amount > 0);
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return { lines, total, size };
}
