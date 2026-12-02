/* v492 Phase A slice: the Real Estate tab's Develop section.
   Buy a plot, start one apartment block, watch the months and the instalments, and rent or sell the finished units.
   Read-only render: no button here moves money until it is pressed. */
import { getCountry, formatMoney } from '../data/countries.js';
import { MONTH_NAMES } from '../core/schema.js';

/* v523 - a month number (year*12+month) in player words, for the month a replacement lands. */
const monthLabel = due => {
  const y = Math.floor((Number(due) - 1) / 12), m = ((Number(due) - 1) % 12) + 1;
  return `${MONTH_NAMES[m - 1] || ''} ${y}`.trim();
};
import { getMarket, constructionFor, landFor, plotChoices, cityForDistrict, cityId } from '../data/propertyMarket.js';
import { nominalProjection, suspendedLine, handoverLine, marginDerivation, developDistricts, developDistrictQuote, ensurePropertyDev, cityLabel, propertyDevSummary, buildCostTotal, plotPrice, landPricePerSqm, buildMonths, bedLabel, siteMargin, buildKindCost, unitRentNow, unitSaleNow, unitDistrict, unitHeldBy, vacantUnitsIn } from '../systems/propertyDev.js';
import { propertyCompanies, isConstructionCompany, projectBlocker, siteBase } from '../systems/companyConstruction.js';
import { supermarketEconomics, supermarketCoverage, supermarketCoverageLine, supermarketRunMonthly } from '../systems/supermarketStaff.js';
import { SUPERMARKET_TRADING } from '../data/supermarket.js';
import { HIECS, GROWTH, POOL, COMPETING, CAPACITY } from '../data/supermarketDemand.js';
import { districtFacts } from '../systems/districtFacts.js';
import { totalStaffWages, roleWageLocal } from '../systems/businessStaff.js';
import { sourcedWage, refusedWage } from '../data/supermarketWages.js';
import { gearWorking, gearLine, replaceQuotes, serviceCost, gearShortKinds, gearFactorAfterService, SERVICE_SHARE } from '../systems/supermarketGear.js';
import { GEAR_PRICES, UNSOURCED_GEAR } from '../data/supermarketGearPrices.js';
import { renderHomeTypeArt } from './homeTypeArt.js';
import { gearLoss, gearLossAt, onlineProjection, onlineMoneyFactor, adsProjection, scoLanePrice, scoProjection, scoMonthDelta, growCandidates, growPreview, floorHoldBack, newFloorPreview, hireCostNow, letGoCostNow, stopCostNow, ONLINE_FROM_LEVEL } from '../systems/supermarketBusiness.js';
import { SCO_LANE, SCO_ATTENDANT, SCO_LOSS, SCO_FROM_LEVEL } from '../data/supermarketSco.js';
import { SPOILAGE_BENCH } from '../data/supermarketSpoilage.js';
import { AD_LEVELS, AD_NORM, AD_CPM, AD_ELASTICITY } from '../data/supermarketAds.js';
import { ONLINE_SHARE, ONLINE_ACCURACY, ONLINE_BASKET, ONLINE_APP, ONLINE_COURIER, ONLINE_BIKE, ONLINE_FEE, onlineShareFor } from '../data/supermarketOnline.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const money = (S, v) => (typeof v === 'number' ? formatMoney(v, S.country) : '—');

/* The one sentence that quotes a price for the plot the form currently describes. The form and the buy action both
   read it, so the number on screen is the number that will leave the account. */
export function devQuoteText(S, market, sizeSqm, floors, district = null) {
  /* a plot bought in a district is quoted on that district's own land row, and its margin on that district's own street
     sale: the same three figures the project will be charged and the finished building will be valued on */
  if (district) {
    const q = developDistrictQuote(S, district, sizeSqm, floors);
    if (q) {
      /* v525 — A REFUSED DISTRICT OFFERS NO PRICE AT ALL. It used to open with the plot's cost and its listing count and
         then refuse, which reads as an offer withdrawn. The refusal is the whole sentence now. */
      if (q.blocker) return q.blocker;
      const m = q.margin;
      const count = Number(q.offer.listings) || 0;
      /* v525 — WHOSE FIGURE IT IS, SAID IN PLAYER WORDS. A district with no published price of its own is priced on its
         city's asking median, and the card names the city, the count and the date. A district with its own figure says so
         and never sees the fallback. */
      /* v525 — a district's own row with no published count says so, instead of printing "0 listings" */
      const landWho = m && m.landCity ? m.landCityListings + ' plots across ' + m.landCity
        : (count > 0 ? count.toLocaleString('en-US') + ' listing' + (count === 1 ? '' : 's') : 'its own asking figure');
      const head = 'A ' + sizeSqm + ' m² plot with ' + floors + (floors === 1 ? ' floor' : ' floors') + ' in ' + district + ' costs ' + money(S, q.price) + ' (' + money(S, q.perPlotSqm) + ' a plot m², ' + landWho + ((m && m.landCity) || count > 0 ? ', asking' : '') + ').';
      const landNote = m && m.landCity ? 'No land price is published for ' + district + ', so this uses ' + m.landCity + '\'s asking median (' + m.landCityListings + ' plots, ' + m.landCityDate + ').' : '';
      if (m && m.marginPct != null) {
        const saleLine = m.saleCity
          ? 'Margin ' + m.marginPct + '% at today\'s prices, on ' + m.saleCity + '\'s asking median of flats of ' + money(S, Math.round(m.salePerSqm)) + ' a m² (' + m.saleCityListings + ' listings, ' + m.saleCityDate + '; soft costs and finance are estimates).'
          : 'Margin ' + m.marginPct + '% at today\'s prices, on the district\'s own asking median of ' + money(S, Math.round(m.salePerSqm)) + ' a m² (' + (m.saleOwnListings > 0 ? m.saleOwnListings.toLocaleString('en-US') + ' listings' : 'number of listings not recorded') + (m.saleOwnDate ? ', ' + m.saleOwnDate : '') + '; soft costs and finance are estimates).';
        const nom = nominalLine(S, q.margin, sizeSqm, floors);
        return [head, landNote, saleLine, nom].filter(Boolean).join(' ');
      }
      return [head, landNote].filter(Boolean).join(' ');
    }
  }
  const price = market ? plotPrice(market, sizeSqm) : null;
  const buildable = (sizeSqm * floors).toLocaleString('en-US');
  /* v498 — past the last sourced year every figure is the 2026 asking price in this year's money, by the general price
     index, so the sentence says that rather than calling it held. */
  const held = market && market.held ? ' Past the last sourced year, so these are the ' + market.heldAt + ' asking figures in ' + (market.era || 'this') + ' money, by the general price index, not a house-price or land index.' : '';
  return 'A ' + sizeSqm + ' m² plot with ' + floors + (floors === 1 ? ' floor' : ' floors') + ' is ' + buildable +
    ' m² buildable, so it costs ' + money(S, price) + '.' + held;
}

/* v498 — a supermarket floor the player runs: the staffing in numbers, the wage bill beside the rent the floor gives
   up, who is on the payroll, and the hire button for each post still short. Every figure is counted from the floor's
   own staff records; the wage is the game's own role wage for the country. */

/* v501 — the online channel: one line on the face, the sources and the modelled parts behind one tap. */
function onlineBlock(S, u, biz) {
  const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
  if ((u.country || S.country) !== 'egy') return '';
  const share = onlineShareFor(S.year);
  if (share == null) return `<p class="muted" style="margin:4px 0">Online orders: no source puts a figure on online grocery before ${ONLINE_SHARE.baseYear}, so there is no ordering app in ${esc(String(S.year))}.</p>`;
  if ((Number(biz.level) || 1) < ONLINE_FROM_LEVEL && !biz.online) return `<p class="muted" style="margin:4px 0">Online orders: a ${esc(String(biz.floorSqm || u.sizeSqm))} m² floor is a small shop. The ordering app opens at the supermarket rung, 800 m² with departments behind counters. A design choice: the apps in the Cairo study are all supermarket chains'.</p>`;
  const f = onlineMoneyFactor(S, u);
  const proj = onlineProjection(S, u, biz);
  const full = ONLINE_APP.tiers.find(t => t.fits);
  const appCost = Math.round(full.cost * f);
  const on = biz.online;
  const face = on
    ? `Online: ${on.last ? (on.last.capped ? `${on.last.orders} orders last month: no cash for a courier's motorbike, so orders waited` : `${on.last.orders} orders, ${on.last.couriers} courier${on.last.couriers === 1 ? '' : 's'}, ${bare(on.last.net)} last month`) : `live, first month not run yet`} <span class="muted">(an estimate)</span>`
    : `Online: ordering app ${bare(appCost)}, about ${bare(Math.round(proj.net))} a month once couriers are paid <span class="muted">(an estimate)</span>`;
  const detail = `<details class="why"><summary>Where the online figures come from</summary>
      <p class="muted" style="margin:2px 0">Share: ${(share * 100).toFixed(1)}% of this floor's turnover is ordered online in ${esc(String(S.year))}. Egypt was about ${(ONLINE_SHARE.base * 100)}% in ${ONLINE_SHARE.baseYear} (${esc(ONLINE_SHARE.source)}). An estimate: the source's 28% yearly growth is a three-country figure, applied to Egypt and stopped at ${(ONLINE_SHARE.cap * 100)}%, the UAE share in the same report.</p>
      <p class="muted" style="margin:2px 0">Orders arrive complete ${(ONLINE_ACCURACY.value * 100)}% of the time, the median of the supermarkets' own apps (${esc(ONLINE_ACCURACY.rows)}; ${esc(ONLINE_ACCURACY.source)}). Basket ${bare(Math.round(ONLINE_BASKET.value * f))}, the midpoint of ${ONLINE_BASKET.low}-${ONLINE_BASKET.high} (${esc(ONLINE_BASKET.source)}; an estimate for this floor).</p>
      <p class="muted" style="margin:2px 0">App: the full package, ${bare(appCost)}, for unlimited products with a year of upkeep, then ${bare(Math.round(ONLINE_APP.maintenanceMonthly * f))} a month (${esc(ONLINE_APP.source)}). The 120,000 and 180,000 packages list 10-20 and 50-100 products, which cannot carry a supermarket's range.</p>
      <p class="muted" style="margin:2px 0">Couriers: ${bare(Math.round(ONLINE_COURIER.monthly * f))} a month each, ${ONLINE_COURIER.hourly} an hour for ${ONLINE_COURIER.hoursPerDay} hours, ${ONLINE_COURIER.daysPerMonth} days (${esc(ONLINE_COURIER.source)}). An estimate: two orders an hour, so ${ONLINE_COURIER.ordersPerMonth} orders a courier a month. A motorbike each, ${bare(Math.round(ONLINE_BIKE.value * f))}, the median of eight listed (${esc(ONLINE_BIKE.source)}). Fuel and upkeep have no dated figure and are not charged.</p>
      <p class="muted" style="margin:2px 0">Customers pay ${bare(Math.round(ONLINE_FEE.value * f * 100) / 100)} a delivery, the midpoint of ${ONLINE_FEE.low}-${ONLINE_FEE.high} (${esc(ONLINE_FEE.source)}; an estimate). The floor's own pre-rent margin applies to what is sold.</p>
      <p class="muted" style="margin:2px 0">This month, projected: ${proj.orders} orders, ${proj.couriersNeeded} courier${proj.couriersNeeded === 1 ? '' : 's'}, margin ${bare(Math.round(proj.gross))} + delivery fees ${bare(Math.round(proj.fees))} - couriers ${bare(Math.round(proj.courierCost))}${proj.maintenance ? ` - app upkeep ${bare(Math.round(proj.maintenance))}` : ''} = ${bare(Math.round(proj.net))}.</p>
    </details>`;
  return `<div style="margin:4px 0">
    <div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px"><span>${face}</span>${on ? `<button class="btn btn-sm" style="white-space:nowrap;flex:none" data-action="dev-offline-super" data-id="${esc(u.id)}">Take it down · no cost, nothing refunded</button>` : `<button class="btn btn-sm" style="white-space:nowrap;flex:none" data-action="dev-online-super" data-id="${esc(u.id)}">Build the app · ${bare(appCost)}</button>`}</div>
    ${detail}
  </div>`;
}

/* v502 — advertising: one line on the face, five levels as buttons, the sources and the modelled parts behind one tap. */
function adsBlock(S, u, biz) {
  const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
  if ((u.country || S.country) !== 'egy') return '';
  const cur = (biz.ads && biz.ads.levelId) || 'off';
  const m = adsProjection(S, u, biz, cur);
  const f = onlineMoneyFactor(S, u);
  const face = cur === 'off'
    ? `Advertising: off. The norm would cost ${bare(Math.round(adsProjection(S, u, biz, 'norm').spend))} a month <span class="muted">(an estimate)</span>`
    : `Advertising: ${esc(m.level.label.toLowerCase())}, ${bare(Math.round(m.spend))} a month for about ${bare(Math.round(m.extraMargin))} more margin, ${bare(Math.round(m.net))} net${biz.ads.last ? `, last month ${bare(biz.ads.last.net)}` : ''} <span class="muted">(an estimate)</span>`;
  const btns = AD_LEVELS.map(l => `<button class="btn btn-sm${l.id === cur ? ' active' : ''}" ${l.id === cur ? 'disabled' : ''} data-action="dev-ads-super" data-id="${esc(u.id)}" data-level="${l.id}">${esc(l.label)}</button>`).join(' ');
  const rows = AD_LEVELS.filter(l => l.mult > 0).map(l => { const a = adsProjection(S, u, biz, l.id); return `${esc(l.label)}: ${bare(Math.round(a.spend))} buys ${Math.round(a.views / 1000).toLocaleString('en-US')}k views, +${(a.uplift * 100).toFixed(1)}% turnover, net ${bare(Math.round(a.net))}`; }).join('<br>');
  const detail = `<details class="why"><summary>Where the advertising figures come from</summary>
      <p class="muted" style="margin:2px 0">The norm is ${(AD_NORM.share * 100).toFixed(1)}% of this floor's turnover (${esc(AD_NORM.source)}). An estimate: that is a US grocery figure, used here as the norm for a floor in Egypt.</p>
      <p class="muted" style="margin:2px 0">Views cost ${bare(Math.round(AD_CPM.value * f * 10) / 10)} a thousand (${esc(AD_CPM.source)}; ${esc(AD_CPM.others)}, so the one with its spend and impressions shown is used).</p>
      <p class="muted" style="margin:2px 0">Lift: sales rise ${AD_ELASTICITY.value}% for each 1% more advertising, the mean of 751 studies (${esc(AD_ELASTICITY.source)}). An estimate: it is a brand average applied to one floor, it lasts only while you spend, and the wages do not rise with the extra sales. Extra turnover earns the floor's pre-rent margin.</p>
      <p class="muted" style="margin:2px 0">${rows}</p>
    </details>`;
  return `<div style="margin:4px 0"><div>${face}</div><div style="margin:3px 0">${btns}</div>${detail}</div>`;
}

/* v503 — self-checkout: one line that says plainly what the lanes cost and save, the sources behind one tap. */
function scoBlock(S, u, biz) {
  const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
  if ((u.country || S.country) !== 'egy') return '';
  if ((Number(biz.level) || 1) < SCO_FROM_LEVEL) return '';
  const cov = supermarketCoverage(biz);
  const lanes = (biz.sco && biz.sco.lanes) || 0;
  const price = scoLanePrice(S, u);
  const can = lanes < cov.tillsTotal - 1;
  const m = scoProjection(S, u, biz, lanes);
  const m1 = scoProjection(S, u, biz, lanes + 1);
  const d1 = can ? Math.round(scoMonthDelta(S, u, biz, lanes + 1)) : 0;
  const sign = n => (n > 0 ? '+' : n < 0 ? '-' : '') + bare(Math.abs(n));
  const face = lanes === 0
    ? (d1 === -Math.round(m1.loss) ? `Self-checkout: a lane is ${bare(price)} and takes ${bare(Math.round(m1.loss))} off the floor's month in losses, with no wage saved <span class="muted">(an estimate)</span>` : `Self-checkout: a lane is ${bare(price)} and moves the floor's month by ${sign(d1)}, which is its losses of ${bare(Math.round(m1.loss))} against the wages it saves <span class="muted">(an estimate)</span>`)
    : `Self-checkout: ${lanes} lane${lanes === 1 ? '' : 's'}, ${cov.attendants} attendant${cov.attendants === 1 ? '' : 's'}, losses ${bare(Math.round(m.loss))} a month${can ? `; the next lane moves the month by ${sign(d1)}` : ''} <span class="muted">(an estimate)</span>`;
  const detail = `<details class="why"><summary>Where the self-checkout figures come from</summary>
      <p class="muted" style="margin:2px 0">A lane costs ${bare(price)}: USD ${SCO_LANE.usd.toLocaleString('en-US')}, the median of three 2026 listings (${esc(SCO_LANE.rows)}; ${esc(SCO_LANE.source)}), converted at the rate this year uses. An estimate: no Egyptian price for a lane was found.</p>
      <p class="muted" style="margin:2px 0">One attendant watches ${SCO_ATTENDANT.lanesPerAttendant} lanes (${esc(SCO_ATTENDANT.source)}; the sources say 4 to 6, the low end is used), so ${lanes + 1} lane${lanes + 1 === 1 ? '' : 's'} need${lanes + 1 === 1 ? 's' : ''} ${m1.attendants} attendant${m1.attendants === 1 ? '' : 's'} instead of ${lanes + 1} cashier${lanes + 1 === 1 ? '' : 's'}. The floor keeps one manned till.</p>
      <p class="muted" style="margin:2px 0">Losses: missed scans in ${(SCO_LOSS.missRate * 100).toFixed(1)}% of lane transactions at EUR ${SCO_LOSS.missEur.toFixed(2)} each, wrong look-ups in ${(SCO_LOSS.lookupRate * 100).toFixed(2)}% at EUR ${SCO_LOSS.lookupEur.toFixed(2)} (${esc(SCO_LOSS.source)}; midpoints of the reported ranges). Walkaways cost EUR ${SCO_LOSS.walkawayEur} each but no rate is given, so they are not charged. An estimate: lanes take their share of the till count in transactions, at an average ticket of ${bare(Math.round(ONLINE_BASKET.value * onlineMoneyFactor(S, u)))}.</p>
      <p class="muted" style="margin:2px 0">Why the number is small or negative: the sourced ${(SUPERMARKET_TRADING.preRentOperatingMargin * 100).toFixed(2)}% margin already pays the operator's wages, so a fully staffed floor saves no cash from fewer cashier posts. The month moves up only where the floor is short of cashiers (fewer posts to fill opens more of it) or its wages exceed the margin.</p>
      <p class="muted" style="margin:2px 0">Bought so far: ${lanes} lane${lanes === 1 ? '' : 's'} for ${bare((biz.sco && biz.sco.paid) || 0)}. Lanes cannot be sold back; no dated resale figure exists.</p>
    </details>`;
  return `<div style="margin:4px 0">
    <div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px"><span>${face}</span>${can ? `<button class="btn btn-sm" style="white-space:nowrap;flex:none" data-action="dev-sco-super" data-id="${esc(u.id)}">Add a lane · ${bare(price)}</button>` : ''}</div>
    ${detail}
  </div>`;
}

/* v504 — spoilage: one line, one tap. Read-only, because no source supports a stock lever. */
function spoilageBlock(S, u, biz) {
  if ((u.country || S.country) !== 'egy') return '';
  const B = SPOILAGE_BENCH;
  const rows = B.rows.map(r => `${esc(r.label)}: ${r.low}-${r.high}% of its sales`).join('<br>');
  return `<div style="margin:4px 0"><div>Spoilage: no stock lever <span class="muted">(an estimate)</span></div>
    <details class="why"><summary>Why there is no stock lever</summary>
      <p class="muted" style="margin:2px 0">${rows}</p>
      <p class="muted" style="margin:2px 0">${esc(B.source)}. US figures; none for Egypt was found. ${esc(B.contrast)}. The audited ${(SUPERMARKET_TRADING.preRentOperatingMargin * 100).toFixed(2)}% margin is after the operator's costs and its report does not break spoilage out, so no money moves here.</p>
      <p class="muted" style="margin:2px 0">Refused, no source: ${B.refused.map(esc).join(' ')}</p>
    </details></div>`;
}

/* v505 — growing a floor: one line per vacant unit in the same building, the numbers before the button. */
function growBlock(S, u, biz) {
  const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
  const c = growCandidates(S, u);
  if (!c.length) return '';
  const pvs = c.slice(0, 3).map(n => ({ n, pv: growPreview(S, u, n) }));
  const rows = pvs.map(({ n, pv }) => `<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;margin:3px 0"><span>Unit ${esc(String(n.number))}, ${n.sizeSqm} m² vacant, makes <span style="white-space:nowrap">${pv.area} m²</span></span><button class="btn btn-sm" style="white-space:nowrap;flex:none" data-action="dev-grow-super" data-id="${esc(u.id)}" data-with="${esc(n.id)}">Take it in · gear ${bare(pv.gearCost)}</button></div>`).join('');
  const figs = pvs.map(({ n, pv }) => `<p class="muted" style="margin:2px 0">Unit ${esc(String(n.number))}: rent given up +${bare(pv.rentAdded)}, gear ${bare(pv.gearCost)}, rota ${pv.extraStaff >= 0 ? '+' : ''}${pv.extraStaff} people (an estimate)</p>`).join('');
  return `<div style="margin:4px 0">${rows}
    <details class="why"><summary>How taking a unit in works</summary>
      ${figs}
      <p class="muted" style="margin:2px 0">The floor's area, rent and sale value become the sum of the two units, so the building's totals do not change. The rung is read again from the new area (${esc(String(biz.floorSqm))} m² now). Only the gear the extra area needs is bought, at the equipment prices used for the rest of this floor. Knocking the wall through has no dated Egyptian cost and is not charged. A unit taken in cannot be split back out.</p>
    </details></div>`;
}

/* v506 — the top of the ladder: one line that names what is not built and why. */
/* v526 — what is holding the floor back, in player words, with the fix priced from the same figures the button charges. */
function holdBackHtml(S, u, biz) {
  const hb = floorHoldBack(S, u, biz);
  const t = hb && hb.top;
  if (!t) return '';
  const lost = money(S, t.lostMonthly);
  if (t.kind === 'hire') return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${esc(t.text)}, about ${lost} a month. Hiring ${t.people} costs ${money(S, t.costMonthly)} up front (one month's wage each, on the buttons above), then the same each month.</p>`;
  if (t.kind === 'gear') return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${esc(t.text)}, about ${lost} a month. Service or replace it, below.</p>`;
  const share = `${esc(t.text)}: ${(t.shareNow * 100).toFixed(1)}% now, ${(t.shareAfter * 100).toFixed(1)}% on ${t.area} m².`;
  /* the gain is the month once the bigger floor has its full rota; the people it needs are their own line by the button */
  const fig = `Takings +${money(S, t.takingsAddMonthly)} a month, and ${money(S, t.lostMonthly)} a month more after the extra rent (${money(S, t.rentAdded)}) and wages, with every post you can fill filled (an estimate: the share rests on an assumed 30 m² of competing supermarket per 1,000 people, which no source gives; the tap below says more).`;
  const staffLine = t.hireN > 0
    ? `<p style="margin:2px 0"><strong>It needs ${t.hireN} more ${t.hireN === 1 ? 'person' : 'people'} than you have:</strong> ${money(S, t.hireUpfront)} up front (one month's wage each), then ${money(S, t.hireWages)} a month. Until they are hired the month is ${money(S, Math.abs(t.untilHired))} ${t.untilHired < 0 ? 'lower than today, because the new tills sit shut' : 'higher than today, not yet the full gain'}.</p>`
    : `<p style="margin:2px 0">You already have every person the bigger floor can be staffed with.</p>`;
  const noFill = t.unfillable && t.unfillable.length ? `<p class="muted" style="margin:2px 0">Cannot be filled: ${t.unfillable.map(x => x.count + ' ' + esc(x.role) + (x.count === 1 ? ' post' : ' posts')).join(', ')} (no sourced wage, so none can be hired). The figure above already leaves it out; a floor with it filled would make about ${money(S, t.unfillableCost)} a month more.</p>` : '';
  if (t.neighbourId) return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${share} ${fig} Take the vacant neighbouring floor in: gear ${money(S, t.gearCost)}, back in about ${t.paybackMonths} months (Take it in, below).</p>${staffLine}${noFill}`;
  const nf = t.newFloor;
  if (nf && nf.ok) return `<div style="margin:2px 0"><p style="margin:2px 0"><strong>Holding the floor back:</strong> ${share} ${fig} No neighbouring floor is vacant, so build one: ${nf.plate} m² at ${money(S, nf.perSqm)} a m² (the sourced supermarket build band) is ${money(S, nf.buildCost)}, plus gear ${money(S, nf.gearCost)}, back in about ${t.paybackMonths} months.</p>${staffLine}${noFill}<button class="btn btn-sm" style="white-space:nowrap" data-action="dev-newfloor-super" data-id="${esc(u.id)}">Build a floor · ${money(S, nf.total)}</button></div>`;
  return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${share} ${esc((nf && nf.refusal) || 'No floor can be added.')}</p>`;
}

function ceilingBlock(S, u, biz) {
  if ((u.country || S.country) !== 'egy' || (Number(biz.level) || 1) < 5) return '';
  return `<p class="muted" style="margin:4px 0">Above 8,000 m² (Carrefour, Hyper One scale): refused. No dated Egyptian store size, turnover or rent per m² was found; the only 2026 figure is the whole hypermarket channel, EGP 60.7 billion in 2025 (Euromonitor, 25 Jun 2026).</p>`;
}

function wageRowsHtml(S, u, byRole) {
  const country = u.country || S.country;
  return Object.keys(byRole).map(role => {
    const row = byRole[role];
    const sw = country === 'egy' ? sourcedWage(role) : null;
    const src = sw ? `<a href="${esc(sw.url)}" target="_blank" rel="noopener">${esc(sw.source)}, ${esc(sw.date)}</a>` : 'calibrated from the country mid salary, not a posting: unsourced';
    return `<p class="muted" style="margin:1px 0 1px 10px">${esc(role)} · ${row.count} × ${money(S, row.wage)} · ${src}</p>`;
  }).join('') + (country === 'egy' ? `<p class="muted" style="margin:1px 0 1px 10px">butcher · refused: ${esc(refusedWage('butcher'))}</p>` : '');
}


/* v514 DEMAND, one calculation (supermarketDemand.js) read by the face, the tap and the settlement. */
const n0 = x => Math.round(Number(x) || 0).toLocaleString('en-US');
function demandFaceHtml(S, econ) {
  const d = econ.demand;
  if (!d || !d.ok) return `<p class="muted" style="margin:2px 0"><strong>On the old basis, rent over 6.70%, not demand.</strong> ${esc((d && d.refusal) || 'No demand figure.')}</p>`;
  const rentNow = econ.rentMonthly;
  const full = econ.preRentOperatingMonthly;
  return `<p class="muted" style="margin:2px 0">Takings the district gives this floor: ${money(S, Math.round(d.soldYear / 12))} a month</p>`
    + (d.walkOutMonthly > 0 ? `<p style="margin:2px 0"><strong>At capacity:</strong> about ${money(S, Math.round(d.walkOutMonthly))} a month is walking out the door.</p>` : '')
    + (full < rentNow ? `<p style="margin:2px 0"><strong>Underwater:</strong> the district's demand leaves ${money(S, Math.round(full))} a month before rent against ${money(S, Math.round(rentNow))} of rent given up, even fully staffed.</p>` : '');
}
/* v527 — THE DISTRICT BEHIND A FLOOR, read by the land card and the shop card from one function (districtFacts), so the
   four lines are the same numbers on both. One short line on the face, the sources behind a closed tap. */
/* v528 — the buy card's margin, worked out line by line behind a closed tap. Empty when the district refuses. */
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* v529 — the nominal figure under the margin, from nominalProjection, the same walk the project makes. Said only when
   the build finishes in a later year, and it says plainly that the higher figure is in that year's money. */
export function nominalLine(S, margin, size, floors) {
  const x = marginDerivation(margin, size, floors);
  const np = x && nominalProjection(S, x);
  if (!np || !np.crossesYear) return '';
  return 'This build finishes in ' + MONTHS_LONG[np.doneMonth - 1] + ' ' + np.doneYear + ', and at today\'s price path that is about ' + np.marginPct + '% in nominal money (an estimate). The higher figure is nominal: prices rise while it is built, so it is not extra buying power.';
}
export function devDerivationHtml(S, district, size, floors) {
  if (!district) return '';
  const q = developDistrictQuote(S, district, size, floors);
  if (!q || q.blocker || !q.margin) return '';
  const x = marginDerivation(q.margin, size, floors);
  if (!x) return '';
  const n = v => Math.round(v).toLocaleString('en-US');
  return `<details class="why" data-panel="dev-derivation"><summary class="muted">How the margin is worked out</summary>
    <p class="muted" style="margin:2px 0"><strong>Sellable</strong> ${x.units ? n(x.sellable) + ' m² in ' + x.units + ' whole flats of ' + n(x.avgFlat) + ' m² on average. Up to ' + n(x.maxSellable) + ' m² can be sold (' + n(x.size) + ' m² × ' + x.floors + ' floor' + (x.floors === 1 ? '' : 's') + ' × ' + x.netPct + '%), and that fits ' + x.units + ' whole flats.' : n(x.sellable) + ' m²: ' + n(x.size) + ' m² × ' + x.floors + ' floor' + (x.floors === 1 ? '' : 's') + ' × ' + x.netPct + '% that can be sold.'} The same for every district.</p>
    <p class="muted" style="margin:2px 0"><strong>Revenue</strong> ${esc(money(S, x.revenue))}: ${n(x.sellable)} m² at the district's price of ${esc(money(S, x.salePerSqm))} a m², each flat priced a little either side of it by its size.</p>
    <p class="muted" style="margin:2px 0"><strong>Build</strong> ${esc(money(S, x.build))}: ${n(x.gross)} m² at ${esc(money(S, x.buildPerSqm))} a m².</p>
    <p class="muted" style="margin:2px 0"><strong>Land</strong> ${esc(money(S, x.land))}: ${n(x.size)} m² at ${esc(money(S, x.landPerPlotSqm))} a plot m².</p>
    <p class="muted" style="margin:2px 0"><strong>Soft costs</strong> ${esc(money(S, x.soft))}: ${x.softPct}% of revenue, an estimate.</p>
    <p class="muted" style="margin:2px 0"><strong>Finance</strong> ${esc(money(S, x.finance))}: ${x.financeRatePct}% a year for ${x.financeMonths} months on the land and ${x.financeBuildPct}% of the build, an estimate.</p>
    <p class="muted" style="margin:2px 0"><strong>Total cost</strong> ${esc(money(S, x.cost))}. <strong>Profit</strong> ${esc(money(S, x.profit))}. <strong>Margin</strong> ${x.marginPct}%: profit divided by revenue.</p>
  </details>`;
}
export function districtFactsHtml(S, district, floorSqm, tag, ownRentPerSqm = null, lead = null) {
  const f = districtFacts(S, district, floorSqm);
  if (!f.ok) return `<p class="muted" style="margin:2px 0" data-district-facts="${esc(tag)}">${esc(f.refusal)}</p>`;
  const d = f.demand;
  const rentLine = f.shopRentPerSqm != null
    ? `Shop rent here ${money(S, f.shopRentPerSqm)} a m² a month (${f.shopRent.city ? 'the city-wide shop rent for ' + esc(String(f.shopRent.place).replace(/ city pair$/, '').replace(/^./, c => c.toUpperCase())) + ', no figure for this district alone' : 'this district\'s own figure'}, ${esc(f.shopRent.date)}).`
    : 'No sourced shop rent for this district.';
  /* An old save's floor can let on an earlier rent basis. The floor's own rent is printed, with the reason, and nothing is
     changed: a new floor in this district would let at the district's figure. The 5% allows for the floor factor. */
  const own = Number(ownRentPerSqm) || 0;
  const oldBasis = own > 0 && f.shopRentPerSqm > 0 && Math.abs(own - f.shopRentPerSqm) / f.shopRentPerSqm > 0.05
    ? `<p class="muted" style="margin:2px 0" data-rent-basis="1">This floor lets at ${money(S, Math.round(own))} a m² a month, not the district's ${money(S, f.shopRentPerSqm)}: it was built on an earlier rent basis, and a new floor in this district would let at the district's figure.</p>` : '';
  return oldBasis + `<p class="muted" style="margin:2px 0" data-district-facts="${esc(tag)}"><strong>${esc(lead || f.district)}:</strong> <span data-df="people">${n0(f.people)}</span> people, <span data-df="spend">${n0(f.spendPerHead)}</span> a head a year on food, <span data-df="rival">${n0(f.rivalSqm)}</span> m² of rival supermarket, so a <span data-df="floor">${n0(f.floorSqm)}</span> m² floor wins <span data-df="share">${(f.share * 100).toFixed(1)}%</span>.</p>
    <details class="why" data-panel="dist-${esc(tag)}"><summary class="muted">Where the district figures come from</summary>
      <p class="muted" style="margin:2px 0"><strong>People</strong> ${n0(f.census)} at the census (${esc(d.row.unit)}; ${esc(d.popBasis)}), <a href="${esc(d.row.url)}" target="_blank" rel="noopener">source</a>, projected to ${esc(String(d.year))}: an estimate.</p>
      <p class="muted" style="margin:2px 0"><strong>Spend a head</strong> ${esc(HIECS.edition)}, one national figure. No Cairo or Alexandria split of food spend, and no district one, is published in the open survey tables, so none is used and a district figure is refused.</p>
      <p class="muted" style="margin:2px 0"><strong>Rivals</strong> ${esc(COMPETING.assumption)}</p>
      <p class="muted" style="margin:2px 0"><strong>Share</strong> the floor's m² against the rivals' m². ${rentLine}</p>
      <p class="muted" style="margin:2px 0"><strong>Wages</strong> one level for every district: no sourced pay gap between Cairo and Alexandria was found, so none is applied.</p>
    </details>`;
}
function demandTapHtml(S, d) {
  if (!d || !d.ok) return `<p class="muted" style="margin:2px 0"><strong>Demand.</strong> Refused: ${esc((d && d.refusal) || 'no demand figure')}</p>`;
  return `<p class="muted" style="margin:2px 0"><strong>Demand.</strong> Takings are people near the floor, times food spend per head, times the supermarket pool, times the share this floor wins. The rent the floor pays is not in it.</p>
      <p class="muted" style="margin:2px 0"><strong>People</strong> ${n0(d.census)} (${esc(d.row.unit)}; ${esc(d.popBasis)}), <a href="${esc(d.row.url)}" target="_blank" rel="noopener">source</a>. Projected to ${esc(String(d.year))} at ${(GROWTH.perYear * 100).toFixed(2)}% a year, the national rate from ${esc(GROWTH.basis)}: ${n0(d.pop)}. The projection is <strong>an estimate</strong>. Treating this district as that census area is my judgement, not a boundary anyone published.</p>
      <p class="muted" style="margin:2px 0"><strong>Spend per head</strong> ${n0(HIECS.perHeadYear)} EGP a year in 2021/22 money (${esc(HIECS.edition)}: ${n0(HIECS.foodPerHouseholdYear)} EGP of food and non-alcoholic drink per household of ${HIECS.householdSize}, a national figure; <a href="${esc(HIECS.urlFood)}" target="_blank" rel="noopener">food</a>, <a href="${esc(HIECS.urlSize)}" target="_blank" rel="noopener">household size</a>). Brought up to ${esc(String(d.year))} prices with the same wage index the staff wages use: ${n0(d.spendPerHead)} EGP. It is <strong>an estimate</strong> carried forward. The 2023/24 survey was not yet published. No Cairo or Alexandria split is sourced, so none is used.</p>
      <p class="muted" style="margin:2px 0"><strong>Pool</strong> ${Math.round(POOL.share * 100)}% of that spend at most reaches supermarkets (${esc(POOL.basis)}; <a href="${esc(POOL.url)}" target="_blank" rel="noopener">source</a>). An upper bound, not a measured share.</p>
      <p class="muted" style="margin:2px 0"><strong>Share this floor wins</strong> ${(d.capture * 100).toFixed(1)}%: its ${n0(d.capture > 0 ? d.competingSqm * d.capture / (1 - d.capture) : 0)} m² against ${n0(d.competingSqm)} m² of competing supermarket. ${esc(COMPETING.assumption)}. So a big floor in a thin district wins more of a small pool and sells little per m².</p>
      <p class="muted" style="margin:2px 0"><strong>Result</strong> ${money(S, Math.round(d.demandYear / 12))} a month: ${n0(d.pop)} people × ${n0(d.spendPerHead)} × ${Math.round(POOL.share * 100)}% × ${(d.capture * 100).toFixed(1)}% ÷ 12.</p>`;
}
function capacityTapHtml(S, d) {
  if (!d || !d.ok) return `<p class="muted" style="margin:2px 0"><strong>Capacity and walk-outs.</strong> Refused: with no demand figure for this district there is nothing to compare the floor's capacity against.</p>`;
  return `<p class="muted" style="margin:2px 0"><strong>Capacity and walk-outs.</strong> At full staffing the floor can serve at most ${money(S, Math.round(d.capacityYear / 12))} a month, ${n0(d.capPerSqm / 12)} EGP a m² a month (${esc(CAPACITY.basis)}; <a href="${esc(CAPACITY.url)}" target="_blank" rel="noopener">source</a>), converted at this year's dirham to pound rate and brought up to the year played with the wage index. It is a ceiling set by a Gulf grocer, so it is <strong>an estimate</strong> here. ${d.walkOutMonthly > 0 ? `Demand is ${money(S, Math.round(d.demandYear / 12))} a month, so ${money(S, Math.round(d.walkOutMonthly))} a month walks out.` : `Demand is ${money(S, Math.round(d.demandYear / 12))} a month, under the ceiling, so nothing walks out at full staffing.`} Short staff cut what is sold, as the next line says. <strong>Can a floor you built go underwater?</strong> Yes: the rent you give up does not depend on demand, so where the margin on this district's demand is below that rent, running the floor loses money and letting it earns more. The face says "Underwater" when that is so.</p>`;
}

function supermarketRunBlock(S, u, biz) {
  const cov = supermarketCoverage(biz);
  const wages = totalStaffWages(biz);
  const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, u), floorSqm: u.sizeSqm, district: unitDistrict(S, u), year: S.year, country: u.country || S.country, wageBillMonthly: wages, tradingShare: cov.tradingShare * gearWorking(biz, S.year * 12 + S.month + 1).factor });
  const runHealthyMonthly = Math.round(supermarketRunMonthly({ rentMonthly: unitRentNow(S, u), floorSqm: u.sizeSqm, district: unitDistrict(S, u), year: S.year, country: u.country || S.country, wageBillMonthly: wages, tradingShare: cov.tradingShare }).afterWages);
  const runMonthly = Math.round(run.afterWages);
  /* One row a role, not one row a person: the rota is the thing the player manages here, and twenty-four rows of names
     would bury the numbers. The names are still the real staff records the payroll reads. */
  const byRole = {};
  for (const e of (Array.isArray(biz.staff) ? biz.staff : [])) {
    const r = String(e.role || 'staff');
    byRole[r] = byRole[r] || { count: 0, wage: Number(e.wageLocal) || 0, names: [] };
    byRole[r].count += 1;
    byRole[r].wage = Number(e.wageLocal) || byRole[r].wage;
    byRole[r].names.push(e.name);
  }
  const staffRows = Object.keys(byRole).map(role => {
    const row = byRole[role];
    return `<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;padding:2px 0">
      <span>${esc(role)} · ${row.count} on the rota · ${money(S, row.wage).replace(/\s+[A-Z]{3}$/, '')}/mo<br><span class="muted">${((cov.posts.find(x => x.role === role) || {}).short || 0) > 0 ? '+ costs ' + money(S, hireCostNow(S, u, biz, role)).replace(/\s+[A-Z]{3}$/, '') + ' now (one month\'s wage)' : ((u.country || S.country) === 'egy' && refusedWage(role) ? '+ is off: no sourced wage for a ' + esc(role) : '+ is off: every ' + esc(role) + ' post is filled')}; - pays ${(() => { const g = letGoCostNow(S, u, biz, role); return g ? money(S, g.amount).replace(/\s+[A-Z]{3}$/, '') + ' severance (' + g.months + ' month' + (g.months === 1 ? '' : 's') + ')' : 'nothing'; })()}</span></span>
      <span style="white-space:nowrap;flex:none"><button class="btn btn-sm" aria-label="One fewer ${esc(role)}" data-action="dev-fire-super" data-id="${esc(u.id)}" data-role="${esc(role)}">-</button> <strong>${row.count}</strong> <button class="btn btn-sm" aria-label="One more ${esc(role)}" ${((cov.posts.find(x => x.role === role) || {}).short || 0) > 0 && !((u.country || S.country) === 'egy' && refusedWage(role)) ? '' : 'disabled'} data-action="dev-hire-super" data-id="${esc(u.id)}" data-role="${esc(role)}">+</button></span>
    </div>`;
  }).join('');
  /* The gear, one line a kind on the face and the detail here: condition, what is working, and the service button at the
     equipment model's own 15% of a new lot. */
  const gear = gearWorking(biz);
  /* the loss this floor already carries, quoted on the face and used here so a service line adds only what it adds */
  const gl = gearLoss(S, u, biz);
  const gearRows = gear.rows.map(r => {
    /* The lot the buttons act on: one that has failed, else the weakest, so a tap always has a target. A lot already in
       for service has no Service button: it is paid for and waiting its month. */
    const serviceable = r.lots.filter(l => !l.repairDue && (l.failed || (Number(l.condition) || 0) < 85));
    const target = serviceable[0] || [...r.lots].sort((a, b) => (Number(a.condition) || 0) - (Number(b.condition) || 0))[0];
    const quotes = target ? replaceQuotes(biz, target, S) : [];
    const booked = r.lots.filter(l => l.repairDue);
    const svc = serviceable[0];
    /* v523 - what the click costs, before it is pressed. A working lot is out for the month that is counted next, so that
       month trades without it; the figure is the same run the settlement makes, at the share the floor is left with. A lot
       that has already failed costs no further month, because it is down already. */
    const svcWorn = !!svc && !svc.failed;
    const svcLost = svcWorn ? Math.max(0, gearLossAt(S, u, biz, gearFactorAfterService(biz, svc, S.year * 12 + S.month + 1)).lost - gl.lost) : 0;
    /* what this kind's own service does to the month that is counted next, and separately what a lot already in says */
    const serviceLine = [
      svc
        ? svcWorn
          ? `<p class="text-bad" style="margin:2px 0">Service takes the ${esc(r.short)} out for next month${svcLost > 0 ? `: that month would pay about ${money(S, svcLost)} less than with them working (an estimate from this floor's own monthly figures).` : `. The floor already trades at ${Math.round(gear.factor * 100)}% for another reason, so next month's figure does not change.`} Back at 85% or better the month after.</p>`
          : `<p class="muted" style="margin:2px 0">Service brings the ${esc(r.short)} back at 85% or better when the next month turns, so no further month is lost.</p>`
        : '',
      booked.length
        ? `<p class="muted" style="margin:2px 0">${booked.length === 1 ? 'A lot is' : `${booked.length} lots are`} in for service: ${booked.some(l => l.repairDue > S.year * 12 + S.month + 1) ? 'out for next month, back the month after' : 'back when the next month turns'}.</p>`
        : ''
    ].join('');
    const replaceRow = serviceable.length && target && !target.replacement
      ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:2px 0 4px">
          ${quotes.map(q => `<button class="btn btn-sm" data-action="dev-replace-gear" data-id="${esc(u.id)}" data-lot="${esc(target.id)}" data-tier="${esc(q.tierId)}" style="line-height:1.25;flex:none"><span style="display:block;white-space:nowrap">Replace · ${esc(q.name)}</span><span style="display:block;white-space:nowrap">${money(S, q.cost)}</span></button>`).join('')}
          ${quotes.some(q => !q.sourced) ? '<span class="muted" style="flex:1 1 100%">These prices are an estimate, with no source.</span>' : ''}
        </div>`
      : target && target.replacement
        ? `<p class="muted" style="margin:2px 0 4px">New lot ordered, arrives ${esc(monthLabel(target.replacement.due))} (${Math.max(0, target.replacement.due - (S.year * 12 + S.month))} month${Math.max(0, target.replacement.due - (S.year * 12 + S.month)) === 1 ? '' : 's'}). The old lot keeps working, or stays down, until it lands.</p>`
        : '';
    return `<div style="padding:2px 0">
      <div style="display:flex;gap:6px;align-items:center;justify-content:space-between">
        <span>${esc(r.label)} · ${r.working} of ${r.needed} working · ${r.condition}% condition${r.working < r.needed ? ' · <strong class="text-bad">short</strong>' : ''}</span>
        ${svc ? `<button class="btn btn-sm" data-action="dev-repair-gear" data-id="${esc(u.id)}" data-lot="${esc(svc.id)}" style="line-height:1.25;flex:none"><span style="display:block;white-space:nowrap">Service</span><span style="display:block;white-space:nowrap">${money(S, serviceCost(S, biz, svc))}</span></button>` : ''}
      </div>
      ${serviceLine}
      ${replaceRow}
    </div>`;
  }).join('');
  const bare0 = v => v.replace(/\s+[A-Z]{3}$/, '');
  const hires = cov.posts.filter(p => p.short > 0 && !((u.country || S.country) === 'egy' && refusedWage(p.role))).map(p => `<button class="btn btn-sm" style="margin:2px 4px 2px 0;white-space:nowrap" data-action="dev-hire-super" data-id="${esc(u.id)}" data-role="${esc(p.role)}">Hire a ${esc(p.role)} · ${bare0(money(S, hireCostNow(S, u, biz, p.role)))} now, then ${bare0(money(S, roleWageLocal(S, p.role, u.country || S.country, biz)))}/mo</button>`).join('');
  /* What to do next comes first, and the fix is the button itself: a short rota opens on the hire, a full one opens on
     the rota. Every gate says what it wants beside what the floor has. */
  const isRefused = r => (u.country || S.country) === 'egy' && !!refusedWage(r);
  const refusedShort = cov.posts.filter(p => p.short > 0 && isRefused(p.role)).reduce((n, p) => n + p.short, 0);
  const shortTotal = cov.posts.filter(p => !isRefused(p.role)).reduce((n, p) => n + p.short, 0);
  const extra = Math.max(0, cov.staffHave - cov.staffNeeded);
  const next = shortTotal > 0
    ? `<p style="margin:2px 0"><strong>Next: hire ${shortTotal} more ${shortTotal === 1 ? 'person' : 'people'}.</strong> The rota needs ${cov.staffNeeded} and you have ${cov.staffHave}.</p>`
    : extra > 0
      ? `<p style="margin:2px 0"><strong>Next: let ${extra} go.</strong> The rota needs ${cov.staffNeeded} and you have ${cov.staffHave}, so the wages of ${extra} ${extra === 1 ? 'person' : 'people'} are paid for nothing. Use Let one go below.</p>`
      : `<p style="margin:2px 0"><strong>Next: nothing more to hire.</strong> The rota needs ${cov.staffNeeded} and you have ${cov.staffHave}, ${refusedShort > 0 ? 'so every post that can be filled is filled.' : 'so the floor trades its whole day.'}</p>`;
  return `<div style="padding:0 0 6px">
    <p style="margin:2px 0">You run this floor: <strong>${money(S, runMonthly)}</strong> a month after wages and the rent it gives up${runHealthyMonthly > runMonthly ? `, with the gear as it stands (up to ${money(S, runHealthyMonthly)} with all of it working)` : ''}.</p>
    <p class="muted" style="margin:2px 0">${esc(supermarketCoverageLine(cov))} · ${cov.staffHave} of ${cov.staffNeeded} people on the rota</p>
    ${districtFactsHtml(S, unitDistrict(S, u), u.sizeSqm, 'shop-' + esc(u.id), u.sizeSqm > 0 ? unitRentNow(S, u) / u.sizeSqm : 0)}
    ${demandFaceHtml(S, run.econ)}
    ${next}
    ${holdBackHtml(S, u, biz)}
    ${refusedShort > 0 && !/Cannot be filled/.test(holdBackHtml(S, u, biz)) ? `<p class="muted" style="margin:2px 0">${refusedShort} butcher post${refusedShort === 1 ? ' stays' : 's stay'} empty: no sourced butcher wage, so none can be hired (reason in the tap below).</p>` : ''}
    ${hires ? `<div style="margin:4px 0">${hires}</div>` : ''}
    <p class="muted" style="margin:2px 0">Wages ${money(S, wages)} a month · rent given up ${money(S, unitRentNow(S, u))} · margin ${money(S, Math.round(run.margin))}${run.wageExcess > 0 ? ` · ${money(S, Math.round(run.wageExcess))} of wages above the margin` : ''}</p>
    <details class="why" data-panel="dev-runcost-${esc(u.id)}"><summary class="muted">What the run costs and how short staff cuts sales</summary>
      <p class="muted" style="margin:2px 0"><strong>Staff</strong> ${money(S, wages)} a month, one wage per role from a dated posting, moved from the posting's 2026 money to the year played on the wage index:</p>
      ${wageRowsHtml(S, u, byRole)}
      <p class="muted" style="margin:2px 0"><strong>Rent given up</strong> ${money(S, unitRentNow(S, u))} a month, what the floor would earn let.</p>
      <p class="muted" style="margin:2px 0"><strong>Utilities</strong> no sourced figure for an Egyptian supermarket's power and water bill, so none is charged or shown. The sourced ${(SUPERMARKET_TRADING.preRentOperatingMargin * 100).toFixed(2)}% operating margin is an operator's margin after its running costs, which I take to include utilities; the source does not itemise them.</p>
      <p class="muted" style="margin:2px 0"><strong>Spoilage</strong> is its own line below where a figure is sourced; where it is not, it is refused there by name.</p>
      <p class="muted" style="margin:2px 0">Wages sit inside that operating margin (the operator's adjusted EBITDA is after wages), so they are shown, not charged twice; only wages above the margin come off your profit.</p>
      ${demandTapHtml(S, run.econ.demand)}
      ${capacityTapHtml(S, run.econ.demand)}
      <p class="muted" style="margin:2px 0"><strong>Bigger floor.</strong> You can take a vacant neighbouring supermarket floor in the same building (above, if one is free). Building a new floor onto a finished building has no sourced cost, so it is refused.</p>
      <p class="muted" style="margin:2px 0"><strong>Short staff.</strong> A shift is one person per post. A till with no cashier is shut. A department with half its people trades half the day. Takings follow the average of the share of departments staffed and the share of tills open, now ${Math.round(cov.tradingShare * 100)}%, and the margin is cut by that share.</p>
    </details>
    ${onlineBlock(S, u, biz)}
    ${adsBlock(S, u, biz)}
    ${scoBlock(S, u, biz)}
    ${spoilageBlock(S, u, biz)}
    ${growBlock(S, u, biz)}
    ${ceilingBlock(S, u, biz)}
    ${(() => {
      const worn = gear.rows.filter(r => r.working >= r.needed && r.condition < 85);
      if (gl.factor < 1) {
        const gk = gearShortKinds(biz, S.year * 12 + S.month + 1);
        const parts = gk.kinds.map(k => `${esc(k.label)}: ${k.working} of ${k.needed} working (${k.sharePct}%), ${esc(k.reason)}${k.inService ? '. It is in for service: out for next month, back the month after' : k.onOrder ? '. A new one is on order' : ''}.`).join(' ');
        const needFix = gk.kinds.some(k => !k.inService && !k.onOrder);
        return `<p class="text-bad" style="margin:4px 0"><strong>Gear is down.</strong> ${parts} The floor trades ${gk.overallPct}% of what it would: the kind with the least working sets that share, they do not add up. ${gl.lost > 0 ? `That is costing about ${esc(money(S, gl.lost))} a month (an estimate from this floor's own monthly figures).` : ''} ${needFix ? 'Service it (back next month) or replace it, below.' : ''}</p>`;
      }
      const booked = gear.rows.reduce((n, r) => n + r.lots.filter(l => l.repairDue || l.replacement).length, 0);
      if (booked && !worn.length) return `<p class="muted" style="margin:4px 0">${booked} lot${booked === 1 ? ' is' : 's are'} booked in for service or on order. A failed lot that is serviced is back when the next month turns, and an old lot keeps working until its replacement lands, so next month trades in full.</p>`;
      return worn.length ? `<p class="muted" style="margin:4px 0">${esc(worn.map(r => r.label).join(' and '))} ${worn.length === 1 ? 'is' : 'are'} worn (${worn[0].condition}%). Nothing is shut yet, but a worn lot can fail in any month, and a failure shuts what it serves until it is serviced or replaced.</p>` : '';
    })()}
    ${gearRows ? `<div style="margin:4px 0">${gearRows}</div>` : ''}
    <details class="why" data-panel="dev-gearwear-${esc(u.id)}"><summary>How gear wears and what it costs</summary><p class="muted" style="margin:2px 0">A lot wears with its life, fails on its own draw, and a failed lot shuts the part of the floor it serves. Service costs ${Math.round(SERVICE_SHARE * 100)}% of a new one. A lot that is still working and goes in for service is out for the month that is counted next, so that month trades without it, and it is back at 85% or better the month after. A lot that has already failed is down anyway: servicing it brings it back when the next month turns, so a failure costs one month, not two. A replacement arrives two months after you order it, and the old lot keeps working, or stays down, until it lands. That ${Math.round(SERVICE_SHARE * 100)}% is an estimate, not a repair quote: no dated repair price for shop equipment was found, so service is an estimate priced on the new price below.</p>
      ${Object.entries(GEAR_PRICES).map(([t, g]) => `<p class="muted" style="margin:2px 0"><strong>${esc(g.kind)}</strong> ${esc(g.unit)}: <a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.source)}, ${esc(g.date)}</a>. Moved from 2026 money to the year played on the wage index. The refurbished and durable steps are estimates, not postings.</p>`).join('')}
      ${Object.values(UNSOURCED_GEAR).map(t => `<p class="muted" style="margin:2px 0">${esc(t)} The price shown is an estimate, with no source.</p>`).join('')}</details>
    ${staffRows ? `<div style="margin:4px 0">${staffRows}</div>` : ''}
    <button class="btn btn-sm" style="white-space:nowrap" data-action="dev-stop-super" data-id="${esc(u.id)}">Stop running it · ${money(S, stopCostNow(S, u, biz)).replace(/\s+[A-Z]{3}$/, '')} severance</button>
  </div>`;
}

export function renderDevelopSubtabHtml(S) {
  const dev = ensurePropertyDev(S);
  const city = S.city || getCountry(S.country).cities[0];
  const market = getMarket(S.country, S.year, city);
  const summary = propertyDevSummary(S);
  /* the form quotes what the player has typed, kept on the save so a purchase re-render does not snap it back */
  const form = dev.form || {};
  const size = Number(form.size) > 0 ? Number(form.size) : 600;
  const floors = Number(form.floors) > 0 ? Number(form.floors) : 5;
  const land = market ? plotPrice(market, size) : null;
  /* one year for the whole card: the build is priced in the year being played, the same year the grade row below quotes */
  const build = market ? buildCostTotal(market, size, floors, null, S.country || 'egy', S.year) : null;
  /* v498 — the build is priced on the grade band, the same row the plot purchase and the project record charge, so this
     card can no longer quote 15,000 a m² while the project is charged 9,850. */
  const grade = market ? buildKindCost(null, 'apartments', S.country || 'egy', S.year) : null;
  const construction = market ? (grade || constructionFor(market)) : null;

  /* Three ways this card can read: a price, a market that refuses in words, or no land figure at all. */
  const districts = developDistricts(S, city);
  const pickD = districts.find(d => d.district === form.district) || districts.find(d => !developDistrictQuote(S, d.district, size, floors).blocker) || districts[0] || null;
  const dq = pickD ? developDistrictQuote(S, pickD.district, size, floors) : null;
  let buy;
  if (market && market.buildRefused) {
    buy = `<div class="card"><h3>Build in ${esc(getCountry(S.country).name)}</h3><p class="muted">${esc(market.buildRefused)}</p></div>`;
  } else if (market && land == null && !pickD) {
    /* No city-wide land figure for this year, but the district sheet prices plots in the money of the year being played:
       the 2026 asking anchor scaled by the same general price index as every other cost. So the card points at the
       district list instead of refusing. */
    const cheap = plotChoices().filter(c => { const cf = cityForDistrict(c.district || String(c.place).split(',')[0].trim(), S.country || 'egy', S.year); return cf && cityId(cf) === cityId(city); }).slice(0, 4).map(c => {
      const l = landFor(c.district || String(c.place).split(',')[0].trim(), S.country || 'egy', S.year);
      return l ? `<li>${esc(c.district || c.place)}: <strong>${esc(money(S, l.perPlotSqm * 600))}</strong> for a 600 m² plot (${esc(money(S, l.perPlotSqm))} a plot m², ${esc(l.basis)}, ${esc(l.source)})</li>` : '';
    }).join('');
    /* v525e — THE INTRO NEVER PROMISES A FIGURE THE CARD THEN REFUSES. A city with no priced plot of its own gets the
       refusal as the intro, not a sentence about district prices followed by a refusal of them. */
    buy = `<div class="card"><h3>Buy a plot in ${esc(cityLabel(city))}</h3>
        ${cheap
          ? `<p class="muted">Land is priced by district, in ${esc(S.year)} money: the 2026 asking prices scaled by the same general price index that sets every other price in this year.</p>
        <ul class="muted" style="margin:6px 0 6px 16px;padding:0">${cheap}</ul>`
          : `<p class="muted"><strong>No sourced land price for ${esc(cityLabel(city))} in ${esc(S.year)}.</strong> Land prices are on record only for Cairo and Alexandria, so no plot is offered here and none is borrowed from another city.</p>`}
        <p class="muted">The plot list and the build choice are on the Land and builds card in your construction company, where a plot is bought and built on in one place.</p>
      </div>`;
  } else if (market && !construction) {
    buy = `<div class="card"><h3>Build in ${esc(cityLabel(city))}</h3><p class="muted">No construction cost for ${esc(cityLabel(city))} yet, so a build cannot be priced here. The country figure does not stand in for a city that has none.</p></div>`;
  } else if (market && pickD) {
    buy = `<div class="card">
        <h3>Buy a plot in ${esc(cityLabel(city))}</h3>
        <label class="muted">District <select id="dev-district" style="max-width:100%;background:var(--bg-canvas);color:var(--ink-main);border:1px solid var(--line-strong);border-radius:var(--radius-sm);padding:4px 6px">${districts.map(d => { const dqq = developDistrictQuote(S, d.district, size, floors); return `<option value="${esc(d.district)}"${d.district === pickD.district ? ' selected' : ''}>${esc(d.district)}${dqq && dqq.blocker ? '' : ' · ' + esc(String(d.perPlotSqm)) + '/m²' + (d.cityFallback ? ' (' + esc(String(d.cityName)) + ' median)' : '')}</option>`; }).join('')}</select></label>
        <p class="muted"><span id="dev-quote">${esc(devQuoteText(S, market, size, floors, pickD.district))}</span></p>
        <div id="dev-derivation">${devDerivationHtml(S, pickD.district, size, floors)}</div>
        <div id="dev-district-facts">${dq && dq.blocker ? '' : districtFactsHtml(S, pickD.district, size, 'land', null, 'Supermarket floor in ' + pickD.district)}</div>
        <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted">Plot m² <input type="number" id="dev-size" value="${size}" min="100" step="50" style="width:90px"></label>
          <label class="muted">Floors <input type="number" id="dev-floors" value="${floors}" min="1" max="40" style="width:70px"></label>
          <button class="btn btn-primary btn-sm" id="dev-buy-btn" data-action="dev-buy-plot" ${dq && dq.blocker ? 'disabled' : ''}>Buy plot</button>
        </div>
        <p class="muted" id="dev-build-line" style="margin-top:6px${dq && dq.blocker ? ';display:none' : ''}">Construction is ${money(S, build)} at ${money(S, construction.perSqm)} per sqm (band ${money(S, (construction.range || construction).low)} to ${money(S, (construction.range || construction).high)}). The build takes ${buildMonths(floors)} months.</p>
        <details class="why"><summary class="muted">Where the land, build and sale figures come from</summary><p class="muted">Payment: 10% on start, the rest in equal monthly instalments over the build time (six months plus one per floor, an estimate). Instalments, finance and soft costs are charged at the same year index as the sale, so a build that crosses into a new year pays that year's money. The land is the district's own asking row, charged once per plot m². The sale is that district's published street asks, the same figure the finished building is valued on. The build is the Egypt-wide mid band, ${esc(construction.source || '')}</p></details>
      </div>`;
  } else if (market) {
    buy = `<div class="card">
        <h3>Buy a plot in ${esc(cityLabel(city))}</h3>
        <p class="muted">Land is charged per plot sqm, once, whatever is built on it: at ${money(S, landPricePerSqm(market))} a plot sqm. <span id="dev-quote">${devQuoteText(S, market, size, floors)}</span></p>
        <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted">Plot m² <input type="number" id="dev-size" value="${size}" min="100" step="50" style="width:90px"></label>
          <label class="muted">Floors <input type="number" id="dev-floors" value="${floors}" min="1" max="40" style="width:70px"></label>
          <button class="btn btn-primary btn-sm" data-action="dev-buy-plot">Buy plot</button>
        </div>
        <p class="muted" style="margin-top:6px">A build takes ${buildMonths(floors)} months (six plus one per floor, an estimate). Construction is ${money(S, build)} at ${money(S, construction.perSqm)} per sqm${construction.range ? ` (band ${money(S, construction.range.low)} to ${money(S, construction.range.high)})` : ''}, paid 10% on start and the rest in monthly instalments.</p><p class="muted">Margin: pick a district, it is not shown on a city-wide plot.</p>
        <details class="why"><summary class="muted">Where the land and build figures come from</summary>${market.landCityNote ? `<p class="muted">${esc(market.landCityNote)}</p>` : ''}${market.buildNote ? `<p class="muted">${esc(market.buildNote)}</p>` : ''}<p class="muted">The city figure is a compound new-build average (${esc(money(S, market.newBuildPricePerSqm))} a m² here) and the land is a plot price (${esc(money(S, landPricePerSqm(market)))} a plot m²): two different products, and a margin made by pairing them is not a real one. Pick the district below and its own land row is paired with its own street sale.</p></details>
      </div>`;
  } else {
    buy = `<div class="card"><h3>Buy a plot</h3><p class="muted">No sourced prices for ${esc(getCountry(S.country).name)} in ${esc(S.year)}, so a project cannot be priced here.</p></div>`;
  }

  const plots = dev.plots.filter(p => !dev.projects.some(pr => pr.plotId === p.id));
  /* v493 — a plot can go to the player's own construction company. The company is offered only when it can take the
     site; when it cannot, the card says which piece is missing instead of showing a button that would refuse. */
  const builders = (propertyCompanies(S) || []).filter(isConstructionCompany);
  const plotList = plots.length ? `<div class="card"><h3>Empty plots (${plots.length})</h3>
    ${plots.map(p => {
      const options = builders.map(b => {
        const blocked = projectBlocker(S, b, p);
        if (blocked) return `<p class="muted">${esc(b.name)} cannot take this site: ${esc(blocked.msg)}</p>`;
        const base = siteBase(b);
        return `<button class="btn btn-sm" data-action="dev-start-company" data-id="${esc(p.id)}" data-biz="${esc(b.id)}">Build with ${esc(b.name)} (${base.label})</button>`;
      }).join('');
      return `<div style="margin-bottom:8px">
        <div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span>${esc(p.sizeSqm)} m², ${esc(p.floors)} ${Number(p.floors) === 1 ? 'floor' : 'floors'} in ${esc(cityLabel(p.city || city))} · paid ${money(S, p.landCost)}</span>
          <button class="btn btn-sm ${builders.length ? '' : 'btn-primary'}" data-action="dev-start" data-id="${esc(p.id)}">Build with a contractor</button>
        </div>
        ${options}
      </div>`;
    }).join('')}</div>` : '';

  const building = dev.projects.filter(p => !p.done);
  const buildingList = building.length ? `<div class="card"><h3>Under construction (${building.length})</h3>
    ${building.map(p => {
      const pct = Math.round(((p.totalMonths - p.monthsLeft) / p.totalMonths) * 100);
      const stall = p.suspended ? `<p style="color:var(--warn-ink,#B67D1E)">${esc(suspendedLine(S, p))} Moving money into the company resumes it. Your own cash is not touched.</p>` : (p.stalled && p.stalled.code === 'handover' && handoverLine(S, p)) ? `<p style="color:var(--warn-ink,#B67D1E)">${esc(handoverLine(S, p))}</p>` : p.stalled ? `<p style="color:var(--warn-ink,#B67D1E)">Stalled: ${esc(p.stalled.reason)}. Amount due ${money(S, p.stalled.amountDue)}, short ${money(S, p.stalled.shortfall)}. The build waits until the cash is there.</p>` : '';
      return `<div style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between"><strong>${esc(p.name || 'Apartment block, ' + cityLabel(p.city || city))}</strong><span>${pct}%</span></div>
        <div style="display:flex;gap:6px;align-items:center;margin:4px 0">
          <input type="text" id="dev-name-${esc(p.id)}" value="${esc(p.name || '')}" maxlength="60" style="flex:1;min-width:0" aria-label="Project name">
          <button class="btn btn-sm" data-action="dev-rename-project" data-id="${esc(p.id)}">Rename</button>
        </div>
        <div class="bar"><span style="width:${pct}%"></span></div>
        <p class="muted">${p.monthsLeft} of ${p.totalMonths} months left. Paid ${money(S, p.paidSoFar)} of ${money(S, p.buildCostTotal)}. ${p.unitsPlanned} units planned from ${esc(p.sellableArea)} m² sellable.</p>
        ${p.companyId ? `<p class="muted">Built by ${esc(p.companyName || 'your company')}${p.crewName ? ` · ${esc(p.crewName)} on site` : ' · no crew on site'}${p.supplierId ? ` · materials from ${esc(p.supplierId === 'bulk' ? 'the bulk yard' : p.supplierId === 'specialist' ? 'the specialist supplier' : "the builders' merchant")}` : ''}</p>` : ''}
        ${stall}
      </div>`;
    }).join('')}</div>` : '';

  const units = dev.units.filter(u => !u.sold);
  /* One row per unit. The buttons sit behind the row, so the list reads as a list and a single unit is still reachable. */
  /* v498: a unit the player owns shows the drawn home it actually is, from the game's own art set: a studio for a
     bedsit, a two-level home for the top-floor flat, an apartment block for the rest, and the shop building for a
     ground-floor commercial unit. No new art. */
  const unitShape = (u, topFloor) => {
    if (u.commercial) return 'commercial';
    if ((Number(u.beds) || 0) === 0 || (Number(u.sizeSqm) || 0) < 60) return 'studio';
    if (topFloor && u.floor === topFloor && (Number(u.beds) || 0) >= 3) return 'duplex';
    return 'apartment';
  };
  const unitLine = (u, topFloor) => {
    /* A supermarket unit is a whole floor plate and its number already carries the floor (101, 201), so the line drops
       the floor words to stay one line at 390 with a six-figure rent on it. */
    const floorText = u.kind === 'supermarket' ? '' : (u.floor === 1 ? 'ground fl' : 'floor ' + (u.floor ?? '—'));
    const kind = u.commercial ? (u.kind === 'office' ? 'Office' : u.kind === 'supermarket' ? 'Supermarket' : 'Shop') : 'Apt';
    /* One line a unit and nothing else: what it is, how big, which floor, what it lets for. The rent and sell
       buttons carry their own figures when the line is tapped, so the list reads as a list of sixteen lines. */
    /* The currency code comes off the line so every row fits one line at 390; the buttons that open under it carry it. */
    const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
    const moneyLine = unitRentNow(S, u) > 0 ? `${bare(unitRentNow(S, u))}/mo` : 'no sourced rent';
    const biz = u.kind === 'supermarket' && u.businessId && u.business ? u.business : null;
    const heldBy = unitHeldBy(S, u);
    return `<details class="why" data-panel="dev-unit-${esc(u.id)}" style="border-bottom:1px solid rgba(28,25,23,0.08)">
      <summary style="cursor:pointer;padding:5px 0">${kind} ${esc(u.number)} · ${esc(u.sizeSqm)} m² · ${floorText ? floorText + ' · ' : ''}${moneyLine}</summary>
      ${heldBy ? `<p class="muted" style="margin:2px 0">${esc(heldBy.name)} trades from this unit, so it is not let or sold. Move it out from its Premises card first.</p>` : ''}
      <div style="display:flex;gap:8px;align-items:center;padding:0 0 6px;flex-wrap:wrap">
        <span style="flex:0 0 54px">${renderHomeTypeArt(unitShape(u, topFloor), u.country || S.country, 54, u.id)}</span>
        <button class="btn btn-sm" data-action="dev-rent" data-id="${esc(u.id)}" ${u.rented || biz || heldBy || !(unitRentNow(S, u) > 0) ? 'disabled' : ''}>Rent this one · ${money(S, unitRentNow(S, u))}/mo</button>
        <button class="btn btn-sm" data-action="dev-sell" data-id="${esc(u.id)}" ${biz || heldBy || !(unitSaleNow(S, u) > 0) ? 'disabled' : ''}>Sell this one · ${money(S, unitSaleNow(S, u))}</button>
        ${u.kind === 'supermarket' && !biz ? `<button class="btn btn-sm" data-action="dev-run-super" data-id="${esc(u.id)}" ${u.rented || u.sold ? 'disabled' : ''}>Run this floor myself</button>` : ''}
      </div>
      ${biz ? `<p class="muted" style="margin:0 0 4px">Rent and sell are shut while you run this floor: needs a vacant floor, this one is run by you.</p>${supermarketRunBlock(S, u, biz)}` : ''}
    </details>`;
  };

  /* A building is one card: the figures on the header, the two bulk actions, and the units behind a tap. */
  const buildingCards = [...new Set(units.map(u => u.projectName || ''))].map(pn => {
    const group = units.filter(u => (u.projectName || '') === pn);
    const letUnits = group.filter(u => u.rented);
    const heldUnits = group.filter(u => !u.rented && !u.sold && unitHeldBy(S, u));
    /* v517 — the card counts vacancy with the same function the two buttons use, so the header, the rent total and
       the sell total cannot drift from what the action actually does. */
    const vacant = vacantUnitsIn(S, pn);
    const income = letUnits.reduce((n, u) => n + unitRentNow(S, u), 0);
    const saleTotal = vacant.reduce((n, u) => n + unitSaleNow(S, u), 0);
    const rentTotal = vacant.reduce((n, u) => n + unitRentNow(S, u), 0);
    const shops = group.filter(u => u.commercial).length;
    const supermarkets = group.filter(u => u.kind === 'supermarket').length;
    const flats = group.length - shops;
    /* v498 — a supermarket is one trading floor; the floors above it are flats, and the card says so rather than
       calling four floors four supermarkets. */
    const mix = supermarkets && flats ? `${supermarkets} supermarket floor${supermarkets === 1 ? '' : 's'} and ${flats} flat${flats === 1 ? '' : 's'} above`
      : supermarkets ? `${supermarkets} supermarket floor${supermarkets === 1 ? '' : 's'}`
      : shops && flats ? `${shops} shop${shops === 1 ? '' : 's'} on the ground floor, ${flats} flat${flats === 1 ? '' : 's'} above`
      : shops ? `${shops} commercial unit${shops === 1 ? '' : 's'}` : `${flats} flat${flats === 1 ? '' : 's'}`;
    const district = group[0].district || group[0].city || city;
    const topFloor = Math.max(...group.map(u => Number(u.floor) || 0));
    /* What a supermarket is for: it is an income asset, so the tap carries what it cost all in, what it brings in a
       year when it is fully let, and the yield on that cost. Nothing here is invented: the land is the plot's paid
       price, the build is the project's own cost, and the rent is the units' own sourced rents. */
    const proj = (S.propertyDev.projects || []).find(pr => pr.name === pn);
    const plot = proj ? (S.propertyDev.plots || []).find(pl => pl.id === proj.plotId) : null;
    const landCost = Number(plot && plot.landCost) || 0;
    const buildCost = Number(proj && proj.buildCostTotal) || 0;
    const allIn = landCost + buildCost;
    const realized = (() => {
      if (!proj || !proj.done || !(proj.cashOut > 0) || !(landCost > 0)) return '';
      const spent = landCost + proj.cashOut;
      const worth = group.reduce((n, u) => n + unitSaleNow(S, u), 0);
      const pct = worth > 0 ? Math.round(((worth - spent) / worth) * 1000) / 10 : 0;
      const shopU = group.filter(u => u.commercial);
      const shopWorth = shopU.reduce((n, u) => n + unitSaleNow(S, u), 0);
      const flatPct = (worth - shopWorth) > 0 ? Math.round(((worth - shopWorth - spent) / (worth - shopWorth)) * 1000) / 10 : 0;
      return `<p class="muted">Realised: paid ${money(S, spent)} in all, worth ${money(S, worth)} at today's asking prices: a ${pct}% margin, counted the way the card counts it (profit over sale price).${shopU.length ? ` ${shopU.length} shops are ${money(S, shopWorth)} of that, on the city shop price; the flats alone give ${flatPct}%.` : ''}</p>`;
    })();
    const allRent = group.reduce((n, u) => n + unitRentNow(S, u), 0);
    const annualRent = allRent * 12;
    const yieldPct = allIn > 0 && annualRent > 0 ? (annualRent / allIn) * 100 : null;
    /* A supermarket is the one asset he can run instead of letting, so its card carries the choice in one line and the
       working behind it in a tap. Turnover follows from the rent the floor would earn, so every figure on it has a
       parent: the rent is the district's own retail pair, the two ratios are the operator's audited ones. */
    /* v498 — a floor he runs is not a floor he lets. The face reads what running it actually pays, the coverage in
       numbers under it, and the wage bill beside the rent that floor gives up; letting is the alternative in the tap,
       never a second income on the same floor. */
    const runUnits = group.filter(u => u.kind === 'supermarket' && u.businessId && u.business);
    const letUnitsLeft = group.filter(u => u.kind === 'supermarket' && !u.businessId);
    const runMonthly = runUnits.reduce((n, u) => {
      const c = supermarketCoverage(u.business);
      const r = supermarketRunMonthly({ rentMonthly: unitRentNow(S, u), floorSqm: u.sizeSqm, district: unitDistrict(S, u), year: S.year, country: u.country || S.country, wageBillMonthly: totalStaffWages(u.business), tradingShare: c.tradingShare * gearWorking(u.business, S.year * 12 + S.month + 1).factor });
      return n + Math.round(r.afterWages);
    }, 0);
    const runHealthy = runUnits.reduce((n, u) => {
      const c = supermarketCoverage(u.business);
      const r = supermarketRunMonthly({ rentMonthly: unitRentNow(S, u), floorSqm: u.sizeSqm, district: unitDistrict(S, u), year: S.year, country: u.country || S.country, wageBillMonthly: totalStaffWages(u.business), tradingShare: c.tradingShare });
      return n + Math.round(r.afterWages);
    }, 0);
    const runWageExcess = runUnits.reduce((n, u) => {
      const c = supermarketCoverage(u.business);
      const r = supermarketRunMonthly({ rentMonthly: unitRentNow(S, u), floorSqm: u.sizeSqm, district: unitDistrict(S, u), year: S.year, country: u.country || S.country, wageBillMonthly: totalStaffWages(u.business), tradingShare: c.tradingShare * gearWorking(u.business, S.year * 12 + S.month + 1).factor });
      return n + Math.round(r.wageExcess);
    }, 0);
    const runWages = runUnits.reduce((n, u) => n + totalStaffWages(u.business), 0);
    const runRentGivenUp = runUnits.reduce((n, u) => n + unitRentNow(S, u), 0);
    const runCoverage = runUnits.map(u => supermarketCoverageLine(supermarketCoverage(u.business))).join(' · ');
    const superEcon = supermarkets ? supermarketEconomics({
      rentMonthly: allRent,
      floorSqm: group.reduce((n, u) => n + (Number(u.sizeSqm) || 0), 0),
      district: unitDistrict(S, group[0]), year: S.year, country: group[0].country || S.country,
      wageBillMonthly: 0,
      buildCost: allIn
    }) : null;
    return `<div class="card" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">${esc(pn || 'Your building')}</h3>
        ${district && !String(pn || '').toLowerCase().includes(String(district).toLowerCase()) ? `<span class="muted">${esc(district)}</span>` : ''}
      </div>
      <p class="muted" style="margin:4px 0 8px">${group.length} unit${group.length === 1 ? '' : 's'} · ${letUnits.length} let · ${money(S, income)} a month coming in · ${group.length - letUnits.length - runUnits.length - heldUnits.length} vacant${runUnits.length ? ` · ${runUnits.length} you run` : ''}${heldUnits.length ? ` · ${heldUnits.length} used by your shop${heldUnits.length === 1 ? '' : 's'}` : ''} · ${esc(mix)}</p>
      ${runUnits.length ? `<p style="margin:0 0 4px"><span style="white-space:nowrap"><strong>Run ${runUnits.length === 1 ? 'floor ' + esc(runUnits[0].number) : 'the ' + runUnits.length + ' you staff'}</strong> ${money(S, runMonthly)} a month</span> · <span style="white-space:nowrap"><strong>Let ${runUnits.length === 1 ? 'it' : 'them'}</strong> ${money(S, runRentGivenUp).replace(/\s+[A-Z]{3}$/, '')}</span></p>
      ${runHealthy > runMonthly ? `<p class="text-bad" style="margin:0 0 4px">Gear down: ${money(S, runHealthy - runMonthly)} a month less than the ${money(S, runHealthy)} this floor makes with all its gear working.</p>` : ''}
      <p class="muted" style="margin:0 0 4px">${esc(runCoverage)} · rota ${runUnits.reduce((n, u) => n + supermarketCoverage(u.business).staffHave, 0)} of ${runUnits.reduce((n, u) => n + supermarketCoverage(u.business).staffNeeded, 0)}</p>
      <p class="muted" style="margin:0 0 8px">${esc(runUnits.map(u => gearLine(u.business)).filter(Boolean).join(' · '))}</p>`
      : superEcon ? `<p style="margin:0 0 8px"><span style="white-space:nowrap"><strong>Let it</strong> ${money(S, superEcon.lettingMonthly)} a month</span> · <span style="white-space:nowrap"><strong>Run it</strong> ${superEcon.demandRefusal ? 'no figure: no census population' : money(S, superEcon.tradingMonthly) + ' a month'}</span></p>` : ''}
      ${realized}
      ${vacant.length ? `<details class="why" style="margin-bottom:8px">
        <summary style="cursor:pointer">Rent the ${vacant.length} vacant · ${money(S, rentTotal)} a month</summary>
        <button class="btn btn-sm btn-primary" style="margin-top:6px" data-action="dev-rent-vacant" data-project="${esc(pn)}">Yes, let ${vacant.length} for ${money(S, rentTotal)} a month</button>
      </details>
      ${supermarkets && allIn > 0 && saleTotal / allIn - 1 > 0.4 ? `<details class="why" style="margin-bottom:8px"><summary style="cursor:pointer">No sale price for the supermarket floor</summary><p class="muted" style="margin:4px 0 0">It would ask ${money(S, saleTotal)} against ${money(S, allIn)} all-in, ${Math.round((saleTotal / allIn - 1) * 1000) / 10}% over what it cost, which is above anything the sources support. It is a rent asset here.</p></details>` : `<details class="why" style="margin-bottom:8px">
        <summary style="cursor:pointer">Sell the ${vacant.length} vacant · ${money(S, saleTotal)} total</summary>
        <button class="btn btn-sm btn-primary" style="margin-top:6px" data-action="dev-sell-vacant" data-project="${esc(pn)}">Yes, sell ${vacant.length} for ${money(S, saleTotal)}</button>
      </details>`}` : `<p class="muted" style="margin:0 0 8px">Nothing here is vacant, so there is nothing to rent or sell.</p>`}
      <details class="why" data-panel="dev-units-${esc(pn)}">
        <summary style="cursor:pointer">All ${group.length} unit${group.length === 1 ? '' : 's'}</summary>
        <div style="margin-top:6px">${group.map(u => unitLine(u, topFloor)).join('')}</div>
      </details>
      ${superEcon ? `<details class="why" style="margin-top:6px"><summary>Run it yourself, or let it: the working</summary>
        ${superEcon.demandRefusal ? `<p>${esc(superEcon.demandRefusal)} Running it has no figure, so only letting is shown.</p>` : `<p>If you ran ${group.length === 1 ? 'this floor yourself' : 'all ' + group.length + ' floors yourself'}: the district can give ${group.length === 1 ? 'it' : 'them'} ${money(S, superEcon.turnoverMonthly)} a month of takings, ${money(S, superEcon.turnoverYear)} a year. That is people near ${group.length === 1 ? 'the floor' : 'the floors'} times food spend per head times the supermarket pool times the share ${group.length === 1 ? 'the floor wins' : 'the floors win'}, and it does not depend on the rent; the tap on the floor you run shows each step. The rent you give up by running ${group.length === 1 ? 'it' : 'them'} is ${money(S, superEcon.lettingMonthly)} a month.</p>`}
        <p>Before rent it makes ${money(S, superEcon.preRentOperatingYear)} a year at a ${(superEcon.preRentOperatingMargin * 100).toFixed(2)}% operating margin. Wages are already inside that margin, not on top of it.</p>
        <p>Running all ${group.length}: ${money(S, superEcon.tradingYear)} a year${superEcon.tradingReturn != null ? `, a ${(superEcon.tradingReturn * 100).toFixed(1)}% return on the ${money(S, allIn)} it cost` : ''}. Letting all ${group.length}: ${money(S, superEcon.lettingYear)} a year${superEcon.lettingReturn != null ? `, a ${(superEcon.lettingReturn * 100).toFixed(1)}% return on the ${money(S, allIn)} it cost` : ''}. Both figures are the whole building, so they compare like with like.</p>
        <p class="muted">Operating margin: ${esc(SUPERMARKET_TRADING.source)}, a Gulf premium grocer; no Egyptian supermarket margin is sourced.</p>
        ${runUnits.length ? `<p>What you actually run, ${runUnits.length} floor${runUnits.length === 1 ? '' : 's'}: ${money(S, runMonthly)} a month after wages. Wages ${money(S, runWages)} a month, ${(runWages / Math.max(1, supermarketRunMonthly({ rentMonthly: runRentGivenUp, floorSqm: group.reduce((n, u) => n + (Number(u.sizeSqm) || 0), 0), wageBillMonthly: runWages, tradingShare: 1 }).econ.turnoverMonthly) * 100).toFixed(1)}% of what the floor sells, so the rota fits inside the 20.05% pre-rent margin, against the ${money(S, runRentGivenUp)} a month the same floor${runUnits.length === 1 ? '' : 's'} would let for${runWageExcess > 0 ? `, and ${money(S, runWageExcess)} a month of wages is more than the whole margin on what they trade, so it comes off the profit above` : ', and the wage bill sits inside the margin, so it is not taken off twice'}.</p>` : ''}
        <p class="muted">Population is projected from the 2017 census, which is an estimate. The share the floor wins rests on an assumed competing floor area. Nobody has measured this shop, so treat it as the working, not as a forecast.</p>
      </details>` : ''}
      <details class="why" style="margin-top:6px"><summary>How letting and selling the whole building works</summary>
        ${supermarkets && allIn > 0 ? `<p>All in it cost ${money(S, allIn)} (${money(S, landCost)} land + ${money(S, buildCost)} build). Let in full it brings ${money(S, annualRent)} a year, ${yieldPct != null ? `a ${yieldPct.toFixed(1)}% yield on that cost, on ${esc(String(S.year))} rent` : 'and the yield cannot be worked out from these figures'}. ${saleTotal / Math.max(1, allIn) - 1 > 0.4 ? 'It is a rent asset here: what it earns is the rent, and the sale side is refused above.' : "It is an income asset: the sale price is the district's new-build price and does not carry the fit-out, so selling it soon after building it returns less than it cost."}</p>` : ''}
        <p>Letting the whole set at once lets every vacant unit at its own sourced rent: ${money(S, rentTotal)} a month in total${vacant.length ? `, ${money(S, Math.round(rentTotal / vacant.length))} on average` : ''}.</p>
        ${supermarkets && allIn > 0 && saleTotal / allIn - 1 > 0.4 ? `<p>No sale price is shown: selling the set would ask ${money(S, saleTotal)} against ${money(S, allIn)} all-in, ${Math.round((saleTotal / allIn - 1) * 1000) / 10}% over what it cost, which is above anything the sources support. It is a rent asset here.</p>` : `<p>Selling the whole set at once sells every vacant unit at its own sale price: ${money(S, saleTotal)} in total. A sale is final; the sale price is the new-build price for the district.</p>`}
      </details>
    </div>`;
  }).join('');

  const unitList = units.length ? `<div><h3>Your buildings (${[...new Set(units.map(u => u.projectName || ''))].length})</h3>
    <p class="muted">${summary.rented} let, ${money(S, summary.monthlyRent)} a month coming in. Rent is on the resale market; the sale price is the new-build price for the district.</p>
    ${buildingCards}
    <details class="why"><summary>Where a shop's rent and sale price come from</summary><p>A ground-floor shop is let and sold on the district's own retail asking pair. Where the district has no retail row, the city pair stands in, so a city number is never shown as a district one.</p><p>Smouha's 839 a m² a month is the median of 18 main-street shop ads, and a shop inside a residential block lets for less than a main-street shop in practice. The card uses the sourced figure rather than a discount nobody measured.</p><p>Rents and sale prices are asking prices, not achieved ones.</p></details>
  </div>` : '';

  return `
    <div class="card">
      <h3>Develop</h3>
      <p class="muted">Buy land, choose what goes on it, then rent or sell what you built. ${districts.length
        ? (land ? 'Land and prices are the sourced figures for ' + esc(cityLabel(city)) + ' in ' + esc(S.year) + '.'
          : 'Land here is priced on Greater Cairo\'s asking medians, because ' + esc(cityLabel(city)) + ' has no land rows of its own; the card says so on every figure.')
        : 'No plot is offered in ' + esc(cityLabel(city)) + ' for ' + esc(S.year) + ': the card below says what is missing.'}</p>
    </div>
    ${buy}${plotList}${buildingList}${unitList}
    ${!plots.length && !building.length && !units.length ? '<div class="card"><p class="muted">Nothing built yet. Buy a plot above to start.</p></div>' : ''}
  `;
}
