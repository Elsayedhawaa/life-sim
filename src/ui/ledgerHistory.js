/* Weak15 slice E: pure ledger-history and blocked-account
   helpers, moved out of views.js byte-identical. Imports are the
   same leaves views.js already read (esc/countWord, money words,
   MONTH_NAMES, ledger grouping); this leaf sits outside every
   import cycle and views.js imports the names back, so every
   render is unchanged. */
import { esc, countWord } from './viewHelpers.js';
import { formatMoney, currencyUnitWord, getCountry } from '../data/countries.js';
import { MONTH_NAMES } from '../core/schema.js';
import { ledgerGroupOf, LEDGER_FILTERS } from './eraAndLedger.js';

function renderLedgerHistoryHtml(S, uiState = {}) {
  const filter = uiState.ledgerFilter || 'all';
  const entries = Array.isArray(S.ledger) ? S.ledger : [];
  const shown = entries.filter(e => {
    if (filter === 'all') return true;
    if (filter === 'in') return e.category !== 'fx' && (Number(e.delta) || 0) > 0;
    if (filter === 'out') return e.category !== 'fx' && (Number(e.delta) || 0) < 0;
    return ledgerGroupOf(e) === filter;
  }).slice(0, 40);
  /* Batch25: money moves fold; a picked filter opens them, and with no
     moves yet the fourteen filter chips are not the page. */
  return `
    <details class="card tap-section" data-panel="fin-moves"${filter !== 'all' ? ' open' : ''}>
      <summary><span>Money moves</span><span class="hud-pill mono">Cash: ${esc(formatMoney(S.money.cash, S.country))} · Savings: ${esc(formatMoney(S.money.savings, S.country))}</span></summary>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
        ${LEDGER_FILTERS.map(f => `
          <button class="btn btn-sm ${filter === f.id ? 'btn-navy' : ''}" data-action="set-ledger-filter" data-filter="${f.id}">${f.label}</button>
        `).join('')}
      </div>
      ${shown.length === 0 ? `
        <p class="muted">No transactions ${filter === 'all' ? 'yet' : 'in this filter'}, every ${currencyUnitWord(S.country)} you earn or spend will appear here, with the balance it left behind.</p>
      ` : `
        <div class="muted">${shown.length} / ${countWord(entries.length, 'transaction')}</div>
        ${shown.map(e => {
          const d = Number(e.delta) || 0;
          const when = `${MONTH_NAMES[((e.month || 1) - 1) % 12].slice(0, 3)} ${e.year} · Age ${e.age}`;
          return `
            <div class="item-row">
              <div class="item-row-main">
                <strong>${esc(e.label)}</strong>
                <span>${esc(when)} · ${esc(String(e.category || 'general').replace(/_/g, ' '))}${e.account && e.account !== 'cash' ? ` · ${esc(e.account)} account` : ''}</span>
              </div>
              <div style="text-align:right">
                ${e.category === 'fx' ? `<div class="muted" style="font-weight:600">Currency conversion</div>` : `<div class="figs ${d >= 0 ? 'tx-in' : 'tx-out'}" style="font-weight:600">${d >= 0 ? '+' : '−'}${esc(formatMoney(Math.abs(d), e.currency || S.country))}</div>`}
                <div class="muted mono" style="font-size:0.75rem">Balance: ${esc(formatMoney(e.balanceAfter, e.currency || S.country))}</div>
              </div>
            </div>
          `;
        }).join('')}
      `}
    </details>
  `;
}

/* v2.9 (M3) — the Sperrkonto/GIC blocked account was written (study-abroad
   pipeline, Chancenkarte) and read by settlement/net worth, but had no
   screen. Shape from the two write sites: { kind, country, balanceLocal,
   balanceInPlayerLocal, monthlyReleaseLocal }. */
function renderBlockedAccountHtml(S) {
  const ba = S.legal?.blockedAccount;
  if (!ba || !(Number(ba.balanceLocal) > 0)) return '';
  const baCountry = getCountry(ba.country || S.country);
  return `
    <div class="card">
      <div class="section-head">
        <h3>Blocked Account, ${esc(ba.kind || 'Blocked account')}</h3>
        <span class="hud-pill">${esc(baCountry.name)}</span>
      </div>
      <div class="muted ui-mb-2">
        Money held in a blocked account abroad as proof you can support yourself while you study or look for work.
        The bank releases it to you in monthly instalments. It is yours, just not all at once.
      </div>
      <div class="item-row">
        <div class="item-row-main">
          <strong>Balance held: ${esc(formatMoney(ba.balanceLocal, ba.country || S.country))}</strong>
          <span>Monthly release: <strong>${esc(formatMoney(ba.monthlyReleaseLocal, ba.country || S.country))}</strong>, about a year of living money, paid out month by month.</span>
        </div>
      </div>
    </div>
  `;
}

export { renderLedgerHistoryHtml, renderBlockedAccountHtml };
