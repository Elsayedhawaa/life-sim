import { EGY_LICENCE_RENEWAL, egyLicenceScheduleFor, egyLicenceCounterTotal } from '../data/egyptLicenceRenewal.js';
/* v493: the driving licence and the vehicle registration, drawn in the same document language as the passport.
   The plate is stored on the car when it is first registered and travels with the car: it is not regenerated on
   every render, and a car sold on keeps the plate it was issued. */
import { getCountry, formatMoney } from '../data/countries.js';
import { registrationRenewalQuote, registrationLapsedYears, registrationCoveredThrough, parkingMonthlyQuote } from '../systems/transportMobility.js'; /* weak20-B */
import { engineCcForCar, catalogueRowForCar } from '../data/carEngineCc.js';
import { registrationRenewalFor, renewalLinesInEra, plateFeeFor, EGY_INSPECTION } from '../data/egyptCarFees.js';
import { comprehensivePremiumFor, serviceCostPerYear, fuelPriceFor } from '../data/egyptCarCosts.js';
import { eraLocalCost, priceFactor } from '../data/economy.js';
import { plateFor, plateSecondLine, PLATE_SPECS, hash32 } from '../core/carPlate.js';
import { carValueInPlayerMoney } from '../systems/carResale.js'; /* weak15-B: quote the value the charge reads */
export { plateFor, plateSecondLine, PLATE_SPECS };

/* v496: a published fee is an exact number, not a basket price, so it is scaled by the same index without the basket's
   5-pound rounding: a 900 pound fee is 12.15 in 1987 and exactly 900 in 2026. */
function eraFee(v, countryId, year) {
  const f = priceFactor(countryId, year);
  if (f === 1) return Number(v) || 0;
  return Math.round((Number(v) || 0) * f * 100) / 100;
}
import { repairsForBand, repairBandFor, repairQuoteForYear, tyreSetFor, EGY_LABOUR_NOTE, EGY_LABOUR_SHARE, EGY_TYRE_SOURCE } from '../data/egyptRepairCosts.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* The date of birth as the documents print it: day, month and year, from the life's own record. A life that holds no
   month prints the year alone rather than a month it does not have. */
export function birthDateText(S) {
  const p = S.player || {};
  const y = p.birthYear;
  if (!y) return 'n/a';
  const m = Number(p.birthMonth);
  if (!m) return String(y);
  const mn = MONTHS_LONG[(m - 1) % 12];
  const d = Number(p.birthDay);
  return d ? `${d} ${mn} ${y}` : `${mn} ${y}`;
}

export function licenceNumberFor(S) {
  const seed = hash32(String(S.player?.fullName || '') + '|' + String(S.player?.birthYear || 0) + '|' + String(S.country));
  return String(seed % 100000000).padStart(8, '0');
}

const CARD = 'border:1.5px solid rgba(20,20,19,0.34);border-radius:12px;overflow:hidden;background:#FCF9F2;color:#26221B;box-shadow:0 8px 20px -10px rgba(20,20,19,0.18)';
const LABEL = 'display:block;font-size:0.75rem;font-weight:800;color:#6B6257;letter-spacing:0.08em';
const FIELD = 'font-size:0.8rem';

/* v494 REGISTRATION CHARGE, EGYPT. Three statutory layers by engine capacity plus compulsory insurance, each priced from the
   sourced fee sheet. The engine capacity comes from the model's own Egyptian page where it has one. Where the page lists no
   standard engine the cc is the first engine it lists and the card says that it is an inference. Where there is no Egyptian
   engine figure at all the card says so and prices nothing: a fee invented off a guessed capacity would be a wrong number. */
/* The renewal button only exists where the receipt can actually be worked out: no engine figure, no recorded price for the
   top band, or a layer with no published amount all mean no button, rather than a button that refuses when pressed. */
/* v494 THE OTHER INSURANCE LINE AND THE YEARLY BILLS. Compulsory third-party cover sits inside the renewal above; this is the
   voluntary comprehensive cover, the dealer service and the fuel price in force this month, each with its own price and reason.
   Every figure is the sourced sheet's, and where a class has no service row the card says so instead of inventing one. */
/* v494: one tap holds every source note, so a card shows a short line per figure and keeps its reasoning behind it. */
function whyPanel(lines) {
  return `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:0.75rem;font-weight:700;color:#6B6257">Where these figures come from</summary><div style="font-size:0.75rem;color:#6B6257;line-height:1.5;margin-top:4px">${lines.filter(Boolean).map(l => `<div>${l}</div>`).join('')}</div></details>`;
}
export function renderRunningCostsHtml(S, car) {
  if ((car.country || S.country) !== 'egy') return '';
  const value = Math.max(0, Math.round(carValueInPlayerMoney(S, car) || Number(car.ledger && car.ledger.price) || 0)); /* weak15-B: current value, as charged */
  const prem = comprehensivePremiumFor(value);
  const classId = String(car.class || (catalogueRowForCar(car) || {}).class || '').toLowerCase();
  const svcSheet = serviceCostPerYear(classId);
  const svc = svcSheet ? { ...svcSheet, yearly: eraFee(svcSheet.yearly, S.country, S.year) } : null;
  const fuel = fuelPriceFor(S.year, S.month || 1, 'octane92');
  const paidIns = Number(car.insurance && car.insurance.paidYear) === Number(S.year);
  const paidSvc = Number(car.servicedYear) === Number(S.year);
  const money = (v) => `${Math.round(v).toLocaleString('en-US')} EGP`;
  const insPaid = paidIns ? `<span class="muted" style="font-size:0.75rem">Cover paid for ${esc(String(S.year))}: damage to the car itself is covered.</span>` : value > 0 ? `<button class="btn btn-sm" data-action="pay-car-insurance" data-id="${esc(car.id)}">Pay cover</button>` : '';
  const svcPaid = svc ? (paidSvc ? `<span class="muted" style="font-size:0.75rem">Serviced in ${esc(String(S.year))}.</span>` : `<button class="btn btn-sm" data-action="pay-car-service" data-id="${esc(car.id)}">Service now</button>`) : '';
  return `
    <div style="${CARD};margin-bottom:8px;padding:10px 12px">
      <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;color:#6B6257;margin-bottom:6px">THE YEARLY BILLS - EGYPT ${esc(String(S.year))}</div>
      <div style="${FIELD};display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:3px 0;border-bottom:1px solid #EDE7DA"><span>Comprehensive cover</span><span style="white-space:nowrap">${value > 0 ? `<strong class="figs">${esc(money(prem.premium))}</strong> a year ${insPaid}` : '<span class="muted">no price recorded</span>'}</span></div>
      <div style="${FIELD};display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:3px 0;border-bottom:1px solid #EDE7DA"><span>Dealer service</span><span style="white-space:nowrap">${svc ? `<strong class="figs">${esc(money(svc.yearly))}</strong> a year ${svcPaid}` : '<span class="muted">no row for this class</span>'}</span></div>
      <div style="${FIELD};display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:3px 0"><span>92 octane fuel</span><strong class="figs" style="white-space:nowrap">${fuel ? `${esc(String(fuel.price))} EGP a litre` : 'no price this month'}</strong></div>
      ${whyPanel([
        value > 0 ? `Comprehensive cover is ${esc(String((prem.rate * 100).toFixed(1)))}% of what the car is worth now. Paying it covers damage to the car itself for the year, and the monthly comprehensive premium does not bill this car again. Compulsory third-party cover is in the renewal above.` : 'No price recorded for this car, so no premium can be worked out.',
        svc ? `Priced on the sheet's ${esc(svc.label)} row (${esc(svc.model)} is the model it prices), taken at 15,000 km a year. Excludes tyres, battery, brake wear and unscheduled repairs.` : 'No service row for this class, so no figure is shown.',
        fuel ? `Fuel: ${esc(fuel.note)}.` : 'No published fuel price for this month.',
      ])}
    </div>`;
}

/* v494 REPAIRS. Parts are sourced and dated; labour is not published anywhere in Egypt, so it is a disclosed allowance of
   40 percent of the parts midpoint. Each repair shows the two halves and the total, and the days out of use are our assumption.
   Where the band has no row for a repair, no price and no button: a borrowed figure would be a wrong number. */
export function renderRepairsHtml(S, car) {
  if ((car.country || S.country) !== 'egy') return '';
  const classId = String(car.class || (catalogueRowForCar(car) || {}).class || '').toLowerCase();
  const band = repairBandFor(classId);
  /* The sheet is read at 2026 prices, so every figure on the card is scaled to the life's own year with the same
     index the rest of the game uses: a 1986 card shows 1986 money, and the charge uses the same figure. */
  const list = repairsForBand(band).map(x => ({ repair: x.repair, quote: repairQuoteForYear(x.quote, S.country, S.year) }));
  const tyreSize = car.tyreSize || null;
  const tyreSheet = tyreSize ? tyreSetFor(tyreSize) : null;
  const at = (v) => eraLocalCost(v, S.country, S.year);
  const tyres = tyreSheet ? { ...tyreSheet, low: at(tyreSheet.low), high: at(tyreSheet.high), fitting: at(tyreSheet.fitting), fittedSetLow: at(tyreSheet.fittedSetLow), fittedSetHigh: at(tyreSheet.fittedSetHigh) } : null;
  const money = (v) => `${Math.round(v).toLocaleString('en-US')} EGP`;
  const inWorkshop = car.workshopUntil && Number(car.workshopUntil.year) >= Number(S.year);
  const rows = list.map(({ repair, quote }) => `
      <div style="${FIELD};display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:3px 0;border-bottom:1px solid #EDE7DA">
        <span>${esc(repair)}<br><span style="font-size:0.75rem;color:#6B6257">charges for ${esc(quote.item)}, parts ${esc(money(quote.partsLow))} to ${esc(money(quote.partsHigh))}, labour allowance ${esc(money(quote.labour))}, out of use ${esc(String(quote.waitDays))} day${quote.waitDays === 1 ? '' : 's'}</span></span>
        <span style="white-space:nowrap"><strong class="figs">${esc(money(quote.total))}</strong>${inWorkshop ? '' : ` <button class="btn btn-sm" data-action="repair-car" data-id="${esc(car.id)}" data-repair="${esc(repair)}">Repair</button>`}</span>
      </div>`).join('');
  return `
    <div style="${CARD};margin-bottom:8px;padding:10px 12px">
      <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;color:#6B6257;margin-bottom:6px">REPAIRS - PARTS AND LABOUR</div>
      <div style="font-size:0.75rem;color:#6B6257;margin-bottom:6px">Parts read 2 Dec 2026, shown in ${esc(String(S.year))} money. Labour is our flat ${esc(String(Math.round(EGY_LABOUR_SHARE * 100)))}% allowance.</div>
      <details><summary style="cursor:pointer;font-size:0.78rem;font-weight:700">${esc(String(list.length))} repairs, each with parts, labour and days out of use</summary>
      ${rows || `<div style="${FIELD}">No repair row for this class of car, so no price is shown.</div>`}
      </details>
      <div style="${FIELD};margin-top:6px">Tyres: ${tyres ? `${esc(tyres.size)} at ${esc(money(tyres.low))} to ${esc(money(tyres.high))} each, fitting ${esc(money(tyres.fitting))}, a set ${esc(money(tyres.fittedSetLow))} to ${esc(money(tyres.fittedSetHigh))}.` : 'no size recorded, so no price.'}</div>
      ${whyPanel([
        esc(EGY_LABOUR_NOTE),
        `The same flat ${esc(String(Math.round(EGY_LABOUR_SHARE * 100)))}% of the parts midpoint is used on every row above, so it never varies by repair.`,
        'Days out of use are our assumption, not a published turnaround.',
        tyres ? esc(EGY_TYRE_SOURCE) + '.' : 'No tyre size is recorded for this car, so no tyre price is shown rather than a guess.',
        'Exhaust is left out: no Egyptian price was found for it.',
      ])}
      ${inWorkshop ? `<div style="${FIELD};margin-top:4px">In the workshop until ${esc(String(car.workshopUntil.month))}/${esc(String(car.workshopUntil.year))}.</div>` : ''}
    </div>`;
}

export function canRenewRegistration(S, car) {
  /* Weak20-B: outside Egypt the modelled renewal is always quotable;
     already paid this year, the button goes away. Weak23-C: the same
     covered-year rule in Egypt too, and the purchase year counts as
     covered everywhere — the Egyptian button stayed up after payment
     and in the year the sale registration already covered. */
  if ((registrationCoveredThrough(car) || 0) >= Number(S.year)) return false;
  if ((car.country || S.country) !== 'egy')
    return !!registrationRenewalQuote(S, car);
  const ccRow = engineCcForCar(car);
  if (!ccRow) return false;
  const renewal = registrationRenewalFor({ engineCc: ccRow.cc, priceLocal: Math.max(0, Number(car.ledger?.price) || 0), modelYear: car.boughtYear || S.year, year: S.year });
  return !!(renewal.complete && renewal.total != null);
}

export function renderRegistrationCostsHtml(S, car) {
  /* Weak20-B: the modelled renewal card for the other seventeen
     countries. The figure is registrationRenewalQuote, the same
     function the charge reads, and it is labelled modelled on the
     card, in the journal and in the result message. */
  if ((car.country || S.country) !== 'egy') {
    const q = registrationRenewalQuote(S, car);
    if (!q) return '';
    const paidYear = Number(car.registration && car.registration.paidYear) || null;
    const covered = Math.max(paidYear || 0, Number(car.boughtYear) || 0);
    const lapsed = registrationLapsedYears(S, car);
    const here = (S.cars || []).filter(c => c.moveDecision !== 'store' && (c.country || S.country) === S.country);
    const parking = parkingMonthlyQuote(S, car, Math.max(0, here.indexOf(car)));
    return `
    <div style="${CARD};margin-bottom:8px;padding:10px 12px">
      <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;color:#6B6257;margin-bottom:6px">REGISTRATION RENEWAL - ${esc(getCountry(q.country).name.toUpperCase())} ${esc(String(S.year))}</div>
      <div style="${FIELD}">Annual renewal, due each year${paidYear ? `, last paid ${esc(String(paidYear))}` : covered ? `, covered to ${esc(String(covered))} by the registration paid at the sale` : ''}${lapsed >= 2 ? `. It has lapsed: driving on it risks a checkpoint fine of twice the yearly renewal` : ''}.</div>
      ${q.backYears ? `<div style="${FIELD}">This year and the ${q.backYears} missed year${q.backYears === 1 ? '' : 's'} before it, at ${esc(formatMoney(q.fee, q.country))} a year (modelled arrears).</div>` : ''}
      <div style="${FIELD};border-top:1px solid #D9D2C4;padding-top:4px;margin-top:4px">Total renewal (modelled figure)<strong class="figs" style="float:right">${esc(formatMoney(q.totalDue, q.country))}</strong></div>
      <div style="${FIELD};margin-top:6px">Parking where you live: ${parking > 0 ? `${esc(formatMoney(parking, S.country))} a month (modelled, scaled to where you live)` : 'covered by parking at home, or the car is kept elsewhere'}.</div>
      ${whyPanel([
        'This is a modelled figure for this country, not a published fee: Egypt is the one country here with a sourced registration receipt.',
        'Bigger classes pay more and an electric car pays less in the model; a car over fifteen years old pays the classic rate.',
        'One grace year follows the covered year. From the second lapsed year a checkpoint can fine twice the yearly renewal, at most once a year, and renewing pays every missed year at this year\'s figure (modelled arrears).',
      ])}
    </div>`;
  }
  const ccRow = engineCcForCar(car);
  const wrap = (inner) => `
    <div style="${CARD};margin-bottom:8px;padding:10px 12px">
      <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;color:#6B6257;margin-bottom:6px">REGISTRATION RENEWAL - EGYPT ${esc(String(S.year))}</div>
      ${inner}
    </div>`;
  if (!ccRow) {
    return wrap(`<div style="${FIELD}">No Egyptian engine figure for this model, so the registration layers cannot be worked out. The charge is not shown rather than guessed.</div>`);
  }
  const priceLocal = Math.max(0, Number(car.ledger?.price) || 0);
  const renewal = registrationRenewalFor({ engineCc: ccRow.cc, priceLocal, modelYear: car.boughtYear || S.year, year: S.year });
  const ccLine = ccRow.inferred
    ? `Engine ${ccRow.cc} cc, the first engine the maker's page lists for this model, not confirmed as its standard engine`
    : `Engine ${ccRow.cc} cc, the maker's standard engine for this model`;
  /* v496: the fee sheet is published in today's pounds; the life's year decides the equivalent it pays. A dated line is
     already the law's figure for its own year and is printed as it stands. */
  /* Weak23-C: the receipt is priced in Egypt's year wherever the
     player lives now; the charge converts it once from EGP. */
  const money = (v) => { const x = eraFee(v, 'egy', S.year); return `${x < 10 ? x.toFixed(2) : x.toLocaleString('en-US', { maximumFractionDigits: 2 })} EGP`; };
  const egp = (v) => `${v < 10 ? v.toFixed(2) : v.toLocaleString('en-US', { maximumFractionDigits: 2 })} EGP`;
  const shown = renewalLinesInEra(renewal, priceFactor('egy', S.year));
  const rows = shown.lines.map(l => `<div style="${FIELD}">${esc(l.label)}<strong class="figs" style="float:right">${esc(Number.isFinite(l.amount) ? egp(l.amount) : 'not published')}</strong></div>`).join('');
  const total = shown.total == null
    ? `<div style="${FIELD}">No total: no layer of this receipt has a published figure for ${esc(String(S.year))}.</div>`
    : `<div style="${FIELD};border-top:1px solid #D9D2C4;padding-top:4px;margin-top:4px">${shown.complete ? 'Total renewal' : 'Total of the published layers'}<strong class="figs" style="float:right">${esc(egp(shown.total))}</strong></div>`;
  /* v670: the receipt says in its own words what it does and does not include this year, so no one has to infer it from
     the rows. */
  const charged = shown.lines.filter(l => Number.isFinite(l.amount) && l.amount > 0).map(l => l.label.toLowerCase());
  const absent = shown.lines.filter(l => !Number.isFinite(l.amount)).map(l => l.label.toLowerCase());
  const receiptLine = [
    `This year's receipt is the ${charged.join(', the ')}.`,
    absent.length ? `The ${absent.join(' and the ')} ${absent.length === 1 ? 'has' : 'have'} no published figure for ${esc(String(S.year))}, so ${absent.length === 1 ? 'it is' : 'they are'} not charged rather than filled with the 2026 sheet.` : '',
    Number(S.year) < 2021 ? 'There is no smart transport fee: the fee was created by Law 1 of 2021.' : '',
  ].filter(Boolean).join(' ');
  /* v494: three charges, three different clocks. The annual renewal is yearly; the plate fee is paid once when the car is
     first registered; the inspection runs every three years. Each gets its own line and its own next-due year, so a first
     year that costs more than a renewal is explained rather than mysterious. */
  const paidYear = Number(car.registration && car.registration.paidYear) || null;
  const renewalDue = paidYear ? paidYear + 1 : S.year;
  const inspectionDue = (Number(car.boughtYear) || S.year) + EGY_INSPECTION.everyYears;
  const plate = plateFeeFor(S.year, 1);
  const plateLine = plate
    ? `Plate fee ${esc(money(plate.amount))}, charged once when the car was first registered, not again on renewal.`
    : 'Plate fee not published for this year.';
  const inspectionLine = `Inspection ${esc(`${money(EGY_INSPECTION.min)} to ${money(EGY_INSPECTION.max)} depending on the car`)}, due every ${EGY_INSPECTION.everyYears} years and paid separately from the renewal${inspectionDue >= S.year ? `, next due ${esc(String(inspectionDue))}` : `, overdue since ${esc(String(inspectionDue))}`}.`;
  const coveredThrough = registrationCoveredThrough(car);
  const dueLine = `Annual renewal, due each year${paidYear ? `, last paid ${esc(String(paidYear))}, next due ${esc(String(renewalDue))}` : coveredThrough ? `, covered to ${esc(String(coveredThrough))} by the registration paid at the sale` : ', not paid yet this ownership'}.`;
  return wrap(`
    <div style="${FIELD}">${esc(dueLine)}</div>
    ${rows}${total}
    <div style="${FIELD};font-size:0.75rem">${receiptLine}</div>
    <div style="${FIELD};margin-top:6px">Plate fee ${plate ? esc(money(plate.amount)) : 'not published'}, once, at first registration.</div>
    <div style="${FIELD}">Inspection ${esc(`${money(EGY_INSPECTION.min)} to ${money(EGY_INSPECTION.max)}`)}, every ${EGY_INSPECTION.everyYears} years, next due ${esc(String(inspectionDue))}.</div>
    ${whyPanel([
      esc(ccLine) + '.',
      'Each layer keeps its own law and its own year: the operating licence is the 1984 law\'s band for this engine size, and a layer whose own figure is not published for this year says so instead of borrowing the 2026 figure.',
      renewal.licenceEra === 'flat'
        ? 'The licence is the flat band by engine capacity from item 8(a) of Law 147 of 1984, the text in force until 2018: no model-year reduction and no 15-year halving, because the law has neither.'
        : 'The licence is item 8(a)(2) as amended by Law 153 of 2018: the 2018 table, with its 10 percent a year reduction and its halving at fifteen years.',
      plate ? 'The plate fee is charged once when the car is first registered, not again on renewal.' : 'No published plate fee for this year.',
      `The inspection is due every ${EGY_INSPECTION.everyYears} years and is paid separately from the renewal${inspectionDue < S.year ? ', and it is overdue' : ''}.`,
    ])}`);
}

export function renderVehicleRegistrationHtml(S, car) {
  const country = getCountry(car.country || S.country);
  const plate = car.plate || plateFor(car.country || S.country, car.id);
  /* the second script is drawn from the same seed the plate was issued from, so both lines are one plate */
  const second = plateSecondLine(car.country || S.country, car.id);
  const owner = S.player.fullName || `${S.player.firstName || ''} ${S.player.familyName || ''}`.trim();
  return `
    <div style="${CARD};margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;background:#1F3A5F;color:#F8E6B0">
        <span style="font-size:0.75rem;letter-spacing:0.16em;font-weight:800">VEHICLE REGISTRATION</span>
        <span style="font-size:0.75rem;font-weight:800;opacity:0.9">${esc(country.name.toUpperCase())}</span>
      </div>
      <div style="display:grid;grid-template-columns:150px 1fr;gap:10px;padding:10px 12px;align-items:start">
        <div style="border:2px solid #26221B;border-radius:8px;background:#FFF;padding:6px 8px;text-align:center;align-self:start">
          <div style="font-size:0.75rem;font-weight:800;color:#6B6257;letter-spacing:0.08em">PLATE</div>
          ${second ? `<div dir="rtl" style="font-size:0.98rem;font-weight:800;color:#26221B;line-height:1.5">${esc(second.letters)} ${esc(second.digits)}</div>` : ''}
          <div class="figs" style="font-size:1.15rem;font-weight:800;letter-spacing:0.12em">${esc(plate)}</div>
          <div style="font-size:0.75rem;color:#6B6257">${esc((PLATE_SPECS[car.country || S.country] || PLATE_SPECS.default).note)}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:4px 12px;${FIELD}">
          <div><span style="${LABEL}">MAKE AND MODEL</span><strong>${esc(car.name)}</strong></div>
          <div><span style="${LABEL}">BODY</span><strong>${esc(car.body || '—')}</strong></div>
          <div><span style="${LABEL}">COLOUR</span><strong>${esc(car.colorName || '—')}</strong></div>
          <div><span style="${LABEL}">FIRST REGISTERED</span><strong class="figs">${car.boughtYear ? esc(String(car.boughtYear)) : '—'}</strong></div>
          <div><span style="${LABEL}">REGISTERED OWNER</span><strong>${esc(owner)}</strong></div>
        </div>
      </div>
    </div>
  `;
}

/* v494/v670: the Egyptian renewal block on the licence card. Every figure comes from the schedule in force in the SAVE'S
   year, in that year's own pounds: a 1997 licence shows the 20 EGP fee of the law then in force, never a 2026 fee converted
   into old money. A line with no published figure for that year is not printed at all. */
export function renderLicenceRenewalHtml(S) {
  if (S.country !== 'egy') return '';
  const R = EGY_LICENCE_RENEWAL;
  const sch = egyLicenceScheduleFor(S.year);
  const FIELD = 'font-size:0.75rem;color:#524C43;line-height:1.5';
  const LINE = 'display:flex;justify-content:space-between;gap:10px;padding:2px 0';
  const money = (v) => `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })} EGP`;
  if (!sch) {
    return `
    <div style="border:1px solid #E3DACA;border-radius:10px;background:#F7F1E4;padding:9px 11px;margin:0 14px 12px;color:#141413">
      <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;color:#6B6257;margin-bottom:5px">LICENCE RENEWAL - EGYPT</div>
      <div style="${FIELD}">Ten years. Renew within ${esc(String(R.renewWithinDays))} days of expiry.</div>
      <div style="${FIELD};margin-top:6px">No fee schedule is sourced for ${esc(String(S.year))}. The card shows no figure rather than a modern one in an old life.</div>
    </div>`;
  }
  const total = egyLicenceCounterTotal(S.year);
  return `
    <div style="border:1px solid #E3DACA;border-radius:10px;background:#F7F1E4;padding:9px 11px;margin:0 14px 12px;color:#141413">
      <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;color:#6B6257;margin-bottom:5px">LICENCE RENEWAL - EGYPT</div>
      <div style="${FIELD}">Ten years. Renew within ${esc(String(R.renewWithinDays))} days of expiry.</div>
      <div style="${FIELD};margin-top:6px">
        <div style="${LINE}"><span>Service fee</span><strong class="figs" style="white-space:nowrap">${esc(money(sch.serviceFee))}</strong></div>
        ${sch.taxes != null ? `<div style="${LINE}"><span>Taxes</span><strong class="figs" style="white-space:nowrap">${esc(money(sch.taxes))}</strong></div>` : ''}
        <div style="${LINE};border-top:1px solid #E3DACA;margin-top:3px;padding-top:4px"><span><strong>Total at the counter</strong></span><strong class="figs" style="white-space:nowrap">${esc(money(total))}</strong></div>
      </div>
      ${sch.medicalLastPublished != null ? `<div style="${FIELD};margin-top:6px">Medical exam ${esc(money(sch.medicalLastPublished))}, last published price. Not in the total.</div>` : `<div style="${FIELD};margin-top:6px">The medical exam is charged as its own line and no price is published for this year, so none is shown. It is not inside the total.</div>`}
      ${whyPanel([
        esc(R.validityBasis),
        'The renewal is exempt from the technical test, but not from the medical exam.',
        `Service fee in force since ${esc(sch.fromDate)}, per ${esc(sch.serviceFeeBasis)}.`,
        ...(sch.taxes != null ? [`Taxes ${esc(money(sch.taxes))} come from ${esc(sch.taxesBasis)}.`] : ['No separate taxes line is published for this schedule, so none is shown.']),
        ...(sch.medicalLastPublished != null ? [`The medical exam is charged as its own line and is not inside the counter total above. ${esc(sch.medicalBasis)}.`] : []),
        `There is no late fee. The 40 EGP a day figure that circulates was denied officially. What is real is that ${esc(R.lapseConsequence)}.`,
        'Fees are central and posted at the unit, with no governorate difference.',
      ])}
    </div>`;
}
