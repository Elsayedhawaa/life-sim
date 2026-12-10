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

/* Build this month's ask, or null when there is no living family.
   Priority: a remembered let-down, a remembered favour, resentment,
   silence since last contact, an ageing parent, then the plainest real
   state fact available (age and role) so a month with family never passes
   with nothing asked and nothing generic is ever said. */
export function buildFamilyAsk(S) {
  const family = familyPeople(S);
  if (!family.length) return null;
  const scored = family.map(p => {
    const mems = getMemories(p);
    const betrayal = mems.find(m => BETRAYAL_MEMORY_KINDS.includes(m.kind));
    const favour = mems.find(m => FAVOUR_MEMORY_KINDS.includes(m.kind));
    const quiet = Math.max(0, (S.turn || 0) - Number(p.rel?.lastContactTurn ?? S.turn ?? 0));
    const resentment = Number(p.rel?.resentment || 0);
    let score = quiet + resentment;
    if (betrayal) score += 1000;
    if (favour) score += 500;
    if ((p.role === 'father' || p.role === 'mother') && Number(p.age) >= 65) score += 100;
    return { p, betrayal, favour, quiet, resentment, score };
  }).sort((a, b) => b.score - a.score);
  const { p, betrayal, favour, quiet, resentment } = scored[0];
  const name = p.firstName || 'Someone in your family';
  const who = roleWord(p);
  let text, basis;
  if (betrayal) {
    basis = 'memory:' + betrayal.kind;
    text = `${name}, ${who}, has not forgotten it: ${betrayal.summary} ${name} asks you plainly whether you are going to put it right, or whether that is simply how things stand between you now.`;
  } else if (favour) {
    basis = 'memory:' + favour.kind;
    text = `${name}, ${who}, still talks about it: ${favour.summary} ${name} asks if you will come by this month, while there is still something good to build on.`;
  } else if (resentment >= 40) {
    basis = 'resentment:' + resentment;
    text = `${name}, ${who}, has been carrying resentment toward you for a long time, and this month ${name} finally says so out loud and asks what you intend to do about it.`;
  } else if (quiet >= 3) {
    basis = 'quiet:' + quiet;
    text = `${name}, ${who}, points out that it has been ${quiet} months since you last spoke, and asks whether you are avoiding the family or simply too busy to call.`;
  } else if ((p.role === 'father' || p.role === 'mother') && Number(p.age) >= 65) {
    basis = 'parent-age:' + p.age;
    text = `${name}, ${who}, is ${p.age} now and asks you to come and talk through what happens as ${name} gets older, before it becomes urgent.`;
  } else {
    basis = 'state:' + p.role + ':' + p.age;
    text = `${name}, ${who}, aged ${p.age}, asks to see you this month and hear how your life is actually going, not the short version.`;
  }
  return { personId: p.id, name, role: p.role, basis, text };
}

export function tickFamilyInitiativeMonthly(S) {
  if (!S || S.gameOver || (S.player?.age ?? 0) < 18) return null;
  const period = (S.year || 0) * 12 + (S.month || 0);
  if (S.familyInitiativeLastPeriod === period) return null;
  const ask = buildFamilyAsk(S);
  if (!ask) return null;
  S.familyInitiativeLastPeriod = period;
  S.familyInitiativeLastAsk = { period, ...ask };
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
          if (p?.rel) { p.rel.lastContactTurn = st.turn; p.rel.affection = Math.min(100, (p.rel.affection || 0) + 3); p.rel.resentment = Math.max(0, (p.rel.resentment || 0) - 5); }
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
