/* Follow-ups that exist only because a major event really happened, and that
   involve the people it actually touched. Each is gated on a recorded major
   event plus the current saved state; none invents a person, job or sum. */
import { clamp } from '../core/rng.js';
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney } from './countries.js';
import { visitHospitalCheckup } from '../systems/healthDirectorEngine.js';
import { rememberDeed } from '../systems/soulEngine.js';
import { noteSocialContact } from '../systems/socialEnergy.js';
import { recordRepaidLoan } from '../systems/deedRecords.js';

const nameOf = (p, fb) => p?.firstName || fb;
const stress = (st, d) => { st.player.vitals.stress = clamp(st.player.vitals.stress + d); };

const promotionSpouse = {
  id: 'ev_conseq_promotion_spouse', category: 'family',
  gates: { requiredPeople: ['spouse'], hasJob: true, recentPromotionMonths: 3, afterMajor: { kind: 'promotion', minMonths: 0, maxMonths: 3 } },
  build: (S, ctx) => {
    const p = ctx.spouse, n = nameOf(p, 'your spouse'), q = S.career.lastPromotion || {};
    return {
      key: 'ev_conseq_promotion_spouse', category: 'family',
      title: `${n} Heard About the Promotion`,
      text: `Your spouse, ${n}, knows you were promoted${q.newTitle ? ` to ${q.newTitle}` : ''}${q.employer ? ` at ${q.employer}` : ''}.`,
      choices: [
        { label: 'Take an evening to celebrate together', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'proud_moment', 'Celebrated the promotion together.', { affection: 6, trust: 3 }); stress(st, -2); recordJournal(st, `You spent an evening with ${n} marking your promotion.`, 'family'); } },
        { label: 'Mark it small at home tonight', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'proud_moment', 'Marked the promotion small at home.', { affection: 3, trust: 2 }); stress(st, -1); recordJournal(st, `You marked the promotion small at home with ${n} instead of waiting for a grand occasion.`, 'family'); } },
        { label: 'Say you will celebrate once things calm down', effect: (st) => { rememberDeed(st, p, 'neglected', 'Put off celebrating the promotion.', { affection: -2, resentment: 2 }); recordJournal(st, `You put off celebrating the promotion with ${n}.`, 'family'); } },
      ],
    };
  },
};

const promotionWorkload = {
  id: 'ev_conseq_promotion_workload', category: 'career',
  gates: { hasJob: true, recentPromotionMonths: 4, afterMajor: { kind: 'promotion', minMonths: 1, maxMonths: 4 } },
  build: (S) => {
    const j = S.career.job || {};
    return {
      key: 'ev_conseq_promotion_workload', category: 'career',
      title: `Settling Into ${j.title || 'the New Role'}`,
      text: `You have held the promotion${j.employer ? ` at ${j.employer}` : ''} for a few weeks. How much effort you put into it now is up to you.`,
      choices: [
        { label: 'Take on the extra responsibility fully', effect: (st) => { if (st.career.job) st.career.job.performance = clamp((st.career.job.performance || 0) + 3); stress(st, 4); recordJournal(st, 'You took on the extra responsibility of the new role.', 'career'); } },
        { label: 'Ask your manager what matters most first', effect: (st) => { if (st.career.job) st.career.job.performance = clamp((st.career.job.performance || 0) + 1); stress(st, 1); recordJournal(st, 'You asked your manager what mattered most in the new role before taking on everything at once.', 'career'); } },
        { label: 'Keep to what the role strictly requires', effect: (st) => { recordJournal(st, 'You kept to the strict requirements of the new role.', 'career'); } },
      ],
    };
  },
};

function childAfter(kind, id, title, text, minMonths, maxMonths) {
  return {
    id, category: 'family',
    gates: { requiredPeople: ['child'], people: { child: { minAge: 4, maxAge: 17, sameCountry: true } }, afterMajor: { kind, castRole: 'spouse', minMonths, maxMonths } },
    build: (S, ctx) => {
      const c = ctx.child, n = nameOf(c, 'your child'), x = nameOf(ctx.spouse, 'their other parent');
      return {
        key: id, category: 'family', title: title(n, x), text: text(n, x),
        choices: [
          { label: 'Sit down and answer honestly, without blaming anyone', effect: (st) => { if (c) { noteSocialContact(st, c); rememberDeed(st, c, 'supported_crisis', 'Explained the family change honestly.', { affection: 8, trust: 8 }); } recordJournal(st, `You talked honestly with ${n} about the change at home.`, 'family'); } },
          { label: 'Ask what they have heard, and listen first', effect: (st) => { if (c) { noteSocialContact(st, c); rememberDeed(st, c, 'supported_crisis', 'Listened to what they had heard about the family change.', { affection: 4, trust: 5 }); } stress(st, 1); recordJournal(st, `You asked ${n} what they had heard about the change at home and listened before answering.`, 'family'); } },
          { label: 'Tell them it is an adult matter', effect: (st) => { if (c) rememberDeed(st, c, 'neglected', 'Was told the family change was not for them.', { trust: -5, resentment: 4 }); recordJournal(st, `You told ${n} it was an adult matter.`, 'family'); } },
        ],
      };
    },
  };
}
const childAfterDivorce = childAfter('divorce_final', 'ev_conseq_child_after_divorce',
  (n) => `${n} Asks What Changes`, (n, x) => `Now that the divorce from your ex-spouse, ${x}, is final, your child, ${n}, asks what the divorce means for them.`, 1, 6);
const childAfterSeparation = childAfter('separation', 'ev_conseq_child_after_separation',
  (n) => `${n} Notices`, (n, x) => `Your spouse, ${x}, no longer lives with you. Your child, ${n}, knows and asks whether this is for good.`, 0, 3);

function siblingAfterParentDeath(lost, word) {
  return {
    id: `ev_conseq_sibling_after_${lost}_death`, category: 'family',
    gates: { requiredPeople: ['sib'], people: { sib: { minAge: 16 } }, afterMajor: { kind: 'death', role: lost, minMonths: 0, maxMonths: 4 } },
    build: (S, ctx) => {
      const p = ctx.sib, n = nameOf(p, 'your sibling');
      return {
        key: `ev_conseq_sibling_after_${lost}_death`, category: 'family',
        title: `${n} Wants to Talk`,
        text: `Your sibling, ${n}, calls after the death of ${word} and asks whether you can talk about it.`,
        choices: [
          { label: 'Talk for as long as they need', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'supported_crisis', `Talked after ${word} died.`, { affection: 8, trust: 7 }); stress(st, -2); recordJournal(st, `You talked with ${n} about ${word}.`, 'family'); } },
          { label: 'Message tonight, talk properly at the weekend', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'contact', `Messaged after ${word} died and named a time to talk.`, { affection: 3, trust: 3 }); recordJournal(st, `You messaged ${n} that night and named a time to talk properly about ${word}.`, 'family'); } },
          { label: 'Say you cannot talk about it yet', effect: (st) => { rememberDeed(st, p, 'neglected', `Could not talk after ${word} died.`, { trust: -3, resentment: 2 }); recordJournal(st, `You told ${n} you could not talk about ${word} yet.`, 'family'); } },
        ],
      };
    },
  };
}

function parentAfterSiblingDeath(role) {
  return {
    id: `ev_conseq_${role}_after_sibling_death`, category: 'family',
    gates: { requiredPeople: [role], afterMajor: { kind: 'death', role: 'sibling', minMonths: 1, maxMonths: 8 } },
    build: (S, ctx) => {
      const p = ctx[role], n = nameOf(p, role === 'mom' ? 'your mother' : 'your father');
      return {
        key: `ev_conseq_${role}_after_sibling_death`, category: 'family',
        title: `${n} Has Lost a Child`,
        text: `${role === 'mom' ? 'Your mother' : 'Your father'}, ${n}, has lost a child. You can visit, or keep your distance.`,
        choices: [
          { label: 'Visit and just be there', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'supported_crisis', 'Stayed close after losing a child.', { affection: 10, trust: 8 }); recordJournal(st, `You spent time with ${n} while they grieved.`, 'family'); } },
          { label: 'Call often, and name a day to visit', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'contact', 'Called often after losing a child and named a day to visit.', { affection: 5, trust: 4 }); stress(st, 1); recordJournal(st, `You called ${n} often and named a day to visit. Not there yet, and not absent either.`, 'family'); } },
          { label: 'Keep your distance, it is too painful', effect: (st) => { rememberDeed(st, p, 'neglected', 'Kept distance after losing a child.', { trust: -4, resentment: 3 }); recordJournal(st, `You kept your distance from ${n} after the loss.`, 'family'); } },
        ],
      };
    },
  };
}

const friendAfterJobLoss = {
  id: 'ev_conseq_friend_after_job_loss', category: 'social',
  gates: { requiredPeople: ['friend'], hasJob: false, afterMajor: { kind: ['job_lost_redundancy', 'job_lost_dismissed'], minMonths: 1, maxMonths: 4 } },
  build: (S, ctx) => {
    const p = ctx.friend, n = nameOf(p, 'a friend');
    return {
      key: 'ev_conseq_friend_after_job_loss', category: 'social',
      title: `${n} Checks In`,
      text: `Your friend, ${n}, heard you are out of work and offers to meet and help you go over your CV and applications.`,
      choices: [
        { label: 'Meet up and accept the help', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'supported_crisis', 'Accepted help after the job loss.', { affection: 5, trust: 5 }); stress(st, -2); recordJournal(st, `You met ${n} and went through your applications together.`, 'social'); } },
        { label: 'Ask for introductions instead of a CV session', effect: (st) => { noteSocialContact(st, p); rememberDeed(st, p, 'supported_crisis', 'Asked for introductions after the job loss.', { affection: 3, trust: 3 }); stress(st, 1); recordJournal(st, `You asked ${n} for introductions rather than a CV session. It was the harder ask, and the more useful one.`, 'social'); } },
        { label: 'Thank them but say you are handling it', effect: (st) => { recordJournal(st, `You thanked ${n} and said you were handling the search yourself.`, 'social'); } },
      ],
    };
  },
};

const rentalLiability = (S) => (S.money?.loans || []).find((l) => String(l.id || '').startsWith('rentarrears_') && l.balance > 0);

const evictionAbroad = {
  id: 'ev_conseq_eviction_abroad', category: 'money',
  gates: { abroad: true, housingMode: 'rent', afterMajor: { kind: 'eviction', minMonths: 1, maxMonths: 8 } },
  build: (S) => {
    const e = S.housing?.lastEviction || {}, rent = Number(S.housing?.monthlyRent) || 0, loan = rentalLiability(S);
    const shared = S.housing?.currentHomeName === 'Shared Bedspace / Room';
    const part = loan ? Math.min(Math.floor(loan.balance), Math.floor(Math.max(0, Number(S.money?.cash) || 0) / 2)) : 0;
    const choices = [];
    if (loan && part > 0) {
      choices.push({ label: `Put ${formatMoney(part, S.country)} toward what you still owe the landlord`, effect: (st) => {
        const l = rentalLiability(st); if (!l) return;
        const pay = Math.min(Math.floor(l.balance), part);
        if (pay <= 0 || !walletMove(st, -pay, 'Payment toward rental money you may have to pay', 'money')) return;
        l.balance = Math.max(0, l.balance - pay); if (l.balance <= 0) { recordRepaidLoan(st, l); st.money.loans = st.money.loans.filter((x) => x !== l); }
        stress(st, -2); recordJournal(st, `You paid ${formatMoney(pay, st.country)} toward the rental money you may have to pay left after the forcing out.`, 'money');
      } });
    }
    choices.push({ label: shared ? 'Stay in the shared room for now' : 'Carry on for now', effect: (st) => { recordJournal(st, 'You carried on after the forcing out.', 'money'); } });
    return {
      key: 'ev_conseq_eviction_abroad', category: 'money',
      title: 'After the Forcing out',
      text: `Since the forcing out${e.from ? ` from ${e.from}` : ''}, ${shared ? `you have been renting a shared room${rent > 0 ? ` at ${formatMoney(rent, S.country)} a month` : ''}` : 'you have found another place to rent'}.${loan ? ` You still owe ${formatMoney(Math.floor(loan.balance), S.country)} on the rental money you may have to pay.` : ''}`,
      choices,
    };
  },
};

const crashInjury = {
  id: 'ev_conseq_crash_injury', category: 'health',
  gates: { afterMajor: { kind: 'car_crash', facts: { injury: true }, minMonths: 1, maxMonths: 4 } },
  build: (S) => {
    const c = [...(S.carCrashes || [])].reverse().find((x) => x.injury) || {};
    const checked = (Number(S.medical?.lastCheckupPeriod) || 0) > (c.year * 12 + c.month);
    return {
      key: 'ev_conseq_crash_injury', category: 'health',
      title: 'After the Crash Injury',
      text: `You were hurt in the ${c.severity || ''} crash${c.carName ? ` in your ${c.carName}` : ''}. ${checked ? 'You have had a medical checkup since.' : 'You have not had a medical checkup since.'}`.replace('  ', ' '),
      choices: [
        { label: checked ? 'Book a follow-up at a public clinic' : 'Have it checked at a public clinic', available: (st) => st.medical?.lastCheckupPeriod !== st.year * 12 + st.month, lockReason: 'You already had a check-up this month', effect: (st) => {
            const r = visitHospitalCheckup(st, 'public');
            if (!r.ok) { recordJournal(st, `You wanted the crash injury checked, but it did not happen: ${r.msg}`, 'health'); return { ok: false, msg: `Not checked: ${r.msg}` }; }
            return r;
        } },
        { label: 'Phone a clinic and ask what to watch for', effect: (st) => { stress(st, -1); recordJournal(st, 'You phoned a clinic about the crash injury and asked what symptoms meant coming in at once. Advice is not a checkup, and you knew the difference.', 'health'); } },
        { label: 'Rest and wait for it to settle', effect: (st) => { recordJournal(st, 'You chose to rest rather than have the crash injury checked.', 'health'); } },
      ],
    };
  },
};

/* Relative illness scenes, registered now that gates.relativeIll = { role,
   kind?, minMonths? } exists in eventGatePasses (an unknown gate key would be
   ignored and the scene would fire with nobody ill). The gate and the cast use
   illRelative below, so the person that passes the gate is the person shown. The text reads the
   recorded illness only: the kind and its start year. It says "diagnosed
   this year" only when sinceYear is the current year, otherwise it says the
   person has been living with it since that year. No medical cost is
   charged or assumed. */
const ILL_ROLES = { mother: ['mom', 'your mother'], father: ['dad', 'your father'], spouse: ['spouse', 'your spouse'],
  sibling: ['sib', 'your sibling'], child: ['child', 'your child'] };

/* Months since the illness was recorded. Only the start year is saved, so a
   diagnosis in the current year counts as 1 month (it can already be news),
   and an earlier year counts from January of that year. */
export function illMonths(S, ill) {
  const y = Number(ill?.sinceYear);
  if (!Number.isFinite(y)) return 1;
  return Math.max(1, (S.year - y) * 12 + (y === S.year ? 1 : S.month));
}

export function illRelative(S, role, ctx = {}) {
  const [key] = ILL_ROLES[role];
  const r = S.relations || {};
  const ids = role === 'mother' ? [r.motherId] : role === 'father' ? [r.fatherId] : role === 'spouse' ? r.spouseIds || [] : role === 'sibling' ? r.siblingIds || [] : r.childIds || [];
  const cands = [ctx[key], ...ids.map((id) => S.people?.[id])].filter((p) => p && p.alive && p.illness && p.illness.kind);
  return cands[0] || null;
}

function relativeIllScene(role, minMonths) {
  const [, word] = ILL_ROLES[role];
  const id = `ev_conseq_${role}_ill`;
  return {
    id, category: 'family', repeatable: true, cooldownYears: 3, /* design: a long illness can prompt again after 3 years */
    gates: { relativeIll: { role, minMonths } },
    build: (S, ctx) => {
      const p = illRelative(S, role, ctx);
      if (!p) return null;
      const n = nameOf(p, word), ill = p.illness, since = ill.sinceYear;
      const lead = since === S.year ? `${cap(word)}, ${n}, was diagnosed with ${ill.kind} this year.`
        : `${cap(word)}, ${n}, has been living with ${ill.kind}${since ? ` since ${since}` : ''}.`;
      return {
        key: id, category: 'family', title: `${n} Is Unwell`, text: lead,
        eventParticipantIds: { [ILL_ROLES[role][0]]: p.id },
        choices: [
          { label: 'Go and spend time with them', effect: (st) => { const q = st.people[p.id]; if (!q?.alive) return; noteSocialContact(st, q); rememberDeed(st, q, 'supported_crisis', `Visited during illness.`, { affection: 8, trust: 6 }); stress(st, 2); recordJournal(st, `You spent time with ${word}, ${n}, who is living with ${ill.kind}.`, 'family'); } },
          { label: 'Call and check in regularly', effect: (st) => { const q = st.people[p.id]; if (!q?.alive) return; noteSocialContact(st, q); rememberDeed(st, q, 'contact', `Called during illness.`, { affection: 3, trust: 2 }); recordJournal(st, `You called ${word}, ${n}, to check in.`, 'family'); } },
          { label: 'Not now, you cannot deal with it', effect: (st) => { const q = st.people[p.id]; if (!q?.alive) return; rememberDeed(st, q, 'neglected', `Kept away during illness.`, { trust: -3, resentment: 2 }); recordJournal(st, `You kept your distance from ${word}, ${n}, during their illness.`, 'family'); } },
        ],
      };
    },
  };
}
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
export const EVENTS_RELATIVE_ILL = Object.keys(ILL_ROLES).map((r) => relativeIllScene(r, 1));

export const EVENTS_CONSEQUENCES = [...EVENTS_RELATIVE_ILL, crashInjury, evictionAbroad, promotionSpouse, promotionWorkload, childAfterDivorce, childAfterSeparation,
  siblingAfterParentDeath('mother', 'your mother'), siblingAfterParentDeath('father', 'your father'),
  parentAfterSiblingDeath('mom'), parentAfterSiblingDeath('dad'), friendAfterJobLoss];
