/* v554 — WHAT A SHOP SPENDS BESIDES RENT, WAGES AND GOODS, as named lines instead of one lump.
   The old model carried a single "other costs" figure of about a tenth of takings, which is what left a cafe
   netting a quarter of what it took. That reading of this class of cost stands and is the reason for the
   shape below: a line that rises because the shop sold more is the volume cost in a suit. So only three of these
   lines move with trade, and each one genuinely does in a real shop: the card machine keeps a share of what is
   taken, waste is a share of the goods bought, and marketing is the player's own spend. The rest are driven by
   the premises and the size of the business, never by takings:
     utilities  - from the premises: floor area and the hours it is open, priced per square metre-hour
     repairs    - from the premises' condition and what it costs to keep the place standing
     insurance and accounting - a fixed monthly bill that steps with the size of the business
   Every rate is an ASSUMPTION with nothing measured behind it, stated here and in the line's own basis, and never
   printed as a rate on a player screen. */
import { eraSalary, convertCurrency } from '../data/economy.js';
import { getCountry, missingCountry } from '../data/countries.js';
import { eraFactor } from '../data/propertyMarket.js';
import { stockShareFor, TRADE_COST_SHARE_OF_TAKINGS } from '../data/ventureCatalog.js';

export const OVERHEAD = {
  /* v876 - THE TRADE COST IS A NAMED LINE. v689 anchored it at 3.85 per cent of takings (1,522 of cost on the reference pitch's
     39,530 of purchases) and v769 held it to a trade that buys a shelf, but it was charged in one branch of the engine, so the
     catalogue month - which is every footfall trade - paid it not at all and the card could not print it. It is a line here now,
     built by the same writer as every other line, and it carries its own basis. */
  tradeCost: { label: 'Trade cost', basis: 'The reference greengrocer pitch pays 1,522 of trade cost on 39,530 of purchases, 3.85 per cent of takings (v689); charged to a trade that resells a shelf.' },
  cardFees: { rate: 0.02, label: 'Card machine', basis: 'Estimate: 2% of takings, what a card buyer keeps on a small merchant.' },
  waste: { rate: 0.04, label: 'Waste and food going bad', basis: 'Estimate: 4% of the goods bought, what does not sell before it turns.' },
  /* v554 — THE POWER BILL IS PRICED AT THE PUBLISHED TARIFF, not at a money figure per square metre. The intensity is
     the assumption (0.153 kWh per square metre per open hour: lights, refrigeration, a coffee machine and air
     conditioning); the price of a kWh is not. 0.153 x 2.74 is the 0.42 the old line charged, so no amount moved, but
     the number now rests on a tariff anyone can check. */
  /* v830 - SUPERSEDED AS A RATE, KEPT AS THE FALLBACK for a premises whose size carries no intensity of its own. The bill now
     reads a benchmark a square metre a YEAR per trade (ENERGY_INTENSITY_V830) spread over the floor's open hours. */
  utilitiesPerSqmHour: { rate: 0.153, label: 'Power, water and gas', basis: 'Estimate: 0.153 kWh per square metre per open hour, for lights, coffee machines, refrigeration and air conditioning, priced at the published commercial tariff.' },
  commercialTariffPerKwh: { rate: 2.74, label: 'Power, water and gas', basis: 'Egypt commercial electricity tariff, 601-1,000 kW bracket and other commercial subscribers: 2.74 EGP a kWh (April 2026).', url: 'https://see.news/egypt-increases-electricity-prices-for-commercial-sector-between-20-to-90' },
  repairsShareOfPremises: { rate: 0.10, label: 'Repairs and running costs', basis: 'Estimate: repairs run at 10% of what the place cost a month while it is in good condition, and more as it wears.' },
  utilities: { label: 'Power, water and gas', basis: 'CIBSE TM46:2008 benchmark a square metre a year for the trade, spread over the hours the place is open (165 general retail, 310 small food store, 400 supermarket; the trade-to-row mapping is assumed), 0.05 a square metre an open hour where it is an office, workshop, depot or yard, priced at the country\'s own tariff.' },
  repairs: { label: 'Repairs and running costs', basis: 'Estimate: repairs run at 10% of what the place cost a month while it is in good condition, and more as it wears.' },
  /* v554 — INSURANCE AND ACCOUNTING WAS THE BILL THAT WAS WRONG. It charged 0.22 of the country's mid monthly salary,
     which on an Egyptian shop came to 8,360 EGP a month against 45,000 of takings. Bookkeeping for a Cairo small
     business is published at 1,200-2,500 EGP a month, and a small shop's policy runs at a few days' profit a year with a
     chamber minimum of 60 EGP a year, so the honest bill is about 2,200 for a small shop, not 8,360. */
  insurance: { label: 'Insurance and accounting', basis: 'Bookkeeping 1,200-2,500 EGP a month for a Cairo small business (Nyrow, 2026), plus a policy at a few days of profit a year (Elfolos, 23 November 2026) and the Cairo chamber minimum of 60 EGP a year: about 2,200 EGP a month for a small shop in 2026 money.' },
  marketing: { rate: 0, label: 'Marketing', basis: 'What the player chooses to spend promoting the shop this month, never a share of takings.' },
  /* v567 - SPOILAGE, COUNTED RATHER THAN ASSUMED. A shop with a shelf knows which units expired, so its write-off is those
     units at what they cost, not a share of what it bought. The modelled 4% waste line is replaced by the counted one, never
     added to it: stock lands once as goods sold or once as spoilage, and the cash that bought it left when it was ordered. */
  spoilageWriteOff: { label: 'Food gone bad, lost', basis: 'Stock that expired before it sold, at what it cost the shop.' },
  insuranceBase: { egp2026: 2200, label: 'Insurance and accounting', basis: 'Bookkeeping 1,200-2,500 EGP a month for a Cairo small business (Nyrow, 2026), plus a policy at a few days of profit a year (Elfolos, 23 November 2026): about 2,200 EGP a month for a small shop in 2026 money.', url: 'https://nyrow.com/plans.html' },
  insuranceByBand: [0.55, 0.8, 1, 1.9],
  /* Weak-area slice A (cafe balance): THE FIT-OUT WEARS OUT. Repairs above keep the premises standing
     (a tenth of the rent), but the owner's own equipment and fit-out - the capital the launch charged -
     was never replaced out of any month, so a shop could trade for a decade on its opening machines
     for free. The reserve is the capital invested spread over a modelled eight-year life for fit-out
     and equipment, charged monthly so the replacement is paid for by the trade that wore it out. */
  equipmentReserve: { lifeMonths: 96, label: 'Equipment replacement reserve', basis: 'Modelled: the capital put into fit-out and equipment spread over an eight-year life, set aside monthly for replacement.' }
};

/* Premises as a size and a condition. A venture carries the label of its premises and the rent it pays; the size
   band comes from that label, because a home kitchen and a full restaurant are not the same bill to run. */

/* v562 - EVERY COUNTRY PAYS FOR POWER AT ITS OWN RATE, IN ITS OWN MONEY. The bill used to be Egypt's commercial tariff
   converted into the shop's currency, which is how a 45 m2 cafe in Manchester came out at 59 a month and, before that,
   at 1,761. Neither was a UK price: the first was an Egyptian subsidised tariff wearing a pound sign, and the second was
   the same tariff at the wrong price level. Each country now carries its own rate, in its own money, measured in the year
   the source measured it, and lifted to the game's year by that country's own price index. Nothing is converted from
   another country's tariff.
   Sources: UK and US industrial electricity 1997, 3.95p and 2.67c a kWh (Hansard, 2 July 1999, col. 297W, from the IEA's
   Energy Prices and Taxes Q2 1998 and DTI Energy Trends); EU average industrial 3.97c, same table. Egypt: commercial
   tariff 601-1,000 kW bracket, 2.74 EGP a kWh in 2026 money (the figure this file already carried).
   A shop buys on a small-user tariff, not an industrial contract: SMALL_USER_PREMIUM is the labelled assumption that a
   single small premises pays 1.7 times the industrial average, the same rule in every country. */
/* v830 - THE PREMIUM IS FOR A ROW THAT IS NOT ALREADY A COMMERCIAL RATE. It was written to lift an INDUSTRIAL average to what
   a single small premises pays, and it was then applied to every row - including Egypt's, which is the published commercial
   601-1,000 kW bracket. Charging 1.7 on top of a commercial bracket is a second premium on a rate that was already the right
   one, and on the Egyptian shop it priced power at 4.08 EGP a kWh where the tariff says 2.74. It now applies only where the
   row is a domestic or industrial average, which is what it was written for. */
const SMALL_USER_PREMIUM = 1.7;
const ENERGY_RATES = {
  /* country: [local money per kWh, the year the source measured it, what it is] */
  egy: [2.74, 2026, 'Egypt commercial tariff, 601-1,000 kW bracket, 2026', true],
  gbr: [0.0395, 1997, 'UK industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA)'],
  usa: [0.0267, 1997, 'US industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA)'],
  deu: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no German row sourced'],
  fra: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no French row sourced'],
  nld: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Dutch row sourced'],
  ita: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Italian row sourced'],
  swe: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Swedish row sourced'],
  che: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Swiss row sourced'],
  tur: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Turkish row sourced'],
  sau: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Saudi row sourced'],
  uae: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Emirati row sourced'],
  can: [0.0267, 1997, 'US industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Canadian row sourced'],
  aus: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Australian row sourced'],
  jpn: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Japanese row sourced'],
  sgp: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Singapore row sourced'],
  bra: [0.0267, 1997, 'US industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Brazilian row sourced'],
  ind: [0.0397, 1997, 'EU average industrial electricity, 1997 (Hansard 2 Jul 1999 / IEA), no Indian row sourced']
};
/* Which countries are running on a placeholder rather than their own sourced rate. Named, so a screen or a report can
   say it and a future pass knows what to source. */
export function energyRateSourced(country) { return ['egy', 'gbr', 'usa'].includes(String(country || '')); }

/* Weak-area slice A (cafe balance): A PLACEHOLDER IS NOT A PRICE. The rows above that carry another
   country's industrial cents as if they were local money priced a Saudi cafe's power at 0.04 SAR a kWh
   and a Brazilian one's at 0.03 BRL, and the insurance base converted a Cairo bookkeeping bill at the
   exchange rate, so a Riyadh shop paid 148 a month for bookkeeping and insurance and a Sao Paulo shop
   199. Bookkeeping is local labour and power is a local tariff; neither converts at FX. For a business
   launched with overheadsLocalV1 the bill is priced where the shop is:
     power - a MODELLED small-commercial rate in local money, 2026, lifted to the year by the country's
       own price index (eraFactor). Modelled, not sourced: the shape is the well-known one (Gulf power
       subsidised, German and Brazilian commercial power dear, Japan and India priced in their own
       units), rounded, and named modelled here so no screen can call it a published tariff. Egypt
       keeps its sourced commercial bracket.
     insurance and accounting - the sourced Cairo bill (2,200 EGP) is 11 in every 100 of Egypt's mid
       monthly salary in the game's own salary table, so the line is that share of the shop country's
       own mid monthly salary that year, stepped by premises band as before. */
export const ENERGY_RATE_LOCAL_2026 = {
  gbr: 0.25, usa: 0.14, deu: 0.32, fra: 0.25, esp: 0.25, ita: 0.30, nld: 0.30, swe: 0.20,
  nor: 1.50, dnk: 2.20, fin: 0.18, pol: 1.00, che: 0.30, tur: 6.00, sau: 0.24, are: 0.38,
  uae: 0.38, qat: 0.15, kwt: 0.02, omn: 0.06, bhr: 0.03, can: 0.16, aus: 0.30, nzl: 0.30,
  jpn: 28, sgp: 0.30, bra: 0.85, ind: 8.50, chn: 0.85, kor: 160, rus: 6.00, zaf: 2.50,
  nga: 200, ken: 25, pak: 60, bgd: 12, idn: 1700, mys: 0.50, tha: 4.50, vnm: 2000,
  phl: 11, mex: 3.00
};
export function energyRateLocalModelled(country, year) {
  const id = String(country || '');
  if (id === 'egy') return energyRateLocal(id, year);
  const base = ENERGY_RATE_LOCAL_2026[id];
  if (!(base > 0)) return energyRateLocal(country, year);
  let f = 1;
  try { const v = Number(eraFactor(id, year)); if (v > 0) f = Math.max(0.01, Math.min(6, v)); } catch (e) { f = 1; }
  return { perKwh: base * f, basis: 'Modelled small-commercial electricity rate in local money, 2026, lifted to the year by the country price index; not a published tariff.', commercial: true, sourced: false, modelled: true };
}
export const INSURANCE_SHARE_OF_MID_SALARY = 0.11;

/* The country's own rate a kWh, in its own money, in the game's year. No cross-country conversion. */
export function energyRateLocal(country, year) {
  const id = String(country || missingCountry());
  const row = ENERGY_RATES[id] || ENERGY_RATES[missingCountry()];
  const [rate, measuredYear, basis, commercial] = row;
  const lift = (y) => { try { const f = Number(eraFactor(id, y)); return f > 0 ? Math.max(0.01, Math.min(6, f)) : 1; } catch (e) { return 1; } };
  const at = lift(measuredYear);
  const now = lift(year);
  const local = (Number(rate) || 0) * (now / at);
  /* a small premises pays the small-user premium over an industrial or domestic average; a row that is already the
     commercial bracket it would be buying on is not charged it again (v830). */
  return { perKwh: commercial ? local : local * SMALL_USER_PREMIUM, basis, commercial: !!commercial, sourced: energyRateSourced(id) };
}

/* v830 - THE POWER BILL READS A BENCHMARK A SQUARE METRE A YEAR, PER TRADE, AND NOT ONE INTENSITY FOR EVERY SHOP.
   What it charged before: 0.153 kWh a square metre an open hour at 300 open hours, which is 551 kWh a square metre a year -
   above a supermarket's benchmark, and charged to a bookshop. Measured on a 250 m2 Egyptian shop at 333 a m2, that line was
   46,769 a month, 59 per cent of the whole overhead bill and 10 per cent of takings, and it is what turned a rung that reads
   +1,973 (0.4 per cent) into something a player would call break-even.
   THE BENCHMARKS: CIBSE TM46:2008 Table 1, the operational benchmark set behind UK display energy certificates
   (https://www.cibse.org/knowledge-research/knowledge-portal/tm46-energy-benchmarks/, table reproduced at
   https://www.valeofglamorgan.gov.uk/Documents/Our%20Council/Achieving%20our%20vision/Partnerships,%20Policies%20%26%20Plans/Local%20Service%20Board/Carbon%20Management/Arup%20and%20Carbon%20Trust%20Report%20-%20%20Appendix%20C%20CIBSE%20Benchmarks.PDF):
     general street retail and services  165 kWh a square metre a year
     small food store                    310
     large food store (supermarket)      400
   WHICH TRADE TAKES WHICH ROW IS ASSUMED. TM46 is a United Kingdom stock benchmark and it is keyed by building type, not by
   the game's trade ids, so the mapping below is mine: a shop that resells a shelf reads general retail; a trade that cooks,
   bakes, refrigerates or sells food to eat reads the small food store; a supermarket reads the large food store. The numbers
   are the source's; the pairing is the assumption, and it says so on every row.
   A trade with no shop front (an office, a studio, a depot, a yard) keeps the intensities it had: this pass is the shop bill,
   and the office and warehouse rows are not touched here. */
export const ENERGY_INTENSITY_V830 = {
  retail: { kwhPerM2Year: 165, basis: 'ASSUMED MAPPING: CIBSE TM46:2008 general street retail and services, 165 kWh a square metre a year', source: 'CIBSE TM46:2008 Table 1' },
  food: { kwhPerM2Year: 310, basis: 'ASSUMED MAPPING: CIBSE TM46:2008 small food store, 310 kWh a square metre a year', source: 'CIBSE TM46:2008 Table 1' },
  supermarket: { kwhPerM2Year: 400, basis: 'ASSUMED MAPPING: CIBSE TM46:2008 large food store (supermarket), 400 kWh a square metre a year', source: 'CIBSE TM46:2008 Table 1' },
};
export function energyIntensityV830(biz) {
  const t = String(biz?.typeId || biz?.enterprise?.sector || '').toLowerCase();
  if (/supermarket|hypermarket/.test(t)) return ENERGY_INTENSITY_V830.supermarket;
  if (/cafe|restaurant|bakery|patisserie|roastery|food|stall|butcher|greengrocer|deli|juice|ice_cream|chicken|fish/.test(t)) return ENERGY_INTENSITY_V830.food;
  return ENERGY_INTENSITY_V830.retail;
}
/* the same benchmark as a rate per square metre per open hour, which is what the bill multiplies: a year of that intensity
   spread over the hours this premises is actually open in it. */
function shopKwhPerHour(biz, hours) {
  const row = energyIntensityV830(biz);
  const h = Number(hours) > 0 ? Number(hours) : 300;
  return row.kwhPerM2Year / (h * 12);
}

export function premisesSize(biz) {
  const label = String(biz?.premises?.label || '').toLowerCase();
  const kind = biz?.premises?.kind || 'home';
  /* v559 - A DEPOT IS NOT A KITCHEN. The power bill was priced at a shop front's intensity (0.153 kWh a square metre an
     hour: lights, refrigeration, a coffee machine, air conditioning) on every premises, so a builder's depot paid 8,720
     a month for power, 44% of what its job took. Only a place that cooks, refrigerates or displays goods draws that;
     an office, a workshop, a depot or a yard draws lights, tools and machines. Each premises now carries its own
     intensity, and it is a stated assumption in both places. */
  /* v560 - THE FLOOR IT REALLY HAS. The label's default area was used even when the premises carried its own measured
     floor, so a 45 m2 shop was billed as 70 m2. The premises' own area wins whenever it has one. */
  const realArea = Number(biz?.premises?.areaM2) || 0;
  if (kind === 'home' || /home|kitchen at home/.test(label)) return { band: 0, area: realArea || 18, hours: 200, name: 'home', kwh: 0.10 };
  if (/stall|kiosk|cart|market/.test(label)) return { band: 1, area: realArea || 12, hours: 220, name: 'stall', kwh: shopKwhPerHour(biz, 220) };
  if (/warehouse|depot|yard|factory|production|farm|estate/.test(label)) return { band: 3, area: realArea || 400, hours: 260, name: 'large', kwh: 0.05 };
  /* v751 - ONE ROOM IS NOT A FLOOR. Every label containing clinic, office or studio was billed as a large premises: band 3 for
     insurance and 320 hours of power a month, whatever the floor said. A first practice rents one consulting room (30 square
     metres since v624) and was paying a floor's insurance and a floor's hours for it. The band and the hours now follow the floor
     the business actually has: a room of 45 square metres or less is a small premises with a room's hours, anything larger stays
     a large one. */
  if (/campus|office|studio|clinic|showroom|room|consulting|surgery|practice/.test(label)) {
    const area = realArea || 220, oneRoom = area <= 45;
    return oneRoom ? { band: 2, area, hours: 240, name: 'shop', kwh: 0.05 } : { band: 3, area, hours: 320, name: 'large', kwh: 0.05 };
  }
  if (/restaurant|centre|center|hotel/.test(label)) return { band: 3, area: realArea || 220, hours: 320, name: 'large', kwh: shopKwhPerHour(biz, 320) };
  /* v830 - and the last rung of the ladder is the shop bill's own: the trade's benchmark over this floor's open hours. */
  return { band: 2, area: realArea || 70, hours: 300, name: 'shop', kwh: shopKwhPerHour(biz, 300) };
}

/* v607 - ONE FIGURE FOR WHAT THE PLACE TAKES TO KEEP. The month's Repairs and upkeep line and the price of putting the place
   back into good order are the same money: the bill is a tenth of what the premises cost a month, more as it wears, and a
   repair is that month's bill for every ten points of condition it puts back. They were priced in two places, so his shop was
   charged 320 a month of upkeep beside a repair quoted at 28,755, nine months of rent for ten points. One function now, read
   by the month and by the repair button. */
export function repairsUpkeepLocal(S, biz) {
  const country = biz?.country || S.country;
  const book = biz?.figuresCurrency || country;
  const cond = Number(biz?.premises?.conditionPct ?? 90);
  const condMult = cond >= 80 ? 1 : cond >= 60 ? 1.25 : cond >= 40 ? 1.6 : 2;
  const premisesCost = Math.max(0, Math.round(Number(biz?.premises?.monthlyRentLocal) || 0));
  /* A shop that owns nothing still repairs something: the floor of the bill is a twelfth of the country's own salary. */
  /* Weak19-A: monthlyRentLocal is kept in the book currency everywhere
     else (the rent line charges it as book money), so converting it
     from the trading country again double-converted a foreign
     subsidiary: an Egypt-book cafe in the USA paid 1,703,122 a month of
     repairs on 305,055 of rent. Only the salary floor is local money. */
  const salaryFloorBook = Math.round(convertCurrency(eraSalary(getCountry(country).annualSalaryTiers2026.mid / 12, country, S.year) * 0.12, country, book, S.year));
  const repairBase = Math.max(premisesCost, salaryFloorBook);
  return Math.round(repairBase * OVERHEAD.repairsShareOfPremises.rate * condMult);
}

/* One function owns the overhead bill: the settlement and the screen both read it, so they cannot disagree.
   takings and goods are the settled month; marketing is what the player chose to spend. */
/* v751 - the trades that sell a service and keep no stock on a shelf. */
const NO_SHELF = new Set(['clinic', 'education', 'facility', 'logistics', 'construction']);
export function businessOverheads(S, biz, { takings = 0, goods = 0, marketing = 0, spoilage = null } = {}) {
  const rev = Math.max(0, Math.round(Number(takings) || 0));
  const g = Math.max(0, Math.round(Number(goods) || 0));
  const size = premisesSize(biz);
  /* The utilities rate is stated in 2026 money and lifted to the year by the same salary index the rest of the
     economy uses, so it does not drift away from what power costs that year. */
  /* v560 - A CONSTANT IS PRICED WHERE IT WAS MEASURED, THEN CONVERTED. Every rate and base below is stated in the money it
     was measured in - the tariff and the insurance base in 2026 EGP - and this bill is for the business's own country and
     paid in the business's own book. Before this, the tariff and the insurance base were charged as plain numbers in
     whatever currency the shop used, so a Manchester shop paid Egypt's pounds as if they were sterling: 1,761 a month of
     power and 440 of insurance, each about five times what the same shop pays in sterling. Nothing here is charged in a
     currency other than the one the business keeps its books in. */
  const country = biz?.country || S.country;
  const book = biz?.figuresCurrency || country;
  const inBook = v => Math.round(convertCurrency(Number(v) || 0, country, book, S.year));
  /* v560 - POWER IS PRICED OFF THE PRICE LEVEL, NOT OFF WAGES. The tariff is a 2026 figure and was deflated by a salary
     index, which has nothing to do with what a kilowatt hour cost: a 1997 Egyptian commercial tariff was subsidised and
     wages were not, so the salary index left power several times its real cost and it read as 18% of a shop's takings.
     The deflator is now the general local price index, the same one a licence or a service is priced off. */
  const yearIndex = (() => {
    try { const f = Number(eraFactor(country, S.year)); return f > 0 ? Math.max(0.01, Math.min(6, f)) : 1; } catch (e) { return 1; }
  })();
  /* the tariff is EGP a kWh in 2026 money: lift it to the year in Egypt, then price it in this country's money */
  /* v560 - DEFLATE IN THE MONEY THE TARIFF IS STATED IN, THEN CONVERT. The deflator was the shop's own country's price
     level, so an Egyptian tariff in 1997 money was deflated by a British price index and then converted: a UK shop paid
     three times what a UK kilowatt hour cost. The tariff is Egyptian, so it is lifted to the year in Egypt and only then
     turned into the shop's money. */
  /* v562 - the shop's own country's rate, in its own money, lifted to this year by its own price index. */
  const localBill = biz?.overheadsLocalV1 === true;
  const energy = localBill ? energyRateLocalModelled(country, S.year) : energyRateLocal(country, S.year);
  const tariffLocal = energy.perKwh;
  const utilities = inBook(size.area * size.hours * (size.kwh ?? OVERHEAD.utilitiesPerSqmHour.rate) * tariffLocal);
  const repairs = repairsUpkeepLocal(S, biz);
  /* the insurance base is 2026 EGP a month: to the year in Egypt, then into this country's money.
     A shop launched with overheadsLocalV1 pays the same bill priced as local labour instead: the
     sourced Cairo figure's share of Egypt's mid salary, taken on this country's own mid salary. */
  const insurance = localBill
    ? inBook(eraSalary(getCountry(country).annualSalaryTiers2026.mid / 12, country, S.year) * INSURANCE_SHARE_OF_MID_SALARY * (OVERHEAD.insuranceByBand[size.band] ?? 1))
    : inBook(convertCurrency(OVERHEAD.insuranceBase.egp2026 * yearIndex, 'egy', country, S.year) * (OVERHEAD.insuranceByBand[size.band] ?? 1));
  const rows = [
    ['cardFees', Math.round(rev * OVERHEAD.cardFees.rate)],
    ['utilities', utilities],
    ['repairs', repairs],
    ['insurance', insurance],
    /* a shelf shop counts its spoilage; a shop without one keeps the modelled 4% */
    /* v751 - A PRACTICE HAS NO SHELF TO SPOIL. The write-off was charged to every trade as four per cent of its goods, so a
       one-doctor clinic paid a spoilage bill on consumables it does not hold as stock. A trade that sells a service rather than
       stock is not charged for stock it does not keep. */
    [spoilage == null ? 'waste' : 'spoilageWriteOff', spoilage != null ? Math.max(0, Math.round(Number(spoilage) || 0)) : (NO_SHELF.has(biz?.enterprise?.sector) ? 0 : Math.round(g * OVERHEAD.waste.rate))],
    ['marketing', Math.max(0, Math.round(Number(marketing) || 0))]
  ];
  /* v876 - THE TRADE COST IS PRICED HERE, OFF THE TAKINGS THE MONTH IS SETTLING ON, and only where the trade resells a shelf
     (stockShareFor above 0). One writer, one row, one name. */
  if (stockShareFor(biz?.typeId) > 0) rows.push(['tradeCost', Math.max(0, Math.round(TRADE_COST_SHARE_OF_TAKINGS * rev))]);
  if (biz?.equipmentReserveV1 === true && Number(biz?.capitalInvested) > 0) {
    rows.push(['equipmentReserve', Math.max(0, Math.round(Number(biz.capitalInvested) / OVERHEAD.equipmentReserve.lifeMonths))]);
  }
  const lines = rows.map(([id, amount]) => ({ id, label: OVERHEAD[id].label, amount, basis: OVERHEAD[id].basis })).filter(l => (l.id !== 'marketing' || l.amount > 0) && !(l.id === 'waste' && l.amount === 0));
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return { lines, total, size };
}
