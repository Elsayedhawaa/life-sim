/* v493 — the construction company's site, and the property companies on the Real Estate tab.
   One state, rendered in two places: the company card's Site tab and the Real Estate tab read the same records
   (b.construction, b.staff, b.equipment, S.propertyDev.projects), so the two views cannot show different money for
   the same company. Read-only render: no button here moves money until it is pressed. */
import { formatMoney } from '../data/countries.js';
import {
  ensureConstruction, siteBase, gearCoverage, accountBalance, companyBookCurrency, freeStaff,
  SITE_ROLES, SITE_ROLE_LABELS, CREW_SPEC, CREWS_PER_SUPERVISOR, supervisorNeed, staffCap,
  SUPPLIERS, supplierFor, siteGearQuote, materialsForProject, crewFormBlocker
} from '../systems/companyConstruction.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const money = (S, b, v) => formatMoney(Math.round(Number(v) || 0), companyBookCurrency(S, b));

function projectsOf(S, biz) {
  return ((S.propertyDev && S.propertyDev.projects) || []).filter(p => p.companyId === biz.id);
}

function plotsOf(S, biz) {
  const dev = S.propertyDev || {};
  const taken = new Set((dev.projects || []).filter(p => !p.done).map(p => p.plotId));
  return (dev.plots || []).filter(p => !taken.has(p.id));
}

/* The company's own account: what it holds, what last month did to it, and the two ways money crosses between the
   company and the player. */
function accountCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const book = companyBookCurrency(S, biz);
  const last = (c.treasury.history || [])[0];
  const arrears = Math.round(Number(c.treasury.arrears) || 0);
  return `<div class="card">
    <h3>Company account</h3>
    <p class="cc-balance">${esc(money(S, biz, accountBalance(biz)))}</p>
    <p class="muted">This is the company's own money, in ${esc(book)}. Wages, materials and gear come out of it, and the money it earns goes in. Your own cash is a separate book.</p>
    ${last ? `<p class="muted">Last month: ${last.net < 0 ? 'paid out' : 'kept'} ${esc(money(S, biz, Math.abs(last.net)))} net, balance ${esc(money(S, biz, last.balance))}.</p>` : '<p class="muted">No month has settled into this account yet.</p>'}
    ${arrears > 0 ? `<p class="text-bad">Unpaid: ${esc(money(S, biz, arrears))} of wages and bills the account could not cover. The team has felt it.</p>` : ''}
    <div class="prod-row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">
      <label class="muted">Amount <input type="number" id="cc-amount-${esc(biz.id)}" value="" min="1" step="1000" style="width:120px" aria-label="Amount to move"></label>
      <button class="btn btn-sm btn-primary" data-action="cc-account-in" data-biz="${esc(biz.id)}">Move into the company</button>
      <button class="btn btn-sm" data-action="cc-account-out" data-biz="${esc(biz.id)}">Take out</button>
    </div>
    <p class="muted">Money moves out of your own cash, so it is not free: it only changes which book holds it.</p>
  </div>`;
}

function baseCard(S, biz) {
  const base = siteBase(biz);
  const next = base.level < 3 ? ['Trade workshop', 'Contractor yard', 'Regional depot'][base.level] : null;
  const setup = [0, 2, 10, 50][base.level + 1];
  const rent = [0, 0.3, 1.5, 7][base.level + 1];
  return `<div class="card">
    <h3>Base</h3>
    <p><strong>${esc(base.label)}</strong> · ${esc(money(S, biz, base.rent))} rent a month</p>
    <p class="muted">${base.crews === 0 ? 'A home office holds no crews: a crew needs a yard to load from, store materials in and park a machine.' : `Holds ${base.crews} crew${base.crews === 1 ? '' : 's'} and up to ${staffCap(biz)} staff.`}</p>
    ${next ? `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="muted">${esc(next)} · setup ${esc(money(S, biz, setup))} · rent ${esc(money(S, biz, rent))}/mo</span>
      <button class="btn btn-sm btn-primary" data-action="company-action" data-biz="${esc(biz.id)}" data-kind="premises" data-value="">Move to ${esc(next)}</button>
    </div>` : '<p class="muted">The largest base the company can rent.</p>'}
  </div>`;
}

function staffCard(S, biz) {
  const book = companyBookCurrency(S, biz);
  const staff = biz.staff || [];
  const byRole = r => staff.filter(e => e.role === r);
  const wageOf = r => {
    const one = byRole(r)[0];
    return one ? Number(one.wageLocal) || 0 : 0;
  };
  const rows = SITE_ROLES.map(role => {
    const people = byRole(role);
    const wage = wageOf(role);
    return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${esc(SITE_ROLE_LABELS[role])}s: <strong>${people.length}</strong>${wage ? ` · ${esc(money(S, biz, wage))} each a month` : ''}</span>
      <button class="btn btn-sm" data-action="cc-hire" data-biz="${esc(biz.id)}" data-role="${role}">Hire</button>
    </div>`;
  }).join('');
  const list = staff.length ? staff.map(e => `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${esc(e.name)} · ${esc(SITE_ROLE_LABELS[e.role] || e.role)}</span>
      <span class="muted">${esc(money(S, biz, e.wageLocal))}/mo</span>
      <button class="btn btn-sm" data-action="cc-fire" data-biz="${esc(biz.id)}" data-employee="${esc(e.id)}">Let go</button>
    </div>`).join('') : '<p class="muted">Nobody on the payroll yet.</p>';
  return `<div class="card">
    <h3>Staff on the payroll</h3>
    ${rows}
    <p class="muted">${staff.length} of ${staffCap(biz)} places used. Onboarding is one month's wage and severance follows the country's own notice rules; both come out of the company account, not your cash.</p>
    <details><summary>Everyone employed here</summary>${list}</details>
  </div>`;
}

function crewCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const base = siteBase(biz);
  const blocker = crewFormBlocker(S, biz);
  const gear = gearCoverage(biz);
  const nameOf = id => (biz.staff || []).find(e => e.id === id)?.name || 'a post now empty';
  const crews = (c.crews || []).map(crew => {
    const project = projectsOf(S, biz).find(p => p.id === crew.projectId);
    return `<div style="margin-bottom:8px">
      <strong>${esc(crew.name)}</strong> · ${project ? `on ${esc(project.name || 'a site')}` : 'free'}
      <p class="muted">${esc(nameOf(crew.engineerId))} (site engineer) with ${(crew.workerIds || []).map(id => esc(nameOf(id))).join(', ') || 'no workers left'}</p>
      ${crew.incomplete ? '<p class="text-bad">This crew is short of people. Fill it before it can work.</p>' : ''}
      ${!crew.projectId ? `<button class="btn btn-sm" data-action="cc-crew-disband" data-biz="${esc(biz.id)}" data-crew="${esc(crew.id)}">Break up the crew</button>` : ''}
    </div>`;
  }).join('');
  return `<div class="card">
    <h3>Crews</h3>
    <p class="muted">A crew is ${CREW_SPEC.technician} site engineer and ${CREW_SPEC.worker} workers, and one supervising engineer covers ${CREWS_PER_SUPERVISOR} crews. ${esc(base.label)} holds ${base.crews}; ${(c.crews || []).length} formed. Gear covers ${gear.crews} crew${gear.crews === 1 ? '' : 's'}.</p>
    ${crews || '<p class="muted">No crews formed yet.</p>'}
    ${blocker ? `<p class="muted">${esc(blocker.msg)}</p>` : `<button class="btn btn-sm btn-primary" data-action="cc-crew-form" data-biz="${esc(biz.id)}">Form a crew</button>`}
  </div>`;
}

function gearCard(S, biz) {
  const gear = gearCoverage(biz);
  const grade = (type) => {
    const q = siteGearQuote(S, biz, type, 'standard', false);
    const l = siteGearQuote(S, biz, type, 'standard', true);
    return `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${type === 'tools' ? 'Tools' : 'Machine'} · buy ${esc(money(S, biz, q?.cost || 0))} or lease ${esc(money(S, biz, l?.monthly || 0))}/mo</span>
      <span style="display:flex;gap:6px">
        <button class="btn btn-sm" data-action="cc-gear" data-biz="${esc(biz.id)}" data-type="${type}" data-tier="standard" data-lease="0">Buy</button>
        <button class="btn btn-sm" data-action="cc-gear" data-biz="${esc(biz.id)}" data-type="${type}" data-tier="standard" data-lease="1">Lease</button>
      </span>
    </div>`;
  };
  return `<div class="card">
    <h3>Gear</h3>
    <p>Tools <strong>${gear.tools}</strong> · machines <strong>${gear.machines}</strong> · covers ${gear.crews} crew${gear.crews === 1 ? '' : 's'}</p>
    <p class="muted">Each crew needs one working set of tools and one machine. Gear wears with age, fails, and is repaired or replaced; a broken lot does not count towards a crew. Paid from the company account.</p>
    ${grade('tools')}${grade('machine')}
    ${(biz.equipment?.lots || []).length ? `<details><summary>Gear on the books</summary>${(biz.equipment.lots || []).map(l => `<div class="prod-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>${l.type === 'tools' ? 'Tools' : l.type === 'machine' ? 'Machine' : esc(l.type)} x${esc(l.quantity)} · ${Math.round(Number(l.condition) || 0)}% ${l.failed ? '· offline' : ''}${l.repairDue ? ' · service booked' : ''}${l.leased ? ' · leased' : ''}</span>
      ${(!l.leased && (l.failed || (Number(l.condition) || 0) < 85) && !l.repairDue) ? `<button class="btn btn-sm" data-action="cc-gear-service" data-biz="${esc(biz.id)}" data-lot="${esc(l.id)}">Service</button>` : ''}
    </div>`).join('')}</details>` : ''}
  </div>`;
}

function supplierCard(S, biz) {
  const c = ensureConstruction(S, biz);
  const ref = materialsForProject(S, { country: S.country, era: S.year, cityId: S.city, city: S.city, buildArea: 1000, totalMonths: 10 }, c.supplierId);
  const rows = SUPPLIERS.map(s => {
    const active = c.supplierId === s.id;
    return `<div class="prod-row" style="display:block;margin-bottom:8px">
      <strong>${esc(s.label)}</strong>${active ? ' · chosen' : ''}
      <p class="muted">${esc(s.note)} Materials on a 1,000 m² site: ${esc(money(S, biz, (ref ? ref.perSqm * 1000 * ref.share : 0) * s.priceIndex))}.</p>
      ${active ? '' : `<button class="btn btn-sm" data-action="cc-supplier" data-biz="${esc(biz.id)}" data-supplier="${esc(s.id)}">Buy from ${esc(s.label)}</button>`}
    </div>`;
  }).join('');
  return `<div class="card">
    <h3>Materials supplier</h3>
    ${rows}
    <p class="muted">Materials are ${Math.round((ref ? ref.share : 0.55) * 100)}% of the city's construction cost per sqm (an assumption, not a measured figure). The supplier moves that bill up or down and decides how often a delivery arrives late.</p>
  </div>`;
}

function sitesCard(S, biz) {
  const projects = projectsOf(S, biz);
  if (!projects.length) return `<div class="card"><h3>Sites</h3><p class="muted">No site yet. Start one from the Real Estate tab's Develop section and choose this company as the builder.</p></div>`;
  const rows = projects.map(p => {
    const pct = Math.round(((p.totalMonths - p.monthsLeft) / p.totalMonths) * 100);
    const crew = (ensureConstruction(S, biz).crews || []).find(c => c.projectId === p.id);
    return `<div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between"><strong>${esc(p.name || 'Site')}</strong><span>${p.done ? 'handed over' : pct + '%'}</span></div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <p class="muted">${p.done ? 'Finished' : p.monthsLeft + ' months left'} · crew ${crew ? esc(crew.name) : 'none on site'} · materials paid ${esc(money(S, biz, p.materialsPaid || 0))} · received ${esc(money(S, biz, p.companyPaid || 0))}</p>
      ${p.stalled && !p.done ? `<p class="text-bad">${esc(p.stalled.reason)}</p>` : ''}
    </div>`;
  }).join('');
  return `<div class="card"><h3>Sites</h3>${rows}</div>`;
}

/* The company card's Site tab. */
export function renderSiteTabHtml(S, biz) {
  if (!biz) return '';
  ensureConstruction(S, biz);
  return `<section class="cc-site">
    ${accountCard(S, biz)}
    ${baseCard(S, biz)}
    ${staffCard(S, biz)}
    ${crewCard(S, biz)}
    ${gearCard(S, biz)}
    ${supplierCard(S, biz)}
    ${sitesCard(S, biz)}
  </section>`;
}

/* The Real Estate tab's company section: the same records, read again, with a way into the company's own desk. */
export function renderPropertyCompaniesHtml(S) {
  const companies = ((S.career && S.career.businesses) || []).filter(b => b && !b.dead && (b.enterprise?.sector === 'construction' || /construction|real_estate|realestate/i.test(String(b.typeId || ''))));
  if (!companies.length) {
    return `<div class="card">
      <h3>My Companies</h3>
      <p class="muted">A construction company belongs here, with its plots, its sites and its own money. Start one under Career, Enterprises: the construction venture is listed there.</p>
    </div>`;
  }
  const cards = companies.map(biz => {
    ensureConstruction(S, biz);
    const base = siteBase(biz);
    const crews = (biz.construction.crews || []);
    const projects = projectsOf(S, biz);
    const plots = plotsOf(S, biz);
    const gear = gearCoverage(biz);
    const isSite = biz.enterprise?.sector === 'construction';
    return `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">${esc(biz.name)}</h3>
        <span class="hud-pill">${isSite ? 'Construction' : 'Property'}</span>
      </div>
      <p><strong>${esc(money(S, biz, accountBalance(biz)))}</strong> in the company account</p>
      ${isSite ? `<p class="muted">${esc(base.label)} · ${esc(money(S, biz, base.rent))} rent a month · ${crews.length} of ${base.crews} crews · gear for ${gear.crews}</p>` : ''}
      ${projects.length ? `<p class="muted">On site: ${projects.filter(p => !p.done).length} building · ${projects.filter(p => p.done).length} handed over</p>` : '<p class="muted">No site under this company yet.</p>'}
      ${plots.length ? `<p class="muted">${plots.length} plot${plots.length === 1 ? '' : 's'} waiting for a build</p>` : ''}
      <button class="btn btn-sm btn-primary" data-action="open-company" data-biz="${esc(biz.id)}" data-area="${isSite ? 'site' : 'overview'}">Open the company</button>
    </div>`;
  }).join('');
  return `<div class="card"><h3>My Companies</h3><p class="muted">Construction and property companies, with their own accounts. The same company is listed under Career, Enterprises: one record, two doors.</p></div>${cards}`;
}
