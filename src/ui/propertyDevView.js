/* v492 Phase A slice: the Real Estate tab's Develop section.
   Buy a plot, start one apartment block, watch the months and the instalments, and rent or sell the finished units.
   Read-only render: no button here moves money until it is pressed. */
import { getCountry, countryNameInSentence, formatMoney, aboutMoney, missingCountry } from '../data/countries.js';
import { MONTH_NAMES } from '../core/schema.js';

/* v523 - a month number (year*12+month) in player words, for the month a replacement lands. */
const monthLabel = due => {
  const y = Math.floor((Number(due) - 1) / 12), m = ((Number(due) - 1) % 12) + 1;
  return `${MONTH_NAMES[m - 1] || ''} ${y}`.trim();
};
import { getMarket, constructionFor, landFor, plotChoices, cityForDistrict, cityId } from '../data/propertyMarket.js';
import { reassignBuild, abandonBuild, projectIndex, nominalProjection, suspendedLine, handoverLine, marginDerivation, developDistricts, developDistrictQuote, ensurePropertyDev, cityLabel, propertyDevSummary, buildCostTotal, plotPrice, landPricePerSqm, buildMonths, bedLabel, siteMargin, buildKindCost, unitRentNow, unitSaleNow, unitDistrict, unitHeldBy, vacantUnitsIn, CONTRACTORS, offPlanQuote, propertyCycle } from '../systems/propertyDev.js';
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
const about = (S, v) => (typeof v === 'number' ? aboutMoney(v, S.country) : '—');

/* The one sentence that quotes a price for the plot the form currently describes. The form and the buy action both
   read it, so the number on screen is the number that will leave the account. */
export function devQuoteText(S, market, sizeSqm, floors, district = null) {
  /* v531 — the card shows the price: what the plot costs and what the build costs. The basis, the listing counts, the
     margin and the sources stay in the model and never reach the screen. */
  let price = null, build = null;
  if (district) {
    const q = developDistrictQuote(S, district, sizeSqm, floors);
    if (!q || q.blocker) return '';
    price = q.price;
    build = buildCostTotal(market, sizeSqm, floors, district, S.country || missingCountry(), S.year);
  } else {
    price = market ? plotPrice(market, sizeSqm) : null;
    build = market ? buildCostTotal(market, sizeSqm, floors, null, S.country || missingCountry(), S.year) : null;
  }
  const floorsText = floors + (floors === 1 ? ' floor' : ' floors');
  /* v904 - the quote names the finish band it prices, so a figure here and a figure on the custom-build screen read as a
     ladder between finishes rather than as two answers to one question. */
  const bandName = String((buildKindCost(null, 'apartments', S.country || missingCountry(), S.year) || {}).grade || 'mid');
  return 'A ' + sizeSqm + ' m² plot with ' + floorsText + ': ' + money(S, price) + ' for the plot' + (build != null ? ', ' + money(S, build) + ' to build with a ' + (bandName === 'mid' ? 'middle' : bandName) + ' finish' : '') + '.';
}

/* v498 — a supermarket floor the player runs: the staffing in numbers, the wage bill beside the rent the floor gives
   up, who is on the payroll, and the hire button for each post still short. Every figure is counted from the floor's
   own staff records; the wage is the game's own role wage for the country. */

/* v501 — the online channel: one line on the face, the sources and the modelled parts behind one tap. */
function onlineBlock(S, u, biz) {
  const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
  if ((u.country || S.country) !== 'egy') return '';
  const share = onlineShareFor(S.year);
  if (share == null) return ``;
  if ((Number(biz.level) || 1) < ONLINE_FROM_LEVEL && !biz.online) return `<p class="muted" style="margin:4px 0">Online orders open at 800 m², the supermarket size; a ${esc(String(biz.floorSqm || u.sizeSqm))} m² floor is a small shop. In the Cairo study the apps are all supermarket chains'.</p>`;
  const f = onlineMoneyFactor(S, u);
  const proj = onlineProjection(S, u, biz);
  const full = ONLINE_APP.tiers.find(t => t.fits);
  const appCost = Math.round(full.cost * f);
  const on = biz.online;
  const face = on
    ? `Online: ${on.last ? (on.last.capped ? `${on.last.orders} orders last month: no cash for a courier's motorbike, so orders waited` : `${on.last.orders} orders, ${on.last.couriers} courier${on.last.couriers === 1 ? '' : 's'}, ${bare(on.last.net)} last month`) : `live, first month not run yet`} <span class="muted">(an estimate)</span>`
    : `Online: ordering app ${bare(appCost)}, about ${aboutMoney(Math.round(proj.net), S.country).replace(/\s+[A-Z]{3}$/, '')} a month once couriers are paid <span class="muted">(an estimate)</span>`;
  const detail = ``;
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
    ? `Advertising: off. The norm would cost about ${aboutMoney(Math.round(adsProjection(S, u, biz, 'norm').spend), S.country).replace(/\s+[A-Z]{3}$/, '')} a month <span class="muted">(an estimate)</span>`
    : `Advertising: ${esc(m.level.label.toLowerCase())}, about ${aboutMoney(Math.round(m.spend), S.country).replace(/\s+[A-Z]{3}$/, '')} a month for about ${aboutMoney(Math.round(m.extraMargin), S.country).replace(/\s+[A-Z]{3}$/, '')} more profit left, about ${aboutMoney(Math.round(m.net), S.country).replace(/\s+[A-Z]{3}$/, '')} net${biz.ads.last ? `, last month ${bare(biz.ads.last.net)}` : ''} <span class="muted">(an estimate)</span>`;
  const btns = AD_LEVELS.map(l => `<button class="btn btn-sm${l.id === cur ? ' active' : ''}" ${l.id === cur ? 'disabled' : ''} data-action="dev-ads-super" data-id="${esc(u.id)}" data-level="${l.id}">${esc(l.label)}</button>`).join(' ');
  const rows = AD_LEVELS.filter(l => l.mult > 0).map(l => { const a = adsProjection(S, u, biz, l.id); return `${esc(l.label)}: about ${aboutMoney(Math.round(a.spend), S.country).replace(/\s+[A-Z]{3}$/, '')} buys ${Math.round(a.views / 1000).toLocaleString('en-US')}k views, +${(a.uplift * 100).toFixed(1)}% sales, net about ${aboutMoney(Math.round(a.net), S.country).replace(/\s+[A-Z]{3}$/, '')}`; }).join('<br>');
  const detail = ``;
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
  const sign = n => (n > 0 ? '+' : n < 0 ? '-' : '') + aboutMoney(Math.abs(n), S.country).replace(/\s+[A-Z]{3}$/, '');
  const face = lanes === 0
    ? (d1 === -Math.round(m1.loss) ? `Self-checkout: a lane is ${bare(price)} and takes about ${aboutMoney(Math.round(m1.loss), S.country).replace(/\s+[A-Z]{3}$/, '')} off the floor's month in losses, with no wage saved <span class="muted">(an estimate)</span>` : `Self-checkout: a lane is ${bare(price)} and moves the floor's month by ${sign(d1)}, which is its losses of about ${aboutMoney(Math.round(m1.loss), S.country).replace(/\s+[A-Z]{3}$/, '')} against the wages it saves <span class="muted">(an estimate)</span>`)
    : `Self-checkout: ${lanes} lane${lanes === 1 ? '' : 's'}, ${cov.attendants} attendant${cov.attendants === 1 ? '' : 's'}, losses about ${aboutMoney(Math.round(m.loss), S.country).replace(/\s+[A-Z]{3}$/, '')} a month${can ? `; the next lane moves the month by ${sign(d1)}` : ''} <span class="muted">(an estimate)</span>`;
  const detail = ``;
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
  return `<div style="margin:4px 0"><div>Food going bad: nothing to change here <span class="muted">(an estimate)</span></div>
    </div>`;
}

/* v505 — growing a floor: one line per vacant unit in the same building, the numbers before the button. */
function growBlock(S, u, biz) {
  const bare = v => money(S, v).replace(/\s+[A-Z]{3}$/, '');
  const c = growCandidates(S, u);
  if (!c.length) return '';
  const pvs = c.slice(0, 3).map(n => ({ n, pv: growPreview(S, u, n) }));
  const rows = pvs.map(({ n, pv }) => `<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;margin:3px 0"><span>Unit ${esc(String(n.number))}, ${n.sizeSqm} m² empty, makes <span style="white-space:nowrap">${pv.area} m²</span></span><button class="btn btn-sm" style="white-space:nowrap;flex:none" data-action="dev-grow-super" data-id="${esc(u.id)}" data-with="${esc(n.id)}">Take it in · gear ${bare(pv.gearCost)}</button></div>`).join('');
  const figs = pvs.map(({ n, pv }) => `<p class="muted" style="margin:2px 0">Unit ${esc(String(n.number))}: rent given up about +${aboutMoney(pv.rentAdded, S.country).replace(/\s+[A-Z]{3}$/, '')}, gear ${bare(pv.gearCost)}, work schedule ${pv.extraStaff >= 0 ? '+' : ''}${pv.extraStaff} people (an estimate)</p>`).join('');
  return `<div style="margin:4px 0">${rows}
    </div>`;
}

/* v506 — the top of the ladder: one line that names what is not built and why. */
/* v526 — what is holding the floor back, in player words, with the fix priced from the same figures the button charges. */
function holdBackHtml(S, u, biz) {
  const hb = floorHoldBack(S, u, biz);
  const t = hb && hb.top;
  if (!t) return '';
  const lost = aboutMoney(t.lostMonthly, S.country);
  if (t.kind === 'hire') return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${esc(t.text)}, about ${lost} a month. Hiring ${t.people} costs ${money(S, t.costMonthly)} up front (one month's wage each, on the buttons above), then the same each month.</p>`;
  if (t.kind === 'gear') return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${esc(t.text)}, about ${lost} a month. Service or replace it, below.</p>`;
  const share = `${esc(t.text)}: ${(t.shareNow * 100).toFixed(1)}% now, ${(t.shareAfter * 100).toFixed(1)}% on ${t.area} m².`;
  /* the gain is the month once the bigger floor has its full rota; the people it needs are their own line by the button */
  const fig = `Takings about +${aboutMoney(t.takingsAddMonthly, S.country)} a month, about ${aboutMoney(t.lostMonthly, S.country)} a month more after extra rent (about ${aboutMoney(t.rentAdded, S.country)}) and wages, with every post filled. An estimate: it assumes 30 m² of rival supermarket per 1,000 people, which no source gives.`;
  const staffLine = t.hireN > 0
    ? `<p style="margin:2px 0"><strong>It needs ${t.hireN} more ${t.hireN === 1 ? 'person' : 'people'} than you have:</strong> ${money(S, t.hireUpfront)} up front (one month's wage each), then ${money(S, t.hireWages)} a month. Until they are hired the month is about ${aboutMoney(Math.abs(t.untilHired), S.country)} ${t.untilHired < 0 ? 'lower than today, because the new tills sit shut' : 'higher than today, not yet the full gain'}.</p>`
    : `<p style="margin:2px 0">You already have every person the bigger floor can be staffed with.</p>`;
  const noFill = t.unfillable && t.unfillable.length ? `<p class="muted" style="margin:2px 0">Cannot be filled: ${t.unfillable.map(x => x.count + ' ' + esc(x.role) + (x.count === 1 ? ' post' : ' posts')).join(', ')}. A floor with it filled would make about ${aboutMoney(t.unfillableCost, S.country)} a month more.</p>` : '';
  if (t.neighbourId) return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${share} ${fig} Take the empty floor next door in: gear ${money(S, t.gearCost)}, back in about ${t.paybackMonths} months (Take it in, below).</p>${staffLine}${noFill}`;
  const nf = t.newFloor;
  if (nf && nf.ok) return `<div style="margin:2px 0"><p style="margin:2px 0"><strong>Holding the floor back:</strong> ${share} ${fig} No neighbouring floor is empty, so build one: ${nf.plate} m² at ${money(S, nf.perSqm)} a m² is ${money(S, nf.buildCost)}, plus gear ${money(S, nf.gearCost)}, back in about ${t.paybackMonths} months.</p>${staffLine}${noFill}<button class="btn btn-sm" style="white-space:nowrap" data-action="dev-newfloor-super" data-id="${esc(u.id)}">Build a floor · ${money(S, nf.total)}</button></div>`;
  return `<p style="margin:2px 0"><strong>Holding the floor back:</strong> ${share} ${esc((nf && nf.refusal) || 'No floor can be added.')}</p>`;
}

function ceilingBlock(S, u, biz) {
  if ((u.country || S.country) !== 'egy' || (Number(biz.level) || 1) < 5) return '';
  return `<p class="muted" style="margin:4px 0">Above 8,000 m² (Carrefour, Hyper One scale): refused. No dated Egyptian store size, sales or rent per m² was found; the only 2026 figure is the whole hypermarket channel, EGP 60.7 billion in 2025 (Euromonitor, 25 Jun 2026).</p>`;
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
    + (d.walkOutMonthly > 0 ? `<p style="margin:2px 0"><strong>Full:</strong> about ${aboutMoney(Math.round(d.walkOutMonthly), S.country)} a month is walking out the door.</p>` : '')
    + (full < rentNow ? `<p style="margin:2px 0"><strong>Losing money:</strong> the district's demand leaves ${money(S, Math.round(full))} a month before rent against ${money(S, Math.round(rentNow))} of rent given up, even fully staffed.</p>` : '');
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
  /* v903 - the sentence carries the estimate mark when the sale side is the city's new-build ask rather than this
     district's own row, the same way the land card marks the plots priced off the derived figure. */
  const mark = (x && x.saleEstimate) ? 'The sale side here is the city new-build ask, not this district\'s own row, so this profit left is an estimate. ' : '';
  return mark + 'This build finishes in ' + MONTHS_LONG[np.doneMonth - 1] + ' ' + np.doneYear + ', and at today\'s price path that is about ' + np.marginPct + '% in nominal money (an estimate). The higher figure is nominal: prices rise while it is built, so it is not extra buying power.';
}
export function devDerivationHtml(S, district, size, floors) {
  if (!district) return '';
  const q = developDistrictQuote(S, district, size, floors);
  if (!q || q.blocker || !q.margin) return '';
  const x = marginDerivation(q.margin, size, floors);
  if (!x) return '';
  const n = v => Math.round(v).toLocaleString('en-US');
  return ``;
}
export function districtFactsHtml() {
  /* v531 — the district's figures stay in the model; the screen shows the price, what it does and a button. */
  return '';
}
function demandTapHtml(S, d) {
  if (!d || !d.ok) return '';
  return `<p class="muted" style="margin:2px 0"><strong>Demand</strong> ${money(S, Math.round(d.demandYear / 12))} a month.</p>`;
}
function capacityTapHtml(S, d) {
  if (!d || !d.ok) return '';
  return `<p class="muted" style="margin:2px 0"><strong>How many you can serve</strong> ${money(S, Math.round(d.capacityYear / 12))} a month${d.walkOutMonthly > 0 ? ` · ${money(S, Math.round(d.walkOutMonthly))} walks out` : ''}.</p>`;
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
      <span>${esc(role)} · ${row.count} on the work schedule · ${money(S, row.wage).replace(/\s+[A-Z]{3}$/, '')}/mo<br><span class="muted">${((cov.posts.find(x => x.role === role) || {}).short || 0) > 0 ? '+ costs ' + money(S, hireCostNow(S, u, biz, role)).replace(/\s+[A-Z]{3}$/, '') + ' now (one month\'s wage)' : ((u.country || S.country) === 'egy' && refusedWage(role) ? '+ off: no wage for a ' + esc(role) : '+ is off: every ' + esc(role) + ' post is filled')}; - pays ${(() => { const g = letGoCostNow(S, u, biz, role); return g ? money(S, g.amount).replace(/\s+[A-Z]{3}$/, '') + ' leaving pay (' + g.months + ' month' + (g.months === 1 ? '' : 's') + ')' : 'nothing'; })()}</span></span>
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
          ? `<p class="text-bad" style="margin:2px 0">Service takes the ${esc(r.short)} out for next month${svcLost > 0 ? `: that month would pay about ${aboutMoney(svcLost, S.country)} less than with them working (an estimate from this floor's own monthly figures).` : `. The floor already trades at ${Math.round(gear.factor * 100)}% for another reason, so next month's figure does not change.`} Back at 85% or better the month after.</p>`
          : `<p class="muted" style="margin:2px 0">Service brings the ${esc(r.short)} back at 85% or better when the next month turns, so no further month is lost.</p>`
        : '',
      booked.length
        ? `<p class="muted" style="margin:2px 0">${booked.length === 1 ? 'A lot is' : `${booked.length} lots are`} in for service: ${booked.some(l => l.repairDue > S.year * 12 + S.month + 1) ? 'out for next month, back the month after' : 'back when the next month turns'}.</p>`
        : ''
    ].join('');
    const replaceRow = serviceable.length && target && !target.replacement
      ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin:2px 0 4px">
          ${quotes.map(q => `<button class="btn btn-sm" data-action="dev-replace-gear" data-id="${esc(u.id)}" data-lot="${esc(target.id)}" data-tier="${esc(q.tierId)}" style="line-height:1.25;flex:none"><span style="display:block;white-space:nowrap">Replace · ${esc(q.name)}</span><span style="display:block;white-space:nowrap">${money(S, q.cost)}</span></button>`).join('')}
          ${quotes.some(q => !q.sourced) ? '<span class="muted" style="flex:1 1 100%">These prices are an estimate.</span>' : ''}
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
    ? `<p style="margin:2px 0"><strong>Next: hire ${shortTotal} more ${shortTotal === 1 ? 'person' : 'people'}.</strong> The work schedule needs ${cov.staffNeeded} and you have ${cov.staffHave}.</p>`
    : extra > 0
      ? `<p style="margin:2px 0"><strong>Next: let ${extra} go.</strong> The work schedule needs ${cov.staffNeeded} and you have ${cov.staffHave}, so the wages of ${extra} ${extra === 1 ? 'person' : 'people'} are paid for nothing. Use Let one go below.</p>`
      : `<p style="margin:2px 0"><strong>Next: nothing more to hire.</strong> The work schedule needs ${cov.staffNeeded} and you have ${cov.staffHave}, ${refusedShort > 0 ? 'so every post that can be filled is filled.' : 'so the floor trades its whole day.'}</p>`;
  return `<div style="padding:0 0 6px">
    <p style="margin:2px 0">You run this floor: <strong>${money(S, runMonthly)}</strong> a month after wages and the rent it gives up${runHealthyMonthly > runMonthly ? `, with the gear as it stands (up to ${money(S, runHealthyMonthly)} with all of it working)` : ''}.</p>
    <p class="muted" style="margin:2px 0">${esc(supermarketCoverageLine(cov))} · ${cov.staffHave} of ${cov.staffNeeded} people on the work schedule</p>
    ${districtFactsHtml(S, unitDistrict(S, u), u.sizeSqm, 'shop-' + esc(u.id), u.sizeSqm > 0 ? unitRentNow(S, u) / u.sizeSqm : 0)}
    ${demandFaceHtml(S, run.econ)}
    ${next}
    ${holdBackHtml(S, u, biz)}
    ${refusedShort > 0 && !/Cannot be filled/.test(holdBackHtml(S, u, biz)) ? `<p class="muted" style="margin:2px 0">${refusedShort} butcher post${refusedShort === 1 ? ' stays' : 's stay'} empty: no wage for the post.</p>` : ''}
    ${hires ? `<div style="margin:4px 0">${hires}</div>` : ''}
    <p class="muted" style="margin:2px 0">Wages ${money(S, wages)} a month · rent given up ${money(S, unitRentNow(S, u))} · profit left ${money(S, Math.round(run.margin))}${run.wageExcess > 0 ? ` · ${money(S, Math.round(run.wageExcess))} of wages above the profit left` : ''}</p>
    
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
        return `<p class="text-bad" style="margin:4px 0"><strong>Equipment is down.</strong> ${parts} The floor trades ${gk.overallPct}% of what it would: the kind with the least working sets that share, they do not add up. ${gl.lost > 0 ? `That is costing about ${esc(aboutMoney(gl.lost, S.country))} a month (an estimate from this floor's own monthly figures).` : ''} ${needFix ? 'Service it (back next month) or replace it, below.' : ''}</p>`;
      }
      const booked = gear.rows.reduce((n, r) => n + r.lots.filter(l => l.repairDue || l.replacement).length, 0);
      if (booked && !worn.length) return `<p class="muted" style="margin:4px 0">${booked} lot${booked === 1 ? ' is' : 's are'} booked in for service or on order. A failed lot that is serviced is back when the next month turns, and an old lot keeps working until its replacement lands, so next month trades in full.</p>`;
      return worn.length ? `<p class="muted" style="margin:4px 0">${esc(worn.map(r => r.label).join(' and '))} ${worn.length === 1 ? 'is' : 'are'} worn (${worn[0].condition}%). Nothing is shut yet, but a worn lot can fail in any month, and a failure shuts what it serves until it is serviced or replaced.</p>` : '';
    })()}
    ${gearRows ? `<div style="margin:4px 0">${gearRows}</div>` : ''}
    
    ${staffRows ? `<div style="margin:4px 0">${staffRows}</div>` : ''}
    <button class="btn btn-sm" style="white-space:nowrap" data-action="dev-stop-super" data-id="${esc(u.id)}">Stop running it · ${money(S, stopCostNow(S, u, biz)).replace(/\s+[A-Z]{3}$/, '')} leaving pay</button>
  </div>`;
}

/* v659 view - A CLOSED BUILDER LEAVES TWO CHOICES, BOTH HIS: another of his property companies takes the site over, or he walks
   away and the site is written off. Hand-over is one tap (nothing is lost, the new company pays what is owed from its own account);
   the write-off is two, because it cannot be undone, and the second tap's text says what he paid in and that nothing is refunded. */
function closedBuilderChoicesHtml(S, p, uiState) {
  const others = propertyCompanies(S).filter(c => c.id !== p.companyId);
  const handOver = others.length
    ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">${others.map(c => `<button class="btn btn-sm" data-action="dev-reassign" data-id="${esc(p.id)}" data-biz="${esc(c.id)}">Hand the site to ${esc(c.name)}</button>`).join('')}</div>`
    : `<p class="muted">You have no other property company to hand it to.</p>`;
  const confirming = uiState && uiState.devWriteOff === p.id;
  const writeOff = confirming
    ? `<div role="alertdialog" style="border:1.5px solid #B42318;border-radius:10px;padding:10px;margin:6px 0">
        <p><strong>Give up on ${esc(p.name || 'this build')}?</strong> You have paid in ${esc(formatMoney(Math.round(Number(p.paidSoFar) || 0), S.country))} so far. Nothing is refunded, and this cannot be undone.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-sm" data-action="dev-abandon-confirm" data-id="${esc(p.id)}" style="border-color:#B42318;color:#B42318">Yes, give up the site</button><button class="btn btn-sm" data-action="dev-abandon-cancel" data-id="${esc(p.id)}">Keep it</button></div>
      </div>`
    : `<div style="margin:6px 0"><button class="btn btn-sm" data-action="dev-abandon" data-id="${esc(p.id)}">Walk away and give up the site</button></div>`;
  return handOver + writeOff;
}

/* The four buttons above, one function: main.js and the test both call it, so a tap does what the test says it does. The first tap on
   "Walk away" only opens the confirmation; nothing is written off until "Yes, write the site off". */
export const DEV_CLOSED_ACTIONS = ['dev-reassign', 'dev-abandon', 'dev-abandon-confirm', 'dev-abandon-cancel'];
export function devClosedBuilderAction(S, uiState, action, data) {
  const proj = (S.propertyDev?.projects || []).find(x => x.id === data.id);
  if (!proj) return { ok: false, msg: 'That build is not on your books.' };
  if (action === 'dev-abandon') { uiState.devWriteOff = proj.id; return { ok: true, rerenderOnly: true }; }
  if (action === 'dev-abandon-cancel') { uiState.devWriteOff = null; return { ok: true, rerenderOnly: true }; }
  uiState.devWriteOff = null;
  if (action === 'dev-reassign') {
    const to = (S.career?.businesses || []).find(b => b && b.id === data.biz);
    const res = reassignBuild(S, proj, data.biz);
    return res && res.ok ? { ...res, msg: `${to ? to.name : 'Your company'} takes over ${proj.name || 'the build'}.` } : res;
  }
  const res = abandonBuild(S, proj);
  return res && res.ok ? { ...res, msg: `${proj.name || 'The build'} is written off.` } : res;
}

export function renderDevelopSubtabHtml(S, uiState = {}) {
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
  const build = market ? buildCostTotal(market, size, floors, null, S.country || missingCountry(), S.year) : null;
  /* v498 — the build is priced on the grade band, the same row the plot purchase and the project record charge, so this
     card can no longer quote 15,000 a m² while the project is charged 9,850. */
  const grade = market ? buildKindCost(null, 'apartments', S.country || missingCountry(), S.year) : null;
  const construction = market ? (grade || constructionFor(market)) : null;

  /* Three ways this card can read: a price, a market that refuses in words, or no land figure at all. */
  const districts = developDistricts(S, city);
  const pickD = districts.find(d => d.district === form.district) || districts.find(d => !developDistrictQuote(S, d.district, size, floors).blocker) || districts[0] || null;
  const dq = pickD ? developDistrictQuote(S, pickD.district, size, floors) : null;
  let buy;
  if (market && market.buildRefused) {
    buy = `<div class="card"><h3>Build in ${esc(countryNameInSentence(S.country))}</h3><p class="muted">${esc(market.buildRefused)}</p></div>`;
  } else if (market && land == null && !pickD) {
    /* No city-wide land figure for this year, but the district sheet prices plots in the money of the year being played:
       the 2026 asking anchor scaled by the same general price index as every other cost. So the card points at the
       district list instead of refusing. */
    const cheap = plotChoices().filter(c => { const cf = cityForDistrict(c.district || String(c.place).split(',')[0].trim(), S.country || missingCountry(), S.year); return cf && cityId(cf) === cityId(city); }).slice(0, 4).map(c => {
      const l = landFor(c.district || String(c.place).split(',')[0].trim(), S.country || missingCountry(), S.year);
      return l ? `<li>${esc(c.district || c.place)}: about <strong>${esc(about(S, l.perPlotSqm * 600))}</strong> for a 600 m² plot (about ${esc(about(S, l.perPlotSqm))} a m²)</li>` : '';
    }).join('');
    /* v525e — THE INTRO NEVER PROMISES A FIGURE THE CARD THEN REFUSES. A city with no priced plot of its own gets the
       refusal as the intro, not a sentence about district prices followed by a refusal of them. */
    buy = `<div class="card"><h3>Buy a plot in ${esc(cityLabel(city))}</h3>
        ${cheap
          ? `<p class="muted">Land prices by district, in ${esc(S.year)} money (estimate).</p>
        <ul class="muted" style="margin:6px 0 6px 16px;padding:0">${cheap}</ul>`
          : `<p class="muted"><strong>No plot for sale in ${esc(cityLabel(city))}.</strong></p>`}
        <p class="muted">To buy and build in one place, open your construction company on the Property companies page.</p>
      </div>`;
  } else if (market && !construction) {
    buy = `<div class="card"><h3>Build in ${esc(cityLabel(city))}</h3><p class="muted">No building cost for ${esc(cityLabel(city))} yet, so a build cannot be priced here.</p></div>`;
  } else if (market && pickD) {
    buy = `<div class="card">
        <h3>Buy a plot in ${esc(cityLabel(city))}</h3>
        <label class="muted">District <select id="dev-district" style="max-width:100%;background:var(--bg-canvas);color:var(--ink-main);border:1px solid var(--line-strong);border-radius:var(--radius-sm);padding:4px 6px">${districts.map(d => { const dqq = developDistrictQuote(S, d.district, size, floors); return `<option value="${esc(d.district)}"${d.district === pickD.district ? ' selected' : ''}>${esc(d.district)}${dqq && dqq.blocker ? ' · no flats here' : ' · about ' + esc(about(S, d.perPlotSqm)) + ' a m²'}</option>`; }).join('')}</select></label>
        <p class="muted"><span id="dev-quote">${esc(devQuoteText(S, market, size, floors, pickD.district))}</span></p><p class="muted" id="dev-blocker"${dq && dq.blocker ? '' : ' style="display:none"'}>${dq && dq.blocker ? `You cannot build flats in ${esc(pickD.district)} at this size. Pick another district, or change the floors.` : ''}</p>
        <div id="dev-district-facts">${dq && dq.blocker ? '' : districtFactsHtml(S, pickD.district, size, 'land', null, 'Supermarket floor in ' + pickD.district)}</div>
        <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted">Plot m² <input type="number" id="dev-size" value="${size}" min="100" step="50" style="width:90px"></label>
          <label class="muted">Floors <input type="number" id="dev-floors" value="${floors}" min="1" max="40" style="width:70px"></label>
          <button class="btn btn-primary btn-sm" id="dev-buy-btn" data-action="dev-buy-plot" ${dq && dq.blocker ? 'disabled' : ''}>Buy plot</button>
        </div>
        <p class="muted" id="dev-build-line" style="margin-top:6px${dq && dq.blocker ? ';display:none' : ''}">Construction is ${money(S, build)}. The build takes ${buildMonths(floors)} months. The price is for a ${esc(String((grade && grade.grade) || 'mid') === 'mid' ? 'middle' : String((grade && grade.grade) || 'mid'))} finish.</p>
        
      </div>`;
  } else if (market) {
    buy = `<div class="card">
        <h3>Buy a plot in ${esc(cityLabel(city))}</h3>
        <p class="muted">Land is about ${about(S, landPricePerSqm(market))} a m². <span id="dev-quote">${devQuoteText(S, market, size, floors)}</span></p>
        <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted">Plot m² <input type="number" id="dev-size" value="${size}" min="100" step="50" style="width:90px"></label>
          <label class="muted">Floors <input type="number" id="dev-floors" value="${floors}" min="1" max="40" style="width:70px"></label>
          <button class="btn btn-primary btn-sm" data-action="dev-buy-plot">Buy plot</button>
        </div>
        <p class="muted" style="margin-top:6px">A build takes about ${buildMonths(floors)} months. You pay 10% to start, then monthly. Price is for a ${esc(String(construction.grade || 'mid') === 'mid' ? 'middle' : String(construction.grade || 'mid'))} finish.</p>
        
      </div>`;
  } else {
    buy = `<div class="card"><h3>Buy a plot</h3><p class="muted">No plot for sale in ${esc(countryNameInSentence(S.country))}.</p></div>`;
  }

  const plots = dev.plots.filter(p => !dev.projects.some(pr => pr.plotId === p.id));
  /* v493 — a plot can go to the player's own construction company. The company is offered only when it can take the
     site; when it cannot, the card says which piece is missing instead of showing a button that would refuse. */
  const builders = (propertyCompanies(S) || []).filter(isConstructionCompany);
  const plotList = plots.length ? `<div class="card"><h3>Empty plots (${plots.length})</h3>
    <p class="muted">Building with a contractor: the permit waits first (1 month, 2 for 9+ floors, no instalment while waiting), then the build runs. A delay asks you to choose: pay overtime, or finish a month late. Cost overruns can add up to 15% in all (modelled).</p>
    <label class="muted">Contractor <select id="dev-contractor" style="max-width:100%">${CONTRACTORS.map(c => `<option value="${c.id}"${c.id === (dev.form?.contractor || 'standard') ? ' selected' : ''}>${esc(c.label)} — ${esc(c.line)}</option>`).join('')}</select></label>
    <p class="muted">The contractor tier applies to a build with your own company too: the tier price, permit wait and delay/overrun risk are the same, and the company card quotes the tier price before you tap Build.</p>
    <label class="muted">Handover <select id="dev-phase" style="max-width:100%"><option value="all" selected>All at the end</option><option value="staged">Lower floors first, then the rest (3% over, modelled; needs 3+ floors)</option></select></label>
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

  const building = dev.projects.filter(p => !p.done && !p.abandoned);
  const buildingList = building.length ? `<div class="card"><h3>Under construction (${building.length})</h3>
    ${building.map(p => {
      const pct = Math.round(((p.totalMonths - p.monthsLeft) / p.totalMonths) * 100);
      const closedBuilder = !!p.suspended && (!!p.builderClosed || /has closed/.test(suspendedLine(S, p)));
      const stall = p.suspended ? `<p style="color:var(--warn-ink,#B67D1E)">${esc(suspendedLine(S, p))}${closedBuilder ? '' : ' Moving money into the company resumes it. Your own cash is not touched.'}</p>${closedBuilder ? closedBuilderChoicesHtml(S, p, uiState) : ''}` : (p.stalled && p.stalled.code === 'handover' && handoverLine(S, p)) ? `<p style="color:var(--warn-ink,#B67D1E)">${esc(handoverLine(S, p))}</p>` : p.stalled ? `<p style="color:var(--warn-ink,#B67D1E)">Stalled: ${esc(p.stalled.reason)}. Amount due ${money(S, p.stalled.amountDue)}, short ${money(S, p.stalled.shortfall)}. The build waits until the cash is there.</p>` : '';
      return `<div style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between"><strong>${esc(p.name || 'Apartment block, ' + cityLabel(p.city || city))}</strong><span>${pct}%</span></div>
        <div style="display:flex;gap:6px;align-items:center;margin:4px 0">
          <input type="text" id="dev-name-${esc(p.id)}" value="${esc(p.name || '')}" maxlength="60" style="flex:1;min-width:0" aria-label="Project name">
          <button class="btn btn-sm" data-action="dev-rename-project" data-id="${esc(p.id)}">Rename</button>
        </div>
        <div class="bar"><span style="width:${pct}%"></span></div>
        <p class="muted">${p.monthsLeft} of ${p.totalMonths} months left. Paid ${money(S, p.paidSoFar)} of ${money(S, p.buildCostTotal)}. ${p.unitsPlanned} units planned from ${esc(p.sellableArea)} m² sellable.</p>
        ${!p.softPaid && Number(p.softTotal) > 0 ? (() => {
          /* v563 - THE SOFT COSTS ARE ON THE CARD BEFORE THE HANDOVER, WITH THEIR YEAR. They were never shown anywhere: the
             plan stored 442,560 in the year the plot was planned, the handover charged the same figure carried to that
             year's prices (496,344 by 1998), and the first time the player saw a number was the hold. The quote and the
             charge are the same figure at two years' prices, so the card says both and calls the later one an estimate. */
          const planYear = Number(p.startYear) || Number(p.era) || S.year;
          const now = Math.round(Number(p.softTotal) * projectIndex(S, p));
          const differs = Math.abs(now - Number(p.softTotal)) >= 1;
          return `<p class="muted">Fees and papers at handover: ${money(S, p.softTotal)} in ${planYear} money${differs ? `, about ${aboutMoney(now, S.country)} at today's prices` : ''}.</p>`;
        })() : ''}
        ${p.companyId ? `<p class="muted">Built by ${esc(p.companyName || 'your company')}${p.crewName ? ` · ${esc(p.crewName)} on site` : ' · no crew on site'}${p.supplierId ? ` · materials from ${esc(p.supplierId === 'bulk' ? 'the bulk yard' : p.supplierId === 'specialist' ? 'the specialist supplier' : "the builders' merchant")}` : ''}</p>` : ''}
        ${p.contractorLabel ? `<p class="muted">${esc(p.contractorLabel)}${p.phase === 'staged' ? ' · phased handover' : ''}${(Number(p.permitMonthsLeft) || 0) > 0 ? ` · permit waiting (${p.permitMonthsLeft} month${p.permitMonthsLeft === 1 ? '' : 's'})` : ''}${Number(p.overrunTotal) > 0 ? ` · overruns so far ${money(S, p.overrunTotal)} (modelled)` : ''}${Number(p.delayMonths) > 0 ? ` · ${p.delayMonths} month${p.delayMonths === 1 ? '' : 's'} late` : ''}</p>` : ''}
        ${p.pendingDelay ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">
          <button class="btn btn-sm btn-primary" data-action="dev-delay-pay" data-id="${esc(p.id)}">Pay overtime ${money(S, p.pendingDelay.overtimeCost)} · finish on time</button>
          <button class="btn btn-sm" data-action="dev-delay-accept" data-id="${esc(p.id)}">Finish a month late${(p.offPlan || []).length ? ' · off-plan buyers paid 1%' : ''}</button>
        </div>` : ''}
        ${(() => { const q = offPlanQuote(S, p); if (!q) return ''; if (!q.legal) return `<p class="muted">Off-plan: ${esc(q.legalReason)}</p>`; if (q.cap <= 0) return ''; return `<p class="muted">Off-plan: ${q.sold} of at most ${q.cap} units sold (${Math.round(q.capShare * 100)}% here, ${esc(q.legalityLine || 'modelled')})${q.receipts ? `, ${money(S, q.cashReceived)} in${q.escrowHeld ? ` and ${money(S, q.escrowHeld)} held in escrow until handover` : ''}` : ''}. ${q.permitPending ? 'Sales open once the permit is approved.' : q.available > 0 && !p.pendingDelay ? `Next unit ${esc(String(q.unit.number))} sells for ${money(S, q.price)}, ${q.discountPct}% under its finished price (modelled)${q.escrow > 0 ? `; ${money(S, q.cashNow)} arrives now and ${money(S, q.escrow)} is held in escrow until handover` : ''}.` : ''}</p>${q.available > 0 && !q.permitPending && !p.pendingDelay ? `<button class="btn btn-sm" data-action="dev-offplan" data-id="${esc(p.id)}">Sell unit ${esc(String(q.unit.number))} off-plan · ${money(S, q.price)}${q.escrow > 0 ? ` (${money(S, q.cashNow)} now)` : ''}</button>` : ''}`; })()}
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
      ${heldBy ? `<p class="muted" style="margin:2px 0">${esc(heldBy.name)} trades from this unit, so it is not let or sold. Move it out from its Place card first.</p>` : ''}
      <div style="display:flex;gap:8px;align-items:center;padding:0 0 6px;flex-wrap:wrap">
        <span style="flex:0 0 54px">${renderHomeTypeArt(unitShape(u, topFloor), u.country || S.country, 54, u.id)}</span>
        <button class="btn btn-sm" data-action="dev-rent" data-id="${esc(u.id)}" ${u.rented || biz || heldBy || !(unitRentNow(S, u) > 0) ? 'disabled' : ''}>Rent this one · ${money(S, unitRentNow(S, u))}/mo</button>
        <button class="btn btn-sm" data-action="dev-sell" data-id="${esc(u.id)}" ${biz || heldBy || !(unitSaleNow(S, u) > 0) ? 'disabled' : ''}>Sell this one · about ${about(S, unitSaleNow(S, u))}</button>
        ${u.kind === 'supermarket' && !biz ? `<button class="btn btn-sm" data-action="dev-run-super" data-id="${esc(u.id)}" ${u.rented || u.sold ? 'disabled' : ''}>Run this floor myself</button>` : ''}
      </div>
      ${biz ? `<p class="muted" style="margin:0 0 4px">Rent and sell are shut while you run this floor: needs a empty floor, this one is run by you.</p>${supermarketRunBlock(S, u, biz)}` : ''}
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
      return `<p class="muted">Paid ${money(S, spent)} in all. Worth about ${about(S, worth)} at today's asking prices (${pct}% profit).${shopU.length ? ` Shops are about ${about(S, shopWorth)} of that; flats alone ${flatPct}%.` : ''}</p>`;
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
      <p class="muted" style="margin:4px 0 8px">${group.length} unit${group.length === 1 ? '' : 's'} · ${letUnits.length} let · ${money(S, income)} a month coming in · ${group.length - letUnits.length - runUnits.length - heldUnits.length} empty${runUnits.length ? ` · ${runUnits.length} you run` : ''}${heldUnits.length ? ` · ${heldUnits.length} used by your shop${heldUnits.length === 1 ? '' : 's'}` : ''} · ${esc(mix)}</p>
      ${runUnits.length ? `<p style="margin:0 0 4px"><span style="white-space:nowrap"><strong>Run ${runUnits.length === 1 ? 'floor ' + esc(runUnits[0].number) : 'the ' + runUnits.length + ' you staff'}</strong> ${money(S, runMonthly)} a month</span> · <span style="white-space:nowrap"><strong>Let ${runUnits.length === 1 ? 'it' : 'them'}</strong> ${money(S, runRentGivenUp).replace(/\s+[A-Z]{3}$/, '')}</span></p>
      ${runHealthy > runMonthly ? `<p class="text-bad" style="margin:0 0 4px">Broken equipment costs ${money(S, runHealthy - runMonthly)} a month: with it all working, this floor makes ${money(S, runHealthy)}.</p>` : ''}
      <p class="muted" style="margin:0 0 4px">${esc(runCoverage)} · work schedule ${runUnits.reduce((n, u) => n + supermarketCoverage(u.business).staffHave, 0)} of ${runUnits.reduce((n, u) => n + supermarketCoverage(u.business).staffNeeded, 0)}</p>
      <p class="muted" style="margin:0 0 8px">${esc(runUnits.map(u => gearLine(u.business)).filter(Boolean).join(' · '))}</p>`
      : superEcon ? `<p style="margin:0 0 8px"><span style="white-space:nowrap"><strong>Let it</strong> ${money(S, superEcon.lettingMonthly)} a month</span> · <span style="white-space:nowrap"><strong>Run it</strong> ${superEcon.demandRefusal ? 'no figure yet for this area' : money(S, superEcon.tradingMonthly) + ' a month'}</span></p>` : ''}
      ${realized}
      ${vacant.length ? `<details class="why" style="margin-bottom:8px">
        <summary style="cursor:pointer">Rent the ${vacant.length} empty · ${money(S, rentTotal)} a month</summary>
        <button class="btn btn-sm btn-primary" style="margin-top:6px" data-action="dev-rent-vacant" data-project="${esc(pn)}">Yes, let ${vacant.length} for ${money(S, rentTotal)} a month</button>
      </details>
      ${supermarkets && allIn > 0 && saleTotal / allIn - 1 > 0.4 ? `` : `<details class="why" style="margin-bottom:8px">
        <summary style="cursor:pointer">Sell the ${vacant.length} empty · about ${about(S, saleTotal)} in all</summary>
        <button class="btn btn-sm btn-primary" style="margin-top:6px" data-action="dev-sell-vacant" data-project="${esc(pn)}">Yes, sell ${vacant.length} for about ${about(S, saleTotal)}</button>
      </details>`}` : `<p class="muted" style="margin:0 0 8px">Nothing is empty to rent or sell.</p>`}
      
      ${superEcon ? `` : ''}
      ${/* v564 - ONE UNIT AT A TIME. The per-unit rows (rent this one, sell this one, both prices on the row) were written
           and never mounted: unitLine was dead code, so the only way to let or sell was the bulk pair, which lets or sells
           all sixteen and leaves no way to sell a single flat once it is let. The rows are behind a tap on the building
           they belong to, so the card still reads as one card. */''}
      <details class="why" style="margin-top:4px"><summary style="cursor:pointer;padding:4px 0">Every unit, one at a time (${group.length})</summary>
        ${group.map(u => unitLine(u, topFloor)).join('')}
      </details>
    </div>`;
  }).join('');

  const unitList = units.length ? `<div><h3>Your buildings (${[...new Set(units.map(u => u.projectName || ''))].length})</h3>
    <p class="muted">${summary.rented} let, ${money(S, summary.monthlyRent)} a month coming in. Sale prices: asking prices, ${esc(S.year)} money (estimate). ${esc(propertyCycle(S, S.country).line)}</p>
    ${buildingCards}
    
  </div>` : '';

  return `
    <div class="card">
      <h3>Build and rent out</h3>
      <p class="muted">Buy land, choose what goes on it, then rent or sell what you built. ${districts.length && land ? 'Land and prices are the sourced figures for ' + esc(cityLabel(city)) + ' in ' + esc(S.year) + '.' : ''}</p>
    </div>
    ${buy}${plotList}${buildingList}${unitList}
    ${!plots.length && !building.length && !units.length ? '<div class="card"><p class="muted">Nothing built yet.</p></div>' : ''}
  `;
}
