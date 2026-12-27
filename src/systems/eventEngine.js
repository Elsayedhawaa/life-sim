import {monthsSinceContact} from './socialEnergy.js';
import {EVENTS_EMPLOYMENT_DISPUTE} from '../data/eventsEmploymentDispute.js';
import {EVENTS_WORKPLACE_HARD} from '../data/eventsWorkplaceHard.js';
import {EVENTS_HARD_LIFE,standardRentLocal,exposureFor,EXPOSURE_MIN} from '../data/eventsHardLife.js';
/* ============================================================================
   World Life 2.0 — v2.5 Random Events Engine (eventEngine.js)
   Gate evaluator + candidate collector + picker for the ~500 new random
   events in src/data/eventsEverydayFamily.js and
   src/data/eventsMoneyHealthCareer.js.

   THE "APPROPRIATE" RULE: an event is only ever offered when it fits the
   player's actual life right now. Every event declares its conditions
   (gates) and this file is the one place that reads them — no hand-checking
   anywhere else. A single life gets no marriage events, a rich life gets
   no bill-struggle events, a graduated adult gets no school events, and
   so on, because the gates say so and the collector enforces them.

   WEALTH BANDS (one formula, used everywhere a wealth gate appears):
   net worth is compared with the country's ANNUAL MID SALARY for the
   current year — eraSalary(annualSalaryTiers2026.mid, country, year),
   the same benchmark refreshGoalsProgress uses for goals. Bands:
     poor   : net worth < 0.5x annual mid salary
     middle : 0.5x – 3x
     rich   : 3x – 15x
     ultra  : > 15x
   The data files also use family-tier words for wealth; they are
   normalised here so both vocabularies work: 'struggling' -> poor,
   'upper_middle' -> rich, 'wealthy' -> ultra. Bill-struggle events gate
   to poor/middle only, so a rich or ultra life can never draw one.

   CHAINS: a follow-up event carries gates.afterEvent (the parent event
   id) and gates.afterEventMinTurns. The delay is measured in CALENDAR
   MONTHS since the parent fired — the data writes delays as months
   (3 = a season later, 12 = a year later), and months stay correct
   across the childhood yearly / adult monthly pacing switch, where a
   bare turn count would turn a 12-month school follow-up into 12 years
   and make it unreachable. Firing positions are recorded in
   S.eventFiredTurns (event id -> { turn, year, month }), created by
   ensureExtendedState in schema.js. A parent that fired before this
   record existed (an older save, visible only in S.sceneCounts) is
   treated as long enough ago — the delay is assumed passed.

   REPEATABLE + COOLDOWNS: a once-per-life event is blocked forever once
   S.sceneCounts holds it (queueScene counts it when it is queued).
   A repeatable event may come back only after its cooldownYears have
   passed; the cooldown is written into S.cooldowns when the event fires
   (see noteRandomLifeEventFired), in turns — 12 turns per year while
   the adult clock runs monthly, 1 turn per year in childhood.

   FREQUENCY: this engine adds NO new roll. The game already rolls once
   per turn (42%/year in childhood, 24%/month in adulthood) inside
   pickCuratedLifeScene; the new pool is drawn from inside that same
   roll, weighted by pool size, so a life still sees roughly 1–3
   pop-ups a year and the total never doubles.

   "Voice" here is living TEXT dialogue, never audio.
   ========================================================================== */

import { chance, rand } from '../core/rng.js';
import { getCountry } from '../data/countries.js';
import { eraSalary, eraUsdCost } from '../data/economy.js';
import { computeZakatDueLocal } from './completeLifeSystems.js';
import { computeNetWorthLocal, ensureExtendedState, isMarried } from '../core/schema.js';
import { EVENTS_EVERYDAY_FAMILY } from '../data/eventsEverydayFamily.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../data/eventsMoneyHealthCareer.js';
import { BUSINESS_EVENTS } from '../data/eventsBusiness.js';
/* v2.11 W3 — business state readers (shared with businessPremises.js,
   the single source of truth; work with the v2.10 single-business
   shape and the v2.11 businesses[] shape alike). */
import { operatingBusinessesOf as businessesOf, bizStaffCount, bizAgeMonths } from '../systems/businessPremises.js';
/* v2.15 W5 — memory events, thread resolution, NPC memory readers. */
import { EVENTS_LIVED_LIFE } from '../data/eventsLivedLife.js';
import { EVENTS_MEMORY } from '../data/eventsMemory.js';
import {
  buildChainIndex, isChainResolved, resolveThread, closeStaleThreads,
  RECURRING_CHAINS,
} from '../systems/threadResolution.js';
import { EVENTS_MAJOR_FOLLOWUPS } from '../data/eventsMajorFollowups.js';
import { EVENTS_CONSEQUENCES, illRelative, illMonths } from '../data/eventsConsequences.js';
import { EVENTS_CONSEQUENCE_CHAINS } from '../data/eventsConsequenceChains.js';
import {
  repetitionBlock, memoryCallbackFor, REPEATABLE_MAX_PER_LIFE,
  npcVoiceForScene, textOpeningBlock, sceneTextSignature, fallbackJournalLine,
  contextualFrameForScene,
} from './choiceDepth.js';
import { loanOutstanding } from '../systems/familyLoans.js';
import { universityCity } from '../data/institutions.js';
import { findPeopleWithMemory, recordMemory, getMemories } from '../systems/npcMemory.js';
import { rememberChoice } from '../systems/personMind.js';
import { recordJournal } from '../core/schema.js';
import { inLawLabelFor, prospectiveMatchConverted } from '../core/stateTruth.js';

export const ALL_RANDOM_LIFE_EVENTS = [...EVENTS_HARD_LIFE,...EVENTS_WORKPLACE_HARD,...EVENTS_EMPLOYMENT_DISPUTE,...EVENTS_EVERYDAY_FAMILY, ...EVENTS_MONEY_HEALTH_CAREER, ...BUSINESS_EVENTS, ...EVENTS_MEMORY, ...EVENTS_LIVED_LIFE, ...EVENTS_MAJOR_FOLLOWUPS, ...EVENTS_CONSEQUENCES, ...EVENTS_CONSEQUENCE_CHAINS];

/* v2.15 W5 — the chain graph for the whole pool: event id -> root id,
   and root id -> { members, terminals }. A resolved chain refuses every
   member (see eventGatePasses). */
export const CHAIN_INDEX = buildChainIndex(ALL_RANDOM_LIFE_EVENTS);

const EVENT_BY_ID = new Map(ALL_RANDOM_LIFE_EVENTS.map((ev) => [ev.id, ev]));

/* The one burnout-titled random event. It is once-per-life, but the
   coherence suite caps burnout-titled scenes at 5 per 68-year life, so
   it is held back once a life has already seen 4 burnout scenes. */
const BURNOUT_EVENT_IDS = ['ev_career_burnout'];
const MAX_BURNOUT_SCENES_PER_LIFE = 4;

/* Family-tier words the data files use for wealth, normalised to bands. */
const WEALTH_WORDS = {
  poor: 'poor',
  middle: 'middle',
  rich: 'rich',
  ultra: 'ultra',
  struggling: 'poor',
  upper_middle: 'rich',
  wealthy: 'ultra',
  very_wealthy: 'ultra',
};

/* --------------------------------------------------------------------------
   Live state derivations — every gate reads live state, never a stale copy.
   -------------------------------------------------------------------------- */

export function wealthBand(S) {
  const cObj = getCountry(S.country);
  const benchmark = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year) || 1;
  const netWorth = computeNetWorthLocal(S);
  const ratio = netWorth / benchmark;
  const band = ratio < 0.5 ? 'poor' : ratio < 3 ? 'middle' : ratio <= 15 ? 'rich' : 'ultra';
  return { band, netWorth, benchmark, ratio };
}

export function relationshipStatus(S) {
  if (S.marriage && typeof S.marriage.status === 'string' && S.marriage.status) {
    return S.marriage.status;
  }
  if (isMarried(S)) return 'married';
  if (S.relations.partnerId) return 'dating';
  return 'single';
}

/* School stage in the event files' words: inSchool (primary/middle/high),
   inUni (enrolled at a university), graduated (left school with a
   qualification or a degree), none (too young for school yet). */
export function educationStage(S) {
  const ed = S.education || {};
  if (ed.university || ed.stage === 'university') return 'inUni';
  if (ed.stage === 'primary' || ed.stage === 'middle' || ed.stage === 'high') return 'inSchool';
  if (ed.stage === 'graduated_high' || ed.stage === 'completed' || (ed.degrees || []).length > 0) {
    return 'graduated';
  }
  return 'none';
}

function aliveChildren(S) {
  return (S.relations.childIds || [])
    .map((id) => S.people[id])
    .filter((p) => p && p.alive);
}

function asList(value) {
  if (value === undefined || value === null) return null;
  return Array.isArray(value) ? value : [value];
}

// Declarative cast constraints are shared by selection, stale checks and reload.
// They describe saved facts, not labels guessed from prose.
function personFitsEvent(S,p,rules={}){
 if(!p?.alive)return false;
 if(rules.minAge!==undefined&&p.age<rules.minAge)return false;
 if(rules.maxAge!==undefined&&p.age>rules.maxAge)return false;
 if(rules.sameCountry!==undefined&&(p.residenceCountry===S.country)!==rules.sameCountry)return false;
 /* At your door means your city: a friend recorded in Mansoura does not
    turn up on an Alexandria doorstep. An unrecorded city is not a
    contradiction, a different recorded one is. */
 if(rules.sameCity!==undefined&&p.city&&S.city&&(p.city===S.city)!==rules.sameCity)return false;
 if(rules.withinYearsOfPlayer!==undefined&&Math.abs(p.age-S.player.age)>rules.withinYearsOfPlayer)return false;
 if(rules.minAffection!==undefined&&(p.rel?.affection??0)<rules.minAffection)return false;
 if(rules.minMonthsApart!==undefined&&(p.rel?.lastContactUnknown||!Number.isFinite(p.rel?.lastContactYear)||!Number.isFinite(p.rel?.lastContactMonth)||monthsSinceContact(S,p)<rules.minMonthsApart))return false;
 if(rules.retiredWithinYears!==undefined&&!(Number.isFinite(p.career?.retiredYear)&&S.year-p.career.retiredYear>=0&&S.year-p.career.retiredYear<=rules.retiredWithinYears))return false;
 if(rules.maxHealth!==undefined&&(p.vitals?.health??100)>rules.maxHealth)return false;
 /* Batch 3: stage on the record, not implied by the player's age. A job
    card needs a recorded employer; an engagement card needs someone not
    already married/engaged; a divorce card needs a recorded marriage.
    Unknown marital status reads as not married (most NPCs never get the
    field until a union is recorded), so maritalIn stays strict while
    maritalNotIn only blocks a recorded contradiction. Marriage duration
    likewise blocks only when marriageYear is recorded and too recent, so
    older saves without the stamp are not silenced. */
 if(rules.employed!==undefined&&!!(p.career?.employer&&!Number.isFinite(p.career?.retiredYear))!==rules.employed)return false;
 if(rules.maritalIn&&!rules.maritalIn.includes(p.maritalStatus))return false;
 if(rules.maritalNotIn&&rules.maritalNotIn.includes(p.maritalStatus))return false;
 if(rules.minMarriedYears!==undefined&&Number.isFinite(p.marriageYear)&&S.year-p.marriageYear<rules.minMarriedYears)return false;
 return true;
}

/* Fixed-cards batches: the player's own record as a gate, the same way gates.people
   reads a named person's record. A card whose words assert a fact about
   the player (glasses worn, a diagnosis already on record, a habit the
   player actually keeps, a birthday this month) declares it here instead
   of firing on age alone. Unknown fields read as absent, never guessed:
   no glasses flag means no glasses, no habit record means the habit was
   never done in this life.
   Batch 6 extensions, for the acute cards batch 5 left age-only: a shaved
   head or grey hair already on the appearance record, any one of several
   habits kept recently, care the player can actually reach (a policy,
   employer cover, or a country whose public system covers most care),
   someone lost, living abroad, a skill on record, and no check-up in the
   last N months (the same lastCheckupPeriod the hospital desk writes). */
function playerFitsEvent(S, rules = {}) {
  const pl = S.player || {};
  const v = pl.vitals || {};
  if (rules.minAge !== undefined && pl.age < rules.minAge) return false;
  if (rules.maxAge !== undefined && pl.age > rules.maxAge) return false;
  if (rules.minHealth !== undefined && (v.health ?? 100) < rules.minHealth) return false;
  if (rules.maxHealth !== undefined && (v.health ?? 100) > rules.maxHealth) return false;
  if (rules.minStress !== undefined && (v.stress ?? 0) < rules.minStress) return false;
  if (rules.maxStress !== undefined && (v.stress ?? 0) > rules.maxStress) return false;
  if (rules.minHappiness !== undefined && (v.happiness ?? 100) < rules.minHappiness) return false;
  if (rules.maxHappiness !== undefined && (v.happiness ?? 100) > rules.maxHappiness) return false;
  if (rules.glasses !== undefined && !!pl.appearance?.glasses !== !!rules.glasses) return false;
  if (rules.hijab !== undefined && !!pl.appearance?.wearsHijab !== !!rules.hijab) return false;
  if (rules.shavedHead !== undefined && !!pl.appearance?.shavedHead !== !!rules.shavedHead) return false;
  if (rules.greyHair !== undefined && !!pl.appearance?.greyHair !== !!rules.greyHair) return false;
  if (rules.religionIn && !rules.religionIn.includes(String(pl.religion || '').toLowerCase())) return false;
  const condIds = (S.medical?.conditions || []).map((c) => c && c.id);
  if (rules.conditionIn && !rules.conditionIn.some((id) => condIds.includes(id))) return false;
  if (rules.conditionNotIn && rules.conditionNotIn.some((id) => condIds.includes(id))) return false;
  if (rules.birthMonth && pl.birthMonth !== S.month) return false;
  for (const [habit, min] of Object.entries(rules.habitMin || {})) {
    if (((S.habitUse?.[habit]?.total) || 0) < min) return false;
  }
  for (const habit of rules.habitAbsent || []) {
    if ((S.habitUse?.[habit]?.total || 0) > 0) return false;
  }
  for (const [habit, months] of Object.entries(rules.habitRecentMonths || {})) {
    const use = S.habitUse?.[habit];
    if (!use || !Number.isFinite(use.year)) return false;
    const elapsed = (S.year - use.year) * 12 + (S.month - (use.month || 1));
    if (elapsed < 0 || elapsed > months) return false;
  }
  if (rules.habitAnyRecentMonths) {
    const { habits = [], months = 6 } = rules.habitAnyRecentMonths;
    const recent = habits.some((habit) => {
      const use = S.habitUse?.[habit];
      if (!use || !Number.isFinite(use.year)) return false;
      const elapsed = (S.year - use.year) * 12 + (S.month - (use.month || 1));
      return elapsed >= 0 && elapsed <= months;
    });
    if (!recent) return false;
  }
  if (rules.minCashUsd2026 !== undefined
    && (Number(S.money?.cash) || 0) < eraUsdCost(rules.minCashUsd2026, S.country, S.year)) return false;
  if (rules.insured !== undefined
    && !!(S.insurance?.health || S.insurance?.employerHealth || S.medical?.healthInsurance) !== !!rules.insured) return false;
  if (rules.careAccess) {
    const covered = !!(S.insurance?.health || S.insurance?.employerHealth || S.medical?.healthInsurance);
    const pub = getCountry(S.country)?.healthcare?.publicCoveragePct ?? 0;
    if (!covered && pub < 0.8) return false;
  }
  if (rules.employed !== undefined && !!(S.career?.employed && S.career?.job) !== !!rules.employed) return false;
  if (rules.abroad !== undefined && (S.country !== S.homeCountry) !== !!rules.abroad) return false;
  if (rules.lostSomeone) {
    const rel = S.relations || {};
    const ids = [rel.motherId, rel.fatherId, ...(rel.siblingIds || []),
      ...(rel.friendIds || []), ...(rel.spouseIds || []), ...(rel.childIds || [])];
    if (!ids.some((id) => id && S.people?.[id] && S.people[id].alive === false)) return false;
  }
  for (const [skill, min] of Object.entries(rules.minSkill || {})) {
    if (((S.skills?.[skill]) || 0) < min) return false;
  }
  if (rules.noCheckupWithinMonths !== undefined && Number.isFinite(S.medical?.lastCheckupPeriod)) {
    if ((S.year * 12 + S.month) - S.medical.lastCheckupPeriod < rules.noCheckupWithinMonths) return false;
  }
  if (rules.monthsIn) {
    const m = ['aus', 'bra'].includes(S.country) ? ((S.month + 5) % 12) + 1 : S.month;
    if (!rules.monthsIn.includes(m)) return false;
  }
  if (rules.anyOf && !rules.anyOf.some((sub) => playerFitsEvent(S, sub))) return false;
  return true;
}

/* People for the event text, resolved from live relations exactly the way
   storyLibrary.js does it, so a missing person never crashes the text. */
/* The default friend in a card rotates through the living friends by month
   instead of always being the first one on the list, so one friend does not
   star in most of a life's cards. Deterministic for a given date, so the gate
   and the built card agree. GAME DESIGN. */
function rotatingFriend(S, byId) {
  const alive = (S.relations.friendIds || []).map(byId).filter((p) => p && p.alive);
  if (!alive.length) return null;
  return alive[((S.year || 0) * 12 + (S.month || 0)) % alive.length];
}

export function resolveEventCtx(S, event=null) {
  const byId = (id) => (id && S.people[id]) || null;
  const firstAlive = (ids) => (Array.isArray(ids) ? ids.map(byId).find((p) => p && p.alive) : null) || null;
  const kids = aliveChildren(S);
  const ctx = {
    spouse: firstAlive(S.relations.spouseIds) || firstAlive([S.relations.partnerId]),
    mom: firstAlive([S.relations.motherId]),
    dad: firstAlive([S.relations.fatherId]),
    sib: firstAlive(S.relations.siblingIds),
    friend: rotatingFriend(S, byId),
    child: kids[0] || null,
    youngChild: kids.find((p) => p.age <= 8) || null,
    teen: kids.find((p) => p.age >= 13 && p.age <= 19) || null,
    adultChild: kids.find((p) => p.age >= 20) || null,
    boss: (S.career.job && S.career.job.bossId && byId(S.career.job.bossId)?.alive ? byId(S.career.job.bossId) : null),
    inLaw: (S.relations.inLawIds || []).map(byId).find((x) => x && x.alive && x.role === 'in_law') || null,
  };
  const roleIds={spouse:[...(S.relations.spouseIds||[]),S.relations.partnerId],mom:[S.relations.motherId],dad:[S.relations.fatherId],sib:S.relations.siblingIds,friend:S.relations.friendIds,child:S.relations.childIds,youngChild:S.relations.childIds,teen:S.relations.childIds,adultChild:S.relations.childIds,boss:[S.career.job?.bossId],inLaw:S.relations.inLawIds};
  for(const [role,rules]of Object.entries(event?.gates?.people||{})){const fits=(roleIds[role]||[]).map(byId).filter(p=>personFitsEvent(S,p,rules));if(rules.byAffection)fits.sort((a,b)=>(b.rel?.affection??0)-(a.rel?.affection??0));ctx[role]=fits[0]||null;}
  const ri=event?.gates?.relativeIll;
  if(ri){const key={mother:'mom',father:'dad',spouse:'spouse',sibling:'sib',child:'child'}[ri.role];if(key)ctx[key]=illRelative(S,ri.role,{});}
  const major=event?.gates?.afterMajor;
  if(major?.castRole){const now=S.year*12+S.month;const rec=[...(S.majorEvents||[])].reverse().find(e=>asList(major.kind).includes(e.kind)&&e.personId&&(!major.role||e.facts?.role===major.role)&&now-(e.year*12+e.month)<=(major.maxMonths??999));if(rec)ctx[major.castRole]=byId(rec.personId)?.alive?byId(rec.personId):null;}
  // A continuation belongs to the people in the resolved earlier event,
  // never to whichever sibling/child happens to be first in today's list.
  const parent=event?.gates?.afterEvent;
  const participants=parent&&(S.eventOutcomes?.[parent]?.participants||S.eventPending?.[parent]?.participants);
  if(participants)for(const [role,id]of Object.entries(participants))ctx[role]=byId(id)?.alive?byId(id):null;
  return ctx;
}

/* --------------------------------------------------------------------------
   Gate evaluator — one function, every gate key the data files use.
   -------------------------------------------------------------------------- */

export function eventGatePasses(ev, S, { ignoreHistory = false } = {}) {
  if (!ev || !S) return false;
  const g = ev.gates || {};
  if(g.housingMode&&S.housing?.mode!==g.housingMode)return false;
  if(g.civilLossKind&&!(S.legal?.civilLosses||[]).some(x=>x.kind===g.civilLossKind&&x.status==='open'&&x.country===S.country))return false;

  // Explicit cast requirements apply to roots and follow-ups alike.
  const cast = resolveEventCtx(S,ev);
  if(Object.entries(g.people||{}).some(([role,rules])=>!personFitsEvent(S,cast[role],rules)))return false;
  if ((g.requiredPeople || []).some(role => !cast[role] || !cast[role].alive)) return false;
  if (g.player && !playerFitsEvent(S, g.player)) return false;
  if (g.holdsGold && !(Math.floor(S.money?.goldGrams21k || 0) >= 1)) return false;
  if (g.zakatDue) {
    if (String(S.player?.religion || '').toLowerCase() !== 'muslim') return false;
    if (S.credentials?.zakatLastYearPaid === S.year) return false;
    const q = computeZakatDueLocal(S);
    if (!q.eligible || q.due <= 0) return false;
  }
  if(g.adultChildHome){const child=cast.adultChild;const away=!!child?.leftHome;if(!child||(g.adultChildHome==='away'?!away:away))return false;}
  if (g.hasLivingParent !== undefined) {
    if (!!(cast.mom || cast.dad) !== !!g.hasLivingParent) return false;
  }
  if (g.deceasedParent) {
    const ids = g.deceasedParent === 'dad' ? [S.relations.fatherId]
      : g.deceasedParent === 'mom' ? [S.relations.motherId]
      : [S.relations.fatherId, S.relations.motherId];
    if (!ids.some(id => S.people[id]?.alive === false)) return false;
  }

  if (g.relativeIll) {
    const key = { mother: 'mom', father: 'dad', spouse: 'spouse', sibling: 'sib', child: 'child' }[g.relativeIll.role];
    const p = key ? cast[key] : null;
    if (!p || !p.alive || !p.illness || !p.illness.kind) return false;
    if (g.relativeIll.kind && p.illness.kind !== g.relativeIll.kind) return false;
    if (g.relativeIll.minMonths !== undefined && illMonths(S, p.illness) < g.relativeIll.minMonths) return false;
  }

  const age = S.player.age;
  /* No age gate written means an adult card: a child only gets cards that
     say they are for a child. */
  if (age < 18 && g.minAge === undefined) return false;
  if (g.minAge !== undefined && age < g.minAge) return false;
  if (g.maxAge !== undefined && age > g.maxAge) return false;

  if (g.minYear !== undefined && S.year < g.minYear) return false;
  if (g.maxYear !== undefined && S.year > g.maxYear) return false;

  const countries = asList(g.countries);
  if (countries && !countries.includes(S.country)) return false;
  const excludeCountries = asList(g.excludeCountries);
  if (excludeCountries && excludeCountries.includes(S.country)) return false;

  /* R1-1 GAME DESIGN (mine, 2026-11-28): a scene may gate on the month of
     year (gates.months, 1-12), so seasonal text cannot fire out of season
     (the Canada wet-boots scene used to be able to fire in July). Southern-
     hemisphere scenes set gates.monthsSouth, used instead for southern
     countries; without it, southern countries stay ungated. */
  if (g.months || g.monthsSouth) {
    const months = (['aus', 'bra'].includes(S.country) && g.monthsSouth) ? g.monthsSouth : g.months;
    if (months && !asList(months).includes(S.month)) return false;
  }

  if (g.wealth !== undefined) {
    const allowed = asList(g.wealth).map((w) => WEALTH_WORDS[w] || w);
    if (!allowed.includes(wealthBand(S).band)) return false;
  }

  const rel = asList(g.relationship);
  if (rel && !rel.includes(relationshipStatus(S))) return false;

  if (g.hasChildren !== undefined) {
    const has = aliveChildren(S).length > 0;
    if (has !== !!g.hasChildren) return false;
  }
  if (g.minChildren !== undefined && aliveChildren(S).length < g.minChildren) return false;

  if (g.hasJob !== undefined) {
    const has = !!(S.career.employed && S.career.job);
    if (has !== !!g.hasJob) return false;
  }
  /* v2.45.x — a post at the player's own family company (id 'family_company_post',
     hired through "A place at the table") is excluded from generic employer
     events: a generated manager NPC cannot fire you from your family's firm.
     The family company has its own dismissal path in familyFortune.js. */
  if (g.familyPost !== undefined) {
    const isFam = S.career.job?.id === 'family_company_post'
      || (!!S.familyFortune?.company?.name && !!S.career.job && S.career.job.employer === S.familyFortune.company.name);
    if (isFam !== !!g.familyPost) return false;
  }
  if (Array.isArray(g.jobTrackIn)) {
    const j = S.career.job;
    if (!j || !g.jobTrackIn.includes(j.track)) return false;
  }
  if(g.recentPromotionMonths!==undefined){const q=S.career.lastPromotion,j=S.career.job,elapsed=q?S.year*12+S.month-q.at:Infinity;if(!q||elapsed<0||elapsed>g.recentPromotionMonths||!j||q.employer!==j.employer||q.track!==j.track||q.level!==j.level)return false;}
  if(g.minJobPerformance!==undefined&&(!S.career.job||(S.career.job.performance||0)<g.minJobPerformance))return false;
  if (g.hasCar !== undefined) {
    const has = (S.cars || []).length > 0;
    if (has !== !!g.hasCar) return false;
  }
  /* A pet card needs the pet: "The Cat Needs the Vet" fired in a home with
     no cat. gates.hasPet is a species word ('cat', 'dog') or true for any. */
  if (g.hasPet !== undefined) {
    const pets = S.pets || [];
    const has = g.hasPet === true ? pets.length > 0
      : pets.some(pt => String(pt.species || pt.specId || '').toLowerCase().includes(String(g.hasPet).toLowerCase()));
    if (!has) return false;
  }
  /* Dorm and far-from-home cards need a student who actually left: studying
     at Alexandria University while living in Alexandria is not away. */
  if (g.universityAway !== undefined) {
    const uni = S.education?.university;
    const uniCity = uni ? universityCity(uni) : null;
    const away = !!uni && ((uni.country && uni.country !== S.homeCountry)
      || (uniCity && S.city && uniCity !== S.city));
    if (away !== !!g.universityAway) return false;
  }
  if (g.housingModes && !g.housingModes.includes(S.housing.mode)) return false;
  if (g.minRent !== undefined && !(Number(S.housing.monthlyRent) >= g.minRent)) return false;
  if (g.hasHome !== undefined) {
    const has = (S.housing.properties || []).length > 0
      || ['rent', 'owned', 'employer_provided'].includes(S.housing.mode);
    if (has !== !!g.hasHome) return false;
  }

  /* v2.11 W3 — business gates. Every one reads the business's ACTUAL
     state right now: a business with no employees cannot lose a key
     employee; a business with no premises cannot have a fire there; a
     tax inspection needs a business old enough to have filed; an
     expansion chance needs a business below its max level. "Max"
     across the player's businesses is used, so any qualifying business
     makes the event eligible — the event itself then picks that one. */
  if (g.hasBusiness !== undefined) {
    const has = businessesOf(S).length > 0;
    if (has !== !!g.hasBusiness) return false;
  }
  if (g.minEmployees !== undefined) {
    const maxStaff = Math.max(0, ...businessesOf(S).map((b) => bizStaffCount(b)));
    if (maxStaff < g.minEmployees) return false;
  }
  if (g.hasPremises !== undefined) {
    const has = businessesOf(S).some((b) => !!b.premises);
    if (has !== !!g.hasPremises) return false;
  }
  if (g.minBusinessAgeMonths !== undefined) {
    const maxAge = Math.max(0, ...businessesOf(S).map((b) => bizAgeMonths(S, b)));
    if (maxAge < g.minBusinessAgeMonths) return false;
  }
  if (g.minRepeatRate !== undefined) {
    const maxRepeat = Math.max(0, ...businessesOf(S).map((b) => Number(b.repeatRate ?? 0)));
    if (maxRepeat < g.minRepeatRate) return false;
  }
  if (g.belowMaxLevel !== undefined) {
    const anyBelow = businessesOf(S).some((b) => (Number(b.level || 1)) < (Number(b.maxLevel || 5)));
    if (anyBelow !== !!g.belowMaxLevel) return false;
  }

  if (g.education !== undefined) {
    const allowed = asList(g.education);
    if (!allowed.includes(educationStage(S))) return false;
  }

  if (g.abroad !== undefined) {
    const abroad = S.country !== S.homeCountry;
    if (abroad !== !!g.abroad) return false;
  }
  /* Weak-A chains: a permit-clock scene needs a permit that can run out.
     Citizens and permanent residents never see it. */
  if (g.residencyKindIn && !g.residencyKindIn.includes(S.legal?.residency?.kind)) return false;

  if (g.gender !== undefined) {
    const allowed = asList(g.gender);
    if (!allowed.includes(S.player.gender)) return false;
  }

  /* v389 hard-life gates (design calls, see eventsHardLife.js): the player's "Hard life events" setting,
     cash on hand measured in months of standard rent, and a lock upgrade already done. */
  if (g.hardLife && S.prefs?.hardLifeEvents === false) return false;
  if (g.cashRentMonths !== undefined && !((Number(S.money?.cash) || 0) >= g.cashRentMonths * standardRentLocal(S))) return false;
  if (g.exposure && exposureFor(S, g.exposure).score < (EXPOSURE_MIN[g.exposure] ?? 0.3)) return false;
  if (g.travelSafe && (Number(S.safety?.taxiUntil) || 0) > S.year * 12 + S.month) return false; /* taxis home: no street robbery while they last */
  if (g.locksUpgraded !== undefined && !!S.safety?.locksUpgradedAt !== !!g.locksUpgraded) return false;
  if (g.autoInsured !== undefined && !!S.insurance?.auto !== !!g.autoInsured) return false;
  if (g.affairStatus) { const sp = cast.spouse, st = sp?.relationshipProgress; if (!st || st.affair?.status !== g.affairStatus || st.stage === 'separated') return false; }
  if (g.afterMajor) {
    const now = S.year * 12 + S.month, m = g.afterMajor;
    const hit = (S.majorEvents || []).some((e) => asList(m.kind).includes(e.kind) && (!m.role || e.facts?.role === m.role) && Object.entries(m.facts || {}).every(([k, v]) => e.facts?.[k] === v) && now - (e.year * 12 + e.month) >= (m.minMonths || 0) && now - (e.year * 12 + e.month) <= (m.maxMonths ?? 999));
    if (!hit) return false;
  }
  if (g.loanOutstanding && !loanOutstanding(S, g.loanOutstanding.event, g.loanOutstanding.minMonths || 0)) return false;

  /* Chains: the parent must have fired, and the delay (in calendar
     months — see the header note) must have passed. */
  if (g.afterEvent) {
    // New events cannot grow a continuation merely from being queued.
    if(S.eventPending?.[g.afterEvent])return false;
    const outcome=S.eventOutcomes?.[g.afterEvent];
    if(g.afterChoices&&(!outcome||!g.afterChoices.includes(outcome.choiceIndex)))return false;
    const fired = outcome || (S.eventFiredTurns || {})[g.afterEvent];
    if (!fired) {
      /* No firing record: an older save may still show the parent in
         sceneCounts, which means it fired long enough ago. Otherwise
         the follow-up is not offered yet. */
      if (!((S.sceneCounts || {})[g.afterEvent] >= 1)) return false;
    } else {
      const firedYear = typeof fired === 'number' ? null : fired.year;
      const firedMonth = typeof fired === 'number' ? null : fired.month;
      let elapsedMonths;
      if (firedYear === null || firedYear === undefined) {
        /* Turn-only record (should not happen for new fires): turns are
           months while the adult clock runs monthly. */
        elapsedMonths = S.turn - fired.turn;
      } else {
        elapsedMonths = (S.year - firedYear) * 12 + (S.month - firedMonth);
      }
      if (elapsedMonths < (g.afterEventMinTurns || 0)) return false;
      /* Weak18-A: a follow-up about a dated occasion (a sibling's wedding
         day and its gift) expires instead of arriving years late. */
      if (Number.isFinite(g.afterEventMaxTurns) && elapsedMonths > g.afterEventMaxTurns) return false;
    }
  }

  /* v2.15 W5 — a resolved thread never re-queues: every member of a
     resolved chain is refused, including the root (so a finished story
     cannot start over) and the other branch of a forked chain. */
  const chainId = CHAIN_INDEX.chainOf.get(ev.id);
  if (chainId && !RECURRING_CHAINS.includes(chainId) && isChainResolved(S, chainId)) return false;

  /* v2.15 W5 — notAfterEvent: mutually exclusive branches. A follow-up
     is refused when the named event already fired (the dad-loan chain:
     the "unpaid" branch cannot fire after the "repaid" branch did). */
  if (g.notAfterEvent) {
    if ((S.eventFiredTurns || {})[g.notAfterEvent]) return false;
    if ((S.sceneCounts || {})[g.notAfterEvent] >= 1) return false;
  }

  /* v2.15 W5 — memory gates: the event is offered only when someone in
     the player's circle remembers something of the named kind. */
  if (g.memoryKind !== undefined) {
    const kinds = Array.isArray(g.memoryKind) ? g.memoryKind : [g.memoryKind];
    if (findPeopleWithMemory(S, kinds).length === 0) return false;
  }

  /* v2.15 W5 — a living friend in the player's circle. */
  if (g.hasFriend !== undefined) {
    const has = (S.relations.friendIds || []).some((id) => S.people[id] && S.people[id].alive);
    if (has !== !!g.hasFriend) return false;
  }

  if (ignoreHistory) return true;

  /* One person cannot star in card after card: the same friend or sibling
     looping through a life (Ibrahim, Habiba, Laila, Nada) reads as a fixed
     script. A cast member who was in three of the last six resolved scenes
     sits the next one out, unless this card is the recorded consequence of
     an earlier one (a chain follow-up keeps its people). */
  if (!g.afterEvent) {
    const recent = (S.eventHistory || []).slice(-6);
    if (recent.length >= 3) {
      const castIds = Object.values(cast).filter(Boolean).map(p => p.id);
      for (const id of castIds) {
        const starring = recent.filter(r => Object.values(r.participants || {}).includes(id)).length;
        if (starring >= 3) return false;
      }
    }
  }

  /* Repeatability: once-per-life events never repeat; repeatable ones
     wait out their cooldown in S.cooldowns. */
  const seen = (S.sceneCounts || {})[ev.id] || 0;
  if (!ev.repeatable && seen >= 1) return false;
  if (ev.repeatable && S.cooldowns && S.cooldowns[ev.id] && S.turn < S.cooldowns[ev.id]) return false;
  /* Weak-A repetition caps: a repeatable card fires at most
     REPEATABLE_MAX_PER_LIFE times in a life, and a category that filled
     the last resolved scenes sits out unless this card is a recorded
     consequence. See choiceDepth.js. */
  if (repetitionBlock(S, ev)) return false;

  /* Burnout spam guard (coherence cap: at most 5 burnout-titled scenes
     in a 68-year life; the random pool holds one, once per life). */
  if (BURNOUT_EVENT_IDS.includes(ev.id)) {
    let burnoutSeen = 0;
    for (const [key, count] of Object.entries(S.sceneCounts || {})) {
      if (/burnout/i.test(key)) burnoutSeen += count;
    }
    if (burnoutSeen >= MAX_BURNOUT_SCENES_PER_LIFE) return false;
  }

  return true;
}

/* --------------------------------------------------------------------------
   Collector + picker.
   -------------------------------------------------------------------------- */

export function collectRandomLifeEvents(S) {
  if (!S) return [];
  ensureExtendedState(S);
  /* v2.15 W5 — close threads whose follow-up was due but never became
     playable for 36 months, so no chain hangs open forever with no
     ending. Runs before the pool is filtered, so a thread closed here
     is already refused below. */
  try {
    closeStaleThreads(S, CHAIN_INDEX, (id) => {
      const ev = EVENT_BY_ID.get(id);
      return ev ? eventGatePasses(ev, S) : false;
    });
  } catch (_) {}
  return ALL_RANDOM_LIFE_EVENTS.filter((ev) => eventGatePasses(ev, S));
}

export function getRandomLifeEventById(id) {
  return EVENT_BY_ID.get(id) || null;
}

// An inspectable calculation, not a language-model guess from scene words.
export function eventRelevance(S,ev){
 const g=ev.gates||{},evidence=[];let score=1;
 const outcome=g.afterEvent&&S.eventOutcomes?.[g.afterEvent];
 if(outcome){score+=16;evidence.push({kind:'resolved_event',eventId:g.afterEvent,choiceIndex:outcome.choiceIndex,year:outcome.year,month:outcome.month,participants:outcome.participants});}
 if(g.afterMajor){score+=16;evidence.push({kind:'major_event',major:g.afterMajor.kind});}
 if(g.memoryKind){score+=6;evidence.push({kind:'memory',kinds:asList(g.memoryKind)});}
 const facts=['civilLossKind','adultChildHome','housingMode','deceasedParent','hasDebt','hasBusiness','hasCar','abroad','employment','education','people','recentPromotionMonths','minJobPerformance','loanOutstanding','afterMajor','autoInsured','affairStatus','player','holdsGold','zakatDue'].filter(k=>g[k]!==undefined);
 if(facts.length){score+=Math.min(6,facts.length*2);evidence.push({kind:'current_state',gates:Object.fromEntries(facts.map(k=>[k,g[k]]))});}
 const recent=(S.eventHistory||[]).slice(-6);const same=recent.filter(r=>EVENT_BY_ID.get(r.eventId)?.category===ev.category).length;
 score/=1+same*1.5;
 /* Same actor starring again and again reads as a fixed card, not a life:
    a person who was in a recent resolved scene is deprioritised unless this
    scene is the recorded consequence of that one. */
 const castIds=Object.values(resolveEventCtx(S,ev)).filter(Boolean).map(p=>p.id);
 const actorRepeat=recent.filter(r=>Object.values(r.participants||{}).some(id=>castIds.includes(id))).length;
 if(actorRepeat&&!outcome){score/=1+actorRepeat;evidence.push({kind:'actor_recent',count:actorRepeat});}
 /* A defining memory with a cast member makes this scene a reaction to
    history, so it outranks an unrelated card of the same category. */
 const remembered=Object.values(resolveEventCtx(S,ev)).filter(Boolean).some(p=>getMemories(p).some(m=>['broke_promise','kept_promise','betrayed','supported_crisis','refused_help','helped_money'].includes(m.kind)));
 if(remembered){score*=1.6;evidence.push({kind:'actor_memory'});}
 return{score,evidence};
}

/* Build one eligible event into a playable scene (the shape queueScene
   expects). Returns null if nothing is eligible or the build fails. */
export function pickRandomLifeEvent(S) {
  const eligible = collectRandomLifeEvents(S);
  if (!eligible.length) return null;
  // Rank by recorded cause before catalogue volume. Broad demographic fit
  // remains background variety, not evidence that something happened.
  const ranked=eligible.map(ev=>({ev,...eventRelevance(S,ev)}));
  const causal=ranked.filter(x=>x.evidence.some(e=>e.kind==='resolved_event'||e.kind==='major_event'));
  const pools=causal.length&&chance(S,.85)?[causal,ranked.filter(x=>!causal.includes(x))]:[ranked];
  /* A build reads live people and era prices; if one event's build
     throws, try a few others rather than losing the whole roll. */
  for (const pool of pools) {
    const remaining = [...pool];
    for (let attempt = 0; attempt < 5 && remaining.length; attempt++) {
      const total=remaining.reduce((n,x)=>n+x.score,0);let draw=rand(S)*total;
      let candidate=remaining[remaining.length-1];for(const item of remaining){draw-=item.score;if(draw<0){candidate=item;break;}}
      const ev=candidate.ev;remaining.splice(remaining.indexOf(candidate),1);
      let scene = null;
      const buildRngState = S.rngState;
      try {
        scene = ev.build(S, resolveEventCtx(S,ev));
      } catch (_) {
        scene = null;
      }
      if (!scene || !scene.title || !Array.isArray(scene.choices) || !scene.choices.length) continue;
      if (sceneContradictions(S, scene, ev).length) continue;
      /* Weak2-B text cap: a card opening with the same words as a
         recent resolved scene reads as the same card again, whatever
         its event id. Recorded consequences are exempt. */
      if (textOpeningBlock(S, ev, scene)) continue;
      return prepareRandomLifeScene(S, ev, scene, resolveEventCtx(S,ev), buildRngState);
    }
  }
  return null;
}

/* Call after queueScene accepts a scene this engine picked: records the
   firing (so chains can follow it) and starts a repeatable event's
   cooldown. Turns are months on the adult clock and years in childhood,
   so cooldownYears converts by pacing. */
export function noteRandomLifeEventFired(S, scene) {
  if (!S || !scene || !scene.eventId) return;
  ensureExtendedState(S);
  S.eventPending??={};S.eventPending[scene.eventId]={participants:{...scene.eventParticipantIds},at:S.year*12+S.month};
  S.eventFiredTurns[scene.eventId] = { turn: S.turn, year: S.year, month: S.month };
  const ev = EVENT_BY_ID.get(scene.eventId);
  if (ev && ev.repeatable) {
    const years = Number(ev.cooldownYears) || 3;
    const turnsPerYear = S.pacing === 'monthly' ? 12 : 1;
    S.cooldowns[scene.eventId] = S.turn + years * turnsPerYear;
  }
  /* v2.15 W5 — a firing can strand an older thread (its follow-up's
     gates may now never pass), so sweep for threads that have faded. */
  try {
    closeStaleThreads(S, CHAIN_INDEX, (id) => {
      const e2 = EVENT_BY_ID.get(id);
      return e2 ? eventGatePasses(e2, S) : false;
    });
  } catch (_) {}
}

// Queued scenes can outlive their cast while the world keeps ticking.
export function isRandomLifeSceneCurrent(scene, S) {
  const event = scene?.eventId ? EVENT_BY_ID.get(scene.eventId) : null;
  if (!event) return true;
  const current = resolveEventCtx(S,event);
  if (Object.entries(scene.eventParticipantIds || {}).some(([role, id]) =>
    !S.people[id]?.alive || current[role]?.id !== id)) return false;
  /* A parent named only inside the text (not a required cast member) who has died since the scene was built would still be spoken of as alive. */
  if (Object.values(scene.eventMentionedIds || {}).some(id => !S.people[id]?.alive)) return false;
  if (sceneContradictions(S, scene, event).length) return false;
  return eventGatePasses(event, S, { ignoreHistory: true });
}


/* Built-text contradiction check. Gates declare intent; the built words are
   what the player reads, so a card whose words name a spouse/child/parent/
   boss/friend/car/landlord the life does not have is refused at pick and at
   restore, whatever its gates forgot to say. Generic minor actors (a van
   driver, a teacher) are fine; possessive role words are not. */
export function sceneContradictions(S, scene, ev = null) {
  if (!S || !scene) return ['no scene'];
  const labels = (scene.choices || []).map(c => typeof c.label === 'function' ? '' : c.label || '');
  const said = [scene.title || '', scene.text || '', ...labels].join(' ');
  const out = [];
  if (/\bundefined\b|\bNaN\b|\[object Object\]|\ba named\b/i.test(said)) out.push('placeholder text');
  const alive = id => !!(id && S.people?.[id]?.alive);
  const hasSpouse = (S.relations?.spouseIds || []).some(alive);
  const hasPartner = hasSpouse || alive(S.relations?.partnerId);
  const engaged = !!(S.marriage?.engagement && alive(S.marriage.engagement.partnerId));
  const hasChild = (S.relations?.childIds || []).some(alive);
  const hasFriend = (S.relations?.friendIds || []).some(alive);
  const hasSibling = (S.relations?.siblingIds || []).some(alive);
  if (/\byour (wife|husband|spouse)\b/i.test(said) && !hasSpouse) out.push('spouse named, not married');
  if (/\byour (partner|girlfriend|boyfriend)\b/i.test(said) && !hasPartner) out.push('partner named, none in state');
  if (/\byour (fiancée|fiancé|fiancee|fiance)\b/i.test(said) && !engaged && !hasSpouse) out.push('fiance named, not engaged');
  if (/\byour (son|daughter|child|children|kids|baby|toddler|teenager)\b/i.test(said) && !hasChild) out.push('child named, none in state');
  /* A grief scene is about the dead parent; that reference is the point. */
  const grief = ev?.gates?.deceasedParent || (ev?.gates?.afterMajor?.kind === 'death' ? { mother: 'mom', father: 'dad' }[ev.gates.afterMajor.role] : null);
  if (/\byour (mother|mom|mum)\b/i.test(said) && !alive(S.relations?.motherId) && grief !== 'mom' && grief !== 'either') out.push('mother named, not alive');
  if (/\byour (father|dad)\b/i.test(said) && !alive(S.relations?.fatherId) && grief !== 'dad' && grief !== 'either') out.push('father named, not alive');
  const bothParents = alive(S.relations?.motherId) && alive(S.relations?.fatherId);
  if (!bothParents && !grief && /\byour parents\b[^.]{0,40}\b(say|says|said|decide|decided|cover|covers|pay|pays|give|gives|ask|asks|want|wants|live|lives|hold|holds|save|savings|home|house|flat|anniversary|sell|sold|cover)\b/i.test(said)) out.push('parents named as living, a parent is dead');
  if (!bothParents && !grief && /\b(live|living|stay|staying) with your parents\b|\bat your parents['’] (home|house|flat)\b|\byour parents['’] (savings|home|house|flat|money)\b/i.test(said)) out.push('parents home/savings named, a parent is dead');
  if (/\byour (brother|sister|sibling)\b/i.test(said) && !hasSibling) out.push('sibling named, none in state');
  if (/\byour friend\b/i.test(said) && !hasFriend) out.push('friend named, none in state');
  if (/\byour boss\b/i.test(said) && !(S.career?.employed && S.career?.job)) out.push('boss named, no job');
  if (/\byour car\b/i.test(said) && !(S.cars || []).length) out.push('car named, none owned');
  /* "The cat" with no cat in the household is the same placeholder as
     "your car" with no car, whatever the gates forgot to declare. */
  if (/\bthe cat\b/i.test(said) && !(S.pets || []).some(pt => /cat/i.test(String(pt.species || pt.specId || '')))) out.push('cat named, none owned');
  if (/\bthe dog\b/i.test(said) && !(S.pets || []).some(pt => /dog/i.test(String(pt.species || pt.specId || '')))) out.push('dog named, none owned');
  /* A doorstep visit by someone recorded in another city did not happen
     at this door. */
  if (/at your door|on your doorstep|turns up at your/i.test(said)) {
    const ctx = resolveEventCtx(S, ev);
    const visitor = [ctx.friend, ctx.sib, ctx.mom, ctx.dad].find(p => p && p.firstName && said.includes(p.firstName));
    if (visitor && visitor.city && S.city && visitor.city !== S.city) out.push('doorstep visitor lives in another city');
  }
  if (/\byour landlord\b/i.test(said) && S.housing?.mode !== 'rent') out.push('landlord named, not renting');
  /* Extended kin have no circle record unless one was created (the shop
     uncle, role 'uncle'); a cousin/aunt/grandparent/in-law in the words
     with no such person in state is a placeholder actor. */
  const hasKinRole = (role) => Object.values(S.people || {}).some((x) => x && x.alive && x.role === role);
  if (/\b(your|a|their) cousins?\b|\bthe cousins\b/i.test(said) && !hasKinRole('cousin')) out.push('cousin named, none in state');
  if (/\bTeta\b/.test(said) && !hasKinRole('grandmother') && !hasKinRole('grandparent')) out.push('Teta named, no grandmother in state');
  if (/\buncle [A-Z][\p{L}]+/u.test(said) && !hasKinRole('uncle')) out.push('named uncle, none in state');
  if (/\baunt [A-Z][\p{L}]+/u.test(said) && !hasKinRole('aunt')) out.push('named aunt, none in state');
  if (/\byour uncle\b/i.test(said) && !hasKinRole('uncle')) out.push('uncle named, none in state');
  /* "their grandmother" with a living parent is that parent, named in the
     scene; "your grandmother/aunt" needs her own record. */
  if (/\byour (aunt|grandmother|grandfather|grandma|grandpa)\b/i.test(said) && !hasKinRole('aunt') && !hasKinRole('grandmother') && !hasKinRole('grandfather')) out.push('extended kin named, none in state');
  if (/\btheir (grandmother|grandfather|grandma|grandpa)\b/i.test(said) && !alive(S.relations?.motherId) && !alive(S.relations?.fatherId) && !hasKinRole('grandmother') && !hasKinRole('grandfather')) out.push('grandparent named, no parent in state');
  if (/\byour (mother-in-law|father-in-law|in-laws)\b/i.test(said) && !((S.relations?.spouseIds || []).some((id) => S.people?.[id]?.alive) && (S.relations?.inLawIds || []).some((id) => S.people?.[id]?.alive && S.people[id].role === 'in_law'))) out.push('in-law named, not married');
  if (/(clear bill of health|everything looks fine|all clear)/i.test(said) && (S.medical?.conditions || []).length) out.push('clear bill named, condition on record');
  if (/\byour glasses\b|need glasses|worn glasses/i.test(said) && S.medical?.eyesight?.laserYear && S.medical.eyesight.needsGlasses === false && (S.player?.age ?? 0) < 50) out.push('glasses named, laser on record');
  if (/\byour hearing aid\b/i.test(said) && !(S.medical?.conditions || []).some((c) => c && c.id === 'hearing_loss')) out.push('hearing aid named, none on record');
  if (/\bfirst grey hair\b/i.test(said) && S.player?.appearance?.greyHair) out.push('first grey hair named, grey already on record');
  if (/\byour (job|employer|workplace|office|manager)\b/i.test(said) && !(S.career?.employed && S.career?.job) && !S.career?.business) out.push('job named, not employed');
  /* Weak18-D: distant job news does not land on a retired life. A
     headhunter, recruiter or interview card for a pensioner with no
     job is a card about somebody else's decade. */
  if ((S.career?.retired || (S.player?.age ?? 0) >= 70) && !(S.career?.employed && S.career?.job)
      && /\b(headhunter|recruiter|job offer|job interview|new job|job leads?)\b/i.test(said)) out.push('job news named, retired life');
  return out;
}

/* Every cast member actually named in the built words is a participant, not
   only the roles the data remembered to declare. Participants are pinned
   for follow-ups, invalidate the queued card if they die, and remember the
   choice (below). */
function namedParticipants(S, ev, scene, ctx) {
  const said = [scene.title || '', scene.text || '', ...(scene.choices || []).map(c => typeof c.label === 'function' ? '' : c.label || '')].join(' ');
  const out = {};
  for (const role of ev.gates?.requiredPeople || []) if (ctx[role]?.id) out[role] = ctx[role].id;
  for (const [role, p] of Object.entries(ctx)) {
    if (!p?.id || !p.firstName || out[role]) continue;
    const esc = p.firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^\\p{L}])${esc}([^\\p{L}]|$)`, 'u').test(said)) out[role] = p.id;
  }
  return out;
}

function prepareRandomLifeScene(S, ev, scene, ctx, buildRngState, savedResolutionKey=null) {
      scene.key = ev.id;
      scene.baseId = ev.id;
      scene.people = scenePeopleLabels(scene, ctx, S);
      scene.eventId = ev.id;
      scene.eventBuildRngState = buildRngState;
      scene.eventRelevance=eventRelevance(S,ev);
      scene.eventParticipantIds = namedParticipants(S, ev, scene, ctx);
      /* Weak2-B: the opening signature of the scene as authored,
         before any appended line, recorded on resolution so the
         picker can hold a card that opens the same way again. */
      scene.textSig = sceneTextSignature(scene);
      /* Weak-A NPC memory callback: a named person carrying a defining,
         favour or betrayal memory says so in the scene text, once, in
         their own recorded words — unless the scene already quotes it
         or it was callbacked in the last few resolved scenes. */
      {
        const named = Object.values(scene.eventParticipantIds).map(id => S.people?.[id]).filter(Boolean);
        const cb = memoryCallbackFor(S, ev, scene, named);
        if (cb) {
          const before = sceneContradictions(S, scene, ev).length;
          const withCallback = { ...scene, text: `${scene.text} ${cb.line}` };
          /* A quoted memory must never make the scene contradict the
             life (a role named in the summary who has since died). */
          if (sceneContradictions(S, withCallback, ev).length <= before) {
            scene.text = withCallback.text; scene.memoryCallbackId = cb.memoryId;
          }
        }
      }
      /* Weak2-B NPC voice: when no memory callback was appended and
         the named person is the one speaking in a decision scene,
         they add one line in the voice their traits and the state
         of the relationship give them. At most one appended line
         per scene, and the caps in choiceDepth.js keep the voice
         from becoming the repeated template. */
      if (!scene.memoryCallbackId) {
        const cast = Object.entries(scene.eventParticipantIds)
          .map(([role, id]) => ({ role, person: S.people?.[id] })).filter(x => x.person);
        const voice = npcVoiceForScene(S, ev, scene, cast);
        if (voice) {
          const before = sceneContradictions(S, scene, ev).length;
          const withVoice = { ...scene, text: `${scene.text} ${voice.line}` };
          if (sceneContradictions(S, withVoice, ev).length <= before) {
            scene.text = withVoice.text;
            scene.voiceKey = voice.voiceKey;
            scene.voicePersonId = voice.personId;
          }
        }
      }
      /* Weak3-A contextual frame: when neither a memory callback nor
         a voice line was appended, one opening or closing line read
         from recorded state (abroad, era, season, age, money against
         the rent, a named person's stance) may frame the scene.
         At most one appended line per scene still holds, and the
         caps in choiceDepth.js keep the frame from becoming the
         template. Recorded consequences are never framed. */
      if (!scene.memoryCallbackId && !scene.voiceKey) {
        const cast = Object.entries(scene.eventParticipantIds)
          .map(([role, id]) => ({ role, person: S.people?.[id] })).filter(x => x.person);
        const frame = contextualFrameForScene(S, ev, scene, cast);
        if (frame) {
          const before = sceneContradictions(S, scene, ev).length;
          const framedText = frame.position === 'opening'
            ? `${frame.line} ${scene.text}` : `${scene.text} ${frame.line}`;
          const withFrame = { ...scene, text: framedText };
          if (sceneContradictions(S, withFrame, ev).length <= before) {
            scene.text = framedText;
            scene.frameKey = frame.frameKey;
          }
        }
      }
      {
        const said = [scene.title, scene.text, ...(scene.choices || []).map(c => c.label)].join(' ');
        const req = ev.gates?.requiredPeople || [];
        const m = {};
        if (!req.includes('mom') && ctx.mom?.id && /\b(your (mother|mom|mum)|Mum|Mom)\b/.test(said)) m.mom = ctx.mom.id;
        if (!req.includes('dad') && ctx.dad?.id && /\b(your (father|dad)|Dad)\b/.test(said)) m.dad = ctx.dad.id;
        if (Object.keys(m).length) scene.eventMentionedIds = m;
      }
      /* v2.15 W5 — thread bookkeeping on the scene. A terminal event
         (one with no follow-up of its own) closes its chain the moment
         the player picks a choice: the choice label is the ending, in
         plain words. The chain's person is the first circle person in
         the scene context, so the resolution record names who it was
         about. */
      const evChainId = CHAIN_INDEX.chainOf.get(ev.id);
      if (evChainId) {
        scene.chainId = evChainId;
        const chainPerson = Object.values(scene.eventParticipantIds).map(id=>S.people?.[id]).find(Boolean)||null;
        scene.chainPersonId = chainPerson ? chainPerson.id : null;
        const isTerminal = !(CHAIN_INDEX.children.get(ev.id) || []).length;
        if (isTerminal) {
          scene.choices = scene.choices.map((ch) => {
            const origEffect = ch.effect;
            return {
              ...ch,
              effect: (st) => {
                if (typeof origEffect === 'function') origEffect(st);
                const lbl = typeof ch.label === 'function' ? ch.label(st) : ch.label;
                resolveThread(st, evChainId, {
                  how: 'choice',
                  outcome: `You chose: ${lbl}.`,
                  lastEventId: ev.id,
                  personId: scene.chainPersonId,
                });
              },
            };
          });
        }
      }
      const resolutionKey=savedResolutionKey||`${ev.id}:${S.year}:${S.month}:${S.turn}:${buildRngState}`;
      scene.eventResolutionKey=resolutionKey;
      scene.choices=scene.choices.map((choice,choiceIndex)=>{
        const effect=choice.effect;
        return {...choice,effect:st=>{
          if(st.eventOutcomes?.[ev.id]?.resolutionKey===resolutionKey)return;
          const available=choice.available;
          if(typeof available==='function'&&!available(st))return;
          const before=Number(st.money?.cash)||0;
          const journalBefore=st.journal?.[0]?.id;
          const participants=Object.values(scene.eventParticipantIds||{}).map(id=>st.people?.[id]).filter(p=>p?.alive);
          const memBefore=new Map(participants.map(p=>[p.id,getMemories(p).length]));
          const result=typeof effect==='function'?effect(st):undefined;
          if(result?.ok===false)return result;
          const label=typeof choice.label==='function'?choice.label(st):choice.label;
          const cashDelta=(Number(st.money?.cash)||0)-before;
          /* The actor remembers what you did, even when the card's own effect
             only moved a number. Help and refusal are recorded as memories
             later scenes and dialogue read; every participant's mind keeps
             the decision. No extra affection is added here: the card's own
             effect already priced the relationship. */
          const refused=/\b(decline|refuse|turn (it|them|him|her) down|say no|cannot spare|can'?t (spare|help|afford)|not now|walk away|ignore|do nothing|let it go)\b/i.test(label||'');
          for(const p of participants){
            try{rememberChoice(st,p,ev.category||'life',label);}catch(_){}
            if(getMemories(p).length===memBefore.get(p.id)){
              if(cashDelta<0&&['family','friends','marriage','children','relationship'].includes(ev.category))
                recordMemory(st,p,'helped_money','You helped them when money was tight.',{});
              else if(refused)
                recordMemory(st,p,'refused_help','You refused when they asked for help.',{});
            }
          }
          /* A choice with no journal line has no visible consequence. Name
             the actor and the act; the cash figure is in the ledger.
             Weak2-B: the fallback rotates through four shapes instead
             of stamping one sentence on every such decision. */
          let journalShape=null;
          if(st.journal?.[0]?.id===journalBefore&&!st.__quietChoice){
            const who=participants[0]?.firstName;
            const fb=fallbackJournalLine(st,scene,label,who);
            journalShape=fb.shape;
            recordJournal(st,fb.line,ev.category==='money'?'money':'life');
          }
          const record={eventId:ev.id,category:ev.category||scene.category||null,memoryCallbackId:scene.memoryCallbackId||null,textSig:scene.textSig||null,voiceKey:scene.voiceKey||null,voicePersonId:scene.voicePersonId||null,frameKey:scene.frameKey||null,journalShape,resolutionKey,year:st.year,month:st.month,turn:st.turn,choiceIndex,choiceLabel:label,participants:{...scene.eventParticipantIds},cashDelta:(Number(st.money?.cash)||0)-before};
          st.eventOutcomes??={};st.eventOutcomes[ev.id]=record;
          st.eventHistory??=[];st.eventHistory.push(record);if(st.eventHistory.length>240)st.eventHistory.splice(0,st.eventHistory.length-240);
          if(st.eventPending)delete st.eventPending[ev.id];
          return result;
        }};
      });
      /* queueScene defaults to 2 per life. Weak-A: a repeatable event
         may return after its cooldown but at most
         REPEATABLE_MAX_PER_LIFE times in one life (its own declared
         maxPerLife wins); once-per-life events need 1. */
      scene.maxPerLife = ev.repeatable ? (Number.isFinite(ev.maxPerLife) ? ev.maxPerLife : REPEATABLE_MAX_PER_LIFE) : 1;
      return scene;
}

// JSON saves cannot store effect functions. Restore from trusted game code,
// never evaluate text from a save, and do not consume a fresh random draw.
export function restoreRandomLifeScene(S, saved) {
  const ev = saved?.eventId ? EVENT_BY_ID.get(saved.eventId) : null;
  if (!ev || !isRandomLifeSceneCurrent(saved, S)) return null;
  const rngNow = S.rngState;
  try {
    if (saved.eventBuildRngState !== undefined) S.rngState = saved.eventBuildRngState;
    const ctx = resolveEventCtx(S,ev);
    const scene = ev.build(S, ctx);
    if (!scene?.choices?.length || sceneContradictions(S, scene, ev).length) return null;
    const restored = prepareRandomLifeScene(S, ev, scene, ctx, saved.eventBuildRngState,saved.eventResolutionKey);
    for (const key of ['urgent', 'createdTurn', 'createdYear', 'eventParticipantIds']) {
      if (saved[key] !== undefined) restored[key] = saved[key];
    }
    return restored;
  } catch (_) { return null; }
  finally { S.rngState = rngNow; }
}


/* Who is who. Names in event text are real people from the character's
   circle; this lists each one that the scene names with their relationship
   so the player never has to guess. Built from the resolved cast only. */
const CAST_LABEL = {
  mom: () => 'your mother', dad: () => 'your father',
  sib: (p) => (p.gender === 'f' ? 'your sister' : p.gender === 'm' ? 'your brother' : 'your sibling'),
  spouse: (p, S) => {
    if ((S?.relations?.spouseIds || []).includes(p.id)) return p.gender === 'f' ? 'your wife' : 'your husband';
    if (S?.marriage?.engagement?.partnerId === p.id) return p.gender === 'f' ? 'your fiancée' : 'your fiancé';
    if (p.metChannel === 'family_intro' && !prospectiveMatchConverted(S, p)) return 'your prospective match';
    return p.gender === 'f' ? 'your girlfriend' : p.gender === 'm' ? 'your boyfriend' : 'your partner';
  },
  child: (p) => (p.gender === 'f' ? 'your daughter' : p.gender === 'm' ? 'your son' : 'your child'),
  youngChild: (p) => (p.gender === 'f' ? 'your daughter' : 'your son'),
  teen: (p) => (p.gender === 'f' ? 'your daughter' : 'your son'),
  adultChild: (p) => (p.gender === 'f' ? 'your daughter' : 'your son'),
  friend: () => 'your friend', boss: () => 'your boss', inLaw: (p, S) => { const label = inLawLabelFor(S, p); return /-in-law$/i.test(label) ? `your ${label.toLowerCase()}` : label; },
};
export function scenePeopleLabels(scene, ctx, S = null) {
  const text = `${scene?.title || ''} ${scene?.text || ''}`;
  const out = [], seen = new Set();
  for (const [role, label] of Object.entries(CAST_LABEL)) {
    const p = ctx?.[role];
    if (!p || !p.firstName || seen.has(p.id)) continue;
    const esc = p.firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(^|[^\\p{L}])${esc}([^\\p{L}]|$)`, 'u').test(text)) continue;
    seen.add(p.id);
    out.push({ name: p.firstName, label: label(p, S) });
  }
  return out;
}
