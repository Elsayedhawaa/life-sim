/* Weak21-C parenting / child development (living child).
   Before this slice the record held no development state at all, and
   the numbers showed it (executed probe, Egypt 2026): twelve months
   of teach + homework + play took one child from smarts 50 to 100
   and happiness 50 to 100 for free; six children could each be
   taught in the same month, so a parent's evenings were infinite; a
   resentful 16-year-old never refused anything; a child's vitals and
   traits were byte-identical after five years with no taps; exam
   standing was written by schooling and read by nobody, so a free
   school and a paid local school produced the same first job at the
   same pay; no teenager ever held a part-time job; monthly support
   to a well-paid adult child farmed affection 40 to 100 in a year;
   a newborn's smarts and faith were rolled from the country's
   defaults, unrelated to either parent; siblings did not exist for
   each other; a jobless adult child never came home; and a minor
   grandchild could be visited over the head of a parent who wanted
   no contact. This module is the one recorded development state
   those systems now read and write. Every number here is modelled
   (game design, no source), kept subtle: parenting helps, it is not
   a dominant bar, and it cannot be farmed. */
import { clamp } from '../core/rng.js';
import { recordJournal } from '../core/schema.js';
import { getCountry, formatMoney } from '../data/countries.js';
import { eraSalary } from '../data/economy.js';
import { learningEveningsTaken, childLearningYearEffect } from './learningSupport.js'; /* Weak28-C */

export function ensureDevelopment(ch) {
  if (!ch.development || typeof ch.development !== 'object') ch.development = {};
  const d = ch.development;
  d.sessions ??= {};            /* kind -> lifetime count */
  d.sessionsByYear ??= {};      /* year -> { kind: count, total } */
  d.yearGains ??= {};           /* year -> { smarts, happiness } from parent sessions */
  d.supportByYear ??= {};       /* year -> support grants received */
  return d;
}
function yearBucket(d, year) {
  const key = String(year);
  d.sessionsByYear[key] ??= { total: 0 };
  d.yearGains[key] ??= { smarts: 0, happiness: 0 };
  return { sessions: d.sessionsByYear[key], gains: d.yearGains[key] };
}

/* A parent's evenings are finite (modelled): four proper sessions a
   month across ALL the children, however many there are. The pool is
   read-only until a session actually happens, so a refused tap
   changes nothing on the record. */
export const PARENTING_SESSIONS_PER_MONTH = 4;
function attentionPeriod(S) { return (Number(S.year) || 0) * 12 + (Number(S.month) || 1); }
export function parentingAttentionLeft(S) {
  const a = S.parentingAttention;
  /* Weak28-C: a running support plan and heavy tutoring take evenings
     too — meetings, therapy trips, lifts — so the pool shrinks by what
     the learning record already spends (capped inside the helper). */
  const taken = learningEveningsTaken(S);
  if (!a || a.period !== attentionPeriod(S)) return Math.max(0, PARENTING_SESSIONS_PER_MONTH - taken);
  return Math.max(0, PARENTING_SESSIONS_PER_MONTH - taken - (a.used || 0));
}

/* The child is a person: a teenager who resents you does not sit for
   lessons or homework because a button was tapped. Deterministic
   from the record, no roll, and nothing is spent or recorded on a
   refusal, so repairing the relationship reopens the door. */
export function parentingGate(S, ch, kind) {
  const resentment = Number(ch.rel?.resentment) || 0;
  const affection = Number(ch.rel?.affection) || 0;
  if (ch.age >= 13 && kind !== 'outing' && (resentment >= 60 || affection <= 25)) {
    return { ok: false, msg: `${ch.firstName} will not sit for that with you right now. The distance between you has to close first.` };
  }
  if (ch.age >= 16 && kind === 'outing' && resentment >= 80) {
    return { ok: false, msg: `${ch.firstName} turned the day out down. At this age, that is their call to make.` };
  }
  if (parentingAttentionLeft(S) <= 0) {
    return { ok: false, msg: `There are no evenings left this month. Your time with the children is spent, and it does not stretch to another session.` };
  }
  return { ok: true };
}

/* Modelled yearly ceilings on what parent sessions alone can add.
   School, clubs, nursery and the child's own life move the rest. */
export const PARENTING_YEAR_CAPS = { smarts: 6, happiness: 14 };
export function applyParentingSession(S, ch, kind, base) {
  const d = ensureDevelopment(ch);
  const { sessions, gains } = yearBucket(d, S.year);
  const kindCount = sessions[kind] || 0;
  const factor = 1 / (1 + 0.5 * kindCount);
  const gain = {};
  for (const stat of ['smarts', 'happiness']) {
    const wanted = Math.round((base[stat] || 0) * factor);
    const room = Math.max(0, PARENTING_YEAR_CAPS[stat] - (gains[stat] || 0));
    gain[stat] = Math.min(wanted, room);
    gains[stat] = (gains[stat] || 0) + gain[stat];
    if (gain[stat] && ch.vitals) ch.vitals[stat] = clamp((ch.vitals[stat] || 0) + gain[stat]);
  }
  gain.health = base.health ? Math.round(base.health * factor) : 0;
  if (gain.health && ch.vitals) ch.vitals.health = clamp((ch.vitals.health || 0) + gain.health);
  gain.affection = Math.max(1, Math.round((base.affection || 0) * factor));
  if (ch.rel) ch.rel.affection = clamp((ch.rel.affection || 0) + gain.affection);
  /* Homework help feeds the exam record it is helping with, a little,
     capped: three points of standing a year from the kitchen table. */
  if (kind === 'homework' && ch.age >= 6 && ch.age < 18) {
    const used = sessions.homeworkStanding || 0;
    if (used < 3) {
      sessions.homeworkStanding = used + 1;
      ch.schoolExamStanding = Math.min(100, (ch.schoolExamStanding ?? 70) + 1);
      gain.examStanding = 1;
    }
  }
  sessions[kind] = kindCount + 1;
  sessions.total = (sessions.total || 0) + 1;
  d.sessions[kind] = (d.sessions[kind] || 0) + 1;
  d.lastSessionYear = S.year;
  const period = attentionPeriod(S);
  if (!S.parentingAttention || S.parentingAttention.period !== period) {
    S.parentingAttention = { period, used: 0 };
  }
  S.parentingAttention.used += 1;
  /* Siblings exist for each other: a proper afternoon with one child
     is usually an afternoon the others are around for too. Small,
     recorded, and only for siblings actually living here. */
  if (kind === 'play' || kind === 'outing') {
    for (const id of S.relations?.childIds || []) {
      if (id === ch.id) continue;
      const sib = S.people?.[id];
      if (!sib?.alive || sib.age >= 18 || sib.residenceCountry !== S.country) continue;
      if (sib.householdWith && sib.householdWith !== 'player') continue;
      const sd = ensureDevelopment(sib);
      const sb = yearBucket(sd, S.year);
      if ((sb.gains.happiness || 0) < PARENTING_YEAR_CAPS.happiness) {
        sb.gains.happiness = (sb.gains.happiness || 0) + 1;
        if (sib.vitals) sib.vitals.happiness = clamp((sib.vitals.happiness || 0) + 1);
      }
      sd.siblingSessions = (sd.siblingSessions || 0) + 1;
    }
  }
  return gain;
}

/* Monthly support is not a monthly affection purchase. The money
   still moves at the printed amount; the warmth it buys diminishes
   within the year, whoever receives it. */
export function supportGainScale(S, p) {
  const d = ensureDevelopment(p);
  const key = String(S.year);
  const n = d.supportByYear[key] || 0;
  d.supportByYear[key] = n + 1;
  /* Warmth from money saturates within the year (modelled ceiling
     of about twenty affection points): the twelfth monthly grant is
     still help, and still moves at the printed amount, but it buys
     no more love than the second did. */
  d.supportWarmthByYear ??= {};
  const warmth = d.supportWarmthByYear[key] || 0;
  if (warmth >= 20) return 0;
  const scale = Math.min(1 / (1 + 0.75 * n), (20 - warmth) / 14);
  d.supportWarmthByYear[key] = warmth + Math.round(14 * scale);
  return scale;
}

/* A newborn resembles the parents on the record instead of rolling a
   stranger: half the child's own draw, half the parents' average,
   no extra random draws, so no seeded stream moves. Faith follows
   the household the child is raised in (the mother's where recorded,
   else the other parent's), and the home languages are the parents'
   own, named. All modelled. */
const HOME_LANGUAGE = { egy: 'Arabic', sau: 'Arabic', uae: 'Arabic', gbr: 'English', usa: 'English', can: 'English', aus: 'English', sgp: 'English', deu: 'German', che: 'German', nld: 'Dutch', fra: 'French', jpn: 'Japanese', ita: 'Italian', bra: 'Portuguese', ind: 'Hindi', swe: 'Swedish', tur: 'Turkish' };
export function inheritNewborn(baby, parents, homeCountry) {
  const ps = (parents || []).filter(Boolean);
  if (!baby || !ps.length) return baby;
  const avg = read => {
    const vals = ps.map(read).filter(v => Number.isFinite(v));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };
  const parentSmarts = avg(p => Number(p.vitals?.smarts));
  if (parentSmarts != null && baby.vitals) {
    baby.vitals.smarts = clamp(Math.round(0.5 * (baby.vitals.smarts || 50) + 0.5 * parentSmarts));
  }
  for (const trait of ['warmth', 'pride', 'materialism', 'traditionalism', 'ambition', 'reliability']) {
    const v = avg(p => Number(p.traits?.[trait]));
    if (v != null && baby.traits) baby.traits[trait] = clamp(Math.round(0.5 * (baby.traits[trait] || 50) + 0.5 * v));
  }
  const mother = ps.find(p => p.gender === 'f') || ps[0];
  if (mother?.religion) baby.religion = mother.religion;
  const d = ensureDevelopment(baby);
  const languages = [];
  for (const p of ps) {
    const lang = HOME_LANGUAGE[p.nationality] || HOME_LANGUAGE[homeCountry];
    if (lang && !languages.includes(lang)) languages.push(lang);
  }
  if (!languages.length && HOME_LANGUAGE[homeCountry]) languages.push(HOME_LANGUAGE[homeCountry]);
  d.homeLanguages = languages;
  d.raisedFaith = baby.religion || null;
  return baby;
}

/* Exam standing finally has a consequence: the first employer's
   offer reads the school record. Modelled bands, subtle either way;
   a degree still matters far more. */
export function schoolStandingBand(ch) {
  const standing = Number(ch?.schoolExamStanding);
  if (!Number.isFinite(standing)) return { mult: 1, label: null };
  if (standing >= 85) return { mult: 1.08, label: 'a strong school record' };
  if (standing >= 70) return { mult: 1.03, label: 'a solid school record' };
  if (standing < 45) return { mult: 0.95, label: 'a weak school record' };
  return { mult: 1, label: null };
}

/* Teen part-time work (modelled minimum ages; earlier in the 1960s
   and early 1970s, as it was). The job is recorded, the pay is a
   modelled quarter of entry pay, half of it is actually kept, and
   the hours cost a point of exam standing a year. */
const PART_TIME_MIN_AGE = { egy: 15, ind: 15, bra: 16, tur: 15 };
export function partTimeMinAge(country, year) {
  let age = PART_TIME_MIN_AGE[country] ?? 16;
  if (year < 1975) age = Math.max(14, age - 1);
  return age;
}
const PART_TIME_KINDS = [
  { kind: 'paper round', from: 1960, to: 2012 },
  { kind: 'shop assistant', from: 1960, to: 2100 },
  { kind: 'cafe counter', from: 1980, to: 2100 },
  { kind: 'tutoring younger pupils', from: 1960, to: 2100, minSmarts: 70 },
];
function partTimeKind(S, ch) {
  const kinds = PART_TIME_KINDS.filter(k => S.year >= k.from && S.year <= k.to
    && (!k.minSmarts || (ch.vitals?.smarts || 0) >= k.minSmarts));
  if (!kinds.length) return null;
  const hash = Math.abs(((S.seed || 0) * 13 + String(ch.id).length * 7 + S.year) | 0);
  return kinds[hash % kinds.length].kind;
}

/* One year of a living child's development, from the record: school
   standing, clubs, sessions with a parent, siblings in the house,
   one parent or two, custody nights. Small moves toward a baseline,
   never a dominant bar, once a year per child however often the
   autonomy pass runs. */
export function tickChildDevelopmentYear(S, ch) {
  if (!ch?.alive) return;
  const d = ensureDevelopment(ch);
  if (ch.age >= 18) { tickTeenPartTimeYear(S, ch, d); return; }
  if (d.driftYear === S.year) return;
  d.driftYear = S.year;
  const { sessions } = yearBucket(d, S.year);
  const engaged = (sessions.total || 0) >= 2
    || (Array.isArray(ch.clubTerms) ? ch.clubTerms : []).some(t => t.year === S.year)
    || ch.nursery?.year === S.year;
  const standing = Number(ch.schoolExamStanding);
  if (ch.vitals) {
    if (ch.age >= 4 && engaged && (ch.vitals.smarts || 0) < 95) {
      ch.vitals.smarts = clamp((ch.vitals.smarts || 50) + 1);
    }
    /* Health recovers toward an ordinary baseline; clubs help. */
    const healthTarget = 78 + ((Array.isArray(ch.clubTerms) ? ch.clubTerms : []).some(t => t.year === S.year) ? 4 : 0);
    const health = ch.vitals.health || healthTarget;
    ch.vitals.health = clamp(health + Math.sign(healthTarget - health) * Math.min(2, Math.abs(healthTarget - health)));
    /* Happiness settles toward the middle of the road, lifted a
       little by siblings in the house and two parents under one
       roof, weighed down by a resentful distance from you. Custody
       nights scale the household part: a child mostly elsewhere
       lives mostly that other life. */
    const siblingsHome = (S.relations?.childIds || []).some(id => {
      const sib = S.people?.[id];
      return id !== ch.id && sib?.alive && sib.age < 18 && sib.residenceCountry === S.country
        && (!sib.householdWith || sib.householdWith === 'player');
    });
    const coParent = (S.relations?.spouseIds || []).some(id => {
      const sp = S.people?.[id];
      return sp?.alive && sp.residenceCountry === S.country
        && sp.relationshipProgress?.stage !== 'separated';
    });
    let household = (siblingsHome ? 1 : 0) + (coParent ? 1 : 0);
    if (ch.custody && Number.isFinite(Number(ch.custody.playerNightsPer14))) {
      household = Math.round(household * Math.max(0, Math.min(14, ch.custody.playerNightsPer14)) / 14);
    }
    const happyTarget = 65 + household * 2 - ((ch.rel?.resentment || 0) >= 60 ? 6 : 0);
    const happy = ch.vitals.happiness || happyTarget;
    ch.vitals.happiness = clamp(happy + Math.sign(happyTarget - happy) * Math.min(2, Math.abs(happyTarget - happy)));
  }
  if (ch.traits) {
    if (Number.isFinite(standing) && standing >= 75 && ch.age >= 10) {
      ch.traits.ambition = clamp(Math.min(95, (ch.traits.ambition || 50) + 1));
    }
    if ((sessions.total || 0) >= 3) {
      ch.traits.warmth = clamp(Math.min(95, (ch.traits.warmth || 50) + 1));
    }
  }
  /* Weak28-C: recorded need, support and subject tutoring move exam
     standing and wellbeing once a year, bounded either way. */
  childLearningYearEffect(S, ch);
  tickTeenPartTimeYear(S, ch, d);
}

function tickTeenPartTimeYear(S, ch, d) {
  const country = ch.residenceCountry || S.country;
  if (ch.age >= 18) {
    if (d.partTimeJob) {
      recordJournal(S, `${ch.firstName}'s part-time ${d.partTimeJob.kind} work ended with school. What was saved from it stays saved.`, 'family');
      d.partTimeJob = null;
    }
    return;
  }
  if (ch.age < partTimeMinAge(country, S.year)) return;
  /* Weak37-C: a chosen teen job (paper round, Saturday job)
     is the one job beside school; the automatic one does not
     start beside it and pay twice. */
  if (S.schoolYouth?.teenWork?.[ch.id]) return;
  if (!d.partTimeJob) {
    /* Not every teenager works: ambition or a tight household starts
       it, deterministically from the record. */
    const tight = ['struggling', 'working'].includes(S.familyTier) || (Number(S.money?.cash) || 0) <= 0;
    if (!tight && (ch.traits?.ambition || 0) < 55) return;
    const kind = partTimeKind(S, ch);
    if (!kind) return;
    const entry = eraSalary(getCountry(country).annualSalaryTiers2026.entry / 12, country, S.year);
    d.partTimeJob = { kind, monthly: Math.max(1, Math.round(entry * 0.25)), sinceYear: S.year, country };
    recordJournal(S, `${ch.firstName} started part-time work as a ${kind} (${formatMoney(d.partTimeJob.monthly, country)}/month), after school and at weekends.`, 'family');
  }
  const job = d.partTimeJob;
  ch.career ??= {};
  const kept = Math.round(job.monthly * 12 * 0.5);
  ch.career.savingsLocal = (Number(ch.career.savingsLocal) || 0) + kept;
  d.partTimeYears = (d.partTimeYears || 0) + 1;
  if (ch.traits) ch.traits.reliability = clamp(Math.min(95, (ch.traits.reliability || 50) + 1));
  if (Number.isFinite(Number(ch.schoolExamStanding))) {
    ch.schoolExamStanding = Math.max(20, ch.schoolExamStanding - 1);
  }
}

/* A minor grandchild is visited through their parent, not over their
   head: where that parent wants no contact with you, the door is
   theirs to close, and the words say whose door it is. */
export function grandchildAccessGate(S, p) {
  if (!p || p.age >= 18) return { ok: true };
  if (!['grandchild', 'great_grandchild'].includes(p.role)) return { ok: true };
  if ((p.residenceCountry || S.country) !== S.country) return { ok: true };
  const parent = (p.parentIds || []).map(id => S.people?.[id])
    .find(x => x?.alive && (S.relations?.childIds || []).includes(x.id));
  if (!parent) return { ok: true };
  if ((parent.rel?.resentment || 0) >= 70 && (parent.rel?.affection || 0) <= 30) {
    return { ok: false, msg: `${parent.firstName} is not letting visits with ${p.firstName} happen while things stand as they do between you. That door opens through ${parent.firstName}, not around them.` };
  }
  return { ok: true };
}
