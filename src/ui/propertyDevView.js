/* v492 Phase A slice: the Real Estate tab's Develop section.
   Buy a plot, start one apartment block, watch the months and the instalments, and rent or sell the finished units.
   Read-only render: no button here moves money until it is pressed. */
import { getCountry, formatMoney } from '../data/countries.js';
import { getMarket, constructionFor } from '../data/propertyMarket.js';
import { ensurePropertyDev, propertyDevSummary, buildCostTotal, plotPrice, landPricePerSqm, buildMonths } from '../systems/propertyDev.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const money = (S, v) => (typeof v === 'number' ? formatMoney(v, S.country) : '—');

/* The one sentence that quotes a price for the plot the form currently describes. The form and the buy action both
   read it, so the number on screen is the number that will leave the account. */
export function devQuoteText(S, market, sizeSqm, floors) {
  const price = market ? plotPrice(market, sizeSqm, floors) : null;
  return 'A ' + sizeSqm + ' m² plot with ' + floors + (floors === 1 ? ' floor' : ' floors') + ' is ' + money(S, price) + '.';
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
  const land = market ? plotPrice(market, size, floors) : null;
  const build = market ? buildCostTotal(market, size, floors) : null;
  const construction = market ? constructionFor(market) : null;

  /* Three ways this card can read: a price, a market that refuses in words, or no land figure at all. */
  let buy;
  if (market && market.buildRefused) {
    buy = `<div class="card"><h3>Build in ${esc(getCountry(S.country).name)}</h3><p class="muted">${esc(market.buildRefused)}</p></div>`;
  } else if (market && land == null) {
    buy = `<div class="card"><h3>Buy a plot</h3><p class="muted">${esc(market.landNote || 'No sourced land price for this city in this year yet, so a project cannot be priced here.')}</p></div>`;
  } else if (market && !construction) {
    buy = `<div class="card"><h3>Build in ${esc(city)}</h3><p class="muted">No construction cost for ${esc(city)} yet, so a build cannot be priced here. The country figure does not stand in for a city that has none.</p></div>`;
  } else if (market) {
    buy = `<div class="card">
        <h3>Buy a plot in ${esc(city)}</h3>
        <p class="muted">Land ${money(S, landPricePerSqm(market))} per buildable sqm. <span id="dev-quote">${devQuoteText(S, market, size, floors)}</span></p>
        <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted">Plot m² <input type="number" id="dev-size" value="${size}" min="100" step="50" style="width:90px"></label>
          <label class="muted">Floors <input type="number" id="dev-floors" value="${floors}" min="1" max="40" style="width:70px"></label>
          <button class="btn btn-primary btn-sm" data-action="dev-buy-plot">Buy plot</button>
        </div>
        <p class="muted" style="margin-top:6px">A build takes ${buildMonths(floors)} months (six plus one per floor, an estimate). Construction is ${money(S, build)} at ${money(S, construction.perSqm)} per sqm${construction.range ? ` (band ${money(S, construction.range.low)} to ${money(S, construction.range.high)})` : ''}, paid 10% on start and the rest in monthly instalments.</p>
      </div>`;
  } else {
    buy = `<div class="card"><h3>Buy a plot</h3><p class="muted">No land price for ${esc(getCountry(S.country).name)} in ${esc(S.year)} yet, so a project cannot be priced here.</p></div>`;
  }

  const plots = dev.plots.filter(p => !dev.projects.some(pr => pr.plotId === p.id));
  const plotList = plots.length ? `<div class="card"><h3>Empty plots (${plots.length})</h3>
    ${plots.map(p => `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <span>${esc(p.sizeSqm)} m², ${esc(p.floors)} floors in ${esc(p.city || city)} · paid ${money(S, p.landCost)}</span>
      <button class="btn btn-sm btn-primary" data-action="dev-start" data-id="${esc(p.id)}">Start apartment block</button>
    </div>`).join('')}</div>` : '';

  const building = dev.projects.filter(p => !p.done);
  const buildingList = building.length ? `<div class="card"><h3>Under construction (${building.length})</h3>
    ${building.map(p => {
      const pct = Math.round(((p.totalMonths - p.monthsLeft) / p.totalMonths) * 100);
      const stall = p.stalled ? `<p style="color:var(--warn-ink,#B67D1E)">Stalled: ${esc(p.stalled.reason)}. Amount due ${money(S, p.stalled.amountDue)}, short ${money(S, p.stalled.shortfall)}. The build waits until the cash is there.</p>` : '';
      return `<div style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between"><strong>Apartment block, ${esc(p.city || city)}</strong><span>${pct}%</span></div>
        <div class="bar"><span style="width:${pct}%"></span></div>
        <p class="muted">${p.monthsLeft} of ${p.totalMonths} months left. Paid ${money(S, p.paidSoFar)} of ${money(S, p.buildCostTotal)}. ${p.unitsPlanned} units planned from ${esc(p.sellableArea)} m² sellable.</p>
        ${stall}
      </div>`;
    }).join('')}</div>` : '';

  const units = dev.units.filter(u => !u.sold);
  /* Identical units are one row with a count: sixteen rows saying 150 m² in alexandria is noise, not information.
     Rented and vacant units stay separate rows because the buttons differ. */
  const groups = [];
  for (const u of units) {
    const key = [u.sizeSqm, u.city || city, u.monthlyRent, u.salePrice, u.rented ? 'rented' : 'vacant'].join('|');
    const g = groups.find(x => x.key === key);
    if (g) g.units.push(u);
    else groups.push({ key, units: [u], sizeSqm: u.sizeSqm, city: u.city || city, monthlyRent: u.monthlyRent, salePrice: u.salePrice, rented: u.rented });
  }
  const unitList = units.length ? `<div class="card"><h3>Your units (${units.length})</h3>
    <p class="muted">${summary.rented} rented, ${money(S, summary.monthlyRent)} a month coming in. Rent is on the resale market; the sale price is the new-build price in this city.</p>
    ${groups.map(g => {
      const n = g.units.length;
      const first = g.units[0];
      return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${n > 1 ? `${n} × ` : ''}${esc(g.sizeSqm)} m² in ${esc(g.city)}${g.rented ? ' · rented' : ''}</span>
      <span class="muted">${money(S, g.monthlyRent)}/mo · sell ${money(S, g.salePrice)}${n > 1 ? ' each' : ''}</span>
      <span style="display:flex;gap:6px">
        <button class="btn btn-sm" data-action="dev-rent" data-id="${esc(first.id)}" ${g.rented ? 'disabled' : ''}>${n > 1 ? 'Rent one' : 'Rent'}</button>
        <button class="btn btn-sm" data-action="dev-sell" data-id="${esc(first.id)}">${n > 1 ? 'Sell one' : 'Sell'}</button>
      </span>
    </div>`;
    }).join('')}</div>` : '';

  return `
    <div class="card">
      <h3>Develop</h3>
      <p class="muted">Buy land, build one apartment block at a time, then rent or sell the units. Land and prices are the sourced figures for ${esc(city)} in ${esc(S.year)}.</p>
    </div>
    ${buy}${plotList}${buildingList}${unitList}
    ${!plots.length && !building.length && !units.length ? '<div class="card"><p class="muted">Nothing built yet. Buy a plot above to start.</p></div>' : ''}
  `;
}
