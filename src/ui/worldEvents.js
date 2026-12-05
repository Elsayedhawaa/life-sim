/* ============================================================================
   World Life 2.0 — v2.15 Worker 4: World & Markets panel (UI)
   Renders the world-event state inside the Finance tab: the property
   market state (Stable / Rising / Falling), the country's real central
   bank rate for the era, what is happening right now, and the history of
   world events this life has lived through. Plain words everywhere, no
   code in the UI. All numbers come from getMarketState() in
   src/systems/worldEvents.js — this file draws, it never computes.
   ========================================================================== */

import { getCountry } from '../data/countries.js';
import { getMarketState, worldSummaryLine, HOUSE_PRICE_STATE_BAND } from '../systems/worldEvents.js';
import { playerSavingsRate } from '../systems/economyEngine.js';
import { WORLD_EVENTS, eventHeadline } from '../data/worldEvents.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pct(mult) {
  const d = Math.round((Number(mult) - 1) * 100);
  if (d === 0) return 'no change';
  return d > 0 ? `+${d}%` : `${d}%`;
}

/* The panel dropped into the Finance tab (cashflow sub-tab). */
export function renderWorldMarketPanelHtml(S) {
  const st = getMarketState(S, S.country);
  const cObj = getCountry(S.country);
  /* P4 item 9 - THE SUBJECT IS HOUSE PRICES, NOT THE PROPERTY MARKET. The villa card names house prices on the value and the
     landlord panel names rents on the rent cycle; this panel is the third place the old word appeared, over a house price figure.
     The state word stays with its own owner (getMarketState): it is a level against the era price, not the yearly real change
     housingMarketLabel reads, so only the subject is renamed here. */
  /* v676bi - THE STATE AND THE FIGURE BESIDE IT ARE ONE MEASURE, SO THEY CANNOT CONTRADICT EACH OTHER. The row read
     "House prices: Stable, nothing in the world is pushing them either way" directly above "House prices -2% vs their era
     price": two world events were pushing them 2% down, short of the 3% band that counts as Falling. The sentence now says what
     the push is when there is one, and the band it is measured against comes from the state's own owner. */
  const bandPct = Math.round(HOUSE_PRICE_STATE_BAND * 100);
  const movePct = Math.round((Number(st.housePriceMult) - 1) * 100);
  const stateWord = st.state === 'Rising'
    ? 'Rising, world events are pushing them up'
    : st.state === 'Falling'
    ? 'Falling, world events are pushing them down'
    : movePct === 0
    ? 'Stable, nothing in the world is pushing them either way'
    : `Stable, world events are pushing them ${movePct < 0 ? 'down' : 'up'} ${Math.abs(movePct)}%, short of the ${bandPct}% that would count as ${movePct < 0 ? 'falling' : 'rising'}`;
  const active = st.activeEvents;
  const history = st.history || [];

  const activeHtml = active.length === 0
    ? `<p class="muted">No world event is touching ${esc(cObj.name)} this month.</p>`
    : active.map((e) => {
      const ev = WORLD_EVENTS.find((w) => w.id === e.id);
      return `
        <div class="item-row">
          <div class="item-row-main">
            <strong>${esc(e.name)}</strong>
            <span>${esc(ev ? eventHeadline(ev, cObj.id) : '')}</span>
            <span class="muted">House prices ${pct(e.housePrice)} · Businesses ${pct(e.businessRevenue)} · Pay ${pct(e.salary)}${e.rateShift ? ` · Interest rates ${e.rateShift > 0 ? '+' : ''}${(e.rateShift * 100).toFixed(0)} ${Math.abs(Math.round(e.rateShift * 100)) === 1 ? 'point' : 'points'}` : ''} · Runs ${e.startYear}–${e.endYear}</span>
          </div>
        </div>`;
    }).join('');

  const historyHtml = history.length === 0
    ? `<p class="muted">No world event has touched your life yet. The first one arrives when the calendar reaches it.</p>`
    : `<div style="display:flex;flex-wrap:wrap;gap:6px">${history.map((h) => `
        <span class="hud-pill" title="${esc(h.name)}, house prices ${pct(h.housePrice)}, businesses ${pct(h.businessRevenue)}">${esc(h.name)} (${h.startYear}–${h.endYear})</span>
      `).join('')}</div>`;

  return `
    <div class="card" data-world-market-panel="1">
      <div class="section-head">
        <h3>The World &amp; Your Money (${esc(cObj.name)}, ${S.year})</h3>
        ${/* v223 - THE STATE PRINTS ONCE. The header pill read "Property market: Stable" directly above the
             row that reads "Property market: Stable, nothing in the world is pushing house prices either
             way": the same state twice. The row keeps the state and carries the sentence and the figures;
             the pill goes. */ ''}
      </div>
      ${/* v380 - DESIGN CALL (mine, parent-approved): in a quiet world the summary sentence only repeats the badge, the headline and the rate row below, so it is dropped; with an active event it stays because it names the event. */''}${st.activeEvents.length ? `<p class="muted" style="margin-bottom:8px">${esc(worldSummaryLine(S, S.country))}</p>` : ''}
      <div class="item-row">
        <div class="item-row-main">
          <strong>House prices: ${esc(stateWord)}</strong>
          <span>World events: house prices ${pct(st.housePriceMult)} vs their era price · businesses ${pct(st.businessRevenueMult)} · pay ${pct(st.salaryMult)}</span>
          <span class="muted" style="display:block;margin-top:2px">This is the world's push on house prices. Rents move on their own cycle, which the Rental Market card on Real Estate shows.</span>
          <span class="muted" style="display:block;margin-top:2px">Central bank rate: <strong class="figs">${(st.policyRate * 100).toFixed(1)}%</strong> · A mortgage here now costs about <strong class="figs">${(st.mortgageRate * 100).toFixed(1)}%/yr</strong> · Savings earn <strong class="figs">${(playerSavingsRate(S) * 100).toFixed(2)}%/yr</strong>${st.rateShift ? ` · World events are moving rates by ${st.rateShift > 0 ? '+' : ''}${(st.rateShift * 100).toFixed(0)} points right now` : ''}</span>
        </div>
      </div>
      ${activeHtml}
      <div style="margin-top:10px">
        <strong style="font-size:0.9rem">World events you have lived through</strong>
        <div style="margin-top:6px">${historyHtml}</div>
      </div>
    </div>
  `;
}

/* One-line market state for anywhere else that wants it (property tab
   reads this through getMarketState; this is only the words). */
export function renderMarketStateLineHtml(S, countryId) {
  const st = getMarketState(S, countryId || S.country);
  return `<span>House prices: <strong>${esc(st.state)}</strong> (${pct(st.housePriceMult)} vs their era price)</span>`;
}
