/* One small way of drawing from a person's record, shared by friend asks
   and memory quotes (and, later, callbacks): read what is actually stored
   about this person instead of filling a template with their name. */
export function recordFacts(S, p) {
  const memories = p?.rel?.memories || [];
  const negative = memories.find(m => ['refused_help', 'broke_promise', 'betrayed', 'insulted', 'neglected'].includes(m.kind));
  return {
    memories,
    memory: negative || memories[memories.length - 1] || null,
    job: p?.career?.title && p.career.title !== 'Retired' ? p.career.title : null,
    city: p?.city || null,
    married: p?.maritalStatus === 'married' || (p?.spouseIds || []).length > 0,
    resentment: Number(p?.rel?.resentment) || 0,
    affection: Number(p?.rel?.affection) || 0,
  };
}
/* The words a memory is quoted in: its own recorded summary when it has
   one, the canned phrase only as a fallback. */
export function memoryQuote(memory, fallback = '') {
  const summary = String(memory?.summary || '').trim();
  return summary || fallback;
}
/* Why this friendship went quiet, from state, named in the line. */
export function driftCause(S, p) {
  const f = recordFacts(S, p);
  if (f.resentment >= 30) return `since things soured between you`;
  if (f.city && S.city && f.city !== S.city) return `since ${p.firstName} moved to ${f.city}`;
  if (f.married) return `since ${p.firstName} married and life filled up`;
  if (f.job) return `while ${p.firstName}'s work as a ${String(f.job).toLowerCase()} ate the weeks`;
  return `with nothing said on either side`;
}
/* What this friend actually wants, drawn from their record. */
export function friendAsk(S, p, span) {
  const f = recordFacts(S, p);
  const cause = driftCause(S, p);
  if (f.memory && f.resentment >= 30) return {
    want: 'an apology',
    title: `${p.firstName} has not forgotten`,
    text: `You have not caught up with ${p.fullName} in ${span}, ${cause}. ${p.firstName} wants an apology, or at least a proper talk, before anything else.`,
  };
  if (f.city && S.city && f.city !== S.city) return {
    want: 'a visit',
    title: `${p.firstName} in ${f.city}`,
    text: `You have not caught up with ${p.fullName} in ${span}, ${cause}. ${p.firstName} asks when you are next in ${f.city}, and whether you will make time then.`,
  };
  if (f.job) return {
    want: 'news of your life',
    title: `${p.firstName} asks how you are`,
    text: `You have not caught up with ${p.fullName} in ${span}, ${cause}. ${p.firstName} wants to hear what your life looks like now, not a summary of the silence.`,
  };
  return {
    want: 'a call',
    title: `${p.firstName} asks for a call`,
    text: `You have not caught up with ${p.fullName} in ${span}, ${cause}. ${p.firstName} asks for a call this week.`,
  };
}
