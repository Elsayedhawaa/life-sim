/* ============================================================================
   Turn Result Card (src/ui/turnResult.js)
   After every Next Month / Advance Year / Skip Quiet Year / decision choice,
   a dismissible card says out loud what the turn did: money in and out,
   vital changes, and the new story lines. Before this, the game re-rendered
   silently and the player had to hunt the journal for what happened.
   Pure UI: reads the same journal and ledger the game already writes.
   ========================================================================== */

import { MONTH_NAMES } from '../core/schema.js';
import { formatMoney, getCountry, aboutMoney, cityBelongsToCountry } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { entryDelta, entryCurrencyIsCurrent } from '../core/ledgerCurrency.js';
import { esc, countryLevelNarrative } from './views.js';
import { isInJail } from '../systems/jail.js';

function num(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

/* Capture everything a turn can move. Journal and ledger are newest-first,
   so new entries are the ones before the previous top id. */
export function snapshotTurn(S) {
  const p = S.player || {};
  const v = p.vitals || {};
  return {
    year: S.year,
    month: S.month,
    country: S.country,
    age: num(p.age),
    cash: num(S.money && S.money.cash),
    savings: num(S.money && S.money.savings),
    health: num(v.health),
    happiness: num(v.happiness),
    smarts: num(v.smarts),
    looks: num(v.looks),
    calm: 100 - num(v.stress),
    skills: Object.fromEntries(Object.entries(S.skills || {}).filter(([, v]) => Number.isFinite(v))),
    relationships: Object.fromEntries(Object.entries(S.people || {}).filter(([, person]) => person?.alive).map(([id, person]) => [id, {
      name: person.firstName || person.fullName || 'Someone',
      affection: num(person.rel?.affection), trust: num(person.rel?.trust), respect: num(person.rel?.respect),
    }])),
    journalTopId: S.journal && S.journal[0] ? S.journal[0].id : null,
    ledgerTopId: S.ledger && S.ledger[0] ? S.ledger[0].id : null
  };
}

function newEntriesSince(list, topId) {
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const e of list) {
    if (!e || e.id === topId) break;
    out.push(e);
  }
  return out;
}

function monthLabel(S) {
  return S.pacing === 'monthly'
    ? `${MONTH_NAMES[(S.month - 1) % 12].slice(0, 3)} ${S.year}`
    : `Year ${S.year}`;
}

/* kind: 'month' | 'year' | 'fastforward' | 'choice' */
export function buildTurnResult(S, before, kind, stepsRun = 1) {
  const p = S.player || {};
  const after = snapshotTurn(S);

  let title;
  if (kind === 'choice') {
    title = 'Decision result';
  } else if (kind === 'fastforward') {
    /* v364 accuracy fix: a skip below 18 runs ONE YEAR per step (the
       childhood branch of advanceSingleTurn), so the old "N months later"
       line was wrong on every childhood skip. The span now comes from the
       recorded year delta on a childhood run and from the step count on a
       monthly run. */
    const childhoodRun = before.age < 18;
    const yearsPassed = Math.max(0, after.year - before.year);
    const spanTxt = childhoodRun
      ? `${yearsPassed} year${yearsPassed === 1 ? '' : 's'}`
      : `${stepsRun} month${stepsRun === 1 ? '' : 's'}`;
    title = `${spanTxt} later, ${monthLabel(S)}, age ${after.age}`;
    /* Say WHY a skip stopped early, or it reads as 'Skip ahead only does 1 month'. */
    if (S.activeScene) title += `, stopped at a decision that needs you: ${S.activeScene.title || 'open card'}`;
  } else if (S.pacing === 'monthly') {
    title = `${monthLabel(S)} · Age ${after.age}`;
  } else {
    title = `A year passes, age ${after.age}, ${S.year}`;
  }

  /* Money: net change plus the movements, grouped by label. */
  /* A move to another country converts the balances. Old and new amounts are in different currencies, so they are never subtracted from each other:
     the change shown is against the old balance converted at the same rate, and the conversion is its own line (old amount to new amount). */
  const moved = before.country && before.country !== S.country;
  /* Turkey's 2005 redenomination (Law No. 5083): balances at the turn's
     start are old lira, at its end new lira. Like a country move, the two
     units are never subtracted — the old balance is divided by 1,000,000
     first, and the unit change is its own line. */
  const redenom = !moved && before.country === 'tur' && S.country === 'tur' && (Number(before.year) || 0) < 2005 && S.year >= 2005;
  const conv = v => moved ? Math.round(convertCurrency(v, before.country, S.country, S.year) * 100) / 100 : redenom ? Math.round(v / 10000) / 100 : v;
  const cashDelta = Math.round((after.cash - conv(before.cash)) * 100) / 100;
  const savingsDelta = Math.round((after.savings - conv(before.savings)) * 100) / 100;
  const fxLines = [];
  if (moved) {
    if (before.cash) fxLines.push(`Cash: ${formatMoney(before.cash, before.country)} became ${formatMoney(conv(before.cash), S.country)}`);
    if (before.savings) fxLines.push(`Savings: ${formatMoney(before.savings, before.country)} became ${formatMoney(conv(before.savings), S.country)}`);
  }
  if (redenom) {
    if (before.cash) fxLines.push(`Lira change: cash ${formatMoney(before.cash, 'tur')} (old lira) is ${formatMoney(conv(before.cash), 'tur')} in new lira. The value is unchanged`);
    if (before.savings) fxLines.push(`Lira change: savings ${formatMoney(before.savings, 'tur')} (old lira) is ${formatMoney(conv(before.savings), 'tur')} in new lira. The value is unchanged`);
  }
  /* v701 - A STATEMENT'S TOTAL IS THE SUM OF ITS OWN LINES. The cash total
     was the real cash change while the lines under it mixed cash and savings
     entries: a month with savings interest printed Salary +1,530, living
     costs -1,068, housing -350, interest +4.37 (adds to +116.37) beside
     "Cash change +112". The two accounts are printed apart now, each with its
     own total, and any movement the ledger does not name gets a line of its
     own, so a printed column always adds up to the printed total. */
  const cashMoves = new Map();
  const savingsMoves = new Map();
  const moveCounts = new Map();
  let wentWithout = 0;
  for (const e of newEntriesSince(S.ledger, before.ledgerTopId)) {
    if (e.account !== 'cash' && e.account !== 'savings') continue;
    if (e.category === 'credit_limit') { wentWithout += entryDelta(S, e); continue; } /* costs you went without: not income, shown as its own note */
    if (e.category === 'fx') continue; /* pure currency conversion is not spending or income */
    const key = (e.label || 'Payment').replace(e.category === 'monthly_settlement' ? / \(\d{1,2}\/\d{4}\)$/ : /$^/, '');
    const k2 = entryCurrencyIsCurrent(S, e) ? key : `${key} (paid in ${e.currency}, shown in ${getCountry(S.country).currency})`;
    const target = e.account === 'cash' ? cashMoves : savingsMoves;
    target.set(k2, Math.round(((target.get(k2) || 0) + entryDelta(S, e)) * 100) / 100);
    moveCounts.set(k2, (moveCounts.get(k2) || 0) + 1);
  }
  /* Slice C: an aggregated line says how many months it covers. A Skip
     Ahead total must never read as one month's rent, pay or debt. */
  const spanMonths = kind === 'fastforward' && before.age >= 18 ? stepsRun
    : kind === 'year' || (kind !== 'choice' && S.pacing !== 'monthly') ? 12 : 1;
  if (spanMonths > 1) {
    for (const map of [cashMoves, savingsMoves]) {
      for (const [label, delta] of [...map.entries()]) {
        const n = moveCounts.get(label) || 1;
        if (n <= 1) continue;
        map.delete(label);
        const clean = label.replace(/\b(monthly|per month|a month|\/month|\/mo)\b/gi, '').replace(/\s{2,}/g, ' ').replace(/[\s,·-]+$/, '');
        map.set(`${clean} (${n} months together)`, delta);
      }
    }
  }
  const toLines = (m) => [...m.entries()]
    .map(([label, delta]) => ({ label, delta }))
    .filter(l => l.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const cashLines = toLines(cashMoves);
  const savingsLines = toLines(savingsMoves);
  /* The residue, if the balance moved for a reason no ledger line names: a
     named line, never a quiet difference inside the total. */
  const round2 = v => Math.round(v * 100) / 100;
  const cashResidue = round2(cashDelta - cashLines.reduce((a, l) => a + l.delta, 0));
  if (cashResidue !== 0) cashLines.push({ label: 'Cash that moved with no named record this turn', delta: cashResidue, unexplained: true });
  const savingsResidue = round2(savingsDelta - savingsLines.reduce((a, l) => a + l.delta, 0));
  if (savingsResidue !== 0) savingsLines.push({ label: 'Savings that moved with no named record this turn', delta: savingsResidue, unexplained: true });
  const moneyLines = cashLines;

  /* Vitals: only what actually moved. */
  const vitalDeltas = [];
  const pushVital = (label, d) => {
    const r = Math.round(d);
    if (r !== 0) vitalDeltas.push({ label, delta: r });
  };
  pushVital('Health', after.health - before.health);
  pushVital('Happiness', after.happiness - before.happiness);
  pushVital('Smarts', after.smarts - before.smarts);
  pushVital('Looks', after.looks - before.looks);
  pushVital('Peace of Mind', after.calm - before.calm);

  const skillLabels = { charisma: 'People skills', financialIq: 'Money skills', fitness: 'Fitness', creativity: 'Creativity', wasta: 'People you know' };
  const skillDeltas = Object.entries(after.skills).filter(([key]) => before.skills?.[key] !== undefined)
    .map(([key, value]) => ({ label: skillLabels[key] || key, delta: Math.round(value - before.skills[key]) })).filter(item => item.delta !== 0);
  const relationshipDeltas = [];
  for (const [id, person] of Object.entries(after.relationships)) {
    const old = before.relationships?.[id];
    if (!old) continue;
    for (const key of ['affection', 'trust', 'respect']) {
      const delta = Math.round(person[key] - old[key]);
      if (delta) relationshipDeltas.push({ label: `${person.name}: ${key}`, delta });
    }
  }

  /* Story: the new journal lines, oldest first so it reads in order. */
  const storyLines = newEntriesSince(S.journal, before.journalTopId)
    .map(e => e.text)
    .filter(Boolean)
    .reverse()
    .slice(0, 4);

  return {
    title,
    kind,
    builtYear: S.year,
    builtMonth: S.month,
    /* v2.31: freeze the currency at build time. A card built before a
       country move used to re-render its old-currency amounts with the new
       country's symbol (July UK payslip shown as EUR after landing in DE). */
    country: S.country,
    cashDelta,
    cashBalance: after.cash,
    savingsDelta,
    moneyLines,
    savingsLines,
    fxLines,
    vitalDeltas,
    skillDeltas,
    relationshipDeltas,
    storyLines,
    ageDelta: after.age - before.age,
    sceneWaiting: !!S.activeScene,
    gameOver: !!S.gameOver,
    wentWithout: Math.round(wentWithout)
  };
}

/* v704 - exact everywhere or nowhere. The money column used to compact a
   total to "+13.6M EGP" while the lines under it were printed to the pound,
   so a player could not add the column up. Every figure on this card is now
   exact, and the totals equal the sum of their printed lines. */
function signedMoney(delta, country) {
  const abs = formatMoney(Math.abs(delta), country);
  return `${delta > 0 ? '+' : '−'}${abs}`;
}

export function renderTurnResultCardHtml(S, uiState) {
  const r = uiState && uiState.turnResult;
  if (!r) return '';
  const rc = r.country || S.country;

  /* THE GAZETTE (W121): the turn card is the front page of a newspaper that
     reports only this life. Every figure and line still comes from
     buildTurnResult (the recorded journal and ledger); this is presentation
     only. GAME DESIGN CALLS (mine, unsourced):
     - "The Gazette" is an invented, generic masthead. It is never
       place-named, so it cannot be mistaken for a real paper.
     - The dateline prints recorded state only: city, country, month/year.
       No weekday: the game does not track one, and printing one would be
       invented precision.
     - r.title (pacing, age, why a skip stopped early) becomes the small
       kicker line; the masthead owns place and date.
     - The oldest new journal line of the turn is the headline; the rest
       run as briefs, two columns on wide screens. Every line still passes
       countryLevelNarrative, verbatim journal text as before.
     - The cash block becomes "The Markets"; currency conversions are
       a "Currency" note inside it. The numbers do not change.
     - Fraunces (--font-display, vendored for the storybook theme) sets the
       masthead and headline; body text keeps the UI font. */
  const dateline = [cityBelongsToCountry(S.city, rc) ? S.city : null, getCountry(rc).name].filter(Boolean).join(', '); /* never London, Egypt */
  /* The paper is dated the month it reports, not whatever month the
     player reopens it in; cash on hand and a waiting decision are
     today's facts and read live, so neither goes stale under it. */
  const issueDate = S.pacing === 'monthly'
    ? `${MONTH_NAMES[((r.builtMonth || S.month) - 1) % 12]} ${r.builtYear || S.year}`
    : `The Year ${r.builtYear || S.year}`;
  const cashNow = rc === S.country ? num(S.money && S.money.cash) : num(r.cashBalance);
  const sceneWaitingNow = !!S.activeScene;

  const headline = r.storyLines.length ? countryLevelNarrative(r.storyLines[0], S) : '';
  const briefs = r.storyLines.slice(1);

  const marketsInner = [];
  /* Each account prints its own total and every line under it: the column
     adds up to the number above it, with no "and N more movements" cutting
     the sum short. */
  const accountBlock = (label, total, lines) => {
    const cls = total > 0 ? 'text-good' : total < 0 ? 'text-bad' : '';
    const txt = total === 0 ? '±0' : signedMoney(total, rc);
    return `<div class="muted">${esc(label)}</div>
      <div class="trc-net mono ${cls}">${esc(txt)}</div>
      ${lines.length ? `<ul class="trc-lines">
        ${lines.map(l => `<li><span>${esc(l.label)}</span><span class="figs ${l.delta >= 0 ? 'text-good' : 'text-bad'}">${esc(signedMoney(l.delta, rc))}</span></li>`).join('')}
      </ul>` : ''}`;
  };
  const savingsLines = Array.isArray(r.savingsLines) ? r.savingsLines : [];
  if (r.cashDelta !== 0 || r.moneyLines.length > 0 || savingsLines.length || (r.fxLines || []).length) {
    if ((r.fxLines || []).length) marketsInner.push(`<div class="muted">Currency: conversion, not a cost</div><ul class="trc-lines">${r.fxLines.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul>`);
    if (r.cashDelta !== 0 || r.moneyLines.length || !savingsLines.length) marketsInner.push(accountBlock('Cash change', r.cashDelta, r.moneyLines));
    if (r.savingsDelta !== 0 || savingsLines.length) marketsInner.push(accountBlock('Savings change', r.savingsDelta, savingsLines));
  }
  if (isInJail(S)) {
    /* A silent zero is a lie by omission: say why no pay came in. (Deploy 17.) */
    marketsInner.push(`<div class="trc-note">Inside this month: no pay came in.</div>`);
  }
  if (S.player.age >= 18) {
    marketsInner.push(`<div class="trc-note">Cash on hand: <strong class="figs ${cashNow < 0 ? 'text-bad' : ''}">${esc(formatMoney(cashNow, rc))}</strong></div>`);
  }
  const marketsBit = marketsInner.length
    ? `<div class="gz-markets"><div class="gz-box-label">${r.kind === 'month' ? 'Money this month' : r.kind === 'year' ? 'Money this year' : 'Money'}</div>${marketsInner.join('')}</div>`
    : '';

  const vitalsBit = r.vitalDeltas.length
    ? `<div class="trc-vitals">${r.vitalDeltas.map(v =>
        `<span class="trc-chip ${v.delta > 0 ? 'text-good' : 'text-bad'}">${esc(v.label)} ${v.delta > 0 ? '+' : '−'}${Math.abs(v.delta)}</span>`).join('')}</div>`
    : '';

  const extraChanges = [...(r.skillDeltas || []), ...(r.relationshipDeltas || [])];
  const extraBit = extraChanges.length
    ? `<details class="trc-details" ${r.kind === 'choice' ? 'open' : ''}><summary>Skills & relationships (${extraChanges.length})</summary><div class="trc-vitals">${extraChanges.map(item => `<span class="trc-chip ${item.delta > 0 ? 'text-good' : 'text-bad'}">${esc(item.label)} ${item.delta > 0 ? '+' : '−'}${Math.abs(item.delta)}</span>`).join('')}</div></details>`
    : '';

  const quiet = r.cashDelta === 0 && !r.vitalDeltas.length && !r.storyLines.length && !extraChanges.length && !sceneWaitingNow && !r.gameOver;

  const noteBits = [];
  if (S.player.age >= 18 && cashNow <= 0) {
    noteBits.push(`<div class="trc-note text-bad">${cashNow < 0
      ? `Cash shortfall: ${esc(formatMoney(Math.abs(cashNow), rc))}. Being overdrawn lowers your credit score and raises stress each month. Cut costs, earn money or sell assets.`
      : 'No cash left. Paid activities need cash; free activities are still available.'}</div>`);
  }
  /* Weak18-E: a residue line says what it is and where the named
     record lives, instead of "Other cash movements" with no account. */
  if ([...r.moneyLines, ...savingsLines].some(l => l.unexplained || /no named record|Other (cash|savings) movements/.test(l.label))) {
    noteBits.push('<div class="trc-note">The line marked as moving with no named record is the part of the balance change no single payment or receipt this turn explains. It is shown so the column adds up to the real change, not hidden inside another line. Every named payment is in your money record on the Finance tab.</div>');
  }
  if (r.moneyLines.some(l => /Monthly (housing|living costs|debt payments|family support)/.test(l.label))) {
    noteBits.push('<span title="Bills already deducted." aria-label="Information">ⓘ</span>');
  }
  if (r.wentWithout > 0) noteBits.push(`<div class="trc-note text-bad">You are at your credit limit, so about ${esc(aboutMoney(r.wentWithout, rc))} of this month's costs went unpaid. You went without, and your health, happiness and calm take the hit. This is not added to your debt. ${S.year <= (S.money?.bankruptUntilYear ?? -1) ? `Debt relief is already in use, so new credit is closed until ${esc(String(S.money.bankruptUntilYear + 1))}: only earning or selling something helps.` : 'Cash relief clears the debt but blocks new credit for seven years, and it is offered again each year while you stay this deep. Work and sales are in the Career and Finance tabs.'}</div>`);
  if (sceneWaitingNow) noteBits.push(`<div class="trc-note">A decision is waiting at the top of this page.</div>`);
  if (r.gameOver) noteBits.push(`<div class="trc-note">This life has ended.</div>`);
  if (quiet) noteBits.push(`<div class="trc-note muted">No decision came up this year; work, school and home ran as they were. The tabs are where you change that.</div>`);

  return `
    <section class="turn-result-card gazette" role="status" aria-live="polite">
      <header class="gz-masthead">
        <div class="gz-topline"><span>${esc(dateline)}</span><span>${esc(issueDate)}</span></div>
        <div class="gz-name">The Gazette</div>
        <div class="gz-rule" aria-hidden="true"></div>
      </header>
      <button type="button" class="trc-close gz-close" data-action="dismiss-turn-result" aria-label="Dismiss">×</button>
      ${/* v366, the dateline band. The skip line used to float under the
            masthead rule like a stray caption (on a phone it read as a loading
            skeleton). It now sits in its own ruled band, centred in small caps,
            the way a paper prints "1 month later" under the masthead. The text
            is unchanged and still comes from the record. */ ''}
      <div class="gz-band"><div class="gz-kicker">${esc(r.title)}</div></div>
      ${headline ? `<h3 class="gz-headline">${esc(headline)}</h3>` : ''}
      ${briefs.length ? `<div class="gz-briefs">${briefs.map(t => `<div class="trc-story-line">${esc(countryLevelNarrative(t, S))}</div>`).join('')}</div>` : ''}
      ${marketsBit}
      ${vitalsBit}
      ${extraBit}
      ${noteBits.join('')}
      ${/* v364, the foot of the paper. The card is tall on a phone and its
            only dismissal used to be the x in the top corner, so reading to
            the bottom meant scrolling back up to close it. This button runs
            the same dismiss action as the x (no new state, no new route);
            the x stays for the old muscle memory. The label describes the
            control, never the world: "Go to the decision" only when the
            record says a decision is open (r.sceneWaiting). */ ''}
      <footer class="gz-foot">
        <button type="button" class="btn gz-foot-btn" data-action="dismiss-turn-result">${sceneWaitingNow ? 'Close the paper, the decision is above it' : 'Continue'}</button>
      </footer>
    </section>`;
}

/* Off the Timeline the full paper pushed the tab the player came for below
   the fold on every advance, so the tabs read as blocked until it was
   dismissed. There it is one slim strip: what happened, a way to read the
   paper on the Timeline, and the same dismiss. The paper itself is
   unchanged and still waits on the Timeline until dismissed. */
export function renderTurnResultStripHtml(S, uiState) {
  const r = uiState && uiState.turnResult;
  if (!r) return '';
  /* Six-lives D: while a decision waits, the paper does not follow the
     player onto other tabs at all; the Timeline badge leads to it. */
  if (S.activeScene) return '';
  return `<section class="turn-result-strip" role="status" aria-live="polite">
    <span class="trs-text"><strong>The Gazette:</strong> ${esc(r.title)}</span>
    <button type="button" class="btn btn-sm" data-action="switch-tab" data-tab="life">Read it</button>
    <button type="button" class="btn btn-sm" data-action="dismiss-turn-result">Continue</button>
  </section>`;
}
