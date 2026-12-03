/* v533 — THE BUSINESS SCREENS.
   Four screens, and nothing else on them:
     1. Your businesses  — one row per business: what it makes or loses a month, how many months of capital it has left.
     2. A business       — last month's profit at the top, the lines that add up to it under it, its branches as rows.
     3. A branch         — where it is, rent, staff, customers, profit, months left, and what it can do next.
     4. Before opening   — what it would make in that place, and how many months it survives a bad start.
   The rule at the top of the business views in views.js holds here: every line tells him about his own money, his own hours,
   or what happens next, or it is deleted. Every figure comes from the one function that owns it — businessLastMonthNet for
   profit, businessRunwayText for months left, the engine itself (computeBusinessMonthFull on a throwaway copy of the save) for
   the projection before opening. Nothing here invents a number. */
import { businessLastMonthNet } from '../systems/moneyTruth.js';
import { businessRunwayText } from '../systems/businessGrowth.js';
import { listBranches } from '../systems/businessBranches.js';
import { formatMoney } from '../data/countries.js';
import { BUSINESS_FULL_TIME_HOURS, BUSINESS_PART_TIME_HOURS, createBusiness } from '../systems/businessEngine.js';
import { launchSmallBusiness } from '../systems/careerEducationEngine.js';
import { computeBusinessMonthFull } from '../systems/businessMonthly.js';
import { businessCostLines } from '../systems/businessCostLines.js';
import { techAction } from '../systems/techStartup.js';

const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (S, v) => esc(formatMoney(Math.round(Number(v) || 0), S.country));
const signed = (S, v) => `${(Number(v) || 0) < 0 ? '−' : ''}${esc(formatMoney(Math.abs(Math.round(Number(v) || 0)), S.country))}`;
/* A cost line with nothing in it prints 0, never "−0". */
const neg = (S, v) => (Math.round(Number(v) || 0) === 0 ? esc(formatMoney(0, S.country)) : `−${esc(formatMoney(Math.abs(Math.round(Number(v) || 0)), S.country))}`);

/* One runway sentence for the business screen and the branch screen. The countdown is the six-month average loss, and it says
   "on average" because the headline above it is last month's actual loss: two different numbers, each labelled, never one
   pretending to be the other. */
function runwaySentence(S, rw, quietWhenProfitable = false) {
  if (!rw.long) return quietWhenProfitable ? '' : `<p class="biz-left">Not losing money.</p>`;
  const avg = esc(formatMoney(Math.round(rw.lossPerMonth || 0), S.country));
  const bank = esc(formatMoney(Math.round(rw.equity || 0), S.country));
  const head = rw.months === null
    ? 'No countdown'
    : (rw.months > 120 ? `About ${Math.round(rw.months / 12)} years of money left` : `About ${rw.months} month${rw.months === 1 ? '' : 's'} of money left`);
  return `<p class="biz-left ${rw.months !== null && rw.months <= 6 ? 'text-bad' : ''}">${head}. It has been losing about ${avg} a month on average, against ${bank} in the bank.</p>`;
}

/* The one sentence a business row owes: what it made last month, and how long it lasts at that rate. */
function standingLine(S, biz) {
  const net = businessLastMonthNet(S, biz);
  const rw = businessRunwayText(S, biz);
  /* The figure leads and the words follow: a row is read at a glance, and "Loses 1,288 EGP a month" beside the name left no room
     for the name itself. */
  const profit = net.hasPL ? signed(S, net.net) : 'No month yet';
  const left = rw.long
    ? (rw.months === null ? '' : (rw.months > 120 ? `${Math.round(rw.months / 12)} years of money left` : `${rw.months} month${rw.months === 1 ? '' : 's'} left`))
    : '';
  const detail = net.hasPL ? (left || 'profit last month') : '';
  return { profit, left, detail, net, rw };
}

/* ---------------------------------------------------------------- 1. the list */
/* ONE LIST, EVERY BUSINESS. The rows are the whole portfolio — a venture, a staged company and a branch each get a row —
   and the total underneath is the sum of those rows and nothing else, so the reader can add the rows up and land on it.
   The total prints takings, costs, tax and what is kept as four lines: a net figure with no tax line beside it is a number
   he cannot check. A business with no settled month is named in the note rather than silently left out of the sum. */
export function renderBusinessesScreen(S, portfolio, totals = null) {
  const listed = (portfolio || []).filter(b => b && !b.dead);
  const parentName = new Map();
  for (const b of listed) {
    if (b.isBranch) continue;
    for (const br of listBranches(S, b)) parentName.set(br.id, b.name);
  }
  const rows = listed.map(biz => {
    const st = standingLine(S, biz);
    const branches = biz.isBranch ? [] : listBranches(S, biz);
    /* "Cairo · Home + 1 branch": the shop's own place first, then the branches, so a home shop with a branch never reads as a
       branch at home. A branch row names the business it belongs to, so a row is never an orphan with no owner. */
    const place = biz.premises && biz.premises.kind === 'home' ? 'Home' : (biz.premises?.district || biz.premises?.label || '');
    const where = biz.isBranch
      ? [biz.city || '', place, `part of ${parentName.get(biz.id) || 'another business'}`].filter(Boolean).join(' · ')
      : [biz.city || '', place, branches.length ? `${branches.length} branch${branches.length === 1 ? '' : 'es'}` : ''].filter(Boolean).join(' · ');
    const open = biz.isBranch
      ? `data-action="biz-branch" data-biz="${esc(biz.parentBusinessId || '')}" data-branch="${esc(biz.id)}"`
      : `data-action="biz-open" data-biz="${esc(biz.id)}"`;
    return `<button class="biz-row${biz.isBranch ? ' biz-row-branch' : ''}" ${open}>
      <span class="biz-row-name"><span class="biz-row-title">${esc(biz.name)}</span><small>${esc(where)}</small></span>
      <span class="biz-row-money"><strong class="${(st.net.net || 0) < 0 ? 'text-bad' : 'text-good'}">${st.profit}</strong>${st.detail ? `<small>${esc(st.detail)}</small>` : ''}</span>
    </button>`;
  }).join('');
  /* The total is read off the same rows above it, through the same standingLine, so it cannot drift from them. */
  const settled = listed.map(biz => standingLine(S, biz)).filter(st => st.net.hasPL);
  const sum = settled.reduce((t, st) => ({
    revenue: t.revenue + (st.net.revenue || 0),
    costs: t.costs + (st.net.costs || 0),
    tax: t.tax + (st.net.tax || 0),
    net: t.net + (st.net.net || 0)
  }), { revenue: 0, costs: 0, tax: 0, net: 0 });
  const quiet = listed.length - settled.length;
  const line = (label, value, cls = '') => `<div class="biz-line${cls}"><span class="biz-line-label">${esc(label)}</span><span class="biz-line-value mono ${value < 0 ? 'text-bad' : ''}">${signed(S, value)}</span></div>`;
  const totalBlock = settled.length
    ? `<div class="biz-pl">${line('Takings', sum.revenue)}${line('Costs', -sum.costs)}${line('Tax', -sum.tax)}${line('What you keep', sum.net, ' biz-line-total')}</div>
      <p class="biz-left">Last month, ${settled.length} business${settled.length === 1 ? '' : 'es'} together${quiet > 0 ? `, ${quiet} with no month settled yet` : ''}. ${settled.length === 1 ? 'That is the row above.' : `That is the ${settled.length} rows above added up.`}</p>`
    : (listed.length ? '<p class="biz-left">No month settled yet. The first profit-and-loss lands when this month ends.</p>' : '');
  return `<div class="biz-list">${rows || '<p class="muted">No businesses yet.</p>'}</div>${totalBlock}`;
}

/* ---------------------------------------------------------------- 2. a business */
export function renderBusinessHomeScreen(S, biz) {
  const net = businessLastMonthNet(S, biz);
  const pl = biz.lastPL || null;
  const rw = businessRunwayText(S, biz);
  const branches = listBranches(S, biz);
  const staffCount = (biz.staff || []).length;

  /* The lines that add up to the profit, in the order the month runs: what came in, then what went out. Each line is one
     figure from the settled month; the total is businessLastMonthNet, the same number the list row prints. */
  /* Rows, not a table: a table's minimum width is what pushes the money off the right edge of a 390 phone. */
  const line = (label, value, note = '') => `<div class="biz-line"><span class="biz-line-label">${esc(label)}${note ? ` <small class="muted">${esc(note)}</small>` : ''}</span><span class="biz-line-value mono">${value}</span></div>`;
  /* Every cost is its own line, named. A single "other costs" line is a number he cannot check and cannot act on:
     the goods he sold and each bill he pays are printed one by one, so a month that goes wrong says which line did it.
     A business that still carries the old lump (a venture without a catalogue) prints that lump as its own line until
     it moves onto the same bills. */
  /* The cost rows are the settlement's own list (businessCostLines): one function owns the total, so the rows here
     add up to the number the wallet moved. A saving prints with a plus, because it is money the month gave back. */
  const costValue = a => (a < 0 ? `+${esc(formatMoney(Math.abs(a), S.country))}` : neg(S, a));
  const costDetail = id => id === 'rent' ? (biz.premises?.label || (biz.premises?.kind === 'home' ? 'run from home' : ''))
    : id === 'wages' ? `${staffCount} staff${pl?.manager ? ' + manager' : ''}` : '';
  /* v554 — WHERE THE TAKINGS CAME FROM, in one short line, and what it costs him: a home business trades on the
     neighbourhood at three in ten of the passing trade, so the card says so instead of leaving a low month unexplained.
     A builder is not sold to people walking past: its card names the bids, the wins and the pipeline, and when there is
     no pipeline it says that rather than printing a zero where the takings would be. */
  const fromHome = !(biz.premises?.district) || String(biz.premises?.kind || '') === 'home';
  const bids = biz.enterprise?.sector === 'construction' ? biz.enterprise.lastBids : null;
  const noPipeline = !!(bids && (Number(bids.pipeline) || 0) === 0 && !(Number(pl?.revenue) > 0));
  const takingsNote = bids
    ? (bids.in === 0 && bids.pipeline > 0
      ? `book full: ${bids.pipeline} in the pipeline, nothing new bid this month`
      : bids.pipeline > 0
        ? `bids ${bids.in}, ${bids.won} won, ${bids.pipeline} in the pipeline${(Number(pl?.revenue) || 0) === 0 ? ', none finished this month' : ''}`
        : `bids ${bids.in}, nothing won`)
    : (fromHome ? 'from home, no shopfront: a third of the passing trade' : '');
  const plRows = pl ? [
    noPipeline ? '' : line('Takings', money(S, pl.revenue), takingsNote),
    noPipeline ? '<div class="muted" style="margin:6px 0">No pipeline: nothing was won from the bids this month, so nothing was sold.</div>' : '',
    businessCostLines(pl).map(l => line(l.label, costValue(l.amount), l.detail || costDetail(l.id))).join(''),
  ].join('') : '';

  const profitHead = net.hasPL
    ? `<div class="biz-profit ${net.net < 0 ? 'is-bad' : 'is-good'}"><small>Last month</small><strong>${signed(S, net.net)}</strong><span>${net.net < 0 ? 'lost' : 'profit'}</span></div>`
    : `<div class="biz-profit"><small>Last month</small><strong>No month settled yet</strong><span>the first result lands when this month ends</span></div>`;

  /* One short sentence, the same figure the list row prints, no repetition of the long form. */
  const leftHtml = runwaySentence(S, rw);

  const branchRows = branches.map(br => {
    const st = standingLine(S, br);
    return `<button class="biz-row" data-action="biz-branch" data-biz="${esc(biz.id)}" data-branch="${esc(br.id)}">
      <span class="biz-row-name">${esc(br.name)}<small>${esc(br.city || '')}${br.premises?.label ? ` · ${esc(br.premises.label)}` : ''}</small></span>
      <span class="biz-row-money"><strong class="${(st.net.net || 0) < 0 ? 'text-bad' : 'text-good'}">${st.profit}</strong>${st.detail ? `<small>${esc(st.detail)}</small>` : ''}</span>
    </button>`;
  }).join('');

  /* One primary button: the one thing that changes the money next. */
  const next = !net.hasPL
    ? { label: 'See what to check first', area: 'team' }
    : net.net < 0
      ? { label: 'Cut the costs', area: 'money' }
      : { label: 'Prices and products', area: 'products' };

  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-back">‹ All businesses</button><h3>${esc(biz.name)}</h3></div>
    ${profitHead}
    ${leftHtml}
    ${pl ? `<div class="biz-pl">${plRows}
      <div class="biz-line biz-line-total"><span class="biz-line-label">Profit</span><span class="biz-line-value mono ${(pl.profit || 0) < 0 ? 'text-bad' : 'text-good'}">${signed(S, pl.profit != null ? pl.profit : net.net)}</span></div>
      ${(pl.tax || 0) > 0 ? `<div class="biz-line"><span class="biz-line-label">${esc(pl.taxLabel || 'Tax')}</span><span class="biz-line-value mono">${neg(S, pl.tax)}</span></div><div class="biz-line biz-line-total"><span class="biz-line-label">What you keep</span><span class="biz-line-value mono ${net.net < 0 ? 'text-bad' : 'text-good'}">${signed(S, net.net)}</span></div>` : ''}
    </div>` : ''}
    ${branches.length ? `<h4 class="biz-sub">Branches</h4>${branchRows}` : ''}
    <div class="biz-home-actions">
      <button class="btn btn-primary" data-action="biz-tab" data-area="${next.area}">${esc(next.label)}</button>
      <button class="btn btn-sm" data-action="biz-more">Everything else: products, team, equipment, loans</button>
    </div>
  </div>`;
}

/* ---------------------------------------------------------------- 3. a branch */
export function renderBranchScreen(S, parent, branch) {
  const net = businessLastMonthNet(S, branch);
  const pl = branch.lastPL || null;
  const rw = businessRunwayText(S, branch);
  const staff = (branch.staff || []).length;
  /* Customers are the units the engine actually sold last month (each item line counts its own units); a business with no
     product list has no unit count, so the row is not printed at all rather than filled with a guess. */
  const unitsSold = Array.isArray(pl?.items) ? Math.round(pl.items.reduce((n, i) => n + (Number(i.units) || 0), 0)) : 0;
  const rows = [
    ['Where it is', `${esc(branch.city || '')}${branch.premises?.district ? ` · ${esc(branch.premises.district)}` : ''}${branch.premises?.label ? ` · ${esc(branch.premises.label)}` : ''}`],
    ['Rent a month', pl ? money(S, pl.rent) : money(S, branch.premises?.monthlyRentLocal || 0)],
    ['Staff', `${staff} ${staff === 1 ? 'person' : 'people'}${pl ? ` · ${money(S, pl.wages)} a month` : ''}`],
    ...(unitsSold ? [['Customers a month', unitsSold.toLocaleString()]] : []),
    ['Last month', net.hasPL ? `${net.net < 0 ? 'Lost' : 'Made'} ${money(S, Math.abs(net.net))}` : 'no month settled yet'],
  ].map(([k, v]) => `<div class="biz-line"><span class="biz-line-label">${esc(k)}</span><span class="biz-line-value">${v}</span></div>`).join('');
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-open" data-biz="${esc(parent.id)}">‹ ${esc(parent.name)}</button><h3>${esc(branch.name)}</h3></div>
    <div class="biz-pl">${rows}</div>
    ${runwaySentence(S, rw, true)}
    <div class="biz-home-actions">
      <button class="btn btn-primary" data-action="biz-tab" data-area="team">Hire someone here</button>
      <button class="btn btn-sm" data-action="biz-tab" data-area="operations">Move it, with the numbers first</button>
      <button class="btn btn-sm" data-action="biz-tab" data-area="growth">Expand</button>
    </div>
  </div>`;
}

/* ---------------------------------------------------------------- 4. before opening */
/* The projection runs the engine itself on a throwaway copy of the save: the same createBusiness, the same monthly settlement,
   the same prices, wages, era and city. Two months are thrown away (a new business fills up slowly), the third is the one
   printed, and the months figure is the setup money divided by what that month lost. Nothing here is a hand-written estimate. */
export function projectBusiness(S, typeId, opts = {}) {
  let clone, made, biz;
  /* The projection is about the business, not about whether he happens to have the hours free today, so the copy has no other
     businesses in it. What it cannot dodge is his job: if running it himself full-time is refused, the projection is the
     part-time version, and if even that is refused, a manager runs it. The screen says which one it printed. */
  const attempts = opts.mode
    ? [{ mode: opts.mode, runBy: opts.runBy || 'self' }]
    : [{ mode: 'full_time', runBy: 'self' }, { mode: 'part_time', runBy: 'self' }, { mode: 'full_time', runBy: 'manager' }];
  for (const a of attempts) {
    try { clone = structuredClone(S); } catch (_) { return null; }
    clone.career = clone.career || {};
    clone.career.businesses = [];
    clone.career.business = null;
    /* The launch button and the projection use the same function, so a staged company (a café that has to fit out and hire
       before it opens) is projected through the same path the player's click takes, not a second guess. */
    made = launchSmallBusiness(clone, typeId, 'Projection', a) || createBusiness(clone, typeId, 'Projection', a);
    if (made && made.ok !== false) { biz = (clone.career.businesses || []).slice(-1)[0]; if (biz) { opts = { ...opts, ...a }; break; } }
  }
  if (!biz) return null;
  /* A software startup sells nothing until it has a product, so the projection picks the plainest product brief the engine
     offers and then runs the real months. Its stage is returned, so the screen can say it is still being built. */
  if (biz.tech && !biz.tech.niche) { try { techAction(clone, biz, 'niche', 'saas'); } catch (_) {} }
  /* A staged business (a product to build, a market to open) sells nothing in its first months, so the projection runs the real
     months until the first one that actually sells, up to three years, and prints that month. If three years of real months
     never sell anything, the type cannot earn here and the screen says so instead of printing a loss as if it were a business. */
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
  if (firstEarningMonth === null) return { cannotEarn: true, setup: Math.max(0, Number(biz.capitalInvested) || 0), stage: biz.tech ? biz.tech.stage : (biz.enterprise ? biz.enterprise.stage : null) };
  const setup = Math.max(0, Number(biz.capitalInvested) || 0);
  const net = Number(pl.net) || 0;
  return {
    revenue: Number(pl.revenue) || 0, rent: Number(pl.rent) || 0, wages: (Number(pl.wages) || 0) + (Number(pl.manager) || 0),
    other: Number(pl.other) || 0, tax: Number(pl.tax) || 0, net, setup,
    mode: opts.mode || 'full_time', runBy: opts.runBy || 'self', stage: biz.tech ? biz.tech.stage : (biz.enterprise ? biz.enterprise.stage : null), firstEarningMonth,
    monthsToZero: net < 0 && setup > 0 ? Math.floor(setup / Math.abs(net)) : null,
  };
}

export function renderBusinessPlanScreen(S, bp) {
  const p = projectBusiness(S, bp.id);
  const f = v => money(S, v);
  const back = `<button class="btn btn-sm" data-action="biz-back">‹ All businesses</button>`;
  if (!p) return `<div class="biz-home"><div class="biz-home-head">${back}<h3>${esc(bp.label || bp.id)}</h3></div><p class="biz-left">No honest monthly figure can be shown for this one before it opens: its launch goes through a fitting-out stage the projection cannot price yet. Its startup capital and monthly costs are on its card in Start.</p></div>`;
  if (p.cannotEarn) {
    const preTrade = ['planning', 'setup', 'preparing', 'prototype', 'beta', 'ready'].includes(String(p.stage || ''));
    return `<div class="biz-home"><div class="biz-home-head">${back}<h3>${esc(bp.label || bp.id)}</h3></div>
      ${preTrade
        ? `<p class="biz-left">This one sells nothing until its own decisions are made and it opens: it is ${esc(p.stage || 'not open')} in the projection after three years, because those choices are yours to make, not the engine's. So there is no monthly figure to show before you make them.</p>`
        : `<p class="biz-left">Three years of real months in ${esc(S.player?.city || 'your city')} and it never sold enough to count. It cannot earn here, so it is not offered.</p>`}
      <p class="biz-left">Opening one would cost ${f(p.setup)}.</p></div>`;
  }
  const howRun = p.runBy === 'manager' ? 'run by a manager' : (p.mode === 'part_time' ? 'part-time, in your own hours' : 'full-time, in your own hours');
  const bad = p.net < 0;
  const months = p.monthsToZero;
  const survives = bad
    ? (months === null ? 'The setup money would not cover the first losing month.'
      : months > 600 ? `On a bad start, with no sales growth, ${f(p.setup)} of setup money covers more than 50 years of that loss, so the loss is not what would stop it.`
      : `On a bad start, with no sales growth, ${f(p.setup)} of setup money covers about ${months} month${months === 1 ? '' : 's'} of that loss.`)
    : (p.firstEarningMonth && p.firstEarningMonth > 3 ? `By month ${p.firstEarningMonth} it would make ${f(p.net)} a month.` : `On the third month it would already make ${f(p.net)}.`);
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-back">‹ All businesses</button><h3>${esc(bp.label || bp.id)} in ${esc(S.player?.city || 'your city')}</h3></div>
    <p class="biz-left">${esc(bp.label || bp.id)}, ${esc(howRun)}.</p>
    <div class="biz-profit ${bad ? 'is-bad' : 'is-good'}"><small>${p.firstEarningMonth && p.firstEarningMonth > 3 ? `Month ${p.firstEarningMonth}, the first one that sells, at today's prices and wages` : `Month three, at today's prices and wages`}</small><strong>${signed(S, p.net)}</strong><span>${bad ? 'a month lost' : 'a month made'}</span></div>
    <div class="biz-pl">
      <div class="biz-line"><span class="biz-line-label">Takings</span><span class="biz-line-value mono">${f(p.revenue)}</span></div>
      <div class="biz-line"><span class="biz-line-label">Rent</span><span class="biz-line-value mono">${neg(S, p.rent)}</span></div>
      <div class="biz-line"><span class="biz-line-label">Wages</span><span class="biz-line-value mono">${neg(S, p.wages)}</span></div>
      <div class="biz-line"><span class="biz-line-label">Other costs${p.tax > 0 ? ' and tax' : ''}</span><span class="biz-line-value mono">${neg(S, p.other + p.tax)}</span></div>
      <div class="biz-line biz-line-total"><span class="biz-line-label">Profit</span><span class="biz-line-value mono ${bad ? 'text-bad' : 'text-good'}">${signed(S, p.net)}</span></div>
      <div class="biz-line"><span class="biz-line-label">To open it</span><span class="biz-line-value mono">${f(p.setup)}</span></div>
    </div>
    ${p.revenue === 0 ? `<p class="biz-left">Nothing is sold yet${p.stage ? `: it is ${esc(p.stage)}, and a product sells nothing until it is built and released` : ''}. The figure above is what it costs to keep going, not what it earns.</p>` : ''}
    <p class="biz-left">${esc(survives)}</p>
    <div class="biz-home-actions"><button class="btn btn-sm" data-action="biz-back">‹ All businesses</button></div>
  </div>`;
}
