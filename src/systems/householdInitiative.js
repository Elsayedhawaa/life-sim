/* SPOUSE AND BOSS INITIATIVE (Muse's agenda item 4, relayed 11 Dec 2026; remodelled
   on content/spouse-boss-initiative).
   The family-asks mechanism already lets a friend ask for something drawn from their own record
   (recordDraw.js friendAsk), and spouseAutonomy.js lets a spouse act on the big decisions.
   This is the smaller, yearly voice of the two people the player sees most, and every line of
   it is read off state that already exists: the week his job keeps, the age of his youngest
   child, the affection and resentment on the marriage, the months he has been at the firm and
   the performance the review already reads.

   BRAINSTORM / LOGIC TEST (would this happen, is it enjoyable, does it contradict state?):
   - The first version's answers were forgotten the moment they were clicked: no memory, no
     mind history, so a spouse refused three years running asked for a weekend away in the
     same words as a contented one, and a boss whose dip question was evaded asked again as
     if for the first time. Real people compound. Both answers now write the one memory
     record every tab already reads (rel.memories via npcMemory.recordMemory, kinds other
     systems already recognise: neglected / proud_moment / stepped_up) and the mind history
     spouseAutonomy keeps (personMind.rememberChoice). The next ask reads those memories:
     refused twice, the spouse stops asking for small things and asks to talk about the two
     of you; evaded on a dip, the boss names the year he asked before; a future talk kept
     at arm's length is not offered again, because a real boss stops asking.
   - Traits were on the record and unread. A proud spouse does not ask for a weekend, and
     being put off costs more because asking cost her; a warm one forgives a refusal faster
     and warms more when the time is made; an ambitious spouse working her own long week
     does not begrudge his. A proud boss respects a plain answer and marks an evasion
     harder; a warm boss's hours question is concern, a cold one's is a warning about cover.
   - The boss choices were one fixed pair whatever he had noticed, so a performance dip
     offered "Say what you want" and journalled that you told the firm what you wanted
     next - a card contradicting its own scene, naming a company where a person stood.
     Choices and journal now follow the notice and name the boss on the record.
   - A weekend away is only asked for by a marriage that is actually well (affection held,
     resentment low, no refusal still standing); otherwise the spouse is silent and the
     boss can be heard that year instead of being starved by a pleasant ask. A pressing
     ask beats a pleasant one either way: a dip at work is heard before a weekend, and a
     spouse asking for a hand is heard before a talk about your future.
   - Nobody invented: no named spouse, no ask; a separated spouse is spouseAutonomy's
     reconcile, not a weekend here; a dead or unnamed boss, or the player himself in the
     boss seat, is silence. The one kept fallback is the boss notice with no boss person
     on the record at all (old saves, and the main test's contract): the firm is named,
     never a placeholder person. Effects re-check the record when clicked, because a
     queued scene can outlive the marriage or the job it was queued in. */
import { recordJournal, queueScene } from '../core/schema.js';
import { recordMemory, getMemories } from './npcMemory.js';
import { rememberChoice } from './personMind.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
/* THE PRONOUN COMES FROM THE PERSON, NOT FROM A NEUTRAL TEMPLATE. Where the record has
   no gender the line is written to avoid the pronoun rather than falling back to "they"
   for one person. */
function pronounsFor(p) {
  const g = String((p && p.gender) || '').toLowerCase();
  if (g === 'f' || g === 'female') return { s: 'She', o: 'her', p: 'her' };
  if (g === 'm' || g === 'male') return { s: 'He', o: 'him', p: 'his' };
  return null;
}
const trait = (p, k) => {
  const v = Number(p?.traits?.[k]);
  return Number.isFinite(v) ? v : 50;
};
const named = (p) => (p && p.alive && p.firstName ? p : null);
/* recordMemory adds impacts onto rel fields; a record missing one would land at 0,
   so the fields this file moves are given their neutral defaults first. */
function ensureRel(p) {
  p.rel ??= {};
  for (const [k, v] of [['affection', 60], ['respect', 50], ['trust', 50], ['resentment', 0]]) {
    if (!Number.isFinite(Number(p.rel[k]))) p.rel[k] = v;
  }
  return p;
}

/* What this person already remembers of being answered here. The summary is the record:
   the same kind-plus-summary read the shop uncle's refusals use. */
const SPOUSE_REFUSED = /asked for .+; you said not this month/i;
const SPOUSE_KEPT = /asked for .+; you made the time/i;
const BOSS_EVADED = /noticed .+; you left it unanswered/i;
const BOSS_ANSWERED = /noticed .+; you answered plainly/i;
function remembered(p, re) {
  return getMemories(p).filter(m => re.test(String(m?.summary || '')));
}

/* The spouse on the record, if there is one, alive and named. */
export function spouseOf(S) {
  const ids = S?.relations?.spouseIds || (S?.relations?.spouseId ? [S.relations.spouseId] : []);
  return ids.map(id => named(S.people?.[id])).find(Boolean) || null;
}

/* WHAT THE SPOUSE WANTS, from the record, in the order the record makes it matter.
   `pressing` separates an ask that is costing the marriage from a pleasant one, so the
   yearly slot can hear a pressing boss before a pleasant spouse and the reverse. */
export function spouseWant(S) {
  const sp = spouseOf(S);
  if (!sp) return null;
  /* Separated is spouseAutonomy's ground (reconcile or court); a weekend ask from a
     spouse who has moved out would contradict the record. */
  if (sp.relationshipProgress?.stage === 'separated') return null;
  const job = S.career?.job || null;
  const rel = sp.rel || {};
  const affection = Number(rel.affection ?? 60);
  const resentment = Number(rel.resentment ?? 0);
  const pride = trait(sp, 'pride'), warmth = trait(sp, 'warmth'), ambition = trait(sp, 'ambition');
  const refusals = remembered(sp, SPOUSE_REFUSED);
  const name = sp.firstName;
  const pr = pronounsFor(sp);
  const asks = pr ? `${pr.s} asks` : `${name} asks`;

  /* Refused twice and the warmth going with it: the small asks stop. What she wants
     now is the talk itself, and she says why, with the years she was put off. */
  if (refusals.length >= 2 && affection < 60) {
    const years = refusals.map(m => m.year).filter(y => y != null);
    const when = years.length ? `, in ${[...new Set(years)].sort().join(' and ')}` : '';
    return {
      key: 'talk', pressing: true, priorRefusals: refusals.length,
      want: 'to talk about the two of you',
      title: `${name} Wants to Talk`,
      text: `${name} asked for time before${when}, and was told not this month. ${asks} for an evening where the two of you talk about the two of you, before asking stops altogether.`,
    };
  }
  /* An ambitious spouse keeping her own long week does not begrudge his evenings;
     anyone else eventually asks for one back. */
  const overtime = !!job && (job.workMode === 'overtime' || Number(job.weeklyHours) >= 55);
  if (overtime && ambition < 70) return {
    key: 'time', pressing: true, priorRefusals: refusals.length,
    want: 'your time',
    title: `${name} Asks for an Evening`,
    text: `${name} says it plainly: the job has had the evenings for months. ${pr ? `${pr.s} wants` : `${name} wants`} one evening a week that is not about work, and would rather ask than let it curdle.${pride >= 70 ? ` Asking is not easy for ${pr ? pr.o : name}, which is part of the point.` : ''}`,
  };
  const young = (S.relations?.childIds || []).map(id => named(S.people?.[id]))
    .find(c => c && Number(c.age) < 5);
  if (young) return {
    key: 'hand', pressing: true, priorRefusals: refusals.length,
    want: 'a hand at home',
    title: `${name} Asks for a Hand`,
    text: `${young.firstName} is ${Number(young.age) || 0}, and ${name} is doing most of it alone. ${asks} whether you can take one of the nights this week.`,
  };
  if (affection < 45 || resentment >= 30) return {
    key: 'talk', pressing: true, priorRefusals: refusals.length,
    want: 'to talk about the two of you',
    title: `${name} Wants to Talk`,
    text: `${name} says the two of you have not really talked in a while, and asks for an evening where nobody else is in the room.`,
  };
  /* The pleasant ask, only from a marriage that is actually well: a proud spouse does
     not propose weekends, and one still carrying a refusal does not either. Silence
     here is honest, and it lets the boss be heard this year. */
  /* A refusal since repaired does not block her forever: memories are newest-first,
     so the standing answer is whichever of kept/refused she remembers most recently. */
  const standingRefusal = getMemories(sp).find(m => SPOUSE_REFUSED.test(String(m?.summary || '')) || SPOUSE_KEPT.test(String(m?.summary || '')));
  const unrepaired = standingRefusal && SPOUSE_REFUSED.test(String(standingRefusal.summary || ''));
  if (affection >= 55 && resentment < 20 && pride < 70 && !unrepaired) return {
    key: 'weekend', pressing: false, priorRefusals: 0,
    want: 'a weekend away',
    title: `${name} Wants a Weekend`,
    text: `${name} has been looking at somewhere a few hours away, and asks whether the two of you could go before the year turns.`,
  };
  return null;
}

/* The boss on the record, if the job has one: alive, named, and not the player. */
function bossOf(S, job) {
  const p = job?.bossId ? S.people?.[job.bossId] : null;
  if (!p || p.id === 'player' || !named(p)) return null;
  return p;
}

/* WHAT THE BOSS NOTICES, from the record: the review's own performance figure, the
   months at the firm, the week the job keeps, and what he remembers of asking before. */
export function bossNotice(S) {
  const job = S.career?.job || null;
  if (!job || !job.employer) return null;
  /* A boss seat filled by a dead or unnamed person is silence, not a placeholder.
     No boss person at all keeps the old firm-named notice (old saves). */
  if (job.bossId && !bossOf(S, job)) return null;
  const perf = Number(job.performance ?? 65);
  const atFirm = Number(job.monthsAtFirm ?? 0);
  const bossPerson = bossOf(S, job);
  const boss = bossPerson ? bossPerson.firstName : job.employer;
  const pr = bossPerson ? pronounsFor(bossPerson) : null;
  const firm = job.employer;
  const evasions = bossPerson ? remembered(bossPerson, BOSS_EVADED) : [];
  const answered = bossPerson ? remembered(bossPerson, BOSS_ANSWERED) : [];
  const base = { bossId: bossPerson?.id || null, priorEvasions: evasions.length };

  if (perf < 45) {
    const before = evasions.find(m => /the dip/.test(String(m.summary || '')));
    return {
      ...base, key: 'dip', pressing: true,
      want: 'an explanation',
      title: `${boss} Has Noticed the Dip`,
      text: `${boss} puts the last few months on the table and asks what has changed. The figure is ${Math.round(perf)} where it was higher, and the question comes before it is written into a report.${before?.year != null ? ` ${boss} asked in ${before.year} too, and got no answer then.` : ''}`,
    };
  }
  if (perf >= 78 && atFirm >= 24) {
    /* A boss who opened the future conversation and was kept at arm's length does
       not open it again; the next move is the player's. */
    if (evasions.some(m => /your future/.test(String(m.summary || '')))) return null;
    return {
      ...base, key: 'future', pressing: false,
      want: 'a word about your future',
      title: `${boss} Has Noticed`,
      text: `${boss} asks for ten minutes at ${firm}. You have been at the firm two years and the reviews have been good, and ${pr ? `${pr.s.toLowerCase()} wants` : 'the question is'} to know what you want next, before somebody else decides it for you.`,
    };
  }
  if (job.workMode === 'overtime' && atFirm >= 12) {
    const saidTemporary = answered.find(m => /the hours/.test(String(m.summary || '')));
    const warm = bossPerson && trait(bossPerson, 'warmth') >= 65;
    return {
      ...base, key: 'hours', pressing: false,
      want: 'the hours',
      title: `${boss} Notices the Hours`,
      text: saidTemporary?.year != null
        ? `${boss} mentions the overtime at ${firm} again: in ${saidTemporary.year} you said it was temporary, and the week has not shortened since.`
        : `${boss} mentions the overtime at ${firm} without being asked: the work is getting done, but ${warm ? 'the firm has seen people burn out on that week' : 'cover cannot be planned around one person\'s week'}, and the question is whether it is temporary.`,
    };
  }
  return null;
}

/* The choices follow the ask that was actually made, and both answers are remembered
   on the person's own record. The deltas compound with the history: a third refusal
   lands harder than a first, and making the time after refusals repairs more. */
const SPOUSE_ACCEPT_LABEL = {
  time: (name) => `Keep one evening a week for ${name}`,
  hand: (name) => `Take one of the nights`,
  talk: (name) => `Sit down and talk with ${name}`,
  weekend: (name) => `Go away with ${name}`,
};
function spouseChoices(S, sp, want) {
  const name = sp.firstName;
  const stillSpouse = (st) => {
    const p = st.people?.[sp.id];
    const ids = st.relations?.spouseIds || (st.relations?.spouseId ? [st.relations.spouseId] : []);
    return p?.alive && ids.includes(sp.id) ? ensureRel(p) : null;
  };
  return [
    {
      label: (SPOUSE_ACCEPT_LABEL[want.key] || SPOUSE_ACCEPT_LABEL.time)(name),
      effect: (st) => {
        const p = stillSpouse(st);
        if (!p) return;
        const prior = remembered(p, SPOUSE_REFUSED).length;
        recordMemory(st, p, 'proud_moment', `Asked for ${want.want}; you made the time.`, {
          affection: 6 + (trait(p, 'warmth') >= 70 ? 2 : 0),
          trust: 3,
          resentment: -(4 + prior * 2),
        });
        rememberChoice(st, p, `household_spouse_${want.key}`, 'made the time');
        recordJournal(st, `You made the time ${name} asked for.`, 'relationship');
      },
    },
    {
      label: want.priorRefusals > 0 ? 'Put it off again' : 'Not this month',
      effect: (st) => {
        const p = stillSpouse(st);
        if (!p) return;
        const prior = remembered(p, SPOUSE_REFUSED).length;
        const cost = Math.max(2, 5 + prior * 3
          + (trait(p, 'pride') >= 70 ? 3 : 0)
          - (trait(p, 'warmth') >= 70 ? 2 : 0));
        recordMemory(st, p, 'neglected', `Asked for ${want.want}; you said not this month.`, {
          affection: -4, resentment: cost,
        });
        rememberChoice(st, p, `household_spouse_${want.key}`, 'put it off');
        recordJournal(st, `${name} asked, and you said not this month.`, 'relationship');
      },
    },
  ];
}

const BOSS_WORDS = {
  future: {
    noticed: 'your future',
    answerLabel: 'Say what you want next',
    evadeLabel: 'Keep your head down',
    answerJournal: (boss, firm) => boss ? `You told ${boss} at ${firm} what you wanted next.` : `You told ${firm} what you wanted next.`,
    evadeJournal: (boss, firm) => boss ? `${boss} asked what you wanted next at ${firm}, and you kept your head down.` : `Asked what you wanted next at ${firm}, you kept your head down.`,
  },
  dip: {
    noticed: 'the dip',
    answerLabel: 'Explain what has changed',
    evadeLabel: 'Say it will pick up, and leave it there',
    answerJournal: (boss, firm) => boss ? `You explained the dip to ${boss} at ${firm} before it went in a report.` : `You explained the dip at ${firm} before it went in a report.`,
    evadeJournal: (boss, firm) => boss ? `${boss} asked about the dip at ${firm}, and you left it unanswered.` : `Asked about the dip at ${firm}, you left it unanswered.`,
  },
  hours: {
    noticed: 'the hours',
    answerLabel: 'Say the overtime is temporary',
    evadeLabel: 'Say you can keep this pace',
    answerJournal: (boss, firm) => boss ? `You told ${boss} at ${firm} the overtime was temporary.` : `You told ${firm} the overtime was temporary.`,
    evadeJournal: (boss, firm) => boss ? `${boss} asked about the hours at ${firm}, and you said you could keep the pace.` : `Asked about the hours at ${firm}, you said you could keep the pace.`,
  },
};
function bossChoices(S, job, notice) {
  const firm = job.employer;
  const words = BOSS_WORDS[notice.key] || BOSS_WORDS.future;
  const bossPerson = bossOf(S, job);
  const boss = bossPerson ? bossPerson.firstName : null;
  const stillBoss = (st) => {
    const j = st.career?.job;
    if (!j || j.employer !== firm) return null;
    const bp = notice.bossId ? named(st.people?.[notice.bossId]) : null;
    return bp ? ensureRel(bp) : null;
  };
  return [
    {
      label: words.answerLabel,
      effect: (st) => {
        if (!st.career?.job || st.career.job.employer !== firm) return;
        const p = stillBoss(st);
        /* A plain answer is what a proud boss marks up; explaining a dip does not
           raise the figure by itself, it keeps it out of the report. */
        st.career.job.performance = clamp(Number(st.career.job.performance ?? 65)
          + (notice.key === 'dip' ? 1 : 2));
        if (p) {
          recordMemory(st, p, 'stepped_up', `Noticed ${words.noticed}; you answered plainly.`, {
            respect: trait(p, 'pride') >= 70 ? 4 : 2, trust: 2,
          });
          rememberChoice(st, p, `household_boss_${notice.key}`, 'answered plainly');
        }
        recordJournal(st, words.answerJournal(boss, firm), 'career');
      },
    },
    {
      label: words.evadeLabel,
      effect: (st) => {
        if (!st.career?.job || st.career.job.employer !== firm) return;
        const p = stillBoss(st);
        const prior = p ? remembered(p, BOSS_EVADED).length : 0;
        st.career.job.performance = clamp(Number(st.career.job.performance ?? 65)
          - (1 + prior + (notice.key === 'dip' ? 1 : 0)));
        if (p) {
          recordMemory(st, p, 'neglected', `Noticed ${words.noticed}; you left it unanswered.`, {
            respect: -(2 + prior + (trait(p, 'pride') >= 70 ? 2 : 0)),
            resentment: 3 + prior * 2,
          });
          rememberChoice(st, p, `household_boss_${notice.key}`, 'left it unanswered');
        }
        recordJournal(st, words.evadeJournal(boss, firm), 'career');
      },
    },
  ];
}

/* One household scene a year at most. A pressing ask is heard before a pleasant one,
   whichever side of the house it comes from; between equals the spouse first, because
   the marriage is the closer tie. */
export function tickHouseholdInitiative(S) {
  if (!S || !S.people) return null;
  if (Number(S.lastHouseholdSceneYear) === Number(S.year)) return null;
  const sp = spouseOf(S);
  const want = sp ? spouseWant(S) : null;
  const notice = bossNotice(S);
  const spouseFirst = want && (!notice || want.pressing || !notice.pressing);
  const order = spouseFirst ? ['spouse', 'boss'] : ['boss', 'spouse'];
  for (const kind of order) {
    if (kind === 'spouse' && sp && want) {
      const queued = queueScene(S, {
        key: `household_spouse_${S.year}`,
        baseId: 'household_spouse',
        /* A HOUSEHOLD ASK IS NOT A YEARLY TAX. Three marriage asks and two boss notices
           across a whole life is what a person would actually remember. */
        maxPerLife: 3,
        category: 'relationship',
        speakerId: sp.id,
        title: want.title,
        text: want.text,
        choices: spouseChoices(S, sp, want),
      });
      if (queued) { S.lastHouseholdSceneYear = S.year; return { kind: 'spouse', want: want.want }; }
    }
    if (kind === 'boss' && notice) {
      const queued = queueScene(S, {
        key: `household_boss_${S.year}`,
        baseId: 'household_boss',
        maxPerLife: 2,
        category: 'career',
        ...(notice.bossId ? { speakerId: notice.bossId } : {}),
        title: notice.title,
        text: notice.text,
        choices: bossChoices(S, S.career.job, notice),
      });
      if (queued) { S.lastHouseholdSceneYear = S.year; return { kind: 'boss', want: notice.want }; }
    }
  }
  return null;
}
