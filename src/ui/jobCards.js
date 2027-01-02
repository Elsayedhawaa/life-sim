/* Weak8 slice A: the job-card renders split out of views.js
   (base 0758d7f7, views.js lines 3206-3652) — canApplyNote, the
   job actions card, jobReqIcon, examCardHtml, gigShownLabel, the
   market listing, payslip, contract, ladder and benefits cards,
   the second-loss note and the retirement card. The moved block
   is byte-identical to base apart from `export` on the ten
   helpers views.js still calls, which stay private to views.js:
   it imports them but does not re-export them. views.js
   re-exports the two public names (renderPayslipHtml,
   renderRetirementCardHtml) by identity, so every importer and
   every save shape are unchanged. This module imports only
   modules views.js already imported, and views.js sat outside
   every import cycle on base, so no cycle is created. */
import { SECOND_LOSS_KIND_WORDS } from '../systems/careerConsequences.js';
import { aboutMoney, formatMoney, getCountry } from '../data/countries.js';
import { actionPreviews } from '../systems/careerActions.js';
import { computeEndOfService, describeJobOffer, earlyClaimQuote, employerHealthCover, getJobContract, getLadderForJob, getMergedCareerTracks, hasStaffTravel, jobEligibility, staffLoanTerms } from '../systems/careerEducationEngine.js';
import { convertCurrency, statutoryRetirementAge } from '../data/economy.js'; import { retirementDecisionsHtml } from '../systems/retirementMoney.js';
import { esc } from './viewHelpers.js';
import { getHospitalsFor, hospitalNameWithPlace } from '../data/institutions.js';
import { listPhrase } from '../core/listPhrase.js';
import { salaryCauseRows } from '../systems/causeChains.js';
import { salaryNetFor } from '../systems/moneyTruth.js';
import { standingSummary } from '../systems/professionalStanding.js';
import { workPatternsStanding, SAB_PURPOSES, sabbaticalQuote, workPatternRule } from '../systems/workPatterns.js'; /* Weak30-C */
import { workContractsStanding, contractOfferLine, CONTRACT_TYPES, WORK_PATTERNS_SHAPES, CLAWBACK_DEALS } from '../systems/workContracts.js'; /* Weak36-C */
import { proSportStanding, PRO_SPORT_LEVEL_WORDS, POST_CAREER_KINDS } from '../systems/proSport.js'; /* Weak31-C */
import { lockReason } from './lockReason.js';
import { sectorIconHtml } from './jobIcons.js'; import { rideHailFrom, deliveryAppFrom } from '../data/gigEra.js';

export function canApplyNote(age, edu) {
  if (edu.university) return 'Finish your current degree first.';
  if (age < 18) return 'Applications open at 18, after your secondary exam.';
  if (!['graduated_high', 'completed'].includes(edu.stage)) return 'Finish secondary school first.';
  return 'Choose a university, then a programme. Check your funding before enrolling.';
}

/* v2.8 §3 — job actions. Every button prints its cost and consequence
   BEFORE the player takes it; the numbers come from actionPreviews(S),
   the same functions the handlers use, so the preview can never lie. */

/* Weak26-B: licence standing & malpractice cover, priced by the same
   quotes the charges use (professionalStanding). Rendered inside the
   job actions for a regulated post, and on the Work tab when between
   jobs so a struck-off professional still has the road back. */
export function renderProfessionalStandingHtml(S) {
  const sum = standingSummary(S);
  if (!sum) return '';
  const money = v => esc(formatMoney(v, S.country));
  const statusLine = {
    current: `Licence current until ${esc(sum.validUntilWords)} with ${esc(sum.regulator)} (modelled).`,
    grace: `Your licence lapsed at the end of ${esc(sum.validUntilWords)}. You are in the grace period until ${esc(sum.graceEndsWords)} (modelled): you may still practise, but promotion is blocked, and after that you are suspended.`,
    suspended: `Suspended by ${esc(sum.regulator)}: you may not practise as a ${esc(sum.label)} until you renew. Non-practising work pays half base pay and no overtime (modelled); promotion is blocked.`,
    struck_off: `Struck off the ${esc(sum.label)} register by ${esc(sum.regulator)} until ${esc(sum.struckUntilWords || '')} (modelled). You may not practise and there is no practising pay. Restoration opens after that date.`,
  }[sum.status];
  const cpdLine = sum.cpdRequired > 0
    ? `CPD: ${sum.cpdHours} of ${sum.cpdRequired} hours this cycle (modelled)${sum.cpdShort ? `, ${sum.cpdShort} still to do before renewal` : ', renewal requirement met'}.`
    : `Formal CPD is not required here in ${S.year} (modelled: it starts in ${sum.cpdFrom}); renewal needs the fee only.`;
  const coverLine = sum.insured
    ? `Malpractice cover runs until ${esc(sum.insuranceUntilWords || '')}.`
    : sum.coverRequired
      ? `No malpractice cover. Cover has been compulsory here since ${sum.coverRequiredFrom} (modelled): one claim would come out of your own money.`
      : 'No malpractice cover. It is not compulsory here yet (modelled), but one claim would come out of your own money.';
  const claimsLine = sum.claimsCount
    ? ` Claims on your record: ${sum.claimsCount}${sum.strikes ? `, strikes ${sum.strikes} of 3` : ''}. Last settled ${money(sum.claims[0].settlementLocal)}, you paid ${money(sum.claims[0].playerPaidLocal)}${sum.claims[0].insured ? ' excess' : ' uninsured'}.`
    : ' No claims on your record.';
  const r = sum.renewal, ins = sum.insurance, rein = sum.reinstatement;
  return `
    <div class="ui-mt-3"><strong>Licence &amp; malpractice cover</strong> <span class="muted">${esc(sum.label)} · ${esc(sum.status.replace('_', ' '))}</span></div>
    <div class="muted ui-mt-1">${statusLine} ${cpdLine} ${coverLine}${claimsLine} Fees, hours and premiums are modelled.${sum.employerPaidTotal || sum.selfPaidTotal ? ` So far your employer paid ${money(sum.employerPaidTotal)} of these costs and you paid ${money(sum.selfPaidTotal)}.` : ''}</div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${sum.cpdCourses.map(q => `<button class="btn btn-sm" data-action="prof-cpd" data-id="${q.course.id}" ${q.ok ? '' : 'disabled'}>${esc(q.course.label)} · ${q.course.hours} CPD hours · ${money(q.fee)}</button>${q.ok ? '' : lockReason('Cannot do CPD now', esc(q.lock))}`).join('')}
      <button class="btn btn-sm" data-action="prof-renew" ${r.ok ? '' : 'disabled'}>Renew licence · you pay ${money(r.selfPays)} of ${money(r.total)} · current until ${esc(r.newValidUntilWords || '')}</button>
      ${r.ok ? '' : lockReason('Cannot renew now', esc(r.lock))}
      <button class="btn btn-sm" data-action="prof-insurance" ${ins.ok ? '' : 'disabled'}>Malpractice cover for a year · you pay ${money(ins.selfPays)} of ${money(ins.premium)} premium · ${money(ins.excess)} excess</button>
      ${ins.ok ? '' : lockReason('Cannot buy cover now', esc(ins.lock))}
      ${sum.status === 'struck_off' || rein.ok ? `<button class="btn btn-sm" data-action="prof-reinstate" ${rein.ok ? '' : 'disabled'}>Apply to be restored to the register · ${money(rein.fee)}</button>${rein.ok ? '' : lockReason('Cannot be restored yet', esc(rein.lock))}` : ''}
    </div>
    <div class="muted ui-mt-1">Renewal: ${money(r.base)} fee${r.late ? `, ${money(r.late)} late fee` : ''}${r.revalidation ? `, ${money(r.revalidation)} revalidation` : ''} (modelled); ${esc(r.splitWhy)}. Cover: ${esc(ins.splitWhy)}${ins.loadingPct ? `; your premium carries a ${ins.loadingPct}% loading from past claims` : ''}.</div>`;
}


/* Weak30-C: second job, sabbatical and part-time hours, where the
   job lives. Every button prints the engine quote figure it will
   charge or pay; a blocked road prints its reason instead. */
export function renderWorkPatternsHtml(S) {
  const st = workPatternsStanding(S);
  if (!st) return '';
  const money = v => esc(formatMoney(v, S.country));
  const btn = (kind, label, extra = '') =>
    `<button class="btn btn-sm" data-action="work-pattern" data-kind="${kind}" ${extra}>${esc(label)}</button>`;
  let body = '';
  if (st.secondJob) {
    const sj = st.secondJob;
    body += `<div class="muted ui-mt-1">Second job: ${esc(sj.label)}, ${sj.hoursPerWeek} hours a week, ${money(sj.monthlyNet)} a month after ${money(sj.marginalTax)} marginal tax (modelled)${st.secondJobPaused ? '. Paused while you are away from the main job: no pay and no hours' : ''}${sj.consented ? '' : '. Your main employer has not consented, so discovery is a monthly risk'}.</div>`
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">${btn('second-quit', 'Quit the second job')}</div>`;
  } else if (st.secondJobOffers.length) {
    body += st.secondJobOffers.map(q =>
      `<div class="muted ui-mt-1">${esc(q.line)}</div>`).join('')
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + (st.consent.needed && !st.consented ? btn('consent-ask', 'Ask my employer for consent first') : '')
      + st.secondJobOffers.map(q => btn('second-take',
          `${q.consented ? 'Take' : 'Take without consent'}: ${q.label} · ${q.hours}h/week · ${formatMoney(q.monthlyNet, S.country)} net a month`,
          `data-job="${q.kind}"`)).join('')
      + `</div>`;
  }
  if (st.sabbatical) {
    const sab = st.sabbatical;
    body += `<div class="muted ui-mt-1">On sabbatical for ${esc(SAB_PURPOSES[sab.purpose].label.toLowerCase())}: ${sab.monthsLeft} month${sab.monthsLeft === 1 ? '' : 's'} left, ${sab.payPct > 0 ? `${money(sab.monthlyNet)} net a month` : 'unpaid'} (modelled). Your job at ${esc(sab.employer)} is held for ${sab.holdMonths} month${sab.holdMonths === 1 ? '' : 's'} of the break.</div>`
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">${btn('sab-end', 'Come back from the sabbatical now')}</div>`;
  } else if (st.sabbaticalQuotes.length) {
    const max = workPatternRule(S).sabMax;
    const six = Math.min(6, max);
    body += `<div class="muted ui-mt-1">${esc(st.sabbaticalQuotes[0].line)}</div>`
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + Object.entries(SAB_PURPOSES).map(([purpose, def]) => {
          const q = sabbaticalQuote(S, six, purpose);
          return q.ok ? btn('sab-start',
            `Sabbatical ${six} months · ${def.label} · ${q.payPct > 0 ? `${formatMoney(q.monthlyNet, S.country)} net a month` : 'unpaid'}`,
            `data-months="${six}" data-purpose="${purpose}"`) : '';
        }).join('')
      + (max >= 12 ? btn('sab-start', `Sabbatical 12 months · Travel · ${st.sabbaticalQuotes.at(-1).payPct > 0 ? `${formatMoney(st.sabbaticalQuotes.at(-1).monthlyNet, S.country)} net a month` : 'unpaid'}`, 'data-months="12" data-purpose="travel"') : '')
      + `</div>`;
  } else if (st.sabbaticalBlock) {
    body += `<div class="muted ui-mt-1">${esc(st.sabbaticalBlock)}</div>`;
  }
  if (st.downshift) {
    body += `<div class="muted ui-mt-1">Part-time hours since the downshift (modelled). Full-time hours return after 3 months part-time.</div>`
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">${btn('restore-hours', 'Back to full-time hours')}</div>`;
  } else if (st.downshiftQuote) {
    body += st.downshiftQuote.ok
      ? `<div class="muted ui-mt-1">${esc(st.downshiftQuote.line)}</div>`
        + `<div class="ui-cluster ui-cluster-loose ui-mt-2">${btn('downshift', `Move to part-time hours · ${formatMoney(st.downshiftQuote.partNet, S.country)} net a month`)}</div>`
      : `<div class="muted ui-mt-1">${esc(st.downshiftQuote.block)}</div>`;
  }
  return `<div class="ui-mt-3"><strong>Work patterns</strong> <span class="muted">Second job, sabbatical, part-time hours. ${esc(st.line)}</span></div>${body}`;
}

/* Weak36-C: contract types, patterns, contractor route and the
   bonus/bond/relocation deals, where the job lives. Every button
   prints the engine quote figure; blocked roads print their reason. */
export function renderWorkContractsHtml(S) {
  const st = workContractsStanding(S);
  if (!st) return '';
  const money = v => esc(formatMoney(v, S.country));
  const btn = (kind, label, extra = '') =>
    `<button class="btn btn-sm" data-action="work-contract" data-kind="${kind}" ${extra}>${esc(label)}</button>`;
  let body = `<div class="muted ui-mt-1">${esc(st.currentLine)}</div>`;
  if (st.fixedEndsIn !== null)
    body += `<div class="muted ui-mt-1">The fixed term ends in ${st.fixedEndsIn} month${st.fixedEndsIn === 1 ? '' : 's'}: performance of 55% or better converts it to permanent, below that it expires with no leaving pay (modelled).</div>`;
  if (st.agencyConvert)
    body += `<div class="muted ui-mt-1">${st.agencyConvert.ready
      ? 'Conversion to permanent with the hirer is fee-free now (modelled).'
      : `Conversion to permanent is blocked for ${st.agencyConvert.monthsLeft} more month${st.agencyConvert.monthsLeft === 1 ? '' : 's'} by the ${money(st.agencyConvert.convFee)} conversion fee the hirer would pay (modelled).`}</div>`
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">${btn('convert-agency', 'Go permanent with the hirer')}</div>`;
  for (const c of st.clawbacks)
    body += `<div class="muted ui-mt-1">${esc(CLAWBACK_DEALS[c.kind]?.label || c.kind)}: leaving voluntarily now repays ${money(c.owedNow)} of ${money(c.total)}; the taper ends in ${Math.max(0, c.taperMonths - (S.year * 12 + S.month - c.startedAt))} months, and employer-ended leaving waives it (modelled).</div>`;
  body += st.quotes.map(q => `<div class="muted ui-mt-1">${esc(q.line)}</div>`).join('');
  body += `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
    + st.quotes.map(q => btn(q.type,
        `${CONTRACT_TYPES[q.type].label}${q.vehicle ? ` · ${q.vehicle === 'sole' ? 'sole trader' : q.vehicle}` : ''}${q.vehicle === 'limited' && q.line.includes('outside IR35') ? ' · outside IR35' : q.ir35Inside ? ' · inside IR35' : ''} · ${formatMoney(q.net, S.country)} net a typical month`,
        `${q.vehicle ? `data-vehicle="${q.vehicle}"` : ''}`)).join('')
    + `</div>`;
  if (st.patternQuotes.length) {
    body += st.patternQuotes.map(q => `<div class="muted ui-mt-1">${esc(q.line)}</div>`).join('')
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + st.patternQuotes.map(q => btn('permanent',
          `${WORK_PATTERNS_SHAPES[q.pattern].label} · ${q.hours}h/week · ${formatMoney(q.net, S.country)} net a month`,
          `data-pattern="${q.pattern}"`)).join('')
      + `</div>`;
  }
  if (st.dealQuotes.length) {
    body += st.dealQuotes.map(q => `<div class="muted ui-mt-1">${esc(q.line)}</div>`).join('')
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + st.dealQuotes.map(q => btn('deal',
          `${CLAWBACK_DEALS[q.kind].label} · keep ${formatMoney(q.net, S.country)} after tax`,
          `data-deal="${q.kind}"`)).join('')
      + `</div>`;
  }
  body += st.blocked.map(b => `<div class="muted ui-mt-1">${esc(b)}</div>`).join('');
  return `<div class="ui-mt-3"><strong>Work contracts</strong> <span class="muted">Contract type, working pattern, day rate, bonuses. ${esc(st.line)}</span></div>${body}`;
}

export function renderJobActionsHtml(S, job) {
  const act = actionPreviews(S);
  if (!act) return '';
  const bal = act.leave.balance;
  /* v2.18 W2 — the Promotion block lived here AND in the ladder
     above (same next rung, same missing list, same Apply button).
     The ladder owns it now, including the Apply button when every
     requirement is met, so this section keeps only the actions. */
  const sec = act.security;
  const lic = act.licence;
  const licAlert = lic.lapsed
    ? `<div class="text-bad" style="margin:6px 0">Your licence check is overdue${lic.medicalOverdue ? ' (fitness medical)' : ''}${lic.simOverdue ? ' (simulator)' : ''}${lic.renewalLapsed ? ' (board renewal)' : ''}, promotion and overtime are blocked until you renew it below.</div>`
    : (lic.required && !lic.held)
    ? `<div class="text-gold" style="margin:6px 0">This job needs ${esc(lic.required.label)} and you do not hold it yet. Sit it under Train &amp; Licences.</div>`
    : '';
  const actionsHtml = `
    ${licAlert}
    <div class="ui-mt-2"><strong>Your pace</strong> <span class="muted">Hours, pay, stress and health, before you choose</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${act.workModes.map(m => `<button class="btn btn-sm ${job.workMode === m.mode ? 'btn-navy' : ''}" data-action="set-workmode" data-mode="${m.mode}">${esc(m.label)}</button>`).join('')}
    </div>
    <div class="muted ui-mt-1">${act.workModes.map(m => `• <strong>${esc(m.label)}:</strong> ${esc(m.preview)}`).join('<br>')}</div>

    <div class="ui-mt-3"><strong>Step up</strong> <span class="muted">Your manager remembers who volunteered (${act.steppedUpCount} time${act.steppedUpCount === 1 ? '' : 's'} on your record)</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${act.takeOn.map(t => `<button class="btn btn-sm" data-action="job-takeon" data-kind="${t.kind}">${esc(t.label)}</button>`).join('')}
    </div>
    <div class="muted ui-mt-1">${act.takeOn.map(t => `• <strong>${esc(t.label)}:</strong> ${esc(t.preview)}`).join('<br>')}</div>

    <div class="ui-mt-3"><strong>Train &amp; licences</strong> <span class="muted"></span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      ${act.train.map(t => `<button class="btn btn-sm" data-action="job-train" data-kind="${t.kind}" ${t.locked ? 'disabled title="'+esc(t.locked)+'"' : ''} ${t.id ? `data-id="${esc(t.id)}"` : ''}>${esc(t.label)}${t.locked ? ' · current' : ''}</button>`).join('')}
    </div>
    <div class="muted ui-mt-1">${act.train.map(t => `• <strong>${esc(t.label)}:</strong> ${esc(t.locked||t.preview)}`).join('<br>')}</div>
    ${renderProfessionalStandingHtml(S)}

    <div class="ui-mt-3"><strong>Ask for more</strong> <span class="muted">A refusal always says why</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      <button class="btn btn-primary btn-sm" data-action="ask-raise">Negotiate Raise</button>
      ${act.ask.map(a => `<button class="btn btn-sm" data-action="job-ask" data-kind="${a.kind}">${esc(a.label)}</button>`).join('')}
      <button class="btn btn-sm" data-action="job-transfer">Look for work abroad with a visa sponsor</button>
      ${['post_study_work','grace_period'].includes(S.legal?.residency?.kind) ? '<button class="btn btn-sm" data-action="ask-sponsorship">Ask my employer to sponsor me</button>' : ''}
    </div>
    <div class="muted ui-mt-1">${act.ask.map(a => `• <strong>${esc(a.label)}:</strong> ${esc(a.preview)}`).join('<br>')}<br>• <strong>Work abroad:</strong> a new-employer search through Passport, not an internal company transfer. Household consent, business decisions, eligibility and costs apply.</div>

    <div class="ui-mt-3"><strong>Take leave</strong> <span class="muted">Vacation: ${bal.left} of ${bal.entitlement} days left this year${bal.rule && bal.rule.source === 'modelled' ? ' (no minimum set by law here)' : ' (set by law)'}</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      <button class="btn btn-sm" data-action="job-leave" data-kind="vacation5">Take 5 Days’ Vacation</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="vacation10">Take 10 Days’ Vacation</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="sick">Sick Leave (3 Days)</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="parental">Family Leave for a New Child</button>
      <button class="btn btn-sm" data-action="job-leave" data-kind="unpaid">Unpaid Leave (5 Days)</button>
    </div>
    <div class="muted ui-mt-1">• <strong>5 days’ vacation:</strong> ${esc(act.leave.vacation5)}<br>• <strong>10 days’ vacation:</strong> ${esc(act.leave.vacation10)}<br>• <strong>Sick leave:</strong> ${esc(act.leave.sick)}<br>• <strong>Parental leave:</strong> ${esc(act.leave.parental)}<br>• <strong>Unpaid leave:</strong> ${esc(act.leave.unpaid)}</div>
    ${act.leaveLog.length ? `<div class="muted ui-mt-1">Recent leave: ${act.leaveLog.map(l => `${esc(l.kind)} ${l.days}d, ${l.approved ? 'approved' : 'refused'} (${esc(l.reason || '')})`).join(' · ')}</div>` : ''}
    ${renderWorkPatternsHtml(S)}
    ${renderWorkContractsHtml(S)}

    <div class="ui-mt-3"><strong>People at work</strong> <span class="muted"></span></div>
    ${act.people.map(p => `
      <div class="ui-mt-2"><strong>${esc(p.name)}</strong> <span class="muted">(${esc(p.role)}, ${esc(p.rel)})</span>
        <span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
          <button class="btn btn-sm" data-action="job-people" data-act="praise" data-pid="${esc(p.id)}">Praise</button>
          <button class="btn btn-sm" data-action="job-people" data-act="ask_help" data-pid="${esc(p.id)}">Ask for Help</button>
          <button class="btn btn-sm" data-action="job-people" data-act="ask_reference" data-pid="${esc(p.id)}">Ask for a Reference</button>
          <button class="btn btn-sm" data-action="job-people" data-act="argue" data-pid="${esc(p.id)}">Argue</button>
        </span>
      </div>`).join('')}
    ${act.reference ? `<div class="muted ui-mt-1">Reference on file: <strong>${esc(act.reference.fromName)}</strong> (strength ${act.reference.strength}%), it helps your next promotion interview and job application.</div>` : '<div class="muted ui-mt-1">No reference on file yet. Ask someone who respects and trusts you (65% respect, 60% trust).</div>'}

    <div class="ui-mt-3"><strong>Your standing</strong> <span class="muted">Warnings: ${sec.warnings} of 3${sec.performancePlan ? ' · you are on a performance plan' : ''}${sec.noticeServing ? ` · notice being served (${Math.max(0, sec.noticeServing.untilTurn - S.turn)} month${Math.max(0, sec.noticeServing.untilTurn - S.turn) === 1 ? '' : 's'} left)` : ''}. Being fired only follows warnings, never out of nowhere. If you were dismissed today, leaving pay would be ${esc(formatMoney(sec.severanceAmount, S.country))} (${Number.isInteger(sec.severanceMonths) ? `${sec.severanceMonths} month${sec.severanceMonths === 1 ? '’s' : 's’'} pay` : `${sec.severanceMonths}× a month’s pay`}, ${sec.severanceSource === 'law' ? 'by law' : 'usual practice'}).</span></div>
    <div class="ui-cluster ui-cluster-loose ui-mt-2">
      <button class="btn btn-sm" data-action="job-resign-notice">Resign (Serve ${sec.noticeMonths}-Month Notice)</button>
      <button class="btn btn-sm" data-action="job-walkout">Walk Out Now (No Notice, Poor Reference)</button>
      ${S.player.age >= statutoryRetirementAge(S.country, S.player.gender) ? `<button class="btn btn-sm" data-action="retire" ${S.career.retired?'disabled':''}>${S.career.retired?'Already retired':'Retire with Pension'}</button>` : earlyClaimQuote(S).eligible ? `<button class="btn btn-sm" data-action="retire-early">Retire early (pension reduced ${earlyClaimQuote(S).reductionPct}%)</button>` : ''}
    </div>
    ${['sau', 'uae', 'egy'].includes(S.country) && job.monthsInRole >= 24 ? `<div class="muted ui-mt-1">End-of-service pay is paid when your notice ends. A strict sponsor can keep some back; any amount kept back is recorded as a dispute.</div>` : ''}
  `;
  /* v398 JOB ACTIONS AS CARDS. DESIGN CALL (mine): each action group (pace, step up, train, ask for more, leave, people, standing) is its own cream
     paper card with an ink heading, so the block reads as separate decisions instead of one long list. Buttons, previews and every word are
     unchanged; only the wrapper is new. The muted lines inside get the paper-card ink in main.css (.job-act-card). */
  const parts = actionsHtml.split(/(?=<div style="margin-top:1[02]px"><strong>)/);
  return parts.map((c, i) => i === 0 && !/<strong>/.test(c) ? c : `<div class="job-act-card" style="margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413;padding:12px 14px;box-sizing:border-box;max-width:100%">${c.replace(/^(\s*<div style="margin-top:1[02]px">)/, '<div style="margin-top:0">')}</div>`).join('');
}

/* v2.8 §5 — one market listing with its inside information: what the job
   involves, the ladder and the next rung, the contract, hours and shift,
   the location, the benefits, the real gross → net breakdown, and every
   requirement with met / not-met and the reason. The Apply button is live
   only when jobEligibility says the job really can be taken; otherwise the
   first blocking reason is shown instead of a button that refuses. The pay
   breakdown comes from describeJobOffer, which reads W1's computePayslip —
   the same function the job card reads. */
/* v395 JOB CARD REDESIGN. DESIGN CALLS (mine, disclosed): one paper card per listing in the same visual language as the Licence and
   Getting around cards (cream paper, ink text, small uppercase labels, mono figures). Top: title, employer, one status chip.
   Then three figures (gross, net, hours). Requirements are rows with an SVG icon and a colour state:
   met = green check; missing = amber arrow (something you can still change: degree, experience, age);
   blocked = red cross (something you cannot change from this screen: work authorisation, military service, reach).
   Every word still comes from the record: the reasons are the engine's own, nothing is added or reworded here. */
const JOB_BLOCKED_LABELS = ['Right to work here', 'Military service', 'Getting there', 'Finished university'];
export function jobReqIcon(state) {
  const c = { met: '#2F6B4F', missing: '#8A5A00', blocked: '#B03A2E', later: '#8A857A' }[state];
  const path = { met: 'M5 10.5l3.2 3.2L15 6.8', missing: 'M10 15V5M5.8 9.2L10 5l4.2 4.2', blocked: 'M6 6l8 8M14 6l-8 8', later: 'M7 10h6' }[state];
  return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" style="flex:none"><circle cx="10" cy="10" r="9" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="1.4"/><path d="${path}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
/* v398 EXAM CARD. DESIGN CALL (mine): language exams and licensing boards share one cream paper card. The left icon is the status
   (green check once held, red cross when blocked, none-needed shows an amber arrow when the exam can be sat now), then title, a line of facts,
   figures for fee and validity, a Requirements list with green or red rows, and the button. Facts, fees and lock reasons are the engine's own. */
/* v398: "a" or "an" by first letter of the degree name (an engineering degree, a law degree). */
function withArticle(w) { const t = String(w || ''); return (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t; }
export function examCardHtml({ title, facts, figs, reqs, held, heldText, lock, btn, icon, chip: chipOver, note, actions }) {
  const ink = 'color:#141413', sub = 'color:#524C43', lab = `font-size:0.75rem;font-weight:800;letter-spacing:0.06em;${sub}`;
  const state = held ? 'met' : lock ? 'blocked' : 'missing';
  const chip = chipOver || (held ? ['#2F6B4F', heldText] : lock ? ['#B03A2E', 'LOCKED'] : ['#2F6B4F', 'OPEN']);
  const reqRows = reqs.map(r => `<div style="display:flex;gap:9px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(20,20,19,0.12)">${jobReqIcon(r.met ? 'met' : 'blocked')}<div style="${ink};font-size:0.8rem;font-weight:600">${esc(r.text)}</div></div>`).join('');
  const fig = ([l, v]) => `<div><div style="${lab}">${l}</div><div class="figs" style="${ink};font-weight:800;font-size:1.0rem">${v}</div></div>`;
  return `<div class="item-row exam-card" style="display:block;margin:10px 0;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%">
    <div class="item-row-main ui-block">
      <div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between">
        <div style="display:flex;gap:10px;align-items:flex-start;min-width:0">${icon || jobReqIcon(state)}<div class="ui-shrink"><div style="${ink};font-weight:800;font-size:0.95rem;line-height:1.2">${esc(title)}</div><div style="${sub};font-size:0.78rem;line-height:1.35">${facts}</div></div></div>
        <span style="flex:none;padding:3px 9px;border-radius:999px;font-size:0.75rem;font-weight:800;letter-spacing:0.06em;border:1.4px solid ${chip[0]};color:${chip[0]};white-space:nowrap">${esc(chip[1])}</span>
      </div>
      ${/* v223 - A LOCKED CARD SAYS WHY. The chip read LOCKED and nothing more: the reason sat in the
           lock string and never rendered. One plain line under the header, what is missing and what
           would change it; the chip stays. A card whose facts line already names the reason (a missing
           degree or language) does not print it twice. */ lock && !String(facts || '').includes(lock) ? `<div style="${sub};font-size:0.8rem;padding-top:6px">${esc(lock)}</div>` : ''}
      ${figs.length ? `<div style="display:grid;grid-template-columns:repeat(${figs.length},1fr);gap:8px;padding:10px 0;margin-top:8px;border-top:1px solid rgba(20,20,19,0.14)">${figs.map(fig).join('')}</div>` : ''}
      ${note ? `<div style="padding-top:8px;font-size:0.8rem;color:#524C43">${note}</div>` : ''}
      ${reqs.length ? `<details><summary style="${ink};font-weight:700;font-size:0.84rem;cursor:pointer">Requirements</summary>${reqRows}</details>` : ''}
    </div>
    ${actions ? `<div class="exam-actions" style="padding-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">${actions}</div>` : btn ? `<div class="exam-actions" style="padding-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end">${btn}</div>` : ''}
  </div>`;
}
/* v398 REGION NAMES. DESIGN CALL (mine, from common knowledge, no source fetched): the data names Talabat and Careem, which are Gulf and Egypt
   apps. Outside that region the label uses the local equivalent: DoorDash (USA, Canada), Deliveroo (UK), a plain "food delivery app" elsewhere;
   rides: Uber and Lyft in USA and Canada, Uber elsewhere. Weak15-C: the brand follows the year too (gigEra.js), naming the work before the app arrived. */
export function gigShownLabel(S, label) {
  const l = String(label || ''), year = Number(S.year) || 2026; if (/Talabat/.test(l) && year < deliveryAppFrom(S.country)) return l.replace(/\s*\(Talabat\)/, ''); if (/Uber \/ Careem/.test(l) && year < rideHailFrom(S.country)) return l.replace('Uber / Careem driver', 'Ride-hailing driver');
  if (['egy', 'uae', 'sau'].includes(S.country)) return l;
  if (/Talabat/.test(l)) return l.replace('Talabat', ['usa', 'can'].includes(S.country) ? 'DoorDash' : S.country === 'gbr' ? 'Deliveroo' : 'food delivery app');
  if (/Uber \/ Careem/.test(l)) return l.replace('Uber / Careem', ['usa', 'can'].includes(S.country) ? 'Uber / Lyft' : 'Uber');
  return l;
}
function jobBenefitIcon(kind) {
  const p = { leave: 'M5 6.5h14v12H5zM5 10.5h14M9 4.5v3M15 4.5v3', sick: 'M12 5v14M5 12h14', pension: 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 8.5v7M9.8 10.2c0-1 1-1.5 2.2-1.5s2.2.6 2.2 1.5-1 1.3-2.2 1.6-2.2.6-2.2 1.6 1 1.5 2.2 1.5 2.2-.5 2.2-1.5', perk: 'M12 4.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z', health: 'M12 20s-7-4.4-7-9.7A4 4 0 0112 8a4 4 0 017 2.3C19 15.6 12 20 12 20z', death: 'M12 3.5l7 2.5v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9v-6z' }[kind] || '';
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="${p}" fill="none" stroke="#141413" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
export function renderMarketListingHtml(S,j,openCard){
 const detail=describeJobOffer(S,j),elig=jobEligibility(S,j),pay=detail.pay;
 const ink='color:#141413', sub='color:#524C43';
 const lab=`font-size:0.75rem;font-weight:800;letter-spacing:0.06em;${sub}`;
 /* v223 S13 - the age gate is two rows in the record ("Age 18+" from the track and "Age" from the gate), and both said "You are 27". One age row: the gate's, when it agrees with the track's. */
 const rows=elig.rows.filter(r=>!(r.label==='Age 18+'&&elig.rows.some(x=>x.label==='Age'&&!!x.met===!!r.met))).map(r=>({ ...r, state: r.met ? 'met' : (JOB_BLOCKED_LABELS.includes(r.label) ? 'blocked' : 'missing') }));
 const blocked=rows.filter(r=>r.state==='blocked').length, missing=rows.filter(r=>r.state==='missing').length;
 const chip = elig.eligible ? ['Open to you','#2F6B4F'] : blocked ? ['Blocked','#B03A2E'] : ['Not yet','#8A5A00'];
 /* v708: the biggest numbers on the card take the same .figs face as every other figure
    cell, at a step larger than the old 0.92rem mono. */
 const stat=(l,v)=>`<div style="flex:1 1 0;min-width:0"><div style="${lab}">${l}</div><div class="figs" style="${ink};font-weight:700;font-size:1.04rem">${v}</div></div>`;
 const reqRow=r=>`<div style="display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px dotted rgba(20,20,19,0.18)">${jobReqIcon(r.state)}<div class="ui-shrink"><div style="${ink};font-weight:700;font-size:0.84rem">${esc(r.label)}</div><div style="${sub};font-size:0.8rem">${esc(r.reason)}</div></div></div>`;
 return `<details class="job-card tap-section" data-panel="job-${esc(j.origIdx)}"${openCard?' open':''} style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;margin:10px 0;box-sizing:border-box;max-width:100%;overflow:hidden">
  <summary><span>${esc(j.title)} · ${esc(j.employer)}</span><span class="hud-pill">net ${esc(formatMoney(pay.net,S.country))}/mo</span></summary>
  <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div style="display:flex;gap:10px;align-items:center;min-width:0">${sectorIconHtml(j.track)}<div class="ui-shrink"><div style="font-weight:800;${ink}">${esc(j.title)}</div><div style="${sub};font-size:0.82rem">${esc(j.employer)}</div></div></div>${elig.eligible?'':`<span style="flex:none;font-size:0.75rem;font-weight:800;letter-spacing:0.06em;color:${chip[1]};border:1.3px solid ${chip[1]};border-radius:999px;padding:2px 9px;text-transform:uppercase">${chip[0]}</span>`}</div>
  <div style="display:flex;gap:12px;margin-top:10px;padding-top:8px;border-top:1px solid rgba(20,20,19,0.18)">${stat('GROSS / MO',esc(formatMoney(pay.gross,S.country)))}${stat('NET / MO',esc(formatMoney(pay.net,S.country)))}${stat('HOURS / WK',esc(String(detail.hoursPerWeek)))}</div>
  ${/* The card prints two pay figures; this says where the difference went, in the payslip's own numbers. */ (()=>{const t=pay.incomeTax||0,si=pay.socialSecurity||0;if(!(t>0)&&!(si>0)){
    /* v713 A BLANK IS NOT A FACT. When neither tax nor social insurance is taken, the two
       figures are identical and the card used to say nothing at all, which reads as a
       missing deduction rather than as a country that does not tax this pay. The line now
       says why, and it reads the country's own bracket table so a country that starts
       taxing gets its own sentence without anyone editing the card. */
    const cObj=getCountry(S.country)||{};
    const noIncomeTax=!(cObj.incomeTaxBrackets2026||[]).length;
    const why=[noIncomeTax?'No income tax here':'No income tax was due this month'];
    why.push('no social insurance is deducted from this pay');
    return `<div style="margin-top:3px;${sub};font-size:0.75rem">${why.join(', and ')}.</div>`;
  }const parts=[];if(t>0)parts.push(`income tax ${formatMoney(t,S.country)}`);if(si>0)parts.push(`social insurance ${formatMoney(si,S.country)}`);return `<div style="margin-top:3px;${sub};font-size:0.75rem">Net is what is left after ${parts.join(' and ')} a month.</div>`;})()}
  ${!elig.eligible?`<div style="${sub};font-size:0.8rem;margin-top:8px">${blocked?'Blocked':'Not yet'}: ${esc((rows.find(r=>r.state===(blocked?'blocked':'missing'))||{}).reason||elig.blockedBy[0]||'Not eligible')}</div>`:''}
  <details class="ui-mt-2"><summary style="${ink};font-weight:700;font-size:0.84rem;cursor:pointer">Role and requirements${missing+blocked?` (${missing+blocked} you do not meet yet)`:''}</summary>
   ${(detail.involves||detail.contract||detail.shift||detail.nextRung)?`<div class="ui-mt-2"><div style="${lab}">WHAT YOU DO</div><div style="${ink};font-size:0.84rem;padding-top:3px">${esc(detail.involves)}</div><div style="${sub};font-size:0.8rem;padding-top:3px">${esc(detail.contract)} · ${esc(detail.shift)}</div><div style="${sub};font-size:0.8rem;padding-top:3px">${esc(contractOfferLine(S))}</div>${detail.nextRung?`<div style="${sub};font-size:0.8rem;padding-top:3px">Next step: ${esc(detail.nextRung.title)}, after ${detail.nextRung.minExp} years of experience.</div>`:''}</div>`:''}
   <div class="ui-mt-2"><div style="${lab}">REQUIREMENTS</div>${rows.map(reqRow).join('')}</div>
   ${((detail.benefitChips||[]).length||detail.healthNote)?`<div class="ui-mt-2"><div style="${lab}">BENEFITS</div><div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:5px">${(detail.benefitChips||[]).map(c=>`<div style="flex:1 1 140px;min-width:0;display:flex;gap:8px;align-items:center;border:1.2px solid rgba(20,20,19,0.2);border-radius:10px;background:#F6F0E2;padding:6px 8px">${jobBenefitIcon(c.kind)}<div class="ui-shrink"><div style="${lab};font-size:0.75rem">${esc(c.label.toUpperCase())}</div><div style="${ink};font-size:0.8rem;font-weight:600">${esc(c.value)}</div></div></div>`).join('')}${detail.healthNote?`<div style="flex:1 1 100%;display:flex;gap:8px;align-items:center;border:1.2px solid rgba(20,20,19,0.2);border-radius:10px;background:#F6F0E2;padding:6px 8px">${jobBenefitIcon('health')}<div class="ui-shrink"><div style="${lab};font-size:0.75rem">HEALTH COVER</div><div style="${ink};font-size:0.78rem;font-weight:500">${esc(detail.healthNote)}</div></div></div>`:''}</div></div>`:''}
   ${/* v223 - THE NET LINE OWNS THE TAX FIGURES. A nested "Tax and social insurance" details block repeated
       the same two figures the net line above already prints, and printed them as zeros ("Income tax 0 EGP")
       where the v713 line explains the zero in words. One fact, one owner: the details block is cut. */ ''}
  </details>
  ${elig.eligible?`<div style="margin-top:10px;text-align:right"><button class="btn btn-sm btn-primary" data-action="apply-job" data-jid="${esc(j.id)}" data-employer="${esc(j.employer)}" data-track="${esc(j.track)}">Apply</button></div>`:''}
 </details>`;
}

/* ============================================================================
   v2.8 §2 (W1) — the job card's inside information. Every figure comes from
   the game's real systems: the payslip is salaryNetFor (the settlement's
   own arithmetic, so the net on the card IS the net that lands in the
   ledger); the contract is getJobContract (the one leave balance); the
   ladder is getLadderForJob (the same rung/pay formula as the job market);
   performance lives in the dashboard's three views (boss, team, numbers);
   benefits read the same insurance records the Medical tab reads, and
   the pension lives in the market pension section below.
   ========================================================================== */
export function renderPayslipHtml(S, job, cObj, isCit) {
  /* v2.18 W2 — the payslip reads salaryNetFor(S): the settlement's
     own arithmetic (overtime, world-event salary multiplier, tax), so
     the net on this card IS the net in the Finance tab's salary line.
     computePayslip on the contract gross used to disagree in a crisis
     year; it no longer runs here. */
  const slip = salaryNetFor(S);
  const freeBand = slip.taxBands.find(b => b.rate === 0);
  const taxedBands = slip.taxBands.filter(b => b.rate > 0 && b.taxMonthly > 0);
  const homeNote = S.country !== S.homeCountry
    ? `<span>Back home (${esc(getCountry(S.homeCountry).name)}) that net is about <strong>${esc(aboutMoney(Math.round(convertCurrency(slip.net, S.country, S.homeCountry, S.year)), S.homeCountry))}</strong>/mo at the exchange rate used here.</span>`
    : '';
  return `
    <div style="margin-top:10px" data-salary-net="${slip.net}" data-salary-gross="${slip.gross}">
      <strong>Payslip, ${esc(cObj.name)} (${esc(cObj.currency)})</strong>
      <span class="muted"></span>
      <div style="margin-top:6px;font-size:0.86rem">
        ${slip.withheld ? `<div class="text-bad"><strong>No pay this month, kept back.</strong> <span class="muted">Your employer cannot legally pay you while your work authorisation in ${esc(cObj.name)} is not valid. Fix the visa and pay resumes; the Finance tab shows no salary line this month either.</span></div>` : ''}
        ${slip.payFrozen ? `<div class="text-gold ui-mt-1"><strong>No raises.</strong> <span class="muted">${esc(slip.freezeNote)}</span></div>` : ''}
        ${!slip.withheld && slip.salaryMult !== 1 ? `<div class="muted ui-mt-1">${/* v2.29 copy: grammar for one vs several world events; the names are said as one list, not a comma run */ (slip.salaryEventNames || []).length <= 1 ? `Pay is at ${Math.round(slip.salaryMult * 100)}% while ${esc(listPhrase(slip.salaryEventNames))} lasts: take-home ${esc(formatMoney(slip.net, S.country))} instead of ${esc(formatMoney(slip.netWithoutCrisis, S.country))}.` : `Pay is at ${Math.round(slip.salaryMult * 100)}% while these world events last: ${esc(listPhrase(slip.salaryEventNames))}. Take-home ${esc(formatMoney(slip.net, S.country))} instead of ${esc(formatMoney(slip.netWithoutCrisis, S.country))}.`}</div>` : ''}
        ${/* v395 PAYSLIP AS A TABLE. DESIGN CALL (mine): the lines are rows with the amount on the right in mono, a rule above the net line. All text and figures are the engine's own. */''}
        <div class="payslip-slip" style="border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;color:#141413;padding:8px 14px;box-sizing:border-box;max-width:100%;overflow:hidden">
        ${(() => {
          const ink = 'color:#141413', sub = 'color:#524C43';
          const r = (l, v, note, strong) => `<div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:7px 0;border-bottom:1px dotted rgba(20,20,19,0.18)"><div class="ui-shrink"><div style="${ink};font-size:0.84rem;${strong ? 'font-weight:800' : ''}">${l}</div>${note ? `<div style="${sub};font-size:0.76rem;padding-top:1px">${note}</div>` : ''}</div><strong class="figs" style="${ink};white-space:nowrap;font-size:0.9rem">${v}</strong></div>`;
          const taxNote = slip.taxFree ? `No personal income tax in ${esc(cObj.name)}; salaries are not taxed here.`
            : slip.incomeTax <= 0 ? 'No income tax was due this month.'
            : (() => {
              /* THE BANDS ADD TO THE BASE, AND THE BASE ADDS TO THE GROSS.
                 v626 — THE BASE IS THE ENGINE'S OWN FIGURE. This block used to rebuild it as gross less social
                 insurance less the exemption, which is what the 2021+ Egypt path charges on. The generic path, which
                 every Egyptian year before 2021 and every other country's early years use, charges the bands on the
                 whole gross; there the rebuilt base came up short, and the code below stretched the last slice to
                 cover the difference, so the card printed its working and a different answer (1997 Egypt, gross
                 14,800: the last band printed 8,490 where the engine charged 10,118.50, and the printed rates gave
                 3,406.65 against the 3,854 the row showed). slip.taxBase is the base the bands were actually applied
                 to, so it is read, never rebuilt, and no slice is ever moved to fit it. The only rounding left is
                 display rounding, done largest-remainder so the printed slices still add to the printed base and no
                 slice moves more than a pound from the band the engine charged. */
              const exempt = Math.max(0, Math.round(Number(slip.exemptMonthly) || 0));
              const engineBase = Number(slip.taxBase);
              const base = Number.isFinite(engineBase) && engineBase > 0 ? Math.round(engineBase) : Math.round(slip.gross - slip.socialSecurity - exempt);
              const freeExact = freeBand ? (Number(freeBand.taxableMonthly) || 0) : 0;
              const exactSlices = taxedBands.map(b => ({ rate: b.rate, exact: Number(b.taxableMonthly) || 0 }));
              let freeSlice = Math.floor(freeExact);
              const slices = exactSlices.map(b => ({ rate: b.rate, amount: Math.floor(b.exact) }));
              let short = base - (freeSlice + slices.reduce((n, b) => n + b.amount, 0));
              const byFrac = exactSlices.map((b, i) => ({ i, frac: b.exact - Math.floor(b.exact) }))
                .concat([{ i: -1, frac: freeExact - Math.floor(freeExact) }])
                .sort((a, b) => b.frac - a.frac);
              for (let k = 0; short > 0 && k < byFrac.length; k++) {
                if (byFrac[k].i === -1) freeSlice += 1; else slices[byFrac[k].i].amount += 1;
                short--;
              }
              const bandText = slices.map(b => `${Number((b.rate * 100).toFixed(2))}% on ${esc(formatMoney(b.amount, S.country))} a month`).join('; ');
              const freeText = freeSlice > 0 ? `the first ${esc(formatMoney(freeSlice, S.country))} is tax-free; ` : '';
              /* The deductions clause is printed only when they are what the engine took off; where the base is the
                 gross, the sentence says so and names no deductions it did not make. */
              const offBase = base < slip.gross
                ? `: ${esc(formatMoney(slip.gross, S.country))} gross less ${esc(formatMoney(slip.socialSecurity, S.country))} social insurance${exempt > 0 ? (slip.familyRelief != null ? ` less ${esc(formatMoney(exempt, S.country))} of reliefs (10% of pay plus LE 2,000 a year, and the family relief)` : ` less ${esc(formatMoney(exempt, S.country))} exempt`) : ''}. Of that, ${freeText}${bandText}`
                : `. Of that, ${freeText}${bandText}`;
              if (!(base > 0)) return bandText;
              return `Income tax is charged on ${esc(formatMoney(base, S.country))} a month${offBase}`;
            })();
          return r('Base pay', esc(formatMoney(slip.baseGross, S.country)), '')
            + (slip.overtimePay > 0 ? r('Overtime pay', '+' + esc(formatMoney(slip.overtimePay, S.country)), '20 extra hours at the overtime rate') : '')
            + r('Gross paid', esc(formatMoney(slip.gross, S.country)), '', true)
            + r('Income tax', (slip.incomeTax - Math.round(slip.developmentDuty || 0) > 0 ? '-' : '') + esc(formatMoney(slip.incomeTax - Math.round(slip.developmentDuty || 0), S.country)), taxNote)
            + (slip.developmentDuty > 0 ? r('Development duty', '-' + esc(formatMoney(Math.round(slip.developmentDuty), S.country)), `A 2% extra charge on the part of the taxable income above ${esc(formatMoney(1500, S.country))} a month (18,000 a year). It is part of the income tax deducted, shown on its own line.`) : '')
            + r('Social insurance', (slip.socialSecurity > 0 ? '-' : '') + esc(formatMoney(slip.socialSecurity, S.country)), `${(slip.gross > 0 ? slip.socialSecurity / slip.gross * 100 : 0).toFixed(1)}% of gross${S.country === 'usa' ? ', Social Security and Medicare, separate from 401(k)' : ', of which pension ' + esc(formatMoney(slip.pensionContribution, S.country)) + ' a month'}`)
            + (slip.gross - slip.incomeTax - slip.socialSecurity - slip.net !== 0
              ? r('Other deductions', '-' + esc(formatMoney(Math.abs(slip.gross - slip.incomeTax - slip.socialSecurity - slip.net), S.country)), 'Settled against your pay before it reaches your account')
              : '')
            /* v603 — THE CLAUSE PRINTS ONLY WHEN IT IS TRUE. "the gap between gross and net" is exact only when these
               two rows are the whole gap; a settled record whose net carries a deduction the tax rows do not name gets
               an "Other deductions" row instead, and there the gap is larger than the total. Same guard as that row,
               so the two can never disagree. */
            /* v602 — ONE RATE, ONE ROW. The card printed the same ratio twice at two precisions: 16.5% on this row
               (toFixed(1)) and 17% on the net take-home row (Math.round of the same slip.effectiveRate). Two readings of
               one number, so they could disagree and did. The rate prints here, to one decimal, and the net row carries
               the figure and the notes that are not a rate. */
            + r('Total deducted', '-' + esc(formatMoney(slip.incomeTax + slip.socialSecurity, S.country)), `${(((slip.incomeTax + slip.socialSecurity) / Math.max(1, slip.gross)) * 100).toFixed(1)}% of the gross paid${slip.gross - slip.incomeTax - slip.socialSecurity - slip.net === 0 ? ', the gap between gross and net' : ''}`)
            + (slip.nafisTopUp > 0 ? r('UAE Nafis salary top-up', '+' + esc(formatMoney(slip.nafisTopUp, S.country)), 'Paid by the Nafis programme, not your employer. It lands as its own line in the Finance tab, so salary plus this top-up is your total take-home.') : '')
            + `<div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:9px 0 5px"><div class="ui-shrink"><div style="${ink};font-weight:800">${slip.nafisTopUp > 0 ? 'Total take-home, salary plus Nafis' : 'Net take-home'}</div><div style="${sub};font-size:0.76rem;padding-top:1px">${[job.workMode === 'overtime' ? 'overtime is on, so this net includes the overtime pay' : '', 'allowances are included in gross'].filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase())}.</div></div><strong class="figs text-good" style="white-space:nowrap;font-size:1.02rem">${esc(formatMoney(slip.nafisTopUp > 0 ? slip.totalTakeHome : slip.net, S.country))}</strong></div>`;
        })()}
        </div>
        ${/* v3 S5a, why the gross itself is what it is: hiring, re-indexes, performance, raises. */ `<details class="cause-block"><summary>Why this pay</summary>${salaryCauseRows(S).map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}</details>`}
        ${homeNote}
        ${slip.employerPension > 0 ? `<div class="muted">Your employer also pays ${esc(formatMoney(slip.employerPension, S.country))}/mo into your pension on top of your gross. Never deducted from you.</div>` : ''}
      </div>
    </div>
  `;
}

export function renderJobContractHtml(S, job, cObj) {
  const ct = getJobContract(S);
  if (!ct) return '';
  const eos = computeEndOfService(S);
  const ink = 'color:#141413', sub = 'color:#524C43';
  const gulf = ['sau', 'uae', 'egy'].includes(S.country);
  /* v395 CONTRACT CARD. DESIGN CALLS (mine): labelled rows on a paper card like the Licence card. Wording stays plain; the old
     "Model:" prefix was a dev word and is gone. Every figure is the engine's own. */
  const eosValue = gulf
    ? (eos.eligible ? `${esc(formatMoney(eos.amount, S.country))} after ${eos.yrsServed} completed years. It may be kept back if you leave.` : 'Nothing accrues before 2 completed years.')
    : `No lump sum is paid here. Notice is ${ct.notice.noticeMonths} month${ct.notice.noticeMonths === 1 ? '' : 's'}; leaving pay is about ${ct.notice.severanceMonths} month${ct.notice.severanceMonths === 1 ? '' : 's'}.`;
  const eosNote = gulf ? `<details class="ui-mt-1"><summary style="${sub};font-size:0.78rem;cursor:pointer">How this is worked out</summary><div style="${sub};font-size:0.78rem;padding-top:3px">Simplified, real rules vary by country: 65% of gross as basic pay; 21 days a year for years 1 to 5, 30 after that. Kept back amounts become recorded disputes, not guaranteed court recovery.</div></details>` : '';
  const row = (l, v, note) => `<div style="display:flex;gap:12px;padding:7px 0;border-bottom:1px dotted rgba(20,20,19,0.18)"><div style="flex:0 0 92px;font-size:0.75rem;font-weight:800;letter-spacing:0.06em;${sub};padding-top:2px">${l}</div><div style="min-width:0;font-size:0.84rem;${ink}">${v}${note ? `<div style="${sub};font-size:0.78rem;padding-top:2px">${note}</div>` : ''}</div></div>`;
  const probation = ct.onProbation
    ? `${esc(ct.contractType)}, month ${(Number(job.monthsInRole) || 0) + 1} of ${ct.probationMonths} of trial period at work`
    : `${esc(ct.contractType)}, trial period at work passed`;
  const probNote = ct.onProbation ? 'On trial period at work the employer can end the contract quickly if the work is not up to standard. Pass it and the job is permanent.' : '';
  const leaveNote = `The same balance the Take Leave buttons and every trip spend.${ct.rules && ct.leave.extraDays > 0 ? ` Includes ${ct.leave.extraDays} extra day${ct.leave.extraDays === 1 ? '' : 's'} you negotiated.` : ''} The legal minimum here rises with years in the job.`;
  return `
    <div class="contract-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%;overflow:hidden">
      <div style="font-weight:800;${ink}">Your contract</div>
      ${row('TYPE', `<strong>${probation}</strong>`, probNote)}
      ${row('NOTICE', `<strong>${ct.notice.noticeMonths} month${ct.notice.noticeMonths === 1 ? '' : 's'}</strong>`, `That is what leaving costs you. The notice is served, not skipped. ${esc(ct.notice.note)}`)}
      ${row('LEAVE', `<strong>${ct.leave.usedDays} used of ${ct.leave.annualDays} days this year, ${ct.remainingLeave} left</strong>`, leaveNote)}
      ${row('SICK DAYS', `<strong>${ct.rules.sickDaysPaid > 0 ? `${ct.rules.sickDaysPaid} paid days a year` : 'No paid sick days by law here'}</strong>`, ct.rules.sickDaysPaid > 0 ? '' : 'Sick days come out of your leave or go unpaid.')}
      ${row('END OF SERVICE', eosValue, '')}${eosNote ? `<div style="padding:0 0 4px 104px">${eosNote}</div>` : ''}
      ${row('SHIFT', `<strong>${esc(ct.shift)}</strong>`, '')}
      ${row('TEAM', `<strong>${ct.colleagues > 0 ? `${ct.colleagues} colleague${ct.colleagues === 1 ? '' : 's'} on file` : 'No colleagues on file yet'}</strong>${ct.manager ? `. Your manager is <strong>${esc(ct.manager)}</strong>` : '. No manager on file'}.`, '')}
    </div>
  `;
}

export function renderJobLadderHtml(S, job) {
  const ladder = getLadderForJob(S);
  if (!ladder) return '';
  const next = ladder.next;
  const missing = next ? next.reqs.filter(r => !r.met) : [];
  const ink = 'color:#141413', sub = 'color:#524C43';
  /* v395 CAREER LADDER AS A STEPPER. DESIGN CALL (mine): a vertical line of rungs. Past rungs get a green ring with a check, your rung a filled dot, rungs above an empty ring.
     The requirements for a rung show as small chips (green when met, amber when missing); only the next rung shows them open, the
     rest sit in a "What it takes" fold. Every title, pay and requirement is the engine's own. */
  const curIdx = ladder.rungs.findIndex(r => r.current);
  const node = (state) => {
    const c = state === 'past' ? '#2F6B4F' : state === 'current' ? '#141413' : '#8A8174';
    return `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" style="flex:none"><circle cx="11" cy="11" r="9" fill="${state === 'current' ? c : '#FCF9F2'}" stroke="${c}" stroke-width="1.6"/>${state === 'past' ? `<path d="M6.5 11.5l3 3 6-6.5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : state === 'current' ? '<circle cx="11" cy="11" r="3" fill="#FCF9F2"/>' : ''}</svg>`;
  };
  const chip = q => `<span style="display:inline-block;margin:3px 4px 0 0;padding:2px 8px;border-radius:999px;font-size:0.75rem;font-weight:700;border:1.2px solid ${q.met ? '#2F6B4F' : '#A8741A'};color:${q.met ? '#2F6B4F' : '#8A5E12'}">${esc(q.label)}${q.detail ? `: ${esc(q.detail)}` : ''}</span>`;
  const rung = (r, idx) => {
    const state = r.current ? 'current' : (curIdx >= 0 && idx < curIdx ? 'past' : 'future');
    const isNext = next && r.title === next.title;
    const reqs = r.reqs && r.reqs.length && state !== 'past' && !r.current ? (isNext ? `<div style="padding-top:2px">${r.reqs.map(chip).join('')}</div>` : `<details style="margin-top:2px"><summary style="${sub};font-size:0.76rem;cursor:pointer">What it takes</summary><div>${r.reqs.map(chip).join('')}</div></details>`) : '';
    return `<div style="display:flex;gap:10px;padding:0 0 12px;position:relative">${idx < ladder.rungs.length - 1 ? '<div style="position:absolute;left:10px;top:22px;bottom:0;width:2px;background:rgba(20,20,19,0.18)"></div>' : ''}${node(state)}<div style="min-width:0;flex:1"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><div style="${ink};font-size:0.86rem;font-weight:${r.current ? 800 : 700}">${esc(r.title)}${r.current ? ' <span style="font-size:0.75rem;letter-spacing:0.06em;font-weight:800">YOUR RUNG</span>' : ''}</div><div class="figs" style="${ink};font-size:0.82rem;white-space:nowrap">${r.current ? esc(formatMoney(job.monthlyGross, S.country)) : esc(formatMoney(r.pay, S.country))}</div></div><div style="${sub};font-size:0.75rem">${r.current ? 'you earn, gross a month' : 'about, gross a month'}</div>${reqs}</div></div>`;
  };
  return `
    <div class="ladder-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px;box-sizing:border-box;max-width:100%;overflow:hidden">
      <div style="font-weight:800;${ink}">Career ladder, ${esc(ladder.trackLabel)}</div>
      <div style="${sub};font-size:0.78rem;margin:2px 0 10px">The rungs that exist in ${S.year}. Pay is the market rate for the rung; your own rung shows what you actually earn.</div>
      ${ladder.rungs.map(rung).join('')}
      ${next ? (missing.length
        ? `<div style="${sub};font-size:0.82rem;border-top:1px solid rgba(20,20,19,0.18);padding-top:8px">Next rung: <strong style="${ink}">${esc(next.title)}</strong>. Still missing: ${missing.map(m => esc(m.label)).join('; ')}.</div>`
        : `<div style="${sub};font-size:0.82rem;border-top:1px solid rgba(20,20,19,0.18);padding-top:8px">Next rung: <strong style="${ink}">${esc(next.title)}</strong>. You meet every requirement. <div style="padding-top:6px"><button class="btn btn-primary btn-sm" data-action="job-promote">Apply for ${esc(next.title)}</button></div><div style="padding-top:4px">The application opens an interview with your manager, with words.</div></div>`)
        : `<div style="${sub};font-size:0.82rem;border-top:1px solid rgba(20,20,19,0.18);padding-top:8px">You are at the top of this ladder. There is no higher rung in ${S.year}.</div>`}
    </div>
  `;
}

export function renderJobBenefitsHtml(S, job, slip, cObj) {
  const cover = employerHealthCover(S);
  /* v2.18 W2 — the pension line lived here AND in the career-market
     pension section below; the market section owns it now (the pot,
     the contributions, the opt-out), so this section keeps only the
     medical cover and the perk. The slip argument stays for the call
     signature; the pension numbers are read by the market section. */
  const hospitals = getHospitalsFor(S.country, S.year, S.city);
  const privHosp = hospitals.filter(h => h.sector === 'private').slice(0, 2).map(h => hospitalNameWithPlace(h, S.city)).join(', ');
  const industry = (getMergedCareerTracks(S.year)[job.track] || {}).industry || 'general';
  const staffTerms = staffLoanTerms(S);
  /* v395 BENEFITS AS A CARD. DESIGN CALL (mine): three icon rows on the same cream paper as the job card: medical cover (with a chip for
     who pays), private care status, and the staff perk. Every fact is the engine's (employerHealthCover, S.insurance, staffLoanTerms);
     the old "wired" wording in the perk lines is replaced with plain words. Pension stays in its own section. */
  const perk = (industry === 'aviation' || hasStaffTravel(job))
    ? { head: 'Staff travel', body: 'You fly standby at 10% of the fare, so every trip you book costs 90% less on the flight part. Book a trip and watch the price.' }
    : job.track === 'teaching'
    ? { head: 'School holidays', body: 'Your leave follows the school calendar. Your leave balance above is the real number.' }
    : (industry === 'finance' || industry === 'banking' || job.track === 'finance')
    ? { head: 'Staff rates on loans', body: `As bank staff you borrow at ${(staffTerms.staffRate * 100).toFixed(1)}% instead of the usual ${(staffTerms.standardRate * 100).toFixed(1)}%. Take a Staff Loan under Finance → Banks, deposits and loans, and the loan record carries that rate.` }
    : (industry === 'medicine' || industry === 'nursing' || job.track === 'medicine' || job.track === 'nursing')
    ? { head: 'Staff treatment', body: 'At your own hospital, private specialist treatment costs you about a quarter of the full bill. The Medical tab prices already include that.' }
    : null;
  /* v395: title and chip come from the cover KIND so they can never disagree with the detail line. */
  const medTitle = cover.kind === 'mandatory' ? 'Medical cover through your employer' : (cover.kind === 'nhs' || cover.kind === 'public') ? 'Medical cover from the public system' : cover.kind === 'typical' ? 'Medical cover, not guaranteed' : 'No medical cover from this job';
  const medChip = cover.kind === 'mandatory' ? 'Employer cover' : (cover.kind === 'nhs' || cover.kind === 'public') ? 'Public system' : cover.kind === 'typical' ? 'Not guaranteed' : 'No employer cover';
  const ink = 'color:#141413', sub = 'color:#524C43';
  const ic = (d, c) => `<span aria-hidden="true" style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:${c}"><svg width="19" height="19" viewBox="0 0 24 24"><path d="${d}" fill="rgba(252,249,242,0.16)" stroke="#FCF9F2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  const chip = (t, ok) => `<span style="display:inline-block;margin-top:4px;padding:2px 8px;border-radius:999px;font-size:0.75rem;font-weight:700;border:1.2px solid ${ok ? '#2F6B4F' : '#8A8174'};color:${ok ? '#2F6B4F' : '#524C43'}">${esc(t)}</span>`;
  const row = (icon, head, body, chips) => `<div style="display:flex;gap:10px;padding:9px 0;border-top:1px solid rgba(20,20,19,0.14)">${icon}<div style="min-width:0;flex:1"><div style="${ink};font-weight:700;font-size:0.86rem">${head}</div>${body ? `<div style="${sub};font-size:0.8rem;line-height:1.35">${body}</div>` : ''}${chips || ''}</div></div>`;
  return `
    <div class="benefits-card" style="margin-top:12px;border:1.5px solid rgba(20,20,19,0.28);border-radius:14px;background:#FCF9F2;${ink};padding:12px 14px 2px;box-sizing:border-box;max-width:100%;overflow:hidden">
      <div style="font-weight:800;${ink};padding-bottom:8px">Benefits, beyond the pay</div>
      ${row(ic('M12 20s-7-4.4-7-10a4 4 0 017-2.4A4 4 0 0119 10c0 5.6-7 10-7 10z', '#B03A2E'), medTitle, esc(cover.detail), chip(medChip, !!cover.covered))}
      ${row(ic('M12 3l7 3v5.5c0 4.2-3 7.7-7 9.5-4-1.8-7-5.3-7-9.5V6l7-3zM9 12l2.2 2.2L15.5 10', '#1F4E6B'), 'Private care', '', chip(S.insurance?.health ? 'Insured' : 'Uninsured', !!S.insurance?.health))}
      ${perk ? row(ic('M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 18.9l1-5.4-4-3.8 5.4-.7L12 4z', '#A8741A'), esc(perk.head), esc(perk.body)) : row(ic('M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 18.9l1-5.4-4-3.8 5.4-.7L12 4z', '#8A8174'), 'Staff perk', 'No staff perk comes with this job.')}
    </div>
  `;
}

/* v2.19 W5 — a second job loss in the same calendar year loses real
   things (the bank's second letter and second payment holiday, the
   second spouse/children/visa conversations) because the merge guards
   hold each reaction to once a year. The guards stay; what changes is
   that the player is told, in plain words, on the Career tab itself —
   not only in the journal. The first loss's mortgage choice is named,
   because that choice still stands. Shown only in the year it happened. */
export function renderSecondLossNoteHtml(S) {
  const note = S?.career?.jobLoss?.secondLossNote;
  if (!note || note.year !== S.year || !Array.isArray(note.kinds) || !note.kinds.length) return '';
  const bits = note.kinds.map((k) => SECOND_LOSS_KIND_WORDS[k] || `the ${k} reaction already fired this year`).join('; ');
  const choice = note.mortgageChoice
    ? ` The first time, you ${esc(note.mortgageChoice)}. That choice still stands.`
    : ' The choice you made the first time still stands.';
  return `
    <div class="card" style="border:2px solid var(--brand-crimson);background:rgba(180,35,24,0.10)">
      <div class="section-head">
        <h3 style="color:var(--brand-crimson)">⚠ You Lost Your Job Twice This Year</h3>
        <span class="hud-pill">${esc(String(note.year))}</span>
      </div>
      <div class="muted">
        You lost your job again in ${esc(String(note.year))}, and each of these already happened once this year: ${esc(bits)}.${esc(choice)}
      </div>
    </div>
  `;
}
/* Six-lives D: retirement is not hidden under Jobs. A founder lives on
   Businesses and a person with no formal work may never open Jobs, so
   the same card stands on every Work sub-tab. It reads employed, not
   the job record: a founder can carry a stale job record while not
   employed, and that record used to hide the card entirely. */
export function renderRetirementCardHtml(S) { /* Weak21-D decisions via retirementMoney */
  const retireAge = statutoryRetirementAge(S.country, S.player.gender, S.year); const early = !S.career.retired && !S.career.employed && S.player.age < retireAge ? earlyClaimQuote(S) : null; /* Weak21-D early claim */
  if (S.career.employed || (S.player.age < retireAge && !early?.eligible)) return '';
  return `<div class="card"><strong>${S.career.retired?'Retired':'Retirement'}</strong><p>${S.career.retired?(() => { /* v721 THE PENSION LINE PRINTS THE PENSION HE IS PAID. It read retirementIncomePreview,
        which projects from work history and printed 3,600 for a man whose recorded pension is 4,200. The
        recorded monthlyPension is the total; the state part is named in words when it is less than that. */
        const total = Number(S.career.monthlyPension) || 0;
        const statePart = Math.max(0, Math.min(total, Number(S.career.statePensionMonthly) || 0));
        const pot = Math.max(0, total - statePart);
        return 'Next pension: '+esc(formatMoney(total,S.country))+'/mo before income tax'+(pot>0?`<br><span class="muted">${esc(formatMoney(statePart,S.country))} from the state and ${esc(formatMoney(pot,S.country))} from your pot</span>`:''); })():(S.country==='usa'?'State pension: age 62 · 40 credits':'Pension depends on work history')}</p>${!S.career.retired && !early?.eligible?'<button class="btn" data-action="retire">Retire</button>':''}${retirementDecisionsHtml(S, esc, early)}</div>`;
}

/* Weak31-C: professional sport panel. Every button prints the quote
   figure behind it; a blocked road prints its reason in the standing
   line instead of a dead button. Reachable from the Work tab and,
   for academy ages, the Life tab hobbies fold. */
export function renderProSportHtml(S) {
  const st = proSportStanding(S);
  const money = v => esc(formatMoney(Math.round(v), S.country));
  const btn = (kind, label, extra = '') =>
    `<button class="btn btn-sm" data-action="pro-sport" data-kind="${kind}" ${extra}>${esc(label)}</button>`;
  const p = st.record;
  let body = '';
  if (p && st.track) {
    const stageWord = { academy: 'in the academy', contract: 'under contract',
      free_agent: 'a free agent', released: 'released', retired: 'retired' }[st.stage] || st.stage;
    body += `<div class="muted ui-mt-1">${esc(st.track.label)}: ${esc(stageWord)}${st.contract ? ` at ${esc(PRO_SPORT_LEVEL_WORDS[st.contract.level])} level, ${money(st.contract.monthlyGross)} gross a month, ${st.contract.monthsLeft} month${st.contract.monthsLeft === 1 ? '' : 's'} left, agent ${st.contract.agentPct}%` : ''}${p.banMonthsLeft > 0 ? `, banned for ${p.banMonthsLeft} more months` : ''}. Form ${Math.round(p.form || 0)}/100, talent reads ${p.talent >= 84 ? 'rare' : p.talent >= 72 ? 'strong' : p.talent >= 60 ? 'useful' : 'ordinary'}, clean record ${p.cleanMonths || 0} months${p.bans ? `, ${p.bans} ban${p.bans === 1 ? '' : 's'} on record` : ''}, transition fund ${money(p.transitionFund || 0)} (modelled).</div>`;
    if (st.offer) {
      body += `<div class="muted ui-mt-1">${esc(st.offer.line)}</div>`
        + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
        + btn('sign', `Sign: ${PRO_SPORT_LEVEL_WORDS[st.offer.level]} ${st.track.label.toLowerCase()} · ${formatMoney(st.offer.netMonthly, S.country)} a month in hand${st.offer.bonusNet > 0 ? ` · bonus ${formatMoney(st.offer.bonusNet, S.country)} lands` : ''}`)
        + btn('decline', 'Decline the offer') + `</div>`;
    }
    if (['academy', 'contract', 'free_agent'].includes(st.stage) && !(p.banMonthsLeft > 0)) {
      body += `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
        + ['light', 'normal', 'hard'].map(l => btn('load',
            `${l === 'hard' ? 'Hard training · injury risk up' : l === 'light' ? 'Light training' : 'Normal training'}${p.trainingLoad === l ? ' · current' : ''}`,
            `data-load="${l}"`)).join('')
        + (p.dopingStance === 'clean'
          ? btn('doping', 'Take a banned shortcut · form up, ban and clawback if caught')
          : btn('doping', 'Stop the shortcut and go clean'))
        + (st.stage !== 'academy' ? btn('retire', 'Retire from the sport') : '')
        + `</div>`;
    }
  }
  if (st.academyOffers.length) {
    body += st.academyOffers.map(q =>
      `<div class="muted ui-mt-1">${esc(q.line)}</div>`).join('')
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + st.academyOffers.map(q => btn('academy',
          `Trial: ${q.track} academy · ${formatMoney(q.trialFee, S.country)} fee · then ${formatMoney(q.trainingMonthly, S.country)} a month`,
          `data-track="${q.track}"`)).join('') + `</div>`;
  }
  if (st.trialQuotes.length && !st.offer) {
    body += st.trialQuotes.map(q =>
      `<div class="muted ui-mt-1">${esc(q.line)}</div>`).join('')
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + st.trialQuotes.map(q => btn('trial',
          `Contract trial: ${q.track} · ${formatMoney(q.trialFee, S.country)} fee`,
          `data-track="${q.track}"`)).join('') + `</div>`;
  }
  if (st.postCareerQuotes.length) {
    body += st.postCareerQuotes.map(q => q.ok
      ? `<div class="muted ui-mt-1">${esc(q.line)}</div>`
      : `<div class="muted ui-mt-1">${esc(POST_CAREER_KINDS[q.kind].label)}: ${esc(q.block)}</div>`).join('')
      + `<div class="ui-cluster ui-cluster-loose ui-mt-2">`
      + st.postCareerQuotes.filter(q => q.ok).map(q => btn('post',
          `${POST_CAREER_KINDS[q.kind].label} · licence ${formatMoney(q.fee, S.country)} · ${formatMoney(q.netMonthly, S.country)} a month after tax`,
          `data-post="${q.kind}"`)).join('') + `</div>`;
  }
  if (p?.postCareer) {
    body += `<div class="muted ui-mt-1">Post-career: ${esc(POST_CAREER_KINDS[p.postCareer.kind].label.toLowerCase())}, ${money(p.postCareer.monthlyGross)} gross a month, taxed monthly (modelled)${p.transitionMonthsLeft > 0 ? `, plus transition fund ${money(p.transitionMonthly)} gross a month for ${p.transitionMonthsLeft} more months` : ''}.</div>`;
  }
  if (!body) return '';
  const open = st.offer || st.contract || (p && p.banMonthsLeft > 0) ? ' open' : '';
  return `<details class="tap-section" data-panel="pro-sport"${open}><summary><span>Professional sport</span><span class="hud-pill">${esc(st.stage ? st.stage.replace('_', ' ') : 'modelled')}</span></summary><div class="muted ui-mt-1">${esc(st.line)}</div>${body}</details>`;
}
