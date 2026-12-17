/* Skip Ahead is a transient run mode, never save state: a WeakSet keyed by
   the life object, so nothing about "we are skipping" can be persisted,
   reloaded, or leak into a later normal month. Systems that carry
   player-facing deadlines (job tasks, recruiter offers) read this to
   protect those deadlines while months pass unseen. */
const skipping = new WeakSet();
const autoWorked = new WeakMap();

export function beginSkipAhead(S) {
  if (!S || typeof S !== 'object') return;
  skipping.add(S);
  autoWorked.set(S, 0);
}
export function endSkipAhead(S) {
  if (!S || typeof S !== 'object') return 0;
  const n = autoWorked.get(S) || 0;
  skipping.delete(S);
  autoWorked.delete(S);
  return n;
}
export function isSkipAhead(S) {
  return !!S && typeof S === 'object' && skipping.has(S);
}
export function noteSkipAutoWork(S) {
  if (!isSkipAhead(S)) return;
  autoWorked.set(S, (autoWorked.get(S) || 0) + 1);
}
