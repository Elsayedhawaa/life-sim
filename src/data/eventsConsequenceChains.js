/* ============================================================================
   Weak-area slice A (2026-12-19) — consequence chains
   (eventsConsequenceChains.js)

   The audit's second-ranked expansion: job loss -> visa -> housing ->
   family stress as ONE chain, not four independent cards. Every scene
   here exists only because a recorded thing really happened (a major
   event, an earlier scene in the chain, or a memory a named person
   holds), reads the live state it names (permit, rent, cash, the memory
   itself), and offers 3-4 choices where every option costs something:
   money, stress, pride, or trust. No choice fakes an outcome the game
   does not model — asking a landlord or a sponsor is recorded as asking,
   never as being granted.

   Chains:
   - ev_chain_jobloss_visa_clock -> ev_chain_visa_housing
       -> ev_chain_housing_family   (work abroad ends; the permit clock,
       then the rent, then the marriage carries it)
   - ev_chain_jobloss_home_budget -> ev_chain_budget_review
       (job loss at home; the household budget, reviewed months later)
   - ev_conseq_promotion_workload (choice 0) -> ev_chain_promotion_hours
   Singles with a recorded cause: eviction reaches the child, a favour
   is asked back, a refusal gets one repair attempt, rent arrears after
   a job loss reach the landlord conversation.
   ========================================================================== */

import { clamp } from '../core/rng.js';
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney } from './countries.js';
import { eraUsdCost } from './economy.js';
import { rememberDeed } from '../systems/soulEngine.js';
import { noteSocialContact, endFriendship } from '../systems/socialEnergy.js';
import {
  findPeopleWithMemory, findMemory, recordMemory,
  FAVOUR_MEMORY_KINDS, BETRAYAL_MEMORY_KINDS,
} from '../systems/npcMemory.js';

const LOSS = ['job_lost_redundancy', 'job_lost_dismissed'];
const nameOf = (p, fb) => p?.firstName || fb;
const stress = (st, d) => { st.player.vitals.stress = clamp(st.player.vitals.stress + d); };
const happy = (st, d) => { st.player.vitals.happiness = clamp(st.player.vitals.happiness + d); };

/* Months left on the recorded permit, or null when no expiry is saved.
   Grace period reads its own counter; nothing is invented. */
function permitMonthsLeft(S) {
  const r = S.legal?.residency || {};
  if (r.kind === 'grace_period') return Number(r.graceMonthsLeft) || 0;
  if (r.expiresYear == null) return null;
  return (r.expiresYear * 12 + (r.expiresMonth || 12)) - (S.year * 12 + S.month);
}

const jobLossVisaClock = {
  id: 'ev_chain_jobloss_visa_clock', category: 'career',
  gates: {
    abroad: true, hasJob: false,
    residencyKindIn: ['work_visa', 'gulf_iqama', 'grace_period', 'post_study_work'],
    afterMajor: { kind: LOSS, minMonths: 0, maxMonths: 3 },
  },
  build: (S) => {
    const r = S.legal?.residency || {};
    const left = permitMonthsLeft(S);
    const clock = left == null
      ? 'Your permission to stay was tied to that job, and nobody has told you yet how long you have.'
      : left <= 0
        ? 'Your grace period is running out. Staying without a new sponsor stops being a plan and becomes a risk.'
        : `You have about ${left} month${left === 1 ? '' : 's'} of permission left${r.permitName ? ` on your ${r.permitName}` : ''} to find a new sponsor or leave.`;
    return {
      key: 'ev_chain_jobloss_visa_clock', category: 'career',
      title: 'The Job Ended. The Permit Clock Did Not.',
      text: `Losing the job abroad was not only losing the salary. ${clock} Every plan you make now has that date inside it.`,
      choices: [
        { label: 'Chase a transfer to a new sponsor first', effect: (st) => { stress(st, 3); recordJournal(st, 'You put everything into finding a new sponsor before your permission ran out. Nothing was granted yet; the asking itself took the month.', 'career'); } },
        { label: 'Take any sponsored work, even a step down', effect: (st) => { stress(st, 2); happy(st, -2); recordJournal(st, 'You widened the search to any sponsored work, including roles below the one you lost. Staying mattered more than the title.', 'career'); } },
        { label: 'Plan the return home while you still choose the date', effect: (st) => { stress(st, -2); happy(st, -3); recordJournal(st, 'You started planning a return home on your own terms, while the date was still yours to choose.', 'career'); } },
        { label: 'Tell people back home the plain truth now', effect: (st) => { stress(st, -1); happy(st, -1); recordJournal(st, 'You told people back home plainly that the job had ended and the permit clock was running. The shame was smaller than the secrecy.', 'family'); } },
      ],
    };
  },
};

const visaHousing = {
  id: 'ev_chain_visa_housing', category: 'money',
  gates: {
    abroad: true, housingMode: 'rent',
    afterEvent: 'ev_chain_jobloss_visa_clock', afterEventMinTurns: 1,
  },
  build: (S) => {
    const rent = Number(S.housing?.monthlyRent) || 0;
    if (rent <= 0) return null;
    return {
      key: 'ev_chain_visa_housing', category: 'money',
      title: 'The Rent Does Not Care About the Permit',
      text: `The permit clock is still running, and so is the rent: ${formatMoney(rent, S.country)} a month for ${S.housing.currentHomeName || 'your home'}, job or no job. The lease was signed by a person with a salary.`,
      choices: [
        { label: 'Ask the landlord for a pause or a reduction', effect: (st) => { stress(st, 2); recordJournal(st, 'You asked your landlord for a pause or a reduction while your status was sorted out. You recorded the asking; no promise was made to you.', 'money'); } },
        { label: 'Look for a cheaper room before you are forced to', effect: (st) => { stress(st, 3); happy(st, -2); recordJournal(st, 'You started looking for a cheaper room while you could still choose, instead of waiting to be forced out.', 'money'); } },
        { label: 'Stay, and cut everything else to protect the rent', effect: (st) => { stress(st, -1); happy(st, -2); recordJournal(st, 'You kept the home and cut everything else around the rent. The address stayed; the life inside it got smaller.', 'money'); } },
      ],
    };
  },
};

const housingFamily = {
  id: 'ev_chain_housing_family', category: 'family',
  gates: {
    requiredPeople: ['spouse'],
    afterEvent: 'ev_chain_visa_housing', afterEventMinTurns: 1,
  },
  build: (S, ctx) => {
    const p = ctx.spouse, n = nameOf(p, 'your spouse');
    return {
      key: 'ev_chain_housing_family', category: 'family',
      title: `${n} Is Carrying It Too`,
      text: `The job, the permit and the rent have been your problem on paper. At home, ${n} has been quietly carrying the same worry without the full numbers.`,
      choices: [
        { label: 'Put the real numbers on the table together', effect: (st) => { const q = st.people[p.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'supported_crisis', 'Shared the real numbers when work, permit and rent all pressed at once.', { affection: 5, trust: 8 }); } stress(st, -2); recordJournal(st, `You and ${n} went through the real numbers together. Nothing got cheaper, but neither of you was guessing alone.`, 'family'); } },
        { label: 'Shield them a while longer', effect: (st) => { const q = st.people[p.id]; if (q) rememberDeed(st, q, 'neglected', 'Kept the money worry from them while it grew.', { trust: -6, resentment: 5 }); stress(st, 3); recordJournal(st, `You kept the full picture from ${n} a while longer. The worry stayed yours, and so did the distance.`, 'family'); } },
        { label: 'Agree a date to decide, and live until then', effect: (st) => { const q = st.people[p.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'kept_promise', 'Agreed a decision date instead of worrying without one.', { trust: 4 }); } stress(st, 1); recordJournal(st, `You and ${n} agreed a date by which you would decide together. The deadline was hard; the open-ended dread had been harder.`, 'family'); } },
        { label: `Ask whether extra work is possible for ${n}`, effect: (st) => { const q = st.people[p.id]; if (q) rememberDeed(st, q, 'supported_crisis', 'Asked honestly whether they could take on more work for a while.', { affection: -2, trust: 3 }); stress(st, 1); recordJournal(st, `You asked ${n} whether extra work was possible for them. It was an honest ask, and it still cost something to make.`, 'family'); } },
      ],
    };
  },
};

const jobLossHomeBudget = {
  id: 'ev_chain_jobloss_home_budget', category: 'family',
  gates: {
    abroad: false, requiredPeople: ['spouse'], hasJob: false,
    housingModes: ['rent', 'owned'],
    afterMajor: { kind: LOSS, minMonths: 1, maxMonths: 4 },
  },
  build: (S, ctx) => {
    const p = ctx.spouse, n = nameOf(p, 'your spouse');
    const rent = Number(S.housing?.monthlyRent) || 0;
    const housingLine = S.housing?.mode === 'rent' && rent > 0
      ? `The rent alone is ${formatMoney(rent, S.country)} a month.`
      : 'The house still costs money every month, mortgage or no mortgage.';
    return {
      key: 'ev_chain_jobloss_home_budget', category: 'family',
      title: 'One Salary Is Gone. The Bills Are Not.',
      text: `A month without your salary has made the arithmetic plain. ${housingLine} You and ${n} have to decide what changes, and for how long.`,
      choices: [
        { label: 'Cut one big cost together, properly', effect: (st) => { const q = st.people[p.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'supported_crisis', 'Cut a big household cost together after the job loss.', { affection: 4, trust: 6 }); } happy(st, -2); stress(st, -2); recordJournal(st, `You and ${n} cut one big household cost properly instead of trimming everything a little. It hurt once, then it helped every month.`, 'family'); } },
        { label: `Ask ${n} to carry more for a set few months`, effect: (st) => { const q = st.people[p.id]; if (q) rememberDeed(st, q, 'supported_crisis', 'Asked them to carry more of the household for a set few months.', { affection: -3, trust: 2 }); stress(st, 1); recordJournal(st, `You asked ${n} to carry more of the household for a set few months, with an end date you both named.`, 'family'); } },
        { label: 'Borrow from family before it becomes urgent', effect: (st) => { stress(st, 2); happy(st, -1); recordJournal(st, 'You asked family for help while it was still a request and not yet an emergency. The pride cost more than the interest would have.', 'family'); } },
        { label: 'Keep spending as before and trust the search', effect: (st) => { const q = st.people[p.id]; if (q) rememberDeed(st, q, 'neglected', 'Kept spending as before while out of work.', { trust: -5, resentment: 4 }); stress(st, 3); recordJournal(st, 'You kept the household spending as it was and trusted the job search to catch up. Every week without an answer made that trust more expensive.', 'family'); } },
      ],
    };
  },
};

const budgetReview = {
  id: 'ev_chain_budget_review', category: 'family',
  gates: {
    requiredPeople: ['spouse'],
    afterEvent: 'ev_chain_jobloss_home_budget', afterEventMinTurns: 2,
  },
  build: (S, ctx) => {
    const p = ctx.spouse, n = nameOf(p, 'your spouse');
    const outcome = S.eventOutcomes?.ev_chain_jobloss_home_budget;
    const plan = ['the big cut', `${n} carrying more`, 'the family help', 'spending as before'][outcome?.choiceIndex] || 'the plan';
    return {
      key: 'ev_chain_budget_review', category: 'family',
      title: 'Is the Plan Still a Plan?',
      text: `Months on, ${plan} is no longer a decision you made once; it is how the house runs. ${n} asks whether it still fits the life you actually have now.`,
      choices: [
        { label: 'Keep it, and say until when', effect: (st) => { const q = st.people[p.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'kept_promise', 'Reviewed the household plan and named how long it would run.', { trust: 5 }); } stress(st, -1); recordJournal(st, `You and ${n} reviewed the household plan and named how long it would run. A plan with an end is easier to carry.`, 'family'); } },
        { label: 'Restore one thing that made life feel normal', effect: (st) => { const q = st.people[p.id]; if (q) rememberDeed(st, q, 'proud_moment', 'Restored one normal thing to the house together.', { affection: 5 }); happy(st, 3); stress(st, 1); recordJournal(st, `You restored one thing that made the house feel normal again. It cost money; it bought back more than it cost.`, 'family'); } },
        { label: 'Renegotiate who carries what', effect: (st) => { const q = st.people[p.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'supported_crisis', 'Renegotiated who carried what at home.', { affection: 3, trust: 5 }); } stress(st, 1); recordJournal(st, `You and ${n} renegotiated who carried what. The total did not change; the fairness did.`, 'family'); } },
      ],
    };
  },
};

const evictionChild = {
  id: 'ev_chain_eviction_child', category: 'children',
  gates: {
    requiredPeople: ['child'],
    people: { child: { minAge: 4, maxAge: 17, sameCountry: true } },
    afterMajor: { kind: 'eviction', minMonths: 0, maxMonths: 6 },
  },
  build: (S, ctx) => {
    const c = ctx.child, n = nameOf(c, 'your child');
    return {
      key: 'ev_chain_eviction_child', category: 'children',
      title: `${n} Asks Why You Had to Leave`,
      text: `Since the forcing out, ${n} has been asking smaller questions that mean the big one: why did you have to leave, and will it happen again?`,
      choices: [
        { label: 'Explain it plainly, at their level', effect: (st) => { const q = st.people[c.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'supported_crisis', 'Explained the move honestly, at their level.', { affection: 7, trust: 8 }); } stress(st, 1); recordJournal(st, `You explained the move to ${n} plainly, without blaming anyone. The answer was hard; not knowing had been harder.`, 'family'); } },
        { label: 'Let them choose what of theirs is kept safe first', effect: (st) => { const q = st.people[c.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'proud_moment', 'Let them choose what of theirs was kept safe first.', { affection: 8, trust: 5 }); } happy(st, 1); recordJournal(st, `You let ${n} choose what of theirs was kept safe first. One small thing stayed under their control.`, 'family'); } },
        { label: 'Say it is being handled and change the subject', effect: (st) => { const q = st.people[c.id]; if (q) rememberDeed(st, q, 'neglected', 'Was brushed off about why the family had to leave.', { trust: -6, resentment: 4 }); stress(st, 2); recordJournal(st, `You told ${n} it was being handled and changed the subject. The questions went quiet; the worry did not.`, 'family'); } },
      ],
    };
  },
};

const favourAskedBack = {
  id: 'ev_chain_favour_asked_back', category: 'friends',
  gates: { minAge: 20, memoryKind: FAVOUR_MEMORY_KINDS },
  build: (S, ctx) => {
    const people = findPeopleWithMemory(S, FAVOUR_MEMORY_KINDS);
    const person = (ctx?.friend && people.includes(ctx.friend)) ? ctx.friend : people[0];
    if (!person) return null;
    const favour = findMemory(person, FAVOUR_MEMORY_KINDS);
    const amount = eraUsdCost(900, S.country, S.year);
    const half = Math.round(amount / 2);
    const n = nameOf(person, 'your friend');
    return {
      key: 'ev_chain_favour_asked_back', category: 'friends',
      title: `${n} Asks, This Time`,
      text: `${n} comes to you the way people do when they have rehearsed it. "${favour ? favour.summary : 'You stood by me once.'} I would not ask anyone else. I need ${formatMoney(amount, S.country)}, and I need it this month."`,
      choices: [
        { label: `Give the full ${formatMoney(amount, S.country)}`, available: (st) => (Number(st.money?.cash) || 0) >= amount, lockReason: `You have less than ${formatMoney(amount, S.country)} in cash.`,
          effect: (st) => { walletMove(st, -amount, `Helped ${n} when they asked, returning the history between you`, 'family'); const q = st.people[person.id]; if (q) recordMemory(st, q, 'supported_crisis', `They gave the full amount when you asked in ${st.year}, without making you beg.`, { affection: 10, trust: 10, resentment: -10 }); stress(st, 1); recordJournal(st, `You gave ${n} the full ${formatMoney(amount, st.country)} when they asked. History between people is a kind of savings.`, 'friends'); } },
        { label: `Give half, ${formatMoney(half, S.country)}, and say so plainly`, available: (st) => (Number(st.money?.cash) || 0) >= half, lockReason: `You have less than ${formatMoney(half, S.country)} in cash.`,
          effect: (st) => { walletMove(st, -half, `Helped ${n} with half of what they asked for`, 'family'); const q = st.people[person.id]; if (q) recordMemory(st, q, 'helped_money', `They gave half of what you asked in ${st.year} and were plain about why.`, { affection: 5, trust: 6 }); recordJournal(st, `You gave ${n} half of what they asked and said plainly that half was what you had.`, 'friends'); } },
        { label: 'Give time and help instead of cash', effect: (st) => { const q = st.people[person.id]; if (q) { noteSocialContact(st, q); recordMemory(st, q, 'supported_crisis', `They could not give cash in ${st.year}, so they gave time and help instead.`, { affection: 6, trust: 5 }); } stress(st, 2); recordJournal(st, `You could not give ${n} cash, so you gave time and practical help instead. It was not what they asked for; it was not nothing.`, 'friends'); } },
        { label: 'Refuse, you cannot be the rescue every time', effect: (st) => { const q = st.people[person.id]; if (q) recordMemory(st, q, 'refused_help', `They refused when you asked in ${st.year}, after everything between you.`, { affection: -10, trust: -10, resentment: 12 }); happy(st, -2); recordJournal(st, `You refused ${n} when they asked. The history between you made the no land harder than it would have from a stranger.`, 'friends'); } },
      ],
    };
  },
};

const refusalRepair = {
  id: 'ev_chain_refusal_repair', category: 'friends',
  gates: { minAge: 20, memoryKind: BETRAYAL_MEMORY_KINDS },
  build: (S, ctx) => {
    const people = findPeopleWithMemory(S, BETRAYAL_MEMORY_KINDS);
    const person = (ctx?.friend && people.includes(ctx.friend)) ? ctx.friend : people[0];
    if (!person) return null;
    const betrayal = findMemory(person, BETRAYAL_MEMORY_KINDS);
    const cost = eraUsdCost(300, S.country, S.year);
    const n = nameOf(person, 'your friend');
    const kin = ['father', 'mother', 'sibling', 'child', 'grandchild', 'nephew', 'niece'].includes(person.role);
    return {
      key: 'ev_chain_refusal_repair', category: 'friends',
      title: `The Quiet Since ${n}`,
      text: `${n} has gone quiet with you. You know why: "${betrayal ? betrayal.summary : 'You let them down when it mattered.'}" Quiet is its own answer, unless you change it.`,
      choices: [
        { label: `Make amends with a concrete act, about ${formatMoney(cost, S.country)}`, available: (st) => (Number(st.money?.cash) || 0) >= cost, lockReason: `You have less than ${formatMoney(cost, S.country)} in cash.`,
          effect: (st) => { walletMove(st, -cost, `Made amends to ${n} with a concrete act`, 'family'); const q = st.people[person.id]; if (q) recordMemory(st, q, 'made_amends', `They made amends in ${st.year} with a concrete act, not just words.`, { affection: 8, trust: 8, resentment: -20 }); recordJournal(st, `You made amends to ${n} with a concrete act. Words had already been tried; this cost something, and they could tell.`, 'friends'); } },
        { label: 'Write the honest message, no excuses', effect: (st) => { const q = st.people[person.id]; if (q) { noteSocialContact(st, q); recordMemory(st, q, 'made_amends', `They wrote honestly in ${st.year}, without excuses.`, { affection: 4, trust: 6, resentment: -10 }); } stress(st, 1); recordJournal(st, `You wrote ${n} the honest message, without excuses. Whether it was enough was now theirs to decide.`, 'friends'); } },
        { label: 'Wait for them to come back first', effect: (st) => { const q = st.people[person.id]; if (q) recordMemory(st, q, 'neglected', `They waited for you to come back first, and said nothing.`, { affection: -5, trust: -5, resentment: 6 }); stress(st, 2); recordJournal(st, `You waited for ${n} to come back first. The quiet answered for both of you.`, 'friends'); } },
        { label: kin ? 'Accept the distance between you' : 'Close the door on the friendship', effect: (st) => { const q = st.people[person.id]; if (q) { recordMemory(st, q, 'neglected', `They closed the door in ${st.year} rather than repair it.`, { affection: -20, trust: -20, resentment: 15 }); if (!kin) endFriendship(st, q); } happy(st, -3); recordJournal(st, kin ? `You accepted the distance between you and ${n}. Family, but further away.` : `You closed the door on the friendship with ${n}.`, 'friends'); } },
      ],
    };
  },
};

const promotionHours = {
  id: 'ev_chain_promotion_hours', category: 'family',
  gates: {
    requiredPeople: ['spouse'], hasJob: true,
    afterEvent: 'ev_conseq_promotion_workload', afterChoices: [0], afterEventMinTurns: 2,
  },
  build: (S, ctx) => {
    const p = ctx.spouse, n = nameOf(p, 'your spouse');
    const helpCost = eraUsdCost(200, S.country, S.year);
    return {
      key: 'ev_chain_promotion_hours', category: 'family',
      title: 'The Promotion Came Home With You',
      text: `You took on the extra responsibility fully, and it worked. It also followed you home: later evenings, a phone that lights up at dinner. ${n} has started planning around your absence.`,
      choices: [
        { label: 'Protect one evening a week, whatever work says', effect: (st) => { const q = st.people[p.id]; if (q) { noteSocialContact(st, q); rememberDeed(st, q, 'kept_promise', 'Protected one evening a week after the promotion.', { affection: 8, trust: 6 }); } if (st.career.job) st.career.job.performance = clamp((st.career.job.performance || 0) - 1); stress(st, -2); recordJournal(st, `You protected one evening a week with ${n}, whatever work said. The new role noticed; so did home.`, 'family'); } },
        { label: 'Keep pushing while the chance is there', effect: (st) => { const q = st.people[p.id]; if (q) rememberDeed(st, q, 'neglected', 'Kept pushing at work while home planned around them.', { affection: -6, resentment: 6 }); if (st.career.job) st.career.job.performance = clamp((st.career.job.performance || 0) + 2); stress(st, 3); recordJournal(st, 'You kept pushing while the chance was there. Work rewarded it. Home kept the receipt.', 'family'); } },
        { label: 'Renegotiate the workload with your manager', effect: (st) => { stress(st, 2); recordJournal(st, 'You asked your manager to renegotiate the workload the promotion had quietly become. Asking was recorded; the answer would take time.', 'career'); } },
        { label: `Pay for help at home, about ${formatMoney(helpCost, S.country)}`, available: (st) => (Number(st.money?.cash) || 0) >= helpCost, lockReason: `You have less than ${formatMoney(helpCost, S.country)} in cash.`,
          effect: (st) => { walletMove(st, -helpCost, 'Paid for help at home after the promotion', 'family'); const q = st.people[p.id]; if (q) rememberDeed(st, q, 'supported_crisis', 'Paid for help at home instead of letting it all fall on them.', { affection: 6, trust: 4 }); stress(st, -1); recordJournal(st, `You paid ${formatMoney(helpCost, st.country)} for help at home. The promotion's hours stopped landing entirely on ${n}.`, 'family'); } },
      ],
    };
  },
};

const rentArrearsLandlord = {
  id: 'ev_chain_rent_arrears_landlord', category: 'money',
  gates: {
    housingMode: 'rent', hasJob: false,
    afterMajor: { kind: LOSS, minMonths: 2, maxMonths: 6 },
  },
  build: (S) => {
    const rent = Number(S.housing?.monthlyRent) || 0;
    if (rent <= 0) return null;
    const part = Math.min(rent, Math.floor(Math.max(0, Number(S.money?.cash) || 0) / 2));
    const choices = [];
    if (part > 0) {
      choices.push({ label: `Pay ${formatMoney(part, S.country)} now and name the rest`, effect: (st) => {
        const pay = Math.min(part, Math.max(0, Number(st.money?.cash) || 0));
        if (pay <= 0) return { ok: false, msg: 'No cash left to pay with.' };
        walletMove(st, -pay, 'Part payment of rent after the job loss', 'money');
        stress(st, -1);
        recordJournal(st, `You paid ${formatMoney(pay, st.country)} toward the rent and named plainly what was still owed. A part payment with a date beats silence.`, 'money');
      } });
    }
    choices.push(
      { label: 'Ask for a written deferral with dates', effect: (st) => { stress(st, 2); recordJournal(st, 'You asked your landlord for a written deferral with dates. You recorded the asking; the landlord had not agreed to anything yet.', 'money'); } },
      { label: 'Start looking for a cheaper place now', effect: (st) => { stress(st, 3); happy(st, -2); recordJournal(st, 'You started looking for a cheaper place while the choice was still yours, before arrears chose for you.', 'money'); } },
      { label: 'Ignore the letters and hope work comes first', effect: (st) => { stress(st, 5); recordJournal(st, 'You left the rent letters unopened and hoped work would come first. The pile did not get smaller for being ignored.', 'money'); } },
    );
    return {
      key: 'ev_chain_rent_arrears_landlord', category: 'money',
      title: 'The Landlord Has Started Writing',
      text: `Out of work, with rent at ${formatMoney(rent, S.country)} a month, the letters have started. They are polite. They will not stay polite, and silence is the one answer landlords never accept.`,
      choices,
    };
  },
};

export const EVENTS_CONSEQUENCE_CHAINS = [
  jobLossVisaClock, visaHousing, housingFamily,
  jobLossHomeBudget, budgetReview,
  evictionChild, favourAskedBack, refusalRepair,
  promotionHours, rentArrearsLandlord,
];
