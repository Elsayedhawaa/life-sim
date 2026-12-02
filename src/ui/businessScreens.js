/* v534 — THE BUSINESS SIDE, REBUILT.
   Text rule on every screen here: labels and figures only. No sentences, no explanations, no derivations, no headlines that
   describe the screen. One figure per fact, computed once (businessLastMonthNet for profit, businessRunway for months left,
   the engine for anything projected). One primary button per screen. Real navigation with state: the list, a business with
   four tabs, a branch that knows the tab it came from, and a projection before opening.
   Sources for every number live in code comments, never on the screen. */
import { businessLastMonthNet } from '../systems/moneyTruth.js';
import { businessRunway } from '../systems/businessGrowth.js';
import { listBranches, branchSetupCost } from '../systems/businessBranches.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { createBusiness } from '../systems/businessEngine.js';
import { launchSmallBusiness } from '../systems/careerEducationEngine.js';
import { computeBusinessMonthFull } from '../systems/businessMonthly.js';
import { techAction } from '../systems/techStartup.js';

const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (S, v) => esc(formatMoney(Math.round(Number(v) || 0), S.country));
const signed = (S, v) => `${(Number(v) || 0) < 0 ? '−' : ''}${esc(formatMoney(Math.abs(Math.round(Number(v) || 0)), S.country))}`;
/* Prices are printed to the piastre: a 10% step on a 3 EGP coffee has to move the number on screen, or the button is a lie. */
const priceText = (S, v) => `${(Number(v) || 0).toFixed(2)} ${esc(formatMoney(0, S.country).replace(/[0-9.,\s]/g, ''))}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* One word for the state of a business. */
export function businessStatusWord(S, biz) {
  if (!biz) return '';
  if (biz.dead) return 'Closed';
  if (!biz.lastPL) return 'New';
  /* The word follows the figure beside it, so the row can never say profitable over a loss. */
  return businessLastMonthNet(S, biz).net < 0 ? 'Losing' : 'Profitable';
}

/* Months of money left, and only when it is short enough to act on. */
function runwayMonths(S, biz) {
  const rw = businessRunway(S, biz);
  if (!rw.losing || rw.months === null || rw.months >= 12) return '';
  return `${rw.months} mo`;
}

/* A BUSINESS IS EVERY UNIT IT RUNS. Its row, its headline and its totals are the parent record plus every branch record, added
   once each with businessLastMonthNet. A branch never appears in the portfolio total on its own, so nothing is counted twice
   and nothing is left out. */
export function businessTotals(S, biz) {
  const recs = [biz, ...listBranches(S, biz)];
  const settled = recs.map(r => businessLastMonthNet(S, r)).filter(x => x.hasPL);
  const sum = k => settled.reduce((n, x) => n + (Number(x[k]) || 0), 0);
  return { hasPL: settled.length > 0, net: sum('net'), revenue: sum('revenue'), costs: sum('costs'), tax: sum('tax') };
}

/* Customers from the engine's own sold units last month. */
function customersOf(pl) {
  if (!Array.isArray(pl?.items)) return null;
  const n = Math.round(pl.items.reduce((a, i) => a + (Number(i.units) || 0), 0));
  return n || null;
}

/* ---------------------------------------------------------------- 1. businesses */
export function renderBusinessesScreen(S, portfolio, unmanaged = null) {
  const rows = portfolio.map(biz => {
    const net = businessTotals(S, biz);
    const left = runwayMonths(S, biz);
    const word = (unmanaged && unmanaged.has(biz.id)) ? 'Unmanaged' : businessStatusWord(S, biz);
    return `<button class="biz-row" data-action="biz-open" data-biz="${esc(biz.id)}">
      <span class="biz-row-main"><span class="biz-row-title">${esc(biz.name)}</span><span class="biz-tag">${esc(word)}</span></span>
      <span class="biz-row-money"><strong class="${(net.net || 0) < 0 ? 'text-bad' : 'text-good'}">${net.hasPL ? signed(S, net.net) : '—'}</strong>${left ? `<small>${esc(left)}</small>` : ''}</span>
    </button>`;
  }).join('');
  /* The total is the sum of the rows above it and nothing else: same function per row, added once. A branch is part of its
     parent business, not a row here, so it is not added a second time. */
  const settled = portfolio.filter(b => businessTotals(S, b).hasPL);
  const totalNet = settled.reduce((n, b) => n + businessTotals(S, b).net, 0);
  const total = settled.length
    ? `<div class="biz-total"><small>Last month, all together</small><strong class="${totalNet < 0 ? 'text-bad' : 'text-good'}">${signed(S, totalNet)}</strong></div>`
    : '';
  return `${total}<div class="biz-list">${rows || '<p class="muted">No businesses</p>'}</div>
    <div class="biz-actions"><button class="btn btn-primary" data-action="biz-desk" data-desk="start">New business</button></div>`;
}

/* ---------------------------------------------------------------- 2. a business */
const TABS = [['overview', 'Overview'], ['branches', 'Branches'], ['staff', 'Staff'], ['products', 'Products']];

/* Twelve settled months of profit, as a line. The only figure with no number printed beside it, because it is the shape of
   the year, not a value to act on. */
function sparkline(S, biz) {
  const hist = (biz.history || []).slice(-12);
  if (hist.length < 2) return '';
  const nets = hist.map(h => Number(h.net) || 0);
  const max = Math.max(...nets, 0), min = Math.min(...nets, 0);
  const span = max - min || 1;
  const w = 300, h = 44;
  const pts = nets.map((n, i) => `${Math.round((i / (nets.length - 1)) * w)},${Math.round(h - ((n - min) / span) * h)}`).join(' ');
  const zero = Math.round(h - ((0 - min) / span) * h);
  return `<svg class="biz-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Profit, last ${nets.length} months"><line x1="0" y1="${zero}" x2="${w}" y2="${zero}" class="biz-spark-zero"/><polyline points="${pts}" class="biz-spark-line"/></svg>`;
}

function overviewTab(S, biz) {
  const t = businessTotals(S, biz);
  const rw = businessRunway(S, biz);
  /* Takings minus costs minus tax is the headline profit, to the pound: the tax step is on the screen, not hidden between them.
     Profit itself is not printed a second time. */
  const cust = [biz, ...listBranches(S, biz)].reduce((n, r) => n + (customersOf(r.lastPL) || 0), 0);
  const figures = [
    ['Takings', t.hasPL ? money(S, t.revenue) : '—'],
    ['Costs', t.hasPL ? money(S, t.costs) : '—'],
    ['Tax', t.hasPL ? money(S, t.tax) : '—'],
    ['Cash', money(S, rw.equity)],
    ['Customers', cust ? cust.toLocaleString() : '—'],
  ];
  return `<div class="biz-figs">${figures.map(([k, v]) => `<div class="biz-fig"><small>${esc(k)}</small><strong>${v}</strong></div>`).join('')}</div>
    ${sparkline(S, biz)}`;
}

function branchesTab(S, biz, uiState) {
  const branches = listBranches(S, biz);
  const home = businessLastMonthNet(S, biz);
  const homeCust = customersOf(biz.lastPL);
  const homeRow = `<button class="biz-row" data-action="biz-open" data-biz="${esc(biz.id)}">
      <span class="biz-row-main"><span class="biz-row-title biz-row-title-wrap">${esc(biz.premises?.kind === 'home' ? 'Home' : (biz.city || 'Main'))}</span><span class="biz-tag">${esc(businessStatusWord(S, biz))}</span></span>
      <span class="biz-row-figs"><small>${homeCust === null ? '—' : `${homeCust.toLocaleString()} customers`}</small><small class="${(home.net || 0) < 0 ? 'text-bad' : 'text-good'}">profit ${home.hasPL ? signed(S, home.net) : '—'}</small></span>
    </button>`;
  const rows = branches.map(br => {
    const net = businessLastMonthNet(S, br);
    const cust = customersOf(br.lastPL);
    const word = br.dead ? 'Closed' : (br.manager ? businessStatusWord(S, br) : 'Unmanaged');
    return `<button class="biz-row" data-action="biz-branch" data-biz="${esc(biz.id)}" data-branch="${esc(br.id)}">
      <span class="biz-row-main"><span class="biz-row-title biz-row-title-wrap">${esc(br.name)}</span><span class="biz-tag">${esc(word)}</span></span>
      <span class="biz-row-figs"><small>${cust === null ? '—' : `${cust.toLocaleString()} customers`}</small><small class="${(net.net || 0) < 0 ? 'text-bad' : 'text-good'}">profit ${net.hasPL ? signed(S, net.net) : '—'}</small></span>
    </button>`;
  }).join('');
  /* Add branch: the city and what it costs, chosen here. The price is branchSetupCost, the same function the opening charges. */
  const cities = uiState && uiState.bizAddBranch
    ? `<div class="biz-picks">${(getCountry(biz.country || S.country).cities || []).map(c => `<button class="btn btn-sm" data-action="biz-branch-open" data-biz="${esc(biz.id)}" data-city="${esc(c)}" data-branch-type="shop">${esc(c)} · ${money(S, branchSetupCost(S, biz, c)?.setupCost ?? 0)}</button>`).join('')}</div>`
    : '';
  return `${homeRow}${rows}${cities}`;
}

function staffTab(S, biz) {
  /* One person per block: the name owns its own line, the role and the place sit under it with the wage, and the Fire button
     sits on that second line. A name can never be squeezed to a column of single letters. */
  const place = (rec) => (rec.isBranch ? rec.name : (rec.premises?.kind === 'home' ? 'Home' : (rec.city || 'Main')));
  const people = [{ rec: biz, list: biz.staff || [] }, ...listBranches(S, biz).map(br => ({ rec: br, list: br.staff || [] }))];
  const rows = people.flatMap(({ rec, list }) => list.map(e => `<div class="biz-person">
      <div class="biz-person-name">${esc(e.name)}</div>
      <div class="biz-person-meta"><span class="biz-person-role">${esc(e.role || '')}</span><span class="biz-person-place">${esc(place(rec))}</span><span class="mono">${money(S, e.wageLocal || 0)}</span><button class="btn btn-sm" data-action="biz-fire" data-biz="${esc(rec.id)}" data-staff="${esc(e.id)}">Fire</button></div>
    </div>`)).join('');
  const roles = [...new Set((biz.lastPL?.items || []).map(i => i.role).filter(Boolean))];
  const hires = roles.length
    ? `<div class="biz-picks">${roles.map(r => `<button class="btn btn-sm" data-action="biz-hire" data-biz="${esc(biz.id)}" data-role="${esc(r)}" data-tier="mid">Hire ${esc(r)}</button>`).join('')}</div>`
    : '';
  return `<div class="biz-people">${rows || '<p class="muted">No staff</p>'}</div>${hires}`;
}

function productsTab(S, biz) {
  /* The price shown is the one on the product list now (what the buttons change), the units are last month's sales. */
  const sold = biz.lastPL?.items || [];
  const catalog = biz.catalog?.items || [];
  const items = catalog.length
    ? catalog.map(c => ({ ...c, units: sold.find(x => (x.id || x.itemId) === c.id)?.units }))
    : sold;
  const rows = items.map(i => {
    const id = i.id || i.itemId;
    return `<div class="biz-line"><span class="biz-line-label">${esc(i.label || i.name || '')}</span><span class="biz-line-value mono">${priceText(S, i.price || 0)}</span><span class="biz-line-value mono">${i.units === undefined ? '—' : `${Math.round(i.units).toLocaleString()} sold`}</span>
      ${biz.catalog?.items?.length ? `<span class="biz-line-btns"><button class="btn btn-sm" data-action="catalog-choice" data-biz="${esc(biz.id)}" data-kind="price" data-item="${esc(id)}" data-value="down">−10%</button><button class="btn btn-sm" data-action="catalog-choice" data-biz="${esc(biz.id)}" data-kind="price" data-item="${esc(id)}" data-value="up">+10%</button></span>` : ''}</div>`;
  }).join('');
  return `<div class="biz-pl">${rows || '<p class="muted">No products</p>'}</div>`;
}

export function renderBusinessHomeScreen(S, biz, tab = 'overview', uiState = null) {
  const net = businessTotals(S, biz);
  const pl = biz.lastPL || null;
  const monthLabel = pl ? `${MONTHS[(pl.month || 1) - 1]} ${pl.year}` : '';
  const body = tab === 'branches' ? branchesTab(S, biz, uiState)
    : tab === 'staff' ? staffTab(S, biz)
      : tab === 'products' ? productsTab(S, biz)
        : overviewTab(S, biz);
  /* One primary button, and it is the one that changes the next month's money. */
  /* One primary button per tab, and it acts in the tab: add a branch, hire, or set prices. */
  const primary = tab === 'branches' ? `<button class="btn btn-primary" data-action="biz-add-branch">Add branch</button>`
    : tab === 'staff' ? `<button class="btn btn-primary" data-action="biz-more" data-area="team">Hire manager</button>`
      : tab === 'products' ? `<button class="btn btn-primary" data-action="biz-more" data-area="products">Product list</button>`
        : `<button class="btn btn-primary" data-action="biz-more" data-area="money">Costs</button>`;
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-back">‹ Businesses</button><h3>${esc(biz.name)}</h3></div>
    <div class="biz-headline"><small>Profit${monthLabel ? `, ${esc(monthLabel)}` : ''}</small><strong class="${(net.net || 0) < 0 ? 'text-bad' : 'text-good'}">${net.hasPL ? signed(S, net.net) : '—'}</strong></div>
    <nav class="biz-tabs" aria-label="Business">${TABS.map(([id, label]) => `<button class="${tab === id ? 'active' : ''}" aria-pressed="${tab === id}" data-action="biz-tab" data-area="${id}">${label}</button>`).join('')}</nav>
    ${body}
    <div class="biz-actions">${primary}<button class="btn btn-sm" data-action="biz-more" data-area="money">More</button></div>
  </div>`;
}

/* ---------------------------------------------------------------- 3. a branch */
export function renderBranchScreen(S, parent, branch) {
  const net = businessLastMonthNet(S, branch);
  const pl = branch.lastPL || null;
  const rw = businessRunway(S, branch);
  const staff = (branch.staff || []).length;
  const cust = customersOf(pl);
  const rows = [
    ['Status', branch.dead ? 'Closed' : (branch.manager ? 'Managed' : 'Unmanaged')],
    ['Where', `${esc(branch.city || '')}${branch.premises?.label ? ` · ${esc(branch.premises.label)}` : ''}`],
    ['Rent', money(S, pl?.rent ?? branch.premises?.monthlyRentLocal ?? 0)],
    ['Staff', `${staff}`],
    ['Customers', cust === null ? '—' : cust.toLocaleString()],
    ['Profit', net.hasPL ? signed(S, net.net) : '—'],
    ['Cash', money(S, rw.equity)],
    ['Runway', rw.losing && rw.months !== null ? `${rw.months} mo` : '—'],
  ].map(([k, v]) => `<div class="biz-line"><span class="biz-line-label">${esc(k)}</span><span class="biz-line-value">${v}</span></div>`).join('');
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-branch-back">‹ ${esc(parent.name)}</button><h3>${esc(branch.name)}</h3></div>
    <div class="biz-pl">${rows}</div>
    <div class="biz-actions"><button class="btn btn-primary" data-action="biz-more" data-area="operations">Move</button></div>
  </div>`;
}

/* ---------------------------------------------------------------- 4. before you open */
export function projectBusiness(S, typeId, opts = {}) {
  let clone, made, biz;
  const attempts = opts.mode
    ? [{ mode: opts.mode, runBy: opts.runBy || 'self' }]
    : [{ mode: 'full_time', runBy: 'self' }, { mode: 'part_time', runBy: 'self' }, { mode: 'full_time', runBy: 'manager' }];
  for (const a of attempts) {
    try { clone = structuredClone(S); } catch (_) { return null; }
    clone.career = clone.career || {};
    clone.career.businesses = [];
    clone.career.business = null;
    made = launchSmallBusiness(clone, typeId, 'Projection', a) || createBusiness(clone, typeId, 'Projection', a);
    if (made && made.ok !== false) { biz = (clone.career.businesses || []).slice(-1)[0]; if (biz) { opts = { ...opts, ...a }; break; } }
  }
  if (!biz) return null;
  if (biz.tech && !biz.tech.niche) { try { techAction(clone, biz, 'niche', 'saas'); } catch (_) {} }
  let pl = null, firstEarningMonth = null;
  for (let i = 1; i <= 36; i++) {
    clone.month = (clone.month || 1) + 1;
    if (clone.month > 12) { clone.month = 1; clone.year = (clone.year || 2000) + 1; }
    if (biz.tech && biz.tech.stage === 'ready') { try { techAction(clone, biz, 'release'); } catch (_) {} }
    const monthPl = computeBusinessMonthFull(clone, biz);
    if (!monthPl) continue;
    pl = monthPl;
    if (firstEarningMonth === null && (Number(monthPl.revenue) || 0) > 0) { firstEarningMonth = i; break; }
  }
  if (!pl) return null;
  const setup = Math.max(0, Number(biz.capitalInvested) || 0);
  if (firstEarningMonth === null) return { cannotEarn: true, setup, stage: biz.tech ? biz.tech.stage : (biz.enterprise ? biz.enterprise.stage : null) };
  const net = Number(pl.net) || 0;
  return {
    revenue: Number(pl.revenue) || 0, rent: Number(pl.rent) || 0, wages: (Number(pl.wages) || 0) + (Number(pl.manager) || 0),
    other: Number(pl.other) || 0, tax: Number(pl.tax) || 0, net, setup, firstEarningMonth,
    monthsToZero: net < 0 && setup > 0 ? Math.floor(setup / Math.abs(net)) : null,
    mode: opts.mode || 'full_time', runBy: opts.runBy || 'self',
  };
}

export function renderBusinessPlanScreen(S, bp) {
  const p = projectBusiness(S, bp.id);
  const f = v => money(S, v);
  const back = `<button class="btn btn-sm" data-action="biz-back">‹ Businesses</button>`;
  const head = `<div class="biz-home-head">${back}<h3>${esc(bp.label || bp.id)}</h3></div>`;
  if (!p) return `<div class="biz-home">${head}<div class="biz-pl"><div class="biz-line"><span class="biz-line-label">Projection</span><span class="biz-line-value">—</span></div></div></div>`;
  if (p.cannotEarn) return `<div class="biz-home">${head}<div class="biz-pl">
    <div class="biz-line"><span class="biz-line-label">Month 36</span><span class="biz-line-value">${esc(p.stage || '—')}</span></div>
    <div class="biz-line"><span class="biz-line-label">Takings</span><span class="biz-line-value mono">0 EGP</span></div>
    <div class="biz-line"><span class="biz-line-label">To open</span><span class="biz-line-value mono">${f(p.setup)}</span></div></div></div>`;
  const months = p.monthsToZero;
  const rows = [
    ['Month', String(p.firstEarningMonth)],
    ['Takings', f(p.revenue)],
    ['Rent', f(p.rent)],
    ['Wages', f(p.wages)],
    ['Other', f(p.other + p.tax)],
    ['Profit', signed(S, p.net)],
    ['To open', f(p.setup)],
    ['Runway', months === null ? '—' : (months > 600 ? '50+ yr' : `${months} mo`)],
  ].map(([k, v]) => `<div class="biz-line"><span class="biz-line-label">${esc(k)}</span><span class="biz-line-value mono">${v}</span></div>`).join('');
  return `<div class="biz-home">${head}<div class="biz-pl">${rows}</div></div>`;
}
