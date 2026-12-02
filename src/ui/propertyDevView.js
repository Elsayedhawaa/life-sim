/* v492 Phase A slice: the Real Estate tab's Develop section.
   Buy a plot, start one apartment block, watch the months and the instalments, and rent or sell the finished units.
   Read-only render: no button here moves money until it is pressed. */
import { getCountry, formatMoney } from '../data/countries.js';
import { getMarket, constructionFor } from '../data/propertyMarket.js';
import { ensurePropertyDev, propertyDevSummary, buildCostTotal, plotPrice, landPricePerSqm, buildMonths, bedLabel } from '../systems/propertyDev.js';
import { propertyCompanies, isConstructionCompany, projectBlocker, siteBase } from '../systems/companyConstruction.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const money = (S, v) => (typeof v === 'number' ? formatMoney(v, S.country) : '—');

/* The one sentence that quotes a price for the plot the form currently describes. The form and the buy action both
   read it, so the number on screen is the number that will leave the account. */
export function devQuoteText(S, market, sizeSqm, floors) {
  const price = market ? plotPrice(market, sizeSqm) : null;
  const buildable = (sizeSqm * floors).toLocaleString('en-US');
  const held = market && market.held ? ' No sourced price after ' + market.heldAt + ', held at the ' + market.heldAt + ' figure.' : '';
  return 'A ' + sizeSqm + ' m² plot with ' + floors + (floors === 1 ? ' floor' : ' floors') + ' is ' + buildable +
    ' m² buildable, so it costs ' + money(S, price) + '.' + held;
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
  const build = market ? buildCostTotal(market, size, floors) : null;
  const construction = market ? constructionFor(market) : null;

  /* Three ways this card can read: a price, a market that refuses in words, or no land figure at all. */
  let buy;
  if (market && market.buildRefused) {
    buy = `<div class="card"><h3>Build in ${esc(getCountry(S.country).name)}</h3><p class="muted">${esc(market.buildRefused)}</p></div>`;
  } else if (market && land == null) {
    buy = `<div class="card"><h3>Buy a plot</h3><p class="muted">No sourced land price for ${esc(city)} in ${esc(S.year)}, so a project cannot be priced here.${market.landNote ? ' ' + esc(market.landNote) : ''}</p></div>`;
  } else if (market && !construction) {
    buy = `<div class="card"><h3>Build in ${esc(city)}</h3><p class="muted">No construction cost for ${esc(city)} yet, so a build cannot be priced here. The country figure does not stand in for a city that has none.</p></div>`;
  } else if (market) {
    buy = `<div class="card">
        <h3>Buy a plot in ${esc(city)}</h3>
        <p class="muted">Land is charged per buildable sqm, not per plot: the footprint is multiplied by the floors,
          at ${money(S, landPricePerSqm(market))} a plot sqm. <span id="dev-quote">${devQuoteText(S, market, size, floors)}</span></p>
        <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted">Plot m² <input type="number" id="dev-size" value="${size}" min="100" step="50" style="width:90px"></label>
          <label class="muted">Floors <input type="number" id="dev-floors" value="${floors}" min="1" max="40" style="width:70px"></label>
          <button class="btn btn-primary btn-sm" data-action="dev-buy-plot">Buy plot</button>
        </div>
        <p class="muted" style="margin-top:6px">A build takes ${buildMonths(floors)} months (six plus one per floor, an estimate). Construction is ${money(S, build)} at ${money(S, construction.perSqm)} per sqm${construction.range ? ` (band ${money(S, construction.range.low)} to ${money(S, construction.range.high)})` : ''}, paid 10% on start and the rest in monthly instalments.</p>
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
          <span>${esc(p.sizeSqm)} m², ${esc(p.floors)} floors in ${esc(p.city || city)} · paid ${money(S, p.landCost)}</span>
          <button class="btn btn-sm ${builders.length ? '' : 'btn-primary'}" data-action="dev-start" data-id="${esc(p.id)}">Build with a contractor</button>
        </div>
        ${options}
      </div>`;
    }).join('')}</div>` : '';

  const building = dev.projects.filter(p => !p.done);
  const buildingList = building.length ? `<div class="card"><h3>Under construction (${building.length})</h3>
    ${building.map(p => {
      const pct = Math.round(((p.totalMonths - p.monthsLeft) / p.totalMonths) * 100);
      const stall = p.stalled ? `<p style="color:var(--warn-ink,#B67D1E)">Stalled: ${esc(p.stalled.reason)}. Amount due ${money(S, p.stalled.amountDue)}, short ${money(S, p.stalled.shortfall)}. The build waits until the cash is there.</p>` : '';
      return `<div style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between"><strong>${esc(p.name || 'Apartment block, ' + (p.city || city))}</strong><span>${pct}%</span></div>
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
  const unitLine = u => {
    const floorText = u.floor === 1 ? 'ground floor' : 'floor ' + (u.floor ?? '—');
    if (u.commercial) {
      const kind = u.kind === 'office' ? 'Office' : 'Shop';
      /* v498: a commercial unit with a sourced rent and sale is let and sold like any other unit; one without says so */
      if (!(u.monthlyRent > 0) || !(u.salePrice > 0)) {
        return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span>${kind} ${esc(u.number)} · ${esc(u.sizeSqm)} m² · ${floorText} · no sourced rent or sale price, so it is not let or sold</span>
        </div>`;
      }
      return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span>${kind} ${esc(u.number)} · ${esc(u.sizeSqm)} m² · ${floorText} · ${u.rented ? 'rented' : 'vacant'}</span>
        <span class="muted">${money(S, u.monthlyRent)}/mo${u.shopRentFallback ? ' (city pair)' : ''} · sell ${money(S, u.salePrice)}${u.shopSaleFallback ? ' (city pair)' : ''}</span>
        <span style="display:flex;gap:6px">
          <button class="btn btn-sm" data-action="dev-rent" data-id="${esc(u.id)}" ${u.rented ? 'disabled' : ''}>Rent</button>
          <button class="btn btn-sm" data-action="dev-sell" data-id="${esc(u.id)}">Sell</button>
        </span>
      </div>`;
    }
    const status = u.rented ? 'rented' : 'vacant';
    return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>Apt ${esc(u.number)} · ${bedLabel(u.sizeSqm)} · ${esc(u.sizeSqm)} m² · ${floorText} · ${status}</span>
      <span class="muted">${money(S, u.monthlyRent)}/mo · sell ${money(S, u.salePrice)}</span>
      <span style="display:flex;gap:6px">
        <button class="btn btn-sm" data-action="dev-rent" data-id="${esc(u.id)}" ${u.rented ? 'disabled' : ''}>Rent</button>
        <button class="btn btn-sm" data-action="dev-sell" data-id="${esc(u.id)}">Sell</button>
      </span>
    </div>`;
  };
  const unitList = units.length ? `<div class="card"><h3>Your units (${units.length})</h3>
    <p class="muted">${summary.rented} rented, ${money(S, summary.monthlyRent)} a month coming in. Rent is on the resale market; the sale price is the new-build price in this city.</p>
    <details class="why"><summary>Where a shop's rent and sale price come from</summary><p>A ground-floor shop is let and sold on the district's own retail asking pair. Where the district has no retail row, the city pair stands in and the unit says "city pair" beside the figure, so a city number is never shown as a district one. A district with neither shows the refusal line instead of a number.</p><p>Smouha's 839 a m² a month is the median of 18 main-street shop ads, and a shop inside a residential block lets for less than a main-street shop in practice. The card uses the sourced figure rather than applying a discount nobody measured; read an in-block shop as below that median.</p><p>Rents and sale prices are asking prices, not achieved ones, and the sale side for Alexandria is the city pair.</p></details>
    ${[...new Set(units.map(u => u.projectName || ''))].map(pn => {
      const group = units.filter(u => (u.projectName || '') === pn);
      const shops = group.filter(u => u.kind === 'shop' || u.kind === 'office').length;
      const flats = group.length - shops;
      /* The mix is the design, not a fault: a residential build puts shops on the ground floor and flats above. The
         line says so, so four unpriced shops read as the ground floor rather than four broken units. */
      const mix = shops && flats ? ` · ${shops} shop${shops === 1 ? '' : 's'} on the ground floor, ${flats} flat${flats === 1 ? '' : 's'} above`
        : shops ? ` · ${shops} commercial unit${shops === 1 ? '' : 's'}` : ` · ${flats} flat${flats === 1 ? '' : 's'}`;
      return (pn ? `<p class="muted" style="margin:8px 0 2px"><strong>${esc(pn)}</strong>${esc(mix)}</p>` : '') + group.map(unitLine).join('');
    }).join('')}</div>` : '';

  return `
    <div class="card">
      <h3>Develop</h3>
      <p class="muted">Buy land, choose what goes on it, then rent or sell what you built. Land and prices are the sourced figures for ${esc(city)} in ${esc(S.year)}.</p>
    </div>
    ${buy}${plotList}${buildingList}${unitList}
    ${!plots.length && !building.length && !units.length ? '<div class="card"><p class="muted">Nothing built yet. Buy a plot above to start.</p></div>' : ''}
  `;
}
