/* SPOUSE AND BOSS INITIATIVE (Muse's agenda item 4, relayed 11 Dec 2026).
   The family-asks mechanism already lets a friend ask for something drawn from their own record
   (recordDraw.js friendAsk). The two people the player sees most had no such voice: a spouse who
   never wanted anything of his own, and a boss who never noticed. This gives both of them one ask
   a year, and every ask is read off state that already exists - the week his job keeps, the age
   of his youngest child, the affection on the marriage, the months he has been at the firm and
   the performance the review already reads. Nothing here is typed per scene, and the effects move
   fields the game already keeps (affection, trust, resentment, performance), not new ones. */
import { recordJournal, queueScene } from '../core/schema.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
/* THE PRONOUN COMES FROM THE PERSON, NOT FROM A NEUTRAL TEMPLATE. The first version wrote "They ask whether you can
   take one of the nights", about one woman, which reads as a mistake to anyone paying attention. Where the record has
   no gender the line is written to avoid the pronoun rather than falling back to "they" for one person. */
function pronounsFor(p) {
  const g = String((p && p.gender) || '').toLowerCase();
  if (g === 'f' || g === 'female') return { s: 'She', o: 'her', p: 'her' };
  if (g === 'm' || g === 'male') return { s: 'He', o: 'him', p: 'his' };
  return null;
}
const yearsAt = (S, y) => (y == null ? 0 : Number(S.year) - Number(y));

/* The spouse on the record, if there is one and they are alive. */
export function spouseOf(S) {
  const ids = S?.relations?.spouseIds || (S?.relations?.spouseId ? [S.relations.spouseId] : []);
  const p = ids.map(id => S.people?.[id]).find(x => x && x.alive);
  return p || null;
}

/* WHAT THE SPOUSE WANTS, from the record, in the order the record makes it matter. */
export function spouseWant(S) {
  const sp = spouseOf(S);
  if (!sp) return null;
  const job = S.career?.job || null;
  const rel = sp.rel || {};
  const affection = Number(rel.affection ?? 60);
  const overtime = !!job && (job.workMode === 'overtime' || Number(job.weeklyHours) >= 55);
  const young = (S.relations?.childIds || []).map(id => S.people?.[id]).find(c => c && c.alive && Number(c.age) < 5);
  const name = sp.firstName || sp.fullName || 'your spouse';

  const pr = pronounsFor(sp);
  if (overtime) return {
    want: 'your time',
    title: `${name} Asks for an Evening`,
    text: `${name} says it plainly: the job has had the evenings for months. ${pr ? `${pr.s} wants` : `${name} wants`} one evening a week that is not about work, and would rather ask than let it curdle.`,
  };
  if (young) return {
    want: 'a hand at home',
    title: `${name} Asks for a Hand`,
    text: `${young.firstName} is ${Number(young.age) || 0}, and ${name} is doing most of it alone. ${pr ? `${pr.s} asks` : `${name} asks`} whether you can take one of the nights this week.`,
  };
  if (affection < 45) return {
    want: 'to talk about the two of you',
    title: `${name} Wants to Talk`,
    text: `${name} says the two of you have not really talked in a while, and asks for an evening where nobody else is in the room.`,
  };
  return {
    want: 'a weekend away',
    title: `${name} Wants a Weekend`,
    text: `${name} has been looking at somewhere a few hours away, and asks whether the two of you could go before the year turns.`,
  };
}

/* WHAT THE BOSS NOTICES, from the record: the review's own performance figure, the months at the
   firm, and the week the job keeps. */
export function bossNotice(S) {
  const job = S.career?.job || null;
  if (!job || !job.employer) return null;
  const perf = Number(job.performance ?? 65);
  const atFirm = Number(job.monthsAtFirm ?? 0);
  const bossPerson = job.bossId && S.people?.[job.bossId] ? S.people[job.bossId] : null;
  const boss = bossPerson && bossPerson.firstName ? bossPerson.firstName : 'Your manager';
  const pr = bossPerson ? pronounsFor(bossPerson) : null;
  const firm = job.employer;

  if (perf >= 78 && atFirm >= 24) return {
    want: 'a word about your future',
    title: `${boss} Has Noticed`,
    text: `${boss} asks for ten minutes at ${firm}. You have been at the firm two years and the reviews have been good, and ${pr ? `${pr.s.toLowerCase()} wants` : 'the question is'} to know what you want next, before somebody else decides it for you.`,
  };
  if (perf < 45) return {
    want: 'an explanation',
    title: `${boss} Has Noticed the Dip`,
    text: `${boss} puts the last few months on the table and asks what has changed. The figure is ${Math.round(perf)} where it was higher, and the question comes before it is written into a report.`,
  };
  if (job.workMode === 'overtime' && atFirm >= 12) return {
    want: 'the hours',
    title: `${boss} Notices the Hours`,
    text: `${boss} mentions the overtime at ${firm} without being asked: the work is getting done, but the firm has seen people burn out on that week, and the question is whether it is temporary.`,
  };
  return null;
}

/* The two choices a household ask offers: take it, or do not. Both are honest and both move a
   field the game already keeps. */
function spouseChoices(S, sp) {
  const name = sp.firstName || 'your spouse';
  return [
    {
      label: `Make the time for ${name}`,
      effect: (st) => {
        const p = st.people?.[sp.id];
        if (p?.rel) { p.rel.affection = clamp(Number(p.rel.affection ?? 60) + 6); p.rel.trust = clamp(Number(p.rel.trust ?? 50) + 3); p.rel.resentment = clamp(Number(p.rel.resentment ?? 0) - 4); }
        recordJournal(st, `You made the time ${name} asked for.`, 'relationship');
      },
    },
    {
      label: 'Not this month',
      effect: (st) => {
        const p = st.people?.[sp.id];
        if (p?.rel) { p.rel.affection = clamp(Number(p.rel.affection ?? 60) - 4); p.rel.resentment = clamp(Number(p.rel.resentment ?? 0) + 5); }
        recordJournal(st, `${name} asked, and you said not this month.`, 'relationship');
      },
    },
  ];
}
function bossChoices(S, job) {
  const firm = job.employer;
  return [
    {
      label: 'Say what you want',
      effect: (st) => {
        const j = st.career?.job;
        if (j) j.performance = clamp(Number(j.performance ?? 65) + 2);
        recordJournal(st, `You told ${firm} what you wanted next.`, 'career');
      },
    },
    {
      label: 'Keep your head down',
      effect: (st) => {
        const j = st.career?.job;
        if (j) j.performance = clamp(Number(j.performance ?? 65) - 1);
        recordJournal(st, `You said nothing to ${firm} about what you wanted.`, 'career');
      },
    },
  ];
}

/* One household scene a year at most: the spouse first, because the marriage is the closer tie,
   and the boss only if the spouse had nothing to ask. */
export function tickHouseholdInitiative(S) {
  if (!S || !S.people) return null;
  if (Number(S.lastHouseholdSceneYear) === Number(S.year)) return null;
  const sp = spouseOf(S);
  const want = sp ? spouseWant(S) : null;
  if (sp && want) {
    const queued = queueScene(S, {
      key: `household_spouse_${S.year}`,
      baseId: 'household_spouse',
      /* A HOUSEHOLD ASK IS NOT A YEARLY TAX. The journal repeat caps caught these at six firings in a life: a line that
         repeats verbatim every year is the defect those tests exist for. Three marriage asks and two boss notices across
         a whole life is what a person would actually remember. */
      maxPerLife: 3,
      category: 'relationship',
      speakerId: sp.id,
      title: want.title,
      text: want.text,
      choices: spouseChoices(S, sp),
    });
    if (queued) { S.lastHouseholdSceneYear = S.year; return { kind: 'spouse', want: want.want }; }
  }
  const notice = bossNotice(S);
  if (notice) {
    const queued = queueScene(S, {
      key: `household_boss_${S.year}`,
      baseId: 'household_boss',
      maxPerLife: 2,
      category: 'career',
      title: notice.title,
      text: notice.text,
      choices: bossChoices(S, S.career.job),
    });
    if (queued) { S.lastHouseholdSceneYear = S.year; return { kind: 'boss', want: notice.want }; }
  }
  return null;
}
