import {noteSocialContact} from './socialEnergy.js';
import {parentingGate,applyParentingSession,inheritNewborn} from './childDevelopment.js';
import {courtshipState,tickCourtship,answerEndingMessage,courtshipAction,courtshipCompatibility} from './courtshipLife.js';
import{tickSpouseAutonomy,spouseMind}from './spouseAutonomy.js';
import{ensureTryingBySpouse,tryingWithSpouse,setTryingWithSpouse,clearAllTrying}from './personMind.js';
import{fileFamilyCase,tickRelationshipProgression,divorceGroundsFor}from './relationshipProgression.js';
import {recordMarriageAssets,settleGameDivorce,divorceChildren,divorceBuyoutRequired} from './divorceModel.js';
import {buildSettlementPlan,pensionModesFor,consentOrderFee} from './divorceSettlement.js'; /* Weak34-A */
/* ============================================================================
   World Life 2.0 — Cultural Courtship, Marriage Contracts, Children & Divorce
   Authentic Egypt (Fatiha, Shabka, Qa'ima, Mahr, Khula), Saudi/UAE (Wali,
   Premarital Genetic Screening, Mixed-Marriage Tasreeh, Polygamy Crisis), and
   Western (Cohabitation, Prenups, Equitable Division, Jus Soli Birthright).
   ========================================================================== */

import { rand, randInt, pick, chance, clamp } from '../core/rng.js';
import {
  createPerson, nextId, recordJournal, recordJournalCapped, walletMove, queueScene, moveBalance,
  deriveUnionType, newCoupleRecord, getCoupleForSpouse, setCoupleStage,
  syncCoupleToLegacy, closeCouple, studentDefermentLapsed
} from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, cashHoldWords } from '../data/countries.js';
import { eraLocalCost, eraUsdCost, eraSalary, goldPricePerGram, convertCurrency } from '../data/economy.js';
import { payWeddingHelp, weddingHelpQuote } from './familyFortune.js';
import { getMarriageProfile, childCitizenshipsAtBirth } from '../data/visasAndMarriage.js';
import { V1_CHILD_NURSERIES, V1_CHILD_ACTIVITIES } from '../data/megaCareerEduMedical.js';
import { rememberDeed, emitFact, closeMarriageWithoutCouple } from './soulEngine.js';
import { pickFirstName } from '../data/names.js';
import { tickChildSchooling, creditEducationFund } from './educationFunding.js';
import { tickLearningSupportMonthly } from './learningSupport.js'; /* Weak28-C */
import { saneJobTitleForAge, jobFitsAge } from '../core/stateTruth.js';
import { nurserySubsidyFor, familyArrivalNote } from './parentalLeave.js';

/* v2.12 — ONE place that decides whether meeting someone new would open
   an additional-spouse path. Read entirely from the country's own marriage
   profile for this era (polygamyAllowedForMuslimMen) plus who the player
   is — no country names in code, and the view and the engine can never
   disagree about it again. Returns { married, allowed, spouses,
   firstSpouse }: married = already has a living spouse; allowed = the
   law permits this player another spouse now (and how many they already
   have is under the four-spouse ceiling). When married and not allowed,
   meeting someone new is not offered at all. */
export function additionalSpousePath(S, prof) {
  const spouses = (S.relations.spouseIds || []).map(id => S.people[id]).filter(p => p && p.alive);
  if (spouses.length === 0) return { married: false, allowed: false, spouses, firstSpouse: null };
  const allowed = !!(prof.polygamyAllowedForMuslimMen && S.player.gender === 'm' && S.player.religion === 'muslim' && spouses.length < 4);
  return { married: true, allowed, spouses, firstSpouse: spouses[0] };
}

/* Six-lives Slice A: shabka, mahr and qa'ima are customs of a place
   and a faith, not a template for every life. Shabka and qa'ima belong
   to Egypt/Gulf contracts; mahr belongs to a Muslim marriage contract
   (Egypt/Gulf, or a Muslim player/partner elsewhere). A non-Muslim
   life in Turkey, India or Singapore proposes with a ring and may sign
   a prenup; a Muslim life in London may agree mahr without the page
   calling the gold shabka or inventing a qa'ima. */
export function marriageProfileForPlayer(S, countryId = S.country, year = S.year) {
  const prof = getMarriageProfile(countryId, year);
  const partner = S.relations?.partnerId ? S.people?.[S.relations.partnerId] : null;
  const muslim = ['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase())
    || ['muslim', 'islam'].includes(String(partner?.religion || partner?.faith || '').toLowerCase());
  const egyGulf = ['egy', 'sau', 'uae'].includes(countryId);
  return {
    ...prof,
    hasShabkaGold: !!(prof.hasShabkaGold && egyGulf),
    hasQaimaList: !!(prof.hasQaimaList && countryId === 'egy'),
    hasMahr: !!(egyGulf ? prof.hasMahr : (muslim && (prof.hasMahr || true))),
    mahrPrompt2026: prof.mahrPrompt2026 || { modest: 5000, standard: 15000, generous: 40000 },
    mahrDeferred2026: prof.mahrDeferred2026 || { modest: 5000, standard: 15000, generous: 40000 },
    shabkaGramsTiers: prof.shabkaGramsTiers || { modest: 16, standard: 40, generous: 85 }
  };
}

export function partnerJobTitles(year) {
  const base = ['Pharmacist', 'Architect', 'Teacher', 'Accountant', 'Nurse', 'Civil Engineer',
    'Bank Clerk', 'Lawyer', 'Dentist', 'Sales Manager', 'Journalist', 'Electrician',
    'Physiotherapist', 'Translator', 'Shop Manager', 'Social Worker', 'Surveyor', 'Chef'];
  if (year >= 1980) base.push('Software Designer', 'Financial Analyst', 'Marketing Manager');
  if (year >= 2000) base.push('Data Analyst', 'Product Manager', 'UX Designer');
  return base;
}

export function introducePartnerProspect(S, channel = 'social') {
  if (S.player.age < 18) return { ok: false, msg: 'Wait until adulthood (18+) for serious courtship.' };
  /* Weak17-A: the channel is a real choice with era norms, not a label
     any string can wear. Dating apps are a 2010s door (modelled from
     2012); before that, people met through friends, work and family. */
  if (!['social', 'family_intro', 'app'].includes(channel)) {
    return { ok: false, msg: 'Meet through friends, a family introduction, or a dating app.' };
  }
  if (channel === 'app' && S.year < 2012) {
    return { ok: false, msg: `There are no dating apps in ${S.year}. Meet through friends, work or family.` };
  }
  /* Ending a courtship and meeting someone new the same month, over and
     over, was a reroll button for chemistry and income. A courtship that
     ended by choice, by neglect, by a declined introduction or by a
     called-off wedding needs two months before the next introduction.
     A partner who died is grief, not a reroll, and is not capped here. */
  const nowAbs = S.year * 12 + S.month;
  const recentEnd = Object.values(S.people || {})
    .filter(x => x && x.courtship && Number.isFinite(x.courtship.endedAt)
      && ['player_ended', 'stopped_waiting', 'declined_introduction'].includes(x.courtship.endedReason)
      || (x && x.courtship && Number.isFinite(x.courtship.endedAt)
        && String(x.courtship.endedReason || '').startsWith('consent_withdrawn')))
    .sort((a, b) => b.courtship.endedAt - a.courtship.endedAt)[0];
  if (recentEnd && nowAbs - recentEnd.courtship.endedAt < 2) {
    const left = 2 - (nowAbs - recentEnd.courtship.endedAt);
    return { ok: false, msg: `Your last courtship ended recently. Give it ${left} more month${left === 1 ? '' : 's'} before meeting someone new.` };
  }

  const prof = marriageProfileForPlayer(S);
  const alreadyMarriedCount = (S.relations.spouseIds || []).filter(id => S.people[id]?.alive).length; /* a dead spouse on a legacy list is widowhood, not a marriage */

  if (alreadyMarriedCount > 0) {
    const path = additionalSpousePath(S, prof);
    if (!path.allowed) {
      return { ok: false, msg: 'You are already married (polygamy is not legally recognized here).' };
    }
  }
  if (S.relations.partnerId && S.people[S.relations.partnerId]?.alive) {
    return { ok: false, msg: `You are already seeing ${S.people[S.relations.partnerId].fullName}.` };
  }

  const targetGender = S.player.gender === 'm' ? 'f' : 'm';
  /* Channel determines nationality & traditionalism */
  const partnerCountry = channel === 'family_intro'
    ? S.homeCountry
    : (S.country !== S.homeCountry && chance(S, 0.55) ? S.country : S.homeCountry);

  const pCountryObj = getCountry(partnerCountry);
  const partnerAge = Math.min(90, Math.max(18, S.player.age + (S.player.gender === 'm' ? randInt(S, -4, 1) : randInt(S, -1, 5))));
  const used = Object.values(S.people).map(p => p.firstName);

  const basePay = eraSalary(pCountryObj.annualSalaryTiers2026.entry / 12, S.country, S.year);
  /* Work follows the partner's own age and era: a partner in their
     late seventies is retired, not drawing a salary, and the Saudi
     pre-2017 figure was about women's work, not men's. */
  const partnerWorks = chance(S, partnerAge >= 75 ? 0
    : partnerAge >= 65 ? 0.1
    : partnerCountry === 'sau' && targetGender === 'f' && S.year < 2017 ? 0.32 : 0.72);

  const partner = createPerson(S, {
    gender: targetGender,
    age: partnerAge,
    role: 'partner',
    /* Salonat is the Egyptian/Gulf family-introduction custom; in
       the USA or UK the same channel is a family introduction. */
    relationLabel: channel === 'family_intro'
      ? (['egy', 'sau', 'uae'].includes(S.country) ? 'Prospective Match (Salonat/Family)' : 'Prospective Match (family introduction)')
      : 'Romantic Partner',
    nationality: partnerCountry,
    citizenships: [partnerCountry],
    residenceCountry: S.country,
    city: S.city,
    excludeNames: used,
    traits: channel === 'family_intro' ? { traditionalism: randInt(S, 62, 92) }
      : channel === 'app' ? { traditionalism: randInt(S, 18, 62) } : undefined,
    jobTitle: partnerWorks ? saneJobTitleForAge(pick(S, partnerJobTitles(S.year)), partnerAge, partnerJobTitles(S.year).filter(t => jobFitsAge(t, partnerAge))) : (partnerAge < 22 ? 'Student' : partnerAge >= 65 ? 'Retired' : 'Graduate'),
    monthlyIncomeNative: partnerWorks ? Math.round(basePay * (0.9 + rand(S) * 0.7)) : 0,
    savingsLocal: Math.round(basePay * randInt(S, 2, 10)),
    affection: channel === 'family_intro' ? 58 : 70,
    trust: 62,
    respect: 64,
    chemistry: randInt(S, 55, 94)
  });

  /* The starting record is read from how the two of them actually fit
     (courtshipCompatibility), not a flat affection for everyone and a
     chemistry roll that never went below 55. The chemistry draw stays
     as the spark on top of the fit. */
  const fit = courtshipCompatibility(S, partner);
  partner.rel.chemistry = clamp(Math.round(fit.score * 0.65 + partner.rel.chemistry * 0.35));
  partner.rel.affection = clamp(Math.round((channel === 'family_intro' ? 38 : channel === 'app' ? 36 : 40) + fit.score * 0.28));
  partner.rel.trust = clamp(Math.round(40 + fit.score * 0.25));
  partner.rel.respect = clamp(Math.round(50 + fit.score * 0.18));
  partner.metChannel = channel;
  S.people[partner.id] = partner;
  /* The other person can say no. A very poor fit, or a traditional
     family introduction where the player's name is badly damaged, ends
     at the meeting: no couple record, no wali, nobody is owed a second
     meeting, and the two-month introduction cap stops an instant reroll. */
  const integrity = S.values?.integrity ?? 60;
  if (fit.score < 35 || (channel === 'family_intro' && integrity < 20 && (partner.traits?.traditionalism ?? 0) >= 65)) {
    partner.role = 'friend';
    partner.relationLabel = 'Acquaintance';
    const rec = courtshipState(S, partner);
    rec.endedAt = nowAbs; rec.endedReason = 'declined_introduction';
    rec.history.push({ kind: 'declined_introduction', at: nowAbs });
    recordJournal(S, channel === 'family_intro'
      ? `The family introduction to ${partner.fullName} did not go further. ${partner.gender === 'f' ? 'She' : 'He'} was polite, and clear that it was not a match.`
      : `You met ${partner.fullName}, and ${partner.gender === 'f' ? 'she' : 'he'} was clear there was no spark. It ended at the first meeting.`, 'relationship');
    return { ok: false, declined: true, partner, msg: `${partner.firstName} did not want to take it further.` };
  }
  S.relations.partnerId = partner.id;
  // ONE couple record, opened at "dating" — the union type is derived now
  // from the country's own profile (see deriveUnionType) and re-confirmed
  // at the wedding; no second record is created at engagement or wedding.
  const couple = newCoupleRecord(S, 'player', partner.id, {
    stage: 'dating',
    unionType: deriveUnionType(prof, S.player, partner, S.year),
    country: S.country
  });
  S.marriage.couples.push(couple);
  syncCoupleToLegacy(S, couple);

  /* A wali exists where the custom has one, not for a London partner. */
  const guardianCustom = ['egy', 'sau', 'uae'].includes(S.country)
    || ['egy', 'sau', 'uae'].includes(partnerCountry);
  const waliAge = guardianCustom ? partner.age + randInt(S, 26, 35) : 0; /* drawn only where a wali was drawn before, so other lives keep their random stream */
  /* A father of 106 holding a ministry post is not a guardian, he is a
     data error. Past 85 there is no living father to create; the
     proposal then stands on the couple's own record. */
  const wali = guardianCustom && waliAge <= 85 ? createPerson(S, {
    gender: 'm',
    familyName: partner.familyName,
    age: waliAge,
    role: 'in_law',
    relationLabel: `${partner.firstName}'s Father`,
    nationality: partnerCountry,
    residenceCountry: partnerCountry === S.country ? S.country : partnerCountry,
    city: partnerCountry === S.country ? S.city : pCountryObj.cities[0],
    excludeNames: [...used, partner.firstName],
    jobTitle: pick(S, waliAge >= 65
      ? ['Retired Civil Engineer', 'Retired Merchant', 'Retired Ministry Official', 'Retired Hospital Consultant', 'Retired School Director']
      : ['Civil Engineer', 'Senior Merchant', 'Ministry Advisor', 'Hospital Consultant', 'School Director']),
    affection: 52,
    respect: S.career.employed ? 64 : 42,
    trust: 55
  }) : null;
  if (wali) {
    partner.waliId = wali.id;
    S.people[wali.id] = wali;
    if (!S.relations.inLawIds.includes(wali.id)) S.relations.inLawIds.push(wali.id);
  }

  const introText = (channel === 'family_intro'
    ? `Through family introductions, you met ${partner.fullName} (age ${partner.age}, ${partner.career.title.toLowerCase()})${wali ? ` alongside ${partner.gender === 'f' ? 'her' : 'his'} father ${wali.fullName}` : ''}.`
    : channel === 'app'
    ? `You matched with ${partner.fullName} (age ${partner.age}, ${partner.career.title.toLowerCase()}) on a dating app and met in ${S.city}.`
    : `You hit it off with ${partner.fullName} (age ${partner.age}, ${partner.career.title.toLowerCase()}, ${partner.traitTags.join(' · ')}) in ${S.city}.`)
    + (fit.reasons.length ? ` ${fit.reasons[0]}` : '');

  courtshipState(S, partner).compatibilityAtMeet = fit.score;
  recordJournal(S, introText, 'relationship');
  return { ok: true, msg: `Met ${partner.fullName}!`, partner };
}

export function moveInTogetherCohabitation(S) {
  const partner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  if (!partner || !partner.alive) return { ok: false, msg: 'No active partner.' };

  const prof = marriageProfileForPlayer(S);
  if (!prof.cohabitationAllowedNow) {
    return { ok: false, msg: `Unmarried cohabitation is not legally/socially permitted in ${countryNameInSentence(S.country)} in ${S.year}. Propose formal engagement instead.` };
  }
  if (!maritalHomeStanding(S).ok) {
    return { ok: false, msg: 'Rent or buy your own home on the Real Estate tab before moving in together.' };
  }
  if (partner.relationLabel === 'Live-In Partner') {
    return { ok: false, msg: `You and ${partner.firstName} already live together.` };
  }
  /* Moving in is the partner's choice too, and it is not a first-month
     decision. An old save with no courtship start is not read as day
     one; the consent figures still apply. */
  const monthsDating = Number.isFinite(partner.courtship?.startedAt)
    ? S.year * 12 + S.month - partner.courtship.startedAt : null;
  if (monthsDating != null && monthsDating < 3) {
    return { ok: false, msg: `You have only been seeing ${partner.firstName} for ${monthsDating} month${monthsDating === 1 ? '' : 's'}. Give it at least 3 months before moving in together.` };
  }
  /* Weak22-A: a partner who knows about an active affair does not move
     in on top of it. The affair must end first; the record stays. */
  const knownAffair = S.relationshipIntegrity?.playerAffair;
  if (knownAffair && knownAffair.status !== 'ended' && (knownAffair.knownBy || []).includes(partner.id)) {
    return { ok: false, msg: `${partner.firstName} knows about the affair and will not move in while it continues. End it first.` };
  }
  if ((partner.rel?.affection ?? 0) < 55 || (partner.rel?.trust ?? 0) < 50) {
    return { ok: false, msg: `${partner.firstName} is not ready to move in together. Spend time together first.` };
  }

  partner.relationLabel = 'Live-In Partner';
  S.marriage.householdSplit = 'shared_50_50';
  rememberDeed(S, partner, 'visited', `Moved in together at ${S.housing.currentHomeName}.`, { affection: 10, trust: 8 });
  recordJournal(S, `${partner.fullName} moved into ${S.housing.currentHomeName} with you, sharing household bills.`, 'relationship');
  return { ok: true, msg: `Moved in with ${partner.firstName}!` };
}

/* v372 — the three conditions a wali actually weighs, in ONE place.
   proposeEngagement() refuses on exactly these and the People tab's
   readiness list renders them, so the list can never promise a proposal
   that the father then turns down. GAME DESIGN (mine, unsourced): a gate
   you can see is fairer than a gate you discover by failing it — the
   record states the fact, nothing praises or scolds. */
export const MARRIAGE_INTEGRITY_BAR = 28;

/* Weak18-A: ONE owner for "an independent marital home". Living in the
   family home that was put in your name is independent — the old check
   read only housing.mode, so a gifted family flat with a stale 'parents'
   mode blocked the wedding while the readiness list counted the same
   deed as steady. A let-out investment flat is not a marital home: the
   property must be in this country, not rented to someone else, and hold
   a home unit (owner-occupied, vacant, or the home on record), never a
   shop alone. */
export function maritalHomeStanding(S) {
  const mode = S.housing?.mode;
  if (mode === 'rent' || mode === 'rented' || mode === 'owned' || mode === 'employer_provided') {
    return { ok: true, from: mode, name: S.housing.currentHomeName || null };
  }
  const home = (S.housing?.properties || []).find(prop => {
    if (!prop || (prop.country || S.country) !== S.country) return false;
    if (prop.rentedOut && !prop.ownerOccupied && prop.id !== S.housing.currentHomeId) return false;
    if (Array.isArray(prop.units) && prop.units.length) {
      return prop.units.some(u => u && u.kind !== 'shop'
        && (u.ownerOccupied || !u.rentedOut || u.id === S.housing.currentHomeUnitId));
    }
    return prop.kind !== 'shop';
  });
  if (home) return { ok: true, from: 'family_home', name: home.name || S.housing.currentHomeName || null };
  return { ok: false, from: mode || 'parents', name: null };
}

export function marriageSteadyStanding(S) {
  /* Six-lives: an owned Agami home with no country stamped (legacy
     record) did not count. Unstamped means here; a flat owned inside
     a building and living in your own home count too. */
  const ownsLocalHome = (S.housing.properties || []).some(p => (p.country || S.country) === S.country
    && (!p.units?.length || p.units.some(u => u.ownerOccupied || u.kind !== 'shop')))
    || S.housing.mode === 'owned';
  const bar = eraLocalCost(getCountry(S.country).annualSalaryTiers2026.mid, S.country, S.year);
  const ok = !!(S.career.employed || S.career.business || ownsLocalHome || S.money.cash >= bar);
  const from = (S.career.employed && S.career.job) ? 'job'
    : S.career.business ? 'business'
    : ownsLocalHome ? 'deed' : 'cash';
  return { ok, bar, from, ownsLocalHome };
}

export function marriageMilitaryStanding(S) {
  const mil = S.legal.military || {};
  const relevant = S.country === 'egy' && !!mil.applicable;
  /* Batch18: "deferred as a minor" cannot be true of a man past 18; on load he
     reads liable, like the lapsed student deferment. At 18 itself the family
     still asks for it settled first (w372). Stored state untouched. */
  const minorLapsed = mil.status === 'deferred_minor' && (S.player?.age || 0) > 18;
  const status = (studentDefermentLapsed(S) || minorLapsed) ? (mil.exemptionReason ? 'exempt' : 'liable') : mil.status;
  return {
    relevant,
    ok: !['deferred_minor', 'active_duty'].includes(status),
    status,
    monthsRemaining: mil.monthsRemaining || 0
  };
}

export function marriageIntegrityStanding(S) {
  const value = Math.round(S.values?.integrity ?? 60);
  return { ok: value >= MARRIAGE_INTEGRITY_BAR, value };
}

/* The readiness list the People tab shows a single player before the two
   "meet" doors: the same standings, written out as what a family asks
   first. Returns [] where the engine does not vet a wali (female players,
   countries without a guardian-led proposal). */
export function marriageReadinessChecks(S, prof) {
  if (!['egy', 'sau', 'uae'].includes(S.country) || S.player.gender !== 'm') return [];
  const checks = [];

  const steady = marriageSteadyStanding(S);
  const steadyFrom = {
    job: `Your post as ${S.career.job?.title || 'an employee'}`,
    business: 'Your own business',
    deed: 'A home in your name',
    cash: 'Enough cash saved'
  }[steady.from];
  checks.push({
    id: 'steady',
    label: 'Steady work, a business, or a home in your name',
    ok: steady.ok,
    detail: steady.ok
      ? steadyFrom
      : `None yet. The family then looks at your cash, and the bar is ${formatMoney(steady.bar, S.country)} in cash`
  });

  const military = marriageMilitaryStanding(S);
  if (military.relevant) {
    const label = {
      deferred_minor: 'Put off while you are under 18',
      deferred_student: 'Put off while you study',
      liable: 'Liable for service, not yet called up',
      active_duty: `Serving now, ${military.monthsRemaining} month${military.monthsRemaining === 1 ? '' : 's'} left`,
      completed: 'Service completed',
      exempt: 'Exempt'
    }[military.status] || military.status;
    checks.push({
      id: 'military',
      label: 'Military service certificate',
      ok: military.ok,
      detail: military.ok ? label : `${label}, the family asks for it settled first`
    });
  }

  const integrity = marriageIntegrityStanding(S);
  checks.push({
    id: 'integrity',
    label: 'How the neighbourhood talks about you',
    ok: integrity.ok,
    detail: `Good name ${integrity.value} of 100`
  });

  return checks;
}

/* v624 - WHAT AN ENGAGEMENT COSTS THE PLAYER, IN THE ONE PLACE THAT CHARGES IT. Everything here is money in the player's own
   currency: the Shabka is a QUANTITY of 21K gold (grams) whose cash value is fixed by the local gold price for that year, and
   the player pays that value out of cash. There is no gold inventory to spend and nothing is deducted in grams, so a control
   that prints grams is printing a unit it does not charge. The view reads this function, the button prints `upfrontPlayerCost`
   in money, and may name the grams as what that money buys ("40 g of 21K gold Shabka").
   `mahrPrompt` and `mahrDeferred` are the marriage contract's own figures, agreed now and not paid at the engagement, so they
   are returned for the screen to show and are NOT part of upfrontPlayerCost. */
export function engagementQuote(S, tierChoice = 'standard') {
  const prof = marriageProfileForPlayer(S);
  const tierKey = ['modest', 'standard', 'generous'].includes(tierChoice) ? tierChoice : 'standard';
  const groomPaysCustom = S.player.gender === 'm';
  const shabkaGrams = prof.hasShabkaGold ? (prof.shabkaGramsTiers[tierKey] || 40) : 0;
  const shabkaCost = prof.hasShabkaGold ? Math.round(shabkaGrams * goldPricePerGram(S.country, S.year, 21)) : 0;
  /* Western engagement ring if no Shabka */
  /* The ring is priced whoever proposes; who pays follows custom. A female player receives it, never a 0 ring. */
  const ringCost = !prof.hasShabkaGold
    ? Math.round(eraLocalCost((getCountry(S.country).monthlyBasket2026.rentStandard || 1500) * (tierKey === 'generous' ? 2.5 : tierKey === 'standard' ? 1.2 : 0.45), S.country, S.year))
    : 0;
  const medicalFee = prof.medicalRequiredNow
    ? Math.round(eraLocalCost(getCountry(S.country).healthcare.checkup2026, S.country, S.year))
    : 0;
  const mahrPrompt = prof.hasMahr ? eraLocalCost(prof.mahrPrompt2026[tierKey] || 50000, S.country, S.year) : 0;
  const mahrDeferred = prof.hasMahr ? eraLocalCost(prof.mahrDeferred2026[tierKey] || 80000, S.country, S.year) : 0;
  const goldCash = groomPaysCustom ? (shabkaCost + ringCost) : 0;
  const ringReceivedLocal = (!groomPaysCustom && ringCost>0) ? ringCost : 0;
  return {
    tier: tierKey,
    country: S.country,
    paysGoldInCash: true,
    shabkaGrams,
    shabkaCost,
    ringCost, ringReceivedLocal, ringPayer: groomPaysCustom?'player':'partner',
    medicalFee,
    goldCash,
    upfrontPlayerCost: goldCash + medicalFee,
    mahrPrompt,
    mahrDeferred
  };
}

/* v701 - THE QA'IMA HAS ONE OWNER. The signed inventory value was computed
   inside proposeEngagement and stored on the couple, so no screen before the
   tap could say what would be signed. Both the charge and the screen read
   this now: the value is the household list a bride's family records, never a
   payment the player makes. */
export function qaimaQuote(S, tierChoice = 'standard', signQaima = true) {
  const prof = marriageProfileForPlayer(S);
  const tierKey = ['modest', 'standard', 'generous'].includes(tierChoice) ? tierChoice : 'standard';
  const quote = engagementQuote(S, tierKey);
  const gehazAlready = gehazCreditLocal(S);
  const baseQaima = Math.round(convertCurrency(eraLocalCost(420000, 'egy', S.year), 'egy', S.country, S.year));
  const signed = !!(prof.hasQaimaList && signQaima);
  return { signed, value: signed ? Math.max(baseQaima, gehazAlready + quote.shabkaCost) : 0, base: baseQaima, gehazAlready };
}

/* Audit item 3: a partner who has married someone else, died, or whose
   courtship ended is no longer a partner, whatever an old partnerId
   says. The thread closes once, named, and no proposal card is dealt
   for a married ex. */
export function partnerThreadOpen(S, partner) {
  if (!partner || !partner.alive) return false;
  if (partner.courtship?.endedAt != null) return false;
  const couple = getCoupleForSpouse(S, partner.id);
  if (couple && ['ended', 'divorced', 'separated'].includes(couple.stage)) return false;
  const marriedElsewhere = partner.maritalStatus === 'married'
    && ((partner.spouseIds || []).some(id => id !== 'player' && S.people[id]?.alive)
      || (partner.spouseId && partner.spouseId !== 'player'));
  if (marriedElsewhere && !(S.relations.spouseIds || []).includes(partner.id)) return false;
  return true;
}
export function closeStalePartnerThread(S) {
  const partner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  if (!partner || partnerThreadOpen(S, partner)) return null;
  S.relations.partnerId = null;
  if (partner.role === 'partner') partner.role = 'ex_partner';
  if (/Prospective Match|Romantic Partner/.test(partner.relationLabel || '')) partner.relationLabel = 'Former Partner';
  S.sceneQueue = (S.sceneQueue || []).filter(sc => sc.speakerId !== partner.id || !/raises marriage/.test(sc.title || ''));
  if (S.activeScene?.speakerId === partner.id && /raises marriage/.test(S.activeScene.title || '')) S.activeScene = null;
  return partner;
}

/* One gate, read by the button and the engine: time together (a family
   introduction moves faster, neither is same-day) and a said-not-yet
   cooldown. Arranged paths keep their own shorter road. */
export function proposalGate(S, partner) {
  if (!partner || !partner.alive) return { ok: false, reason: 'Meet a partner first.' };
  if (partner.role === 'ex_partner' || partner.role === 'ex_spouse') {
    return { ok: false, reason: `${partner.firstName} is a former partner. There is no proposal to make.` };
  }
  if (partner.maritalStatus === 'married'
    && ((partner.spouseIds || []).some(id => id !== 'player' && S.people[id]?.alive)
      || (partner.spouseId && partner.spouseId !== 'player'))) {
    return { ok: false, reason: `${partner.firstName} is married to someone else. There is no proposal to make.` };
  }
  /* Weak22-A: a partner who knows about an active affair does not accept
     a proposal on top of it, and the button locks with the same sentence. */
  const knownAffair = S.relationshipIntegrity?.playerAffair;
  if (knownAffair && knownAffair.status !== 'ended' && (knownAffair.knownBy || []).includes(partner.id)) {
    return { ok: false, reason: `${partner.firstName} knows about the affair. End it and rebuild trust before proposing.` };
  }
  const nowAbs = S.year * 12 + (S.month || 1);
  const couple = getCoupleForSpouse(S, partner.id);
  let datingSince = partner.courtship?.startedAt ?? (couple?.stage === 'dating' && couple.stageSince ? couple.stageSince.year * 12 + couple.stageSince.month : null);
  if (!Number.isFinite(datingSince)) {
    const memoryMonths = (partner.rel?.memories || [])
      .filter(m => Number.isFinite(m?.year) && Number.isFinite(m?.month))
      .map(m => m.year * 12 + m.month);
    datingSince = memoryMonths.length ? Math.min(...memoryMonths) : nowAbs;
  }
  const monthsDating = Math.max(0, nowAbs - datingSince);
  const needMonths = partner.metChannel === 'family_intro' ? 2 : 3;
  if (monthsDating < needMonths) {
    return { ok: false, monthsDating, needMonths,
      reason: `You have only been seeing ${partner.firstName} for ${monthsDating} month${monthsDating === 1 ? '' : 's'}. Give it at least ${needMonths} months before proposing.` };
  }
  if (partner.proposalCooldownUntil && partner.proposalCooldownUntil > nowAbs) {
    return { ok: false, monthsDating, needMonths,
      reason: `${partner.firstName} said not yet. Give it ${partner.proposalCooldownUntil - nowAbs} more month${partner.proposalCooldownUntil - nowAbs === 1 ? '' : 's'} before asking again.` };
  }
  return { ok: true, monthsDating, needMonths, reason: '' };
}

/* Weak18-A: a proposal stopped by a fixable obstacle (no steady work yet,
   military papers, the screening cash) is not a closed thread. The
   obstacle is recorded on the partner, the courtship stays open, and when
   the obstacle is gone the marriage question is offered again — the old
   card set a flat six-month cooldown whatever the refusal was, so getting
   the job a month later changed nothing the player could see. */
export function proposalObstacleCleared(S, partner) {
  const ob = partner?.proposalObstacle;
  if (!ob) return false;
  if (ob.kind === 'steady') return marriageSteadyStanding(S).ok;
  if (ob.kind === 'military') return marriageMilitaryStanding(S).ok;
  if (ob.kind === 'integrity') return marriageIntegrityStanding(S).ok;
  if (ob.kind === 'cash') return S.money.cash >= engagementQuote(S, ob.tier || 'standard').upfrontPlayerCost;
  return false;
}
function recordProposalObstacle(S, partner, kind, extra = {}) {
  partner.proposalObstacle = { kind, at: S.year * 12 + (S.month || 1), ...extra };
  return { obstacle: kind };
}

/* Propose Formal Engagement — Enforces Country Customs, Wali Vetting, Medical Screening & Mixed-Marriage Permits! */
export function proposeEngagement(S, tierChoice = 'standard', signQaima = true) {
  /* Weak18-on-main: the married-elsewhere / former-partner refusal is
     read before main's stale-thread close, so the engine refuses in
     the same sentence proposalGate locks the button with; a dead
     partner keeps main's truthful stale sentence below. */
  const recordedPartner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  if (recordedPartner?.alive) {
    const gate = proposalGate(S, recordedPartner);
    if (!gate.ok && /married to someone else|former partner/.test(gate.reason || '')) {
      const wasEx = recordedPartner.role === 'ex_partner' || recordedPartner.role === 'ex_spouse';
      closeStalePartnerThread(S); /* the thread still closes once, as main audit item 3 pinned */
      return { ok: false, msg: gate.reason.replace('There is no proposal to make.', wasEx ? 'Meet again properly first, if they are willing.' : 'There is no proposal to make.') };
    }
  }
  const stale = closeStalePartnerThread(S);
  const partner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  if (!partner || !partner.alive) return { ok: false, msg: stale
    ? (stale.alive ? `${stale.firstName} has moved on. That proposal is no longer open; meet someone new when you are ready.` : `${stale.firstName} has died. That proposal is closed.`)
    : 'Meet a partner first.' };
  /* Weak18-A: never propose to someone married to somebody else, or to a
     former partner a stale record still points at. A dead partner is
     already refused above; these two were not. */
  const marriedElsewhere = partner.maritalStatus === 'married'
    && ((partner.spouseIds || []).some(id => id !== 'player' && S.people[id]?.alive)
      || (partner.spouseId && partner.spouseId !== 'player'));
  if (marriedElsewhere) {
    return { ok: false, msg: `${partner.firstName} is married to someone else. There is no proposal to make.` };
  }
  if (partner.role === 'ex_partner' || partner.role === 'ex_spouse') {
    return { ok: false, msg: `${partner.firstName} is a former partner. Meet again properly first, if they are willing.` };
  }
  /* Already engaged (or married) to this same person: proposing again
     charged the shabka and the medical fee a second time and presented
     the gold twice. A new partner on the polygamy path has no such
     couple record, so she is not touched by this. */
  const existingCouple = getCoupleForSpouse(S, partner.id);
  if (existingCouple && (existingCouple.stage === 'engaged' || existingCouple.stage === 'married')) {
    return { ok: false, msg: existingCouple.stage === 'engaged'
      ? (marriageProfileForPlayer(S).hasShabkaGold
        ? `You are already engaged to ${partner.firstName}. The shabka is presented and the terms are agreed.`
        : `You are already engaged to ${partner.firstName}. The engagement terms are already agreed.`)
      : `You are already married to ${partner.firstName}.` };
  }

  const prof = marriageProfileForPlayer(S);
  const wali = partner.waliId ? S.people[partner.waliId] : null;

  /* 1. Saudi / UAE Mixed-Nationality Marriage Permit (Tasreeh Zawaj) Check! */
  const playerIsLocalCit = S.legal.citizenships.includes(S.country);
  const partnerIsLocalCit = partner.citizenships.includes(S.country);
  if (prof.mixedMarriagePermitRequired && (playerIsLocalCit !== partnerIsLocalCit)) {
    const minCitAge = prof.mixedMarriageMinCitizenAge || 25;
    const citAge = playerIsLocalCit ? S.player.age : partner.age;
    if (citAge < minCitAge) {
      return {
        ok: false,
        msg: `Ministry Mixed-Marriage Permit (Tasreeh Zawaj) in ${countryNameInSentence(S.country)} requires the citizen spouse to be at least age ${minCitAge} (currently ${citAge}).`
      };
    }
    if (S.legal.criminalRecord) {
      return { ok: false, msg: 'Ministry rejected mixed-marriage clearance due to criminal record.' };
    }
  }

  /* 2. Traditional Father / Wali Vetting in Egypt, Saudi & UAE (Wired with Reputation, Hajj, Property Deed & Integrity!) */
  if (['egy', 'sau', 'uae'].includes(S.country) && S.player.gender === 'm' && wali && wali.alive) {
    /* v372 — these three refusals read the same standings the People tab's
       readiness list shows (marriageIntegrityStanding / marriageSteadyStanding
       / marriageMilitaryStanding). Change a rule there, both move together. */
    const integrityStanding = marriageIntegrityStanding(S);
    if (!integrityStanding.ok && wali.traits.traditionalism >= 60) {
      return {
        ok: false,
        msg: `${wali.firstName} hesitated after asking around the neighbourhood about your reputation. Build community Integrity & Reputation first.`,
        ...recordProposalObstacle(S, partner, 'integrity')
      };
    }
    const steadyStanding = marriageSteadyStanding(S);
    const highStanding = (S.reputation || 55) >= 75 || !!S.credentials?.hajjCompleted || steadyStanding.ownsLocalHome;
    if (!steadyStanding.ok) {
      return {
        ok: false,
        msg: `${wali.firstName} (${partner.firstName}'s father) refused Al-Fatiha: "Stabilize your job, enterprise, or home deed before asking for my daughter’s hand."`,
        ...recordProposalObstacle(S, partner, 'steady')
      };
    }
    const militaryStanding = marriageMilitaryStanding(S);
    if (militaryStanding.relevant && !militaryStanding.ok) {
      return {
        ok: false,
        msg: `${wali.firstName} insisted you clarify or finish your military service certificate first.`,
        ...recordProposalObstacle(S, partner, 'military')
      };
    }
    if (S.country === 'egy' && !signQaima && wali.traits.traditionalism >= (highStanding ? 78 : 52)) {
      return {
        ok: false,
        msg: `${wali.firstName} refused flatly: "In our family, no Katb Ketab happens without signing the Qa'ima household list to protect my daughter's rights."`
      };
    }
  }

  /* Dating takes time, and the partner has a say. A family introduction
     can move faster than meeting on your own, but neither is same-day.
     Low affection or trust can mean no, with time before asking again. */
  const coupleBefore = getCoupleForSpouse(S, partner.id);
  /* No dating record is not a way past this gate. An old save whose
     partner has no courtship record and no dating couple is read from
     the oldest memory of them together; with no memory either, the
     clock starts today and is written down, so the wait and the
     partner's own answer always happen. */
  const nowAbs = S.year * 12 + (S.month || 1);
  let datingSince = partner.courtship?.startedAt ?? (coupleBefore?.stage === 'dating' && coupleBefore.stageSince ? coupleBefore.stageSince.year * 12 + coupleBefore.stageSince.month : null);
  if (!Number.isFinite(datingSince)) {
    const memoryMonths = (partner.rel?.memories || [])
      .filter(m => Number.isFinite(m?.year) && Number.isFinite(m?.month))
      .map(m => m.year * 12 + m.month);
    datingSince = memoryMonths.length ? Math.min(...memoryMonths) : nowAbs;
    partner.courtship = { startedAt: datingSince, lastTimeAt: nowAbs, deferrals: 0, history: [], serial: 0 };
  }
  {
    const gate = proposalGate(S, partner);
    if (!gate.ok) return { ok: false, msg: gate.reason };
    const affection = partner.rel?.affection ?? 55;
    const trust = partner.rel?.trust ?? 55;
    const fitScore = courtshipCompatibility(S, partner).score;
    const consentProb = Math.min(0.98, Math.max(0.05,
      (affection >= 68 && trust >= 58 ? 0.97 : affection >= 62 ? 0.85 : affection >= 55 ? 0.6 : 0.3)
      + (fitScore >= 75 ? 0.02 : fitScore < 40 ? -0.25 : 0)));
    if (!chance(S, consentProb)) {
      partner.proposalCooldownUntil = nowAbs + 3;
      if (partner.rel) partner.rel.affection = clamp(partner.rel.affection - 3);
      recordJournal(S, `You proposed to ${partner.firstName}. ${partner.gender === 'f' ? 'She' : 'He'} said not yet, and asked for more time together first.`, 'relationship');
      return { ok: false, msg: `${partner.firstName} said not yet. Spend time together and ask again in a few months.` };
    }
  }
  /* Haggling is real: a modest first offer to a traditional father
     gets a counter-offer, not a silent yes. Offer standard, or walk
     away; nothing is charged for the counter. */
  if (['egy', 'sau', 'uae'].includes(S.country) && S.player.gender === 'm'
      && wali && wali.alive && tierChoice === 'modest'
      && (wali.traits?.traditionalism ?? 50) >= 80
      && !partner.engagementCounterMade) {
    partner.engagementCounterMade = true;
    const std = engagementQuote(S, 'standard');
    partner.engagementCounter = { shabkaGrams: std.shabkaGrams,
      mahrPrompt: std.mahrPrompt, mahrDeferred: std.mahrDeferred };
    recordJournal(S, `${wali.firstName} countered: ${std.shabkaGrams}g of shabka and a prompt mahr of ${formatMoney(std.mahrPrompt, S.country)}, not the modest offer.`, 'relationship');
    return { ok: false, counter: true,
      msg: `${wali.firstName} countered: ${std.shabkaGrams}g shabka and ${formatMoney(std.mahrPrompt, S.country)} prompt mahr. Offer the standard terms to accept, or leave it.` };
  }

  /* 3. Calculate Shabka (Gold) + Prompt/Deferred Mahr Costs */
  const tierKey = ['modest', 'standard', 'generous'].includes(tierChoice) ? tierChoice : 'standard';
  const groomPaysCustom = S.player.gender === 'm';

  /* v624 - ONE OWNER FOR WHAT AN ENGAGEMENT COSTS. The button used to print the Shabka in grams while pressing it spent
     money, and the view could not print the money without recomputing it. The quote below is the one function; the charge
     and the label both read it. */
  const quote = engagementQuote(S, tierKey);
  const shabkaGrams = quote.shabkaGrams;
  const shabkaCost = quote.shabkaCost;
  const ringCost = quote.ringCost;
  const medicalFee = quote.medicalFee;
  const mahrPrompt = quote.mahrPrompt;
  const mahrDeferred = quote.mahrDeferred;
  const upfrontPlayerCost = quote.upfrontPlayerCost;
  if (S.money.cash < upfrontPlayerCost) {
    return {
      ok: false,
      msg: `Need ${formatMoney(upfrontPlayerCost, S.country)} in cash for ${prof.hasShabkaGold ? `${shabkaGrams}g 21K gold Shabka` : 'engagement ring'}${medicalFee ? ' + premarital medical screening' : ''}.`,
      ...recordProposalObstacle(S, partner, 'cash', { tier: tierKey })
    };
  }

  if (upfrontPlayerCost > 0) {
    walletMove(S, -upfrontPlayerCost, `Engagement (${prof.hasShabkaGold ? `${shabkaGrams}g Shabka` : 'Ring'}${medicalFee ? ' & Medical Screening' : ''})`, 'family');
  }

  /* Premarital Genetic Screening realism in Saudi / UAE / Egypt */
  let medicalNote = '';
  if (prof.medicalRequiredNow) {
    medicalNote = ' Mandatory premarital genetic & blood screening came back clear.';
  }

  const gehazAlready = Number(S.housing?.gehazInvestedLocal || 0);
  const baseQaima = Math.round(convertCurrency(eraLocalCost(420000, 'egy', S.year), 'egy', S.country, S.year));
  const qaima = qaimaQuote(S, tierKey, signQaima);
  const qaimaVal = qaima.value;

  // Advance THE couple record to "engaged" (no new record) and price the
  // mahr on it: promised amounts live in couple.money; nothing is "paid"
  // until the wedding charges it (see celebrateWedding).
  let couple = getCoupleForSpouse(S, partner.id);
  if (!couple) {
    couple = newCoupleRecord(S, 'player', partner.id, {
      stage: 'dating',
      unionType: deriveUnionType(prof, S.player, partner, S.year),
      country: S.country
    });
    S.marriage.couples.push(couple);
  }
  couple.money.mahrPrompt = mahrPrompt;
  couple.money.mahrDeferred = mahrDeferred;
  couple.money.shabkaGrams = shabkaGrams;
  couple.money.engagementTier = tierKey; /* the tier he pressed, kept on the couple so the flat engagement view cannot fall back to 'standard' */
  couple.money.qaimaSigned = !!(prof.hasQaimaList && signQaima);
  couple.money.qaimaValueLocal = qaimaVal;
  couple.money.prenupSigned = false;
  couple.money.engagementGoldPaidLocal = quote.goldCash;
  couple.money.engagementRingCostLocal = ringCost;
  couple.money.engagementRingReceivedLocal = quote.ringReceivedLocal||0;
  couple.money.engagementMedicalPaidLocal = medicalFee;
  couple.money.engagementGoldReturnedLocal = 0;
  couple.money.moneyCountry = S.country;
  couple.money.engagementCountry = S.country;
  couple.money.originalMoney = null;
  couple.engagementStartedAt = { year: S.year, month: S.month };
  couple.money.regime = prof.propertyRegime || null;
  if (wali && !S.relations.inLawIds.includes(wali.id)) S.relations.inLawIds.push(wali.id);
  setCoupleStage(S, couple, 'engaged');
  syncCoupleToLegacy(S, couple);

  if (prof.hasShabkaGold && shabkaGrams > 0) {
    if (S.player.gender === 'f') {
      S.money.goldGrams21k = Math.round(((S.money.goldGrams21k || 0) + shabkaGrams) * 10) / 10;
    } else {
      partner.goldGrams21k = Math.round(((partner.goldGrams21k || 0) + shabkaGrams) * 10) / 10;
    }
  }
  partner.relationLabel = 'Fiancé(e)';
  rememberDeed(S, partner, 'proud_moment', `Celebrated engagement (${tierKey} tier).`, {
    affection: tierKey === 'generous' ? 14 : 9,
    trust: 10
  });
  if (wali) {
    rememberDeed(S, wali, 'proud_moment', `Agreed terms respectfully during engagement.`, { respect: 12, trust: 10 });
  }

  /* Itemised, in the journal, whoever the player is: a bride's net worth
     jumped by the shabka's value with no line saying gold had arrived, and
     the mahr figures were agreed in silence. Gold received is an asset now;
     prompt mahr is due at the wedding; deferred mahr is contingent — the
     journal says which is which instead of leaving the total to explain. */
  const terms = [];
  if (prof.hasShabkaGold && shabkaGrams > 0) {
    terms.push(groomPaysCustom
      ? `You presented ${shabkaGrams}g of 21K gold shabka, worth ${formatMoney(shabkaCost, S.country)}; it is hers now.`
      : `${partner.firstName} presented you ${shabkaGrams}g of 21K gold shabka, worth ${formatMoney(shabkaCost, S.country)}; the gold is yours and counts in your net worth.`);
  }
  if (ringCost > 0) terms.push(groomPaysCustom
    ? `You presented an engagement ring worth ${formatMoney(ringCost, S.country)} (estimated price).`
    : `${partner.firstName} presented you an engagement ring worth ${formatMoney(ringCost, S.country)} (estimated price); you did not pay for it.`);
  if (mahrPrompt > 0) terms.push(groomPaysCustom
    ? `Prompt mahr of ${formatMoney(mahrPrompt, S.country)} is agreed and due at the wedding, not paid today.`
    : `Prompt mahr of ${formatMoney(mahrPrompt, S.country)} is agreed and due to you at the wedding, not paid today.`);
  if (mahrDeferred > 0) terms.push(`Deferred mahr of ${formatMoney(mahrDeferred, S.country)} is written in the contract and comes due only on divorce or death.`);
  if (medicalFee > 0) terms.push(`You paid ${formatMoney(medicalFee, S.country)} for the premarital screening.`);
  recordJournal(
    S,
    `Officially engaged to ${partner.fullName}! ${terms.join(' ')}${medicalNote}`,
    'milestone'
  );
  partner.proposalObstacle = null;
  return { ok: true, msg: `Engaged to ${partner.fullName}! ${terms.join(' ')}` };
}

/* ============================================================================
   ENGAGEMENT CONSENT — an engagement is consent that has to survive until the
   wedding, not a lock the wedding tap can spend however the record reads.
   Before this, courtship neglect stopped at the engagement door (tickCourtship
   only runs unengaged) and celebrateWedding charged venue/Mahr/Gehaz for a
   partner at affection 5, trust 5, resentment 95, four years on.

   GAME DESIGN (mine, unsourced): the standing is read from the record the game
   already keeps — affection/trust/resentment, the memories and deferrals in
   the history, traits, the wedding quote against cash, the housing the law
   and custom of this country expect, the wali/family standing, distance, and
   how long the engagement has run. A long engagement on its own kills
   nothing: time only adds weight beside a real strain, and a warm, trusting
   couple is protected outright. Strain at/above the warning line erodes
   affection and trust a point a month and is named in the journal once per
   six months, so the player can repair it (time together, fixing the money
   or the home) before consent actually collapses. Collapse needs the core
   gone — affection and trust both low, either one destroyed, or heavy strain
   on an already-low bond — never a bare random roll.
   ========================================================================== */
const ENGAGEMENT_STRAIN_WARN = 6;
const ENGAGEMENT_NEGATIVE_MEMORIES = new Set(['broke_promise', 'insulted', 'neglected', 'refused_help', 'breakup', 'courtship_ended']);

function engagementMonths(S, couple, eng) {
  const start = couple?.engagementStartedAt || eng?.engagementStartedAt
    || (couple?.stage === 'engaged' ? couple.stageSince : null);
  if (start && Number.isFinite(start.year)) {
    return Math.max(0, (S.year - start.year) * 12 + (S.month - (start.month || 1)));
  }
  if (eng?.startedYear) return Math.max(0, (S.year - eng.startedYear) * 12);
  return 0;
}

export function engagementConsentStanding(S) {
  const eng = S.marriage && S.marriage.engagement;
  if (!eng) return null;
  const partner = S.people[eng.partnerId];
  if (!partner || !partner.alive) return null;
  const couple = getCoupleForSpouse(S, partner.id);
  const prof = marriageProfileForPlayer(S);
  const months = engagementMonths(S, couple, eng);
  const rel = partner.rel || {};
  const affection = rel.affection ?? 50, trust = rel.trust ?? 50;
  const resentment = rel.resentment ?? 0, respect = rel.respect ?? 50;
  const traits = partner.traits || {};
  const reasons = [];
  const add = (id, points, line) => { if (points > 0) reasons.push({ id, points, line }); };

  add('affection', affection <= 30 ? 4 : affection <= 40 ? 3 : affection <= 48 ? 2 : 0,
    `${partner.firstName}'s affection has fallen to ${Math.round(affection)}`);
  add('trust', trust <= 30 ? 4 : trust <= 40 ? 3 : trust <= 48 ? 2 : 0,
    `${partner.firstName}'s trust has fallen to ${Math.round(trust)}`);
  add('resentment', resentment >= 75 ? 3 : resentment >= 55 ? 2 : resentment >= 40 ? 1 : 0,
    `resentment between you stands at ${Math.round(resentment)}`);
  if (respect < 35) add('respect', 1, `${partner.firstName}'s respect has fallen to ${Math.round(respect)}`);
  /* Weak22-A: a known affair is its own strain on consent, read from the
     affair record — heavier while it continues, lighter once ended. */
  const affairRec = S.relationshipIntegrity?.playerAffair;
  if (affairRec && (affairRec.knownBy || []).includes(partner.id)) {
    add('betrayal', affairRec.status === 'ended' ? 3 : 6,
      affairRec.status === 'ended'
        ? 'the affair is over, but it happened during this engagement'
        : 'the affair is known and has not ended');
  }

  /* History: what the record remembers, plus plans put off and months apart. */
  const badMemories = (rel.memories || []).filter(m => ENGAGEMENT_NEGATIVE_MEMORIES.has(m.kind));
  if (badMemories.length) add('history', Math.min(3, badMemories.length),
    `the history between you carries ${badMemories.length} hard memor${badMemories.length === 1 ? 'y' : 'ies'}`);
  const deferrals = partner.courtship?.deferrals || 0;
  if (deferrals >= 2) add('history', deferrals >= 4 ? 2 : 1, `plans were put off ${deferrals} times before the engagement`);
  const lastContact = Number.isFinite(rel.lastContactYear) && Number.isFinite(rel.lastContactMonth)
    ? rel.lastContactYear * 12 + rel.lastContactMonth : null;
  const monthsApart = lastContact == null ? 0 : Math.max(0, S.year * 12 + S.month - lastContact);
  if (monthsApart >= 6 && partner.relationLabel !== 'Live-In Partner') {
    add('distance', 2, `you have not made time for each other in ${monthsApart} months`);
  }
  if (partner.residenceCountry && partner.residenceCountry !== S.country) {
    add('distance', 2, `${partner.firstName} lives in ${getCountry(partner.residenceCountry).name}, not ${getCountry(S.country).name}`);
  } else if (partner.city && S.city && partner.city !== S.city) {
    add('distance', 1, `${partner.firstName} lives in ${partner.city}, not ${S.city}`);
  }

  /* Traits only sharpen a strain that exists; nobody is cancelled for a
     personality alone. */
  let traitPoints = 0;
  if ((traits.warmth ?? 50) < 35) traitPoints += 1;
  if ((traits.reliability ?? 50) < 35) traitPoints += 1;
  if ((traits.pride ?? 50) >= 75 && resentment >= 50) traitPoints += 1;
  if (traitPoints) add('traits', Math.min(2, traitPoints), `${partner.firstName} does not bend easily once hurt`);

  /* Money: the cheapest wedding on the same quote the venue cards print,
     against the cash and savings actually there. Being short in month one
     is saving; being short years in, with no work, is a broken promise. */
  const quote = weddingCostQuote(S);
  const cheapestCash = quote ? Math.min(...quote.venues.map(v => Math.max(0,v.netCashNeeded))) : 0;
  const liquid = (S.money.cash || 0) + Math.max(0, S.money.savings || 0);
  let moneyPoints = 0;
  if (S.money.cash < 0) moneyPoints += 2;
  if (cheapestCash > liquid && months >= 12) moneyPoints += months >= 24 ? 2 : 1;
  if (!S.career.employed && !S.career.business && months >= 12) moneyPoints += 1;
  if ((traits.materialism ?? 50) >= 70 && moneyPoints > 0) moneyPoints += 1;
  if (moneyPoints) add('money', Math.min(4, moneyPoints),
    S.money.cash < 0 ? 'the money is under water' : 'the wedding still cannot be paid for');

  /* Housing and country law/custom: where the profile expects a marital
     home before the contract (Mahr, no recognised cohabitation — the same
     shape celebrateWedding enforces for egy/sau/uae), still living with
     parents years in is the strain. Where cohabitation is recognised, the
     same address is ordinary life and counts for nothing. */
  const homeExpected = !!(prof.hasMahr && !prof.cohabitationAllowedNow);
  if (!maritalHomeStanding(S).ok && homeExpected) {
    add('housing', months >= 12 ? 2 : 1, 'there is still no independent marital home');
    if ((traits.traditionalism ?? 50) >= 70) add('expectations', 1, `${partner.firstName}'s family expects the home settled before the contract`);
  }
  if (partner.relationLabel === 'Live-In Partner' && !prof.cohabitationAllowedNow) {
    add('law', 2, `living together unmarried is not recognised in ${getCountry(S.country).name} in ${S.year}`);
  }
  if (prof.mixedMarriagePermitRequired) {
    const playerCit = S.legal.citizenships.includes(S.country);
    const partnerCit = (partner.citizenships || []).includes(S.country);
    if (playerCit !== partnerCit && (S.legal.criminalRecord
      || (playerCit ? S.player.age : partner.age) < (prof.mixedMarriageMinCitizenAge || 25))) {
      add('law', 3, 'the mixed-marriage permit cannot be granted as things stand');
    }
  }

  /* Family: the wali who agreed the terms, and a first wife where the law
     allowed this engagement beside a marriage. */
  const wali = partner.waliId ? S.people[partner.waliId] : null;
  if (wali && wali.alive) {
    const w = wali.rel || {};
    const worst = Math.min(w.affection ?? 50, w.trust ?? 50, w.respect ?? 50);
    if (worst < 35) add('family', 2, `${wali.firstName} has turned against the match`);
    else if (worst < 50) add('family', 1, `${wali.firstName}'s support for the match is thinning`);
  }
  const spouses = (S.relations.spouseIds || []).map(id => S.people[id]).filter(p => p && p.alive);
  if (spouses.length) {
    add('family', spouses.some(sp => (sp.rel?.resentment ?? 0) >= 60) ? 2 : 1,
      'this engagement stands beside an existing marriage');
  }

  /* Time: weight only beside another strain, never on its own. */
  if (reasons.length && months >= 12) {
    add('time', months >= 36 ? 3 : months >= 24 ? 2 : 1,
      `the engagement has run ${months} months without a wedding`);
  }

  let score = reasons.reduce((n, r) => n + r.points, 0);
  if (affection >= 70 && trust >= 70) score -= 3;
  if ((traits.warmth ?? 50) >= 70) score -= 1;
  if ((traits.reliability ?? 50) >= 70) score -= 1;
  score = Math.max(0, score);
  reasons.sort((a, b) => b.points - a.points);

  const collapsed = (affection <= 30 && trust <= 38)
    || affection <= 18 || trust <= 15
    || (score >= 12 && affection <= 40 && trust <= 45);
  return {
    partner, couple, months, score, reasons,
    strongest: reasons[0] || null,
    strained: score >= ENGAGEMENT_STRAIN_WARN,
    collapsed
  };
}

function engagementCancellationLine(S, standing) {
  const { partner, months, strongest } = standing;
  const why = strongest ? strongest.line : 'the consent behind it is gone';
  return `${partner.fullName} called off the wedding${months >= 12 ? ` after a ${months}-month engagement` : ''}: ${why}.`;
}

export function buildEngagementCancellationScene(S, partnerId, at) {
  const partner = S.people[partnerId];
  const couple = (S.marriage.couples || []).find(c => c.partners?.includes(partnerId)
    && c.stage === 'ended' && c.consentCollapse && c.consentCollapse.at === at);
  if (!partner || !couple || partner.courtship?.endingRead) return null;
  return {
    key: `engagement_cancelled_${partnerId}_${at}`, recurring: true,
    engagementCancellation: { partnerId, at },
    category: 'relationship', title: `${partner.firstName} Called Off the Wedding`,
    text: `${couple.consentCollapse.line} How you answer is yours to choose, and ${partner.firstName} will remember it.`,
    choices: [
      { label: 'Read it and say nothing', effect: (st) => answerEndingMessage(st, st.people[partnerId], at, 'read', 'the wedding was called off') },
      { label: 'Send a kind closing message', effect: (st) => answerEndingMessage(st, st.people[partnerId], at, 'kind', 'the wedding was called off') },
      { label: 'Send an angry message', effect: (st) => answerEndingMessage(st, st.people[partnerId], at, 'angry', 'the wedding was called off') },
    ]
  };
}
export function restoreEngagementCancellationScene(S, saved) {
  const d = saved?.engagementCancellation;
  return d ? buildEngagementCancellationScene(S, d.partnerId, d.at) : null;
}

/* The wedding is cancelled ONCE, from the record: no venue, prompt or
   deferred Mahr, or Qa'ima is charged (the contract was never signed), a
   family pledge for this partner lapses unpaid, and the gold/ring the
   player actually paid at the engagement — the figure recorded then, not a
   re-priced one — is returned by the partner who withdrew. The screening
   fee bought a screening; it is not refunded. An old save with no paid
   figure recorded gets no invented refund. */
function cancelEngagementConsent(S, standing) {
  const { partner, couple, months, score, strongest } = standing;
  const at = S.year * 12 + S.month;
  const line = engagementCancellationLine(S, standing);
  const reason = `consent_withdrawn_${strongest?.id || 'consent'}`;

  if (couple) {
    setCoupleStage(S, couple, 'ended');
    couple.endedReason = reason;
    couple.consentCollapse = { at, year: S.year, month: S.month, months, score, reason: strongest?.id || 'consent', line };
  }
  S.marriage.engagement = null;
  if (S.relations.partnerId === partner.id) S.relations.partnerId = null;
  S.relations.spouseIds = (S.relations.spouseIds || []).filter(id => id !== partner.id);
  S.relations.exSpouseIds = (S.relations.exSpouseIds || []).filter(id => id !== partner.id);
  S.marriage.status = (S.relations.spouseIds || []).some(id => S.people[id]?.alive) ? 'married' : 'single';

  partner.role = 'ex_partner';
  partner.relationLabel = partner.gender === 'f' ? 'Former Fiancée' : 'Former Fiancé';
  partner.householdWith = partner.id;
  if (!(partner.spouseIds || []).some(id => S.people[id]?.alive)) partner.maritalStatus = 'single';
  const courtship = partner.courtship || (partner.courtship = { startedAt: at, lastTimeAt: at, deferrals: 0, history: [], serial: 0 });
  courtship.endedAt = at;
  courtship.endedReason = reason;
  courtship.pending = null;
  courtship.endingRead = false;
  (courtship.history ||= []).push({ kind: reason, at });

  /* The partner's father is not family once there is no wedding coming. */
  if (partner.waliId) S.relations.inLawIds = (S.relations.inLawIds || []).filter(id => id !== partner.waliId);
  /* No stale card may marry them, charge them, or pay help for them later. */
  const stale = (scene) => scene && (scene.courtshipDecision?.id === partner.id
    || scene.weddingCard?.partnerId === partner.id
    || scene.npcProposal?.partnerId === partner.id
    || (scene.key === 'family_wedding' && S.familyFortune?.weddingOffer?.partnerId === partner.id));
  S.sceneQueue = (S.sceneQueue || []).filter(scene => !stale(scene));
  if (stale(S.activeScene)) S.activeScene = null;
  if (S.familyFortune?.weddingOffer?.partnerId === partner.id) S.familyFortune.weddingOffer = null;
  if (S.familyFortune?.weddingPledge?.partnerId === partner.id) S.familyFortune.weddingPledge = null;

  /* Weak18-C: the shabka was paid in the money of the country it was
     presented in, and that record does not convert on a move. The refund
     converts once, here: 120,000 EGP of shabka returned in London is its
     GBP value, never 120,000 GBP. The returned total stays in the
     original money, beside the paid total it is subtracted from. */
  const goldPaid = Math.max(0, Math.round(couple?.money?.engagementGoldPaidLocal || 0));
  const alreadyReturned = Math.max(0, Math.round(couple?.money?.engagementGoldReturnedLocal || 0));
  const refundOriginal = Math.max(0, goldPaid - alreadyReturned);
  const paidCountry = couple?.money?.engagementCountry || couple?.country || S.country;
  const refund = refundOriginal > 0 ? Math.round(convertCurrency(refundOriginal, paidCountry, S.country, S.year)) : 0;
  if (refund > 0) {
    walletMove(S, refund, `Engagement ${(couple?.money?.shabkaGrams || 0) > 0 ? 'Shabka' : 'ring'} returned by ${partner.firstName}`, 'family');
    if (couple) couple.money.engagementGoldReturnedLocal = alreadyReturned + refundOriginal;
  }
  const contractBits = [];
  if ((couple?.money?.mahrPrompt || 0) > 0 || (couple?.money?.mahrDeferred || 0) > 0) contractBits.push('no Mahr was charged');
  if (couple?.money?.qaimaSigned) contractBits.push("the Qa'ima was never signed into a marriage");
  const moneyLine = [
    'No wedding was charged',
    ...contractBits,
    refund > 0 ? `the ${formatMoney(refund, S.country)}${paidCountry !== S.country ? ` (${formatMoney(refundOriginal, paidCountry)} as paid)` : ''} paid for the engagement gold/ring was returned` : ''
  ].filter(Boolean).join('; ') + '.';

  rememberDeed(S, partner, 'breakup', `Called off the wedding: ${strongest?.line || 'consent withdrawn'}.`, { weight: 3 });
  if (!S.cooldowns) S.cooldowns = {};
  S.cooldowns[`engagement_cancelled_${partner.id}`] = S.turn + (S.pacing === 'monthly' ? 6 : 1);
  S.player.vitals.happiness = clamp(S.player.vitals.happiness - 8);
  recordJournal(S, `${line} ${moneyLine}`, 'relationship');
  queueScene(S, buildEngagementCancellationScene(S, partner.id, at), true);
  return { cancelled: true, partner, reason, months, score, refund, line };
}

/* Monthly: strain erodes and warns; collapse cancels. Returns the
   cancellation, the standing, or null when nobody is engaged. */
export function tickEngagementConsent(S, { erode = true } = {}) {
  const standing = engagementConsentStanding(S);
  if (!standing) return null;
  if (standing.collapsed) return cancelEngagementConsent(S, standing);
  if (erode && standing.strained) {
    const partner = standing.partner;
    const step = standing.score >= 10 ? 2 : 1;
    partner.rel.affection = clamp(partner.rel.affection - step);
    partner.rel.trust = clamp(partner.rel.trust - step);
    partner.rel.resentment = clamp((partner.rel.resentment || 0) + 1);
    if (!S.cooldowns) S.cooldowns = {};
    const key = `engagement_strain_${partner.id}`;
    if ((S.cooldowns[key] || 0) <= S.turn) {
      S.cooldowns[key] = S.turn + (S.pacing === 'monthly' ? 6 : 1);
      recordJournalCapped(S, `engagement_strain_${partner.id}`, [`${partner.firstName} said the engagement cannot keep drifting: ${standing.strongest.line}.`], 'relationship', 3);
    }
    /* The erosion itself may be the month consent goes. */
    const after = engagementConsentStanding(S);
    if (after?.collapsed) return cancelEngagementConsent(S, after);
  }
  return standing;
}

export function toggleEngagementPrenup(S) {
  if (!S.marriage.engagement) return { ok: false, msg: 'Must be engaged first.' };
  const partner = S.people[S.marriage.engagement.partnerId];
  const consent = tickEngagementConsent(S, { erode: false });
  if (consent?.cancelled) return { ok: false, msg: consent.line };
  const prof = marriageProfileForPlayer(S);
  if (prof.hasMahr) return { ok: false, msg: 'In Sharia marriage contracts, financial terms are governed by Mahr & separate-property law rather than Western prenups.' };

  const couple = partner ? getCoupleForSpouse(S, partner.id) : null;
  if (!S.marriage.engagement.prenupSigned) {
    if (partner && partner.traits.warmth > 75 && partner.traits.pride > 70) {
      partner.rel.affection = clamp(partner.rel.affection - 6);
    }
    S.marriage.engagement.prenupSigned = true;
    if (couple) {
      couple.money.prenupSigned = true;
      syncCoupleToLegacy(S, couple);
    }
    recordJournal(S, `Drafted and signed a formal prenuptial asset agreement with ${partner?.firstName || 'your partner'}.`, 'family');
    return { ok: true, msg: `Prenup signed with ${partner?.firstName || 'your partner'}. It is on the marriage record and divorce will read it.` };
  } else {
    S.marriage.engagement.prenupSigned = false;
    if (couple) {
      couple.money.prenupSigned = false;
      syncCoupleToLegacy(S, couple);
    }
    return { ok: true, msg: 'Prenup torn up. The marriage record no longer carries one.' };
  }
}

/* ---- FAMILY SPACING (batch24) ----
   A birth used to cost the mother nothing in time: trying switched off at
   delivery, but one tap the next month put the full monthly chance back, so
   babies could arrive about ten months apart, again and again. One record
   now says when each mother last gave birth, and every route that can start
   a pregnancy reads it: the switch, the monthly chance, the clinic, and
   startPregnancy itself. GAME DESIGN (mine, modelled, not medical advice):
   no new pregnancy in the first 6 months after a birth, half the usual
   chance from 6 to 11 months, the usual chance from 12 months. A couple may
   still turn trying on during recovery; the chance simply waits, and the
   screens say how long. Recovery is the mother's, not the household's: in a
   polygamous home one wife recovering does not block another.
   An old save has no record, so the youngest child's own birth year and
   month stand in for it — nothing is invented, and a child with no birth
   month on record blocks nothing. */
export function monthsSinceLastBirth(S, motherId) {
  const now = S.year * 12 + S.month;
  const recorded = S.marriage?.lastBirthByMother?.[motherId];
  if (Number.isFinite(recorded)) return Math.max(0, now - recorded);
  let youngest = null;
  for (const id of S.relations?.childIds || []) {
    const ch = S.people[id];
    if (!ch || !Number.isFinite(ch.birthYear) || !Number.isFinite(ch.birthMonth)) continue;
    if (Array.isArray(ch.parentIds) && ch.parentIds.length && !ch.parentIds.includes(motherId)) continue;
    const bornAt = ch.birthYear * 12 + ch.birthMonth;
    if (bornAt > now) continue;
    if (youngest === null || bornAt > youngest) youngest = bornAt;
  }
  return youngest === null ? null : now - youngest;
}
export function motherRecoveryMonthsLeft(S, motherId) {
  const since = monthsSinceLastBirth(S, motherId);
  return since === null ? 0 : Math.max(0, 6 - since);
}
/* The one monthly chance, in one place. The mother's age sets the base (the
   bands the Children tab already prints); her health, the father's age and
   spacing since the last birth each lower it, and none of them raises it.
   The household score is a multiplier around 85, as before. Modelled. */
export function conceptionChanceMonthly(S, mother, father) {
  if (!mother || !Number.isFinite(mother.age) || mother.age < 18 || mother.age >= 46) return 0;
  if (father && (!Number.isFinite(father.age) || father.age < 18)) return 0;
  const since = monthsSinceLastBirth(S, mother.id || 'player');
  if (since !== null && since < 6) return 0;
  const base = mother.age < 32 ? 0.18 : mother.age < 38 ? 0.11 : mother.age < 42 ? 0.05 : 0.02;
  const spacing = since !== null && since < 12 ? 0.5 : 1;
  const health = Number.isFinite(mother.vitals?.health) ? mother.vitals.health : 85;
  const healthFactor = health >= 50 ? 1 : health >= 35 ? 0.75 : health >= 20 ? 0.5 : 0.25;
  const fatherAge = father?.age ?? 30;
  const fatherFactor = fatherAge < 50 ? 1 : fatherAge < 60 ? 0.8 : fatherAge < 70 ? 0.6 : 0.4;
  /* Weak16-A: the score is a 0-100 index. An old or corrupt save holding
     10000 made this a 21.2 "chance" (certainty many times over) and a
     negative score made it negative; both now read as the ends of the
     scale they claim to be on, and the result is a probability. */
  const score = Number.isFinite(S.medical?.fertilityScore)
    ? Math.max(0, Math.min(100, S.medical.fertilityScore)) : 85;
  return Math.max(0, Math.min(1, base * spacing * healthFactor * fatherFactor * (score / 85)));
}

/* ---- CONTRACEPTION (weak16-A) ----
   There was no such decision: turning "trying" off was perfect, free,
   era-less contraception, and turning it on was the only state in which
   a pregnancy could happen at all. A couple who are not trying now say
   how: barrier, pill, long-acting, sterilisation, or openly
   unprotected. Every figure here is MODELLED game tuning, not a sourced
   failure rate or price: failureShare is the share of the unprotected
   monthly chance that remains, prices are shares of the local monthly
   basket in era money, and the era gates are modelled availability, the
   same in all 18 countries (no country's law is invented here).
   An old save has no record and keeps the old behaviour exactly: no
   record, no roll. Only a recorded choice rolls, so nobody's existing
   life gains a surprise pregnancy from a field that did not exist. */
export const CONTRACEPTION_METHODS = {
  unprotected: { label: 'Not trying, no contraception', failureShare: 1, monthlyBasketShare: 0, oneOffBasketShare: 0, fromYear: 1960 },
  barrier: { label: 'Barrier (condoms)', failureShare: 0.07, monthlyBasketShare: 0.02, oneOffBasketShare: 0, fromYear: 1960 },
  pill: { label: 'The pill', failureShare: 0.035, monthlyBasketShare: 0.03, oneOffBasketShare: 0, fromYear: 1961 },
  long_acting: { label: 'Long-acting (IUD / implant)', failureShare: 0.002, monthlyBasketShare: 0, oneOffBasketShare: 1.2, fromYear: 1970 },
  sterilisation: { label: 'Sterilisation (permanent)', failureShare: 0.0005, monthlyBasketShare: 0, oneOffBasketShare: 3, fromYear: 1960, permanent: true },
};
export function contraceptionFor(S, spouseId) {
  const rec = S.marriage?.contraceptionBySpouse?.[spouseId];
  return rec && CONTRACEPTION_METHODS[rec.method] ? rec : null;
}
export function contraceptionQuote(S, spouseId, method) {
  const def = CONTRACEPTION_METHODS[method];
  if (!def) return null;
  const basket = getCountry(S.country).monthlyBasket2026;
  const basketSum = basket.foodAdult + basket.utilities + basket.transport + basket.phoneInternet;
  const monthly = def.monthlyBasketShare
    ? Math.max(1, Math.round(eraLocalCost(basketSum * def.monthlyBasketShare, S.country, S.year))) : 0;
  const oneOff = def.oneOffBasketShare
    ? Math.max(1, Math.round(eraLocalCost(basketSum * def.oneOffBasketShare, S.country, S.year))) : 0;
  const eraLock = S.year < def.fromYear
    ? `Not in ${S.year}: this reaches clinics from ${def.fromYear} (modelled)` : '';
  return { method, label: def.label, monthly, oneOff, eraLock,
    failureShare: def.failureShare, permanent: !!def.permanent, modelled: true,
    line: `${def.label}: modelled failure leaves ${Math.round(def.failureShare * 1000) / 10}% of the unprotected monthly chance` };
}
export function setContraception(S, spouseId, method) {
  const sp = S.people?.[spouseId];
  if (!sp?.alive || !(S.relations.spouseIds || []).includes(spouseId))
    return { ok: false, msg: 'Contraception is a decision with a living spouse.' };
  if (sp.gender === S.player.gender)
    return { ok: false, msg: 'No pregnancy route is modelled for this couple, so no contraception is needed.' };
  if (sp.residenceCountry !== S.country || sp.relationshipProgress?.stage === 'separated')
    return { ok: false, msg: `${sp.firstName} is not living with you, so this decision waits until you share a home.` };
  if (S.player.age < 18 || sp.age < 18)
    return { ok: false, msg: 'Family planning opens at 18.' };
  const current = contraceptionFor(S, spouseId);
  if (current?.method === 'sterilisation' && method !== 'sterilisation')
    return { ok: false, msg: 'Sterilisation was permanent. It cannot be switched back in this game.' };
  if (method === 'none') {
    if (current?.method === 'sterilisation')
      return { ok: false, msg: 'Sterilisation was permanent. It cannot be switched back in this game.' };
    if (S.marriage.contraceptionBySpouse) delete S.marriage.contraceptionBySpouse[spouseId];
    return { ok: true, msg: `No contraception decision recorded with ${sp.firstName}. Nothing is rolled while trying is off.` };
  }
  const q = contraceptionQuote(S, spouseId, method);
  if (!q) return { ok: false, msg: 'Choose a contraception method from the list.' };
  if (q.eraLock) return { ok: false, msg: q.eraLock + '.' };
  if (S.marriage.pregnancy) return { ok: false, msg: 'Already expecting. This decision is for after the birth.' };
  const wants = spouseMind(S, sp).wantsChildren;
  if (method === 'unprotected' && !wants)
    return { ok: false, msg: `${sp.firstName} does not want children, so going unprotected is not a joint decision. Choose a method, or talk first.` };
  if (method === 'sterilisation' && S.player.age < 25)
    return { ok: false, msg: 'Sterilisation is a permanent decision the clinic here books from age 25 (modelled).' };
  if (current?.method === method)
    return { ok: false, msg: `${q.label} is already the recorded decision with ${sp.firstName}.` };
  if (S.money.cash < q.oneOff)
    return { ok: false, msg: `${q.label} costs ${formatMoney(q.oneOff, S.country)} once (modelled). ${cashHoldWords(S.money.cash, S.country, true)}.` };
  if (q.oneOff > 0) walletMove(S, -q.oneOff, `${q.label} with ${sp.firstName} (modelled fee)`, 'medical');
  S.marriage.contraceptionBySpouse = S.marriage.contraceptionBySpouse || {};
  S.marriage.contraceptionBySpouse[spouseId] = {
    method, sinceYear: S.year, sinceMonth: S.month, monthlyLocal: q.monthly, country: S.country,
  };
  setTryingWithSpouse(S, spouseId, false);
  /* Choosing protection while a spouse wants a child is a real
     disagreement, once a year at most so switching methods cannot farm
     or drain the relationship. */
  const now = S.year * 12 + S.month;
  if (method !== 'unprotected' && wants
      && now - (S.marriage.contraceptionDisagreementAt || -99) >= 12) {
    S.marriage.contraceptionDisagreementAt = now;
    if (sp.rel) { sp.rel.affection = clamp(sp.rel.affection - 4); sp.rel.resentment = clamp((sp.rel.resentment || 0) + 5); }
    recordJournal(S, `You and ${sp.firstName} recorded ${q.label.toLowerCase()} for now. ${sp.firstName} still wants a child, and said so plainly.`, 'family');
  } else {
    recordJournal(S, `Family planning with ${sp.firstName}: ${q.label.toLowerCase()}${q.monthly ? `, ${formatMoney(q.monthly, S.country)} a month (modelled)` : ''}${q.oneOff ? `, ${formatMoney(q.oneOff, S.country)} once (modelled)` : ''}. Trying is off.`, 'family');
  }
  return { ok: true, msg: `${q.label} recorded with ${sp.firstName}. Trying is off${q.monthly ? `; ${formatMoney(q.monthly, S.country)} a month (modelled)` : ''}.` };
}
function motherOfCouple(S, spouse) {
  return S.player.gender === 'f'
    ? { id: 'player', person: S.player, father: spouse }
    : { id: spouse.id, person: spouse, father: S.player };
}

/* Household settings the UI used to write directly — now engine functions. */
export function setTryingForBaby(S, value, spouseId = null) {
  ensureTryingBySpouse(S);
  if (value) {
    if (S.marriage.pregnancy) return { ok: false, msg: 'Already expecting a baby.' };
    if (S.player.age < 18) return { ok: false, msg: 'Trying for a baby opens at 18.' };
    const eligible = S.relations.spouseIds.map(id => S.people[id]).filter(p => p?.alive && p.relationshipProgress?.stage !== 'separated' && p.residenceCountry === S.country && p.gender !== S.player.gender && p.age >= 18);
    /* Per spouse: the named spouse, else the first who wants children.
       A first wife who does not want children no longer blocks a
       second wife who does. */
    const sp = spouseId ? eligible.find(p => p.id === spouseId) : (eligible.find(p => spouseMind(S, p).wantsChildren) || eligible[0]);
    if (!sp) return { ok: false, msg: 'No partner ready for family planning.' };
    if (!spouseMind(S, sp).wantsChildren) return { ok: false, msg: sp.firstName + ' does not want children.' };
    const mother = motherOfCouple(S, sp);
    if (mother.person.age >= 46) return { ok: false, msg: 'From 46, no baby with her own eggs. The switch stays off.' };
    if (contraceptionFor(S, sp.id)?.method === 'sterilisation')
      return { ok: false, msg: 'Sterilisation was permanent, so trying cannot switch on with ' + sp.firstName + '.' };
    /* Trying and contraception are opposite decisions for one couple:
       switching trying on ends the recorded method for that spouse. */
    if (S.marriage.contraceptionBySpouse) delete S.marriage.contraceptionBySpouse[sp.id];
    setTryingWithSpouse(S, sp.id, true);
    const left = motherRecoveryMonthsLeft(S, mother.id);
    if (left > 0) {
      const who = mother.id === 'player' ? 'You are' : `${sp.firstName} is`;
      return { ok: true, msg: `Trying is on. ${who} still recovering from the last birth, so the chance starts again in ${left} month${left === 1 ? '' : 's'}.` };
    }
    return { ok: true, msg: `Now trying for a baby with ${sp.firstName}!` };
  }
  if (spouseId) setTryingWithSpouse(S, spouseId, false); else clearAllTrying(S);
  return { ok: true, msg: 'Paused family planning.' };
}

/* ---- ADOPTION / KAFALA / FOSTERING (weak25-A) ----
   Before: one tap placed a child the same month, in a homeless life,
   with no income beyond the fee, single in Egypt/Saudi kafala, with a
   separated spouse's refusal blocking and an abroad spouse named a
   parent; a kafala child then counted as a child heir, took the
   country's nationality on the spot, and fostering did not exist.
   Now a placement is an application: eligibility first, a modelled
   assessment wait, the quoted fee paid in two stages that add up to
   the quote, and a child record that says what the law here made
   them. Egypt, Saudi and the UAE use kafala guardianship (the child
   keeps their own family name, is not made a legal child, and does
   not inherit as a child — a gift or a bequest within the third is
   the road, modelled); elsewhere adoption makes a legal child who
   inherits as one. Fostering is temporary care: an allowance comes
   in monthly, the child keeps their name and family, is no heir,
   and goes back when the placement ends unless it is converted.
   Every wait, age floor and fee here is MODELLED game tuning, not a
   sourced statement of any country's law; the screens say so. */
export const KAFALA_COUNTRIES = ['egy', 'sau', 'uae'];
const PLACEMENT_RULES = {
  egy: { minAge: 25, single: 'woman30', waitMonths: 6, fosterWaitMonths: 3 },
  sau: { minAge: 25, single: 'woman30', waitMonths: 6, fosterWaitMonths: 3 },
  uae: { minAge: 25, single: 'woman30', waitMonths: 6, fosterWaitMonths: 3 },
  deu: { minAge: 25, single: 'yes', waitMonths: 12, fosterWaitMonths: 4 },
  jpn: { minAge: 25, single: 'yes', waitMonths: 12, fosterWaitMonths: 4 },
  ind: { minAge: 25, single: 'yes', waitMonths: 12, fosterWaitMonths: 4 },
  sgp: { minAge: 25, single: 'yes', waitMonths: 12, fosterWaitMonths: 4 },
  tur: { minAge: 25, singleMinAge: 30, single: 'yes', waitMonths: 9, fosterWaitMonths: 3 },
  usa: { minAge: 21, single: 'yes', waitMonths: 6, fosterWaitMonths: 3 },
};
function placementRules(S) {
  return PLACEMENT_RULES[S.country]
    || { minAge: 25, single: 'yes', waitMonths: 9, fosterWaitMonths: 3 };
}
export function adoptionQuote(S) {
  const kafala = KAFALA_COUNTRIES.includes(S.country);
  /* Modelled court/agency budget (not a fee quote): private adoption in the USA is five figures; kafala court costs are lower but never a token sum. */
  const usd2026 = kafala ? 2500 : (S.country === 'usa' ? 25000 : 12000);
  const fee = Math.max(50, Math.round(eraUsdCost(usd2026, S.country, S.year)));
  return { kafala, fee, word: kafala ? 'kafala guardianship' : 'adoption', modelled: true };
}
export function fosterQuote(S) {
  const basket = getCountry(S.country).monthlyBasket2026;
  const allowance = Math.max(1, Math.round(eraLocalCost(basket.foodChild + basket.utilities * 0.4, S.country, S.year)));
  const assessmentFee = Math.max(10, Math.round(eraUsdCost(300, S.country, S.year)));
  return { allowance, assessmentFee, waitMonths: placementRules(S).fosterWaitMonths, modelled: true };
}
function coResidentSpouses(S) {
  return (S.relations.spouseIds || []).map(id => S.people[id])
    .filter(p => p?.alive && p.residenceCountry === S.country
      && p.relationshipProgress?.stage !== 'separated' && p.age >= 18);
}
function placementBlock(S, kind) {
  const rules = placementRules(S);
  const q = adoptionQuote(S);
  const word = kind === 'foster' ? 'Fostering' : (q.kafala ? 'Kafala guardianship' : 'Adoption');
  if (S.legal?.jail?.monthsLeft > 0)
    return `No child is placed with a parent in prison. ${word} waits until you are out (modelled).`;
  if (['homeless', 'street', 'none'].includes(String(S.housing?.mode || '')))
    return `You have no home to bring a child to. Get housed first, then apply (modelled assessment).`;
  if (S.player.age < rules.minAge)
    return `${word} opens at ${rules.minAge} here, with a settled home (modelled).`;
  if (S.player.age > 60)
    return 'Agencies place young children with parents under 60 in this game (modelled).';
  const spouses = coResidentSpouses(S);
  const anySpouse = (S.relations.spouseIds || []).map(id => S.people[id]).filter(p => p?.alive);
  if (kind !== 'foster' && q.kafala && spouses.length === 0
      && !(S.player.gender === 'f' && S.player.age >= 30))
    return 'Kafala here is granted to a married couple living together, or to a single woman of 30 or more (modelled). No child is placed outside that.';
  if (kind !== 'foster' && rules.singleMinAge && spouses.length === 0 && S.player.age < rules.singleMinAge)
    return `A single applicant here must be ${rules.singleMinAge} or more; a married couple may apply younger (modelled).`;
  if (anySpouse.length && spouses.length === 0 && kind !== 'foster')
    return 'Your spouse is not living with you, so a joint placement cannot be assessed. Bring your family together first, or apply when you share a home (modelled).';
  const reluctant = spouses.find(sp => !spouseMind(S, sp).wantsChildren);
  if (reluctant)
    return `${reluctant.firstName} does not want children, so no child is placed with you both.`;
  const minorsAtHome = (S.relations.childIds || [])
    .map(id => S.people[id]).filter(c => c?.alive && c.age < 18).length;
  if (minorsAtHome >= 6)
    return 'Six children under 18 are already being raised here. No agency places another into this home now (modelled).';
  /* Support: a job in the home, or cash that covers the fee and six
     months of the local basket after it. The fee alone is not a plan
     for raising a child. Modelled. */
  const basket = getCountry(S.country).monthlyBasket2026;
  const sixMonths = Math.round(eraLocalCost(
    (basket.foodAdult + basket.foodChild + basket.utilities + basket.transport) * 6,
    S.country, S.year));
  const fee = kind === 'foster' ? fosterQuote(S).assessmentFee : q.fee;
  const earning = !!(S.career?.employed && S.career?.job)
    || spouses.some(sp => (sp.career?.monthlyIncomeNative || 0) > 0);
  if (!earning && S.money.cash < fee + sixMonths)
    return `The assessment asks how the child will be supported: a job in the home, or ${formatMoney(fee + sixMonths, S.country)} in cash (the fee plus six modelled months of household costs). ${cashHoldWords(S.money.cash, S.country, true)}.`;
  return '';
}
export function placementStanding(S) {
  normalizeFamilyPlacementRecords(S);
  const q = adoptionQuote(S);
  const app = S.marriage?.placementApplication || null;
  const fosterChild = (S.relations.childIds || []).map(id => S.people[id])
    .find(c => c?.alive && c.adoptionKind === 'foster');
  const nowAt = S.year * 12 + S.month;
  return {
    kafala: q.kafala, word: q.word, fee: q.fee,
    assessmentFee: Math.round(q.fee * 0.25), completionFee: q.fee - Math.round(q.fee * 0.25),
    waitMonths: placementRules(S).waitMonths, modelled: true,
    block: placementBlock(S, 'adopt'),
    fosterBlock: placementBlock(S, 'foster'),
    foster: fosterQuote(S),
    application: app ? { ...app, monthsLeft: Math.max(0, app.readyAt - nowAt),
      ready: nowAt >= app.readyAt } : null,
    fosterChild: fosterChild ? { id: fosterChild.id, firstName: fosterChild.firstName,
      monthsLeft: Math.max(0, (fosterChild.fosterEndsAt || nowAt) - nowAt),
      allowance: fosterChild.fosterAllowance || 0,
      placedMonths: nowAt - (fosterChild.fosterPlacedAt || nowAt) } : null,
    line: q.kafala
      ? 'Kafala is guardianship, not adoption: the child keeps their own family name, is not made your legal child, and does not inherit from you as a child would (modelled).'
      : 'Adoption makes the child your legal child, with your family name and a child\'s place in inheritance (modelled).',
  };
}
function placeChildRecord(S, kind, spouses) {
  const q = adoptionQuote(S);
  /* Modelled agency practice: the age gap is kept within 45 years, so
     a 60-year-old is placed an older child, never a baby. */
  const minAge = Math.max(0, S.player.age - 45);
  const maxAge = Math.max(minAge, 6);
  const age = randInt(S, minAge, maxAge);
  const child = createPerson(S, {
    role: 'child',
    relationLabel: kind === 'foster' ? 'Foster child'
      : q.kafala ? 'Child (kafala)' : 'Child (adopted)',
    age, birthYear: S.year - age,
    /* A placed child's birthday is not the placement day. The month is
       the child's own, rolled once and recorded. */
    birthMonth: randInt(S, 1, 12),
    familyName: kind === 'adopt' && !q.kafala ? S.player.familyName : undefined,
    /* Kafala and fostering grant no nationality; the child is recorded
       with the nationality of the country they were placed in only
       where adoption itself confers it, modelled. */
    nationality: kind === 'adopt' && !q.kafala ? S.country : (S.homeCountry || S.country),
    residenceCountry: S.country, city: S.city,
    affection: 70, respect: 60, trust: 65,
  });
  child.adopted = kind === 'adopt';
  child.adoptionKind = kind === 'foster' ? 'foster' : (q.kafala ? 'kafala' : 'adoption');
  child.adoptedYear = S.year; child.adoptedMonth = S.month;
  child.guardianIds = ['player', ...spouses.map(sp => sp.id)];
  child.parentIds = [...child.guardianIds];
  child.legalParentIds = kind === 'adopt' && !q.kafala ? [...child.guardianIds] : [];
  child.inheritsAsChild = kind === 'adopt' && !q.kafala;
  child.householdWith = 'player';
  S.people[child.id] = child;
  S.relations.childIds.push(child.id);
  return child;
}
/* One press, three honest states: no application -> apply and pay the
   assessment stage; application waiting -> say how long; application
   ready -> complete the placement and pay the rest. The two stages
   add up to the quoted fee, locked at application. */
export function adoptChild(S) {
  normalizeFamilyPlacementRecords(S);
  const nowAt = S.year * 12 + S.month;
  const app = S.marriage.placementApplication;
  if (app && app.kind === 'adopt') {
    if (nowAt < app.readyAt)
      return { ok: false, msg: `Your ${app.kafala ? 'kafala' : 'adoption'} application is being assessed. A placement can be completed in ${app.readyAt - nowAt} month${app.readyAt - nowAt === 1 ? '' : 's'} (modelled wait); the assessment fee of ${formatMoney(app.paid, app.country)} is already paid.` };
    const block = placementBlock(S, 'adopt');
    if (block) return { ok: false, msg: block };
    const due = app.fee - app.paid;
    if (S.money.cash < due)
      return { ok: false, msg: `Completing the placement costs the remaining ${formatMoney(due, app.country)} of the quoted ${formatMoney(app.fee, app.country)}. ${cashHoldWords(S.money.cash, S.country, true)}.` };
    const spouses = coResidentSpouses(S);
    const child = placeChildRecord(S, 'adopt', spouses);
    S.marriage.placementApplication = null;
    S.marriage.lastAdoptionAt = nowAt;
    walletMove(S, -due, `${app.kafala ? 'Kafala' : 'Adoption'} court and agency fees for ${child.firstName} (completion)`, 'family');
    recordJournal(S, app.kafala
      ? `${child.firstName} joined your family under kafala guardianship, aged ${child.age}. ${child.gender === 'f' ? 'She' : 'He'} keeps the family name ${child.familyName}; you raise ${child.gender === 'f' ? 'her' : 'him'} as your own, and ${child.gender === 'f' ? 'she' : 'he'} does not inherit from you as a child would. Fees were ${formatMoney(app.fee, app.country)} in all (modelled).`
      : `You adopted ${child.firstName}, aged ${child.age}. ${child.fullName} is your legal ${child.gender === 'f' ? 'daughter' : 'son'} now, with a child's place in inheritance. Fees were ${formatMoney(app.fee, app.country)} in all (modelled).`, 'family');
    return { ok: true, msg: `${child.firstName} joined your family (${app.kafala ? 'kafala guardianship' : 'adoption'}, ${formatMoney(app.fee, app.country)} in all, modelled). ${familyArrivalNote(S)}`.trim(), child };
  }
  if (app)
    return { ok: false, msg: `A fostering application is already being assessed, ready in ${Math.max(0, app.readyAt - nowAt)} months (modelled). One application at a time.` };
  if (Number.isFinite(S.marriage?.lastAdoptionAt) && nowAt - S.marriage.lastAdoptionAt < 12)
    return { ok: false, msg: `The last placement is still settling. The next assessment opens in ${12 - (nowAt - S.marriage.lastAdoptionAt)} months (modelled).` };
  const block = placementBlock(S, 'adopt');
  if (block) return { ok: false, msg: block };
  const st = placementStanding(S);
  if (S.money.cash < st.assessmentFee)
    return { ok: false, msg: `${st.word[0].toUpperCase() + st.word.slice(1)} costs ${formatMoney(st.fee, S.country)} in modelled court and agency fees, ${formatMoney(st.assessmentFee, S.country)} of it at application. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  walletMove(S, -st.assessmentFee, `${st.kafala ? 'Kafala' : 'Adoption'} assessment fee (modelled)`, 'family');
  S.marriage.placementApplication = {
    kind: 'adopt', kafala: st.kafala, country: S.country,
    fee: st.fee, paid: st.assessmentFee,
    appliedAt: nowAt, readyAt: nowAt + st.waitMonths,
  };
  recordJournal(S, `You applied for ${st.word}. The assessment takes about ${st.waitMonths} months (modelled); ${formatMoney(st.assessmentFee, S.country)} is paid now and ${formatMoney(st.completionFee, S.country)} completes it, ${formatMoney(st.fee, S.country)} in all.`, 'family');
  return { ok: true, applied: true, msg: `Application lodged for ${st.word}. Assessment about ${st.waitMonths} months (modelled); ${formatMoney(st.assessmentFee, S.country)} paid, ${formatMoney(st.completionFee, S.country)} to complete.` };
}
export function fosterChildAction(S) {
  normalizeFamilyPlacementRecords(S);
  const nowAt = S.year * 12 + S.month;
  const app = S.marriage.placementApplication;
  if (app && app.kind === 'foster') {
    if (nowAt < app.readyAt)
      return { ok: false, msg: `Your fostering assessment is still running. A placement can start in ${app.readyAt - nowAt} month${app.readyAt - nowAt === 1 ? '' : 's'} (modelled wait).` };
    const block = placementBlock(S, 'foster');
    if (block) return { ok: false, msg: block };
    const spouses = coResidentSpouses(S);
    const child = placeChildRecord(S, 'foster', spouses);
    const months = randInt(S, 6, 18);
    child.fosterPlacedAt = nowAt;
    child.fosterEndsAt = nowAt + months;
    child.fosterAllowance = app.allowance;
    S.marriage.placementApplication = null;
    recordJournal(S, `${child.firstName}, aged ${child.age}, came to live with you as a foster child for about ${months} months (modelled). The allowance is ${formatMoney(app.allowance, app.country)} a month; ${child.gender === 'f' ? 'she' : 'he'} keeps the family name ${child.familyName} and is not your legal child.`, 'family');
    return { ok: true, msg: `${child.firstName} is placed with you as a foster child for about ${months} months, allowance ${formatMoney(app.allowance, app.country)} a month (modelled). ${familyArrivalNote(S)}`.trim(), child };
  }
  if (app)
    return { ok: false, msg: `An ${app.kafala ? 'kafala' : 'adoption'} application is already being assessed. One application at a time (modelled).` };
  const st = placementStanding(S);
  if (st.fosterChild)
    return { ok: false, msg: `${st.fosterChild.firstName} is already fostered here, with about ${st.fosterChild.monthsLeft} months of the placement left (modelled).` };
  const block = placementBlock(S, 'foster');
  if (block) return { ok: false, msg: block };
  const fq = fosterQuote(S);
  if (S.money.cash < fq.assessmentFee)
    return { ok: false, msg: `The fostering assessment costs ${formatMoney(fq.assessmentFee, S.country)} (modelled). ${cashHoldWords(S.money.cash, S.country, true)}.` };
  walletMove(S, -fq.assessmentFee, 'Fostering assessment fee (modelled)', 'family');
  S.marriage.placementApplication = {
    kind: 'foster', kafala: false, country: S.country,
    fee: fq.assessmentFee, paid: fq.assessmentFee, allowance: fq.allowance,
    appliedAt: nowAt, readyAt: nowAt + fq.waitMonths,
  };
  recordJournal(S, `You applied to foster. The assessment takes about ${fq.waitMonths} months (modelled); the allowance will be ${formatMoney(fq.allowance, S.country)} a month.`, 'family');
  return { ok: true, applied: true, msg: `Fostering application lodged. Assessment about ${fq.waitMonths} months (modelled), then an allowance of ${formatMoney(fq.allowance, S.country)} a month.` };
}
/* A foster placement that has run a year can become permanent where
   the permanent route itself is open to this household. */
export function convertFosterPlacement(S) {
  normalizeFamilyPlacementRecords(S);
  const nowAt = S.year * 12 + S.month;
  const child = (S.relations.childIds || []).map(id => S.people[id])
    .find(c => c?.alive && c.adoptionKind === 'foster');
  if (!child) return { ok: false, msg: 'No foster child is placed here to convert.' };
  if (nowAt - (child.fosterPlacedAt || nowAt) < 12)
    return { ok: false, msg: `${child.firstName} has been with you ${nowAt - (child.fosterPlacedAt || nowAt)} months. A permanent placement is assessed after 12 months together (modelled).` };
  const block = placementBlock(S, 'adopt');
  if (block) return { ok: false, msg: block };
  const q = adoptionQuote(S);
  if (S.money.cash < q.fee)
    return { ok: false, msg: `Making the placement permanent costs ${formatMoney(q.fee, S.country)} in modelled fees. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  const spouses = coResidentSpouses(S);
  child.adopted = true;
  child.adoptionKind = q.kafala ? 'kafala' : 'adoption';
  child.relationLabel = q.kafala ? 'Child (kafala)' : 'Child (adopted)';
  child.adoptedYear = S.year; child.adoptedMonth = S.month;
  child.guardianIds = ['player', ...spouses.map(sp => sp.id)];
  child.parentIds = [...child.guardianIds];
  child.legalParentIds = q.kafala ? [] : [...child.guardianIds];
  child.inheritsAsChild = !q.kafala;
  if (!q.kafala) { child.familyName = S.player.familyName; child.fullName = `${child.firstName} ${child.familyName}`; child.nationality = S.country; }
  delete child.fosterEndsAt; delete child.fosterAllowance;
  S.marriage.lastAdoptionAt = nowAt;
  walletMove(S, -q.fee, `${q.kafala ? 'Kafala' : 'Adoption'} fees for ${child.firstName}, converted from fostering (modelled)`, 'family');
  recordJournal(S, q.kafala
    ? `${child.firstName}'s foster placement became kafala guardianship. ${child.gender === 'f' ? 'She' : 'He'} keeps the family name ${child.familyName} and does not inherit from you as a child would. Fees were ${formatMoney(q.fee, S.country)} (modelled).`
    : `You adopted ${child.firstName}, who came to you as a foster child. ${child.fullName} is your legal ${child.gender === 'f' ? 'daughter' : 'son'} now. Fees were ${formatMoney(q.fee, S.country)} (modelled).`, 'family');
  return { ok: true, msg: `${child.firstName} is now placed permanently (${q.word}, ${formatMoney(q.fee, S.country)} modelled).`, child };
}
export function cancelPlacementApplication(S) {
  normalizeFamilyPlacementRecords(S);
  const app = S.marriage.placementApplication;
  if (!app) return { ok: false, msg: 'No placement application is running.' };
  S.marriage.placementApplication = null;
  recordJournal(S, `You withdrew the ${app.kind === 'foster' ? 'fostering' : app.kafala ? 'kafala' : 'adoption'} application. The ${formatMoney(app.paid, app.country)} already paid covered the assessment and is not returned (modelled).`, 'family');
  return { ok: true, msg: `Application withdrawn. The ${formatMoney(app.paid, app.country)} assessment fee is not returned (modelled).` };
}
/* Monthly: foster allowance in, foster placement ends on its date,
   and a ready application is announced once. */
export function tickFamilyPlacements(S) {
  normalizeFamilyPlacementRecords(S);
  const nowAt = S.year * 12 + S.month;
  const app = S.marriage.placementApplication;
  if (app && nowAt >= app.readyAt && !app.announced) {
    app.announced = true;
    recordJournal(S, app.kind === 'foster'
      ? 'The fostering assessment is complete. A placement can start now (modelled).'
      : `The ${app.kafala ? 'kafala' : 'adoption'} assessment is complete. A placement can be completed now for the remaining ${formatMoney(app.fee - app.paid, app.country)} (modelled).`, 'family');
  }
  for (const id of [...(S.relations.childIds || [])]) {
    const child = S.people[id];
    if (!child?.alive || child.adoptionKind !== 'foster') continue;
    if (child.fosterAllowance > 0)
      walletMove(S, child.fosterAllowance, `Fostering allowance for ${child.firstName} (modelled)`, 'family');
    if (Number.isFinite(child.fosterEndsAt) && nowAt >= child.fosterEndsAt) {
      child.householdWith = 'agency';
      child.relationLabel = 'Foster child (placement ended)';
      S.relations.childIds = S.relations.childIds.filter(x => x !== id);
      recordJournal(S, `${child.firstName}'s foster placement ended, and ${child.gender === 'f' ? 'she' : 'he'} went back to ${child.gender === 'f' ? 'her' : 'his'} own family and the agency's care, aged ${child.age}. The allowance stops with the placement (modelled).`, 'family');
    }
  }
  tickSurrogacy(S);
}
/* Old-save repair: a placed child from before this record existed
   gets the kind their country and flags prove, the inheritance truth
   that follows from it, and guardian ids from the parent record.
   Nothing is invented beyond that; a corrupt application is dropped
   rather than charged against. */
export function normalizeFamilyPlacementRecords(S) {
  if (!S.marriage || typeof S.marriage !== 'object') S.marriage = {};
  const app = S.marriage.placementApplication;
  if (app && (typeof app !== 'object' || !['adopt', 'foster'].includes(app.kind)
      || !Number.isFinite(app.readyAt) || !Number.isFinite(app.fee)
      || !Number.isFinite(app.paid) || app.paid < 0 || app.paid > app.fee))
    S.marriage.placementApplication = null;
  const sg = S.marriage.surrogacy;
  if (sg && (typeof sg !== 'object' || !['matching', 'pregnant'].includes(sg.stage)
      || !Number.isFinite(sg.monthsLeft) || !Number.isFinite(sg.totalFee)
      || !Number.isFinite(sg.paid) || sg.paid < 0 || sg.paid > sg.totalFee))
    S.marriage.surrogacy = null;
  for (const child of Object.values(S.people || {})) {
    if (!child || (child.role !== 'child' && !child.adopted)) continue;
    if (child.adopted && !child.adoptionKind)
      child.adoptionKind = KAFALA_COUNTRIES.includes(S.country) ? 'kafala' : 'adoption';
    if (!child.adoptionKind) continue;
    if (child.inheritsAsChild == null)
      child.inheritsAsChild = child.adoptionKind === 'adoption';
    if (!Array.isArray(child.guardianIds) || !child.guardianIds.length)
      child.guardianIds = Array.isArray(child.parentIds) && child.parentIds.length
        ? [...child.parentIds] : ['player'];
    if (!Array.isArray(child.legalParentIds))
      child.legalParentIds = child.adoptionKind === 'adoption' ? [...child.guardianIds] : [];
    if (!Number.isFinite(child.adoptedMonth)) child.adoptedMonth = child.birthMonth || 1;
    if (child.adoptionKind === 'foster' && !Number.isFinite(child.fosterEndsAt))
      child.fosterEndsAt = S.year * 12 + S.month + 6;
  }
}

/* ---- DONOR AND SURROGACY LEGALITY (weak25-A) ----
   Before: every country gave the same dead end — "Donor and
   surrogate routes are not covered" — in Cairo and in California
   alike, at 47 and at 30. The table below is a MODELLED
   simplification of each country's stance, labelled as such on
   screen, never a sourced statement of law: third-party conception
   is banned in Egypt, Saudi, the UAE and Turkey; surrogacy is
   banned across most of Europe and in Japan and Singapore while
   donor conception is allowed there (sperm only in Germany,
   Switzerland and Japan, modelled); the UK, Canada, Australia, the
   Netherlands and Brazil allow altruistic surrogacy only; the USA
   is modelled as commercial where state law allows; India is
   modelled commercial to 2020 and altruistic-only from 2021.
   Era gates are modelled clinic availability, like IVF's own. */
const THIRD_PARTY_RULES = {
  egy: { donor: 'banned', surrogacy: 'banned' },
  sau: { donor: 'banned', surrogacy: 'banned' },
  uae: { donor: 'banned', surrogacy: 'banned' },
  tur: { donor: 'banned', surrogacy: 'banned' },
  deu: { donor: 'sperm', surrogacy: 'banned' },
  che: { donor: 'sperm', surrogacy: 'banned' },
  jpn: { donor: 'sperm', surrogacy: 'banned' },
  fra: { donor: 'both', surrogacy: 'banned' },
  ita: { donor: 'both', surrogacy: 'banned', donorBannedYears: [2004, 2014] },
  swe: { donor: 'both', surrogacy: 'banned' },
  sgp: { donor: 'both', surrogacy: 'banned' },
  gbr: { donor: 'both', surrogacy: 'altruistic', surrogacyFrom: 1985 },
  can: { donor: 'both', surrogacy: 'altruistic', surrogacyFrom: 1988 },
  aus: { donor: 'both', surrogacy: 'altruistic', surrogacyFrom: 1988 },
  nld: { donor: 'both', surrogacy: 'altruistic', surrogacyFrom: 1990 },
  bra: { donor: 'both', surrogacy: 'altruistic', surrogacyFrom: 1992 },
  ind: { donor: 'both', surrogacy: 'commercial', surrogacyFrom: 2002, altruisticFrom: 2021 },
  usa: { donor: 'both', surrogacy: 'commercial', surrogacyFrom: 1980 },
};
export function fertilityLegality(S) {
  const r = THIRD_PARTY_RULES[S.country] || { donor: 'both', surrogacy: 'banned' };
  const donorBannedNow = r.donor === 'banned'
    || (r.donorBannedYears && S.year >= r.donorBannedYears[0] && S.year <= r.donorBannedYears[1]);
  const donorEgg = !donorBannedNow && r.donor === 'both' && S.year >= 1984;
  const donorSperm = !donorBannedNow && r.donor !== 'banned';
  let surrogacy = r.surrogacy;
  if (surrogacy !== 'banned' && S.year < (r.surrogacyFrom || 0)) surrogacy = 'not_yet';
  if (surrogacy === 'commercial' && r.altruisticFrom && S.year >= r.altruisticFrom)
    surrogacy = 'altruistic';
  const country = getCountry(S.country).name;
  const donorLine = donorBannedNow
    ? `Donor egg and donor sperm conception are not lawful in ${country} in this game (modelled): treatment here uses the married couple's own egg and sperm only.`
    : r.donor === 'sperm'
      ? `Donor sperm conception is allowed in ${country} in this game, donor egg is not (modelled).`
      : S.year < 1984
        ? `Donor sperm conception is allowed in ${country} in this game; donor-egg IVF reaches clinics from 1984 (modelled).`
        : `Donor egg and donor sperm conception are allowed for a married couple in ${country} in this game (modelled).`;
  const surrogacyLine = surrogacy === 'banned'
    ? `Surrogacy is not lawful in ${country} in this game (modelled), paid or unpaid.`
    : surrogacy === 'not_yet'
      ? `Surrogacy is not a clinic route in ${country} in ${S.year} in this game; it opens from ${r.surrogacyFrom} (modelled).`
      : surrogacy === 'altruistic'
        ? `Only altruistic surrogacy is allowed in ${country} in this game (modelled): expenses and legal costs, no fee for the surrogate.`
        : `Commercial surrogacy is a clinic route in ${country} in this game where state law allows it (modelled).`;
  return { donorEgg, donorSperm, surrogacy, modelled: true,
    line: `${donorLine} ${surrogacyLine}` };
}
function donorSpouse(S) {
  const spouses = coResidentSpouses(S).filter(sp => sp.gender !== S.player.gender);
  return spouses.find(sp => spouseMind(S, sp).wantsChildren) || spouses[0] || null;
}
export function donorQuote(S, kind) {
  const usd2026 = kind === 'donor_egg' ? 28000 : 2500;
  const fee = Math.max(1, Math.round(eraUsdCost(usd2026, S.country, S.year)));
  const partner = donorSpouse(S);
  const motherAge = S.player.gender === 'f' ? S.player.age : (partner?.age ?? 30);
  const successChance = kind === 'donor_egg' ? 0.45
    : motherAge < 35 ? 0.15 : motherAge < 38 ? 0.11 : motherAge < 41 ? 0.07 : 0.04;
  return { kind, fee, successChance, modelled: true };
}
export function startDonorCycle(S, kind) {
  if (!['donor_egg', 'donor_sperm'].includes(kind))
    return { ok: false, msg: 'Choose a donor egg or donor sperm cycle.' };
  const legal = fertilityLegality(S);
  if (kind === 'donor_egg' && !legal.donorEgg)
    return { ok: false, msg: legal.line };
  if (kind === 'donor_sperm' && !legal.donorSperm)
    return { ok: false, msg: legal.line };
  if (S.player.age < 18) return { ok: false, msg: 'Chance of a baby treatment is available to adults.' };
  if (S.marriage.pregnancy) return { ok: false, msg: 'Already expecting. No further chance of a baby cycle is needed.' };
  const partner = donorSpouse(S);
  if (!partner)
    return { ok: false, msg: 'This donor route is modelled for a married couple living together, and you have no spouse of the opposite sex at home. Single and same-sex routes are not modelled here.' };
  if (!spouseMind(S, partner).wantsChildren)
    return { ok: false, msg: `${partner.firstName} does not want children, so no donor cycle is booked.` };
  const contra = contraceptionFor(S, partner.id);
  if (contra?.method === 'sterilisation')
    return { ok: false, msg: 'Sterilisation was permanent, so the clinic cannot help this couple conceive.' };
  if (contra)
    return { ok: false, msg: `A contraception decision is recorded with ${partner.firstName}. End it under Relationships & Marriage before a clinic cycle.` };
  const motherId = S.player.gender === 'f' ? 'player' : partner.id;
  const motherAge = S.player.gender === 'f' ? S.player.age : partner.age;
  const cap = kind === 'donor_egg' ? 50 : 46;
  if (motherAge >= cap)
    return { ok: false, msg: kind === 'donor_egg'
      ? 'Donor-egg cycles are modelled only below age 50 for the mother who carries the pregnancy.'
      : 'Donor-sperm cycles with her own eggs are covered only below age 46.' };
  const recoveryLeft = motherRecoveryMonthsLeft(S, motherId);
  if (recoveryLeft > 0)
    return { ok: false, msg: `Still recovering from the last birth. A cycle can start again in ${recoveryLeft} month${recoveryLeft === 1 ? '' : 's'}.` };
  if (S.medical?.lastFertilityCycleYear === S.year && S.medical?.lastFertilityCycleMonth === S.month)
    return { ok: false, msg: 'Wait until next month before another chance of a baby cycle.' };
  const q = donorQuote(S, kind);
  if (S.money.cash < q.fee)
    return { ok: false, msg: `A ${kind === 'donor_egg' ? 'donor-egg IVF' : 'donor-sperm'} cycle costs ${formatMoney(q.fee, S.country)} (modelled). ${cashHoldWords(S.money.cash, S.country, true)}.` };
  S.medical.lastFertilityCycleYear = S.year; S.medical.lastFertilityCycleMonth = S.month;
  walletMove(S, -q.fee, `${kind === 'donor_egg' ? 'Donor-egg IVF' : 'Donor-sperm'} cycle (modelled fee)`, 'medical');
  if (chance(S, q.successChance)) {
    const started = startPregnancy(S, motherId, { twinChance: 0.08, donorEgg: kind === 'donor_egg', conceptionRoute: kind });
    if (started.ok) {
      recordJournal(S, `Joyful news from the clinic. The ${kind === 'donor_egg' ? 'donor-egg IVF' : 'donor-sperm'} cycle worked; a baby is due in 9 months. The child will be recorded as yours and ${partner.firstName}'s legal child (modelled).`, 'milestone');
      return { ok: true, msg: `${kind === 'donor_egg' ? 'Donor-egg IVF' : 'Donor-sperm cycle'} succeeded: expecting in 9 months!` };
    }
  }
  recordJournal(S, `Completed a ${kind === 'donor_egg' ? 'donor-egg IVF' : 'donor-sperm'} cycle for ${formatMoney(q.fee, S.country)} (modelled); no pregnancy this cycle.`, 'health');
  return { ok: true, msg: 'Donor cycle completed. No pregnancy this cycle.' };
}
export function surrogacyQuote(S) {
  const legal = fertilityLegality(S);
  const partner = donorSpouse(S);
  const motherAge = S.player.gender === 'f' ? S.player.age : (partner?.age ?? 30);
  const donorEgg = motherAge >= 46;
  const usd2026 = legal.surrogacy === 'commercial' ? 120000 : 45000;
  const totalFee = Math.max(1, Math.round(eraUsdCost(usd2026 + (donorEgg ? 15000 : 0), S.country, S.year)));
  const stages = [Math.round(totalFee * 0.25), Math.round(totalFee * 0.5)];
  stages.push(totalFee - stages[0] - stages[1]);
  return { kind: legal.surrogacy, totalFee, stages, donorEgg,
    matchingMonths: legal.surrogacy === 'commercial' ? 6 : 12,
    pregnancyMonths: 9, modelled: true, legality: legal };
}
export function surrogacyStanding(S) {
  normalizeFamilyPlacementRecords(S);
  const q = surrogacyQuote(S);
  const rec = S.marriage?.surrogacy || null;
  return { ...q, record: rec ? { ...rec } : null,
    line: rec
      ? `Surrogacy (${rec.kind}, modelled): ${rec.stage === 'matching' ? 'matching with a surrogate' : 'the surrogate is pregnant'}, about ${rec.monthsLeft} months to the next stage; ${formatMoney(rec.paid, rec.country)} of ${formatMoney(rec.totalFee, rec.country)} paid.`
      : q.legality.line };
}
export function startSurrogacy(S) {
  normalizeFamilyPlacementRecords(S);
  const legal = fertilityLegality(S);
  if (!['altruistic', 'commercial'].includes(legal.surrogacy))
    return { ok: false, msg: legal.line };
  if (S.marriage.surrogacy)
    return { ok: false, msg: surrogacyStanding(S).line };
  if (S.marriage.pregnancy)
    return { ok: false, msg: 'Already expecting. No surrogacy arrangement is opened beside a pregnancy.' };
  if (S.legal?.jail?.monthsLeft > 0)
    return { ok: false, msg: 'No surrogacy arrangement is opened from prison (modelled).' };
  if (['homeless', 'street', 'none'].includes(String(S.housing?.mode || '')))
    return { ok: false, msg: 'You have no home to bring a baby to. Get housed first (modelled).' };
  const partner = donorSpouse(S);
  if (!partner)
    return { ok: false, msg: 'Surrogacy here is modelled for a married couple living together, and you have no spouse of the opposite sex at home. Single and same-sex routes are not modelled here.' };
  if (!spouseMind(S, partner).wantsChildren)
    return { ok: false, msg: `${partner.firstName} does not want children, so no surrogacy arrangement is opened.` };
  if (S.player.age < 25 || S.player.age > 55 || partner.age > 55)
    return { ok: false, msg: 'Clinics here open surrogacy for intended parents aged 25 to 55 (modelled).' };
  const q = surrogacyQuote(S);
  if (q.donorEgg && !legal.donorEgg)
    return { ok: false, msg: `At the intended mother's age this arrangement needs a donor egg as well. ${legal.line}` };
  if (S.money.cash < q.stages[0])
    return { ok: false, msg: `${q.kind === 'commercial' ? 'Commercial' : 'Altruistic'} surrogacy costs ${formatMoney(q.totalFee, S.country)} in all (modelled), ${formatMoney(q.stages[0], S.country)} of it at signing. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  walletMove(S, -q.stages[0], `Surrogacy arrangement signed (${q.kind}, modelled first stage)`, 'medical');
  S.marriage.surrogacy = {
    stage: 'matching', kind: q.kind, country: S.country, spouseId: partner.id,
    donorEgg: q.donorEgg, totalFee: q.totalFee, stages: q.stages,
    paid: q.stages[0], monthsLeft: q.matchingMonths,
    startedAt: S.year * 12 + S.month,
  };
  recordJournal(S, `You and ${partner.firstName} signed a ${q.kind} surrogacy arrangement${q.donorEgg ? ' with a donor egg' : ''}. Matching takes about ${q.matchingMonths} months, then a 9-month pregnancy (modelled); ${formatMoney(q.stages[0], S.country)} is paid of ${formatMoney(q.totalFee, S.country)} in all.`, 'family');
  return { ok: true, msg: `Surrogacy arrangement signed (${q.kind}, modelled). Matching about ${q.matchingMonths} months; ${formatMoney(q.stages[0], S.country)} paid of ${formatMoney(q.totalFee, S.country)}.` };
}
export function cancelSurrogacy(S) {
  normalizeFamilyPlacementRecords(S);
  const rec = S.marriage.surrogacy;
  if (!rec) return { ok: false, msg: 'No surrogacy arrangement is running.' };
  if (rec.stage === 'pregnant')
    return { ok: false, msg: 'The surrogate is pregnant. This arrangement cannot be cancelled now (modelled).' };
  S.marriage.surrogacy = null;
  recordJournal(S, `You ended the surrogacy arrangement before a pregnancy. The ${formatMoney(rec.paid, rec.country)} already paid covered matching and legal work and is not returned (modelled).`, 'family');
  return { ok: true, msg: `Surrogacy arrangement ended. The ${formatMoney(rec.paid, rec.country)} already paid is not returned (modelled).` };
}
function tickSurrogacy(S) {
  const rec = S.marriage?.surrogacy;
  if (!rec) return;
  const partner = S.people[rec.spouseId];
  const partnerOk = partner?.alive && partner.residenceCountry === S.country
    && partner.relationshipProgress?.stage !== 'separated';
  if (!partnerOk || S.country !== rec.country) {
    if (!rec.pausedJournalAt || S.year * 12 + S.month - rec.pausedJournalAt >= 12) {
      rec.pausedJournalAt = S.year * 12 + S.month;
      recordJournal(S, 'The surrogacy arrangement is paused: it continues when you and your spouse are living together in the country where it was signed (modelled).', 'family');
    }
    return;
  }
  rec.monthsLeft -= 1;
  if (rec.monthsLeft > 0) return;
  if (rec.stage === 'matching') {
    const due = rec.stages[1];
    if (S.money.cash < due) {
      rec.monthsLeft = 1;
      if (!rec.pausedJournalAt || S.year * 12 + S.month - rec.pausedJournalAt >= 12) {
        rec.pausedJournalAt = S.year * 12 + S.month;
        recordJournal(S, `A surrogate is matched, but the next stage costs ${formatMoney(due, rec.country)} (modelled) and cash does not cover it. The arrangement waits, and nothing more is charged until it does.`, 'family');
      }
      return;
    }
    walletMove(S, -due, `Surrogacy pregnancy stage (${rec.kind}, modelled)`, 'medical');
    rec.paid += due;
    rec.stage = 'pregnant';
    rec.monthsLeft = 9;
    recordJournal(S, `The surrogate is pregnant. The baby is due in 9 months; ${formatMoney(rec.paid, rec.country)} of ${formatMoney(rec.totalFee, rec.country)} is paid (modelled).`, 'milestone');
    return;
  }
  const due = rec.totalFee - rec.paid;
  if (S.money.cash < due) {
    rec.monthsLeft = 1;
    if (!rec.pausedJournalAt || S.year * 12 + S.month - rec.pausedJournalAt >= 12) {
      rec.pausedJournalAt = S.year * 12 + S.month;
      recordJournal(S, `The baby is due, but the final stage costs ${formatMoney(due, rec.country)} (modelled) and cash does not cover it. The parentage stage waits until it does; no further charge is made meanwhile.`, 'family');
    }
    return;
  }
  walletMove(S, -due, `Surrogacy birth and parentage stage (${rec.kind}, modelled)`, 'medical');
  rec.paid += due;
  S.marriage.surrogacy = null;
  const surname = S.player.gender === 'm' ? S.player.familyName : partner.familyName;
  const citizenships = childCitizenshipsAtBirth({
    birthCountry: S.country,
    parentCitizenships: S.legal.citizenships,
    otherParentCitizenships: Array.isArray(partner.citizenships) ? partner.citizenships : [],
    parentResidencyKind: S.legal.residency.kind,
  });
  const baby = createPerson(S, {
    gender: chance(S, 0.5) ? 'm' : 'f',
    familyName: surname, age: 0, birthYear: S.year, birthMonth: S.month,
    role: 'child', relationLabel: 'Child (surrogacy)',
    nationality: citizenships[0] || S.homeCountry, citizenships,
    residenceCountry: S.country, city: S.city,
    affection: 85, trust: 80, respect: 70,
  });
  baby.parentIds = ['player', partner.id];
  baby.guardianIds = ['player', partner.id];
  baby.legalParentIds = ['player', partner.id];
  baby.inheritsAsChild = true;
  baby.conceptionRoute = rec.donorEgg ? 'surrogacy_donor_egg' : 'surrogacy';
  baby.householdWith = 'player';
  inheritNewborn(baby, [{ ...S.player, gender: S.player.gender }, partner], S.country);
  S.people[baby.id] = baby;
  S.relations.childIds.push(baby.id);
  S.marriage.lastBirthByMother = S.marriage.lastBirthByMother || {};
  recordJournal(S, `Your ${baby.gender === 'f' ? 'daughter' : 'son'} ${baby.fullName} was born through the ${rec.kind} surrogacy arrangement, and the parentage order records you and ${partner.firstName} as the legal parents (modelled). ${formatMoney(rec.totalFee, rec.country)} was paid in all.`, 'milestone');
}

export function cycleHouseholdSplit(S) {
  const order = ['traditional_provider', 'shared_50_50', 'proportional'];
  S.marriage.householdSplit = order[(order.indexOf(S.marriage.householdSplit) + 1) % order.length];
  return { ok: true, msg: `Home money: ${{ traditional_provider: 'one pays for all', shared_50_50: 'shared 50/50', proportional: 'share by income' }[S.marriage.householdSplit]}.` };
}

/* Weak16-A old-save repair: a pregnancy record with dueMonths missing or
   NaN never counted down (NaN - 1 is NaN, never <= 0), so the mother was
   pregnant for life, and a checkupsDone that was not a list crashed the
   tick on push. The record is read back into shape: months left derived
   from the conception turn when that is on record, else the full nine
   (nothing better is recorded, and the alternative was forever). */
export function normalizePregnancyRecord(S) {
  const p = S.marriage?.pregnancy;
  if (!p || typeof p !== 'object') { if (S.marriage) S.marriage.pregnancy = null; return null; }
  if (!Number.isFinite(p.dueMonths) || p.dueMonths < 1 || p.dueMonths > 9) {
    const elapsed = Number.isFinite(p.conceptionTurn) && Number.isFinite(S.turn)
      ? Math.max(0, S.turn - p.conceptionTurn) : 0;
    p.dueMonths = Math.max(1, Math.min(9, 9 - elapsed));
  }
  p.dueMonths = Math.round(p.dueMonths);
  if (!Array.isArray(p.checkupsDone)) p.checkupsDone = [];
  p.checkupsDone = p.checkupsDone.filter(m => [2, 4, 6, 8].includes(m));
  p.babyCount = Math.max(1, Math.min(3, Math.round(p.babyCount) || 1));
  if (!['public', 'private', 'auto'].includes(p.careRoute)) p.careRoute = 'auto';
  return p;
}
/* Pregnancy care, quoted before it is charged. The checkup and delivery
   used to auto-buy private care whenever cash happened to cover it and
   fall back to a free public clinic when it did not, with no price shown
   anywhere and health cover ignored. One quote now: public cover first,
   then health cover at the same modelled 45% share surgery uses, and a
   route the player chose. 'auto' is the old behaviour, kept for old
   saves until a route is picked. All figures modelled. */
export function pregnancyCareQuote(S) {
  const cObj = getCountry(S.country);
  const afterPublic = 1 - (cObj.healthcare.publicCoveragePct || 0) * 0.6;
  const insured = !!(S.insurance?.health || S.insurance?.employerHealth || S.medical?.healthInsurance);
  const coverShare = insured ? 0.45 : 0;
  const price = mult => Math.max(0, Math.round(
    eraLocalCost(cObj.healthcare.checkup2026 * mult, S.country, S.year) * afterPublic * (1 - coverShare)));
  return { checkup: price(1), delivery: price(5), insured, coverShare, modelled: true,
    route: normalizePregnancyRecord(S)?.careRoute || 'auto' };
}
export function setPregnancyCareRoute(S, route) {
  const p = normalizePregnancyRecord(S);
  if (!p) return { ok: false, msg: 'Nobody is expecting, so there is no care route to choose.' };
  if (!['public', 'private'].includes(route)) return { ok: false, msg: 'Choose public or private pregnancy care.' };
  p.careRoute = route;
  const q = pregnancyCareQuote(S);
  return { ok: true, msg: route === 'public'
    ? 'Pregnancy care will be at the public clinic, with no private bill (modelled).'
    : `Private pregnancy care chosen: checkups ${formatMoney(q.checkup, S.country)} each and delivery ${formatMoney(q.delivery, S.country)} (modelled${q.insured ? ', after your health cover' : ''}), charged only if cash covers each bill, else the public clinic.` };
}

/* THE one pregnancy writer (D4): the monthly tick and the IVF clinic both
   open a pregnancy through here, so there is exactly one record and one shape. */
export function startPregnancy(S, motherId, opts = {}) {
  if (S.marriage.pregnancy) return { ok: false, msg: 'Already expecting.' };
  const mother = motherId === 'player' ? S.player : S.people[motherId];
  if (!mother || mother.alive === false || mother.gender !== 'f') return { ok: false, msg: 'No mother ready for a pregnancy.' };
  if (mother.age < 18) return { ok: false, msg: 'A pregnancy opens at 18.' };
  if (mother.age >= 46 && !opts.donorEgg) return { ok: false, msg: 'From 46, no baby with her own eggs.' };
  if (mother.age >= 50) return { ok: false, msg: 'A pregnancy is modelled only below age 50.' };
  const left = motherRecoveryMonthsLeft(S, motherId);
  if (left > 0) return { ok: false, msg: `Still recovering from the last birth. The chance starts again in ${left} month${left === 1 ? '' : 's'}.` };
  const familyPartner=motherId&&motherId!=='player'?S.people[motherId]:S.relations.spouseIds.map(id=>S.people[id]).find(p=>p?.alive&&p.gender!==S.player.gender);
  /* Trying and the clinic need a spouse who wants a child. A recorded
     contraception failure does not ask again: the method was the joint
     decision, and its failure is exactly what it failed to prevent. */
  if(familyPartner&&opts.conceptionRoute!=='contraception_failure'&&!spouseMind(S,familyPartner).wantsChildren)return{ok:false,msg:familyPartner.firstName+' does not want children.'};
  const couple = opts.coupleId
    ? S.marriage.couples.find(c => c.id === opts.coupleId)
    : (motherId && motherId !== 'player' ? getCoupleForSpouse(S, motherId) : getActiveCoupleForPlayer(S));
  S.marriage.pregnancy = {
    motherId,
    conceptionTurn: S.turn,
    dueMonths: 9,
    /* Twins were recorded on the pregnancy and then ignored at delivery.
       Modelled: about 15 in 1,000 natural pregnancies; the clinic passes
       its own higher chance. */
    babyCount: opts.babyCount || (chance(S, opts.twinChance ?? 0.015) ? 2 : 1),
    coupleId: couple ? couple.id : null,
    conceptionRoute: opts.conceptionRoute || 'natural'
  };
  return { ok: true };
}

function getActiveCoupleForPlayer(S) {
  return (S.marriage.couples || []).find(c =>
    c && c.partners && c.partners.includes('player') &&
    (c.stage === 'married' || c.stage === 'engaged')
  ) || null;
}

/* v376 — WHAT THE CEREMONY ACTUALLY CHARGES, IN ONE PLACE.
   The People tab used to print each venue's button as venue + prompt Mahr and
   leave out the Gehaz home setup the same tap also charges, so the number on
   the button was never the number taken. celebrateWedding() now reads its
   parts from here and the venue cards render the same parts, so the screen and
   the wallet cannot disagree. GAME DESIGN (mine, unsourced): show every part
   of a price before the tap, and say which part the family covers, because
   that is the only part you do not need in cash. */
/* v702 - WHAT THE GEHAZ CREDIT ACTUALLY BUYS. The card subtracted every
   pound ever spent furnishing any home, anywhere, from the cost of furnishing
   the marital home: two UK flats furnished 922,713 EGP of credit against a
   Cairo wedding, for a player living in his parents' flat. Furniture bought
   for a let does not furnish a home in another country, so the credit now
   counts only furnishing bought in the same country as the marital home. The
   rest stays where it is, on the flats it was bought for. */
export function gehazCreditLocal(S) {
  const country = S.country;
  let sum = 0;
  for (const prop of (S.housing && S.housing.properties) || []) {
    const g = Number(prop && prop.gehazInvestedLocal) || 0;
    if (!(g > 0)) continue;
    if ((prop.country || country) !== country) continue;
    sum += g;
  }
  return Math.round(sum);
}

export function weddingCostQuote(S, venueId = null) {
  const eng = S.marriage && S.marriage.engagement;
  if (!eng) return null;
  const partner = S.people[eng.partnerId];
  if (!partner || !partner.alive) return null;

  const prof = marriageProfileForPlayer(S);
  const cObj = getCountry(S.country);
  const venue = prof.venues2026.find(v => v.id === venueId) || prof.venues2026[0];
  const venueCost = eraLocalCost(venue.cost, S.country, S.year);
  const mahrPromptDue = S.player.gender === 'm' ? (eng.mahrPrompt || 0) : 0;
  const rawFurnishNeed = (maritalHomeStanding(S).ok && prof.hasQaimaList)
    ? Math.round(eraLocalCost(cObj.monthlyBasket2026.rentStandard * 2.5, S.country, S.year) * (1 - (prof.gehazBrideSharePct || 0.3)))
    : 0;
  /* Causal Gehaz Chain: rooms already furnished on your 3D Home Blueprint reduce remaining setup cost! */
  const gehazCredit = gehazCreditLocal(S);
  const furnishCost = Math.max(0, rawFurnishNeed - gehazCredit);
  const totalDue = venueCost + mahrPromptDue + furnishCost;
  const familyShare = weddingHelpQuote(S, venueCost, partner.id); /* the family portion settles at payment, so you need only the rest in cash */
  /* Playtest: Family Home card stated 32,805 and cash looked unchanged.
     The prompt Mahr is paid TO the bride at the same ceremony, so the
     quote carries it and the net cash movement, not just the bill. */
  const mahrReceived = (S.player.gender === 'f' && prof.hasMahr) ? Math.round(eng.mahrPrompt || 0) : 0;
  const cashNeeded = Math.max(0, totalDue - familyShare);
  /* Guest envelopes are part of the quote, not a surprise after it: a
     fixed share of the venue cost from the warm circle on record, the
     same figure celebrateWedding pays in. Quoted share and cash fall
     therefore reconcile to the unit. */
  const warmCircle = Object.values(S.people).filter(p => p && p.alive && p.id !== 'player' && (p.rel?.affection || 0) >= 55).length;
  const guestGiftPct = Math.min(0.45, 0.20 + warmCircle * 0.03);
  const guestGiftsFor = vc => Math.round(vc * guestGiftPct);
  const guestGifts = guestGiftsFor(venueCost);

  return {
    venue, venueCost, mahrPromptDue, furnishCost, totalDue, familyShare,
    cashNeeded, mahrReceived, guestGifts, warmCircle, netCashNeeded: cashNeeded - mahrReceived - guestGifts,
    /* Per venue: the same three parts, totalled, and the cash you need after
       the family's share of THAT venue — the cards show one tap, one total. */
    venues: prof.venues2026.map(v => {
      const vc = eraLocalCost(v.cost, S.country, S.year);
      const t = vc + mahrPromptDue + furnishCost;
      const share = weddingHelpQuote(S, vc, partner.id);
      /* Each priced object on its own line: the ceremony, the prompt Mahr and
         the home setup were printed as one "plus Mahr and home setup" figure,
         a total with no way to check it. */
      return {
        id: v.id, label: v.label, venueCost: vc, mahrPromptDue, furnishCost,
        totalDue: t, familyShare: share, cashNeeded: Math.max(0, t - share),
        mahrReceived, guestGifts: guestGiftsFor(vc), warmCircle,
        netCashNeeded: Math.max(0, t - share) - mahrReceived - guestGiftsFor(vc)
      };
    })
  };
}

/* Complete Wedding Ceremony & Sign Marriage Contract! */
export function celebrateWedding(S, venueId = null, opts = {}) {
  const eng = S.marriage.engagement;
  if (!eng) return { ok: false, msg: 'Get engaged first before celebrating the wedding.' };
  const partner = S.people[eng.partnerId];
  if (!partner || !partner.alive) return { ok: false, msg: 'Fiancé(e) unavailable.' };

  /* Consent first: a wedding tap cannot spend a collapsed engagement, and
     cancelling here charges no venue, Mahr or home setup. */
  const consent = tickEngagementConsent(S, { erode: false });
  if (consent?.cancelled) return { ok: false, msg: consent.line };
  /* Weak22-A: no wedding on top of a known, continuing affair. */
  const knownAffair = S.relationshipIntegrity?.playerAffair;
  if (knownAffair && knownAffair.status !== 'ended' && (knownAffair.knownBy || []).includes(partner.id)) {
    return { ok: false, msg: `${partner.firstName} knows about the affair and will not marry you while it continues. End it first.` };
  }
  const engCouple = getCoupleForSpouse(S, partner.id);
  const engSince = engCouple?.engagementStartedAt || (engCouple?.stage === 'engaged' ? engCouple.stageSince : null);
  if (engSince) {
    const engMonths = S.year * 12 + S.month - (engSince.year * 12 + engSince.month);
    if (engMonths < 2) return { ok: false, msg: `You only got engaged ${engMonths} month${engMonths === 1 ? '' : 's'} ago. A wedding needs at least two months of engagement to plan.` };
  }

  const prof = marriageProfileForPlayer(S);
  const cObj = getCountry(S.country);

  /* Marital Housing Requirement in Egypt, Saudi & UAE! */
  if (['egy', 'sau', 'uae'].includes(S.country) && !maritalHomeStanding(S).ok) {
    return {
      ok: false,
      msg: `Independent marital housing is required before the wedding in ${cObj.name}, rent or buy an independent home on the Real Estate tab first!`
    };
  }

  /* v376: the parts come from weddingCostQuote so the venue cards on the
     People tab show exactly what this call charges. */
  const quote = weddingCostQuote(S, venueId);
  const { venue, venueCost, mahrPromptDue, furnishCost, totalDue, familyShare, guestGifts, warmCircle, netCashNeeded } = quote;
  const netGate=Math.max(0,netCashNeeded);
  if (S.money.cash < netGate) {
    /* Itemise the total so the parts visibly add up to it — each part is
       already inside the total, not extra on top of it. Zero parts are
       left out rather than printed as (0). */
    const parts = [`venue ${Math.round(venueCost).toLocaleString('en-US')}`];
    if (mahrPromptDue > 0) parts.push(`prompt Mahr ${Math.round(mahrPromptDue).toLocaleString('en-US')}`);
    if (furnishCost > 0) parts.push(`Gehaz setup ${Math.round(furnishCost).toLocaleString('en-US')}`);
    return {
      ok: false,
      msg: `Need ${formatMoney(netGate, S.country)} in cash after gifts and mahr: gross ${formatMoney(totalDue, S.country)} (${parts.join(' + ')})${familyShare > 0 ? `, family covers ${formatMoney(familyShare, S.country)}` : ''}, guest gifts ${formatMoney(guestGifts, S.country)}${quote.mahrReceived?`, mahr received ${formatMoney(quote.mahrReceived, S.country)}`:''}. You hold ${formatMoney(S.money.cash, S.country)}.`
    };
  }

  const familyPaid = payWeddingHelp(S, venueCost, partner.id) || 0;
  // Charge each part on its own ledger line — the ledger can now tell mahr
  // from venue from furniture, and the prompt mahr is recorded as PAID.
  walletMove(S, -venueCost, `Wedding venue: ${venue.label}`, 'family');
  if (mahrPromptDue > 0) {
    walletMove(S, -mahrPromptDue, `Prompt Mahr paid to ${partner.firstName}`, 'family');
  }
  if (furnishCost > 0) {
    walletMove(S, -furnishCost, 'Marital home setup (Gehaz)', 'family');
  }

  /* Guest envelopes: exactly the quoted figure, from the warm circle
     on record — no random top-up after the card printed its price. */
  const noqtaCash = guestGifts;
  if (noqtaCash > 0) {
    const giftWord = ['egy', 'sau', 'uae'].includes(S.country) ? 'Noqta cash envelopes' : 'wedding gift envelopes';
    walletMove(S, noqtaCash, `Received ${giftWord} from ${warmCircle + 25} guests`, 'family');
  }
  /* If female bride in Mahr jurisdiction, prompt Mahr enters her personal/wallet savings! */
  if (S.player.gender === 'f' && prof.hasMahr && eng.mahrPrompt > 0) {
    walletMove(S, eng.mahrPrompt, `Received Prompt Mahr (${partner.firstName})`, 'family');
  }

  const existingFirstWives = S.relations.spouseIds.map(id => S.people[id]).filter(w => w && w.alive);

  partner.role = 'spouse';
  partner.relationLabel = partner.gender === 'f' ? 'Wife' : 'Husband';
  /* Weak18-A: only now is her father a father-in-law, and the record says
     so from the wedding, not from the introduction. */
  const waliNow = partner.waliId ? S.people[partner.waliId] : null;
  if (waliNow) {
    waliNow.relationLabel = 'Father-in-law';
    if (!S.relations.inLawIds.includes(waliNow.id)) S.relations.inLawIds.push(waliNow.id);
  }
  if (S.marriage.weddingCardOfferedFor?.partnerId === partner.id) S.marriage.weddingCardOfferedFor = null;
  partner.residenceCountry = S.country;
  partner.city = S.city;

  // Advance THE couple record to "married": union type is the caller's
  // explicit type when given, else the profile-derived default — never a
  // country name in code. Prompt mahr is now recorded as PAID (or, for a
  // female player, as received); the deferred mahr stays OWED until divorce.
  let couple = getCoupleForSpouse(S, partner.id);
  if (!couple) {
    couple = newCoupleRecord(S, 'player', partner.id, { stage: 'engaged', country: S.country });
    S.marriage.couples.push(couple);
  }
  couple.unionType = opts.unionType || deriveUnionType(prof, S.player, partner, S.year);
  couple.country = S.country;
  couple.money.mahrPrompt = eng.mahrPrompt || 0;
  couple.money.mahrPromptPaid = S.player.gender === 'm' ? mahrPromptDue : (eng.mahrPrompt || 0);
  couple.money.mahrDeferred = eng.mahrDeferred || 0;
  couple.money.mahrDeferredPaid = 0;
  couple.money.shabkaGrams = eng.shabkaGrams || 0;
  couple.money.qaimaSigned = !!eng.qaimaSigned;
  couple.money.qaimaValueLocal = eng.qaimaValueLocal || 0;
  couple.money.prenupSigned = !!eng.prenupSigned;
  couple.money.regime = prof.propertyRegime || couple.money.regime || null;
  couple.geography.a = { country: S.country, city: S.city, residency: S.legal.residency.kind, visa: null };
  couple.geography.b = { country: partner.residenceCountry || S.country, city: partner.city || S.city, residency: null, visa: null };
  couple.geography.plan.liveCountry = S.country;
  couple.geography.plan.liveCity = S.city;
  recordMarriageAssets(S,couple);
  setCoupleStage(S, couple, 'married');
  syncCoupleToLegacy(S, couple);
  // The compat contract (created by the sync) carries the venue for the UI.
  const contract = S.marriage.contracts.find(c => c.id === couple.contractId) || {};
  contract.venueLabel = venue.label;
  S.marriage.householdSplit = ['egy', 'sau', 'uae'].includes(S.country) ? 'traditional_provider' : 'shared_50_50';

  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 16);
  rememberDeed(S, partner, 'proud_moment', `Married at ${venue.label}.`, { affection: 18, trust: 14, respect: 12, weight: 3 });
  emitFact(S, 'MARRIED', { spouseName: partner.fullName, venue: venue.label });

  recordJournal(
    S,
    `Married ${partner.fullName} at ${venue.label}! The wedding cost ${formatMoney(totalDue, S.country)}${familyPaid > 0 ? `, your family covered ${formatMoney(familyPaid, S.country)}` : ''}, so your cash ${netCashNeeded >= 0 ? `fell by ${formatMoney(netCashNeeded, S.country)}` : `rose by ${formatMoney(-netCashNeeded, S.country)}`} in all${S.player.gender === 'f' && prof.hasMahr && eng.mahrPrompt > 0 ? `, prompt Mahr of ${formatMoney(eng.mahrPrompt, S.country)} was paid to you` : ''}.${noqtaCash > 0 ? ` Guests gifted ${formatMoney(noqtaCash, S.country)} in ${['egy', 'sau', 'uae'].includes(S.country) ? 'Noqta' : 'wedding'} envelopes.` : ''}${contract.mahrDeferred > 0 ? ` Contract recorded ${formatMoney(contract.mahrDeferred, S.country)} deferred Mahr${contract.qaimaSigned ? ` and a ${formatMoney(contract.qaimaValueLocal, S.country)} Qa'ima list` : ''}.` : ''}`,
    'milestone'
  );

  /* Mandatory crisis scene for EVERY existing wife when entering a
     polygamous marriage: a third marriage used to tell only the first
     wife, and the second wife never reacted at all. */
  for (const firstWife of existingFirstWives) {
    rememberDeed(S, firstWife, 'insulted', `Took a second wife (${partner.fullName}).`, {
      affection: -38, trust: -35, resentment: 55, weight: 4
    });

    queueScene(S, {
      key: `polygamy_reaction_${firstWife.id}_${S.year}`,
      category: 'family',
      speakerId: firstWife.id,
      title: `${firstWife.firstName} Learns of Your Second Marriage`,
      text: `Word of your marriage contract with ${partner.fullName} reaches ${firstWife.fullName} immediately (under personal status notification rules). Furious and heartbroken, she confronts you that evening.`,
      choices: [
        {
          label: 'Grant the court divorce she demands and pay her full contract rights',
          effect: (st) => {
            initiateDivorce(st, firstWife.id, 'spouse_demanded_over_polygamy');
          }
        },
        {
          /* The price is on the label: two months of standard rent,
             the same figure the effect charges. */
          label: `Guarantee ${firstWife.firstName} an independent household & generous monthly allowance · ${formatMoney(Math.round(eraLocalCost(cObj.monthlyBasket2026.rentStandard, S.country, S.year)) * 2, S.country)}`,
          effect: (st) => {
            const monthlyStip = Math.round(eraLocalCost(cObj.monthlyBasket2026.rentStandard, st.country, st.year));
            walletMove(st, -monthlyStip * 2, `Separate household payment for ${firstWife.firstName}`, 'family');
            firstWife.rel.resentment = clamp(firstWife.rel.resentment - 12);
            recordJournal(st, `${firstWife.firstName} remained married for the household's stability after securing separate living guarantees, though deep distance remained.`, 'relationship');
          }
        }
      ]
    }, true);
  }

  const netCash = totalDue - familyPaid - noqtaCash - (S.player.gender === 'f' && prof.hasMahr ? (eng.mahrPrompt || 0) : 0);
  return { ok: true, msg: `Married ${partner.fullName}! Wedding ${formatMoney(totalDue, S.country)}${familyPaid > 0 ? `, family covered ${formatMoney(familyPaid, S.country)}` : ''}${noqtaCash > 0 ? `, guests gifted ${formatMoney(noqtaCash, S.country)}` : ''}: your cash ${netCash >= 0 ? `fell by ${formatMoney(netCash, S.country)}` : `rose by ${formatMoney(-netCash, S.country)}`}.`, contract, netCash, noqtaCash, familyPaid };
}

/* Audit E follow-up 2: the family goal and the partner's children
   stance have to meet before the last click. Kafala was refused at
   the final step ("Samar does not want children, so no child is
   placed with you both") after a whole life on "Build a family that
   lasts": her trait was printed in the panel all along and nothing
   connected it to the goal. One standing, read by the proposal
   screen, the marriage panel, the goal screen and one early
   conversation scene. The stance record is binary (personMind
   wantsChildren, derived from warmth/traditionalism; there is no
   "unsure" value), so the enumeration is: wants / does not want,
   plus the mother's age facts the conception engine already uses
   (42-45 low monthly chance, 46+ no baby with her own eggs, kafala
   still open while both want a child). The inverse (partner wants
   children, player's ambition is not the family one) has no player
   stance field to conflict with; spouse autonomy already raises it
   as her own ask, so it is reported here, not scenified. */
export function familyGoalChildrenStanding(S, person) {
  if (!person) return null;
  const goalActive = S.ambition === 'family_dynasty'
    || (S.goals || []).some(g => (g.stages || []).some(st => st.check === 'has_child'));
  const wantsChildren = !!spouseMind(S, person).wantsChildren;
  const motherAge = S.player.gender === 'f' ? S.player.age : person.age;
  const hasChild = (S.relations?.childIds || []).length > 0;
  const conflict = goalActive && !wantsChildren && !hasChild;
  const acknowledged = !!person.courtship?.childrenStance?.choice;
  let line = '';
  if (conflict) {
    line = `Your goal is "Build a family that lasts", and ${person.firstName} does not want children. `
      + `That means no baby together and no ${['egy','sau','uae'].includes(S.country) ? 'kafala' : 'adoption'} placement with you both. `
      + `Marrying ${person.gender === 'f' ? 'her' : 'him'} is still your choice; children would not be part of that marriage.`;
  } else if (goalActive && wantsChildren && !hasChild && motherAge >= 46) {
    line = `${person.firstName} wants children, but from 46 there is no baby with her own eggs. `
      + `${['egy','sau','uae'].includes(S.country) ? 'Kafala guardianship' : 'Adoption'} stays open while you both want a child.`;
  } else if (goalActive && wantsChildren && !hasChild && motherAge >= 42) {
    line = `${person.firstName} wants children. At ${motherAge}, a baby each month is a low chance, not a plan; `
      + `${['egy','sau','uae'].includes(S.country) ? 'kafala guardianship' : 'adoption'} is the surer road.`;
  }
  return { goalActive, wantsChildren, motherAge, hasChild, conflict, acknowledged,
    inverse: !goalActive && wantsChildren, line };
}
export function buildChildrenStanceScene(S, partnerId) {
  const partner = S.people?.[partnerId];
  if (!partner?.alive) return null;
  const standing = familyGoalChildrenStanding(S, partner);
  if (!standing?.conflict || standing.acknowledged) return null;
  const engaged = S.marriage?.engagement?.partnerId === partner.id;
  const record = (st, choice) => {
    const c = partner.courtship ||= { startedAt: st.year * 12 + st.month, lastTimeAt: st.year * 12 + st.month, deferrals: 0, history: [], serial: 0 };
    c.childrenStance = { choice, at: st.year * 12 + st.month };
    (c.history ||= []).push({ kind: 'children_stance', choice, at: c.childrenStance.at });
  };
  return {
    key: `children_stance_${partner.id}`, baseId: `children_stance_${partner.id}`,
    recurring: true, presentationExempt: true, childrenStance: { partnerId: partner.id },
    category: 'relationship', speakerId: partner.id,
    title: `${partner.firstName} and children`,
    text: `${partner.firstName} says it plainly, before ${engaged ? 'the wedding' : 'this goes further'}: `
      + `"I do not want children. Not later, not if things go well. I need you to choose me knowing that, or not choose me." `
      + standing.line,
    choices: [
      { label: `Proceed with ${partner.firstName}, knowing there will be no children`,
        effect: (st) => { record(st, 'proceed'); recordJournal(st, `You chose ${partner.fullName} knowing ${partner.gender === 'f' ? 'she' : 'he'} does not want children. The family you build together will not include a child.`, 'relationship'); } },
      { label: 'Talk it through together first',
        effect: (st) => { record(st, 'talk'); if (partner.rel) partner.rel.trust = clamp((partner.rel.trust || 0) + 2);
          recordJournal(st, `You talked it through with ${partner.fullName}. ${partner.gender === 'f' ? 'She' : 'He'} did not move: no children, settled, not a mood. You both know where you stand now.`, 'relationship'); } },
      { label: engaged ? `Break off the engagement to ${partner.firstName}` : `End it with ${partner.firstName} honestly`,
        effect: (st) => { record(st, 'end');
          if (st.marriage?.engagement?.partnerId === partner.id) st.marriage.engagement = null;
          if (st.relations.partnerId === partner.id) st.relations.partnerId = null;
          if (partner.courtship) partner.courtship.endedAt = st.year * 12 + st.month;
          recordJournal(st, `You parted from ${partner.fullName} over children: you want a family with a child in it, and ${partner.gender === 'f' ? 'she' : 'he'} does not. It was said early and honestly.`, 'relationship'); } }
    ]
  };
}
export function restoreChildrenStanceScene(S, saved) {
  const d = saved?.childrenStance;
  return d ? buildChildrenStanceScene(S, d.partnerId) : null;
}


/* Slice C: other people start things too. A single adult may be offered
   an introduction; a settled dating partner may raise marriage. Every
   step is consent: meet / not now / decline, propose / not yet / part.
   Nothing is forced, children stay on their own consent systems, and
   country marriage law and polygamy rules are untouched (an additional
   spouse remains player-initiated through the existing path). */
/* Weak18-A: the next step, in one sentence, from the record — the
   marriage panel prints it at the top and the wedding card repeats it, so
   a player who got engaged is never left hunting for where the wedding
   lives. */
export function marriageNextStep(S) {
  if (!S || S.player.age < 18) return null;
  const partner = S.relations?.partnerId ? S.people?.[S.relations.partnerId] : null;
  const spouses = (S.relations?.spouseIds || []).map(id => S.people?.[id]).filter(x => x && x.alive);
  const eng = S.marriage?.engagement;
  if (eng) {
    const fiance = S.people?.[eng.partnerId];
    if (!fiance || !fiance.alive) return null;
    const couple = getCoupleForSpouse(S, fiance.id);
    const since = couple?.engagementStartedAt || (couple?.stage === 'engaged' ? couple.stageSince : null);
    const months = since ? S.year * 12 + S.month - (since.year * 12 + since.month) : 99;
    if (months < 2) return `Next step: you and ${fiance.firstName} are engaged. Wedding venues open after two months of engagement, on this panel.`;
    if (['egy', 'sau', 'uae'].includes(S.country) && !maritalHomeStanding(S).ok) {
      return `Next step: an independent home comes before the wedding. Rent or buy one on the Real Estate tab, then choose a venue on this panel.`;
    }
    const quote = weddingCostQuote(S);
    const cheapest = quote ? Math.min(...quote.venues.map(v => Math.max(0, v.netCashNeeded))) : 0;
    if (cheapest > S.money.cash) {
      return `Next step: the cheapest wedding here needs ${formatMoney(cheapest, S.country)} in cash after gifts, and you hold ${formatMoney(S.money.cash, S.country)}. Save the difference, then choose a venue on this panel.`;
    }
    return `Next step: choose a wedding venue on this panel and marry ${fiance.firstName}. The cheapest needs ${formatMoney(cheapest, S.country)} in cash after gifts.`;
  }
  if (partner && partner.alive) {
    if (partner.proposalObstacle && !proposalObstacleCleared(S, partner)) {
      const what = { steady: 'steady work, a business, or a home in your name', military: 'your military service certificate settled', integrity: 'a better name in the neighbourhood', cash: 'the engagement money in cash' }[partner.proposalObstacle.kind] || 'that settled';
      return `Next step: the proposal to ${partner.firstName} waits on ${what}. The courtship stays open, and the question comes back when that is settled.`;
    }
    if (partner.proposalObstacle && proposalObstacleCleared(S, partner)) {
      return `Next step: what stopped the proposal to ${partner.firstName} is settled. You can propose on this panel now.`;
    }
    const gate = proposalGate(S, partner);
    if (!gate.ok) return `Next step: ${gate.reason}`;
    return `Next step: you can propose to ${partner.firstName} on this panel, or keep seeing each other.`;
  }
  if (spouses.length) return null;
  return 'Next step: meet someone through friends, a family introduction, or a dating app where the era has them. Meeting is not a promise.';
}

function npcProposalSceneCurrent(S, partnerId) {
  const partner = S.people?.[partnerId];
  return !!(partner && partner.alive && S.relations.partnerId === partnerId
    && !S.marriage?.engagement
    && !(S.relations.spouseIds || []).some(id => S.people?.[id]?.alive)
    && partner.role !== 'ex_partner' && partner.role !== 'ex_spouse'
    && !(partner.maritalStatus === 'married'
      && ((partner.spouseIds || []).some(id => id !== 'player' && S.people[id]?.alive)
        || (partner.spouseId && partner.spouseId !== 'player'))));
}

/* Weak18-A: the proposal card is about one named person. Its choices
   re-check that person is still the partner, alive and unmarried, before
   acting — a stale card used to propose to whoever the current partner
   happened to be, under the old partner's name. */
export function buildNpcProposalScene(S, partnerId, { reoffer = false } = {}) {
  if (!npcProposalSceneCurrent(S, partnerId)) return null;
  const partner = S.people[partnerId];
  const now = S.year * 12 + S.month;
  const startedAt = partner.courtship?.startedAt;
  const monthsTogether = startedAt != null ? now - startedAt : 0;
  const obstacleWord = { steady: 'the steady work that was asked for is there now', military: 'your military papers are settled now', integrity: 'your name in the neighbourhood stands better now', cash: 'the engagement money is in hand now' }[partner.proposalObstacle?.kind];
  return {
    key: `npc_proposal_${partner.id}_${now}`,
    baseId: 'npc_proposal_talk',
    recurring: true,
    npcProposal: { partnerId: partner.id, reoffer: !!reoffer },
    category: 'family',
    speakerId: partner.id,
    title: `${partner.firstName} raises marriage`,
    text: reoffer
      ? `${partner.fullName} comes back to the question that was put off: ${obstacleWord || 'what stopped it is settled now'}. ${partner.gender === 'f' ? 'She' : 'He'} is ready to marry if you are. The answer is yours.`
      : `${partner.fullName} says the two of you have been together ${monthsTogether} months and asks plainly where this is going. ${partner.gender === 'f' ? 'She' : 'He'} is ready to marry if you are. The answer is yours.`,
    choices: [
      { label: `Propose to ${partner.firstName} now`, effect: (st) => {
          if (!npcProposalSceneCurrent(st, partnerId)) { recordJournal(st, `That marriage question was about ${partner.firstName}, and it no longer applies. No proposal was made.`, 'relationship'); return; }
          const r = proposeEngagement(st);
          if (r.ok) { st.marriage.npcOpportunityCooldownUntil = st.year * 12 + st.month + 6; recordJournal(st, r.msg, 'relationship'); }
          else if (r.obstacle) recordJournal(st, `The proposal could not go ahead yet: ${r.msg} The courtship stays open, and the question will come back when that is settled.`, 'relationship');
          else { st.marriage.npcOpportunityCooldownUntil = st.year * 12 + st.month + 6; recordJournal(st, `The proposal could not go ahead: ${r.msg}`, 'relationship'); }
        } },
      { label: 'Not yet, keep dating', effect: (st) => {
          if (!npcProposalSceneCurrent(st, partnerId)) return;
          st.marriage.npcOpportunityCooldownUntil = st.year * 12 + st.month + 6;
          recordJournalCapped(st, `npc_not_ready_${partner.id}`, [`You told ${partner.firstName} you are not ready to marry yet. You keep seeing each other.`], 'relationship', 3);
        } },
      { label: 'End the relationship', effect: (st) => {
          if (!npcProposalSceneCurrent(st, partnerId)) return;
          st.marriage.npcOpportunityCooldownUntil = st.year * 12 + st.month + 6;
          courtshipAction(st, partner.id, 'end');
        } }
    ]
  };
}
export function restoreNpcProposalScene(S, saved) {
  const d = saved?.npcProposal;
  return d ? buildNpcProposalScene(S, d.partnerId, { reoffer: d.reoffer }) : null;
}

/* Weak18-A: engagement leads to a wedding card. Before, getting engaged
   changed a panel the player had to find again; nothing offered the
   wedding, named what it waits on, or pointed at the venues. The card
   offers the cheapest venue at its quoted cash, the panel for every
   venue, or waiting — and it is about the fiancé(e) on the record, so a
   stale card after a breakup or a death marries nobody. */
export function buildWeddingCardScene(S) {
  const eng = S.marriage?.engagement;
  const partner = eng ? S.people?.[eng.partnerId] : null;
  if (!eng || !partner || !partner.alive) return null;
  const now = S.year * 12 + S.month;
  const couple = getCoupleForSpouse(S, partner.id);
  const since = couple?.engagementStartedAt || (couple?.stage === 'engaged' ? couple.stageSince : null);
  const months = since ? now - (since.year * 12 + since.month) : 99;
  const homeNeeded = ['egy', 'sau', 'uae'].includes(S.country) && !maritalHomeStanding(S).ok;
  const quote = weddingCostQuote(S);
  const cheapest = quote ? [...quote.venues].sort((a, b) => a.netCashNeeded - b.netCashNeeded)[0] : null;
  const ready = months >= 2 && !homeNeeded && cheapest && S.money.cash >= Math.max(0, cheapest.netCashNeeded);
  const choices = [];
  if (ready) {
    choices.push({ label: `Hold the wedding at ${cheapest.label} · ${formatMoney(Math.max(0, cheapest.netCashNeeded), S.country)} in cash after gifts`,
      effect: (st) => {
        if (st.marriage?.engagement?.partnerId !== partner.id || !st.people?.[partner.id]?.alive) { recordJournal(st, `That wedding card was about ${partner.firstName}, and it no longer applies. No wedding was held.`, 'relationship'); return; }
        const r = celebrateWedding(st, cheapest.id);
        recordJournal(st, r.ok ? r.msg : `The wedding could not go ahead: ${r.msg}`, 'relationship');
      } });
  }
  choices.push({ label: 'Choose a venue on the Relationships & Marriage panel',
    effect: (st) => { st.marriage.weddingCardOfferedFor = { partnerId: partner.id, at: st.year * 12 + st.month }; recordJournalCapped(st, 'wedding_venues_' + partner.id, [`The wedding venues are on the People tab, under Relationships & Marriage, with every price printed before you choose.`, `You left the venue choice for ${partner.firstName} to the Relationships & Marriage panel, where every price is printed first.`, `The venue list for the wedding with ${partner.firstName} waits on the People tab, prices and all.`], 'relationship'); } });
  choices.push({ label: 'Not yet, keep the engagement going',
    effect: (st) => { st.marriage.weddingCardOfferedFor = { partnerId: partner.id, at: st.year * 12 + st.month }; recordJournal(st, `You and ${partner.firstName} are in no rush. The engagement stands, and the wedding can wait.`, 'relationship'); } });
  return {
    key: `wedding_card_${partner.id}_${now}`,
    baseId: 'wedding_card',
    recurring: true,
    weddingCard: { partnerId: partner.id },
    category: 'family',
    speakerId: partner.id,
    title: `The wedding with ${partner.firstName}`,
    text: `${marriageNextStep(S) || `You and ${partner.firstName} are engaged.`} Nothing is charged until you choose a venue.`,
    choices
  };
}
export function restoreWeddingCardScene(S, saved) {
  const d = saved?.weddingCard;
  if (!d || S.marriage?.engagement?.partnerId !== d.partnerId) return null;
  return buildWeddingCardScene(S);
}

export function maybeNpcRelationshipOpportunity(S) {
  if (!S || S.player.age < 18 || S.activeScene) return false;
  const now = S.year * 12 + S.month;
  S.marriage = S.marriage || {};
  const stancePartner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  closeStalePartnerThread(S);
  if (stancePartner?.alive && partnerThreadOpen(S, stancePartner)) {
    const scene = buildChildrenStanceScene(S, stancePartner.id);
    if (scene) return queueScene(S, scene, true);
  }
  const livingSpouses = (S.relations.spouseIds || []).map(id => S.people[id]).filter(p => p && p.alive);
  const partner = S.relations.partnerId ? S.people[S.relations.partnerId] : null;
  const setCooldown = (months) => { S.marriage.npcOpportunityCooldownUntil = now + months; };

  /* Engaged: offer the wedding card once the engagement is two months
     old, and again six months after a "not yet" — never monthly. */
  if (S.marriage.engagement) {
    const engPartner = S.people?.[S.marriage.engagement.partnerId];
    if (!engPartner || !engPartner.alive) return false;
    const couple = getCoupleForSpouse(S, engPartner.id);
    const since = couple?.engagementStartedAt || (couple?.stage === 'engaged' ? couple.stageSince : null);
    const months = since ? now - (since.year * 12 + since.month) : 99;
    if (months < 2) return false;
    const offered = S.marriage.weddingCardOfferedFor;
    if (offered && offered.partnerId === engPartner.id && now - offered.at < 6) return false;
    const scene = buildWeddingCardScene(S);
    if (!scene) return false;
    const queued = queueScene(S, scene, true);
    if (queued) S.marriage.weddingCardOfferedFor = { partnerId: engPartner.id, at: now };
    return queued;
  }

  /* An obstacle that is gone re-offers the question at once: no chance
     roll and no leftover cooldown stands between the job and the ask. */
  if (partner && partner.alive && livingSpouses.length === 0
      && partner.proposalObstacle && proposalObstacleCleared(S, partner)
      && proposalGate(S, partner).ok) {
    const scene = buildNpcProposalScene(S, partner.id, { reoffer: true });
    return scene ? queueScene(S, scene, true) : false;
  }

  if (now < (S.marriage.npcOpportunityCooldownUntil || 0)) return false;
  if (!partner && livingSpouses.length === 0) {
    if (!chance(S, 0.08)) return false;
    const family = chance(S, 0.5);
    const parent = [S.relations.motherId, S.relations.fatherId].map(id => S.people[id]).find(p => p && p.alive);
    return queueScene(S, {
      key: `npc_intro_${now}`,
      baseId: 'npc_introduction',
      recurring: true,
      category: 'family',
      title: family ? 'Your family wants to introduce someone' : 'Someone wants to meet you',
      text: family
        ? `${parent ? parent.firstName : 'Your family'} has someone in mind and asks if you will meet them, properly, with family around. Meeting is not a promise.`
        : 'A friend says someone they know asked about you and would like to meet. Meeting is not a promise.',
      choices: [
        { label: 'Yes, arrange the meeting', effect: (st) => { setCooldown(6); const r = introducePartnerProspect(st, family ? 'family_intro' : 'social'); if (!r.ok) recordJournal(st, r.msg, 'relationship'); } },
        { label: 'Not now', effect: () => setCooldown(6) },
        { label: 'No, do not arrange introductions', effect: () => setCooldown(12) }
      ]
    });
  }

  if (partner && partnerThreadOpen(S, partner) && livingSpouses.length === 0) {
    const startedAt = partner.courtship?.startedAt;
    const monthsTogether = startedAt != null ? now - startedAt : 0;
    const affection = partner.rel?.affection ?? 0;
    if (monthsTogether < 12 || affection < 70) return false;
    if (!chance(S, 0.15)) return false;
    const scene = buildNpcProposalScene(S, partner.id);
    return scene ? queueScene(S, scene) : false;
  }
  return false;
}

/* Monthly Pregnancy, Birth (with Jus Soli vs Jus Sanguinis Citizenship Logic!) & Marital Health */
export function tickMarriageAndFamilyMonthly(S) {
  tickFamilyPlacements(S);
  tickEngagementConsent(S);
  maybeNpcRelationshipOpportunity(S);
  tickCourtship(S);
  tickSpouseAutonomy(S);
  tickChildSchooling(S);
  tickLearningSupportMonthly(S); /* Weak28-C: assessments land, support/tutoring charge or pause */
  tickAdultChildDisagreement(S);
  for(const c of tickRelationshipProgression(S)){if(S.people[c.spouseId]?.relationshipProgress?.courtCase)delete S.people[c.spouseId].relationshipProgress.courtCase;const result=initiateDivorce(S,c.spouseId,c.mode,c.options);if(!result.ok)recordJournal(S,'Court settlement postponed: '+result.msg,'family');}

  const livingSpouses = S.relations.spouseIds.map(id => S.people[id]).filter(p => p && p.alive);

  /* 1. Active 9-Month Pregnancy Countdown */
  normalizePregnancyRecord(S);
  if(S.marriage.pregnancy&&S.marriage.pregnancy.motherId!=='player'&&!S.people[S.marriage.pregnancy.motherId]?.alive){
    setTryingWithSpouse(S,S.marriage.pregnancy.motherId,false);S.marriage.pregnancy=null;
    recordJournal(S,'The pregnancy ended after the mother died. The family needs time to grieve.','health');
  }
  /* Contraception with a monthly price is paid monthly, at the quote
     the decision printed, whether or not a pregnancy is running with
     another spouse. One-off methods were paid when chosen. */
  for (const sp of livingSpouses) {
    const rec = contraceptionFor(S, sp.id);
    if (!rec) continue;
    const q = contraceptionQuote(S, sp.id, rec.method);
    if (q?.monthly > 0 && sp.residenceCountry === S.country && sp.relationshipProgress?.stage !== 'separated')
      walletMove(S, -q.monthly, `${q.label} with ${sp.firstName} (modelled monthly cost)`, 'medical');
  }
  if (S.marriage.pregnancy) {
    const pregNow = S.marriage.pregnancy;
    const monthOfPregnancy = 9 - pregNow.dueMonths + 1;
    if ([2, 4, 6, 8].includes(monthOfPregnancy) && !pregNow.checkupsDone.includes(monthOfPregnancy)) {
      pregNow.checkupsDone.push(monthOfPregnancy);
      const motherName = pregNow.motherId === 'player' ? 'You' : (S.people[pregNow.motherId]?.firstName || 'She');
      const checkupCost = pregnancyCareQuote(S).checkup;
      if (pregNow.careRoute !== 'public' && S.money.cash >= checkupCost && checkupCost > 0) {
        walletMove(S, -checkupCost, `Pregnancy checkup, month ${monthOfPregnancy}`, 'medical');
        recordJournalCapped(S, `preg_checkup_${pregNow.motherId}`, [`${motherName} went for the month ${monthOfPregnancy} pregnancy checkup (${formatMoney(checkupCost, S.country)}). The baby is growing as expected.`], 'health', 2);
      } else {
        recordJournalCapped(S, `preg_checkup_${pregNow.motherId}`, [`${motherName} went to the public clinic for the month ${monthOfPregnancy} pregnancy checkup. The baby is growing as expected.`], 'health', 2);
      }
      if (monthOfPregnancy === 4) {
        const parent = [S.relations.motherId, S.relations.fatherId].map(id => S.people[id]).find(x => x && x.alive);
        if (parent) recordJournal(S, `${parent.firstName} heard the baby news and has already started giving advice nobody asked for.`, 'family');
        const spouseP = livingSpouses[0];
        if (spouseP && pregNow.motherId === 'player') recordJournal(S, `${spouseP.firstName} came to the checkup and held your hand through the scan.`, 'family');
      }
      if (monthOfPregnancy === 8) recordJournal(S, `The hospital bag is packed. Names are still being argued about at home.`, 'family');
    }
    S.marriage.pregnancy.dueMonths -= 1;
    if (S.marriage.pregnancy.dueMonths <= 0) {
      const preg = S.marriage.pregnancy;
      S.marriage.pregnancy = null;
      /* Only this couple pauses after the birth; another wife who was
         trying keeps her own switch. */
      if (preg.motherId !== 'player') setTryingWithSpouse(S, preg.motherId, false);
      else { const father = livingSpouses.find(sp => tryingWithSpouse(S, sp.id)); if (father) setTryingWithSpouse(S, father.id, false); }
      /* The other parent is the spouse, never the mother twice: a female
         player's baby used to record parentIds ['player', 'player']. */
      const otherParent = preg.motherId === 'player'
        ? livingSpouses.find(sp => sp.gender !== S.player.gender) || livingSpouses[0] || null
        : S.people[preg.motherId];
      deliverNewbornChild(S, otherParent, preg.babyCount || 1, preg.motherId, preg.careRoute);
    }
  } else if (livingSpouses.length > 0) {
    ensureTryingBySpouse(S);
    /* Each wife who is trying gets her own monthly chance; a wife who
       said no is never rolled for, and never blocks the other. A female
       player rolls once, with the first husband she is trying with. */
    const trying = livingSpouses.filter(sp => tryingWithSpouse(S, sp.id) && sp.residenceCountry === S.country && sp.relationshipProgress?.stage!=='separated' && sp.gender!==S.player.gender && sp.age>=18&&spouseMind(S,sp).wantsChildren);
    for (const coResSpouse of (S.player.gender === 'f' ? trying.slice(0, 1) : trying)) {
      if (S.player.age < 18 || S.marriage.pregnancy) break;
      const mother = motherOfCouple(S, coResSpouse);
      const monthlyChance = conceptionChanceMonthly(S, mother.person, mother.father);
      if (monthlyChance > 0 && chance(S, monthlyChance)) {
        const started = startPregnancy(S, mother.id);
        if (started.ok) {
          recordJournal(S, `Wonderful news, you and ${coResSpouse.firstName} are expecting ${S.marriage.pregnancy.babyCount === 2 ? 'twins' : 'a baby'} in 9 months!`, 'milestone');
        }
      }
    }
    /* Not trying, with a recorded method (or openly none): the modelled
       failure share of the same monthly chance is rolled. No record, no
       roll - an old save keeps the behaviour it was saved under. */
    if (!S.marriage.pregnancy && S.player.age >= 18) {
      const covered = livingSpouses.filter(sp => !tryingWithSpouse(S, sp.id)
        && contraceptionFor(S, sp.id) && sp.residenceCountry === S.country
        && sp.relationshipProgress?.stage !== 'separated'
        && sp.gender !== S.player.gender && sp.age >= 18);
      for (const coResSpouse of (S.player.gender === 'f' ? covered.slice(0, 1) : covered)) {
        if (S.marriage.pregnancy) break;
        const rec = contraceptionFor(S, coResSpouse.id);
        const mother = motherOfCouple(S, coResSpouse);
        const monthlyChance = conceptionChanceMonthly(S, mother.person, mother.father)
          * CONTRACEPTION_METHODS[rec.method].failureShare;
        if (monthlyChance > 0 && chance(S, monthlyChance)) {
          const started = startPregnancy(S, mother.id, { conceptionRoute: 'contraception_failure' });
          if (started.ok) {
            recordJournal(S, rec.method === 'unprotected'
              ? `You and ${coResSpouse.firstName} were not trying and using no contraception, and ${S.marriage.pregnancy.babyCount === 2 ? 'twins are' : 'a baby is'} on the way in 9 months.`
              : `The ${CONTRACEPTION_METHODS[rec.method].label.toLowerCase()} failed: you and ${coResSpouse.firstName} are expecting ${S.marriage.pregnancy.babyCount === 2 ? 'twins' : 'a baby'} in 9 months.`, 'milestone');
          }
        }
      }
    }
  }

  /* 2. Realistic Marital Strain Check (ONLY when genuine strain exists — zero timer decay on happy marriages!) */
  if (S.month === 11 && livingSpouses.length > 0) {
    for (const sp of livingSpouses) {
      const separatedAbroad = sp.residenceCountry !== S.country;
      const severeDebt = S.money.cash < 0;
      if (separatedAbroad) {
        sp.rel.resentment = clamp(sp.rel.resentment + 7);
        sp.rel.affection = clamp(sp.rel.affection - 4);
      }
      if (severeDebt && sp.traits.materialism >= 62) {
        sp.rel.resentment = clamp(sp.rel.resentment + 8);
      }
      if (!separatedAbroad && !severeDebt && sp.rel.resentment < 30) {
        /* Healthy co-resident marriages gently deepen trust over years together */
        sp.rel.trust = clamp(sp.rel.trust + 1);
        sp.rel.affection = clamp(sp.rel.affection + 1);
      }

      /* Crisis warning if resentment > 75 and affection < 30 */
      if (sp.rel.resentment >= 76 && sp.rel.affection <= 32) {
        queueScene(S, {
          key: `marital_crisis_${sp.id}_${S.year}`,
          category: 'family',
          speakerId: sp.id,
          title: `Breaking Point Between You and ${sp.firstName}`,
          text: `Years of accumulated resentment come to a head. ${sp.fullName} sits across from you: "We cannot keep pretending everything is fine in this marriage."`,
          choices: [
            {
              label: 'Commit to talking help, clear complaints & prioritize the household',
              effect: (st) => {
                sp.rel.resentment = clamp(sp.rel.resentment - 28);
                sp.rel.affection = clamp(sp.rel.affection + 14);
                st.player.vitals.stress = clamp(st.player.vitals.stress - 8);
                recordJournal(st, `You and ${sp.firstName} had a raw, overdue reckoning and worked to repair your marriage.`, 'relationship');
              }
            },
            {
              label: 'Agree to end the marriage and settle divorce terms',
              effect: (st) => {
                initiateDivorce(st, sp.id, 'mutual_breakdown');
              }
            },
            {
              label: 'Live apart for a while and decide with clear heads',
              effect: (st) => {
                sp.relationshipProgress = sp.relationshipProgress || { stage: 'together' };
                sp.relationshipProgress.stage = 'separated';
                sp.relationshipProgress.separatedBy = 'mutual';
                sp.relationshipProgress.separatedAt = st.year * 12 + (st.month || 1);
                sp.householdWith = sp.id;
                sp.rel.resentment = clamp(sp.rel.resentment - 10);
                st.player.vitals.stress = clamp(st.player.vitals.stress + 4);
                recordJournal(st, `You and ${sp.firstName} agreed to live apart for a while instead of ending the marriage that night. No divorce was filed; the distance is the decision for now.`, 'relationship');
              }
            }
          ]
        });
      }
    }
  }
}


export function buildBabyNamingScene(S, q) {
  const babies = (q?.babyIds || []).map(id => S.people[id]).filter(Boolean);
  if (!babies.length || babies.some(b => b.namedByPlayer)) return null;
  return {
    key: `baby_name_${babies.map(b => b.id).join('_')}`,
    category: 'family',
    babyNamingSnapshot: q,
    title: babies.length > 1 ? 'Name the Twins' : 'Name the Baby',
    text: `The birth is registered with a name you choose. Pick one${babies.length > 1 ? ' pair' : ''}:`,
    choices: q.options.map((names, i) => ({
      label: names.join(' and '),
      effect: (st) => {
        babies.forEach((b, j) => {
          const baby = st.people[b.id];
          if (!baby || baby.namedByPlayer) return;
          baby.firstName = names[j] || names[0];
          baby.fullName = `${baby.firstName} ${baby.familyName}`;
          baby.namedByPlayer = true;
        });
        recordJournal(st, `You named ${babies.length > 1 ? 'the twins' : 'the baby'} ${names.join(' and ')}.`, 'milestone');
      }
    }))
  };
}
export function restoreBabyNamingScene(S, saved) {
  return saved?.babyNamingSnapshot ? buildBabyNamingScene(S, saved.babyNamingSnapshot) : null;
}

function deliverNewbornChild(S, otherParent, babyCount = 1, motherId = null, careRoute = 'auto') {
  const cObj = getCountry(S.country);
  /* Culturally accurate surname: father's surname in Arab/Western tradition */
  const marriedToOther = otherParent && ((S.relations?.spouseIds || []).includes(otherParent.id)
    || (S.marriage?.couples || []).some(c => c?.stage === 'married' && (c.partners || []).includes(otherParent.id)));
  const childSurname = S.player.gender === 'm'
    ? S.player.familyName
    : (marriedToOther ? otherParent.familyName : S.player.familyName);

  /* Authentic Citizenship Law at Birth!
     - USA & Canada grant Jus Soli birthright citizenship automatically!
     - UK/Germany/Australia grant local citizenship if a parent is Citizen or PR!
     - Saudi/UAE/Egypt transmit citizenship primarily by descent (Jus Sanguinis)! */
  /* Weak21-A: one owner decides this (descent, birthright, settled
     parent, never stateless), the same table naturalisation reads. */
  const babyCitizenships = new Set(childCitizenshipsAtBirth({
    birthCountry: S.country,
    parentCitizenships: S.legal.citizenships,
    otherParentCitizenships: (otherParent && Array.isArray(otherParent.citizenships)) ? otherParent.citizenships : [],
    parentResidencyKind: S.legal.residency.kind
  }));

  /* The pregnancy record's babyCount is honoured: twins are two children,
     each with both parents recorded once, never the same name twice. */
  const count = Math.max(1, Math.min(3, Math.round(babyCount) || 1));
  const babies = [];
  for (let i = 0; i < count; i++) {
    let baby = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      const gender = chance(S, 0.5) ? 'm' : 'f';
      baby = createPerson(S, {
        gender,
        familyName: childSurname,
        age: 0,
        birthYear: S.year,
        birthMonth: S.month,
        role: 'child',
        relationLabel: gender === 'f' ? 'Daughter' : 'Son',
        nationality: [...babyCitizenships][0] || S.homeCountry,
        citizenships: [...babyCitizenships],
        residenceCountry: S.country,
        city: S.city,
        skinToneIdx: S.player.appearance.skinToneIdx,
        affection: 88,
        trust: 85,
        respect: 75
      });
      if (!babies.some(b => b.firstName === baby.firstName)) break;
    }
    baby.parentIds = [...new Set(['player', otherParent?.id].filter(Boolean))];
    /* Weak21-C: the baby resembles the parents on the record. */
    inheritNewborn(baby, [{ ...S.player, gender: S.player.gender }, otherParent], S.country);
    S.people[baby.id] = baby;
    S.relations.childIds.push(baby.id);
    babies.push(baby);
  }
  const baby = babies[0];

  const privDeliveryCost = pregnancyCareQuote(S).delivery;
  if (careRoute !== 'public' && S.money.cash >= privDeliveryCost && privDeliveryCost > 0) {
    walletMove(S, -privDeliveryCost, 'Maternity and hospital delivery', 'medical');
  } else if (careRoute === 'public') {
    recordJournal(S, 'The birth was at the public hospital, the care route chosen during pregnancy.', 'health');
  } else {
    recordJournal(S, 'The birth was at the public hospital, because private care was out of reach.', 'health');
  }

  /* The spacing record, and a body that has just given birth. Modelled:
     a small health and stress cost for the mother, whoever she is. */
  const motherKey = motherId || (S.player.gender === 'f' ? 'player' : otherParent?.id);
  if (motherKey) {
    S.marriage.lastBirthByMother = S.marriage.lastBirthByMother || {};
    S.marriage.lastBirthByMother[motherKey] = S.year * 12 + S.month;
    const mother = motherKey === 'player' ? S.player : S.people[motherKey];
    if (mother?.vitals) {
      mother.vitals.health = clamp(mother.vitals.health - 4);
      mother.vitals.stress = clamp((mother.vitals.stress || 0) + 6);
    }
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 18);
  for (const b of babies) emitFact(S, 'NEW_BABY', { childName: b.fullName });

  const jusSoliNote = ['usa', 'can', 'bra'].includes(S.country) && !S.legal.citizenships.includes(S.country)
    ? ` Born in ${cObj.name}, the ${count === 1 ? 'baby' : 'babies'} automatically acquired birthright ${cObj.adjective} citizenship!`
    : '';

  recordJournal(
    S,
    count === 1
      ? `Your ${baby.relationLabel.toLowerCase()} was born healthy in ${S.city}!${jusSoliNote}`
      : `Your twins ${babies.map(b => b.fullName).join(' and ')} were born healthy in ${S.city}!${jusSoliNote}`,
    'milestone'
  );
  const arrivalNote = familyArrivalNote(S);
  if (arrivalNote) recordJournal(S, arrivalNote, 'family');
  const usedNames = Object.values(S.people).filter(x => x && x.alive !== false && !babies.includes(x)).map(x => x.firstName);
  const options = [];
  for (let i = 0; i < 3; i++) {
    const names = babies.map((b, j) => i === 0 ? b.firstName : pickFirstName(S.country, b.gender, () => rand(S), [...usedNames, ...options.flat(), ...babies.map(x => x.firstName)]));
    if (!options.some(o => o.join() === names.join())) options.push(names);
  }
  const naming = buildBabyNamingScene(S, { babyIds: babies.map(b => b.id), options });
  if (naming) queueScene(S, naming, true);
  return baby;
}

/* Authentic Divorce & Khula Settlement (Mahr Mu'akhkhar, Qa'ima, UK 2022 No-Fault, Prenup/50-50 Split) */
export function initiateDivorce(S, spouseId = null, mode = 'standard', options = {}) {
  const targetId = spouseId || S.relations.spouseIds[0];
  const spouse = targetId ? S.people[targetId] : null;
  if (!spouse || !S.relations.spouseIds.includes(targetId)) return { ok: false, msg: 'No active spouse.' };
  if (!spouse.alive) return { ok: false, msg: `${spouse.firstName} has died. There is no divorce to file; the marriage ended in widowhood.` };
  if(options.assetMode==='buyout'){
    const required=divorceBuyoutRequired(S,targetId,{mode,contested:!!options.contested,pensionMode:options.pensionMode,consentOrder:options.consentOrder,cleanBreak:options.cleanBreak});
    const liquid=S.money.cash+S.money.savings+(S.money.certificates||[]).reduce((n,c)=>n+Math.max(0,Number(c.principal)||0),0);
    if(liquid<required)return{ok:false,msg:`Keeping the home and car through a buyout needs ${formatMoney(required,S.country)} in cash, savings and certificates together, contract settlement and legal fees included. Save more or choose sale.`};
  }
  if(!options.confirmed){
    const children=divorceChildren(S,targetId);
    const planCouple=getCoupleForSpouse(S,targetId);
    const planContract=(S.marriage.contracts||[]).find(c=>c.spouseId===targetId&&c.active)||{};
    const planPrenup=planCouple?!!planCouple.money.prenupSigned:!!planContract.prenupSigned;
    const planProf = marriageProfileForPlayer(S, (planCouple && planCouple.country) || S.country, S.year);
    const planMahr = planProf.hasMahr && ((planCouple?.money?.mahrDeferred || 0) > (planCouple?.money?.mahrDeferredPaid || 0));
    /* Weak10-D: with no young children this card was proceed or
       pause, nothing between. Mediation before filing is the real
       third: modelled at half the agreed-divorce legal fee the
       settlement itself charges (divorceModel), it costs money and
       pride, it is recorded, and it does not file anything. Once a
       year per spouse, so it cannot be farmed for trust. */
    const lawCountry = (planCouple && planCouple.country) || S.country;
    const estimate = planProf.divorce?.costEstimate2026;
    const mediationFee = estimate != null
      ? Math.max(1, Math.round(convertCurrency(eraLocalCost(estimate * 0.2, lawCountry, S.year), lawCountry, S.country, S.year)))
      : Math.max(1, Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest * 0.5, S.country, S.year)));
    const lastMediation = (S.marriage.mediationAttempts || []).filter(a => a && a.spouseId === targetId).at(-1);
    const mediationRecent = !!lastMediation && (S.year * 12 + S.month) - (lastMediation.year * 12 + lastMediation.month) < 12;
    /* Weak34-A: the pension route, maintenance and consent-order
       terms are quoted on the plan itself, in whole sentences. */
    const planSettlement=buildSettlementPlan(S,spouse,planCouple,{prenup:planPrenup,lawCountry,minorChildren:children.length,youngestChildAge:children.length?Math.min(...children.map(c=>c.age??18)):null,khula:mode==='khula',deferredMahrPaid:mode==='khula'?0:Math.max(0,(planCouple?.money?.mahrDeferred||0)-(planCouple?.money?.mahrDeferredPaid||0))});
    const planPensionModes=pensionModesFor(lawCountry,S.year);
    queueScene(S,{key:`divorce_plan_${targetId}_${S.year}_${S.month}`,divorcePlan:{spouseId:targetId,mode,assetMode:options.assetMode},category:'family',title:'Divorce agreement and children',text:((planCouple?.country || S.country) === 'gbr'
      ? 'England and Wales divorce: the court divides by needs and fairness, not by an automatic half of everything. This game settlement models that as: homes bought after the wedding, cars and cash gains split 50/50 after debts unless a signed prenup says otherwise. Sell,'
      : planMahr
      ? 'This marriage contract carries mahr: deferred mahr still owed is settled on its own, and property stays separate except what you own together. Sell,'
      : (planPrenup?'This agreement, not law everywhere. Your signed prenup is on the marriage record: separate assets stay separate under it, and this settlement reads it. Sell,':'This agreement, not law everywhere. No prenup on the marriage record: this game settlement splits homes bought after the wedding (even abroad), cars and cash gains 50/50 after debts. Sell,'))+' or agree a paid buyout to keep a home or car. Things owned before the wedding stay separate; old marriages with no list count homes and cars as shared. Legal fees apply. Investment gains and your share of a new business split as they are. Your company share follows any agreement you both accepted, baseline protection if none.'+(planMahr?' Deferred mahr still owed is settled on its own.':'')+' Child support runs to the age limit for that country'+(S.country==='gbr'?' (past 16 only in qualifying education)':'')+'; late payments stay owed. Cheating adds no money penalty. Grounds on the record: '+divorceGroundsFor(S,targetId).map(g=>g.label).join(' ')+` Mediation before filing is modelled at ${formatMoney(mediationFee,S.country)}: it files nothing, and whether it softens anything is on the two of you. `+planSettlement.words.join(' '),choices:[...((children.length?['shared','player','spouse','contest']:['shared']).map(c=>({label:c==='contest'?'Fight over who the children live with (higher legal fees; best-interest review)':`Proceed: ${children.length?c+' who the children live with':'dividing what you own, no young children'}`,effect:st=>initiateDivorce(st,targetId,mode,{confirmed:true,staged:true,assetMode:options.assetMode||'sell',custody:c==='contest'?'shared':c,contested:c==='contest'})}))),...planPensionModes.filter(m=>m!==planSettlement.pension.mode).map(m=>({label:`Proceed with pension ${m} instead`,effect:st=>initiateDivorce(st,targetId,mode,{confirmed:true,staged:true,assetMode:options.assetMode||'sell',custody:'shared',pensionMode:m})})),
{label:`Proceed and record the agreement (consent order) · ${formatMoney(consentOrderFee(S,lawCountry),S.country)} court fee (modelled)`,effect:st=>initiateDivorce(st,targetId,mode,{confirmed:true,staged:true,assetMode:options.assetMode||'sell',custody:'shared',consentOrder:true})},
{label:'Proceed as a clean break: no maintenance, claims closed',effect:st=>initiateDivorce(st,targetId,mode,{confirmed:true,staged:true,assetMode:options.assetMode||'sell',custody:'shared',cleanBreak:true,consentOrder:true})},
{label:'Pause, do not file',effect:()=>{}},{label:`Try mediation before filing · ${formatMoney(mediationFee,S.country)}`,available:st=>!mediationRecent&&st.money.cash>=mediationFee,lockReason:st=>mediationRecent?`You already tried mediation with ${spouse.firstName} within the last year. Filing or pausing are the honest options now.`:`Mediation is ${formatMoney(mediationFee,S.country)} and you hold ${formatMoney(st.money.cash,S.country)} in cash.`,effect:st=>{const sp=st.people[targetId];if(!sp||mediationRecent||st.money.cash<mediationFee)return;walletMove(st,-mediationFee,`Mediation with ${sp.firstName} before any divorce filing`,'family');st.marriage.mediationAttempts??=[];st.marriage.mediationAttempts.push({spouseId:targetId,year:st.year,month:st.month,fee:mediationFee,outcome:'filing_paused'});if(sp.rel){sp.rel.resentment=clamp(sp.rel.resentment-5);}st.player.vitals.stress=clamp(st.player.vitals.stress+3);rememberDeed(st,sp,'supported_crisis',`You paid for mediation with ${sp.firstName} before filing anything, and sat through the hard conversation.`,{trust:4,affection:3});recordJournal(st,`You paid ${formatMoney(mediationFee,st.country)} for mediation with ${sp.firstName} and filed nothing. The marriage is not fixed and not ended; the conversation was hard, and ${sp.firstName} knows you showed up for it.`,'family');}}]},true);
    return {ok:true,msg:'Review the agreement and where the children live.'};
  }

  if(options.staged&&!options.courtApproved)return fileFamilyCase(S,targetId,mode,options);
  const couple = getCoupleForSpouse(S, spouse.id);
  const contract = S.marriage.contracts.find(c => c.spouseId === spouse.id && c.active) || {};
  const prof = marriageProfileForPlayer(S, (couple && couple.country) || contract.country || S.country, S.year);
  // Money truth lives on the couple record: promised vs PAID. Divorce and
  // widowhood settle ONLY the owed remainder (deferred - deferredPaid).
  const mahrPrompt = (couple ? couple.money.mahrPrompt : contract.mahrPrompt) || 0;
  const mahrPromptPaid = (couple ? couple.money.mahrPromptPaid : contract.mahrPromptPaid) || 0;
  const mahrDeferred = (couple ? couple.money.mahrDeferred : contract.mahrDeferred) || 0;
  const mahrDeferredPaid = (couple ? couple.money.mahrDeferredPaid : contract.mahrDeferredPaid) || 0;
  const mahrDeferredOwed = Math.max(0, mahrDeferred - mahrDeferredPaid);
  const qaimaSigned = couple ? !!couple.money.qaimaSigned : !!contract.qaimaSigned;
  const qaimaVal = couple ? (couple.money.qaimaValueLocal || 0) : (contract.qaimaValueLocal || 0);
  const prenupSigned = couple ? !!couple.money.prenupSigned : !!contract.prenupSigned;

  const pullFromSavings = (amountNeeded) => {
    if (amountNeeded > S.money.cash && S.money.savings > 0) {
      const pull = Math.min(S.money.savings, amountNeeded - S.money.cash);
      moveBalance(S, 'savings', -pull, 'Savings withdrawal for divorce settlement', 'bank');
      walletMove(S, pull, 'Savings withdrawal for divorce settlement', 'bank');
    }
  };

  /* Egyptian / Arab Khula Option (Wife-initiated waiver of financial rights, >= 2000 in Egypt) */
  if (mode === 'khula') {
    if (!prof.hasMahr) return { ok: false, msg: 'Khula belongs to a marriage contract with mahr; this marriage has none. Use the ordinary divorce route here.' };
    if (prof.khulaAvailableFromYear && S.year < prof.khulaAvailableFromYear) {
      return { ok: false, msg: `Set by law Khula was not enacted in ${countryNameInSentence(prof.country)} until ${prof.khulaAvailableFromYear}.` };
    }
    // Khula returns only the prompt mahr actually received/paid, and waives
    // the deferred remainder (which is why mahrDeferredPaid stays as-is).
    const returnPrompt = S.player.gender === 'f' ? mahrPromptPaid : 0;
    if (returnPrompt > 0 && S.money.cash + S.money.savings < returnPrompt) {
      return { ok: false, msg: `Khula returns the prompt mahr of ${formatMoney(returnPrompt, S.country)}; you do not hold that in cash and savings together, so nothing was filed or charged.` };
    }
    if (returnPrompt > 0) { pullFromSavings(returnPrompt);
      walletMove(S, -returnPrompt, `Returned prompt Mahr under Khula decree`, 'family');
      if (couple) couple.money.mahrPromptPaid = 0;
    } else if (S.player.gender === 'm' && mahrPromptPaid > 0) {
      // Wife-initiated Khula: she returns the prompt mahr the husband paid.
      walletMove(S, mahrPromptPaid, `Prompt Mahr returned under Khula decree (${spouse.firstName})`, 'family');
      if (couple) couple.money.mahrPromptPaid = 0;
    }
    recordJournal(S, `Finalized a court Khula divorce from ${spouse.fullName}, waiving deferred Mahr to dissolve the marriage cleanly.`, 'milestone');
  } else if (prof.hasMahr) {
    /* Talaq / Standard Sharia Personal Status Settlement — remainder only */
    const qaimaValSettle = qaimaSigned ? qaimaVal : 0;
    const iddahMaint = eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest * 3, S.country, S.year);
    if (S.player.gender === 'm') {
      const owed = mahrDeferredOwed + Math.round(qaimaValSettle * 0.5) + iddahMaint;
      pullFromSavings(owed);
      walletMove(S, -owed, `Divorce settlement (deferred Mahr remainder${qaimaSigned ? ', Qa\'ima' : ''} & Iddah) to ${spouse.firstName}`, 'family');
      if (couple) couple.money.mahrDeferredPaid = mahrDeferred;
      recordJournal(
        S,
        `Divorced ${spouse.fullName}. Settled ${formatMoney(owed, S.country)} covering the deferred Mahr remainder${qaimaSigned ? ', Qa\'ima furnishings,' : ''} and set by law maintenance.`,
        'milestone'
      );
    } else {
      const received = mahrDeferredOwed + iddahMaint;
      walletMove(S, received, `Received deferred Mahr remainder & maintenance settlement from ${spouse.firstName}`, 'family');
      if (couple) couple.money.mahrDeferredPaid = mahrDeferred;
      recordJournal(S, `Divorced ${spouse.fullName} and collected ${formatMoney(received, S.country)} in deferred Mahr remainder and maintenance.`, 'milestone');
    }
  } else {
    // Asset division is handled by the explicit game settlement below.
  }
  settleGameDivorce(S,spouse,couple,{...options,prenup:prenupSigned,khula:mode==='khula',deferredMahrPaid:mode==='khula'?0:(prof.hasMahr?mahrDeferredOwed:0)});

  // Close THE couple record (divorced); the legacy lists follow from it.
  if (couple) {
    closeCouple(S, couple, 'divorced');
  } else {
    /* v2.9 — no live couple record: rebuild it from the legacy contract
       and close it properly (stage history + legacy status + contract). */
    closeMarriageWithoutCouple(S, spouse, 'divorced');
  }
  S.player.vitals.happiness = clamp(S.player.vitals.happiness - 12);
  return { ok: true, msg: `Divorced ${spouse.firstName}.` };
}

/* Child Nurseries (Ages 1-5) & After-School Enrichment Clubs (Ages 4-17).
   Weak16-A: the buttons printed no price at all and the tap charged a
   figure the player had never seen; every nursery tier gave the same
   +4/+5, so luxury bought a label; a child living abroad could be
   enrolled at home prices; six different clubs could stack their stat
   gains in one year; and a camp priced by an annual figure fell through
   to a cheap monthly default. One quote now carries price and effect,
   the button prints it, and the charge reads it. All modelled. */
const NURSERY_TIER_EFFECT = {
  minimal: { smarts: 2, happiness: 3 }, standard: { smarts: 4, happiness: 5 },
  premium: { smarts: 5, happiness: 7 }, luxury: { smarts: 6, happiness: 9 },
  organic: { smarts: 6, happiness: 10 },
};
const CLUB_FROM_YEAR = { coding: 1995, robotics: 1998, game_dev: 2000, nasa_space_camp: 1982, finance_kids: 1990 };
export function childProgramQuote(S, childId, kind, progId) {
  const ch = S.people?.[childId];
  if (kind === 'nursery') {
    const nurs = (V1_CHILD_NURSERIES || []).find(n => n.id === progId) || V1_CHILD_NURSERIES[0];
    if (!nurs) return null;
    const tierMonths = { minimal: 1, standard: 2.5, premium: 6, luxury: 14, organic: 24 }[nurs.id] ?? 2.5;
    const fullCost = Math.max(25, Math.round(eraLocalCost(
      getCountry(S.country).monthlyBasket2026.rentStandard * tierMonths, S.country, S.year)));
    /* Weak26-A: the subsidy is inside the one quote, so the button
       price and the charge are the same figure. */
    const subsidy = nurserySubsidyFor(S, ch);
    const cost = Math.max(1, Math.round(fullCost * (100 - subsidy.pct) / 100));
    const eff = NURSERY_TIER_EFFECT[nurs.id] || NURSERY_TIER_EFFECT.standard;
    const repeat = (ch?.nurseryYears || 0) > 0;
    const smarts = repeat ? Math.ceil(eff.smarts / 2) : eff.smarts;
    return { kind, id: nurs.id, label: nurs.label, cost, fullCost, subsidyPct: subsidy.pct, modelled: true,
      effect: { smarts, happiness: eff.happiness },
      effectLine: `Smarts +${smarts}, happiness +${eff.happiness} this year${repeat ? ' (later nursery years teach less that is new)' : ''}; covers the monthly childcare bill for this child this year${subsidy.line ? '. ' + subsidy.line : ''}` };
  }
  const act = (V1_CHILD_ACTIVITIES || []).find(a => a.id === progId) || V1_CHILD_ACTIVITIES[0];
  if (!act) return null;
  const fromYear = CLUB_FROM_YEAR[act.id];
  const eraLock = fromYear && S.year < fromYear ? `${act.label} does not exist in ${S.year} (modelled from ${fromYear})` : '';
  const usd = act.annualEGP ? act.annualEGP / 50 : ((act.monthlyEGP || 1500) * 6) / 50;
  const cost = Math.max(15, Math.round(convertCurrency(usd, 'usa', S.country, S.year)));
  /* Catalogue gains are capped: one term is one term, however grand the
     brochure (a camp promised smarts +25 in a single tap). */
  const effect = { smarts: Math.min(6, act.smarts ?? 0), health: Math.min(6, act.health ?? 0),
    happiness: Math.min(8, act.happiness ?? 0) };
  return { kind: 'club', id: act.id, label: act.label, cost, eraLock, modelled: true, effect,
    effectLine: `Smarts +${effect.smarts}, health +${effect.health}, happiness +${effect.happiness} for the term` };
}
export function enrollChildInProgram(S, childId, kind, progId) {
  const ch = S.people[childId];
  if (!ch || !ch.alive || !S.relations.childIds.includes(childId)) return { ok: false, msg: 'Child not found.' };
  if (ch.residenceCountry && ch.residenceCountry !== S.country)
    return { ok: false, msg: `${ch.firstName} lives in ${getCountry(ch.residenceCountry).name}. A nursery or club here is not theirs to attend.` };
  const q = childProgramQuote(S, childId, kind, progId);
  if (!q) return { ok: false, msg: 'That programme is not on offer.' };

  if (kind === 'nursery') {
    if (ch.age < 1) return { ok: false, msg: `${ch.firstName} is under one. Nursery places here start at age 1; baby care is the monthly childcare bill, not a school place.` };
    if (ch.age > 5) return { ok: false, msg: `${ch.firstName} is past nursery age (${ch.age}). Choose an enrichment club instead!` };
    if (ch.nursery && ch.nursery.year === S.year)
      return { ok: false, msg: `${ch.firstName} is already in ${ch.nursery.label} this year. One nursery place, paid once.` };
    if (S.money.cash < q.cost) return { ok: false, msg: `Need ${formatMoney(q.cost, S.country)} for ${q.label} (modelled).` };
    walletMove(S, -q.cost, `Nursery fees for ${ch.firstName} (${q.label})`, 'family');
    ch.nursery = { id: q.id, label: q.label, year: S.year, month: S.month,
      country: S.country, costLocal: q.cost };
    ch.nurseryYears = (ch.nurseryYears || 0) + 1;
    ch.vitals.smarts = clamp(ch.vitals.smarts + q.effect.smarts);
    ch.vitals.happiness = clamp(ch.vitals.happiness + q.effect.happiness);
    ch.rel.affection = clamp(ch.rel.affection + 5);
    recordJournal(S, `Enrolled ${ch.firstName} in ${q.label} (${formatMoney(q.cost, S.country)}, modelled). The monthly childcare bill no longer charges for ${ch.firstName} this year.`, 'family');
    return { ok: true, msg: `Enrolled ${ch.firstName} in ${q.label} for ${formatMoney(q.cost, S.country)} (modelled)!` };
  }

  if (q.eraLock) return { ok: false, msg: q.eraLock + '.' };
  if (ch.age < 4 || ch.age >= 18) return { ok: false, msg: `Enrichment clubs are for children aged 4–17.` };
  /* Weak21-C: an older child chooses. A resentful teenager signed up
     against their will simply does not go, and nothing is charged. */
  if (ch.age >= 14 && (ch.rel?.resentment || 0) >= 60)
    return { ok: false, msg: `${ch.firstName} refused ${q.label} outright. At ${ch.age}, a club they will not attend is money thrown away, so nothing was charged.` };
  /* One term of the same club a year, and two clubs a year in all: a
     child's week is not six clubs deep, however the stats stack. */
  const termsThisYear = (Array.isArray(ch.clubTerms) ? ch.clubTerms : []).filter(t => t.year === S.year);
  if (termsThisYear.some(t => t.id === q.id))
    return { ok: false, msg: `${ch.firstName} is already in ${q.label} this year. One term, paid once.` };
  if (termsThisYear.length >= 2)
    return { ok: false, msg: `${ch.firstName} already has two clubs this year (${termsThisYear.map(t => t.label).join(' and ')}). A third leaves no week for school or sleep (modelled).` };
  if (S.money.cash < q.cost) return { ok: false, msg: `Need ${formatMoney(q.cost, S.country)} for ${q.label} (modelled).` };
  walletMove(S, -q.cost, `${q.label} term for ${ch.firstName}`, 'family');
  ch.clubTerms = [...(Array.isArray(ch.clubTerms) ? ch.clubTerms : []).filter(t => t.year >= S.year - 1),
    { id: q.id, label: q.label, year: S.year, month: S.month, costLocal: q.cost }];
  ch.vitals.smarts = clamp(ch.vitals.smarts + q.effect.smarts);
  ch.vitals.health = clamp(ch.vitals.health + q.effect.health);
  ch.vitals.happiness = clamp(ch.vitals.happiness + q.effect.happiness);
  rememberDeed(S, ch, 'proud_moment', `Supported ${q.label} lessons.`, { affection: 7, respect: 5 });
  recordJournal(S, `Signed ${ch.firstName} up for ${q.label} (${formatMoney(q.cost, S.country)}, modelled).`, 'family');
  return { ok: true, msg: `${ch.firstName} joined ${q.label} for ${formatMoney(q.cost, S.country)} (modelled)!` };
}

/* ============================================================================
   v2.12 W5 — Children verbs (item 6). The audit counted ONE verb on this
   screen (child-program, 14x — nursery/club enrolment). These four are
   DISTINCT data-actions; each moves a number on the child record or money.
   Time cost is a once-per-turn limit per child ("this month").
   ========================================================================== */
function childOncePerTurn(S, key, child) {
  if (!S.cooldowns) S.cooldowns = {};
  if ((S.cooldowns[key] || 0) > S.turn) return `${child.firstName} already had your full attention this month.`;
  S.cooldowns[key] = S.turn + 1;
  return null;
}
export function childOutingCostLocal(S) {
  return Math.max(5, Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 0.35, S.country, S.year)));
}

/* Play with a child: happiness up for the child and for you, stress down. */
export function playWithChild(S, childId) {
  const ch = S.people[childId];
  if (!ch || !ch.alive || !S.relations.childIds.includes(childId)) return { ok: false, msg: 'Child not found.' };
  if(ch.age>=18)return{ok:false,msg:'For adult children, spend time together or go out together.'};
  if(ch.residenceCountry!==S.country)return{ok:false,msg:'Playing together requires being in the same country.'};
  const gate = parentingGate(S, ch, 'play');
  if (!gate.ok) return gate;
  const used = childOncePerTurn(S, `child_play_${ch.id}`, ch);
  if (used) return { ok: false, msg: used };
  noteSocialContact(S,ch);
  const gain = applyParentingSession(S, ch, 'play', { happiness: 6, affection: 3 });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 3);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 3);
  recordJournal(S, `You spent a proper afternoon playing with ${ch.firstName}, running, laughing, no phone in hand.`, 'family');
  return { ok: true, msg: gain.happiness ? `Played with ${ch.firstName} (+${gain.happiness} Happiness)!` : `Played with ${ch.firstName}. The afternoon was its own reward; nothing measurable moved.` };
}

/* Teach a child: smarts up — but only if your own smarts are up to it. */
export function teachChild(S, childId) {
  const ch = S.people[childId];
  if (!ch || !ch.alive || !S.relations.childIds.includes(childId)) return { ok: false, msg: 'Child not found.' };
  if (ch.age < 4) return { ok: false, msg: `${ch.firstName} is too young for lessons yet.` };
  if ((S.player.vitals.smarts || 0) < 50) {
    return { ok: false, msg: `Your own Smarts are ${Math.round(S.player.vitals.smarts || 0)}%, teach needs 50%+. Study or read first, then teach.` };
  }
  if(ch.age>=18)return{ok:false,msg:'For adult children, spend time together or go out together.'};
  if(ch.residenceCountry!==S.country)return{ok:false,msg:'Teaching at the table requires being in the same country.'};
  const gate = parentingGate(S, ch, 'teach');
  if (!gate.ok) return gate;
  const used = childOncePerTurn(S, `child_teach_${ch.id}`, ch);
  if (used) return { ok: false, msg: used };
  noteSocialContact(S,ch);
  const gain = applyParentingSession(S, ch, 'teach', { smarts: 5, affection: 3 });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 2);
  recordJournal(S, gain.smarts
    ? `You sat with ${ch.firstName} and taught properly, books, questions, patience (+${gain.smarts} Smarts).`
    : `You sat with ${ch.firstName} and taught properly. This year has already taken what table teaching can give; the time still counted.`, 'family');
  return { ok: true, msg: gain.smarts ? `Taught ${ch.firstName} (+${gain.smarts} Smarts)!` : `Taught ${ch.firstName}. No new ground this year, and the record says so plainly.` };
}

/* Take a child out: costs real money, happiness up. Only from age 4. */
export function takeChildOut(S, childId) {
  const ch = S.people[childId];
  if (!ch || !ch.alive || !S.relations.childIds.includes(childId)) return { ok: false, msg: 'Child not found.' };
  if (ch.age < 4) return { ok: false, msg: `${ch.firstName} is too young for outings. Wait until age 4.` };
  if(ch.residenceCountry!==S.country)return{ok:false,msg:'Your child lives abroad. An in-person outing requires being in the same country.'};
  const cost = childOutingCostLocal(S);
  if (S.money.cash < cost) return { ok: false, msg: `A day out with ${ch.firstName} costs ${formatMoney(cost, S.country)}. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  if (ch.age < 18) { const gate = parentingGate(S, ch, 'outing'); if (!gate.ok) return gate; }
  const used=childOncePerTurn(S,`child_outing_${ch.id}`,ch);if(used)return{ok:false,msg:used};
  walletMove(S, -cost, `Day out with ${ch.firstName}`, 'family');
  noteSocialContact(S,ch);
  const gain = ch.age < 18
    ? applyParentingSession(S, ch, 'outing', { happiness: 8, health: 2, affection: 4 })
    : (() => { ch.vitals.happiness = clamp(ch.vitals.happiness + 8); ch.vitals.health = clamp(ch.vitals.health + 2); ch.rel.affection = clamp(ch.rel.affection + 4); return { happiness: 8 }; })();
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 4);
  recordJournal(S, ch.age>=18?`You went out with ${ch.firstName} (${formatMoney(cost,S.country)}).`:`You took ${ch.firstName} out for the day (${formatMoney(cost, S.country)}).`, 'family');
  return { ok: true, msg: gain.happiness ? `A day out with ${ch.firstName} (+${gain.happiness} Happiness)!` : `A day out with ${ch.firstName}, paid as quoted. The day was good; no number moved.` };
}

/* Help with homework: school performance (smarts) up — only while the
   child is in school (ages 6–17). */
export function helpChildWithHomework(S, childId) {
  const ch = S.people[childId];
  if (!ch || !ch.alive || !S.relations.childIds.includes(childId)) return { ok: false, msg: 'Child not found.' };
  if (ch.age < 6) return { ok: false, msg: `${ch.firstName} is not in school yet, homework help starts at 6.` };
  if (ch.age >= 18) return { ok: false, msg: `${ch.firstName} has finished school. No homework left to help with.` };
  if(ch.residenceCountry!==S.country)return{ok:false,msg:'Homework at the table requires being in the same country.'};
  const gate = parentingGate(S, ch, 'homework');
  if (!gate.ok) return gate;
  const used = childOncePerTurn(S, `child_hw_${ch.id}`, ch);
  if (used) return { ok: false, msg: used };
  noteSocialContact(S,ch);
  const gain = applyParentingSession(S, ch, 'homework', { smarts: 4, affection: 2 });
  ch.homeworkHelped = (ch.homeworkHelped || 0) + 1;
  recordJournal(S, gain.smarts
    ? `You sat with ${ch.firstName} over the homework until it made sense (+${gain.smarts} Smarts).`
    : `You sat with ${ch.firstName} over the homework until it made sense. The work got done; this year has taken what homework help can add.`, 'family');
  return { ok: true, msg: gain.smarts ? `Helped ${ch.firstName} with homework (+${gain.smarts} Smarts)!` : `Helped ${ch.firstName} with homework. Done properly, with nothing left to add this year.` };
}

export function restoreDivorceDecision(S,saved){
  if(!saved?.divorcePlan)return null;
  const shadow={...S,activeScene:null,sceneQueue:[],sceneCounts:{},titleCounts:{},cooldowns:{}};
  initiateDivorce(shadow,saved.divorcePlan.spouseId,saved.divorcePlan.mode,{assetMode:saved.divorcePlan.assetMode});
  return shadow.activeScene?{...saved,...shadow.activeScene}:null;
}

/* The price on the button and the price charged, from one place. */
export function childSupportActionCost(S,kind){
  return kind==='visit'?0:Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult*(kind==='gift'?.25:1),S.country,S.year));
}
export function supportChildAfterSeparation(S,childId,kind){
  const ch=S.people[childId];
  if(!ch?.alive||!S.relations.childIds.includes(childId))return{ok:false,msg:'Child not found.'};
  if(!['visit','gift','education'].includes(kind))return{ok:false,msg:'Choose a child-support action.'};
  if(kind==='visit'&&ch.residenceCountry!==S.country)return{ok:false,msg:'Your child lives abroad. Travel and cross-border visitation are not covered here; gifts and education funding are still available.'};
  const cost=childSupportActionCost(S,kind);
  if(S.money.cash<cost)return{ok:false,msg:`Need ${formatMoney(cost,S.country)} for ${kind}.`};
  const used=childOncePerTurn(S,`child_support_${childId}_${kind}`,ch);if(used)return{ok:false,msg:used};
  if(cost)walletMove(S,-cost,`${kind==='gift'?'Gift for':'Education savings for'} ${ch.firstName}`,'family');
  if(kind==='education'){
    creditEducationFund(S,ch,cost);
    recordJournal(S,`Added ${formatMoney(cost,S.country)} to ${ch.firstName}'s separate education fund (modelled). It is restricted to ${ch.firstName}'s schooling and course fees, tax-free when spent on them, and taxed with a penalty on the earnings part if taken out for anything else. It is not your spendable cash and cannot pay a sibling's fees.`,'family');
  }else{if(kind==='visit')noteSocialContact(S,ch);ch.rel.affection=clamp(ch.rel.affection+4);ch.vitals.happiness=clamp(ch.vitals.happiness+5);recordJournal(S,kind==='visit'?`Spent time with ${ch.firstName}.`:`Bought ${ch.firstName} a gift for ${formatMoney(cost,S.country)}. This does not replace child support.`,'family');}
  return{ok:true,msg:kind==='education'?`Education fund increased by ${formatMoney(cost,S.country)}.`:kind==='visit'?`Visited ${ch.firstName}.`:`Gift delivered to ${ch.firstName}; support order unchanged.`};
}

/* Adult children disagree like adults: about university, a partner,
   moving out, or the life you expected for them. Once a year at most,
   from the record, with a real choice and a real cost either way. */
const ADULT_CHILD_TOPICS = [
  { id: 'university', text: (ch) => `${ch.firstName} wants a different university course than the one you had in mind, and says the choice is theirs.` },
  { id: 'partner', text: (ch) => `${ch.firstName} is serious about someone you do not approve of, and will not end it because you said so.` },
  { id: 'move_out', text: (ch) => `${ch.firstName} wants to move out now. You think it is too soon and too dear.` },
  { id: 'work', text: (ch) => `${ch.firstName} turned down the safe job you found them. They want work that is theirs.` }
];
export function buildAdultChildDisagreementScene(S, childId, topicId, at) {
  const ch = S.people?.[childId];
  const topic = ADULT_CHILD_TOPICS.find(t => t.id === topicId);
  if (!ch || !ch.alive || ch.age < 18 || !topic) return null;
  const snap = { adultChildDisagreement: { childId, topicId, at } };
  return { key: `adult_child_${childId}_${at}`, baseId: `adult_child_${childId}`,
    ...snap, category: 'family', speakerId: childId,
    title: `${ch.firstName} Disagrees With You`,
    text: topic.text(ch),
    choices: [
      { label: 'Back their choice, even where you disagree',
        effect: (st) => { const c = st.people[childId]; if (!c || !c.alive) return;
          c.rel.affection = clamp(c.rel.affection + 6); c.rel.trust = clamp(c.rel.trust + 6);
          c.rel.resentment = clamp((c.rel.resentment || 0) - 8);
          recordJournal(st, `You backed ${c.firstName}'s choice. It was not yours, and they know it.`, 'family'); } },
      { label: 'Hold your line',
        effect: (st) => { const c = st.people[childId]; if (!c || !c.alive) return;
          c.rel.affection = clamp(c.rel.affection - 6); c.rel.trust = clamp(c.rel.trust - 4);
          c.rel.resentment = clamp((c.rel.resentment || 0) + 10);
          recordJournal(st, `You held your line with ${c.firstName}. The argument ended; the distance did not.`, 'family'); } },
      { label: 'Agree a trial period, then talk again honestly',
        effect: (st) => { const c = st.people[childId]; if (!c || !c.alive) return;
          c.rel.affection = clamp(c.rel.affection + 2); c.rel.trust = clamp(c.rel.trust + 2);
          c.rel.resentment = clamp((c.rel.resentment || 0) - 2);
          recordJournal(st, `You and ${c.firstName} agreed a trial period: their choice gets a fair run, and you talk again honestly after it. Neither of you surrendered; both of you listened.`, 'family'); } }
    ] };
}
export function restoreAdultChildDisagreementScene(S, saved) {
  const d = saved?.adultChildDisagreement;
  return d ? buildAdultChildDisagreementScene(S, d.childId, d.topicId, d.at) : null;
}
export function tickAdultChildDisagreement(S) {
  const now = S.year * 12 + S.month;
  if (S.adultChildDisagreementAt != null && now - S.adultChildDisagreementAt < 12) return;
  for (const id of S.relations?.childIds || []) {
    const ch = S.people?.[id];
    if (!ch?.alive || ch.age < 18 || ch.age > 32) continue;
    const hash = Math.abs(((S.seed || 0) * 31 + id.length * 17 + S.year * 7) | 0);
    if (hash % 4 !== 0) continue;
    /* The topic reads different bits than the gate: hash % 4 is 0
       exactly when this line runs, so three of the four topics were
       dead text and every adult child argued about university. */
    const topic = ADULT_CHILD_TOPICS[Math.floor(hash / 4) % ADULT_CHILD_TOPICS.length];
    const scene = buildAdultChildDisagreementScene(S, id, topic.id, now);
    if (scene && queueScene(S, scene)) { S.adultChildDisagreementAt = now; return; }
  }
}
