/* ============================================================================
   Weak-area slice A (2026-12-19) — choice depth, memory callbacks,
   repetition caps (choiceDepth.js)

   The audit (docs/WEAK-AREAS.md) measured the cheapness: 376 of 758
   labelled scene choice blocks had at most 2 choices, consequences often
   ended at the toast, and the same repeatable card could return every
   cooldown for a whole life (scene.maxPerLife was 99). This module holds
   the three shared rules that lift that, so no scene file invents its own:

   1. REPETITION CAPS. A repeatable event fires at most
      REPEATABLE_MAX_PER_LIFE times in one life (a scene may declare its
      own maxPerLife to override), however many cooldowns pass. And a
      category streak cap: when the last CATEGORY_STREAK_CAP resolved
      scenes were all the same category, another card of that category
      sits out — unless it is a recorded consequence (afterEvent /
      afterMajor / memoryKind), because a chain must be allowed to
      finish. The picker already deprioritised repeats; this is the hard
      floor under that soft ranking.

   2. NPC MEMORY CALLBACKS IN TEXT. When a scene names a person who holds
      a defining, favour or betrayal memory that the scene's own words do
      not already quote, one plain sentence is appended naming that
      memory and its year. The same memory is not callbacked again while
      it is still in the last MEMORY_CALLBACK_WINDOW resolved scenes, so
      the callback itself does not become the repeated template.

   3. Nothing here invents a fact: the callback quotes the recorded
      memory summary verbatim, and the caps read only sceneCounts and
      eventHistory, the records the engine already keeps.
   ========================================================================== */

import { getMemories } from './npcMemory.js';

export const REPEATABLE_MAX_PER_LIFE = 3;
export const CATEGORY_STREAK_CAP = 4;
export const MEMORY_CALLBACK_WINDOW = 8;

/* Memory kinds worth saying out loud when that person is on screen:
   the ones a real person would still be carrying into the room. */
export const CALLBACK_MEMORY_KINDS = [
  'broke_promise', 'kept_promise', 'betrayed', 'supported_crisis',
  'refused_help', 'helped_money', 'made_amends',
];

const CALLBACK_CATEGORIES = new Set([
  'family', 'friends', 'marriage', 'children', 'relationship', 'social',
]);

function isCausal(ev) {
  const g = ev?.gates || {};
  return !!(g.afterEvent || g.afterMajor || g.memoryKind);
}

/* Why this event must sit out for repetition, or null. Read by
   eventGatePasses; the reason is for tests and debugging, never shown. */
export function repetitionBlock(S, ev) {
  if (!S || !ev) return null;
  const seen = (S.sceneCounts || {})[ev.id] || 0;
  if (ev.repeatable) {
    const cap = Number.isFinite(ev.maxPerLife) ? ev.maxPerLife : REPEATABLE_MAX_PER_LIFE;
    if (seen >= cap) return `repeatable cap: ${ev.id} already fired ${seen} times this life (cap ${cap})`;
  }
  if (!isCausal(ev) && ev.category) {
    const recent = (S.eventHistory || []).slice(-CATEGORY_STREAK_CAP);
    /* eventHistory records carry no category; the engine stamps it on
       resolution (see prepareRandomLifeScene). Older saves without the
       stamp simply never trip the streak cap. */
    if (recent.length >= CATEGORY_STREAK_CAP
      && recent.every((r) => r && r.category === ev.category)) {
      return `category streak: last ${CATEGORY_STREAK_CAP} resolved scenes were all ${ev.category}`;
    }
  }
  return null;
}

/* The memory a named participant would bring into this scene, or null.
   participants: person records actually named in the built words.
   text: the built title + body + choice labels, so a scene that already
   quotes the memory is left alone. */
export function memoryCallbackFor(S, ev, scene, participants) {
  if (!S || !scene || !CALLBACK_CATEGORIES.has(ev?.category || scene.category)) return null;
  const said = [scene.title || '', scene.text || '',
    ...(scene.choices || []).map((c) => (typeof c.label === 'function' ? '' : c.label || ''))].join(' ');
  const recentCallbackIds = new Set(
    (S.eventHistory || []).slice(-MEMORY_CALLBACK_WINDOW)
      .map((r) => r && r.memoryCallbackId).filter(Boolean),
  );
  for (const person of participants || []) {
    if (!person?.alive || !person.firstName) continue;
    const mem = getMemories(person).find((m) => m && CALLBACK_MEMORY_KINDS.includes(m.kind)
      && m.summary && !said.includes(m.summary) && !recentCallbackIds.has(m.id));
    if (!mem) continue;
    const when = Number.isFinite(mem.year) && mem.year < S.year ? ` in ${mem.year}` : '';
    return {
      personId: person.id,
      memoryId: mem.id,
      line: `${person.firstName} has not forgotten${when}: "${mem.summary}"`,
    };
  }
  return null;
}
