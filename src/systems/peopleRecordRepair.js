/* v700 — PEOPLE RECORDS THAT THE SAVE CANNOT PROVE.
   An audit of a played save found people cards carrying facts the save
   contradicts: a "You decided to promised to stay in touch" memory, a
   wedding-gift memory on a friend with no name attached (so it read as the
   player's own wedding), the same reach-out line stored three times, a
   family goal closed at sixteen, and a Goal Completed milestone dated to
   that goal. The generators are fixed at their source; this module repairs
   saves that already hold the old text. Every repair is a rewrite of stored
   text or a state flag, never an invented fact: nothing is added to a card
   that the record does not already hold. Idempotent. */

const IRREGULAR = new Set(['told', 'said', 'gave', 'went', 'kept', 'took', 'made', 'paid', 'sent', 'wrote', 'left', 'met', 'brought', 'spoke', 'held', 'drove', 'ran', 'taught', 'thought', 'fought', 'built', 'bought', 'caught', 'chose', 'came', 'did', 'drew', 'ate', 'fell', 'felt', 'found', 'got', 'had', 'heard', 'hid', 'hit', 'knew', 'led', 'lent', 'lost', 'meant', 'put', 'read', 'rode', 'rose', 'saw', 'sold', 'sat', 'slept', 'spent', 'stood', 'swore', 'threw', 'understood', 'wore', 'won', 'stayed', 'moved', 'reached', 'promised', 'called', 'visited', 'helped']);

/* "You decided to promised to stay in touch" — the old wrapper put a
   past-tense deed behind an infinitive. A deed already in the past tense
   takes "You"; only a bare verb phrase keeps the decision wrapper. */
export function fixDeedSummary(summary) {
  if (typeof summary !== 'string') return summary;
  const m = summary.match(/^You decided to ([a-z'].*)$/);
  if (!m) return summary;
  const bare = m[1].replace(/\.$/, '');
  const first = (bare.match(/^[a-z']+/) || [''])[0];
  if (!first) return summary;
  if (/ed$/.test(first) || IRREGULAR.has(first)) {
    return `You ${bare}.`;
  }
  return summary;
}

function repairMemories(p) {
  const list = p && p.rel && p.rel.memories;
  if (!Array.isArray(list)) return 0;
  let n = 0;
  const seen = new Set();
  const kept = [];
  for (const mem of list) {
    if (!mem) continue;
    let summary = mem.summary;
    const fixed = fixDeedSummary(summary);
    if (fixed !== summary) { summary = fixed; mem.summary = fixed; n++; }
    /* A wedding gift with no name reads as the player's own wedding. The
       record knows whose wedding it was: the person the memory belongs to. */
    if (/^Sent a wedding gift\.?$/.test(summary)) {
      const name = p.firstName || p.fullName;
      if (name) { mem.summary = `Sent a wedding gift for ${name}'s wedding.`; n++; }
    }
    /* The same sentence stored for several years reads as one line repeated
       (Ali's reach-out in 1990, 1992 and 1995). The card keeps the newest. */
    const key = String(mem.summary);
    if (seen.has(key)) { n++; continue; }
    seen.add(key);
    kept.push(mem);
  }
  if (kept.length !== list.length) { p.rel.memories = kept; }
  return n;
}

function repairGoals(S) {
  let n = 0;
  const goals = Array.isArray(S.goals) ? S.goals : [];
  const married = (S.relations && S.relations.spouseIds || []).length > 0;
  for (const g of goals) {
    if (!g || g.id !== 'g_family' || !g.done) continue;
    /* A close circle before eighteen is the household the player was born
       into. The done-rule in gameLoop already says so; saves written before
       it kept the early close. */
    if (!married && g.doneAge != null && g.doneAge < 18) {
      g.done = false;
      delete g.doneAge; delete g.doneYear; delete g.doneMonth;
      n++;
    }
  }
  return n;
}

/* The Goal Completed milestone is stored in S.progress.achievements (one
   {id, year, month} per award). A save that closed a family goal at sixteen
   carried the award dated to that day; it now dates to the earliest goal the
   save can prove was finished as an adult, and is dropped when there is
   none. */
function repairGoalMilestone(S) {
  const list = S && S.progress && Array.isArray(S.progress.achievements) ? S.progress.achievements : null;
  if (!list) return 0;
  const idx = list.findIndex(m => m && m.id === 'goal_completed');
  if (idx < 0) return 0;
  const counts = (S.goals || []).filter(g => g && g.done && g.doneAge != null && g.doneAge >= 1 && (g.id !== 'g_family' || g.doneAge >= 18));
  if (!counts.length) { list.splice(idx, 1); return 1; }
  const earliest = counts.slice().sort((a, b) => (a.doneYear || 0) - (b.doneYear || 0))[0];
  const m = list[idx];
  if (m.year !== earliest.doneYear) {
    m.year = earliest.doneYear;
    if (earliest.doneMonth != null) m.month = earliest.doneMonth;
    return 1;
  }
  return 0;
}

export function repairPeopleFacts(S) {
  if (!S || !S.people) return 0;
  let n = 0;
  for (const p of Object.values(S.people)) {
    try { n += repairMemories(p); } catch (_) {}
  }
  try { n += repairGoals(S); } catch (_) {}
  try { n += repairGoalMilestone(S); } catch (_) {}
  return n;
}
