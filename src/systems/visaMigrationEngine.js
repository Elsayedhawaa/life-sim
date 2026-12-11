import {closePlayerLease} from './playerTenancy.js';
import {recordJobStart} from './deedRecords.js';
import {endTenancy} from './propertyLandlord.js';
import{recordCivilLoss}from './civilClaims.js';
import {studyAbroadQuote,studyAwardKey,abroadLanguageReady} from './studyAbroadPlanning.js';
import {chargeFamilyEducation} from './educationFunding.js';
/* ============================================================================
   World Life 2.0 — Passports, Visas, Study Abroad, Gulf Kafala & Migration
   Enforces passport validity, military travel clearance, debt travel bans,
   Sperrkonto/CAS/I-20/GIC rules, Gulf Iqama sponsorship, spouse consent, & PR.
   ========================================================================== */

import { rand, randInt, pick, chance, clamp } from '../core/rng.js';
import { buildSettleScene } from './commute.js';
import { recordJournal, recordJournalCapped, walletMove, moveBalance, queueScene, createPerson, getCoupleForSpouse, ensureExtendedState } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, unknownCountryStrict, warnUnknownCountryOnce } from '../data/countries.js';
import { convertCurrency, eraSalary, eraLocalCost } from '../data/economy.js';
import { getUniversitiesFor, CAREER_TRACKS } from '../data/institutions.js';
import {
  GULF_SPONSOR_ARCHETYPES,
  GULF_ENTRY_CHANNELS,
  STUDY_ABROAD_PIPELINES,
  SKILLED_MIGRATION_RULES
} from '../data/visasAndMarriage.js';
import { convertFinancesOnCountryMove } from './economyEngine.js';
import { payShape } from './payShape.js';
import { enrollInUniversity, findRealJobForPerson, employerCandidates } from './careerEducationEngine.js';
import { getBusinesses, buildRelocationBusinessChoices, applyRelocationBusinessDecision, restoreBusinessLocal, convertBusinessFiguresInPlace } from './businessLegacy.js';
import { emitFact, spawnWorkplaceCast, rememberDeed } from './soulEngine.js';
import { moveHouseholdWithPlayer } from './householdMove.js';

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

export function renewPassport(S, countryId = null) {
  const target = countryId || S.legal.passports[0]?.country || S.homeCountry;
  if (!S.legal.citizenships.includes(target)) return { ok: false, msg: 'Not a citizen of that country.' };

  if (target === 'egy' && !S.legal.military.travelPermitted) {
    return { ok: false, msg: 'Active military conscription blocks full passport renewal until discharge.' };
  }

  const cObj = getCountry(target);
  const feeLocal = Math.round(convertCurrency(145, 'usa', S.country, S.year));
  if (S.money.cash < feeLocal) return { ok: false, msg: `Need ${formatMoney(feeLocal, S.country)} for passport renewal fees.` };

  walletMove(S, -feeLocal, `Renewed ${cObj.adjective} passport`, 'visa');
  const existing = S.legal.passports.find(p => p.country === target);
  const validYrs = cObj.passportValidityYears || 10;
  if (existing) {
    existing.issuedYear = S.year;
    existing.expiresYear = S.year + validYrs;
    existing.renewedYear = S.year;
  } else {
    S.legal.passports.push({ country: target, issuedYear: S.year, expiresYear: S.year + validYrs, renewedYear: S.year });
  }

  recordJournal(
    S,
    `Renewed your ${cObj.adjective} passport${S.country !== target ? ` through the ${cObj.adjective} Consulate` : ''}, valid until ${S.year + validYrs}.`,
    'visa'
  );
  return { ok: true, msg: `Passport renewed until ${S.year + validYrs}!` };
}

export function checkCanCrossBorder(S) {
  if(S.pendingRelocation)return {ok:false,reason:'Finish the existing business relocation decisions before starting another departure.'};
  if (S.player.age < 18) return { ok: false, reason: 'Minors cannot migrate independently until age 18.' };
  if (!hasValidPassport(S)) return { ok: false, reason: 'Your passport is expired. Renew it on the Passport & World screen first.' };
  if (!S.legal.military.travelPermitted) {
    return { ok: false, reason: 'Military travel clearance is blocked while on active duty.' };
  }
  if (S.legal.travelBanInCountry === S.country) {
    return { ok: false, reason: `Court debt travel ban in ${countryNameInSentence(S.country)} blocks airport departure until arrears are cleared.` };
  }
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
const RESIDENCY_KINDS = ['citizen', 'work_visa', 'student_visa', 'post_study_work', 'gulf_iqama', 'golden_visa', 'permanent_resident', 'grace_period', 'undocumented'];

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
  if (opts.resetYears) res.yearsInCountryLegally = 0;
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
    recordJournal(S, `Residency status: ${fromLabel} → ${String(toKind).replace(/_/g, ' ')}${res.permitName ? ` (${res.permitName})` : ''}.`, 'visa');
  }
  return { ok: true, changed: true, from: fromKind, to: toKind };
}

/* ONE household-move policy (was: a different boolean at every call site):
   study abroad -> household stays; Gulf work -> household follows only with
   a multinational sponsor; skilled / golden / return-home -> follows. */
export function householdMovePolicy(routeKind, sponsorArchetype = null) {
  if (routeKind === 'study') return false;
  if (routeKind === 'gulf') return sponsorArchetype === 'multinational';
  return true; // skilled, golden, return
}

/* Execute an authentic international move (converting wallet, housing, job, and household) */
export function executeCountryRelocation(S, destCountry, residencyObj, moveHousehold = true, opts = {}) {
  const oldCountry = S.country;
  if (oldCountry === destCountry) return;

  const destObj = getCountry(destCountry);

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
      decided: {}
    };
    queueRelocationBusinessScene(S);
    return { deferred: true };
  }

  // These courses are full-time in-person routes, not portable remote credentials.
  if(S.education.university?.international&&S.education.university.country!==destCountry){
    const u=S.education.university;S.education.history??=[];S.education.history.push({kind:'withdrawn_move',name:u.name,majorLabel:u.majorLabel,year:S.year});S.education.university=null;S.education.stage='completed';recordJournal(S,`Left full-time study at ${u.name} when moving away. Paid tuition is not refunded.`,'education');
  }
  if(S.postgrad?.active?.international&&S.postgrad.active.country!==destCountry){const p=S.postgrad.active;S.postgrad.history??=[];S.postgrad.history.push({...p,status:'withdrawn_move',year:S.year});S.postgrad.active=null;recordJournal(S,`Left ${p.label} when moving away from its study country. Paid tuition is not refunded.`,'education');}
  const escrow=S.legal.blockedAccount;
  if(escrow&&escrow.country!==destCountry){
    const refund=Math.round(convertCurrency(escrow.balanceLocal||0,escrow.country,oldCountry,S.year));
    if(refund>0)walletMove(S,refund,'Released remaining maintenance escrow on departure','education');
    S.legal.blockedAccount=null;
  }
  closePlayerLease(S);
  convertFinancesOnCountryMove(S, oldCountry, destCountry);

  const oldCity = S.city;
  S.country = destCountry;
  S.city = destObj.cities[0];
  /* Moving into a home you already own there puts you in that home's
     city, not the capital: the household record follows the home. */
  const ownedThere = S.housing.properties.find(p => p.country === destCountry);
  if (ownedThere && ownedThere.city) S.city = ownedThere.city;
  if (!(S.sceneQueue || []).some(x => x && x.key === 'settle_choice')) queueScene(S, buildSettleScene(S)); /* v393: choose where to live */

  /* End local job unless the caller sets up the new job right after */
  S.career.employed = false;
  S.career.job = null;

  /* Residency status — the one state machine (D6) */
  S.legal.residency.country = destCountry;
  if (S.legal.citizenships.includes(destCountry)) {
    transitionResidency(S, 'citizen', { permitName: `${destObj.adjective} Citizenship`, sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null, familySponsored: true, resetYears: true, silent: true, force: true });
  } else {
    // force: a relocation always installs the NEW permit's details, even
    // when the kind is unchanged (e.g. work visa in a new country).
    transitionResidency(S, residencyObj.kind, { ...residencyObj, resetYears: true, silent: true, force: true });
  }

  /* The household moves by the one record-driven rule (householdMove.js):
     spouse, live-in partner and the children who live with you follow
     when this route moves the household; everyone else stays with the
     reason written on their record. This runs whether or not there is
     a spouse, so a single parent's children are not left behind. */
  const household = moveHouseholdWithPlayer(S, {
    fromCountry: oldCountry, fromCity: oldCity,
    toCountry: destCountry, toCity: S.city, moveHousehold
  });
  for (const { person } of household.moved) {
    /* A moved adult gets a REAL job in their field at a real company in
       the new country — never a converted figure (v86.62 correction).
       A family-business post is the exception: that record already
       says where the work is. */
    if (person.age >= 18 && person.career && !person.career.businessEmployeeId &&
        (person.career.monthlyIncomeNative > 0 || person.career.employed)) {
      findRealJobForPerson(S, person, destCountry);
    }
  }
  if (!moveHousehold) {
    for (const { person, kind, reason } of household.stayed) {
      if (kind === 'spouse' && reason === 'household stayed behind on this move') {
        rememberDeed(S, person, 'moved_away', `Relocated to ${countryNameInSentence(destObj.name)} solo while household stayed in ${countryNameInSentence(person.residenceCountry)}.`, {
          affection: -4, resentment: 8
        });
      }
    }
  }

  /* Set initial rented apartment in new country (unless citizen returning to family/owned property) */
  if (ownedThere) {
    if(ownedThere.landlord?.tenant)endTenancy(S,ownedThere,'owner returned from abroad');
    ownedThere.rentedOut = false;
    S.housing.mode = 'owned';
    S.housing.currentHomeId = ownedThere.id;
    S.housing.currentHomeName = ownedThere.name;
    S.housing.monthlyRent = 0;
  } else if (destCountry === S.homeCountry && S.player.age < 26 && household.moved.length === 0) {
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
    ? `It makes about ${formatMoney(choice.monthlyProfit, choice.currency)} a month after costs.`
    : `It currently LOSES about ${formatMoney(-choice.monthlyProfit, choice.currency)} a month.`;
  return {
    key: `biz_relocate_${choice.bizId}_${S.year}_${S.month}`,
    baseId: `biz_relocate_${choice.bizId}`,
    relocationBusinessSnapshot:{bizId:choice.bizId,destCountry:pending.destCountry},
    maxPerLife: 99,
    category: 'visa',
    title: `Before you move: decide about ${choice.name}`,
    text: `${pending.reason ? pending.reason + ' ' : ''}Before the move to ${destObj.name}, decide what happens to ${choice.name}${total>1?` (business ${total-remaining+1} of ${total})`:''}. ${choice.name} stays in ${originObj.name}. ${profitLine} Keep it and a manager runs it for ${formatMoney(choice.remoteManagerWage,choice.currency)}/month. You keep 70% of revenue and its reputation slips. Sell or close it and you stop owning it${choice.staffCount>0?`; ${choice.staffCount} staff lose their jobs on closure`:''}.`,
    choices: [
      {
        label: `Keep ${choice.name}, manage it from abroad (70% revenue, ${formatMoney(choice.remoteManagerWage, choice.currency)}/mo manager)`,
        effect: (st) => { recordRelocationBusinessDecision(st, choice.bizId, 'keep'); }
      },
      {
        label: `Sell ${choice.name} for about ${formatMoney(choice.valuation, choice.currency)}`,
        effect: (st) => { recordRelocationBusinessDecision(st, choice.bizId, 'sell'); }
      },
      {
        label: `Close ${choice.name}, ${formatMoney(choice.salvage, choice.currency)} salvage`,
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
      st.legal.entryBanReasons[snap.country] = 'deportation after a failed appeal';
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
    text: `An immigration inspection found your expired ${cObj.adjective} permit. Overstaying in ${cObj.name} means removal back to ${homeObj.name}. You can leave on your own terms now, or hire a lawyer (${formatMoney(lawyerFee, cObj.currency || S.currency)}) to argue your case, if the appeal fails you are deported and banned from re-entering ${cObj.name} for 5 years.`,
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
  executeCountryRelocation(S, pending.destCountry, pending.residencyObj, pending.moveHousehold, { businessDecisionsDone: true });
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
    if (after.sponsorArchId !== 'ghost') {
      const track = CAREER_TRACKS[after.trackId];
      S.career.employed = true;
      S.career.job = {
        employer: after.sponsorEmployer,
        title: (track.rungs[Math.min(3, Math.floor((S.career.yearsExperience || 0) / 3))] || track.rungs[0]).title,
        track: after.trackId,
        level: (track.rungs[Math.min(3, Math.floor((S.career.yearsExperience || 0) / 3))] || track.rungs[0]).level,
        monthlyGross: after.monthlyGross,
        startYear: S.year,
        monthsInRole: 0,
        performance: 70,
        workMode: 'normal',
        bossId: null
      };
      recordJobStart(S, S.career.job);
      const { boss } = spawnWorkplaceCast(S, after.sponsorEmployer, after.trackId, after.monthlyGross);
      S.career.job.bossId = boss.id;
      emitFact(S, 'INCOME_SURGE', { employer: after.sponsorEmployer, monthlyGross: after.monthlyGross });
      recordJournal(
        S,
        `Landed in ${S.city}, ${getCountry(after.destCountry).name} sponsored by ${after.sponsorEmployer} (${GULF_SPONSOR_ARCHETYPES[after.sponsorArchId].label}) as ${S.career.job.title} at ${formatMoney(after.monthlyGross, after.destCountry)}/mo tax-free!`,
        'visa'
      );
    } else {
      recordJournal(
        S,
        `Arrived in ${S.city}, ${getCountry(after.destCountry).name} on a "Free Visa" under ${after.sponsorEmployer}. No guaranteed salary, find a real legal employer quickly before labour inspections catch up!`,
        'visa'
      );
    }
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
export function grantGameGraduatePermit(S,level='bachelor',majorId='cs'){
 if(S.legal.residency.kind!=='student_visa')return;
 const pipe=STUDY_ABROAD_PIPELINES[S.country];
 let months=pipe?.postStudyMonths||12;
 if(S.country==='gbr')months=level==='phd'?36:S.year>=2027?18:24;
 if(S.country==='usa')months=['cs','engineering'].includes(majorId)?36:12;
 const expiry=S.year*12+S.month-1+months;
 transitionResidency(S,'post_study_work',{permitName:pipe?.postStudyVisaName||'Post-study work permit',expiresYear:Math.floor(expiry/12),expiresMonth:expiry%12+1,force:true});
 recordJournal(S,'Your post-study work permit has started. Check the rules on who can take it up and what work it allows.','visa');
}
export function applyOverseasScholarship(S,dest,level='bachelor'){
  if(!['bachelor','masters','phd'].includes(level))return {ok:false,msg:'Choose a study level.'};
  const q=studyAbroadQuote(S,dest,{level});
  if(!q.uni||dest===S.country||S.player.age<18||!['graduated_high','completed'].includes(S.education.stage)||S.education.university||S.postgrad?.active)return {ok:false,msg:'Finish your current school/course and choose a different destination first.'};
  if(level!=='bachelor'&&!S.education.degrees.length)return {ok:false,msg:'A first degree is required.'};
  if(level==='phd'&&!S.postgrad?.completed?.some(p=>p.tier==='masters_mba'))return {ok:false,msg:'A master’s credential is required.'};
  if(!abroadLanguageReady(S))return {ok:false,msg:'A recorded English qualification is required.'};
  if((S.education.highSchoolScore??0)<85||S.player.vitals.smarts<75)return {ok:false,msg:'Award requires85+secondary marks and75+smarts.'};
  const key=studyAwardKey(S,dest,level);S.education.studyAwards??={};
  if(S.education.studyAwards[key])return {ok:false,msg:'Already reviewed this country/level award this year.'};
  const awarded=chance(S,.35);S.education.studyAwards[key]={awarded,year:S.year,dest,level};
  recordJournal(S,`Overseas tuition award (${dest}, ${level}): ${awarded?'awarded':'not awarded'}. Living costs and travel are not covered.`,'education');
  return {ok:awarded,msg:awarded?'Full tuition award won for this destination and level this year. Travel and living costs remain yours.':'Not awarded. You can try again next year or fund the course yourself.'};
}
function finishStudyAbroad(S,q){
  // Keep pre-upgrade saved business-deferred undergraduate moves recoverable.
  if(!q.dest&&q.destCountry){
    const uni=getUniversitiesFor(q.destCountry,S.year).find(u=>u.id===q.uniId)||getUniversitiesFor(q.destCountry,S.year)[0];
    if(!uni)return;
    enrollInUniversity(S,uni,q.majorId||'cs',q.scholarshipPct||0);
    if(S.education.university)Object.assign(S.education.university,{prepaidMonths:6,international:true,elapsedMonths:0,fundingSource:'self'});
    if(q.blockedDest>0)S.legal.blockedAccount={kind:q.blockedKind||'Legacy study escrow',country:q.destCountry,balanceLocal:q.blockedDest,balanceInPlayerLocal:q.blockedDest,monthlyReleaseLocal:Math.round(q.blockedDest/12)};
    recordJournal(S,'Completed a previously funded study move from an older save. Its original deposit is credited for6months; new international budgets apply to new applications only.','education');return;
  }
  if(q.blockedDest>0)S.legal.blockedAccount={kind:'Study maintenance escrow',country:q.dest,balanceLocal:q.blockedDest,balanceInPlayerLocal:q.blockedDest,monthlyReleaseLocal:Math.round(q.blockedDest/12)};
  if(q.level==='bachelor'){
    const uni=getUniversitiesFor(q.dest,S.year).find(u=>u.id===q.uniId);
    enrollInUniversity(S,uni,q.majorId,q.scholarshipPct);
    Object.assign(S.education.university,{annualTuition:q.annualDest,fundingSource:q.funding==='parents'?'family':q.funding,international:true,prepaidMonths:12,elapsedMonths:0,familyMonthsRemaining:12,scholarshipPct:q.scholarshipPct});
  }else{
    S.postgrad??={active:null,completed:[]};
    S.postgrad.active={tier:q.level==='phd'?'fellowship_phd':'masters_mba',label:`${q.level==='phd'?'PhD':"Master's"} in ${q.majorLabel} · ${q.uniName}`,monthsLeft:q.years*12,totalMonths:q.years*12,feePaid:q.tuitionDest,country:q.dest,international:true,uniId:q.uniId,majorId:q.majorId};
  }
  recordJournal(S,`Started overseas ${q.level} study at ${q.uniName}. International tuition funded via ${q.funding}; no living stipend. ${q.citizen?'Destination citizenship retained; no student visa required.':'Student residence is temporary, not permanent residency.'}`,'education');
}
export function applyStudyAbroad(S,destCountry,majorId='cs',opts={}){
  const q=studyAbroadQuote(S,destCountry,{...opts,majorId});
  if(!q.ok)return {ok:false,msg:q.reason};
  const border=checkCanCrossBorder(S);if(!border.ok)return {ok:false,msg:border.reason};
  if(q.funding==='parents'){
    if(!chargeFamilyEducation(S,q.totalPlayer))return {ok:false,msg:'Parent savings changed.'};
  }else{
    const pull=Math.max(0,q.totalPlayer-S.money.cash);
    if(pull){moveBalance(S,'savings',-pull,'Study abroad savings withdrawal','bank');walletMove(S,pull,'Study abroad savings withdrawal','bank');}
    walletMove(S,-q.totalPlayer,'International tuition, maintenance escrow and estimated relocation budget','education');
  }
  const after={kind:'study',...q,uniId:q.uni.id,uniName:q.uni.name};delete after.uni;
  const months=q.years*12+3,expiry=S.year*12+S.month-1+months;
  const moved=executeCountryRelocation(S,destCountry,{kind:q.citizen?'citizen':'student_visa',permitName:q.citizen?'Citizenship · no student visa':q.visaName,sponsorName:q.uni.name,expiresYear:Math.floor(expiry/12),expiresMonth:expiry%12+1,familySponsored:false},householdMovePolicy('study'),{after});
  if(moved?.deferred)return {ok:true,deferred:true,msg:'Student route accepted. Resolve your business move before departure; tuition and relocation funds are reserved.'};
  finishStudyAbroad(S,after);
  return {ok:true,msg:`Moved to ${countryNameInSentence(destCountry)} for ${q.level} study. Tuition paid ${q.level==='bachelor'?'for12months':'for the full course'}; living costs continue monthly. This is simplified, not a real visa decision.`};
}

/* ============================================================================
   2. GULF KAFALA / SPONSORSHIP WORK MIGRATION (SAUDI & UAE)
   ========================================================================== */
export function applyGulfWorkChannel(S, destCountry, channelId) {
  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  if (!['sau', 'uae'].includes(destCountry)) return { ok: false, msg: 'Invalid Gulf destination.' };
  if (destCountry === S.country) return { ok: false, msg: 'You are already in this country.' };

  const ch = GULF_ENTRY_CHANNELS.find(c => c.id === channelId);
  if (!ch) return { ok: false, msg: 'Channel not found.' };

  if (ch.reqDegree && S.education.degrees.length === 0) {
    return { ok: false, msg: `${ch.label} requires a university degree.` };
  }
  if (ch.reqEmployed && !S.career.employed) {
    return { ok: false, msg: `${ch.label} requires active employment.` };
  }
  if ((S.career.yearsExperience || 0) < (ch.minExpYears || 0)) {
    return { ok: false, msg: `Requires ${ch.minExpYears}+ years of work experience.` };
  }

  /* Deterministic licence refusal comes BEFORE any fee is taken: it used
     to sit after the commission and the success roll, so a doctor without
     clearance paid for a contract the desk then refused on sight. */
  /* Medical / Engineering Board Check for Direct Specialist Gulf Hiring (2018+) */
  const degCheck = S.education.degrees[0];
  if (degCheck === 'medicine' && S.year >= 2018) {
    if (destCountry === 'sau' && !(S.credentials?.licenses || []).includes('lic_sau_scfhs')) {
      return { ok: false, msg: 'Saudi hospitals require SCFHS SMLE & DataFlow clearance first. Sit it on the Education tab (Languages & Licensing Boards)!' };
    }
    if (destCountry === 'uae' && !['lic_uae_dha', 'lic_uk_plab', 'lic_us_usmle'].some(l => (S.credentials?.licenses || []).includes(l))) {
      return { ok: false, msg: 'UAE hospitals require DHA/MOHAP license (or UK GMC / US USMLE Tier-1 exemption) first!' };
    }
  }

  const feeLocal = Math.round(convertCurrency(ch.upfrontFeeUsd2026, 'usa', S.country, S.year));
  const flightLocal = Math.round(convertCurrency(480, 'usa', S.country, S.year));
  if (S.money.cash < feeLocal + flightLocal) {
    return { ok: false, msg: `Need ${formatMoney(feeLocal + flightLocal, S.country)} for ${feeLocal > 0 ? 'commission + ' : ''}travel.` };
  }

  if (feeLocal > 0) {
    walletMove(S, -feeLocal, `${ch.label} fee (${getCountry(destCountry).name})`, 'visa');
  }

  /* Agency / Free-Visa Broker Scam Realism! */
  if (ch.scamRisk > 0 && chance(S, ch.scamRisk)) {
    recordCivilLoss(S,'broker_fraud',feeLocal,'visa broker',{traceable:true,defendantName:ch.label});
    S.player.vitals.stress = clamp(S.player.vitals.stress + 18);
    S.player.vitals.happiness = clamp(S.player.vitals.happiness - 14);
    recordJournal(
      S,
      `The ${ch.label.toLowerCase()} disappeared with your ${formatMoney(feeLocal, S.country)} commission. The promised visa number never existed in the ministry portal.`,
      'visa'
    );
    return { ok: false, msg: `Broker scam! Lost ${formatMoney(feeLocal, S.country)} commission.` };
  }

  const skillBonus = (S.education.degrees.length ? 0.12 : 0) + Math.min(0.18, (S.career.yearsExperience || 0) * 0.03);
  if (!chance(S, Math.min(0.92, ch.baseSuccess + skillBonus))) {
    recordJournal(S, `Your ${getCountry(destCountry).name} application via ${ch.label} didn’t result in a contract offer this round.`, 'career');
    return { ok: false, msg: 'No contract offer secured this time.' };
  }

  walletMove(S, -flightLocal, `One-way flight & medical attestation to ${countryNameInSentence(destCountry)}`, 'visa');

  const sponsorArchId = pick(S, ch.sponsors);
  const destObj = getCountry(destCountry);
  const deg = S.education.degrees[0];
  const trackId = deg === 'medicine' ? 'medicine' : deg === 'engineering' ? 'engineering' : deg === 'cs' ? 'software' : deg === 'business' ? 'finance' : deg === 'pharmacy' ? 'pharma' : 'trades';
  const track = CAREER_TRACKS[trackId];
  const employers = employerCandidates(destCountry, S.year, trackId, track.industry); /* Phase 6 era-gated sponsor */
  const sponsorEmployer = sponsorArchId === 'ghost' ? 'Al-Noor Paper Trading Est.' : (pick(S, employers) || 'Local sponsor employer');

  /* Decide whether the household moves immediately or stays until
     settled. The policy alone decides: a single parent's children move
     on the same terms as a spouse would. */
  const moveFamilyNow = householdMovePolicy('gulf', sponsorArchId);

  /* v2.11 W4: pay is computed BEFORE the move so the 'gulf' continuation
     can set up the same job after a deferred move. */
  const gulfExpLvl = Math.min(3, Math.floor((S.career.yearsExperience || 0) / 3));
  const gulfRung = track.rungs[gulfExpLvl] || track.rungs[0];
  const gulfBaseEntry = eraSalary(destObj.annualSalaryTiers2026.entry / 12, destCountry, S.year);
  const gulfMonthlyGross = Math.round(gulfBaseEntry * payShape(destCountry, trackId, track.payMult, gulfRung.mult) * ch.salaryMult);

  const moved = executeCountryRelocation(S, destCountry, {
    kind: 'gulf_iqama',
    permitName: destCountry === 'sau' ? 'Saudi Work Iqama' : 'UAE Employment Residence Visa',
    sponsorName: sponsorEmployer,
    sponsorArchetype: sponsorArchId,
    expiresYear: S.year + 2,
    expiresMonth: S.month,
    familySponsored: moveFamilyNow
  }, moveFamilyNow, {
    after: { kind: 'gulf', destCountry, sponsorArchId, sponsorEmployer, trackId, monthlyGross: gulfMonthlyGross }
  });
  if (moved && moved.deferred) {
    return { ok: true, deferred: true, msg: `Your ${getCountry(destCountry).name} contract is ready, but first decide what happens to ${businessCountWord(S)} before you move.` };
  }

  if (sponsorArchId !== 'ghost') {
    const expLvl = gulfExpLvl;
    const rung = gulfRung;
    const baseEntry = gulfBaseEntry;
    const monthlyGross = gulfMonthlyGross;

    S.career.employed = true;
    S.career.job = {
      employer: sponsorEmployer,
      title: rung.title,
      track: trackId,
      level: rung.level,
      monthlyGross,
      startYear: S.year,
      monthsInRole: 0,
      performance: 70,
      workMode: 'normal',
      bossId: null
    };
    recordJobStart(S, S.career.job);
    const { boss } = spawnWorkplaceCast(S, sponsorEmployer, trackId, monthlyGross);
    S.career.job.bossId = boss.id;
    emitFact(S, 'INCOME_SURGE', { employer: sponsorEmployer, monthlyGross });
    recordJournal(
      S,
      `Landed in ${S.city}, ${destObj.name} sponsored by ${sponsorEmployer} (${GULF_SPONSOR_ARCHETYPES[sponsorArchId].label}) as ${rung.title} at ${formatMoney(monthlyGross, destCountry)}/mo tax-free!`,
      'visa'
    );
  } else {
    recordJournal(
      S,
      `Arrived in ${S.city}, ${destObj.name} on a "Free Visa" under ${sponsorEmployer}. No guaranteed salary, find a real legal employer quickly before labour inspections catch up!`,
      'visa'
    );
  }

  return { ok: true, msg: `Relocated to ${destObj.name}!` };
}

/* ============================================================================
   3. DIRECT SKILLED WORK VISA TO WESTERN / GLOBAL HUBS & RETURN HOME
   ========================================================================== */
export function applyDirectSkilledVisa(S, destCountry) {
  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  if (destCountry === S.country) return { ok: false, msg: 'Already residing here.' };
  if (['sau', 'uae'].includes(destCountry)) {
    return applyGulfWorkChannel(S, destCountry, 'direct_portal');
  }
  if (!SKILLED_MIGRATION_RULES[destCountry]) return { ok: false, msg: 'No skilled route is recorded for that destination.' };

  if (S.education.degrees.length === 0 || (S.career.yearsExperience || 0) < 2) {
    return { ok: false, msg: `Overseas skilled sponsorship to ${countryNameInSentence(destCountry)} requires a university degree + at least 2 years experience.` };
  }

  const feePlayer = Math.round(convertCurrency(1400, 'usa', S.country, S.year));
  const relocationReserve = Math.round(convertCurrency(3500, 'usa', S.country, S.year));
  if (S.money.cash < feePlayer + relocationReserve) {
    return { ok: false, msg: `Need ${formatMoney(feePlayer + relocationReserve, S.country)} for visa fees, flight & initial deposit.` };
  }

  const deg = S.education.degrees[0];
  const trackId = deg === 'medicine' ? 'medicine' : deg === 'engineering' ? 'engineering' : deg === 'cs' ? 'software' : deg === 'business' ? 'finance' : 'pharma';
  const track = CAREER_TRACKS[trackId];

  /* Authentic Foreign Medical Board Gate before Direct Hospital Sponsorship */
  if (trackId === 'medicine') {
    const lics = S.credentials?.licenses || [];
    if (destCountry === 'gbr' && !lics.includes('lic_uk_plab')) {
      return { ok: false, msg: 'UK NHS sponsorship requires passing GMC PLAB / UKMLA first. Sit it on the Education tab (Languages & Licensing Boards)!' };
    }
    if (destCountry === 'usa' && !lics.includes('lic_us_usmle')) {
      return { ok: false, msg: 'US hospital residency/sponsorship requires passing USMLE Steps 1–3 first!' };
    }
    if (destCountry === 'deu' && !lics.includes('lic_deu_approbation')) {
      return { ok: false, msg: 'German hospital sponsorship requires Fachsprachprüfung C1 + Approbation first!' };
    }
  }

  /* Enforce UK April 2024 / July 2025 £38,700 -> £41,700 Skilled Worker Threshold! */
  const destObjPre = getCountry(destCountry);
  const expLvlPre = Math.min(2, Math.floor((S.career.yearsExperience || 0) / 3));
  const rungPre = track.rungs[expLvlPre] || track.rungs[0];
  const estAnnualDest = eraSalary(destObjPre.annualSalaryTiers2026.entry, destCountry, S.year) * payShape(destCountry, trackId, track.payMult, rungPre.mult);
  if (destCountry === 'gbr' && S.year >= 2024) {
    const discounted = S.player.age < 26 || ['medicine', 'pharma'].includes(trackId);
    const minGbp = eraSalary(discounted ? 30960 : (S.year >= 2025 ? 41700 : 38700), 'gbr', S.year);
    if (estAnnualDest < minGbp) {
      return {
        ok: false,
        msg: `UK Home Office Skilled Worker rule (${S.year}) requires >= ${formatMoney(minGbp, 'gbr')}/yr${discounted ? ' (New Entrant/NHS scale)' : ''}, build more seniority first!`
      };
    }
  }

  const successProb = Math.min(0.78, 0.18 + track.visaDemand * 0.35 + Math.min(0.2, S.career.yearsExperience * 0.03));

  if (!chance(S, successProb)) {
    recordJournal(S, `Applied to overseas sponsors in ${countryNameInSentence(destCountry)}, but employers favored local candidates this cycle.`, 'career');
    return { ok: false, msg: `No overseas visa sponsor matched this month. Try again or build seniority.` };
  }

  const destObj = getCountry(destCountry);
  const rules = SKILLED_MIGRATION_RULES[destCountry];
  const employers = employerCandidates(destCountry, S.year, trackId, track.industry); /* Phase 6 era-gated sponsor */
  if (!employers.length) return { ok: false, msg: `No sponsor in ${countryNameInSentence(destCountry)} is hiring in your field in ${S.year}.` };
  const sponsorEmployer = pick(S, employers);
  walletMove(S, -(feePlayer + Math.round(relocationReserve * 0.45)), `Visa & international relocation to ${countryNameInSentence(destCountry)}`, 'visa');

  /* v2.11 W4: pay is computed BEFORE the move so the 'skilled'
     continuation can set up the same job after a deferred move. */
  const skilledExpLvl = Math.min(2, Math.floor((S.career.yearsExperience || 0) / 3));
  const skilledRung = track.rungs[skilledExpLvl] || track.rungs[0];
  const skilledBaseEntry = eraSalary(destObj.annualSalaryTiers2026.entry / 12, destCountry, S.year);
  const skilledMonthlyGross = Math.round(skilledBaseEntry * payShape(destCountry, trackId, track.payMult, skilledRung.mult));

  const moved = executeCountryRelocation(S, destCountry, {
    kind: 'work_visa',
    permitName: rules.workVisaName,
    sponsorName: sponsorEmployer,
    sponsorArchetype: null,
    expiresYear: S.year + 3,
    expiresMonth: S.month,
    familySponsored: true
  }, householdMovePolicy('skilled'), {
    after: { kind: 'skilled', destCountry, sponsorEmployer, trackId, monthlyGross: skilledMonthlyGross, workVisaName: rules.workVisaName }
  });
  if (moved && moved.deferred) {
    return { ok: true, deferred: true, msg: `Your ${getCountry(destCountry).name} sponsorship is ready, but first decide what happens to ${businessCountWord(S)} before you move.` };
  }

  const expLvl = skilledExpLvl;
  const rung = skilledRung;
  const baseEntry = skilledBaseEntry;
  const monthlyGross = skilledMonthlyGross;

  S.career.employed = true;
  S.career.job = {
    employer: sponsorEmployer,
    title: rung.title,
    track: trackId,
    level: rung.level,
    monthlyGross,
    startYear: S.year,
    monthsInRole: 0,
    performance: 72,
    workMode: 'normal',
    bossId: null
  };
  recordJobStart(S, S.career.job);
  const { boss } = spawnWorkplaceCast(S, sponsorEmployer, trackId, monthlyGross);
  S.career.job.bossId = boss.id;

  recordJournal(
    S,
    `Sponsored by ${sponsorEmployer} on a ${rules.workVisaName}! Relocated to ${S.city}, ${destObj.name} earning ${formatMoney(monthlyGross, destCountry)}/mo gross.`,
    'visa'
  );
  return { ok: true, msg: `Moved to ${destObj.name} with ${sponsorEmployer}!` };
}

/* 4. DIRECT SAUDI IQAMA MUMAYAZA (800k / 100k SAR) & UAE 2M AED INVESTOR GOLDEN VISA */
export function premiumResidencyQuote(S,destCountry=S.country,tier='permanent'){
 if(S.year<2019||!['sau','uae'].includes(destCountry)||!['annual','permanent'].includes(tier))return{ok:false,msg:'This residency route is not open to you.'};
 if(S.legal.citizenships.includes(destCountry)||S.legal.residency.kind==='golden_visa'&&S.country===destCountry)return{ok:false,msg:'Already holds this status.'};
 const fee=destCountry==='sau'?Math.round(convertCurrency(eraLocalCost(tier==='annual'?100000:800000,'sau',S.year),'sau',S.country,S.year)):Math.round(convertCurrency(1250,'usa',S.country,S.year));
 const capital=destCountry==='uae'?Math.round(convertCurrency(eraLocalCost(2000000,'uae',S.year),'uae',S.country,S.year)):0;
 return{ok:true,fee,capital,eligible:S.money.cash>=fee&&S.money.cash+S.money.savings-fee>=capital,destCountry,tier};
}
export function applyPremiumOrGoldenResidency(S, destCountry, tier = 'permanent') {
  const quote=premiumResidencyQuote(S,destCountry,tier);if(!quote.ok)return quote;if(!quote.eligible)return{ok:false,msg:'Insufficient fee/capital after fees under the rules used here.'};
  if (S.year < 2019) return { ok: false, msg: 'Gulf Golden & Premium Residency programs launched in 2019.' };
  if (S.country !== destCountry) {
    const border = checkCanCrossBorder(S);
    if (!border.ok) return { ok: false, msg: border.reason };
  }
  if (S.legal.citizenships.includes(destCountry)) return { ok: false, msg: 'You are already a citizen!' };

  if (destCountry === 'sau') {
    const feeSar = eraLocalCost(tier === 'annual' ? 100000 : 800000, 'sau', S.year);
    const feePlayer = Math.round(convertCurrency(feeSar, 'sau', S.country, S.year));
    if (S.money.cash < feePlayer) {
      return { ok: false, msg: `Need ${formatMoney(feePlayer, S.country)} (${formatMoney(feeSar, 'sau')}) for Saudi Iqama Mumayaza.` };
    }
    walletMove(S, -feePlayer, `Saudi Premium Residency (${tier === 'annual' ? '1-Yr Renewable' : 'Permanent'})`, 'visa');
    const permitLabel = tier === 'annual'
      ? 'Saudi Premium Residency (1-Year Iqama Mumayaza)'
      : 'Permanent Saudi Premium Residency (Iqama Mumayaza)';
    if (S.country !== 'sau') {
      /* v2.11 W4: the journal line below runs only once the move completes
         (inline now, or from the 'golden' continuation). */
      const moved = executeCountryRelocation(S, 'sau', {
        kind: 'golden_visa',
        permitName: permitLabel,
        sponsorName: null,
        expiresYear: tier === 'annual' ? S.year + 1 : null,
        familySponsored: true
      }, householdMovePolicy('golden'), {
        after: { kind: 'golden', journalText: `Granted ${permitLabel}, full freedom to live, own property, run businesses, and sponsor family in Saudi Arabia without a kafeel!` }
      });
      if (moved && moved.deferred) {
        return { ok: true, deferred: true, msg: `Your ${permitLabel} is granted, but first decide what happens to ${businessCountWord(S)} before you move.` };
      }
    } else {
      transitionResidency(S, 'golden_visa', { permitName: permitLabel, sponsorName: null, sponsorArchetype: null, expiresYear: tier === 'annual' ? S.year + 1 : null, familySponsored: true, force: true });
    }
    recordJournal(S, `Granted ${permitLabel}, full freedom to live, own property, run businesses, and sponsor family in Saudi Arabia without a kafeel!`, 'milestone');
    return { ok: true, msg: `Granted ${permitLabel}!` };
  }

  if (destCountry === 'uae') {
    const depAed = eraLocalCost(2000000, 'uae', S.year);
    const depPlayer = Math.round(convertCurrency(depAed, 'uae', S.country, S.year));
    if ((S.money.cash + S.money.savings) < depPlayer) {
      return { ok: false, msg: `UAE Investor 10-Year Golden Visa requires ${formatMoney(depPlayer, S.country)} (${formatMoney(depAed, 'uae')}) in bank deposit/capital (or buy 2M AED real estate!).` };
    }
    const adminFee = Math.round(convertCurrency(1250, 'usa', S.country, S.year));
    if (S.money.cash < adminFee) return { ok: false, msg: `Need ${formatMoney(adminFee, S.country)} for ICP Golden Visa issuance fees.` };
    walletMove(S, -adminFee, 'UAE 10-Year Golden Visa ICP issuance', 'visa');
    if (S.country !== 'uae') {
      const moved = executeCountryRelocation(S, 'uae', {
        kind: 'golden_visa',
        permitName: '10-Year UAE Investor Golden Visa',
        sponsorName: null,
        expiresYear: S.year + 10,
        familySponsored: true
      }, householdMovePolicy('golden'), {
        after: { kind: 'golden', journalText: 'Issued the 10-Year UAE Investor Golden Visa. Self-sponsored residency in Dubai & Abu Dhabi!' }
      });
      if (moved && moved.deferred) {
        return { ok: true, deferred: true, msg: `Your 10-Year UAE Investor Golden Visa is granted. But first decide what happens to ${businessCountWord(S)} before you move.` };
      }
    } else {
      transitionResidency(S, 'golden_visa', { permitName: '10-Year UAE Investor Golden Visa', sponsorName: null, sponsorArchetype: null, expiresYear: S.year + 10, familySponsored: true, force: true });
    }
    recordJournal(S, `Issued the 10-Year UAE Investor Golden Visa. Self-sponsored residency in Dubai & Abu Dhabi!`, 'milestone');
    return { ok: true, msg: 'Granted 10-Year UAE Golden Visa!' };
  }
  return { ok: false, msg: 'Unsupported Premium Residency jurisdiction.' };
}

export function sponsorFamilyReunification(S) {
  const rel = S.relations;
  const exIds = new Set([...(rel.exSpouseIds || []), ...(rel.widowedSpouseIds || [])]);
  const abroad = p => p && p.alive && p.residenceCountry && p.residenceCountry !== S.country;
  const separated = p => p.householdWith === p.id || p.relationshipProgress?.stage === 'separated';
  /* Who can join you is read from the record: a spouse abroad who has
     not separated, a partner who was living with you before the solo
     move, and the minor children who live with you or with one of
     them. A child living with their other parent abroad, and an adult
     child, do not move on a dependent visa. */
  const joiningAdults = [];
  for (const id of rel.spouseIds || []) {
    const sp = S.people[id];
    if (abroad(sp) && !exIds.has(id) && !separated(sp)) joiningAdults.push({ person: sp, kind: 'spouse' });
  }
  const partner = rel.partnerId ? S.people[rel.partnerId] : null;
  if (partner && abroad(partner) && !exIds.has(partner.id) && !separated(partner) &&
      (partner.householdWith === 'player' || partner.relationLabel === 'Live-In Partner')) {
    joiningAdults.push({ person: partner, kind: 'partner' });
  }
  const joiningIds = new Set(joiningAdults.map(x => x.person.id));
  const joiningChildren = [];
  const stayingChildren = [];
  for (const cid of rel.childIds || []) {
    const ch = S.people[cid];
    if (!abroad(ch)) continue;
    const livesWithJoining = ch.householdWith === 'player' || joiningIds.has(ch.householdWith) ||
      (!ch.householdWith && ch.custody?.arrangement !== 'spouse') ||
      (ch.custody?.otherParentId && joiningIds.has(ch.custody.otherParentId) && ch.custody.arrangement !== 'spouse');
    if (ch.age < 18 && livesWithJoining) joiningChildren.push(ch);
    else stayingChildren.push({ person: ch, reason: ch.age >= 18 ? 'adult child, moves on their own' : 'lives with their other parent' });
  }
  const joining = [...joiningAdults, ...joiningChildren.map(person => ({ person, kind: 'child' }))];
  if (!joining.length) {
    return { ok: false, msg: (rel.spouseIds || []).length || rel.partnerId || (rel.childIds || []).length
      ? 'Your household already lives with you.' : 'You have no family living abroad.' };
  }

  const cObj = getCountry(S.country);
  if (S.country === 'sau' && (S.career.job?.monthlyGross || 0) < eraSalary(6000, 'sau', S.year)) {
    return { ok: false, msg: 'Saudi Family Iqama sponsorship requires higher documented monthly salary + Ejar housing.' };
  }
  const visaCost = Math.round(convertCurrency(950, 'usa', S.country, S.year));
  // ONE shared spouse-relocation plan on the couple record: the fee is
  // charged once, ever, for this plan — re-running reunification never
  // re-charges. The plan is also what executeCountryRelocation updates.
  const firstAdult = joiningAdults[0];
  const couple = firstAdult ? getCoupleForSpouse(S, firstAdult.person.id) : null;
  const plan = couple
    ? (couple.geography.plan || (couple.geography.plan = { liveCountry: S.country, liveCity: S.city, whoMoves: 'spouse', when: 'now', status: 'planned', route: 'family_reunification', documents: [], visa: { kind: S.legal.residency.kind, feeCharged: false, granted: false }, feeCharged: false, feeAmount: 0, reason: '' }))
    : null;
  const alreadyPaid = plan ? plan.feeCharged : false;
  if (!alreadyPaid) {
    if (S.money.cash < visaCost) return { ok: false, msg: `Need ${formatMoney(visaCost, S.country)} for dependent visas & flights.` };
    walletMove(S, -visaCost, 'Family reunification visas & flights', 'visa');
  }
  if (plan) {
    plan.feeCharged = true;
    plan.feeAmount = alreadyPaid ? plan.feeAmount : visaCost;
    plan.visa = { kind: S.legal.residency.kind, feeCharged: true, granted: true };
    plan.status = 'arrived';
    plan.arrivalYear = S.year;
    plan.arrivalMonth = S.month;
    plan.liveCountry = S.country;
    plan.liveCity = S.city;
    plan.whoMoves = 'spouse_to_player';
    plan.reason = null;
  }
  for (const { person, kind } of joining) {
    const fromCountry = person.residenceCountry;
    const fromCity = person.city || null;
    person.residenceCountry = S.country;
    person.city = S.city;
    person.lastHouseholdMove = {
      year: S.year, month: S.month, fromCountry, fromCity,
      toCountry: S.country, toCity: S.city, moved: true, reason: null
    };
    if (kind === 'child' && person.schoolEnrollment?.country &&
        person.schoolEnrollment.country !== S.country && person.schoolEnrollment.status === 'prepaid') {
      person.schoolEnrollment = { ...person.schoolEnrollment, status: 'ended_move' };
    }
    if (kind !== 'child') {
      const cpl = getCoupleForSpouse(S, person.id);
      if (cpl && cpl.geography) {
        cpl.geography.a = { country: S.country, city: S.city, residency: S.legal?.residency?.kind || null, visa: null };
        cpl.geography.b = { country: S.country, city: S.city, residency: null, visa: null };
      }
      // A reunited spouse or partner gets a REAL job in their field at
      // a real company here — never a converted figure.
      if (person.career && !person.career.businessEmployeeId &&
          (person.career.monthlyIncomeNative > 0 || person.career.employed)) {
        findRealJobForPerson(S, person, S.country);
      }
      rememberDeed(S, person, 'supported_crisis', `Reunited the household in ${cObj.name}.`, { affection: 14, trust: 12, resentment: -16 });
    }
  }
  for (const { person, reason } of stayingChildren) {
    person.lastHouseholdMove = {
      year: S.year, month: S.month, fromCountry: person.residenceCountry, fromCity: person.city || null,
      toCountry: S.country, toCity: S.city, moved: false, reason
    };
  }
  S.legal.residency.familySponsored = true;
  const names = joining.map(({ person }) => person.firstName).join(', ');
  recordJournal(S, `${names} landed in ${S.city}. You are under one roof again in ${cObj.name}.`, 'milestone');
  return { ok: true, msg: 'Household reunited!' };
}

export function returnToHomeCountry(S) {
  if(S.pendingRelocation)return {ok:false,msg:'Finish your pending move first.'};
  if (S.country === S.homeCountry) return { ok: false, msg: 'You are already in your home country.' };
  if (S.legal.travelBanInCountry === S.country) {
    return { ok: false, msg: `Debt travel ban in ${countryNameInSentence(S.country)} prevents departure until debts are settled.` };
  }
  const ticket = Math.round(convertCurrency(450, 'usa', S.country, S.year));
  if (S.money.cash >= ticket) {
    walletMove(S, -ticket, `Return flight to ${countryNameInSentence(S.homeCountry)}`, 'visa');
  } else {
    S.legal.returnTravelAid={year:S.year,month:S.month,country:S.country,amount:ticket,kind:'emergency repatriation grant'};
    recordJournal(S,'Emergency repatriation travel covered by an aid grant. No ticket was charged.','visa');
  }
  /* v2.11 W4: the homecoming greeting below runs only once the move
     completes (inline now, or from the 'return_home' continuation). */
  const moved = executeCountryRelocation(S, S.homeCountry, { kind: 'citizen' }, householdMovePolicy('return'), { after: { kind: 'return_home' } });
  if (moved && moved.deferred) {
    return { ok: true, deferred: true, msg: `Your flight home is booked, but first decide what happens to ${businessCountWord(S)} before you move.` };
  }
  evaluateReturnHomeGreeting(S);
  return { ok: true, msg: `Returned home to ${countryNameInSentence(S.homeCountry)}!` };
}

function evaluateReturnHomeGreeting(S) {
  const livingParents = [S.relations.fatherId, S.relations.motherId].map(id => id && S.people[id]).filter(p => p && p.alive);
  for (const p of livingParents) {
    rememberDeed(S, p, 'visited', `Came back home to ${countryNameInSentence(S.homeCountry)}.`, { affection: 12, resentment: -10 });
  }
  recordJournal(S, `Returned permanently to ${S.city}, ${getCountry(S.homeCountry).name}.`, 'milestone');
  /* Check deferred military service if returning young to Egypt */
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

export function permitRenewalQuote(S){
 const r=S.legal.residency,kind=r.kind;
 if(r.country&&r.country!==S.country)return{ok:false,msg:'Your permit record is for another country.'};
 /* Renewal opens two months BEFORE expiry: it used to open only in the
    expiry month itself, so every renewal began already lapsed. */
 const monthsLeft=r.expiresYear==null?null:(r.expiresYear*12+(r.expiresMonth||12))-(S.year*12+S.month);
 if(!['work_visa','student_visa','gulf_iqama','golden_visa'].includes(kind)||monthsLeft==null||monthsLeft>2)return{ok:false,msg:'No eligible permit renewal due.'};
 /* Years follow the permit, not one flat two: a 1-year Saudi premium
    permit and a 10-year UAE golden visa renewed for "two more years". */
 const years=kind==='student_visa'?1:/10-Year/.test(r.permitName||'')?10:/1-Year|Annual/.test(r.permitName||'')?1:kind==='golden_visa'?5:2;
 return{ok:true,kind,permitName:r.permitName,years,fee:Math.round(convertCurrency(250,'usa',S.country,S.year))};
}
export function renewCurrentPermit(st){
 const q=permitRenewalQuote(st);if(!q.ok)return q;
 const r2 = st.legal.residency;
 /* Deterministic refusals (no sponsor job, no enrolment) are decided
    before the fee: the fee used to be taken first and kept. A sponsor who
    then refuses the lodged application keeps the fee, as a lodged fee. */
 if (q.kind === 'student_visa' && st.education.stage !== 'university' && !st.postgrad?.active?.international) {
   recordJournal(st, `Student visa renewal refused. You are no longer enrolled at a university in ${countryNameInSentence(st.country)}.`, 'visa');
   transitionResidency(st, 'grace_period', { permitName: `${q.permitName} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
   return {ok:false,refused:true};
 }
 if (['work_visa','gulf_iqama'].includes(q.kind) && !st.career.employed) {
   recordJournal(st, `Work visa renewal refused. You have no employer sponsoring you in ${countryNameInSentence(st.country)}.`, 'visa');
   transitionResidency(st, 'grace_period', { permitName: `${q.permitName} Expired (60-Day Grace)`, graceMonthsLeft: 2 });
   return {ok:false,refused:true};
 }
 if(st.money.cash<q.fee)return{ok:false,msg:'Not enough cash for renewal.'};
 walletMove(st, -q.fee, `Renewed ${q.permitName}`, 'visa');
 if (q.kind === 'gulf_iqama' && r2.sponsorArchetype) {
   const arch = GULF_SPONSOR_ARCHETYPES[r2.sponsorArchetype];
   if (arch && !chance(st, arch.renewsPermitChance)) {
     recordJournal(st, `Your sponsor ${r2.sponsorName || ''} refused to renew your Iqama. You fall into the 60-day grace period.`, 'visa');
     transitionResidency(st, 'grace_period', { permitName: `${q.permitName}: Sponsor Refused Renewal (60-Day Grace)`, graceMonthsLeft: 2 });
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
  const res = S.legal.residency;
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
  /* Grace Period Countdown */
  if (res.kind === 'grace_period') {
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

  /* Expiry enforced for ALL visa kinds with an expiry (was: only
     post_study_work was ever checked). First month past expiry the player
     gets ONE renewal scene (res.renewalDue); ignore it a month and the
     permit lapses to grace. PSW cannot be renewed — straight to grace. */
  const EXPIRING_KINDS = ['work_visa', 'student_visa', 'gulf_iqama', 'golden_visa', 'post_study_work'];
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
        const renewFee = Math.round(convertCurrency(250, 'usa', S.country, S.year));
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

  /* Annual legal residency counter for PR & Naturalization */
  if (S.month === 12 && ['work_visa', 'post_study_work', 'permanent_resident', 'gulf_iqama', 'golden_visa'].includes(res.kind)) {
    res.yearsInCountryLegally = (res.yearsInCountryLegally || 0) + 1;
    const rules = SKILLED_MIGRATION_RULES[S.country];

    /* Gulf no-PR note, said plainly once: years here never convert. */
    if (rules && rules.prYears == null && !res._prBlockedNoted) {
      res._prBlockedNoted = true;
      recordJournal(S, `Year ${res.yearsInCountryLegally} of legal residence in ${countryNameInSentence(S.country)}, but there is no permanent residency route for expats here, so these years will never convert to PR or citizenship.`, 'visa');
    }

    if (rules && rules.prYears && res.kind === 'work_visa' && res.yearsInCountryLegally >= rules.prYears && S.career.employed) {
      transitionResidency(S, 'permanent_resident', { permitName: `${getCountry(S.country).adjective} Permanent Residency`, expiresYear: null, force: true });
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 12);
      recordJournal(S, `Granted ${res.permitName} after ${res.yearsInCountryLegally} years of legal skilled residence!`, 'milestone');
    } else if (
      rules &&
      rules.citizenshipNaturalization &&
      res.kind === 'permanent_resident' &&
      res.yearsInCountryLegally >= (rules.citizenshipYears || 6)
    ) {
      /* Citizenship is an APPLICATION the player chooses (was: auto-granted
         silently in December). Germany requires renouncing prior
         citizenships; children gain the new citizenship with the player. */
      const cObj = getCountry(S.country);
      const citFee = Math.round(convertCurrency(1000, 'usa', S.country, S.year));
      queueScene(S,buildMonthlyResidencyScene(S,{type:'citizenship',country:S.country,year:S.year,fee:citFee,legalYears:res.yearsInCountryLegally}),true);
    }
  }
}

/* ============================================================================
   5. CONSULAR TOURIST VISAS (moved here from completeLifeSystems — D7: one
   visa store, owned by the visa engine; the tick above expires them).
   ========================================================================== */
export const CONSULAR_TOURIST_VISAS = [
  { id: 'schengen_c', regionLabel: 'Schengen Area (EU)', covers: ['deu', 'fra', 'ita', 'nld'], feeUsd: 98, validYears: 2, minBankUsd: 3200, ruleCode: 'Schengen Art. 32' },
  { id: 'us_b1b2',    regionLabel: 'USA B1/B2 10-Year',  covers: ['usa'],                     feeUsd: 185, validYears: 10, minBankUsd: 4800, ruleCode: 'INA §214(b)' },
  { id: 'uk_visitor', regionLabel: 'UK Standard Visitor',covers: ['gbr'],                     feeUsd: 145, validYears: 2, minBankUsd: 3800, ruleCode: 'Appendix V 4.2' },
  { id: 'can_trv',    regionLabel: 'Canada Multi-TRV',   covers: ['can'],                     feeUsd: 135, validYears: 5, minBankUsd: 4000, ruleCode: 'IRPR §179(b)' },
  { id: 'jpn_evisa',  regionLabel: 'Japan Tourist eVisa',covers: ['jpn'],                     feeUsd: 45,  validYears: 1, minBankUsd: 2400, ruleCode: 'MOFA Criteria' }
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
  return CONSULAR_TOURIST_VISAS.filter(v => {
    const first = (VISA_ERA[v.id] || {}).firstYear;
    return !first || year >= first;
  });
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
  const basket = dest ? ((getCountry(dest) || {}).monthlyBasket2026 || {}) : {};
  const dailyDest = Math.max(1, Math.round(((Number(basket.foodAdult) || 3000) + (Number(basket.transport) || 1000)) / 30));
  let daily;
  try { daily = dest ? Math.max(1, Math.round(convertCurrency(dailyDest, dest, S.country, S.year))) : Math.max(1, Math.round(convertCurrency(60, 'usa', S.country, S.year))); }
  catch (e) { daily = Math.max(1, Math.round(convertCurrency(60, 'usa', S.country, S.year))); }
  return { days, oneWay, daily, total: oneWay * 2 + daily * days };
}
/* What a sponsor's letter has to say, so a refusal reads as the applicant's fault and not the game's. */
export function sponsorLetterAsk(spec) {
  if (!SPONSOR_ROUTES.has(spec.id)) return null;
  return 'a sponsor letter naming who they are, how they are related to you, that they will put you up and cover your costs, and their own income or bank statement';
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

const HIGH_MOBILITY_PASSPORTS = new Set(['uae', 'deu', 'fra', 'ita', 'nld', 'gbr', 'usa', 'can', 'aus', 'jpn', 'sgp']);

export function needsTouristVisaFor(S, destCountry) {
  if (!destCountry || destCountry === S.country) return null;
  if (S.legal.citizenships.includes(destCountry)) return null;
  if (S.legal.passports.some(p=>S.legal.citizenships.includes(p.country)&&p.expiresYear>S.year&&HIGH_MOBILITY_PASSPORTS.has(p.country))) return null;
  // Permanent residents / EU / Gulf Golden Visa holders get streamlined regional access, except US/UK/Schengen still require consular foils for EGY/IND passports unless already holding visa
  const reqSpec = CONSULAR_TOURIST_VISAS.find(v => v.covers.includes(destCountry));
  if (!reqSpec) return null;
  const active = (S.legal.touristVisas || []).find(tv => tv.id === reqSpec.id && tv.expiresYear > S.year);
  return active ? null : reqSpec;
}

export function applyConsularTouristVisa(S, visaId) {
  ensureExtendedState(S);
  const spec = CONSULAR_TOURIST_VISAS.find(v => v.id === visaId);
  if (!spec) return { ok: false, msg: 'Visa category not found.' };

  const border = checkCanCrossBorder(S);
  if (!border.ok) return { ok: false, msg: border.reason };
  if (S.legal.criminalRecord) {
    return { ok: false, msg: `Refused (${era.ruleCode}): Criminal record inadmissibility.` };
  }

  const ban = activeEntryBans(S).find(b => spec.covers.includes(b.country));
  if (ban) {
    return { ok: false, msg: `Entry ban: ${getCountry(ban.country).name} will not admit you until ${ban.untilYear}${ban.reason ? ` (${ban.reason})` : ''}. No fee taken.` };
  }
  const existing = S.legal.touristVisas.find(tv => tv.id === spec.id && tv.expiresYear > S.year);
  if (existing) {
    return { ok: false, msg: `Already stamped in passport (valid until ${existing.expiresYear}).` };
  }

  /* v670 - the year's fee, in the year's currency: a 1997 US application is $45 and a 1997 UK visit visa is GBP 33, not the
     2026 sheet. If the fee currency has no rate in this year the engine falls back to the dollar figure rather than inventing one. */
  const era = consularVisaFor(spec, S.year);
  let feeLocal;
  try { feeLocal = Math.round(convertCurrency(era.feeAmount, era.feeCur, S.country, S.year)); }
  catch (e) { feeLocal = Math.round(convertCurrency(era.feeAmount, 'usa', S.country, S.year)); }
  const feeWord = S.year >= 2008 ? 'non-refundable biometric embassy fee' : 'non-refundable consular fee';
  if (S.money.cash < feeLocal) {
    return { ok: false, msg: `Need ${formatMoney(feeLocal, S.country)} ${feeWord}.` };
  }
  walletMove(S, -feeLocal, `Consular fee: ${era.label}`, 'visa');

  // Consular Officer Adjudication: Financial Solvency + Home Ties (Job / Uni / Enterprise / Real Estate / Spouse)
  const liquidTotal = Math.max(0, S.money.cash) + Math.max(0, S.money.savings);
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
      S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
      const why = `the trip needs ${formatMoney(reqBankLocal, S.country)} and you hold ${formatMoney(liquidTotal, S.country)}, so ${formatMoney(shortOfTrip, S.country)} is missing. This route takes a sponsor's letter for that, and nobody on your record is an adult with an income who could sign one`;
      recordJournal(S, `Consular refusal for ${era.label}: no sponsor letter. ${why} (${formatMoney(feeLocal, S.country)} fee forfeited).`, 'visa');
      return { ok: false, msg: `Visa Refused (${era.ruleCode}): ${why}.` };
    }
    const valued = cands.map(sp => ({ sp, ...sponsorCoverIn(S, sp, trip) })).sort((a, b) => (b.ok ? b.amount : -1) - (a.ok ? a.amount : -1));
    const top = valued[0];
    if (!top.ok) {
      S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
      let fromName = String(top.from);
      try { fromName = getCountry(top.from)?.name || fromName; } catch (e) {}
      const why = `${top.sp.name}'s letter is in ${fromName} money and the desk has no rate to value it against this trip, so it cannot be counted. ${formatMoney(shortOfTrip, S.country)} is missing`;
      recordJournal(S, `Consular refusal for ${era.label} under ${era.ruleCode}: ${why} (${formatMoney(feeLocal, S.country)} fee forfeited).`, 'visa');
      return { ok: false, msg: `Visa Refused (${era.ruleCode}): ${why}.` };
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
    S.player.vitals.stress = clamp(S.player.vitals.stress + 6);
    const why = fundsSeen < reqBankLocal
      ? `the trip needs ${formatMoney(reqBankLocal, S.country)} the desk can see - a return fare and ${trip.days} days at the destination's daily rate. You hold ${formatMoney(liquidTotal, S.country)}${sponsorCover ? ` and ${sponsorRecord.name}'s letter covers ${formatMoney(sponsorCover, S.country)}` : ''}, so ${formatMoney(Math.max(0, reqBankLocal - fundsSeen), S.country)} is missing`
      : `nothing in ${countryNameInSentence(S.country)} to come back to. The desk looks for a job, a university place, property, a business or a spouse there`;
    recordJournal(
      S,
      `Consular refusal for ${era.label} under ${era.ruleCode} (${why}; ${formatMoney(feeLocal, S.country)} fee forfeited).`,
      'visa'
    );
    return { ok: false, msg: `Visa Refused (${era.ruleCode}): ${why}!` };
  }

  /* v624 - A NEW FOIL DOES NOT ERASE THE OLD ONE. This filtered the array by id first, so a second UK visa silently deleted
     the first one's stamp: a passport that forgets every visa it ever held is the same loss as a record that never held it.
     The new foil is pushed alongside; every reader picks the live one by its own expiresYear. */
  S.legal.touristVisas.push({
    id: spec.id,
    regionLabel: era.label,
    issuedYear: S.year,
    expiresYear: S.year + era.validYears,
    sponsor: sponsorRecord
  });
  /* v624 - the foil just stamped is inside a book dated before it */
  try { ensurePassportBeforeVisas(S); } catch (e) {}
  recordJournal(
    S,
    `Passport stamped! Granted ${era.validYears}-year ${era.label} visa after passing consular bank-statement and home-ties vetting.`,
    'visa'
  );
  return { ok: true, msg: `Approved! ${era.label} foil stamped in passport (→ ${S.year + era.validYears}).` };
}

function buildMonthlyGrace(S,q){const res=S.legal.residency;return {
        key: `grace_expired_${q.year}_${q.month}`,
        category: 'visa',
        title: `Visa Grace Period Expired (${q.year})`,
        text: `Your recorded grace period in ${countryNameInSentence(S.country)} has ended. Passport now records expired status. Inspection and return risks apply, not a statement of current local law.`,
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
          text: `Your ${permitNow} in ${countryNameInSentence(S.country)} has reached its expiry date. Renew it now for ${formatMoney(renewFee, S.country)}, or let it lapse into the two-month grace period.${kindNow === 'gulf_iqama' ? ' Renewal depends on your sponsor agreeing to renew the Iqama.' : ''}`,
          choices: [
            {
              label: `Renew for ${formatMoney(renewFee, S.country)}`,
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
            }
          ]
        };}
function buildMonthlyCitizenship(S,q){const res=S.legal.residency,cObj=getCountry(q.country),citFee=q.fee;return {
        key: `citizenship_offer_${q.year}`,
        category: 'visa',
        title: `Apply for ${cObj.adjective} Citizenship? (${q.year})`,
        text: `After ${res.yearsInCountryLegally} years of legal residence you qualify for this citizenship route. The application fee is ${formatMoney(citFee, S.country)}.${S.country === 'deu' ? (S.year>2024||(S.year===2024&&S.month>=7)?' This post-June2024game route retains held citizenships; other nationality rules are not fully covered.':' This pre-July 2024 route requires renunciation of previous citizenships, with legal exceptions not covered.') : ''} Co-resident minor children would gain ${cObj.adjective} citizenship with you.`,
        choices: [
          {
            label: `Apply now (${formatMoney(citFee, S.country)})`,
            available: st => st.money.cash >= citFee,
            effect: (st) => {
              walletMove(st, -citFee, `Naturalisation application (${cObj.name})`, 'visa');
              if (st.country === 'deu' && (st.year<2024||(st.year===2024&&st.month<7))) {
                const renounced = st.legal.citizenships.filter(c => c !== 'deu');
                st.legal.citizenships = ['deu'];
                st.legal.passports = st.legal.passports.filter(p => p.country === 'deu');
                if (renounced.length) recordJournal(st, `Renounced ${renounced.map(c => getCountry(c).adjective).join(', ')} citizenship under this historical route.`, 'visa');
              } else if (!st.legal.citizenships.includes(st.country)) {
                st.legal.citizenships.push(st.country);
              }
              const passport=st.legal.passports.find(p=>p.country===st.country);if(passport)Object.assign(passport,{issuedYear:st.year,expiresYear:st.year+10});else st.legal.passports.push({ country: st.country, issuedYear: st.year, expiresYear: st.year + 10 });
              transitionResidency(st, 'citizen', { permitName: `${cObj.adjective} Citizenship`, force: true });
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 16);
              for (const cid of st.relations.childIds) {
                const ch = st.people[cid];
                if (ch && ch.alive && ch.age < 18 && ch.residenceCountry===st.country && !(ch.citizenships||[]).includes(st.country)) {
                  ch.citizenships??=[];
                  ch.citizenships.push(st.country);
                }
              }
              recordJournal(st, `Sworn in as a naturalized ${cObj.adjective} citizen and received your ${cObj.adjective} passport!`, 'milestone');
            }
          },
          {
            label: 'Defer, stay a permanent resident for now',
            effect: (st) => {
              recordJournal(st, 'Deferred the citizenship application. It will be offered again next year.', 'visa');
            }
          }
        ]
      };}
export function buildMonthlyResidencyScene(S,q){
 const valid=st=>{const r=st.legal.residency;if(st.country!==q.country)return false;
 if(q.type==='grace')return r.kind==='undocumented'&&st.homeCountry===q.homeCountry;
 if(q.type==='renewal')return r.kind===q.kind&&r.expiresYear===q.expiresYear&&r.expiresMonth===q.expiresMonth&&permitRenewalQuote(st).ok&&permitRenewalQuote(st).fee===q.fee;
 const rules=SKILLED_MIGRATION_RULES[q.country];return r.kind==='permanent_resident'&&rules?.citizenshipNaturalization&&r.yearsInCountryLegally>=(rules.citizenshipYears||6)&&st.year===q.year&&!st.legal.citizenships.includes(q.country);};
 if(!valid(S))return null;
 const scene=q.type==='grace'?buildMonthlyGrace(S,q):q.type==='renewal'?buildMonthlyRenewal(S,q):buildMonthlyCitizenship(S,q);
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
