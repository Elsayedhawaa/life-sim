/* Slice one: people with initiative, family only.
   Bounds: parents, siblings, spouse, children only. No friends, coworkers,
   neighbours or competitors; no new tab or screen; asks surface through the
   existing scene queue. Drawn only from records that already exist: person
   memories, resentment, last-contact turn, age and health on the record.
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
   remembered let-down, a visit or call after a favour or silence, help
   with papers from an ageing parent, help with a clinic trip or bills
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
    && ask.text.includes(ask.want) && !/aged \d|is \d+ now/.test(ask.text));
}
function candidatesFor(S, p) {
  const mems = getMemories(p).filter(m => !m.familyInitiativeAnswered);
  const betrayal = mems.find(m => BETRAYAL_MEMORY_KINDS.includes(m.kind));
  const favour = mems.find(m => FAVOUR_MEMORY_KINDS.includes(m.kind));
  const quiet = Math.max(0, (S.turn || 0) - Number(p.rel?.lastContactTurn ?? S.turn ?? 0));
  const resentment = Number(p.rel?.resentment || 0);
  const name = p.firstName || 'Someone in your family';
  const who = roleWord(p);
  const sameCity = !p.city || !S.city || p.city === S.city;
  const out = [];
  if (betrayal) {
    const want = BETRAYAL_WANT[betrayal.kind] || 'an apology';
    out.push({ score: 1000 + resentment, basis: 'memory:' + betrayal.kind, memoryId: betrayal.id, want, reason: betrayal.summary,
      text: `${name}, ${who}, has not forgotten it: ${betrayal.summary} What ${name} wants is ${want}, and asks whether that is coming or whether that is simply how things stand between you now.` });
  }
  if (favour) {
    const want = sameCity ? 'a visit this month' : 'a proper call this month';
    out.push({ score: 500, basis: 'memory:' + favour.kind, memoryId: favour.id, want, reason: favour.summary,
      text: `${name}, ${who}, still talks about it: ${favour.summary} ${name} wants ${want}, and asks you to name a day rather than leave it vague.` });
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
  if ((p.role === 'father' || p.role === 'mother') && Number(p.age) >= 65) {
    const want = 'your help writing down who to call and where the important papers are, in case of illness';
    out.push({ score: 150, basis: 'parent-papers', want, reason: 'ageing parent sorting papers before illness forces it',
      text: `${name}, ${who}, asks for ${want}. ${name} wants it done while it is still a calm conversation, not in a hospital corridor.` });
  }
  /* State-fact fallback (Elsayed ruling pending, unchanged in existence):
     the want is still concrete and drawn from health, savings or city
     on the record, never age in prose, never a visit asked of someone
     sharing the player's city and home life. */
  const health = Number(p.vitals?.health ?? 100);
  const savings = Number(p.career?.savingsLocal ?? Infinity);
  const income = Number(p.career?.monthlyIncomeNative ?? 0);
  let want, reason, text;
  if (health < 60) {
    want = 'your help getting to a clinic appointment';
    reason = 'health on the record is poor';
    text = `${name}, ${who}, has not been well and asks for ${want} this month, and for you to be there when the doctor explains what comes next.`;
  } else if (income > 0 && savings < income) {
    want = 'help covering the household bills this month';
    reason = 'savings on the record cover less than a month of income';
    text = `${name}, ${who}, is short this month and asks for ${want}, plainly, before the bills start arriving.`;
  } else if (!sameCity) {
    want = 'a proper call this month, not messages';
    reason = 'living in ' + p.city + ', away from you';
    text = `${name}, ${who}, living in ${p.city}, asks for ${want}, and wants to hear how your life is actually going.`;
  } else {
    want = 'your help with jobs around the house this month';
    reason = 'same city, family nearby, help asked directly';
    text = `${name}, ${who}, asks for ${want} — the heavy things that keep getting put off — and asks you to name a day.`;
  }
  out.push({ score: quiet + resentment, basis: 'state:' + p.role, want, reason, text });
  return out.map(c => ({ personId: p.id, name, role: p.role, ...c }));
}

export function buildFamilyAsk(S) {
  const family = familyPeople(S);
  if (!family.length) return null;
  const last = S.familyInitiativeLastAsk;
  const all = family.flatMap(p => candidatesFor(S, p))
    .sort((a, b) => b.score - a.score);
  /* Never the same person on the same basis twice in a row. */
  const pick = all.find(c => !(last && last.personId === c.personId && last.basis === c.basis)) || all[0];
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
          if (p?.rel) p.rel.resentment = Math.min(100, (p.rel.resentment || 0) + 4);
          recordJournal(st, `You put off answering ${ask.name}. It was noticed.`, 'family');
        } },
    ],
  });
  return ask;
}
