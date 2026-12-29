import { egyptHouseholdFor } from '../data/economy.js';
/* ============================================================================
   World Life 2.0 — v2.15 Worker 2: Career — a market, not a ladder (UI)
   Renders the career-market sections inside the Career tab's current-job
   card: the performance dashboard, an open headhunter offer, the pension
   pot, and mentor / rival. Plain words everywhere, no code in the UI.
   Every button states its cost and effect before the player commits.
   All numbers come from src/systems/careerMarket.js — this file draws,
   it never computes.
   ========================================================================== */

import { getLadderForJob } from '../systems/careerEducationEngine.js';
import { aboutMoney, getCountry, formatMoney } from '../data/countries.js';
import { computePayslip } from '../data/economy.js';
import {
  getPerformanceDashboard,
  ensureCareerMarket,
  ensurePension,
  pensionMonthPreview,
  seniorColleagueCandidates,
  ensureSeniorColleague
} from '../systems/careerMarket.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* v2.19 W4 — the dashboard is split into the desk's own sections:
   boss, team, numbers — each once (data-standing), each with the one
   thing that would move it, labelled so. The three levers come from
   getPerformanceDashboard, unchanged; this function only draws them
   as three blocks instead of three lines in one div. The record line
   and the promotion-interview line still belong to the whole dashboard,
   so they stay once, below the three blocks. With no manager the
   boss lever is empty by the v2.18 purge (the value line already says
   "no manager on record") — no empty mover line is printed. */
function renderDashboardHtml(S) {
  const dash = getPerformanceDashboard(S);
  if (!dash) return '';
  const promo = dash.promo;
  /* v395: the interview is shown as what is KNOWN (your record adds up to a number), what is RANDOM (the panel adds 0 to 20 on the day) and
     the bar (150). The old "134-154 / 150" range mixed a score with a mood roll and could pass the maximum. */
  const promoLine = promo
    ? (() => {
        const need = Math.max(0, promo.threshold - promo.base), rec = Math.round(promo.base);
        const parts = `Performance ${promo.performance} (quality ${promo.quality} at 45% + attendance ${promo.attendance} at 15% + teamwork ${promo.teamwork} at 15% + manager's view ${promo.managerView} at 25% = ${promo.evidence} on today's evidence) + manager's respect ${promo.bossRespect} + stepping up ${promo.steppedUpBonus} (${promo.steppedUp} piece${promo.steppedUp === 1 ? '' : 's'} in two years) + visible wins ${promo.achievementsBonus} (${promo.achievements} on the record) + reference ${promo.refBonus}${promo.tenureBonus ? ` + ${promo.yearsAtFirm} year${promo.yearsAtFirm === 1 ? '' : 's'} at the firm ${promo.tenureBonus}` : ''}${promo.skillBonus ? ` + practised skills ${promo.skillBonus}` : ''}${promo.mentorBonus ? ` + mentor's word ${promo.mentorBonus}` : ''}${promo.rivalTerm ? ` ${promo.rivalTerm > 0 ? '+' : '-'} rival ${Math.abs(promo.rivalTerm)}` : ''}`;
        const verdict = promo.base >= promo.threshold ? 'You clear the bar before the panel adds anything.' : need <= 20 ? `You need at least ${Math.ceil(need)} from the panel on the day. It adds 0 to 20, so it is not certain.` : 'Even a perfect panel day would not get you there yet. Lift the weakest part above.';
        return `<div style="margin-top:6px">Promotion interview: your record scores <strong class="figs">${rec}</strong>, the bar is <strong class="figs">${promo.threshold}</strong>. <span class="muted">${parts}. ${verdict}</span></div>`;
      })()
    : '';
  /* v395 STANDING AT WORK AS A CARD. DESIGN CALL (mine): three rows (manager, team, numbers) on the cream paper card with a thin meter for
     each score. Empty states: no manager means no score and no meter, only "No manager on record"; no colleagues means no score for the
     team, only "No colleagues on record yet". Nothing starts with a comma or shows a bare dash. All values are getPerformanceDashboard's. */
  const ink = 'color:#141413', sub = 'color:#524C43';
  const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  const meter = v => `<div aria-hidden="true" style="height:6px;border-radius:3px;background:rgba(20,20,19,0.12);margin:5px 0 4px;overflow:hidden"><div style="width:${Math.max(0, Math.min(100, Number(v) || 0))}%;height:100%;background:#2F6B4F"></div></div>`;
  const row = (key, title, score, body, lever, first) => `<div data-standing="${key}" style="padding:9px 0;${first ? '' : 'border-top:1px solid rgba(20,20,19,0.14);'}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><div style="${ink};font-weight:700;font-size:0.86rem">${title}</div>${score == null ? '' : `<div class="figs" style="${ink};font-weight:800">${score}%</div>`}</div>${score == null ? '' : meter(score)}<div style="${sub};font-size:0.8rem;line-height:1.35">${body}</div>${lever ? `<div style="${sub};font-size:0.78rem;margin-top:2px">What would move it: ${esc(lever)}</div>` : ''}</div>`;
  const bv = dash.bossView, tv = dash.teamView, nv = dash.numbers;
  const bossBody = bv.boss ? `${esc(bv.boss.name)}. Affection ${bv.boss.affection}, respect ${bv.boss.respect}, trust ${bv.boss.trust}.` : 'No manager on record.';
  const teamHas = tv.value != null && tv.colleagueCount > 0;
  const teamBody = tv.colleagueCount > 0 ? `${n(tv.colleagueCount, 'colleague', 'colleagues')} on record.` : 'No colleagues on record yet. Nobody at work knows you well enough to rate you.';
  return `
    <div class="standing-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px 10px;box-sizing:border-box;max-width:100%;overflow:hidden">
      <div style="font-weight:800;${ink}">How you are rated at work</div>
      <div style="${sub};font-size:0.78rem;margin:2px 0 4px">What the numbers are made of, so a missed promotion is never a mystery.</div>
      ${row('boss', 'Your manager', bv.boss ? bv.value : null, bossBody, bv.boss ? bv.lever : '', true)}
      ${row('team', 'Your team', teamHas ? tv.value : null, teamBody, tv.colleagueCount > 0 ? tv.lever : '')}
      ${row('numbers', 'Your numbers', nv.value, `Quality ${nv.quality}%, attendance ${nv.attendance}%.`, nv.lever)}
      <div style="${sub};font-size:0.78rem;border-top:1px solid rgba(20,20,19,0.14);padding-top:8px">On your record: ${dash.record.steppedUp ? `stepped up ${n(dash.record.steppedUp, 'time', 'times')} in the last two years` : 'not stepped up in the last two years'}, ${dash.record.training ? n(dash.record.training, 'course', 'courses') : 'no courses yet'}${dash.record.workMode ? `, pace ${esc(dash.record.workMode)}` : ''}.</div>
      ${promoLine ? `<div style="${sub};font-size:0.8rem;line-height:1.4;padding-top:6px">${promoLine.replace(/class="muted"/g, `style="${sub};font-size:0.8rem"`).replace('margin-top:6px', 'margin:0')}</div>` : ''}
    </div>
  `;
}

const MONTH_NAMES_CM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function offerExpiryLabel(S, offer) {
  const idx = Number.isFinite(offer?.expiresMonthIndex)
    ? offer.expiresMonthIndex
    : (Number.isFinite(offer?.offeredYear) ? offer.offeredYear * 12 + (offer.offeredMonth || 1) + 3 : null);
  if (idx == null) return 'It stays open for 3 months, then they hire someone else.';
  const year = Math.floor((idx - 1) / 12);
  const month = ((idx - 1) % 12) + 1;
  const monthsLeft = Math.max(0, idx - (S.year * 12 + S.month));
  return `Answer by ${MONTH_NAMES_CM[month - 1]} ${year} (${monthsLeft} month${monthsLeft === 1 ? '' : 's'} left), then they hire someone else.`;
}

export function renderRecruiterOfferHtml(S) {
  const m = ensureCareerMarket(S);
  const offer = m.offer;
  if (!offer) return '';
  if (offer.status !== 'open') {
    return `<div class="card" data-recruiter-offer="lapsed"><strong>A recruiter offer has lapsed</strong><p class="muted">The offer from ${esc(offer.employer || 'a recruiter')} is no longer open. Closing this clears it; nothing else changes.</p><button class="btn btn-sm" data-action="cm-offer-decline">Close it</button></div>`;
  }
  const job = S.career.job;
  const isCit = S.legal.citizenships.includes(S.country) || S.legal.residency.kind === 'permanent_resident';
  const slip = computePayslip(offer.monthlyGross, S.country, S.year, isCit, 'normal', { household: egyptHouseholdFor(S) });
  const currentSlip = job ? computePayslip(job.monthlyGross, S.country, S.year, isCit, job.workMode, { household: egyptHouseholdFor(S) }) : null;
  const raise = currentSlip ? offer.monthlyGross - job.monthlyGross : 0;
  /* The offer folds like the rest of the jobs page: the head carries the
     post, the firm, the gross pay and the answer-by date, so the decision
     and its deadline are visible on opening; the detail and the buttons
     are one tap inside. Unfolded, this card alone pushed the jobs page
     from about 330 to 451 visible words. */
  return `
    <div class="card card-elevated" data-recruiter-offer="open" style="border:2px solid var(--brand-green, #2F6B4F)">
      <details class="tap-section" data-panel="jobs-offer"><summary><span>A recruiter called, a real offer is open</span><span class="hud-pill">${esc(offer.title)} at ${esc(offer.employer)} · ${esc(formatMoney(offer.monthlyGross, S.country))} gross a month · ${esc(offerExpiryLabel(S, offer))}</span></summary>
      ${job ? `<div class="muted" style="margin-top:4px">You are now ${esc(job.title)} at ${esc(job.employer)}.</div>` : ''}
      <div style="margin-top:6px;font-size:0.86rem">
        <div><strong>${esc(offer.recruiterName)}</strong>, a recruiter, wants you for <strong>${esc(offer.title)}</strong> at <strong>${esc(offer.employer)}</strong>.</div>
        ${offer.achievementLabel ? `<div style="margin-top:4px">They called because of your <strong>${esc(offer.achievementLabel)}</strong>, visible work brings the calls.</div>` : ''}
        <div style="margin-top:4px">Pay: gross <strong class="figs">${esc(formatMoney(offer.monthlyGross, S.country))}</strong>/mo (${raise > 0 ? `+${esc(formatMoney(raise, S.country))}/mo over your ${esc(formatMoney(job.monthlyGross, S.country))}` : 'no raise'}), net <strong class="figs text-good">${esc(formatMoney(slip.net, S.country))}</strong>/mo after tax and social insurance${currentSlip ? ` (you take home ${esc(formatMoney(currentSlip.net, S.country))} now)` : ''}.</div>
        ${(() => { /* v396: say why the offer can differ from the listing card for the same title. The offer is built from YOUR pay (the rung step plus a 12 to 30% premium for changing employer); the card shows the market rate for the rung. */ const l = getLadderForJob(S), r = l && l.next && l.next.title === offer.title ? l.next : null; return r && Number.isFinite(r.pay) && Math.round(r.pay) !== Math.round(offer.monthlyGross) ? `<div class="muted" style="margin-top:4px">How this was priced: your pay now, the step up to ${esc(offer.title)}, and a premium for changing employer. The job market lists that title at about ${esc(aboutMoney(r.pay, S.country))}/mo gross, so the two can differ.</div>` : ''; })()}
        <div style="margin-top:4px">The good and bad, plainly:</div>
        ${offer.tradeoffs.map(t => `<div class="muted" style="margin-left:12px">• ${esc(t.text)}</div>`).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
        <button class="btn btn-primary btn-sm" data-action="cm-offer-accept">Accept, move to ${esc(offer.employer)}</button>
        <button class="btn btn-sm" data-action="cm-offer-negotiate">Ask your job to match it</button>
        <button class="btn btn-sm" data-action="cm-offer-decline">Refuse</button>
      </div>
      <div class="muted" style="margin-top:4px">• <strong>Accept:</strong> leave ${esc(job ? job.employer : 'your job')} and start at ${esc(offer.employer)} at this pay. ${offer.city !== S.city ? 'You move for the job. ' : ''}${offer.hasNonCompete ? 'You sign a 2-year promise not to compete. ' : ''}<br>• <strong>Negotiate:</strong> show it to your manager; the offer is used up either way.<br>• <strong>Refuse:</strong> nothing changes.</div>
      </details>
    </div>
  `;
}

function renderPensionHtml(S) {
  const job = S?.career?.job;
  if (!job) return '';
  const preview = pensionMonthPreview(S);
  const pen = preview.pen;
  const scheme = preview.scheme;
  const history = (pen.history || []).slice(-6).reverse();
  const historyLine = history.length
    ? history.map(h => `${h.month}/${h.year}: you ${esc(formatMoney(h.employee, S.country))} + employer ${esc(formatMoney(h.employer, S.country))}${h.growth ? ` + growth ${esc(formatMoney(h.growth, S.country))}` : ''} → pot ${esc(formatMoney(h.pot, S.country))}`).join('<br>')
    : 'Nothing in yet, the first contribution lands at the end of this month.';
  const optOutLine = !scheme.canOptOut
    ? `<div class="muted" style="margin-top:4px">${esc(scheme.note)}</div>`
    : pen.optedOut
    ? `<div style="margin-top:6px"><button class="btn btn-sm" data-action="cm-pension-optin">Start the pension again</button> <span class="muted">Payments from you and your employer start again next month.</span></div>`
    : `<div style="margin-top:6px"><button class="btn btn-sm" data-action="cm-pension-optout">Stop the pension</button> <span class="muted">${S.country === 'usa' ? 'You keep the 6% of your pay in your pocket and your employer stops matching 3%. Social Security stays separate. 401(k) deposits stop.' : `Your employer stops paying ${esc(formatMoney(preview.employer, S.country))}/month and you stop paying ${esc(formatMoney(preview.employee, S.country))}/month. What is already in your pot stays yours.`}</span></div>`;
  return `
    <div style="margin-top:12px">
      <strong>Pension, ${esc(scheme.scheme)}</strong>
      <div style="margin-top:6px;font-size:0.86rem">
        <div>Your pot: <strong class="figs">${esc(formatMoney(pen.pot, S.country))}</strong> <span class="muted">You put in ${esc(formatMoney(pen.employeeTotal, S.country))} so far, your employer put in ${esc(formatMoney(pen.employerTotal, S.country))}, investment growth added ${esc(formatMoney(pen.growthTotal, S.country))} (${pen.monthsContributed} month${pen.monthsContributed === 1 ? '' : 's'} of contributions). At retirement this pot pays about <strong>${esc(aboutMoney(preview.monthlyTopUp, S.country))}/mo</strong> on top of your state pension.</span></div>
        <div style="margin-top:4px">This month: you <strong class="figs">${esc(formatMoney(preview.employee, S.country))}</strong>${preview.cashOut > 0 ? ` (of which ${esc(formatMoney(preview.cashOut, S.country))} is your 401(k), taken from your account before you see it)` : ''} + employer <strong class="figs">${esc(formatMoney(preview.employer, S.country))}</strong>${pen.optedOut ? ', you opted out, so only the part the law requires still goes in.' : ''}</div>
        ${pen.paidOut ? `<div style="margin-top:4px">Paid out at retirement: your pot of <strong>${esc(formatMoney(pen.paidOut.pot, S.country))}</strong> became <strong>${esc(formatMoney(pen.paidOut.monthlyTopUp, S.country))}/mo</strong> on top of your state pension.</div>` : ''}
        <div class="muted" style="margin-top:4px">${historyLine}</div>
      </div>
      ${optOutLine}
    </div>
  `;
}

function renderMentorRivalHtml(S) {
  const m = ensureCareerMarket(S);
  const job = S?.career?.job;
  if (!job) return '';
  let mentorHtml = '';
  if (m.mentor) {
    const mentor = S.people[m.mentor.personId];
    if (mentor && mentor.alive) {
      mentorHtml = `
        <div style="margin-top:6px"><strong>Your mentor: ${esc(mentor.fullName)}</strong> <span class="muted">Since ${m.mentor.sinceYear}, ${m.mentor.introductions} introduction${m.mentor.introductions === 1 ? '' : 's'} so far. Their word is worth +12 in a promotion interview and +6 at the yearly review.</span>
          <span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
            <button class="btn btn-sm" data-action="cm-mentor-advice">Ask for advice</button>
            <button class="btn btn-sm" data-action="cm-mentor-intro">Ask for an introduction</button>
          </span>
          <div class="muted" style="margin-top:4px">• <strong>Advice:</strong> weakest part +2, performance +1. Every 3 months.<br>• <strong>Introduction:</strong> a real chance of an offer; recruiters call twice as often. Every 6 months.</div>
        </div>`;
    }
  } else {
    const candidates = seniorColleagueCandidates(S);
    const senior = candidates.length ? candidates[0] : ensureSeniorColleague(S);
    if (senior) {
      const ready = senior.rel.respect >= 60 && senior.rel.trust >= 55;
      mentorHtml = `
        <div style="margin-top:6px"><strong>No mentor yet.</strong> <span class="muted">${esc(senior.fullName)}, a senior colleague (${senior.age}, ${esc(senior.jobTitle || 'senior')}), could mentor you. Their respect for you is ${Math.round(senior.rel.respect)}% (needs 60%) and trust ${Math.round(senior.rel.trust)}% (needs 55%)${ready ? ', they would say yes.' : '. Get closer first: praise them, help them, ask for their help.'}</span>
          <span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
            <button class="btn btn-sm" data-action="cm-mentor-ask" data-pid="${esc(senior.id)}">Ask ${esc(senior.firstName)} to mentor you</button>
          </span>
          <div class="muted" style="margin-top:4px">A mentor advises you, introduces you to hiring managers, and helps at promotion (+12) and review (+6).</div>
        </div>`;
    }
  }
  let rivalHtml = '';
  if (m.rival) {
    const rival = S.people[m.rival.personId];
    if (rival && rival.alive) {
      const ahead = m.rival.performance > (job.performance ?? 0);
      rivalHtml = `
        <div style="margin-top:8px"><strong>Your rival: ${esc(rival.fullName)}</strong> <span class="muted">${m.rival.stance === 'ally' ? 'An ally now, not a rival' : 'After the same next job as you'} · their performance ${Math.round(m.rival.performance)}% against your ${Math.round(job.performance ?? 0)}% ${ahead ? ', they are ahead of you, and that costs you 10 points in a promotion interview' : ', you are ahead, worth +5 in a promotion interview'}. Relationship: affection ${Math.round(rival.rel.affection)}, respect ${Math.round(rival.rel.respect)}, trust ${Math.round(rival.rel.trust)}.</span>
          <span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
            <button class="btn btn-sm" data-action="cm-rival-collaborate">Work with them</button>
            <button class="btn btn-sm" data-action="cm-rival-compete">Race them, fairly</button>
            <button class="btn btn-sm" data-action="cm-rival-undermine">Hurt their standing</button>
          </span>
          <div class="muted" style="margin-top:4px">• <strong>Work with them:</strong> trust +8; they become an ally.<br>• <strong>Race them:</strong> your performance +2, stress +3; they push back (+2).<br>• <strong>Hurt their standing:</strong> 1 in 3, your manager hears (respect −10). If it works, they slip 5 points.</div>
        </div>`;
    }
  } else {
    rivalHtml = `<div class="muted" style="margin-top:8px">No rival at work right now. One can appear near the next job up (65%+ performance, 6 months in the job).</div>`;
  }
  return `
    <div style="margin-top:12px">
      <strong>Mentor &amp; rival</strong>
      ${mentorHtml}
      ${rivalHtml}
    </div>
  `;
}

/* The career-market sections, dropped into the Career tab's current-job
   card after Benefits and before the action buttons. */
export function renderCareerMarketHtml(S) {
  if (!S?.career?.employed || !S.career.job) return '';
  /* The recruiter offer card lives on the Career landing page
     (renderRecruiterOfferHtml, drawn by views.js above the current-job
     fold), never buried inside this section. */
  return `
    ${renderDashboardHtml(S)}
    ${renderPensionHtml(S)}
    ${renderMentorRivalHtml(S)}
  `;
}
