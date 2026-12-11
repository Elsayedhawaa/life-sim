import { closeBondCount } from './closeBond.js';
import { getMergedCareerTracks } from './careerEducationEngine.js';
import { queueReflectionScene } from './lifeReflection.js';
import{buildWaterDamageScene}from'./homeWaterDamage.js';
/* ============================================================================
   World Life Complete Edition — Deep Narrative, Psychological & Cultural Library
   40+ richly authored, context-aware human life scenes (Ages 5 -> 85+) blending
   Alter Ego psychological growth, CK3 trait/value stress ripples, and authentic
   Egypt / Gulf / Europe / North America legal, workplace & family realities.
   ========================================================================== */

import { chance, clamp, pick, randInt, hashSeed } from '../core/rng.js';
import { recordJournal, noteRepair, ambitionProgress, walletMove, moveBalance, ensureExtendedState, computeNetWorthLocal, LIFE_AMBITIONS } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { eraLocalCost, eraSalary, convertCurrency } from '../data/economy.js';
import { rememberDeed, introduceNpcPartner, npcPartnerRecordOf, firstGrandchildOf, recordFirstGrandchild } from './soulEngine.js';
import { getAutoInsuranceTier } from './economyEngine.js';
import { goalIsComplete } from './goalFacts.js';

/* Which adult child brings a partner home next is a choice among every
   eligible child, not whichever child happens to sit first in childIds.
   Before this, the first eligible child always won, and because a first
   introduction used one shared scene key, answering it blocked every
   sibling's first introduction for the rest of the life.

   The draw is weighted by the record, and only by the record:
   - age, on a curve peaking in the early thirties (a 23-year-old and a
     55-year-old can both introduce someone; neither is as likely to be
     asking for a marriage blessing as a child of 32);
   - readiness: a job that is not "Seeking Work" or still studying, a
     degree, a home of their own, savings covering some months of income;
   - traits: warmth, traditionalism and reliability pull toward bringing
     a partner home to ask; pride and career-first ambition pull away;
   - waiting: years since they turned 23 with no introduction yet, or
     years since the last couple ended / was introduced after a breakup.
   A repeat introduction (a second or third partner for the same child)
   is weighted down, more so while a sibling still awaits a first.

   Family repetition is capped two ways, neither of which can block a
   first introduction: at most one new introduction in a calendar year
   across all the children, and at most two repeat introductions in the
   whole family over the life (a child past that can still marry through
   the yearly autonomy pass; the scene simply stops repeating). The
   per-child cap of three introductions stands as before.

   A child whose partner is already on the record at stage 'introduced'
   is not part of the draw at all: that scene is pending or being
   restored, and it must rebuild with the same child and partner, so the
   earliest such child is returned outright and the caps do not apply to
   an introduction that has already happened.

   The draw itself consumes no RNG. Collecting scenes happens on every
   scene pick, chosen or not, and restoring a saved scene re-collects
   with a rewound RNG state, so a rand() here would flip the child
   between calls and break restore. Instead the draw is a hash of the
   life's seed, the year and month, and the eligible children with their
   weights: stable within a month, a fresh draw next month, and the same
   answer on restore. Pure: reads the record, writes nothing. */
const FAMILY_REPEAT_INTRODUCTION_CAP = 2;

function introductionCountOf(p) {
  const history = p.partnerHistory || [];
  const rec = p.partnerRecord;
  const unrecordedEnded = rec
    && ['ended', 'divorced', 'widowed'].includes(rec.stage)
    && !history.some(h => h.partnerId === rec.partnerId) ? 1 : 0;
  return history.length + unrecordedEnded;
}
function introductionsDoneOf(S, p) {
  const active = npcPartnerRecordOf(S, p);
  return introductionCountOf(p) + (active && active.record?.introducedYear != null ? 1 : 0);
}
function lastIntroductionYearOf(p) {
  const years = (p.partnerHistory || []).map(h => h.introducedYear)
    .concat(p.partnerRecord?.introducedYear)
    .filter(y => Number.isFinite(y));
  return years.length ? Math.max(...years) : null;
}

export function adultChildIntroductionChoice(S) {
  if (!S || !S.relations || !S.people) return null;
  const children = (S.relations.childIds || []).map(id => S.people[id]).filter(Boolean);
  const eligible = [];
  for (const p of children) {
    if (!p.alive || p.age < 23 || p.maritalStatus === 'married') continue;
    if ((p.spouseIds || []).some(id => S.people[id]?.alive)) continue;
    const info = npcPartnerRecordOf(S, p);
    if (info) {
      /* Engaged/married children are past introduction; an introduced
         partner stays eligible so the pending scene rebuilds as itself. */
      if (info.stage === 'introduced') eligible.push({ child: p, pending: true, info });
      continue;
    }
    if (introductionCountOf(p) >= 3) continue;
    const endedYear = p.partnerRecord?.endedYear;
    if (endedYear != null && S.year <= endedYear) continue;
    eligible.push({ child: p, pending: false, info: null });
  }
  if (!eligible.length) return null;

  const pending = eligible.filter(e => e.pending)
    .sort((a, b) => ((a.info.record?.introducedYear ?? S.year) - (b.info.record?.introducedYear ?? S.year))
      || ((a.info.record?.introducedMonth ?? 0) - (b.info.record?.introducedMonth ?? 0)));
  if (pending.length) {
    const e = pending[0];
    return { child: e.child, introCount: introductionCountOf(e.child), pending: true,
      eligible: eligible.map(x => ({ id: x.child.id, pending: x.pending, introCount: introductionCountOf(x.child) })) };
  }

  /* One new introduction per calendar year across the family, read from
     the introduction years already on the children's records. */
  const familyLastYear = children.reduce((max, p) => {
    const y = lastIntroductionYearOf(p);
    return y != null && (max == null || y > max) ? y : max;
  }, null);
  if (familyLastYear != null && familyLastYear >= S.year) return null;

  const repeatsDone = children.reduce((n, p) => n + Math.max(0, introductionsDoneOf(S, p) - 1), 0);
  const hasFirstTimer = eligible.some(e => introductionCountOf(e.child) === 0);
  const weighted = [];
  for (const e of eligible) {
    const p = e.child;
    const introCount = introductionCountOf(p);
    if (introCount > 0 && repeatsDone >= FAMILY_REPEAT_INTRODUCTION_CAP) continue;
    let weight = 6 + 14 * Math.exp(-((p.age - 32) ** 2) / 98);
    const income = Number(p.career?.monthlyIncomeNative) || 0;
    const title = p.career?.title || '';
    if (income > 0 && !/seeking work|student/i.test(title)) weight += 7;
    if (p.education?.degree) weight += 3;
    if (p.leftHome) weight += 4;
    if (income > 0) {
      const cover = (Number(p.career?.savingsLocal) || 0) / income;
      if (cover >= 3) weight += 5; else if (cover >= 1) weight += 2.5;
    }
    const t = p.traits || {};
    const traitPull = ((t.warmth ?? 50) - 50) / 10
      + ((t.traditionalism ?? 50) - 50) / 12
      + ((t.reliability ?? 50) - 50) / 14
      - ((t.ambition ?? 50) - 50) / 20
      - ((t.pride ?? 50) - 50) / 25;
    weight += Math.max(-6, Math.min(9, traitPull));
    weight += Math.max(-3, Math.min(3, ((p.rel?.affection ?? 60) - 60) / 15));
    if (introCount === 0) {
      weight += Math.min(Math.max(p.age - 23, 0), 10) * 0.8;
    } else {
      const endedYear = p.partnerRecord?.endedYear
        ?? Math.max(...(p.partnerHistory || []).map(h => h.endedYear ?? -Infinity));
      /* An old save may carry no ended year; that is unknown, not recent,
         so it gets a neutral wait rather than an invented date. */
      weight += Number.isFinite(endedYear)
        ? Math.min(2 + Math.max(S.year - endedYear - 1, 0) * 2.5, 12)
        : 4;
      const lastIntro = lastIntroductionYearOf(p);
      if (lastIntro != null) weight += Math.min(Math.max(S.year - lastIntro, 0), 6) * 0.5;
      weight *= introCount === 1 ? 0.55 : 0.35;
      if (hasFirstTimer) weight *= 0.6;
    }
    weighted.push({ child: p, introCount, weight: Math.max(2, weight) });
  }
  if (!weighted.length) return null;

  const total = weighted.reduce((n, w) => n + w.weight, 0);
  const drawKey = [S.seed ?? '', S.year, S.month,
    ...weighted.map(w => `${w.child.id}:${w.weight.toFixed(2)}`)].join('|');
  let draw = (hashSeed(drawKey) / 4294967296) * total;
  let chosen = weighted[weighted.length - 1];
  for (const w of weighted) {
    if (draw < w.weight) { chosen = w; break; }
    draw -= w.weight;
  }
  return { child: chosen.child, introCount: chosen.introCount, pending: false,
    weight: chosen.weight,
    eligible: weighted.map(w => ({ id: w.child.id, pending: false, introCount: w.introCount, weight: w.weight })) };
}

export function collectExtendedLifeScenes(S, addOnce) {
  ensureExtendedState(S);
  const age = S.player.age;
  const cObj = getCountry(S.country);

  const dad = S.relations.fatherId ? S.people[S.relations.fatherId] : null;
  const mom = S.relations.motherId ? S.people[S.relations.motherId] : null;
  const sib = S.relations.siblingIds.map(id => S.people[id]).find(p => p && p.alive);
  const friend = S.relations.friendIds.map(id => S.people[id]).filter(p => p && p.alive)
    .sort((a, b) => (b.rel?.affection || 0) - (a.rel?.affection || 0))[0] || null;
  const livingParent = [mom, dad].find(x => x && x.alive) || null;
  const couple = (S.marriage?.couples || []).find(c => c && c.stage === 'married');
  const marriedYears = couple ? Math.max(0, S.year - (couple.stageSince?.year || couple.year || S.year)) : 0;
  const spouse = S.relations.spouseIds.map(id => S.people[id]).find(p => p && p.alive);
  const youngChild = S.relations.childIds.map(id => S.people[id]).find(p => p && p.alive && p.age <= 5);
  const teenChild = S.relations.childIds.map(id => S.people[id]).find(p => p && p.alive && p.age >= 13 && p.age <= 17);
  const adultChild = S.relations.childIds.map(id => S.people[id]).find(p => p && p.alive && p.age >= 23);
  /* The child who introduces a partner is chosen among every eligible
     adult child (see adultChildIntroductionChoice), never simply the
     first in childIds. */
  const introductionChoice = adultChildIntroductionChoice(S);
  const unmarriedAdultChild = introductionChoice?.child || null;

  /* ==========================================================================
     1. CHILDHOOD PSYCHOLOGY & FORMATIVE VALUES (Ages 6–12)
     ======================================================================== */
  if (age >= 6 && age <= 12) {
    if (age <= 7) {
    addOnce('st_first_school_gate', () => ({
      key: 'st_first_school_gate',
      category: 'life',
      title: 'The Iron Gate on Morning One',
      text: `Outside ${S.education.schoolName || 'primary school'}, children crowd the courtyard.${livingParent ? ` ${livingParent.firstName} lets go of your hand as the bell rings.` : ' The bell rings and the crowd moves inside.'}`,
      choices: [
        {
          label: 'Walk straight up to the nearest group and introduce yourself (+Charisma)',
          effect: (st) => {
            st.skills.charisma = clamp(st.skills.charisma + 8);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 4);
            recordJournal(st, `From your very first morning at school, you walked into unfamiliar rooms head-first and made friends fast.`, 'life');
          }
        },
        {
          label: 'Take a front-row desk, observe quietly, and master every lesson (+Smarts, +Creativity)',
          effect: (st) => {
            st.player.vitals.smarts = clamp(st.player.vitals.smarts + 4);
            st.skills.creativity = clamp(st.skills.creativity + 7);
            recordJournal(st, `You took a quiet front-row seat and quickly became the sharpest observer in your class.`, 'career');
          }
        }
      ]
    }));

    }
    addOnce('st_hidden_spark', () => ({
      key: 'st_hidden_spark',
      category: 'life',
      title: 'An Afternoon Obsession',
      text: `After homework, one pastime takes most of your afternoons. Which one is it?`,
      choices: [
        {
          label: 'Taking apart electronics, logic puzzles & numbers (+Smarts, +Financial IQ)',
          effect: (st) => {
            st.player.vitals.smarts = clamp(st.player.vitals.smarts + 5);
            st.skills.financialIq = clamp(st.skills.financialIq + 8);
            recordJournal(st, `You spent childhood afternoons taking apart gadgets and solving number puzzles until dusk.`, 'career');
          }
        },
        {
          label: 'Street & club football matches until your legs ache (+Fitness, +Health)',
          effect: (st) => {
            st.skills.fitness = clamp(st.skills.fitness + 10);
            st.player.vitals.health = clamp(st.player.vitals.health + 5);
            recordJournal(st, `Endless neighbourhood matches built your stamina, reflexes, and competitive grit early.`, 'health');
          }
        },
        {
          label: 'Sketchbooks, music & storytelling (+Creativity, +Happiness)',
          effect: (st) => {
            st.skills.creativity = clamp(st.skills.creativity + 11);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6);
            recordJournal(st, `Sketching and storytelling became your private world throughout childhood.`, 'life');
          }
        }
      ]
    }));

    addOnce('st_lost_wallet_bakery', () => {
      const cashFound = eraLocalCost(cObj.monthlyBasket2026.foodAdult * 0.4, S.country, S.year);
      return {
        key: 'st_lost_wallet_bakery',
        category: 'life',
        title: 'A Thick Wallet Beside the Bakery Step',
        text: `Sent to buy fresh bread, you spot a worn leather wallet stuffed with banknotes (${formatMoney(cashFound, S.country)}) and an ID card belonging to an elderly retired neighbour.`,
        choices: [
          {
            label: 'Walk straight to the neighbour’s building and return every note (+Integrity, +Reputation)',
            effect: (st) => {
              st.values.integrity = clamp(st.values.integrity + 14);
              st.reputation = clamp(st.reputation + 8);
              if (dad && dad.alive) rememberDeed(st, dad, 'proud_moment', 'Returned a neighbour’s lost wallet untouched.', { respect: 12, trust: 10 });
              recordJournal(st, `You returned the lost wallet intact.${dad && dad.alive ? ` ${dad.firstName} heard about it and said so, plainly, at dinner.` : ''}`, 'life');
            }
          },
          {
            label: `Slip the banknotes (${formatMoney(cashFound, S.country)}) into your pocket and drop the wallet by the curb`,
            effect: (st) => {
              walletMove(st, cashFound, 'Kept cash from found wallet', 'money');
              st.values.integrity = clamp(st.values.integrity - 14);
              st.player.vitals.stress = clamp(st.player.vitals.stress + 5);
              recordJournal(st, `You pocketed ${formatMoney(cashFound, st.country)} from the lost wallet and told nobody, though guilt pricked whenever you passed that bakery.`, 'money');
            }
          }
        ]
      };
    });

    if (sib && sib.alive) {
      addOnce('st_sibling_heirloom', () => ({
        key: 'st_sibling_heirloom',
        category: 'family',
        speakerId: sib.id,
        title: 'Porcelain Shards on the Living Room Rug',
        text: `Reaching for a shelf, ${sib.firstName} knocks over a crystal centrepiece.${livingParent ? ` ${livingParent.firstName} is coming down the hall.` : ''} ${sib.firstName} whispers: "Please don’t say it was me."`,
        choices: [
          {
            label: `Step forward and share the blame so ${sib.firstName} isn’t punished alone`,
            effect: (st) => {
              st.values.familyDevotion = clamp(st.values.familyDevotion + 10);
              rememberDeed(st, sib, 'supported_crisis', 'Shared the blame over the broken centerpiece.', { affection: 16, trust: 18 });
              recordJournal(st, `You shared the blame for the broken centrepiece. ${sib.firstName} remembered that.`, 'relationship');
            }
          },
          {
            label: 'Explain calmly and truthfully how the accident happened',
            effect: (st) => {
              st.values.integrity = clamp(st.values.integrity + 6);
              if (mom && mom.alive) mom.rel.trust = clamp(mom.rel.trust + 6);
              sib.rel.resentment = clamp(sib.rel.resentment + 6);
              recordJournal(st, `You said what happened to the centrepiece. ${sib.firstName} was angry with you for days.`, 'family');
            }
          }
        ]
      }));
    }
  }

  /* ==========================================================================
     2. TEENAGE CRUCIBLE & IDENTITY (Ages 13–17)
     ======================================================================== */
  if (age >= 13 && age <= 17 && ['middle','high'].includes(S.education.stage)) {
    addOnce('st_teen_peer_smoke', () => ({
      key: 'st_teen_peer_smoke',
      category: 'health',
      title: 'Behind the Sports Club Wall',
      text: `After lessons, a group from your year lights cigarettes behind the school wall. One of them says: "Come with us. Or are you scared?"`,
      choices: [
        {
          label: 'Say no and go home',
          effect: (st) => {
            st.skills.fitness = clamp(st.skills.fitness + 6);
            st.values.integrity = clamp(st.values.integrity + 6);
            st.player.vitals.health = clamp(st.player.vitals.health + 3);
            recordJournal(st, `You brushed off peer pressure behind the club wall without losing your cool.`, 'health');
          }
        },
        {
          label: 'Go with them and smoke',
          effect: (st) => {
            st.skills.charisma = clamp(st.skills.charisma + 5);
            st.player.vitals.health = clamp(st.player.vitals.health - 4);
            st.education.academicSkill = clamp(st.education.academicSkill - 2);
            recordJournal(st, `You ditched sixth period with the older crowd, coughing through smoke and narrowly dodging the vice-principal.`, 'life');
          }
        }
      ]
    }));

    if (livingParent) addOnce('st_summer_apprentice', () => {
      const summerPay = eraLocalCost(cObj.monthlyBasket2026.foodAdult * 0.9, S.country, S.year);
      return {
        key: 'st_summer_apprentice',
        category: 'career',
        title: 'Six Weeks of Real Summer Work',
        text: `${livingParent.firstName} found you six weeks of summer work: stock counts, customer ledgers, and errands, for ${formatMoney(summerPay, S.country)}.`,
        choices: [
          {
            label: `Show up at 8 a.m. sharp every day (${formatMoney(summerPay, S.country)})`,
            effect: (st) => {
              walletMove(st, summerPay, 'Summer youth apprenticeship', 'money');
              st.skills.financialIq = clamp(st.skills.financialIq + 8);
              st.skills.wasta = clamp(st.skills.wasta + 2);
              recordJournal(st, `Six weeks of honest summer work earned you ${formatMoney(summerPay, st.country)} and a practical eye for how money actually moves.`, 'career');
            }
          },
          {
            label: 'Turn it down and keep the summer free',
            effect: (st) => {
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 8);
              st.player.vitals.stress = clamp(st.player.vitals.stress - 10);
              recordJournal(st, `You turned the summer work down and had the break to yourself.`, 'life');
            }
          }
        ]
      };
    });

    addOnce('st_exam_blackout', () => ({
      key: 'st_exam_blackout',
      category: 'career',
      title: 'Blackout Two Nights Before Finals',
      text: `The power goes out at 10 p.m., two nights before your final exams. The street is dark and revision stops unless you find light.`,
      choices: [
        {
          label: 'Prop a flashlight on the balcony rail and drill past-papers until 2 a.m. (+Academic Skill)',
          effect: (st) => {
            st.education.academicSkill = clamp(st.education.academicSkill + 5);
            st.player.vitals.smarts = clamp(st.player.vitals.smarts + 3);
            st.values.ambitionDrive = clamp(st.values.ambitionDrive + 7);
            recordJournal(st, `You revised by torchlight until the power came back.`, 'career');
          }
        },
        {
          label: 'Close the books early and get a full night’s sleep so your mind is fresh',
          effect: (st) => {
            st.player.vitals.stress = clamp(st.player.vitals.stress - 10);
            st.education.academicSkill = clamp(st.education.academicSkill + 2);
            recordJournal(st, `When the lights went out, you slept deeply and walked into the exam hall calm and rested.`, 'health');
          }
        }
      ]
    }));
  }

  /* ==========================================================================
     3. UNIVERSITY, MILITARY SERVICE & FIRST PAYCHECK (Ages 18–26)
     ======================================================================== */
  if (S.education.university && age >= 19 && age <= 30) {
    addOnce('st_uni_mentor_prof', () => ({
      key: 'st_uni_mentor_prof',
      category: 'career',
      title: 'An Unexpected Note on Your Paper',
      text: `A senior lecturer at ${S.education.university.name} writes "See me in office hours" on your coursework and offers you unpaid hours helping on a research brief. It is experience, not pay.`,
      choices: [
        {
          label: 'Accept the extra hours & build a strong faculty mentorship (+Smarts, +Wasta, +Reputation)',
          effect: (st) => {
            st.player.vitals.smarts = clamp(st.player.vitals.smarts + 4);
            st.skills.wasta = clamp(st.skills.wasta + 3);
            st.reputation = clamp(st.reputation + 7);
            st.player.vitals.stress = clamp(st.player.vitals.stress + 6);
            recordJournal(st, `Assisting a senior professor at ${st.education.university?.name || 'university'} opened doors and sharpened your analytical edge.`, 'career');
          }
        },
        {
          label: 'Thank them politely and keep focus on your core exams',
          effect: (st) => {
            st.player.vitals.stress = clamp(st.player.vitals.stress - 4);
            recordJournal(st, `You thanked the professor warmly while keeping your schedule manageable.`, 'career');
          }
        }
      ]
    }));
  }

  if (S.legal.military.status === 'active_duty') {
    addOnce('st_military_night_watch', () => ({
      key: 'st_military_night_watch',
      category: 'life',
      title: 'Cold Desert Stars on 2 A.M. Watch',
      text: `On a 2 a.m. guard shift, the men beside you talk about what they will do after discharge. Some of them could be useful contacts; all of them are tired.`,
      choices: [
        {
          label: 'Swap numbers and vow to back each other in civilian life (+Wasta, +Fitness, +Happiness)',
          effect: (st) => {
            st.skills.wasta = clamp(st.skills.wasta + 4);
            st.skills.fitness = clamp(st.skills.fitness + 6);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6);
            recordJournal(st, `You swapped numbers with men from your night watch. Whether they answer later is another matter.`, 'milestone');
          }
        },
        {
          label: 'Keep your head down and count the remaining days quietly',
          effect: (st) => {
            st.player.vitals.stress = clamp(st.player.vitals.stress - 5);
            recordJournal(st, `You served your conscription watch quietly, counting down the weeks to civilian life.`, 'life');
          }
        }
      ]
    }));
  }

  if (S.career.employed && S.career.job && age >= 18 && age <= 29 && !(S.career.yearsExperience > 1) && [dad, mom].some(p => p && p.alive)) {
    addOnce('st_first_paycheck_ritual', () => {
      const treatCost = Math.min(Math.max(50, Math.round(S.career.job.monthlyGross * 0.2)), Math.max(50, S.money.cash));
      return {
        key: 'st_first_paycheck_ritual',
        category: 'family',
        title: 'First salary',
        text: `Your first salary (${formatMoney(S.career.job.monthlyGross, S.country)} a month) has landed. ${[dad, mom].filter(x => x && x.alive).map(x => x.firstName).join(' and ')} know it is payday.`,
        choices: [
          {
            label: `Bring groceries/sweets home & take family to dinner (${formatMoney(treatCost, S.country)})`,
            available: () => S.money.cash >= treatCost,
            effect: (st) => {
              walletMove(st, -treatCost, 'First-paycheck family celebration', 'family');
              st.values.familyDevotion = clamp(st.values.familyDevotion + 8);
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 9);
              for (const p of [dad, mom].filter(x => x && x.alive)) {
                rememberDeed(st, p, 'gift', 'Honoured parents with your very first paycheck.', { affection: 12, respect: 10 });
              }
              recordJournal(st, `You celebrated your first real salary by treating your parents. A moment neither you nor they forgot.`, 'milestone');
            }
          },
          {
            label: 'Move half straight into savings & build an emergency runway (+Financial IQ)',
            effect: (st) => {
              const sv = Math.floor(st.money.cash * 0.4);
              if (sv > 0) {
                // Through the ledger like every other savings move (was a
                // direct cash -= / savings += bypass, invisible to the ledger).
                moveBalance(st, 'savings', sv, 'First-paycheck emergency reserve', 'bank');
                walletMove(st, -sv, 'First-paycheck emergency reserve', 'bank');
              }
              st.skills.financialIq = clamp(st.skills.financialIq + 9);
              recordJournal(st, `From your very first salary, you paid yourself first and started an emergency reserve.`, 'money');
            }
          }
        ]
      };
    });
  }

  /* ==========================================================================
     4. WORKPLACE POLITICS, WASTA, LAYOFFS & ETHICS (Ages 24–58)
     ======================================================================== */
  if (S.career.employed && S.career.job && age >= 24 && age <= 64) {
    addOnce('st_wasta_nepotism_hire', () => ({
      key: 'st_wasta_nepotism_hire',
      category: 'career',
      title: 'A connected new hire',
      text: `A board member’s nephew joins ${S.career.job.employer} on a senior band and barely knows the work. Your manager expects you to train him.`,
      choices: [
        {
          label: 'Train him properly and let management see who did it',
          effect: (st) => {
            st.skills.wasta = clamp(st.skills.wasta + 4);
            st.skills.charisma = clamp(st.skills.charisma + 6);
            if (st.values.integrity >= 75) st.player.vitals.stress = clamp(st.player.vitals.stress + 6); // CK3 value friction!
            recordJournal(st, `You trained the connected new hire. Management noticed; no raise was promised.`, 'career');
          }
        },
        {
          label: 'Keep strict professional boundaries, do your own work to perfection and document everything',
          effect: (st) => {
            st.values.integrity = clamp(st.values.integrity + 8);
            if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 9);
            recordJournal(st, `You refused to babysit the nepotism hire, letting your documented output speak for itself.`, 'career');
          }
        }
      ]
    }));

    addOnce('st_layoff_restructuring', () => ({
      key: 'st_layoff_restructuring',
      category: 'career',
      title: 'Closed-Door Restructuring Meetings',
      text: `Consultants appear on your floor at ${S.career.job.employer} with spreadsheets, and rumors swirl that 15% of roles are on the chopping block next quarter.`,
      choices: [
        {
          label: 'Pitch a revenue-saving client retention plan directly to leadership (+Performance, +Reputation)',
          effect: (st) => {
            const win = (st.player.vitals.smarts + st.skills.charisma) >= 105 || chance(st, 0.72);
            if (win && st.career.job) {
              st.career.job.performance = clamp(st.career.job.performance + 14);
              st.reputation = clamp(st.reputation + 9);
              recordJournal(st, `Your cost-saving plan was accepted at ${st.career.job.employer}. Your team stayed off the cut list this round.`, 'career');
            } else {
              st.player.vitals.stress = clamp(st.player.vitals.stress + 8);
              recordJournal(st, `Survived the restructuring wave at ${st.career.job?.employer || 'work'}, though budgets remained tight.`, 'career');
            }
          }
        },
        {
          label: 'Protect a vulnerable junior teammate on the cut list at your own political expense (+Integrity)',
          effect: (st) => {
            st.values.integrity = clamp(st.values.integrity + 4);
            st.reputation = clamp(st.reputation + 3);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 7);
            recordJournal(st, `You argued for a junior colleague on the cut list. The decision was not yours to make.`, 'relationship');
          }
        }
      ]
    }));

    if (age >= 30 && (S.career.job.performance || 0) >= 65) {
      addOnce('st_international_summit', () => ({
        key: 'st_international_summit',
        category: 'career',
        title: 'Selected for an International Industry Forum',
        text: `${S.career.job.employer} nominates you to present at a three-day regional industry summit, putting you in the same room as overseas directors and recruiters.`,
        choices: [
          {
            label: 'Deliver a standout keynote & work the room afterwards (+Reputation, +Wasta, +Pay)',
            effect: (st) => {
              st.reputation = clamp(st.reputation + 4);
              st.skills.wasta = clamp(st.skills.wasta + 3);
              recordJournal(st, `You presented at the summit. Two recruiters took your number; nothing was offered on the spot.`, 'milestone');
            }
          },
          {
            label: 'Attend the technical sessions and enjoy two quiet evenings exploring the host city',
            effect: (st) => {
              st.player.vitals.stress = clamp(st.player.vitals.stress - 12);
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 7);
              recordJournal(st, `Represented ${st.career.job?.employer || 'your firm'} smoothly and recharged during the trip.`, 'life');
            }
          }
        ]
      }));
    }
  }

  /* ==========================================================================
     5. HOUSING, TRAFFIC, INSURANCE & ECONOMIC REALITIES (Ages 22–68)
     ======================================================================== */
  if (age >= 22) {
    if(S.housing.properties.some(p=>p.id===S.housing.currentHomeId))addOnce('st_upstairs_pipe_leak',()=>buildWaterDamageScene(S));

    if (S.cars.length > 0) {
      addOnce('st_traffic_fender_bender', () => {
        const car = S.cars[0];
        const fixCost = Math.max(80, Math.round(car.valueLocal * 0.08));
        const insured = ['compreh', 'compreh_pl'].includes(getAutoInsuranceTier(S)); /* v325: only comprehensive tiers cover own bodywork */
        return {
          key: 'st_traffic_fender_bender',
          category: 'money',
          title: 'Screeching Brakes in Evening Rush Hour',
          text: `In bumper-to-bumper evening traffic, a distracted van clips the rear quarter-panel of your ${car.name}.${insured ? ' Your Comprehensive Auto Insurance covers full agency repairs!' : ` Bodywork & paint run ${formatMoney(fixCost, S.country)}.`}`,
          choices: [
            {
              label: insured
                ? 'Hand it to your Auto Insurer for authorized agency repair (0 out-of-pocket)'
                : `Repair properly at an authorized workshop (${formatMoney(fixCost, S.country)})`,
              available: () => insured || S.money.cash >= fixCost,
              effect: (st) => {
                if (!insured) walletMove(st, -fixCost, `Bodywork repair on ${car.name}`, 'lifestyle');
                car.condition = clamp((car.condition || 85) + 8, 20, 100);
                recordJournal(st, insured ? `Comprehensive auto insurance restored your ${car.name} at zero cost.` : `Paid ${formatMoney(fixCost, st.country)} to restore your ${car.name} to spotless condition.`, 'money');
              }
            },
            {
              label: 'Accept a small roadside cash apology & live with the dent',
              effect: (st) => {
                const cashSettle = Math.round(fixCost * 0.35);
                walletMove(st, cashSettle, 'Roadside bumper settlement', 'money');
                car.valueLocal = Math.round(car.valueLocal * 0.94);
                recordJournal(st, `Settled the traffic scrape on the spot for ${formatMoney(cashSettle, st.country)} rather than spending hours at the station.`, 'life');
              }
            }
          ]
        };
      });
    }

    if (['sau', 'uae'].includes(S.country) && !S.legal.citizenships.includes(S.country) && S.career.employed) {
      addOnce('st_gulf_nationalization_wave', () => ({
        key: 'st_gulf_nationalization_wave',
        category: 'visa',
        title: S.country === 'sau' ? 'Nitaqat Localization Quota Review' : 'Emiratisation Workforce Target Review',
        text: `Ministry labour localization quotas tighten across ${countryNameInSentence(S.country)}. HR reviews every expat role to verify specialized skills that justify visa renewal.`,
        choices: [
          {
            label: 'Lead internal training for young national hires & position yourself as indispensable (+Performance, +Wasta)',
            effect: (st) => {
              if (st.career.job) {
                st.career.job.performance = clamp(st.career.job.performance + 12);
                st.career.job.monthlyGross = Math.round(st.career.job.monthlyGross * 1.09);
              }
              st.skills.wasta = clamp(st.skills.wasta + 3);
              recordJournal(st, `By mentoring incoming national graduates generously, you became management’s most trusted anchor in ${st.city}.`, 'career');
            }
          },
          {
            label: 'Accelerate personal savings & hedge property back home just in case (+Financial IQ)',
            effect: (st) => {
              st.skills.financialIq = clamp(st.skills.financialIq + 8);
              recordJournal(st, `Tightening Gulf quotas reminded you never to treat employer-sponsored residency as permanent. You boosted your savings discipline.`, 'visa');
            }
          }
        ]
      }));
    }

    if (['deu', 'gbr', 'usa', 'can', 'nld', 'fra', 'aus'].includes(S.country) && S.career.employed && S.year >= 1990) {
      addOnce('st_western_tax_rebate', () => {
        const rebate = Math.round((S.career.job?.monthlyGross || 2500) * 0.55);
        return {
          key: 'st_western_tax_rebate',
          category: 'money',
          title: 'Annual Tax Assessment & Deductibles Notice',
          text: `Your annual tax assessment is due. Itemising deductions takes an evening and may return more; the standard form takes minutes.`,
          choices: [
            {
              label: `Itemize every legal deduction carefully (about ${formatMoney(rebate, S.country)} back)`,
              effect: (st) => {
                walletMove(st, rebate, 'Annual income tax refund', 'money');
                st.skills.financialIq = clamp(st.skills.financialIq + 6);
                recordJournal(st, `Filing an itemized annual tax return yielded a ${formatMoney(rebate, st.country)} refund.`, 'money');
              }
            },
            {
              label: 'File the standard one-click declaration and save your weekend',
              effect: (st) => {
                const small = Math.round(rebate * 0.4);
                walletMove(st, small, 'Standard tax adjustment refund', 'money');
                recordJournal(st, `Filed your standard annual tax declaration and collected a ${formatMoney(small, st.country)} adjustment.`, 'money');
              }
            }
          ]
        };
      });
    }
  }

  /* ==========================================================================
     6. MARRIAGE, PARENTHOOD, AGING PARENTS & GRANDCHILDREN (Ages 24–85+)
     ======================================================================== */
  if (spouse) {
    if (spouse.age >= 22 && spouse.age <= 58 && spouse.career?.title !== 'Retired') addOnce('st_spouse_career_leap', () => ({
      key: 'st_spouse_career_leap',
      category: 'family',
      speakerId: spouse.id,
      title: `${spouse.firstName} has a job offer`,
      text: `${spouse.fullName} has been offered a bigger role, about a third more pay, with heavier evening hours. Home routines would have to change.`,
      choices: [
        {
          label: `Back ${spouse.firstName} and rebalance home duties together`,
          effect: (st) => {
            const base = eraSalary(cObj.annualSalaryTiers2026.entry / 12, st.country, st.year);
            spouse.career.monthlyIncomeNative = Math.max(Math.round(base * 1.15), Math.round((spouse.career.monthlyIncomeNative || base) * 1.35));
            rememberDeed(st, spouse, 'supported_crisis', 'Championed their career promotion whole-heartedly.', { affection: 15, trust: 12, respect: 12 });
            recordJournal(st, `With your full backing, ${spouse.firstName} stepped into a senior role earning ${formatMoney(spouse.career.monthlyIncomeNative, st.country)}/month.`, 'relationship');
          }
        },
        {
          label: 'Ask them to turn it down so home life stays calm and predictable',
          effect: (st) => {
            if (spouse.traits.ambition >= 60) {
              spouse.rel.resentment = clamp(spouse.rel.resentment + 14);
              spouse.rel.affection = clamp(spouse.rel.affection - 6);
            }
            recordJournal(st, `${spouse.firstName} turned the role down after you asked. That decision is on the record between you.`, 'relationship');
          }
        }
      ]
    }));

    if (marriedYears >= 5) {
      addOnce('st_marriage_anniversary_escape', () => {
        const dinnerCost = eraLocalCost(cObj.monthlyBasket2026.foodAdult * 0.7, S.country, S.year);
        return {
          key: 'st_marriage_anniversary_escape',
          category: 'relationship',
          speakerId: spouse.id,
          title: 'Time for the two of you',
          text: `You and ${spouse.firstName} have been married ${marriedYears} years. Lately most talk at home is bills, errands, and who is doing what.`,
          choices: [
            {
              label: `Plan a surprise anniversary weekend away (${formatMoney(dinnerCost, S.country)})`,
              available: () => S.money.cash >= dinnerCost,
              effect: (st) => {
                walletMove(st, -dinnerCost, `Anniversary getaway with ${spouse.firstName}`, 'family');
                rememberDeed(st, spouse, 'gift', 'Planned a heartfelt anniversary escape.', { affection: 16, trust: 10, resentment: -14 });
                st.player.vitals.happiness = clamp(st.player.vitals.happiness + 10);
                st.player.vitals.stress = clamp(st.player.vitals.stress - 10);
                recordJournal(st, `Two days away with ${spouse.firstName}, with no errands attached.`, 'relationship');
              }
            },
            {
              label: 'Leave phones in another room and take a long walk together',
              effect: (st) => {
                rememberDeed(st, spouse, 'visited', 'Shared a long, honest midnight walk.', { affection: 10, resentment: -8 });
                st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6);
                recordJournal(st, `You and ${spouse.firstName} walked and talked without phones. It helped; it did not fix everything.`, 'relationship');
              }
            }
          ]
        };
      });
    }
  }

  if (youngChild) {
    addOnce('st_toddler_3am_fever', () => {
      const erBill = S.insurance?.health ? 0 : eraLocalCost(cObj.healthcare.checkup2026 * 1.5, S.country, S.year);
      return {
        key: 'st_toddler_3am_fever',
        category: 'family',
        speakerId: youngChild.id,
        title: `3 A.M. High Fever (${youngChild.firstName})`,
        text: `Little ${youngChild.firstName} wakes burning with a sudden 39.8°C fever in the middle of the night.`,
        choices: [
          {
            label: `Rush straight to pediatric emergency care (${erBill > 0 ? formatMoney(erBill, S.country) : 'Covered by Insurance'})`,
            available: () => S.money.cash >= erBill || erBill === 0,
            effect: (st) => {
              if (erBill > 0) walletMove(st, -erBill, `Pediatric night ER visit for ${youngChild.firstName}`, 'medical');
              youngChild.vitals.health = clamp(youngChild.vitals.health + 10);
              youngChild.rel.affection = clamp(youngChild.rel.affection + 8);
              recordJournal(st, `Carried ${youngChild.firstName} into the pediatric ER at 3 a.m.; by sunrise the fever broke and they fell asleep on your shoulder.`, 'family');
            }
          },
          {
            label: 'Stay awake applying cool compresses & pediatric antipyretics until morning clinic',
            effect: (st) => {
              st.player.vitals.stress = clamp(st.player.vitals.stress + 7);
              youngChild.vitals.health = clamp(youngChild.vitals.health + 5);
              recordJournal(st, `Stayed up all night beside ${youngChild.firstName}’s bed until the fever eased at dawn.`, 'family');
            }
          }
        ]
      };
    });
  }

  if (teenChild) {
    addOnce('st_teen_child_crossroads', () => ({
      key: 'st_teen_child_crossroads',
      category: 'family',
      speakerId: teenChild.id,
      title: `${teenChild.firstName} Pushes Back on Future Plans`,
      text: `At age ${teenChild.age}, your ${teenChild.relationLabel.toLowerCase()} ${teenChild.firstName} shuts their textbook and says firmly: "I don't want to live a copy of someone else's plan, let me choose my own specialization."`,
      choices: [
        {
          label: `Listen seriously, coach their strengths & give ${teenChild.firstName} real agency`,
          effect: (st) => {
            teenChild.vitals.smarts = clamp(teenChild.vitals.smarts + 7);
            teenChild.vitals.happiness = clamp(teenChild.vitals.happiness + 10);
            rememberDeed(st, teenChild, 'supported_crisis', 'Trusted their voice on their future.', { affection: 14, trust: 18, respect: 12 });
            recordJournal(st, `Instead of lecturing ${teenChild.firstName}, you treated them like an emerging adult. Their motivation visibly transformed.`, 'family');
          }
        },
        {
          label: 'Insist on strict exam discipline & proven prestige fields first',
          effect: (st) => {
            teenChild.vitals.smarts = clamp(teenChild.vitals.smarts + 4);
            teenChild.rel.resentment = clamp(teenChild.rel.resentment + 12);
            recordJournal(st, `You held a firm traditional line on ${teenChild.firstName}’s studies; grades stayed high, though dinner conversations grew guarded.`, 'family');
          }
        }
      ]
    }));
  }

  const agingParent = [dad, mom].find(p => p && p.alive && p.age >= 64 && p.householdWith !== 'player');
  if (agingParent && age >= 32) {
    addOnce('st_aging_parent_dignity', () => {
      const careSetup = eraLocalCost(cObj.monthlyBasket2026.rentModest * 0.9, S.country, S.year);
      return {
        key: 'st_aging_parent_dignity',
        category: 'family',
        speakerId: agingParent.id,
        title: `${agingParent.firstName} is slowing down`,
        text: `${agingParent.firstName} is ${agingParent.age} and moving slower than last year. They have not asked for help.`,
        choices: [
          {
            label: `Arrange home comfort upgrades & medical checkups framed as a gift (${formatMoney(careSetup, S.country)})`,
            available: () => S.money.cash >= careSetup,
            effect: (st) => {
              walletMove(st, -careSetup, `Home care & comfort upgrades for ${agingParent.fullName}`, 'family');
              agingParent.vitals.health = clamp(agingParent.vitals.health + 3);
              st.values.familyDevotion = clamp(st.values.familyDevotion + 4);
              rememberDeed(st, agingParent, 'helped_money', 'Cared for them in old age while honouring their pride.', { affection: 18, respect: 16, trust: 14 });
              recordJournal(st, `You upgraded ${agingParent.firstName}’s home and medical care tactfully without ever wounding their pride.`, 'family');
            }
          },
          {
            label: 'Commit to visiting every week to handle heavy errands yourself',
            effect: (st) => {
              rememberDeed(st, agingParent, 'visited', 'Showed up faithfully every week in their later years.', { affection: 14, trust: 12 });
              recordJournal(st, `You made weekly visits to ${agingParent.firstName} non-negotiable, carrying the heavy lifting yourself.`, 'family');
            }
          }
        ]
      };
    });
  }

  if (unmarriedAdultChild) {
    const adultChild = unmarriedAdultChild;
    /* The family's first introduction keeps its old key (saved scenes
       restore by it). Every other introduction — a sibling's first, or a
       later partner after an ended couple — gets a key of its own naming
       the child and which introduction it is, or the once-per-life count
       on the shared key would block that child forever. The count is
       stable while a couple is live and the shared key's count only ever
       rises, so restore rebuilds the same key. */
    const introCount = introductionChoice.introCount;
    const introKey = introCount === 0 && !(S.sceneCounts || {}).st_child_wedding_wali
      ? 'st_child_wedding_wali'
      : `st_child_introduces_partner_${adultChild.id}_${introCount + 1}`;
    addOnce(introKey, () => {
      /* The partner is recorded before a word is journalled: a real person
         linked to the child at stage 'introduced' (introduceNpcPartner is
         idempotent, so restoring this scene returns the same partner).
         Nothing here says a wedding happened — that is a later stage on
         the same record, reached in the yearly NPC pass. */
      const partner = introduceNpcPartner(S, adultChild);
      if (!partner) return null;
      const homeGift = eraLocalCost(cObj.monthlyBasket2026.rentStandard * 3, S.country, S.year);
      return {
        key: introKey,
        category: 'milestone',
        speakerId: adultChild.id,
        title: `${adultChild.firstName} introduces ${partner.firstName}`,
        text: `Your ${adultChild.relationLabel.toLowerCase()} ${adultChild.fullName} (${adultChild.age}) introduces ${partner.fullName} (${partner.age}), the person they hope to marry, and asks what you think.`,
        choices: [
          {
            label: `Give your warm blessing & help toward their future home (${formatMoney(homeGift, S.country)})`,
            available: () => S.money.cash >= homeGift,
            effect: (st) => {
              walletMove(st, -homeGift, `Future home gift for ${adultChild.fullName} and ${partner.firstName}`, 'family');
              adultChild.career.savingsLocal = (Number(adultChild.career.savingsLocal) || 0)
                + convertCurrency(homeGift, st.country, adultChild.residenceCountry || st.country, st.year);
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6);
              rememberDeed(st, adultChild, 'helped_money', `Blessed their relationship with ${partner.firstName} and helped toward their future home.`, { affection: 22, respect: 18, trust: 18 });
              recordJournal(st, `You gave ${adultChild.fullName} ${formatMoney(homeGift, st.country)} toward a future home with ${partner.fullName}.`, 'milestone');
            }
          },
          {
            label: `Welcome ${partner.firstName} warmly & give them your blessing`,
            effect: (st) => {
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 5);
              rememberDeed(st, adultChild, 'proud_moment', `Welcomed ${partner.firstName} and blessed their relationship.`, { affection: 15, respect: 12 });
              recordJournal(st, `You welcomed ${partner.fullName} into the family and gave ${adultChild.firstName} your blessing.`, 'milestone');
            }
          }
        ]
      };
    });

  }
  /* The grandchild scene needs a child of 26 or over with a real
     partnered/married record — a living partner on the partner record, a
     living spouse, or the married flag an older save carries — and you at
     50 or over. A child with none of those gets no grandchild scene, and
     a first grandchild who is already past babyhood is not re-announced
     as a newborn. */
  const partneredChild = S.relations.childIds.map(id => S.people[id])
    .find(p => {
      if (!p || !p.alive || p.age < 26) return false;
      const partnered = p.maritalStatus === 'married'
        || (p.spouseIds || []).some(id => S.people[id]?.alive)
        || !!npcPartnerRecordOf(S, p);
      if (!partnered) return false;
      const existing = firstGrandchildOf(S, p);
      return !existing || existing.age <= 1;
    }) || null;
  if (partneredChild && age >= 50 && !(S.sceneCounts || {}).st_first_grandchild) {
    addOnce('st_first_grandchild', () => {
      /* The baby is recorded before the scene speaks of them, with both
         parents on the record where a partner exists; an existing
         grandchild is named, never doubled. */
      const baby = recordFirstGrandchild(S, partneredChild);
      if (!baby) return null;
      const partner = npcPartnerRecordOf(S, partneredChild)?.partner || null;
      const parents = partner ? `${partneredChild.firstName} and ${partner.firstName}` : partneredChild.firstName;
      return {
        key: 'st_first_grandchild', category: 'milestone', speakerId: partneredChild.id,
        title: 'A New Generation in Your Arms',
        /* v9xx - THE NEWBORN LINE SAYS ONLY WHAT THE RECORD SAYS. It read "and <child> is short on sleep and money at the same time", which
           nothing checked: a child with money reads as short of it. The money half is gone rather than guessed at, and the sleep half with
           it, because neither is a fact the record holds. */
        text: `${parents} ${partner ? 'have' : 'has'} a newborn, ${baby.firstName}. You are a grandparent now.`,
        choices: [
          /* v9xx - THE PRICE IS ON THE BUTTON, AND A GIFT OF NOTHING IS NOT A GIFT. The button read "Give money toward the baby's first
             months" with no figure, so he pressed a money button without seeing the price; the amount is five per cent of his cash capped at
             one month's standard rent, and it is computed by ONE function here that the label and the effect both call, so the figure he
             reads and the money that leaves cannot differ. When that function returns zero (his cash is too small for five per cent to
             round up to anything) the choice is not offered at all: it used to take nothing, record the deed "helped with the new baby's
             costs" and write a journal line saying he gave 0, which is a line about something that did not happen. */
          ...(() => {
            const giftQuote = (st) => Math.min(Math.max(0, Math.floor((Number(st && st.money && st.money.cash) || 0) * 0.05)), eraLocalCost(cObj.monthlyBasket2026.rentStandard, (st && st.country) || S.country, (st && st.year) || S.year));
            const price = giftQuote(S);
            if (!(price > 0)) return [];
            return [{
              label: `Give money toward the baby’s first months (${formatMoney(price, S.country)})`,
              available: () => giftQuote(S) > 0,
              effect: (st) => { const gift = giftQuote(st);
                if (!(gift > 0)) return;
                walletMove(st, -gift, `Newborn grandchild gift (${baby.firstName})`, 'family');
                rememberDeed(st, partneredChild, 'helped_money', 'Helped with the new baby’s costs.', { affection: 10, trust: 8 });
                recordJournal(st, `You gave ${formatMoney(gift, st.country)} toward your grandchild ${baby.firstName}’s first months.`, 'milestone'); }
            }];
          })(),
          { label: 'Visit, hold the baby, and help in person instead',
            effect: (st) => { rememberDeed(st, partneredChild, 'visited', 'Came to help with the newborn.', { affection: 8, trust: 6 });
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 20);
              st.player.vitals.stress = clamp(st.player.vitals.stress - 15);
              recordJournal(st, `Welcomed your first grandchild, ${baby.firstName}, into the world. Seeing the ${st.player.familyName} line carry forward filled you with deep peace.`, 'milestone'); } }
        ]
      };
    });
  }
  if (age >= 52 && friend && friend.alive && friend.age >= 45) {
    addOnce('st_old_friend_reunion', () => ({
      key: 'st_old_friend_reunion',
      category: 'relationship',
      speakerId: friend.id,
      title: 'Thirty Years in a Single Afternoon',
      text: `${friend.fullName} (${friend.age}) is in town and free for coffee. You have not sat down properly in a long time.`,
      choices: [
        {
          label: 'Make time for it, pick up the check, and promise never to let years slip by unvisited again',
          effect: (st) => {
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 11);
            st.player.vitals.stress = clamp(st.player.vitals.stress - 12);
            rememberDeed(st, friend, 'visited', 'Reconnected deeply over decades of shared history.', { affection: 15, trust: 12 });
            recordJournal(st, `Coffee with ${friend.fullName}. You talked about who you both used to be and who you are now.`, 'relationship');
          }
        },
        {
          label: 'Say you are too busy this time',
          effect: (st) => {
            rememberDeed(st, friend, 'refused_help', 'Turned down coffee while in town.', { affection: -4, resentment: 4 });
            recordJournal(st, `You told ${friend.firstName} you were too busy. The chance passed.`, 'relationship');
          }
        }
      ]
    }));
  }

  if (age >= 60) {
    addOnce('st_sixty_estate_reflection', () => ({
      key: 'st_sixty_estate_reflection',
      category: 'milestone',
      title: 'Will, deeds, and accounts',
      text: `At ${age}, your deeds, accounts, and will decide what your family faces later. Sorting them now is unglamorous and useful.`,
      choices: [
        {
          label: 'Leave 10% of the estate to charity and tell the family now',
          effect: (st) => {
            st.willPlan.charityPct = 10;
            st.willPlan.draftedYear = st.year;
            st.reputation = clamp(st.reputation + 3);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 4);
            st.player.vitals.stress = clamp(st.player.vitals.stress - 14);
            recordJournal(st, `You put 10% of the estate to charity in the will and told the family while you could answer questions.`, 'milestone');
          }
        },
        {
          label: `Consolidate all assets cleanly for ${(()=>{const al=(ids)=>(ids||[]).some(id=>S.people?.[id]?.alive);const sp=al(S.relations?.spouseIds),ch=al(S.relations?.childIds);return sp&&ch?'your spouse and children':sp?'your spouse':ch?'your children':'your heirs';})()}`,
          effect: (st) => {
            st.willPlan.charityPct = 0;
            st.willPlan.draftedYear = st.year;
            st.player.vitals.stress = clamp(st.player.vitals.stress - 10);
            recordJournal(st, `You organised the deeds and accounts so your heirs are not left guessing.`, 'milestone');
          }
        }
      ]
    }));
  }
}

/* ============================================================================
   v2.10 — CHAPTERS. A life is not a feed of months; it moves through named
   stages, and each stage ends at a real moment (leaving school, a first
   job, a marriage, a first child, retirement) — never a silent birthday.
   getCurrentChapter(S) is derived from live state on every call, so old
   saves get chapters with no migration. Beats are derived from the same
   live state (goals, education, work, family) — nothing is invented.
   ========================================================================== */

export const LIFE_CHAPTERS = [
  {
    id: 'childhood',
    name: 'Early Childhood',
    meaning: 'You are small, at home, and the world is mostly your family. What happens now shapes what you become.'
  },
  {
    id: 'school',
    name: 'School Years',
    meaning: 'School is your whole world now, lessons, friends, exams. How you do here decides what opens up next.'
  },
  {
    id: 'first_steps',
    name: 'First Steps',
    meaning: 'School is behind you and adult life has started. You are finding your feet, study, work, or both. And nothing is settled yet.'
  },
  {
    id: 'building',
    name: 'Building a Life',
    meaning: 'You are earning, saving, and making your own way. This is the stretch where a steady life gets built, one decision at a time.'
  },
  {
    id: 'family',
    name: 'Family Years',
    meaning: 'You are no longer living only for yourself. A partner, children, or both now shape every choice you make.'
  },
  {
    id: 'long_middle',
    name: 'The Long Middle',
    meaning: 'The children are grown or nearly grown, and the big building years are behind you. This stretch is for the family and health you built, and for deciding what comes next.'
  },
  {
    id: 'twilight',
    name: 'Later Years',
    meaning: 'Work is behind you, or nearly so. What matters now is health, family, and what you leave behind.'
  }
];

function hasWorkHistory(S){return (Number(S.career?.yearsExperience)||0)>0||!!S.career?.jobLoss?.lastJob||!!S.career?.lastReference||(S.career?.history||[]).length>0;}
function chapterBeats(S, id) {
  const age = S.player?.age || 0;
  const hasDegree = (S.education?.degrees || []).length > 0;
  const score = S.education?.highSchoolScore;
  const employed = !!(S.career?.employed || S.career?.job);
  const hasBusiness = !!S.career?.business;
  const married = (S.relations?.spouseIds || []).length > 0;
  const kids = (S.relations?.childIds || []).length;
  const livingKids = (S.relations?.childIds || []).map(k => S.people?.[k]).filter(c => c && c.alive).length;
  const homes = (S.housing?.properties || []).length;
  const closeCircle = closeBondCount(S);
  /* A GOAL'S DONE STATE IS COMPUTED, NOT REMEMBERED. These beats read `g.done`, a flag stamped once and never
     reconsidered, so a life that sold every home it owned still reads "5 of 5 life goals finished" on the chapter card.
     The rule lives in goalFacts and this asks it, the same answer the goals screen gives. */
  const doneGoals = (S.goals || []).filter(g => goalIsComplete(S, g)).map(g => g.label);
  const openGoals = (S.goals || []).filter(g => !goalIsComplete(S, g)).map(g => g.label);
  const beats = [];
  const done = (t) => beats.push({ text: t, state: 'done' });
  const open = (t) => beats.push({ text: t, state: 'open' });
  if (id === 'childhood') {
    done(`Born in ${S.city || 'your home town'}, your family is your whole world`);
    open('Start school at six');
    return beats;
  }
  if (id === 'school') {
    done(`In school${S.education?.schoolName ? ` at ${S.education.schoolName}` : ''}`);
    if (score != null) done(`Secondary exams taken, scored ${score}%`);
    else open('Take your secondary exams');
    if (hasDegree) done('A degree already earned');
    else open('Earn a qualification after school');
    if (closeCircle >= 1) done(`${closeCircle} close ${closeCircle === 1 ? 'bond' : 'bonds'}`);
    else open('Make a close friend');
    return beats;
  }
  if (id === 'first_steps') {
    if (S.education?.university) done(`Studying ${S.education.university.majorLabel || 'at university'}`);
    else if (hasDegree) done('Finished your degree');
    else if (score != null) done(`Left school with ${score}%`);
    else open('Finish your education');
    if (employed) done(`Working${S.career.job?.title ? ` as ${S.career.job.title}` : ''}`);
    else if (hasBusiness) done('Running your own business');
    else open(hasWorkHistory(S)?'Find your next job':'Find your first job');
    if((Number(S.money?.savings)||0)>0)done('Savings of your own recorded');else open('Build savings of your own');
    if (openGoals.length) open(`Next goal: ${openGoals[0]}`);
    return beats;
  }
  if (id === 'building') {
    if(!employed&&!hasBusiness&&hasWorkHistory(S))open('Find your next job');
    if (employed) done(`Working${S.career.job?.title ? ` as ${S.career.job.title}` : ''}`);
    if (hasBusiness) done(`Running ${S.career.business.name || 'your business'}${S.career.business.employees ? ` with ${S.career.business.employees} employees` : ''}`);
    if (homes > 0) done(`${homes} ${homes === 1 ? 'home' : 'homes'} owned`);
    else open('Get a home of your own');
    /* v624 - ONE COUNT, ONE PHRASE. closeCircle is every living person the player is close to (affection 75 or more):
       family, a spouse, friends. The beat said "4 close bonds, a circle you can rely on" and the same number was described
       as "friends who really know you" a few lines above, so two beats named one count two ways. It says close bonds in
       both places now, and the goal is the same number. */
    if (closeCircle >= 3) done(`${closeCircle} close ${closeCircle === 1 ? 'bond' : 'bonds'}`);
    else open(`${closeCircle}/3 close bonds`);
    if (married) done('Married');
    else open('Marriage is still ahead, if you want it');
    return beats;
  }
  if (id === 'family') {
    if (married) done('Married, a household of your own');
    else open('No partner right now');
    if (livingKids > 0) done(`${livingKids} ${livingKids === 1 ? 'child' : 'children'} growing up`);
    else open('Children are still ahead, if you want them');
    if (homes > 0) done(`${homes} ${homes === 1 ? 'home' : 'homes'} owned for the family`);
    else open('A family home of your own');
    if (age >= 40) open('Plan for the years after the children leave');
    if (doneGoals.length) done(`${doneGoals.length} of ${S.goals.length} life goals finished`);
    return beats;
  }
  if (id === 'long_middle') {
    if (kids > 0) done(`${kids} ${kids === 1 ? 'child' : 'children'} raised, ${livingKids} still close by`);
    if (employed) done(`Still working${S.career.job?.title ? ` as ${S.career.job.title}` : ''}`);
    else if (hasBusiness) done('Still running your business');
    if (homes > 0) done(`${homes} ${homes === 1 ? 'home' : 'homes'} owned`);
    /* v223 S14 - a man with no work already has "No work right now" on his card and chip; the beat adds a third phrasing, so it only prints with work to decide about. */
    if (employed || hasBusiness) open('Decide what comes next');
    if (S.willPlan?.draftedYear) done('A will is written');
    else open('Write a will while there is time to do it well');
    return beats;
  }
  /* twilight */
  if (S.career?.retired) done('Retired from work');
  if (livingKids > 0) done(`${livingKids} ${livingKids === 1 ? 'child' : 'children'} in your life`);
  if (closeCircle > 0) done(`${closeCircle} close ${closeCircle === 1 ? 'bond' : 'bonds'} still strong`);
  if (S.willPlan?.draftedYear) done('A will is written');
  else open('Write a will, decide what goes to whom');
  open('Look after your health, one year at a time');
  if (doneGoals.length) done(`${doneGoals.length} of ${S.goals.length} life goals finished`);
  return beats;
}

export function getCurrentChapter(S) {
  const age = S.player?.age || 0;
  const married = (S.relations?.spouseIds || []).length > 0;
  const kids = (S.relations?.childIds || []).length;
  const livingKids = (S.relations?.childIds || []).map(k => S.people?.[k]).filter(c => c && c.alive).length;
  const youngKids = (S.relations?.childIds || []).map(k => S.people?.[k]).filter(c => c && c.alive && c.age < 18).length;
  const employed = !!(S.career?.employed || S.career?.job || S.career?.business);
  const workedBefore=hasWorkHistory(S);
  const retired = !!S.career?.retired;
  const inUniversity = !!S.education?.university;
  const finishedSchool = S.education?.highSchoolScore != null || (S.education?.degrees || []).length > 0 || ['graduated_high', 'university', 'completed'].includes(S.education?.stage);

  let id;
  if (retired || age >= 65) id = 'twilight';
  else if (age < 6) id = 'childhood';
  else if (age < 18 && !finishedSchool) id = 'school';
  else if (age >= 50 && youngKids === 0 && (married || kids > 0 || employed || workedBefore)) id = 'long_middle';
  else if (married || livingKids > 0) id = 'family';
  else if ((employed||workedBefore) && finishedSchool && !inUniversity) id = 'building';
  else id = 'first_steps';

  const def = LIFE_CHAPTERS.find(c => c.id === id);
  /* v624 - THE CARD SAYS WHERE AND WHEN, FROM THE RECORD. "Building a Life" and a sentence about a steady life being built
     read the same in every life and every year, while the city, the year and the age are all in the state. The card's own
     line is built here from those three and nothing else; the chapter's name and meaning stay as the chapter's. */
  /* v670 - the card says where and when, but only when the where is real. A life created without a city, or one whose city
     is not one the country knows, printed the placeholder straight onto the first screen ("Unspecified district, 2026. You
     are 0."). The country is always true; the city is true only when it is one of the country's own. */
  const cObj = getCountry(S.country);
  const knownCities = Array.isArray(cObj?.cities) ? cObj.cities : [];
  const where = knownCities.includes(S.city) ? S.city : (cObj?.name || '');
  const place = [where, S.year].filter(v => v !== undefined && v !== null && v !== '').join(', ')
    + (Number.isFinite(Number(S.player?.age)) ? `. You are ${Number(S.player.age)}.` : '.');
  return { id, name: def.name, place, meaning: id==='building'&&!employed?'You have work behind you and are between jobs now. Your experience remains while you choose what comes next.':id==='long_middle'&&kids===0?'The big building years are behind you. This stretch is for the life and health you built, and for deciding what comes next.':def.meaning, beats: chapterBeats(S, id) };
}

/* Mark a chapter change as an event. The first time a chapter is seen it is
   recorded silently (a birth is already journalled); every later change
   writes one milestone journal line saying what the new chapter means.
   Called from the Timeline render — the one place the player sees it. */
export function noteChapterChange(S, chapter, opts = {}) {
  if (!S || !chapter) return false;
  if (S._chapterId === undefined) { S._chapterId = chapter.id; return false; }
  if (S._chapterId === chapter.id) return false;
  S._chapterId = chapter.id;
  /* v676e - A CHAPTER CAUGHT UP ON A RENDER IS A MIGRATION, NOT A MOMENT (parent ruling, 5 Dec 2026). A save written before the
     chapter was tracked opens with a stale chapter id, and the first render then detects the change: his May 1998 save held
     "building" while his life was "family", so the render wrote "A new chapter begins: Family Years" into his feed with
     Cherish, Proud and Regret under it. He did not live that change on that load; the save was catching up. The render path says
     so and the words go to the repair log, once. A change detected at a turn end is a month of his life and stays a milestone. */
  const words = `A new chapter begins: ${chapter.name}. ${chapter.meaning}`;
  if (opts.fromRender) noteRepair(S, words, 'chapter-migration:' + chapter.id, { year: S.year, month: S.pacing === 'monthly' ? S.month : null });
  else recordJournal(S, words, 'milestone');
  /* W108: the chapter change is the one honest trigger for the reflection
     scene, and this function is the single place a change is recorded
     (gameLoop turn end and the Timeline render both call it). Queueing
     here means the render path cannot consume the transition silently.
     Gates live in queueReflectionScene (age 40+, recorded evidence,
     one per chapter). */
  try { queueReflectionScene(S, chapter); } catch (_) {}
  return true;
}

/* W108 rebalance — career-rank progress for the career_wealth ambition,
   computed here because the career-track data lives in
   careerEducationEngine and schema.js cannot import it without a cycle.
   100 = top rung of the current track; otherwise the share of rungs
   climbed. No current job → null (the meter says so, never guesses). */
export function careerRankPct(S) {
  const job = S?.career?.job;
  if (!job || !job.track) return null;
  try {
    const track = getMergedCareerTracks(S.year)[job.track];
    if (!track || !Array.isArray(track.rungs) || !track.rungs.length) return null;
    const top = Math.max(...track.rungs.map(r => Number(r.level) || 0));
    if (top <= 0) return 100;
    return Math.round(Math.min(1, (Number(job.level) || 0) / top) * 100);
  } catch (_) { return null; }
}

/* Chosen goals stay open at any age. Completed milestones remain recorded. */
export function ambitionStatus(S) {
 const progress=ambitionProgress(S,careerRankPct(S)),goal=(S.goals||[]).find(g=>g.id==='g_ambition');
 /* A REACHED AMBITION NEEDS A RECORD, NOT A TICK. `goal.done` is stamped once and never reconsidered, so a save that
    lost the home, the work or the circle it counted still read as reached — 0% from the goals screen beside "Reached
    earlier in this life" from here. The record is `doneYear`, which refreshGoalsProgress writes only when it closes a
    goal itself. No migration: a goal closed before that field existed loses its badge and reads as not reached. */
 const reached=progress.complete||goal?.doneYear!=null;
 const achieved=reached;
 return{label:goal?.label||LIFE_AMBITIONS[S.ambition]?.label||'Chosen goal',pct:achieved?100:progress.pct,state:achieved?'achieved':'in_progress',reason:reached&&!progress.complete?'Reached earlier in this life. Current circumstances may have changed.':progress.reason,canFail:false,failNote:'No age deadline.'};
}

/* Write the ambition's ending to the journal once, naming why. */
export function noteAmbitionOutcome(S, status) {
  if (!S || !status || status.state === 'in_progress') return false;
  const key = `ambition:${status.state}`;
  if (S._ambitionOutcomeLogged === key) return false;
  S._ambitionOutcomeLogged = key;
  recordJournal(S, status.state === 'achieved'
    ? `Ambition achieved: ${status.label}, ${status.reason}`
    : `Ambition ended: ${status.label}, ${status.reason}`, 'milestone');
  return true;
}
