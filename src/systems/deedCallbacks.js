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

  /* 1. Scholarship won: education.scholarships awarded entry (id, year).
     Sounds like the existing office card; names the actual scholarship.
     Skipped if that card already fired, so the deed is not called back twice. */
  const award = (S.education?.scholarships || []).find(a => a && a.status === 'awarded' && a.year);
  const awardName = award && SCHOLARSHIPS.find(x => x.id === award.id)?.name;
  if (awardName && monthsSince(S, award.year, 1) >= 12
      && !((S.sceneCounts || {})['ev_back_uni_scholarship_later'] >= 1)) {
    out.push(['cb_scholarship', () => scene('cb_scholarship',
      'The Scholarship Office Checks In',
      `A year after you won the ${awardName}, the office checks in: your grades, your plans, and whether you would speak to the next year's applicants. They want your story.`,
      [ack('Speak to the new applicants', `You spoke to the new ${awardName} applicants about winning yours, and what it changed.`),
       ack('Decline, you are too busy', 'You declined to speak to the new scholarship applicants. You were too busy.')])]);
  }

  /* 2. Business opened: career.businesses foundedYear/foundedMonth, still held. */
  const biz = (S.career?.businesses || []).find(b => b && b.name && b.foundedYear && !b.closedYear);
  if (biz && monthsSince(S, biz.foundedYear, biz.foundedMonth) >= 12) {
    const where = biz.city ? ` in ${biz.city}` : '';
    out.push(['cb_business_opened', () => scene('cb_business_opened',
      'A Year Open',
      `${biz.name}${where} has been open a year. A regular from the first weeks asks whether you will take on a job for her family.`,
      [ack('Take the job', `You took on the family job a first regular of ${biz.name} asked for.`),
       ack('Turn it down', `You turned down the family job a first regular of ${biz.name} asked for.`)])]);
  }

  /* 3. Parent helped: the parent's rel.memories, kind helped_money. */
  for (const pid of [S.relations?.fatherId, S.relations?.motherId]) {
    const parent = pid && S.people?.[pid];
    if (!parent || !parent.alive) continue;
    const mem = getMemories(parent).find(m => m.kind === 'helped_money' && m.year && m.summary);
    if (!mem || monthsSince(S, mem.year, mem.month) < 12) continue;
    out.push(['cb_parent_helped', () => scene('cb_parent_helped',
      `${parent.firstName} Has Not Forgotten`,
      `${parent.firstName} brings it up a year on: ${mem.summary} ${parent.firstName} asks you to come to dinner this week.`,
      [ack('Go to dinner', `You went to dinner at ${parent.firstName}'s place.`),
       ack('Call instead', `You called ${parent.firstName} instead of going to dinner.`)])]);
    break;
  }

  /* 4. Child born: relations.childIds plus that person's birthYear/birthMonth,
     name and sex from the child's own record. */
  const child = (S.relations?.childIds || []).map(id => S.people?.[id])
    .find(p => p && p.alive && p.firstName && p.birthYear
      && monthsSince(S, p.birthYear, p.birthMonth) >= 12);
  if (child) {
    const noun = child.gender === 'm' ? 'son' : child.gender === 'f' ? 'daughter' : 'child';
    const years = Math.floor(monthsSince(S, child.birthYear, child.birthMonth) / 12);
    out.push(['cb_child_born', () => scene('cb_child_born',
      `${child.firstName} Turns ${years}`,
      `Your ${noun} ${child.firstName} is ${years} this month. The year since ${noun === 'son' ? 'he' : noun === 'daughter' ? 'she' : 'they'} arrived has gone faster than you expected.`,
      [ack('Mark the day together', `You marked ${child.firstName}'s ${years}th birthday together.`),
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

  return out;
}

export function collectDeedCallbacks(S, addOnce) {
  for (const [key, builder] of buildDeedCallbacks(S)) addOnce(key, builder);
}
