import { MODELLED_MARK } from '../data/provenance.js';
import { plateFor } from '../core/carPlate.js';
import { carValueInPlayerMoney } from './carResale.js';
import {closePlayerLease} from './playerTenancy.js';
import {recordJobStart, recordJobEnd, recordRepaidLoan} from './deedRecords.js';
import {closeCollectionsDebt} from './collectionsDebt.js';
import {endTenancy, clearLivedInMarks, homeSaleQuote, coOwnerSaleSplit, handDepositToNewOwner} from './propertyLandlord.js';
import{recordCivilLoss}from './civilClaims.js';
import {studyAbroadQuote,studyAwardKey,abroadLanguageReady} from './studyAbroadPlanning.js';
import {chargeFamilyEducation,refundFamilyEducation,settleLoanOnWithdrawal,settlePostgradLoanOnWithdrawal} from './educationFunding.js';
import {narrativeLoanQuote,enrolmentKey,postgradKey} from './narrativeLoans.js';
import {refreshStudentLoanPayment} from './studentLoanRepayment.js';
import {nextId} from '../core/schema.js';
/* ============================================================================
   World Life 2.0 — Passports, Visas, Study Abroad, Gulf Kafala & Migration
   Enforces passport validity, military travel clearance, debt travel bans,
   Sperrkonto/CAS/I-20/GIC rules, Gulf Iqama sponsorship, spouse consent, & PR.
   ========================================================================== */

import { rand, randInt, pick, chance, clamp } from '../core/rng.js';
import { buildSettleScene } from './commute.js';
import { recordJournal, recordJournalCapped, walletMove, moveBalance, queueScene, createPerson, getCoupleForSpouse, ensureExtendedState } from '../core/schema.js';
import { getCountry, COUNTRY_IDS, countryNameInSentence, formatMoney, unknownCountryStrict, warnUnknownCountryOnce, aboutMoney } from '../data/countries.js';
import { convertCurrency, eraSalary, eraLocalCost, passportFeeLocal } from '../data/economy.js';
import { licenceById, licenceLabel, licenceLock, uaeTier1Exempt } from './professionalLicences.js';
import { getUniversitiesFor, CAREER_TRACKS } from '../data/institutions.js';
import {
  GULF_SPONSOR_ARCHETYPES,
  GULF_ENTRY_CHANNELS, gulfChannelLabel,
  STUDY_ABROAD_PIPELINES,
  SKILLED_MIGRATION_RULES,
  NATURALISATION_LAW,
  childCitizenshipsAtBirth,
  VISA_FREE_EDGES, TOURIST_VISA_COVERS, schengenCoversInYear
} from '../data/visasAndMarriage.js';
export { VISA_FREE_EDGES };
export { childCitizenshipsAtBirth };
import { convertFinancesOnCountryMove, carImportDutyQuote, carRegistrationQuote } from './economyEngine.js';
import { propertyValueLocal } from './propertyValue.js';
import { payShape } from './payShape.js';
import { enrollInUniversity, findRealJobForPerson, employerCandidates, computeEndOfService } from './careerEducationEngine.js';
import { getBusinesses, buildRelocationBusinessChoices, applyRelocationBusinessDecision, restoreBusinessLocal, convertBusinessFiguresInPlace } from './businessLegacy.js';
import { emitFact, spawnWorkplaceCast, rememberDeed } from './soulEngine.js';
import { LANGUAGE_NAMES } from './leisureLife.js';
import { personMind } from './personMind.js';

export function hasValidPassport(S) {
  /* v411 review: tolerate partial state (fresh or migrated saves without legal yet) instead of
     throwing before the first render; no passports means not valid. */
  const ps = S.legal?.passports || [];
  const cz = S.legal?.citizenships || [];
  return ps.some(p => cz.includes(p.country) && p.expiresYear > S.year);
}

/* v624 - A PASSPORT IS ISSUED BEFORE THE VISAS STAMPED IN IT. His booklet read issued 1996, expires 2003, while it carried a
   UK visitor visa issued in 1994: the age-18 step wrote the current year over the booklet, and the visa desk stamped a foil
   into whatever record was there. A stamp cannot be older than the book it sits in, so a book dated after the earliest foil
   it carries is re-dated to the year before that foil, and keeps the country's own validity from there. A foil stamped in
   the same year the book was issued is ordinary and is left alone. */
export function ensurePassportBeforeVisas(S) {
  const pps = (S && S.legal && S.legal.passports) || [];
  const visas = (S && S.legal && S.legal.touristVisas) || [];
  if (!pps.length || !visas.length) return false;
  let earliest = Infinity;
  for (const v of visas) { const y = Number(v && v.issuedYear); if (Number.isFinite(y) && y < earliest) earliest = y; }
  if (!Number.isFinite(earliest)) return false;
  let changed = false;
  for (const pp of pps) {
    if (!pp || !(Number(pp.issuedYear) > earliest)) continue;
    /* a book that was renewed is dated by the renewal, not by the oldest foil in the drawer: an old foil belongs to the book
       that carried it, and it does not drag a newer book backwards */
    if (pp.renewedYear) continue;
    const valid = Number(getCountry(pp.country).passportValidityYears) || 7;
    pp.issuedYear = earliest - 1;
    pp.expiresYear = pp.issuedYear + valid;
    changed = true;
  }
  return changed;
}

/* One quote for button and charge. Playtest: the button said parents
   handle it, showed no price, and silently charged the 12-year-old.
   Weak7-A: the fee is the ISSUING country's own counter fee, scaled
   to its local basket (passportFeeLocal, modelled; Egypt anchored to
   936 EGP in 2012), converted into the money the player holds when
   renewing through a consulate abroad — not $145 at market FX in
   every country. Quote and charge read this one figure. */
export function passportRenewalQuote(S, countryId = null) {
  const target = countryId || S.legal.passports[0]?.country || S.homeCountry;
  const minor = (S.player?.age ?? 99) < 18;
  const existing = (S.legal.passports || []).find(p => p.country === target);
  const validYrs = getCountry(target).passportValidityYears || 10;
  const newExpiry = Math.max(S.year, Number(existing?.expiresYear) || 0) + validYrs;
  const feeLocal = Math.round(convertCurrency(passportFeeLocal(target, S.year), target, S.country, S.year));
  return { target, feeLocal, minor, payer: minor ? 'parents' : 'you', newExpiry, currentExpiry: existing?.expiresYear || null, alreadyRenewedThisYear: existing?.renewedYear === S.year };
}

export function renewPassport(S, countryId = null) {
  const target = countryId || S.legal.passports[0]?.country || S.homeCountry;
  if (!S.legal.citizenships.includes(target)) return { ok: false, msg: 'Not a citizen of that country.' };

  if (target === 'egy' && !S.legal.military.travelPermitted) {
    return { ok: false, msg: 'Active military conscription blocks full passport renewal until discharge.' };
  }

  const cObj = getCountry(target);
  const existingBook = (S.legal.passports || []).find(p => p.country === target);
  /* One renewal a year per booklet: a second click in the same year used
     to charge the full fee again and stack another validity period. */
  if (existingBook?.renewedYear === S.year)
    return { ok: false, msg: `Your ${cObj.adjective} passport was already renewed in ${S.year} and runs to ${existingBook.expiresYear}. Renewing it again this year would only charge the fee twice, so nothing was charged.` };
  const { feeLocal, minor } = passportRenewalQuote(S, target);
  if (minor) {
    if (!chargeFamilyEducation(S, feeLocal)) return { ok: false, msg: `Your parents cannot cover the ${formatMoney(feeLocal, S.country)} passport fee right now, so nothing was charged.` };
  } else {
    if (S.money.cash < feeLocal) return { ok: false, msg: `Need ${formatMoney(feeLocal, S.country)} for passport renewal fees. ${MODELLED_MARK}` };
    walletMove(S, -feeLocal, `Renewed ${cObj.adjective} passport`, 'visa');
  }
  const existing = S.legal.passports.find(p => p.country === target);
  const validYrs = cObj.passportValidityYears || 10;
  /* Renewing early adds the new validity to the years already paid for:
     a booklet valid to 2030 renewed in 2025 runs to 2040, not 2035.
     Charging the fee and handing back the same expiry was the defect. */
  const newExpiry = Math.max(S.year, Number(existing?.expiresYear) || 0) + validYrs;
  if (existing) {
    existing.issuedYear = S.year;
    existing.expiresYear = newExpiry;
    existing.renewedYear = S.year;
  } else {
    S.legal.passports.push({ country: target, issuedYear: S.year, expiresYear: newExpiry, renewedYear: S.year });
  }

  recordJournal(
    S,
    `Renewed your ${cObj.adjective} passport${S.country !== target ? ` through the ${cObj.adjective} Consulate` : ''}, valid until ${newExpiry}; ${minor ? 'your parents' : 'you'} paid the ${formatMoney(feeLocal, S.country)} fee.`,
    'visa'
  );
  return { ok: true, msg: `Passport renewed until ${newExpiry}! ${minor ? 'Your parents' : 'You'} paid the ${formatMoney(feeLocal, S.country)} fee.` };
}

/* Batch12: the deterministic half of the border check, with no dice in
   it, so a screen can lock a departure button with the same words the
   engine refuses with. The kafeel stall below stays a departure-time
   roll and is never a render lock. */
export function borderLock(S) {
  if(S.pendingRelocation)return 'Finish the existing business relocation decisions before starting another departure.';
  if (S.player.age < 18) return `Minors cannot migrate independently until age 18. You are ${S.player.age}.`;
  if (!hasValidPassport(S) && !hasValidTravelDocument(S)) return 'Your passport is expired. Renew it on the Passport & World screen first.';
  if (!S.legal.military.travelPermitted) {
    return 'Military travel clearance is blocked while on active duty.';
  }
  if (S.legal.travelBanInCountry === S.country) {
    return `Court debt travel ban in ${countryNameInSentence(S.country)} blocks airport departure until late payments are cleared.`;
  }
  return '';
}


/* Phase 2 waiting: an application is lodged, then decided weeks later in the
   monthly tick. One pending application per route, and a refusal closes that
   route for a few months, so the same button cannot be spammed six times in
   one month. Processing lengths and interview chances are game design. */
export function visaMonthIndex(S) { return S.year * 12 + (S.month || 1); }
function visaApps(S) {
  S.legal.pendingVisaApplications ??= [];
  S.legal.visaRefusals ??= {};
  return S.legal.pendingVisaApplications;
}
export function decisionDateWords(readyMonth) {
  /* Weak11-C: an old record with no decision date has no date to print;
     "NaN" is not a date. Callers say the date is not on the record. */
  if (!Number.isFinite(readyMonth)) return '';
  const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const y = Math.floor((readyMonth - 1) / 12), m = readyMonth - y * 12;
  return `${names[m - 1] || ''} ${y}`;
}
/* Every waiting application, with its decision date — the World tab clock.
   Old saves: applications lodged before labels existed still read by kind. */
/* Six-lives Slice A: every lodged application ends in a recorded
   decision, never a silent disappearance. The decision record is the
   status the player can read after the pending row leaves the list. */
export function recordVisaDecision(S, app, outcome, reason = '') {
  S.legal.visaDecisions ??= [];
  const label = app?.label || ({ tourist: 'Tourist visa', skilled: 'Work visa', gulf: 'Gulf work visa', study: 'Study abroad', sponsorship: 'Employer sponsorship', citizenship: 'Citizenship', chancenkarte: 'Germany Chancenkarte', golden: 'Golden / premium residency', family: 'Family / spouse residence', asylum: 'Asylum / protection claim', reunification: 'Family reunification' }[app?.kind] || 'Application');
  const rec = { key: app?.key || null, kind: app?.kind || null, label, destCountry: app?.destCountry || app?.study?.dest || null, outcome, reason, year: S.year, month: S.month };
  S.legal.visaDecisions.push(rec);
  S.legal.visaDecisions = S.legal.visaDecisions.slice(-24);
  return rec;
}
export function pendingApplicationsView(S) {
  return visaApps(S).map(a => ({
    kind: a.kind, key: a.key,
    label: a.label || ({ tourist: 'Tourist visa', skilled: 'Work visa', gulf: 'Gulf work visa', study: 'Study abroad', sponsorship: 'Employer sponsorship', citizenship: 'Citizenship', chancenkarte: 'Germany Chancenkarte', golden: 'Golden / premium residency', family: 'Family / spouse residence', asylum: 'Asylum / protection claim', reunification: 'Family reunification' }[a.kind] || 'Application'),
    destCountry: a.destCountry || a.study?.dest || null,
    appliedAt: a.appliedAt, readyMonth: a.readyMonth,
    decisionDate: decisionDateWords(a.readyMonth),
    /* Weak11-C: no date on the record reads as null, never NaN months. */
    monthsLeft: Number.isFinite(a.readyMonth) ? Math.max(0, a.readyMonth - visaMonthIndex(S)) : null,
    weeks: a.weeks || null, interview: !!a.interview,
    /* Weak18-C: reserved money is visible money. The view carries the
       amount, the money it was reserved in, who funded it and what it is
       for, so the waiting card can print a reserved line instead of the
       cash simply being gone. */
    reservedPlayer: Number(a.reservedPlayer) || 0,
    reservedCountry: a.reservedCountry || a.fromCountry || null,
    funding: a.funding || a.study?.funding || null,
    studyUniName: a.study?.uniName || null,
    studyMajorLabel: a.study?.majorLabel || null,
    studyCity: a.study?.city || null,
    studyOriginCity: a.study?.originCity || null,
  }));
}
export function visaApplicationBlock(S, key, label) {
  const pending = visaApps(S).find(a => a.key === key);
  if (pending) {
    const due = decisionDateWords(pending.readyMonth);
    return due
      ? `Your ${label} application is already being processed. A decision is due in ${due} (about ${Math.max(1, pending.readyMonth - visaMonthIndex(S))} month${pending.readyMonth - visaMonthIndex(S) === 1 ? '' : 's'}).`
      : `Your ${label} application is already being processed. No decision date is on the record, so it is decided when time next moves.`;
  }
  const refusal = S.legal.visaRefusals[key];
  const until = refusal ? refusal.refusedAt + refusal.cooldownMonths : 0;
  if (until > visaMonthIndex(S)) return `You were refused recently. You can apply again in ${until - visaMonthIndex(S)} month${until - visaMonthIndex(S) === 1 ? '' : 's'}.`;
  return '';
}
/* gaps3-b: routes that live in other files (Chancenkarte) lodge through
   the same waiting record, so the clock on the passport screen and the
   monthly decision are one system, not a second timer. */
export function lodgeWaitingApplication(S, app) { return lodgeVisaApplication(S, app); }
/* Withdrawing a waiting application closes it at once; the lodged fee is
   the embassy's, as the application card said, and no refusal cooldown is
   recorded for a withdrawal the player chose. */
/* Weak18-C: reserved study money is not a fee. It was taken out of cash
   (or the family's savings) to wait for a decision, and every ending that
   is not the move itself gives it back to whoever funded it, converted
   once if the household has since moved.
   Weak22-B: a loan-funded reservation goes back to the lender first,
   up to what is still owed. It used to land in cash as spendable money
   while the whole loan stayed owed, so a refused visa turned borrowed
   tuition into a windfall. Only the part above the balance (the
   student's own money in the reservation) returns to cash, and any
   balance left after the refund is no longer deferred: there is no
   course for it to wait for. A scholarship award is carried to the
   current year, so a refusal does not spend an award the student
   never used. */
export function refundReservedStudyMoney(S, app, why = 'the application did not go ahead') {
  const reserved = Number(app?.reservedPlayer) || 0;
  if (!(reserved > 0)) return 0;
  const from = app.reservedCountry || app.fromCountry || S.country;
  const funding = app.funding || app.study?.funding || 'self';
  if (funding === 'parents') {
    refundFamilyEducation(S, reserved, from);
    recordJournal(S, `The reserved ${formatMoney(reserved, from)} went back to your family's savings: ${why}.`, 'education');
    return reserved;
  }
  if (funding === 'scholarship' && app.study?.dest && app.study?.level) {
    const awards = S.education.studyAwards || {};
    const held = Object.values(awards).find(a => a?.awarded && a.dest === app.study.dest && a.level === app.study.level);
    const key = studyAwardKey(S, app.study.dest, app.study.level);
    if (held && !awards[key]) {
      S.education.studyAwards = { ...awards, [key]: { ...held, year: S.year } };
      recordJournal(S, `Your overseas university fees award for ${countryNameInSentence(app.study.dest)} was not used, so it is carried to ${S.year}: ${why}.`, 'education');
    }
  }
  const back = Math.round(convertCurrency(reserved, from, S.country, S.year));
  if (funding === 'loan') {
    const loan = (S.money.loans || []).find(l => l.narrativeKind === 'student' && l.deferredPendingStudy)
      || (S.money.loans || []).find(l => l.narrativeKind === 'student');
    if (loan && loan.balance > 0) {
      const loanCountry = loan.country || S.country;
      const inLoanMoney = Math.round(convertCurrency(reserved, from, loanCountry, S.year));
      const toLender = Math.min(loan.balance, inLoanMoney);
      loan.balance -= toLender;
      loan.amount = Math.max(0, (loan.amount || 0) - toLender);
      loan.deferredPendingStudy = false;
      const ownShare = Math.max(0, back - Math.round(convertCurrency(toLender, loanCountry, S.country, S.year)));
      if (ownShare > 0) walletMove(S, ownShare, 'Study abroad reservation refunded (your own share)', 'education');
      if (loan.balance <= 0) {
        S.money.narrativeLoanHistory ??= [];
        S.money.narrativeLoanHistory.push({ ...loan, balance: 0, settled: true });
        S.money.loans = S.money.loans.filter(l => l !== loan);
        recordJournal(S, `The reserved ${formatMoney(reserved, from)} went back to the lender: ${why}. The student loan is cleared${ownShare > 0 ? ` and your own ${formatMoney(ownShare, S.country)} share came back to your cash` : ''}; none of the borrowed money is yours to spend.`, 'education');
      } else {
        loan.monthlyPayment = refreshStudentLoanPayment(S,loan);
        recordJournal(S, `The reserved ${formatMoney(reserved, from)} went back to the lender: ${why}. ${formatMoney(loan.balance, loanCountry)} of the student loan is still owed and payments now begin, because there is no course for it to wait for${ownShare > 0 ? `; your own ${formatMoney(ownShare, S.country)} share came back to your cash` : ''}.`, 'education');
      }
      return back;
    }
  }
  walletMove(S, back, 'Study abroad reservation refunded', 'education');
  recordJournal(S, `The reserved ${formatMoney(reserved, from)} came back${from !== S.country ? ` as ${formatMoney(back, S.country)}` : ''}: ${why}.`, 'education');
  return back;
}
export function withdrawVisaApplication(S, key) {
  const apps = visaApps(S);
  const idx = apps.findIndex(a => a.key === key);
  if (idx < 0) return { ok: false, msg: 'That application is no longer waiting, so there is nothing to withdraw.' };
  const [app] = apps.splice(idx, 1);
  const label = app.label || 'visa';
  const reserved = Number(app.reservedPlayer) || 0;
  const refunded = refundReservedStudyMoney(S, app, 'you withdrew the application before a decision');
  /* Weak11-C: a withdrawal is an outcome too. Without this record the
     application vanished from the decisions list and only the journal
     knew it had ever been open. */
  const reason = reserved > 0
    ? 'you withdrew it before a decision, and the reserved money was refunded'
    : 'you withdrew it before a decision, and the fee was not returned';
  recordVisaDecision(S, app, 'withdrawn', reason);
  recordJournal(S, reserved > 0
    ? `Withdrew the ${label} application before a decision. The reserved money was refunded; no fee was kept.`
    : `Withdrew the ${label} application before a decision. The fee already paid is not returned.`, 'visa');
  return { ok: true, refunded, msg: reserved > 0
    ? `Withdrew the ${label} application. The reserved ${formatMoney(reserved, app.reservedCountry || S.country)} was refunded.`
    : `Withdrew the ${label} application. The fee already paid is not returned.` };
}
function lodgeVisaApplication(S, app) {
  const interview = app.interviewChance != null ? chance(S, app.interviewChance) : false;
  /* An interview adds about a month, and the printed weeks must say so:
     before this, a January application could read "due in about 4 weeks
     (March 2026)" because the interview silently pushed the decision a
     month past the weeks on the card. One clock, one number. */
  const weeks = (app.weeks || (app.waitMonths ? app.waitMonths * 4 : (3 + randInt(S, 0, 5)))) + (interview ? 4 : 0);
  /* Weak27-A: long routes (asylum, reunification) name their wait in
     months; the printed weeks and the decision month are one clock. */
  const waitMonths = app.waitMonths ? app.waitMonths + (interview ? 1 : 0) : (weeks > 6 ? 2 : 1);
  const record = { ...app, label: app.label || ({ tourist: 'Tourist visa', skilled: 'Work visa', gulf: 'Gulf work visa', study: 'Study abroad', sponsorship: 'Employer sponsorship', citizenship: 'Citizenship', chancenkarte: 'Germany Chancenkarte', golden: 'Golden / premium residency', family: 'Family / spouse residence', asylum: 'Asylum / protection claim', reunification: 'Family reunification' }[app.kind] || 'Application'), appliedAt: visaMonthIndex(S), readyMonth: visaMonthIndex(S) + waitMonths, weeks, interview };
  delete record.interviewChance;
  visaApps(S).push(record);
  return record;
}
function visaCooldown(S, key, months) { visaApps(S); S.legal.visaRefusals[key] = { refusedAt: visaMonthIndex(S), cooldownMonths: months }; }
export function legalMonthsCounted(S) {
  const res = S.legal.residency;
  if (res.legalMonths == null && res.studentMonths == null && res.yearsInCountryLegally) {
    res.legalMonths = res.yearsInCountryLegally * 12; res.studentMonths = 0;
  }
  return { legal: res.legalMonths || 0, student: res.studentMonths || 0, counted: (res.legalMonths || 0) + Math.floor((res.studentMonths || 0) / 2) };
}
function syncLegalYears(S) {
  const { counted } = legalMonthsCounted(S);
  S.legal.residency.yearsInCountryLegally = Math.floor(counted / 12);
  return counted;
}

export function checkCanCrossBorder(S) {
  const lock = borderLock(S);
  if (lock) return { ok: false, reason: lock };
  if (
    S.country === 'sau' &&
    S.legal.residency.kind === 'gulf_iqama' &&
    S.legal.residency.sponsorArchetype
  ) {
    const arch = GULF_SPONSOR_ARCHETYPES[S.legal.residency.sponsorArchetype];
    if (arch && arch.withholdsPassport && chance(S, 0.35)) {
      return { ok: false, reason: `Your kafeel (${S.legal.residency.sponsorName}) stalled your Exit/Re-Entry permit on Absher.` };
    }
  }
  return { ok: true };
}

/* ============================================================================
   ONE VISA STATE MACHINE (D6/D7/D8): transitionResidency is the ONLY function
   allowed to assign `S.legal.residency.kind`. Every route — work, study,
   golden, family, Chancenkarte, talent — goes through it. It validates the
   move against a transition table, journals it once, and derives the
   Gulf no-PR note from the data (SKILLED_MIGRATION_RULES prYears == null).
   opts: permitName, sponsorName, sponsorArchetype, expiresYear, expiresMonth,
   familySponsored, graceMonthsLeft, resetYears, silent.
   ============================================================================ */
const RESIDENCY_KINDS = ['citizen', 'work_visa', 'student_visa', 'post_study_work', 'gulf_iqama', 'golden_visa', 'permanent_resident', 'protection', 'grace_period', 'undocumented'];

export function transitionResidency(S, toKind, opts = {}) {
  const res = S.legal.residency;
  if (!RESIDENCY_KINDS.includes(toKind)) return { ok: false, msg: `Unknown residency kind: ${toKind}` };
  const fromKind = res.kind;
  /* v2.31: remember the FROM permit's name before it is overwritten — a
     Chancenkarte holder's journal should not say "post study work". */
  const fromLabel = res.permitName || String(fromKind).replace(/_/g, ' ');
  if (fromKind === toKind && !opts.force) return { ok: true, changed: false };
  /* A citizen of country A takes a work visa / iqama in country B — that is
     the whole expat model. The only blocked move is a citizen taking a visa
     permit FOR a country they already hold citizenship of (a Saudi citizen
     does not need a Saudi iqama). The old blanket block refused every
     citizen -> visa move, stranding expats on kind 'citizen' with no
     matching citizenship — and the salary gate then withheld their pay. */
  const recordCountry = opts.country || res.country || S.country;
  if (fromKind === 'citizen' && toKind !== 'citizen' && S.legal.citizenships.includes(recordCountry)) {
    return { ok: false, msg: `You are already a citizen of ${countryNameInSentence(recordCountry)}. No visa permit applies there.` };
  }
  res.country = recordCountry;
  res.kind = toKind;
  if (opts.permitName !== undefined) res.permitName = opts.permitName;
  if (opts.sponsorName !== undefined) res.sponsorName = opts.sponsorName;
  if (opts.sponsorArchetype !== undefined) res.sponsorArchetype = opts.sponsorArchetype;
  res.expiresYear = opts.expiresYear !== undefined ? opts.expiresYear : null;
  res.expiresMonth = opts.expiresMonth !== undefined ? opts.expiresMonth : null;
  if (opts.familySponsored !== undefined) res.familySponsored = opts.familySponsored;
  res.graceMonthsLeft = opts.graceMonthsLeft !== undefined ? opts.graceMonthsLeft : 0;
  if (opts.resetYears) { res.yearsInCountryLegally = 0; res.legalMonths = 0; res.studentMonths = 0; }
  res.renewalDue = false;
  // Gulf no-PR note, data-driven: the country's skilled-migration rules
  // exist AND offer no PR route at all (prYears == null), so years here can
  // never convert. The game says so on the record itself. (No rules entry
  // at all — e.g. che/swe/tur, whose data has not landed yet — is a data
  // gap, NOT proof of no route, so it sets no note.)
  const rules = SKILLED_MIGRATION_RULES[S.country];
  res.prBlockedReason = (rules && rules.prYears == null) && toKind !== 'citizen'
    ? `No permanent residency route exists for expats in ${countryNameInSentence(S.country)}, legal years here never convert to PR or citizenship.`
    : null;
  if (!opts.silent) {
    /* Permit names can carry their own parens ("Post-Study Permit Expired
       (60-Day Grace)"); wrapping those in another pair nests brackets.
       Comma-join a bracketed name, parenthesise a plain one. */
    const permitSuffix = res.permitName
      ? (res.permitName.includes('(') ? `, ${res.permitName}` : ` (${res.permitName})`)
      : '';
    recordJournal(S, `Residency status: ${fromLabel} → ${String(toKind).replace(/_/g, ' ')}${permitSuffix}.`, 'visa');
  }
  return { ok: true, changed: true, from: fromKind, to: toKind };
}

/* Losing a sponsored job ends the sponsorship the same way however it
   ends: resigning, being fired and being made redundant all start the
   same 60-day grace window. The permit does not stay valid for years
   after the job that sponsored it is gone. */
export function sponsoredJobEndedGrace(S, employer, how) {
  const res = S.legal?.residency;
  if (!res || !['work_visa', 'gulf_iqama'].includes(res.kind) || S.legal.citizenships.includes(S.country)) return false;
  transitionResidency(S, 'grace_period', {
    permitName: `60-Day Visa Grace Period (Ex-${employer})`,
    sponsorName: res.sponsorName,
    sponsorArchetype: res.sponsorArchetype,
    graceMonthsLeft: 2,
    force: true
  });
  recordJournal(S, `Your sponsored residency entered a 60-day grace window after ${how} at ${employer}. Secure a new sponsor or return home before it expires.`, 'visa');
  return true;
}

/* ONE household-move policy (was: a different boolean at every call site):
   study abroad -> household stays; Gulf work -> household follows only with
   a multinational sponsor; skilled / golden / return-home -> follows. */
export function householdMovePolicy(routeKind, sponsorArchetype = null) {
  if (routeKind === 'study') return false;
  if (routeKind === 'gulf') return sponsorArchetype === 'multinational';
  return true; // skilled, golden, return
}

/* A spouse's stance on moving to a country, read from the record: the
   bond, whether the destination is also their country, a job they would
   have to leave, and how independent they are. Consent is earned, not
   assumed — for every move, not only the move home, which is where this
   reading started (moveHomeSpouseStance below is this, aimed home). */
export function spouseMoveStance(S, sp, destCountry) {
  const mind = personMind(S, sp);
  let score = (sp.rel?.affection ?? 50) + (sp.rel?.trust ?? 50);
  if ((sp.nationality || sp.residenceCountry) === destCountry) score += 20;
  if (sp.career?.employed || sp.career?.monthlyIncomeNative > 0) score -= 25;
  if (mind.independence > 65) score -= 15;
  if (sp.relationshipProgress?.stage === 'separated') score -= 60;
  return score >= 85 ? 'consent' : score >= 60 ? 'reluctant' : 'refuse';
}
/* Reluctant is not a no: talked through, a spouse who still feels close
   agrees, the same rule the move-home family talk uses. A refusal, or
   reluctance without the bond, means they do not move. */
export function spouseAgreesToMove(S, sp, destCountry) {
  const stance = spouseMoveStance(S, sp, destCountry);
  return stance === 'consent' || (stance === 'reluctant' && (sp.rel?.affection ?? 0) >= 50);
}

/* Who actually moves, decided once, before any business deferral, and
   carried as plain data through it. A caller that already talked it
   through (the move-home steps) passes familyConsentDone with its own
   stay-behind list and is never second-guessed. Otherwise each spouse
   living in the country being left is asked by the record: consenting
   spouses move, refusing spouses stay, and children under 19 living
   there stay with a staying spouse instead of being moved away from
   both parents' home by a route decision. */
function planFamilyMove(S, oldCountry, destCountry, moveHousehold, opts) {
  if (!moveHousehold) return { evaluated: false, stayBehindIds: [], spouseStances: {} };
  if (opts.familyMovePlan) return opts.familyMovePlan;
  if (opts.familyConsentDone) return { evaluated: false, stayBehindIds: opts.stayBehindIds || [], spouseStances: {} };
  const spouseStances = {};
  const stayBehindIds = [];
  for (const sp of (S.relations.spouseIds || []).map(id => S.people[id]).filter(p => p && p.alive && p.residenceCountry === oldCountry)) {
    const stance = spouseMoveStance(S, sp, destCountry);
    const agreed = stance === 'consent' || (stance === 'reluctant' && (sp.rel?.affection ?? 0) >= 50);
    spouseStances[sp.id] = agreed && stance === 'reluctant' ? 'reluctant-agreed' : stance;
    if (!agreed) stayBehindIds.push(sp.id);
  }
  if (stayBehindIds.length) {
    for (const cid of S.relations.childIds || []) {
      const ch = S.people[cid];
      if (ch && ch.alive && ch.age < 19 && ch.residenceCountry === oldCountry) stayBehindIds.push(cid);
    }
  }
  return { evaluated: true, stayBehindIds, spouseStances };
}

/* Execute an authentic international move (converting wallet, housing, job, and household) */
export function executeCountryRelocation(S, destCountry, residencyObj, moveHousehold = true, opts = {}) {
  const oldCountry = S.country;
  if (oldCountry === destCountry) return;

  const destObj = getCountry(destCountry);
  const familyPlan = planFamilyMove(S, oldCountry, destCountry, moveHousehold, opts);

  /* v2.11 W4 — a move NEVER force-liquidates a business any more (the old
     block below sold it for 1.12x capital + 6 months' profit with no
     choice). If the player owns any business and the decisions have not
     been made yet, the move PAUSES here: the pending move is stashed as
     plain data on S.pendingRelocation (so it survives a save) and a
     decision scene opens for the first business — Keep (manage from
     abroad), Sell (real valuation) or Close (salvage, staff lose their
     jobs). Each decision is applied in ORIGIN currency inside the scene
     effect, and only when every business is decided does
     finishPendingRelocation run the move below. Callers that set up a
     job, a university place or a journal line AFTER the move must pass
     that work as opts.after (a plain-data descriptor) — it runs in
     finishPendingRelocation, after the move, never before. */
  if (!opts.businessDecisionsDone && getBusinesses(S).length > 0) {
    if (S.pendingRelocation && S.pendingRelocation.destCountry === destCountry) {
      return { deferred: true };
    }
    S.pendingRelocation = {
      destCountry,
      residencyObj,
      moveHousehold,
      after: opts.after || null,
      /* v2.45: WHY the move is happening (deportation, voluntary departure
         after an inspection, ...). Shown in plain words on the business
         decision card so a forced move never arrives unexplained. */
      reason: opts.reason || null,
      remaining: getBusinesses(S).map(b => b.id),
      decided: {},
      stayBehindIds: familyPlan.stayBehindIds,
      familyMovePlan: familyPlan
    };
    queueRelocationBusinessScene(S);
    return { deferred: true };
  }

  // These courses are full-time in-person routes, not portable remote credentials.
  if(S.education.university?.international&&S.education.university.country!==destCountry){
    const u=S.education.university;settleLoanOnWithdrawal(S,u);S.education.history??=[];S.education.history.push({kind:'withdrawn_move',name:u.name,majorLabel:u.majorLabel,year:S.year});S.education.university=null;S.education.stage='completed';recordJournal(S,`Left full-time study at ${u.name} when moving away. Paid university fees are not refunded.`,'education');
  }
  if(S.postgrad?.active?.international&&S.postgrad.active.country!==destCountry){const p=S.postgrad.active;settlePostgradLoanOnWithdrawal(S,p);S.postgrad.history??=[];S.postgrad.history.push({...p,status:'withdrawn_move',year:S.year});S.postgrad.active=null;recordJournal(S,`Left ${p.label} when moving away from its study country. Paid university fees are not refunded.`,'education');}
  const escrow=S.legal.blockedAccount;
  if(escrow&&escrow.country!==destCountry){
    const refund=Math.round(convertCurrency(escrow.balanceLocal||0,escrow.country,oldCountry,S.year));
    if(refund>0)walletMove(S,refund,'Released remaining living-cost money held aside on departure','education');
    S.legal.blockedAccount=null;
  }
  closePlayerLease(S);
  /* Weak18-C: leaving ends the old lease's landlord, rent review and
     moving-out deadline. None of them follow the household abroad. */
  S.housing.landlordEntityId = null;
  S.housing.movingOutByMonth = null;
  S.housing.movingOutReminded = false;
  S.housing.oldRent = null;
  convertFinancesOnCountryMove(S, oldCountry, destCountry);

  S.country = destCountry;
  S.city = destObj.cities[0];
  if (!(S.sceneQueue || []).some(x => x && x.key === 'settle_choice')) queueScene(S, buildSettleScene(S)); /* v393: choose where to live */

  /* End local job unless the caller sets up the new job right after */
  S.career.employed = false;
  S.career.job = null;

  /* Set initial rented apartment in new country (unless citizen returning to family/owned property) */
  clearLivedInMarks(S); S.housing.currentHomeUnitId = null;
  /* Review B: My Home is the flat lived in. Arrival used to take the
     first property in the country whole — a building of flats, a
     shop. Land in a vacant flat inside a building, or an owned
     home; a let home's tenancy ends with its deposit settled, as
     before. */
  let ownedThere = null, ownedUnit = null;
  for (const p of S.housing.properties.filter(x => x.country === destCountry)) {
    if (Array.isArray(p.units) && p.units.length) {
      const unit = p.units.find(u => u && u.kind !== 'shop' && u.kind !== 'office' && !u.landlord?.tenant && !u.rentedOut);
      if (unit) { ownedThere = p; ownedUnit = unit; break; }
      continue;
    }
    if (['shop', 'office'].includes(p.kind || p.shape)) continue;
    ownedThere = p; break;
  }
  if (ownedThere) {
    if (!ownedUnit && ownedThere.landlord?.tenant) endTenancy(S, ownedThere, 'owner returned from abroad');
    ownedThere.rentedOut = false;
    if (ownedUnit) { ownedUnit.ownerOccupied = true; ownedUnit.rentedOut = false; S.housing.currentHomeUnitId = ownedUnit.id; }
    S.housing.mode = 'owned';
    S.housing.currentHomeId = ownedThere.id;
    S.housing.currentHomeName = ownedUnit ? `${ownedUnit.unitLabel || 'Flat'}, ${ownedThere.name}` : ownedThere.name;
    S.housing.monthlyRent = 0;
  } else if (destCountry === S.homeCountry && S.player.age < 26 && S.relations.spouseIds.length === 0) {
    S.housing.mode = 'parents';
    S.housing.currentHomeId = null;
    S.housing.currentHomeName = 'Family Home';
    S.housing.monthlyRent = 0;
  } else {
    const rentModest = eraLocalCost(destObj.monthlyBasket2026.rentModest, destCountry, S.year);
    S.housing.mode = 'rent';
    S.housing.currentHomeId = null;
    const studentShare = residencyObj && residencyObj.kind === 'student_visa';
    /* A student arriving abroad with no income takes a shared room (the same cheapest-room price the eviction rule uses), not a whole starter flat. */
    S.housing.currentHomeName = studentShare ? 'Shared Bedspace / Room' : `${S.city} Starter Apartment`;
    S.housing.monthlyRent = studentShare ? eraLocalCost(destObj.monthlyBasket2026.rentModest * 0.55, destCountry, S.year) : rentModest;
  }
  S.housing.rentCountry = destCountry;
  S.housing.rentIndexedYear = S.year;
  S.lastHomeRentReviewYear = S.year;

  /* The permit being left is kept on the record, not overwritten and
     forgotten: what it was, who sponsored it, and how long it ran. */
  if (S.legal.residency.kind && S.legal.residency.kind !== 'citizen') {
    S.legal.permitHistory ??= [];
    S.legal.permitHistory.push({
      country: oldCountry,
      kind: S.legal.residency.kind,
      permitName: S.legal.residency.permitName || null,
      sponsorName: S.legal.residency.sponsorName || null,
      sponsorArchetype: S.legal.residency.sponsorArchetype || null,
      yearsInCountryLegally: S.legal.residency.yearsInCountryLegally || 0,
      endedYear: S.year,
      endedMonth: S.month,
      reason: opts.reason || (destCountry === S.homeCountry ? 'moved home' : 'moved country')
    });
  }

  /* Residency status — the one state machine (D6) */
  S.legal.residency.country = destCountry;
  if (S.legal.citizenships.includes(destCountry)) {
    transitionResidency(S, 'citizen', { permitName: `${destObj.adjective} Citizenship`, sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null, familySponsored: true, resetYears: true, silent: true, force: true });
  } else {
    // force: a relocation always installs the NEW permit's details, even
    // when the kind is unchanged (e.g. work visa in a new country).
    transitionResidency(S, residencyObj.kind, { ...residencyObj, resetYears: true, silent: true, force: true });
  }

  /* Spouse & Children Relocation Logic (No silent teleportation without agreement!)
     Only family actually living in the country being left can move with
     the player: a spouse already in the destination stays there, a
     spouse in a third country is not teleported across the world, and a
     spouse who did not agree to this move stays behind with the
     children, separated by the move. Children move with the player when
     no parent stays behind — including a single parent's children, who
     used to be left behind silently because this block only ran when a
     spouse existed. */
  const livingSpouses = (S.relations.spouseIds || []).map(id => S.people[id]).filter(p => p && p.alive);
  const stayBehind = new Set(familyPlan.stayBehindIds || []);
  const kidsHere = (S.relations.childIds || []).map(id => S.people[id])
    .filter(ch => ch && ch.alive && ch.age < 19 && ch.residenceCountry === oldCountry);
  if (moveHousehold) {
    let anyFamilyMoved = false, anyFamilyStayed = false;
    for (const sp of livingSpouses) {
      if (sp.residenceCountry === destCountry) continue; /* already there */
      if (sp.residenceCountry !== oldCountry) {
        anyFamilyStayed = true;
        if (familyPlan.evaluated) recordJournal(S, `${sp.firstName} stayed in ${countryNameInSentence(sp.residenceCountry)}; this move did not move ${sp.firstName} to ${destObj.name}.`, 'family');
        continue;
      }
      if (stayBehind.has(sp.id)) {
        anyFamilyStayed = true;
        if (familyPlan.evaluated) {
          sp.relationshipProgress ??= { stage: 'together' };
          if (sp.relationshipProgress.stage !== 'separated') {
            sp.relationshipProgress.stage = 'separated';
            sp.relationshipProgress.separatedBy = 'move';
            sp.relationshipProgress.separatedAt = S.year * 12 + S.month;
          }
          sp.householdWith = sp.id;
          const couple = getCoupleForSpouse(S, sp.id);
          if (couple?.geography?.plan?.status === 'planned') couple.geography.plan.status = 'separated';
          rememberDeed(S, sp, 'moved_away', `Would not move to ${destObj.name}; you went without ${sp.firstName}.`, { affection: -10, trust: -8, resentment: 18 });
          recordJournal(S, `${sp.firstName} did not agree to move to ${destObj.name} and stayed in ${countryNameInSentence(oldCountry)}. You moved without ${sp.firstName}, and the marriage is separated by the move.`, 'family');
        }
        continue;
      }
      /* Weak18-C: a moving spouse's own savings are household money in
         the country they were saved in. They convert on the move (and
         back on a return), so 1,000,000 EGP saved in Cairo is not
         1,000,000 GBP in London, and the monthly settlement's spouse
         contribution is taken from savings in the same money it pays in. */
      if (sp.career && Number(sp.career.savingsLocal) > 0) {
        sp.career.savingsLocal = Math.round(convertCurrency(sp.career.savingsLocal, oldCountry, destCountry, S.year));
      }
      sp.residenceCountry = destCountry;
      sp.city = S.city;
      anyFamilyMoved = true;
      /* A moved spouse gets a REAL job in her field at a real company in
         the new country — never a converted figure (v86.62 correction).
         A staying spouse keeps the job they would not leave. */
      if (sp.career.monthlyIncomeNative > 0 || sp.career.employed) {
        findRealJobForPerson(S, sp, destCountry);
      }
      // The couple's shared relocation plan records the arrival.
      const couple = getCoupleForSpouse(S, sp.id);
      if (couple && couple.geography.plan && couple.geography.plan.status === 'planned') {
        couple.geography.plan.status = 'arrived';
        couple.geography.plan.arrivalYear = S.year;
        couple.geography.plan.arrivalMonth = S.month;
        couple.geography.a = S.country;
        couple.geography.b = S.country;
      }
      if (familyPlan.evaluated) {
        const reluctant = familyPlan.spouseStances?.[sp.id] === 'reluctant-agreed';
        rememberDeed(S, sp, 'moved_away', reluctant
          ? `Agreed, after a hard talk, to move to ${destObj.name} together.`
          : `Moved to ${destObj.name} together, after talking it through.`,
          reluctant ? { affection: -2, trust: 2, resentment: 6 } : { affection: 4, trust: 4, resentment: -4 });
      }
    }
    for (const ch of kidsHere) {
      if (stayBehind.has(ch.id)) {
        anyFamilyStayed = true;
        if (familyPlan.evaluated) recordJournal(S, `${ch.firstName} stayed in ${countryNameInSentence(oldCountry)} with family. The goodbye was its own conversation, not a line in a move.`, 'family');
      } else {
        if (ch.career && Number(ch.career.savingsLocal) > 0) {
          ch.career.savingsLocal = Math.round(convertCurrency(ch.career.savingsLocal, oldCountry, destCountry, S.year));
        }
        ch.residenceCountry = destCountry;
        ch.city = S.city;
        anyFamilyMoved = true;
        if (familyPlan.evaluated && !livingSpouses.some(sp => sp.residenceCountry === destCountry && sp.id !== ch.id)) {
          recordJournal(S, `${ch.firstName} moved with you to ${destObj.name}.`, 'family');
        }
      }
    }
    /* The permit record must not claim a sponsored family that did not
       come: if everyone stayed, nobody was family-sponsored. */
    if (anyFamilyStayed && !anyFamilyMoved && S.legal.residency) S.legal.residency.familySponsored = false;
  } else {
    for (const sp of livingSpouses.filter(sp => sp.residenceCountry === oldCountry)) {
      rememberDeed(S, sp, 'moved_away', `Relocated to ${countryNameInSentence(destObj.name)} solo while household stayed in ${countryNameInSentence(sp.residenceCountry)}.`, {
        affection: -4, resentment: 8
      });
    }
    if (kidsHere.length) {
      const withWhom = livingSpouses.find(sp => sp.residenceCountry === oldCountry);
      recordJournal(S, `${kidsHere.map(ch => ch.firstName).join(' and ')} stayed in ${countryNameInSentence(oldCountry)}${withWhom ? ` with ${withWhom.firstName}` : ' with family'} while you moved to ${destObj.name}.`, 'family');
    }
  }

  /* Introduce a local expat / community contact in the new country */
  const contact = createPerson(S, {
    age: Math.max(22, S.player.age + randInt(S, -2, 6)),
    role: 'friend',
    relationLabel: destCountry === S.homeCountry ? 'Local Friend' : `Expat Contact in ${S.city}`,
    nationality: chance(S, 0.5) ? S.homeCountry : destCountry,
    residenceCountry: destCountry,
    city: S.city,
    affection: 56,
    trust: 56,
    respect: 58
  });
  S.people[contact.id] = contact;
  S.relations.friendIds.unshift(contact.id);

  emitFact(S, 'MIGRATED', { from: oldCountry, to: destCountry });
}

/* ============================================================================
   v2.11 W4 — RELOCATION BUSINESS DECISIONS (one scene per business)
   Why one scene per business, not one scene listing all three buttons
   each: a scene is a single pick (resolveActiveSceneChoice takes one
   choice index), so three buttons per business cannot live in one scene.
   Chained urgent scenes are the existing pattern (the resolver drains
   the next urgent scene into view the moment a choice is answered), so
   the player answers business 1, business 2 appears at once, and the
   move completes the moment the last one is answered. The first scene is
   set as S.activeScene directly (not queued) so it shows the moment the
   player taps Apply, with no turn advance needed; later scenes queue
   urgent and are drained by the resolver.
   ========================================================================== */

function businessCountWord(S) {
  const n = getBusinesses(S).length;
  return n === 1 ? 'your business' : `your ${n} businesses`;
}

function buildRelocationBusinessScene(S, choice) {
  const pending = S.pendingRelocation;
  const destObj = getCountry(pending.destCountry);
  const originObj = getCountry(choice.country);
  const remaining = pending.remaining.length;
  const total = Object.keys(pending.decided).length + remaining;
  const profitLine = choice.monthlyProfit >= 0
    ? `It makes about ${aboutMoney(choice.monthlyProfit, choice.currency)} a month after costs.`
    : `It currently LOSES about ${aboutMoney(-choice.monthlyProfit, choice.currency)} a month.`;
  return {
    key: `biz_relocate_${choice.bizId}_${S.year}_${S.month}`,
    baseId: `biz_relocate_${choice.bizId}`,
    relocationBusinessSnapshot:{bizId:choice.bizId,destCountry:pending.destCountry},
    maxPerLife: 99,
    category: 'visa',
    title: `Before you move: decide about ${choice.name}`,
    text: `${pending.reason ? pending.reason + ' ' : ''}Before the move to ${destObj.name}, decide what happens to ${choice.name}${total>1?` (business ${total-remaining+1} of ${total})`:''}. ${choice.name} stays in ${originObj.name}. ${profitLine} Keep it and a manager runs it for ${formatMoney(choice.remoteManagerWage,choice.currency)}/month. You keep 70% of money taken in and its reputation slips. Sell or close it and you stop owning it${choice.staffCount>0?`; ${choice.staffCount} staff lose their jobs on closure`:''}.`,
    choices: [
      {
        label: `Keep ${choice.name}, manage it from abroad (70% money taken in, ${formatMoney(choice.remoteManagerWage, choice.currency)}/mo manager)`,
        effect: (st) => { recordRelocationBusinessDecision(st, choice.bizId, 'keep'); }
      },
      {
        label: `Sell ${choice.name} for about ${aboutMoney(choice.valuation, choice.currency)}`,
        effect: (st) => { recordRelocationBusinessDecision(st, choice.bizId, 'sell'); }
      },
      {
        label: `Close ${choice.name}, ${formatMoney(choice.salvage, choice.currency)} money from selling parts`,
        effect: (st) => { recordRelocationBusinessDecision(st, choice.bizId, 'close'); }
      }
    ]
  };
}

/* v2.45: an immigration inspection on an undocumented life opens this
   scene instead of deporting instantly. Plain words, realistic outs. */
function buildDeportationScene(S) {
  const cObj = getCountry(S.country), homeObj = getCountry(S.homeCountry);
  const snap = { country: S.country, homeCountry: S.homeCountry, year: S.year, month: S.month };
  const lawyerFee = Math.round(convertCurrency(2500, 'usa', S.country, S.year));
  const finish = (st, reason, banned) => {
    st.legal.deportationCase = null;
    st.player.vitals.happiness = clamp(st.player.vitals.happiness - 12);
    if (banned) {
      st.legal.entryBans ??= {};
      st.legal.entryBans[snap.country] = st.year + 5;
      /* The reason is part of the record, so the passport desk can say why
         the ban exists instead of printing a bare year. */
      st.legal.entryBanReasons ??= {};
      st.legal.entryBanReasons[snap.country] = 'being sent out of the country after a failed appeal';
      st.legal.entryBanStarts ??= {};
      st.legal.entryBanStarts[snap.country] = st.year;
    }
    executeCountryRelocation(st, snap.homeCountry, { kind: 'citizen' }, true, { reason });
  };
  return {
    key: `deportation_${snap.country}_${snap.year}_${snap.month}`,
    baseId: 'deportation_case',
    deportationSnapshot: snap,
    maxPerLife: 99,
    category: 'visa',
    title: 'Caught overstaying, immigration inspection',
    text: `An immigration inspection found your expired ${cObj.adjective} permit${S.legal.residency.overstayMonths ? `, ${S.legal.residency.overstayMonths} month${S.legal.residency.overstayMonths === 1 ? '' : 's'} after your status ended` : ''}. Overstaying in ${cObj.name} means removal back to ${homeObj.name}. You can leave on your own terms now, or hire a lawyer (${formatMoney(lawyerFee, cObj.currency || S.currency)}) to argue your case, if the appeal fails you are deported and banned from re-entering ${cObj.name} for 5 years.`,
    choices: [
      { label: `Leave for ${homeObj.name} on your own terms`,
        effect: (st) => { finish(st, `You chose to leave ${cObj.name} after immigration caught your expired permit.`, false); } },
      { label: `Hire an immigration lawyer (${formatMoney(lawyerFee, cObj.currency || S.currency)})`,
        available: (st) => st.money.cash >= lawyerFee,
        effect: (st) => {
          walletMove(st, -lawyerFee, 'Immigration lawyer appeal', 'visa');
          if (chance(st, 0.5)) {
            st.legal.deportationCase = null;
            transitionResidency(st, 'grace_period', { permitName: 'Appeal Won (60-Day Grace)', graceMonthsLeft: 2 });
            recordJournal(st, 'Your lawyer won a stay of removal. You have 60 days to legalize your status.', 'visa');
          } else {
            recordJournal(st, 'The appeal failed, you are deported and banned from re-entry for 5 years.', 'visa');
            finish(st, `Immigration caught your expired permit and your appeal failed. You are being deported to ${homeObj.name}.`, true);
          }
        } },
      { label: 'Stay and keep your head down',
        effect: (st) => {
          st.legal.deportationCase = null;
          st.player.vitals.stress = clamp(st.player.vitals.stress + 10);
          /* v9xx - THE SENTENCE IS SAID ONCE, THOUGH THE INSPECTION CAN COME AGAIN. This scene is keyed to the
             month it fires (deportation_<country>_<year>_<month>) and carries maxPerLife 99, so an undocumented
             life can be caught over and over - which is right - but the same sentence went into the journal every
             time: the corpus run in tests/w392-corpus-repeat-cap.test.js caught it four times in one life in France,
             where every other line in the library obeys a cap of three. The fault is the writing, not the mechanic:
             the line says the risk stays, so it has nothing new to say the second time. The case still fires, still
             charges its stress, and the later ones are silent. */
          st.legal.deportationCases = (Number(st.legal.deportationCases) || 0) + 1;
          if (st.legal.deportationCases === 1) {
            recordJournal(st, 'You lay low after the inspection. The risk of another one stays.', 'visa');
          }
        } }
    ]
  };
}
export function restoreDeportationScene(S, saved) {
  const snap = saved?.deportationSnapshot;
  if (!snap) return null;
  if (S.country !== snap.country || S.legal.residency.kind !== 'undocumented' || !S.legal.deportationCase) return null;
  return buildDeportationScene(S);
}

function queueRelocationBusinessScene(S) {
  const pending = S.pendingRelocation;
  if (!pending || !Array.isArray(pending.remaining) || pending.remaining.length === 0) return false;
  /* A business that somehow left the list mid-pending (sold/closed by
     another route) is skipped, not asked about twice. */
  const choices = buildRelocationBusinessChoices(S);
  pending.remaining = pending.remaining.filter(id => choices.some(c => c.bizId === id));
  if (pending.remaining.length === 0) {
    finishPendingRelocation(S);
    return false;
  }
  const choice = choices.find(c => c.bizId === pending.remaining[0]);
  if (!choice) return false;
  const scene = buildRelocationBusinessScene(S, choice);
  if (!S.activeScene) {
    S.activeScene = scene;
    return true;
  }
  return queueScene(S, scene, true);
}

/* Apply one relocation decision for one business, then advance the chain:
   next business's scene, or finish the move. Called from the decision
   scene effects AND from the biz-relocate-* button handlers in main.js —
   same function, same result, so a decision can never be applied twice
   (the business leaves `remaining` the moment it is decided). */
export function recordRelocationBusinessDecision(S, bizId, decision) {
  const pending = S.pendingRelocation;
  if (!pending) return { ok: false, msg: 'No move is waiting on a business decision.' };
  if (!pending.remaining.includes(bizId)) {
    return { ok: false, msg: 'That business has already been decided for this move.' };
  }
  const res = applyRelocationBusinessDecision(S, bizId, decision);
  if (!res || !res.ok) return res;
  pending.decided[bizId] = decision;
  pending.remaining = pending.remaining.filter(id => id !== bizId);
  if (pending.remaining.length > 0) {
    queueRelocationBusinessScene(S);
  } else {
    finishPendingRelocation(S);
  }
  return res;
}

/* Run the stashed move now that every business is decided, then run the
   caller's post-move work (job, university place, journal line) from the
   plain-data descriptor — never before the move. A remote business in
   the destination country stops being remote: the owner is home again. */
export function finishPendingRelocation(S) {
  const pending = S.pendingRelocation;
  if (!pending) return { ok: false, msg: 'No move is waiting.' };
  S.pendingRelocation = null;
  executeCountryRelocation(S, pending.destCountry, pending.residencyObj, pending.moveHousehold, {
    businessDecisionsDone: true,
    stayBehindIds: pending.stayBehindIds || [],
    familyMovePlan: pending.familyMovePlan || null,
    /* A pending move saved before family plans existed, with a
       stay-behind list already on it, had its talk already. */
    familyConsentDone: !pending.familyMovePlan && (pending.stayBehindIds || []).length > 0
  });
  /* v2.11 W4 — a kept business's books are re-denominated into the new
     player currency (its home stays the origin country); a business in
     the destination country stops being remote — the owner is home. */
  for (const biz of getBusinesses(S)) {
    if (biz.remote) convertBusinessFiguresInPlace(S, biz, S.country);
  }
  for (const biz of getBusinesses(S)) {
    if (biz.remote && biz.country === S.country) restoreBusinessLocal(S, biz);
  }
  runRelocationContinuation(S, pending.after);
  return { ok: true };
}

/* The post-move work each apply* function used to do inline, driven by a
   plain-data descriptor (functions cannot be stored on S — saves are
   JSON). Only descriptors this file's own apply* functions write are
   handled; anything else is ignored, never executed. */
export function runRelocationContinuation(S, after) {
  if (!after || typeof after.kind !== 'string') return;
  if (after.kind === 'study') {
    finishStudyAbroad(S,after);
  } else if (after.kind === 'gulf') {
    if (after.offer) finishGulfArrival(S, after.offer);
  } else if (after.kind === 'skilled') {
    const track = CAREER_TRACKS[after.trackId];
    S.career.employed = true;
    S.career.job = {
      employer: after.sponsorEmployer,
      title: (track.rungs[Math.min(2, Math.floor((S.career.yearsExperience || 0) / 3))] || track.rungs[0]).title,
      track: after.trackId,
      level: (track.rungs[Math.min(2, Math.floor((S.career.yearsExperience || 0) / 3))] || track.rungs[0]).level,
      monthlyGross: after.monthlyGross,
      startYear: S.year,
      monthsInRole: 0,
      performance: 72,
      workMode: 'normal',
      bossId: null
    };
    recordJobStart(S, S.career.job);
    const { boss } = spawnWorkplaceCast(S, after.sponsorEmployer, after.trackId, after.monthlyGross);
    S.career.job.bossId = boss.id;
    recordJournal(
      S,
      `Sponsored by ${after.sponsorEmployer} on a ${after.workVisaName || 'work visa'}! Relocated to ${S.city}, ${getCountry(after.destCountry).name} earning ${formatMoney(after.monthlyGross, after.destCountry)}/mo gross.`,
      'visa'
    );
  } else if (after.kind === 'golden') {
    if (after.journalText) recordJournal(S, after.journalText, 'milestone');
  } else if (after.kind === 'return_home') {
    evaluateReturnHomeGreeting(S);
  } else if (after.kind === 'chancenkarte') {
    const blockedEur = after.blockedEur || 0;
    S.legal.blockedAccount = {
      kind: 'Chancenkarte Sperrkonto',
      country: 'deu',
      balanceLocal: blockedEur,
      balanceInPlayerLocal: blockedEur,
      monthlyReleaseLocal: Math.round(blockedEur / 12)
    };
    recordJournal(S, `Approved for Germany’s Chancenkarte (${after.pts} points)! Arrived in Berlin with 12 months to interview for EU Blue Card roles.`, 'visa');
  }
}

/* ============================================================================
   1. STUDY ABROAD PIPELINE (DEU Sperrkonto / GBR CAS / USA I-20 / CAN GIC)
   ========================================================================== */
/* Slice C: post-study routes are era law, not a timeless label. The UK
   Graduate Route opened in 2021; before it, Tier 1 Post-Study Work ran
   to 2012, then only the Doctorate Extension Scheme for PhDs. A 2019
   graduate must never be handed a 2021 route. */
export function postStudyRouteFor(country, year, level = 'bachelor', majorId = 'cs') {
  const pipe = STUDY_ABROAD_PIPELINES[country];
  if (country === 'gbr') {
    if (year >= 2021) return { name: '2-Year Graduate Route (PSW)', months: level === 'phd' ? 36 : year >= 2027 ? 18 : 24 };
    if (year >= 2013 && level === 'phd') return { name: 'Doctorate Extension Scheme', months: 12 };
    if (year < 2012) return { name: 'Tier 1 Post-Study Work', months: 24 };
    return null;
  }
  if (country === 'usa') return { name: pipe?.postStudyVisaName || 'F-1 OPT', months: ['cs', 'engineering'].includes(majorId) ? 36 : 12 };
  return { name: pipe?.postStudyVisaName || 'Post-study work permit', months: pipe?.postStudyMonths || 12 };
}
export function grantGameGraduatePermit(S,level='bachelor',majorId='cs'){
 if(S.legal.residency.kind!=='student_visa')return;
 const route = postStudyRouteFor(S.country, S.year, level, majorId);
 if (!route) {
   transitionResidency(S,'grace_period',{permitName:'Course Ended (60-Day Grace)',graceMonthsLeft:2,force:true});
   recordJournal(S,`There is no post-study work route in ${getCountry(S.country).name} in ${S.year}. Your student status ends into 60 days of grace: find a sponsor job, switch route, or leave by the date on your Passport page.`,'visa');
   return;
 }
 const expiry=S.year*12+S.month-1+route.months;
 transitionResidency(S,'post_study_work',{permitName:route.name,expiresYear:Math.floor(expiry/12),expiresMonth:expiry%12+1,force:true});
 recordJournal(S,`Your ${route.name} has started: ${route.months} months. Check the rules on who can take it up and what work it allows.`,'visa');
}
/* Batch12: one lock owner per migration desk. The screen disables the
   button with these words and figures; the engine refuses with the same
   words, so a choice never looks open when the record closes it. */
export function overseasScholarshipLock(S,dest,level='bachelor'){
  if(!['bachelor','masters','phd'].includes(level))return 'Choose a study level.';
  const q=studyAbroadQuote(S,dest,{level});
  if(dest===S.country)return 'Choose a different destination first.';
  if(!q.uni)return 'No university is listed for that destination in this year.';
  if(S.player.age<18)return `This award opens at 18. You are ${S.player.age}.`;
  if(S.education.university||S.postgrad?.active)return 'Finish your current course first.';
  if(!['graduated_high','completed'].includes(S.education.stage))return 'Finish school first: the award reads your secondary marks.';
  if(level!=='bachelor'&&!S.education.degrees.length)return 'A first degree is required for this level.';
  if(level==='phd'&&!S.postgrad?.completed?.some(p=>p.tier==='masters_mba'))return 'A master’s qualification is required for a doctorate award.';
  if(!abroadLanguageReady(S))return 'You need an English certificate on your record for this award. Sit IELTS on the Education tab, under Language Certifications (IELTS / Goethe / FSP Medical C1 / TEF); it opens at 17.';
  const marks=S.education.highSchoolScore??0, smarts=Math.round(S.player.vitals.smarts||0);
  if(marks<85||smarts<75)return `Award requires 85+ secondary marks (yours ${marks}) and 75+ smarts (yours ${smarts}).`;
  if(S.education.studyAwards?.[studyAwardKey(S,dest,level)])return 'Already reviewed this country/level award this year.';
  return '';
}
export function applyOverseasScholarship(S,dest,level='bachelor'){
  const lock=overseasScholarshipLock(S,dest,level);
  if(lock)return {ok:false,msg:lock};
  const key=studyAwardKey(S,dest,level);S.education.studyAwards??={};
  const awarded=chance(S,.35);S.education.studyAwards[key]={awarded,year:S.year,dest,level};
  recordJournal(S,`Overseas university fees award (${dest}, ${level}): ${awarded?'awarded':'not awarded'}. Living costs and travel are not covered.`,'education');
  return {ok:awarded,msg:awarded?'Full university fees award won for this destination and level this year. Travel and living costs remain yours.':'Not awarded. You can try again next year or fund the course yourself.'};
}
function finishStudyAbroad(S,q){
  // Keep pre-upgrade saved business-deferred undergraduate moves recoverable.
  if(!q.dest&&q.destCountry){
    const uni=getUniversitiesFor(q.destCountry,S.year).find(u=>u.id===q.uniId)||getUniversitiesFor(q.destCountry,S.year)[0];
    if(!uni)return;
    enrollInUniversity(S,uni,q.majorId||'cs',q.scholarshipPct||0);
    if(S.education.university)Object.assign(S.education.university,{prepaidMonths:6,international:true,elapsedMonths:0,fundingSource:'self'});
    if(q.blockedDest>0)S.legal.blockedAccount={kind:q.blockedKind||'Legacy study money held aside',country:q.destCountry,balanceLocal:q.blockedDest,balanceInPlayerLocal:q.blockedDest,monthlyReleaseLocal:Math.round(q.blockedDest/12)};
    recordJournal(S,'Completed a previously funded study move from an older save. Its original deposit is credited for 6 months; new international budgets apply to new applications only.','education');return;
  }
  if(q.blockedDest>0)S.legal.blockedAccount={kind:'Study living-cost money held aside',country:q.dest,balanceLocal:q.blockedDest,balanceInPlayerLocal:q.blockedDest,monthlyReleaseLocal:Math.round(q.blockedDest/12)};
  /* Weak18-C: origin city truth. Relocation lands the player in the
     destination capital first, so enrolling from there journalled a move
     "from London to Hull" for a student who flew from Alexandria. The
     university city is set before enrolment, and the city/country the
     application was made from rides on the record. */
  S.city=q.city || getCountry(q.dest).cities[0];
  if(q.level==='bachelor'){
    const uni=getUniversitiesFor(q.dest,S.year).find(u=>u.id===q.uniId);
    enrollInUniversity(S,uni,q.majorId,q.scholarshipPct);
    Object.assign(S.education.university,{annualTuition:q.annualDest,fundingSource:q.funding==='parents'?'family':q.funding,international:true,prepaidMonths:12,elapsedMonths:0,familyMonthsRemaining:12,scholarshipPct:q.scholarshipPct,city:q.city||S.city,originCity:q.originCity||null,originCountry:q.originCountry||null});
  }else{
    S.postgrad??={active:null,completed:[]};
    /* Weak22-B: the overseas record carries the same standing,
       milestone, funding and quoted extension/corrections fees as a
       local enrolment. It used to record none of them, so a
       scholarship-funded repeat year abroad was free (feePaid 0)
       and a family-funded one was charged to the student's cash. */
    S.postgrad.active={tier:q.level==='phd'?'fellowship_phd':'masters_mba',label:`${q.level==='phd'?'PhD':"Master's"} in ${q.majorLabel} · ${q.uniName}`,monthsLeft:q.years*12,totalMonths:q.years*12,feePaid:q.tuitionDest,annualDest:q.annualDest,country:q.dest,international:true,uniId:q.uniId,uniName:q.uniName,city:q.city||S.city,majorId:q.majorId,originCity:q.originCity||null,originCountry:q.originCountry||null,funding:q.funding,paidBy:q.funding==='parents'?'your parents':q.funding==='loan'?'a student loan':q.funding==='scholarship'?'your overseas university fees award':'you',startedMonth:S.year*12+S.month,elapsedMonths:0,standing:Math.max(20,Math.min(97,Math.round(S.education.academicSkill??55))),weakYears:0,milestones:[],extensionFee:q.extensionFeeDest??q.annualDest,correctionsFee:q.correctionsFeeDest??Math.round((q.annualDest||0)/4)};
  }
  /* Weak17-B: the study-abroad loan's deferral binds to the course
     that actually starts, not to any later enrolment. */
  if(q.funding==='loan'){
    const loan=(S.money.loans||[]).find(l=>l.narrativeKind==='student'&&l.deferredPendingStudy);
    if(loan){loan.deferredPendingStudy=false;
      if(q.level==='bachelor'&&S.education.university){loan.deferredFor=enrolmentKey(S.education.university);loan.loanStartElapsed=0;}
      else if(S.postgrad?.active){S.postgrad.active.startedMonth=S.year*12+S.month;loan.deferredPostgradFor=postgradKey(S.postgrad.active);loan.deferredPostgrad=true;}}
  }
  recordJournal(S,`Started overseas ${q.level} study in ${q.majorLabel} at ${q.uniName}${q.city?` in ${q.city}`:''}${q.originCity?`, having come from ${q.originCity}`:''}. International university fees funded via ${q.funding}${q.blockedDest>0?'; living-cost money held aside is released monthly':'; living costs are yours to cover'}. ${q.citizen?'Destination citizenship retained; no student visa required.':'Student residence is temporary, not permanent residency.'}`,'education');
}
/* Study abroad waits like every other route: the university issues its
   confirmation first (UK: CAS; Germany: admission + Sperrkonto proof;
   USA: I-20; Canada: letter of acceptance + GIC), then the student visa
   is decided weeks later. Money is reserved at application and refunded
   if the decision cannot go ahead. Citizens of the destination skip the
   visa wait — there is no visa to wait for. */
export function studyConfirmationName(destCountry, year){
  /* Era names: CAS arrived with Tier 4 in 2009, the Australian CoE
     with the ESOS Act in 2001, and Canadian GIC proof in the 2010s.
     Before those dates the university's acceptance letter and proof
     of funds were the papers, and the journal says so. */
  if (destCountry === 'gbr') return year >= 2009 ? 'CAS (Confirmation of Acceptance for Studies)' : 'university acceptance letter';
  if (destCountry === 'aus') return year >= 2001 ? 'Confirmation of Enrolment (CoE)' : 'university acceptance letter';
  if (destCountry === 'can') return year >= 2010 ? 'letter of acceptance and GIC proof' : 'letter of acceptance and proof of funds';
  return {deu:'admission letter and Sperrkonto proof',usa:'I-20'}[destCountry]||'university confirmation of acceptance';
}
export function applyStudyAbroad(S,destCountry,majorId='cs',opts={}){
  const q=studyAbroadQuote(S,destCountry,{...opts,majorId});
  if(!q.ok)return {ok:false,msg:q.reason};
  const border=checkCanCrossBorder(S);if(!border.ok)return {ok:false,msg:border.reason};
  const block=visaApplicationBlock(S,'study_abroad','study abroad');
  if(block)return {ok:false,msg:block};
  if(q.funding==='parents'){
    if(!chargeFamilyEducation(S,q.totalPlayer))return {ok:false,msg:'Parent savings changed.'};
  }else if(q.funding==='loan'){
    const lq=narrativeLoanQuote(S,'student',q.loanPrincipalPlayer);if(!lq)return {ok:false,msg:'The estimated student loan could not be quoted.'};
    S.money.loans.push({...lq,id:nextId(S,'narrloan'),label:lq.label,country:S.country,narrativeKind:'student',missedMonths:0,deferredPendingStudy:true});
    walletMove(S,q.loanPrincipalPlayer,'Estimated student loan disbursement for study abroad','bank');
    walletMove(S,-q.totalPlayer,'International university fees, living-cost money held aside and estimated relocation budget (reserved while the student visa is decided)','education');
  }else{
    const pull=Math.max(0,q.totalPlayer-S.money.cash);
    if(pull){moveBalance(S,'savings',-pull,'Study abroad savings withdrawal','bank');walletMove(S,pull,'Study abroad savings withdrawal','bank');}
    walletMove(S,-q.totalPlayer,'International university fees, living-cost money held aside and estimated relocation budget (reserved while the student visa is decided)','education');
  }
  const after={kind:'study',...q,uniId:q.uni.id,uniName:q.uni.name};delete after.uni;
  if(q.citizen){
    const months=q.years*12+3,expiry=S.year*12+S.month-1+months;
    const moved=executeCountryRelocation(S,destCountry,{kind:'citizen',permitName:'Citizenship · no student visa',sponsorName:q.uni.name,expiresYear:Math.floor(expiry/12),expiresMonth:expiry%12+1,familySponsored:false},householdMovePolicy('study'),{after});
    if(moved?.deferred)return {ok:true,deferred:true,msg:'Student route accepted. Resolve your business move before departure; university fees and relocation funds are reserved.'};
    finishStudyAbroad(S,after);
    return {ok:true,msg:`Moved to ${countryNameInSentence(destCountry)} for ${q.level} study. University fees paid ${q.level==='bachelor'?'for 12 months':'for the full course'}; living costs continue monthly.`};
  }
  const app=lodgeVisaApplication(S,{key:'study_abroad',kind:'study',label:`Study abroad: ${q.uni.name}`,destCountry,study:after,reservedPlayer:q.totalPlayer,reservedCountry:S.country,funding:q.funding,interviewChance:destCountry==='usa'?0.6:0.2});
  recordJournal(S,`Applied to study ${q.majorLabel} at ${q.uni.name}${q.city?` in ${q.city}`:''}. The university issues its ${studyConfirmationName(destCountry,S.year)} first, then the ${q.visaName} is decided. A decision is due in ${decisionDateWords(app.readyMonth)} (about ${app.weeks} weeks). ${formatMoney(q.totalPlayer,S.country)} is reserved, not spent, until then; it is refunded if the move does not go ahead.`,'education');
  return {ok:true,pending:true,reservedPlayer:q.totalPlayer,msg:`Application sent to ${q.uni.name} for ${q.majorLabel}. ${formatMoney(q.totalPlayer,S.country)} reserved. ${studyConfirmationName(destCountry,S.year)} first, then the student visa decision in ${decisionDateWords(app.readyMonth)} (about ${app.weeks} weeks). You stay here until it lands.`};
}
function decideStudyAbroad(S,app){
  const q=app.study;
  const border=checkCanCrossBorder(S);
  const banWords=entryBanWords(S,q.dest);
  if(banWords){
    refundReservedStudyMoney(S,app,'entry ban');
    recordVisaDecision(S, app, 'refused', banWords); recordJournal(S,`Your study move to ${q.uniName} could not go ahead. ${banWords} The reserved money is refunded.`,'education');
    return;
  }
  if(!border.ok||S.country===q.dest){
    refundReservedStudyMoney(S,app,'the move could not go ahead');
    recordVisaDecision(S, app, 'refused', border.ok ? 'you already live there' : border.reason); recordJournal(S,`Your study move to ${q.uniName} could not go ahead (${border.ok?'you already live there':border.reason}). The reserved money is refunded.`,'education');
    return;
  }
  recordVisaDecision(S, app, 'granted', 'student visa approved'); recordJournal(S,`Your ${q.visaName} was approved. The ${studyConfirmationName(q.dest,S.year)} is on record; you travel this month.`,'visa');
  const months=q.years*12+3,expiry=S.year*12+S.month-1+months;
  const moved=executeCountryRelocation(S,q.dest,{kind:'student_visa',permitName:q.visaName,sponsorName:q.uniName,expiresYear:Math.floor(expiry/12),expiresMonth:expiry%12+1,familySponsored:false},householdMovePolicy('study'),{after:q});
  if(moved?.deferred){recordJournal(S,'Student visa approved. Resolve your business move before departure; university fees and relocation funds stay reserved.','education');return;}
  finishStudyAbroad(S,q);
}

/* ============================================================================
   2. GULF KAFALA / SPONSORSHIP WORK MIGRATION (SAUDI & UAE)
   ========================================================================== */
/* The wasta channel is a person, not a button: a friend or relative who
   already lives in the destination and can put your name in. The data
   always said reqExpatContact; nothing checked it, so the best channel
   (no fee, highest success) was open to a player who knew nobody there. */
export function gulfWastaContact(S, destCountry) {
  const ids = [...(S.relations?.friendIds || []), ...(S.relations?.extendedKinIds || []),
    ...(S.relations?.siblingIds || []), ...(S.relations?.spouseIds || [])];
  return ids.map(id => S.people?.[id]).find(p => p && p.alive && p.residenceCountry === destCountry) || null;
}
export function gulfChannelLock(S, destCountry, channelId) {
  if (!['sau', 'uae'].includes(destCountry)) return 'Gulf work in this game is Saudi Arabia and the UAE only. Qatar and Kuwait are not in the game.';
  if ((S.legal.citizenships || []).includes(destCountry))
    return `You are a citizen of ${getCountry(destCountry).name}. You need no kafala sponsor to work there.`;
  if (destCountry === S.country) return 'You already live here. Pick the other Gulf country above.';
  const banWords = entryBanWords(S, destCountry);
  if (banWords) return banWords;
  const border = borderLock(S);
  if (border) return border;
  const pendingGulf = visaApps(S).find(a => a.kind === 'gulf');
  /* Weak11-C: an old waiting record may name no destination or date;
     the lock says what is on the record instead of crashing the page. */
  if (pendingGulf) {
    const destName = ['sau', 'uae'].includes(pendingGulf.destCountry) ? getCountry(pendingGulf.destCountry).name : null;
    const due = decisionDateWords(pendingGulf.readyMonth);
    return `Your ${destName ? `${destName} ` : 'Gulf work visa '}application is already being processed.${due ? ` A decision is due in ${due}` : ' No decision date is on the record, so it is decided when time next moves'}${destName && pendingGulf.destCountry !== destCountry ? '; wait for it before applying to the other Gulf country' : ''}.`;
  }
  if (S.legal.gulfOffer) return 'You already hold a Gulf contract offer. Accept or refuse it first.';
  const gulfBlock = visaApplicationBlock(S, `gulf_${destCountry}`, getCountry(destCountry).name);
  if (gulfBlock) return gulfBlock;
  const ch = GULF_ENTRY_CHANNELS.find(c => c.id === channelId);
  if (!ch) return 'Channel not found.';
  if (ch.reqDegree && S.education.degrees.length === 0) {
    return `${gulfChannelLabel(ch, S.year)} requires a university degree. You have none yet. A degree is earned on the Education tab; the direct and agency channels below do not ask for one.`;
  }
  if (ch.reqExpatContact && !gulfWastaContact(S, destCountry)) {
    return `${gulfChannelLabel(ch, S.year)} needs a friend or relative already living in ${getCountry(destCountry).name} who can put your name in. You know nobody there yet.`;
  }
  if (ch.reqEmployed && !S.career.employed) {
    return `${gulfChannelLabel(ch, S.year)} requires active employment. You have no job right now. Take a job on the Career tab first, or use a channel that does not transfer you from an employer.`;
  }
  if ((S.career.yearsExperience || 0) < (ch.minExpYears || 0)) {
    return `Requires at least ${ch.minExpYears} year${ch.minExpYears === 1 ? '' : 's'} of work experience. You have ${(S.career.yearsExperience || 0) ? `${S.career.yearsExperience} year${S.career.yearsExperience === 1 ? '' : 's'}` : 'none yet'}. Years in a job on the Career tab build it; channels asking for fewer years are on this page.`;
  }
  /* A doctor needs the destination licence before any fee is taken,
     named as it was called in this year. The UAE accepts a UK or US
     licence instead only from 2014. */
  if (S.education.degrees[0] === 'medicine') {
    const id = destCountry === 'sau' ? 'lic_sau_scfhs' : 'lic_uae_dha';
    const held = (S.credentials?.licenses || []).includes(id)
      || (id === 'lic_uae_dha' && uaeTier1Exempt(S));
    if (!held) {
      const lic = licenceById(id);
      const lock = licenceLock(S, lic);
      return `Hospitals there need ${licenceLabel(lic, S)} first. ${lock || 'Sit it on the Education tab under Languages & professional licences.'}`;
    }
  }
  const feeLocal = Math.round(convertCurrency(ch.upfrontFeeUsd2026, 'usa', S.country, S.year));
  const flightLocal = Math.round(convertCurrency(480, 'usa', S.country, S.year));
  if (S.money.cash < feeLocal + flightLocal) {
    return `Need ${formatMoney(feeLocal + flightLocal, S.country)} for ${feeLocal > 0 ? 'commission + ' : ''}travel, ${formatMoney(Math.round(feeLocal + flightLocal - S.money.cash), S.country)} more than your cash. ${MODELLED_MARK}`;
  }
  return '';
}


function grantSkilledVisa(S, app) {
  const rules = SKILLED_MIGRATION_RULES[app.destCountry];
  const moved = executeCountryRelocation(S, app.destCountry, {
    kind: 'work_visa', permitName: rules.workVisaName, sponsorName: app.sponsorEmployer,
    sponsorArchetype: null, expiresYear: S.year + 3, expiresMonth: S.month, familySponsored: true
  }, householdMovePolicy('skilled'), { after: { kind: 'skilled', destCountry: app.destCountry, sponsorEmployer: app.sponsorEmployer, trackId: app.trackId, monthlyGross: app.monthlyGross, workVisaName: rules.workVisaName } });
  if (moved && moved.deferred) return;
  runRelocationContinuation(S, { kind: 'skilled', destCountry: app.destCountry, sponsorEmployer: app.sponsorEmployer, trackId: app.trackId, monthlyGross: app.monthlyGross, workVisaName: rules.workVisaName });
}
function grantGulfVisa(S, app) {
  /* Old pending applications carry no offer bundle. Build the one offer
     they were promised, at the pay they were promised, so arrival still
     sets up the job. New applications go through the offer scene. */
  if (app.flightLocal > 0) walletMove(S, -app.flightLocal, `One-way flight & medical attestation to ${countryNameInSentence(app.destCountry)}`, 'visa');
  const moveFamilyNow = S.relations.spouseIds.length > 0 && householdMovePolicy('gulf', app.sponsorArchId);
  const offer = {
    destCountry: app.destCountry, channelId: app.channelId, sponsorArchId: app.sponsorArchId,
    sponsorEmployer: app.sponsorEmployer, trackId: app.trackId,
    rungIndex: Math.min(3, Math.floor((S.career.yearsExperience || 0) / 3)),
    baseGross: app.monthlyGross, nationalityFactor: 1, monthlyGross: app.monthlyGross,
    contract: gulfContractFor(app.sponsorArchId, app.monthlyGross),
    moveFamilyNow, familyStayedReason: null, year: S.year, month: S.month
  };
  const moved = executeCountryRelocation(S, app.destCountry, {
    kind: 'gulf_iqama', permitName: app.destCountry === 'sau' ? 'Saudi Work Iqama' : 'UAE Employment Residence Visa',
    sponsorName: app.sponsorEmployer, sponsorArchetype: app.sponsorArchId,
    expiresYear: S.year + 2, expiresMonth: S.month, familySponsored: moveFamilyNow
  }, moveFamilyNow, { after: { kind: 'gulf', offer } });
  if (moved && moved.deferred) return;
  runRelocationContinuation(S, { kind: 'gulf', offer });
}
/* gaps3-b: a Chancenkarte or golden/premium residency is decided weeks
   after the papers go in, like every other route. The fee was taken when
   the papers were lodged; if the move cannot happen at decision time
   (already there, border closed), the fee comes back and the journal
   says why. Old saves with the status already granted are untouched. */
function refundWaitingFee(S, app, why) {
  if (app.chargeLocal > 0) {
    const back = app.fromCountry && app.fromCountry !== S.country
      ? Math.round(convertCurrency(app.chargeLocal, app.fromCountry, S.country, S.year)) : app.chargeLocal;
    walletMove(S, back, 'Residency application fee refunded', 'visa');
  }
  recordJournal(S, why, 'visa');
}
function grantChancenkarte(S, app) {
  if (S.country === 'deu') { refundWaitingFee(S, app, 'Your Chancenkarte was approved, but you already live in Germany, so the blocked-account money and flight cost came back.'); return; }
  const border = checkCanCrossBorder(S);
  if (!border.ok) { refundWaitingFee(S, app, `Your Chancenkarte was approved, but you could not leave: ${border.reason} The blocked-account money and flight cost came back.`); return; }
  const moved = executeCountryRelocation(S, 'deu', {
    kind: 'post_study_work',
    permitName: `German Chancenkarte (${app.pts} pts · 12-Month Job Search)`,
    sponsorName: null, expiresYear: S.year + 1, expiresMonth: S.month, familySponsored: false
  }, false, { after: { kind: 'chancenkarte', blockedEur: app.blockedEur, pts: app.pts } });
  if (moved && moved.deferred) {
    recordJournal(S, 'Chancenkarte approved. Decide what happens to your business before you move to Germany.', 'visa');
    return;
  }
  runRelocationContinuation(S, { kind: 'chancenkarte', blockedEur: app.blockedEur, pts: app.pts });
}
function grantGoldenResidency(S, app) {
  const dest = app.destCountry, tier = app.tier || 'permanent';
  const permitLabel = app.permitLabel;
  if (S.legal.citizenships.includes(dest) || (S.country === dest && S.legal.residency.kind === 'golden_visa')) {
    refundWaitingFee(S, app, `Your ${permitLabel} papers were approved, but you already hold that status, so the fee came back.`); return;
  }
  const expiresYear = dest === 'uae' ? S.year + 10 : tier === 'annual' ? S.year + 1 : null;
  if (S.country !== dest) {
    const banWords = entryBanWords(S, dest);
    if (banWords) { refundWaitingFee(S, app, `Your ${permitLabel} was approved, but ${banWords} The fee came back.`); return; }
    const border = checkCanCrossBorder(S);
    if (!border.ok) { refundWaitingFee(S, app, `Your ${permitLabel} was approved, but you could not leave: ${border.reason} The fee came back.`); return; }
    const journalText = dest === 'sau'
      ? `Granted ${permitLabel}, full freedom to live, own property, run businesses, and sponsor family in Saudi Arabia without a kafeel!`
      : 'Issued the 10-Year UAE Investor Golden Visa. Self-sponsored residency in Dubai & Abu Dhabi!';
    const moved = executeCountryRelocation(S, dest, {
      kind: 'golden_visa', permitName: permitLabel, sponsorName: null,
      expiresYear, familySponsored: true
    }, householdMovePolicy('golden'), { after: { kind: 'golden', journalText } });
    if (moved && moved.deferred) {
      recordJournal(S, `Your ${permitLabel} is approved. Decide what happens to your business before you move.`, 'visa');
      return;
    }
    recordJournal(S, journalText, 'milestone');
  } else {
    transitionResidency(S, 'golden_visa', { permitName: permitLabel, sponsorName: null, sponsorArchetype: null, expiresYear, familySponsored: true, force: true });
    recordJournal(S, dest === 'sau'
      ? `Granted ${permitLabel}, full freedom to live, own property, run businesses, and sponsor family in Saudi Arabia without a kafeel!`
      : 'Issued the 10-Year UAE Investor Golden Visa. Self-sponsored residency in Dubai & Abu Dhabi!', 'milestone');
  }
}

/* Decisions land here, in the monthly tick, weeks after the application. */
export function processPendingVisaApplications(S) {
  const apps = visaApps(S);
  /* An old or hand-built record with no decision date is decided now,
     not left OPEN for ever. */
  for (const a of apps) if (!Number.isFinite(a.readyMonth)) a.readyMonth = visaMonthIndex(S);
  const due = apps.filter(a => a.readyMonth <= visaMonthIndex(S));
  for (const app of due) {
    S.legal.pendingVisaApplications = S.legal.pendingVisaApplications.filter(a => a !== app);
    /* Weak11-C: a route that moves the player but names no destination
       on the record refuses on the record; it must not crash the tick
       and leave the outcome unknown for ever. */
    const destNeeded = ['skilled', 'gulf', 'golden', 'study'].includes(app.kind);
    const dest = app.destCountry || app.study?.dest;
    if (destNeeded && !COUNTRY_IDS.includes(dest)) {
      recordVisaDecision(S, app, 'refused', 'no destination country was on the application record');
      recordJournal(S, `Your ${app.label || 'visa'} application was refused: no destination country was on the application record. Apply again on a current route.`, 'visa');
      if (app.key) visaCooldown(S, app.key, 1);
      continue;
    }
    if (app.kind === 'tourist') {
      const spec = CONSULAR_TOURIST_VISAS.find(v => v.id === app.visaId)
        || (String(app.visaId || '').startsWith('visit_') ? visitVisaSpecFor(String(app.visaId).slice(6), S.year) : null);
      if (!spec) {
        recordVisaDecision(S, app, 'refused', 'that visa category is no longer on the desk');
        recordJournal(S, `Your ${app.label || 'tourist visa'} application was refused: that visa category is no longer on the desk. Apply again for a current category.`, 'visa');
        visaCooldown(S, app.key, 1);
        continue;
      }
      if ((spec.covers || []).some(c => (S.legal.citizenships || []).includes(c))) {
        recordVisaDecision(S, app, 'granted', 'you are a citizen there and need no visitor visa');
        recordJournal(S, `Your ${consularVisaFor(spec, S.year).label} application closed: you are a citizen there and need no visitor visa.`, 'visa');
        continue;
      }
      const era = consularVisaFor(spec, S.year);
      if (!hasValidPassport(S)) {
        /* Weak13-D: a foil is not stamped into an expired booklet. */
        S.player.vitals.stress = clamp(S.player.vitals.stress + 4);
        recordJournal(S, `Embassy refusal for ${era.label}: your passport had expired by the decision date, so no visa could be stamped in it. Renew the passport and apply again. The fee is forfeited.`, 'visa');
        visaCooldown(S, app.key, 1); recordVisaDecision(S, app, 'refused', 'your passport had expired by the decision date');
      } else if (app.refusal) {
        S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
        recordJournal(S, `Embassy refusal for ${era.label} under ${era.ruleCode} (${app.refusal}; ${formatMoney(app.feeLocal, S.country)} fee forfeited).`, 'visa');
        visaCooldown(S, app.key, 3); recordVisaDecision(S, app, 'refused', app.refusal);
      } else if (app.borderline && chance(S, 0.15)) {
        S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
        recordJournal(S, `Embassy refusal for ${era.label} under ${era.ruleCode}: the officer was not persuaded you would return. The fee is forfeited.`, 'visa');
        visaCooldown(S, app.key, 3); recordVisaDecision(S, app, 'refused', 'the officer was not persuaded you would return');
      } else {
        S.legal.touristVisas.push({ id: spec.id, regionLabel: era.label, issuedYear: S.year, expiresYear: S.year + era.validYears, sponsor: app.sponsorRecord || null });
        try { ensurePassportBeforeVisas(S); } catch (e) {}
        recordJournal(S, `Passport stamped! Granted ${era.validYears}-year ${era.label} visa${app.interview ? ' after your interview' : ''}.`, 'visa'); recordVisaDecision(S, app, 'granted', `${era.validYears}-year visa stamped`);
      }
    } else if (app.kind === 'skilled') {
      if (S.country === app.destCountry) {
        recordVisaDecision(S, app, 'granted', 'you already live there');
        recordJournal(S, `Your ${getCountry(app.destCountry).name} work visa application closed: you already live there, so no move was charged.`, 'visa');
        continue;
      }
      if (!hasValidPassport(S)) {
        recordVisaDecision(S, app, 'refused', 'your passport had expired by the decision date');
        recordJournal(S, `Your ${getCountry(app.destCountry).name} work visa was refused: your passport had expired by the decision date. Renew it and apply again.`, 'visa');
        visaCooldown(S, app.key, 1);
        continue;
      }
      /* Weak13-D decision truth: the charge is the money quoted, in the
         money it was quoted in, and it cannot overdraw a life that spent
         the reserve while waiting. A ban or a closed border at decision
         time refuses with no charge, like the study route refunds. */
      const chargeNow = app.fromCountry && app.fromCountry !== S.country
        ? Math.round(convertCurrency(app.chargeLocal, app.fromCountry, S.country, S.year)) : app.chargeLocal;
      const banWords = entryBanWords(S, app.destCountry);
      const borderNow = borderLock(S);
      if (banWords || borderNow || S.money.cash < chargeNow) {
        const why = banWords || borderNow || `the visa and relocation charge is ${formatMoney(chargeNow, S.country)} and your cash is ${formatMoney(Math.max(0, Math.round(S.money.cash)), S.country)}`;
        recordVisaDecision(S, app, 'refused', why);
        recordJournal(S, `Your ${getCountry(app.destCountry).name} work visa could not be taken up: ${why} Nothing was charged. Apply again when that is cleared.`, 'visa');
        visaCooldown(S, app.key, 1);
        continue;
      }
      walletMove(S, -chargeNow, `Visa & international relocation to ${countryNameInSentence(app.destCountry)}`, 'visa');
      recordJournal(S, `Your ${getCountry(app.destCountry).name} work visa was approved${app.interview ? ' after an interview' : ''}. You move this month.`, 'visa');
      recordVisaDecision(S, app, 'granted', 'work visa approved'); grantSkilledVisa(S, app);
    } else if (app.kind === 'gulf') {
      const banWords = entryBanWords(S, app.destCountry);
      if (banWords) {
        recordVisaDecision(S, app, 'refused', banWords);
        recordJournal(S, `Your ${getCountry(app.destCountry).name} application was refused: ${banWords}`, 'visa');
        visaCooldown(S, app.key, 3);
        continue;
      }
      const ch = GULF_ENTRY_CHANNELS.find(c => c.id === app.channelId);
      if (ch && ch.scamRisk > 0 && app.feeLocal > 0 && chance(S, ch.scamRisk)) { /* no fee paid, no commission to lose (phase1 guard, at phase2 decision time) */
        recordCivilLoss(S, 'broker_fraud', app.feeLocal, 'visa broker', { traceable: true, defendantName: gulfChannelLabel(ch, S.year) });
        S.player.vitals.stress = clamp(S.player.vitals.stress + 18);
        S.player.vitals.happiness = clamp(S.player.vitals.happiness - 14);
        recordJournal(S, `The ${gulfChannelLabel(ch, S.year).toLowerCase()} disappeared with your ${formatMoney(app.feeLocal, S.country)} commission. The promised visa number never existed${S.year >= 2000 ? ' in the ministry portal' : ' on the ministry books'}.`, 'visa');
        visaCooldown(S, app.key, 3); recordVisaDecision(S, app, 'refused', 'the broker disappeared with the commission');
      } else if (!chance(S, app.successProb)) {
        recordJournal(S, `Your ${getCountry(app.destCountry).name} application via ${app.channelLabel} didn’t result in a contract offer this round.`, 'career');
        visaCooldown(S, app.key, 3); recordVisaDecision(S, app, 'refused', 'no contract offer this round');
      } else if (app.bundle) {
        /* The offers came back. Accepting one is the player's choice;
           the flight is paid then, not now. */
        S.legal.gulfOffer = app.bundle;
        recordJournal(S, `${app.bundle.options.length} contract offer${app.bundle.options.length === 1 ? '' : 's'} came back from ${getCountry(app.destCountry).name}. Read them and accept one or refuse.`, 'visa');
        recordVisaDecision(S, app, 'granted', 'contract offers to accept or refuse'); const scene = buildGulfOfferScene(S, app.bundle);
        if (scene) { if (!S.activeScene) S.activeScene = scene; else queueScene(S, scene, true); }
      } else {
        recordJournal(S, `Your ${getCountry(app.destCountry).name} contract and visa came through. You travel this month.`, 'visa');
        recordVisaDecision(S, app, 'granted', 'contract and visa approved'); grantGulfVisa(S, app);
      }
    } else if (app.kind === 'sponsorship') {
      const kind = (S.country === 'sau' || S.country === 'uae') ? 'gulf_iqama' : 'work_visa';
      transitionResidency(S, kind, { permitName: `${getCountry(S.country).adjective} Sponsored Work Visa`, sponsorName: app.employer, expiresYear: S.year + 3, expiresMonth: S.month, graceMonthsLeft: 0, force: true });
      S.legal.blockedAccount = null;
      recordJournal(S, `${app.employer} sponsored you. Your work visa is approved for three years.`, 'visa'); recordVisaDecision(S, app, 'granted', 'sponsored work visa approved for three years');
    } else if (app.kind === 'chancenkarte') {
      recordVisaDecision(S, app, 'granted', 'Chancenkarte approved'); grantChancenkarte(S, app);
    } else if (app.kind === 'golden') {
      recordVisaDecision(S, app, 'granted', 'residency approved'); grantGoldenResidency(S, app);
    } else if (app.kind === 'citizenship') {
      decideCitizenshipApplication(S, app);
    } else if (app.kind === 'study') {
      decideStudyAbroad(S, app);
    } else if (app.kind === 'family') {
      decideFamilyRoute(S, app);
    } else if (app.kind === 'asylum') {
      decideAsylum(S, app);
    } else if (app.kind === 'reunification') {
      decideReunification(S, app);
    } else {
      recordVisaDecision(S, app, 'refused', 'the desk could not decide this application as lodged');
      recordJournal(S, `Your ${app.label || 'visa'} application was refused: the desk could not decide it as lodged. Apply again on a current route.`, 'visa');
      if (app.key) visaCooldown(S, app.key, 1);
    }
  }
  return due.length;
}


export function sponsorshipThreshold(S) {
  const job = S.career.job;
  if (S.country === 'gbr' && S.year >= 2024) {
    const discounted = S.player.age < 26 || ['medicine', 'nursing', 'teaching'].includes(job?.track);
    return { annual: eraSalary(discounted ? 30960 : (S.year >= 2025 ? 41700 : 38700), 'gbr', S.year), modelled: false };
  }
  return { annual: eraSalary(getCountry(S.country).annualSalaryTiers2026.mid, S.country, S.year), modelled: true };
}
export function askEmployerSponsorship(S) {
  if (!['post_study_work', 'grace_period'].includes(S.legal.residency.kind) || S.legal.citizenships.includes(S.country))
    return { ok: false, msg: 'Employer sponsorship is for post-study and grace-period permits.' };
  const job = S.career.job;
  if (!S.career.employed || !job) return { ok: false, msg: 'You need a job first. Ask that employer to sponsor you.' };
  const block = visaApplicationBlock(S, 'sponsorship', 'sponsorship');
  if (block) return { ok: false, msg: block };
  const { annual, modelled } = sponsorshipThreshold(S);
  const yours = (job.monthlyGross || 0) * 12;
  if (yours < annual)
    return { ok: false, msg: `${job.employer} cannot sponsor this post: it pays ${formatMoney(yours, S.country)} a year, below the ${formatMoney(annual, S.country)} sponsorship threshold${modelled ? ' (modelled)' : ''}. A better-paid post is needed.` };
  const familyPost = job.id === 'family_company_post';
  const refuseProb = familyPost ? 0.1 : clamp(0.55 - (job.performance || 60) / 200, 0.15, 0.5);
  if (chance(S, refuseProb)) {
    visaCooldown(S, 'sponsorship', 3);
    recordJournal(S, `You asked ${job.employer} to sponsor your work visa. They said no. You can ask again in three months.`, 'visa');
    return { ok: false, msg: `${job.employer} refused to sponsor you. Ask again in three months, or find another employer.` };
  }
  const app = lodgeVisaApplication(S, { key: 'sponsorship', kind: 'sponsorship', employer: job.employer, interviewChance: 0.2 });
  recordJournal(S, `${job.employer} agreed to sponsor you. The application is in; a decision takes about ${app.weeks} weeks.`, 'visa');
  return { ok: true, pending: true, msg: `Application sent. A decision is due in about ${app.weeks} weeks.` };
}

/* The passport is in the pay formula, with named numbers on the offer:
   the same job pays a national of the destination most, a Western
   passport next, and an Egyptian or South Asian passport less. These are
   modelled game figures, said plainly on the card, not a sourced table. */
export function gulfNationalityPayFactor(S, destCountry) {
  const held = S.legal?.citizenships || [S.homeCountry];
  if (held.includes(destCountry)) return 1.3;
  if (held.some(c => ['gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'ita', 'che', 'swe', 'jpn', 'sgp'].includes(c))) return 1.22;
  if (held.some(c => ['egy', 'tur', 'bra'].includes(c))) return 0.84;
  if (held.includes('ind')) return 0.74;
  return 0.9;
}

/* A degree names the track; without one, the career the player actually
   has names it. Fifteen years in a bank does not become trades work
   because there is no degree certificate. */
export function gulfTrackFor(S) {
  const deg = S.education.degrees[0];
  const byDegree = { medicine: 'medicine', engineering: 'engineering', cs: 'software', business: 'finance', pharmacy: 'pharma', law: 'law', education: 'teaching' };
  if (byDegree[deg]) return byDegree[deg];
  if (S.career.job?.track && CAREER_TRACKS[S.career.job.track]) return S.career.job.track;
  const experienced = Object.entries(S.career.trackExperience || {})
    .filter(([track, years]) => CAREER_TRACKS[track] && years >= 1)
    .sort((a, b) => b[1] - a[1])[0];
  if (experienced) return experienced[0];
  return 'trades';
}

/* The contract that comes with the sponsor kind: housing, flights,
   insurance, hours and leave, written down before the player accepts. */
export function gulfContractFor(archetypeId, monthlyGross) {
  const terms = {
    multinational: { housing: 'housing allowance', housingPct: 0.25, annualFlight: 'one flight home a year', insurance: 'medical insurance for you and your family', hoursPerWeek: 40, leaveDays: 30 },
    generous: { housing: 'housing allowance', housingPct: 0.2, annualFlight: 'one flight home a year', insurance: 'medical insurance for you and your family', hoursPerWeek: 42, leaveDays: 25 },
    fair: { housing: 'housing allowance', housingPct: 0.15, annualFlight: 'a flight home every second year', insurance: 'medical insurance for you only', hoursPerWeek: 45, leaveDays: 21 },
    strict: { housing: 'a shared room the company provides', housingPct: 0, annualFlight: 'no flight home', insurance: 'medical insurance for you only', hoursPerWeek: 48, leaveDays: 21 },
    exploitative: { housing: 'a bed in shared company housing', housingPct: 0, annualFlight: 'no flight home', insurance: 'no medical insurance', hoursPerWeek: 54, leaveDays: 15 },
    family_sponsor: { housing: 'a flat through the family', housingPct: 0, annualFlight: 'no flight home', insurance: 'medical insurance for you only', hoursPerWeek: 45, leaveDays: 21 },
    ghost: { housing: 'no housing', housingPct: 0, annualFlight: 'no flight home', insurance: 'no medical insurance', hoursPerWeek: 0, leaveDays: 0 }
  }[archetypeId] || {};
  return { ...terms, housingAllowance: terms.housingPct ? Math.round(monthlyGross * terms.housingPct) : 0 };
}

export function gulfFamilyThreshold(S, destCountry) {
  if (destCountry === 'sau') return eraSalary(6000, 'sau', S.year);
  if (destCountry === 'uae') return eraSalary(4000, 'uae', S.year);
  return 0;
}

function gulfEmployerFor(S, destCountry, trackId, track, archetypeId) {
  /* The sponsor is the employer, and the kind of sponsor matches the kind
     of firm: a big-name employer does not come with an exploitative
     paper sponsor rolled separately. */
  if (archetypeId === 'ghost') return 'Al-Noor Paper Trading Est.';
  if (archetypeId === 'exploitative') return pick(S, ['Al Safa Contracting Co.', 'Desert Gate Manpower', 'Falcon Labour Supply']);
  if (archetypeId === 'strict') return pick(S, ['Al Baraka Trading Est.', 'Noor Al Khaleej Contracting', 'Sahara General Trading']);
  if (archetypeId === 'family_sponsor') return pick(S, employerCandidates(destCountry, S.year, trackId, track.industry)) || 'A relative\u2019s establishment';
  return pick(S, employerCandidates(destCountry, S.year, trackId, track.industry)) || 'Local sponsor employer';
}

function finishGulfArrival(S, offer) {
  const destObj = getCountry(offer.destCountry);
  if (offer.sponsorArchId !== 'ghost') {
    const track = CAREER_TRACKS[offer.trackId];
    const rung = track.rungs[offer.rungIndex] || track.rungs[0];
    S.career.employed = true;
    S.career.job = {
      employer: offer.sponsorEmployer,
      title: rung.title,
      track: offer.trackId,
      level: rung.level,
      monthlyGross: offer.monthlyGross,
      weeklyHours: offer.contract.hoursPerWeek || 40,
      contract: offer.contract,
      nationalityPay: { factor: offer.nationalityFactor, baseGross: offer.baseGross, nationality: S.homeCountry },
      startYear: S.year,
      monthsInRole: 0,
      performance: 70,
      workMode: 'normal',
      bossId: null
    };
    recordJobStart(S, S.career.job);
    const { boss } = spawnWorkplaceCast(S, offer.sponsorEmployer, offer.trackId, offer.monthlyGross);
    S.career.job.bossId = boss.id;
    emitFact(S, 'INCOME_SURGE', { employer: offer.sponsorEmployer, monthlyGross: offer.monthlyGross });
    recordJournal(S, `Landed in ${S.city}, ${destObj.name}. Your sponsor and employer are the same firm: ${offer.sponsorEmployer} (${GULF_SPONSOR_ARCHETYPES[offer.sponsorArchId].label}). You start as ${rung.title} at ${formatMoney(offer.monthlyGross, offer.destCountry)}/mo tax-free, ${offer.contract.housing}${offer.contract.housingAllowance ? ' of ' + formatMoney(offer.contract.housingAllowance, offer.destCountry) + '/mo' : ''}, ${offer.contract.annualFlight}, ${offer.contract.insurance}, ${offer.contract.hoursPerWeek} hours a week, ${offer.contract.leaveDays} leave days a year.`, 'visa');
  } else {
    S.legal.ghostSponsor = { sponsorName: offer.sponsorEmployer, country: offer.destCountry, sinceYear: S.year, sinceMonth: S.month };
    recordJournal(S, `Arrived in ${S.city}, ${destObj.name} on a "free visa". Your permit sponsor is ${offer.sponsorEmployer}, a paper sponsor: it pays no wage and gives no housing or insurance. The trap is on your record where you can see it. Find a real employer and transfer the sponsor to them, or the wage stays at nothing.`, 'visa');
  }
  if (offer.familyStayedReason) recordJournal(S, offer.familyStayedReason, 'visa');
}

export function buildGulfOfferScene(S, bundle) {
  if (!bundle || S.legal.gulfOffer?.id !== bundle.id || !bundle.options?.length) return null;
  const destObj = getCountry(bundle.destCountry);
  const describe = (offer, i) => {
    const arch = GULF_SPONSOR_ARCHETYPES[offer.sponsorArchId];
    const track = CAREER_TRACKS[offer.trackId];
    const rung = track.rungs[offer.rungIndex] || track.rungs[0];
    if (offer.sponsorArchId === 'ghost') {
      return `Offer ${i + 1}: ${offer.sponsorEmployer}, a paper sponsor. There is no salary, no housing and no insurance. The permit is real, the job is not. You would look for freelance work yourself, under inspection risk, and no wage is paid until a real employer takes over the sponsor.`;
    }
    return `Offer ${i + 1}: ${offer.sponsorEmployer} (${arch.label}), work as ${rung.title}, ${formatMoney(offer.monthlyGross, offer.destCountry)}/mo tax-free. The same job at the full rate is ${formatMoney(offer.baseGross, offer.destCountry)}/mo; your passport brings it to ${Math.round(offer.nationalityFactor * 100)}% of that, and a ${destObj.adjective} national in the same seat would get about ${aboutMoney(Math.round(offer.baseGross * 1.3), offer.destCountry)}/mo. Contract: ${offer.contract.housing}${offer.contract.housingAllowance ? ' of ' + formatMoney(offer.contract.housingAllowance, offer.destCountry) + '/mo' : ''}, ${offer.contract.annualFlight}, ${offer.contract.insurance}, ${offer.contract.hoursPerWeek} hours a week, ${offer.contract.leaveDays} leave days a year.${offer.familyStayedReason ? ' ' + offer.familyStayedReason : ''}`;
  };
  const text = `Gulf work here is Saudi Arabia and the UAE only; Qatar and Kuwait are not in the game. ${bundle.options.length === 1 ? 'One offer' : bundle.options.length + ' offers'} came back from ${destObj.name}. In each, the firm is your employer and your sponsor at once. ${bundle.options.map(describe).join(' ')} The passport gap in the pay is modelled. Accepting one costs the flight, ${formatMoney(bundle.flightLocal, S.country)}. Refusing loses the fee already paid.`;
  const accept = offer => st => {
    if (st.legal.gulfOffer?.id !== bundle.id) return;
    if (st.money.cash < bundle.flightLocal) return;
    walletMove(st, -bundle.flightLocal, `One-way flight and medical attestation to ${countryNameInSentence(offer.destCountry)}`, 'visa');
    st.legal.gulfOffer = null;
    const moved = executeCountryRelocation(st, offer.destCountry, {
      kind: 'gulf_iqama',
      permitName: offer.destCountry === 'sau' ? 'Saudi Work Iqama' : 'UAE Employment Residence Visa',
      sponsorName: offer.sponsorEmployer,
      sponsorArchetype: offer.sponsorArchId,
      expiresYear: st.year + 2,
      expiresMonth: st.month,
      familySponsored: offer.moveFamilyNow
    }, offer.moveFamilyNow, { after: { kind: 'gulf', offer } });
    if (moved && moved.deferred) {
      recordJournal(st, `You accepted the ${destObj.name} contract with ${offer.sponsorEmployer}. First decide what happens to ${businessCountWord(st)} before you move.`, 'visa');
      return;
    }
    finishGulfArrival(st, offer);
  };
  const choices = bundle.options.map((offer, i) => ({
    label: offer.sponsorArchId === 'ghost'
      ? `Take the paper visa from ${offer.sponsorEmployer} and fly · ${formatMoney(bundle.flightLocal, S.country)}`
      : `Accept offer ${i + 1}: ${offer.sponsorEmployer}, ${formatMoney(offer.monthlyGross, offer.destCountry)}/mo`,
    available: () => S.money.cash >= bundle.flightLocal,
    lockReason: () => `The flight is ${formatMoney(bundle.flightLocal, S.country)} and you hold ${formatMoney(S.money.cash, S.country)} in cash.`,
    effect: accept(offer)
  }));
  choices.push({ label: 'Refuse every offer and stay', effect: st => {
    if (st.legal.gulfOffer?.id !== bundle.id) return;
    st.legal.gulfOffer = null;
    recordJournal(st, `You refused the ${destObj.name} contract offers and stayed where you are. The fee already paid is gone.`, 'visa');
  } });
  return { key: `gulf_offer_${bundle.id}`, baseId: 'gulf_offer', category: 'visa', maxPerLife: 99, recurring: true, gulfOfferSnapshot: bundle, title: `Contract offers from ${destObj.name}`, text, choices };
}
export function restoreGulfOfferScene(S, saved) {
  const offer = S.legal?.gulfOffer;
  if (!offer || saved?.gulfOfferSnapshot?.id !== offer.id) return null;
  return buildGulfOfferScene(S, offer);
}

/* Transfer the permit to a real employer, in plain sight. This is the way
   out of a paper sponsor, and the same letter a job change needs. */
export function requestSponsorTransfer(S, newEmployer) {
  const res = S.legal?.residency;
  if (!res || res.kind !== 'gulf_iqama') return { ok: false, msg: 'You hold no Gulf sponsor permit to transfer.' };
  if (!newEmployer || newEmployer === res.sponsorName) return { ok: false, msg: 'Name the new employer who will sponsor you.' };
  const arch = GULF_SPONSOR_ARCHETYPES[res.sponsorArchetype];
  const servedYear = (S.career.job?.monthsInRole || 0) >= 12 || !S.career.job;
  const freeToMove = servedYear || ['ghost', 'multinational', 'generous', 'family_sponsor'].includes(res.sponsorArchetype);
  if (!freeToMove && arch && !chance(S, arch.grantsTransferNocChance)) {
    recordJournal(S, `${res.sponsorName} refused the no-objection letter for a transfer to ${newEmployer}. Your sponsor is still ${res.sponsorName}.`, 'visa');
    return { ok: false, msg: `${res.sponsorName} refused the transfer letter.` };
  }
  const oldSponsor = res.sponsorName;
  transitionResidency(S, 'gulf_iqama', { permitName: res.permitName, sponsorName: newEmployer, sponsorArchetype: 'fair', expiresYear: S.year + 2, expiresMonth: S.month, familySponsored: res.familySponsored, force: true });
  if (S.legal.ghostSponsor) S.legal.ghostSponsor = null;
  recordJournal(S, `Sponsor transfer approved: your permit moved from ${oldSponsor} to ${newEmployer}. ${newEmployer} now sponsors you and pays your wage.`, 'visa');
  return { ok: true, msg: `Your sponsor is now ${newEmployer}.` };
}

export function applyGulfWorkChannel(S, destCountry, channelId) {
  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  const lock = gulfChannelLock(S, destCountry, channelId);
  if (lock) return { ok: false, msg: lock };
  const key = `gulf_${destCountry}`;
  const block = visaApplicationBlock(S, key, getCountry(destCountry).name);
  if (block) return { ok: false, msg: block };
  /* One Gulf route at a time: Saudi and UAE applications lodged together
     both came back, the second offer overwrote the first on the record,
     and the first contract card's buttons then did nothing at all. */
  const otherGulf = visaApps(S).find(a => a.kind === 'gulf');
  if (otherGulf) {
    const destName = ['sau', 'uae'].includes(otherGulf.destCountry) ? getCountry(otherGulf.destCountry).name : null;
    const due = decisionDateWords(otherGulf.readyMonth);
    return { ok: false, msg: `Your ${destName ? `${destName} ` : 'Gulf work visa '}application is already being processed.${due ? ` A decision is due in ${due};` : ' No decision date is on the record, so it is decided when time next moves;'} wait for it before applying to the other Gulf country.` };
  }
  if (S.legal.gulfOffer) return { ok: false, msg: 'You already hold a Gulf contract offer. Accept or refuse it first.' };
  const ch = GULF_ENTRY_CHANNELS.find(c => c.id === channelId);
  const feeLocal = Math.round(convertCurrency(ch.upfrontFeeUsd2026, 'usa', S.country, S.year));
  const flightLocal = Math.round(convertCurrency(480, 'usa', S.country, S.year));
  if (feeLocal > 0) walletMove(S, -feeLocal, `${gulfChannelLabel(ch, S.year)} fee (${getCountry(destCountry).name})`, 'visa');
  const skillBonus = (S.education.degrees.length ? 0.12 : 0) + Math.min(0.18, (S.career.yearsExperience || 0) * 0.03);
  /* Two or three offers at most, from the sponsor kinds this channel
     actually reaches. The nationality factor is applied once, here at
     the offer, and the figure on the card is the figure on the job. */
  const destObj = getCountry(destCountry);
  const trackId = gulfTrackFor(S);
  const track = CAREER_TRACKS[trackId];
  const rungIndex = Math.min(3, Math.floor((S.career.yearsExperience || 0) / 3));
  const rung = track.rungs[rungIndex] || track.rungs[0];
  const baseEntry = eraSalary(destObj.annualSalaryTiers2026.entry / 12, destCountry, S.year);
  const threshold = gulfFamilyThreshold(S, destCountry);
  const hasSpouse = S.relations.spouseIds.length > 0;
  const sponsorKinds = [...new Set(ch.sponsors)].slice(0, 3);
  const options = sponsorKinds.map((sponsorArchId, i) => {
    const sponsorEmployer = gulfEmployerFor(S, destCountry, trackId, track, sponsorArchId);
    const variation = [1, 0.95, 1.05][i] || 1;
    const baseGross = Math.round(baseEntry * payShape(destCountry, trackId, track.payMult, rung.mult) * ch.salaryMult * variation);
    const nationalityFactor = sponsorArchId === 'ghost' ? 0 : gulfNationalityPayFactor(S, destCountry);
    const monthlyGross = Math.round(baseGross * nationalityFactor);
    const contract = gulfContractFor(sponsorArchId, monthlyGross);
    let moveFamilyNow = hasSpouse && householdMovePolicy('gulf', sponsorArchId) && monthlyGross >= threshold;
    let familyStayedReason = null;
    /* The offer card must not promise a family move the family has not
       agreed to: a spouse who would not move is named here, before the
       contract is accepted, and the family stays on this contract. */
    const refusingSpouse = moveFamilyNow
      ? S.relations.spouseIds.map(id => S.people[id]).find(sp => sp && sp.alive && sp.residenceCountry === S.country && !spouseAgreesToMove(S, sp, destCountry))
      : null;
    if (refusingSpouse) {
      moveFamilyNow = false;
      familyStayedReason = `${refusingSpouse.firstName} does not want to move to ${destObj.name}. Taking this contract means going without ${refusingSpouse.firstName}; the family stays where it is.`;
    } else if (hasSpouse && !moveFamilyNow) {
      familyStayedReason = monthlyGross < threshold
        ? `Your family cannot come on this contract yet: bringing a family to ${destObj.name} needs pay of at least ${formatMoney(threshold, destCountry)}/mo, and it pays ${formatMoney(monthlyGross, destCountry)}/mo.`
        : `Your family does not move on this contract. They can join you later once the family visa is approved.`;
    }
    return {
      destCountry, channelId, sponsorArchId, sponsorEmployer, trackId, rungIndex,
      baseGross, nationalityFactor, monthlyGross, contract,
      moveFamilyNow, familyStayedReason, year: S.year, month: S.month
    };
  });
  const bundle = {
    id: `${destCountry}_${S.year}_${S.month}_${channelId}`,
    destCountry, channelId, flightLocal, options, year: S.year, month: S.month
  };
  /* Phase2 waiting, phase3 choice: the application is lodged and the
     offers are held on it. The decision (scam, refusal, or offers) lands
     weeks later in processPendingVisaApplications; nobody moves, and no
     offer is shown, before then. */
  const app = lodgeVisaApplication(S, { key, kind: 'gulf', destCountry, channelId, channelLabel: gulfChannelLabel(ch, S.year), feeLocal, flightLocal, bundle, successProb: Math.min(0.92, ch.baseSuccess + skillBonus), interviewChance: 0.3 });
  recordJournal(S, `Applied for work in ${destObj.name} through ${gulfChannelLabel(ch, S.year)}. Papers and medical checks take about ${app.weeks} weeks${app.interview ? ', and they want an interview' : ''}.`, 'visa');
  return { ok: true, pending: true, msg: `Application sent. A decision is due in about ${app.weeks} weeks.` };
}

/* =+
   3. DIRECT SKILLED WORK VISA TO WESTERN / GLOBAL HUBS & RETURN HOME
   ========================================================================== */
/* The sponsor track a degree leads to. A law degree leads to legal work
   and an education degree to teaching; neither is quietly sent to a
   pharmacy. A degree with no track here has no skilled sponsor route
   recorded, and the lock says that plainly. */
export const DEGREE_SPONSOR_TRACK = {
  medicine: 'medicine', engineering: 'engineering', architecture: 'engineering',
  cs: 'software', business: 'finance', pharmacy: 'pharma',
  law: 'law', education: 'teaching', vocational: 'trades'
};
export function sponsorTrackForDegree(deg) {
  return DEGREE_SPONSOR_TRACK[deg] || null;
}

export function skilledVisaLock(S, destCountry) {
  const border = borderLock(S);
  if (border) return border;
  const banWords = entryBanWords(S, destCountry);
  if (banWords) return banWords;
  const skilledBlock = visaApplicationBlock(S, `skilled_${destCountry}`, getCountry(destCountry).name);
  if (skilledBlock) return skilledBlock;
  if (destCountry === S.country) return 'Already residing here.';
  if (['sau', 'uae'].includes(destCountry)) return gulfChannelLock(S, destCountry, 'direct_portal');
  if (!SKILLED_MIGRATION_RULES[destCountry]) return 'No skilled route is recorded for that destination.';
  if (S.education.degrees.length === 0 || (S.career.yearsExperience || 0) < 2) {
    return `Work abroad with a job offer needs a university degree and at least 2 years of work. You have ${S.education.degrees.length ? 'a degree' : 'no degree'} and ${(S.career.yearsExperience || 0) ? `${S.career.yearsExperience} year${S.career.yearsExperience === 1 ? '' : 's'} of work` : 'no years of work yet'}.`;
  }
  const feePlayer = Math.round(convertCurrency(1400, 'usa', S.country, S.year));
  const relocationReserve = Math.round(convertCurrency(3500, 'usa', S.country, S.year));
  if (S.money.cash < feePlayer + relocationReserve) {
    return `Need ${formatMoney(feePlayer + relocationReserve, S.country)} for visa fees, flight & initial deposit, ${formatMoney(Math.round(feePlayer + relocationReserve - S.money.cash), S.country)} more than your cash. ${MODELLED_MARK}`;
  }
  const deg = S.education.degrees[0];
  const trackId = sponsorTrackForDegree(deg);
  if (!trackId) return 'No skilled sponsor route is recorded for a ' + deg + ' degree. A different degree, or study abroad, is the way in.';
  const track = CAREER_TRACKS[trackId];
  /* The desk does not say OPEN when nobody there hires in your field. */
  if (!employerCandidates(destCountry, S.year, trackId, track.industry).length) {
    return 'No sponsor in ' + countryNameInSentence(destCountry) + ' is hiring in your field in ' + S.year + '.';
  }
  if (trackId === 'medicine') {
    const lics = S.credentials?.licenses || [];
    const byCountry = { gbr: 'lic_uk_plab', usa: 'lic_us_usmle', deu: 'lic_deu_approbation' };
    const id = byCountry[destCountry];
    if (id && !lics.includes(id)) {
      const lic = licenceById(id);
      const lock = licenceLock(S, lic);
      return `Hospital sponsorship there needs ${licenceLabel(lic, S)} first. ${lock || 'Sit it on the Education tab under Languages & professional licences.'}`;
    }
  }
  /* UK April 2024 / July 2025 Skilled Worker salary threshold. */
  if (destCountry === 'gbr' && S.year >= 2024) {
    const destObjPre = getCountry(destCountry);
    const expLvlPre = Math.min(2, Math.floor((S.career.yearsExperience || 0) / 3));
    const rungPre = track.rungs[expLvlPre] || track.rungs[0];
    const estAnnualDest = eraSalary(destObjPre.annualSalaryTiers2026.entry, destCountry, S.year) * payShape(destCountry, trackId, track.payMult, rungPre.mult);
    const discounted = S.player.age < 26 || ['medicine', 'pharma'].includes(trackId);
    const minGbp = eraSalary(discounted ? 30960 : (S.year >= 2025 ? 41700 : 38700), 'gbr', S.year);
    if (estAnnualDest < minGbp) {
      return `UK Home Office Skilled Worker rule (${S.year}) requires >= ${formatMoney(minGbp, 'gbr')}/yr${discounted ? ' (New Entrant/NHS scale)' : ''}, build more seniority first!`;
    }
  }
  return '';
}

export function applyDirectSkilledVisa(S, destCountry) {
  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  if (['sau', 'uae'].includes(destCountry)) {
    return applyGulfWorkChannel(S, destCountry, 'direct_portal');
  }
  const lock = skilledVisaLock(S, destCountry);
  if (lock) return { ok: false, msg: lock };
  const feePlayer = Math.round(convertCurrency(1400, 'usa', S.country, S.year));
  const relocationReserve = Math.round(convertCurrency(3500, 'usa', S.country, S.year));
  const deg = S.education.degrees[0];
  const trackId = sponsorTrackForDegree(deg);
  const track = CAREER_TRACKS[trackId];

  const key = `skilled_${destCountry}`;
  const block = visaApplicationBlock(S, key, getCountry(destCountry).name);
  if (block) return { ok: false, msg: block };
  const successProb = Math.min(0.78, 0.18 + track.visaDemand * 0.35 + Math.min(0.2, S.career.yearsExperience * 0.03));
  if (!chance(S, successProb)) {
    visaCooldown(S, key, 3);
    recordJournal(S, `Applied to overseas sponsors in ${countryNameInSentence(destCountry)}, but employers favored local candidates this cycle.`, 'career');
    return { ok: false, msg: `No overseas visa sponsor matched this month. You can apply again in 3 months.` };
  }
  const destObj = getCountry(destCountry);
  const rules = SKILLED_MIGRATION_RULES[destCountry];
  const employers = employerCandidates(destCountry, S.year, trackId, track.industry);
  if (!employers.length) { visaCooldown(S, key, 3); return { ok: false, msg: `No sponsor in ${countryNameInSentence(destCountry)} is hiring in your field in ${S.year}.` }; }
  const sponsorEmployer = pick(S, employers);
  const skilledExpLvl = Math.min(2, Math.floor((S.career.yearsExperience || 0) / 3));
  const skilledRung = track.rungs[skilledExpLvl] || track.rungs[0];
  const skilledBaseEntry = eraSalary(destObj.annualSalaryTiers2026.entry / 12, destCountry, S.year);
  const skilledMonthlyGross = Math.round(skilledBaseEntry * payShape(destCountry, trackId, track.payMult, skilledRung.mult));
  const app = lodgeVisaApplication(S, { key, kind: 'skilled', destCountry, sponsorEmployer, trackId, monthlyGross: skilledMonthlyGross, chargeLocal: feePlayer + Math.round(relocationReserve * 0.45), fromCountry: S.country, interviewChance: 0.45 });
  recordJournal(S, `${sponsorEmployer} offered to sponsor you in ${destObj.name}. The visa application is in; a decision takes about ${app.weeks} weeks${app.interview ? ', with an interview first' : ''}.`, 'visa');
  return { ok: true, pending: true, msg: `Sponsor found. The visa decision is due in about ${app.weeks} weeks.` };
}

/* 4. DIRECT SAUDI IQAMA MUMAYAZA (800k / 100k SAR) & UAE 2M AED INVESTOR GOLDEN VISA */
export function premiumResidencyQuote(S,destCountry=S.country,tier='permanent'){
 if(S.year<2019||!['sau','uae'].includes(destCountry)||!['annual','permanent'].includes(tier))return{ok:false,msg:'This residency route is not open to you.'};
 if(S.legal.citizenships.includes(destCountry)||S.legal.residency.kind==='golden_visa'&&S.country===destCountry)return{ok:false,msg:'Already holds this status.'};
 if(!hasValidPassport(S))return{ok:false,msg:'Your passport is expired. Renew it on the Passport & World screen first.'};
 const banWords=entryBanWords(S,destCountry);if(banWords)return{ok:false,msg:banWords};
 const goldenBlock=visaApplicationBlock(S,`golden_${destCountry}`,destCountry==='sau'?'Saudi premium residency':'UAE golden visa');
 if(goldenBlock)return{ok:false,msg:goldenBlock};
 const fee=destCountry==='sau'?Math.round(convertCurrency(eraLocalCost(tier==='annual'?100000:800000,'sau',S.year),'sau',S.country,S.year)):Math.round(convertCurrency(1250,'usa',S.country,S.year));
 const capital=destCountry==='uae'?Math.round(convertCurrency(eraLocalCost(2000000,'uae',S.year),'uae',S.country,S.year)):0;
 return{ok:true,fee,capital,eligible:S.money.cash>=fee&&S.money.cash+S.money.savings-fee>=capital,destCountry,tier};
}
export function applyPremiumOrGoldenResidency(S, destCountry, tier = 'permanent') {
  const quote=premiumResidencyQuote(S,destCountry,tier);if(!quote.ok)return quote;if(!quote.eligible)return{ok:false,msg:'Not enough money left after the fees, under the rules used here.'};
  if (S.country !== destCountry) {
    const border = checkCanCrossBorder(S);
    if (!border.ok) return { ok: false, msg: border.reason };
  }
  const key = `golden_${destCountry}`;
  const block = visaApplicationBlock(S, key, destCountry === 'sau' ? 'Saudi premium residency' : 'UAE golden visa');
  if (block) return { ok: false, msg: block };
  const permitLabel = destCountry === 'sau'
    ? (tier === 'annual' ? 'Saudi Premium Residency (1-Year Iqama Mumayaza)' : 'Permanent Saudi Premium Residency (Iqama Mumayaza)')
    : '10-Year UAE Investor Golden Visa';
  /* gaps3-b: paying is step one, not the grant. The papers go in, the
     checks run, and the decision lands weeks later in the monthly tick
     (grantGoldenResidency). The fee is taken now and comes back if the
     move cannot happen when the decision lands. */
  walletMove(S, -quote.fee, destCountry === 'sau' ? `Saudi Premium Residency (${tier === 'annual' ? '1-Yr Renewable' : 'Permanent'}) application` : 'UAE 10-Year Golden Visa ICP application', 'visa');
  const app = lodgeVisaApplication(S, { key, kind: 'golden', destCountry, tier, permitLabel,
    label: permitLabel, chargeLocal: quote.fee, fromCountry: S.country, interviewChance: 0.2 });
  recordJournal(S, `Your ${permitLabel} papers are in. Next steps: the money and record checks${app.interview ? ', an interview,' : ''} then the decision, due in about ${app.weeks} weeks (${decisionDateWords(app.readyMonth)}). You do not hold the status until then.`, 'visa');
  return { ok: true, pending: true, msg: `Papers sent. The ${permitLabel} decision is due in about ${app.weeks} weeks (${decisionDateWords(app.readyMonth)}).` };
}

/* Six-lives Slice A: the family route recognises the spouse who is
   already here. A spouse record may carry residenceCountry, country or
   nationality; any of them naming this country, with the spouse alive
   and not separated, is a spouse here. */
export function spouseHereForFamilyRoute(S) {
  return (S.relations?.spouseIds || []).map(id => S.people?.[id])
    .find(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated'
      && [sp.residenceCountry, sp.country].includes(S.country)) || null;
}
export function familyRouteLock(S) {
  if ((S.legal.citizenships || []).includes(S.country)) return 'You are a citizen here; no family residence permit applies.';
  const sp = spouseHereForFamilyRoute(S);
  if (!sp) return 'No spouse lives here on your record, so no family route is open.';
  if (!hasValidPassport(S)) return 'Your passport is expired. Renew it on the Passport & World screen first.';
  const block = visaApplicationBlock(S, 'family_route', 'family / spouse residence');
  if (block) return block;
  if (S.legal.residency.kind === 'permanent_resident') return 'You already hold permanent residence here.';
  if (S.legal.residency.familySponsored && S.legal.residency.kind === 'work_visa') return 'You already hold family / spouse residence here.';
  return '';
}
export function applyFamilyRoute(S) {
  const lock = familyRouteLock(S);
  if (lock) return { ok: false, msg: lock };
  const sp = spouseHereForFamilyRoute(S);
  const fee = Math.round(convertCurrency(600, 'usa', S.country, S.year));
  if (S.money.cash < fee) return { ok: false, msg: `Need ${formatMoney(fee, S.country)} for the family residence application. ${MODELLED_MARK}` };
  walletMove(S, -fee, `Family / spouse residence application (${sp.firstName})`, 'visa');
  const app = lodgeVisaApplication(S, { key: 'family_route', kind: 'family', label: 'Family / spouse residence', destCountry: S.country, spouseId: sp.id, chargeLocal: fee, interviewChance: 0.25 });
  recordJournal(S, `Applied for family / spouse residence here through ${sp.fullName || sp.firstName}, who lives here. A decision is due in ${decisionDateWords(app.readyMonth)} (about ${app.weeks} weeks).`, 'visa');
  return { ok: true, pending: true, msg: `Application sent. The family residence decision is due in about ${app.weeks} weeks.` };
}
function decideFamilyRoute(S, app) {
  const sp = spouseHereForFamilyRoute(S);
  if (!sp || (S.legal.citizenships || []).includes(S.country)) {
    recordVisaDecision(S, app, 'refused', 'no spouse lives here on the record at the decision date');
    recordJournal(S, 'Your family / spouse residence application was refused: no spouse lives here on your record at the decision date.', 'visa');
    visaCooldown(S, app.key, 3);
    return;
  }
  /* Weak13-D: in the Gulf this is a dependent Iqama under the spouse,
     not a work visa that walks around kafala. Elsewhere it is family
     residence with the right to work, as the journal says. */
  const gulf = ['sau', 'uae'].includes(S.country);
  transitionResidency(S, gulf ? 'gulf_iqama' : 'work_visa', { permitName: gulf ? `${getCountry(S.country).adjective} Dependent Iqama (family)` : `${getCountry(S.country).adjective} Family / Spouse Residence`, sponsorName: sp.fullName || sp.firstName, sponsorArchetype: null, expiresYear: S.year + 3, expiresMonth: S.month, familySponsored: true, graceMonthsLeft: 0, force: true });
  recordVisaDecision(S, app, 'granted', 'family / spouse residence approved for three years');
  recordJournal(S, gulf ? `Dependent Iqama approved through ${sp.fullName || sp.firstName} for three years. It is residence under your spouse, not a work permit of your own, and the years do not convert to permanent residence here.` : `Family / spouse residence approved through ${sp.fullName || sp.firstName} for three years, with the right to work. The months count toward settlement.`, 'visa');
}

/* Weak21-A: citizenship depth. NATURALISATION_LAW (data) is the one
   table; citizenshipEligibility below is the one owner the button, the
   monthly offer and the application all read. Residence years alone
   used to grant a passport: no language, no income where the route
   asks for it, no good-character check, and dual nationality kept
   even where the law modelled here forbids it. */
export function naturalisationLawFor(country, year = 2026, month = 1) {
  const law = NATURALISATION_LAW[country] || { dual: 'no_route', language: { name: 'English', points: 35, word: 'A2' }, selfSupport: false, birth: 'descent', modelled: true };
  /* Germany: dual nationality for new citizens only from July 2024. */
  const dual = country === 'deu' && (year < 2024 || (year === 2024 && month < 7)) ? 'renounce' : law.dual;
  return { ...law, dual };
}
/* Weak24-A: derived from the one language map, so practice progress
   in Dutch, Turkish and the rest counts here — it used to be read
   only for English, German, French and Japanese. */
const LANGUAGE_CODE = Object.fromEntries(
  Object.entries(LANGUAGE_NAMES).map(([code, name]) => [name, code]));
/* What the record says about one language, 0-100: lessons, the school
   and certificate entries, and the language of a citizenship held. */
export function languagePointsFor(S, name) {
  let pts = 0;
  const code = LANGUAGE_CODE[name];
  const rec = code ? S?.languageLearning?.[code] : null;
  if (rec && Number.isFinite(Number(rec.points))) pts = Math.max(pts, Number(rec.points));
  const read = entry => {
    const s = String(entry || '');
    if (!new RegExp(`^${name}\\b`, 'i').test(s)) return;
    if (/native|fluent|c2/i.test(s)) pts = Math.max(pts, 100);
    else if (/c1/i.test(s)) pts = Math.max(pts, 90);
    else if (/b2|advanced|ielts\s*[7-9]/i.test(s)) pts = Math.max(pts, 75);
    else if (/b1|intermediate|ielts\s*5/i.test(s)) pts = Math.max(pts, 55);
    else if (/a2/i.test(s)) pts = Math.max(pts, 35);
    else if (/a1|basic|elementary/i.test(s)) pts = Math.max(pts, 15);
    else pts = Math.max(pts, 100); /* a bare name is the home language */
  };
  for (const e of (S?.education?.languages || [])) read(e);
  for (const c of (S?.credentials?.languageCerts || []))
    if (!c?.expiresYear || c.expiresYear > (S?.year || 0)) read(c?.lang);
  for (const c of (S?.legal?.citizenships || []))
    if (NATURALISATION_LAW[c]?.language?.name === name) pts = Math.max(pts, 100);
  return Math.min(100, pts);
}
function selfSupporting(S) {
  if ((S.player?.age ?? 0) >= 65) return true; /* a pension years life is not asked for wages (modelled) */
  if (S.career?.employed && (S.career.job?.monthlyGross || 0) > 0) return true;
  try { return getBusinesses(S).length > 0; } catch (e) { return false; }
}
/* Citizenship eligibility in one place: the monthly offer, the World
   tab button and the application all read it. Permanent residence is
   not a prerequisite where the citizenship threshold is reached first
   (Turkey) or in the same year as settlement (Netherlands, France). */
export function citizenshipEligibility(S) {
  const rules = SKILLED_MIGRATION_RULES[S.country];
  const law = naturalisationLawFor(S.country, S.year, S.month);
  const counted = legalMonthsCounted(S).counted;
  const years = rules?.citizenshipYears || 6;
  const havePoints = languagePointsFor(S, law.language.name);
  const mustRenounce = law.dual === 'renounce'
    ? (S.legal.citizenships || []).filter(c => c !== S.country) : [];
  const base = { countedMonths: counted, citizenshipYears: years,
    fee: Math.round(convertCurrency(1000, 'usa', S.country, S.year)),
    waitWeeks: 8, dual: law.dual, mustRenounce,
    language: { name: law.language.name, code: LANGUAGE_CODE[law.language.name] || null,
      word: law.language.word, needPoints: law.language.points, havePoints,
      short: havePoints < law.language.points },
    /* Weak24-A: the blocked screen names the way out, not only the
       block. Practice is a Life-tab habit (and a button on the
       Passport screen); the exam certifies it on the Education tab. */
    languageRoute: havePoints < law.language.points
      ? `Practise ${law.language.name} under Daily Routines & Habits on the Life tab, or with the button here: each month of practice moves your recorded ${law.language.name} toward ${law.language.word} (${law.language.points}/100) at a modelled price for this country and year, six months away lets it slip, and the ${law.language.name} exam on the Education tab certifies the level.`
      : '',
    selfSupport: law.selfSupport, modelled: true };
  if (!rules?.citizenshipNaturalization) return { ...base, ok: false, reason: `No citizenship-by-residence route is recorded here. Years living in ${countryNameInSentence(S.country)} do not become citizenship.` };
  if ((S.legal.citizenships || []).includes(S.country)) return { ...base, ok: false, reason: 'You are already a citizen here.' };
  if ((S.player?.age ?? 0) < 18) return { ...base, ok: false, reason: `Naturalisation here is for adults. You are ${S.player?.age ?? 0}, so a parent's citizenship is the route that covers a child.` };
  if (!['permanent_resident', 'work_visa', 'post_study_work', 'golden_visa', 'protection'].includes(S.legal.residency.kind))
    return { ...base, ok: false, reason: 'Citizenship needs a settled work, family, golden or permanent residence permit first.' };
  if (counted < years * 12) return { ...base, ok: false, reason: `Citizenship opens after ${years} counted years here; you have ${Math.floor(counted / 12)} counted year${Math.floor(counted / 12) === 1 ? '' : 's'} (${counted} counted months, student time counts half).` };
  if (S.legal.criminalRecord || (S.legal.jail?.monthsLeft || 0) > 0)
    return { ...base, ok: false, reason: `A criminal record bars naturalisation here on good-character grounds. The residence years still count, but no application is taken while the record stands.` };
  if (havePoints < law.language.points)
    return { ...base, ok: false, reason: `${getCountry(S.country).adjective} citizenship needs ${law.language.name} at ${law.language.word} level. Your recorded ${law.language.name} is ${havePoints}/100 and the route asks for ${law.language.points}/100, so learn the language first.` };
  if (law.selfSupport && !selfSupporting(S))
    return { ...base, ok: false, reason: `${getCountry(S.country).adjective} citizenship asks you to support yourself. You have no job or business income on the record, so the application waits until you do.` };
  if (!hasValidPassport(S)) return { ...base, ok: false, reason: 'Your passport is expired. Renew it on the Passport & World screen first.' };
  if (S.legal.citizenshipCeremony) return { ...base, ok: false, reason: 'Your citizenship ceremony is already booked.' };
  const block = visaApplicationBlock(S, 'citizenship', getCountry(S.country).name);
  if (block) return { ...base, ok: false, reason: block };
  return { ...base, ok: true, reason: '' };
}
export function applyCitizenship(S) {
  const e = citizenshipEligibility(S);
  if (!e.ok) return { ok: false, msg: e.reason };
  if (S.money.cash < e.fee) return { ok: false, msg: `Need ${formatMoney(e.fee, S.country)} for the naturalisation application. ${MODELLED_MARK}` };
  walletMove(S, -e.fee, `Naturalisation application (${getCountry(S.country).name})`, 'visa');
  const app = lodgeVisaApplication(S, { key: 'citizenship', kind: 'citizenship', label: `${getCountry(S.country).adjective} citizenship`, destCountry: S.country, weeks: e.waitWeeks, chargeLocal: e.fee, mustRenounce: e.mustRenounce });
  const dualNote = e.mustRenounce.length
    ? ` ${countryNameInSentence(S.country).replace(/^the /, 'The ')} does not allow dual nationality on this route (modelled): taking the oath means giving up ${e.mustRenounce.map(c => getCountry(c).adjective).join(', ')} citizenship.`
    : ' You keep your other citizenship where you hold one (modelled).';
  /* Weak24-A: what happens to the children is said before the oath,
     from the same preview the oath applies. */
  const kidsNote = ` ${naturalisationChildrenSentence(S, S.country)}`;
  recordJournal(S, `You applied for ${getCountry(S.country).adjective} citizenship and sat the test. The decision takes about two months.${dualNote}${kidsNote}`, 'visa');
  return { ok: true, pending: true, msg: `Application sent. The citizenship decision is due in ${decisionDateWords(app.readyMonth)}.${dualNote}${kidsNote}` };
}

/* Tax residence, modelled: living here most of the year makes you tax
   resident here; a US citizen is taxed by the USA wherever they live.
   Days are counted by months present on the record, about 30 a month. */
export function taxResidenceStatus(S) {
  const months = S.legal?.monthsPresentThisYear?.year === S.year
    ? (S.legal.monthsPresentThisYear.months || 0) : 0;
  const days = months * 30;
  const here = days >= 183 || (S.legal.citizenships || []).includes(S.country);
  const usa = (S.legal.citizenships || []).includes('usa') && S.country !== 'usa';
  const parts = [here
    ? `You are tax resident in ${countryNameInSentence(S.country)}: about ${days} days here this year on the record, and 183 days is the usual line.`
    : `You are not yet tax resident in ${countryNameInSentence(S.country)} this year: about ${days} days here on the record, and 183 days is the usual line.`];
  if (usa) parts.push('As a US citizen you also file US taxes on worldwide income wherever you live (modelled).');
  return { taxResidentHere: here, daysThisYear: days, usWorldwide: usa, modelled: true, text: parts.join(' ') };
}
/* One summary the Passport screen prints: every citizenship held, its
   passport, the dual rule, tax and the duties that come with it. */
export function citizenshipStatusSummary(S) {
  const held = S.legal?.citizenships || [];
  const lines = held.map(c => {
    const law = naturalisationLawFor(c, S.year, S.month);
    const book = (S.legal.passports || []).find(p => p.country === c);
    const cons = getCountry(c).conscription;
    const duty = cons?.enabled && cons.citizenOnly && (cons.gender === 'all' || cons.gender === S.player?.gender)
      && (S.player?.age ?? 0) <= (cons.maxAge || 99)
      ? ` Military duty can fall on citizens here.` : '';
    return `${getCountry(c).adjective} citizen. Passport ${book ? `valid to ${book.expiresYear}` : 'not issued'}. ${law.dual === 'renounce' ? 'Dual nationality is not allowed on the naturalisation route here.' : law.dual === 'allowed' ? 'Dual nationality is allowed here.' : 'No citizenship-by-residence route is recorded here.'}${duty}`;
  });
  lines.push(taxResidenceStatus(S).text);
  return lines;
}
/* Renouncing is a real act with a fee, and never into statelessness:
   the last citizenship cannot be given up. Quote is the charge. */
export function renounceCitizenshipQuote(S, country) {
  const held = S.legal?.citizenships || [];
  if (!held.includes(country)) return { ok: false, msg: `You are not a citizen of ${countryNameInSentence(country)}, so there is nothing to renounce.` };
  if (held.length < 2) return { ok: false, msg: `That is your only citizenship. Giving it up would leave you stateless, with no passport and no country that must take you in, so it is refused.` };
  /* The US charges the most for this in the real world; modelled here. */
  const fee = Math.round(convertCurrency(country === 'usa' ? 2350 : 250, 'usa', S.country, S.year));
  return { ok: true, fee, modelled: true };
}
export function renounceCitizenship(S, country) {
  const q = renounceCitizenshipQuote(S, country);
  if (!q.ok) return q;
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for the renunciation fee. ${MODELLED_MARK}` };
  walletMove(S, -q.fee, `Renounced ${getCountry(country).adjective} citizenship`, 'visa');
  S.legal.citizenships = S.legal.citizenships.filter(c => c !== country);
  S.legal.passports = (S.legal.passports || []).filter(p => p.country !== country);
  S.legal.renouncedCitizenships = [...(S.legal.renouncedCitizenships || []),
    { country, year: S.year, month: S.month, fee: q.fee }];
  let stayNote = '';
  if (S.country === country) {
    transitionResidency(S, 'permanent_resident', { permitName: `${getCountry(country).adjective} Permanent Residency`, expiresYear: null, force: true });
    stayNote = ` You now live in ${countryNameInSentence(country)} as a permanent resident, not a citizen: no vote here, and long absence can end that residence (modelled).`;
  }
  recordJournal(S, `You renounced ${getCountry(country).adjective} citizenship and handed back that passport. You paid the ${formatMoney(q.fee, S.country)} fee.${stayNote}`, 'visa');
  return { ok: true, msg: `You are no longer a ${getCountry(country).adjective} citizen.${stayNote}` };
}
/* Weak24-A: children at a parent's naturalisation, one owner for the
   offer card, the application message and the oath itself. A minor
   who lives in the country gains the new citizenship with the parent.
   Where dual nationality is not allowed on the route, the child also
   gives up the citizenship the parent gives up — before this, the
   parent renounced and the child silently kept both. A citizenship
   from the other parent is kept, the new one is gained first, so a
   child is never left stateless. Adult children are not covered. */
export function naturalisationChildrenPreview(S, country) {
  const law = naturalisationLawFor(country, S.year, S.month);
  const parentRenounces = law.dual === 'renounce'
    ? (S.legal?.citizenships || []).filter(c => c !== country) : [];
  const minors = [], adults = [];
  for (const cid of (S.relations?.childIds || [])) {
    const ch = S.people?.[cid];
    if (!ch || !ch.alive || ch.residenceCountry !== country) continue;
    const before = [...new Set((ch.citizenships || []).filter(Boolean))];
    if ((ch.age ?? 99) < 18) {
      const gained = !before.includes(country);
      const dropped = parentRenounces.filter(c => before.includes(c));
      const after = [...before.filter(c => !dropped.includes(c)),
        ...(gained ? [country] : [])];
      minors.push({ id: cid, name: ch.firstName || 'Your child', age: ch.age,
        before, after, gained, dropped,
        keeps: after.filter(c => c !== country) });
    } else if (!before.includes(country)) {
      adults.push({ id: cid, name: ch.firstName || 'Your child', age: ch.age, before });
    }
  }
  return { dual: law.dual, parentRenounces, minors, adults };
}
const adjList = list => list.map(c => getCountry(c).adjective).join(', ');
export function naturalisationChildrenSentence(S, country) {
  const p = naturalisationChildrenPreview(S, country);
  const adj = getCountry(country).adjective;
  const parts = [];
  const changing = p.minors.filter(m => m.gained || m.dropped.length);
  if (changing.length) {
    for (const m of changing) {
      if (m.dropped.length)
        parts.push(`${m.name} (${m.age}) would gain ${adj} citizenship with you and give up ${adjList(m.dropped)} citizenship, as dual nationality is not allowed on this route (modelled); a child is never left stateless.`);
      else if (m.keeps.length)
        parts.push(`${m.name} (${m.age}) would gain ${adj} citizenship with you and keep ${adjList(m.keeps)} citizenship (modelled).`);
      else
        parts.push(`${m.name} (${m.age}) would gain ${adj} citizenship with you (modelled).`);
    }
  } else if (!p.minors.length) {
    parts.push(p.dual === 'renounce'
      ? `Children under 18 who live with you would gain ${adj} citizenship with you and give up the citizenship you give up (modelled); a child is never left stateless.`
      : `Children under 18 who live with you would gain ${adj} citizenship with you and keep their other citizenship (modelled).`);
  }
  for (const a of p.adults)
    parts.push(`${a.name} (${a.age}) is an adult, so your citizenship does not cover them; they apply on their own record (modelled).`);
  return parts.join(' ');
}
/* Weak27-A: reunification is an application with a wait, not a same-click
   teleport. The fee, the Gulf thresholds and the no-status bar are the
   ones already on record; what is new is the decision date, the recheck
   of status and pay at that date, and half the fee back on a refusal
   (the flights half; the application half is kept, modelled). */
export function familyReunificationQuote(S) {
  const fee = Math.round(convertCurrency(950, 'usa', S.country, S.year));
  const waitMonths = ['sau', 'uae'].includes(S.country) ? 2 : S.legal.residency.kind === 'protection' ? 4 : 3;
  return { fee, waitMonths,
    line: `Bring your family to live in ${countryNameInSentence(S.country)}: ${formatMoney(fee, S.country)} for dependent visas and flights (modelled), a decision in about ${waitMonths} months (modelled). ${['sau', 'uae'].includes(S.country) ? 'Your status and pay against the family threshold are' : 'Your status is'} checked again at the decision; a refusal returns half the fee (modelled).` };
}
function reunificationBlock(S) {
  if (!hasValidPassport(S) && !hasValidTravelDocument(S)) return 'Your passport is expired. Renew it on the Passport & World screen first.';
  /* Weak13-D: a person with no status cannot sponsor anyone into the
     country. Undocumented and grace lives were reuniting the household
     instantly, for one fee, with no permit behind it. */
  if (!S.legal.citizenships.includes(S.country) && ['undocumented', 'grace_period'].includes(S.legal.residency.kind)) {
    return 'You have no legal status here to sponsor family from. Restore your status first, or move home to your family.';
  }
  const cObj = getCountry(S.country);
  const pay = S.career.job?.monthlyGross || 0;
  if (['sau', 'uae'].includes(S.country)) {
    const threshold = gulfFamilyThreshold(S, S.country);
    if (pay < threshold) {
      return `Bringing your family to ${cObj.name} needs pay of at least ${formatMoney(threshold, S.country)}/mo. Your pay is ${formatMoney(pay, S.country)}/mo, so the family visa is refused until the pay clears it.`;
    }
    if (S.country === 'sau') {
      const hasRegisteredHome = S.housing.mode === 'owned'
        || (S.housing.mode === 'rent' && (S.housing.monthlyRent || 0) > 0 && !/bedspace|shared/i.test(S.housing.currentHomeName || ''));
      if (!hasRegisteredHome) {
        return 'Saudi family sponsorship also needs a registered home lease (Ejar) in your name. A bedspace or shared room does not count. Rent a home of your own first.';
      }
    }
  }
  return '';
}
export function sponsorFamilyReunification(S) {
  const block = reunificationBlock(S);
  if (block) return { ok: false, msg: block };
  const pending = visaApplicationBlock(S, 'reunification', 'family reunification');
  if (pending) return { ok: false, msg: pending };
  const abroadSpouses = S.relations.spouseIds.map(id => S.people[id]).filter(sp => sp && sp.alive && sp.residenceCountry !== S.country);
  const abroadKids = S.relations.childIds.map(id => S.people[id]).filter(ch => ch && ch.alive && ch.age < 19 && ch.residenceCountry !== S.country);
  if (!abroadSpouses.length && !abroadKids.length) return { ok: false, msg: 'Your household already lives with you.' };
  const q = familyReunificationQuote(S);
  const couple = abroadSpouses.length ? getCoupleForSpouse(S, abroadSpouses[0].id) : null;
  const plan = couple
    ? (couple.geography.plan || (couple.geography.plan = { liveCountry: S.country, liveCity: S.city, whoMoves: 'spouse', when: 'now', status: 'planned', route: 'family_reunification', documents: [], visa: { kind: S.legal.residency.kind, feeCharged: false, granted: false }, feeCharged: false, feeAmount: 0, reason: '' }))
    : null;
  const alreadyPaid = plan ? plan.feeCharged : false;
  if (!alreadyPaid) {
    if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for dependent visas & flights. ${MODELLED_MARK}` };
    walletMove(S, -q.fee, 'Visas and flights to bring your family', 'visa');
  }
  if (plan) {
    plan.feeCharged = true;
    plan.feeAmount = alreadyPaid ? plan.feeAmount : q.fee;
    plan.visa = { kind: S.legal.residency.kind, feeCharged: true, granted: false };
    plan.status = 'applied';
    plan.liveCountry = S.country;
    plan.liveCity = S.city;
  }
  const app = lodgeVisaApplication(S, { key: 'reunification', kind: 'reunification', label: 'Family reunification', destCountry: S.country, waitMonths: q.waitMonths, chargeLocal: alreadyPaid ? 0 : q.fee, spouseIds: abroadSpouses.map(sp => sp.id), childIds: abroadKids.map(ch => ch.id) });
  recordJournal(S, `Applied to bring your family to ${countryNameInSentence(S.country)}. A decision is due in ${decisionDateWords(app.readyMonth)} (about ${q.waitMonths} months, modelled); nobody travels before it.`, 'visa');
  return { ok: true, pending: true, msg: `Family reunification applied for. A decision is due in about ${q.waitMonths} months (modelled).` };
}
function decideReunification(S, app) {
  const refundHalf = () => {
    const back = Math.round((app.chargeLocal || 0) / 2);
    if (back > 0) walletMove(S, back, 'Family reunification flights half refunded (modelled)', 'visa');
    return back;
  };
  const block = S.country !== app.destCountry ? 'you no longer live in the country the family was joining' : reunificationBlock(S);
  const spouses = (app.spouseIds || []).map(id => S.people[id]).filter(sp => sp && sp.alive && sp.residenceCountry !== S.country);
  const kids = (app.childIds || []).map(id => S.people[id]).filter(ch => ch && ch.alive && ch.age < 19 && ch.residenceCountry !== S.country);
  if (block || (!spouses.length && !kids.length)) {
    const back = refundHalf();
    const why = block || 'nobody abroad is left to join you on the record';
    recordVisaDecision(S, app, 'refused', why);
    recordJournal(S, `Family reunification refused: ${why}. ${back > 0 ? `${formatMoney(back, S.country)} of the fee came back (the flights half, modelled).` : 'No fee was held to return.'}`, 'visa');
    visaCooldown(S, 'reunification', 3);
    return;
  }
  const cObj = getCountry(S.country);
  const couple = spouses.length ? getCoupleForSpouse(S, spouses[0].id) : null;
  if (couple?.geography?.plan) {
    const plan = couple.geography.plan;
    plan.visa = { kind: S.legal.residency.kind, feeCharged: true, granted: true };
    plan.status = 'arrived';
    plan.arrivalYear = S.year;
    plan.arrivalMonth = S.month;
    plan.liveCountry = S.country;
    plan.liveCity = S.city;
  }
  for (const sp of spouses) {
    sp.residenceCountry = S.country;
    sp.city = S.city;
    if (sp.career.monthlyIncomeNative > 0 || sp.career.employed) findRealJobForPerson(S, sp, S.country);
    rememberDeed(S, sp, 'supported_crisis', `Reunited the household in ${cObj.name}.`, { affection: 14, trust: 12, resentment: -16 });
  }
  for (const ch of kids) {
    ch.residenceCountry = S.country;
    ch.city = S.city;
  }
  /* Family-sponsored marks a permit that renews on the marriage; a
     protection or settled permit does not become one by reuniting. */
  if (['work_visa', 'gulf_iqama'].includes(S.legal.residency.kind)) S.legal.residency.familySponsored = true;
  recordVisaDecision(S, app, 'granted', 'family reunification approved');
  recordJournal(S, `Your family landed at ${S.city} airport. Your household is finally under one roof again in ${cObj.name}!`, 'milestone');
}

/* Moving home is a decision, not a teleport. The preview names the car,
   the job, the end-of-service money and the permit being given up; each
   asset gets its own choice, like businesses already had; nothing is
   applied and no money moves until the final confirmation, and cancelling
   at any step leaves the life exactly as it was. Currency converts once,
   at confirmation, at the rate the preview showed. Loans keep the
   currency they were taken in unless converting them is chosen. */
/* A spouse's stance on moving home, read from the record: the bond,
   whether home is also their country, a job they would have to leave,
   and how independent they are. Consent is earned, not assumed. */
export function moveHomeSpouseStance(S, sp) {
  return spouseMoveStance(S, sp, S.homeCountry);
}

export function moveHomePreview(S) {
  const from = S.country;
  const home = S.homeCountry;
  const eos = computeEndOfService(S);
  const res = S.legal.residency || {};
  return {
    from, home,
    ticket: Math.round(convertCurrency(450, 'usa', from, S.year)),
    fxRate: convertCurrency(1, from, home, S.year),
    cash: Math.round(S.money.cash || 0),
    /* Review B: a car stored in a third country is not in the place
       being left; it was asked about again at its converted value. */
    cars: (S.cars || []).filter(car => (car.country || from) === from && car.moveDecision !== 'store').map(car => {
      /* Full review A: shipping a car home is shipping plus import duty
         plus registration in the home country, quoted together and
         charged together. Duty and registration are worked out on the
         car's value in home money, then converted back into the money
         the player still holds, so the quote is the charge. The duty
         rate is modelled and is named as modelled. */
      const value = carValueInPlayerMoney(S, car);
      const shipCost = Math.max(Math.round(convertCurrency(900, 'usa', from, S.year)), Math.round(value * 0.08));
      const valueHome = Math.round(convertCurrency(value, from, home, S.year));
      const duty = carImportDutyQuote(valueHome, home);
      const registrationHome = carRegistrationQuote(S, valueHome, home).feeLocal;
      const dutyCost = Math.round(convertCurrency(duty.feeNative, home, from, S.year));
      const registrationCost = Math.round(convertCurrency(registrationHome, home, from, S.year));
      return {
        id: car.id, name: car.name, value, shipCost, dutyCost, registrationCost,
        shipTotal: shipCost + dutyCost + registrationCost,
        dutyPct: duty.pct, dutyModelled: true,
        loan: Math.round((S.money.loans || []).filter(l => l.carId === car.id).reduce((n, l) => n + (Number(l.balance) || 0), 0))
      };
    }),
    /* Review B: the preview priced the home at its purchase-year
       nativeValue, so a flat bought in 2010 sold in 2026 at the 2010
       price while every other screen showed today's value. Today's
       value, in the home's own money, with the 2.5% sale fee and
       what is owed taken off the net the card names. */
    houses: (S.housing.properties || []).filter(p => p.country === from).map(p => {
      /* Weak11-D: a move-home sale is a real sale, priced by the one
         sale quote — condition and sitting-tenant discount in the
         gross, the modelled 2.5% fee, and the PRINCIPAL still owed
         (not every future instalment with unearned interest). The
         net is signed: negative equity is a shortfall the seller
         still owes, never floored to nothing while the debt
         vanishes with the deed. A staying tenant's deposit is
         handed to the new owner, and co-owners take their share;
         both come off what the player keeps. */
      const tenantNames = [p, ...(p.units || [])].filter(x => x.landlord?.tenant).map(x => x.landlord.tenant.name);
      const q = homeSaleQuote(S, p, { withTenant: !!p.landlord?.tenant && !p.units?.length });
      const toNative = n => Math.round(convertCurrency(n, S.country, from, S.year));
      const valueNative = toNative(q.grossSale);
      const feeNative = toNative(q.closingFee);
      const installmentNative = toNative(q.debtPayoff);
      const depositNative = toNative([p, ...(p.units || [])].reduce((n, x) => n + (x.landlord?.deposit?.held ? Math.max(0, Number(x.landlord.deposit.amountLocal) || 0) : 0), 0));
      const netNative = valueNative - feeNative - installmentNative - depositNative;
      const split = coOwnerSaleSplit(p, netNative);
      return {
        id: p.id, name: p.name, valueNative, installmentNative, feeNative, feeModelled: true,
        depositNative, netNative, playerNetNative: split.playerNet,
        coOwners: split.others, shortfallNative: Math.max(0, -split.playerNet),
        rentedOut: !!p.rentedOut, tenant: tenantNames[0] || null, tenants: tenantNames
      };
    }),
    loans: (S.money.loans || []).filter(l => !l.carId).map(l => ({
      id: l.id, label: l.label, balance: Math.round(l.balance || 0), country: l.country || from
    })),
    job: S.career.employed && S.career.job ? {
      employer: S.career.job.employer, title: S.career.job.title,
      monthlyGross: S.career.job.monthlyGross, monthsInRole: S.career.job.monthsInRole || 0
    } : null,
    gratuity: eos.eligible ? eos.amount : 0,
    gratuityYears: eos.eligible ? eos.yrsServed : 0,
    arrears: Math.round(S.career.wageArrears?.amount || 0),
    permit: {
      kind: res.kind || 'unknown', permitName: res.permitName || 'not recorded',
      sponsorName: res.sponsorName || null,
      expiresYear: res.expiresYear ?? null,
      yearsInCountryLegally: res.yearsInCountryLegally ?? null
    },
    spouses: S.relations.spouseIds.map(id => S.people[id]).filter(p => p && p.alive).map(p => ({ id: p.id, name: p.firstName, stance: moveHomeSpouseStance(S, p), employed: !!(p.career?.employed || p.career?.monthlyIncomeNative > 0) })),
    friends: (S.relations.friendIds || []).map(id => S.people[id]).filter(p => p && p.alive && p.residenceCountry === from).map(p => ({ id: p.id, name: p.firstName })),
    kids: S.relations.childIds.map(id => S.people[id]).filter(p => p && p.alive && p.age < 19).map(p => ({ id: p.id, name: p.firstName, age: p.age })),
    adultKids: S.relations.childIds.map(id => S.people[id]).filter(p => p && p.alive && p.age >= 19).map(p => ({ id: p.id, name: p.firstName })),
    businesses: getBusinesses(S).length
  };
}

function moveHomeSteps(preview) {
  return [
    { kind: 'preview' },
    ...preview.cars.map(car => ({ kind: 'car', id: car.id })),
    ...preview.houses.map(house => ({ kind: 'house', id: house.id })),
    ...(preview.loans.length ? [{ kind: 'loans' }] : []),
    ...(preview.job ? [{ kind: 'job' }] : []),
    ...(preview.spouses.length || preview.kids.length ? [{ kind: 'family' }] : []),
    { kind: 'confirm' }
  ];
}

function queueMoveHomeScene(S) {
  const scene = buildMoveHomeScene(S);
  if (!scene) return false;
  if (!S.activeScene) { S.activeScene = scene; return true; }
  return queueScene(S, scene, true);
}

export function buildMoveHomeScene(S) {
  const pending = S.pendingMoveHome;
  if (!pending) return null;
  const preview = pending.preview;
  /* Old saves: a preview written before the family talk has no stance
     or friends on it. Read both from the record now, once. */
  for (const sp of preview.spouses || []) if (!sp.stance && S.people[sp.id]) sp.stance = moveHomeSpouseStance(S, S.people[sp.id]);
  /* Old saves: a preview written before shipped-car duty and
     registration has no ship total. Re-price those cars from the
     record now, once, so the card never prints or charges NaN. */
  if ((preview.cars || []).some(c => !Number.isFinite(c.shipTotal))) {
    const fresh = moveHomePreview(S);
    preview.cars = (preview.cars || []).map(c => fresh.cars.find(f => f.id === c.id) || c);
  }
  /* Weak11-E: a pending record written before decisions/step were
     stored threw on decisions.family; it restarts at the preview
     step with the same defaults a fresh pending record carries. */
  pending.decisions ??= {};
  pending.decisions.cars ??= {};
  pending.decisions.houses ??= {};
  pending.decisions.family ??= {};
  if (!Number.isInteger(pending.step)) pending.step = 0;
  const steps = moveHomeSteps(preview);
  const step = steps[pending.step];
  if (!step) return null;
  const fromName = getCountry(preview.from).name;
  const homeName = getCountry(preview.home).name;
  const moneyFrom = v => formatMoney(v, preview.from);
  const advance = (st, apply) => {
    if (!st.pendingMoveHome) return;
    apply?.(st.pendingMoveHome.decisions);
    st.pendingMoveHome.step += 1;
    queueMoveHomeScene(st);
  };
  const cancel = st => {
    if (!st.pendingMoveHome) return;
    st.pendingMoveHome = null;
    recordJournal(st, `You looked at moving back to ${homeName} and decided to stay in ${fromName} for now. Nothing was sold, ended or converted.`, 'visa');
  };
  const base = { key: `move_home_${preview.from}_${pending.step}`, baseId: 'move_home', category: 'visa', maxPerLife: 99, recurring: true, moveHomeSnapshot: { from: preview.from, home: preview.home } };

  if (step.kind === 'preview') {
    const lines = [
      `Before anything happens, here is what moving back to ${homeName} means. Nothing changes until you confirm at the end, and you can stop at any step.`,
      `The flight is ${moneyFrom(preview.ticket)}${preview.cash < preview.ticket ? ', more than your cash: the embassy would lend it and you would owe it back' : ''}.`,
      preview.cars.length ? `Car: ${preview.cars.map(c => `${c.name}, ${c.value > 0 ? 'worth about ' + aboutMoney(c.value, preview.from) : 'with no value recorded for it, so selling it may bring little or nothing'}${c.loan ? `, with ${moneyFrom(c.loan)} still owed on it` : ''}`).join('; ')}. You will choose to ship it, store it there, or sell it and settle its loan. It will not just disappear.` : 'You have no car there to decide about.',
      preview.houses.length ? `Home there: ${preview.houses.map(h => `${h.name}, worth about ${moneyFrom(h.valueNative)}${h.installmentNative ? ` with ${moneyFrom(h.installmentNative)} of instalments left` : ''}${h.tenant ? `, let to ${h.tenant}` : ''}`).join('; ')}. You will choose to let it, keep it empty, sell it, or leave family in it.` : 'You own no home there.',
      preview.job ? `Job: ${preview.job.title} at ${preview.job.employer}, ${moneyFrom(preview.job.monthlyGross)}/mo. Leaving ends it. End-of-service money due: ${preview.gratuity ? moneyFrom(preview.gratuity) + ` for ${preview.gratuityYears} years` : 'none recorded'}${preview.arrears ? `, plus ${moneyFrom(preview.arrears)} of owed wages` : ''}.` : 'You have no job there to end.',
      `Permit: you give up your ${preview.permit.permitName}${preview.permit.sponsorName ? ` sponsored by ${preview.permit.sponsorName}` : ''}. The record of it is kept${preview.permit.yearsInCountryLegally == null ? '; the years on it are not recorded, so none are claimed' : `, with ${preview.permit.yearsInCountryLegally} legal years on it`}.`,
      preview.spouses.length || preview.kids.length ? `${[...preview.spouses, ...preview.kids].map(p => p.name).join(' and ')} ${preview.spouses.length ? 'have not agreed to anything yet: whether they move is talked through before you confirm' : 'would move with you'}.` : 'Nobody moves with you.',
      preview.adultKids.length ? `${preview.adultKids.map(p => p.name).join(' and ')} ${preview.adultKids.length === 1 ? 'is' : 'are'} grown and would stay in ${fromName}.` : '',
      preview.businesses ? `Your ${preview.businesses === 1 ? 'business' : preview.businesses + ' businesses'} will ask for keep, sell or close decisions after this.` : '',
      `Money converts once, when you confirm: 1 ${getCountry(preview.from).currency} becomes ${preview.fxRate.toFixed(4)} ${getCountry(preview.home).currency}, so your ${moneyFrom(preview.cash)} cash becomes about ${aboutMoney(Math.round(preview.cash * preview.fxRate), preview.home)}. Loans keep the currency they were taken in unless you choose to convert them.`
    ].filter(Boolean).join(' ');
    return { ...base, title: `Moving back to ${homeName}: read this first`, text: lines, choices: [
      { label: 'Decide about each thing, one by one', effect: st => advance(st) },
      { label: 'Not yet. Stay where I am', effect: cancel }
    ] };
  }

  if (step.kind === 'car') {
    const car = preview.cars.find(c => c.id === step.id);
    return { ...base, title: `Your car: ${car.name}`, text: `${car.name} ${car.value > 0 ? 'is worth about ' + aboutMoney(car.value, preview.from) + ' in ' + fromName : 'has no value recorded in ' + fromName + ', so selling it may bring little or nothing'}${car.loan ? ` and ${moneyFrom(car.loan)} is still owed on it` : ''}. Shipping it home costs ${moneyFrom(car.shipTotal)} in all: ${moneyFrom(car.shipCost)} shipping, ${moneyFrom(car.dutyCost)} import duty (modelled at ${Math.round(car.dutyPct * 100)}% of its value), and ${moneyFrom(car.registrationCost)} registration in ${homeName}. Storing it leaves it in ${fromName}, not driven and costing no upkeep, for a later trip or sale. Selling it settles its loan from the money first, and the sale is written down either way.`, choices: [
      { label: `Ship it home · ${moneyFrom(car.shipTotal)} with duty and registration`, available: () => S.money.cash >= car.shipTotal, lockReason: () => `Shipping with duty and registration is ${moneyFrom(car.shipTotal)} and you hold ${moneyFrom(S.money.cash)} in cash.`, effect: st => advance(st, d => { d.cars[car.id] = 'ship'; }) },
      { label: `Keep it stored in ${fromName}`, effect: st => advance(st, d => { d.cars[car.id] = 'store'; }) },
      { label: car.value > 0 ? `Sell it${car.loan ? ' and settle its loan' : ''} · about ${aboutMoney(car.value, preview.from)}` : `Sell or give it away${car.loan ? ' and settle its loan' : ''} · no value recorded`, effect: st => advance(st, d => { d.cars[car.id] = 'sell'; }) }
    ] };
  }

  if (step.kind === 'house') {
    const house = preview.houses.find(h => h.id === step.id);
    return { ...base, title: `Your home there: ${house.name}`, text: `${house.name} in ${fromName} is worth about ${moneyFrom(house.valueNative)}${house.installmentNative ? ` with ${moneyFrom(house.installmentNative)} of instalments still to pay` : ''}${house.tenant ? ` and is let to ${house.tenant}` : ''}. Letting it keeps rent coming in from abroad. Keeping it empty costs upkeep and earns nothing. Selling it pays off the principal still owed first, after the modelled 2.5% sale fee${house.depositNative ? ` and handing ${moneyFrom(house.depositNative)} of tenant deposits to the new owner, with the tenant staying` : ''}${house.shortfallNative ? `. It would leave a shortfall of ${moneyFrom(house.shortfallNative)} still owed by you: the debt does not vanish with the deed` : ''}. Family living there pays no rent and keeps the place lived in.`, choices: [
      { label: 'Keep it and let it out', effect: st => advance(st, d => { d.houses[house.id] = 'let'; }) },
      { label: 'Keep it empty', effect: st => advance(st, d => { d.houses[house.id] = 'empty'; }) },
      { label: 'Leave family living in it', effect: st => advance(st, d => { d.houses[house.id] = 'family'; }) },
      { label: house.shortfallNative ? `Sell it · shortfall of ${moneyFrom(house.shortfallNative)} still owed after the modelled sale fee and principal` : `Sell it · about ${moneyFrom(house.playerNetNative ?? house.netNative ?? Math.max(0, house.valueNative - house.installmentNative))} after the modelled sale fee and principal owed`, effect: st => advance(st, d => { d.houses[house.id] = 'sell'; }) }
    ] };
  }

  if (step.kind === 'loans') {
    const total = preview.loans.reduce((n, l) => n + l.balance, 0);
    return { ...base, title: 'Your loans', text: `You owe ${preview.loans.map(l => `${moneyFrom(l.balance)} on ${l.label}`).join(', ')}. Kept as they are, the loans stay in ${getCountry(preview.from).currency} and each payment converts at that month's rate. Converted at confirmation, ${moneyFrom(total)} becomes about ${aboutMoney(Math.round(total * preview.fxRate), preview.home)} owed in ${getCountry(preview.home).currency}, once, at the rate shown. Paid off before the move, the whole ${moneyFrom(total)} leaves your cash at confirmation and nothing is owed on the other side.`, choices: [
      { label: `Keep the loans in ${getCountry(preview.from).currency}`, effect: st => advance(st, d => { d.loans = 'keep'; }) },
      { label: `Convert the loans to ${getCountry(preview.home).currency} at ${preview.fxRate.toFixed(4)}`, effect: st => advance(st, d => { d.loans = 'convert'; }) },
      /* Weak6-B: the third real route is owing nothing on the flight:
         pay every listed loan off in full before the move, at the
         balances this card names. Locked while cash cannot cover it,
         so the promise is never made with money that is not there. */
      { label: `Pay all the loans off before moving · ${moneyFrom(total)}`, available: () => S.money.cash >= total, lockReason: () => `Paying the loans off is ${moneyFrom(total)} and you hold ${moneyFrom(S.money.cash)} in cash.`, effect: st => advance(st, d => { d.loans = 'payoff'; }) }
    ] };
  }

  if (step.kind === 'job') {
    return { ...base, title: `Your job at ${preview.job.employer}`, text: `You work as ${preview.job.title} at ${preview.job.employer} for ${moneyFrom(preview.job.monthlyGross)}/mo. Moving home ends the job either way. End-of-service money due is ${preview.gratuity ? moneyFrom(preview.gratuity) : 'none recorded'}${preview.arrears ? ` and ${moneyFrom(preview.arrears)} of wages are owed to you` : ''}; both are paid in the final settlement. Serving notice leaves a good reference. A shorter notice with a written handover leaves a neutral one. Walking out leaves a poor one.`, choices: [
      { label: 'Serve notice, collect what is owed, leave well', effect: st => advance(st, d => { d.job = 'notice'; }) },
      { label: 'Leave now without notice', effect: st => advance(st, d => { d.job = 'walkout'; }) },
      { label: 'Negotiate a shorter notice and hand over in writing', effect: st => advance(st, d => { d.job = 'short-notice'; }) }
    ] };
  }

  if (step.kind === 'family') {
    const talked = !!pending.decisions.familyTalked;
    const lines = preview.spouses.map(sp => {
      const person = S.people[sp.id];
      const stance = talked && sp.stance === 'reluctant' && (person?.rel?.affection ?? 0) >= 50 ? 'consent' : sp.stance;
      if (stance === 'consent') return talked && sp.stance === 'reluctant'
        ? `${sp.name} listened, asked hard questions about money and work, and agreed to move to ${homeName} together. It was not an easy yes.`
        : `${sp.name} is willing to move to ${homeName} together${sp.employed ? ', even though it means leaving a job here' : ''}.`;
      if (stance === 'reluctant') return `${sp.name} is not sure. ${homeName} is your home${sp.employed ? `, but ${sp.name} has work in ${fromName}` : ''}, and the life you built in ${fromName} is real too.`;
      return `${sp.name} does not want to move to ${homeName}${sp.employed ? ` and will not leave the job in ${fromName} for it` : ''}. Moving anyway means moving without ${sp.name}.`;
    });
    for (const kid of preview.kids) {
      lines.push(kid.age >= 12
        ? `${kid.name} is ${kid.age} and has friends and school in ${fromName}. Leaving them behind is the part ${kid.name} keeps coming back to.`
        : `${kid.name} is ${kid.age}. A move is mostly new rooms and new faces, and ${kid.name} will take cues from the adults.`);
    }
    if (preview.friends?.length) lines.push(`Friends in ${fromName} (${preview.friends.map(x => x.name).join(' and ')}) stay behind either way.`);
    const unsure = preview.spouses.filter(sp => sp.stance !== 'consent');
    const choices = [];
    if (!unsure.length || (talked && unsure.every(sp => sp.stance === 'reluctant' && (S.people[sp.id]?.rel?.affection ?? 0) >= 50))) {
      choices.push({ label: 'We talked it through. We move together', effect: st => advance(st, d => { d.family = Object.fromEntries(preview.spouses.map(sp => [sp.id, 'together'])); }) });
    } else if (!talked) {
      choices.push({ label: 'Sit down and talk it through tonight', effect: st => {
        if (!st.pendingMoveHome) return;
        st.pendingMoveHome.decisions.familyTalked = true;
        queueMoveHomeScene(st);
      } });
    }
    if (unsure.length) {
      choices.push({ label: `Move without ${unsure.map(sp => sp.name).join(' and ')}`, effect: st => advance(st, d => {
        d.family = Object.fromEntries(preview.spouses.map(sp => [sp.id, sp.stance === 'consent' ? 'together' : 'stay']));
      }) });
    }
    choices.push({ label: 'Stay where we are', effect: cancel });
    return { ...base, title: 'Talking it through with family', text: lines.join(' '), choices };
  }

  /* confirm */
  const d = pending.decisions;
  const summary = [
    preview.cars.map(c => `${c.name}: ${{ ship: 'shipped home', store: `stored in ${fromName}`, sell: 'sold, loan settled' }[d.cars[c.id]] || 'no decision'}`).join('; '),
    preview.houses.map(h => `${h.name}: ${{ let: 'kept and let', empty: 'kept empty', family: 'family living there', sell: 'sold' }[d.houses[h.id]] || 'no decision'}`).join('; '),
    preview.loans.length ? `Loans: ${d.loans === 'convert' ? 'converted once at ' + preview.fxRate.toFixed(4) : d.loans === 'payoff' ? 'paid off in full before the move, ' + moneyFrom(preview.loans.reduce((n, l) => n + l.balance, 0)) + ' from your cash' : 'kept in ' + getCountry(preview.from).currency}.` : '',
    preview.job ? `Job at ${preview.job.employer}: ${d.job === 'walkout' ? 'left without notice' : d.job === 'short-notice' ? 'shorter notice agreed, written handover' : 'notice served'}, end-of-service ${preview.gratuity ? moneyFrom(preview.gratuity) : 'none'} paid.` : '',
    `Permit given up: ${preview.permit.permitName}, record kept.`,
    preview.spouses.length ? preview.spouses.map(sp => d.family?.[sp.id] === 'stay' ? `${sp.name} stays in ${fromName}` : `${sp.name} moves with you`).join('; ') + (preview.kids.length ? `. ${preview.kids.map(p => p.name).join(' and ')} ${preview.spouses.some(sp => d.family?.[sp.id] === 'stay') ? `stay in ${fromName} with family` : 'move with you'}` : '') + '.' : preview.kids.length ? `${preview.kids.map(p => p.name).join(' and ')} move with you.` : '',
    preview.adultKids.length ? `${preview.adultKids.map(p => p.name).join(' and ')} stay${preview.adultKids.length === 1 ? 's' : ''} in ${fromName}.` : '',
    `Flight ${moneyFrom(preview.ticket)}${preview.cash < preview.ticket ? ', lent by the embassy and owed back' : ''}. Cash converts once at 1 ${getCountry(preview.from).currency} = ${preview.fxRate.toFixed(4)} ${getCountry(preview.home).currency}.`
  ].filter(Boolean).join(' ');
  return { ...base, title: `Confirm: move back to ${homeName} for good`, text: summary + ' This is the point where things actually happen. Until now, nothing has changed.', choices: [
    { label: `Yes. Move back to ${homeName}`, effect: st => confirmMoveHome(st) },
    { label: 'No. Stay where I am', effect: cancel },
    /* Weak6-B: a wizard confirm with no way back traps a mis-tap in
       an all-or-nothing choice. Going back re-reads the preview and
       every decision after it; nothing has happened yet, and the
       decisions already made are kept until they are changed. */
    { label: 'Go back and read the decisions again', effect: st => { if (!st.pendingMoveHome) return; st.pendingMoveHome.step = 0; queueMoveHomeScene(st); } }
  ] };
}
export function restoreMoveHomeScene(S, saved) {
  if (!saved?.moveHomeSnapshot || !S.pendingMoveHome) return null;
  return buildMoveHomeScene(S);
}

function confirmMoveHome(S) {
  const pending = S.pendingMoveHome;
  if (!pending) return;
  const preview = pending.preview;
  const d = pending.decisions;
  /* A car or home gained since the preview was never decided
     about: re-read the decisions on a fresh preview instead of
     letting the relocation quietly sell or rent it undecided. */
  const fresh = moveHomePreview(S);
  const undecided = fresh.cars.some(c => !preview.cars.some(x => x.id === c.id))
    || fresh.houses.some(h => !preview.houses.some(x => x.id === h.id));
  if (undecided) {
    S.pendingMoveHome = { preview: fresh, step: 0, decisions: { cars: {}, houses: {}, loans: 'keep', job: 'notice', family: {} } };
    recordJournal(S, 'You gained a car or a home since the move-home card was written, so nothing has moved yet. Read the fresh card and decide about each thing first.', 'visa');
    queueMoveHomeScene(S);
    return;
  }
  S.pendingMoveHome = null;
  const fromName = getCountry(preview.from).name;
  const homeName = getCountry(preview.home).name;

  /* Flight: paid, or an embassy loan that is owed back. No quiet grant. */
  if (S.money.cash >= preview.ticket) {
    walletMove(S, -preview.ticket, `Return flight to ${homeName}`, 'visa');
  } else {
    S.money.loans.push({ id: `embassy_${S.year}_${S.month}`, label: `Embassy loan for the flight home from ${fromName}`, balance: preview.ticket, monthlyPayment: Math.max(1, Math.ceil(preview.ticket / 12)), annualRate: 0, remainingMonths: 12, country: preview.from, missedMonths: 0, purpose: 'repatriation' });
    S.player.vitals.stress = clamp(S.player.vitals.stress + 8);
    recordJournal(S, `You could not pay the ${formatMoney(preview.ticket, preview.from)} flight home. The embassy lent it, and the loan is on your record to pay back. It was not a gift, and the family will hear how you came home.`, 'visa');
  }

  /* Cars, in the money of the place they are. */
  for (const carInfo of preview.cars) {
    const car = (S.cars || []).find(c => c.id === carInfo.id);
    if (!car) continue;
    const choice = d.cars[car.id];
    if (choice === 'ship') {
      walletMove(S, -carInfo.shipCost, `Shipping ${car.name} home to ${homeName}`, 'lifestyle');
      if (carInfo.dutyCost > 0) walletMove(S, -carInfo.dutyCost, `Import duty on ${car.name} in ${homeName} (modelled)`, 'lifestyle');
      if (carInfo.registrationCost > 0) walletMove(S, -carInfo.registrationCost, `Registration of ${car.name} in ${homeName}`, 'lifestyle');
      car.moveDecision = 'ship';
      car.plate = plateFor(preview.home, car.id);
      /* The registration paid here is on the car's record, in home
         money, so the garage never asks for it again this year. */
      car.registration = car.registration || { totalPaid: 0, renewals: 0 };
      car.registration.paidYear = S.year;
      car.registration.country = preview.home;
      car.registration.totalPaid = Math.round((Number(car.registration.totalPaid) || 0)
        + convertCurrency(carInfo.registrationCost || 0, preview.from, preview.home, S.year));
      recordJournal(S, `${car.name} was shipped home to ${homeName} for ${formatMoney(carInfo.shipTotal, preview.from)} in all: ${formatMoney(carInfo.shipCost, preview.from)} shipping, ${formatMoney(carInfo.dutyCost, preview.from)} import duty (modelled at ${Math.round(carInfo.dutyPct * 100)}% of its value), and ${formatMoney(carInfo.registrationCost, preview.from)} registration. It is on home plates.`, 'money');
    } else if (choice === 'store') {
      car.moveDecision = 'store';
      car.country = preview.from;
      car.storedIn = preview.from;
      if (car.nativeValue == null) car.nativeValue = Math.round(car.valueLocal || 0);
      recordJournal(S, `${car.name} stays stored in ${fromName}. It is still yours, not driven, and costs no upkeep while it sits there.`, 'money');
    } else if (choice === 'sell') {
      const proceeds = Math.round(carInfo.value || 0); /* the one car value, in the money of the place it is sold */
      const carLoans = (S.money.loans || []).filter(l => l.carId === car.id);
      let loanPaid = 0;
      for (const loan of carLoans) {
        const pay = Math.min(loan.balance, Math.max(0, proceeds + S.money.cash - loanPaid));
        loan.balance -= pay;
        loanPaid += pay;
      }
      S.money.loans = (S.money.loans || []).filter(l => l.balance > 0);
      if (proceeds > 0) walletMove(S, proceeds, `Sold ${car.name} in ${fromName} before moving home`, 'lifestyle');
      if (loanPaid > 0) walletMove(S, -loanPaid, `Settled the loan on ${car.name} from the sale`, 'debt');
      S.cars = S.cars.filter(c => c.id !== car.id);
      const stillOwed = carLoans.reduce((n, l) => n + Math.max(0, l.balance), 0);
      recordJournal(S, `Sold ${car.name} in ${fromName} for ${formatMoney(proceeds, preview.from)}${loanPaid ? ` and settled ${formatMoney(loanPaid, preview.from)} of its loan` : ''}${stillOwed ? `. ${formatMoney(stillOwed, preview.from)} of the loan is still owed and stays on your record` : ''}.`, 'money');
    }
  }

  /* Homes there. */
  for (const houseInfo of preview.houses) {
    const prop = (S.housing.properties || []).find(p => p.id === houseInfo.id);
    if (!prop) continue;
    const choice = d.houses[prop.id];
    prop.moveDecision = choice;
    if (choice === 'let') {
      prop.rentedOut = true;
      prop.ownerOccupied = false;
      recordJournal(S, `${prop.name} in ${fromName} stays yours and is let out. Rent comes in from abroad, and a tenant is found through the usual letting, not invented on moving day.`, 'money');
    } else if (choice === 'empty') {
      if (prop.landlord?.tenant) endTenancy(S, prop, 'owner kept the home empty on moving home');
      prop.rentedOut = false;
      prop.ownerOccupied = false;
      recordJournal(S, `${prop.name} in ${fromName} stays yours and empty. It earns nothing and still costs upkeep.`, 'money');
    } else if (choice === 'family') {
      if (prop.landlord?.tenant) endTenancy(S, prop, 'family moved in when the owner moved home');
      prop.rentedOut = false;
      prop.familyUse = true;
      recordJournal(S, `Family will live in ${prop.name} in ${fromName}. No rent comes in, and the place stays lived in and looked after.`, 'money');
    } else if (choice === 'sell') {
      /* The quoted player net lands exactly: gross less modelled
         fee, principal owed, tenant deposits handed over and
         co-owners' shares. A negative net is charged, not erased:
         the shortfall stands in your cash (and the collections
         path) after the deed is gone. */
      const net = houseInfo.playerNetNative ?? houseInfo.netNative ?? Math.max(0, Math.round((prop.nativeValue || 0) - (prop.nativeInstallmentRemaining || 0)));
      let depositHanded = 0;
      for (const x of [prop, ...(prop.units || [])]) if (x.landlord?.tenant) depositHanded += handDepositToNewOwner(S, x);
      S.housing.properties = S.housing.properties.filter(p => p.id !== prop.id);
      if (S.housing.currentHomeId === prop.id) S.housing.currentHomeId = null;
      /* playerNet already has the deposit taken off; handing it
         over above paid it out, so add it back here to land the
         quoted figure once, never twice. */
      const landed = net + Math.round(convertCurrency(depositHanded, S.country, preview.from, S.year));
      if (landed !== 0) walletMove(S, landed, `Sold ${prop.name} in ${fromName} before moving home`, 'money');
      const coNote = (houseInfo.coOwners || []).length ? ` Co-owners took their shares: ${houseInfo.coOwners.map(o => `${o.name} ${formatMoney(o.amount, preview.from)}`).join(', ')}.` : '';
      recordJournal(S, net >= 0
        ? `Sold ${prop.name} in ${fromName} for ${formatMoney(houseInfo.valueNative, preview.from)}, less the modelled ${formatMoney(houseInfo.feeNative, preview.from)} sale fee and ${formatMoney(houseInfo.installmentNative, preview.from)} of principal still owed${depositHanded ? `, with ${formatMoney(depositHanded, preview.from)} of tenant deposits handed to the new owner and the tenant staying` : ''}. ${formatMoney(net, preview.from)} came to you before the move.${coNote}`
        : `Sold ${prop.name} in ${fromName} for ${formatMoney(houseInfo.valueNative, preview.from)}, less the modelled ${formatMoney(houseInfo.feeNative, preview.from)} sale fee and ${formatMoney(houseInfo.installmentNative, preview.from)} of principal still owed. The sale left a shortfall of ${formatMoney(-net, preview.from)} still owed by you; it stands on your record after the move, it was not forgiven.${coNote}`, 'money');
    }
  }

  /* Loans keep their original currency unless converting was chosen.
     Weak6-B payoff: the listed loans are settled in full from cash
     before the country changes, at the balances the card named; a
     loan already gone or already smaller is never charged twice,
     and any balance the cash cannot reach stays on the record and
     is said out loud rather than quietly forgiven. */
  if (d.loans === 'payoff') {
    let paidOff = 0;
    for (const info of preview.loans) {
      const loan = (S.money.loans || []).find(l => l.id === info.id && !l.carId);
      if (!loan) continue;
      const due = Math.max(0, Math.min(Math.round(Number(loan.balance) || 0), info.balance));
      const pay = Math.min(due, Math.max(0, Math.floor(S.money.cash)));
      if (pay > 0) { walletMove(S, -pay, `Paid off ${loan.label} before moving home`, 'debt'); loan.balance -= pay; paidOff += pay; }
      if (loan.balance <= 0) { if (loan.inCollections) closeCollectionsDebt(S, loan, { journal: false }); else recordRepaidLoan(S, loan); }
    }
    S.money.loans = (S.money.loans || []).filter(l => (Number(l.balance) || 0) > 0);
    const stillOwed = preview.loans.reduce((n, info) => {
      const loan = (S.money.loans || []).find(l => l.id === info.id);
      return n + (loan ? Math.max(0, Math.round(Number(loan.balance) || 0)) : 0);
    }, 0);
    recordJournal(S, stillOwed > 0
      ? `You paid ${formatMoney(paidOff, preview.from)} off your loans before moving home. ${formatMoney(stillOwed, preview.from)} is still owed and stays on your record.`
      : `You paid your loans off in full, ${formatMoney(paidOff, preview.from)}, before moving home. Nothing is owed on the other side.`, 'money');
    for (const loan of S.money.loans || []) if (!loan.carId) loan.keepOriginalCurrency = true;
  } else {
    for (const loan of S.money.loans || []) {
      if (loan.carId) continue;
      if (d.loans === 'convert') delete loan.keepOriginalCurrency;
      else loan.keepOriginalCurrency = true;
    }
  }

  /* Job: notice or walk out, end-of-service and owed wages paid either way. */
  if (preview.job && S.career.job) {
    const employer = S.career.job.employer;
    if (preview.gratuity > 0) walletMove(S, preview.gratuity, `End-of-service money (${preview.gratuityYears} years at ${employer})`, 'money');
    if ((S.career.wageArrears?.amount || 0) > 0) {
      walletMove(S, S.career.wageArrears.amount, `Owed wages paid by ${employer} in the final settlement`, 'money');
      S.career.wageArrears = { amount: 0, months: 0, employer, country: preview.from };
    }
    const boss = S.career.job.bossId ? S.people[S.career.job.bossId] : null;
    S.career.lastReference = d.job === 'walkout'
      ? { kind: 'poor', from: boss ? boss.fullName : 'Management', note: 'Left without serving notice to move home.' }
      : d.job === 'short-notice'
        ? { kind: 'neutral', from: boss ? boss.fullName : 'Management', note: 'Agreed a shorter notice and handed over in writing to move home.' }
        : { kind: 'good', from: boss ? boss.fullName : 'Management', note: 'Served notice and left in good standing to move home.' };
    recordJobEnd(S, d.job === 'walkout' ? 'walked_out_move_home' : d.job === 'short-notice' ? 'short_notice_move_home' : 'notice_served_move_home');
    recordJournal(S, d.job === 'walkout'
      ? `You left ${employer} without notice to move home. End-of-service money of ${formatMoney(preview.gratuity, preview.from)} was still paid. Your reference will say you walked out.`
      : d.job === 'short-notice'
        ? `You agreed a shorter notice at ${employer}, handed over in writing, and collected ${formatMoney(preview.gratuity, preview.from)} of end-of-service money before moving home. Your reference is neutral.`
        : `You served notice at ${employer} and collected ${formatMoney(preview.gratuity, preview.from)} of end-of-service money before moving home.`, 'career');
    S.career.employed = false;
    S.career.job = null;
  }

  /* Family reactions, from the talk that actually happened: a willing
     spouse, a reluctant one who agreed, and one who refused and stays
     are three different moves. */
  const stayBehindIds = [];
  for (const sp of preview.spouses) {
    const person = S.people[sp.id];
    if (!person) continue;
    if (d.family?.[sp.id] === 'stay') {
      stayBehindIds.push(sp.id);
      person.relationshipProgress ??= { stage: 'together' };
      person.relationshipProgress.stage = 'separated';
      person.relationshipProgress.separatedBy = 'move';
      person.relationshipProgress.separatedAt = S.year * 12 + S.month;
      person.householdWith = sp.id;
      rememberDeed(S, person, 'moved_away', `Would not move back to ${homeName}; you went without ${sp.name}.`, { affection: -10, trust: -8, resentment: 18 });
      recordJournal(S, `${sp.name} stayed in ${fromName}. You moved home without ${sp.name}, and the marriage is separated by the move.`, 'family');
    } else if (sp.stance === 'reluctant') {
      rememberDeed(S, person, 'moved_away', `Agreed, after a hard talk, to move back to ${homeName} together.`, { affection: -2, trust: 2, resentment: 6 });
    } else {
      rememberDeed(S, person, 'moved_away', `Moved back to ${homeName} together, after talking it through.`, { affection: 4, trust: 4, resentment: -4 });
    }
  }
  if (stayBehindIds.length) for (const kid of preview.kids) stayBehindIds.push(kid.id);
  for (const kid of preview.kids) {
    const person = S.people[kid.id];
    if (!person) continue;
    if (stayBehindIds.includes(kid.id)) recordJournal(S, `${kid.name} stayed in ${fromName} with family. The goodbye was its own conversation, not a line in a move.`, 'family');
    else if (kid.age >= 12) { rememberDeed(S, person, 'moved_away', `Moved to ${homeName}, leaving friends and school in ${fromName}.`, { affection: -4, resentment: 8 }); recordJournal(S, `${kid.name} said goodbye to friends in ${fromName}. Starting again at ${kid.age} is not nothing, and ${kid.name} said so.`, 'family'); }
    else recordJournal(S, `${kid.name} travelled with you to ${homeName}, mostly excited about the plane.`, 'family');
  }
  for (const fr of preview.friends || []) {
    const person = S.people[fr.id];
    if (person) rememberDeed(S, person, 'moved_away', `You moved back to ${homeName}; ${fr.name} stayed in ${fromName}.`, { affection: -3, resentment: 3 });
  }
  if (preview.friends?.length) recordJournal(S, `You said goodbye to ${preview.friends.map(x => x.name).join(' and ')} in ${fromName}. Some friendships survive the distance. Some become a name you used to know.`, 'family');
  for (const kid of preview.adultKids) {
    const person = S.people[kid.id];
    if (person) rememberDeed(S, person, 'moved_away', `Parent moved back to ${homeName}; ${kid.name} stayed in ${fromName}.`, { affection: -4, resentment: 6 });
    recordJournal(S, `${kid.name} is grown and stays in ${fromName}. The goodbye was its own conversation, not a line in a move.`, 'family');
  }

  const moved = executeCountryRelocation(S, preview.home, { kind: 'citizen' }, householdMovePolicy('return'), { after: { kind: 'return_home' }, reason: 'moved home', stayBehindIds, familyConsentDone: true });
  if (moved && moved.deferred) {
    recordJournal(S, `The move home is confirmed. First decide what happens to ${businessCountWord(S)} before you fly.`, 'visa');
    return;
  }
  evaluateReturnHomeGreeting(S);
}

export function returnToHomeCountry(S) {
  if (S.pendingRelocation) return { ok: false, msg: 'Finish your pending move first.' };
  if (S.pendingMoveHome) return { ok: false, msg: 'You are already deciding about moving home. Finish that card first.' };
  if (S.country === S.homeCountry) return { ok: false, msg: 'You are already in your home country.' };
  if (S.legal.travelBanInCountry === S.country) {
    return { ok: false, msg: `Debt travel ban in ${countryNameInSentence(S.country)} prevents departure until debts are settled.` };
  }
  S.pendingMoveHome = { preview: moveHomePreview(S), step: 0, decisions: { cars: {}, houses: {}, loans: 'keep', job: 'notice', family: {} } };
  queueMoveHomeScene(S);
  return { ok: true, deferred: true, msg: `Read the move-home card first. Nothing changes until you confirm.` };
}

function evaluateReturnHomeGreeting(S) {
  const livingParents = [S.relations.fatherId, S.relations.motherId].map(id => id && S.people[id]).filter(p => p && p.alive);
  const basket = getCountry(S.homeCountry).monthlyBasket2026;
  const cameBackThin = (S.money.cash || 0) < eraLocalCost(basket.rentStandard * 3, S.homeCountry, S.year) && !S.career.employed;
  for (const p of livingParents) {
    rememberDeed(S, p, 'visited', `Came back home to ${countryNameInSentence(S.homeCountry)}.`, cameBackThin ? { affection: 6, resentment: -4 } : { affection: 12, resentment: -10 });
  }
  if (livingParents.length) recordJournal(S, cameBackThin
    ? `${livingParents.map(p => p.firstName).join(' and ')} ${livingParents.length === 1 ? 'was' : 'were'} glad to see you, and worried in the same breath: no job yet, and not much money behind you.`
    : `${livingParents.map(p => p.firstName).join(' and ')} ${livingParents.length === 1 ? 'was' : 'were'} proud to have you back home for good.`, 'family');
  const cameWith = [
    ...S.relations.spouseIds.map(id => S.people[id]).filter(p => p && p.alive && p.residenceCountry === S.country).map(p => p.firstName),
    ...S.relations.childIds.map(id => S.people[id]).filter(p => p && p.alive && p.age < 19 && p.residenceCountry === S.country).map(p => p.firstName)
  ];
  recordJournal(S, `Returned for good to ${S.city}, ${getCountry(S.homeCountry).name}${cameWith.length ? `, with ${cameWith.join(' and ')}` : ''}.`, 'milestone');
  /* Coming home is its own shock: prices, habits and family questions all
     read differently after years away, and the family reads the return
     by what you came back with. */
  S.player.vitals.stress = clamp(S.player.vitals.stress + 4);
  const annualMid = eraSalary(getCountry(S.homeCountry).annualSalaryTiers2026.mid, S.homeCountry, S.year);
  if ((S.money.cash || 0) + (S.money.savings || 0) >= annualMid) {
    recordJournal(S, `Home reads the return kindly: you came back with money put by, and the family says the years away paid off. Still, the place feels smaller and louder than you remembered, and your habits from abroad show.`, 'family');
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 4);
  } else {
    recordJournal(S, `Home reads the return hard: the family asks, kindly and not kindly, whether the years away failed. Prices and habits feel foreign in your own streets, and you have to build the life again from here.`, 'family');
    S.player.vitals.happiness = clamp(S.player.vitals.happiness - 4);
  }
  if (S.legal.military.applicable && ['deferred_minor', 'deferred_student'].includes(S.legal.military.status) && S.player.age < 30) {
    S.education.stage = 'completed';
  }
}

/* Active entry bans from the record, for the passport desk and for any
   desk that would otherwise sell a visa into a banned country. */
export function activeEntryBans(S) {
  return Object.entries(S.legal?.entryBans || {})
    .filter(([, untilYear]) => untilYear > S.year)
    .map(([country, untilYear]) => ({ country, untilYear, reason: S.legal?.entryBanReasons?.[country] || null }))
    .sort((a, b) => a.untilYear - b.untilYear);
}

/* Weak13-D: one entry-ban reading for every desk and border. A ban was
   enforced at the tourist desk and the funeral, while the skilled, Gulf,
   premium and trip routes walked straight through it. */
export function entryBanFor(S, country) {
  return activeEntryBans(S).find(b => b.country === country) || null;
}
export function entryBanWords(S, country) {
  const ban = entryBanFor(S, country);
  return ban ? `Entry ban: ${getCountry(ban.country).name} will not admit you until ${ban.untilYear}${ban.reason ? ` (${ban.reason})` : ''}. No fee taken.` : '';
}

/* ============================================================================
   Weak27-A: migration status depth. Before this slice asylum/refugee,
   travel documents and re-entry ban appeals existed in no file; overstay
   had no counter or voluntary-departure route; expiry warned once at six
   months; reunification teleported the household the same click. Every
   figure below is modelled and the screens say so; no line claims a
   sourced grant rate, fee or wait. Quote = charge throughout.
   ========================================================================== */
/* No asylum system is modelled in the Gulf states or Singapore: the
   honest answer there is that this route does not exist, not a fake desk. */
export const ASYLUM_NO_SYSTEM = ['sau', 'uae', 'sgp'];
function familyHereForStatus(S) {
  const sp = (S.relations?.spouseIds || []).some(id => { const p = S.people?.[id]; return p && p.alive && [p.residenceCountry, p.country].includes(S.country); });
  const kid = (S.relations?.childIds || []).some(id => { const p = S.people?.[id]; return p && p.alive && p.age < 19 && [p.residenceCountry, p.country].includes(S.country); });
  return sp || kid;
}
export function asylumPending(S) {
  return visaApps(S).find(a => a.kind === 'asylum') || null;
}
export function asylumQuote(S) {
  const cObj = getCountry(S.country);
  if ((S.legal.citizenships || []).includes(S.country))
    return { ok: false, block: `You are a citizen of ${cObj.name}; protection is a claim against being sent somewhere else, so no claim applies here (modelled).` };
  if (ASYLUM_NO_SYSTEM.includes(S.country))
    return { ok: false, block: `${cObj.name} has no asylum system in this game (modelled): there is no protection desk to claim at here. A sponsor, family route or leaving are the roads on record.` };
  if (!['undocumented', 'grace_period'].includes(S.legal.residency.kind))
    return { ok: false, block: `A protection claim is for a life with no secure status here. Your ${S.legal.residency.permitName || 'current permit'} already lets you stay, so no claim is taken (modelled).` };
  const block = visaApplicationBlock(S, 'asylum', 'asylum / protection');
  if (block) return { ok: false, block };
  const waitMonths = S.year < 1980 ? 9 : 6;
  let grantChance = 0.45;
  const factors = ['a modelled base rate'];
  if (familyHereForStatus(S)) { grantChance += 0.10; factors.push('family already living here'); }
  if ((S.legal.asylumRefusals || 0) > 0) { grantChance -= 0.15; factors.push('a past refused claim on record'); }
  grantChance = Math.max(0.10, Math.min(0.75, grantChance));
  const support = Math.round(eraLocalCost(cObj.monthlyBasket2026.rentModest * 0.5, S.country, S.year));
  return { ok: true, waitMonths, grantChance, support,
    line: `Claim asylum / protection in ${cObj.name}: no fee (modelled). A decision in about ${waitMonths} months (modelled); while it waits you cannot be removed and formal work stays closed, and support of ${formatMoney(support, S.country)} a month is paid (modelled). The modelled chance of protection is ${Math.round(grantChance * 100)}% (${factors.join(', ')}). Granted protection is a 3-year residence with the right to work and a travel document; it is not citizenship, and travelling back to ${countryNameInSentence(S.homeCountry)} would undermine the claim (modelled).` };
}
export function claimAsylum(S) {
  const q = asylumQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  const app = lodgeVisaApplication(S, { key: 'asylum', kind: 'asylum', label: 'Asylum / protection claim', destCountry: S.country, waitMonths: q.waitMonths, grantChance: q.grantChance, support: q.support });
  S.legal.asylumClaim = { country: S.country, year: S.year, month: S.month };
  recordJournal(S, `Claimed asylum / protection in ${countryNameInSentence(S.country)}. No fee was taken. Removal is suspended while the claim waits; a decision is due in ${decisionDateWords(app.readyMonth)} (about ${q.waitMonths} months, modelled).`, 'visa');
  return { ok: true, pending: true, msg: `Protection claim lodged. A decision is due in about ${q.waitMonths} months (modelled); you cannot be removed while it waits.` };
}
function grantProtection(S, how) {
  transitionResidency(S, 'protection', { permitName: `${getCountry(S.country).adjective} Protection Residence`, sponsorName: null, sponsorArchetype: null, expiresYear: S.year + 3, expiresMonth: S.month, familySponsored: false, graceMonthsLeft: 0, force: true });
  S.legal.protection = { country: S.country, fromCountry: S.homeCountry, grantedYear: S.year, grantedMonth: S.month };
  S.legal.asylumClaim = null;
  S.legal.asylumAppealUntil = null;
  S.legal.travelDocument = { kind: 'protection', country: S.country, issuedYear: S.year, issuedMonth: S.month, expiresYear: S.year + 2, expiresMonth: S.month };
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 10);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 10);
  recordJournal(S, `${how} Protection residence in ${countryNameInSentence(S.country)} for three years, with the right to work. A travel document valid for two years was issued with it; it is not your home-country passport and travelling back to ${countryNameInSentence(S.homeCountry)} would undermine the protection (modelled). The months count toward settlement.`, 'milestone');
}
function decideAsylum(S, app) {
  if (S.country !== app.destCountry || (S.legal.citizenships || []).includes(S.country)) {
    S.legal.asylumClaim = null;
    recordVisaDecision(S, app, 'refused', 'you no longer live here without status');
    recordJournal(S, 'Your protection claim closed undecided: you no longer live here without status (modelled).', 'visa');
    return;
  }
  if (chance(S, app.grantChance ?? 0.45)) {
    recordVisaDecision(S, app, 'granted', 'protection residence approved for three years');
    grantProtection(S, 'Your asylum claim was granted.');
    return;
  }
  S.legal.asylumClaim = null;
  S.legal.asylumRefusals = (S.legal.asylumRefusals || 0) + 1;
  S.legal.asylumAppealUntil = visaMonthIndex(S) + 6;
  visaCooldown(S, 'asylum', 24);
  transitionResidency(S, 'grace_period', { permitName: 'Protection Refused (60-Day Grace)', graceMonthsLeft: 2, force: true });
  S.player.vitals.stress = clamp(S.player.vitals.stress + 12);
  recordVisaDecision(S, app, 'refused', 'the claim was not accepted as a protection case');
  recordJournal(S, `Your asylum claim in ${countryNameInSentence(S.country)} was refused (modelled). You have 60 days of grace, six months to appeal with a lawyer, and no new claim for two years.`, 'visa');
}
export function asylumAppealQuote(S) {
  if (!S.legal.asylumAppealUntil || S.legal.asylumAppealUntil < visaMonthIndex(S))
    return { ok: false, block: 'No refused protection claim is inside its six-month appeal window on your record (modelled).' };
  if ((S.legal.citizenships || []).includes(S.country) || S.legal.residency.kind === 'protection')
    return { ok: false, block: 'You already hold secure status here, so no protection appeal applies (modelled).' };
  const fee = Math.round(convertCurrency(1800, 'usa', S.country, S.year));
  let appealChance = 0.35;
  const factors = ['a modelled base rate'];
  if (familyHereForStatus(S)) { appealChance += 0.10; factors.push('family already living here'); }
  return { ok: true, fee, appealChance,
    line: `Appeal the refused protection claim with a lawyer for ${formatMoney(fee, S.country)} (modelled). The modelled chance the refusal is overturned is ${Math.round(appealChance * 100)}% (${factors.join(', ')}); winning grants the same 3-year protection residence, losing leaves the two-year bar on a new claim standing.` };
}
export function appealAsylumRefusal(S) {
  const q = asylumAppealQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for the protection appeal lawyer. ${MODELLED_MARK}` };
  walletMove(S, -q.fee, 'Asylum appeal lawyer', 'visa');
  S.legal.asylumAppealUntil = null;
  if (chance(S, q.appealChance)) {
    grantProtection(S, 'Your protection appeal was won.');
    return { ok: true, msg: 'Appeal won: protection residence granted for three years (modelled).' };
  }
  recordJournal(S, 'The protection appeal was lost. The refusal stands and no new claim can be lodged for two years from the refusal (modelled).', 'visa');
  return { ok: false, refused: true, msg: 'Appeal lost. The refusal stands (modelled).' };
}
/* Travel document: protection holders travel on the document issued with
   protection, not on the passport of the country they fled; a life abroad
   on an expired passport can get a one-way emergency document home from
   its consulate. Neither is a passport and neither gets visas stamped. */
export function hasValidTravelDocument(S) {
  const d = S.legal?.travelDocument;
  if (!d) return false;
  return (d.expiresYear * 12 + (d.expiresMonth || 12)) > visaMonthIndex(S);
}
export function travelDocumentQuote(S) {
  if (hasValidTravelDocument(S)) {
    const d = S.legal.travelDocument;
    return { ok: false, block: `You already hold a ${d.kind === 'protection' ? 'protection travel document' : 'consular emergency travel document'} valid to ${decisionDateWords(d.expiresYear * 12 + (d.expiresMonth || 12))} (modelled).` };
  }
  if (S.legal.residency.kind === 'protection') {
    const fee = Math.round(convertCurrency(60, 'usa', S.country, S.year));
    return { ok: true, kind: 'protection', fee, years: 2,
      line: `Protection travel document for ${formatMoney(fee, S.country)} (modelled), valid two years. It lets you cross borders without a ${getCountry(S.homeCountry).adjective} passport; it is not a passport, visas are not stamped in it in this game, and it does not make travelling back to ${countryNameInSentence(S.homeCountry)} safe for your protection (modelled).` };
  }
  if (!hasValidPassport(S) && !(S.legal.citizenships || []).includes(S.country)) {
    const fee = Math.round(convertCurrency(90, 'usa', S.country, S.year));
    return { ok: true, kind: 'emergency', fee, years: 1,
      line: `Consular emergency travel document for ${formatMoney(fee, S.country)} (modelled), valid one year, for the journey back to ${countryNameInSentence(S.homeCountry)}. It is not a passport renewal and no visa is stamped in it (modelled).` };
  }
  return { ok: false, block: 'No travel document applies: protection holders and lives abroad on an expired passport are the two roads (modelled).' };
}
export function applyTravelDocument(S) {
  const q = travelDocumentQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for the travel document. ${MODELLED_MARK}` };
  walletMove(S, -q.fee, q.kind === 'protection' ? 'Protection travel document' : 'Consular emergency travel document', 'visa');
  S.legal.travelDocument = { kind: q.kind, country: S.country, issuedYear: S.year, issuedMonth: S.month, expiresYear: S.year + q.years, expiresMonth: S.month };
  recordJournal(S, q.kind === 'protection'
    ? `Issued a protection travel document valid for two years. It is not a ${getCountry(S.homeCountry).adjective} passport (modelled).`
    : `Issued a consular emergency travel document valid for one year, for the journey back to ${countryNameInSentence(S.homeCountry)} (modelled).`, 'visa');
  return { ok: true, msg: 'Travel document issued (modelled).' };
}
/* Re-entry ban appeal: a ban is not a wall with no door, but the door is
   narrow — a year served first, a lawyer's fee, named odds, and a year
   between appeals. Family inside the banned country is the strongest
   ground on record. */
export function banAppealQuote(S, country) {
  const ban = entryBanFor(S, country);
  if (!ban) return { ok: false, block: `No active entry ban for ${countryNameInSentence(country)} is on your record.` };
  const start = S.legal.entryBanStarts?.[country];
  const served = start != null ? S.year - start : Math.max(0, 5 - (ban.untilYear - S.year));
  if (served < 1)
    return { ok: false, block: `The ${getCountry(country).name} entry ban cannot be appealed in its first year (modelled); it runs to ${ban.untilYear}.` };
  const lastAppeal = S.legal.banAppealAt?.[country];
  if (lastAppeal != null && visaMonthIndex(S) - lastAppeal < 12)
    return { ok: false, block: `A ban appeal for ${getCountry(country).name} was already decided within the last year; the next can be lodged in ${12 - (visaMonthIndex(S) - lastAppeal)} months (modelled).` };
  const fee = Math.round(convertCurrency(1500, 'usa', S.country, S.year));
  let appealChance = 0.30;
  const factors = ['a modelled base rate'];
  const familyThere = (S.relations?.spouseIds || []).some(id => { const p = S.people?.[id]; return p && p.alive && [p.residenceCountry, p.country].includes(country); })
    || (S.relations?.childIds || []).some(id => { const p = S.people?.[id]; return p && p.alive && p.age < 19 && [p.residenceCountry, p.country].includes(country); });
  if (familyThere) { appealChance += 0.20; factors.push(`family living in ${getCountry(country).name}`); }
  if (served >= 3) { appealChance += 0.10; factors.push(`${served} years of the ban already served`); }
  return { ok: true, fee, appealChance, served,
    line: `Appeal the ${getCountry(country).name} entry ban (to ${ban.untilYear}) with a lawyer for ${formatMoney(fee, S.country)} (modelled). The modelled chance it is lifted is ${Math.round(appealChance * 100)}% (${factors.join(', ')}); losing changes nothing and the next appeal is a year away.` };
}
export function appealEntryBan(S, country) {
  const q = banAppealQuote(S, country);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for the entry-ban appeal lawyer. ${MODELLED_MARK}` };
  walletMove(S, -q.fee, `Entry ban appeal (${getCountry(country).name})`, 'visa');
  S.legal.banAppealAt ??= {};
  S.legal.banAppealAt[country] = visaMonthIndex(S);
  if (chance(S, q.appealChance)) {
    delete S.legal.entryBans[country];
    if (S.legal.entryBanReasons) delete S.legal.entryBanReasons[country];
    if (S.legal.entryBanStarts) delete S.legal.entryBanStarts[country];
    recordJournal(S, `The ${getCountry(country).name} entry ban was lifted on appeal. The desks there will take your applications again (modelled).`, 'visa');
    return { ok: true, msg: `Entry ban for ${getCountry(country).name} lifted (modelled).` };
  }
  recordJournal(S, `The ${getCountry(country).name} entry ban appeal was refused. The ban stands (modelled).`, 'visa');
  return { ok: false, refused: true, msg: 'Ban appeal refused; the ban stands (modelled).' };
}
/* Voluntary departure before being caught: the honest alternative to
   laying low. It costs the flight, records the overstay, and carries no
   entry ban — being deported after a failed appeal carries five years. */
export function voluntaryDepartureQuote(S) {
  if ((S.legal.citizenships || []).includes(S.country) || S.country === S.homeCountry)
    return { ok: false, block: 'You are home; there is no departure to volunteer for.' };
  if (!['undocumented', 'grace_period'].includes(S.legal.residency.kind))
    return { ok: false, block: `Voluntary departure is for a life without secure status; your ${S.legal.residency.permitName || 'current permit'} lets you stay, and moving home is its own card (modelled).` };
  const fee = Math.round(convertCurrency(450, 'usa', S.country, S.year));
  const months = S.legal.residency.overstayMonths || 0;
  return { ok: true, fee, overstayMonths: months,
    line: `Leave ${countryNameInSentence(S.country)} for ${countryNameInSentence(S.homeCountry)} voluntarily now for a ${formatMoney(fee, S.country)} flight (modelled). No entry ban follows a voluntary departure; the ${months} month${months === 1 ? '' : 's'} overstayed stay on your record and future desks can ask about them (modelled). Being caught and losing an appeal means deportation and a 5-year ban instead.` };
}
export function leaveVoluntarily(S) {
  const q = voluntaryDepartureQuote(S);
  if (!q.ok) return { ok: false, msg: q.block };
  if (S.money.cash < q.fee) return { ok: false, msg: `Need ${formatMoney(q.fee, S.country)} for the flight home. ${MODELLED_MARK}` };
  walletMove(S, -q.fee, `Voluntary departure flight to ${getCountry(S.homeCountry).name}`, 'visa');
  S.legal.overstayHistory ??= [];
  S.legal.overstayHistory.push({ country: S.country, months: q.overstayMonths, leftVoluntarily: true, year: S.year, month: S.month });
  if (asylumPending(S)) {
    S.legal.pendingVisaApplications = S.legal.pendingVisaApplications.filter(a => a.kind !== 'asylum');
    S.legal.asylumClaim = null;
    recordJournal(S, 'Leaving withdrew your protection claim undecided (modelled).', 'visa');
  }
  S.legal.deportationCase = null;
  recordJournal(S, `You left ${countryNameInSentence(S.country)} voluntarily for ${countryNameInSentence(S.homeCountry)} before any inspection. No entry ban follows (modelled).`, 'visa');
  executeCountryRelocation(S, S.homeCountry, { kind: 'citizen' }, true, { reason: `You chose to leave ${getCountry(S.country).name} voluntarily while without status.` });
  return { ok: true, msg: `Left voluntarily for ${getCountry(S.homeCountry).name}; no entry ban (modelled).` };
}

export function permitRenewalQuote(S){
 const r=S.legal.residency,kind=r.kind;
 if(r.country&&r.country!==S.country)return{ok:false,msg:'Your permit record is for another country.'};
 /* Renewal opens two months BEFORE expiry: it used to open only in the
    expiry month itself, so every renewal began already lapsed. */
 const monthsLeft=r.expiresYear==null?null:(r.expiresYear*12+(r.expiresMonth||12))-(S.year*12+S.month);
 if(!['work_visa','student_visa','gulf_iqama','golden_visa','protection'].includes(kind)||monthsLeft==null||monthsLeft>2)return{ok:false,msg:'No eligible permit renewal due.'};
 /* Years follow the permit, not one flat two: a 1-year Saudi premium
    permit and a 10-year UAE golden visa renewed for "two more years". */
 const years=kind==='protection'?3:kind==='student_visa'?1:/10-Year/.test(r.permitName||'')?10:/1-Year|Annual/.test(r.permitName||'')?1:kind==='golden_visa'?5:2;
 /* Weak13-D quote=charge truth: a 1-year Saudi Premium Residency renews
    for the annual premium fee again (the same figure the application
    quote charges), not a flat $250. Other permits keep the modelled
    renewal fee. */
 const fee=(kind==='golden_visa'&&S.country==='sau'&&years===1)
   ? Math.round(convertCurrency(eraLocalCost(100000,'sau',S.year),'sau',S.country,S.year))
   : Math.round(convertCurrency(250,'usa',S.country,S.year));
 return{ok:true,kind,permitName:r.permitName,years,fee,familySponsored:!!r.familySponsored};
}
export function buildSponsorExitScene(S, exitCase) {
  if (!exitCase || S.legal.sponsorExitCase?.sponsorName !== exitCase.sponsorName) return null;
  const eos = computeEndOfService(S);
  const arrears = S.career.wageArrears?.amount || 0;
  const owedLine = [
    eos.eligible ? `end-of-service money of ${formatMoney(eos.amount, S.country)} for ${eos.yrsServed} years` : 'no end-of-service money yet',
    arrears > 0 ? `${formatMoney(arrears, S.country)} of owed wages` : ''
  ].filter(Boolean).join(' and ');
  const settleExit = st => {
    if (!st.legal.sponsorExitCase) return;
    st.legal.sponsorExitCase = null;
    const due = computeEndOfService(st);
    if (due.eligible && due.amount > 0) walletMove(st, due.amount, `End-of-service money from ${exitCase.sponsorName}`, 'money');
    if ((st.career.wageArrears?.amount || 0) > 0) {
      walletMove(st, st.career.wageArrears.amount, `Owed wages paid by ${exitCase.sponsorName} on final exit`, 'money');
      st.career.wageArrears = { amount: 0, months: 0, employer: exitCase.sponsorName, country: st.country };
    }
    if (st.career.job) recordJobEnd(st, 'sponsor_refused_renewal');
    st.career.employed = false;
    st.career.job = null;
    st.legal.permitHistory ??= [];
    st.legal.permitHistory.push({ country: exitCase.country, kind: 'gulf_iqama', permitName: 'Work Iqama', sponsorName: exitCase.sponsorName, endedYear: st.year, endedMonth: st.month, reason: 'sponsor refused renewal, final exit' });
    recordJournal(st, `You claimed what ${exitCase.sponsorName} owed and took the final-exit papers. The job is ended, the permit record is kept, and the 60-day grace window is your time to leave or find a new sponsor.`, 'visa');
  };
  return {
    key: `sponsor_exit_${exitCase.country}_${exitCase.year}_${exitCase.month}`,
    baseId: 'sponsor_exit',
    category: 'visa',
    maxPerLife: 99,
    recurring: true,
    sponsorExitSnapshot: exitCase,
    title: 'Your sponsor will not renew you',
    text: `${exitCase.sponsorName} refused to renew your Iqama in ${getCountry(exitCase.country).name}. You have 60 days of grace. What is owed to you: ${owedLine}. Claim it and take the final-exit papers, stay in the grace window and look for a new sponsor while the job record stays open, or claim what is owed and use the grace window to look.`,
    choices: [
      { label: 'Claim what is owed and take final-exit papers', effect: settleExit },
      { label: 'Stay in the grace window and look for a new sponsor', effect: st => {
        if (!st.legal.sponsorExitCase) return;
        st.legal.sponsorExitCase = null;
        recordJournal(st, `You stayed in the 60-day grace window after ${exitCase.sponsorName} refused renewal, to look for a new sponsor.`, 'visa');
      } },
      { label: 'Claim what is owed, then look for a new sponsor in the grace window', effect: st => {
        if (!st.legal.sponsorExitCase) return;
        st.legal.sponsorExitCase = null;
        const due = computeEndOfService(st);
        if (due.eligible && due.amount > 0) walletMove(st, due.amount, `End-of-service money from ${exitCase.sponsorName}`, 'money');
        if ((st.career.wageArrears?.amount || 0) > 0) {
          walletMove(st, st.career.wageArrears.amount, `Owed wages paid by ${exitCase.sponsorName}`, 'money');
          st.career.wageArrears = { amount: 0, months: 0, employer: exitCase.sponsorName, country: st.country };
        }
        if (st.career.job) recordJobEnd(st, 'sponsor_refused_renewal');
        st.career.employed = false;
        st.career.job = null;
        recordJournal(st, `You claimed what ${exitCase.sponsorName} owed you and stayed in the 60-day grace window to look for a new sponsor. The job is ended and the money is in your account; the permit itself is not renewed.`, 'visa');
      } }
    ]
  };
}
export function restoreSponsorExitScene(S, saved) {
  return saved?.sponsorExitSnapshot ? buildSponsorExitScene(S, saved.sponsorExitSnapshot) : null;
}

/* Weak7-D: asking the sponsor early is a real route, not a copy of the
   record. A written yes is kept for this sponsor and this expiry, and
   renewal reads it instead of rolling the sponsor again. A no is also
   kept, so the player learns it while there is still time to plan; it
   does not end the permit by itself. Asking costs stress either way. */
export function askSponsorRenewalConfirmation(S) {
  const r = S?.legal?.residency;
  if (!r || r.kind !== 'gulf_iqama' || !r.sponsorName) {
    return { ok: false, msg: 'No Gulf sponsor is on your record to ask.' };
  }
  const arch = GULF_SPONSOR_ARCHETYPES[r.sponsorArchetype];
  const confirmed = chance(S, arch ? arch.renewsPermitChance : 0.9);
  S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
  S.legal.sponsorReview = {
    name: r.sponsorName, permit: r.permitName,
    expiresYear: r.expiresYear, expiresMonth: r.expiresMonth,
    year: S.year, month: S.month, askedConfirmation: true, confirmed,
  };
  if (confirmed) {
    S.legal.sponsorRenewalConfirmed = {
      sponsorName: r.sponsorName, expiresYear: r.expiresYear,
      expiresMonth: r.expiresMonth, year: S.year, month: S.month,
    };
    recordJournal(S, `You asked ${r.sponsorName} to confirm your permit renewal in writing, and they said yes. The yes is on your record for this permit.`, 'visa');
  } else {
    S.legal.sponsorRenewalConfirmed = null;
    recordJournal(S, `You asked ${r.sponsorName} to confirm your permit renewal in writing, and they would not promise it. Your permit still runs to its expiry date, and you now know to plan.`, 'visa');
  }
  return { ok: true, confirmed };
}

export function renewCurrentPermit(st){
 const q=permitRenewalQuote(st);if(!q.ok)return q;
 if(!hasValidPassport(st)){recordJournal(st,'Permit renewal refused. Your passport has expired; renew it on the Passport & World screen first, then renew the permit.','visa');return{ok:false,msg:'Your passport is expired. Renew it on the Passport & World screen first.'};}
 const r2 = st.legal.residency;
 /* Deterministic refusals (no sponsor job, no enrolment) are decided
    before the fee: the fee used to be taken first and kept. A sponsor who
    then refuses the lodged application keeps the fee, as a lodged fee. */
 if (q.kind === 'student_visa' && st.education.stage !== 'university' && !st.postgrad?.active?.international) {
   recordJournal(st, `Student visa renewal refused. You are no longer enrolled at a university in ${countryNameInSentence(st.country)}.`, 'visa');
   transitionResidency(st, 'grace_period', { permitName: `${q.permitName} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
   return {ok:false,refused:true};
 }
 /* Weak13-D: family / spouse residence renews on the marriage, not on a
    job. It used to lapse into grace for a spouse at home with no wage,
    while the family route itself never asked for employment. A family
    permit whose spouse no longer lives here still refuses, in words. */
 if (q.familySponsored && !spouseHereForFamilyRoute(st)) {
   recordJournal(st, `Family residence renewal refused. No spouse lives here on your record in ${countryNameInSentence(st.country)}.`, 'visa');
   transitionResidency(st, 'grace_period', { permitName: `${q.permitName} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
   return {ok:false,refused:true};
 }
 if (['work_visa','gulf_iqama'].includes(q.kind) && !q.familySponsored && !st.career.employed) {
   recordJournal(st, `Work visa renewal refused. You have no employer sponsoring you in ${countryNameInSentence(st.country)}.`, 'visa');
   transitionResidency(st, 'grace_period', { permitName: `${q.permitName} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
   return {ok:false,refused:true};
 }
 if(st.money.cash<q.fee)return{ok:false,msg:'Not enough cash for renewal.'};
 walletMove(st, -q.fee, `Renewed ${q.permitName}`, 'visa');
 if (q.kind === 'gulf_iqama' && !q.familySponsored && r2.sponsorArchetype) {
   const arch = GULF_SPONSOR_ARCHETYPES[r2.sponsorArchetype];
   const writtenYes = st.legal.sponsorRenewalConfirmed;
   const confirmed = writtenYes && writtenYes.sponsorName === r2.sponsorName
     && writtenYes.expiresYear === r2.expiresYear
     && writtenYes.expiresMonth === r2.expiresMonth;
   if (arch && !confirmed && !chance(st, arch.renewsPermitChance)) {
     recordJournal(st, `Your sponsor ${r2.sponsorName || ''} refused to renew your Iqama. You fall into the 60-day grace period.`, 'visa');
     transitionResidency(st, 'grace_period', { permitName: `${q.permitName}: Sponsor Refused Renewal (60-Day Grace)`, sponsorName: r2.sponsorName, sponsorArchetype: r2.sponsorArchetype, graceMonthsLeft: 2, force: true });
     /* The refusal is not one card home: the player chooses between
        claiming the end-of-service money and final-exit papers, or
        using the grace window to find a new sponsor. */
     const exitCase = { sponsorName: r2.sponsorName, country: st.country, year: st.year, month: st.month };
     st.legal.sponsorExitCase = exitCase;
     const scene = buildSponsorExitScene(st, exitCase);
     if (scene) { if (!st.activeScene) st.activeScene = scene; else queueScene(st, scene, true); }
     return {ok:false,refused:true};
   }
 }
 transitionResidency(st, q.kind, { permitName: q.permitName, sponsorName: r2.sponsorName, sponsorArchetype: r2.sponsorArchetype, expiresYear: st.year + q.years, expiresMonth: st.month, familySponsored: r2.familySponsored, force: true });
 recordJournal(st, `Renewed your ${q.permitName} for ${q.years} more year${q.years===1?'':'s'} in ${countryNameInSentence(st.country)}.`, 'visa');
 return{ok:true,msg:'Permit renewed.'};
}

/* Monthly Residency, Grace Period, PR & Citizenship Progression */
export function tickVisaAndLegalMonthly(S) {
  /* v624 - the booklet is dated before any foil it carries before the foils are pruned, so an old save is corrected the
     first month that runs and no stamp is ever dropped on its way out of a book that postdates it. */
  try { ensurePassportBeforeVisas(S); } catch (e) {}
  processPendingVisaApplications(S);
  /* Tax residence counts months present this calendar year (modelled,
     about 30 days a month); a new year starts the count again. */
  if (S.legal.monthsPresentThisYear?.year !== S.year)
    S.legal.monthsPresentThisYear = { year: S.year, months: 0, country: S.country };
  if (S.legal.monthsPresentThisYear.country !== S.country)
    S.legal.monthsPresentThisYear = { year: S.year, months: 0, country: S.country };
  S.legal.monthsPresentThisYear.months += 1;
  if (S.legal.citizenshipCeremony && S.legal.citizenshipCeremony.at <= visaMonthIndex(S) && !(S.activeScene?.key || '').startsWith('citizenship_ceremony') && !(S.sceneQueue || []).some(x => (x.key || '').startsWith('citizenship_ceremony'))) {
    queueScene(S, buildMonthlyResidencyScene(S, { type: 'ceremony', country: S.legal.citizenshipCeremony.country, year: S.year, month: S.month }), true);
  }
  const res = S.legal.residency;
  /* An expired passport has consequences, not just a grey chip: abroad
     it puts status, work papers and travel at risk until renewed; at
     home it blocks travel and visas. Said once a year, with stress
     while it stays expired abroad. */
  if (!hasValidPassport(S) && (S.legal.passports || []).length) {
    const abroad = !S.legal.citizenships.includes(S.country);
    recordJournalCapped(S, 'passport_expired', [abroad
      ? 'Your passport has expired while you live abroad. Renew it on the Passport & World screen: permit renewals, travel and work papers can be refused until you do.'
      : 'Your passport has expired. Renew it on the Passport & World screen before any travel or visa application.'], 'visa', 3);
    if (abroad) S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
  }
  if (S.legal.citizenships.includes(S.country)) {
    if (res.kind !== 'citizen') {
      transitionResidency(S, 'citizen', { permitName: `${getCountry(S.country).adjective} Citizenship`, silent: true });
    }
    return;
  }

  /* v624 - A FOIL IS HISTORY AND IS NEVER SWEPT. This block deleted every tourist visa whose expiresYear had passed, and
     it only ran for a life living abroad: the citizen branch above returns first, so a player at home kept every foil and a
     player abroad lost them all. Two lives, one rule, opposite outcomes. The sweep is gone: an expired foil stays in the
     record with its own expiresYear, the booklet prints it with the date it carries, and every reader that asks "is there a
     visa for this country" tests expiresYear > S.year instead of asking whether the array is non-empty. That is why his 1994
     UK foil (expired 1996) is still inside a booklet issued 1993: the foil is kept on purpose, and anything keyed on the
     booklet rather than on the foil's own expiresYear will keep it forever. That is the intent, not a bug. */
  /* A paper sponsor is visible on the record every month it lasts, with
     the way out named, instead of a silent zero wage. */
  if (res.kind === 'gulf_iqama' && res.sponsorArchetype === 'ghost') {
    S.legal.ghostSponsor ??= { sponsorName: res.sponsorName, country: S.country, sinceYear: S.year, sinceMonth: S.month };
    recordJournalCapped(S, 'ghost_sponsor_visible', [`Your permit sponsor is ${res.sponsorName}, a paper sponsor. It pays no wage. A real employer taking over the sponsor is the way out.`], 'visa', 3);
  } else if (S.legal.ghostSponsor && res.sponsorArchetype !== 'ghost') {
    S.legal.ghostSponsor = null;
  }

  /* Grace Period Countdown */
  if (res.kind === 'grace_period') {
    /* Weak27-A: a waiting protection claim suspends removal — grace does
       not run out from under it, and support is paid instead. */
    const claim = asylumPending(S);
    if (claim) {
      walletMove(S, claim.support || Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest * 0.5, S.country, S.year)), 'Asylum support while your claim waits (modelled)', 'money');
      recordJournalCapped(S, 'asylum_waiting', [`Your protection claim is still waiting in ${countryNameInSentence(S.country)}; removal is suspended and support is paid while it waits (modelled).`], 'visa', 3);
      return;
    }
    if (res.graceMonthsLeft === 1)
      /* Capped at three in a life, like the passport and ghost-sponsor
         lines: a life can pass through grace more than three times,
         and the same sentence a fourth time is spam, not news. */
      recordJournalCapped(S, 'grace_one_month_left', [`One month of grace left in ${countryNameInSentence(S.country)}. A new sponsor, a family or protection route, or leaving are the roads; after that you are undocumented (modelled).`], 'visa', 3);
    res.graceMonthsLeft -= 1;
    if (res.graceMonthsLeft <= 0) {
      transitionResidency(S, 'undocumented', { permitName: 'Expired Status (Overstay)', silent: true });
      S.player.vitals.stress = clamp(S.player.vitals.stress + 15);
      queueScene(S,buildMonthlyResidencyScene(S,{type:'grace',country:S.country,homeCountry:S.homeCountry,year:S.year,month:S.month}),true);
    }
    return;
  }

  /* Undocumented: informal cash hustle + monthly inspection risk.
     v2.45: an inspection no longer deports instantly and silently. A scene
     explains WHY in plain words (the user's 'I didn't click anything to
     move' bug) and offers realistic outs; a deferred business card then
     carries the same reason. */
  if (res.kind === 'undocumented') {
    res.overstayMonths = (res.overstayMonths || 0) + 1;
    if (res.overstayMonths === 6 || res.overstayMonths === 12)
      recordJournal(S, `${res.overstayMonths} months without status in ${countryNameInSentence(S.country)}. The longer the overstay, the harder ordinary life gets and the worse a caught case reads; leaving voluntarily still carries no entry ban (modelled).`, 'visa');
    const claim = asylumPending(S);
    if (claim) {
      if (S.career.employed && S.career.job) {
        recordJournal(S, `${S.career.job.employer} checked your right to work and ended your job. Formal work stays closed while a protection claim waits (modelled).`, 'visa');
        S.career.employed = false; S.career.job = null;
      }
      walletMove(S, claim.support || Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest * 0.5, S.country, S.year)), 'Asylum support while your claim waits (modelled)', 'money');
      recordJournalCapped(S, 'asylum_waiting', [`Your protection claim is still waiting in ${countryNameInSentence(S.country)}; removal is suspended and support is paid while it waits (modelled).`], 'visa', 3);
      return;
    }
    if (S.career.employed && S.career.job) {
      recordJournal(S, `${S.career.job.employer} checked your right to work and ended your job. Legal work cannot continue without status.`, 'visa');
      S.career.employed = false; S.career.job = null;
    }
    if (!res.overstayFrictionDone) {
      res.overstayFrictionDone = true;
      S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
      recordJournal(S, 'Without status, the bank and your landlord both want papers you do not have. Ordinary life gets harder.', 'visa');
    }
    const hustlePay = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest * 0.85, S.country, S.year);
    walletMove(S, hustlePay, 'Undocumented informal cash work', 'money');
    if (!S.legal.deportationCase && chance(S, 0.09)) {
      S.legal.deportationCase = { year: S.year, month: S.month, country: S.country };
      recordJournalCapped(S, 'inspect_expired_permit', [`Immigration inspection caught your expired permit in ${countryNameInSentence(S.country)}, removal proceedings started.`, `An inspection found your permit had expired in ${countryNameInSentence(S.country)}. Removal proceedings began.`, `Officers checked your papers in ${countryNameInSentence(S.country)}. The permit had lapsed and removal proceedings began.`], 'visa', 3);
      const scene = buildDeportationScene(S);
      if (scene) queueScene(S, scene, true);
    }
    return;
  }

  /* Warn six months before a permit expires, once per expiry date. */
  if (res.expiresYear != null && ['work_visa', 'student_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'protection'].includes(res.kind)) {
    const monthsLeft = (res.expiresYear * 12 + (res.expiresMonth || 12)) - visaMonthIndex(S);
    /* Weak27-A: warned at six, three and one month, once each — one
       six-month line was easy to miss and then the permit simply ended. */
    for (const mark of [6, 3, 1]) {
      const warnKey = `${res.kind}_${res.expiresYear}_${res.expiresMonth || 12}_${mark}`;
      if (monthsLeft === mark && res.expiryWarnedFor !== warnKey && !(res.expiryWarnedMarks || []).includes(warnKey)) {
        res.expiryWarnedMarks = [...(res.expiryWarnedMarks || []), warnKey].slice(-6);
        res.expiryWarnedFor = warnKey;
        /* One key across the three marks, capped at three in a life:
           the 6- and 3-month lines are the same sentence with a
           different number, and a long expat life renews many times.
           The renewal scene at expiry is never capped. */
        recordJournalCapped(S, 'permit_expiry_warn', [mark === 1
          ? `Your ${res.permitName} expires next month. Renewal is open now; letting it end puts you in the 60 days extra time, then undocumented (modelled).`
          : `Your ${res.permitName} expires in ${mark} months. Plan renewal, sponsorship, or leaving before then.`], 'visa', 3);
      }
    }
  }
  /* Expiry enforced for ALL visa kinds with an expiry (was: only
     post_study_work was ever checked). First month past expiry the player
     gets ONE renewal scene (res.renewalDue); ignore it a month and the
     permit lapses to grace. PSW cannot be renewed — straight to grace. */
  const EXPIRING_KINDS = ['work_visa', 'student_visa', 'gulf_iqama', 'golden_visa', 'post_study_work', 'protection'];
  if (res.expiresYear != null && EXPIRING_KINDS.includes(res.kind)) {
    const expired = S.year > res.expiresYear || (S.year === res.expiresYear && S.month >= (res.expiresMonth || 12));
    if (expired) {
      const kindNow = res.kind;
      const permitNow = res.permitName;
      if (kindNow === 'post_study_work') {
        transitionResidency(S, 'grace_period', { permitName: 'Post-Study Permit Expired (60-Day Grace)', graceMonthsLeft: 2 });
        recordJournal(S, `Your post-study work permit in ${countryNameInSentence(S.country)} expired. Secure a skilled job offer immediately or return home.`, 'visa');
      } else if (!res.renewalDue) {
        res.renewalDue = true;
        const renewFee = permitRenewalQuote(S).fee ?? Math.round(convertCurrency(250, 'usa', S.country, S.year));
        const renewalKey = `renewal_${kindNow}_${res.expiresYear}_${res.expiresMonth}`;
        queueScene(S,buildMonthlyResidencyScene(S,{type:'renewal',country:S.country,kind:kindNow,permitName:permitNow,fee:renewFee,expiresYear:res.expiresYear,expiresMonth:res.expiresMonth,key:renewalKey,year:S.year}),true);
      } else {
        // Lapse only once the player has actually had the chance to answer
        // the renewal scene: the scene is queued during this tick and only
        // becomes active at the end of the turn, so lapsing on the very next
        // tick would kill the permit before it was ever seen.
        const renewalKey = `renewal_${kindNow}_${res.expiresYear}_${res.expiresMonth}`;
        const renewalPending = (S.activeScene && S.activeScene.key === renewalKey) || (S.sceneQueue || []).some(q => q.key === renewalKey);
        if (!renewalPending) {
          transitionResidency(S, 'grace_period', { permitName: `${permitNow} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
          recordJournal(S, `Your ${permitNow} lapsed unrenewed. You are in the 60-day grace period in ${countryNameInSentence(S.country)}.`, 'visa');
        }
      }
      return; // an expired month accrues no PR years
    }
  }

  /* Legal time counts by months lived, not by Decembers seen. Work and
     permanent-resident months count in full. Student months count half
     toward citizenship and not toward the work route to permanent
     residence. The citizenship card says the same. */
  legalMonthsCounted(S); /* old saves: seed months from recorded years once */
  if (['work_visa', 'post_study_work', 'permanent_resident', 'gulf_iqama', 'golden_visa', 'protection'].includes(res.kind)) res.legalMonths = (res.legalMonths || 0) + 1;
  else if (res.kind === 'student_visa') res.studentMonths = (res.studentMonths || 0) + 1;
  else return;
  const countedMonths = syncLegalYears(S);
  const rules = SKILLED_MIGRATION_RULES[S.country];
  if (rules && rules.prYears == null && res.legalMonths >= 12 && !res._prBlockedNoted) {
    res._prBlockedNoted = true;
    recordJournal(S, `A year of legal residence in ${countryNameInSentence(S.country)}, but there is no permanent residency route for expats here, so these years will never convert to PR or citizenship.`, 'visa');
  }
  if (rules && rules.prYears && ['work_visa', 'post_study_work', 'golden_visa', 'protection'].includes(res.kind) && countedMonths >= rules.prYears * 12 && (res.kind !== 'work_visa' || S.career.employed || res.familySponsored)) {
    transitionResidency(S, 'permanent_resident', { permitName: `${getCountry(S.country).adjective} Permanent Residency`, expiresYear: null, force: true });
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 12);
    recordJournal(S, `Granted ${res.permitName} after ${rules.prYears} years of legal skilled residence!`, 'milestone');
  }
  if (
    rules && rules.citizenshipNaturalization && ['permanent_resident', 'work_visa', 'post_study_work', 'golden_visa', 'protection'].includes(res.kind) &&
    countedMonths >= (rules.citizenshipYears || 6) * 12 &&
    res.citizenshipOfferYear !== S.year &&
    !visaApps(S).some(a => a.kind === 'citizenship') &&
    (!S.legal.visaRefusals?.citizenship || S.legal.visaRefusals.citizenship.refusedAt + S.legal.visaRefusals.citizenship.cooldownMonths <= visaMonthIndex(S)) &&
    !S.legal.citizenshipCeremony
  ) {
    res.citizenshipOfferYear = S.year;
    const citFee = Math.round(convertCurrency(1000, 'usa', S.country, S.year));
    queueScene(S, buildMonthlyResidencyScene(S, { type: 'citizenship', country: S.country, year: S.year, fee: citFee, legalYears: Math.floor(countedMonths / 12), countedMonths, studentMonths: res.studentMonths || 0 }), true);
  }
}

/* ============================================================================
   5. CONSULAR TOURIST VISAS (moved here from completeLifeSystems — D7: one
   visa store, owned by the visa engine; the tick above expires them).
   ========================================================================== */
export const CONSULAR_TOURIST_VISAS = [
  { id: 'schengen_c', regionLabel: 'Schengen Area (EU)', covers: TOURIST_VISA_COVERS.schengen_c, feeUsd: 98, validYears: 2, minBankUsd: 3200, ruleCode: 'Schengen Art. 32' },
  { id: 'us_b1b2',    regionLabel: 'USA B1/B2 10-Year',  covers: TOURIST_VISA_COVERS.us_b1b2,                     feeUsd: 185, validYears: 10, minBankUsd: 4800, ruleCode: 'INA §214(b)' },
  { id: 'uk_visitor', regionLabel: 'UK Standard Visitor',covers: TOURIST_VISA_COVERS.uk_visitor,                     feeUsd: 145, validYears: 2, minBankUsd: 3800, ruleCode: 'Appendix V 4.2' },
  { id: 'can_trv',    regionLabel: 'Canada Multi-TRV',   covers: TOURIST_VISA_COVERS.can_trv,                     feeUsd: 135, validYears: 5, minBankUsd: 4000, ruleCode: 'IRPR §179(b)' },
  { id: 'jpn_evisa',  regionLabel: 'Japan Tourist eVisa',covers: TOURIST_VISA_COVERS.jpn_evisa,                     feeUsd: 45,  validYears: 1, minBankUsd: 2400, ruleCode: 'MOFA Criteria' },
  /* Main's five desks only: the stack's extra desks changed the citizen
     page count nobody asked to change; needsTouristVisaFor falls back to
     a generic modelled spec for other destinations. */
];

/* v670 - THE FEE, THE VALIDITY AND THE RULE ARE THE YEAR'S, NOT 2026's.
   Sourced: a US nonimmigrant visa application cost $45 until 1 June 2002 (US State Department, Revision of the Schedule of
   Fees for Consular Services, 17 May 2002: the fee "will increase to $65 (from $45)"). A UK standard visit visa cost GBP 33,
   unchanged from 1997 until 1 July 2002 (Hansard, HL, 2 July 2002: "Standard visit visa: up 9 per cent from GBP 33 to
   GBP 36", and "the first fee increase for visitor's visas since 1995").
   Not sourced, and marked so on the card: the Schengen fee (the 1995 harmonisation declaration exists but its amount was not
   read), the Canadian fee, and the Japanese paper-visa fee. They are game figures, and the card says so rather than
   presenting them as published.
   Validity is the year's too: a 1997 UK visit visa was six months, not the modern two years; a US B1/B2 issued to an
   Egyptian applicant in 1997 ran two years, not ten; Schengen ran one. Japan's tourist eVisa is a 2023 product, so before
   it the same desk issues a paper visa with the same vetting. */
const VISA_ERA = {
  schengen_c: { fee: { before: 2001, cur: 'usa', amount: 40, game: true }, validYears: { before: 2001, value: 1 }, rule: { before: 2001, code: 'Schengen Convention Art. 5' }, label: { before: 2001, value: 'Schengen Short-Stay Visa' } },
  us_b1b2:    { fee: { before: 2002, cur: 'usa', amount: 45 }, validYears: { before: 2003, value: 2 }, label: { before: 2003, value: 'USA B1/B2 Visitor Visa' } },
  uk_visitor: { fee: { before: 2002, cur: 'gbr', amount: 33 }, validYears: { before: 2002, value: 1 }, rule: { before: 2002, code: 'HC 395 para 41' }, label: { before: 2002, value: 'UK Visitor Visa' } },
  can_trv:    { fee: { before: 2002, cur: 'can', amount: 75, game: true }, validYears: { before: 2002, value: 1 }, label: { before: 2002, value: 'Canada Visitor Visa' } },
  jpn_evisa:  { fee: { before: 2001, cur: 'usa', amount: 30, game: true }, validYears: { before: 2001, value: 1 }, label: { before: 2023, value: 'Japan Tourist Visa (paper)' } }
};
function eraPick(entry, key, year) {
  const v = entry && entry[key];
  if (!v) return null;
  return v.before == null || year < v.before ? v : null;
}
/* The fee, validity, rule code and label this visa has in this year. */
export function consularVisaFor(spec, year) {
  const e = VISA_ERA[spec.id] || {};
  const fee = eraPick(e, 'fee', year), valid = eraPick(e, 'validYears', year), rule = eraPick(e, 'rule', year), lab = eraPick(e, 'label', year);
  return {
    label: lab ? lab.value : spec.regionLabel,
    feeCur: fee ? fee.cur : 'usa',
    feeAmount: fee ? fee.amount : spec.feeUsd,
    feeIsGameFigure: !!(fee && fee.game),
    validYears: valid ? valid.value : spec.validYears,
    ruleCode: rule ? rule.code : spec.ruleCode,
    firstYear: e.firstYear || null
  };
}
/* A visa desk does not print a product the year did not have. */
export function consularVisasForYear(year) {
  return CONSULAR_TOURIST_VISAS
    .filter(v => {
      const first = (VISA_ERA[v.id] || {}).firstYear;
      if (first && year < first) return false;
      if (v.id === 'schengen_c' && year < 1995) return false;
      return true;
    })
    .map(v => v.id === 'schengen_c' ? { ...v, covers: schengenCoversInYear(year) } : v);
}

/* v670 - THE DESK ASKS FOR A TRIP, NOT FOR A CONVERTED 2026 DOLLAR FLOOR.
   The old card printed a minimum bank balance carried from the modern sheet and converted back to 1997 money: 10,950 EGP for
   Schengen, 16,426 for the United States. No consulate in 1997 asked for the equivalent of $4,800 in savings, and a player
   could never know the figure was wrong. What a visa officer actually asked for was proof the trip could be paid for: a
   return ticket plus the cost of the stay at the destination's own prices, and on the long routes a sponsor's letter.
   Both numbers are the game's own: the fare is the modelled short-haul fare the game already charges to visit someone
   abroad (visitTripCostLocal), and the daily cost is the destination's own monthly basket for food and transport over 30 days. */
const STAY_DAYS = { schengen_c: 30, us_b1b2: 30, uk_visitor: 30, can_trv: 30, jpn_evisa: 30 };
export const SPONSOR_ROUTES = new Set(['schengen_c', 'uk_visitor', 'us_b1b2', 'can_trv']);
export function consularTripFunds(S, spec) {
  /* Named gap: every consular spec covers at least one country, so a spec
     with no destination is a bug, not a trip to the USA. Strict outside the
     browser; in play the generic daily figure below keeps the desk alive. */
  const dest = (spec.covers && spec.covers[0]) || null;
  if (!dest) {
    if (unknownCountryStrict()) throw new Error(`consularTripFunds: visa spec "${spec && spec.id}" covers no country.`);
    warnUnknownCountryOnce(String((spec && spec.id) || ''), `consularTripFunds: visa spec "${spec && spec.id}" covers no country: pricing a generic stay so play keeps running, but this is a bug.`);
  }
  const days = STAY_DAYS[spec.id] || 30;
  const oneWay = Math.max(1, Math.round(convertCurrency(110, 'usa', S.country, S.year)));
  const basket = dest && COUNTRY_IDS.includes(dest) ? ((getCountry(dest) || {}).monthlyBasket2026 || {}) : {};
  /* The basket is a 2026 figure: era-scale it before converting, or
     a Turkey trip is priced in 2026 lira at an old exchange rate. */
  const dailyDest = Math.max(1, Math.round(eraLocalCost(((Number(basket.foodAdult) || 3000) + (Number(basket.transport) || 1000)) / 30, dest || S.country, S.year)));
  let daily;
  try { daily = dest && COUNTRY_IDS.includes(dest) ? Math.max(1, Math.round(convertCurrency(dailyDest, dest, S.country, S.year))) : Math.max(1, Math.round(convertCurrency(60, 'usa', S.country, S.year))); }
  catch (e) { daily = Math.max(1, Math.round(convertCurrency(60, 'usa', S.country, S.year))); }
  return { days, oneWay, daily, total: oneWay * 2 + daily * days };
}
/* What a sponsor's letter has to say, so a refusal reads as the applicant's fault and not the game's. */
export function sponsorLetterAsk(spec) {
  if (!SPONSOR_ROUTES.has(spec.id)) return null;
  return 'a sponsor letter: who they are, how you know them, that you can stay with them and they cover your costs, plus their pay or bank statement';
}

/* v670 - THE SPONSOR IS A RECORD, NOT AN INFERENCE. A long-route visa needs a named person's letter, and a refusal has to
   point at that person and that letter rather than at a vague "weak sponsor". The candidates come from the people the
   player actually knows, with their own income from their own career record; the letter that is submitted is written to
   S.legal.visaSponsor so the player can see whose name the desk read and what it said. */
function sponsorIncomeLocal(p) {
  return Math.max(0, Number(p?.career?.monthlyIncomeNative || p?.monthlyIncomeNative || 0));
}
/* v626 - WHAT A LETTER IS WORTH FOR THIS TRIP. The desk used to set the sponsor's MONTHLY income against the trip's whole
   cost, two quantities of different kinds: a man holding a hundred million was refused because his father earned 1,337 a
   month against a 43,242 trip, and in Egypt and India - the two countries these routes exist for - no relative in the game
   earns a month's wage that large, so the gate was shut to exactly the players it was written for. A letter is money for
   this trip: what the sponsor has saved plus what he earns while the trip runs. */
/* v626 - A LETTER IS VALUED IN THE APPLICANT'S OWN MONEY. A sponsor living abroad earns in his own country's money, and the
   desk used to set that number straight against a trip priced in the applicant's: an uncle in Britain was read as if his
   pounds were Egyptian, which over-credited a weak currency and under-credited a strong one. The conversion is the game's own
   rate for the pair, the same one every other cross-border figure uses. A letter from a country the desk cannot price is not
   compared at all: it is refused, with a sentence saying so, rather than set against a different money. */
export function sponsorCoverIn(S, candidate, trip, book = S.country) {
  const months = Math.max(1, Math.ceil((Number(trip?.days) || 30) / 30));
  const income = Math.max(0, Number(candidate?.incomeLocal ?? sponsorIncomeLocal(candidate) ?? 0));
  const saved = Math.max(0, Number(candidate?.savingsLocal ?? candidate?.career?.savingsLocal ?? 0));
  const from = candidate?.residenceCountry || candidate?.country || S.country;
  const raw = income * months + saved;
  if (!from || from === book) return { ok: true, amount: Math.round(raw), from: book };
  let known = false;
  try { known = !!getCountry(from); } catch (e) { known = false; }
  if (!known) return { ok: false, amount: 0, from };
  try {
    const v = convertCurrency(raw, from, book, S.year);
    if (!Number.isFinite(v)) return { ok: false, amount: 0, from };
    return { ok: true, amount: Math.round(v), from };
  } catch (e) { return { ok: false, amount: 0, from }; }
}
function sponsorRelation(p) {
  return String(p?.relationship || p?.role || p?.kinship || 'relative');
}
/* v676 - WHO CAN SIGN A LETTER OF SUPPORT. S.people holds everyone the game has ever generated: his own employees, a boss he
   no longer has, tenants, a recruiter. The desk read the first of them with an income, so a founder was offered his own
   employee, and a boss who had never been his. A letter of support comes from family or a friend, so the candidate has to
   stand in one of those relations to him, or sit in the circle the People screen lists. Everything else on the record is a
   working or commercial tie and is not a sponsor. */
const SPONSOR_KIN = new Set(['father', 'mother', 'parent', 'sibling', 'brother', 'sister', 'spouse', 'partner', 'wife', 'husband', 'child', 'son', 'daughter',
  'in-law', 'uncle', 'aunt', 'cousin', 'grandfather', 'grandmother', 'grandparent', 'nephew', 'niece', 'friend']);
function sponsorCircleIds(S) {
  const rel = S.relations || {};
  return new Set([...(rel.spouseIds || []), ...(rel.partnerId ? [rel.partnerId] : []), ...(rel.childIds || []), ...(rel.fatherId ? [rel.fatherId] : []), ...(rel.motherId ? [rel.motherId] : []), ...(rel.siblingIds || []), ...(rel.friendIds || [])]);
}
/* v676 - A LETTER IS ASKED FOR ONLY WHERE HIS OWN MONEY FALLS SHORT OF THE TRIP. This is the rule applyConsularTouristVisa
   already applies (v626); it is one function now so the desk card says the same thing the desk does. */
export function sponsorNeed(S, spec) {
  const trip = consularTripFunds(S, spec);
  const liquid = Math.max(0, Number(S.money?.cash) || 0) + Math.max(0, Number(S.money?.savings) || 0);
  const short = Math.max(0, trip.total - liquid);
  return { route: SPONSOR_ROUTES.has(spec.id), needed: SPONSOR_ROUTES.has(spec.id) && short > 0, short, liquid, trip };
}
export function sponsorCandidates(S, spec) {
  if (!SPONSOR_ROUTES.has(spec.id)) return [];
  const dest = (spec.covers && spec.covers[0]) || null;
  const out = [];
  const circle = sponsorCircleIds(S);
  for (const [id, p] of Object.entries(S.people || {})) {
    if (!p || p.alive === false) continue;
    if (!circle.has(id) && !SPONSOR_KIN.has(String(sponsorRelation(p)).toLowerCase())) continue;
    /* The applicant cannot sign his own letter of support: the player's own household record sits in S.people and
       carries his wage, so without this he is his own sponsor and the desk reads his own income back to him. */
    if (id === 'player' || p.isPlayer === true || p.relationship === 'player') continue;
    if ((Number(p.age) || 0) < 18) continue;
    const income = sponsorIncomeLocal(p);
    if (income <= 0) continue;
    out.push({
      personId: id,
      name: (p.fullName || `${p.firstName || ''} ${p.familyName || ''}`.trim()) || 'Unnamed',
      relationship: sponsorRelation(p),
      incomeLocal: income,
      savingsLocal: Math.max(0, Number(p?.career?.savingsLocal || 0)),
      residenceCountry: p.residenceCountry || null,
      livesInDestination: dest ? p.residenceCountry === dest : false
    });
  }
  return out.sort((a, b) => (b.livesInDestination ? 1 : 0) - (a.livesInDestination ? 1 : 0) || b.incomeLocal - a.incomeLocal);
}
/* v676 - the letter the desk will read: the candidate whose letter is worth most for this trip, in his own money. The card
   and the application both ask this one function, so the name the card shows is the name the desk reads. */
export function bestSponsor(S, spec) {
  const cands = sponsorCandidates(S, spec);
  if (!cands.length) return null;
  const trip = consularTripFunds(S, spec);
  const valued = cands.map(sp => ({ sp, ...sponsorCoverIn(S, sp, trip) })).sort((a, b) => (b.ok ? b.amount : -1) - (a.ok ? a.amount : -1));
  return valued[0];
}

/* Which passport enters which country with no tourist visa. One edge at
   a time, because a strong passport is not strong everywhere: a UAE
   passport enters the UK and Schengen with no visa, and still needs a
   US visa. An Egyptian passport needs a visit visa for the UAE and
   Saudi Arabia. GCC citizens enter each other's countries freely. */
/* Weak13-D era truth: the edge list is today's map. A UAE passport only
   entered the UK and Schengen visa-free from the 2014 waiver (Japan
   followed later, modelled 2017), and nobody entered the USA visa-free
   under the Visa Waiver Program before it began in 1988 (Canada was
   already exempt). Before those years the desk sells the visa. */
function visaFreeEdgeInYear(from, destCountry, year) {
  if (!(VISA_FREE_EDGES[from] || []).includes(destCountry)) return false;
  if (from === 'uae' && ['gbr', 'deu', 'fra', 'ita', 'nld', 'che', 'swe'].includes(destCountry) && year < 2014) return false;
  if (from === 'uae' && destCountry === 'jpn' && year < 2017) return false;
  if (destCountry === 'usa' && from !== 'can' && year < 1988) return false;
  return true;
}
export function visaFreeWithPassport(S, destCountry) {
  return (S.legal.passports || []).some(p =>
    (S.legal.citizenships || []).includes(p.country)
    && p.expiresYear > S.year
    && visaFreeEdgeInYear(p.country, destCountry, S.year));
}
export function visaFreeForSpec(S, spec) {
  return (spec?.covers || []).some(c => (S.legal.citizenships || []).includes(c) || visaFreeWithPassport(S, c));
}

/* Every destination has a desk. The five named consular products cover
   eight countries; the rest get their own modelled visit-visa desk with
   the same fee, funds and decision machinery, instead of a travel block
   pointing at an Embassy Visa Desk that then said the category did not
   exist. */
const VISIT_ONLY_COUNTRY_NAMES = { lbn: 'Lebanon', qat: 'Qatar', omn: 'Oman', mar: 'Morocco', esp: 'Spain', grc: 'Greece', prt: 'Portugal', aut: 'Austria', cze: 'Czechia', isl: 'Iceland', kor: 'South Korea', tha: 'Thailand', mdv: 'Maldives', idn: 'Indonesia', vnm: 'Vietnam', phl: 'Philippines', mex: 'Mexico', per: 'Peru', nzl: 'New Zealand', fji: 'Fiji', zaf: 'South Africa', ken: 'Kenya', tza: 'Tanzania', mus: 'Mauritius' };
export function visitVisaSpecFor(destCountry, year = 2026) {
  if (!destCountry || !/^[a-z]{3}$/.test(destCountry)) return null;
  const name = COUNTRY_IDS.includes(destCountry) ? getCountry(destCountry).name : VISIT_ONLY_COUNTRY_NAMES[destCountry];
  if (!name) return null;
  if (schengenCoversInYear(year).includes(destCountry))
    return { ...CONSULAR_TOURIST_VISAS.find(v => v.id === 'schengen_c'), covers: schengenCoversInYear(year) };
  return CONSULAR_TOURIST_VISAS.find(v => v.covers.includes(destCountry) && v.id !== 'schengen_c')
    || { id: `visit_${destCountry}`, regionLabel: `${name} Visit Visa`, covers: [destCountry], feeUsd: 60, validYears: 1, minBankUsd: 2000, ruleCode: 'Visit visa (modelled)' };
}
export function embassyDeskSpecs(S) {
  /* Weak13-D: coverage is this year's. Before Schengen (1995) and before
     Italy/Sweden/Switzerland joined it, those countries had national
     desks; the static cover list hid them, so a trip said "apply at the
     Embassy Visa Desk" for a Germany desk the page never showed. */
  const yearSpecs = consularVisasForYear(S.year);
  const covered = new Set(yearSpecs.flatMap(v => v.covers));
  const generic = COUNTRY_IDS.filter(c => !covered.has(c)).map(c => visitVisaSpecFor(c, S.year));
  /* Four-lives Slice A: nobody applies for a visa to their own
     country, or to the country they already live in. A spec covering
     several countries stays while any of them is foreign to you. */
  const own = new Set([...(S.legal?.citizenships || []), S.country]);
  return [...yearSpecs, ...generic]
    .filter(v => v && !v.covers.some(c => (S.legal?.citizenships || []).includes(c)) && v.covers.some(c => !own.has(c)));
}
export function needsTouristVisaFor(S, destCountry) {
  if (!destCountry || destCountry === S.country) return null;
  if (S.legal.citizenships.includes(destCountry)) return null;
  if (visaFreeWithPassport(S, destCountry)) return null;
  const reqSpec = visitVisaSpecFor(destCountry, S.year);
  if (!reqSpec) return null;
  const active = (S.legal.touristVisas || []).find(tv => tv.id === reqSpec.id && tv.expiresYear > S.year);
  return active ? null : reqSpec;
}


function lodgeTourist(S, spec, era, feeLocal, key, refusal, sponsorRecord, borderline) {
  const interviewChance = { us_b1b2: 0.7, uk_visitor: 0.35, schengen_c: 0.3, can_trv: 0.35, jpn_evisa: 0.1 }[spec.id] ?? 0.3;
  const app = lodgeVisaApplication(S, { key, kind: 'tourist', visaId: spec.id, label: era.label, feeLocal, refusal, sponsorRecord, borderline, interviewChance });
  recordJournal(S, `Applied for the ${era.label}. ${app.interview ? 'The embassy wants an interview. ' : ''}A decision takes about ${app.weeks} weeks.`, 'visa');
  return { ok: true, pending: true, msg: `Application sent. ${app.interview ? 'Interview first. ' : ''}A decision is due in about ${app.weeks} weeks.` };
}
export function applyConsularTouristVisa(S, visaId) {
  ensureExtendedState(S);
  const spec = CONSULAR_TOURIST_VISAS.find(v => v.id === visaId)
    || (String(visaId || '').startsWith('visit_') ? visitVisaSpecFor(String(visaId).slice(6), S.year) : null);
  if (!spec) return { ok: false, msg: 'Visa category not found.' };
  /* Weak13-D: a product the year did not have cannot be lodged by id.
     There was no Schengen visa before 1995; the national desks are. */
  if (CONSULAR_TOURIST_VISAS.some(v => v.id === spec.id) && !consularVisasForYear(S.year).some(v => v.id === spec.id)) {
    return { ok: false, msg: `That visa does not exist in ${S.year}. Apply at the national desk for the country you are visiting instead. No fee taken.` };
  }
  if ((spec.covers || []).some(c => (S.legal.citizenships || []).includes(c))) return { ok: false, msg: 'You are a citizen there. Citizens do not apply for a visitor visa to their own country. No fee is due.' };
  if (visaFreeForSpec(S, spec)) return { ok: false, msg: 'Your passport enters with no tourist visa. No fee is due.' };

  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  if (S.legal.criminalRecord) {
    return { ok: false, msg: `Refused (${consularVisaFor(spec, S.year).ruleCode}): Criminal record inadmissibility.` };
  }

  const ban = activeEntryBans(S).find(b => spec.covers.includes(b.country));
  if (ban) {
    return { ok: false, msg: `Entry ban: ${getCountry(ban.country).name} will not admit you until ${ban.untilYear}${ban.reason ? ` (${ban.reason})` : ''}. No fee taken.` };
  }
  const existing = S.legal.touristVisas.find(tv => tv.id === spec.id && tv.expiresYear > S.year);
  if (existing) {
    return { ok: false, msg: `Already stamped in passport (valid until ${existing.expiresYear}).` };
  }
  const appKey = `tourist_${spec.id}`;
  const appBlock = visaApplicationBlock(S, appKey, consularVisaFor(spec, S.year).label);
  if (appBlock) return { ok: false, msg: appBlock };

  /* v670 - the year's fee, in the year's currency: a 1997 US application is $45 and a 1997 UK visit visa is GBP 33, not the
     2026 sheet. If the fee currency has no rate in this year the engine falls back to the dollar figure rather than inventing one. */
  const era = consularVisaFor(spec, S.year);
  let feeLocal;
  try { feeLocal = Math.round(convertCurrency(era.feeAmount, era.feeCur, S.country, S.year)); }
  catch (e) { feeLocal = Math.round(convertCurrency(era.feeAmount, 'usa', S.country, S.year)); }
  const feeWord = S.year >= 2008 ? 'non-refundable biometric embassy fee' : 'non-refundable embassy fee';
  if (S.money.cash < feeLocal) {
    return { ok: false, msg: `Need ${formatMoney(feeLocal, S.country)} ${feeWord} ${MODELLED_MARK}.` };
  }
  /* The funds the desk sees are counted before its own fee leaves the
     account: exactly-enough money used to become short by the fee. */
  const liquidTotal = Math.max(0, S.money.cash) + Math.max(0, S.money.savings);
  walletMove(S, -feeLocal, `Embassy fee: ${era.label}`, 'visa');

  // Consular Officer Adjudication: Financial Solvency + Home Ties (Job / Uni / Enterprise / Real Estate / Spouse)
  const trip = consularTripFunds(S, spec);
  const reqBankLocal = trip.total;
  const hasHomeTies = !!(S.career.employed&&S.career.job) || getBusinesses(S).some(b=>b&&b.status!=='closed'&&!b.closed&&b.country===S.country) || !!S.education.university || S.housing.properties.some(p=>p.country===S.country) || S.relations.spouseIds.some(id=>S.people[id]?.alive&&S.people[id]?.residenceCountry===S.country);

  /* The sponsor's letter is part of the record: who signed it, what they earn, and what they promised. A refusal names the
     letter and the two numbers rather than saying the sponsor was weak. */
  /* v626 - ONE FUNDS TEST, TWO SOURCES. The trip's cost is met by the applicant's own money and by what a sponsor's letter
     is worth for this trip; the letter is not a separate wall in front of a man who already has the money. Home ties are
     the other test, and a refusal names which of the two failed and by how much. */
  let sponsorRecord = null, sponsorCover = 0;
  const shortOfTrip = Math.max(0, reqBankLocal - liquidTotal);
  /* v626 - A LETTER STANDS IN FOR MONEY HE DOES NOT HAVE. It is asked for only where his own money falls short of the trip:
     a man who can pay for it himself is not refused for the absence of a relative, which is not something he can fix by
     playing better. Where he is short, the letter is the thing doing the work, and it is required. */
  if (SPONSOR_ROUTES.has(spec.id) && shortOfTrip > 0) {
    const cands = sponsorCandidates(S, spec);
    if (!cands.length) {
      const why = `the trip needs ${formatMoney(reqBankLocal, S.country)} and you hold ${formatMoney(liquidTotal, S.country)}, so ${formatMoney(shortOfTrip, S.country)} is missing. This route takes a sponsor's letter for that, and nobody on your record is an adult with an income who could sign one`;
      return lodgeTourist(S, spec, era, feeLocal, appKey, why, null, false);
    }
    const valued = cands.map(sp => ({ sp, ...sponsorCoverIn(S, sp, trip) })).sort((a, b) => (b.ok ? b.amount : -1) - (a.ok ? a.amount : -1));
    const top = valued[0];
    if (!top.ok) {
      let fromName = String(top.from);
      try { fromName = getCountry(top.from)?.name || fromName; } catch (e) {}
      const why = `${top.sp.name}'s letter is in ${fromName} money and the desk has no rate to value it against this trip, so it cannot be counted. ${formatMoney(shortOfTrip, S.country)} is missing`;
      S.legal.visaSponsor = { name: top.sp.name, relationship: top.sp.relationship, incomeLocal: top.sp.incomeLocal, savingsLocal: top.sp.savingsLocal, currency: top.from, coversLocal: 0, year: S.year, visaId: spec.id, statement: 'will put you up and cover your costs during the stay' };
      return lodgeTourist(S, spec, era, feeLocal, appKey, why, S.legal.visaSponsor, false);
    }
    sponsorCover = top.amount;
    sponsorRecord = {
      name: top.sp.name, relationship: top.sp.relationship, incomeLocal: top.sp.incomeLocal,
      savingsLocal: top.sp.savingsLocal, currency: top.from, coversLocal: sponsorCover,
      year: S.year, visaId: spec.id,
      statement: 'will put you up and cover your costs during the stay'
    };
    S.legal.visaSponsor = sponsorRecord;
  }

  const fundsSeen = liquidTotal + sponsorCover;
  if (fundsSeen < reqBankLocal || (!hasHomeTies && S.player.age >= 22)) {
    const why = fundsSeen < reqBankLocal
      ? `the trip needs ${formatMoney(reqBankLocal, S.country)} the desk can see - a return fare and ${trip.days} days at the destination's daily rate. You hold ${formatMoney(liquidTotal, S.country)}${sponsorCover ? ` and ${sponsorRecord.name}'s letter covers ${formatMoney(sponsorCover, S.country)}` : ''}, so ${formatMoney(Math.max(0, reqBankLocal - fundsSeen), S.country)} is missing`
      : `nothing in ${countryNameInSentence(S.country)} to come back to. The desk looks for a job, a university place, property, a business or a spouse there`;
    return lodgeTourist(S, spec, era, feeLocal, appKey, why, sponsorRecord, false);
  }

  return lodgeTourist(S, spec, era, feeLocal, appKey, null, sponsorRecord, fundsSeen < reqBankLocal * 1.2);
}

function buildMonthlyGrace(S,q){const res=S.legal.residency;
        /* Weak8-B: go home or stay exposed was never the whole truth
           once grace ends. The lawyer route the inspection scene
           already prices is open before an inspection too: the same
           modelled fee, the same even chance, a win buying the
           same 60 days to legalise and a loss leaving the expired
           status exactly as it was. */
        const lawyerFee=Math.round(convertCurrency(2500,'usa',S.country,S.year));
        return {
        key: `grace_expired_${q.year}_${q.month}`,
        category: 'visa',
        title: `Visa Grace Period Expired (${q.year})`,
        text: `Your recorded grace period in ${countryNameInSentence(S.country)} has ended. Passport now records expired status. Inspection and return risks apply, not a statement of current local law. A lawyer can argue for a stay for ${formatMoney(lawyerFee,S.country)}: a win buys 60 days to legalise your status, and a loss leaves the expired status unchanged with the fee gone.`,
        choices: [
          {
            label: `Use return-home route to ${countryNameInSentence(S.homeCountry)}`,
            available: st => st.legal.travelBanInCountry!==st.country,
            effect: (st) => {
              returnToHomeCountry(st);
            }
          },
          {
            label: 'Remain for now · status unchanged',
            effect: (st) => {
              recordJournal(st, `Kept the current expired status in ${countryNameInSentence(st.country)}. No job or permit was granted.`, 'visa');
            }
          },
          {
            label: `Hire a lawyer to argue for a stay · ${formatMoney(lawyerFee,S.country)}`,
            available: st => st.money.cash>=lawyerFee,
            lockReason: () => `The lawyer is ${formatMoney(lawyerFee,S.country)} and you hold ${formatMoney(Math.max(0,Math.round(S.money.cash)),S.country)} in cash.`,
            effect: (st) => {
              walletMove(st,-lawyerFee,'Immigration lawyer, stay application','visa');
              st.legal.expiredStatusLawyer={country:st.country,year:st.year,month:st.month,fee:lawyerFee};
              if(chance(st,0.5)){
                st.legal.expiredStatusLawyer.outcome='stay_won';
                transitionResidency(st,'grace_period',{permitName:'Appeal Won (60-Day Grace)',graceMonthsLeft:2});
                recordJournal(st,`Your lawyer won a stay in ${countryNameInSentence(st.country)} for ${formatMoney(lawyerFee,st.country)}. You have 60 days to legalise your status.`,'visa');
              }else{
                st.legal.expiredStatusLawyer.outcome='refused';
                st.player.vitals.stress=clamp(st.player.vitals.stress+5);
                recordJournal(st,`Your lawyer argued for a stay in ${countryNameInSentence(st.country)} for ${formatMoney(lawyerFee,st.country)} and lost. Your status is still expired, and the fee is gone.`,'visa');
              }
            }
          }
        ]
      };}
function buildMonthlyRenewal(S,q){const res=S.legal.residency,kindNow=q.kind,permitNow=q.permitName,renewFee=q.fee,renewalKey=q.key;return {
          key: renewalKey,
          category: 'visa',
          // Title carries the year: a renewal every two years is a recurring
          // real event, and each one is a distinct dated event — the
          // per-title repeat cap must not swallow the 4th renewal of a life.
          title: `${permitNow} Renewal (${q.year})`,
          text: `Your ${permitNow} in ${countryNameInSentence(S.country)} has reached its expiry date. Renew it now for ${formatMoney(renewFee, S.country)} ${MODELLED_MARK}, let it lapse into the two-month grace period, or return to ${countryNameInSentence(S.homeCountry)} instead.${kindNow === 'gulf_iqama' ? ' Renewal depends on your sponsor agreeing to renew the Iqama.' : ''}`,
          choices: [
            {
              label: `Renew for ${formatMoney(renewFee, S.country)} ${MODELLED_MARK}`,
              available: st => st.money.cash >= renewFee,
              effect: (st) => {
                renewCurrentPermit(st);
              }
            },
            {
              label: 'Let it lapse · two-month grace',
              effect: (st) => {
                transitionResidency(st, 'grace_period', { permitName: `${permitNow} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
              }
            },
            /* Weak6-B: renew or lapse was never the whole truth at an
               expiry. Going home instead is the third real route, and
               it runs the same move-home wizard as the Passport tab,
               with its own preview and confirm before anything ends. */
            {
              label: `Return to ${countryNameInSentence(S.homeCountry)} instead of renewing`,
              available: st => st.country !== st.homeCountry && st.legal.travelBanInCountry !== st.country,
              lockReason: () => S.legal.travelBanInCountry === S.country ? 'A debt travel ban prevents departure until debts are settled.' : 'You are already in your home country.',
              effect: (st) => { returnToHomeCountry(st); }
            }
          ]
        };}

function grantCitizenship(S, country) {
  const cObj = getCountry(country);
  const law = naturalisationLawFor(country, S.year, S.month);
  /* Weak24-A: read the children preview before the parent's own
     citizenships change; the oath applies exactly what was previewed. */
  const kids = naturalisationChildrenPreview(S, country);
  /* Dual nationality law bites at the oath, not only in Germany before
     July 2024: the Netherlands, Japan, Singapore and India routes
     modelled here require giving the other citizenship up. */
  if (law.dual === 'renounce') {
    const renounced = S.legal.citizenships.filter(c => c !== country);
    S.legal.citizenships = [country];
    S.legal.passports = S.legal.passports.filter(p => p.country === country);
    if (renounced.length) {
      S.legal.renouncedCitizenships = [...(S.legal.renouncedCitizenships || []),
        ...renounced.map(c => ({ country: c, year: S.year, month: S.month, fee: 0, forNaturalisation: country }))];
      recordJournal(S, `You gave up ${renounced.map(c => getCountry(c).adjective).join(', ')} citizenship, as ${countryNameInSentence(country)} does not allow dual nationality on this route (modelled).`, 'visa');
    }
  } else if (!S.legal.citizenships.includes(country)) {
    S.legal.citizenships.push(country);
  }
  const passport = S.legal.passports.find(p => p.country === country);
  const validYrs = getCountry(country).passportValidityYears || 10;
  if (passport) Object.assign(passport, { issuedYear: S.year, expiresYear: S.year + validYrs, renewedYear: S.year });
  else S.legal.passports.push({ country, issuedYear: S.year, expiresYear: S.year + validYrs, renewedYear: S.year });
  transitionResidency(S, 'citizen', { permitName: `${cObj.adjective} Citizenship`, force: true });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 16);
  /* Weak24-A: minor children who live here gain the citizenship with
     the parent; in a renounce country they also give up the
     citizenship the parent gave up, and it is recorded on the child
     and in the journal — it used to happen silently, and the old
     citizenship stayed. The new citizenship is in hand first, so no
     child is ever left stateless. */
  for (const m of kids.minors) {
    if (!m.gained && !m.dropped.length) continue;
    const ch = S.people[m.id];
    if (!ch) continue;
    ch.citizenships = m.after.length ? [...m.after] : [country];
    if (ch.nationality && !ch.citizenships.includes(ch.nationality))
      ch.nationality = ch.citizenships[0];
    ch.citizenshipHistory = [...(ch.citizenshipHistory || []),
      { country, year: S.year, month: S.month, via: 'parent_naturalisation',
        gained: m.gained ? country : null, renounced: [...m.dropped] }];
    recordJournal(S, m.dropped.length
      ? `${m.name} gained ${cObj.adjective} citizenship with you and gave up ${adjList(m.dropped)} citizenship, as dual nationality is not allowed on this route (modelled).`
      : m.keeps.length
        ? `${m.name} gained ${cObj.adjective} citizenship with you and keeps ${adjList(m.keeps)} citizenship (modelled).`
        : `${m.name} gained ${cObj.adjective} citizenship with you (modelled).`, 'visa');
  }
  for (const a of kids.adults)
    recordJournal(S, `${a.name} is an adult, so your ${cObj.adjective} citizenship does not cover them; they apply on their own record (modelled).`, 'visa');
  delete S.legal.citizenshipCeremony;
  const cons = cObj.conscription;
  const duty = cons?.enabled && cons.citizenOnly && (cons.gender === 'all' || cons.gender === S.player?.gender)
    && (S.player?.age ?? 0) <= (cons.maxAge || 99)
    ? ` Military duty can now fall on you as a citizen here.` : '';
  const tax = country === 'usa'
    ? ' As a US citizen you file US taxes on worldwide income wherever you live (modelled).' : '';
  recordJournal(S, `You took the oath at the citizenship ceremony and received your ${cObj.adjective} passport. You can now vote in national elections in ${countryNameInSentence(country)} and enter and live there without a permit.${duty}${tax}`, 'milestone');
}
function decideCitizenshipApplication(S, app) {
  const cObj = getCountry(app.destCountry);
  /* Weak13-D: citizenship is decided for a resident. Moving away while
     the application waited still booked a ceremony in the old country. */
  if (S.country !== app.destCountry) {
    recordJournal(S, `Your ${cObj.adjective} citizenship application was refused: you no longer live in ${countryNameInSentence(app.destCountry)}. Residence there is the ground the application stood on.`, 'visa');
    recordVisaDecision(S, app, 'refused', 'you no longer live there');
    visaCooldown(S, 'citizenship', 1);
    return;
  }
  /* The grounds are checked again at the decision: a record, a lost
     language level or lost income since applying still refuses. */
  const lawNow = naturalisationLawFor(app.destCountry, S.year, S.month);
  if (S.legal.criminalRecord || (S.legal.jail?.monthsLeft || 0) > 0) {
    recordJournal(S, `Your ${cObj.adjective} citizenship application was refused: a criminal record bars naturalisation here on good-character grounds (modelled).`, 'visa');
    recordVisaDecision(S, app, 'refused', 'criminal record bars naturalisation');
    visaCooldown(S, 'citizenship', 6);
    return;
  }
  const langPts = languagePointsFor(S, lawNow.language.name);
  if (langPts < lawNow.language.points) {
    recordJournal(S, `Your ${cObj.adjective} citizenship application was refused: your recorded ${lawNow.language.name} is ${langPts}/100 and the route asks for ${lawNow.language.points}/100 (${lawNow.language.word}). Learn the language and apply again.`, 'visa');
    recordVisaDecision(S, app, 'refused', 'language level below the route requirement');
    visaCooldown(S, 'citizenship', 6);
    return;
  }
  if (lawNow.selfSupport && !selfSupporting(S)) {
    recordJournal(S, `Your ${cObj.adjective} citizenship application was refused: this route asks you to support yourself (modelled), and you have no job or business income on the record at the decision date.`, 'visa');
    recordVisaDecision(S, app, 'refused', 'no self-supporting income at the decision date');
    visaCooldown(S, 'citizenship', 6);
    return;
  }
  const smarts = S.player.smarts ?? 50;
  /* Weak7-D: a preparation course paid for before applying counts at
     this test, once, if it was for this country within two years. */
  const prep = S.legal.citizenshipTestPrep;
  const prepared = prep && prep.country === app.destCountry
    && visaMonthIndex(S) - (prep.year * 12 + prep.month) <= 24;
  if (prep && prep.country === app.destCountry) delete S.legal.citizenshipTestPrep;
  const passProb = Math.min(0.92, 0.35 + smarts / 200 + langPts / 500 + (prepared ? 0.15 : 0));
  if (!chance(S, passProb)) {
    S.player.vitals.stress = clamp(S.player.vitals.stress + 8);
    recordJournal(S, `Your ${cObj.adjective} citizenship application was refused: you did not pass the test. You can apply again in 6 months.`, 'visa');
    recordVisaDecision(S, app, 'refused', 'citizenship test not passed');
    visaCooldown(S, 'citizenship', 6);
    return;
  }
  S.legal.citizenshipCeremony = { country: app.destCountry, at: visaMonthIndex(S) + 1 };
  recordJournal(S, `You passed the ${cObj.adjective} citizenship test. Your ceremony is next month.`, 'visa'); recordVisaDecision(S, app, 'granted', 'citizenship test passed; ceremony next month');
}
function buildCitizenshipCeremony(S, q) {
  const cObj = getCountry(q.country);
  return {
    key: `citizenship_ceremony_${q.country}`,
    category: 'visa',
    title: `${cObj.adjective} Citizenship Ceremony`,
    text: `Your ceremony is today. You take the oath in front of the other new citizens, and your ${cObj.adjective} passport is issued. You may also ask for a later date, or decline the citizenship and withdraw the application; declining issues no passport and leaves your residence status unchanged.`,
    choices: [
      { label: 'Attend the ceremony and take the oath', effect: (st) => grantCitizenship(st, q.country) },
      { label: 'Ask for a later date', effect: (st) => {
          if (st.legal.citizenshipCeremony) st.legal.citizenshipCeremony.at = visaMonthIndex(st) + 2;
          recordJournal(st, 'You asked for a later citizenship ceremony date.', 'visa');
        } },
      /* Weak6-B: attend or postpone assumed the answer was yes.
         Declining is a real legal act with a real cost: the passed
         application is withdrawn, no passport is issued, and the
         offer only returns through a fresh application. */
      { label: `Decline ${cObj.adjective} citizenship and withdraw`, effect: (st) => {
          delete st.legal.citizenshipCeremony;
          st.legal.citizenshipDeclined = { country: q.country, year: st.year, month: st.month };
          recordJournal(st, `You declined ${cObj.adjective} citizenship at the ceremony and withdrew the application. No passport was issued, and your residence status is unchanged.`, 'visa');
        } }
    ]
  };
}

function buildMonthlyCitizenship(S,q){const res=S.legal.residency,cObj=getCountry(q.country),ce=citizenshipEligibility(S),citFee=ce.fee,prepFee=Math.round(citFee/2),prep=S.legal.citizenshipTestPrep,prepared=prep&&prep.country===q.country&&visaMonthIndex(S)-(prep.year*12+prep.month)<=24;return {
        key: `citizenship_offer_${q.year}`,
        category: 'visa',
        title: `Apply for ${cObj.adjective} Citizenship? (${q.year})`,
        text: `You have ${Math.floor((q.countedMonths ?? legalMonthsCounted(S).counted) / 12)} counted years of legal residence${(q.studentMonths ?? res.studentMonths) ? ' (student time counts half)' : ''}, ${ce.ok ? 'so you can apply' : 'so the residence years are met'}. The fee is ${formatMoney(citFee, S.country)} ${MODELLED_MARK}. You sit a test, wait about two months for the decision, and attend a ceremony if you pass. You can be refused. A preparation course first costs ${formatMoney(prepFee, S.country)} ${MODELLED_MARK}, puts the application off to next year, and makes passing more likely if you apply within two years.${ce.mustRenounce.length ? ` ${countryNameInSentence(q.country).replace(/^the /, 'The ')} does not allow dual nationality on this route (modelled): taking the oath means giving up ${ce.mustRenounce.map(c => getCountry(c).adjective).join(', ')} citizenship.` : ' You keep your other citizenship where you hold one (modelled).'}${ce.ok ? '' : ` Not yet: ${ce.reason}`}${!ce.ok && ce.languageRoute ? ` ${ce.languageRoute}` : ''} ${naturalisationChildrenSentence(S, q.country)}`,
        choices: [
          {
            label: `Apply now (${formatMoney(citFee, S.country)} ${MODELLED_MARK})`,
            available: st => citizenshipEligibility(st).ok && st.money.cash >= citFee,
            lockReason: () => citizenshipEligibility(S).reason || `The fee is ${formatMoney(citFee, S.country)} and you hold ${formatMoney(S.money.cash, S.country)} in cash.`,
            effect: (st) => { applyCitizenship(st); }
          },
          {
            label: 'Defer, stay a permanent resident for now',
            effect: (st) => {
              recordJournalCapped(st, `citizenship_deferred_${q.country}`, [`Deferred the ${cObj.adjective} citizenship application in ${st.year}. It will be offered again next year.`], 'visa', 3); /* weak22-on-main: census cap, deferring yearly must not print the same line for decades */
            }
          },
          /* Weak7-D: apply now or wait was not the whole choice. Paying
             to prepare trades money and a year for a better test. */
          {
            label: `Take a preparation course first · ${formatMoney(prepFee, S.country)}`,
            available: st => st.money.cash >= prepFee && !prepared,
            lockReason: () => prepared
              ? 'You already took a preparation course for this test within the last two years.'
              : `The preparation course is ${formatMoney(prepFee, S.country)} and you hold ${formatMoney(S.money.cash, S.country)} in cash.`,
            effect: (st) => {
              walletMove(st, -prepFee, `${cObj.adjective} citizenship test preparation course`, 'visa');
              st.legal.citizenshipTestPrep = { country: q.country, year: st.year, month: st.month, fee: prepFee };
              st.player.vitals.stress = clamp(st.player.vitals.stress + 2);
              recordJournal(st, `You paid ${formatMoney(prepFee, st.country)} for a ${cObj.adjective} citizenship test preparation course and put the application off to next year. The preparation counts if you apply within two years.`, 'visa');
            }
          }
        ]
      };}
export function buildMonthlyResidencyScene(S,q){
 const valid=st=>{const r=st.legal.residency;if(st.country!==q.country)return false;
 if(q.type==='grace')return r.kind==='undocumented'&&st.homeCountry===q.homeCountry;
 if(q.type==='renewal')return r.kind===q.kind&&r.expiresYear===q.expiresYear&&r.expiresMonth===q.expiresMonth&&permitRenewalQuote(st).ok&&permitRenewalQuote(st).fee===q.fee;
 if(q.type==='ceremony')return !!st.legal.citizenshipCeremony&&st.legal.citizenshipCeremony.country===q.country&&!st.legal.citizenships.includes(q.country);
 const rules=SKILLED_MIGRATION_RULES[q.country];return ['permanent_resident','work_visa','post_study_work','golden_visa','protection'].includes(r.kind)&&rules?.citizenshipNaturalization&&legalMonthsCounted(st).counted>=(rules.citizenshipYears||6)*12&&st.year===q.year&&!st.legal.citizenships.includes(q.country)&&!visaApps(st).some(a=>a.kind==='citizenship');};
 if(!valid(S))return null;
 const scene=q.type==='grace'?buildMonthlyGrace(S,q):q.type==='renewal'?buildMonthlyRenewal(S,q):q.type==='ceremony'?buildCitizenshipCeremony(S,q):buildMonthlyCitizenship(S,q);
 scene.monthlyResidencySnapshot=q;
 scene.choices=scene.choices.map(c=>({...c,available:st=>valid(st)&&(!c.available||c.available(st)),effect:st=>{if(!valid(st)||c.available&&!c.available(st))return;st.legal.residencyReplies??={};if(st.legal.residencyReplies[scene.key])return;const result=c.effect?.(st);if(result?.ok===false&&!result.refused)return result;st.legal.residencyReplies[scene.key]=true;return result;}}));
 return scene;
}
export function restoreMonthlyResidencyScene(S,saved){
 if(saved?.monthlyResidencySnapshot)return buildMonthlyResidencyScene(S,saved.monthlyResidencySnapshot);
 const r=S.legal.residency,key=saved?.key||'';let q;
 if(key===`renewal_${r.kind}_${r.expiresYear}_${r.expiresMonth}`){const price=permitRenewalQuote(S);if(price.ok)q={type:'renewal',country:S.country,kind:r.kind,permitName:r.permitName,fee:price.fee,expiresYear:r.expiresYear,expiresMonth:r.expiresMonth,key,year:S.year};}
 if(key===`citizenship_offer_${S.year}`)q={type:'citizenship',country:S.country,year:S.year,fee:Math.round(convertCurrency(1000,'usa',S.country,S.year)),legalYears:r.yearsInCountryLegally};
 if(key===`grace_expired_${S.year}_${S.month}`)q={type:'grace',country:S.country,homeCountry:S.homeCountry,year:S.year,month:S.month};
 return q?buildMonthlyResidencyScene(S,q):null;
}

export function restoreRelocationBusinessScene(S,saved){
 const pending=S.pendingRelocation;if(!pending)return null;
 const q=saved?.relocationBusinessSnapshot||(saved?.baseId?.startsWith('biz_relocate_')?{bizId:saved.baseId.slice(13),destCountry:pending.destCountry}:null);
 if(!q||q.destCountry!==pending.destCountry||!pending.remaining.includes(q.bizId))return null;
 const choice=buildRelocationBusinessChoices(S).find(c=>c.bizId===q.bizId);return choice?buildRelocationBusinessScene(S,choice):null;
}
