/* ============================================================================
   World Life 2.0 — Landlord UI (v2.15 Worker 1)
   The Real Estate tab's landlord cards: the named tenant, the deposit,
   the lease, the damage list, the market state and its history.
   Pure read + buttons: every button states its cost and effect before
   the player commits, and no button here moves money on render.
   ========================================================================== */

import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { MONTH_NAMES } from '../core/schema.js';
import {
  landlordSummary, arrearsCapClause, tenancyStandingWord, tenancyPaymentStanding, tenancyMonthsPaid, rentAffordabilityClause, tenantSearchFor, tenantCandidateList, tenantPayNeededNative, TENANT_MAX_RENT_SHARE, marketStateFor, voidMonthCostLocal, voidMonthCostPriced, homeSaleQuote, depositAtSigning, tenancyOverLine, rentAffordability,
  leaseRenewalDeadline, tenantArrearsLocal, tenancyArrearsPaceLocal, arrearsUnaccountedClause, effectiveMonthlyRentLocal, effectiveMonthlyRentNative, migrateBuildingUnits, allLettableHomes,
  propertyChargesForMonth, normalizePropertyInsurance, insuranceClaimFor, insuranceClaimBreakdown, insuranceClaimWords, HOME_COVER, isShopOrOffice, buildingOfUnit } from '../systems/propertyLandlord.js';
import { tenantHireCandidates, tenantShopJob } from '../systems/tenantShopHiring.js';

/* v676aq - NO BARE MULTIPLIER ON A PLAYER'S SCREEN. The card printed "Rents Falling (×0.88)" and the chart labelled its
   points "×1.11": a multiplier is how the engine holds a factor, not something a player can act on. The same figure is
   said as a percentage against the baseline the cycle measures from, which is what it is, and a cycle that has not
   moved says "Rents steady" rather than "(×1)". */
function rentCycleEffectWords(state, rentIndex) {
  const pct = Math.round((Number(rentIndex) - 1) * 100);
  const move = state === 'falling' ? 'falling' : state === 'rising' ? 'rising' : 'steady';
  if (move === 'steady' || !Number.isFinite(pct) || pct === 0) return 'Rents steady';
  return `Rents ${move}: ${Math.abs(pct)}% ${pct < 0 ? 'lower' : 'higher'} than usual`;
}
function rentCyclePct(rentIndex) {
  const pct = Math.round((Number(rentIndex) - 1) * 100);
  if (!Number.isFinite(pct) || pct === 0) return '0%';
  return `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* v676ap - A DEPOSIT IS A NUMBER OF MONTHS' RENT, SO THE LINE SAYS THE MONTHS IN WORDS. One month's, two months',
   spelled out; a figure that is not a whole number of months keeps its digits rather than pretending to be words. */
/* a5b - THE DEPOSIT IS HISTORY, AND SAYS SO. "two months' rent when the lease was signed at 70,043 EGP a month" sat one line above
   "a 12-month lease at 9,250 EGP/mo" and read as a second rent. The deposit was taken at the rent the home was let at when the
   tenancy began, so the line names that year: a fact about 1997, not a figure that competes with today's. */
function depositSigningYear(sum, S) {
  /* THE YEAR THE TENANCY BEGAN, NOT THE YEAR THE LEASE WAS STAMPED. The load's freeze writes signedYear as the year it ran, so a
     lease from before leases held a rent reads as signed today. The tenancy's own months in the property is the record that
     survives: Karim's 17 months at 5/1998 is a move into the villa in December 1996, which is the month his deposit was taken. */
  const monthsHere = Number(sum && sum.tenant && sum.tenant.monthsHere);
  const nowIdx = (Number(S && S.year) || 0) * 12 + (Number(S && S.month) || 1);
  if (monthsHere > 0 && nowIdx > 0) {
    const start = nowIdx - monthsHere;
    const y = Math.floor((start - 1) / 12);
    if (y > 0) return y;
  }
  const y = Number(sum && sum.lease && sum.lease.signedYear);
  return y > 0 ? y : Number(S && S.year) || '';
}
function monthsCountWord(months) {
  const n = Number(months) || 0;
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  const count = n >= 1 && n <= 6 && Number.isInteger(n) ? words[n] : String(n);
  return `${count} ${n === 1 ? 'month' : 'months'}`;
}
function monthsOfRentWord(months) {
  const n = Number(months) || 0;
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  const count = n >= 1 && n <= 6 && Number.isInteger(n) ? words[n] : String(n);
  return `${count} ${n === 1 ? "month's" : "months'"} rent`;
}

/* A line chart of the rent index, drawn from the real recorded
   history — the same honest-chart rule as the Finance charts. */
function marketHistorySvg(S, history) {
  const pts = history.slice(-36);
  const W = 760, H = 170, padL = 10, padR = 10, padT = 28, padB = 24;
  const vals = pts.map(p => Number(p.rentIndex) || 1);
  const minV = Math.min(...vals, 0.85), maxV = Math.max(...vals, 1.15);
  const span = (maxV - minV) || 1;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xFor = i => (padL + (pts.length === 1 ? plotW / 2 : (i / (pts.length - 1)) * plotW)).toFixed(1);
  const yFor = v => (padT + plotH - ((v - minV) / span) * plotH).toFixed(1);
  const points = pts.map((p, i) => `${xFor(i)},${yFor(p.rentIndex)}`).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${xFor(i)}" cy="${yFor(p.rentIndex)}" r="3" style="fill:var(--chart-navy)" data-point-label="${esc(`${MONTH_NAMES[(p.month - 1) % 12].slice(0, 3)} ${p.year}, ${p.state}`)}" data-point-value="${p.rentIndex}"/>`).join('');
  const first = pts[0], last = pts[pts.length - 1];
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="160" role="img" aria-label="Property market rent index over time" style="background:var(--bg-chart);border:1px solid var(--line-soft);border-radius:8px;display:block">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" style="stroke:var(--chart-grid)"/>
      <polyline fill="none" style="stroke:var(--chart-navy)" stroke-width="2.2" points="${points}"/>
      ${dots}
      <text x="${xFor(0)}" y="${(Number(yFor(first.rentIndex)) - 8).toFixed(1)}" font-size="9" style="fill:var(--ink-secondary)">${esc(`${MONTH_NAMES[(first.month - 1) % 12].slice(0, 3)} ${first.year}`)}: ${rentCyclePct(first.rentIndex)}</text>
      <text x="${xFor(pts.length - 1)}" y="${(Number(yFor(last.rentIndex)) - 8).toFixed(1)}" font-size="9" style="fill:var(--ink-secondary)" text-anchor="end">${esc(`${MONTH_NAMES[(last.month - 1) % 12].slice(0, 3)} ${last.year}`)}: ${rentCyclePct(last.rentIndex)}</text>
      <text x="${padL}" y="${H - 7}" font-size="9" style="fill:var(--ink-secondary)">0% means rents have not moved</text>
    </svg>`;
}

/* THE RENT CYCLE, SAID AS RENTS. This record is a calendar cycle that moves rents; it has never moved a home's value, which follows
   its country's house-price history. The panel used to print "Prices x0.88" and "Prices and rents are falling" beside homes whose
   values had just risen. It now says only what it controls. */
const RENT_CYCLE_LINE = { rising: 'Rents are climbing. Landlords earn more, tenants pay more.', stable: 'Rents are holding steady.', falling: 'Rents are falling. Tenants pay less, landlords earn less.' };
export function renderMarketCardHtml(S) {
  const countries = [...new Set((S.housing?.properties || []).map(p => p.country).filter(Boolean))];
  if (!countries.length) return '';
  const cards = countries.map(cid => {
    const market = marketStateFor(S, cid);
    const hist = market.history || [];
    const stateWord = market.state === 'rising' ? 'Rising' : market.state === 'falling' ? 'Falling' : 'Stable';
    return `
      <div style="border-top:1px solid var(--line-soft);padding-top:10px;margin-top:10px">
        <strong>${esc(getCountry(cid).name)} rental market: ${esc(stateWord)}.</strong> <span class="muted">${esc(RENT_CYCLE_LINE[market.state] || RENT_CYCLE_LINE.stable)}${market.shockLabel ? ` · ${esc(market.shockLabel)}` : ''}</span>
        ${hist.length >= 2 ? `
          <div data-chart="property-market" data-country="${esc(cid)}" data-state="${esc(market.state)}" data-points="${hist.length}" style="margin-top:8px">
            ${marketHistorySvg(S, hist)}
            <div class="muted" style="font-size:0.82rem;margin-top:6px">${hist.length} months of rents recorded in this market.</div>
          </div>` : `<p class="muted" style="margin:6px 0 0">The market history starts recording now. Come back after a few months and the chart will draw itself from the real record.</p>`}
      </div>`;
  }).join('');
  const headState = countries.map(cid => `${getCountry(cid).name}: ${marketStateFor(S, cid).state}`).join(' · ');
  return `
    <details class="card tap-section" data-panel="rental-market"><summary><span>Rental Market</span><span class="hud-pill">${esc(headState)}</span></summary>
      ${cards}
    </details>`;
}

/* The tenant's pay, read from the person: the board's pay for the job, in his own currency, with the player's currency beside it when they differ. */
/* ONE FIELD. The person's pay is the number; a tenant with no person record falls back to the native copy the income
   hook keeps from that same number. The player-currency copy is never printed: a stored tenant can still carry one
   from the year he moved in (Karim Soliman read 112,069 against the board's 406 for the same nurse). */
export function tenantPayText(S, prop, person, t) {
  const fromPerson = Number(person?.career?.monthlyIncomeNative);
  const native = Number.isFinite(fromPerson) ? fromPerson : Number(t?.monthlyIncomeNative);
  const cid = prop.country || person?.residenceCountry || S.country;
  if (!Number.isFinite(native)) return 'pay not on file';
  if (cid === S.country) return formatMoney(native, cid);
  return `${formatMoney(native, cid)} (${formatMoney(Math.round(convertCurrency(native, cid, S.country, S.year)), S.country)})`;
}

/* v676bh - A REQUIREMENT IN THE PLAYER'S MONEY IS NOT A SALARY HE CAN COMPARE WITH HIS OWN. The New Town flat is in London and
   its card read "the rent it would let for here is 11,596 EGP/mo, and at 40% of pay a tenant needs to earn 28,992 EGP/mo": every
   figure right, and the sentence wrong, because 28,992 is a London tenant's pay converted into Egyptian money. He read it against
   the best job on his own Career list and concluded nobody could ever rent the flat. A home abroad now says the figure in its own
   money with the player's in brackets, and names whose income it is. */
function homeMoneyBoth(S, amountNative, countryId) {
  const native = Math.round(Number(amountNative) || 0);
  if (!countryId || countryId === S.country) return `${formatMoney(native, S.country)}/mo`;
  return `${formatMoney(native, countryId)}/mo (${formatMoney(Math.round(convertCurrency(native, countryId, S.country, S.year)), S.country)})`;
}

/* v223 T-void - THE EMPTY LINE NAMES THE PROPERTY IT IS ABOUT. It said "the empty flat" under a villa. */
function emptyWord(prop) {
  const w = { villa: 'villa', mansion: 'house', chalet: 'chalet', townhouse: 'house', twin_house: 'house', family_duplex: 'house', bungalow: 'house', duplex: 'duplex', studio: 'flat', apartment: 'flat', penthouse: 'flat' }[String(prop && prop.shape || '')];
  return w || 'property';
}
function renderTenantCardHtml(S, prop) {
  const sum = landlordSummary(S, prop);
  const t = sum.tenant;
  /* Batch58 playtest: a home listed or already sold still showed
     the candidates who asked about it, Sign buttons, and "a new
     tenant is found automatically most months" — none of which the
     signing writer now allows. The card reads the same state. */
  const noNewTenant = !!(prop.salePending
    || (prop.isUnit && buildingOfUnit(S, prop)?.salePending)
    || prop.convertingToPenthouse);
  const law = sum.law;
  const openDamage = sum.damage;
  const st = sum.depositSettlement;

  let tenantLine = '';
  if (t) {
    const person = S.people?.[t.personId];
    /* the tenancy's own score (payment record, repairs, renewals), not how the person feels about the player: that is the People card's affection, respect and trust */
    /* v676u - THE WORD IS HIS PAYMENT RECORD, NOT A RELATIONSHIP SCORE. "Tenancy standing good (96/100)" printed beside nineteen
       missed months in twenty, because the old word came from a score months of unpaid rent barely move. The line now reads the
       share of months he actually paid, and the count says it plainly. */
    const relWord = tenancyPaymentStanding(t);
    const monthsPaid = tenancyMonthsPaid(t);
    /* v676v - AFFORDABILITY BESIDE RELIABILITY. Reliability says how often he pays; it does not say whether the rent can come out of
       his wage at all. The card now prints both, and the second one is the same measure the month's roll reads. */
    const affordClause = rentAffordabilityClause(S, prop, t);
    /* v223 T-tenant - a tenant out of work is not "a Driver earning N": the pay is gone, so the line says so and drops it. A count of
       late payments prints only above 0 (a jobless tenant's arrears are not late payments, the engine books them apart). */
    tenantLine = `
      <div style="margin:6px 0">
        <strong>Tenant: ${esc(t.name)}</strong>, ${t.jobLost ? `out of work, was ${/^[aeiou]/i.test(t.jobTitle) ? 'an' : 'a'} ${esc(t.jobTitle)}` : `${esc(t.jobTitle)} at ${esc(t.employer)}, earning <strong class="figs">${esc(tenantPayText(S, prop, person, t))} a month</strong>`}${affordClause ? ` · ${esc(affordClause)}` : ''} · Pays on time: ${esc(relWord === 'strained' ? 'often late' : relWord)}${t.monthsHere > 0 ? ` (${monthsPaid} of ${t.monthsHere} month${t.monthsHere === 1 ? '' : 's'} paid on time)` : ''}
        <br><span class="muted">Here ${t.monthsHere} month${t.monthsHere === 1 ? '' : 's'} · ${t.lateMonths > 0 ? `${t.lateMonths} late payment${t.lateMonths === 1 ? '' : 's'} · ` : ''}Owes <strong class="figs">${esc(formatMoney(tenantArrearsLocal(S, prop, t), S.country))}</strong>${arrearsCapClause(S, prop, t) ? `, ${esc(arrearsCapClause(S, prop, t))}` : ''}${arrearsUnaccountedClause(S, prop, t) ? `, ${esc(arrearsUnaccountedClause(S, prop, t))}` : ''}${(() => { const pace = tenancyArrearsPaceLocal(S, prop, t); if (!pace) return ''; return pace.payingLocal > 0 ? ` · paying <strong class="figs">${esc(formatMoney(pace.payingLocal, S.country))}</strong> a month off it while they work` : (pace.waiting === 'work' ? (pace.capped ? ' · what they owe waits until they work again, and stops growing after six months' : (pace.growsLocal > 0 ? ' · what they owe grows <strong class="figs">' + esc(formatMoney(pace.growsLocal, S.country)) + '</strong> a month while they are out of work' : ' · what they owe waits until they work again')) : ' · what they owe waits until rent comes in'); })()}${t.eviction ? ` · <strong class="text-bad">Court case to make them leave, ${t.eviction.monthsLeft} month${t.eviction.monthsLeft === 1 ? '' : 's'} left at ${esc(t.eviction.court)}</strong>` : ''}${sum.noticeToLeave ? ` · <strong>Notice to leave: ${Math.max(1, Math.round(Number(sum.noticeToLeave.monthsLeft) || 1))} month${Math.round(Number(sum.noticeToLeave.monthsLeft) || 1) === 1 ? '' : 's'} left, rent due until they go</strong>` : ''}${graceWords(S, t)}</span>
      </div>`;
  } else {
    const afford = rentAffordability(S, prop);
    /* v676w - AN EMPTY HOME SAYS WHAT IT WOULD LET FOR AND WHAT PAY IT NEEDS. The card used to say only that the home was empty.
       Now it names the rent the market would take here, the pay a tenant needs for that rent to sit at or under 40% of it, and, when
       nobody in the country earns that, it says so with the best income in the country. v676an - THE CEILING IT QUOTES IS THE ONE THE
       LADDER READS: countryTopIncomeNative, the top of the whole distribution, not the board top, which stopped being the ceiling when
       v676af put households on profit in the pool. The figure is read from rentAffordability, so the sentence cannot drift from the
       gate, and it is income, not pay: the top of the distribution is not a wage. */
    const needNative = tenantPayNeededNative(S, prop);
    /* v676bh - whose income, and in which money. A home in the player's own country prints one figure; a home abroad prints the
       home's money first and the player's in brackets, and says whose pay the requirement is, so a London tenant's 5,505 GBP cannot
       be read as an Egyptian salary. */
    const homeCountry = prop.country || S.country;
    const abroad = homeCountry !== S.country;
    const rentWords = `<strong class="figs">${esc(homeMoneyBoth(S, afford.rentNative, homeCountry))}</strong>`;
    const needWords = `<strong class="figs">${esc(homeMoneyBoth(S, needNative, homeCountry))}</strong>`;
    const tenantWords = abroad ? `a tenant in ${esc(countryNameInSentence(afford.countryName))}` : 'a tenant';
    const whosePay = abroad ? ` That is pay in ${esc(countryNameInSentence(afford.countryName))}, not in ${esc(countryNameInSentence(getCountry(S.country).name))}.` : '';
    const emptyClause = afford.carriedBy === 'household'
      ? ` The rent it would let for here is ${rentWords}, and at ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of income it takes a household earning ${needWords}. No wage on the board reaches that: it takes the top of the distribution, so a home like this waits for one, and lets in the month one is looking.${whosePay}`
      : afford.affordable
      ? ` The rent it would let for here is ${rentWords}, and at ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of pay ${tenantWords} needs to earn ${needWords}.${noNewTenant ? ' No new tenant signs now.' : ' A new tenant is found automatically most months.'}${whosePay}`
      : ` No tenant in ${esc(countryNameInSentence(afford.countryName))} can take this rent on: the best income in the country is ${esc(homeMoneyBoth(S, afford.topIncomeNative, homeCountry))}, so ${Math.round(TENANT_MAX_RENT_SHARE * 100)}% of it is <strong class="figs">${esc(homeMoneyBoth(S, Math.round(afford.topIncomeNative * TENANT_MAX_RENT_SHARE), homeCountry))}</strong>, under the ${rentWords} this ${emptyWord(prop)} would let for.${whosePay}`;
    const search = noNewTenant ? null : tenantSearchFor(S, prop);
    const payWords = (c) => homeMoneyBoth(S, Number.isFinite(Number(c.wageNative)) ? c.wageNative : c.incomeNative, homeCountry);
    const candidatesHtml = search ? `
      <div style="margin:8px 0 2px"><strong>${search.list.length} ${search.list.length === 1 ? 'person' : 'people'} asked about ${esc(prop.name)}</strong> <span class="muted">· the rent is ${rentWords} · signing takes a deposit of ${esc(formatMoney(Math.round(convertCurrency(effectiveMonthlyRentNative(S, prop) * law.depositMonths, prop.country || S.country, S.country, S.year)), S.country))} (${law.depositMonths} ${law.depositMonths === 1 ? "month's" : "months'"} rent, held for the tenant, not income) · you receive ${esc(formatMoney(sum.rentNet.net, S.country))}/mo after the ${esc(formatMoney(sum.rentNet.fee, S.country))} agent fee (modelled estimate)</span></div>
      ${search.list.map((c, i) => `
        <div class="item-row" style="padding:6px 0;border-top:1px solid var(--line-soft)">
          <div class="item-row-main">
            <strong>${esc(c.fullName)}</strong>
            <span>${c.household
              ? `${esc(c.householdKind.charAt(0).toUpperCase() + c.householdKind.slice(1))}, living on ${esc(c.incomeSource)}, earning <strong class="figs">${esc(payWords(c))}</strong> · the rent is <strong>${c.rentSharePct}%</strong> of that income · reliability ${c.reliability}/100`
              : `${esc(c.jobTitle)} at ${esc(c.employer)}, earning <strong class="figs">${esc(payWords(c))}</strong> · the rent is <strong>${c.rentSharePct}%</strong> of their pay · reliability ${c.reliability}/100`}</span>
          </div>
          <button class="btn btn-sm" data-action="landlord-sign-tenant" data-id="${esc(prop.id)}" data-index="${i}">Sign ${esc(c.firstName)}</button>
        </div>`).join('')}
      <div style="margin-top:4px"><button class="btn btn-sm" data-action="landlord-close-search" data-id="${esc(prop.id)}">Not now</button></div>` : '';
    tenantLine = `
      <div style="margin:6px 0">
        <strong>No tenant right now.</strong>
        <span class="muted"> Empty ${sum.voidMonths} month${sum.voidMonths === 1 ? '' : 's'}, no rent coming in, ${voidMonthCostPriced(S, prop)
          ? `and the empty ${emptyWord(prop)} still costs <strong class="figs">${esc(formatMoney(voidMonthCostLocal(S, prop), S.country))}/mo</strong> in bills.`
          : `and no floor area is recorded for the empty ${emptyWord(prop)}, so its bills cannot be priced here.`}${emptyClause}</span>
        ${candidatesHtml}
      </div>`;
  }

  /* v676ap - the deposit names the months and the rent it was taken at, so a change to it next month can be checked
     against a figure that was already on the card. It prints the signing rent, never today's. */
  const atSigning = sum.deposit.held ? depositAtSigning(sum.deposit) : null;
  /* v676dj - A ONE-MONTH DEPOSIT IS ITS OWN SIGNING RENT. The card fell back to "taken at a rent no longer on file" whenever the
     signing rent was not stored, and for a deposit of one month the amount IS that rent: Sophie's 4,308 against a rent now at
     11,643, Luke's 93,715. The figure is read from the record, so a two-month deposit divides by its months and says so. */
  /* the record's own months and amount, and the rent the tenancy was signed at when the save holds one */
  const depMonthsRaw = Math.max(0, Math.round(Number(sum.deposit && sum.deposit.months) || 0));
  const depAmountRaw = Math.max(0, Math.round(Number(sum.deposit && sum.deposit.amountLocal) || 0));
  const signedRentLocal = Math.max(0, Math.round(Number(sum.deposit && sum.deposit.rentAtSigningLocal) || 0));
  const rentNowLocal = effectiveMonthlyRentLocal(S, prop);
  /* v676dp - A RENT THIS SAVE NEVER RECORDED IS SAID, NOT GUESSED. A deposit taken before the lease carried a signing rent cannot be
     checked against anything: Luke's 93,715 sits 5.3 times today's rent and Sophie's 4,308 sits below it, which is what an
     unrecorded field looks like from both sides. The card names the deposit and the rent the home stands at now and says the
     signing rent was never recorded. It does not divide the amount by the months to invent one, and it does not say the rent is
     "no longer on file", which would claim the game had lost a number it never had. */
  const signingWords = signedRentLocal > 0
    ? `, ${esc(monthsCountWord(depMonthsRaw || 1))} of the ${esc(formatMoney(signedRentLocal, S.country))} rent it was let at in ${esc(depositSigningYear(sum, S))}`
    : `, ${esc(monthsCountWord(depMonthsRaw || 1))} taken against a rent that was never recorded; the ${esc(emptyWord(prop))} stands at ${esc(formatMoney(rentNowLocal, S.country))} a month now`;
  const depositLine = sum.deposit.held ? `
    <div style="margin:6px 0"><strong>Deposit held: ${esc(formatMoney(sum.deposit.amountLocal, S.country))}</strong><span class="muted">${signingWords}</span></div>`
    : (st ? `<div style="margin:6px 0"><strong>Deposit argument waiting:</strong> <span class="muted">${esc(st.tenantName)} left, damage ${esc(formatMoney(st.totalLocal, S.country))} against a ${esc(formatMoney(st.depositLocal, S.country))} deposit. Decide below.</span></div>`
    : `<div style="margin:6px 0"><span class="muted">No deposit held on this property.</span></div>`);

  /* P4(c) - "0 months left" was printed for months while a renewal sat unanswered. A lease waiting on the player says so. */
  /* P4 item 9 - ONE WORD, TWO NUMBERS. The property card above this panel said "house prices strong (+7% real)" while the panel said
     "Market Falling (×0.88)". Both are true of what they measure - the villa's value rose with Egypt's house prices while the rent
     cycle sits 12% below its baseline - but the same word for two things reads as a contradiction. Rents are named here; house prices
     are named there. */
  const rentCycleWords = sum.market.state === 'falling' ? 'the fall in rents'
    : sum.market.state === 'rising' ? 'the rise in rents' : 'what homes like it let for now';
  /* v676t - the line says when the answer is due, in the same words the card uses. */
  const renewalDue = leaseRenewalDeadline(S, prop);
  /* v676ar - ONE SENTENCE, WHOLE. The renewal block used to end its sentence at the point where the tenant leaves and
     then hang the rent off the full stop: "Answer before May 1998 closes, or they leave. at 11,643 EGP/mo (condition
     32% ...)". The rent belonged to the sentence the last edit took the verb out of, so it gets a verb of its own, and
     the heading closes with a full stop instead of running into the sentence after it. The lease branch, which was
     already whole, keeps its shape. */
  const renewalNow = sum.lease.monthsLeft <= 0 && sum.lease.renewalOffered;
  /* v676ci - THE SENTENCE OFFERS ONLY WHAT THE BUTTONS CAN DO. It read "renew, raise the rent or sell with the tenant in
     place" for every tenant, and for a tenant whose pay does not carry the rent the card below offers none of the first two:
     the play tester's out-of-work tenant was told to renew or raise by the sentence and given one button that sells. The
     renewal's options are read once here and both the sentence and the buttons are written from that read, so the prose
     cannot promise a path the card does not have. */
  const renewLine = t ? tenancyOverLine(S, prop, t) : null;
  const renewNoPay = !!(renewLine && !(renewLine.payLocal > 0));
  const renewCapped = !!(renewLine && renewLine.payLocal > 0 && renewLine.over);
  /* v676cz - THE BLOCK READS IN ONE ORDER: the lease is up, the rent, what you can do, and when the answer is due. The rent
     used to arrive last, after the deadline sentence, so a price with no sentence of its own hung off the end of the block
     ("...or they leave. The rent is 11,643 EGP/mo"), and the offers said "or they leave" twice because the deadline already
     carries the consequence. The rent keeps its verb and sits with the lease; the offers are the choices and nothing else; the
     deadline states the consequence once. */
  const renewalOfferWords = renewNoPay
    ? 'sell with the tenant in place, or let them go at the lease end'
    : renewCapped
      ? 'renew at the most their pay can carry, sell with the tenant in place, or let them go at the lease end'
      : 'renew, raise the rent or sell with the tenant in place';
  /* v676dm - A PERCENTAGE WITH NO NOUN IS NOT A SENTENCE. The note read "condition 32% and flat rents are already in that rent":
     a bare figure the player has to decode, and "flat rents" for a home that may not be a flat. It names the scale and says what
     the market is doing in words. */
  const rentNote = `its condition, ${Math.round(sum.conditionPct)} out of 100, and ${esc(rentCycleWords)} are already reflected in that rent`;
  const rentFigure = `<strong class="figs">${esc(formatMoney(sum.rentLocal, S.country))}/mo</strong>`;
  const leaseLine = t ? `
    <div style="margin:6px 0">${renewalNow
      ? `<strong>Renewal waiting for your answer.</strong> <span class="muted">The ${Math.round(Number(sum.lease.termMonths) || 12)}-month lease is up. The rent is ${rentFigure}; ${rentNote}. You can ${renewalOfferWords}.${renewalDue ? ` ${esc(renewalDue.text)}` : ''}</span>`
      : `<strong>Lease: ${sum.lease.monthsLeft} month${sum.lease.monthsLeft === 1 ? '' : 's'} left</strong> <span class="muted">of a ${Math.round(Number(sum.lease.termMonths) || 12)}-month lease at ${rentFigure}; ${rentNote}.</span>`}
    </div>` : '';

  const damageHtml = openDamage.length ? `
    <div style="margin:6px 0">
      <strong>Damage waiting:</strong>
      ${openDamage.map(d => `
        <div class="item-row" style="padding:6px 0">
          <div class="item-row-main">
            <strong>${esc(d.label)}</strong>
            <span>${d.status === 'cheap-fixed' ? 'Cheap fix, may break again · ' : ''}Proper fix: <strong class="figs">${esc(formatMoney(d.costLocal, S.country))}</strong> · Cheap fix: <strong class="figs">${esc(formatMoney(Math.round(d.costLocal * 0.4), S.country))}</strong>${d.tenantCaused ? ' · Tenant-caused, comes out of the deposit at the end, not insurance' : ` (no insurance, may break again)${(() => { const w = insuranceClaimWords(S, prop, d); return w ? ` · ${esc(w)}` : ' · No cover pays for this'; })()}`}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px">
            <button class="btn btn-sm" data-action="landlord-fix-damage" data-id="${esc(prop.id)}" data-damage="${esc(d.id)}" data-mode="full">Fix properly (${esc(formatMoney(d.costLocal, S.country))})</button>
            <button class="btn btn-sm" data-action="landlord-fix-damage" data-id="${esc(prop.id)}" data-damage="${esc(d.id)}" data-mode="cheap">Fix cheaply (${esc(formatMoney(Math.round(d.costLocal * 0.4), S.country))})</button>
            <button class="btn btn-sm" data-action="landlord-fix-damage" data-id="${esc(prop.id)}" data-damage="${esc(d.id)}" data-mode="ignore">Ignore it</button>
          </div>
        </div>`).join('')}
    </div>` : '';

  const maintainCost = Math.max(250, Math.round((Number(prop.valueInPlayerMoney) || 0) * 0.008));
  const actions = [];
  if (!t) {
    /* A BUTTON THAT CAN ONLY REFUSE IS WORSE THAN NO BUTTON. With no tenant in the country able to pay this rent, the search
       button is not offered at all; the card's own line says why. */
    const afford = rentAffordability(S, prop);
    /* v223 - THE SAME BUTTON ON EVERY EMPTY PROPERTY. Where no tenant can pay the rent the button stays, disabled, and the line above it says why
       (the v508 card line), so an empty home never looks like a dead end and never offers a click that can only refuse. */
    /* v676w - THE BUTTON ASKS WHO IS INTERESTED, then the card lists them with their pay and the rent as a share of it. A disabled
       button states why beside it (the empty-home line above does). */
    const searching = !noNewTenant && !!tenantSearchFor(S, prop);
    actions.push(`<button class="btn btn-sm" data-action="landlord-find-tenant" data-id="${esc(prop.id)}"${(!afford.affordable || st?.status==='pending' || searching || noNewTenant) ? ' disabled' : ''}>${searching ? 'Candidates below' : 'Find a tenant now'}</button>`);
  }
  if (t && t.jobLost && !t.eviction) {
    /* v676ci - HIS OWN SHOP CAN TAKE HER. Same city, the shop's own going wage, one button: the tenancy and the business are
       two things he already owns, and this is where they meet. */
    for (const c of tenantHireCandidates(S, prop)) {
      const wageLocal = Math.round(convertCurrency(c.wageNative, prop.country || S.country, S.country, S.year));
      actions.push(`<button class="btn btn-sm" data-action="tenant-hire-at-shop" data-id="${esc(prop.id)}" data-biz="${esc(c.biz.id)}">Hire them at ${esc(c.biz.name)} (${esc(formatMoney(wageLocal, S.country))} a month)</button>`);
    }
    actions.push(`<button class="btn btn-sm" data-action="landlord-give-time" data-id="${esc(prop.id)}">Give them 3 months to find work</button>`);
    actions.push(`<button class="btn btn-sm" data-action="landlord-evict" data-id="${esc(prop.id)}">Go to court to make them leave (${esc(formatMoney(Math.round(sum.rentLocal * law.costRentMonths), S.country))}, about ${law.noticeMonths + law.courtMonths} months)</button>`);
  }
  if (t && sum.lease.monthsLeft <= 0) {
    /* v676au - THE CARD OFFERS WHAT THE RENEWAL WILL ACTUALLY SIGN. A renewal is a new tenancy, so the same 40% line the
       scene applies applies here: the button carries the capped figure and says why, and a tenant whose pay carries
       nothing the home can be kept on gets no renew button at all, with the reason where the button would be. */
    /* the same read the sentence above used, so the words and the buttons cannot disagree */
    const over = renewLine;
    if (over.over || !(over.payLocal > 0)) {
      if (!(over.payLocal > 0)) {
        actions.push(`<span class="muted">No pay to renew on. Give them three months to find work, or end the contract.</span>`);
      } else if (over.maxRentLocal > 0) {
        actions.push(`<button class="btn btn-sm" data-action="landlord-renew" data-id="${esc(prop.id)}" data-mode="carry">Renew at ${esc(formatMoney(over.maxRentLocal, S.country))} a month, the most ${esc(t.name)} can pay</button>`);
        actions.push(`<span class="muted">Their pay cannot cover ${esc(formatMoney(over.rentLocal, S.country))} a month. 40% of their pay is ${esc(formatMoney(over.maxRentLocal, S.country))}.</span>`);
      } else {
        actions.push(`<span class="muted">${esc(t.name)} has no pay for rent, so this contract cannot be renewed.</span>`);
      }
    } else {
      actions.push(`<button class="btn btn-sm" data-action="landlord-renew" data-id="${esc(prop.id)}" data-mode="same">Renew, same rent (${esc(formatMoney(sum.rentLocal, S.country))} a month)</button>`);
      actions.push(`<button class="btn btn-sm" data-action="landlord-renew" data-id="${esc(prop.id)}" data-mode="raise">Raise rent 5% (they may refuse)</button>`);
    }
    actions.push(`<button class="btn btn-sm" data-action="landlord-renew" data-id="${esc(prop.id)}" data-mode="sell">Sell with the tenant in it · you keep about ${esc(aboutMoney(homeSaleQuote(S, prop, { withTenant: true }).netProceeds, S.country))} after fees</button>`);
  }
  if (t && sum.noticeToLeave) {
    actions.push(`<span class="muted">Notice to leave is running: ${Math.max(1, Math.round(Number(sum.noticeToLeave.monthsLeft) || 1))} month${Math.round(Number(sum.noticeToLeave.monthsLeft) || 1) === 1 ? '' : 's'} left.</span>`);
  } else if (t) {
    /* Weak14-C: the button states the notice it gives, so the cost
       in time is known before the tap, like every other button. */
    actions.push(`<button class="btn btn-sm" data-action="landlord-end-tenancy" data-id="${esc(prop.id)}">End the contract${sum.lease.monthsLeft > 0 ? ` (${law.noticeMonths} month${law.noticeMonths === 1 ? "'s" : "s'"} ${sum.commercial ? 'commercial lease notice (modelled estimate)' : 'notice'}, rent due until they leave)` : ''}</button>`);
  }
  if ((prop.conditionPct ?? 100) < 98) {
    actions.push(`<button class="btn btn-sm" data-action="landlord-maintain" data-id="${esc(prop.id)}">Keep it in good shape · ${esc(formatMoney(maintainCost, S.country))} (condition +10)</button>`);
  }
  if (st && st.status === 'pending') {
    actions.push(`<button class="btn btn-sm" data-action="landlord-deposit" data-id="${esc(prop.id)}" data-choice="keep">Keep ${esc(formatMoney(st.totalLocal, S.country))} for damage</button>`);
    actions.push(`<button class="btn btn-sm" data-action="landlord-deposit" data-id="${esc(prop.id)}" data-choice="return">Return full deposit (${esc(formatMoney(st.depositLocal, S.country))})</button>`);
    actions.push('<span class="muted">No court choice here. No fee is charged.</span>');
  }

  return `
    <div style="border-top:1px solid var(--line-soft);padding-top:10px;margin-top:10px">
      <strong>${esc(prop.name)}${prop.country !== S.country ? ` (${esc(getCountry(prop.country).name)})` : ''}</strong>
      <span class="muted"> · Condition <strong>${Math.round(sum.conditionPct)}%</strong> · Rent <strong class="figs" style="white-space:nowrap">${esc(formatMoney(sum.rentNet.gross, S.country))} a month</strong>, agent fee <strong class="figs" style="white-space:nowrap">${esc(formatMoney(sum.rentNet.fee, S.country))}</strong>, you receive <strong class="figs" style="white-space:nowrap">${esc(formatMoney(sum.rentNet.net, S.country))}</strong> · ${esc(rentCycleEffectWords(sum.market.state, sum.market.rentIndex))}</span>
      ${tenantLine}
      ${depositLine}
      ${leaseLine}
      ${damageHtml}
      ${actions.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">${actions.join('')}</div>` : ''}
    </div>`;
}

/* The landlord section on the Real Estate tab: one card per rented-out
   long-term property, plus the market card. Properties the player
   lives in, rent to holiday guestss and empty owned homes are not landlord
   properties — they have no tenant to show. */
/* v676ck - THE CLOCK THE PLAYER STARTED IS ON THE CARD. "You gave them 3 months to find work" said how much time there was and
   never when it ran out, so a landlord had no way to see the countdown he had just paid for. The line names the month it ends. */
/* v676cn - WHAT WAS GIVEN AND WHAT IS LEFT ARE TWO FACTS. A save that is already mid-grace when this ships has no grant on file,
   and a missing grant is not filled in by guessing: those cards print the months that are left and the month the grace ends, and
   claim nothing about what was given. */
function graceWords(S, t) {
  const left = Number(t && t.graceMonthsLeft) || 0;
  /* v676ct - THE TIME THAT ENDED EARLY IS STILL A FACT ABOUT THE TENANCY. When they find work inside the grace the countdown is
     cleared, and the card used to say nothing at all, so the three months you gave them looked like they had never existed. */
  const ended = t && t.graceEndedEarly && Number(t.graceEndedEarly.year) ? t.graceEndedEarly : null;
  if (!(left > 0)) return ended
    ? ` · The time you gave them ended in ${MONTH_NAMES[Math.max(0, Math.min(11, (Number(ended.month) || 1) - 1))]} ${ended.year}${ended.employer ? `, when they found work at ${esc(ended.employer)}` : ', when they found work'}`
    : '';
  const given = Number(t && t.graceMonthsGiven) || 0;
  const months = (n) => `${n} month${n === 1 ? '' : 's'}`;
  const until = graceUntilWords(S, t);
  return given > 0
    ? ` · You gave them ${months(given)} to find work: ${months(left)} left${until}`
    : ` · Time to find work: ${months(left)} left${until}`;
}
function graceUntilWords(S, t) {
  const n = Number(t && t.graceMonthsLeft) || 0;
  if (!(n > 0)) return '';
  /* v676ct - THE MONTH THE ENGINE WILL END IT, NOT THE LAST MONTH IT RUNS. This read this month plus months-left minus one, which
     named the last month the grace runs; the engine clears the field in the month after that, so a grant of three months made in
     May said "until July" and ended in August. One date, computed the way the countdown computes it. */
  const idx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1) + n;
  const m = ((idx - 1) % 12) + 1, y = Math.floor((idx - 1) / 12);
  /* v676dd - THE DATE IS A LIMIT, NOT A PROMISE. "3 months left, until August 1998" reads as a guarantee of three months, and the
     grace can end in June because she found work: the tester's card promised August and the diary said it ended early. The same
     month, computed the same way, now reads as the end of the limit. */
  return `, at most until ${MONTH_NAMES[m - 1] || ''} ${y}`;
}

/* Batch13/16: tax and insurance, grouped by property. Compact card
   per home: tap to open the cover choices. Totals stay at the top. */
export function renderChargesCardHtml(S) {
  const groups = (S.housing?.properties || []).filter(Boolean).map(prop => ({
    title: prop.name,
    homes: (Array.isArray(prop.units) && prop.units.length ? prop.units : [prop]).filter(p => p && !p.ruralCabin)
  })).filter(g => g.homes.length);
  const homes = groups.flatMap(g => g.homes);
  if (!homes.length) return '';
  let taxTotal = 0, premiumTotal = 0, noCover = 0, waitingTotal = 0; const waitingLabels = [];
  const homeCard = (p) => {
    const ins = normalizePropertyInsurance(S, p);
    const q = propertyChargesForMonth(S, p);
    taxTotal += q.taxLocal; premiumTotal += q.premiumLocal;
    const commercial = isShopOrOffice(p);
    if (!commercial && (ins.cover === 'none' || ins.lapsed)) noCover += 1;
    const coverBtns = commercial ? '' : Object.keys(HOME_COVER).map(key => {
      const price = key === 'none' ? 0
        : propertyChargesForMonth(S, { ...p, insurance: { ...ins, cover: key } }).premiumLocal;
      const label = key === 'none' ? 'No insurance'
        : `${HOME_COVER[key].label} · ${formatMoney(price, S.country)}/mo · pays ${Math.round(HOME_COVER[key].paysShare * 100)}%`;
      return `<button class="btn btn-sm${ins.cover === key ? ' btn-navy' : ''}" data-action="prop-insurance" data-id="${esc(p.id)}" data-cover="${key}"${ins.cover === key ? ' disabled' : ''}>${esc(label)}</button>`;
    }).join('');
    const claimsPaid = (ins.claims || []).reduce((n, c) => n + (Number(c.paidLocal) || 0), 0);
    const lastClaim = (ins.claims || [])[(ins.claims || []).length - 1] || null;
    const openDamage = (p.landlord?.damage || []).filter(d => d.status === 'open' || d.status === 'ignored');
    /* Batch21: a claim waiting is on the closed card line, not hidden
       inside the tap — the player who paid the monthly cover can see
       what it will pay back before he opens anything. */
    const waitingClaim = openDamage.reduce((n, d) => n + insuranceClaimFor(S, p, d), 0);
    if (openDamage.length) {
      waitingLabels.push(...openDamage.map(d => d.label));
      waitingTotal += waitingClaim;
    }
    const note = commercial ? 'Tax only. Home insurance does not cover a shop or office, so you pay nothing for cover here.'
      : ins.lapsed ? 'Cover stopped. The last monthly payment was not paid, so damage now is your bill in full.'
      : ins.cover === 'none' ? 'No cover. Damage here is your bill in full.'
      : `Pays ${Math.round(HOME_COVER[ins.cover].paysShare * 100)}% of a proper repair, after the first part you pay yourself (the excess). Damage your tenant caused comes from the deposit, not insurance.`;
    const damageRows = openDamage.map(d => {
      const b = insuranceClaimBreakdown(S, p, d);
      const claimLine = d.tenantCaused
        ? 'Tenant-caused: it comes out of the deposit at the end, not insurance.'
        : insuranceClaimWords(S, p, d)
          || 'No cover pays for this. A proper fix is your bill in full.';
      /* A tenanted home already carries these fix buttons on its
         landlord card above; a home you live in, an empty home and a
         holiday let had none once the scene was gone, so the buttons
         live here for those and only there. */
      const onLandlordCard = p.rentedOut && !p.ownerOccupied
        && p.id !== S.housing?.currentHomeId && p.tenantMode !== 'short_term';
      return `<div class="item-row" style="padding:6px 0" data-open-damage="${esc(d.id)}">
          <div class="item-row-main"><strong>${esc(d.label)}</strong>
          <span>Proper fix ${esc(formatMoney(d.costLocal, S.country))} · cheap fix ${esc(formatMoney(Math.round(d.costLocal * 0.4), S.country))} (no insurance, may break again). ${esc(claimLine)}${onLandlordCard ? ' Fix it from the landlord card above.' : ''}</span></div>
          ${onLandlordCard ? '' : `<div style="display:flex;flex-wrap:wrap;gap:5px">
            <button class="btn btn-sm" data-action="landlord-fix-damage" data-id="${esc(p.id)}" data-damage="${esc(d.id)}" data-mode="full">Fix properly (${esc(formatMoney(d.costLocal, S.country))}${b.claimLocal > 0 ? `, insurance pays ${esc(formatMoney(b.claimLocal, S.country))} back` : ''})</button>
            <button class="btn btn-sm" data-action="landlord-fix-damage" data-id="${esc(p.id)}" data-damage="${esc(d.id)}" data-mode="cheap">Fix cheaply (${esc(formatMoney(Math.round(d.costLocal * 0.4), S.country))})</button>
            <button class="btn btn-sm" data-action="landlord-fix-damage" data-id="${esc(p.id)}" data-damage="${esc(d.id)}" data-mode="ignore">Leave it for now</button>
          </div>`}
        </div>`;
    }).join('');
    return `
      <details data-insurance-home="${esc(p.id)}" style="border-top:1px solid var(--line-soft);padding:6px 0"${ins.lapsed || openDamage.length ? ' open' : ''}>
        <summary style="cursor:pointer"><strong>${esc(p.name)}</strong> <span class="muted">· ${commercial ? 'Tax only' : esc(HOME_COVER[ins.cover].label)}${!commercial && ins.cover !== 'none' ? ` ${esc(formatMoney(q.premiumLocal, S.country))}/mo` : ''} · Tax ${esc(formatMoney(q.taxLocal, S.country))}/mo${!commercial && ins.lapsed ? ' · <strong class="text-bad">cover stopped</strong>' : ''}${openDamage.length ? ` · <strong>Damage waiting: ${esc(openDamage.map(d => d.label).join(', '))}${waitingClaim > 0 ? ` — insurance pays ${esc(formatMoney(waitingClaim, S.country))} back on a proper fix` : ' — no insurance pays for it'}</strong>` : ''}</span></summary>
        <div class="muted" style="margin:4px 0">${esc(note)}${claimsPaid > 0 ? ` Insurance has paid out ${esc(formatMoney(claimsPaid, S.country))} so far${lastClaim ? `; last claim ${esc(lastClaim.label)} in ${lastClaim.month}/${lastClaim.year}: paid ${esc(formatMoney(lastClaim.paidLocal, S.country))} of a ${esc(formatMoney(lastClaim.costLocal, S.country))} repair, you paid ${esc(formatMoney(Number(lastClaim.yourShareLocal) || Math.max(0, (Number(lastClaim.costLocal) || 0) - (Number(lastClaim.paidLocal) || 0)), S.country))}` : ''}.` : ''}</div>
        ${damageRows}
        <div style="display:flex;flex-wrap:wrap;gap:5px">${coverBtns}</div>
      </details>`;
  };
  const groupsHtml = groups.map(g => g.homes.length === 1 && g.homes[0].name === g.title
    ? homeCard(g.homes[0])
    : `<div style="margin-top:8px"><strong>${esc(g.title)}</strong> <span class="muted">· ${g.homes.length} ${g.homes.length===1?'unit':'units'}, cover chosen per flat</span>${g.homes.map(homeCard).join('')}</div>`).join('');
  return `
    <div class="card">
      <div class="section-head">
        <h3>Tax and insurance on homes you own</h3>
        <span class="muted">Monthly · tax is an estimate</span>
      </div>
      <div data-insurance-total style="position:sticky;top:0;z-index:2;background:var(--card,#fff);padding:6px 0;border-bottom:1px solid var(--line-soft)"><strong>Total ${esc(formatMoney(taxTotal + premiumTotal, S.country))}/mo</strong> <span class="muted">· Tax ${esc(formatMoney(taxTotal, S.country))}/mo · Insurance ${esc(formatMoney(premiumTotal, S.country))}/mo · ${homes.length} ${homes.length === 1 ? 'unit' : 'units'}${noCover ? ` · ${noCover} with no cover` : ''} (${homes.filter(p=>!isShopOrOffice(p)).length} ${homes.filter(p=>!isShopOrOffice(p)).length === 1 ? 'home' : 'homes'} can have cover) · Tap one to change its cover. Tax and cover stop when you sell.</span></div>
      ${/* Fold-home-shop/batch29: one row per home printed straight under
           the sticky total; the rows fold, and damage waiting or stopped
           cover opens the fold so the fix buttons stay in sight. The
           waiting claim stays on the fold's own head line, in plain
           words, before any tap (batch21). The pill counts homes, or
           units when a shop/office is among them. */''}
      <details class="tap-section" data-panel="home-tax-list"${homes.some(p => (p.landlord?.damage || []).some(d => d.status === 'open' || d.status === 'ignored') || p.insurance?.lapsed) ? ' open' : ''}><summary><span>Each flat, shop and office, tax and cover${waitingLabels.length ? ` · <strong>Damage waiting: ${esc(waitingLabels.join(', '))}${waitingTotal > 0 ? ` — insurance pays ${esc(formatMoney(waitingTotal, S.country))} back on a proper fix` : ' — no insurance pays for it'}</strong>` : ''}</span><span class="hud-pill">${homes.length} ${homes.some(p => isShopOrOffice(p)) ? (homes.length === 1 ? 'unit' : 'units') : (homes.length === 1 ? 'home' : 'homes')} · tap to open</span></summary>
      ${groupsHtml}
      </details>
    </div>`;
}

export function renderLandlordSectionHtml(S) {
  migrateBuildingUnits(S);
  const props = allLettableHomes(S).filter(p =>
    p && p.rentedOut && !p.ownerOccupied && p.id !== S.housing?.currentHomeId && p.tenantMode !== 'short_term');
  const marketHtml = renderMarketCardHtml(S);
  const chargesHtml = renderChargesCardHtml(S);
  if (!props.length && !marketHtml && !chargesHtml) return '';
  if (!props.length) return chargesHtml + marketHtml;
  /* An aged portfolio can hold dozens of tenancies; every card open
     made the page endless. Past six, each tenancy folds to its name,
     tenant and rent, and opens on tap. Nothing is hidden from the
     search or the buttons inside. */
  const fold = props.length > 6;
  const card = (p) => {
    const html = renderTenantCardHtml(S, p);
    if (!fold) return html;
    const t = p.landlord?.tenant;
    const head = `${esc(p.name)} · ${t ? `rented to ${esc(t.name)}` : 'no tenant right now'} · ${esc(formatMoney(effectiveMonthlyRentLocal(S, p), S.country))} a month`;
    return `<details class="landlord-fold"><summary><strong>${head}</strong> <span class="muted">tap to open</span></summary>${html}</details>`;
  };
  return `
    <div class="card">
      <div class="section-head">
        <h3>Being a Landlord</h3>
        <span class="muted">${props.length} ${props.length === 1 ? 'tenancy' : 'tenancies'} · rent, deposits and damage</span>
      </div>
      ${props.map(card).join('')}
    </div>
    ${chargesHtml}
    ${marketHtml}`;
}

/* Kept for the verify script: the maintenance price the button shows,
   so the UI and the action can never disagree. */
export function maintainCostLocal(S, prop) {
  return Math.max(250, Math.round((Number(prop?.valueInPlayerMoney) || 0) * 0.008));
}
