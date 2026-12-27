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

import { chance, clamp, pick, randInt } from '../core/rng.js';
import { recordJournal, noteRepair, ambitionProgress, walletMove, moveBalance, ensureExtendedState, computeNetWorthLocal, LIFE_AMBITIONS, privateHealthCoverActive } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import { eraLocalCost, eraSalary, convertCurrency } from '../data/economy.js';
import { rememberDeed, introduceNpcPartner, npcPartnerRecordOf, firstGrandchildOf, recordFirstGrandchild } from './soulEngine.js';
import { getAutoInsuranceTier, carOwnDamageInsured } from './economyEngine.js';
import { carValueInPlayerMoney } from './carResale.js';
import { goalIsComplete } from './goalFacts.js';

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
  /* An introduced partner stays eligible so restoring the saved
     introduction scene rebuilds it with the same partner; the once-per-
     life scene count is what stops it being offered again after it was
     answered. Engaged/married children are past introduction. After a
     breakup (or divorce, or a partner's death) a new partner can be
     introduced later — not in the year the last couple ended, and at
     most three introductions for one child, so it cannot repeat forever. */
  const unmarriedAdultChild = S.relations.childIds.map(id => S.people[id])
    .find(p => {
      if (!p || !p.alive || p.age < 23 || p.maritalStatus === 'married') return false;
      if ((p.spouseIds || []).some(id => S.people[id]?.alive)) return false;
      const info = npcPartnerRecordOf(S, p);
      if (info) return info.stage === 'introduced';
      const history = p.partnerHistory || [];
      const unrecordedEnded = p.partnerRecord
        && ['ended', 'divorced', 'widowed'].includes(p.partnerRecord.stage)
        && !history.some(h => h.partnerId === p.partnerRecord.partnerId) ? 1 : 0;
      if (history.length + unrecordedEnded >= 3) return false;
      const endedYear = p.partnerRecord?.endedYear;
      if (endedYear != null && S.year <= endedYear) return false;
      return true;
    }) || null;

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
        },
        { label: 'Find one child who looks as nervous as you (+Charisma)', effect: (st) => { st.skills.charisma = clamp(st.skills.charisma + 5); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3); st.player.vitals.stress = clamp(st.player.vitals.stress - 2); recordJournal(st, `On your first morning at school you found one child who looked as nervous as you, and neither of you faced the courtyard alone.`, 'life'); } },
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
          label: 'Taking apart electronics, logic puzzles and numbers (+Smarts, +Financial IQ)',
          effect: (st) => {
            st.player.vitals.smarts = clamp(st.player.vitals.smarts + 5);
            st.skills.financialIq = clamp(st.skills.financialIq + 8);
            recordJournal(st, `You spent childhood afternoons taking apart gadgets and solving number puzzles until dusk.`, 'career');
          }
        },
        {
          label: 'Street and club football matches until your legs ache (+Fitness, +Health)',
          effect: (st) => {
            st.skills.fitness = clamp(st.skills.fitness + 10);
            st.player.vitals.health = clamp(st.player.vitals.health + 5);
            recordJournal(st, `Endless neighbourhood matches built your stamina, reflexes, and competitive grit early.`, 'health');
          }
        },
        {
          label: 'Sketchbooks, music and storytelling (+Creativity, +Happiness)',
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
          },
        { label: 'Hand it to the baker and ask him to pass it on (+Integrity)', effect: (st) => { st.values.integrity = clamp(st.values.integrity + 9); st.reputation = clamp(st.reputation + 3); st.player.vitals.stress = clamp(st.player.vitals.stress + 2); recordJournal(st, `You handed the lost wallet to the baker and asked him to pass it to the neighbour. You never learned whether every note arrived.`, 'life'); } },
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
          },
        { label: `Say nothing and help ${sib.firstName} clear the shards first`, effect: (st) => { st.values.familyDevotion = clamp(st.values.familyDevotion + 5); st.values.integrity = clamp(st.values.integrity - 4); rememberDeed(st, sib, 'supported_crisis', 'Helped clear the shards and said nothing.', { affection: 9, trust: 10 }); recordJournal(st, `You helped ${sib.firstName} clear the porcelain shards and said nothing. The missing centrepiece was noticed later.`, 'family'); } },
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
        },
        { label: 'Stay and talk, but do not smoke', effect: (st) => { st.skills.charisma = clamp(st.skills.charisma + 3); st.player.vitals.health = clamp(st.player.vitals.health + 1); st.player.vitals.stress = clamp(st.player.vitals.stress + 3); st.values.integrity = clamp(st.values.integrity + 2); recordJournal(st, `Behind the sports club wall you stayed and talked, but did not smoke. It cost more nerve than leaving.`, 'health'); } },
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
              walletMove(st, summerPay, 'Summer youth learning a job by working', 'money');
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
          },
        { label: `Work three weeks and keep half the summer (${formatMoney(Math.round(summerPay / 2), S.country)})`, effect: (st) => { walletMove(st, Math.round(summerPay / 2), 'Three weeks of summer work', 'money'); st.skills.financialIq = clamp(st.skills.financialIq + 4); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 4); st.player.vitals.stress = clamp(st.player.vitals.stress - 3); recordJournal(st, `You worked three weeks of the summer and kept the other half for yourself.`, 'career'); } },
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
          label: 'Study old exam papers on the balcony until 2 a.m.',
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
        },
        { label: 'Revise for one hour by candlelight, then sleep', effect: (st) => { st.education.academicSkill = clamp(st.education.academicSkill + 3); st.player.vitals.smarts = clamp(st.player.vitals.smarts + 1); st.player.vitals.stress = clamp(st.player.vitals.stress - 4); recordJournal(st, `When the power went out before finals, you revised for one hour by candlelight and then slept.`, 'career'); } },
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
          label: 'Accept the extra hours and learn from your teachers',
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
        },
        { label: 'Ask for a smaller task after your exams', effect: (st) => { st.player.vitals.smarts = clamp(st.player.vitals.smarts + 2); st.skills.wasta = clamp(st.skills.wasta + 1); st.reputation = clamp(st.reputation + 3); st.player.vitals.stress = clamp(st.player.vitals.stress + 2); recordJournal(st, `You asked the lecturer for a smaller research task after your exams, and kept the door open without overloading the term.`, 'career'); } },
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
          label: 'Swap numbers and promise to help each other after service',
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
        },
        { label: 'Listen, and remember who you would call first', effect: (st) => { st.skills.wasta = clamp(st.skills.wasta + 2); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3); st.player.vitals.stress = clamp(st.player.vitals.stress - 2); recordJournal(st, `On night watch you listened more than you promised, and remembered who you would call first after service.`, 'life'); } },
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
            label: 'Move half straight into savings for a rainy day',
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
          },
        { label: 'Treat your parents modestly and save the rest', available: () => S.money.cash >= Math.round(treatCost / 2), effect: (st) => { walletMove(st, -Math.round(treatCost / 2), 'A modest first-paycheck treat for your parents', 'family'); const sv = Math.floor(st.money.cash * 0.2); if (sv > 0) moveBalance(st, 'savings', sv, 'First-paycheck savings', 'bank'); st.values.familyDevotion = clamp(st.values.familyDevotion + 5); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 5); for (const p of [dad, mom].filter(x => x && x.alive)) rememberDeed(st, p, 'gift', 'Treated parents modestly from the first paycheck and saved the rest.', { affection: 8, respect: 7 }); recordJournal(st, `From your first salary you treated your parents modestly and saved the rest.`, 'milestone'); } },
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
        },
        { label: 'Train him on the basics and put the rest in writing', effect: (st) => { st.skills.charisma = clamp(st.skills.charisma + 3); st.values.integrity = clamp(st.values.integrity + 4); st.player.vitals.stress = clamp(st.player.vitals.stress + 3); if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 3); recordJournal(st, `You trained the connected hire on the basics and put the rest in writing, so the record showed what he had been taught.`, 'career'); } },
      ]
    }));

    addOnce('st_layoff_restructuring', () => ({
      key: 'st_layoff_restructuring',
      category: 'career',
      title: 'Closed-Door Restructuring Meetings',
      text: `Consultants appear on your floor at ${S.career.job.employer} with spreadsheets, and rumors swirl that 15% of roles are on the chopping block next quarter.`,
      choices: [
        {
          label: 'Pitch your cost-saving plan directly to the bosses',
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
          label: 'Protect a junior teammate who may lose their job, even if it hurts you',
          effect: (st) => {
            st.values.integrity = clamp(st.values.integrity + 4);
            st.reputation = clamp(st.reputation + 3);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 7);
            recordJournal(st, `You argued for a junior colleague on the cut list. The decision was not yours to make.`, 'relationship');
          }
        },
        { label: 'Quietly update your CV and look outside while doing your job well', effect: (st) => { st.player.vitals.stress = clamp(st.player.vitals.stress + 5); st.skills.financialIq = clamp(st.skills.financialIq + 3); if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 3); recordJournal(st, `While restructuring rumours circled at work, you quietly updated your CV and looked outside, and kept doing your job well.`, 'career'); } },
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
            label: 'Give the main talk and meet people afterwards',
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
          },
          { label: 'Send a junior colleague in your place and mentor them through it', effect: (st) => { st.reputation = clamp(st.reputation + 5); st.player.vitals.stress = clamp(st.player.vitals.stress - 6); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3); recordJournal(st, `You sent a junior colleague to the summit in your place and mentored them through it; the room remembered who had trusted them.`, 'career'); } },
        ]
      }));
    }
  }

  /* ==========================================================================
     5. HOUSING, TRAFFIC, INSURANCE & ECONOMIC REALITIES (Ages 22–68)
     ======================================================================== */
  if (age >= 22) {
    if(S.housing.properties.some(p=>p.id===S.housing.currentHomeId))addOnce('st_upstairs_pipe_leak',()=>buildWaterDamageScene(S));

    if (S.cars.some(c => c.moveDecision !== 'store')) {
      addOnce('st_traffic_fender_bender', () => {
        const car = S.cars.find(c => c.moveDecision !== 'store');
        const fixCost = Math.max(80, Math.round(carValueInPlayerMoney(S, car) * 0.08));
        const insured = carOwnDamageInsured(S, car); /* v325: only comprehensive cover pays own bodywork; weak15-B: Egypt's prepaid yearly cover counts */
        /* Weak15-B: this scrape was the one claim with no deductible
           and no record — comprehensive cover restored the car at
           zero cost and the premium never loaded, while a crash
           claim leaves a 15% share and loads the premium for three
           years. Same claim, same share, same record. */
        const due = insured ? Math.round(fixCost * 0.15) : fixCost;
        return {
          key: 'st_traffic_fender_bender',
          category: 'money',
          title: 'Screeching Brakes in Evening Rush Hour',
          text: `In bumper-to-bumper evening traffic, a distracted van clips the rear quarter-panel of your ${car.name}.${insured ? ` Your comprehensive cover pays most of the agency repair; your share is ${formatMoney(due, S.country)} of the ${formatMoney(fixCost, S.country)} bill, and the claim loads your premium for a while.` : ` Bodywork & paint run ${formatMoney(fixCost, S.country)}.`}`,
          choices: [
            {
              label: insured
                ? `Hand it to your insurer for agency repair (your share ${formatMoney(due, S.country)})`
                : `Repair properly at an authorized workshop (${formatMoney(fixCost, S.country)})`,
              available: () => S.money.cash >= due,
              effect: (st) => {
                walletMove(st, -due, insured ? `Your share of the bodywork claim on ${car.name}` : `Bodywork repair on ${car.name}`, 'lifestyle');
                if (insured) { st.carCrashes ??= []; st.carCrashes.push({ carId: car.id, carName: car.name, year: st.year, month: st.month, severity: 'minor', repair: fixCost, paid: due, owed: 0, insured: true, injury: false }); }
                car.condition = clamp((car.condition || 85) + 8, 20, 100);
                recordJournal(st, insured ? `Comprehensive cover repaired your ${car.name}; you paid your ${formatMoney(due, st.country)} share of the ${formatMoney(fixCost, st.country)} bill.` : `Paid ${formatMoney(fixCost, st.country)} to restore your ${car.name} to spotless condition.`, 'money');
              }
            },
            {
              label: 'Accept a small roadside cash apology & live with the dent',
              effect: (st) => {
                const cashSettle = Math.round(fixCost * 0.35);
                walletMove(st, cashSettle, 'Roadside bumper settlement', 'money');
                car.valueLocal = Math.round(car.valueLocal * 0.94); if (car.nativeValue != null) car.nativeValue = Math.round(car.nativeValue * 0.94);
                recordJournal(st, `Settled the traffic scrape on the spot for ${formatMoney(cashSettle, st.country)} rather than spending hours at the station.`, 'life');
              }
            },
            { label: `Repair it at a small local workshop (${formatMoney(Math.round(fixCost / 2), S.country)})`, available: () => S.money.cash >= Math.round(fixCost / 2), effect: (st) => { walletMove(st, -Math.round(fixCost / 2), `Local workshop repair on ${car.name}`, 'lifestyle'); car.condition = clamp((car.condition || 85) + 4, 20, 100); st.player.vitals.stress = clamp(st.player.vitals.stress + 2); recordJournal(st, `You repaired the dent on your ${car.name} at a small local workshop for half the agency price; good enough, and honest about it.`, 'money'); } },
          ]
        };
      });
    }

    if (['sau', 'uae'].includes(S.country) && !S.legal.citizenships.includes(S.country) && S.career.employed) {
      addOnce('st_gulf_nationalization_wave', () => ({
        key: 'st_gulf_nationalization_wave',
        category: 'visa',
        title: S.country === 'sau' ? 'Nitaqat Localization Quota Review' : 'Emiratisation Workers Target Review',
        text: `Ministry labour localization quotas tighten across ${countryNameInSentence(S.country)}. HR reviews every expat role to verify specialized skills that justify visa renewal.`,
        choices: [
          {
            label: 'Train the young new hires and make yourself hard to replace',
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
            label: 'Save more and keep a home back home, just in case',
            effect: (st) => {
              st.skills.financialIq = clamp(st.skills.financialIq + 8);
              recordJournal(st, `Tightening Gulf quotas reminded you never to treat employer-sponsored residency as permanent. You boosted your savings discipline.`, 'visa');
            }
          },
          { label: 'Ask HR plainly where your role stands, in writing', effect: (st) => { st.player.vitals.stress = clamp(st.player.vitals.stress + 4); st.skills.wasta = clamp(st.skills.wasta + 2); if (st.career.job) st.career.job.performance = clamp(st.career.job.performance + 4); recordJournal(st, `As localization quotas tightened, you asked HR plainly where your role stood and got the answer in writing.`, 'visa'); } },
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
              label: `Itemize every legal deduction carefully (about ${aboutMoney(rebate, S.country)} back)`,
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
            },
            { label: `Pay an accountant to file it (${formatMoney(Math.round(rebate * 0.15), S.country)})`, available: () => S.money.cash >= Math.round(rebate * 0.15), effect: (st) => { walletMove(st, -Math.round(rebate * 0.15), 'Accountant for the annual tax return', 'money'); walletMove(st, rebate, 'Annual income tax refund', 'money'); st.player.vitals.stress = clamp(st.player.vitals.stress - 4); recordJournal(st, `You paid an accountant to file the return properly; the ${formatMoney(rebate, st.country)} refund came back without your weekend going with it.`, 'money'); } },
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
            recordJournal(st, `With your full backing, ${spouse.firstName} stepped into a senior role earning ${formatMoney(spouse.career.monthlyIncomeNative, spouse.residenceCountry || st.country)}/month.`, 'relationship');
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
        },
        { label: `Back ${spouse.firstName} for a six-month trial, then review home life together`, effect: (st) => { const base = eraSalary(cObj.annualSalaryTiers2026.entry / 12, st.country, st.year); spouse.career.monthlyIncomeNative = Math.max(Math.round(base * 1.15), Math.round((spouse.career.monthlyIncomeNative || base) * 1.35)); rememberDeed(st, spouse, 'supported_crisis', 'Backed the bigger role for a six-month trial, with a review at home.', { affection: 9, trust: 10, respect: 8 }); st.player.vitals.stress = clamp(st.player.vitals.stress + 3); recordJournal(st, `${spouse.firstName} took the bigger role for a six-month trial, and you agreed to review what it cost at home.`, 'relationship'); } },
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
            },
            { label: `Cook the meal from your early years together (${formatMoney(Math.round(dinnerCost / 3), S.country)})`, available: () => S.money.cash >= Math.round(dinnerCost / 3), effect: (st) => { walletMove(st, -Math.round(dinnerCost / 3), `Anniversary meal at home with ${spouse.firstName}`, 'family'); rememberDeed(st, spouse, 'gift', 'Cooked the meal from your early years together.', { affection: 12, trust: 8, resentment: -8 }); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 7); st.player.vitals.stress = clamp(st.player.vitals.stress - 5); recordJournal(st, `For your anniversary you cooked the meal from your early years together, at home, and it tasted like the beginning.`, 'relationship'); } },
          ]
        };
      });
    }
  }

  if (youngChild) {
    addOnce('st_toddler_3am_fever', () => {
      /* Weak15-B: a child's ER bill was free in full under the
         player's private policy and full price under employer
         cover — every other bill in the game leaves a quarter
         under a private policy and about 55% under employer cover.
         Same shares here, and not in the waiting month. */
      const erList = eraLocalCost(cObj.healthcare.checkup2026 * 1.5, S.country, S.year);
      const erBill = Math.round(erList * (privateHealthCoverActive(S) ? 0.25 : S.insurance?.employerHealth ? 0.55 : 1));
      return {
        key: 'st_toddler_3am_fever',
        category: 'family',
        speakerId: youngChild.id,
        title: `3 A.M. High Fever (${youngChild.firstName})`,
        text: `Little ${youngChild.firstName} wakes burning with a sudden 39.8°C fever in the middle of the night.`,
        choices: [
          {
            label: `Rush straight to emergency care for your child (${formatMoney(erBill, S.country)}${erBill < erList ? ' after cover' : ''})`,
            available: () => S.money.cash >= erBill || erBill === 0,
            effect: (st) => {
              if (erBill > 0) walletMove(st, -erBill, `Pediatric night ER visit for ${youngChild.firstName}`, 'medical');
              youngChild.vitals.health = clamp(youngChild.vitals.health + 10);
              youngChild.rel.affection = clamp(youngChild.rel.affection + 8);
              recordJournal(st, `Carried ${youngChild.firstName} into the children's ER at 3 a.m.; by sunrise the fever broke and they fell asleep on your shoulder.`, 'family');
            }
          },
          {
            label: 'Stay awake applying cool compresses and child fever medicine until morning clinic',
            effect: (st) => {
              st.player.vitals.stress = clamp(st.player.vitals.stress + 7);
              youngChild.vitals.health = clamp(youngChild.vitals.health + 5);
              recordJournal(st, `Stayed up all night beside ${youngChild.firstName}’s bed until the fever eased at dawn.`, 'family');
            }
          },
          { label: 'Call the night nurse line and follow their checks until morning', effect: (st) => { st.player.vitals.stress = clamp(st.player.vitals.stress + 5); youngChild.vitals.health = clamp(youngChild.vitals.health + 7); youngChild.rel.affection = clamp(youngChild.rel.affection + 6); recordJournal(st, `You called the night nurse line for ${youngChild.firstName} and followed their checks until morning; by sunrise the fever had eased.`, 'family'); } },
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
        },
        { label: 'Agree a trial term: their choice, grades reviewed together', effect: (st) => { teenChild.vitals.smarts = clamp(teenChild.vitals.smarts + 5); teenChild.vitals.happiness = clamp(teenChild.vitals.happiness + 6); rememberDeed(st, teenChild, 'supported_crisis', 'Agreed a trial term on their chosen path, reviewed together.', { affection: 10, trust: 14, respect: 10 }); st.player.vitals.stress = clamp(st.player.vitals.stress + 2); recordJournal(st, `You agreed a trial term on ${teenChild.firstName}’s own choice of path, with the grades reviewed together at the end of it.`, 'family'); } },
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
          },
          { label: `Ask what help they would accept, arrange only that (${formatMoney(Math.round(careSetup / 3), S.country)})`, available: () => S.money.cash >= Math.round(careSetup / 3), effect: (st) => { walletMove(st, -Math.round(careSetup / 3), `Help ${agingParent.fullName} actually asked for`, 'family'); agingParent.vitals.health = clamp(agingParent.vitals.health + 2); rememberDeed(st, agingParent, 'helped_money', 'Asked what help they would accept and arranged only that.', { affection: 14, respect: 16, trust: 12 }); recordJournal(st, `You asked ${agingParent.firstName} what help they would actually accept, and arranged only that; their pride stayed intact.`, 'family'); } },
        ]
      };
    });
  }

  if (unmarriedAdultChild) {
    const adultChild = unmarriedAdultChild;
    /* First introduction keeps its old key (saved scenes restore by it);
       a later partner after an ended couple gets a new key, or the
       once-per-life count would block them forever. History length is
       stable while a couple is live, so restore rebuilds the same key. */
    const history = adultChild.partnerHistory || [];
    const prevRec = adultChild.partnerRecord;
    const unrecordedEnded = prevRec
      && ['ended', 'divorced', 'widowed'].includes(prevRec.stage)
      && !history.some(h => h.partnerId === prevRec.partnerId) ? 1 : 0;
    const introCount = history.length + unrecordedEnded;
    const introKey = introCount === 0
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
              recordJournal(st, `You gave ${adultChild.fullName} ${formatMoney(homeGift, st.country)} toward a future home with ${partner.firstName}.`, 'milestone');
            }
          },
          {
            label: `Welcome ${partner.firstName} warmly & give them your blessing`,
            effect: (st) => {
              st.player.vitals.happiness = clamp(st.player.vitals.happiness + 5);
              rememberDeed(st, adultChild, 'proud_moment', `Welcomed ${partner.firstName} and blessed their relationship.`, { affection: 15, respect: 12 });
              recordJournal(st, `You welcomed ${partner.fullName} into the family and gave ${adultChild.firstName} your blessing.`, 'milestone');
            }
          },
          { label: `Bless them, with a smaller gift now and more when they set a date (${formatMoney(Math.round(homeGift / 3), S.country)})`, available: () => S.money.cash >= Math.round(homeGift / 3), effect: (st) => { const gift = Math.round(homeGift / 3); walletMove(st, -gift, `First home gift for ${adultChild.fullName} and ${partner.firstName}`, 'family'); adultChild.career.savingsLocal = (Number(adultChild.career.savingsLocal) || 0) + convertCurrency(gift, st.country, adultChild.residenceCountry || st.country, st.year); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 5); rememberDeed(st, adultChild, 'helped_money', `Blessed their relationship with ${partner.firstName} and gave a first gift toward their home.`, { affection: 16, respect: 14, trust: 15 }); recordJournal(st, `You blessed ${adultChild.firstName} and ${partner.firstName} and gave a first gift toward their future home, with more promised when they set a date.`, 'milestone'); } },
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
              recordJournal(st, `Welcomed your first grandchild, ${baby.firstName}, into the world. Seeing the ${st.player.familyName} line carry forward filled you with deep peace.`, 'milestone'); } },
          { label: 'Take one night shift a week so the parents can sleep', effect: (st) => { rememberDeed(st, partneredChild, 'supported_crisis', 'Took a weekly night shift with the newborn.', { affection: 12, trust: 10 }); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 10); st.player.vitals.stress = clamp(st.player.vitals.stress + 4); st.player.vitals.health = clamp(st.player.vitals.health - 2); recordJournal(st, `You took one night shift a week with your grandchild ${baby.firstName}, so the new parents could sleep.`, 'milestone'); } },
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
        },
        { label: 'Meet for half an hour and be honest about your time', effect: (st) => { st.player.vitals.happiness = clamp(st.player.vitals.happiness + 6); st.player.vitals.stress = clamp(st.player.vitals.stress - 5); rememberDeed(st, friend, 'visited', 'Made half an hour and was honest about the time.', { affection: 8, trust: 7 }); recordJournal(st, `You met ${friend.firstName} for half an hour and were honest about your time. It was short, and it was real.`, 'relationship'); } },
      ]
    }));
  }

  if (age >= 60 && !S.willPlan?.draftedYear) {
    /* Weak18-B: the card fires at 60+ with or without close family,
       and its words follow the record. With no living spouse, child,
       parent or sibling it must not promise to "tell the family" or
       name "an executor the family trusts": it names the next in
       line who would actually inherit, or says plainly that nobody
       close survives and the will is what stops the estate going
       where the law sends an heirless estate. */
    const living = (ids) => (ids || []).map(id => S.people?.[id]).filter(x => x && x.alive);
    const closeFamily = [
      ...living(S.relations?.spouseIds), ...living(S.relations?.childIds),
      ...living([S.relations?.fatherId, S.relations?.motherId]),
      ...living(S.relations?.siblingIds)
    ];
    const nextInLine = Object.values(S.people || {}).filter(x => x && x.alive
      && ['nephew', 'niece', 'grandchild', 'uncle', 'aunt', 'cousin'].includes(x.role));
    const nextNames = nextInLine.slice(0, 2).map(x => x.fullName || x.firstName).join(' and ');
    const hasClose = closeFamily.length > 0;
    addOnce('st_sixty_estate_reflection', () => ({
      key: 'st_sixty_estate_reflection',
      category: 'milestone',
      title: 'Will, deeds, and accounts',
      text: hasClose
        ? `At ${age}, your deeds, accounts, and will decide what your family faces later. Sorting them now is unglamorous and useful.`
        : nextInLine.length
          ? `At ${age}, no spouse, child, parent, brother or sister survives you. Your deeds, accounts, and will decide what ${nextNames}, your next in line, faces later. Sorting them now is unglamorous and useful.`
          : `At ${age}, no close family survives you and no next-in-line relative is on your record. Your deeds, accounts, and will decide where everything goes. Sorting them now is unglamorous and useful.`,
      choices: [
        {
          label: hasClose ? 'Leave 10% of the estate to charity and tell the family now'
            : 'Leave 10% of the estate to charity and record it in the will',
          effect: (st) => {
            st.willPlan.charityPct = 10;
            st.willPlan.draftedYear = st.year;
            st.reputation = clamp(st.reputation + 3);
            st.player.vitals.happiness = clamp(st.player.vitals.happiness + 4);
            st.player.vitals.stress = clamp(st.player.vitals.stress - 14);
            recordJournal(st, hasClose
              ? `You put 10% of the estate to charity in the will and told the family while you could answer questions.`
              : `You put 10% of the estate to charity in the will, recorded plainly so nobody has to guess.`, 'milestone');
          }
        },
        {
          label: `Consolidate all assets cleanly for ${(()=>{const al=(ids)=>(ids||[]).some(id=>S.people?.[id]?.alive);const sp=al(S.relations?.spouseIds),ch=al(S.relations?.childIds);return sp&&ch?'your spouse and children':sp?'your spouse':ch?'your children':hasClose?'your heirs':nextInLine.length?`${nextNames}, your next in line`:'whoever the law sends it to';})()}`,
          effect: (st) => {
            st.willPlan.charityPct = 0;
            st.willPlan.draftedYear = st.year;
            st.player.vitals.stress = clamp(st.player.vitals.stress - 10);
            recordJournal(st, hasClose || nextInLine.length
              ? `You organised the deeds and accounts so your heirs are not left guessing.`
              : `You organised the deeds and accounts so the estate can be settled without guessing.`, 'milestone');
          }
        },
        { label: hasClose ? 'Draft the will with a lawyer and name an executor the family trusts'
            : 'Draft the will with a lawyer and name an executor you trust',
          effect: (st) => { const fee = eraLocalCost(cObj.monthlyBasket2026.rentModest * 0.5, st.country, st.year); if (st.money.cash >= fee) walletMove(st, -fee, 'Lawyer to draft the will', 'money'); st.willPlan.draftedYear = st.year; st.reputation = clamp(st.reputation + 2); st.player.vitals.stress = clamp(st.player.vitals.stress - 12); st.player.vitals.happiness = clamp(st.player.vitals.happiness + 3); recordJournal(st, hasClose ? `You drafted the will with a lawyer and named an executor the family trusts, so nobody has to guess later.` : `You drafted the will with a lawyer and named an executor you trust, so nobody has to guess later.`, 'milestone'); } },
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
  const liveBiz = (S.career?.businesses || []).find(b => b && !b.dead) || (S.career?.business && !S.career.business.dead ? S.career.business : null);
  const hasBusiness = !!liveBiz;
  const married = (S.relations?.spouseIds || []).some(id => S.people?.[id]?.alive !== false)
    || (S.marriage?.couples || []).some(c => c?.stage === 'married');
  const partnerPerson = (S.relations?.partnerId ? S.people?.[S.relations.partnerId] : null)
    || (S.marriage?.engagement?.partnerId ? S.people?.[S.marriage.engagement.partnerId] : null);
  const dating = !married && partnerPerson && partnerPerson.alive !== false;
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
    /* The first open beat is the Life page's "Next:", so it must be
       next for this age: an 11-year-old was told to take secondary
       exams, years away, then earn a certificate after school. */
    else if (age < 14) open('Keep learning at school');
    else if (age < 17) open('Get ready for your secondary exams');
    else open('Take your secondary exams');
    if (hasDegree) done('A degree already earned');
    else if (age >= 17) open('Earn a certificate after school');
    if (closeCircle >= 1) done(`${closeCircle} close ${closeCircle === 1 ? 'bond' : 'bonds'}`);
    else open('Make a close friend');
    return beats;
  }
  if (id === 'first_steps') {
    if (S.education?.university) done(`Studying ${S.education.university.majorLabel || 'at university'}`);
    else if (S.postgrad?.active) done(`Studying ${S.postgrad.active.label || 'after your first degree'}`);
    else if (hasDegree) done('Finished your degree');
    else if (score != null) done(`Left school with ${score}%`);
    else open('Finish your education');
    if (employed) done(`Working${S.career.job?.title ? ` as ${S.career.job.title}` : ''}`);
    else if (hasBusiness) done('Running your own business');
    else if (S.education?.university || S.postgrad?.active) open('Finish your course');
    else open(hasWorkHistory(S)||(S.player?.age||0)>=30?'Find your next job':'Find your first job');
    if((Number(S.money?.savings)||0)>0)done('Savings of your own recorded');else open('Build savings of your own');
    return beats;
  }
  if (id === 'building') {
    if(!employed&&!hasBusiness&&hasWorkHistory(S))open('Find your next job');
    if (employed) done(`Working${S.career.job?.title ? ` as ${S.career.job.title}` : ''}`);
    /* Weak10-E: "with 1 employees" on the Life tab; the word
       follows the count, and the staff array outranks the legacy
       headcount when both are on the record. */
    const staffCount = Array.isArray(liveBiz?.staff) ? liveBiz.staff.length : liveBiz?.employees;
    if (hasBusiness) done(`Running ${liveBiz.name || 'your business'}${staffCount ? ` with ${staffCount} employee${staffCount === 1 ? '' : 's'}` : ''}`);
    if (homes > 0) done(`${homes} ${homes === 1 ? 'home' : 'homes'} owned`);
    else if (S.housing?.mode === 'rent') done('Renting a home of your own');
    else open('Get a home of your own');
    /* v624 - ONE COUNT, ONE PHRASE. closeCircle is every living person the player is close to (affection 75 or more):
       family, a spouse, friends. The beat said "4 close bonds, a circle you can rely on" and the same number was described
       as "friends who really know you" a few lines above, so two beats named one count two ways. It says close bonds in
       both places now, and the goal is the same number. */
    if (closeCircle >= 3) done(`${closeCircle} close ${closeCircle === 1 ? 'bond' : 'bonds'}`);
    else open(`${closeCircle}/3 close bonds`);
    if (married) done('Married');
    else if (dating) done(S.marriage?.engagement ? `Engaged to ${partnerPerson.firstName}` : `Partner: ${partnerPerson.firstName}`);
    else open('Marriage is still ahead, if you want it');
    return beats;
  }
  if (id === 'family') {
    if (married) done('Married, a household of your own');
    else if (dating) done(S.marriage?.engagement ? `Engaged to ${partnerPerson.firstName}` : `Partner: ${partnerPerson.firstName}`);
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
  /* Weak18-C: a postgraduate student is a student. Only the first-degree
     record counted, so a master's student with work behind them read as
     "Building a Life: you are earning, saving..." while studying. */
  const inUniversity = !!S.education?.university || !!S.postgrad?.active;
  const finishedSchool = S.education?.highSchoolScore != null || (S.education?.degrees || []).length > 0 || ['graduated_high', 'university', 'completed'].includes(S.education?.stage);

  let id;
  if (retired || age >= 65) id = 'twilight';
  else if (age < 6) id = 'childhood';
  else if (age < 18 && !finishedSchool) id = 'school';
  else if (age >= 50 && youngKids === 0 && !inUniversity) id = 'long_middle';
  else if (age >= 40 && finishedSchool && !inUniversity) id = married || livingKids > 0 ? 'family' : 'building';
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
  const studentMeaning = inUniversity && id !== 'twilight'
    ? `You are a student${S.postgrad?.active ? ` (${S.postgrad.active.label})` : S.education?.university ? ` (${S.education.university.majorLabel || 'at university'})` : ''}. Study is the work of this stretch; earning comes after the course.`
    : null;
  return { id, name: def.name, place, meaning: studentMeaning || (id==='building'&&!employed?'You have work behind you and are between jobs now. Your experience remains while you choose what comes next.':id==='long_middle'&&kids===0?'The big building years are behind you. This stretch is for the life and health you built, and for deciding what comes next.':def.meaning), beats: chapterBeats(S, id) };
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
