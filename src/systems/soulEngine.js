/* "a" or "an" before a job title: "an accountant", "a nurse". */
export function withArticle(word){const w=String(word||'');return(/^(?:[aeio]|u(?![sn]i))/i.test(w)?'an ':'a ')+w;}
import { MODELLED_MARK } from '../data/provenance.js';
import{isFortuneParent,askFortuneParent,foldParentAssets,askParentsHousehold,askPreview,successionPreview,syncParentHoldings,freezeSuccession,payFrozenSuccession,buildFortuneHomeScene}from'./familyFortune.js';
import{givePersonalMoney}from'./personalReceivables.js';
import{planNpcCompanies,transferProbateCompanies}from './companyEstate.js';
import{personMind,canContactPerson}from './personMind.js';
/* ============================================================================
   World Life 2.0 — Causal Soul, Memory, Promise & Domino Reaction Engine
   Every NPC is a persistent human with personality sliders, career/wealth,
   shared memories, tracked promises, life autonomy, and trait-driven reactions.
   ========================================================================== */

import { rand, randInt, pick, chance, clamp, hashSeed } from '../core/rng.js';
import { estateSettlement, estateValue, heirsOf, estateTaxLocal } from './estateShares.js';
import { createPerson, nextId, recordJournal, recordJournalCapped, walletMove, moneyEvent, queueScene, computeNetWorthLocal, newCoupleRecord, getCoupleForSpouse, closeCouple, closePartnerOnDeath, MONTH_NAMES } from '../core/schema.js';
import { childActionGate, inLawLabelFor } from '../core/stateTruth.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney, cashHoldWords, COUNTRY_IDS } from '../data/countries.js';
import { getMarriageProfile, VISA_FREE_EDGES, TOURIST_VISA_COVERS, GULF_SPONSOR_ARCHETYPES } from '../data/visasAndMarriage.js';
import { SHOP_MEGA_CATALOG, shopAvailableIn } from '../data/megaCarsAndShop.js';
import { indexNpcIncome } from './npcIncomeIndex.js';
import { eraSalary, eraLocalCost, eraUsdCost, convertCurrency, goldPricePerGram, computeMonthlyNetPay, egyptHouseholdFor, vacationEntitlementDays } from '../data/economy.js';
/* v2.15 W3 — social energy + friendship decay (src/systems/socialEnergy.js).
   This file charges the energy and stamps the contact; the budget and the
   drift rules live there, so the number on the button and the number
   charged are never two different numbers. */
import { energyCostFor, checkSocialEnergy, spendSocialEnergy, noteSocialContact, tickFriendshipDrift, driftGapMonths, quietSpan, markReconnected } from './socialEnergy.js';
import { tickHouseholdInitiative } from './householdInitiative.js';
/* v2.15 W5 — memories are capped at 5 per person (oldest small memory
   forgotten, defining memories never dropped); see npcMemory.js. */
import { pruneMemories } from './npcMemory.js';
import { npcReactionLine, npcMoneyAskMakesSense } from './npcReaction.js';
import { tickNpcHealthLife } from './npcHealthLife.js';
import { settleShopUncleEstate } from './familyLoans.js';
import { settleFamilyMoneyOnDeath } from './familyMoney.js'; /* Weak30-A */
import { ensureDevelopment, inheritNewborn, schoolStandingBand, tickChildDevelopmentYear, supportGainScale, grandchildAccessGate } from './childDevelopment.js';

export function getAllKnownLivingPeople(S) {
  return Object.values(S.people).filter(p => p && p.alive && p.id !== 'player');
}

const PAST_TENSE_VERBS = new Set(['told','said','gave','went','kept','took','made','paid','sent','wrote','left','met','brought','spoke','held','drove','ran','taught','thought','fought','built','bought','caught','chose','came','did','drew','ate','fell','felt','found','got','had','heard','hid','hit','knew','led','lent','lost','meant','put','read','rode','rose','saw','sold','sat','slept','spent','stood','swore','threw','understood','wore','won','stayed','moved','reached','promised','called','visited','helped']);

export function rememberDeed(S, person, kind, summary, impact = {}) {
  if (!person || !person.rel || person.alive === false) return; /* the dead form no new memories and their regard does not move */
  /* A generic 'event' memory used to store the button label as the memory ("Tell Aya and replace them"). Say what it is: a decision the player made. */
  if (kind === 'event' && typeof summary === 'string' && summary && !/[.!?]$/.test(summary) && !/^You /.test(summary)) {
    /* A deed already written in the past tense ("Promised to stay in touch")
       takes "You"; only a bare verb phrase ("Tell Aya and replace them")
       needs the decision wrapper. The old wrapper produced "You decided to
       promised to stay in touch". */
    const bare = summary.replace(/^(?:to )/, '');
    const first = ((bare.match(/^[A-Za-z']+/) || [''])[0]).toLowerCase();
    const past = /ed$/.test(first) || PAST_TENSE_VERBS.has(first);
    const low = /^[A-Z][a-z]/.test(bare) ? bare[0].toLowerCase() + bare.slice(1) : bare;
    summary = past ? `You ${low}.` : `You decided to ${low}.`;
  }
  /* The same deed written twice in one month is one memory, not two
     identical lines crowding the five a person keeps. The caller's
     effect on regard still applies below. */
  /* Weak21-E old-save shape: a relationship record with no memories
     list (or a string where the list belongs) crashed the first deed
     remembered for that person — a club enrolment for a child whose
     record predates memories. The list starts empty instead. */
  if (!Array.isArray(person.rel.memories)) person.rel.memories = [];
  const duplicate = person.rel.memories.some(m => m && m.kind === kind && m.summary === summary && m.year === S.year && m.month === S.month);
  if (!duplicate) person.rel.memories.unshift({
    id: nextId(S, 'mem'),
    year: S.year,
    month: S.month,
    turn: S.turn,
    kind, // helped_money | refused_help | visited | broke_promise | kept_promise | gift | neglected | supported_crisis | insulted | proud_moment
    summary,
    weight: impact.weight || 1,
    ...((kind === 'helped_money' || kind === 'refused_help') && Number(impact.amountLocal) > 0
      ? { amountLocal: Math.round(Number(impact.amountLocal)) } : {})
  });
  /* v2.15 W5 — a person keeps at most 5 memories; the oldest small
     one is forgotten, a defining one never is (pruneMemories). */
  if (!duplicate) pruneMemories(person);

  if (impact.affection) person.rel.affection = clamp(person.rel.affection + impact.affection);
  if (impact.respect) person.rel.respect = clamp(person.rel.respect + impact.respect);
  if (impact.trust) person.rel.trust = clamp(person.rel.trust + impact.trust);
  if (impact.resentment != null) person.rel.resentment = clamp(person.rel.resentment + impact.resentment);
}

export function createPromise(S, person, kind, description, amountLocal = 0, monthsDue = 12) {
  if (!person || !person.rel || person.alive === false) return null;
  const dueYear = S.year + Math.max(1, Math.round(monthsDue / 12));
  const dueMonth = S.month;
  const p = {
    id: nextId(S, 'prom'),
    kind, // money_help | visit_home | buy_home | career_step
    description,
    amountLocal: Math.round(amountLocal),
    currencyCountry: S.country,
    createdYear: S.year,
    dueYear,
    dueMonth,
    status: 'open' // open | kept | broken
  };
  person.rel.promises.push(p);
  rememberDeed(S, person, 'made_promise', `You promised: "${description}" (by ${dueYear}).`, { trust: 4, affection: 3 });
  return p;
}

export function fulfillPromise(S, person, promiseId) {
  if (!person) return { ok: false, reason: 'Person not found.' };
  if (person.alive === false) return { ok: false, reason: `${person.firstName} has died; a promise to them cannot be paid into a dead record.` };
  const pr = person.rel.promises.find(x => x.id === promiseId && x.status === 'open');
  if (!pr) return { ok: false, reason: 'No open promise found.' };

  if (pr.amountLocal > 0) {
    const costNow = Math.round(convertCurrency(pr.amountLocal, pr.currencyCountry || S.country, S.country, S.year));
    if (S.money.cash < costNow) {
      return { ok: false, reason: `Need ${formatMoney(costNow, S.country)} in cash to fulfill this promise.` };
    }
    walletMove(S, -costNow, `Kept promise to ${person.firstName}: ${pr.description}`, 'family');
    person.career.savingsLocal += Math.round(convertCurrency(costNow, S.country, person.residenceCountry, S.year));
  }

  pr.status = 'kept';
  rememberDeed(S, person, 'kept_promise', `You kept your word: ${pr.description}.`, {
    trust: 22,
    respect: 16,
    affection: 14,
    resentment: -25,
    weight: 3
  });
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 5);
  recordJournal(S, `You honoured your promise to ${person.fullName} (${pr.description}). Their trust in you deepened visibly.`, 'relationship');
  return { ok: true };
}

/* Emit a structured world fact so NPCs react causally instead of randomly */
export function emitFact(S, type, payload = {}) {
  if (!S) return;
  const fact = {
    id: nextId(S, 'fact'),
    turn: S.turn,
    year: S.year,
    month: S.month,
    type,
    ...payload
  };
  S.facts.unshift(fact);
  if (S.facts.length > 60) S.facts.length = 60;
  evaluateImmediateFactRipples(S, fact);
}

function evaluateImmediateFactRipples(S, fact) {
  const father = S.relations.fatherId ? S.people[S.relations.fatherId] : null;
  const mother = S.relations.motherId ? S.people[S.relations.motherId] : null;

  if (fact.type === 'GRADUATED_UNI') {
    for (const p of [father, mother]) {
      if (p && p.alive) {
        rememberDeed(S, p, 'proud_moment', `Watched you graduate in ${fact.majorLabel}.`, {
          affection: 8,
          respect: p.traits.pride > 60 ? 16 : 10,
          resentment: -6
        });
      }
    }
  }

  if (fact.type === 'LUXURY_PURCHASE' && (S.player?.age ?? 0) >= 18) {
    /* Check if anyone holds an open unpaid money promise from you! */
    for (const p of getAllKnownLivingPeople(S)) {
      const openMoneyProm = p.rel.promises.find(pr => pr.status === 'open' && pr.amountLocal > 0);
      if (openMoneyProm) {
        rememberDeed(
          S,
          p,
          'broke_promise',
          `Saw you buy ${fact.itemName} while still owing your promise (${openMoneyProm.description}).`,
          { trust: -20, respect: -14, resentment: 28, affection: -10, weight: 3 }
        );
        queueScene(S,buildPromiseConfrontationScene(S,{personId:p.id,promiseId:openMoneyProm.id,itemName:fact.itemName,year:S.year}));
        break;
      }
    }
  }

  if (fact.type === 'MIGRATED') {
    const destName = countryInSentence(fact.to);
    if (mother && mother.alive && mother.residenceCountry !== fact.to) {
      rememberDeed(S, mother, 'moved_away', `You moved abroad to ${destName}.`, { affection: 4, respect: 8 });
    }
    if (father && father.alive && father.residenceCountry !== fact.to) {
      rememberDeed(S, father, 'moved_away', `You relocated to ${destName}.`, { respect: 10 });
    }
  }
}

/* Organic Social Casting — ensures school, uni, work, and cities feel populated by real people! */
export function ensureSocialCast(S) {
  const age = S.player.age;

  /* Age 7: Primary school classmates (fixes D8/H5: 0 friends bug!) */
  if (age === 7 && S.relations.friendIds.length === 0) {
    const used = Object.values(S.people).map(p => p.firstName);
    const bestie = createPerson(S, {
      gender: S.player.gender,
      age: 7,
      role: 'friend',
      relationLabel: 'Childhood Friend',
      nationality: S.country,
      residenceCountry: S.country,
      city: S.city,
      excludeNames: used,
      traits: { warmth: randInt(S, 65, 92), reliability: randInt(S, 60, 88) },
      affection: 72,
      trust: 70,
      respect: 62
    });
    S.people[bestie.id] = bestie;
    S.relations.friendIds.push(bestie.id);
    used.push(bestie.firstName);

    const rival = createPerson(S, {
      gender: S.player.gender,
      age: 7,
      role: 'classmate',
      relationLabel: 'School Classmate',
      nationality: S.country,
      residenceCountry: S.country,
      city: S.city,
      excludeNames: used,
      traits: { ambition: randInt(S, 72, 95), pride: randInt(S, 65, 90) },
      affection: 48,
      trust: 50,
      respect: 58
    });
    S.people[rival.id] = rival;
    S.relations.friendIds.push(rival.id);

    recordJournal(
      S,
      `At ${S.education.schoolName || 'primary school'}, you hit it off with ${bestie.fullName} and ended up sharing a desk row with competitive classmate ${rival.fullName}.`,
      'relationship'
    );
  }

  /* Age 15: High school friend */
  if (age === 15 && S.relations.friendIds.length < 3) {
    const used = Object.values(S.people).map(p => p.firstName);
    const hsFriend = createPerson(S, {
      gender: chance(S, 0.75) ? S.player.gender : (S.player.gender === 'm' ? 'f' : 'm'),
      age: 15,
      role: 'friend',
      relationLabel: 'High-School Friend',
      nationality: S.country,
      residenceCountry: S.country,
      city: S.city,
      excludeNames: used,
      affection: 64,
      trust: 62,
      respect: 60
    });
    S.people[hsFriend.id] = hsFriend;
    S.relations.friendIds.push(hsFriend.id);
    recordJournal(S, `Secondary school got serious; ${hsFriend.fullName} became part of your regular study circle.`, 'relationship');
  }
}

export function spawnUniversityPeer(S, uniName, majorLabel) {
  const used = Object.values(S.people).map(p => p.firstName);
  const peer = createPerson(S, {
    gender: chance(S, 0.55) ? S.player.gender : (S.player.gender === 'm' ? 'f' : 'm'),
    age: S.player.age,
    role: 'friend',
    relationLabel: 'University Peer',
    nationality: S.country,
    residenceCountry: S.country,
    city: S.city,
    excludeNames: used,
    degree: S.education.university?.majorId || null,
    universityName: uniName,
    affection: 62,
    trust: 60,
    respect: 65
  });
  S.people[peer.id] = peer;
  S.relations.friendIds.push(peer.id);
  recordJournal(S, `During orientation at ${uniName} (${majorLabel}), you connected with fellow student ${peer.fullName}.`, 'relationship');
  return peer;
}

/* v223 - A LABEL THAT NAMES AN EMPLOYER MUST NOT CLAIM HE STILL WORKS THERE. These labels are written once, when the person
   is created ("Colleague at X", "Senior colleague at X", "Manager at X"), and they are the relationship's record: the employer
   and the role stay in it, so whatever the relationship drives in the engine reads exactly what it read before. Only the
   display text is derived, from whether he holds that job now, so an old save and a new one come out the same way and a person
   met after he leaves never reads as a current colleague. */
export function relationLabelText(S, person) {
  let raw = String((person && person.relationLabel) || '').trim();
  /* Weak18-E: a second divorce prefixed a label that already carried
     it, so the record read "Ex-Ex-Brother-in-law". One ex is the fact. */
  raw = raw.replace(/^(?:Ex-)+/i, 'Ex-');
  if(/^Ex-Friend's (Husband|Wife)$/.test(raw)) raw='Acquaintance'; else if(/^Friend's (Husband|Wife)$/.test(raw)) raw='Friend of the family';
  /* Husband/wife is a marriage fact, not a dating label: a partner whose
     record is not married (to the player, or to anyone on their own
     record) reads as Partner however an old save labelled them. */
  if (/^(Your )?(Husband|Wife|Partner)( \(partner\))?$/i.test(raw) || ((person?.role === 'spouse' || person?.role === 'partner') && /wife|husband/i.test(raw))) {
    raw = /wife/i.test(raw) ? 'Wife' : /husband/i.test(raw) ? 'Husband' : 'Partner';
    const marriedToPlayer = (S?.relations?.spouseIds || []).includes(person?.id)
      || (S?.marriage?.couples || []).some(c => c?.stage === 'married' && (c.partners || []).includes(person?.id) && (c.partners || []).includes('player'));
    const marriedOnRecord = person?.maritalStatus === 'married'
      && ((person?.spouseIds || []).length > 0 || !!person?.spouseId)
      && person?.partnerRecord?.stage !== 'introduced' && person?.partnerRecord?.stage !== 'engaged';
    const engaged = person?.maritalStatus === 'engaged'
      || person?.partnerRecord?.stage === 'engaged'
      || S?.marriage?.engagement?.partnerId === person?.id
      || (S?.marriage?.couples || []).some(c => c?.stage === 'engaged' && (c.partners || []).includes(person?.id));
    if (!marriedToPlayer && !marriedOnRecord) raw = 'Partner'; /* engaged, never husband/wife before the wedding */
  }
  /* "Mohamed's Father" is a possessive, not a title: lower-case the kin
     word, and once that person is the player's in-law say so plainly.
     Never "your mohamed's Father". */
  /* Only the player's own parents read Father/Mother. Another person's
     mother on the record (Hana) must not take the place of the player's
     mother (Fatima) on a card. */
  if (/^(Father|Mother)$/.test(raw)) {
    const ownId = raw === 'Father' ? S?.relations?.fatherId : S?.relations?.motherId;
    if (ownId && person?.id !== ownId) raw = 'Family';
  }
  if (person?.role === 'ex_spouse' || (person?.maritalStatus === 'divorced' && /^(Wife|Husband|Spouse)$/.test(raw))) raw = 'Former spouse';
  else if (person?.role === 'ex_partner') raw = 'Former partner';
  const poss = /^(.+)'s (Father|Mother|father|mother)$/.exec(raw);
  const storedInLaw = /^(Father|Mother)-in-law$/i.exec(raw);
  if (poss || storedInLaw) {
    /* Weak18-E: only a spouse makes a father-in-law. A dating partner's
       father is still "Nada's father" — her name capital, the kin word
       lower case, never "nada's Father" and not yet an in-law. A stored
       "Father-in-law" from before the wedding demotes the same way,
       through the partner whose wali he is. */
    const kin = (poss ? poss[2] : storedInLaw[1]).toLowerCase();
    const name = poss ? poss[1].charAt(0).toUpperCase() + poss[1].slice(1) : null;
    const childOf = ids => (ids || []).filter(Boolean).map(id => S?.people?.[id])
      .find(x => x && (x.waliId === person?.id || (name && x.firstName === name)));
    const spouseKin = childOf(S?.relations?.spouseIds);
    const partnerKin = childOf([S?.relations?.partnerId]);
    raw = spouseKin ? `${kin.charAt(0).toUpperCase() + kin.slice(1)}-in-law`
      : partnerKin ? `${partnerKin.firstName}'s ${kin}`
      : name ? `${name}'s ${kin}` : raw;
  }
  const m = /^(Senior colleague|Colleague|Manager)\s+at\s+(.+)$/i.exec(raw);
  if (!m) return raw;
  const employer = m[2].trim();
  const job = S && S.career && S.career.employed !== false ? (S.career.job || null) : null;
  if (job && String(job.employer || '').trim().toLowerCase() === employer.toLowerCase()) return raw;
  const kind = m[1].toLowerCase();
  const former = kind === 'senior colleague' ? 'Former senior colleague' : kind === 'manager' ? 'Former manager' : 'Former colleague';
  return `${former}, ${employer}`;
}

/* A manager's age is the manager's own, not the player's age plus six
   forever: played lives had the same boss giving the annual review for
   47 years, aged 84+, because every boss spawned older than the player
   and nobody succeeded a retired one. Managers spawn 35-56, so a
   late-career player's manager is usually younger, as in real work. */
export function spawnManager(S, employerName, track, monthlyGross) {
  const used = Object.values(S.people).map(p => p.firstName);
  const boss = createPerson(S, {
    age: randInt(S, 35, 56),
    role: 'boss',
    relationLabel: `Manager at ${employerName}`,
    nationality: (S.country === 'sau' || S.country === 'uae') && chance(S, 0.55) ? S.country : S.country,
    residenceCountry: S.country,
    city: S.city,
    excludeNames: used,
    jobTitle: 'Department Manager',
    employer: employerName,
    track,
    monthlyIncomeNative: Math.round(monthlyGross * 1.85),
    savingsLocal: Math.round(monthlyGross * 18),
    affection: 52,
    respect: 58,
    trust: 56
  });
  S.people[boss.id] = boss;
  S.relations.bossId = boss.id;
  return boss;
}

export function spawnWorkplaceCast(S, employerName, track, monthlyGross) {
  const used = Object.values(S.people).map(p => p.firstName);
  /* Same employer, same manager: re-hiring, a sponsor transfer or a
     promotion inside one firm must not rename the boss. A living manager
     already recorded at this employer is kept. */
  const existingBoss = [S.career?.job?.bossId, S.relations?.bossId].filter(Boolean)
    .map(id => S.people?.[id])
    .find(b => b && b.alive && b.role === 'boss' && b.career?.employer === employerName && b.career?.title !== 'Retired' && !b.career?.retiredYear);
  const boss = existingBoss || spawnManager(S, employerName, track, monthlyGross);
  if (existingBoss) S.relations.bossId = existingBoss.id;
  used.push(boss.firstName);

  const colleague = createPerson(S, {
    age: Math.min(58, Math.max(21, S.player.age + randInt(S, -8, 5))), /* a colleague is working age, not the player's age at 75 */
    role: 'colleague',
    relationLabel: `Colleague at ${employerName}`,
    nationality: S.country,
    residenceCountry: S.country,
    city: S.city,
    excludeNames: used,
    jobTitle: S.career.job?.title || 'Specialist',
    employer: employerName,
    track,
    monthlyIncomeNative: Math.round(monthlyGross * rand(S) * 0.3 + monthlyGross * 0.85),
    savingsLocal: Math.round(monthlyGross * 5),
    affection: 56,
    respect: 56,
    trust: 55
  });
  S.people[colleague.id] = colleague;
  if (!S.relations.colleagueIds.includes(colleague.id)) {
    S.relations.colleagueIds.unshift(colleague.id);
    if (S.relations.colleagueIds.length > 4) S.relations.colleagueIds.length = 4;
  }
  return { boss, colleague };
}

/* ============================================================================
   v2.10 — NPC Autonomy: NPCs live their own lives (marry, have children,
   move, divorce, leave home, change jobs). Every change is visible: a
   journal line at minimum, a scene for the close ones. All gated by the
   NPC's own traits / age / country / era (the v2.5 "appropriate" rule).
   NPC marriages live on the person objects themselves (spouseIds,
   maritalStatus, spouseBond) — NEVER on the player-centric couple
   records or S.relations.spouseIds, which belong to the player's own
   marriage. Mortality is NOT touched here (v2.9 probe: median 77).
   ========================================================================== */

/* v2.10 — NPC autonomy has its OWN seeded RNG stream (S.npcRng, derived
   from the life seed exactly like the mortality stream), so a new system
   never shifts the game's main stream: every seeded roll downstream
   (including the coherence suite's PLAB board) lands exactly where it
   did before this round. All npc* helpers below draw from it, never
   from rand()/chance()/pick(). */
function npcRand(S) {
  if (!S) throw new Error('npcRand() called without a game state.');
  if (typeof S.npcRng !== 'number') {
    S.npcRng = hashSeed(String(S.seed ?? 'world-life-2') + ':npc-autonomy');
  }
  let t = (S.npcRng = (S.npcRng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function npcChance(S, p) { return npcRand(S) < p; }
function npcRandInt(S, min, max) {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(npcRand(S) * (hi - lo + 1));
}
function npcPick(S, list) {
  if (!Array.isArray(list) || !list.length) return null;
  return list[Math.floor(npcRand(S) * list.length)];
}
/* Create a person using ONLY the NPC stream: createPerson draws names,
   traits, vitals and appearance from the state it is handed, and takes
   its ids from S.seq — so hand it a stand-in carrying the NPC stream
   and write back the advanced stream and id counter. The main stream
   never moves, and ids stay unique. */
function npcCreatePerson(S, opts = {}) {
  const standIn = { ...S, rngState: (typeof S.npcRng === 'number' ? S.npcRng : hashSeed(String(S.seed ?? 'world-life-2') + ':npc-autonomy')) };
  const person = createPerson(standIn, opts);
  S.npcRng = standIn.rngState;
  S.seq = standIn.seq;
  S.personSeq = standIn.personSeq; /* weak33b personSeq: the stand-in allocated the person id, so its person counter writes back too - without this every stand-in person reissues the same p_ id and overwrites the last one in S.people */
  return person;
}

const NPC_AUTONOMY_ROLES = new Set(['sibling', 'child', 'friend', 'classmate', 'colleague', 'nephew', 'niece', 'grandchild', 'great_grandchild', 'great_nephew', 'great_niece', 'in-law', 'ex_partner']);
const NPC_CAREER_CHANGE_TITLES = ['Teacher', 'Accountant', 'Shop Manager', 'Driver', 'Nurse', 'Sales Representative', 'Project Manager', 'Engineer', 'Operations Coordinator', 'Analyst'];

/* Plain words for who this person is to the player. */
export function npcKinWord(person) {
  if (person.role === 'sibling') return person.gender === 'f' ? 'sister' : 'brother';
  if (person.role === 'child') return person.gender === 'f' ? 'daughter' : 'son';
  if (person.role === 'father') return 'father';
  if (person.role === 'mother') return 'mother';
  if (person.role === 'nephew') return 'nephew';
  if (person.role === 'niece') return 'niece';
  if (person.role === 'grandchild') return person.gender === 'f' ? 'granddaughter' : 'grandson';
  if (person.role === 'great_grandchild') return person.gender === 'f' ? 'great-granddaughter' : 'great-grandson';
  if (person.role === 'nephew') return 'nephew';
  if (person.role === 'niece') return 'niece';
  if (person.role === 'great_nephew') return 'great-nephew';
  if (person.role === 'great_niece') return 'great-niece';
  const lab = String(person.relationLabel || 'friend');
  const poss = lab.match(/^\S+'s (.+)$/);
  if (poss) return `friend's ${poss[1].toLowerCase()}`; /* "Sofia's son" read as "Your sofia's son": say whose kin without lowercasing a name */
  const at = lab.match(/^(.+?) (at|in) (.+)$/); /* "Colleague at Richter Trading", "Expat contact in Amsterdam": lower the role, keep the name as written */
  return at ? `${at[1].toLowerCase()} ${at[2]} ${at[3]}` : lab.toLowerCase();
}

/* Make sure the NPC-side marriage fields exist and agree with each other.
   A spouse who died is dropped silently — the death already has its own
   journal line — and the survivor becomes widowed, free to remarry. */
function npcEnsureMarital(S, person) {
  if (!Array.isArray(person.spouseIds)) person.spouseIds = person.spouseId ? [person.spouseId] : [];
  if (person.spouseId && !person.spouseIds.includes(person.spouseId)) person.spouseIds.unshift(person.spouseId);
  const before = person.spouseIds.length;
  person.spouseIds = person.spouseIds.filter(id => S.people[id] && S.people[id].alive);
  if (person.spouseIds.length < before && person.maritalStatus === 'married' && person.spouseIds.length === 0) {
    person.maritalStatus = 'widowed';
  }
  person.spouseId = person.spouseIds[0] || null;
  /* A pre-marriage partner who dies ends that record too: the child is not
     left "partnered" to someone no longer living, and no later scene can
     marry or give a grandchild to a dead partner. */
  const rec = person.partnerRecord;
  if (rec && NPC_PARTNER_ACTIVE_STAGES.has(rec.stage)) {
    const partner = S.people[rec.partnerId];
    if (!partner || !partner.alive) {
      const endedStage = rec.stage === 'married' ? 'widowed' : 'ended';
      pushNpcPartnerHistory(S, person, rec, 'death');
      setNpcPartnerStage(S, person, partner || { id: rec.partnerId }, endedStage);
      if (!person.spouseIds.length) person.maritalStatus = endedStage === 'widowed' ? 'widowed' : 'single';
      if (endedStage === 'ended' && partner) removeNpcInLaw(S, partner);
    }
  }
  if (person.maritalStatus == null) {
    const active = npcPartnerRecordOf(S, person);
    person.maritalStatus = person.spouseIds.length ? 'married'
      : active ? (active.stage === 'engaged' ? 'engaged' : 'partnered') : 'single';
  }
  if (person.spouseIds.length && person.spouseBond == null) person.spouseBond = npcRandInt(S, 58, 85);
  if (!person.spouseIds.length) person.spouseBond = null;
  if (person.leftHome == null) person.leftHome = !['sibling', 'child', 'nephew', 'niece', 'grandchild'].includes(person.role);
}

function npcSpouseOf(S, person) {
  if (!person || !Array.isArray(person.spouseIds) || !person.spouseIds.length) return null;
  const s = S.people[person.spouseIds[0]];
  return s && s.alive ? s : null;
}

/* One partner record, read from either side. Before this, an adult child
   could "introduce a partner" and celebrate a wedding in the journal while
   no partner person existed and the child stayed unmarried, so the
   grandchild gate had nothing real to read. The record now lives on both
   people (partnerRecord.partnerId pointing at each other, one stage), the
   partner is a real person in S.people and in relations.inLawIds so the
   People tab shows them, and marriage is a stage change on that same
   record — never a second, unrelated spouse invented later. */
const NPC_PARTNER_ACTIVE_STAGES = new Set(['introduced', 'engaged', 'married']);

export function npcPartnerRecordOf(S, person) {
  if (!S || !person) return null;
  const rec = person.partnerRecord;
  if (rec && NPC_PARTNER_ACTIVE_STAGES.has(rec.stage)) {
    const partner = S.people[rec.partnerId];
    if (partner && partner.alive) return { partner, stage: rec.stage, record: rec };
  }
  for (const other of Object.values(S.people)) {
    const otherRec = other && other.partnerRecord;
    if (other && other.alive && other.id !== person.id && otherRec
      && otherRec.partnerId === person.id && NPC_PARTNER_ACTIVE_STAGES.has(otherRec.stage)) {
      return { partner: other, stage: otherRec.stage, record: otherRec };
    }
  }
  const spouse = npcSpouseOf(S, person);
  if (spouse) return { partner: spouse, stage: 'married', record: spouse.partnerRecord || null };
  return null;
}

function setNpcPartnerStage(S, person, partner, stage, { reason = null } = {}) {
  const stamp = { stage, stageSinceYear: S.year, stageSinceMonth: S.month };
  if (stage === 'engaged') stamp.engagedYear = S.year;
  if (stage === 'married') stamp.marriedYear = S.year;
  if (stage === 'ended' || stage === 'divorced' || stage === 'widowed') {
    stamp.endedYear = S.year;
    stamp.endedMonth = S.month;
    if (reason) stamp.endedReason = reason;
  }
  for (const [self, other] of [[person, partner], [partner, person]]) {
    if (!self || !S.people[self.id]) continue;
    /* A record about a different person is history, not this couple's
       dates: a new partner never inherits the ex's introduced/engaged/
       ended years. The ended couple lives on in partnerHistory. */
    const prev = self.partnerRecord && self.partnerRecord.partnerId === other.id
      ? self.partnerRecord : {};
    self.partnerRecord = {
      ...prev,
      partnerId: other.id,
      /* An autonomy marriage was not introduced on the wedding day; only
         an actual introduction stamps that date. */
      introducedYear: prev.introducedYear ?? (stage === 'introduced' ? S.year : undefined),
      introducedMonth: prev.introducedMonth ?? (stage === 'introduced' ? S.month : undefined),
      ...stamp
    };
    if (stage === 'introduced') self.maritalStatus = 'partnered';
    else if (stage === 'engaged') self.maritalStatus = 'engaged';
    else if (stage === 'married') self.maritalStatus = 'married';
    else if (!(self.spouseIds || []).length) {
      self.maritalStatus = stage === 'ended' ? 'single' : stage;
    }
  }
}

/* Memory of an ended couple, kept on the person after partnerRecord moves
   on to someone new. One entry per ended partner; the ex stays a person
   in S.people, this is the link that says who they were. */
function pushNpcPartnerHistory(S, person, rec, reason) {
  if (!person || !rec || !rec.partnerId) return;
  if (!Array.isArray(person.partnerHistory)) person.partnerHistory = [];
  /* An already-ended record with no ended year is an old save: the year
     is unknown, not this year. */
  const endedYear = rec.endedYear
    ?? (['ended', 'divorced', 'widowed'].includes(rec.stage) ? null : S.year);
  if (person.partnerHistory.some(h => h.partnerId === rec.partnerId && h.endedYear === endedYear)) return;
  person.partnerHistory.push({
    partnerId: rec.partnerId,
    stageReached: rec.stage,
    introducedYear: rec.introducedYear ?? null,
    engagedYear: rec.engagedYear ?? null,
    marriedYear: rec.marriedYear ?? null,
    endedYear,
    endedMonth: rec.endedMonth ?? S.month,
    reason
  });
}

function removeNpcInLaw(S, partner) {
  if (!partner || !Array.isArray(S.relations.inLawIds)) return;
  S.relations.inLawIds = S.relations.inLawIds.filter(id => id !== partner.id);
}

function addNpcInLaw(S, partner) {
  if (!partner || partner.role !== 'in-law') return;
  if (!Array.isArray(S.relations.inLawIds)) S.relations.inLawIds = [];
  if (!S.relations.inLawIds.includes(partner.id)) S.relations.inLawIds.push(partner.id);
}

/* The introduced partner: a real person from the child's own town, with a
   job and their own surname, linked both ways at stage 'introduced'.
   Idempotent — rebuilding or restoring the introduction scene returns the
   same partner instead of inventing a second one. A child already married
   on record (flag or spouse) gets no new partner invented. */
export function introduceNpcPartner(S, person) {
  if (!S || !person || !person.alive) return null;
  const existing = npcPartnerRecordOf(S, person);
  if (existing) return existing.partner;
  if (person.maritalStatus === 'married') return null;
  /* An ended record about to be overwritten goes into history first, so
     the ex is remembered even on a save from before partnerHistory. */
  const prevRec = person.partnerRecord;
  if (prevRec && ['ended', 'divorced', 'widowed'].includes(prevRec.stage)) {
    pushNpcPartnerHistory(S, person, prevRec, prevRec.endedReason || prevRec.stage);
  }
  const partnerGender = person.gender === 'f' ? 'm' : 'f';
  const partnerCountry = person.residenceCountry || S.country;
  const partner = npcCreatePerson(S, {
    gender: partnerGender,
    age: clamp(person.age + npcRandInt(S, -5, 5), 20, 60),
    role: 'in-law',
    relationLabel: `${person.firstName}'s partner`,
    nationality: partnerCountry,
    residenceCountry: partnerCountry,
    city: person.city || getCountry(partnerCountry).cities[0],
    religion: person.religion,
    traits: { warmth: npcRandInt(S, 45, 90), traditionalism: npcRandInt(S, 30, 90) }
  });
  npcGiveJob(S, partner);
  partner.spouseIds = [];
  partner.spouseId = null;
  partner.leftHome = true;
  S.people[partner.id] = partner;
  setNpcPartnerStage(S, person, partner, 'introduced');
  const bond = npcRandInt(S, 62, 90);
  person.partnerRecord.bond = bond;
  partner.partnerRecord.bond = bond;
  addNpcInLaw(S, partner);
  return partner;
}

/* Why a pre-marriage couple is under strain, read only from the record:
   distance between their homes, money cover, how far apart their
   expectations sit, reliability/warmth, and years stuck at one stage.
   The strongest strain is the reason the journal may name; with none,
   the journal names no cause rather than inventing one. */
function npcPartnerStrain(S, person, partner, info) {
  const parts = [];
  const homeA = person.residenceCountry || S.country;
  const homeB = partner.residenceCountry || S.country;
  if (homeA !== homeB) parts.push(['distance', 3]);
  else if (person.city && partner.city && person.city !== partner.city) parts.push(['distance', 2]);
  const cover = (p) => {
    const income = Number(p.career?.monthlyIncomeNative) || 0;
    return income > 0 ? (Number(p.career?.savingsLocal) || 0) / income : 0;
  };
  const minCover = Math.min(cover(person), cover(partner));
  if (minCover < 1) parts.push(['money', 2]);
  else if (minCover < 3) parts.push(['money', 1]);
  const tradGap = Math.abs((person.traits.traditionalism ?? 50) - (partner.traits.traditionalism ?? 50));
  if (tradGap >= 35) parts.push(['expectations', 2]);
  else if (tradGap >= 25) parts.push(['expectations', 1]);
  let traitStrain = 0;
  if ((person.traits.reliability ?? 50) < 40 || (partner.traits.reliability ?? 50) < 40) traitStrain += 2;
  if ((person.traits.warmth ?? 50) < 40 || (partner.traits.warmth ?? 50) < 40) traitStrain += 1;
  if (traitStrain) parts.push(['traits', traitStrain]);
  const sinceYear = info.record?.stageSinceYear ?? info.record?.introducedYear ?? S.year;
  const yearsAtStage = S.year - sinceYear;
  if (yearsAtStage >= 3) parts.push(['time', info.stage === 'introduced' ? 2 : 1]);
  else if (yearsAtStage >= 2 && info.stage === 'introduced') parts.push(['time', 1]);
  const score = parts.reduce((n, [, v]) => n + v, 0);
  const strongest = parts.sort((a, b) => b[1] - a[1])[0];
  return { score, reason: strongest && strongest[1] >= 2 ? strongest[0] : 'drift' };
}

const NPC_BREAKUP_REASON_LINES = {
  distance: 'Living in different places wore it down.',
  money: 'Money strain wore it down.',
  expectations: 'They wanted different things from the future.',
  traits: 'They kept letting each other down.',
  time: 'After years without a wedding date, it ended.',
  drift: ''
};

/* A breakup before marriage ends the record cleanly on both sides: stage
   'ended' with the year and reason, both single again, no spouse link
   ever created, the ex out of the in-law list and labelled as an ex, and
   the couple kept in partnerHistory plus a memory on each person. A
   married couple does not end here — that is divorce. Returns null when
   there is no introduced/engaged record to end. */
export function breakupNpcPartner(S, person, reason = 'drift') {
  if (!S || !person || !person.alive) return null;
  const info = npcPartnerRecordOf(S, person);
  if (!info || info.stage === 'married') return null;
  const partner = info.partner;
  const stageReached = info.stage;
  const why = NPC_BREAKUP_REASON_LINES[reason] != null ? reason : 'drift';
  pushNpcPartnerHistory(S, person, info.record, why);
  pushNpcPartnerHistory(S, partner, partner.partnerRecord, why);
  /* An ex is never a spouse: no spouse link between them survives. */
  person.spouseIds = (person.spouseIds || []).filter(id => id !== partner.id);
  partner.spouseIds = (partner.spouseIds || []).filter(id => id !== person.id);
  person.spouseId = person.spouseIds[0] || null;
  partner.spouseId = partner.spouseIds[0] || null;
  setNpcPartnerStage(S, person, partner, 'ended', { reason: why });
  if (!person.spouseIds.length) person.maritalStatus = 'single';
  if (!partner.spouseIds.length) partner.maritalStatus = 'single';
  if (partner.role === 'in-law') {
    partner.relationLabel = stageReached === 'engaged'
      ? `${person.firstName}'s ex-${partner.gender === 'f' ? 'fiancée' : 'fiancé'}`
      : `${person.firstName}'s ex-partner`;
  }
  removeNpcInLaw(S, partner);
  rememberDeed(S, person, 'breakup', `Their relationship with ${partner.firstName} ended.`, { affection: -3 });
  rememberDeed(S, partner, 'breakup', `Their relationship with ${person.firstName} ended.`, { affection: -3 });
  const kin = npcKinWord(person);
  const reasonLine = NPC_BREAKUP_REASON_LINES[why];
  const splitLine = stageReached === 'engaged'
    ? `Your ${kin} ${person.firstName} and ${partner.fullName} called off their engagement.`
    : `Your ${kin} ${person.firstName} and ${partner.fullName} split up.`;
  recordJournal(S, reasonLine ? `${splitLine} ${reasonLine}` : splitLine, 'relationship');
  if (person.role === 'child' || person.role === 'sibling') {
    S.player.vitals.happiness = clamp(S.player.vitals.happiness - 3);
    queueScene(S, buildNpcFamilyTransitionScene(S, {
      kind: 'breakup', personId: person.id, spouseId: partner.id, year: S.year,
      details: reasonLine
    }));
  }
  return { partner, stageReached, reason: why };
}

export function firstGrandchildOf(S, child) {
  if (!S || !child) return null;
  return Object.values(S.people)
    .filter(p => p && p.alive && p.role === 'grandchild'
      && Array.isArray(p.parentIds) && p.parentIds.includes(child.id))
    .sort((a, b) => a.age - b.age)[0] || null;
}

/* The grandchild is a person too, not only a journal line. Only a child
   with a real partnered/married record (a living partner on the record, a
   living spouse, or the married flag an older save carries) can have one
   recorded here, and an existing grandchild is returned, never doubled. */
export function recordFirstGrandchild(S, child) {
  if (!S || !child || !child.alive) return null;
  const existing = firstGrandchildOf(S, child);
  if (existing) return existing;
  const info = npcPartnerRecordOf(S, child);
  if (!info && child.maritalStatus !== 'married') return null;
  const partner = info ? info.partner : null;
  const mother = child.gender === 'f' ? child : (partner && partner.gender === 'f' ? partner : child);
  const gender = npcRand(S) < 0.5 ? 'm' : 'f';
  const babyOpts = {
    gender,
    age: 0,
    role: 'grandchild',
    relationLabel: gender === 'f' ? 'Granddaughter' : 'Grandson',
    nationality: mother.nationality || mother.citizenships?.[0] || S.country, /* names follow the parents' culture, not the hospital's country */
    residenceCountry: mother.residenceCountry || S.country,
    city: mother.city || child.city || S.city,
    familyName: mother.familyName
  };
  let baby = npcCreatePerson(S, babyOpts);
  for (let tries = 0; tries < 6 && baby.firstName === mother.firstName; tries++) baby = npcCreatePerson(S, babyOpts);
  baby.parentIds = [child.id, partner ? partner.id : null].filter(Boolean);
  baby.leftHome = false;
  S.people[baby.id] = baby;
  mother.lastNpcBirthYear = S.year;
  return baby;
}

function npcChildrenOf(S, person) {
  return Object.values(S.people).filter(p => p && p.alive && Array.isArray(p.parentIds) && p.parentIds.includes(person.id));
}

/* A real adult job (same entry-pay rule as the existing age-22 first job),
   so a new spouse or a rehired NPC arrives with income and savings, not
   empty-handed. */
function npcGiveJob(S, person) {
  const pCountry = getCountry(person.residenceCountry || S.country);
  const entryPay = eraSalary(pCountry.annualSalaryTiers2026.entry / 12, person.residenceCountry, S.year);
  const mult = 0.75 + (person.traits.ambition / 140);
  person.career.title = person.vitals.smarts >= 78 ? 'Analyst' : 'Operations Coordinator';
  person.career.monthlyIncomeNative = Math.round(entryPay * mult); person.career.incomeIndexYear = S.year;
  person.career.savingsLocal = Math.max(Number(person.career.savingsLocal) || 0, Math.round(person.career.monthlyIncomeNative * 2));
}

function npcSpouseLabelFor(S, person, spouseGender) {
  if (person.role === 'sibling') return spouseGender === 'f' ? 'Sister-in-law' : 'Brother-in-law';
  if (person.role === 'child') return spouseGender === 'f' ? 'Daughter-in-law' : 'Son-in-law';
  if (person.role === 'nephew' || person.role === 'niece' || person.role === 'grandchild') return 'In-law';
  return 'Friend of the family';
}

function npcWeddingGiftCost(S) {
  const cObj = getCountry(S.country);
  return Math.max(1, Math.round(eraLocalCost(cObj.monthlyBasket2026.rentStandard * 0.25, S.country, S.year)));
}

/* Marriage updates the same partner record the introduction created:
   spouse links both ways, maritalStatus and marriageYear on both people,
   the in-law label, and the wedding journal/scene naming both. Used for a
   partner met through the autonomy roll and for an introduced partner
   whose relationship progressed — one writer, so the two paths cannot
   drift into different shapes. */
function marryNpcPartner(S, person, partner, { polygamy = false, place = null, movedAbroadTo = null } = {}) {
  const firstWifeId = (person.spouseIds || [])[0] || null;
  if (!Array.isArray(person.spouseIds)) person.spouseIds = [];
  if (!person.spouseIds.includes(partner.id)) person.spouseIds.push(partner.id);
  if (!person.spouseId) person.spouseId = partner.id;
  if (!Array.isArray(partner.spouseIds)) partner.spouseIds = [];
  if (!partner.spouseIds.includes(person.id)) partner.spouseIds.push(person.id);
  if (!partner.spouseId) partner.spouseId = person.id;
  const bond = person.partnerRecord?.bond ?? partner.partnerRecord?.bond ?? npcRandInt(S, 68, 92);
  person.spouseBond = person.spouseBond ?? bond;
  partner.spouseBond = polygamy ? npcRandInt(S, 68, 92) : person.spouseBond;
  person.marriageYear = S.year;
  partner.marriageYear = S.year;
  partner.leftHome = true;
  person.leftHome = true;
  if (partner.role === 'in-law') partner.relationLabel = npcSpouseLabelFor(S, person, partner.gender);
  const priorRecord = polygamy ? person.partnerRecord : null;
  setNpcPartnerStage(S, person, partner, 'married');
  /* A second wife does not erase the first marriage from the husband's
     record; his partnerRecord stays with the first wife, hers points at
     him, and spouseIds carries both. */
  if (priorRecord && priorRecord.partnerId !== partner.id) person.partnerRecord = priorRecord;
  addNpcInLaw(S, partner);
  const kin = npcKinWord(person);
  const weddingPlace = place || `${partner.city}, ${getCountry(partner.residenceCountry || S.country).name}`;
  recordJournal(
    S,
    polygamy
      ? `Your ${kin} ${person.firstName} took a second wife, ${partner.fullName}, in ${weddingPlace}.`
      : `Your ${kin} ${person.firstName} married ${partner.fullName} in ${weddingPlace}.${movedAbroadTo ? ` ${person.firstName} is moving to ${countryNameInSentence(movedAbroadTo)} to build their life together.` : ''}`,
    'relationship'
  );
  queueScene(S, buildNpcWeddingScene(S, { personId: person.id, partnerId: partner.id, place: weddingPlace, giftCost: npcWeddingGiftCost(S), country: S.country, year: S.year, month: S.month, kin, polygamy })); /* Weak18-D: the wedding month rides the invite so the queue can age the card */
  if (polygamy && firstWifeId && firstWifeId !== partner.id) {
    const firstWife = S.people[firstWifeId];
    if (firstWife && firstWife.alive) {
      if (firstWife.spouseBond != null) firstWife.spouseBond = clamp(firstWife.spouseBond - 35);
      rememberDeed(S, firstWife, 'polygamy', `Her husband ${person.firstName} took a second wife.`, { affection: -20, trust: -15, resentment: 30 });
      recordJournal(S, `${firstWife.firstName} learned that ${person.firstName} had taken a second wife. The house went quiet for weeks, and she has not forgiven it.`, 'relationship');
    }
  }
  return partner;
}

function npcMarry(S, person, polygamy = false) {
  const partnerGender = person.gender === 'f' ? 'm' : 'f';
  const partnerAge = clamp(person.age + npcRandInt(S, -5, 5), 20, 60);
  // Most partners come from the NPC's own town; a few come from abroad,
  // and then the NPC moves to join them (see below).
  let partnerCountry = person.residenceCountry || S.country;
  if (!polygamy && npcChance(S, 0.18)) {
    const abroad = COUNTRY_IDS.filter(id => id !== partnerCountry && !(id === 'uae' && S.year < 1971));
    partnerCountry = npcPick(S, abroad) || partnerCountry;
  }
  const pCountry = getCountry(partnerCountry);
  const partner = npcCreatePerson(S, {
    gender: partnerGender,
    age: partnerAge,
    role: 'in-law',
    relationLabel: npcSpouseLabelFor(S, person, partnerGender),
    nationality: partnerCountry,
    residenceCountry: partnerCountry,
    city: npcPick(S, pCountry.cities) || pCountry.cities[0],
    religion: person.religion,
    /* The partner is a different family: their own surname from their own country's pool (played defect: a sister married "Ramy Farouk", her own family name). */
    traits: { warmth: npcRandInt(S, 45, 90), traditionalism: npcRandInt(S, 30, 90) }
  });
  npcGiveJob(S, partner);
  S.people[partner.id] = partner;
  const movedAbroad = partnerCountry !== (person.residenceCountry || S.country);
  if (movedAbroad) {
    npcRelocateMoney(S, person, person.residenceCountry || S.country, partnerCountry);
    person.residenceCountry = partnerCountry;
    person.city = partner.city;
  }
  marryNpcPartner(S, person, partner, {
    polygamy,
    place: `${partner.city}, ${pCountry.name}`,
    movedAbroadTo: movedAbroad ? pCountry.name : null
  });
}

/* An introduced relationship moves on its own record, one stage a year at
   most: introduced -> engaged -> married, each step journalled with both
   names. Driven from the family side only (the partner is the in-law), so
   a couple never progresses twice in one yearly pass. GAME DESIGN (my
   rule, not sourced): after a year at a stage, most couples move to the
   next within a year or two; the bond on the record carries into the
   marriage instead of being re-rolled. The same bond can also fail:
   strain from distance, money, expectations, traits and time at a stage
   drags it down each year, and a low bond can end the couple before
   marriage — an engagement halves that chance, it does not remove it. */
function progressNpcPartnerYearly(S, person) {
  if (person.role === 'in-law') return;
  const info = npcPartnerRecordOf(S, person);
  if (!info || info.stage === 'married') return;
  const sinceYear = info.record?.stageSinceYear ?? info.record?.introducedYear ?? S.year;
  if (S.year <= sinceYear) return;
  const partner = info.partner;
  const kin = npcKinWord(person);
  const strain = npcPartnerStrain(S, person, partner, info);
  const warmthAvg = ((person.traits.warmth ?? 50) + (partner.traits.warmth ?? 50)) / 2;
  const reliabilityAvg = ((person.traits.reliability ?? 50) + (partner.traits.reliability ?? 50)) / 2;
  let bond = info.record?.bond ?? partner.partnerRecord?.bond ?? npcRandInt(S, 62, 90);
  bond = clamp(bond + npcRandInt(S, -5, 5)
    + (warmthAvg >= 70 ? 2 : warmthAvg < 45 ? -2 : 0)
    + (reliabilityAvg < 45 ? -2 : 0)
    - strain.score);
  if (person.partnerRecord?.partnerId === partner.id) person.partnerRecord.bond = bond;
  if (partner.partnerRecord?.partnerId === person.id) partner.partnerRecord.bond = bond;
  let breakupP = bond < 25 ? 0.4 : bond < 40 ? 0.18 : bond < 50 ? 0.07 : bond < 60 ? 0.02 : 0;
  if (info.stage === 'engaged') breakupP /= 2;
  if (breakupP > 0 && npcChance(S, breakupP)) {
    breakupNpcPartner(S, person, strain.reason);
    return;
  }
  if (info.stage === 'introduced') {
    if (!npcChance(S, 0.65)) return;
    setNpcPartnerStage(S, person, partner, 'engaged');
    recordJournal(S, `Your ${kin} ${person.firstName} and ${partner.fullName} are engaged.`, 'relationship');
    return;
  }
  if (info.stage === 'engaged') {
    if (!npcChance(S, 0.7)) return;
    /* They build the married home where the child lives; the partner's
       money moves with them if that is another country. */
    const homeCountry = person.residenceCountry || S.country;
    if ((partner.residenceCountry || S.country) !== homeCountry) {
      npcRelocateMoney(S, partner, partner.residenceCountry || S.country, homeCountry);
      partner.residenceCountry = homeCountry;
    }
    partner.city = person.city || partner.city;
    marryNpcPartner(S, person, partner, {
      place: `${partner.city}, ${getCountry(homeCountry).name}`
    });
  }
}

function npcMaybeMarry(S, person) {
  if (person.age < 20 || person.age > 55) return;
  /* Someone with a partner on record — the child or the introduced partner
     — does not marry a stranger in the autonomy roll. Their relationship
     progresses on its own record (progressNpcPartnerYearly). */
  const partnerInfo = npcPartnerRecordOf(S, person);
  if (partnerInfo && partnerInfo.stage !== 'married') return;
  if (person.maritalStatus === 'partnered' || person.maritalStatus === 'engaged') return;
  /* A couple that ended this year does not become a stranger marriage in
     the same yearly pass; a new partner comes later, not at once. */
  const endedYear = person.partnerRecord?.endedYear;
  if (endedYear != null && S.year <= endedYear
    && ['ended', 'divorced', 'widowed'].includes(person.partnerRecord.stage)) return;
  const spouse = npcSpouseOf(S, person);
  if (spouse) {
    // Already married: the only further marriage is polygamy, and only
    // where the marriage engine's own profile allows it (Muslim man,
    // at most 4 wives) — same-sex unions stay out, as decided.
    const profile = getMarriageProfile(person.residenceCountry || S.country, S.year);
    if (person.gender === 'm' && person.religion === 'muslim' && profile.polygamyAllowedForMuslimMen
      && person.spouseIds.length < 4 && person.age >= 25 && npcChance(S, 0.004)) {
      npcMarry(S, person, true);
    }
    return;
  }
  let base = person.age <= 35 ? 0.04 : person.age <= 45 ? 0.022 : 0.01;
  base *= 0.8 + person.traits.warmth / 200;
  if (person.traits.traditionalism >= 70) base *= 1.3;
  /* GAME DESIGN (tuned, not source-verified): first marriages ramp up with age instead of starting at a flat rate at 20. Anchor: a CAPMAS marriage-statistics release gives an average bride age of about 24.6 and a groom a few years older (30+), https://metadata.capmas.gov.eg/en/index.php/catalog/279/download/475 . Men are shifted three years later than women. Applies to NPC first marriages worldwide. */
  { const ea = person.age - (person.gender === 'm' ? 3 : 0); base *= ea < 20 ? 0.1 : ea < 22 ? 0.3 : ea < 24 ? 0.7 : 1; }
  if (npcChance(S, base)) npcMarry(S, person, false);
}

/* Births roll from the mother's side only, so a couple rolls once a year. */
function npcMaybeBirth(S, person) {
  if (person.gender !== 'f') return;
  if (person.age < 20 || person.age > 42) return;
  const spouse = npcSpouseOf(S, person);
  if (!spouse || spouse.age < 20 || spouse.age > 60) return;
  if (npcChildrenOf(S, person).length >= 4) return;
  if (person.lastNpcBirthYear != null && S.year - person.lastNpcBirthYear < 2) return;
  let p = 0.14;
  p *= 0.8 + person.traits.traditionalism / 250;
  if (person.age > 35) p *= 0.6;
  if (npcChance(S, p)) npcHaveChild(S, person, spouse);
}

export function npcHaveChild(S, mother, father) {
  const gender = npcRand(S) < 0.5 ? 'm' : 'f';
  // Who the baby is to the player: a sibling's child is a niece/nephew,
  // a child's child is a grandchild, an in-law's child follows their
  // spouse (your sibling's wife's baby is still your niece).
  /* Weak19-B: a grandchild's baby was born a "friend" with no place in
     the family tree, the estate or the autonomy pass. The anchor now
     reaches one generation further, both ways. */
  const anchorRoles = ['sibling', 'child', 'grandchild', 'nephew', 'niece'];
  const anchor = anchorRoles.includes(mother.role) ? mother
    : (father && anchorRoles.includes(father.role) ? father : null);
  let role = 'friend';
  let label = `${mother.firstName}'s ${gender === 'f' ? 'Daughter' : 'Son'}`;
  if (anchor) {
    if (anchor.role === 'sibling') { role = gender === 'f' ? 'niece' : 'nephew'; label = gender === 'f' ? 'Niece' : 'Nephew'; }
    else if (anchor.role === 'child') { role = 'grandchild'; label = gender === 'f' ? 'Granddaughter' : 'Grandson'; }
    else if (anchor.role === 'grandchild') { role = 'great_grandchild'; label = gender === 'f' ? 'Great-granddaughter' : 'Great-grandson'; }
    else { role = gender === 'f' ? 'great_niece' : 'great_nephew'; label = gender === 'f' ? 'Great-niece' : 'Great-nephew'; }
  }
  const babyOpts = {
    gender,
    age: 0,
    role,
    relationLabel: label,
    nationality: mother.nationality || mother.citizenships?.[0] || S.country, /* names follow the parents' culture, not the hospital's country */
    residenceCountry: mother.residenceCountry || S.country,
    city: mother.city || S.city,
    familyName: mother.familyName
  };
  let baby = npcCreatePerson(S, babyOpts);
  for (let tries = 0; tries < 6 && baby.firstName === mother.firstName; tries++) baby = npcCreatePerson(S, babyOpts); /* a baby is not named exactly like its mother */
  baby.parentIds = [mother.id, father.id];
  /* Weak21-C: the baby resembles the parents on the record. */
  inheritNewborn(baby, [mother, father], mother.residenceCountry || S.country);
  baby.leftHome = false;
  S.people[baby.id] = baby;
  mother.lastNpcBirthYear = S.year;
  const close = !!anchor;
  const youAre = anchor
    ? (anchor.role === 'sibling' ? (S.player.gender === 'f' ? 'an aunt' : 'an uncle')
      : anchor.role === 'child' ? 'a grandparent'
      : anchor.role === 'grandchild' ? 'a great-grandparent'
      : (S.player.gender === 'f' ? 'a great-aunt' : 'a great-uncle'))
    : null;
  recordJournal(
    S,
    close
      ? `Your ${npcKinWord(mother)} ${mother.firstName} gave birth to ${gender === 'f' ? 'a baby girl' : 'a baby boy'}, ${baby.firstName}. You are ${youAre} now.`
      : `Your ${npcKinWord(mother)} ${mother.firstName} had a baby, ${baby.firstName}.`,
    'milestone'
  );
  if (close) {
    const cObj = getCountry(S.country);
    const giftCost = Math.max(1, Math.round(eraLocalCost(cObj.monthlyBasket2026.rentStandard * 0.08, S.country, S.year)));
    queueScene(S,buildNpcBirthScene(S,{parentId:mother.id,babyId:baby.id,year:S.year,giftCost,country:S.country}));
  }
}

function npcDivorce(S, person) {
  const spouse = npcSpouseOf(S, person);
  if (!spouse) return;
  const profile = getMarriageProfile(person.residenceCountry || S.country, S.year);
  const sharia = profile.inheritanceModel === 'sharia_faraid';
  let splitLine;
  if (sharia) {
    splitLine = 'Under Sharia family law, each kept the savings in their own name.';
  } else {
    /* Savings sit in each home's own currency: convert before adding,
       split, then convert the spouse's half back into their money. */
    const personCountry = person.residenceCountry || S.country;
    const spouseCountry = spouse.residenceCountry || S.country;
    const spouseInPersonMoney = convertCurrency(Math.max(0, Number(spouse.career.savingsLocal) || 0), spouseCountry, personCountry, S.year);
    const total = Math.max(0, Number(person.career.savingsLocal) || 0) + spouseInPersonMoney;
    const half = Math.round(total / 2);
    person.career.savingsLocal = half;
    spouse.career.savingsLocal = Math.round(convertCurrency(total - half, personCountry, spouseCountry, S.year));
    const place = countryInSentence(person.residenceCountry || S.country);
    splitLine = `Under the civil law in ${place}, their savings were split evenly.`;
  }
  const kids = npcChildrenOf(S, person).filter(k => k.age < 18);
  const kidsLine = kids.length
    ? ` Their ${kids.length === 1 ? 'child' : 'children'} ${kids.map(k => k.firstName).join(', ').replace(/, ([^,]*)$/, ' and $1')} will split their time between both parents now.`
    : '';
  const years = person.marriageYear != null ? S.year - person.marriageYear : 0;
  const yearsLine = years > 0 ? ` after ${years} year${years === 1 ? '' : 's'} of marriage` : '';
  // Unlink both sides (a husband with a second wife stays married to her).
  person.spouseIds = person.spouseIds.filter(id => id !== spouse.id);
  spouse.spouseIds = (spouse.spouseIds || []).filter(id => id !== person.id);
  person.spouseId = person.spouseIds[0] || null;
  spouse.spouseId = spouse.spouseIds[0] || null;
  person.maritalStatus = person.spouseIds.length ? 'married' : 'divorced';
  spouse.maritalStatus = spouse.spouseIds.length ? 'married' : 'divorced';
  person.spouseBond = person.spouseIds.length ? person.spouseBond : null;
  spouse.spouseBond = spouse.spouseIds.length ? spouse.spouseBond : null;
  if (spouse.role === 'in-law' && !/^Ex-/i.test(String(spouse.relationLabel || ''))) spouse.relationLabel = `Ex-${spouse.relationLabel}`;
  if (person.role === 'in-law' && !/^Ex-/i.test(String(person.relationLabel || ''))) person.relationLabel = `Ex-${person.relationLabel}`;
  /* The partner record ends with the marriage, on both sides, so no later
     gate reads a divorced couple as partnered. A husband still married to
     another wife keeps that record (setNpcPartnerStage would overwrite
     it), so only the divorced spouse's side is stamped then. */
  if (person.partnerRecord?.partnerId === spouse.id) pushNpcPartnerHistory(S, person, person.partnerRecord, 'divorce');
  if (spouse.partnerRecord?.partnerId === person.id) pushNpcPartnerHistory(S, spouse, spouse.partnerRecord, 'divorce');
  if (person.partnerRecord?.partnerId === spouse.id && !person.spouseIds.length) {
    setNpcPartnerStage(S, person, spouse, 'divorced');
    person.maritalStatus = 'divorced';
  }
  if (spouse.partnerRecord?.partnerId === person.id) {
    setNpcPartnerStage(S, spouse, person, 'divorced');
    spouse.maritalStatus = spouse.spouseIds.length ? 'married' : 'divorced';
    if (person.partnerRecord?.partnerId === spouse.id && person.spouseIds.length) {
      /* setNpcPartnerStage stamped both sides; restore the husband's
         surviving marriage record. */
      const surviving = S.people[person.spouseIds[0]];
      if (surviving) setNpcPartnerStage(S, person, surviving, 'married');
    }
  }
  const kin = npcKinWord(person);
  const close = person.role === 'sibling' || person.role === 'child';
  if (close) S.player.vitals.happiness = clamp(S.player.vitals.happiness - 6);
  rememberDeed(S, person, 'divorced', `Their marriage to ${spouse.firstName} ended.`, { affection: -4, trust: -3 });
  rememberDeed(S, spouse, 'divorced', `Their marriage to ${person.firstName} ended.`, { affection: -4, trust: -3 });
  recordJournal(S, `Your ${kin} ${person.firstName} and ${spouse.firstName} divorced${yearsLine}. ${splitLine}${kidsLine}`, 'relationship');
  if (close) {
    queueScene(S,buildNpcFamilyTransitionScene(S,{kind:'divorce',personId:person.id,spouseId:spouse.id,year:S.year,details:yearsLine+' '+splitLine+kidsLine}));
  }
}

/* One couple, one drift a year: only the lexicographically smaller id of
   the pair drives the bond, so the bond does not random-walk twice. */
function npcBondDriftAndDivorce(S, person) {
  const spouse = npcSpouseOf(S, person);
  if (!spouse) return;
  if (person.id > spouse.id) return;
  if (person.spouseBond == null) person.spouseBond = npcRandInt(S, 58, 85);
  person.spouseBond = clamp(person.spouseBond + npcRandInt(S, -6, 5)
    + (person.traits.warmth >= 70 ? 2 : 0)
    + (person.traits.warmth < 40 ? -2 : 0)
    + (person.traits.reliability < 40 ? -3 : 0)
    + (person.traits.reliability < 55 ? -1 : 0)
    + (person.traits.traditionalism >= 75 ? 1 : 0));
  spouse.spouseBond = person.spouseBond;
  const bond = person.spouseBond;
  const p = bond < 18 ? 0.45 : bond < 30 ? 0.20 : bond < 45 ? 0.12 : 0;
  if (p > 0 && npcChance(S, p)) npcDivorce(S, person);
}

export function npcMove(S, person) {
  /* The city on the record is where he lives: a brother recorded in
     Alexandria does not "move to Egypt" because a stale residenceCountry
     said otherwise. Cities belong to one country in this data, so the
     city settles it. */
  const cityCountry = person.city
    ? COUNTRY_IDS.find(id => (getCountry(id).cities || []).includes(person.city)) : null;
  if (cityCountry) person.residenceCountry = cityCountry;
  const fromCountry = person.residenceCountry || S.country;
  const fromCity = person.city || getCountry(fromCountry).cities[0];
  const kin = npcKinWord(person);
  if (npcChance(S, 0.21)) {
    // A poor NPC does not emigrate without a visa path: real savings, a
    // spouse already abroad, or a sponsoring employer (high ambition and
    // a real job). Otherwise they stay put.
    const spouse = npcSpouseOf(S, person);
    const spouseAbroad = spouse && spouse.residenceCountry && spouse.residenceCountry !== fromCountry;
    const income = Number(person.career.monthlyIncomeNative) || 0;
    const monthsCover = income > 0 ? (Number(person.career.savingsLocal) || 0) / income : 0;
    const sponsored = income > 0 && person.traits.ambition > 75;
    if (!spouseAbroad && monthsCover < 6 && !sponsored) return false;
    const dests = COUNTRY_IDS.filter(id => id !== fromCountry && !(id === 'uae' && S.year < 1971));
    /* Joining a spouse abroad means their country, not a random third
       country; and a move to the country (or city) already lived in is
       no move at all, so it is refused rather than announced. */
    const dest = spouseAbroad && spouse.residenceCountry !== fromCountry
      ? spouse.residenceCountry : npcPick(S, dests);
    if (!dest || dest === fromCountry) return false;
    if (!dest) return false;
    const dCountry = getCountry(dest);
    const reason = spouseAbroad ? 'to join their spouse' : npcPick(S, ['a job offer', 'lower living costs', 'a fresh start', 'a company transfer']);
    npcRelocateMoney(S, person, fromCountry, dest);
    person.residenceCountry = dest;
    const destCities = (dCountry.cities || []).filter(c => c !== fromCity);
    person.city = (spouseAbroad && spouse.city && spouse.city !== fromCity)
      ? spouse.city : (npcPick(S, destCities.length ? destCities : dCountry.cities) || dCountry.cities[0]);
    recordJournal(S, spouseAbroad ? `Your ${kin} ${person.firstName} moved to ${countryNameInSentence(dCountry.name)} to join ${person.gender === 'f' ? 'her' : 'his'} spouse after a work visa came through.` : `Your ${kin} ${person.firstName} moved to ${countryNameInSentence(dCountry.name)} after a work visa came through. The reason was ${reason}.`, 'relationship');
    return true;
  } else {
    const cities = getCountry(fromCountry).cities.filter(c => c !== fromCity);
    if (!cities.length) return false;
    const toCity = npcPick(S, cities);
    const reason = npcPick(S, ['to find a bigger place', 'to be closer to family', 'to shorten the commute', 'for a fresh start']);
    person.city = toCity;
    /* v676f - THE LINE NAMES THE CITY HE MOVED TO (play tester, 5 Dec 2026): "moved to another city in the United Kingdom" told him
       the country he already knew and hid the one fact the line has, the new city. The origin city is still not named, so the old
       "from Egypt to Egypt" reading cannot come back. */
    recordJournal(S, `Your ${kin} ${person.firstName} moved to ${toCity}, ${reason}.`, 'relationship');
    return true;
  }
  return false;
}

/* true when the person actually moved (a poor emigrant who stays put is not a move), so the yearly pass can give a person one move a year. */
function npcMaybeMove(S, person) {
  if (person.age < 18 || person.age > 65) return false;
  if (!npcChance(S, 0.008+personMind(S,person).adventure/10000)) return false;
  return npcMove(S, person) === true;
}

function npcLeaveHome(S, person) {
  const married = person.maritalStatus === 'married';
  const spouse = married ? npcSpouseOf(S, person) : null;
  const reason = married ? 'marriage' : (person.age >= 25 ? 'work' : (person.age >= 22 && npcChance(S, 0.45) ? 'work' : 'university'));
  const cObj = getCountry(person.residenceCountry || S.country);
  const cities = cObj.cities.filter(c => c !== person.city);
  const wasCity = person.city; /* v643 - needed below: the city they came from, so a move that changed nothing is not announced */
  /* A spouse in the same city (or the same country) is not a move to
     announce: only a different city is named as a destination below. */
  person.city = spouse ? (spouse.city && spouse.city !== person.city ? spouse.city : person.city)
    : (cities.length ? npcPick(S, cities) : person.city);
  person.leftHome = true;
  person.householdWith = person.id;
  if (reason === 'work' && person.age >= 22 && !(Number(person.career.monthlyIncomeNative) > 0)) npcGiveJob(S, person);
  const kin = npcKinWord(person);
  /* v643 - "MOVING TO EGYPT" WHEN THE HOUSEHOLD IS IN EGYPT SAYS NOTHING. The destination named the country even when
     the household was already there, so a move to New Cairo read as a move to Egypt. The country is named only when it
     is a different country from the player's; inside one country the line names the city, which is the move that
     happened. When no city is recorded and the move stayed inside the country, the line gives no destination at all
     rather than inventing one. */
  /* Leaving home does not change country here, so the country is never
     named as a destination: only a real city change is a move. */
  const movedCity = person.city && person.city !== wasCity ? person.city : '';
  const dest = movedCity;
  if (person.role === 'child') {
    const cObj2 = getCountry(S.country);
    const helpCost = Math.max(1, Math.round(eraLocalCost(cObj2.monthlyBasket2026.rentStandard * 0.15, S.country, S.year)));
    recordJournal(S, `Your ${kin} ${person.firstName} is leaving home${dest ? ` and moving to ${dest}` : ''} for ${reason}.`, 'milestone');
    queueScene(S,buildNpcFamilyTransitionScene(S,{kind:'leavehome',personId:person.id,year:S.year,dest,reason,amount:helpCost,country:S.country}));
  } else {
    recordJournal(S, `Your ${kin} ${person.firstName} left ${person.role === 'sibling' ? 'the family home' : "their parents' home"} ${dest ? `and moved to ${dest}` : 'and moved out'} for ${reason}.`, 'relationship');
  }
}

/* An NPC's income and savings are stored in the currency of the country they live in. When they move to another country the stored numbers must be converted, or a 4,994 EUR a month project manager "earns 4,994 JPY" in Kyoto. Converted at that year's exchange rate (income is indexed to this year first). */
export function npcRelocateMoney(S, person, fromCountry, toCountry) {
  if (!fromCountry || !toCountry || fromCountry === toCountry) return;
  indexNpcIncome(S, person);
  const c = person.career;
  if (!c) return;
  const conv = v => Math.round(convertCurrency(Number(v) || 0, fromCountry, toCountry, S.year));
  /* Savings travel at the exchange rate. Pay does not: someone earning an ordinary wage in Cairo is paid an ordinary wage in Munich, so income keeps its standing against the typical (mid-tier) wage of each country, era-indexed. GAME DESIGN: the mid tier is the yardstick. */
  const midOf = id => eraSalary((getCountry(id).annualSalaryTiers2026.mid || 1) / 12, id, S.year);
  const ratio = midOf(toCountry) / Math.max(1, midOf(fromCountry));
  const pay = v => Math.max(1, Math.round((Number(v) || 0) * ratio));
  if (Number(c.monthlyIncomeNative) > 0) { c.monthlyIncomeNative = pay(c.monthlyIncomeNative); c.incomeIndexYear = S.year; }
  if (Number(c.savingsLocal) > 0) c.savingsLocal = conv(c.savingsLocal);
  if (c.formerJob && Number(c.formerJob.income) > 0) { c.formerJob.income = pay(c.formerJob.income); c.formerJob.incomeIndexYear = S.year; }
}

function npcMaybeLeaveHome(S, person) {
  if (person.leftHome) return;
  /* Weak21-C: a grown child who came home after losing work stays
     until there is a wage to leave on, not bounced out by the roll. */
  if (person.development?.returnHomeYear != null && S.year - person.development.returnHomeYear < 2
    && !(Number(person.career?.monthlyIncomeNative) > 0)) return;
  /* Weak19-B: the window ended at 24, so a child who missed seven 28%
     rolls (about one in ten) lived at home at 40 with no way out but
     marriage. Leaving gets likelier with age and with a wage of their
     own; by the early thirties almost everyone who can leave has. */
  if (person.age < 18 || person.age > 34) return;
  if (!['sibling', 'child', 'nephew', 'niece', 'grandchild', 'great_grandchild'].includes(person.role)) return;
  const wage = Number(person.career?.monthlyIncomeNative) || 0;
  const p = person.age <= 24 ? 0.28 : person.age <= 29 ? (wage > 0 ? 0.45 : 0.22) : (wage > 0 ? 0.6 : 0.3);
  if (!npcChance(S, p)) return;
  npcLeaveHome(S, person);
}

export function npcJobChange(S, person) {
  if(person.career?.businessEmployeeId&&(S.career.businesses||[]).some(b=>b.id===person.career.businessEmployeeId&&((b.staff||[]).some(e=>e.personId===person.id)||b.manager?.personId===person.id)))return;
  const income = Number(person.career.monthlyIncomeNative) || 0;
  const title = person.career.title || '';
  if (person.age < 22 || person.age >= 63 || title === 'Retired') return;
  if (income <= 0) {
    // Hired after a spell without work. Students are excluded: they get
    // their first job from the existing age-22 rule, not from this.
    if ((title === 'Seeking Work' || title === 'Unemployed' || title === 'School Leaver') && npcChance(S, person.jobSearchHelpUntilYear >= S.year ? 0.45 : 0.20)) {
      const fj = person.career.formerJob;
      /* v9xx - GOING BACK TO THE OLD POST IS NOT THE SAME NEWS AS FINDING A NEW ONE, AND THE LINE SAYS WHICH IT IS.
         Both cases wrote "found a new job as ...", so a relative who lost a post and then got the same one back read in
         the journal as though they had started somewhere fresh, and a life that did it more than once wrote the same
         sentence again: the census caught it at four in one British life ("Your colleague at Bupa Cromwell Hospital
         William found a new job as a junior car..."). The fact varies - a return, or a post he did not hold before -
         so the words vary with it, and a player reading several can tell them apart. */
      const returning = !!(fj && fj.title && fj.income > 0 && S.year - fj.year <= 8);
      const lostYear = fj && fj.year ? Number(fj.year) : null;
      if (returning) {
        person.career.title = fj.title; person.career.monthlyIncomeNative = fj.income; person.career.incomeIndexYear = fj.incomeIndexYear;
      } else npcGiveJob(S, person);
      delete person.career.formerJob; person.career.rehiredYear = S.year;
      const pay = formatMoney(person.career.monthlyIncomeNative, person.residenceCountry);
      const post = withArticle(person.career.title.toLowerCase());
      /* A RETURN THAT HAPPENS MORE THAN ONCE IS TOLD APART BY HOW MANY TIMES IT HAS HAPPENED. The census caught this
         line four times in one British life, and a returning post four times over is four pieces of news, not one said
         four times: the words carry the count, so each saying is its own record and a player can read the history off
         them. Counts are spelled, not written as digits, because that is how a journal reads. */
      const TIMES = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
      const returns = returning ? (Number(person.career.returns) || 0) + 1 : (Number(person.career.returns) || 0);
      if (returning) person.career.returns = returns;
      const ordinal = TIMES[Math.min(returns - 1, TIMES.length - 1)] || 'next';
      recordJournal(S, returning
        ? `Your ${npcKinWord(person)} ${person.firstName} is back in work for the ${ordinal} time, as ${post} in ${person.city} (${pay}/mo), the same post ${person.gender === 'f' ? 'she' : person.gender === 'm' ? 'he' : 'they'} lost${lostYear ? ` in ${lostYear}` : ''}.`
        : `Your ${npcKinWord(person)} ${person.firstName} found a new job as ${post} in ${person.city} (${pay}/mo).`, 'career');
    }
    return;
  }
  /* GAME DESIGN (my rule, not sourced): someone who has just found a new job is not laid off again within three years, so a relative does not lose the same job twice in a row. */
  if (!(person.career.rehiredYear && S.year - person.career.rehiredYear < 3) && npcChance(S, person.traits.reliability < 40 ? 0.03 : 0.015)) {
    /* Remember the job, so a physician who loses a post is not rehired as an entry-level analyst. */
    person.career.formerJob = { title, income, incomeIndexYear: person.career.incomeIndexYear || S.year, year: S.year };
    person.career.monthlyIncomeNative = 0;
    person.career.title = 'Seeking Work';
    person.career.jobLosses = (Number(person.career.jobLosses) || 0) + 1;
    if (person.role === 'child') ensureDevelopment(person).joblessSinceYear = S.year;
    const he = person.gender === 'f' ? 'She' : person.gender === 'm' ? 'He' : 'They', own = person.gender === 'f' ? 'her' : person.gender === 'm' ? 'his' : 'their';
    /* One person can be let go more than three times and every
       repeat wrote the same sentence (w386, weak33 stream shift:
       x4 in one deu life). The job loss and any child scene land
       every time; the journal saying is capped at the first loss
       plus three "again" sayings per person. */
    if (person.career.jobLosses <= 4) recordJournal(S, person.career.jobLosses > 1
      ? `Your ${npcKinWord(person)} ${person.firstName} was let go again, this time from ${own} post as ${withArticle(title.toLowerCase())} in ${person.city}. ${he} ${he === 'They' ? 'are' : 'is'} back to looking for work.`
      : `Your ${npcKinWord(person)} ${person.firstName} lost ${own} job as ${withArticle(title.toLowerCase())} in ${person.city}. ${he} ${he === 'They' ? 'are' : 'is'} looking for work again.`, 'career');
    /* Weak19-B adult-child milestone with a consequence: a grown child
       losing work is a moment the parent can answer. The support quote
       is one month of the wage just lost, exact from the record; sending
       it lands in their savings, practical help raises their rehire
       chance for a year, and doing nothing while you could afford it
       is remembered. */
    if (person.role === 'child') {
      queueScene(S, buildNpcFamilyTransitionScene(S, {
        kind: 'jobloss', personId: person.id, year: S.year,
        amount: income, country: person.residenceCountry || S.country,
        details: `${own === 'her' ? 'Her' : own === 'his' ? 'His' : 'Their'} wage was ${formatMoney(income, person.residenceCountry)}/mo.`
      }));
    }
    return;
  }
  /* Principal is the top of the title ladder: there is no further promotion, so no repeated "promoted to principal" line and no 18% jump each time. */
  if (!/^Principal /.test(String(title)) && npcChance(S, person.traits.ambition > 68 ? 0.07 : 0.04)) {
    // A second promotion moves Senior -> Lead -> Principal, so the title
    // keeps showing the rise instead of stalling at Senior forever.
    // The old rank is stripped first: a third promotion must never
    // produce a doubled rank like "Senior Principal".
    const baseTitle = title.replace(/^(Senior |Lead |Principal )/, '');
    if (title.startsWith('Senior ')) person.career.title = `Lead ${baseTitle}`;
    else if (title.startsWith('Lead ')) person.career.title = `Principal ${baseTitle}`;
    else if (title.startsWith('Principal ')) person.career.title = title; // already at the top; the pay still rises
    else person.career.title = `Senior ${title.replace(/^(Apprentice \/|Apprentice|Junior|Trainee|Assistant|Graduate) /, '')}`; /* "Senior Junior Data Analyst" is a contradiction */
    person.career.monthlyIncomeNative = Math.round(income * 1.18);
    recordJournal(S, `Your ${npcKinWord(person)} ${person.firstName} was promoted to ${person.career.title.toLowerCase()} in ${person.city}. Now earning ${formatMoney(person.career.monthlyIncomeNative, person.residenceCountry)}/mo.`, 'career');
    return;
  }
  /* A career change starts again at entry pay, so it is only drawn for someone who earns about that already; a physician or pilot does not become a driver. GAME DESIGN (not a real-world figure): up to 1.8x the entry pay. */
  const entryNow = eraSalary(getCountry(person.residenceCountry || S.country).annualSalaryTiers2026.entry / 12, person.residenceCountry, S.year) * (0.75 + (person.traits.ambition / 140));
  if (person.age >= 25 && person.age <= 55 && income <= entryNow * 1.8 && npcChance(S, 0.01)) {
    const next = npcPick(S, NPC_CAREER_CHANGE_TITLES.filter(t => t !== title && !title.includes(t)));
    if (next) {
      const pCountry = getCountry(person.residenceCountry || S.country);
      const entryPay = eraSalary(pCountry.annualSalaryTiers2026.entry / 12, person.residenceCountry, S.year);
      person.career.title = next;
      person.career.monthlyIncomeNative = Math.round(entryPay * (0.75 + (person.traits.ambition / 140))); person.career.incomeIndexYear = S.year;
      recordJournal(S, `Your ${npcKinWord(person)} ${person.firstName} changed careers and is now working as ${withArticle(next.toLowerCase())} in ${person.city}.`, 'career');
    }
  }
}

/* Annual NPC Autonomy: every NPC ages once per year, progresses in career/life, and checks promises! */
/* Younger siblings are born during the life, not only older ones at
   creation: while both parents live and mother is of childbearing age,
   a baby brother or sister can arrive, spaced from the last birth and
   capped so a family does not grow without end. Rates are game tuning
   by country group and era, not statistics. */
export function maybeYoungerSibling(S) {
  const mother = S.people?.[S.relations?.motherId];
  const father = S.people?.[S.relations?.fatherId];
  if (!mother?.alive || !father?.alive) return null;
  if (mother.age < 20 || mother.age > 42) return null;
  const siblings = (S.relations.siblingIds || []).map(id => S.people[id]).filter(Boolean);
  if (siblings.length >= 7) return null;
  const lastBirth = Math.max(S.player.birthYear || S.year,
    ...siblings.map(x => x.birthYear || 0), S.familyLastBirthYear || 0);
  if (S.year - lastBirth < 2) return null;
  if (S.familyLastBirthYear === S.year) return null;
  const group = ['egy', 'sau', 'uae', 'ind'].includes(S.country) ? 0.16
    : ['tur', 'bra'].includes(S.country) ? 0.12
    : ['deu', 'ita', 'jpn', 'sgp'].includes(S.country) ? 0.06 : 0.09;
  const era = S.year < 1980 ? 1.5 : S.year < 2000 ? 1.15 : 1;
  const ageFactor = mother.age < 30 ? 1 : mother.age < 36 ? 0.7 : 0.35;
  const countFactor = Math.max(0.25, 1 - siblings.length * 0.12);
  /* Hash draw, not the NPC stream: a baby in the family must not shift
     every other NPC outcome in a seeded life. */
  const draw = (hashSeed(`${S.seed}|younger-sibling|${S.year}|${mother.id}`) % 10000) / 10000;
  if (draw >= group * era * ageFactor * countFactor) return null;
  const baby = npcCreatePerson(S, {
    role: 'sibling', relationLabel: 'Sibling', age: 0, birthYear: S.year,
    familyName: S.player.familyName, nationality: S.country,
    residenceCountry: mother.residenceCountry || S.country, city: mother.city || S.city,
    affection: 80, respect: 60, trust: 80
  });
  baby.career.title = 'Infant / Preschool';
  baby.youngerSibling = true;
  S.people[baby.id] = baby;
  S.relations.siblingIds.push(baby.id);
  S.familyLastBirthYear = S.year;
  recordJournal(S, `Your mother gave birth to your baby ${baby.gender === 'f' ? 'sister' : 'brother'} ${baby.firstName}. The family is one bigger.`, 'family');
  return baby;
}

export function tickNpcAutonomyYearly(S) {
  const cObj = getCountry(S.country);
  maybeYoungerSibling(S);

  /* A save from before estate settlement existed may hold a dead shop
     uncle with the stake still open; settle it once, from the same
     record, instead of stranding it. Idempotent: a closed stake is
     never paid again. */
  const stakeUncle = S.people?.[S.extendedKin?.shopUncle?.personId];
  if (stakeUncle && !stakeUncle.alive) settleShopUncleEstate(S, stakeUncle);

  for (const person of Object.values(S.people)) {
    if (!person || !person.alive || person.id === 'player') continue;
    // Ages are set in exactly one place — ageAllPeople() in gameLoop.js
    // (birth-month ageing). This tick only progresses NPC lives.

    personMind(S,person);
    if (person.role === 'child' && person.age >= 22 && person.age <= 35) {
      const d = ensureDevelopment(person);
      const wage = Number(person.career?.monthlyIncomeNative) || 0;
      if (wage > 0) d.joblessSinceYear = null;
      else if (person.leftHome) {
        if (d.joblessSinceYear == null) d.joblessSinceYear = S.year;
        const entry = eraSalary(getCountry(person.residenceCountry || S.country).annualSalaryTiers2026.entry / 12, person.residenceCountry || S.country, S.year);
        const canReturn = S.year - d.joblessSinceYear >= 1
          && (Number(person.career?.savingsLocal) || 0) < entry * 2
          && (person.rel?.affection || 0) >= 40
          && person.residenceCountry === S.country
          && !(person.spouseIds || []).some(id => S.people[id]?.alive)
          && (d.returnHomeYear == null || S.year - d.returnHomeYear >= 3);
        if (canReturn) {
          person.leftHome = false;
          person.householdWith = 'player';
          d.returnHomeYear = S.year;
          d.joblessSinceYear = null;
          person.rel.affection = clamp((person.rel.affection || 0) + 3);
          recordJournal(S, `${person.firstName} moved back home after a year without work. The room was there, and so were you; the arrangement is understood to last until work does.`, 'family');
        }
      }
    }
    /* Natural NPC age-appropriate schooling & career progression */
    const pCountry = getCountry(person.residenceCountry || S.country);
    const managedEmployment=person.career?.businessEmployeeId&&(S.career.businesses||[]).some(b=>b.id===person.career.businessEmployeeId&&((b.staff||[]).some(e=>e.personId===person.id)||b.manager?.personId===person.id));
    if(person.career?.npcCompanyPayroll){}
    else if(managedEmployment){person.career.savingsLocal=(person.career.savingsLocal||0)+Math.round(person.career.monthlyIncomeNative*12*.12);}
    /* Six-lives D: a small child's title follows their age even if a
       stray income figure sits on the record; income never made a
       two-year-old a finished primary pupil. */
    else if (person.age < 5) {
      person.career.title = 'Infant / Preschool';
    } else if (person.age >= 5 && person.age < 12) {
      person.career.title = 'Primary School Pupil';
    } else if (person.age >= 12 && person.age < 18 && !person.career.monthlyIncomeNative) {
      person.career.title = 'Secondary Student';
    } else if (person.age >= 18 && person.age < 22 && !person.career.monthlyIncomeNative) {
      /* v3.2: the 18-22 label follows the actual funded-education record.
         Only an active parent-funded course (or a completed one, not yet
         22) makes a university student. Everyone else is a school leaver;
         before this, every 18-22 NPC was called a university student with
         no enrollment anywhere. Saves from before this change flip the
         label once, honestly: no enrollment was ever recorded. */
      const studying = !!person.parentFundedCourse && !person.parentFundedCourse.paused && person.parentFundedCourse.monthsRemaining > 0;
      person.career.title = (studying || person.education?.degree) ? 'University Student' : 'School Leaver';
    } else if (person.age >= 22 && person.age <= 35 && (!person.career.monthlyIncomeNative || ['Unemployed', 'Seeking Work', 'University Student', 'School Leaver'].includes(person.career.title))
      && !(person.parentFundedCourse && !person.parentFundedCourse.paused && person.parentFundedCourse.monthsRemaining > 0 && person.age < 26)) {
      /* Weak19-B: the first job fired at exactly 22 only. A child who was
         23+ when a save was made, or who was still studying at 22, stayed
         a jobless "School Leaver" at 40. The door stays open to 35. */
      /* v3.2 (GAME DESIGN, disclosed): the schooling the player actually
         paid for feeds the first job. A completed funded course (the
         degree) moves pay into a graduate band (x1.35) with a graduate
         title; six or more prepaid international-school years add a
         smaller premium (x1.10). Ordinary local schooling is the free
         default, so an empty schoolHistory is NOT a punishment — the
         prepaid years are the extra, not the baseline. */
      const hasDegree = !!person.education?.degree;
      const intlYears = (person.schoolHistory || []).filter(h => h.tier === 'international').length;
      const entryPay = eraSalary(pCountry.annualSalaryTiers2026.entry / 12, person.residenceCountry, S.year);
      let mult = 0.75 + (person.traits.ambition / 140);
      let path = 'finished school';
      if (hasDegree) {
        mult *= 1.35;
        person.career.title = person.vitals.smarts >= 70 ? 'Graduate Analyst' : 'Graduate Trainee';
        path = 'graduated with the degree you funded';
      } else {
        person.career.title = person.vitals.smarts >= 78 ? 'Analyst' : 'Operations Coordinator';
        if (intlYears >= 6) { mult *= 1.10; path = 'finished the international schooling you funded'; }
      }
      /* Weak21-C: exam standing was written by schooling and read by
         nobody, so free and paid-local years produced the same first
         offer. The school record now moves the offer a little. */
      const band = schoolStandingBand(person);
      mult *= band.mult;
      person.career.monthlyIncomeNative = Math.round(entryPay * mult); person.career.incomeIndexYear = S.year;
      if (band.label && person.role === 'child') path += `, and ${band.label} showed in the offer`;
      /* Starting work does not wipe savings already there (an inheritance, gifts): the two months' pay is a floor, not a reset. */
      person.career.savingsLocal = Math.max(Number(person.career.savingsLocal) || 0, Math.round(person.career.monthlyIncomeNative * 2));
      if (person.role === 'child') {
        recordJournal(S, `Your ${person.gender === 'f' ? 'daughter' : 'son'} ${person.firstName} ${path} and started working as ${withArticle(person.career.title.toLowerCase())} (${formatMoney(person.career.monthlyIncomeNative, person.residenceCountry)}/mo).`, 'relationship');
      }
    } else if (person.age > 22 && person.career.monthlyIncomeNative > 0 && person.career.title !== 'Retired') {
      /* v322 GAME DESIGN (numbers a game call, not a pension study):
         retirement timing reads the NPC's actual money instead of firing
         at exactly 64 for everyone. From 60, savings of at least 5x the
         annual income mean they can afford to stop, so they retire early.
         From 64, savings under one year's income mean they cannot afford
         to stop, so they keep working — latest 70, when they retire
         regardless. The pension stays 52% of the last income, as before.
         A worker who stays on past 62 still gets the era index and saves;
         before this, nothing happened at 63 and everyone stopped at 64. */
      const annual = person.career.monthlyIncomeNative * 12;
      const npcSavings = Number(person.career.savingsLocal) || 0;
      const canAffordToStop = npcSavings >= annual * 5;
      const mustKeepWorking = npcSavings < annual;
      /* v336 W105: an active player pledge to top up the pension (the other
         48% of this income, charged monthly to the player) lets a parent
         60+ stop even when their own savings could not carry it. The
         'relied' flag records that the retirement counts on the pledge:
         if it lapses, the part-time return-to-work consequence fires. */
      const sup = person.career.retirementSupport;
      const fundedByPlayer = !!(sup && sup.active && person.age >= 60);
      const retires = person.age >= 70 || (person.age >= 64 && !mustKeepWorking) || (person.age >= 60 && canAffordToStop) || fundedByPlayer;
      if (retires) {
        person.career.retiredYear = S.year; /* recorded transition: a real income dropped to the pension rate */
        person.career.previousIncomeLocal = person.career.monthlyIncomeNative;
        person.career.title = 'Retired';
        const relied = fundedByPlayer && !canAffordToStop && (person.age < 64 || mustKeepWorking);
        if (sup && relied) sup.relied = true;
        person.career.monthlyIncomeNative = Math.round(person.career.monthlyIncomeNative * 0.52);
        const kin = person.role === 'father' || person.role === 'mother';
        if (kin && relied) {
          recordJournal(S, `Your ${person.role} retired at ${person.age} because you promised to top up the pension. About half the old salary now comes from you, every month.`, 'family');
        } else if (kin) {
          recordJournal(S, person.age < 64
            ? `Your ${person.role} retired early at ${person.age}. The savings were there to stop working (about ${aboutMoney(npcSavings, person.residenceCountry || S.country)} put by). The pension is about half the last salary.`
            : person.age >= 70
              ? `Your ${person.role} finally retired at ${person.age}, working past seventy was never the plan, but the savings were not there sooner. The pension is about half the last salary.`
              : `Your ${person.role} retired at ${person.age}. The pension is about half the last salary.`, 'family');
        }
      } else {
        indexNpcIncome(S, person); /* era-index before the career raise: pay keeps pace with the price/wage level */
        /* The era index above already carries price AND real-wage growth, and
           promotions (+18%, capped at Principal) carry seniority. A further
           1.5-4% every year compounded on top of both, so a mother who started
           near the market line (34k INR/mo in 1998) earned ~8x the market line
           by 2026. GAME DESIGN: no extra annual raise beyond index + promotions. */
        const saveRate = person.traits.materialism > 70 ? 0.06 : 0.16;
        person.career.savingsLocal += Math.round(person.career.monthlyIncomeNative * 12 * saveRate);
        const kin = person.role === 'father' || person.role === 'mother';
        if (kin && person.age >= 64 && mustKeepWorking && !person.career.keptWorkingNoted) {
          person.career.keptWorkingNoted = true; /* journal once, not every year */
          recordJournal(S, `Your ${person.role} is ${person.age} but keeps working. The savings are not there to retire on yet.`, 'family');
        }
      }
    }

    /* v2.10 — NPCs live their own lives. Parents and the player's own
       spouse/partner are excluded from the family events (their lives are
       the player's story, owned by the marriage engine); parents still
       change jobs. A boss's life is none of the player's business. */
    npcEnsureMarital(S, person);
    const isParent = person.role === 'father' || person.role === 'mother';
    const isPlayersPartner = person.role === 'spouse' || person.role === 'partner' || person.role === 'fiance';
    if (!isPlayersPartner && person.role !== 'boss') {
      if (isParent) {
        // Parents arrive with no spouse link; tie them to each other once
        // so neither is ever treated as single and remarried by mistake.
        const otherParentId = person.role === 'father' ? S.relations.motherId : S.relations.fatherId;
        const other = otherParentId ? S.people[otherParentId] : null;
        if (other && other.alive && !person.spouseIds.length) {
          person.spouseIds = [other.id];
          person.spouseId = other.id;
          person.maritalStatus = 'married';
          person.spouseBond = 72;
        }
        npcJobChange(S, person);
      } else if (NPC_AUTONOMY_ROLES.has(person.role)) {
        npcBondDriftAndDivorce(S, person);
        progressNpcPartnerYearly(S, person);
        npcMaybeMarry(S, person);
        npcMaybeBirth(S, person);
        /* ONE MOVE PER PERSON PER YEAR: a move that happened comes first and the leave-home roll is skipped for that person this year,
           so the journal never says they left home for a city and then moved to another in the same pass. Neither percentage changes. */
        const movedThisYear = npcMaybeMove(S, person);
        if (!movedThisYear) npcMaybeLeaveHome(S, person);
        npcJobChange(S, person);
      }
    }

    /* Weak21-C: a living child's year of development, from the record
       (school, clubs, sessions, siblings, one parent or two), and a
       grown child who lost work and cannot carry a home of their own
       can come back to this one. Both read the record; neither rolls
       a stranger. */
    if (person.role === 'child') tickChildDevelopmentYear(S, person);

    /* Gentle distance drift ONLY when no contact for >2 years while living apart — NO automatic happy-marriage decay! */
    const turnsSinceContact = S.turn - (person.rel.lastContactTurn || 0);
    const yearsSilent = S.pacing === 'monthly' ? turnsSinceContact / 12 : turnsSinceContact;
    if (yearsSilent >= 2.5 && person.residenceCountry !== S.country && person.role !== 'spouse') {
      person.rel.affection = clamp(person.rel.affection - 2);
    }

    /* Check overdue promises (Invariant: concrete follow-through!) */
    for (const pr of person.rel.promises) {
      if (pr.status === 'open' && S.year > pr.dueYear) {
        pr.status = 'broken';
        rememberDeed(S, person, 'broke_promise', `Promise expired unfulfilled: ${pr.description}.`, {
          trust: -18,
          respect: -12,
          resentment: 22,
          affection: -8,
          weight: 2
        });
        recordJournal(
          S,
          `The deadline passed on your promise to ${person.fullName} (${pr.description}). They didn't shout, which somehow felt worse.`,
          'relationship'
        );
      }
    }

    /* NPC Mortality for elderly relatives (realistic actuarial curve, never sudden young wipeouts unless severe illness) */
    if (person.age >= 58) {
      person.vitals.health = clamp(person.vitals.health - randInt(S, 1, person.age >= 76 ? 5 : 3));
      /* A recorded illness gives the eventual death a real cause. It starts
         only once health has actually declined, and stays on the person. */
      if (!person.illness && person.vitals.health < 55 && chance(S, 0.22)) {
        const pool = person.age < 70
          ? [['heart disease', 3], ['cancer', 3], ['a stroke', 1.5], ['lung disease', 1]]
          : [['heart disease', 3], ['dementia', 2.5], ['cancer', 2], ['a stroke', 2], ['pneumonia', 1.5], ['lung disease', 1]];
        const total = pool.reduce((n, x) => n + x[1], 0);
        let r = randInt(S, 0, 999) / 1000 * total, kind = pool[0][0];
        for (const [k, w] of pool) { if (r < w) { kind = k; break; } r -= w; }
        person.illness = { kind, sinceYear: S.year };
        person.rel.promises = person.rel.promises || [];
      }
      const baseMort = person.age < 68 ? 0.012 : person.age < 78 ? 0.042 : person.age < 86 ? 0.11 : 0.24;
      const lowHpBoost = person.vitals.health < 28 ? 0.14 : 0;
      /* An illness recorded by npcHealthLife (src young) rolls its own death in that module; adding the boost here would count it twice. */
      const illBoost = person.illness && person.illness.src !== 'young' ? 0.05 : 0;
      if (chance(S, baseMort + lowHpBoost + illBoost)) {
        handleNpcDeath(S, person);
      }
    }
  }

  /* v2.15 W3 — friendship decay: a friend uncontacted for 6 months starts
     drifting (warned on the card), at 12 months a notice fires with a
     real choice. Friends only; family ties are not friendships. */
  tickFriendshipDrift(S);
  /* THE TWO PEOPLE HE SEES MOST GET A VOICE OF THEIR OWN (Muse's agenda item 4, 11 Dec 2026): one household ask a year,
     the spouse first and the boss only if the spouse had nothing to ask. Both read the record; neither invents a want. */
  try { tickHouseholdInitiative(S); } catch (_e) { /* a household scene must never stop the year */ }
  /* Adults 18-57 can fall ill or have accidents; see npcHealthLife.js. */
  tickNpcHealthLife(S, { die: handleNpcDeath });
}

/* v2.9 — the ONE writer for a marriage ending with no live couple record
   (old saves / marriages created before couples existed). It rebuilds the
   couple record from the legacy contract (or an empty one if even the
   contract is missing — the rebuilt record is stamped at the current
   year; the legacy contract keeps the real marriage year), then closes it
   through closeCouple() so the stage history, the legacy status and the
   contract all stay in sync. Nothing in the game writes
   S.marriage.status / S.marriage.contracts directly any more — every
   write goes through syncCoupleToLegacy / closeCouple. Lives in this file
   (not marriageFamilyEngine.js) because that file already imports from
   here — the other direction would be an import cycle. */
export function closeMarriageWithoutCouple(S, spouse, endedReason) {
  if (!S || !spouse) return null;
  if (!Array.isArray(S.marriage.couples)) S.marriage.couples = [];
  if (!Array.isArray(S.marriage.contracts)) S.marriage.contracts = [];
  let couple = S.marriage.couples.find(c => c && c.partners && c.partners.includes(spouse.id)) || null;
  if (!couple) {
    const contract = S.marriage.contracts.find(c => c.spouseId === spouse.id && c.active)
      || S.marriage.contracts.find(c => c.spouseId === spouse.id) || {};
    couple = newCoupleRecord(S, 'player', spouse.id, {
      stage: 'married',
      country: contract.country || S.country,
      contractId: contract.id || null,
      mahrPrompt: contract.mahrPrompt || 0,
      mahrPromptPaid: contract.mahrPromptPaid || 0,
      mahrDeferred: contract.mahrDeferred || 0,
      mahrDeferredPaid: contract.mahrDeferredPaid || 0,
      shabkaGrams: contract.shabkaGrams || 0,
      qaimaSigned: !!contract.qaimaSigned,
      qaimaValueLocal: contract.qaimaValueLocal || 0,
      prenupSigned: !!contract.prenupSigned
    });
    S.marriage.couples.push(couple);
  }
  closeCouple(S, couple, endedReason);
  return couple;
}

/* The cause comes from what the person actually had: a recorded illness, or
   failing health, or very old age. A death with no recorded illness and good
   health is sudden, and only possible below 80. */
export function npcDeathCause(S, person) {
  const ill = person.illness;
  if (ill) {
    const yrs = S.year - (ill.sinceYear ?? S.year);
    return yrs >= 2 ? `${ill.kind}, first diagnosed ${yrs} years earlier` : ill.kind;
  }
  if (person.accident?.severity === 'fatal') return 'an accident';
  if (person.age >= 85) return 'old age';
  /* Nothing recorded explains this death, so none is invented. */
  return null;
}

/* v676bm - ONE DEATH, ONE SENTENCE. The card that interrupts play and the
   line the record keeps were written by two hands, so the same death read
   "has died at 72 from stroke" on the card and "died at age 72 from stroke"
   in the diary. Both now come from here, so the words match by construction.
   The name leads, the relationship follows it the way an obituary sets it,
   and a death with no recorded cause says so instead of trailing off. */
export function deathSentence(person, roleLabel) {
  const recordName = [person?.firstName, person?.familyName].filter(Boolean).join(' ').trim();
  const name = recordName || String(person?.fullName || 'Someone close').trim();
  const label = String(roleLabel || '').trim().replace(/^your\s+/i, '').replace(/^(?:Ex-)+/i, 'Ex-');
  /* "Recruiter, Acme" reads "recruiter at Acme"; "Your mother" reads
     "mother". Weak18-E: lower-casing only the first letter read "your
     nada's Father" and "your ex-Brother-in-law". Kin and title words go
     lower case through the whole label; a person's name in a possessive
     ("Nada's father") and an employer's name keep their capitals. */
  const TITLE_WORDS = new Set(['ex','brother','sister','father','mother','son','daughter','husband','wife','spouse','partner','friend','colleague','manager','senior','former','university','peer','uncle','aunt','cousin','nephew','niece','grandson','granddaughter','grandfather','grandmother','acquaintance','family','neighbour','neighbor','boss','mentor','teacher','student','recruiter','in','law','live','stepfather','stepmother','stepson','stepdaughter']);
  const labelInSentence = s => s.split(/\s+/).map((w, i) => {
    if (/^[A-Za-z][a-z]+'s$/.test(w)) return w.charAt(0).toUpperCase() + w.slice(1); /* Nada's, even from a lower-case record */
    if (i > 0 && w === 'at') return w;
    return w.split('-').map(part => TITLE_WORDS.has(part.toLowerCase()) ? part.toLowerCase() : (i === 0 ? part.toLowerCase() : part)).join('-');
  }).join(' ');
  const words = label ? labelInSentence(label.replace(/^([^,]+), (.+)$/, '$1 at $2')) : '';
  const who = words ? `${name}, your ${words},` : name;
  const age = Number(person?.age);
  const at = Number.isFinite(age) && age >= 1 ? ` at ${Math.round(age)}` : '';
  /* COPD stays COPD and Alzheimer's keeps its name in the cause too. */
  const causeText = String(person?.deathCause || '').trim().split(/\s+/)
    .map(w => /^[A-Z]{2,}$/.test(w) || /^[A-Z][a-z]+'s$/.test(w) ? w : w.toLowerCase()).join(' ');
  const cause = causeText ? ` from ${causeText}` : '';
  return cause ? `${who} died${at}${cause}.` : `${who} died${at}. The cause is not known.`;
}

/* How hard a death lands, from the record: core family (parent, spouse,
   partner, child) 14-26 by affection — even an estranged parent is a real
   loss; kin and friends 4-14; everyone else on the record 1-6, so an
   acquaintance's death is sad news, not a bereavement. */
export function griefHitFor(person) {
  const aff = Math.max(0, Math.min(100, Number(person?.rel?.affection ?? 50) || 0));
  if (['father', 'mother', 'spouse', 'partner', 'child'].includes(person?.role)) return Math.round(14 + aff * 0.12);
  if (['sibling', 'grandchild', 'friend', 'in-law', 'uncle', 'aunt', 'cousin'].includes(person?.role)) return Math.round(4 + aff * 0.10);
  return Math.round(1 + aff * 0.05);
}

/* ONE ESTATE RECORD, BUILT AT THE DEATH BEFORE ANYTHING MOVES.
   Pools are de-overlapped first: personal savings exclude the fortune
   hold, estate-flagged home/car sit inside the fortune's other assets,
   and a named company is an in-kind line, never also cash. Charity and
   UK tax are struck once, on the whole gross (personal + sold company +
   named company + frozen fortune), allocated to each pool; the card
   prints this record and probate pays this record, on the due date
   printed here. Existing laws and shares are unchanged. */
export function buildEstateRecord(S, person) {
  const estateCountry = person.residenceCountry || S.country;
  const dueAbs = S.year * 12 + (S.month || 1) + 2;
  const dueYear = Math.floor((dueAbs - 1) / 12), dueMonth = ((dueAbs - 1) % 12) + 1;
  const ev = estateValue(S, person.id);
  const company = planNpcCompanies(S, person);
  const parts = [...(ev.parts || [])];
  for (const b of company.unallocated) {
    const v = company.soldValue && company.unallocated.length === 1 ? company.soldValue : null;
    parts.push({ kind: 'companySale', label: 'the sale of ' + b.name, amount: v ?? 0, bizId: b.id });
  }
  if (company.unallocated.length > 1) {
    /* Several sold companies: one combined part, so the column adds up. */
    const rest = parts.filter(x => x.kind !== 'companySale');
    rest.push({ kind: 'companySale', label: 'the sale of ' + company.unallocated.map(b => b.name).join(' and '), amount: company.soldValue });
    parts.splice(0, parts.length, ...rest);
  }
  const cashGross = ev.total + company.soldValue;
  const pcGross = cashGross + company.namedValue;
  const debts = ev.debts || 0;
  const debtsPaid = Math.min(debts, pcGross);
  /* Fortune settles only when this death leaves both parents gone. */
  const isParent = person.role === 'father' || person.role === 'mother';
  const otherParent = isParent ? S.people[person.role === 'father' ? S.relations.motherId : S.relations.fatherId] : null;
  /* An old save that never wrote the inherited flag still settles the
     fortune when this death is the one that leaves both parents gone;
     grandfathering is only for a death already over at load. */
  const fortuneSettles = isParent && !otherParent?.alive && S.familyFortune && !S.familyFortune.inherited;
  let fortuneGross = 0, fortunePreview = null;
  if (fortuneSettles) {
    fortunePreview = successionPreview(S, { deceasedId: person.id });
    if (fortunePreview) {
      const f = S.familyFortune;
      const passing = f.company ? (f.own?.parents || 0) + (f.own?.heirs || 0) + (f.own?.pool || 0) : 0;
      /* The fortune is kept in the player's money; the estate headline
         is in the dead person's money, so it is converted once here
         and the allocated charges are converted back for the freeze. */
      const fortuneGrossPlayer = fortunePreview.cashAssets + Math.round((f.companyLocal || 0) * passing / 100);
      fortuneGross = Math.round(convertCurrency(fortuneGrossPlayer, S.country, estateCountry, S.year));
    }
  }
  const totalGross = pcGross + fortuneGross;
  /* Phase A: the headline is the whole estate. Named companies, the
     family fortune and the home the spouse keeps were later sentences
     outside the headline figure, so the first number the player read
     was not the estate. wholeTotal counts all of it, and wholeParts
     adds up to it; estate.total stays the cash pool probate divides. */
  const homeToSpouseValue = Math.max(0, Math.round(Number(ev.homeToSpouse?.amount) || 0));
  const wholeTotal = totalGross + homeToSpouseValue;
  const wholeParts = [...parts];
  for (const e of company.entries) wholeParts.push({ kind: 'namedCompany', label: ((e.shareFraction ?? 1) < 1 ? Math.round((e.equity ?? 0) * 10) / 10 + '% of ' + e.biz.name : e.biz.name) + ', passing to ' + (e.heir.fullName || e.heir.firstName), amount: e.value });
  if (fortuneGross > 0) wholeParts.push({ kind: 'fortune', label: 'the family fortune', amount: fortuneGross });
  if (homeToSpouseValue > 0) wholeParts.push({ kind: 'homeToSpouse', label: ev.homeToSpouse.label + ', kept by ' + ev.homeToSpouse.spouseName, amount: homeToSpouseValue });
  const charityPct = Math.max(0, Math.min(33, Number(person.willPlan?.charityPct) || 0));
  /* Charity is struck on the whole gross, fortune included, like the
     tax. It used to stop at the personal and company pools, so a
     fortune escaped the will's charity share entirely. */
  const charity = Math.round(Math.max(0, totalGross - debtsPaid) * charityPct / 100);
  const spouseAlive = !!heirsOf(S, person.id)?.spouse;
  /* Weak9-D: the modelled schedule for the estate's country (estateShares
     owns it). A surviving spouse with no company or fortune passing is
     modelled as exempt, as most of these systems treat a spouse. */
  let tax = 0;
  if (company.entries.length || fortuneGross > 0 || !spouseAlive) {
    tax = estateTaxLocal(estateCountry, totalGross - debtsPaid - charity, S.year);
  }
  const fortuneCashEstate = fortunePreview
    ? Math.round(convertCurrency(fortunePreview.cashAssets || 0, S.country, estateCountry, S.year)) : 0;
  const fortuneTax = fortuneGross > 0 && totalGross > 0
    ? Math.min(fortuneCashEstate, Math.round(tax * fortuneGross / totalGross)) : 0;
  const fortuneCharity = fortuneGross > 0 && totalGross > 0
    ? Math.min(Math.max(0, fortuneCashEstate - fortuneTax), Math.round(charity * fortuneGross / totalGross)) : 0;
  const taxPC = tax - fortuneTax;
  const charityPC = charity - fortuneCharity;
  const chargesPC = charityPC + taxPC;
  /* Allocate the personal+company charges the way the company plan always
     has: cumulative rounding by value, the cash bearing the rest. */
  const rate = pcGross > 0 ? chargesPC / pcGross : 0;
  let assigned = 0, seen = 0;
  const companies = company.entries.map(x => {
    seen += x.value;
    const target = Math.round(seen * rate);
    const charge = target - assigned; assigned = target;
    return { id: x.biz.id, name: x.biz.name, heirId: x.heir.id, heirName: x.heir.fullName || x.heir.firstName, value: x.value, charge, equity: x.equity ?? x.biz.equityOwned ?? 100, shareFraction: x.shareFraction ?? 1, trust: !!x.trust };
  });
  const cashCharge = Math.max(0, chargesPC - assigned);
  const distributable = Math.max(0, cashGross - debtsPaid - cashCharge);
  const split = estateSettlement(S, person.id, { pool: distributable, chargesApplied: true });
  const fortune = fortuneSettles ? freezeSuccession(S, {
    tax: Math.round(convertCurrency(fortuneTax, estateCountry, S.country, S.year)),
    charity: Math.round(convertCurrency(fortuneCharity, estateCountry, S.country, S.year)),
    dueYear, dueMonth, deceasedId: person.id }) : null;
  const record = {
    ok: !!split.ok, reason: split.ok ? null : (split.reason || null),
    law: split.law || null, lawLabel: split.lawLabel || null,
    estate: {
      total: cashGross, wholeTotal, wholeParts, gross: totalGross, grossWithCompany: pcGross,
      debts, debtsPaid, debtsUnpaid: Math.max(0, debts - debtsPaid),
      net: distributable, parts, homeToSpouse: ev.homeToSpouse || null,
      country: estateCountry, personalSavings: ev.personalSavings || 0
    },
    charity, charityPct, estateTax: tax, tax, fortuneTax, fortuneCharity,
    distributable: split.ok ? distributable : 0,
    lines: split.ok ? split.lines : [],
    companies, companyPlan: { gross: pcGross, charity: charityPC, tax: taxPC, cashCharge, cashPool: Math.max(0, cashGross - cashCharge), charges: companies.map(c => c.charge) },
    fortune: fortune || null,
    disposition: split.ok ? 0 : distributable,
    dueYear, dueMonth, probateMonths: 2, deathYear: S.year, deathMonth: S.month
  };
  return record;
}
const ESTATE_ROLES = ['father', 'mother', 'spouse', 'partner', 'sibling', 'uncle', 'aunt', 'child', 'grandchild', 'grandfather', 'grandmother'];

export function handleNpcDeath(S, person) {
  if (!person || !person.alive) return;
  /* Tag the fortune hold before the death, so personal savings are read
     clean; then one estate record, before any company transfers or any
     asset folds into savings. */
  if (isFortuneParent(S, person) && S.familyFortune) syncParentHoldings(S, S.familyFortune);
  person.alive = false;
  /* A dead person's card must not read Health 78: death is recorded on
     the vitals too, whatever the cause. */
  if (person.vitals) person.vitals.health = 0;
  person.deathYear = S.year; person.deathMonth = S.month;
  const estateRecord = (ESTATE_ROLES.includes(person.role) || (Array.isArray(person.ownedBusinesses) ? person.ownedBusinesses : []).some(b => !b.dead))
    ? buildEstateRecord(S, person) : null;
  if (estateRecord) {
    person.estateRecord = estateRecord;
    if ((estateRecord.estate.parts || []).some(x => x.kind === 'home' || x.kind === 'car') || estateRecord.estate.homeToSpouse) person.estateHeld = true;
    /* Companies do NOT transfer at the death: the record names the
       shares and their charges, the companies stay on the dead record
       through the wait, and probate transfers them on the due date
       printed on the card, with the cash and the fortune. */
    /* Probate starts at the death, not when the card is answered: the
       due date printed on the card is the date it pays. */
    const pendingProbate = startProbate(S, { personId: person.id, estateCountry: estateRecord.estate.country, settlement: estateRecord, probateMonths: 2, dueYear: estateRecord.dueYear, dueMonth: estateRecord.dueMonth }, 'sell');
    /* No pending probate can only mean this estate was already settled
       on an old record; transfer now rather than strand the companies
       on a dead record with no probate left to pay them. */
    if (!pendingProbate && (estateRecord.companies.length || (Array.isArray(person.ownedBusinesses) ? person.ownedBusinesses : []).some(b => !b.dead))) {
      transferProbateCompanies(S, person, estateRecord);
    }
    /* The fortune hold was display only; it leaves the dead record so it
       cannot be counted again. The survivor's hold is re-synced whole. */
    if (person.fortuneHoldLocal) {
      person.career ??= {};
      person.career.savingsLocal = Math.max(0, (Number(person.career.savingsLocal) || 0) - person.fortuneHoldLocal);
      person.savingsLocal = person.career.savingsLocal;
      person.fortuneHoldLocal = 0;
    }
    if ((person.role === 'father' || person.role === 'mother') && S.familyFortune) syncParentHoldings(S, S.familyFortune);
  }
  foldParentAssets(S, person);
  person.deathYear = S.year;
  person.deathCause = npcDeathCause(S, person);

  /* Grief follows the bond, not the roster. Before this every death on the
     record cost the same flat -12 (parent/spouse/child -24) and +16 stress:
     a distant colleague, a landlord and a close friend landed identically,
     and in old age, when deaths cluster in the yearly tick, a handful of
     acquaintances could take happiness to 0 in one month. Now the hit is
     scaled by role and by the affection on the record. */
  const grief = griefHitFor(person);
  S.player.vitals.happiness = clamp(S.player.vitals.happiness - grief);
  S.player.vitals.stress = clamp(S.player.vitals.stress + Math.round(grief * 2 / 3));

  if (person.role === 'spouse') {
    // ONE widowhood writer (D5): close the couple record; the legacy lists
    // (incl. the widowed-spouse list, never the ex list) follow from it.
    // A widowed survivor's deferred mahr remainder is a debt on the estate,
    // settled from the estate — it is NOT re-charged to the survivor.
    const couple = getCoupleForSpouse(S, person.id);
    if (couple) {
      closeCouple(S, couple, 'widowed');
    } else {
      /* v2.9 — no live couple record: rebuild it from the legacy contract
         and close it properly (stage history + legacy status + contract). */
      closeMarriageWithoutCouple(S, person, 'widowed');
    }
  }

  /* A non-spouse partner's death ends the couple here, in the same
     death that closes their record: partnerId/engagement clear, the
     couple stage ends, status back to single — never widowhood, and
     never a dead partner still active (72-life hunt finding). */
  if (person.role !== 'spouse') closePartnerOnDeath(S, person);

  /* A parent's death: ONE settlement. The card prints these lines and
     probate pays these lines, to every heir named, after the wait. There
     is no second engine with its own shares. */
  if (person.role === 'father' || person.role === 'mother') {
    const otherParentId = person.role === 'father' ? S.relations.motherId : S.relations.fatherId;
    const otherParent = otherParentId ? S.people[otherParentId] : null;
    const livingSibs = S.relations.siblingIds.map(id => S.people[id]).filter(x => x && x.alive);
    const estateCountry = person.residenceCountry || S.country;
    const split = estateRecord;
    const playerLine = split?.ok ? split.lines.find(l => l.id === 'player') : null;
    const inheritedAmount = playerLine
      ? Math.round(convertCurrency(playerLine.amount, estateCountry, S.country, S.year)) : 0;
    /* The funeral is priced where the parent died and will be buried, not
       where the player happens to live, and the bill is split between the
       player and the living brothers and sisters. The siblings pay their
       shares out of their own savings at once, so the card can name who
       paid what; the player's share is converted into the player's money
       and the card prints both figures with their own currencies. */
    const funeralCountry = person.residenceCountry || S.country;
    const abroad = funeralCountry !== S.country;
    const flightCost = abroad ? Math.round(convertCurrency(650, 'usa', S.country, S.year)) : 0;
    const funeralTotalNative = Math.max(1,Math.round(eraLocalCost(getCountry(funeralCountry).monthlyBasket2026.rentStandard * 2.4, funeralCountry, S.year))); /* modelled funeral budget, never zero */
    const payerCount = 1 + livingSibs.length;
    const shareNative = Math.round(funeralTotalNative / payerCount);
    const funeralShare = Math.round(convertCurrency(shareNative, funeralCountry, S.country, S.year));
    const payers = livingSibs.map(sb => {
      sb.career ??= {};
      const inFuneralMoney = Math.round(convertCurrency(Math.max(0, Number(sb.career.savingsLocal) || 0), sb.residenceCountry || funeralCountry, funeralCountry, S.year));
      const paidNative = Math.min(shareNative, inFuneralMoney);
      if (paidNative > 0) sb.career.savingsLocal = Math.max(0, (Number(sb.career.savingsLocal) || 0) - convertCurrency(paidNative, funeralCountry, sb.residenceCountry || funeralCountry, S.year));
      return { id: sb.id, name: sb.firstName, shareNative, paidNative };
    });
    /* Who calls: a brother or sister who is there, else the surviving
       parent, else any living sibling. */
    const speaker = livingSibs.find(sb => sb.residenceCountry === funeralCountry)
      || (otherParent && otherParent.alive ? otherParent : null)
      || livingSibs[0] || null;
    const settlement = split;
    recordJournalCapped(S, `death_${person.id}`, [deathSentence(person, person.relationLabel || person.role)], 'milestone', 1);
    queueScene(S, buildBereavementScene(S, {
      personId: person.id, year: S.year, month: S.month,
      funeralShare, funeralShareNative: shareNative, funeralTotalNative, funeralCountry, payers, flightCost, abroad,
      country: S.country, inheritedAmount, estateCountry, settlement,
      settlementReason: split?.ok ? null : (split?.reason || null),
      dueYear: split?.dueYear, dueMonth: split?.dueMonth,
      probateMonths: 2,
      speakerId: speaker?.id || null,
      childhood: S.player.age < 18,
      fortuneSuccession: split?.fortune || successionPreview(S, { deceasedId: person.id })
    }), true);
  } else {
    /* v388 (design call, mine): a sentence, not a label in brackets. "Recruiter, X" reads "your recruiter at X".
       v676bm: the same builder the card uses, so the paper and the record word one death one way. */
    recordJournalCapped(S, `death_${person.id}`, [deathSentence(person, person.relationLabel || 'acquaintance')], 'milestone', 1);
    if (estateRecord && ((estateRecord.estate.wholeTotal ?? estateRecord.estate.total) > 0 || estateRecord.companies.length)) {
      const ec = estateRecord.estate.country;
      const money = v => formatMoney(v, ec);
      const bits = [];
      if ((estateRecord.estate.wholeTotal ?? estateRecord.estate.total) > 0) bits.push('the whole estate is ' + money(estateRecord.estate.wholeTotal ?? estateRecord.estate.total));
      if (estateRecord.estate.debtsPaid > 0) bits.push('debts of ' + money(estateRecord.estate.debtsPaid) + ' are paid first');
      if (estateRecord.charity > 0) bits.push(money(estateRecord.charity) + ' goes to charity');
      if (estateRecord.tax > 0) bits.push('inheritance tax of ' + money(estateRecord.tax) + ' comes off');
      for (const c of estateRecord.companies) bits.push((c.equity < 100 ? Math.round(c.equity * 10) / 10 + '% of ' + c.name : c.name) + ' passes to ' + c.heirName + ' at probate, worth about ' + aboutMoney(c.value, ec) + ', with an estate charge of ' + money(c.charge));
      if (estateRecord.ok && estateRecord.lines.length) bits.push('divided: ' + estateRecord.lines.map(l => l.name + ' ' + money(l.amount)).join(', '));
      if (!estateRecord.ok && estateRecord.disposition > 0) bits.push('no heir is recorded, so ' + money(estateRecord.disposition) + ' goes to charity and the state');
      bits.push('probate pays in ' + MONTH_NAMES[(estateRecord.dueMonth - 1) % 12] + ' ' + estateRecord.dueYear);
      recordJournal(S, person.fullName + '\u2019s estate: ' + bits.join('; ') + '.', 'inheritance');
    }
  }

  /* Children who lived with the parent who just died now live with
     you full time, when they are in your country: no child stays
     recorded in a dead parent's household, eating three nights in
     fourteen at yours. Abroad, their home is not guessed. */
  for (const cid of S.relations?.childIds || []) {
    const ch = S.people[cid];
    if (!ch?.alive || ch.householdWith !== person.id) continue;
    if (ch.residenceCountry !== S.country) continue;
    ch.householdWith = 'player';
    if (ch.custody) { ch.custody = { ...ch.custody, arrangement: 'player', playerNightsPer14: 14 }; }
    recordJournal(S, `${ch.firstName} now lives with you full time, after ${person.firstName}'s death.`, 'family');
  }

  /* An open stake in the dead man's shop is a claim on his estate, settled
     here in the same death that closes his record — never left for a
     follow-up scene that can no longer name a living uncle. */
  settleShopUncleEstate(S, person);

  /* Weak30-A: family money settles in the same death — a loan they owed
     you is paid from their savings or written off in plain words, a loan
     you owed them is owed to their estate, standing support stops, and a
     guarantee on them is called against their savings first. */
  settleFamilyMoneyOnDeath(S, person);
}

/* Helper wired cleanly onto S helper or imported directly */
S_attachSpouseDeathHelper();
function S_attachSpouseDeathHelper() {}

/* Pick a genuine, logical Domino Reaction Scene when player state warrants one (Adults 18+ ONLY for money asks!) */
export function maybePickDominoSoulScene(S) {
  if (!S || S.player.age < 19 || S.activeScene) return null;

  const netWorth = computeNetWorthLocal(S); // D12: one net-worth definition, shared with every other gate.
  const cObj = getCountry(S.country);
  const annualMidPay = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year);

  /* 1. Materialistic or Struggling Adult Sibling/Friend asks for help when Player is clearly prosperous */
  if (netWorth > annualMidPay * 0.8) {
    const askAmt = Math.round(Math.min(netWorth * 0.18, annualMidPay * 0.28));
    const candidates = [
      ...S.relations.siblingIds.map(id => S.people[id]),
      ...S.relations.friendIds.map(id => S.people[id])
    ].filter(p =>
      p && p.alive && p.age >= 21 &&
      p.rel.resentment < 60 &&
      !p.rel.promises.some(pr => pr.status === 'open') &&
      (!S.cooldowns[`ask_loan_${p.id}`] || S.turn >= S.cooldowns[`ask_loan_${p.id}`]) &&
      /* Phase 4: the ask must read the real situation — a wealthy
         sibling does not beg, and nobody asks a player who cannot help. */
      npcMoneyAskMakesSense(S, p, askAmt)
    );

    if (candidates.length && chance(S, 0.22)) {
      const asker = pick(S, candidates);
      if (askAmt > 0) {
        S.cooldowns[`ask_loan_${asker.id}`] = S.turn + (S.pacing === 'monthly' ? 48 : 4);
        const abroadContext = asker.residenceCountry !== S.country
          ? `calling from ${countryInSentence(asker.residenceCountry)}`
          : `over tea`;
        const purpose = asker.role === 'sibling'
          ? (asker.age < 29 ? 'covering marriage apartment deposits' : 'bridging a supplier gap in a small venture')
          : 'covering an urgent rent and deposit';

        return buildFamilyBackingScene(S,{personId:asker.id,amount:askAmt,country:S.country,year:S.year,purpose});
      }
    }
  }

  /* 2. Aging Parent Health / Homesickness Scene when Player lives abroad */
  const parentsAbroad = [S.relations.fatherId, S.relations.motherId]
    .map(id => id && S.people[id])
    .filter(p => p && p.alive && p.age >= 58 && p.residenceCountry !== S.country);

  if (parentsAbroad.length && chance(S, 0.20)) {
    const parent = pick(S, parentsAbroad);
    const key = `parent_abroad_care_${parent.id}_${Math.floor(S.year / 3)}`;
    if (!S.cooldowns[key] || S.turn >= S.cooldowns[key]) {
      S.cooldowns[key] = S.turn + (S.pacing === 'monthly' ? 36 : 3);
      const clinicUsd = 950;
      const clinicLocal = Math.round(convertCurrency(clinicUsd, 'usa', S.country, S.year));
      const tripLocal = Math.round(convertCurrency(1450, 'usa', S.country, S.year));

      return buildParentCareSupportScene(S,{key,personId:parent.id,amount:clinicLocal,country:S.country,year:S.year});
    }
  }

  /* 3. Grown Child Reaches Out (either thriving & grateful, or asking advice) */
  const grownKids = S.relations.childIds
    .map(id => S.people[id])
    .filter(c => c && c.alive && c.age >= 20);
  if (grownKids.length && chance(S, 0.18)) {
    const kid = pick(S, grownKids);
    const key = `grown_child_${kid.id}_${Math.floor(S.year / 3)}`;
    if (!S.cooldowns[key] || S.turn >= S.cooldowns[key]) {
      S.cooldowns[key] = S.turn + (S.pacing === 'monthly' ? 36 : 3);
      if (kid.rel.affection >= 65 && S.player.age >= 55) {
        const giftLocal = Math.round(eraLocalCost(cObj.monthlyBasket2026.foodAdult * 0.9, S.country, S.year));
        return buildGrownChildGiftScene(S,{key,personId:kid.id,amount:giftLocal,country:S.country,year:S.year});
      }
    }
  }

  return null;
}

/* Generate contextual, age-, role-, personality- and memory-aware dialogue for any NPC! */
export function generateContextualLine(S, person) {
  /* Phase 4: one reaction layer (npcReaction.js) decides what a person
     says, from traits, mind, memory, money, health and place. Silence
     when nothing real applies, as before. */
  return npcReactionLine(S, person, { kind: 'contextual' });
}

/* The line plus a trailing space, or nothing: for sentences that used to end
   with a generic quote. */
function ctxLead(S, p) { const l = generateContextualLine(S, p); return l ? l + ' ' : ''; }
function ctxTail(S, p) { const l = generateContextualLine(S, p); return l ? ' ' + l : ''; }

/* Direct Player-Initiated Interactions from the People Screen */
export function interactWithPerson(S, personId, action, opts = {}) {
  const p = S.people[personId];
  if (!p || !p.alive) return { ok: false, msg: 'Person unavailable.' };
  const ageGate = childActionGate(S, action === 'ask_for_help' ? 'ask_help' : action === 'financial_support' ? 'send_support' : action);
  if (!ageGate.ok) return { ok: false, msg: ageGate.reason };
  if(!canContactPerson(S,p))return{ok:false,msg:p.firstName+' is not accepting contact.'};
  /* Weak21-C: a minor grandchild is visited through their parent. */
  if (action === 'talk_visit') { const gate = grandchildAccessGate(S, p); if (!gate.ok) return gate; }

  /* v2.15 W3 — every relationship action costs social energy. Checked up
     front (a refusal in plain words, before anything happens); spent at
     the point in each branch where the interaction actually happens, so a
     gift you cannot afford or a referral you cannot get never costs you
     an evening. A scene that already charged the energy (ask-for-help)
     passes energyCharged and is never charged twice. */
  const energyCost = energyCostFor(`interact:${action}`, S, p);
  let energySpent = !!opts.energyCharged;
  const spendEnergy = () => { if (repeatKey) { if (!S.cooldowns) S.cooldowns = {}; S.cooldowns[repeatKey] = S.turn + 1; } if (!energySpent) { spendSocialEnergy(S, energyCost); energySpent = true; } };
  if (!opts.energyCharged) {
    const e = checkSocialEnergy(S, energyCost);
    if (!e.ok) return e;
  }

  const cObj = getCountry(S.country);
  const sameCountry = p.residenceCountry === S.country;
  /* gaps3-b: how long the silence was BEFORE this tap. noteSocialContact
     stamps today over it, so a check inside a branch would always read
     zero and never see the gap it is meant to check. */
  const contactGapBefore = p.rel?.lastContactUnknown ? 0 : driftGapMonths(S, p);
  const contactStampBefore = p.rel ? { turn: p.rel.lastContactTurn, year: p.rel.lastContactYear, month: p.rel.lastContactMonth, unknown: p.rel.lastContactUnknown } : null;
  noteSocialContact(S, p); /* v2.15 W3 — this is a real contact: it stops any drift. */

  /* No energy budget: time spent on one person is limited instead by a
     real once-per-month record, so repeating it earns nothing extra. It is
     marked only once the action really happens (see spendEnergy). */
  const repeatKey = ['talk_visit', 'family_meal', 'gift'].includes(action) ? `interact_${action}_${p.id}` : null;
  /* Repeating is allowed, but only the first time in a period earns the
     full reward. Later ones are plain time together with a small gain. */
  const repeated = !!(repeatKey && (S.cooldowns?.[repeatKey] || 0) > S.turn);
  if (repeated && action === 'gift') {
    return { ok: false, msg: `You already gave ${p.firstName} a gift this month.` };
  }
  if (repeated) {
    noteSocialContact(S, p);
    /* One small repeat gain a month, like repeatTalkReward: tapping
       the same button twenty times is not twenty afternoons. */
    if (!S.cooldowns) S.cooldowns = {};
    const repeatRewardKey = `interact_repeat_reward_${p.id}`;
    if ((S.cooldowns[repeatRewardKey] || 0) > S.turn) {
      return { ok: true, msg: `More time with ${p.firstName}. You have already caught up properly this month, so nothing more changes.` };
    }
    S.cooldowns[repeatRewardKey] = S.turn + 1;
    rememberDeed(S, p, 'visited', `More time together.`, { affection: 1 });
    return { ok: true, msg: `More time with ${p.firstName}. It is nice, but you already caught up this month, so little changes.` };
  }

  if (action === 'talk_visit') {
    spendEnergy(); /* v2.15 W3 */
    if (sameCountry) {
      rememberDeed(S, p, 'visited', `Spent quality time together in ${S.city}.`, {
        affection: 7, trust: 4, resentment: -5
      });
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 4);
      S.player.vitals.stress = clamp(S.player.vitals.stress - 4);
      const quote = generateContextualLine(S, p);
      recordJournal(S, `You spent the afternoon with ${p.fullName} (${p.relationLabel}).${quote ? ' ' + quote : ''}`, 'relationship');
      return { ok: true, msg: quote || `You spent the afternoon with ${p.firstName}.` };
    } else {
      rememberDeed(S, p, 'visited', `Had a long international call.`, { affection: 5, trust: 2, resentment: -2 });
      S.player.vitals.happiness = clamp(S.player.vitals.happiness + 2);
      const quote = generateContextualLine(S, p);
      recordJournal(S, `You called ${p.fullName} in ${countryInSentence(p.residenceCountry)}.${quote ? ' ' + quote : ''}`, 'relationship');
      return { ok: true, msg: quote || `You called ${p.firstName}.` };
    }
  }

  if (action === 'gift') {
    if (S.player.age < 16) return { ok: false, msg: 'Wait until you earn pocket money.' };
    const giftCost = eraLocalCost(cObj.monthlyBasket2026.foodAdult * 0.45, S.country, S.year);
    if (S.money.cash < giftCost) return { ok: false, msg: `Need ${formatMoney(giftCost, S.country)} for a thoughtful gift.` };
    spendEnergy(); /* v2.15 W3 */
    walletMove(S, -giftCost, `Thoughtful gift for ${p.fullName}`, 'family');
    const affBoost = p.traits.materialism >= 65 ? 13 : 9;
    rememberDeed(S, p, 'gift', `Brought a thoughtful gift (${formatMoney(giftCost, S.country)}).`, {
      affection: affBoost, respect: 5, resentment: -10
    });
    recordJournal(S, `You surprised ${p.fullName} with a gift (${formatMoney(giftCost, S.country)}). Their face lit up.`, 'relationship');
    return { ok: true, msg: npcReactionLine(S, p, { kind: 'gift' }) || `Gifted ${p.firstName}!` };
  }

  if (action === 'financial_support') {
    if (S.player.age < 18) return { ok: false, msg: 'Adults only.' };
    if (oncePerTurn(S, `support_sent_${p.id}`)) return { ok: false, msg: `You already sent ${p.firstName} support this month.` };
    const supportAmt = supportAmountLocal(S);
    if (S.money.cash < supportAmt) return { ok: false, msg: `Need ${formatMoney(supportAmt, S.country)} in cash.` };
    /* Weak21-C: a grown child earning well refuses a monthly allowance
       from a parent. The money is not taken, and the words are theirs. */
    if (p.role === 'child' && p.age >= 25
      && (Number(p.career?.monthlyIncomeNative) || 0) >= supportAmt * 3
      && (Number(p.career?.savingsLocal) || 0) >= supportAmt * 12) {
      return { ok: false, msg: `${p.firstName} refused the support: they earn their own living now, and a monthly allowance from you would sit wrong. A gift is another matter.` };
    }
    spendEnergy(); /* v2.15 W3 */
    walletMove(S, -supportAmt, `Financial support sent to ${p.fullName}`, 'family');
    p.career.savingsLocal += Math.round(convertCurrency(supportAmt, S.country, p.residenceCountry, S.year));
    /* The warmth diminishes within the year: support is help, not a
       monthly affection purchase (weak21-C). */
    const scale = supportGainScale(S, p);
    rememberDeed(S, p, 'helped_money', `Supported them with ${formatMoney(supportAmt, S.country)}.`, {
      affection: Math.round(14 * scale), respect: Math.round(14 * scale),
      trust: Math.round(12 * scale), resentment: -Math.round(18 * scale), weight: 2
    });
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 5);
    recordJournal(S, `You gave ${formatMoney(supportAmt, S.country)} to support ${p.fullName}.`, 'relationship');
    return { ok: true, msg: npcReactionLine(S, p, { kind: 'helped', amount: supportAmt }) || `Sent ${formatMoney(supportAmt, S.country)} to ${p.firstName}.` };
  }

  if (action === 'ask_for_help') {
    if (S.player.age < 18) return { ok: false, msg: 'Your household already covers your childhood needs.' };
    /* Weak19-B farm closed: an adult child could be drained every month
       for ever (16,500 EGP a month in the probe, no need, no memory).
       Money help from anyone but a parent is emergency help: one grant
       per person per year, and a grown child asked by a parent holding
       more cash than the ask itself says so and keeps their savings. */
    const isParentAsk = p.id === S.relations?.fatherId || p.id === S.relations?.motherId;
    if (!isParentAsk && p.lastHelpGrantYear != null) {
      const monthsSince = (S.year - p.lastHelpGrantYear) * 12 + ((S.month || 1) - (p.lastHelpGrantMonth || 1));
      if (monthsSince < 12) return { ok: false, msg: `${p.firstName} already helped you with money ${monthsSince <= 0 ? 'this month' : monthsSince === 1 ? 'last month' : monthsSince + ' months ago'}. Asking again so soon would strain it; a year between money asks is the family rule.` };
    }
    if (oncePerTurn(S, `ask_help_${isParentAsk ? 'parents' : p.id}`)) return { ok: false, msg: `You already asked ${p.firstName} for help this month.` };
    /* A parent is one half of one household: asking mother or father reads
       the same decision, with the same reason. Never opposite answers. */
    if (p.id === S.relations?.fatherId || p.id === S.relations?.motherId) { spendEnergy(); return askParentsHousehold(S, p, { amountLocal: opts.amountLocal, purpose: opts.purpose, rememberDeed }); }
    if (p.age < 22) return { ok: false, msg: `${p.firstName} is too young to support you financially.` };
    const theirSavingsInPlayerCurr = convertCurrency(p.career.savingsLocal || 0, p.residenceCountry, S.country, S.year);
    const askTarget = eraLocalCost(cObj.monthlyBasket2026.rentStandard * 1.5, S.country, S.year);
    if (p.role === 'child' && S.money.cash > askTarget) {
      return { ok: false, msg: `${p.firstName} looked at your cash (${formatMoney(S.money.cash, S.country)}) and said no: you are holding more than the ${formatMoney(askTarget, S.country)} you are asking for. Ask when you actually need it.` };
    }

    if (theirSavingsInPlayerCurr < askTarget * 0.5) {
      return { ok: false, msg: `${p.firstName} genuinely doesn’t have spare savings right now.` };
    }
    spendEnergy(); /* v2.15 W3 — the ask itself costs the evening, granted or refused. */
    const willingness = (p.rel.affection * 0.45) + (p.rel.trust * 0.35) + (p.traits.warmth * 0.25) - (p.rel.resentment * 0.6) - (p.traits.materialism * 0.2);
    if (willingness >= 45) {
      const granted = Math.round(Math.min(askTarget, theirSavingsInPlayerCurr * 0.35));
      p.career.savingsLocal = Math.max(0, p.career.savingsLocal - Math.round(convertCurrency(granted, S.country, p.residenceCountry, S.year)));
      walletMove(S, granted, `Emergency support from ${p.fullName}`, 'family');
      p.lastHelpGrantYear = S.year; p.lastHelpGrantMonth = S.month || 1;
      p.rel.trust = clamp(p.rel.trust - 4);
      rememberDeed(S, p, 'supported_crisis', `Stepped up and gave you ${formatMoney(granted, S.country)}.`, { affection: 3 });
      recordJournal(S, `${p.fullName} stepped in and helped you with ${formatMoney(granted, S.country)} from their own savings.`, 'relationship');
      return { ok: true, msg: `${p.firstName} helped you with ${formatMoney(granted, S.country)}. ${npcReactionLine(S, p, { kind: 'helped', amount: granted })}` };
    } else {
      p.rel.respect = clamp(p.rel.respect - 6);
      recordJournal(S, `You asked ${p.fullName} for financial help, and they turned you down flat.`, 'relationship');
      return { ok: false, msg: `${p.firstName} refused to lend you money. ${npcReactionLine(S, p, { kind: 'declined' })}` };
    }
  }

  if (action === 'reconcile') {
    if (p.rel.resentment <= 10) return { ok: false, msg: 'There is no bad blood to clear.' };
    if (oncePerTurn(S, `reconcile_${p.id}`)) return { ok: false, msg: `You already cleared the air with ${p.firstName} this month. Let it settle.` };
    spendEnergy(); /* v2.15 W3 */
    p.rel.resentment = clamp(p.rel.resentment - 22);
    p.rel.trust = clamp(p.rel.trust + 6);
    p.rel.affection = clamp(p.rel.affection + 6);
    S.player.vitals.pride = S.player.traits.pride;
    recordJournal(S, `You swallowed your pride and had an honest conversation with ${p.fullName}. Much of the tension eased.`, 'relationship');
    return { ok: true, msg: npcReactionLine(S, p, { kind: 'apology' }) || `Cleared the air with ${p.firstName}.` };
  }

  if (action === 'wasta_referral') {
    if (S.player.age < 18) return { ok: false, msg: 'Wait until adulthood.' };
    if (p.age < 24 || p.career.monthlyIncomeNative <= 0) {
      return { ok: false, msg: `${p.firstName} isn’t in a senior position to refer you right now.` };
    }
    const cdKey = `wasta_ask_${p.id}_${S.year}`;
    if (S.cooldowns[cdKey]) return { ok: false, msg: `Already asked ${p.firstName} for a career referral this year.` };
    /* gaps3-b: a referral is a favour from a live contact, not a name on
       an old list. A year of silence means call or visit first; the ask
       itself does not count as catching up. A refused ask (silence, weak
       trust) does not burn the year's one ask. */
    if (contactGapBefore >= 12) {
      /* The refused ask was not a catch-up: put the silence back, so a
         second tap does not read as fresh contact. */
      if (contactStampBefore) { p.rel.lastContactTurn = contactStampBefore.turn; p.rel.lastContactYear = contactStampBefore.year; p.rel.lastContactMonth = contactStampBefore.month; p.rel.lastContactUnknown = contactStampBefore.unknown; }
      return { ok: false, msg: `You have not spoken to ${p.firstName} in ${quietSpan(contactGapBefore)}. Call or visit first, then ask for a referral.` };
    }
    if (p.rel.respect + p.rel.trust < 108 || p.rel.resentment >= 35) {
      return { ok: false, msg: `Build stronger trust & respect with ${p.firstName} before asking them to vouch for you professionally.` };
    }
    S.cooldowns[cdKey] = 999999;
    spendEnergy(); /* v2.15 W3 */
    if (!S.skills) S.skills = { charisma: 45, financialIq: 42, fitness: 50, creativity: 44, wasta: 35 };
    S.skills.wasta = clamp(S.skills.wasta + 10);
    if (S.career.employed && S.career.job && p.residenceCountry === S.country) {
      S.career.job.monthlyGross = Math.round(S.career.job.monthlyGross * 1.09);
      S.career.job.performance = clamp(S.career.job.performance + 8);
      rememberDeed(S, p, 'supported_crisis', `Vouched for your work to senior contacts.`, { respect: 4 });
      recordJournal(S, `${p.fullName} put in a strong personal word for you with industry decision-makers, lifting your compensation by 9%.`, 'career');
      return { ok: true, msg: `${p.firstName} vouched for you (+9% pay & +Wasta)!` };
    }
    recordJournal(S, `${p.fullName} introduced you to hiring managers in ${p.city} (+10 Wasta network).`, 'career');
    return { ok: true, msg: `${p.firstName} opened doors for you (+10 Wasta)!` };
  }

  if (action === 'family_meal') {
    const mealCost = S.player.age < 18 ? 0 : eraLocalCost(cObj.monthlyBasket2026.foodAdult * 0.25, S.country, S.year);
    if (mealCost > 0 && S.money.cash < mealCost) return { ok: false, msg: `Need ${formatMoney(mealCost, S.country)} to host lunch.` };
    spendEnergy(); /* v2.15 W3 */
    if (mealCost > 0) walletMove(S, -mealCost, `Hosted the weekly family lunch with ${p.firstName}`, 'family');
    rememberDeed(S, p, 'visited', `Hosted a warm family table.`, { affection: 10, trust: 7, resentment: -9 });
    S.player.vitals.happiness = clamp(S.player.vitals.happiness + 6);
    S.player.vitals.stress = clamp(S.player.vitals.stress - 6);
    recordJournal(S, `Gathered around a long family meal with ${p.fullName}, laughter and home cooking melted the week’s stress.`, 'family');
    return { ok: true, msg: `Warm family meal with ${p.firstName}!` };
  }

  if (action === 'mentor_child') {
    if (p.role !== 'child' || p.age < 5) return { ok: false, msg: 'Available for children aged 5+.' };
    const cdKey = `mentor_${p.id}_${S.year}`;
    if (S.cooldowns[cdKey]) return { ok: false, msg: `Already mentored ${p.firstName} intensively this year.` };
    S.cooldowns[cdKey] = 999999;
    spendEnergy(); /* v2.15 W3 */
    p.vitals.smarts = clamp(p.vitals.smarts + 6);
    p.traits.ambition = clamp(p.traits.ambition + 5);
    rememberDeed(S, p, 'proud_moment', `Sat patiently mentoring their studies & character.`, { affection: 9, respect: 10, trust: 8 });
    recordJournal(S, `Spent dedicated evenings coaching ${p.firstName} through books and life lessons (+6 child smarts).`, 'family');
    return { ok: true, msg: `Mentored ${p.firstName} (+6 Smarts & +Respect)!` };
  }

  return { ok: false, msg: 'Unknown interaction.' };
}

/* ============================================================================
   v2.12 W5 — Circle verbs (item 6). The audit counted ONE verb on this
   screen (npc-interact, 61x). These five are DISTINCT data-actions, and
   every one moves a number, moves money, or opens a scene with choices.
   "Voice" here is text dialogue with personality (generateContextualLine) —
   never audio/TTS. Time cost is a once-per-turn limit per person: a call or
   a visit is an evening spent, not something you can spam for free affection.
   ========================================================================== */

/* Once-per-turn guard: returns true if this verb was already used on this
   person this turn (and marks it used otherwise). */
/* A second talk in the same month still counts, but only a little: one short catch-up (+1 affection) per person per month, then nothing more. Gifts and favours stay once-a-month because they cost money or favours. */
function repeatTalkReward(S, p) {
  if (!S.cooldowns) S.cooldowns = {};
  const k = `talk_repeat_${p.id}`;
  if ((S.cooldowns[k] || 0) > S.turn) { recordJournal(S, `You and ${p.firstName} have talked plenty this month. Nothing more to add until next month.`, 'relationship'); return; }
  S.cooldowns[k] = S.turn + 1;
  rememberDeed(S, p, 'visited', `A short catch-up, on top of this month's long talk.`, { affection: 1 });
  recordJournal(S, `You caught up with ${p.fullName} again, briefly. It helped a little (+1 closeness, the cap for this month).`, 'relationship');
}
function oncePerTurn(S, key) {
  if (!S.cooldowns) S.cooldowns = {};
  if ((S.cooldowns[key] || 0) > S.turn) return true;
  S.cooldowns[key] = S.turn + 1;
  return false;
}

/* Travel cost of going to see someone in person. Same city is free; another
   city in the same country is a bus/train fare; abroad is a short flight
   (modelled fare — the game has no per-route airfare table to read). */
/* v223 S5 - A COUNTRY IN A SENTENCE TAKES ITS ARTICLE. The journal printed "moved to another city in United Kingdom" and
   "You moved abroad to United States". v676ao - the article is a field on the country record now
   (src/data/countries.js), read through countryNameInSentence, so a name printed mid-sentence reads it from the same
   place everywhere instead of a list of names kept in this file. This name stays for the person lines that already call it. */
export function countryInSentence(countryId) {
  return countryNameInSentence(countryId);
}

export function visitTripCostLocal(S, p) {
  const cObj = getCountry(S.country);
  if (!p || p.residenceCountry !== S.country) {
    return { cost: Math.round(convertCurrency(110, 'usa', S.country, S.year)), kind: 'abroad' };
  }
  if ((p.city || S.city) === S.city) return { cost: 0, kind: 'same-city' };
  return { cost: Math.max(5, Math.round(eraLocalCost(cObj.monthlyBasket2026.transport * 0.3, S.country, S.year))), kind: 'other-city' };
}

/* A quick phone call: small affection/trust move, the person answers in
   their own words, and the player hears it. Small time cost (once/turn). */
export function callPerson(S, personId) {
  const p = S.people[personId];
  if (!p || !p.alive) return { ok: false, msg: 'Person unavailable.' };
  const ageGate = childActionGate(S, 'call');
  if (!ageGate.ok) return { ok: false, msg: ageGate.reason };
  if(!canContactPerson(S,p))return{ok:false,msg:p.firstName+' is not accepting contact.'};
  if (p.age < 4) return { ok: false, msg: `${p.firstName} is too young to talk on the phone.` };
  /* v2.15 W3 — a call costs 1 social energy. Checked before the
     once-per-turn mark, and spent only after it, so a refused call never
     burns the month's call. */
  const callCost = energyCostFor('call', S, p);
  const e = checkSocialEnergy(S, callCost);
  if (!e.ok) return e;
  if (oncePerTurn(S, `call_${p.id}`)) return { ok: false, msg: `You already called ${p.firstName} this month.` };
  /* A call that ends a silence is the same act as answering the drift
     notice, so it gets the notice's effect and its words: one call, one
     price, whichever door the player came through. Read the silence before
     noteSocialContact stamps the contact and resets the clock. */
  const wasDrifting = !!p.rel && (p.rel.driftState === 'drifting' || p.rel.driftState === 'noticed');
  const driftSpan = wasDrifting ? quietSpan(driftGapMonths(S, p)) : '';
  spendSocialEnergy(S, callCost);
  noteSocialContact(S, p); /* v2.15 W3 — this is a real contact: it stops any drift. */
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 2);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 1);
  if (wasDrifting) {
    markReconnected(S, p, driftSpan);
    return { ok: true, msg: `You reached out to ${p.firstName}. The friendship is alive again.` };
  }
  rememberDeed(S, p, 'called', `A long phone call, just to catch up.`, { affection: 4, trust: 2, resentment: -2 });
  const quote = generateContextualLine(S, p);
  recordJournal(S, `You called ${p.fullName}${p.residenceCountry !== S.country ? ` in ${countryInSentence(p.residenceCountry)}` : ''}.${quote ? ' ' + quote : ''}`, 'relationship');
  return { ok: true, msg: quote || `You called ${p.firstName}.` };
}

/* An in-person visit: a bigger affection move than a call. Costs the trip
   when the person is in another city or country. */
export function visitPerson(S, personId) {
  const p = S.people[personId];
  if (!p || !p.alive) return { ok: false, msg: 'Person unavailable.' };
  const ageGate = childActionGate(S, 'visit');
  if (!ageGate.ok) return { ok: false, msg: ageGate.reason };
  if(!canContactPerson(S,p))return{ok:false,msg:p.firstName+' is not accepting contact.'};
  /* v2.15 W3 — a visit costs 3 social energy. Checked before the
     once-per-turn mark and spent only once the trip is affordable, so a
     refused visit never burns energy or the month's visit. */
  const visitCost = energyCostFor('visit', S, p);
  const ve = checkSocialEnergy(S, visitCost);
  if (!ve.ok) return ve;
  if (oncePerTurn(S, `visit_${p.id}`)) return { ok: false, msg: `You already visited ${p.firstName} this month.` };
  const trip = visitTripCostLocal(S, p);
  if (trip.cost > 0 && S.money.cash < trip.cost) {
    S.cooldowns[`visit_${p.id}`] = S.turn; // don't burn the month's visit on a failed trip
    return { ok: false, msg: `Visiting ${p.firstName} in ${p.city} costs ${formatMoney(trip.cost, S.country)} for the trip. ${cashHoldWords(S.money.cash, S.country, true)}.` };
  }
  /* A visit that ends a silence is the same act as answering the drift notice,
     in person: same deed, same numbers, visit words. Read the silence before
     noteSocialContact stamps the contact and resets the clock. */
  const wasDrifting = !!p.rel && (p.rel.driftState === 'drifting' || p.rel.driftState === 'noticed');
  const driftSpan = wasDrifting ? quietSpan(driftGapMonths(S, p)) : '';
  spendSocialEnergy(S, visitCost);
  if (trip.cost > 0) walletMove(S, -trip.cost, `Trip to visit ${p.fullName} in ${p.city}`, 'family');
  noteSocialContact(S, p); /* v2.15 W3 — this is a real contact: it stops any drift. */
  S.player.vitals.happiness = clamp(S.player.vitals.happiness + 5);
  S.player.vitals.stress = clamp(S.player.vitals.stress - 5);
  if (wasDrifting) {
    markReconnected(S, p, driftSpan, 'visit');
    return { ok: true, msg: `You reached out to ${p.firstName}. The friendship is alive again.` };
  }
  rememberDeed(S, p, 'visited', `Spent real time together in ${p.city}.`, { affection: 9, trust: 5, resentment: -5 });
  const quote = generateContextualLine(S, p);
  recordJournal(S, `You visited ${p.fullName} in ${p.city}${trip.cost > 0 ? ` (${formatMoney(trip.cost, S.country)} for the trip)` : ''}.${quote ? ' ' + quote : ''}`, 'relationship');
  return { ok: true, msg: quote || `You visited ${p.firstName}.` };
}

/* Real shop items that make sensible gifts: era-correct, in the giftable
   categories of the shop catalogue, $5–$200. Every gift below is one of
   these rows — never an invented item. */
const GIFT_CATEGORIES = new Set(['jewelry', 'watch', 'fashion', 'luxury']);
export function giftableShopItems(S) {
  return SHOP_MEGA_CATALOG
    .filter(i => GIFT_CATEGORIES.has(i.category) && typeof i.yearFrom === 'number' && shopAvailableIn(i, S.year)
      && i.priceUsd2026 >= 5 && i.priceUsd2026 <= 200)
    .map(i => ({ ...i, priceLocal: Math.max(5, Math.round(convertCurrency(i.priceUsd2026, 'usa', S.country, S.year))) }))
    .sort((a, b) => a.priceLocal - b.priceLocal);
}
/* Send Support: the amount on the button is the amount charged. */
export function supportAmountLocal(S) {
  return eraLocalCost(getCountry(S.country).monthlyBasket2026.rentModest, S.country, S.year);
}
export function cashGiftAmountLocal(S) {
  return eraLocalCost(getCountry(S.country).monthlyBasket2026.foodAdult * 0.45, S.country, S.year);
}
function giftAffection(itemPriceUsd, p) {
  return 8 + Math.min(8, Math.round(itemPriceUsd / 25)) + (p.traits.materialism >= 65 ? 4 : 0);
}

/* Give a gift: opens a scene — pick a real shop item (cheap / mid / dearest
   you can afford), give cash instead, or just warm words for free. */
export function openGiftScene(S, personId, rebuild = false) {
  const p = S.people[personId];
  if (!p || !p.alive) return { ok: false, msg: 'Person unavailable.' };
  if(!canContactPerson(S,p))return{ok:false,msg:p.firstName+' is not accepting contact.'};
  if (S.player.age < 16) return { ok: false, msg: 'Wait until you are 16 and earning pocket money.' };
  if (!rebuild && S.activeScene) return { ok: false, msg: 'Finish the open moment first.' };
  const affordable = giftableShopItems(S).filter(i => i.priceLocal <= S.money.cash);
  const cashAmt = cashGiftAmountLocal(S);
  const spread = affordable.length
    ? [affordable[0], affordable[Math.floor(affordable.length / 2)], affordable[affordable.length - 1]]
        .filter((it, idx, arr) => it && arr.findIndex(x => x.id === it.id) === idx)
    : [];
  /* v2.15 W3 — a gift costs 2 social energy. Checked here, spent in the
     choice effect (the giving itself), so opening the scene and changing
     your mind never costs anything. */
  const giftEnergy = checkSocialEnergy(S, energyCostFor('gift', S, p));
  if (!giftEnergy.ok) return giftEnergy;
  const monthTag = `${S.year}-${String(S.month || 1).padStart(2, '0')}`;
  const scene = {
    key: `gift_${p.id}_${S.turn}`,
    baseId: `npc_gift_${p.id}`,
    maxPerLife: 99,
    category: 'relationship',
    speakerId: p.id,
    title: `A gift for ${p.firstName} (${monthTag})`,
    text: `You want to give ${p.fullName} something. ${ctxLead(S, p)}What do you choose?`,
    choices: [
      ...spread.map(item => ({
        label: `Buy the ${item.brand} ${item.name}, ${formatMoney(item.priceLocal, S.country)}`,
        effect: (st) => {
          /* v2.15 W3 — the giving costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `gift_${p.id}`)) { recordJournal(st, `You already gave ${p.firstName} a gift ${st.pacing === 'yearly' ? 'this year' : 'this month'}. Nothing was bought, and you were not charged.`, 'relationship'); return; }
          noteSocialContact(st, p);
          walletMove(st, -item.priceLocal, `Gift for ${p.fullName}: ${item.brand} ${item.name}`, 'family');
          rememberDeed(st, p, 'gift', `Gave a ${item.brand} ${item.name} (${formatMoney(item.priceLocal, S.country)}).`, {
            affection: giftAffection(item.priceUsd2026, p), respect: 5, resentment: -10
          });
          recordJournal(st, `You surprised ${p.fullName} with a ${item.brand} ${item.name} (${formatMoney(item.priceLocal, S.country)}). Their face lit up.`, 'relationship');
        }
      })),
      ...(S.money.cash >= cashAmt ? [{
        label: `Give ${formatMoney(cashAmt, S.country)} in cash instead`,
        effect: (st) => {
          /* v2.15 W3 — the giving costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `gift_${p.id}`)) { recordJournal(st, `You already gave ${p.firstName} a gift ${st.pacing === 'yearly' ? 'this year' : 'this month'}. Nothing was bought, and you were not charged.`, 'relationship'); return; }
          noteSocialContact(st, p);
          walletMove(st, -cashAmt, `Cash gift for ${p.fullName}`, 'family');
          p.career.savingsLocal += Math.round(convertCurrency(cashAmt, S.country, p.residenceCountry, S.year));
          rememberDeed(st, p, 'gift', `Gave ${formatMoney(cashAmt, S.country)} in cash.`, {
            affection: p.traits.materialism >= 65 ? 13 : 9, respect: 5, resentment: -10
          });
          recordJournal(st, `You pressed ${formatMoney(cashAmt, S.country)} into ${p.firstName}'s hand as a gift.`, 'relationship');
        }
      }] : []),
      {
        label: 'Just warm words, free, and honest',
        effect: (st) => {
          /* v2.15 W3 — warm words cost no money, but the evening still costs 2 social energy, and it is a real contact. */
          if (oncePerTurn(st, `gift_${p.id}`)) { recordJournal(st, `You already gave ${p.firstName} a gift ${st.pacing === 'yearly' ? 'this year' : 'this month'}. Nothing was bought, and you were not charged.`, 'relationship'); return; }
          noteSocialContact(st, p);
          rememberDeed(st, p, 'gift', `Warm words, no money spent.`, { affection: 2, trust: 2 });
          recordJournal(st, `You told ${p.fullName} plainly what they mean to you. No gift, just the words.`, 'relationship');
        }
      }
    ]
  };
  if (rebuild) return scene;
  if (!queueScene(S, scene)) return { ok: false, msg: 'Finish the open moment first.' };
  return { ok: true, msg: `Choose a gift for ${p.firstName}.` };
}

/* Ask for help: money or advice, in one scene. Money reuses the existing
   ask-for-help rule (their savings, your relationship); a refusal says why,
   in the journal, in plain words. Advice is free but needs goodwill. */
export function openAskHelpScene(S, personId, rebuild = false) {
  const p = S.people[personId];
  if (!p || !p.alive) return { ok: false, msg: 'Person unavailable.' };
  if(!canContactPerson(S,p))return{ok:false,msg:p.firstName+' is not accepting contact.'};
  if (S.player.age < 18) return { ok: false, msg: 'Your household already covers your needs until adulthood.' };
  if (p.age < 22) return { ok: false, msg: `${p.firstName} is too young to help you out.` };
  if (!rebuild && S.activeScene) return { ok: false, msg: 'Finish the open moment first.' };
  /* v2.15 W3 — asking for help costs 4 social energy. Checked here,
     spent in the choice effect (the asking itself); "never mind" costs
     nothing, because you never asked. */
  const helpEnergy = checkSocialEnergy(S, energyCostFor('askHelp', S, p));
  if (!helpEnergy.ok) return helpEnergy;
  const monthTag = `${S.year}-${String(S.month || 1).padStart(2, '0')}`;
  const adviceLine = npcReactionLine(S, p, { kind: 'advice' });
  const isParent = p.id === S.relations?.fatherId || p.id === S.relations?.motherId;
  const preview = isParent ? askPreview(S, p) : null;
  const askMoney = (amountLocal) => (st) => {
    if (isParent && !(Number(amountLocal) > 0)) {
      recordJournal(st, 'Enter an amount above 0, or pick one of the three amounts. Nothing was asked.', 'relationship');
      return;
    }
    if (oncePerTurn(st, `askHelp_${p.id}`)) { recordJournal(st, `You already asked ${p.firstName} for help ${st.pacing === 'yearly' ? 'this year' : 'this month'}, so asking again now changes nothing. Nothing was spent.`, 'relationship'); return; }
    noteSocialContact(st, p);
    const r = interactWithPerson(st, personId, 'ask_for_help', { energyCharged: true, amountLocal });
    if (!r.ok) recordJournal(st, `${p.firstName} could not help with money: ${r.msg}`, 'relationship');
    else if (r.alreadyDecided) recordJournal(st, r.msg, 'relationship');
  };
  const moneyChoices = isParent
    ? [
        ...preview.quickPicks.map((pick, i) => ({
          label: i === 0
            ? `Ask your parents for money (mother and father decide together): ${pick.label.toLowerCase()}, ${formatMoney(pick.amount, S.country)}`
            : `${pick.label}: ${formatMoney(pick.amount, S.country)}`,
          effect: askMoney(pick.amount),
        })),
        { label: 'Ask for another amount', effect: (st) => askMoney(Number(st._sceneAmountInput))(st) },
      ]
    : [{ label: 'Ask for money from their savings', effect: askMoney(undefined) }];
  const scene = {
    key: `askhelp_${p.id}_${S.turn}`,
    baseId: `npc_ask_help_${p.id}`,
    maxPerLife: 99,
    category: 'relationship',
    speakerId: p.id,
    title: `Ask ${p.firstName} for help (${monthTag})`,
    text: isParent
      ? `You need ${p.firstName}'s help. ${ctxLead(S, p)}How much do you ask for?`
      : `You need ${p.firstName}'s help. ${ctxLead(S, p)}What do you ask for?`,
    ...(isParent ? { amountInput: { id: 'scene-amount-input', label: 'Another amount' } } : {}),
    choices: [
      ...moneyChoices,
      {
        label: 'Ask for advice, not money',
        effect: (st) => {
          if (oncePerTurn(st, `askHelp_${p.id}`)) { recordJournal(st, `You already asked ${p.firstName} for help ${st.pacing === 'yearly' ? 'this year' : 'this month'}, so asking again now changes nothing. Nothing was spent.`, 'relationship'); return; }
          noteSocialContact(st, p);
          if (p.rel.resentment >= 60) {
            recordJournal(st, `You asked ${p.firstName} for advice, but they are too angry with you right now to help (resentment is high. Clear the air first).`, 'relationship');
            return;
          }
          st.player.vitals.smarts = clamp(st.player.vitals.smarts + 3);
          p.rel.trust = clamp(p.rel.trust + 2);
          recordJournal(st, `You asked ${p.firstName} for advice. They said: ${adviceLine} (+3 Smarts).`, 'relationship');
        }
      },
      {
        label: 'Never mind, handle it alone',
        effect: (st) => {
          recordJournal(st, `You almost asked ${p.firstName} for help, then decided to handle it alone.`, 'relationship');
        }
      }
    ]
  };
  if (rebuild) return scene;
  if (!queueScene(S, scene)) return { ok: false, msg: 'Finish the open moment first.' };
  return { ok: true, msg: isParent ? 'How much do you ask for?' : `What do you ask ${p.firstName} for?` };
}

/* A real conversation: a scene whose choices come from who this person is —
   their job, their place in the family, your history together. Not a card
   that just opens the person card again. */
export function openConversationScene(S, personId, rebuild = false) {
  const p = S.people[personId];
  if (!p || !p.alive) return { ok: false, msg: 'Person unavailable.' };
  if(!canContactPerson(S,p))return{ok:false,msg:p.firstName+' is not accepting contact.'};
  if (p.age < 4) return { ok: false, msg: `${p.firstName} is too young for a real conversation.` };
  if (p.rel.resentment >= 80) return { ok: false, msg: `${p.firstName} will not talk to you right now. Clear the air first (Apologize / Clear Air).` };
  if (!rebuild && S.activeScene) return { ok: false, msg: 'Finish the open moment first.' };
  /* v2.15 W3 — a real conversation costs 2 social energy. Checked here,
     spent in the choice effect (the talking itself). */
  const talkEnergy = checkSocialEnergy(S, energyCostFor('talk', S, p));
  if (!talkEnergy.ok) return talkEnergy;
  const monthTag = `${S.year}-${String(S.month || 1).padStart(2, '0')}`;
  const isFamily = ['father', 'mother', 'sibling', 'spouse', 'partner', 'child'].includes(p.role);
  const scene = {
    key: `conv_${p.id}_${S.turn}`,
    baseId: `npc_conversation_${p.id}`,
    maxPerLife: 99,
    category: 'relationship',
    speakerId: p.id,
    title: `A real conversation with ${p.firstName} (${monthTag})`,
    text: `You sit down properly with ${p.fullName}. No small talk. ${ctxLead(S, p)}What do you talk about?`,
    choices: [
      {
        label: 'Ask how work is going',
        available: () => (p.career?.monthlyIncomeNative || 0) > 0,
        effect: (st) => {
          /* v2.15 W3 — the conversation costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `talk_${p.id}`)) { repeatTalkReward(st, p); return; }
          noteSocialContact(st, p);
          rememberDeed(st, p, 'visited', `A long talk about work and where life is heading.`, { affection: 5, trust: 3 });
          recordJournal(st, `You talked properly with ${p.fullName} about work. The pressures, the plans, what comes next.${ctxTail(st, p)}`, 'relationship');
        }
      },
      {
        label: 'Talk about family',
        available: () => isFamily,
        effect: (st) => {
          /* v2.15 W3 — the conversation costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `talk_${p.id}`)) { repeatTalkReward(st, p); return; }
          noteSocialContact(st, p);
          rememberDeed(st, p, 'visited', `A long family talk.`, { affection: 5, respect: 2 });
          recordJournal(st, `You and ${p.fullName} talked family, who needs help, who is proud of whom, what home means now.`, 'relationship');
        }
      },
      {
        label: 'Apologise for an old slight',
        available: () => p.rel.resentment > 10,
        effect: (st) => {
          /* v2.15 W3 — the conversation costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `talk_${p.id}`)) { repeatTalkReward(st, p); return; }
          noteSocialContact(st, p);
          p.rel.resentment = clamp(p.rel.resentment - 15);
          p.rel.trust = clamp(p.rel.trust + 5);
          p.rel.affection = clamp(p.rel.affection + 4);
          recordJournal(st, `You apologised to ${p.fullName} for an old slight, properly, without excuses. Some of the tension left the room.`, 'relationship');
        }
      },
      {
        label: 'Share your own news',
        effect: (st) => {
          /* v2.15 W3 — the conversation costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `talk_${p.id}`)) { repeatTalkReward(st, p); return; }
          noteSocialContact(st, p);
          rememberDeed(st, p, 'visited', `Shared real news about your life.`, { affection: 4, trust: 3 });
          st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3);
          recordJournal(st, `You told ${p.fullName} your real news, not the polite version. They listened properly.`, 'relationship');
        }
      },
      {
        label: 'Ask for their honest advice',
        effect: (st) => {
          /* v2.15 W3 — the conversation costs 2 social energy and is a real contact. */
          if (oncePerTurn(st, `talk_${p.id}`)) { repeatTalkReward(st, p); return; }
          noteSocialContact(st, p);
          st.player.vitals.smarts = clamp(st.player.vitals.smarts + 2);
          p.rel.trust = clamp(p.rel.trust + 3);
          recordJournal(st, `You asked ${p.fullName} for honest advice, and took it seriously.${ctxTail(st, p)}`, 'relationship');
        }
      }
    ]
  };
  if (rebuild) return scene;
  if (!queueScene(S, scene)) return { ok: false, msg: 'Finish the open moment first.' };
  return { ok: true, msg: `A conversation with ${p.firstName} is waiting.` };
}

export function restorePeopleDecision(S, saved) {
  const builders = [
    ['npc_gift_', openGiftScene],
    ['npc_ask_help_', openAskHelpScene],
    ['npc_conversation_', openConversationScene]
  ];
  const match = builders.find(([prefix]) => String(saved?.baseId || '').startsWith(prefix));
  if (!match) return null;
  const p = S.people[saved.speakerId];
  if (!p?.alive) return null;
  const scene = match[1](S, p.id, true);
  if (!scene?.choices) return null;
  return { ...saved, ...scene, title: saved.title, text: saved.text };
}

export function buildNpcWeddingScene(S,invite){
 if(!invite || !Number.isFinite(invite.giftCost) || invite.giftCost<=0 || !invite.country)return null;
 const person=S.people[invite.personId],partner=S.people[invite.partnerId];if(!person?.alive||!partner?.alive)return null;
 const cost=Math.round(convertCurrency(invite.giftCost,invite.country,S.country,S.year));
 const sendGift=(st,amt)=>{const p=st.people[invite.personId];if(!p?.alive||st.money.cash<amt)return;st.legal.weddingReplies??={};const key=person.id+'_'+invite.year;if(st.legal.weddingReplies[key])return;moneyEvent(st,-amt,{line:m=>`You sent ${p.firstName} ${m} as a wedding gift. You did not travel for it.`,label:'Wedding gift for '+p.firstName,category:'family'});noteSocialContact(st,p);p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(amt,st.country,p.residenceCountry||st.country,st.year);st.legal.weddingReplies[key]=amt>=cost?'gift':'half-gift';rememberDeed(st,p,'wedding_gift',`Sent a wedding gift for ${p.firstName}'s wedding.`,amt>=cost?{affection:10,respect:6,trust:5}:{affection:6,respect:4,trust:3});};
 return{key:`npc_wedding_${person.id}_${invite.year}`,weddingInvite:invite,category:'family',title:person.firstName+' Is Getting Married',text:`${person.firstName} and ${partner.fullName}: ${invite.place}. The gift comes out of your cash.`,choices:[{label:`Send wedding gift · ${formatMoney(cost,S.country)}`,available:()=>S.money.cash>=cost&&!S.legal.weddingReplies?.[person.id+'_'+invite.year],effect:st=>sendGift(st,cost)},{label:'Send congratulations without a gift',effect:st=>{st.legal.weddingReplies??={};st.legal.weddingReplies[person.id+'_'+invite.year]='congratulations';if(st.people[person.id])noteSocialContact(st,st.people[person.id]);recordJournalCapped(st,'wedding_no_gift',[`You congratulated ${person.firstName} but sent no gift.`,`You wrote to ${person.firstName} to say congratulations. No gift went with it.`,`${person.firstName}'s wedding got your good wishes and no gift.`,`You sent ${person.firstName} your best wishes and kept the money.`,`Your note to ${person.firstName} was warm, and it came without a gift.`],'family',3);}},{label:`Send a smaller gift · ${formatMoney(Math.round(cost/2),S.country)}`,available:()=>S.money.cash>=Math.round(cost/2)&&!S.legal.weddingReplies?.[person.id+'_'+invite.year],effect:st=>sendGift(st,Math.round(cost/2))}]};
}
export function restoreNpcWeddingScene(S,saved){return saved?.weddingInvite?buildNpcWeddingScene(S,saved.weddingInvite):null;}

/* Why a money choice is disabled: the amount short, and savings only when they cover the gap. Amounts are in the player's own currency. */
function cashShortReason(S,amount,country){const c=country||S.country,cash=Math.max(0,Math.floor(Number(S.money.cash)||0)),short=Math.max(1,Math.ceil(amount-cash)),sav=Math.floor(Number(S.money.savings)||0);return 'You have '+formatMoney(cash,c)+' in cash and this costs '+formatMoney(amount,c)+', so you are '+formatMoney(short,c)+' short.'+(sav>=short?' Your savings cover it. Withdraw them from the bank first.':'');}
export function buildFamilyBackingScene(S,request){
 if((S.player?.age||0)<18)return null; /* a child is never asked to pay an adult bill */
 const p=S.people[request?.personId];if(!p?.alive||!Number.isSafeInteger(request.amount)||request.amount<=0)return null;
 const amount=Math.round(convertCurrency(request.amount,request.country,S.country,S.year)),key='ask_loan_'+p.id+'_'+request.year;
 const resolved=st=>!!st.legal.familyBackingReplies?.[key];
 const mark=(st,kind)=>{st.legal.familyBackingReplies??={};st.legal.familyBackingReplies[key]={kind,year:st.year,month:st.month};};
 const gift=(st,value)=>{if(resolved(st))return;const result=givePersonalMoney(st,p.id,value);if(!result.ok)return;mark(st,'gift');rememberDeed(st,st.people[p.id],'helped_money','Sent financial support.',{affection:8,respect:7,trust:6});recordJournal(st,'Sent '+formatMoney(value,st.country)+' to '+p.firstName+' for '+request.purpose+'. '+npcReactionLine(st,st.people[p.id],{kind:'helped',amount:value,purpose:request.purpose}),'family');};
 return{key,category:'relationship',speakerId:p.id,familyBackingSnapshot:request,title:p.firstName+' Asks for Financial Backing',text:p.firstName+' needs '+formatMoney(amount,S.country)+' for '+request.purpose+'. '+npcReactionLine(S,p,{kind:'ask_money',amount,purpose:request.purpose})+' Gifts move actual cash to their savings. A promise records a one-year commitment, without sending money now.',choices:[{label:'Give '+formatMoney(amount,S.country),available:()=>S.money.cash>=amount&&!resolved(S),lockReason:()=>resolved(S)?'You have already answered this.':cashShortReason(S,amount),effect:st=>gift(st,amount)},{label:'Give half · '+formatMoney(Math.round(amount/2),S.country),available:()=>S.money.cash>=Math.round(amount/2)&&!resolved(S),lockReason:()=>resolved(S)?'You have already answered this.':cashShortReason(S,Math.round(amount/2)),effect:st=>gift(st,Math.round(amount/2))},{label:'Promise support within one year',effect:st=>{if(resolved(st)||!st.people[p.id]?.alive)return;createPromise(st,st.people[p.id],'money_help','Support for '+request.purpose,amount,12);mark(st,'promise');noteSocialContact(st,st.people[p.id]);recordJournal(st,'You promised '+p.firstName+' support within a year. No money was sent yet.','family');}},{label:'Decline',effect:st=>{if(resolved(st))return;mark(st,'declined');rememberDeed(st,st.people[p.id],'refused_help','Declined financial support.',{affection:-4,resentment:7});recordJournal(st,'You declined '+p.firstName+'\'s ask for '+request.purpose+'. '+npcReactionLine(st,st.people[p.id],{kind:'declined',amount,purpose:request.purpose}),'family');}}]};
}
export function restoreFamilyBackingScene(S,saved){return saved?.familyBackingSnapshot?buildFamilyBackingScene(S,saved.familyBackingSnapshot):null;}

/* ONE ESTATE RECORD. The death card prints the settlement snapshot taken
   at the death, and probate pays that same snapshot: same lines, same
   amounts, in the dead person's own money. Conversion happens once, at
   payment, and both amounts are named. Old saves carry no snapshot:
   their card keeps the old promise and pays it once, as before, and a
   settled estate is never paid again. */
function estateSentence(S, p, notice) {
  const split = notice.settlement;
  const estateCountry = notice.estateCountry || p.residenceCountry || notice.country;
  const money = (v) => formatMoney(v, estateCountry);
  if (!split) {
    if (notice.settlementReason) return 'The estate cannot be divided here: ' + notice.settlementReason.charAt(0).toLowerCase() + notice.settlementReason.slice(1);
    return 'Your share of the estate is ' + formatMoney(notice.inheritedAmount || 0, notice.country) + '.';
  }
  const wholeParts = split.estate.wholeParts || split.estate.parts || [];
  const parts = wholeParts.map(x => money(x.amount) + ' in ' + x.label).join(', ');
  const fortuneSeparate = !!notice.fortuneSuccession;
  const fortuneHeldBack = !fortuneSeparate && (p.role === 'father' || p.role === 'mother')
    && S.familyFortune && !S.familyFortune.inherited
    && [S.relations?.fatherId, S.relations?.motherId].some(id => id && id !== p.id && S.people[id]?.alive);
  let text = (fortuneSeparate || fortuneHeldBack
    ? 'The personal estate being divided now is '
    : 'The whole estate is ') + money(split.estate.wholeTotal ?? split.estate.total) + (parts ? ' (' + parts + ')' : '') + '.';
  if (fortuneHeldBack) {
    const other = [S.relations?.fatherId, S.relations?.motherId].map(id => S.people[id]).find(x => x && x.id !== p.id && x.alive);
    text += ' That figure is only ' + p.firstName + '\u2019s personal savings and things. The family fortune and the family home stay with '
      + (other ? other.fullName : 'the surviving parent') + ' and are not divided now, which is why this estate is small beside the family\u2019s wealth. The fortune is divided when the surviving parent dies.';
  }
  if (split.estate.debts > 0) {
    text += split.estate.debtsUnpaid > 0
      ? ' Debts of ' + money(split.estate.debts) + ' are owed; only ' + money(split.estate.debtsPaid) + ' can be paid from the estate, and ' + money(split.estate.debtsUnpaid) + ' is left unpaid.'
      : ' Debts of ' + money(split.estate.debts) + ' are paid first.';
  }
  if (split.charity > 0) text += ' Their will leaves ' + split.charityPct + '% (' + money(split.charity) + ') to charity.';
  if (split.estateTax > 0) text += ' Inheritance tax of ' + money(split.estateTax) + ' comes off once, on the whole estate.';
  for (const c of split.companies || []) {
    text += ' ' + (c.equity < 100 ? Math.round(c.equity * 10) / 10 + '% of ' + c.name : c.name) + ' passes to ' + c.heirName + ' at probate, worth about ' + aboutMoney(c.value, estateCountry) + ', with an estate charge of ' + money(c.charge) + ' to pay in cash or over 24 months.';
  }
  if (split.estate.homeToSpouse) text += ' ' + split.estate.homeToSpouse.spouseName + ' keeps living in ' + split.estate.homeToSpouse.label + '; it is not sold or divided.';
  if (split.lines?.length) {
    const lines = split.lines.map(l => l.name + ', ' + l.relation + ': ' + money(l.amount)).join('. ');
    text += ' Divided by ' + (split.lawLabel || 'the shares that apply here') + ' from the personal estate: ' + lines + '.';
  } else if (split.disposition > 0) {
    text += ' No heir is recorded, so ' + money(split.disposition) + ' goes to charity and the state.';
  }
  const mine = split.lines.find(l => l.id === 'player');
  if (mine && estateCountry !== S.country) {
    const converted = Math.round(convertCurrency(mine.amount, estateCountry, S.country, S.year));
    text += ' Your share is ' + money(mine.amount) + ', about ' + formatMoney(converted, S.country) + ' at this month\u2019s rate.';
  }
  const dueY = split.dueYear || notice.dueYear, dueM = split.dueMonth || notice.dueMonth;
  text += dueY ? ' Probate pays in ' + MONTH_NAMES[(dueM - 1) % 12] + ' ' + dueY + '. Nobody is paid before then.'
    : ' Probate takes ' + (notice.probateMonths || 2) + ' months. Nobody is paid before then.';
  return text;
}

function estateAssetParts(notice) {
  return (notice.settlement?.estate?.parts || []).filter(x => x.kind === 'home' || x.kind === 'car');
}

function startProbate(st, notice, assetChoice) {
  st.money.pendingEstates ??= [];
  st.money.estateReceipts ??= [];
  /* The tag keeps two redirects to the same dead heir from the same
     estate apart: a cash share and the home kept for a spouse are two
     probates, not one. Old entries and receipts carry no tag. */
  const key = e => e.personId === notice.personId && (e.supplementalFrom || null) === (notice.supplementalFrom || null)
    && (e.supplementalTag || null) === (notice.supplementalTag || null);
  const existing = st.money.pendingEstates.find(key);
  if (existing) { if (assetChoice) existing.assetChoice = assetChoice; return existing; }
  if (st.money.estateReceipts.some(r => r.personId === notice.personId && (r.supplementalFrom || null) === (notice.supplementalFrom || null)
    && (r.supplementalTag || null) === (notice.supplementalTag || null))) return null;
  if (!notice.supplementalFrom && (st.money.parentEstateReceipts || []).some(r => r.personId === notice.personId)) return null;
  let dueYear = notice.dueYear || notice.settlement?.dueYear, dueMonth = notice.dueMonth || notice.settlement?.dueMonth;
  if (!dueYear) {
    const due = st.year * 12 + (st.month || 1) + (notice.probateMonths || 2);
    dueYear = Math.floor((due - 1) / 12); dueMonth = ((due - 1) % 12) + 1;
  }
  const entry = {
    personId: notice.personId, estateCountry: notice.estateCountry,
    dueYear, dueMonth, supplementalFrom: notice.supplementalFrom || null, supplementalTag: notice.supplementalTag || null,
    settlement: notice.settlement, assetChoice: assetChoice || 'sell', status: 'pending'
  };
  st.money.pendingEstates.push(entry);
  const p = st.people[notice.personId];
  recordJournal(st, 'Probate on ' + (p?.fullName || 'the estate') + '\u2019s estate has started. The shares are paid in ' + MONTH_NAMES[(dueMonth - 1) % 12] + ' ' + dueYear + '.', 'family');
  return entry;
}

export function buildEstateAssetScene(S, notice) {
  const p = S.people[notice?.personId];
  const assets = estateAssetParts(notice);
  if (!p || p.alive || !assets.length) return null;
  const estateCountry = notice.estateCountry || p.residenceCountry || S.country;
  const money = (v) => formatMoney(v, estateCountry);
  const home = assets.find(x => x.kind === 'home');
  const car = assets.find(x => x.kind === 'car');
  const names = assets.map(x => x.label).join(' and ');
  const keptValue = assets.reduce((n, x) => n + x.amount, 0);
  const mine = notice.settlement.lines.find(l => l.id === 'player');
  const keepCashNative = (mine ? mine.amount : 0) - keptValue;
  const keepPayPlayer = keepCashNative < 0
    ? Math.round(convertCurrency(-keepCashNative, estateCountry, S.country, S.year)) : 0;
  const key = 'estate_assets_' + p.id;
  const answered = st => !!st.legal.estateAssetReplies?.[key];
  const choose = (st, choice) => {
    if (answered(st)) return;
    if (choice === 'keep' && keepPayPlayer > 0 && st.money.cash < keepPayPlayer) return;
    st.legal.estateAssetReplies ??= {};
    st.legal.estateAssetReplies[key] = { choice, year: st.year, month: st.month };
    startProbate(st, notice, choice);
  };
  const choices = [
    { label: 'Sell ' + names + ' and split the money', effect: st => choose(st, 'sell') }
  ];
  if (home && notice.settlement.lines.length > 1) {
    choices.push({ label: 'Co-own ' + home.label + ' with the other heirs' + (car ? ', sell ' + car.label : ''), effect: st => choose(st, 'coown') });
  }
  choices.push({
    label: 'Keep ' + names + (keepPayPlayer > 0 ? ' and pay the other heirs ' + formatMoney(keepPayPlayer, S.country) : ' as part of your share'),
    available: () => !answered(S) && (keepPayPlayer <= 0 || S.money.cash >= keepPayPlayer),
    lockReason: () => answered(S) ? 'You have already answered this.' : cashShortReason(S, keepPayPlayer),
    effect: st => choose(st, 'keep')
  });
  return {
    key, category: 'family', speakerId: notice.speakerId, bereavementSnapshot: { ...notice, assetScene: true },
    title: 'The home and car in the estate',
    text: 'The estate holds ' + assets.map(x => x.label + ' (' + money(x.amount) + ')').join(' and ') + '. '
      + 'Sell and the money is split by the shares already shown. Keep and the value comes off your share'
      + (keepPayPlayer > 0 ? ', and you pay the other heirs the rest' : '') + '.'
      + (home && notice.settlement.lines.length > 1 ? ' Co-own and each heir owns their share of ' + home.label + '.' : ''),
    choices
  };
}

export function buildBereavementScene(S, notice) {
  const p = S.people[notice?.personId];
  if (!p || p.alive) return null;
  if (notice.assetScene) return buildEstateAssetScene(S, notice);
  const country = notice.country; /* the player's country and money when the call came */
  const fee = notice.funeralShare; /* the player's share, in that money */
  const funeralCountry = notice.funeralCountry || notice.estateCountry || country;
  /* Where the player lives NOW decides the trip, not where they lived
     when the call came: a card answered after a move must not charge a
     flight to a country the player already lives in, and the fare and
     share are taken in the money the player holds now. */
  const liveCountry = S.country || country;
  const abroad = funeralCountry !== liveCountry;
  const inLiveMoney = v => liveCountry === country ? v : Math.round(convertCurrency(v, country, liveCountry, S.year));
  const feeLive = Math.max(1,inLiveMoney(fee)||0);
  const localAttendCost = abroad?0:Math.max(1,Math.round(eraUsdCost(25,liveCountry,S.year))); /* modelled local transport/food to attend */
  /* The fare is a return fare: attending is a trip there and back, never
     a move. The player's country, city, home and job stay where they are. */
  const flightCost = abroad ? inLiveMoney(notice.flightCost || Math.round(convertCurrency(650, 'usa', country, S.year))) : 0;
  const tripDays = abroad ? 5 : 3; /* burial, the days after, and the way back */
  /* The same deterministic border facts borderLock reads (passport,
     military clearance, court travel ban, entry ban), read off the
     record here because this file sits below the visa engine. A player
     who cannot cross the border cannot fly to the funeral; the stay
     choices remain. gaps3-b: the entry visa is part of that truth — no
     live foil, no visa-free passport and no citizenship there means the
     flight cannot be taken, however sad the reason. The tables are the
     visa desk's own (data/visasAndMarriage.js). A kafeel who holds the
     exit permit is named on the card and rolled at departure, the same
     35% stall the border engine uses; it is never promised away. */
  const funeralEntryOk = () => {
    if ((S.legal?.citizenships || []).includes(funeralCountry)) return true;
    const res = S.legal?.residency;
    if (res && res.country === funeralCountry && res.kind !== 'undocumented'
        && (res.expiresYear == null || res.expiresYear > S.year)) return true;
    if ((S.legal?.passports || []).some(pp => (S.legal?.citizenships || []).includes(pp.country)
        && pp.expiresYear > S.year && (VISA_FREE_EDGES[pp.country] || []).includes(funeralCountry))) return true;
    return (S.legal?.touristVisas || []).some(tv => tv.expiresYear > S.year
      && (tv.id === `visit_${funeralCountry}` || (TOURIST_VISA_COVERS[tv.id] || []).includes(funeralCountry)));
  };
  const kafeelExit = () => abroad && liveCountry === 'sau'
    && S.legal?.residency?.kind === 'gulf_iqama'
    && GULF_SPONSOR_ARCHETYPES[S.legal.residency.sponsorArchetype]?.withholdsPassport
    ? (S.legal.residency.sponsorName || 'your kafeel') : '';
  const travelLockNow = () => !abroad ? '' :
    S.pendingRelocation ? 'Finish the existing business relocation decisions before starting another departure.' :
    !(S.legal?.passports || []).some(pp => (S.legal?.citizenships || []).includes(pp.country) && pp.expiresYear > S.year)
      ? 'Your passport is expired. Renew it on the Passport & World screen first.' :
    S.legal?.military && !S.legal.military.travelPermitted ? 'Military travel clearance is blocked while on active duty.' :
    S.legal?.travelBanInCountry === liveCountry ? `Court debt travel ban in ${countryNameInSentence(liveCountry)} blocks airport departure until late payments are cleared.` :
    (S.legal?.entryBans?.[funeralCountry] || 0) > S.year ? `${getCountry(funeralCountry).name} will not admit you until ${S.legal.entryBans[funeralCountry]}${S.legal.entryBanReasons?.[funeralCountry] ? ` (${S.legal.entryBanReasons[funeralCountry]})` : ''}.` :
    !funeralEntryOk() ? `You hold no visa for ${getCountry(funeralCountry).name}: no live visa in your passport, and your passport does not enter visa-free. Apply at the Embassy Visa Desk first; a funeral does not waive the visa.` :
    (() => { const now = S.year * 12 + (S.month || 1); const used = S.travelCalendar?.at === now ? (S.travelCalendar.daysUsed || 0) : 0;
      const calendarDays = new Date(Date.UTC(S.year, S.month || 1, 0)).getUTCDate();
      return used + tripDays > calendarDays ? `Not enough travel days left this month for the ${tripDays}-day trip there and back.` : ''; })();
  const travelLock = travelLockNow();
  const estateCountry = notice.estateCountry || p.residenceCountry || country;
  const key = 'bereavement_' + p.id;
  const speaker = notice.speakerId ? S.people[notice.speakerId] : null;
  const livingSibs = S.relations.siblingIds.map(id => S.people[id]).filter(x => x && x.alive);
  const otherParent = [S.relations.fatherId, S.relations.motherId].map(id => id && S.people[id]).find(x => x && x.alive && x.id !== p.id) || null;
  const familyThere = [...livingSibs, ...(otherParent ? [otherParent] : [])];
  const answered = st => !!st.legal.bereavementReplies?.[key];
  /* Old saves: no settlement snapshot. Pay the old promised share once,
     from the savings still there, and never again. */
  const legacySettle = st => {
    st.money.parentEstateReceipts ??= [];
    st.money.estateReceipts ??= [];
    if (st.money.parentEstateReceipts.some(r => r.personId === p.id)) return;
    const parent = st.people[p.id];
    const hold = Math.max(0, Number(parent.fortuneHoldLocal) || 0);
    const native = Math.max(0, (Number(parent.career?.savingsLocal) || 0) - hold);
    const available = Math.max(0, Math.floor(convertCurrency(native, estateCountry, country, st.year)));
    const amount = Math.min(notice.inheritedAmount || 0, available);
    if (amount > 0) {
      parent.career.savingsLocal = Math.max(0, (Number(parent.career.savingsLocal) || 0) - convertCurrency(amount, country, estateCountry, st.year));
      const relWord = String(p.relationLabel || p.role || '').replace(/^Your\s+/i, '').toLowerCase();
      const isParent = relWord === 'father' || relWord === 'mother';
      moneyEvent(st, Math.round(convertCurrency(amount, country, st.country, st.year)), {
        line: m => 'You received ' + m + ' as your share of ' + (isParent ? 'your ' + relWord + '\u2019s' : p.fullName + '\u2019s') + ' estate.',
        label: 'Estate cash share from ' + p.firstName, category: 'inheritance'
      });
    }
    /* The rest is not stranded on the dead record: what the old promise
       did not name goes to charity and the state, named in a receipt. */
    const restNative = Math.max(0, (Number(parent.career?.savingsLocal) || 0) - hold)
      + ['home', 'car'].reduce((n, k) => n + (parent.assets?.[k] && !parent.assets[k].estate
        ? Math.round(convertCurrency(Number(parent.assets[k].price) || 0, parent.assets[k].country || estateCountry, estateCountry, st.year)) : 0), 0);
    if (restNative > 0) {
      recordJournal(st, 'The rest of ' + p.fullName + '\u2019s estate, ' + formatMoney(restNative, estateCountry) + ', had no heir named in the old record, so it went to charity and the state.', 'inheritance');
      st.money.estateReceipts.push({ personId: p.id, heirId: 'charity_state', amountNative: restNative, cashNative: restNative, estateCountry, year: st.year, month: st.month, legacy: true });
    }
    if (parent.career) parent.career.savingsLocal = hold;
    if (parent.assets) { if (!parent.assets.home?.estate) delete parent.assets.home; if (!parent.assets.car?.estate) delete parent.assets.car; }
    st.money.parentEstateReceipts.push({ personId: p.id, amount, country, year: st.year });
  };
  /* The estate itself is phase1's one record: probate pays the snapshot
     after the wait, whatever the funeral choice was. A child decides
     nothing about the home or car; the adults sell and split. */
  const finishEstate = (st, childDecidesNothing) => {
    if (!notice.settlement) { legacySettle(st); return; }
    const assetScene = childDecidesNothing ? null : buildEstateAssetScene(st, notice);
    if (assetScene) queueScene(st, assetScene, true);
    else {
      const dueAbs = (notice.year || st.year) * 12 + (notice.month || st.month || 1) + (notice.probateMonths || 2);
      startProbate(st, { ...notice, dueYear: notice.dueYear || notice.settlement?.dueYear || Math.floor((dueAbs - 1) / 12), dueMonth: notice.dueMonth || notice.settlement?.dueMonth || ((dueAbs - 1) % 12) + 1 }, 'sell');
    }
  };
  /* Asking work for time: the trip's days come from the real leave
     balance; days the balance cannot cover are unpaid and the lost pay
     is part of what attending costs, named on the card before the tap.
     A manager who will not spare you (poor standing) refuses the leave,
     and going anyway means every day is unpaid and remembered at work.
     No job, no leave to ask for. The quote is pure, so the button, the
     lock reason and the charge are one set of numbers. */
  const leaveQuote = st => {
    const job = st.career?.job;
    if (!st.career?.employed || !job) return { kind: 'none', paidDays: 0, unpaidDays: 0, lostPay: 0 };
    const annual = job.leave?.year === st.year ? (job.leave.annualDays || 0)
      : vacationEntitlementDays(st.country, Math.floor((job.monthsInRole || 0) / 12)) + (job.leave?.extraDays || 0); /* Weak13-A: negotiated extra days carry into the new year */
    const used = job.leave?.year === st.year ? (job.leave.usedDays || 0) : 0;
    const left = Math.max(0, annual - used);
    const refused = (job.performance ?? 70) < 45;
    const paidDays = refused ? 0 : Math.min(tripDays, left);
    const unpaidDays = tripDays - paidDays;
    const lostPay = unpaidDays > 0
      ? Math.round(computeMonthlyNetPay(job.monthlyGross || 0, st.country, st.year, true, egyptHouseholdFor(st)).net / 30 * unpaidDays) : 0;
    return { kind: refused ? 'refused-went' : 'approved', paidDays, unpaidDays, lostPay, left };
  };
  const askLeave = st => {
    const job = st.career?.job;
    const quote = leaveQuote(st);
    if (quote.kind === 'none') return quote;
    if (!job.leave || job.leave.year !== st.year) {
      const extraDays = job.leave?.extraDays || 0;
      job.leave = { annualDays: vacationEntitlementDays(st.country, Math.floor((job.monthsInRole || 0) / 12)) + extraDays, usedDays: 0, year: st.year, extraDays };
    }
    const boss = job.bossId ? st.people[job.bossId] : null;
    const bossName = boss ? boss.firstName : 'Your manager';
    if (quote.kind === 'refused-went') {
      if (boss) rememberDeed(st, boss, 'leave_refused', 'You asked for time after a parent died and went anyway.', { resentment: 6, respect: -4 });
      job.performance = clamp((job.performance ?? 70) - 5, 0, 100);
      recordJournal(st, `${bossName} at ${job.employer} would not spare you this week. You went anyway${quote.lostPay > 0 ? `, and the ${tripDays} days are unpaid (${formatMoney(quote.lostPay, st.country)} of pay lost)` : ''}, and it will be remembered at work.`, 'career');
      return quote;
    }
    job.leave.usedDays = (job.leave.usedDays || 0) + quote.paidDays;
    const paidWords = quote.paidDays === tripDays ? `${tripDays} days of leave`
      : quote.paidDays > 0 ? `${quote.paidDays} day${quote.paidDays === 1 ? '' : 's'} of leave and the other ${quote.unpaidDays} unpaid${quote.lostPay > 0 ? ` (${formatMoney(quote.lostPay, st.country)} of pay lost)` : ''}`
      : `no paid leave left, so the ${tripDays} days are unpaid${quote.lostPay > 0 ? ` (${formatMoney(quote.lostPay, st.country)} of pay lost)` : ''}`;
    recordJournal(st, `${bossName} at ${job.employer} gave you ${paidWords} after your ${p.role} died. ${Math.max(0, quote.left - quote.paidDays)} leave days are left this year.`, 'career');
    return quote;
  };
  /* The funeral bill the card names is really paid, by somebody: a
     refused share, a brother or sister who could pay only part of
     theirs, and a child's share are covered by the family who are
     there, out of their own savings, the surviving parent first.
     What nobody can cover is named as unpaid, never silently dropped,
     and the covered and unpaid figures are recorded on the reply. */
  const siblingShortfallNative = (notice.payers || [])
    .reduce((n, x) => n + Math.max(0, (Number(x.shareNative) || 0) - (Number(x.paidNative) || 0)), 0);
  const playerShareNative = notice.funeralShareNative
    ?? Math.round(convertCurrency(fee || 0, country, funeralCountry, S.year));
  const coverFuneral = (st, leftNativeIn, adultsOnly) => {
    let leftNative = Math.max(0, Math.round(leftNativeIn));
    let funeralCovered = 0; const funeralCoverers = []; const coverers = [];
    const kin = [...familyThere]
      .filter(k => k.alive && (!adultsOnly || (Number(k.age) || 0) >= 18))
      .sort((a, b) => (a.role === 'father' || a.role === 'mother' ? 0 : 1) - (b.role === 'father' || b.role === 'mother' ? 0 : 1));
    for (const person of kin) {
      if (leftNative <= 0) break;
      person.career ??= {};
      const kinCountry = person.residenceCountry || funeralCountry;
      const kinSavingsNative = Math.round(convertCurrency(Math.max(0, Number(person.career.savingsLocal) || 0), kinCountry, funeralCountry, st.year));
      const payNative = Math.min(leftNative, kinSavingsNative);
      if (payNative > 0) {
        person.career.savingsLocal = Math.max(0, (Number(person.career.savingsLocal) || 0) - convertCurrency(payNative, funeralCountry, kinCountry, st.year));
        leftNative -= payNative; funeralCovered += payNative; coverers.push(person.firstName);
        funeralCoverers.push({ id: person.id, name: person.firstName, amountNative: payNative });
      }
    }
    if (funeralCovered > 0) recordJournal(st, coverers.join(' and ') + ' covered ' + formatMoney(funeralCovered, funeralCountry) + ' of the funeral costs that were still unpaid.', 'family');
    if (leftNative > 0) recordJournal(st, formatMoney(leftNative, funeralCountry) + ' of the funeral costs could not be covered by the family and is left unpaid.', 'family');
    return { funeralCovered, funeralCoverers, funeralUnpaid: leftNative };
  };
  const reply = (st, { attend, payShare }) => {
    if (answered(st)) return;
    if (attend && travelLockNow()) return;
    /* gaps3-b: the kafeel stall the card warned about. Stalled means no
       flight and no leave are charged, the share choice still stands,
       and the reply records that you did not attend. */
    if (attend && kafeelExit() && chance(st, 0.35)) {
      recordJournal(st, `Your kafeel (${kafeelExit()}) stalled your exit/re-entry permit, and you missed ${p.firstName}'s burial.`, 'family');
      attend = false;
    }
    const flight = attend && abroad ? flightCost : 0;
    const lostPay = attend ? leaveQuote(st).lostPay : 0;
    const due = flight + lostPay + (attend?localAttendCost:0) + (payShare ? feeLive : 0);
    if (due > 0 && st.money.cash < due) return;
    let leave = 'none';
    if (attend) {
      leave = askLeave(st).kind;
      if (abroad) {
        const now = st.year * 12 + (st.month || 1);
        st.travelCalendar = { at: now, daysUsed: (st.travelCalendar?.at === now ? (st.travelCalendar.daysUsed || 0) : 0) + tripDays };
      }
      if (lostPay > 0) moneyEvent(st, -lostPay, { line: m => `You lost ${m} of pay for the unpaid days away for ${p.fullName}'s funeral.`, label: 'Unpaid leave for a funeral', category: 'career' });
    }
    if (attend && localAttendCost>0) moneyEvent(st,-localAttendCost,{line:m=>`You paid ${m} for local transport and food around ${p.fullName}'s funeral (estimated).`,label:'Funeral attendance costs',category:'family'});
    if (flight > 0) moneyEvent(st, -flight, { line: m => `You paid ${m} for the return flight to ${getCountry(funeralCountry).name} for ${p.fullName}'s funeral.`, label: 'Return flight for a funeral', category: 'family' });
    if (payShare && feeLive > 0) moneyEvent(st, -feeLive, { line: m => `You paid ${m} as your share of ${p.fullName}'s funeral costs in ${getCountry(funeralCountry).name}.`, label: 'Funeral share for ' + p.firstName, category: 'family' });
    const { funeralCovered, funeralCoverers, funeralUnpaid } = coverFuneral(st,
      siblingShortfallNative + (!payShare ? playerShareNative : 0), false);
    if(!payShare&&feeLive>0){st.money.funeralDebtLocal=(Number(st.money.funeralDebtLocal)||0)+feeLive;recordJournal(st,`Your unpaid funeral share of ${formatMoney(feeLive,liveCountry)} is recorded as money you owe the family; it does not vanish.`,'family');}
    const relWord = p.role === 'father' ? 'father' : 'mother';
    if (attend && payShare) {
      for (const kin of familyThere) rememberDeed(st, kin, 'visited', `Came for the funeral and paid a share of the costs.`, { affection: 10, trust: 8, resentment: -8 });
      st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3);
      recordJournal(st, `You were there for your ${relWord}'s burial and the days after, and you paid your share. Your family saw both.`, 'family');
    } else if (attend && !payShare) {
      for (const kin of familyThere) rememberDeed(st, kin, 'refused_help', `Came for the funeral but left the costs to the family.`, { affection: -8, trust: -8, resentment: 14 });
      recordJournal(st, `You came for your ${relWord}'s burial but did not pay your share of the costs. ${familyThere.length ? familyThere.map(k => k.firstName).join(' and ') + ' covered it, and will not forget being left to.' : 'The costs fell on the family.'}`, 'family');
    } else if (!attend && payShare) {
      for (const kin of familyThere) rememberDeed(st, kin, 'helped_money', `Sent a share of the funeral costs from abroad.`, { affection: 4, trust: 5, resentment: 3 });
      st.player.vitals.stress = clamp(st.player.vitals.stress + 6);
      st.player.vitals.happiness = clamp(st.player.vitals.happiness - 5);
      recordJournal(st, `You sent your share of the funeral costs but missed your ${relWord}'s burial. The money helped. Not being there stays with you, and your family noticed the empty place.`, 'family');
    } else {
      for (const kin of familyThere) rememberDeed(st, kin, 'neglected', `Did not come for the funeral and did not pay a share.`, { affection: -16, trust: -14, resentment: 24 });
      st.player.vitals.stress = clamp(st.player.vitals.stress + 8);
      st.player.vitals.happiness = clamp(st.player.vitals.happiness - 7);
      recordJournal(st, `You did not go to your ${relWord}'s funeral and sent no share of the costs. ${familyThere.length ? familyThere.map(k => k.firstName).join(' and ') + ' had to carry both the day and the bill.' : 'Nobody from your side carried the day for you.'}`, 'family');
    }
    /* The way back is part of attending: the trip ends at home, in the
       same country and city the player left, with the job and home
       untouched. Nothing about the player has moved for good. */
    if (attend && abroad) recordJournal(st, `After the burial and the days after, you flew back to ${st.city}, ${getCountry(liveCountry).name}. The trip was ${tripDays} days; home and work are where you left them.`, 'family');
    st.legal.bereavementReplies ??= {};
    st.legal.bereavementReplies[key] = { year: st.year, month: st.month, contribution: payShare ? feeLive : 0, funeralCovered, funeralCoverers, funeralUnpaid, flightPaid: flight, attended: !!attend, leave, country, funeralCountry,
      ...(attend ? { travel: { fromCountry: liveCountry, toCountry: funeralCountry, days: tripDays, lostPay, returnedTo: abroad ? `${st.city}, ${getCountry(liveCountry).name}` : null } } : {}) };
    /* Two beats, in human order: the call and the funeral first, the
       estate after. Probate already runs from the death, so the wait
       does not move; only the reading order does. */
    const beat = buildBereavementScene(st, { ...notice, estateBeat: true });
    if (beat) queueScene(st, beat, true); else finishEstate(st, false);
  };
  const muslim = String(p.religion || '').toLowerCase() === 'muslim' || ['egy', 'sau', 'uae'].includes(funeralCountry);
  const timing = muslim
    ? `The burial is ${abroad ? 'tomorrow' : 'today'}, and the aza runs for three evenings after.`
    : `The funeral is in four days, and the family gathers after it.`;
  const call = speaker
    ? (abroad
      ? `${speaker.firstName} called you from ${getCountry(funeralCountry).name}. `
      : `${speaker.firstName} told you at home. `)
    : '';
  const payers = notice.payers || [];
  const splitLine = notice.funeralTotalNative
    ? (payers.length ? `The funeral in ${getCountry(funeralCountry).name} costs ${formatMoney(notice.funeralTotalNative, funeralCountry)} in all, split ${payers.length + 1} ways between you and ${payers.map(x => x.name).join(' and ')}. ` : `The funeral in ${getCountry(funeralCountry).name} costs ${formatMoney(notice.funeralTotalNative, funeralCountry)} in all, and it falls to you alone. `)
      + (payers.length ? payers.map(x => x.paidNative >= x.shareNative
        ? `${x.name} paid ${formatMoney(x.paidNative, funeralCountry)}.`
        : `${x.name} could pay ${formatMoney(x.paidNative, funeralCountry)} of a ${formatMoney(x.shareNative, funeralCountry)} share.`).join(' ') + ' ' : '')
      + `Your share is ${formatMoney(notice.funeralShareNative ?? fee, funeralCountry)}${funeralCountry !== country ? `, which is ${formatMoney(fee, country)} in your money` : ''}. `
    : `Your share of the funeral costs is ${formatMoney(fee, country)}. `;
  const attendQuote = leaveQuote(S);
  const travelLine = abroad
    ? `You live in ${getCountry(liveCountry).name}. A return flight there costs ${formatMoney(flightCost, liveCountry)} and the trip is ${tripDays} days${S.career?.employed && S.career?.job ? `, and you would have to ask ${S.career.job.employer} for the days${attendQuote.lostPay > 0 ? ` (${attendQuote.unpaidDays} of them unpaid, ${formatMoney(attendQuote.lostPay, liveCountry)} of pay lost)` : ''}` : ''}. ${kafeelExit() ? `Leaving needs an exit/re-entry permit from your kafeel (${kafeelExit()}); he may stall it, and then you miss the burial. ` : ''}${travelLock ? travelLock + ' ' : ''}`
    : (S.career?.employed && S.career?.job && attendQuote.lostPay > 0
      ? `Going means ${tripDays} days away from ${S.career.job.employer}, ${attendQuote.unpaidDays} of them unpaid (${formatMoney(attendQuote.lostPay, liveCountry)} of pay lost). ` : '');
  /* A child is not asked for funeral money or a flight (phase2 guard,
     phase3 card). The adults settle the estate and the funeral bill;
     probate still records the child's share. */
  if (notice.childhood || (S.player?.age || 0) < 18) {
    const relWord = p.role === 'father' ? 'father' : 'mother';
    const carer = otherParent || livingSibs.find(x => x.age >= 18) || speaker;
    const childText = call + deathSentence(p, p.relationLabel || p.role) + ' ' + timing + ' '
      + (carer ? `${carer.firstName} will look after you now. ` : 'The family is deciding who you will live with. ')
      + `The adults are handling the funeral costs and what your ${relWord} left behind. None of that is yours to pay or decide while you are still a child.`;
    const childReply = (st, how) => {
      if (answered(st)) return;
      if (how === 'close') {
        for (const kin of familyThere) rememberDeed(st, kin, 'visited', `Stayed close to the family after your ${relWord} died.`, { affection: 8, trust: 6 });
        recordJournal(st, `You stayed close to ${carer ? carer.firstName : 'the family'} through the burial and the aza. The house felt wrong without your ${relWord}, but you were not alone in it.`, 'family');
      } else if (how === 'questions') {
        if (carer) rememberDeed(st, carer, 'visited', `Asked hard questions after your ${relWord} died and was answered honestly.`, { affection: 5, trust: 8 });
        st.player.vitals.stress = clamp(st.player.vitals.stress + 3);
        recordJournal(st, `You asked ${carer ? carer.firstName : 'the family'} what happened, and why, and what happens to you now. Some answers helped. Some did not.`, 'family');
      } else {
        st.player.vitals.happiness = clamp(st.player.vitals.happiness - 4);
        st.player.vitals.stress = clamp(st.player.vitals.stress + 5);
        recordJournal(st, `You kept something of your ${relWord}'s and said little. The grief went quiet, not away.`, 'family');
      }
      const covered = coverFuneral(st, siblingShortfallNative + playerShareNative, true);
      st.legal.bereavementReplies ??= {};
      st.legal.bereavementReplies[key] = { year: st.year, month: st.month, contribution: 0, flightPaid: 0, attended: true, childhood: true, how, country, funeralCountry, ...covered };
      finishEstate(st, true);
    };
    return { key, category: 'family', maxPerLife: 99, recurring: true, speakerId: notice.speakerId, bereavementSnapshot: notice, title: 'Remembering ' + p.firstName, text: childText, choices: [
      { label: `Stay close to ${carer ? carer.firstName : 'the family'}`, effect: st => childReply(st, 'close') },
      { label: 'Ask what happened, and what happens now', effect: st => childReply(st, 'questions') },
      { label: `Keep something of your ${relWord}'s and say little`, effect: st => childReply(st, 'quiet') }
    ] };
  }
  const fortune = notice.fortuneSuccession;
  const fortuneLawWords = fortune?.heirShares?.length
    ? `divided by the same inheritance law as the rest of the estate${fortune.lawLabel ? ` (${fortune.lawLabel})` : ''} between ${fortune.n === 1 ? 'you alone' : fortune.n + ' heirs'}`
    : `split equally between ${fortune?.n === 1 ? 'you alone' : (fortune?.n || 0) + ' of you'}`;
  const personalShare = notice.settlement?.lines?.find(l => l.id === 'player')?.amount || 0;
  const fortuneLine = fortune
    ? fortune.frozen
      ? ` Separately, the family fortune is not in the probate lines above. Its fund and other assets (${formatMoney(fortune.cashAssets, country)}) are ${fortuneLawWords}${fortune.tax > 0 ? ` after estate tax of ${formatMoney(fortune.tax, country)}` : ''}${fortune.charity > 0 ? ` and ${formatMoney(fortune.charity, country)} to charity` : ''} — ${formatMoney(fortune.playerCash, country)} to you in cash${fortune.n > 1 ? ', and the rest to the other heirs by their shares under that law' : ''}${fortune.companyName && fortune.stakeEachPct > 0 ? `, and your share of ${fortune.companyName} rises by ${Math.round(fortune.stakeEachPct * 10) / 10}%` : ''}. That settlement pays once, on its own, with probate in ${MONTH_NAMES[((fortune.dueMonth || 1) - 1) % 12]} ${fortune.dueYear}; it is not paid again here. Altogether probate pays you ${formatMoney(personalShare + fortune.playerCash, country)} in cash: ${formatMoney(personalShare, country)} from the personal estate above and ${formatMoney(fortune.playerCash, country)} from the family fortune.`
      : ` Separately, the family fortune is not in the probate lines above. When the family accounts close for the year, its fund and other assets (about ${aboutMoney(fortune.cashAssets, country)}) are ${fortuneLawWords}${fortune.tax > 0 ? ' after estate tax' : ''} — about ${aboutMoney(fortune.cashEach, country)} to you in cash${fortune.n > 1 ? ', and the rest to the other heirs by their shares under that law' : ''}${fortune.companyName && fortune.stakeEachPct > 0 ? `, and your share of ${fortune.companyName} rises by about ${Math.round(fortune.stakeEachPct * 10) / 10}%` : ''}. That settlement pays once, on its own; it is not paid again here.`
    : '';
  /* The fortune home is inside those assets, and what happens to it
     is a choice with its figures printed here, not a sale by default
     nobody was told about. The cash figures are the frozen ones
     probate pays. */
  const fortuneHomeLine = fortune?.home && fortune.n > 1
    ? ` Inside the fortune, ${fortune.home.label} is worth ${formatMoney(fortune.home.value, country)}. Keep it with the other heirs and your cash from the fortune is ${formatMoney(fortune.home.keepCashPlayer, country)}. Buy the other heirs out and it is yours alone${fortune.home.buyoutPay > 0 ? `, for ${formatMoney(fortune.home.buyoutPay, country)} of your own money on top of your share` : ', paid from your share alone'}. Sell it and your cash from the fortune is ${formatMoney(fortune.home.sellCash, country)}. If you do not choose, ${fortune.home.defaultChoice === 'keep' ? 'you keep it with the other heirs, because you live there' : 'it is sold and the money is split'}.`
    : fortune?.home
      ? ` Inside the fortune, ${fortune.home.label} is worth ${formatMoney(fortune.home.value, country)} and passes to you with it.`
      : '';
  if (notice.estateBeat) {
    const beatKey = 'estate_beat_' + p.id;
    const beatAnswered = st => !!st.legal.estateBeatReplies?.[beatKey] || !!st.legal.estateAssetReplies?.['estate_assets_' + p.id] || !!st.legal.fortuneHomeReply;
    const assetScene = buildEstateAssetScene(S, notice);
    /* The fortune home choice rides on this card when no other asset
       choice is on it; otherwise it is delivered in a quiet month
       before probate pays, and the default above stands until then. */
    const fortuneHomeScene = !assetScene ? buildFortuneHomeScene(S) : null;
    const beatText = 'The burial is done. Now the family goes through what ' + p.firstName + ' left behind. '
      + estateSentence(S, p, notice) + fortuneLine + fortuneHomeLine + (assetScene ? ' ' + assetScene.text : '');
    /* Weak8-B: let probate run was the only answer on a divided
       estate with nothing to keep or co-own, but a share can be
       given up. Renouncing moves the player's exact line to the
       other heirs by their recorded fractions; giving it to
       charity moves it to the charity line probate already pays.
       Both are locked where there is no divided share to give, or
       where a company also passes to the player, because giving up
       the cash while keeping the company would not be giving up
       the share. The family fortune, where there is one, is a
       separate settlement and is not touched. */
    const mineLine = notice.settlement?.lines?.find(l => l.id === 'player');
    const otherLines = (notice.settlement?.lines || []).filter(l => l.id !== 'player');
    const companyToPlayer = (notice.settlement?.companies || []).some(c => c.heirId === 'player');
    const giveUpLock = (toHeirs) => {
      if (beatAnswered(S)) return 'You have already answered this.';
      if (!notice.settlement || !mineLine || !(mineLine.amount > 0))
        return 'There is no divided share of yours on this record to give up.';
      if (companyToPlayer)
        return 'A company in this estate also passes to you, so the cash share cannot be given up on its own.';
      if (toHeirs && !otherLines.length)
        return 'There are no other heirs on this record. The charity choice is the way to give the share up.';
      return '';
    };
    const giveUpShare = (st, toHeirs) => {
      if (beatAnswered(st) || giveUpLock(toHeirs)) return;
      const split = structuredClone(notice.settlement);
      const mine = split.lines.find(l => l.id === 'player');
      const amount = mine.amount;
      const others = split.lines.filter(l => l.id !== 'player');
      mine.amount = 0;
      if (toHeirs) {
        const weights = others.map(l => Math.max(0, Number(l.fraction) || 0));
        const totalWeight = weights.reduce((n, w) => n + w, 0) || others.length;
        let handed = 0;
        others.forEach((l, i) => {
          const extra = i === others.length - 1 ? amount - handed
            : Math.floor(amount * (totalWeight ? (weights[i] || 0) / totalWeight : 1 / others.length));
          l.amount += extra; handed += extra;
        });
        split.playerShareRenounced = { amount, to: 'heirs' };
      } else {
        split.charity = (Number(split.charity) || 0) + amount;
        split.playerShareRenounced = { amount, to: 'charity' };
      }
      st.legal.estateBeatReplies ??= {};
      st.legal.estateBeatReplies[beatKey] = { year: st.year, month: st.month, choice: toHeirs ? 'renounced' : 'charity', amount };
      if (toHeirs) {
        for (const l of others) {
          const heir = st.people[l.id];
          if (heir?.alive) rememberDeed(st, heir, 'helped_money',
            `You gave up your share of ${p.firstName}’s estate so the other heirs would have it.`,
            { affection: 4, trust: 6 });
        }
        recordJournal(st, `You gave up your ${formatMoney(amount, estateCountry)} share of ${p.firstName}’s personal estate to the other heirs. Probate will pay it to them by their shares, and none of it comes to you.`, 'inheritance');
      } else {
        st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3);
        recordJournal(st, `You gave your ${formatMoney(amount, estateCountry)} share of ${p.firstName}’s personal estate to charity. Probate will pay it to charity, and none of it comes to you.`, 'inheritance');
      }
      const dueAbs = (notice.year || st.year) * 12 + (notice.month || st.month || 1) + (notice.probateMonths || 2);
      startProbate(st, { ...notice, settlement: split, dueYear: notice.dueYear || split.dueYear || Math.floor((dueAbs - 1) / 12), dueMonth: notice.dueMonth || split.dueMonth || ((dueAbs - 1) % 12) + 1 }, 'sell');
    };
    const choices = assetScene ? assetScene.choices : fortuneHomeScene ? fortuneHomeScene.choices : [{
      label: notice.settlement ? 'Let probate run its course' : 'Accept your share',
      available: () => !beatAnswered(S),
      lockReason: () => 'You have already answered this.',
      effect: st => {
        if (beatAnswered(st)) return;
        st.legal.estateBeatReplies ??= {};
        st.legal.estateBeatReplies[beatKey] = { year: st.year, month: st.month };
        finishEstate(st, false);
      }
    }, {
      label: mineLine?.amount > 0 ? `Give up your share to the other heirs · ${formatMoney(mineLine.amount, estateCountry)}` : 'Give up your share to the other heirs',
      available: () => !giveUpLock(true),
      lockReason: () => giveUpLock(true),
      effect: st => giveUpShare(st, true)
    }, {
      label: mineLine?.amount > 0 ? `Give your share to charity · ${formatMoney(mineLine.amount, estateCountry)}` : 'Give your share to charity',
      available: () => !giveUpLock(false),
      lockReason: () => giveUpLock(false),
      effect: st => giveUpShare(st, false)
    }];
    return { key: beatKey, category: 'family', maxPerLife: 99, recurring: true, speakerId: notice.speakerId, bereavementSnapshot: notice, title: p.firstName + '\u2019s estate', text: beatText, choices };
  }
  const text = call + deathSentence(p, p.relationLabel || p.role) + ' ' + timing + ' ' + splitLine + travelLine
    + 'What ' + p.firstName + ' left behind is gone through after the burial, not on this call. '
    + 'The funeral share is a family matter, and your family will remember what you did.';
  const lockFor = due => () => answered(S) ? 'You have already answered this.' : cashShortReason(S, due, liveCountry);
  const attendDue = share => flightCost + localAttendCost + leaveQuote(S).lostPay + (share ? feeLive : 0);
  const attendLockFor = share => () => answered(S) ? 'You have already answered this.' : travelLockNow() || cashShortReason(S, attendDue(share), liveCountry);
  const choices = abroad ? [
    { label: `Ask work for days, fly there and back and pay your share · ${formatMoney(attendDue(true), liveCountry)}`, available: () => !answered(S) && !travelLockNow() && S.money.cash >= attendDue(true), lockReason: attendLockFor(true), effect: st => reply(st, { attend: true, payShare: true }) },
    { label: `Fly there and back, but do not pay your share · ${formatMoney(attendDue(false), liveCountry)}`, available: () => !answered(S) && !travelLockNow() && S.money.cash >= attendDue(false), lockReason: attendLockFor(false), effect: st => reply(st, { attend: true, payShare: false }) },
    { label: `Stay where you are and send your share · ${formatMoney(feeLive, liveCountry)}`, available: () => !answered(S) && S.money.cash >= feeLive, lockReason: lockFor(feeLive), effect: st => reply(st, { attend: false, payShare: true }) },
    { label: 'Stay and send nothing', effect: st => reply(st, { attend: false, payShare: false }) }
  ] : [
    { label: `Go to the burial and pay your share · ${formatMoney(attendDue(true), liveCountry)}`, available: () => !answered(S) && S.money.cash >= attendDue(true), lockReason: lockFor(attendDue(true)), effect: st => reply(st, { attend: true, payShare: true }) },
    { label: `Go, but do not pay your share · ${formatMoney(attendDue(false), liveCountry)} to attend`, available: () => !answered(S) && S.money.cash >= attendDue(false), lockReason: lockFor(attendDue(false)), effect: st => reply(st, { attend: true, payShare: false }) },
    { label: `Stay away and send your share · ${formatMoney(feeLive, liveCountry)}`, available: () => !answered(S) && S.money.cash >= feeLive, lockReason: lockFor(feeLive), effect: st => reply(st, { attend: false, payShare: true }) },
    { label: 'Stay away and send nothing', effect: st => reply(st, { attend: false, payShare: false }) }
  ];
  return { key, category: 'family', maxPerLife: 99, recurring: true, speakerId: notice.speakerId, bereavementSnapshot: notice, title: 'Remembering ' + p.firstName, text, choices };
}
export function restoreBereavementScene(S, saved) { return saved?.bereavementSnapshot ? buildBereavementScene(S, saved.bereavementSnapshot) : null; }

/* Probate pays the snapshot lines, once. Called every turn; a pending
   estate not yet due, or already paid, does nothing. */
export function tickPendingEstates(S) {
  const pending = S.money?.pendingEstates;
  if (!Array.isArray(pending) || !pending.length) return 0;
  const now = S.year * 12 + (S.month || 1);
  let paidCount = 0;
  for (const entry of [...pending]) {
    if (!entry || typeof entry !== 'object') continue;
    /* An old entry with no due date is due now: the old promise is
       paid once, not left pending for ever. */
    if (!entry.dueYear || !entry.dueMonth) { entry.dueYear = S.year; entry.dueMonth = S.month || 1; }
    const due = entry.dueYear * 12 + entry.dueMonth;
    if (now < due || entry.status === 'blocked') continue;
    /* Pay first, remove after: an unpayable estate is kept and marked,
       never dropped and lost. */
    const result = payPendingEstate(S, entry);
    if (result === true || result === 'already') {
      S.money.pendingEstates = S.money.pendingEstates.filter(e => e !== entry);
      if (result === true) paidCount++;
    } else {
      entry.status = 'blocked';
      entry.blockedReason = 'The estate record or the person is missing from this save, so probate cannot pay it yet.';
      recordJournal(S, 'Probate on an estate could not be paid: the record is incomplete in this save. It is kept on file, not dropped.', 'inheritance');
    }
  }
  return paidCount;
}

function payPendingEstate(S, entry) {
  const p = S.people[entry.personId];
  const split = entry.settlement;
  /* An old or damaged record with no estate or no lines is kept and
     marked blocked by the caller, never crashed on and never paid. */
  if (!p || !split || !split.estate || !Array.isArray(split.lines)) return false;
  S.money.estateReceipts ??= [];
  S.money.parentEstateReceipts ??= [];
  const sameEntry = r => r.personId === p.id && (r.supplementalFrom || null) === (entry.supplementalFrom || null)
    && (r.supplementalTag || null) === (entry.supplementalTag || null);
  if (S.money.estateReceipts.some(sameEntry)) return 'already';
  if (!entry.supplementalFrom && S.money.parentEstateReceipts.some(r => r.personId === p.id)
    && (p.role === 'father' || p.role === 'mother') && !split.fortune) return 'already';
  const estateCountry = entry.estateCountry || p.residenceCountry || S.country;
  const money = (v) => formatMoney(v, estateCountry);
  const parts = split.estate.parts || [];
  const home = parts.find(x => x.kind === 'home');
  const car = parts.find(x => x.kind === 'car');
  const choice = entry.assetChoice || 'sell';
  /* Cash each heir gets, in estate money. A kept home or car comes off
     the player's cash; a co-owned home comes off every heir's cash by
     their share of it. The lines themselves do not change. */
  const cashOf = (line) => {
    let cash = line.amount;
    if (choice === 'keep' && line.id === 'player') {
      if (home) cash -= home.amount;
      if (car) cash -= car.amount;
    }
    if (choice === 'coown' && home) cash -= Math.round(home.amount * line.fraction);
    return cash;
  };
  const receipts = [];
  const journalBits = [];
  /* A share whose heir died during the wait goes to that heir's own
     estate and heirs, on a supplemental probate two months on. One
     builder for the cash, fortune and home redirects, so the three
     cannot drift apart. A missing heir record settles to charity and
     the state, named, instead of vanishing. */
  const supplemental = (heirId, amountNative, country, from, tag) => {
    const heir = S.people[heirId];
    const sub = heir ? estateSettlement(S, heirId, { pool: amountNative, chargesApplied: true }) : null;
    const dueAbs = S.year * 12 + (S.month || 1) + 2;
    return startProbate(S, {
      personId: heirId, estateCountry: country, supplementalFrom: from, supplementalTag: tag || null,
      dueYear: Math.floor((dueAbs - 1) / 12), dueMonth: ((dueAbs - 1) % 12) + 1,
      settlement: {
        ok: !!sub?.ok, reason: sub?.reason || null, law: sub?.law || null, lawLabel: sub?.lawLabel || null,
        estate: { total: amountNative, debts: 0, debtsPaid: 0, debtsUnpaid: 0, net: amountNative, parts: [{ kind: 'savings', label: 'savings', amount: amountNative }], homeToSpouse: null, country },
        charity: 0, charityPct: 0, estateTax: 0, tax: 0, distributable: sub?.ok ? amountNative : 0,
        lines: sub?.ok ? sub.lines : [], companies: [], fortune: null, disposition: sub?.ok ? 0 : amountNative
      }
    }, 'sell');
  };
  for (const line of split.lines) {
    const cashNative = cashOf(line);
    if (line.id === 'player') {
      const cashPlayer = Math.round(convertCurrency(cashNative, estateCountry, S.country, S.year));
      if (cashPlayer !== 0) {
        moneyEvent(S, cashPlayer, {
          line: m => 'Probate finished on ' + ((p.role === 'mother' || p.role === 'father') ? 'your ' + p.role : p.fullName) + '\u2019s estate. '
            + (cashNative >= 0
              ? 'You received ' + m + (estateCountry !== S.country ? ' (' + money(cashNative) + ' at this month\u2019s rate)' : '') + ' as your share.'
              : 'You paid ' + m + (estateCountry !== S.country ? ' (' + money(-cashNative) + ' at this month\u2019s rate)' : '') + ' to the other heirs for what you kept.'),
          label: 'Estate share from ' + p.firstName, category: 'inheritance'
        });
      } else {
        const fortuneCash = split.fortune?.playerCash || 0;
        recordJournal(S, split.playerShareRenounced
          ? 'Probate finished on ' + p.fullName + '\u2019s estate. Your ' + money(split.playerShareRenounced.amount) + ' share went to ' + (split.playerShareRenounced.to === 'charity' ? 'charity' : 'the other heirs') + ', as you chose, and no cash from the personal estate came to you' + (fortuneCash > 0 ? '; the family fortune pays you ' + formatMoney(fortuneCash, S.country) + ' in cash at this same probate.' : '.')
          : fortuneCash > 0
          ? 'Probate finished on ' + p.fullName + '\u2019s estate. From the personal estate your share was the things you kept; the family fortune pays you ' + formatMoney(fortuneCash, S.country) + ' in cash at this same probate, so ' + formatMoney(fortuneCash, S.country) + ' in cash changes hands altogether.'
          : 'Probate finished on ' + p.fullName + '\u2019s estate. Your share was the things you kept; no cash changed hands.', 'inheritance');
      }
      S.money.parentEstateReceipts.push({ personId: p.id, amount: cashPlayer, country: S.country, year: S.year });
    } else {
      const heir = S.people[line.id];
      if (!heir && cashNative > 0) {
        /* No person record is left to probate, so the share settles
           here, to charity and the state, with its own receipt. */
        receipts.push({ personId: p.id, heirId: 'charity_state', amountNative: cashNative, cashNative, estateCountry, supplementalFrom: entry.supplementalFrom || null, supplementalTag: entry.supplementalTag || null, year: S.year, month: S.month });
        journalBits.push(line.name + '\u2019s ' + money(cashNative) + ' went to charity and the state, because no heir record is left in this save');
      } else if (heir && !heir.alive && cashNative > 0) {
        supplemental(line.id, cashNative, estateCountry, p.id, null);
        journalBits.push(line.name + '\u2019s ' + money(cashNative) + ' went to their own estate, because they died before probate paid');
      } else if (heir && !heir.alive && cashNative < 0) {
        /* A dead heir whose co-owned home share costs more than their
           cash share owes the difference; it is recorded as estate
           debt on their record, not credited as negative savings. */
        heir.estateDebtLocal = (Number(heir.estateDebtLocal) || 0)
          + Math.round(convertCurrency(-cashNative, estateCountry, heir.residenceCountry || estateCountry, S.year));
        journalBits.push(line.name + ' owed ' + money(-cashNative) + ' for their share of the home, recorded against their estate');
      } else if (heir && cashNative !== 0) {
        heir.career ??= {};
        const heirCountry = heir.residenceCountry || estateCountry;
        const converted = Math.round(convertCurrency(cashNative, estateCountry, heirCountry, S.year));
        const next = (Number(heir.career.savingsLocal) || 0) + converted;
        if (next < 0) {
          /* What their savings cannot cover is estate debt, paid over
             time like a company charge, not a negative savings figure. */
          heir.estateDebtLocal = (Number(heir.estateDebtLocal) || 0) - next;
          heir.career.savingsLocal = 0;
        } else heir.career.savingsLocal = next;
        if ((Number(heir.age) || 0) < 18 && cashNative > 0) heir.career.estateHeldFrom = { fromId: p.id, year: S.year, untilAge: 18 };
        journalBits.push(cashNative > 0
          ? line.name + ' received ' + money(cashNative) + ' in cash' + ((Number(heir.age) || 0) < 18 ? ', held in their own savings until 18 because there is no trustee' : '')
          : line.name + ' paid ' + money(-cashNative) + ' for their share of the home');
      } else if (cashNative !== 0) {
        journalBits.push(line.name + ' received ' + money(cashNative) + ' in cash');
      }
    }
    receipts.push({ personId: p.id, heirId: line.id, amountNative: line.amount, cashNative, estateCountry, supplementalFrom: entry.supplementalFrom || null, supplementalTag: entry.supplementalTag || null, year: S.year, month: S.month });
  }
  if (split.charity > 0) {
    receipts.push({ personId: p.id, heirId: 'charity', amountNative: split.charity, cashNative: split.charity, estateCountry, supplementalFrom: entry.supplementalFrom || null, supplementalTag: entry.supplementalTag || null, year: S.year, month: S.month });
    journalBits.push('charity received ' + money(split.charity));
  }
  if (split.disposition > 0) {
    receipts.push({ personId: p.id, heirId: 'charity_state', amountNative: split.disposition, cashNative: split.disposition, estateCountry, supplementalFrom: entry.supplementalFrom || null, supplementalTag: entry.supplementalTag || null, year: S.year, month: S.month });
    journalBits.push(money(split.disposition) + ' went to charity and the state, because no heir is recorded');
  }
  if (split.estate.debts > 0) journalBits.push(split.estate.debtsUnpaid > 0
    ? 'debts of ' + money(split.estate.debtsPaid) + ' were paid and ' + money(split.estate.debtsUnpaid) + ' was left unpaid'
    : 'debts of ' + money(split.estate.debts) + ' were paid');
  if (split.estateTax > 0) journalBits.push('inheritance tax of ' + money(split.estateTax) + ' was paid');
  if (journalBits.length) recordJournal(S, 'From ' + p.fullName + '\u2019s estate: ' + journalBits.join('; ') + '.', 'inheritance');
  /* The things themselves. */
  if (home && (choice === 'keep' || choice === 'coown')) {
    const mine = split.lines.find(l => l.id === 'player');
    const sharePct = choice === 'keep' ? 100 : Math.round((mine?.fraction || 0) * 10000) / 100;
    const nativeValue = choice === 'keep' ? home.amount : Math.round(home.amount * (mine?.fraction || 0));
    const propId = 'prop_inherited_' + p.id;
    if (!(S.housing.properties || []).some(x => x.id === propId)) {
      S.housing.properties ??= [];
      S.housing.properties.push({
        id: propId, catalogId: home.asset?.id || null,
        name: home.label.replace(/^the /, '').replace(/^./, c => c.toUpperCase()),
        shape: home.asset?.kind || 'apartment', finishing: null, furnishedRooms: {}, upgrades: [],
        country: home.asset?.country || estateCountry, city: p.city || S.city, tier: home.asset?.tier || null,
        rooms: null, areaM2: null, gardenM2: 0, poolM2: 0, terraceM2: 0, courtyardM2: 0, parkingM2: 0,
        footprintM2: 0, plotM2: 0, outdoorAnnualNative: 0, unitId: null, styleId: null,
        hasGarden: false, hasPool: false,
        nativeValue, fullNativeValue: home.amount,
        valueInPlayerMoney: Math.round(convertCurrency(nativeValue, estateCountry, S.country, S.year)),
        valueYear: S.year, purchaseYear: null, purchaseMonth: null, boughtYear: null, boughtMonth: null,
        nativeMonthlyRent: 0, rentedOut: false,
        nativeInstallmentRemaining: 0, installmentRemaining: 0, nativeMonthlyInstallment: 0,
        installmentMarkupShare: 0, monthsLeft: 0, missedMonths: 0, bankLoan: null,
        coOwners: choice === 'coown' ? split.lines.filter(l => l.id !== 'player').map(l => ({ personId: l.id, name: l.name, sharePct: Math.round(l.fraction * 10000) / 100 })) : [],
        ownershipSharePct: sharePct, inheritedFrom: p.id
      });
    }
    recordJournal(S, choice === 'keep'
      ? 'You kept ' + home.label + ' from the estate. It is yours now.'
      : 'You co-own ' + home.label + ' with the other heirs. Your share is ' + sharePct + '%.', 'inheritance');
    if (S.housing.mode === 'parents' && (home.asset?.country || estateCountry) === S.country) {
      S.housing.mode = 'owned'; S.housing.currentHomeId = propId;
      S.housing.currentHomeName = home.label.replace(/^the /, '').replace(/^./, c => c.toUpperCase());
      S.housing.monthlyRent = 0;
    }
  } else if (home && choice === 'sell' && S.housing.mode === 'parents'
      && ![S.relations.fatherId, S.relations.motherId].some(id => S.people[id]?.alive)) {
    /* The family home was sold and nobody's parents live there now. */
    S.housing.mode = 'rent'; S.housing.currentHomeId = null;
    S.housing.currentHomeName = 'Rented home';
    S.housing.monthlyRent = Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year));
    recordJournal(S, 'The family home was sold. You rent from now, at ' + formatMoney(S.housing.monthlyRent, S.country) + ' a month.', 'inheritance');
  }
  if (car && choice === 'keep') {
    const carId = 'car_inherited_' + p.id;
    S.cars ??= [];
    if (!S.cars.some(c => c.id === carId)) {
      S.cars.push({
        id: carId, catalogId: car.asset?.id || null, name: car.asset?.name || 'Car',
        tier: null, class: null, body: null, colorHex: '#1D3557', colorName: 'Metallic', trimLabel: null, mods: [],
        boughtYear: S.year, boughtMonth: S.month, manufYear: car.asset?.manufYear || car.asset?.boughtYear || S.year, country: car.asset?.country || estateCountry,
        /* valueLocal mirrors nativeValue in the estate country's money;
           readers convert at read, never relabel. */
        valueLocal: Math.round(Number(car.amount) || 0),
        nativeValue: Math.round(Number(car.amount) || 0),
        monthlyUpkeep: 0, condition: 80, inheritedFrom: p.id
      });
    }
    recordJournal(S, 'You kept ' + car.label + ' from the estate. It is yours now.', 'inheritance');
  }
  /* The frozen fortune pays on the same due date, once. A sibling who
     died during the wait has their cash redirected to their own estate. */
  let fortunePaid = false;
  if (split.fortune && !entry.supplementalFrom) {
    const paid = payFrozenSuccession(S, split.fortune);
    fortunePaid = !!paid;
    for (const r of paid?.redirected || []) {
      const heir = S.people[r.id];
      if (!(r.amountNative > 0)) continue;
      supplemental(r.id, r.amountNative, S.country, 'family_fortune_' + p.id, null);
      recordJournal(S, (heir?.fullName || 'An heir') + '\u2019s share of the family fortune, ' + formatMoney(r.amountNative, S.country) + ', went to their own estate, because they died before it was paid.', 'inheritance');
    }
  }
  /* A home left to the surviving spouse is theirs, never deleted: if it
     never moved and they have since got a home of their own, its value
     is paid to them instead. */
  const hts = split.estate.homeToSpouse;
  if (hts && p.assets?.home && !p.assets.home.estate) {
    const spouse = S.people[hts.spouseId];
    if (spouse?.alive && !spouse.assets?.home) {
      spouse.assets = spouse.assets || {}; spouse.assets.home = p.assets.home;
      recordJournal(S, spouse.fullName + ' keeps living in ' + hts.label + '.', 'inheritance');
    } else if (spouse?.alive) {
      spouse.career ??= {};
      spouse.career.savingsLocal = (Number(spouse.career.savingsLocal) || 0)
        + Math.round(convertCurrency(hts.amount, estateCountry, spouse.residenceCountry || estateCountry, S.year));
      recordJournal(S, hts.label + ' was sold and ' + money(hts.amount) + ' went to ' + spouse.fullName + ', who already has a home.', 'inheritance');
    } else if (hts.amount > 0) {
      /* The spouse died during the wait: the home was kept out of the
         divided pool for them, so its value goes to their own estate
         on its own supplemental probate, not deleted with the record. */
      supplemental(hts.spouseId, hts.amount, estateCountry, p.id, 'home_to_spouse');
      recordJournal(S, hts.label + ' was sold and ' + money(hts.amount) + ' went to ' + hts.spouseName + '\u2019s own estate, because they died before probate paid.', 'inheritance');
    }
    delete p.assets.home;
  }
  /* The companies transfer now, on the probate date, by the shares
     and charges printed on the death record — not at the death. The
     charge is paid from what probate has just paid each heir. A
     supplemental cash probate never touches companies: the dead
     heir's own estate record handles theirs. */
  if (!entry.supplementalFrom && (split.companies?.length || split.companyPlan)) {
    transferProbateCompanies(S, p, split);
  }
  /* What is left on the dead person's record: the savings part was spent
     on debts, tax, charity and the cash shares, with sold things paying
     their part. Nothing is left stranded. Estate-flagged fortune assets
     leave only when the fortune itself has paid. */
  const savingsPart = (parts.find(x => x.kind === 'savings') || {}).amount || 0;
  if (p.career) p.career.savingsLocal = Math.max(0, (Number(p.career.savingsLocal) || 0) - savingsPart);
  if (p.assets) {
    if (!p.assets.home?.estate || fortunePaid) delete p.assets.home;
    if (!p.assets.car?.estate || fortunePaid) delete p.assets.car;
  }
  p.estateHeld = false;
  S.money.estateReceipts.push(...receipts);
  return true;
}

export function buildParentCareSupportScene(S,q){
 if((S.player?.age||0)<18)return null;
 const p=S.people[q?.personId];if(!p?.alive)return null;
 const amount=Math.round(convertCurrency(q.amount,q.country,S.country,S.year));
 const answered=st=>!!st.legal.parentCareReplies?.[q.key];
 const reply=(st,sendAmt)=>{if(answered(st)||!st.people[p.id]?.alive)return;if(sendAmt&&!givePersonalMoney(st,p.id,sendAmt).ok)return;st.legal.parentCareReplies??={};st.legal.parentCareReplies[q.key]={year:st.year,amount:sendAmt||0,country:st.country,personId:p.id};noteSocialContact(st,st.people[p.id]);rememberDeed(st,st.people[p.id],sendAmt?'helped_money':'called','Checked in about care support.',{affection:sendAmt>=amount?10:sendAmt?6:4,trust:sendAmt>=amount?8:sendAmt?5:2});recordJournal(st,sendAmt?'You sent '+p.firstName+' '+formatMoney(sendAmt,st.country)+' for care. It does not decide how their health turns out.':'You called '+p.firstName+' about their care and sent no money.','family');};
 return{key:q.key,category:'family',speakerId:p.id,parentCareSnapshot:q,title:'Care Support for '+p.firstName,text:p.firstName+' could use '+formatMoney(amount,S.country)+' for care '+MODELLED_MARK+'. You can send it from your cash, send half, or just call. Nothing here books a flight or decide how their health turns out.',choices:[{label:'Send '+formatMoney(amount,S.country),available:()=>S.money.cash>=amount&&!answered(S),lockReason:()=>answered(S)?'You have already answered this.':cashShortReason(S,amount),effect:st=>reply(st,amount)},{label:'Call · no payment',effect:st=>reply(st,0)},{label:'Send half · '+formatMoney(Math.round(amount/2),S.country),available:()=>S.money.cash>=Math.round(amount/2)&&!answered(S),lockReason:()=>answered(S)?'You have already answered this.':cashShortReason(S,Math.round(amount/2)),effect:st=>reply(st,Math.round(amount/2))}]};
}
export function restoreParentCareSupportScene(S,saved){return saved?.parentCareSnapshot?buildParentCareSupportScene(S,saved.parentCareSnapshot):null;}
export function buildGrownChildGiftScene(S,q){
 const p=S.people[q?.personId];if(!p?.alive||!S.relations.childIds.includes(p.id)||p.age<20||S.player.age<55)return null;
 const country=p.residenceCountry||S.country,amount=Math.round(convertCurrency(q.amount,q.country,S.country,S.year)),native=Math.round(convertCurrency(amount,S.country,country,S.year));
 const answered=st=>!!st.legal.childGiftReplies?.[q.key];
 const reply=(st,acceptAmt)=>{const child=st.people[p.id];if(answered(st)||!child?.alive||!st.relations.childIds.includes(child.id)||child.age<20||st.player.age<55)return;const needed=Math.round(convertCurrency(acceptAmt,st.country,child.residenceCountry||st.country,st.year));if(acceptAmt&&(child.career?.savingsLocal||0)<needed)return;if(acceptAmt){child.career.savingsLocal-=needed;walletMove(st,acceptAmt,'Funded gift from '+child.firstName,'family');}st.legal.childGiftReplies??={};st.legal.childGiftReplies[q.key]={personId:p.id,amount:acceptAmt||0,country:st.country,year:st.year};noteSocialContact(st,child);rememberDeed(st,child,'contact','Shared a family call.',{affection:6,respect:4});recordJournal(st,acceptAmt?'You accepted '+formatMoney(acceptAmt,st.country)+' from '+child.firstName+', paid from their savings.'+(acceptAmt<amount?' The rest stayed with them.':''):'Declined '+child.firstName+' gift and stayed in touch.','family');};
 return{key:q.key,category:'family',speakerId:p.id,childGiftSnapshot:q,title:p.firstName+' Offers a Gift',text:p.firstName+' offers '+formatMoney(amount,S.country)+'. If you accept, the money moves from their savings into your cash. You can also take half and leave them the rest.',choices:[{label:'Accept '+formatMoney(amount,S.country),available:()=>!answered(S)&&(p.career?.savingsLocal||0)>=native,lockReason:()=>answered(S)?'You have already answered this.':p.firstName+' no longer has '+formatMoney(amount,S.country)+' in savings to give.',effect:st=>reply(st,amount)},{label:'Decline and stay in touch',effect:st=>reply(st,0)},{label:'Accept half · '+formatMoney(Math.round(amount/2),S.country),available:()=>!answered(S)&&(p.career?.savingsLocal||0)>=Math.round(native/2),lockReason:()=>answered(S)?'You have already answered this.':p.firstName+' no longer has that much in savings to give.',effect:st=>reply(st,Math.round(amount/2))}]};
}
export function restoreGrownChildGiftScene(S,saved){return saved?.childGiftSnapshot?buildGrownChildGiftScene(S,saved.childGiftSnapshot):null;}

export function buildNpcBirthScene(S,q){
 const parent=S.people[q?.parentId],baby=S.people[q?.babyId];if(!parent?.alive||!baby?.alive)return null;
 const amount=Math.round(convertCurrency(q.giftCost,q.country,S.country,S.year)),key='npc_birth_'+parent.id+'_'+q.year;
 const answered=st=>!!st.legal.birthReplies?.[key];
 const reply=(st,giftAmt)=>{if(answered(st)||!st.people[parent.id]?.alive||!st.people[baby.id]?.alive)return;if(giftAmt&&!givePersonalMoney(st,parent.id,giftAmt).ok)return;st.legal.birthReplies??={};st.legal.birthReplies[key]={parentId:parent.id,babyId:baby.id,amount:giftAmt||0,country:st.country,year:st.year};if(giftAmt)rememberDeed(st,st.people[parent.id],'baby_gift','Sent a gift for the new baby.',{affection:giftAmt>=amount?8:5,respect:giftAmt>=amount?4:3});recordJournal(st,giftAmt?'You sent '+parent.firstName+' '+formatMoney(giftAmt,st.country)+' for '+baby.firstName+'. No visit was planned.':'You congratulated '+parent.firstName+' on '+baby.firstName+'\'s birth. No visit was planned.','family');};
 return{key,category:'family',birthSnapshot:q,title:'A New Baby in the Family',text:parent.firstName+' has a new baby, '+baby.firstName+'. You can send a gift, a smaller gift, or just your congratulations.',choices:[{label:'Send gift · '+formatMoney(amount,S.country),available:()=>S.money.cash>=amount&&!answered(S),effect:st=>reply(st,amount)},{label:'Send congratulations',effect:st=>reply(st,0)},{label:'Send a smaller gift · '+formatMoney(Math.round(amount/2),S.country),available:()=>S.money.cash>=Math.round(amount/2)&&!answered(S),effect:st=>reply(st,Math.round(amount/2))}]};
}
export function restoreNpcBirthScene(S,saved){return saved?.birthSnapshot?buildNpcBirthScene(S,saved.birthSnapshot):null;}

export function buildNpcFamilyTransitionScene(S,q){
 const p=S.people[q?.personId];if(!p?.alive)return null;
 const moving=q.kind==='leavehome',breakup=q.kind==='breakup',jobloss=q.kind==='jobloss';
 const amount=(moving||jobloss)?Math.round(convertCurrency(q.amount,q.country,S.country,S.year)):0,key='npc_'+q.kind+'_'+p.id+'_'+q.year;
 const answered=st=>!!st.legal.familyTransitionReplies?.[key];
 const after=moving?' after leaving home.':breakup?' after the split.':jobloss?' after losing work.':' after their divorce.';
 const reply=(st,mode)=>{const person=st.people[p.id];if(answered(st)||!person?.alive)return;const sendAmt=(moving||jobloss)&&mode==='support'?amount:(moving||jobloss)&&mode==='half'?Math.round(amount/2):0;if(sendAmt&&!givePersonalMoney(st,p.id,sendAmt).ok)return;st.legal.familyTransitionReplies??={};st.legal.familyTransitionReplies[key]={year:st.year,personId:p.id,amount:sendAmt,country:st.country,mode};noteSocialContact(st,person);const couldAfford=jobloss&&mode==='touch'&&st.money.cash>=amount;
   if(jobloss&&mode==='practical')person.jobSearchHelpUntilYear=st.year+1;
   rememberDeed(st,person,mode==='touch'?'contact':'supported_crisis',couldAfford?'Did not help when work was lost, though the money was there.':mode==='touch'?'Stayed in touch.':mode==='practical'?'Helped in practical ways.':'Offered family support.',couldAfford?{affection:-4,trust:-5,resentment:8}:{affection:mode==='support'?10:mode==='touch'?2:6,trust:mode==='support'?8:mode==='touch'?1:5});recordJournal(st,couldAfford?'You stayed in touch with '+p.firstName+' after the job loss and sent nothing, though '+formatMoney(amount,st.country)+' was in your cash. '+p.firstName+' noticed.':mode==='practical'&&jobloss?'You helped '+p.firstName+' look for work: contacts, applications, a word where it counts. No money changed hands; your time did.':mode==='practical'?'You helped '+p.firstName+' in practical ways'+after+' No money changed hands; your time did.':mode==='half'?'You sent '+p.firstName+' half the support, '+formatMoney(sendAmt,st.country)+after:(mode==='support'?'Supported ':'Stayed in touch with ')+p.firstName+after,'family');};
 const otherFirst=S.people[q.spouseId]?.firstName||(breakup?'their partner':'their spouse');
 const title=moving?p.firstName+' Is Leaving Home':breakup?p.firstName+' and '+otherFirst+' Split Up':jobloss?p.firstName+' Lost '+(p.gender==='f'?'Her':p.gender==='m'?'His':'Their')+' Job':p.firstName+' Marriage Ended';
 const text=moving?(q.dest?p.firstName+' is moving to '+q.dest+' for '+q.reason+'.':p.firstName+' is leaving home for '+q.reason+'.')+' Optional support goes to their actual savings.'
   :breakup?p.firstName+' and '+otherFirst+' split up.'+(q.details?' '+q.details:'')
   :jobloss?p.firstName+' lost '+(p.gender==='f'?'her':p.gender==='m'?'his':'their')+' job. '+(q.details?q.details+' ':'')+'One month of that wage is '+formatMoney(amount,S.country)+'. Sending it puts exactly that in '+(p.gender==='f'?'her':p.gender==='m'?'his':'their')+' savings. Helping practically raises the chance of new work this year. Sending nothing is also an answer, and it will be remembered as one.'
   :p.firstName+' and '+otherFirst+' divorced.'+(q.details?' '+q.details:'');
 return{key,category:'family',familyTransitionSnapshot:q,title,text,choices:[{label:(moving||jobloss)?'Send support · '+formatMoney(amount,S.country):'Offer support',available:()=>!answered(S)&&(!(moving||jobloss)||S.money.cash>=amount),lockReason:()=>answered(S)?'You have already answered this.':cashShortReason(S,amount),effect:st=>reply(st,'support')},{label:jobloss?'Send nothing · stay in touch':'Stay in touch · no payment',effect:st=>reply(st,'touch')},{label:moving?'Send half the support · '+formatMoney(Math.round(amount/2),S.country):jobloss?'Help practically · contacts and applications, no payment':'Help in practical ways, no payment',available:()=>!answered(S)&&(!moving||S.money.cash>=Math.round(amount/2)),lockReason:()=>answered(S)?'You have already answered this.':cashShortReason(S,Math.round(amount/2)),effect:st=>reply(st,moving?'half':'practical')}]};
}
export function restoreNpcFamilyTransitionScene(S,saved){return saved?.familyTransitionSnapshot?buildNpcFamilyTransitionScene(S,saved.familyTransitionSnapshot):null;}
export function buildPromiseConfrontationScene(S,q){
 const p=S.people[q?.personId],pr=p?.rel?.promises.find(r=>r.id===q.promiseId&&r.status==='open');if(!p?.alive||!pr)return null;
 const key='confront_lux_promise_'+p.id+'_'+q.year,need=Math.round(convertCurrency(pr.amountLocal,pr.currencyCountry||S.country,S.country,S.year));
 const answered=st=>!!st.legal.promiseConfrontationReplies?.[key];
 const mark=st=>{st.legal.promiseConfrontationReplies??={};st.legal.promiseConfrontationReplies[key]=true;};
 return{key,category:'relationship',speakerId:p.id,promiseConfrontationSnapshot:q,title:p.firstName+' Notices Your '+q.itemName,text:p.firstName+' is waiting on a promise you made: '+pr.description+'. Pay it, apologize without changing the due date, or break the promise.',choices:[{label:'Fulfill promise · '+formatMoney(need,S.country),available:()=>S.money.cash>=need&&!answered(S),effect:st=>{if(answered(st))return;const result=fulfillPromise(st,st.people[p.id],pr.id);if(result.ok)mark(st);}},{label:'Apologize · due date unchanged',effect:st=>{if(answered(st))return;mark(st);rememberDeed(st,st.people[p.id],'apology','Apologized without changing the promise.',{trust:-8,resentment:10});recordJournal(st,'You apologized to '+p.firstName+'. The due date for the promise has not changed.','family');}},{label:'Break the promise',effect:st=>{if(answered(st))return;const person=st.people[p.id],promise=person?.rel.promises.find(r=>r.id===pr.id&&r.status==='open');if(!promise)return;mark(st);promise.status='broken';rememberDeed(st,person,'broke_promise','You broke your promise of support.',{affection:-22,trust:-25,respect:-15,resentment:35});}}]};
}
export function restorePromiseConfrontationScene(S,saved){return saved?.promiseConfrontationSnapshot?buildPromiseConfrontationScene(S,saved.promiseConfrontationSnapshot):null;}
