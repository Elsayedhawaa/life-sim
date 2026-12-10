/* Slice one: people with initiative, family only.
   Bounds: parents, siblings, spouse, children only. No friends, coworkers,
   neighbours or competitors; no new tab or screen; asks surface through the
   existing scene queue. Drawn only from records that already exist: person
   memories, resentment and last-contact turn on the record. Age alone
   never triggers an ask: a fallback must cite a fact about the person's
   relation to the player (months since you last spoke, money owed, a
   promise broken, a visit skipped), not how old they are.
   At most one ask per month. No new numbers are invented: an ask names a
   person, a reason, and a specific past action or state fact. */
import { queueScene, recordJournal } from '../core/schema.js';
import { getMemories, BETRAYAL_MEMORY_KINDS, FAVOUR_MEMORY_KINDS } from './npcMemory.js';

export function familyPeople(S) {
  const rel = S?.relations || {};
  const ids = [
    ...(rel.spouseIds || []),
    ...(rel.childIds || []),
    ...(rel.fatherId ? [rel.fatherId] : []),
    ...(rel.motherId ? [rel.motherId] : []),
    ...(rel.siblingIds || []),
  ];
  const seen = new Set(); const out = [];
  for (const id of ids) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const p = S.people?.[id];
    if (p && p.alive) out.push(p);
  }
  return out;
}

const roleWord = p => ({ father: 'your father', mother: 'your mother', brother: 'your brother', sister: 'your sister', sibling: 'your sibling', spouse: 'your spouse', wife: 'your wife', husband: 'your husband', son: 'your son', daughter: 'your daughter', child: 'your child' }[p.role] || 'your family');

/* Every ask carries a want drawn from the record: an apology for a
   remembered let-down, a visit or call after a favour or silence, help with a clinic trip or bills
   where health or savings on the record say so. A line with no want and
   no reason from the record is filler and must not ship. */
const BETRAYAL_WANT = {
  refused_help: 'an apology, and the help that was refused',
  broke_promise: 'an apology, and the promise kept this time',
  betrayed: 'an apology to his face',
  insulted: 'an apology for what was said',
};
export function askHasReason(ask) {
  return !!(ask && ask.want && ask.reason && ask.basis && ask.text
    && ask.text.includes(ask.want) && ask.basis !== 'parent-papers'
    && !/aged \d|is \d+ now|ageing parent/.test(ask.text + ' ' + ask.reason));
}
function candidatesFor(S, p) {
  const mems = getMemories(p).filter(m => !m.familyInitiativeAnswered);
  const betrayals = mems.filter(m => BETRAYAL_MEMORY_KINDS.includes(m.kind));
  const favours = mems.filter(m => FAVOUR_MEMORY_KINDS.includes(m.kind));
  /* No prior contact record (missing, or the turn-0 creation stamp) is not
     silence: never claim a gap counted from turn zero. Only a recorded
     contact turn after the start of the playable life can ground a
     months-since-contact claim. */
  const lastContact = Number(p.rel?.lastContactTurn);
  const quiet = lastContact > 0 ? Math.max(0, (S.turn || 0) - lastContact) : 0;
  const resentment = Number(p.rel?.resentment || 0);
  const name = p.firstName || 'Someone in your family';
  const who = roleWord(p);
  const sameCity = !p.city || !S.city || p.city === S.city;
  const out = [];
  for (const betrayal of betrayals) {
    const want = BETRAYAL_WANT[betrayal.kind] || 'an apology';
    out.push({ score: 1000 + resentment, basis: 'memory:' + betrayal.kind + ':' + betrayal.id, memoryId: betrayal.id, want, reason: betrayal.summary,
      text: `${name}, ${who}, has not forgotten it: ${betrayal.summary} What ${name} wants is ${want}, and asks whether that is coming or whether that is simply how things stand between you now.` });
  }
  for (const favour of favours) {
    const want = sameCity ? 'a visit this month' : 'a proper call this month';
    out.push({ score: 500, basis: 'memory:' + favour.kind + ':' + favour.id, memoryId: favour.id, want, reason: favour.summary,
      text: `${name}, ${who}, still talks about it: ${favour.summary} ${name} wants ${want}, and asks you to name a day rather than leave it vague.` });
  }
  /* Money owed: a loan on the record where this person borrowed from the
     player and it is not settled (familyLoans shape), or a debt field. */
  for (const [eventId, o] of Object.entries(S.eventOutcomes || {})) {
    const borrowerId = Object.values(o?.participants || {})[0];
    if (borrowerId !== p.id || !(Number(o.cashDelta) < 0) || S.loanSettlements?.[eventId]) continue;
    const amount = Math.round(-o.cashDelta);
    const want = 'a repayment plan for the money still owed';
    out.push({ score: 700, basis: 'money-owed:' + eventId, want, reason: amount + ' still owed from ' + o.year + '/' + o.month,
      text: `${name}, ${who}, still owes you ${amount} from ${o.year}/${o.month} and asks to agree ${want} instead of letting it sit unmentioned.` });
  }
  if (resentment >= 40) {
    const want = 'an apology, and a proper sit-down talk';
    out.push({ score: 300 + resentment, basis: 'resentment', want, reason: 'resentment carried toward you',
      text: `${name}, ${who}, has been carrying resentment toward you for a long time. What ${name} wants is ${want}, and asks you to pick an evening this week.` });
  }
  if (quiet >= 3) {
    const want = 'a call this week';
    out.push({ score: 200 + quiet, basis: 'quiet:' + quiet, want, reason: quiet + ' months since you last spoke',
      text: `${name}, ${who}, points out that it has been ${quiet} months since you last spoke. ${name} wants ${want}, and asks whether you are avoiding the family or simply too busy.` });
  }
  /* Want sources from the record/state, enough distinct wants per person
     to fill a year without repeating inside the window. Each cites a
     specific fact: health, stress, savings against income, career title,
     city, birthday month, role need, or the player's own state. */
  const health = Number(p.vitals?.health ?? 100);
  const stress = Number(p.vitals?.stress ?? 0);
  const happiness = Number(p.vitals?.happiness ?? 100);
  const savings = Number(p.career?.savingsLocal ?? Infinity);
  const income = Number(p.career?.monthlyIncomeNative ?? 0);
  const title = p.career?.title || '';
  const conditions = p.medical?.conditions || p.conditions || [];
  const add = (basis, want, reason, text, score = 10) => out.push({ score, basis, want, reason, text });
  if (conditions.length) {
    const c = conditions[0];
    add('health-condition', 'your help getting to the clinic for ' + (c.label || c.id),
      'condition on the record: ' + (c.label || c.id),
      `${name}, ${who}, is dealing with ${c.label || c.id} and asks for your help getting to the clinic for ${c.label || c.id} this month, and to hear what the doctor says.`, 260);
  } else if (health < 75) {
    add('health-clinic', 'your help getting to a clinic appointment',
      'health on the record is ' + health,
      `${name}, ${who}, has not been well and asks for your help getting to a clinic appointment this month, and for you to be there when the doctor explains what comes next.`, 240);
  }
  if (income > 0 && savings < income * 3) {
    add('bills', 'help covering the household bills this month',
      'savings on the record cover under three months of income',
      `${name}, ${who}, is short this month and asks for help covering the household bills this month, plainly, before the bills start arriving.`, 220);
  }
  if (stress >= 35) {
    add('stress-errand', 'you to take one errand off the list this week',
      'stress on the record is ' + stress,
      `${name}, ${who}, has a lot on at the moment and asks you to take one errand off the list this week instead of leaving it all to them.`, 180);
  }
  if (happiness < 75) {
    add('family-meal', 'a family meal together this month, at home',
      'happiness on the record is ' + happiness,
      `${name}, ${who}, asks for a family meal together this month, at home, with you actually there rather than passing through.`, 120);
  }
  if (title && !/retired|unemployed|student/i.test(title)) {
    add('work-help', 'your help with a work problem they cannot shift alone',
      'works as ' + title,
      `${name}, ${who}, works as ${/^[aeiou]/i.test(title) ? 'an' : 'a'} ${title.toLowerCase()} and asks for your help with a work problem they cannot shift alone, this week.`, 110);
  }
  if (p.birthMonth && Number(p.birthMonth) === Number(S.month)) {
    add('birthday', 'you there for their birthday this month',
      'birthday falls this month',
      `${name}, ${who}, has a birthday this month and asks for you there for their birthday this month, not a message afterwards.`, 150);
  }
  if (['brother', 'sister', 'sibling'].includes(p.role)) {
    add('sibling-need', income > 0 ? 'your help finding a better-paid opening' : 'your help finding work',
      'sibling asking directly, career on the record: ' + (title || 'none'),
      `${name}, ${who}, asks for ${income > 0 ? 'your help finding a better-paid opening' : 'your help finding work'} and wants you to look at what is actually available with them.`, 160);
  }
  if (['son', 'daughter', 'child'].includes(p.role) && p.age >= 5 && p.age <= 19) {
    const school = p.education?.schoolName;
    add('child-school', school ? 'your help with a problem at ' + school : 'your help with schoolwork this week',
      school ? 'at school at ' + school : 'school-age child in the family',
      school
        ? `${name}, ${who}, asks for your help with a problem at ${school} and wants you to come and hear it from the school directly.`
        : `${name}, ${who}, asks for your help with schoolwork this week, sitting down properly rather than checking from the door.`, 200);
  }
  if (['spouse', 'wife', 'husband'].includes(p.role)) {
    add('spouse-plan', 'a decision together on the household plan for this month',
      'spouse sharing the household in ' + (S.city || 'the same home'),
      `${name}, ${who}, asks for a decision together on the household plan for this month, made together rather than announced.`, 190);
  }
  if (!sameCity) {
    add('away-call', 'a proper call this month, not messages',
      'living in ' + p.city + ', away from you',
      `${name}, ${who}, living in ${p.city}, asks for a proper call this month, not messages, and wants to hear how your life is actually going.`, 130);
    add('away-visit-plan', 'a date fixed for your next visit',
      'living in ' + p.city + ', away from you',
      `${name}, ${who}, living in ${p.city}, asks for a date fixed for your next visit instead of another promise to come soon.`, 125);
  } else {
    add('house-jobs', 'your help with jobs around the house this month',
      'same city, family nearby, help asked directly',
      `${name}, ${who}, asks for your help with jobs around the house this month — the heavy things that keep getting put off — and asks you to name a day.`, 100);
    add('market-run', 'your help with the market run this week',
      'same city (' + (p.city || S.city) + '), family nearby',
      `${name}, ${who}, asks for your help with the market run this week, carrying the heavy bags back from the market in ${p.city || S.city}.`, 90);
    add('papers-admin', 'your help sorting official papers this month',
      'same city, family nearby, paperwork asked directly',
      `${name}, ${who}, asks for your help sorting official papers this month, sitting with them until the pile is finished.`, 85);
    add('visit-home', 'a visit home this month, staying for tea',
      'same city (' + (p.city || S.city) + '), family nearby',
      `${name}, ${who}, asks for a visit home this month, staying for tea, rather than a quick call from the street.`, 95);
  }
  if (quiet >= 2 && sameCity) {
    add('skipped-visit', 'the visit that keeps being skipped, this week',
      quiet + ' months since you last spoke',
      `${name}, ${who}, notes it has been ${quiet} months since you last spoke and asks for the visit that keeps being skipped, this week, on a named day.`, 130);
  }
  const putOffs = S.familyInitiativePutOffs || {};
  const period = (S.year || 0) * 12 + (S.month || 0);
  const suppressedAt = S.familyInitiativeSuppressedAt || {};
  const suppressed = new Set((S.familyInitiativeSuppressed || [])
    .filter(key => suppressedAt[key] == null || period - suppressedAt[key] < FAMILY_ASK_REPEAT_WINDOW_MONTHS));
  return out.map(c => ({ personId: p.id, name, role: p.role, ...c }))
    .filter(c => !suppressed.has(c.personId + '|' + c.basis))
    .map(c => {
      /* Put off once: the person tries once more, saying so. Put off twice:
         suppressed above, so this retry can only happen once. */
      if (putOffs[c.personId + '|' + c.basis] === 1) {
        return { ...c, retry: true, score: c.score + 50,
          text: `${name} asked before and was put off. ` + c.text };
      }
      return c;
    });
}

export const FAMILY_ASK_REPEAT_WINDOW_MONTHS = 6;
export function buildFamilyAsk(S) {
  const family = familyPeople(S);
  if (!family.length) return null;
  const period = (S.year || 0) * 12 + (S.month || 0);
  const history = S.familyInitiativeAskHistory || (S.familyInitiativeLastAsk ? [S.familyInitiativeLastAsk] : []);
  /* Same person + same basis or same want must not repeat inside a
     6-month window (not merely consecutively: every-other-month repeats
     are repeats). The one exception is the single retry after a first
     put-off, which says it was put off. If every candidate would repeat,
     return null rather than repeat. */
  const recent = history.filter(h => !h.period || period - h.period < FAMILY_ASK_REPEAT_WINDOW_MONTHS);
  /* Expired suppressions lift: a person put off twice can return after the
     cooldown with a different want, and their put-off count resets. */
  if (Array.isArray(S.familyInitiativeSuppressed)) {
    const at = S.familyInitiativeSuppressedAt || {};
    S.familyInitiativeSuppressed = S.familyInitiativeSuppressed.filter(key => {
      if (at[key] != null && period - at[key] >= FAMILY_ASK_REPEAT_WINDOW_MONTHS) {
        if (S.familyInitiativePutOffs) delete S.familyInitiativePutOffs[key];
        return false;
      }
      return true;
    });
  }
  const lastAskedAt = {};
  for (const h of history) if (h.period) lastAskedAt[h.personId + '|' + h.basis] = Math.max(lastAskedAt[h.personId + '|' + h.basis] || 0, h.period);
  const all = family.flatMap(p => candidatesFor(S, p))
    .map(c => ({ ...c, score: c.score + (lastAskedAt[c.personId + '|' + c.basis] ? 0 : 40)
      + Math.min(30, Math.max(0, period - (lastAskedAt[c.personId + '|' + c.basis] || period))) }))
    .sort((a, b) => b.score - a.score);
  const pick = all.find(c => {
    const clash = recent.some(h => h.personId === c.personId
      && (h.basis === c.basis || (h.want && h.want === c.want)));
    if (!clash) return true;
    return c.retry && !recent.some(h => h.personId === c.personId && h.basis === c.basis && h.retry);
  });
  if (!pick) return null;
  const { score, ...ask } = pick;
  return ask;
}

export function tickFamilyInitiativeMonthly(S) {
  if (!S || S.gameOver || (S.player?.age ?? 0) < 18) return null;
  const period = (S.year || 0) * 12 + (S.month || 0);
  if (S.familyInitiativeLastPeriod === period) return null;
  const ask = buildFamilyAsk(S);
  if (!ask) return null;
  S.familyInitiativeLastPeriod = period;
  S.familyInitiativeLastAsk = { period, ...ask };
  S.familyInitiativeAskHistory = [...(S.familyInitiativeAskHistory || []), { period, personId: ask.personId, basis: ask.basis, want: ask.want, retry: !!ask.retry }].slice(-24);
  const asker = S.people?.[ask.personId]; if (asker?.rel) asker.rel.currentWant = ask.want;
  queueScene(S, {
    id: 'family_initiative_' + period,
    key: 'family_initiative',
    baseId: 'family_initiative',
    recurring: true,
    title: ask.name + ' asks something of you',
    text: ask.text,
    choices: [
      { label: 'Answer ' + ask.name + ' properly', effect: (st) => {
          const p = st.people?.[ask.personId];
          if (p?.rel && ask.memoryId) { const m = getMemories(p).find(x => x.id === ask.memoryId); if (m) m.familyInitiativeAnswered = true; }
          if (p?.rel) { p.rel.currentWant = null; p.rel.lastContactTurn = st.turn; p.rel.affection = Math.min(100, (p.rel.affection || 0) + 3); p.rel.resentment = Math.max(0, (p.rel.resentment || 0) - 5); }
          recordJournal(st, `You answered ${ask.name} properly instead of letting it sit.`, 'family');
        } },
      { label: 'Put it off', effect: (st) => {
          const p = st.people?.[ask.personId];
          const key = ask.personId + '|' + ask.basis;
          st.familyInitiativePutOffs = st.familyInitiativePutOffs || {};
          const count = (st.familyInitiativePutOffs[key] || 0) + 1;
          st.familyInitiativePutOffs[key] = count;
          if (count === 1) {
            /* Small cost, and the person tries once more. */
            if (p?.rel) { p.rel.resentment = Math.min(100, (p.rel.resentment || 0) + 4); p.rel.affection = Math.max(0, (p.rel.affection || 0) - 2); }
            recordJournal(st, `You put off answering ${ask.name}. It was noticed, and ${ask.name} will ask once more.`, 'family');
          } else {
            /* Second put-off: turns into resentment and stops asking.
               The memory is consumed so it cannot nag forever. */
            if (p?.rel) { p.rel.resentment = Math.min(100, (p.rel.resentment || 0) + 12); p.rel.affection = Math.max(0, (p.rel.affection || 0) - 5); p.rel.currentWant = null; }
            if (p?.rel && ask.memoryId) { const m = getMemories(p).find(x => x.id === ask.memoryId); if (m) m.familyInitiativeAnswered = true; }
            st.familyInitiativeSuppressed = [...new Set([...(st.familyInitiativeSuppressed || []), key])];
            st.familyInitiativeSuppressedAt = { ...(st.familyInitiativeSuppressedAt || {}), [key]: period };
            recordJournal(st, `You put off answering ${ask.name} again. ${ask.name} has stopped asking, and it has turned into resentment.`, 'family');
          }
        } },
    ],
  });
  return ask;
}
