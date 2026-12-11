/* Deed callbacks: one callback per recorded deed, once in a life, at least
   a year after it happened, drawn from the record at the moment it fires.
   If the field is empty, it does not fire. Silence beats a generic line. */
import { recordJournal } from '../core/schema.js';
import { SCHOLARSHIPS } from '../data/educationExtras.js';
import { getMemories } from './npcMemory.js';

const monthsSince = (S, year, month) =>
  (Number(S.year) - Number(year)) * 12 + (Number(S.month || 1) - Number(month || 1));

const scene = (key, title, text, choices) => ({ key, category: 'life', title, text, choices });
const ack = (label, journal) => ({
  label,
  effect: (st) => { recordJournal(st, journal, 'life'); },
});

export function buildDeedCallbacks(S) {
  const out = [];
  if (!S) return out;

  /* 1. Scholarship won and taken up: education.scholarships entry still
     held ('awarded') or spent on enrolment ('used'). An award that
     expired unused is not called back — there are no grades to mention.
     Sounds like the existing office card; names the actual scholarship.
     Skipped if that card already fired, so the deed is not called back twice. */
  const award = (S.education?.scholarships || []).find(a => a && (a.status === 'awarded' || a.status === 'used') && a.year);
  const awardName = award && SCHOLARSHIPS.find(x => x.id === award.id)?.name;
  /* THE OFFICE THAT WRITES IS THE ONE THAT FUNDED IT, FROM THE RECORD. The name comes off the
     scholarship row this life actually won, never a hardcoded one; a record with no name to
     reduce to does not fire at all. Silence beats a generic office. Parent ruling, 10 Dec 2026. */
  const foundationName = awardName ? String(awardName).replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+Scholarship$/i, '').trim() : '';
  if (foundationName && (award.awardedPeriod ? (S.year * 12 + (S.month || 1)) - award.awardedPeriod >= 12 : monthsSince(S, award.year, 1) >= 12)
      && !((S.sceneCounts || {})['ev_back_uni_scholarship_later'] >= 1)) {
    out.push(['cb_scholarship', () => scene('cb_scholarship',
      'A Year After the Award',
      `The ${foundationName} office writes a year on. They mention your grades before you answer, and ask whether you would speak to the next applicants about how you won it.`,
      [ack('Speak to the new applicants', `You spoke to the new ${awardName} applicants about winning yours, and what it changed.`),
       ack('Decline, you are too busy', 'You declined to speak to the new scholarship applicants. You were too busy.')])]);
  }

  /* 2. Business opened: career.businesses foundedYear/foundedMonth, still held. */
  const biz = (S.career?.businesses || []).find(b => b && b.name && b.foundedYear && !b.closedYear);
  if (biz && monthsSince(S, biz.foundedYear, biz.foundedMonth) >= 12) {
    const where = biz.city ? ` in ${biz.city}` : '';
    out.push(['cb_business_opened', () => scene('cb_business_opened',
      'A Year Open',
      `${biz.name}${where} has been open a year. The supplier who took your first order writes to ask whether the year treated you well.`,
      [ack('Write back', `You wrote back to the supplier who took the first order for ${biz.name}.`),
       ack('Leave it unanswered', `You left the first supplier of ${biz.name} unanswered.`)])]);
  }

  /* 3. Parent helped: the parent's rel.memories, kind helped_money. */
  for (const [pid, role] of [[S.relations?.fatherId, 'father'], [S.relations?.motherId, 'mother']]) {
    const parent = pid && S.people?.[pid];
    if (!parent || !parent.alive) continue;
    const mem = getMemories(parent).find(m => m.kind === 'helped_money' && m.year && m.summary);
    if (!mem || monthsSince(S, mem.year, mem.month) < 12) continue;
    const deed = mem.summary.trim().replace(/\.+$/, '');
    const deedLower = deed.charAt(0).toLowerCase() + deed.slice(1);
    const self = role === 'father' ? 'himself' : 'herself';
    const pron = role === 'father' ? 'he' : 'she';
    out.push(['cb_parent_helped', () => scene('cb_parent_helped',
      `${parent.firstName} Has Not Forgotten`,
      `Your ${role} brings it up ${self}, a year on: ${deedLower}, and ${pron} has not forgotten it.`,
      [ack('Go to dinner', `You went to dinner at ${parent.firstName}'s place.`),
       ack('Call instead', `You called ${parent.firstName} instead of going to dinner.`)])]);
    break;
  }

  /* 4. Child born: relations.childIds plus that person's birthYear/birthMonth,
     name and sex from the child's own record. */
  const child = (S.relations?.childIds || []).map(id => S.people?.[id])
    .find(p => p && p.alive && p.firstName && p.birthYear
      && (p.birthMonth ? monthsSince(S, p.birthYear, p.birthMonth) === 12
                        : Number(S.year) - Number(p.birthYear) === 1));
  if (child) {
    const noun = child.gender === 'm' ? 'son' : child.gender === 'f' ? 'daughter' : 'child';
    const years = 1;
    out.push(['cb_child_born', () => scene('cb_child_born',
      `${child.firstName} Turns ${years}`,
      `Your ${noun} ${child.firstName} is ${years} this month. The year since ${noun === 'son' ? 'he' : noun === 'daughter' ? 'she' : 'they'} arrived has gone faster than you expected.`,
      [ack('Mark the day together', `You marked ${child.firstName}'s first birthday together.`),
       ack('Let the day pass quietly', `${child.firstName}'s birthday passed quietly this year.`)])]);
  }

  /* 5. Home taken: housing.properties, only where a taken date is stored.
     Properties carry no date on main today, so this stays silent until the
     field work stamps one; it never invents the year. */
  const home = (S.housing?.properties || []).find(p => p && (p.boughtYear || p.acquiredYear));
  if (home && monthsSince(S, home.boughtYear || home.acquiredYear, home.boughtMonth || home.acquiredMonth) >= 12) {
    out.push(['cb_home_taken', () => scene('cb_home_taken',
      'The Building Writes',
      "The building's management writes about the roof, and asks when the block was built.",
      [ack('Answer what you know', 'You answered the building management about the roof.'),
       ack('Leave it to the other owners', 'You left the roof letter to the other owners.')])]);
  }

  /* 6. First job: career.jobHistory's first entry, written by recordJobStart when the
     job began. The line names the employer and the title from that record, and it says
     whether he is still there, because both are true things the player knows. */
  const firstJob = (S.career?.jobHistory || []).find(e => e && e.employer && e.startYear);
  if (firstJob && monthsSince(S, firstJob.startYear, firstJob.startMonth) >= 12) {
    const title = firstJob.title ? ` as ${firstJob.title}` : '';
    const still = firstJob.endYear == null;
    out.push(['cb_first_job', () => scene('cb_first_job',
      'A Year Since the First One',
      `A year ago this month you started at ${firstJob.employer}${title}. ${still ? 'You are still there.' : `You have since left ${firstJob.employer}, and they still send the occasional note.`} Someone from that first week asks how the year has gone.`,
      [ack('Tell them how it went', `You told someone from your first week at ${firstJob.employer} how the year had gone.`),
       ack('Keep it short', `You kept your answer to ${firstJob.employer} short.`)])]);
  }

  /* 7. Redundancy: career.redundancies, written by recordRedundancy with the person who
     delivered it. A year on, that person is the one who writes, and the line says the
     department was cut rather than pretending the player was let go for cause. */
  const red = (S.career?.redundancies || []).find(r => r && r.employer && r.year);
  if (red && monthsSince(S, red.year, red.month) >= 12) {
    const who = red.deliveredBy ? String(red.deliveredBy) : 'The manager who read it out';
    out.push(['cb_redundancy', () => scene('cb_redundancy',
      'The One Who Read It Out',
      `${who} writes from ${red.employer}, a year on. The department was cut, they say, and it was never about your work. They ask what you are doing now.`,
      [ack('Write back', `You wrote back to ${who} at ${red.employer}, a year after the redundancy.`),
       ack('Leave it unanswered', `You left the note from ${red.employer} unanswered.`)])]);
  }

  /* 8. Promotion: career.promotions, written by recordPromotion with the title it moved
     to, the title it moved from, and who noticed. */
  const promo = (S.career?.promotions || []).find(p => p && p.employer && p.title && p.year);
  if (promo && monthsSince(S, promo.year, promo.month) >= 12) {
    const from = promo.previousTitle ? ` from ${promo.previousTitle}` : '';
    const who = promo.noticedBy ? String(promo.noticedBy) : 'The person who put your name forward';
    out.push(['cb_promotion', () => scene('cb_promotion',
      'A Year in the New Chair',
      `${who} remembers the week you were made ${promo.title}${from} at ${promo.employer}, and asks whether the job turned out to be what you thought it was.`,
      [ack('Say what it is really like', `You told ${who} what being ${promo.title} at ${promo.employer} is really like.`),
       ack('Say it is fine', `You told ${who} the promotion was fine.`)])]);
  }

  /* 9. Repaid loan: money.repaidLoans, written by recordRepaidLoan when the last payment
     cleared. The lender is the creditor person's own name where the record carries one,
     the lender label otherwise, and the line never invents an amount. */
  const loan = (S.money?.repaidLoans || []).find(l => l && l.repaidYear);
  if (loan && monthsSince(S, loan.repaidYear, loan.repaidMonth) >= 12) {
    const creditor = loan.creditorPersonId ? S.people?.[loan.creditorPersonId] : null;
    const who = creditor?.firstName || loan.lender || 'The lender';
    const what = loan.label ? String(loan.label) : 'the loan';
    out.push(['cb_loan_repaid', () => scene('cb_loan_repaid',
      'The Loan They Wrote Off',
      `${who} brings up ${what} a year after you cleared it. They had written it off, they say, and they have told people you paid it.`,
      [ack('Tell them it mattered', `You told ${who} that clearing ${what} mattered to you.`),
       ack('Brush it off', `You brushed off ${who} bringing up ${what}.`)])]);
  }

  /* 10. Graduation: education.degreeRecords, written by recordGraduation. The department
     asks, a year out, and the line names the degree from the record. */
  const deg = (S.education?.degreeRecords || []).find(d => d && d.year);
  if (deg && monthsSince(S, deg.year, deg.month) >= 12) {
    const where = deg.university ? ` at ${deg.university}` : '';
    const what = deg.majorLabel || deg.majorId;
    out.push(['cb_graduation', () => scene('cb_graduation',
      'A Year Out',
      `A year out${where ? ` of ${deg.university}` : ' of university'}, the department writes. Would you come back and talk to this year's graduates about what ${what} is actually for?`,
      [ack('Go and talk to them', `You went back${where ? ` to ${deg.university}` : ''} to talk to the new graduates about ${what}.`),
       ack('Decline', `You declined the department's invitation a year after graduating.`)])]);
  }

  return out.filter(([key]) => !((S.sceneCounts || {})[key] >= 1));
}

export function collectDeedCallbacks(S, addOnce) {
  for (const [key, builder] of buildDeedCallbacks(S)) addOnce(key, builder);
}
