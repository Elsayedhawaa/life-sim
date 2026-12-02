/* v493/v494 — the construction company's site, drawn as a company dashboard.
   One state, rendered in two places: this tab and the Real Estate tab read the same records (b.construction,
   b.staff, b.equipment, S.propertyDev.projects), so the two views cannot show different money for the same company.
   Read-only render: no button here moves money until it is pressed.

   v494 — the card is a card, not a document. Every figure is ONE short line: the number, what it is, and the action
   beside it. Anything that explains, justifies, sources or warns lives behind a tap (the .cc-why details), so it is
   still there and still honest, and it is not standing between the player and the next move. */
import { formatMoney, getCountry } from '../data/countries.js';
import { companyBase } from '../systems/companyLifecycle.js';
import {
  ensureConstruction, siteBase, BASE_LABELS, BASE_CREWS, gearCoverage, accountBalance, companyBookCurrency, freeStaff,
  SITE_ROLES, SITE_ROLE_LABELS, CREW_SPEC, CREWS_PER_SUPERVISOR, supervisorNeed, staffCap,
  SUPPLIERS, siteGearQuote, materialsForProject, crewFormBlocker, companyStatement, reputationBand,
  staffingBrief, hireApplicant,
  bidOdds, rollTenders, TENDER_SCOPES, tenderRequirement, ASSET_TYPE_LABELS,
  companyHealth, jobHealth, yearAhead, nextActions, rollApplicants, SITE_ROLE_DUTIES,
  ownerStake, companyRunway, companyValuation, recoveryOptions, gearSalePrice, companyShortfall, companyOfferNow,
  RETENTION_RATE, PAYMENT_LAG_MONTHS
} from '../systems/companyConstruction.js';
import { gearBookNow } from '../systems/companyEquipment.js';
import { suspendedLine, BUILD_KINDS, buildKindBlocker, buildKindCost, buildCostForKind, districtLandOffers, STANDARD_PLOT, ensurePropertyDev, cityLabel, siteMargin, supermarketValuation, mixSeedFor, suspensionCost } from '../systems/propertyDev.js';
import { plotPriceFor } from '../data/propertyMarket.js';
import { moraleWord, skillWord } from '../systems/businessRoles.js';
import { getMarket, saleForDistrict, shopRentFor } from '../data/propertyMarket.js';
import { convertCurrency } from '../data/economy.js';
import { districtFactsHtml } from './propertyDevView.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const currencyName = book => (getCountry(book).currency || book);
const money = (S, b, v) => formatMoney(Math.round(Number(v) || 0), companyBookCurrency(S, b));
const monthName = m => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][(Number(m) || 1) - 1] || '';

/* The reasoning, the sources and the caveats: all of it, one tap away, never on the face of the card. */
const why = (label, html) => `<details class="cc-why" style="margin-top:6px"><summary class="muted" style="cursor:pointer">${esc(label)}</summary><div class="muted" style="margin-top:6px">${html}</div></details>`;
/* One figure on one line. */
const row = (label, valueText, strong) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:2px 0"><span>${esc(label)}</span><span class="mono" style="white-space:nowrap${strong ? ';font-weight:700' : ''}">${esc(valueText)}</span></div>`;

function projectsOf(S, biz) {
  return ((S.propertyDev && S.propertyDev.projects) || []).filter(p => p.companyId === biz.id);
}

function plotsOf(S, biz) {
  const dev = S.propertyDev || {};
  const taken = new Set((dev.projects || []).filter(p => !p.done).map(p => p.plotId));
  return (dev.plots || []).filter(p => !taken.has(p.id));
}

/* 0. WHAT TO DO NEXT — one line per way out, the button beside it, the reasoning behind the tap. */
function nextCard(S, biz) {
  const items = nextActions(S, biz);
  const ladder = recoveryOptions(S, biz);
  const gap = companyShortfall(S, biz);
  const button = it => {
    if (it.action === 'cc-topup') {
      return `<button class="btn btn-sm btn-primary" data-action="cc-topup" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`;
    }
    if (it.action === 'cc-gear') {
      return `<button class="btn btn-sm btn-primary" data-action="cc-gear" data-biz="${esc(biz.id)}" data-type="${esc(it.type)}" data-tier="standard" data-lease="0">${esc(it.label)}</button>`;
    }
    if (it.action === 'cc-bid') {
      return `<button class="btn btn-sm btn-primary" data-action="cc-bid" data-biz="${esc(biz.id)}" data-tender="${esc(it.tender)}" data-discount="${esc(String(it.discount || 0))}">${esc(it.label)}</button>`;
    }
    if (it.action === 'company-action') {
      return `<button class="btn btn-sm btn-primary" data-action="company-action" data-biz="${esc(biz.id)}" data-kind="${esc(it.kind)}" data-value="">${esc(it.label)}</button>`;
    }
    return `<button class="btn btn-sm" data-action="cc-jump" data-target="${esc(it.target || 'cc-work')}">${esc(it.label)}</button>`;
  };
  const rungButton = it => {
    const map = {
      'cc-topup': `<button class="btn btn-sm btn-primary" data-action="cc-topup" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`,
      'cc-cut-wages': `<button class="btn btn-sm" data-action="cc-cut-wages" data-biz="${esc(biz.id)}" data-percent="10">${esc(it.label)}</button>`,
      'cc-sell-gear': `<button class="btn btn-sm" data-action="cc-sell-gear" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`,
      'cc-loan': `<button class="btn btn-sm" data-action="cc-loan" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`,
      'cc-close': `<button class="btn btn-sm" data-action="cc-close" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`,
      'cc-loan-last': `<button class="btn btn-sm" data-action="cc-loan-last" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`
    };
    if (it.requirement && !it.requirement.met) return `<button class="btn btn-sm" disabled>${esc(it.label)}</button>`;
    return map[it.action] || `<button class="btn btn-sm" data-action="${esc(it.action)}" data-biz="${esc(biz.id)}">${esc(it.label)}</button>`;
  };
  if (ladder.length) {
    return `<div class="card" id="cc-next">
      <h3>What to do next</h3>
      <p>Short ${esc(money(S, biz, gap.needed))}. One of these clears it.</p>
      ${ladder.map(it => `<div style="margin-bottom:10px">
        <p class="muted">${esc(it.short || '')}</p>
        ${it.requirement ? `<p class="muted">Needs credit ${esc(String(it.requirement.need))} · yours is ${esc(String(it.requirement.have))}</p>` : ''}
        ${rungButton(it)}
      </div>`).join('')}
      ${why('What each way out costs you', ladder.map(it => `<p>${esc(it.text)}</p>`).join(''))}
    </div>`;
  }
  if (items.length) {
    return `<div class="card" id="cc-next">
      <h3>What to do next</h3>
      ${items.slice(0, 3).map(it => `<div style="margin-bottom:10px">
        <p class="muted">${esc(it.short || it.text)}</p>
        ${button(it)}
      </div>`).join('')}
      ${why('Why this is the next move', items.slice(0, 3).map(it => `<p>${esc(it.text)}</p>`).join(''))}
    </div>`;
  }
  const crews = ensureConstruction(S, biz).crews || [];
  const free = crews.filter(x => !x.projectId).length;
  const calm = !crews.length
    ? 'No crew yet. Rent a base that holds one.'
    : !free
      ? 'Every crew is on a site.'
      : 'Nothing is short. Bid for work, or build on your own plot.';
  return `<div class="card" id="cc-next">
    <h3>What to do next</h3>
    <p>${esc(calm)}</p>
    <button class="btn btn-sm btn-primary" data-action="cc-jump" data-target="${crews.length && free ? 'cc-tenders' : 'cc-crews'}">${crews.length && free ? 'See the tenders' : 'See the crews'}</button>
  </div>`;
}

/* A closed company reads as closed: the month it closed and what it cost, and nothing that looks like trading. */
function closedCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const book = companyBookCurrency(S, biz);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const closed = c.closed || null;
  const line = (c.log || []).find(l => /^Closed in /.test(l.text || ''));
  return `<div class="card" id="cc-closed">
    <h3>${esc(biz.name)} is closed</h3>
    <p>${closed ? `Closed in ${esc(monthName(closed.month))} ${esc(String(closed.year))}.` : `Closed${biz.closedYear ? ` in ${esc(monthName(biz.closedMonth))} ${esc(String(biz.closedYear))}` : ''}.`}</p>
    ${closed ? `<p class="muted">Gear sold ${esc(money(closed.gearSold))} · severance ${esc(money(closed.severancePaid))} · ${esc(money(closed.writtenOff))} written off</p>` : ''}
    ${why('The closing line', `${line ? `<p>${esc(monthName(line.month))} ${esc(String(line.year))}: ${esc(line.text)}</p>` : ''}<p>It does not trade: no staff, no account, no sites. The record keeps the closing line so the story is not lost.</p>`)}
  </div>`;
}

/* 1. THE COMPANY — the figures on six short lines, the reasoning behind the tap. */
function moneyCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const book = companyBookCurrency(S, biz);
  const st = companyStatement(S, biz);
  const rep = Math.round(Number(c.reputation) || 0);
  const health = companyHealth(S, biz);
  const exec = S.player || {};
  const traitWord = (val, high, low) => (Number(val) >= 55 ? high : low);
  const traits = [traitWord(exec.traits && exec.traits.ambition, 'ambitious', 'steady'), traitWord(exec.traits && exec.traits.reliability, 'dependable', 'unpredictable')];
  /* v518 - the gear on the card reads the same year the sale pays: gearSalePrice in the year being played */
  const gearBook = (biz.equipment?.lots || []).reduce((n, l) => n + (l.leased ? 0 : Math.round(gearBookNow(l, S) * (Number(l.condition) || 0) / 100)), 0);
  const baseBook = Math.round(companyBase(S, biz) * [0, 2, 10, 50][siteBase(biz).level] || 0);
  const brand = Math.round(Number(biz.brandValue) || 0);
  const value = accountBalance(biz) + gearBook + baseBook + brand;
  const revenue = st ? Math.round((Number(st.revenue) || 0) + (Number(st.contractIn) || 0)) : 0;
  const profit = st ? Math.round(Number(st.kept) || 0) : 0;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : null;
  const table = st ? `<table class="data-table" style="width:100%;margin:6px 0">
      <tr><td>Trading revenue</td><td style="text-align:right" class="mono">${esc(money(S, biz, st.revenue))}</td></tr>
      ${st.contractIn ? `<tr><td>Contract instalments</td><td style="text-align:right" class="mono">${esc(money(S, biz, st.contractIn))}</td></tr>` : ''}
      ${st.materials ? `<tr><td>Materials</td><td style="text-align:right" class="mono">−${esc(money(S, biz, st.materials))}</td></tr>` : ''}
      <tr><td>Wages</td><td style="text-align:right" class="mono">−${esc(money(S, biz, st.wages))}</td></tr>
      <tr><td>Base rent</td><td style="text-align:right" class="mono">−${esc(money(S, biz, st.rent))}</td></tr>
      ${st.other ? `<tr><td>Other running costs</td><td style="text-align:right" class="mono">−${esc(money(S, biz, st.other))}</td></tr>` : ''}
      ${st.tax ? `<tr><td>Tax</td><td style="text-align:right" class="mono">−${esc(money(S, biz, st.tax))}</td></tr>` : ''}
      <tr><td><strong>Kept this month</strong></td><td style="text-align:right" class="mono"><strong>${esc(money(S, biz, st.kept))}</strong></td></tr>
    </table>` : '<p>No month has closed yet. The first statement appears after the next month turns.</p>';
  const stake = ownerStake(S, biz);
  const runway = companyRunway(S, biz);
  return `<div class="card">
    <h3>${esc(biz.name)}</h3>
    <p class="muted">Construction · ${esc(biz.city || S.city || '')}${biz.foundedYear ? ` · founded ${esc(monthName(biz.foundedMonth))} ${esc(String(biz.foundedYear))}` : ''}</p>
    ${row('Value (model)', money(S, biz, value))}
    ${row('Revenue', money(S, biz, revenue))}
    ${row('Profit', `${money(S, biz, profit)}${margin == null ? '' : ` (${margin}%)`}`)}
    ${row('Debt', money(S, biz, Number(biz.debtLocal) || 0))}
    ${row('Cash', money(S, biz, accountBalance(biz)), true)}
    ${row('Health', health.word)}
    ${row('Reputation', `${rep} of 100`)}
    <p>${esc(exec.fullName || 'The owner')} runs it · ${Number(exec.age) || 0}</p>
    <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">
      <label class="muted" style="flex:1 1 100%">Amount <input type="number" id="cc-amount-${esc(biz.id)}" value="" min="1" step="1000" style="width:110px" aria-label="Amount to move"></label>
      <button class="btn btn-sm btn-primary" data-action="cc-account-in" data-biz="${esc(biz.id)}">Move in</button>
      <button class="btn btn-sm" data-action="cc-account-out" data-biz="${esc(biz.id)}">Take out</button>
    </div>
    <div style="border-top:1px solid var(--line,#ddd);margin-top:10px;padding-top:8px">
      ${row('You own', `${stake.sharePct}%`)}
      ${row('Your own cash inside', money(S, biz, stake.inside))}
      ${why('What the figures mean', `<p>Revenue, profit and debt are last month's. Cash is the company account, in ${esc(currencyName(book))}; wages, materials and gear come out of it and what the company earns goes in, and your own cash is a separate book.</p>
        <p>Health reads the account against the wages and bills it has to carry: ${esc(health.why)}.</p>
        <p>Value is a model, not a market price: ${esc(money(S, biz, accountBalance(biz)))} in the account, ${esc(money(S, biz, gearBook))} of gear at its condition, ${esc(money(S, biz, baseBook))} for fitting out the base, and ${esc(money(S, biz, brand))} of brand.</p>
        <p>Reputation is ${esc(String(rep))} of 100, ${esc(reputationBand(rep))}. He is ${esc(traits.join(' and '))}. It is how clients read the company: it tilts your chance of winning a bid, and it never stops you bidding.</p>
        <p>Your own cash inside is money you moved in and have not taken back out. It is not the company's money and it is not in your pocket. Put in ${esc(money(S, biz, stake.paidIn))}, taken out ${esc(money(S, biz, stake.takenOut))}. ${esc(runway.line)}</p>`) }
    </div>
    ${why('Last month, line by line', `${table}${st ? `<p>${esc(st.line)}</p>` : ''}${st && st.arrears ? `<p class="text-bad">Unpaid: ${esc(money(S, biz, st.arrears))} of wages and bills the account could not cover. The team has felt it.</p>` : ''}`)}
  </div>`;
}

/* 1c. SELLING AND CLOSING — three lines and the buttons; the arithmetic behind the tap. */
function exitCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const v = companyValuation(S, biz);
  const closing = recoveryOptions(S, biz).find(x => x.code === 'close');
  const sale = c.forSale;
  return `<div class="card">
    <h3>Selling and closing</h3>
    ${row('Value (model)', money(S, biz, v.value))}
    ${row('Sold for parts', money(S, biz, v.liquidation))}
    ${sale
      ? (sale.buyer
        ? `<p>${esc(sale.buyer.name)} offers ${esc(money(S, biz, companyOfferNow(S, biz, sale.buyer)))}.</p>
           <button class="btn btn-sm btn-primary" data-action="cc-sell-company" data-biz="${esc(biz.id)}">Sell to ${esc(sale.buyer.name)}</button>`
        : `<p class="muted">For sale at ${esc(money(S, biz, sale.ask))} since ${esc(monthName(sale.listedMonth))} ${esc(String(sale.listedYear))}. No buyer yet.</p>`)
      : `<button class="btn btn-sm" data-action="cc-list-sale" data-biz="${esc(biz.id)}">Put it up for sale at ${esc(money(S, biz, v.value))}</button>`}
    ${closing ? `<div style="margin-top:10px"><button class="btn btn-sm" data-action="cc-close" data-biz="${esc(biz.id)}">${esc(closing.label)}</button></div>` : ''}
    ${why('How the value is worked out', `<p>Value is the same model as the top of the page: ${esc(money(S, biz, v.goodwill))} for the profit on the books (${v.multiple ? `${v.multiple} times last month's ${money(S, biz, v.kept)}` : 'no profit last month, so nothing for goodwill'}), plus ${esc(money(S, biz, v.gear))} of gear at its condition and ${esc(money(S, biz, v.brand))} of brand. A buyer takes time, and a healthy company sells faster.</p>
      <p>Sold for parts it is worth ${esc(money(S, biz, v.liquidation))}: the gear at its used price and nothing for the name. That is plainly worse, and it is what closing gets.</p>
      ${closing ? `<p>${esc(closing.text)}</p>` : ''}`)}
  </div>`;
}

/* 1b. THE YEAR AHEAD — one line, the guess behind the tap. */
function projectionCard(S, biz) {
  const y = yearAhead(S, biz);
  return `<div class="card">
    <h3>Next twelve months</h3>
    <p>${esc(y.short)}</p>
    ${why('What the guess counts', `<p>${esc(y.line)}</p>`)}
  </div>`;
}

/* 2. WORK — the company's own sites, then the jobs it won. */
/* v497: one short line for the money in flight on a job: what is claimed, what is held back, when it is due. */
function claimLine(S, biz, j) {
  const open = (j.claims || []).filter(x => x.paidMonth == null);
  if (!open.length) return j.retentionHeld > 0 ? `<p class="muted">${esc(money(S, biz, j.retentionHeld))} held back until handover</p>` : '';
  const next = open.slice().sort((a, b) => a.dueMonth - b.dueMonth)[0];
  const held = Math.round((Number(j.retentionHeld) || 0));
  const when = `${monthName(((next.dueMonth - 1) % 12) + 1)} ${Math.floor((next.dueMonth - 1) / 12)}`;
  return `<p class="muted">${esc(money(S, biz, next.net))} due ${esc(when)}${held > 0 ? ` · ${esc(money(S, biz, held))} held` : ''}</p>`;
}

function workCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const own = projectsOf(S, biz).filter(p => !p.done);
  const jobs = (c.jobs || []).filter(j => !j.done);
  const doneJobs = (c.jobs || []).filter(j => j.done).slice(-3).reverse();
  const ownRows = own.map(p => {
    const pct = Math.round(((p.totalMonths - p.monthsLeft) / p.totalMonths) * 100);
    const crew = (c.crews || []).find(x => x.projectId === p.id);
    return `<div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between"><strong>${esc(p.name || 'Site')}</strong><span>${pct}%</span></div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <p class="muted">Your own build · ${p.monthsLeft} month${p.monthsLeft === 1 ? '' : 's'} left · ${crew ? esc(crew.name) + ' on site' : 'no crew on site'}</p>
      ${p.stalled ? `<p class="text-bad">${esc(p.suspended ? suspendedLine(S, p) : p.stalled.reason)}</p>` : ''}
      ${why('Money on this site', `<p>Received ${esc(money(S, biz, p.companyPaid || 0))} · materials ${esc(money(S, biz, p.materialsPaid || 0))}.</p>`)}
    </div>`;
  }).join('');
  const jobRows = jobs.map(j => {
    const pct = Math.round(((j.months - j.monthsLeft) / j.months) * 100);
    const crew = (c.crews || []).find(x => x.id === j.crewId);
    const jh = jobHealth(S, biz, j);
    return `<div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between"><strong>${esc(j.label)}</strong><span>${pct}%</span></div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <p class="muted">${j.area ? `${esc(String(j.area))} m² · ` : ''}${j.monthsLeft} month${j.monthsLeft === 1 ? '' : 's'} left · ${crew ? esc(crew.name) : 'no crew'} · ${esc(jh.word)}</p>
      ${claimLine(S, biz, j)}
      ${j.stalled ? `<p class="text-bad">${esc(j.stalled)}</p>` : ''}
      ${why('What this job has made', `<p>${esc(jh.why)}.</p><p>Claimed ${esc(money(S, biz, j.paid || 0))} of ${esc(money(S, biz, j.price))}.</p><p>Each month on site is a progress claim. ${Math.round(RETENTION_RATE * 100)}% of every claim is held back until handover (Egyptian public works, Law 182 of 2018, Regulation art. 93). The rest is due ${PAYMENT_LAG_MONTHS} months after the claim, which is the 60-day payment term in Law art. 45, and a client that pays past that owes financing cost at the Central Bank rate.</p>${(j.problems || []).slice(0, 3).map(p => `<p>${esc(monthName(p.month))} ${esc(String(p.year))}: ${esc(p.text)} (${esc(money(S, biz, p.cost))})</p>`).join('')}`)}

    </div>`;
  }).join('');
  const doneRows = doneJobs.map(j => `<p class="muted">${esc(j.label)} · finished ${esc(monthName(j.doneMonth))} ${esc(String(j.doneYear))} · ${esc(money(S, biz, j.price))}</p>`).join('');
  return `<div class="card" id="cc-work">
    <h3>Work on site</h3>
    ${ownRows || (jobRows ? '' : `<p class="muted">Nothing on site. ${crewStateLine(c)}</p>`)}
    ${jobRows}
    ${doneRows ? `<details><summary>Recently finished</summary>${doneRows}</details>` : ''}
  </div>`;
}


/* v495 THE SITE COPY READS THE CREWS. "Every crew is busy" was printed whenever the free-crew count was zero, so a
   company with no crews at all was told its crews were all busy. Three different states, three different sentences. */
function crewStateLine(c) {
  const crews = c.crews || [];
  const free = crews.filter(x => !x.projectId).length;
  if (!crews.length) return 'No crew is formed yet: form one below.';
  if (free > 0) return `${free} crew${free === 1 ? '' : 's'} free: bid below, or develop under Real Estate.`;
  return `Every one of the ${crews.length} crews is on a site.`;
}

/* 3. TENDERS — other people's work the company can bid for. */
function tenderCard(S, biz) {
  const c = ensureConstruction(S, biz);
  rollTenders(S, biz); /* the board is dealt for the month, so opening the tab always shows the open work */
  const now = S.year * 12 + S.month;
  const tenders = (c.tenders || []).filter(t => now <= t.closes && !t.taken);
  const avgWage = role => {
    const list = (biz.staff || []).filter(e => e.role === role).map(e => Number(e.wageLocal) || 0);
    return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
  };
  const crewMonth = avgWage('technician') + CREW_SPEC.worker * avgWage('worker');
  const rows = tenders.map(t => {
    const odds = bidOdds(S, biz, t, 0);
    const req = tenderRequirement(S, biz, t);
    const chance = Math.round(odds.chance * 100);
    const under5 = bidOdds(S, biz, t, 0.05);
    const under10 = bidOdds(S, biz, t, 0.1);
    const mat = materialsForProject(S, { country: biz.country || S.country, era: S.year, cityId: S.city, buildArea: t.area, totalMonths: t.months }, c.supplierId);
    const wages = crewMonth * t.months;
    const left = t.price - (mat ? mat.total : 0) - wages;
    const risk = mat && crewMonth
      ? `<p>Materials ${esc(money(S, biz, mat.total))} at the ${esc(String(mat.supplierLabel).toLowerCase())} and ${esc(money(S, biz, wages))} of crew wages over ${esc(String(t.months))} months: ${left >= 0 ? `${esc(money(S, biz, left))} left if it runs clean` : `${esc(money(S, biz, -left))} short even if it runs clean`}.</p>`
      : '<p>No city construction cost is on file for this market, so the materials bill cannot be quoted.</p>';
    return `<div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;gap:8px"><strong>${esc(t.label)}</strong><span class="muted">${esc(money(S, biz, t.price))}</span></div>
      <p class="muted">${esc(String(t.area))} m² · ${esc(String(t.months))} months · ${chance}% at asking</p>
      <p class="muted">${esc(req.line)}</p>
      ${!req.met ? `<button class="btn btn-sm" disabled>Bid ${esc(money(S, biz, t.price))} · ${chance}%</button>` : `<div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-sm btn-primary" data-action="cc-bid" data-biz="${esc(biz.id)}" data-tender="${esc(t.id)}" data-discount="0">Bid ${esc(money(S, biz, t.price))} · ${chance}%</button>
        <button class="btn btn-sm" data-action="cc-bid" data-biz="${esc(biz.id)}" data-tender="${esc(t.id)}" data-discount="5">5% under · ${Math.round(under5.chance * 100)}%</button>
        <button class="btn btn-sm" data-action="cc-bid" data-biz="${esc(biz.id)}" data-tender="${esc(t.id)}" data-discount="10">10% under · ${Math.round(under10.chance * 100)}%</button>
      </div>`}
      ${why('What is left after costs', risk)}
    </div>`;
  }).join('');
  const noCrew = bidOdds(S, biz, { area: 0 }, 0).crews === 0;
  const smallest = TENDER_SCOPES.slice().sort((a, b) => a.crews - b.crews)[0];
  return `<div class="card" id="cc-tenders">
    <h3>Tenders</h3>
    ${noCrew && tenders.length ? `<p class="muted">${(c.crews || []).length ? 'Every crew is on a site' : 'No crew formed yet · form one under Crews'} · smallest job takes ${smallest.crews} crew</p>` : ''}
    ${rows || `<p class="muted">No tender this month: this market has no construction cost on file.</p>`}
    ${why('How the board and the odds work', `<p>Every job is on the board whatever the company's standing. Each one states the free crews and the working gear it takes, and a job the yard cannot staff says so instead of taking a bid. ${(c.crews || []).length ? '' : 'A company with no crew has nobody to put on a job, so form one under Crews first.'}</p>
      <p>The chance is worked out from your free crews, a little from reputation, how big the job is, and how far under the asking price you bid. Undercutting wins more often and leaves less.</p>
      <p>Prices are the city's construction cost per sqm times the area. The materials line is the supplier's bill and your own payroll, before anything goes wrong. Winning lifts reputation and a bad month on a job costs it.</p>`)}
  </div>`;
}

/* 4. CREWS — named crews with named men. */
function crewCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const base = siteBase(biz);
  const blocker = crewFormBlocker(S, biz);
  const gear = gearCoverage(biz);
  const nameOf = id => (biz.staff || []).find(e => e.id === id)?.name || 'a post now empty';
  const jobName = id => {
    const job = (c.jobs || []).find(j => j.id === id);
    if (job) return job.label;
    const p = projectsOf(S, biz).find(x => x.id === id);
    return p ? (p.name || 'your own site') : null;
  };
  const crews = (c.crews || []).map(crew => {
    const where = crew.projectId ? jobName(crew.projectId) : null;
    return `<div style="margin-bottom:8px">
      <strong>${esc(crew.name)}</strong> · ${where ? `on ${esc(where)}` : 'free'}
      <p class="muted">${esc(nameOf(crew.engineerId))}, site engineer · ${(crew.workerIds || []).map(id => esc(nameOf(id))).join(', ') || 'no workers left'}</p>
      ${crew.incomplete ? '<p class="text-bad">Short of people. Fill it before it can work.</p>' : ''}
      ${!crew.projectId ? `<button class="btn btn-sm" data-action="cc-crew-disband" data-biz="${esc(biz.id)}" data-crew="${esc(crew.id)}">Break up the crew</button>` : ''}
    </div>`;
  }).join('');
  /* v495 THE GAP IN NUMBERS. The card used to name only the first failing role in a sentence, so a player reading
     "2 free workers" could not see how many he was short of, or that his engineers were counted separately. Every role
     the next crew needs is now stated with what he has and what is missing, against the same staff list the People
     card shows. */
  const staff = biz.staff || [];
  const count = role => staff.filter(e => e && e.role === role).length;
  const nextCrew = (c.crews || []).length + 1;
  const needEng = CREW_SPEC.technician, needWork = CREW_SPEC.worker, needSup = supervisorNeed(nextCrew);
  const freeEng = freeStaff(biz, 'technician').length, freeWork = freeStaff(biz, 'worker').length;
  const supHave = count('architect');
  const gapLine = (label, have, need) => `<li>${esc(label)}: ${have} free, ${need} needed${have >= need ? ' - enough' : ` - ${need - have} short`}</li>`;
  const booksLine = `${staff.length} ${staff.length === 1 ? 'person' : 'people'} on the books: ${count('architect')} supervising engineer${count('architect') === 1 ? '' : 's'}, ${count('technician')} site engineer${count('technician') === 1 ? '' : 's'}, ${count('worker')} worker${count('worker') === 1 ? '' : 's'}.`;
  return `<div class="card" id="cc-crews">
    <h3>Crews</h3>
    <p class="muted">Crews ${(c.crews || []).length} of ${base.crews} · gear covers ${gear.crews}</p>
    ${crews || '<p class="muted">No crews formed yet.</p>'}
    <p class="muted">${esc(booksLine)}</p>
    <p class="muted" style="margin-bottom:2px">The next crew needs:</p>
    <ul class="muted" style="margin:0 0 8px 18px">
      ${gapLine('Site engineers', freeEng, needEng)}
      ${gapLine('Workers', freeWork, needWork)}
      <li>Supervising engineers: ${supHave} on the books, ${needSup} needed for ${nextCrew} crew${nextCrew === 1 ? '' : 's'}${supHave >= needSup ? ' - enough' : ` - ${needSup - supHave} short`}</li>
    </ul>
    ${blocker ? (blocker.code === 'capacity' ? '' : `<p class="muted">${esc(blocker.msg)}</p>`) : `<button class="btn btn-sm btn-primary" data-action="cc-crew-form" data-biz="${esc(biz.id)}">Form a crew</button>`}
    ${why('What a crew is', `<p>Each crew is ${CREW_SPEC.technician} site engineer and ${CREW_SPEC.worker} workers, and needs one working set of tools and one machine. One supervising engineer covers ${CREWS_PER_SUPERVISOR} crews.</p>`)}
  </div>`;
}

/* 5. PEOPLE — every engineer and worker by name, what the job is, and who is asking for it. */
/* v498 THE STAFFING BRIEF. The player says how many of each role he wants and what he will spend a month; the manager
   fills it from the month's applicants and reports only what he could not fill. One line per role, one line for the
   budget, one line for each exception. */
function briefCard(S, biz) {
  const brief = staffingBrief(S, biz);
  const staff = biz.staff || [];
  const rows = SITE_ROLES.map(role => {
    const have = staff.filter(e => e.role === role).length;
    const want = brief.headcount[role] || 0;
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <span>${esc(SITE_ROLE_LABELS[role] || role)} <span class="muted">· ${want ? `${have} of ${want} on the books` : `${have} on the books, no brief set`}</span></span>
      <input type="number" min="0" step="1" value="${want}" id="cc-brief-${esc(role)}-${esc(biz.id)}" style="width:70px" aria-label="How many ${esc(SITE_ROLE_LABELS[role] || role)} the manager should keep">
    </div>`;
  }).join('');
  const exceptions = (brief.exceptions || []).map(x => `<p class="muted" style="margin:2px 0">${esc(x.text)}</p>`).join('');
  return `<div class="card" id="cc-brief">
    <h3>Staffing brief</h3>
    <p class="muted">The manager fills these roles from the month's applicants and reports only what he could not fill.</p>
    ${rows}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px">
      <span>Wage budget a month</span>
      <input type="number" min="0" step="100" value="${brief.budgetLocal || 0}" id="cc-brief-budget-${esc(biz.id)}" style="width:110px" aria-label="Monthly wage budget">
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <button class="btn btn-sm btn-primary" data-action="cc-brief" data-biz="${esc(biz.id)}" data-on="1">${brief.on ? 'Save the brief' : 'Let the manager hire'}</button>
      ${brief.on ? `<button class="btn btn-sm" data-action="cc-brief" data-biz="${esc(biz.id)}" data-on="0">Stop the manager</button>` : ''}
    </div>
    <p class="muted" style="margin-top:6px">${brief.on ? `On · hiring to the brief inside ${esc(money(S, biz, brief.budgetLocal))} a month.` : 'Off · you hire each person yourself below.'}</p>
    ${exceptions ? `<div style="margin-top:6px"><strong style="font-size:0.85rem">What the manager could not do</strong>${exceptions}</div>` : ''}
    ${why('How the brief hires', `<p>Each month the manager takes the cheapest applicant for a role that is short, while the wage budget and the base's staff limit allow. Onboarding is one month's wage out of the company account, the same as hiring by hand.</p><p>A role nobody applied for, a wage over what is left of the budget, or a full base is reported above and nothing is hired for that role. He never goes over the budget to fill a post.</p>`)}
  </div>`;
}

function peopleCard(S, biz) {
  const staff = biz.staff || [];
  const pool = rollApplicants(S, biz);
  const rows = staff.map(e => {
    const hist = (e.history || []).slice(0, 3).map(h => `${monthName(h.month)} ${h.year}: ${h.text}`).join(' · ');
    return `<div style="margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;gap:8px"><strong>${esc(e.name)}</strong><span class="muted">${esc(money(S, biz, e.wageLocal))}/mo</span></div>
      <p class="muted">${esc(SITE_ROLE_LABELS[e.role] || e.role)} · ${esc(String(Number(e.hoursPerWeek) || 40))} hours a week · ${esc(skillWord(e.skill))}, ${esc(moraleWord(e.morale))}</p>
      <button class="btn btn-sm" data-action="cc-fire" data-biz="${esc(biz.id)}" data-employee="${esc(e.id)}">Let go</button>
      ${hist ? why('What they have done here', `<p>${esc(hist)}</p>`) : ''}
    </div>`;
  }).join('');
  const openings = SITE_ROLES.map(role => {
    const inRole = staff.filter(e => e.role === role);
    const have = inRole.length;
    /* v498 — the books read in hours, not heads: two people at 30 hours are not one full post, and 40 is only the
       default for a person who has no rota of their own. */
    const hours = inRole.reduce((n, e) => n + (Number(e.hoursPerWeek) || 40), 0);
    const list = pool[role] || [];
    const applicants = list.length
      ? list.slice(0, 3).map(a => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0">
          <span class="muted">${esc(a.name)} · ${esc(skillWord(a.skill))} · ${esc(money(S, biz, a.wageLocal))}/mo</span>
          <button class="btn btn-sm" data-action="cc-hire-applicant" data-biz="${esc(biz.id)}" data-role="${esc(role)}" data-applicant="${esc(a.id)}">Hire</button>
        </div>`).join('')
      : '<p class="muted">Nobody applied for this job this month.</p>';
    return `<div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;gap:8px"><strong>${esc(SITE_ROLE_LABELS[role])}</strong><span class="muted">${have ? `${have} on the books · ${hours} hours a week` : 'nobody on the books'}</span></div>
      <p class="muted">${list.length} applicant${list.length === 1 ? '' : 's'} this month.</p>
      ${applicants}
      ${why('What the job is', `<p>${esc(SITE_ROLE_DUTIES[role] || '')}</p>`)}
    </div>`;
  }).join('');
  return `<div class="card">
    <h3>People</h3>
    ${rows || '<p class="muted">Nobody on the payroll yet.</p>'}
    ${briefCard(S, biz)}
    <h4 style="margin-top:12px">Hiring, one at a time</h4>
    ${openings}
    <p class="muted">${staff.length} of ${staffCap(biz)} places used.</p>
    ${why('What hiring costs', `<p>Onboarding is one month's wage and severance follows the country's notice rules. Both come out of the company account, not your own cash.</p>`)}
  </div>`;
}

/* 6. GEAR — individual items with condition, hours and service. */
function gearCard(S, biz) {
  const gear = gearCoverage(biz);
  const lots = biz.equipment?.lots || [];
  const item = l => {
    const hours = Math.round(Number(l.hours) || 0);
    const cond = Math.round(Number(l.condition) || 0);
    const needsService = !l.leased && !l.repairDue && (l.failed || cond < 85);
    return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${esc(ASSET_TYPE_LABELS[l.type] || l.type)} · ${esc(l.tier)} · ${cond}%${l.failed ? ' · offline' : ''}${l.repairDue ? ' · service booked' : ''}${l.leased ? ' · leased' : ''}</span>
      <span class="muted">${hours.toLocaleString('en-US')} h</span>
      ${needsService ? `<button class="btn btn-sm" data-action="cc-gear-service" data-biz="${esc(biz.id)}" data-lot="${esc(l.id)}">Service</button>` : ''}
      ${l.leased
        ? `<span class="muted" style="flex:1 1 100%">Leased, so it is not yours to sell. It goes back to the provider when the lease ends.</span>`
        : (() => {
            const price = gearSalePrice(l, S);
            const after = gearCoverage({ equipment: { lots: lots.filter(x => x.id !== l.id) } }).crews;
            const loses = after < gear.crews;
            return `<button class="btn btn-sm" data-action="cc-sell-lot" data-biz="${esc(biz.id)}" data-lot="${esc(l.id)}">Sell for ${esc(money(S, biz, price))}</button>
      <span class="muted" style="flex:1 1 100%">Pays ${esc(money(S, biz, price))} into the company account, not into your pocket.${loses ? ' A crew would have no working set left.' : ''}</span>`;
          })()}
    </div>`;
  };
  const q = (type) => {
    const buy = siteGearQuote(S, biz, type, 'standard', false);
    const lease = siteGearQuote(S, biz, type, 'standard', true);
    return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${esc(ASSET_TYPE_LABELS[type])} · buy ${esc(money(S, biz, buy?.cost || 0))} or lease ${esc(money(S, biz, lease?.monthly || 0))}/mo</span>
      <span style="display:flex;gap:6px">
        <button class="btn btn-sm" data-action="cc-gear" data-biz="${esc(biz.id)}" data-type="${type}" data-tier="standard" data-lease="0">Buy</button>
        <button class="btn btn-sm" data-action="cc-gear" data-biz="${esc(biz.id)}" data-type="${type}" data-tier="standard" data-lease="1">Lease</button>
      </span>
    </div>`;
  };
  return `<div class="card">
    <h3>Gear</h3>
    <p>Tools cover <strong>${gear.tools}</strong> crew${gear.tools === 1 ? '' : 's'} · machines cover <strong>${gear.machines}</strong> · working gear covers <strong>${gear.crews}</strong>.</p>
    ${lots.length ? lots.map(item).join('') : '<p class="muted">Nothing in the yard yet.</p>'}
    <details><summary>Buy or lease more</summary>${q('tools')}${q('machine')}</details>
    ${why('How gear wears', `<p>A crew needs one working set of tools and one machine. Gear runs about 168 hours a month on a site and 24 in the yard, wears with the hours, and is serviced or replaced. Leased gear is repaired by the provider.</p>`)}
  </div>`;
}

/* 7. SUPPLIERS */
function supplierCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const ref = materialsForProject(S, { country: S.country, era: S.year, cityId: S.city, city: S.city, buildArea: 1000, totalMonths: 10 }, c.supplierId);
  const rows = SUPPLIERS.map(s => {
    const active = c.supplierId === s.id;
    return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
      <span><strong>${esc(s.label)}</strong>${active ? ' · chosen' : ''}</span>
      <span class="muted">${esc(money(S, biz, (ref ? ref.perSqm * 1000 * ref.share : 0) * s.priceIndex))} on 1,000 m²</span>
      ${active ? '' : `<button class="btn btn-sm" data-action="cc-supplier" data-biz="${esc(biz.id)}" data-supplier="${esc(s.id)}">Choose</button>`}
    </div>`;
  }).join('');
  return `<div class="card">
    <h3>Materials supplier</h3>
    ${rows}
    ${why('What the supplier changes', `<p>Materials are ${Math.round((ref ? ref.share : 0.55) * 100)}% of the city's construction cost per sqm, an assumption rather than a measured figure. The supplier moves that bill up or down and decides how often a delivery arrives late.</p>
      ${SUPPLIERS.map(s => `<p><strong>${esc(s.label)}</strong>: ${esc(s.note)}</p>`).join('')}`)}
  </div>`;
}

/* 8. THE BASE. Every level is measurable on one line each: what it runs on site, how many staff it holds, what it
   costs to set up and what it costs a month. The level the company works from is marked, and the next one carries the
   button, so an upgrade is a number that changes, not a word that changes. */
function baseCard(S, biz) {
  const base = siteBase(biz);
  const crews = (ensureConstruction(S, biz).crews || []);
  const onSite = crews.filter(x => x.projectId).length;
  const per = companyBase(S, biz);
  const setupCost = [0, 2, 10, 50];
  const rents = [0, 0.3, 1.5, 7];
  const rows = BASE_LABELS.map((label, i) => {
    const here = i === base.level;
    const holds = BASE_CREWS[i] === 0 ? 'no crew on site' : `${BASE_CREWS[i]} crew${BASE_CREWS[i] === 1 ? '' : 's'} on site`;
    const staff = 2 + BASE_CREWS[i] * 5;
    const rent = Math.round(per * rents[i]);
    const setupLine = i === 0 ? '' : ` · setup ${money(S, biz, Math.round(per * setupCost[i]))}`;
    return `<div style="padding:4px 0;border-bottom:1px solid #EDE7DA${here ? ';font-weight:600' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <span>${here ? '✓ ' : ''}${esc(label)}</span>
        <span class="mono" style="white-space:nowrap">${rent ? `${esc(money(S, biz, rent))}/mo` : 'no rent'}</span>
      </div>
      <div class="muted" style="font-size:12px">${esc(holds)} · ${staff} staff${esc(setupLine)}</div>
    </div>`;
  }).join('');
  const next = base.level < 3 ? BASE_LABELS[base.level + 1] : null;
  /* v498: the premises review is one a month. The button used to stay live and answer with a refusal, which reads as
     an upgrade that does nothing. It is now disabled with the reason beside it, and it comes back next month. */
  const reviewedNow = Number(biz.enterprise?.officeMonth) === (Number(S.year) * 12 + Number(S.month));
  return `<div class="card">
    <h3>Base</h3>
    <p><strong>${esc(base.label)}</strong> · ${esc(money(S, biz, base.rent))}/mo · ${onSite} of ${base.crews} crew${base.crews === 1 ? '' : 's'} on site · ${crews.length} formed</p>
    ${rows}
    ${next ? `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px">
      <span class="muted">${reviewedNow ? 'Base reviewed this month · the next move opens next month' : `${esc(next)} · runs ${BASE_CREWS[base.level + 1]} crew${BASE_CREWS[base.level + 1] === 1 ? '' : 's'} on site`}</span>
      <button class="btn btn-sm btn-primary" data-action="company-action" data-biz="${esc(biz.id)}" data-kind="premises" data-value="" ${reviewedNow ? 'disabled' : ''}>Move to ${esc(next)}</button>
    </div>` : '<p class="muted">The largest base the company can rent.</p>'}
    ${why('Why the base matters', `<p>${base.crews === 0 ? 'A home office runs no crew on site: a crew needs a yard to load from, store materials in and park a machine.' : `This base runs ${base.crews} crew${base.crews === 1 ? '' : 's'} on site at once and holds up to ${staffCap(biz)} staff.`} A bigger base is what lets the company run more sites at once, and the staff cap rises with it. Every level is listed above with what it runs, what it holds, what it costs to set up and what it costs a month.</p>`)}
  </div>`;
}

/* 9. THE COMPANY LOG */
function logCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const entries = (c.log || []).slice(0, 12);
  if (!entries.length) return '';
  return `<div class="card"><h3>What happened</h3>
    ${entries.map(e => `<p class="muted">${esc(monthName(e.month))} ${esc(String(e.year))}: ${esc(e.text)}</p>`).join('')}
  </div>`;
}

/* v498 LAND AND BUILDS. He opened his construction company and found only bidding, so the direct path lives here now:
   land on offer at the market's own price, a kind of building to choose, and a build that runs on his crews. Tenders
   stay as the second path, not the only one. One line per figure; the reasoning is behind the tap. */
function landCard(S, biz) {
  const dev = ensurePropertyDev(S);
  /* v527 — a plot bought here is paid from the company account, and the Buy button is dead when the account is short. */
  const plotShort = o => Math.round(convertCurrency(Number(o.price) || 0, S.country, companyBookCurrency(S, biz), S.year)) > accountBalance(biz);
  const offers = districtLandOffers(S.country || 'egy', S.year);
  const myPlots = (dev.plots || []).filter(p => !(dev.projects || []).some(x => x.plotId === p.id && !x.done));
  const running = (dev.projects || []).filter(p => p.companyId === biz.id && !p.done);

  /* One line per district: the name and the plot price, then its basis, its source, its date and the Buy button on the
     second line, so nothing is clipped at 390px and the price is readable in one glance. */
  const offerRowList = offers.map(o => `<div style="padding:4px 0;border-bottom:1px solid #EDE7DA">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <span>${esc(o.short || o.place)}${o.cityName && o.cityName !== o.short ? ` <span class="muted">· ${esc(o.cityName)}</span>` : ''}${o.premium ? ' <span class="muted">· one listing, not a district price</span>' : ''}</span>
        <span class="mono" style="white-space:nowrap"><strong>${esc(money(S, biz, o.price))}</strong></span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span class="muted" style="font-size:11px;line-height:1.25">${esc(String(o.perPlotSqm))}/m² · ${esc(o.listings ? String(o.listings) + ' listing' + (Number(o.listings) === 1 ? '' : 's') : 'no published count of listings')} · ${esc(o.basis)}${o.lowest && o.lowest < o.perPlotSqm ? ' (charged at the median; cheapest listing ' + esc(String(o.lowest)) + ')' : ''}${saleForDistrict(o.district, S.country || 'egy', S.year) ? '' : ' · <strong>no flat sale price found for this district</strong>'} · ${esc(String(o.date || '').replace('undated, live ', 'live '))}</span>
        <button class="btn btn-sm" data-action="cc-buy-land" data-biz="${esc(biz.id)}" data-district="${esc(o.district)}" data-size="${esc(String(o.sizeSqm))}" data-floors="${esc(String(o.floors))}" data-per="${esc(String(o.perPlotSqm))}"${plotShort(o) ? ' disabled' : ''}>Buy</button>
      </div>
    </div>`);

  const plotRows = myPlots.map(p => {
    const district = p.district || null;
    /* v498 ONE LINE A KIND, AND A DEAD BUTTON WHEN IT CANNOT BE PAID FOR. The row is the kind, the total and the
       shortfall; the Build button is disabled when the company cannot pay, so it never takes a click and then refuses.
       The land-plus-build split, the kinds that cannot be priced and the smaller plot that fits all live in one tap. */
    const held = accountBalance(biz);
    const funds = held + Math.round(Number(S.money.cash) || 0);
    /* v527 — whose money builds this plot: the account that owns the plot pays for the build. A plot the company bought is
       built from the company account alone; a plot you bought as a developer is built from your own cash, paid to the
       company as its contractor. The Build buttons judge the money that will actually leave. */
    const ownPlot = p.ownerCompanyId === biz.id;
    const payerMoney = ownPlot ? held : Math.round(Number(S.money.cash) || 0);
    const notes = [];
    const blocked = [];
    /* The row has to fit one line at 390 with the Build button beside it, so the figure is compact there ("44.55M EGP")
       and the full number stays in the tap. Every kind uses the same shape, including the widest label. */
    const rowMoney = v => {
      const n = Math.round(Number(v) || 0);
      if (Math.abs(n) < 1_000_000) return money(S, biz, n);
      const code = String(money(S, biz, n)).split(' ').pop();
      const m = Math.abs(n) / 1e6;
      const s2 = (Math.round(m * 100) / 100).toFixed(2).replace(/0$/, '').replace(/\.$/, '');
      return `${n < 0 ? '−' : ''}${s2}M ${code}`;
    };
    /* At 390 the widest label plus two figures and the Build button do not fit on one line, so the mixed kind gets
       its short name in this row only: "Shops + flats". The long name stays in the tap and everywhere else. */
    const rowLabel = k => (k.id === 'mixed' ? 'Shops + flats' : k.label);
    const lines = [];
    const blockedLines = [];
    const kinds = BUILD_KINDS.map(k => {
      const blocker = buildKindBlocker(district, k.id, p.floors, S.country || 'egy', S.year, p.landPerSqm, p.city || p.cityId || S.city);
      if (blocker) { blockedLines.push({ label: rowLabel(k), text: blocker }); return ''; }
      const build = buildCostForKind(district, p.sizeSqm, p.floors, k.id, S.country || 'egy', S.year);
      const dcSm = (k.id === 'supermarket' || k.id === 'mall') ? null : siteMargin(p, getMarket(S.country || 'egy', S.year, p.cityId || p.city || S.city), p.floors, k.id);
      const devSoft = dcSm && dcSm.marginPct != null ? (dcSm.softTotal || 0) : 0;
      const devFin = dcSm && dcSm.marginPct != null ? (dcSm.financeTotal || 0) : 0;
      const allIn = build + (Number(p.landCost) || 0) + devSoft + devFin;
      /* the plot is already bought, so what the build still takes is the build, the soft costs and the finance */
      const total = build + devSoft + devFin;
      const short = total - payerMoney;
      const smaller = short > 0 ? smallerFit(district, k.id, funds, S.country || 'egy', S.year) : null;
      /* One line a kind in the tap: the kind, its margin and the total, which is the number a player acts on. The
         land-plus-build split, the per-sqm arithmetic and the sources are one tap deeper, inside the line. */
      const sm = siteMargin(p, getMarket(S.country || 'egy', S.year, p.cityId || p.city || S.city), p.floors, k.id);
      const costRow = buildKindCost(district, k.id, S.country || 'egy', S.year);
      /* v498 — a supermarket is a rent asset, and its foot reads the yield the finished building will actually earn:
         the same plan, the same units, the same rents and the same sale prices the hand-over will carry. */
      const superVal = k.id === 'supermarket'
        ? supermarketValuation({ district: p.district || null, city: p.city || p.cityId || S.city, sizeSqm: p.sizeSqm, floors: p.floors, country: S.country || 'egy', era: 2026, year: S.year, landCost: Number(p.landCost) || null, mixSeed: mixSeedFor(S, p.id, (dev.projects || []).length) })
        : null;
      const supermarketYield = superVal ? superVal.yieldPct : null;
      const marginCell = k.id === 'supermarket'
        ? (supermarketYield == null ? `<span class="muted">no yield</span>` : `<strong>${supermarketYield}% yield</strong> <span class="muted">on ${esc(String(S.year))} rent</span>`)
        : (sm.marginPct == null ? `<span class="muted">no margin</span>` : `<strong>${sm.marginPct}%</strong>`);
      const bandNote = sm.marginPct != null && sm.marginPct > 40
        ? ` Above the framework's own ordinary-street cases (14.4% on a cheap build and 15.7% on a mid build in New Cairo), because the land here is an asking price with a thin listing count: read it as an upper bound, not a target.`
        : '';
      const arithmetic = k.id === 'supermarket' && superVal && supermarketYield != null
        ? `<p class="muted">Yield ${supermarketYield}%: the building earns ${esc(money(S, biz, superVal.annualRent))} a year (${esc(money(S, biz, superVal.rentMonthly))} a month) with the ground floor trading as the store and the ${superVal.flats} floor${superVal.flats === 1 ? '' : 's'} above let as flats, against ${esc(money(S, biz, superVal.allIn))} all-in (${esc(money(S, biz, superVal.land))} land plus ${esc(money(S, biz, superVal.build))} build). A rent asset has to clear 3% a year to pay for itself and 20% is the top of anything these sources support, so that is the band. ${superVal.saleMarginPct == null ? '' : superVal.saleMarginPct > 40 ? `Selling it would ask ${esc(money(S, biz, superVal.saleValue))} against that cost, ${superVal.saleMarginPct}% over it, which is above anything the sources support, so no sale price is shown.` : `Selling it would ask ${esc(money(S, biz, superVal.saleValue))}, ${superVal.saleMarginPct}% over what it cost.`}</p>`
        : sm.marginPct == null
        ? `<p class="muted">No margin is shown because ${esc(sm.reason)}${sm.base === 'district' ? '' : ` for ${esc(cityLabel(p.city || S.city || 'this city'))}`}. The figures here are this plot's own, and the missing piece is named rather than filled with a figure from another base.</p>`
        : `<p class="muted">${sm.marginPct}% on the ${sm.base === 'district' ? 'district' : 'city'} row. Land ${esc(money(S, biz, sm.landPerPlotSqm))} a plot m²${sm.landFromRecord ? ' (what this plot was bought at)' : ''}, over ${sm.floors} ${Number(sm.floors) === 1 ? 'floor' : 'floors'} that is ${esc(money(S, biz, sm.landPerBuildable))} a buildable m². Build ${esc(money(S, biz, sm.buildPerSqm))} a m². Sale ${esc(money(S, biz, sm.salePerSqm))} a m², ${esc(sm.base === 'district' ? (sm.saleLabel || "the district's own published street asks") : 'the city new-build index')}. Soft costs ${esc(money(S, biz, sm.soft))} and finance ${esc(money(S, biz, sm.finance))} a m² come off on top, on the framework's assumptions: soft costs are 8% of revenue, finance is 22% a year over 30 months on land plus 60% of build.${bandNote}</p>`;
      const components = costRow && costRow.components
        ? `<p class="muted">${costRow.components.map(c => `${esc(c.name)}: ${c.low.toLocaleString('en-US')}-${c.high.toLocaleString('en-US')} EGP/m² (${esc(c.source)}, ${esc(c.date)})`).join(' · ')}. Both scaled to ${esc(String(S.year))} money.</p>`
        : '';
      lines.push(`<details class="why" style="border-bottom:1px solid #EDE7DA">
        <summary style="padding:4px 0"><span style="display:flex;justify-content:space-between;gap:8px"><span>${esc(rowLabel(k))} · ${marginCell}</span><span class="mono">${esc(rowMoney(total))}${short > 0 ? ` <span class="muted">· short ${esc(String(rowMoney(short)).replace(' EGP', ''))}</span>` : ''}</span></span></summary>
        <p class="muted">${esc(money(S, biz, p.landCost))} land + ${esc(money(S, biz, build))} build${devSoft + devFin > 0 ? ` + ${esc(money(S, biz, devSoft))} soft costs at hand-over + ${esc(money(S, biz, devFin))} finance interest over the build = ${esc(money(S, biz, allIn))} paid in all. Margin at start-year prices. Prices rise with the years a build takes, so a finished building can sell for more.` : ''}${smaller ? ` · ${esc(smaller.text)}` : ''}</p>
        ${arithmetic}
        ${components}
      </details>`);
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:3px 0;border-bottom:1px solid #EDE7DA">
        <span style="font-size:11px;white-space:nowrap">${esc(rowLabel(k))} · <strong class="mono">${esc(rowMoney(total))}</strong>${short > 0 ? ` <span class="muted">· short ${esc(String(rowMoney(short)).replace(' EGP', ''))}</span>` : ''}</span>
        <button class="btn btn-sm" data-action="cc-build" data-biz="${esc(biz.id)}" data-plot="${esc(p.id)}" data-kind="${esc(k.id)}" ${short > 0 ? 'disabled' : ''}>Build</button>
      </div>`;
    }).join('');
    const unbuildable = blocked.length ? `<p class="muted" style="font-size:11px">${blocked.length} kind${blocked.length === 1 ? '' : 's'} cannot be priced here · see why below</p>` : '';
    /* Only in the dead state: four rows that say "short" with a dead button need the next move on the face of the card. */
    const emptyNote = ownPlot && held <= 0 ? `<p class="muted" style="font-size:11px">The company holds 0. Move money in from your own cash, under the company card above, and the kinds it can pay for come alive.</p>` : '';
    const kindReasons = `<details class="why"><summary>What each kind makes here, and what cannot be priced</summary>
      ${lines.join('')}
      ${blockedLines.length ? `<p class="muted" style="margin-top:6px;font-size:11px;font-weight:800;letter-spacing:0.08em;color:#7D7569">WHAT CANNOT BE PRICED HERE</p>
      ${blockedLines.map(b => `<p class="muted" style="margin:2px 0"><strong>${esc(b.label)}</strong>: ${esc(b.text)}</p>`).join('')}` : ''}
      ${ownPlot && held <= 0 ? `<p class="muted">The company account is empty, so nothing can be built from it. Move money in from your own cash under the company card above, then the kinds it can pay for come alive.</p>` : ''}
      ${ownPlot && held > 0 && held < (funds) ? `<p class="muted">The company holds ${esc(money(S, biz, held))} and you hold ${esc(money(S, biz, funds - held))} outside it. Moving money in makes the bigger kinds reachable.</p>` : ''}
    </details>`;
    return `<div style="padding:6px 0;border-bottom:1px solid #EDE7DA">
      <div><strong>${esc(district || cityLabel(p.city || 'plot'))} · ${esc(String(p.sizeSqm))} m² · ${esc(String(p.floors))} ${Number(p.floors) === 1 ? 'floor' : 'floors'}, the plot's own limit</strong> · paid ${esc(money(S, biz, p.landCost))}</div>
      ${district ? districtFactsHtml(S, district, p.sizeSqm, 'plot-' + p.id) : ''}
      <p class="muted" style="margin:2px 0" data-build-payer="${ownPlot ? 'company' : 'player'}">${ownPlot
        ? `The build is paid from the company account, which holds <strong>${esc(money(S, biz, held))}</strong>: the 10% on start, then each month. Your own cash is not touched.`
        : `You bought this plot yourself as a developer, so the build is paid from your own cash, into the company as its contractor.`} The figure on each Build is what is still to pay on the build, the land is already bought.</p>
      <div style="margin-top:4px">${kinds}${emptyNote}${unbuildable}${kindReasons}</div>
    </div>`;
  }).join('');

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const suspendedHtml = p => {
    const c = suspensionCost(S, p);
    if (!c) return '';
    const held = accountBalance(biz);
    const items = c.missed.map(x => `<p class="muted" style="margin:2px 0">${esc(MON[(x.month || 1) - 1])} ${esc(String(x.year))} instalment · <span class="mono">${esc(money(S, biz, x.cash))}</span></p>`).join('');
    return `<div data-suspended="${esc(p.id)}" style="margin:2px 0 6px">
      <p class="muted" style="margin:2px 0"><strong>Suspended.</strong> The company account cannot pay, so the site is stopped: ${esc(String(c.months))} month${c.months === 1 ? '' : 's'} missed, ${esc(String(p.monthsLeft))} month${p.monthsLeft === 1 ? '' : 's'} of build still to run. To resume: <strong class="mono">${esc(money(S, biz, c.total))}</strong>, and the account holds ${esc(money(S, biz, held))}${held < c.total ? `, still short by ${esc(money(S, biz, c.total - held))}` : `. That covers it: it is taken at the next month's turn`}. Moving money in is never refused; the missed instalments are only taken once the account holds all of it.</p>
      <p class="muted" style="margin:2px 0">No further months are charged while it is suspended. Interest keeps accruing on what is already drawn: <strong class="mono">${esc(money(S, biz, c.accrued))}</strong> so far, an estimate. Nothing is taken from your own cash and nothing is lost.</p>
      <details class="why" data-panel="susp-${esc(p.id)}"><summary class="muted">What resuming takes, in order</summary>
        ${items || '<p class="muted">No instalment has fallen due yet.</p>'}
        <p class="muted" style="margin:2px 0">Interest accrued while suspended · <span class="mono">${esc(money(S, biz, c.accrued))}</span></p>
        <p class="muted" style="margin:2px 0"><strong>Total to resume</strong> · <span class="mono">${esc(money(S, biz, c.total))}</span>. The missed instalments are taken in this order, then the interest, and the build runs again. The delay is ${esc(String(c.months))} month${c.months === 1 ? '' : 's'} missed. These lines are the instalments only. The build's finance cost for the missed months is not dropped: it is charged in the last months of the build, so the interest above is an extra cost of the delay.</p>
      </details>
    </div>`;
  };
  /* A finished build held at hand-over for its soft costs is its own state: not a missed instalment, the units land once the
     soft costs are paid. It names the cost, the balance and what moving money in does. */
  const handoverHtml = p => {
    const st = p.stalled;
    if (!st || st.code !== 'handover') return '';
    const held = accountBalance(biz);
    return `<div data-handover="${esc(p.id)}" style="margin:2px 0 6px"><p class="muted" style="margin:2px 0"><strong>Built, waiting on the soft costs.</strong> The build is finished and paid, but the soft costs of <strong class="mono">${esc(money(S, biz, st.amountDue))}</strong> are due before the units can be handed over, and the account holds ${esc(money(S, biz, held))}${held < st.amountDue ? `, still short by ${esc(money(S, biz, st.amountDue - held))}. Nothing was taken. The soft costs are paid at the next month's turn once the account holds them, and then the units land` : `. That covers it. Nothing was taken yet: the soft costs are paid at the next month's turn and the units land`}. Nothing else is charged while it waits.</p></div>`;
  };
  const runningRows = running.map(p => `<p class="muted">${esc(p.name)} · ${esc(String(p.monthsLeft))} months left · ${esc(money(S, biz, p.buildCostTotal))}${p.stalled && !p.suspended && p.stalled.code !== 'handover' ? ` · <span class="text-bad">${esc(p.stalled.reason || 'stalled')}</span>` : ''}</p>${suspendedHtml(p)}${handoverHtml(p)}`).join('');

  /* A handful of districts, the ones in the company's own city and the cheap end of the sheet, with the rest behind one
     tap, so a price he can act on is not two screens down. */
  const near = offers.filter(o => !o.premium && String(o.cityName || '').toLowerCase().includes(String(biz.city || S.city || '').toLowerCase()));
  const shown = near.slice(0, 5);
  if (shown.length < 5) {
    for (const o of offers) {
      if (shown.length >= 5) break;
      if (!o.premium && !shown.includes(o)) shown.push(o);
    }
  }
  const rest = offers.filter(o => !shown.includes(o));
  const restRows = rest.map(o => `<div style="padding:3px 0;border-bottom:1px solid #EDE7DA">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <span style="font-size:12px">${esc(o.short || o.place)}${o.premium ? ' <span class="muted">· premium</span>' : ''}</span>
        <span class="mono" style="font-size:12px;white-space:nowrap">${esc(money(S, biz, o.price))}</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span class="muted" style="font-size:11px">${esc(String(o.perPlotSqm))}/m² · ${esc(o.listings ? String(o.listings) + ' listing' + (Number(o.listings) === 1 ? '' : 's') : 'no published count of listings')} · ${esc(o.basis)}${o.lowest && o.lowest < o.perPlotSqm ? ' (charged at the median; cheapest listing ' + esc(String(o.lowest)) + ')' : ''}</span>
        <button class="btn btn-sm" data-action="cc-buy-land" data-biz="${esc(biz.id)}" data-district="${esc(o.district)}" data-size="${esc(String(o.sizeSqm))}" data-floors="${esc(String(o.floors))}" data-per="${esc(String(o.perPlotSqm))}"${plotShort(o) ? ' disabled' : ''}>Buy</button>
      </div>
    </div>`).join('');
  const shownRows = shown.map(o => offerRowList[offers.indexOf(o)]).join('');
  const body = offers.length
    ? shownRows + (rest.length ? `<details class="why"><summary>All ${offers.length} districts</summary>${restRows}</details>` : '')
    : '<p class="muted">No sourced district land price in this country yet, so no plot can be priced here.</p>';

  return `<div class="card" id="cc-land">
    <h3>Land and builds</h3>
    <p class="muted" style="margin:2px 0" data-plot-payer="1">A plot bought here is paid from the company account, which holds <strong>${esc(money(S, biz, accountBalance(biz)))}</strong>. Your own cash is not touched${offers.some(plotShort) ? '; a Buy that is greyed out costs more than the account holds, so move money in first' : ''}.</p>
    ${runningRows}
    ${plotRows}
    <div style="margin-top:6px;font-size:0.7rem;letter-spacing:0.1em;font-weight:800;color:#7D7569">LAND BY DISTRICT · ${esc(String(STANDARD_PLOT.sizeSqm))} M² PLOT, ${esc(String(STANDARD_PLOT.floors))} FLOORS · ${esc(String(S.year))} MONEY</div>
    ${body}
    ${why('Where these prices come from', `<p>One land price per plot: the district's own asking price per plot m² times the plot, never multiplied by the floors. The plot size on offer here is ${esc(String(STANDARD_PLOT.sizeSqm))} m² and the build runs ${esc(String(STANDARD_PLOT.floors))} floors.</p><p>The district sheet is a 2026 asking-price sheet. In ${esc(String(S.year))} every row is that price scaled by the general price index for the year, so the plot quotes in the money of the life being played; the row still names the source and the date of the sheet it came from.</p><p>Every district row carries its own basis, source and date, and they are shown on the row. Prices marked asking are what sellers are asking, not what sold; a row with one listing is one listing, not a district price.</p><p>A district marked no flat sale price found has land listings but no sourced flat sale figure. For Ameriya and Borg El Arab the only sale ads found were single ads, too few to make a district median, so no number is shown rather than a guess. Maamura has one land listing and no flat sale source.</p><p>Smouha is two markets, and neither is an ordinary Smouha street. Smouha New and the agricultural road behind the compound are 4,500 to 5,300 a plot m² across two listings, the fringe. The villa street is one 570 m² plot at 87,719, one listing, not a district price. The sheet has no listing for an ordinary Smouha street, so no row claims one.</p><p>Build costs are the sourced all-in Egyptian bands: economy 7,000-10,200, mid 8,200-11,500, super lux 9,500-13,500, offices 9,000-16,000 per gross m². Apartments and mixed use the mid residential band, offices and shops the office band. A mall has no dated Egyptian construction figure, so it refuses rather than borrow a number. Apartments are refused where land costs more per plot m² than flats repay at any floor count a build allows here, which is Miami.</p>`)}
  </div>`;
}

/* The largest smaller plot and floor count whose land plus build fits the money the company holds, so a player who
   cannot afford this block is offered a real one instead of a dead end. */
function smallerFit(district, kindId, held, country, era) {
  for (const sizeSqm of [400, 300, 200]) {
    for (const floors of [3, 2, 1]) {
      const land = plotPriceFor(district, sizeSqm, country, era);
      const build = buildCostForKind(district, sizeSqm, floors, kindId, country, era);
      if (!land || build == null) continue;
      const total = land.total + build;
      if (total <= held) return { sizeSqm, floors, total, text: `${sizeSqm} m² at ${floors} floor${floors === 1 ? '' : 's'} is ${Math.round(total).toLocaleString('en-US')} in this year's money and fits your cash` };
    }
  }
  return null;
}

/* The company card's Site tab, in reading order: the next move, the money, work, tenders, crews, people, gear, suppliers, base, log. */
export function renderSiteTabHtml(S, biz) {
  if (!biz) return '';
  ensureConstruction(S, biz);
  if (biz.dead) return `<section class="cc-site">${closedCard(S, biz)}</section>`;
  return `<section class="cc-site">
    ${nextCard(S, biz)}
    ${moneyCard(S, biz)}
    ${projectionCard(S, biz)}
    ${exitCard(S, biz)}
    ${workCard(S, biz)}
    ${landCard(S, biz)}
    ${tenderCard(S, biz)}
    ${crewCard(S, biz)}
    ${peopleCard(S, biz)}
    ${gearCard(S, biz)}
    ${supplierCard(S, biz)}
    ${baseCard(S, biz)}
    ${logCard(S, biz)}
  </section>`;
}

/* The Real Estate tab's company section: the same records, read again, with a way into the company's own desk. */
export function renderPropertyCompaniesHtml(S) {
  const all = ((S.career && S.career.businesses) || []).filter(b => b && (b.enterprise?.sector === 'construction' || /construction|real_estate|realestate/i.test(String(b.typeId || ''))));
  const companies = all.filter(b => !b.dead);
  const closedOnes = all.filter(b => b.dead);
  if (!companies.length && !closedOnes.length) {
    return `<div class="card">
      <h3>My Companies</h3>
      <p class="muted">A construction company belongs here, with its plots, its sites and its own money.</p>
      <p class="muted">Start one under Career, Enterprises.</p>
    </div>`;
  }
  const cards = companies.map(biz => {
    ensureConstruction(S, biz);
    const base = siteBase(biz);
    const crews = (biz.construction.crews || []);
    const jobs = (biz.construction.jobs || []).filter(j => !j.done);
    const projects = projectsOf(S, biz);
    const plots = plotsOf(S, biz);
    const gear = gearCoverage(biz);
    const isSite = biz.enterprise?.sector === 'construction';
    const st = companyStatement(S, biz);
    const health = isSite ? companyHealth(S, biz) : null;
    return `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">${esc(biz.name)}</h3>
        <span class="hud-pill">${isSite ? 'Construction' : 'Property'}</span>
      </div>
      ${row('Cash', money(S, biz, accountBalance(biz)), true)}
      ${isSite ? row('Health', health.word) : ''}
      ${isSite ? row('Crews', `${crews.length} of ${base.crews} · gear ${gear.crews}`) : ''}
      ${row('On site', String(projects.filter(p => !p.done).length + jobs.length))}
      ${plots.length ? row('Plots ready', String(plots.length)) : ''}
      <button class="btn btn-sm btn-primary" data-action="open-company" data-biz="${esc(biz.id)}" data-area="${isSite ? 'site' : 'overview'}">Open the company</button>
      ${why('This company in one line', `<p>${esc(base.label)}, ${esc(money(S, biz, base.rent))} rent a month. ${st ? esc(st.line) : 'No month has closed yet.'} The same company is listed under Career, Enterprises: one record, two doors.</p>`)}
    </div>`;
  }).join('');
  const closedCards = closedOnes.map(biz => {
    const c = ensureConstruction(S, biz);
    const closed = c.closed || null;
    return `<div class="card" style="opacity:0.85">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">${esc(biz.name)}</h3>
        <span class="hud-pill">Closed</span>
      </div>
      <p class="muted">${closed ? `Closed in ${esc(monthName(closed.month))} ${esc(String(closed.year))}: ${esc(money(S, biz, closed.writtenOff))} written off.` : 'Closed.'} It does not trade.</p>
    </div>`;
  }).join('');
  return `<div class="card"><h3>My Companies</h3><p class="muted">Construction and property companies, with their own accounts.</p></div>${cards}${closedCards}`;
}
