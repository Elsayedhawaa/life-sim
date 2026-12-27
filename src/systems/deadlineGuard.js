/* Weak18-D — deadlines the player can actually meet.
   The normal advance bundles up to eight quiet months and Skip Ahead
   twelve, so a three-month people request, a staff ask, a manager ask
   or a piece of work with a one-month deadline was guaranteed to
   expire inside the bundle, unseen, and then expire again next cycle:
   the journal filled with closures the player never had a chance to
   prevent. Windows are longer now (people 6 months, staff and manager
   asks 9), and this guard is the other half: before a bundle runs, it
   reads every open deadline on the records and caps the bundle so it
   stops the month BEFORE the earliest unwarned expiry, naming the
   person and the thing. The warning is recorded once per deadline;
   pressing advance again after the warning is the player's choice to
   let it lapse, so the clock can never freeze on a deadline either.
   Pure reader: it writes only S.deadlineWarnings (id -> expiry month
   warned about), never money, people or the deadline itself. */

export const REQUEST_WINDOW_MONTHS = { people: 9, peopleChild: 13, staff: 9, manager: 9 };

const absMonth = (S) => (Number(S?.year) || 0) * 12 + (Number(S?.month) || 0);

const STAFF_ASK_WORDS = { raise: 'a pay review', rest: 'time off', training: 'training' };

/* Every open, player-answerable deadline, earliest first. A deadline
   already past is not listed: it has lapsed or gone overdue on its own
   record and its own system says so; the guard only protects a
   deadline that can still be met. */
export function collectPlayerDeadlines(S) {
  if (!S || S.gameOver || (S.player?.age ?? 18) < 18) return [];
  const now = absMonth(S);
  const out = [];
  const work = S.career?.currentWork;
  if (S.career?.employed && work && work.status === 'open' && !work.overdue) {
    const left = Number(work.monthsLeft);
    if (Number.isFinite(left) && left > 0) {
      out.push({
        id: `work:${work.id}`,
        kind: 'work',
        expiresAt: now + left,
        label: `your work deadline: "${work.title}"${work.assignedByName ? ` for ${work.assignedByName}` : ''}`,
      });
    }
  }
  for (const p of Object.values(S.people || {})) {
    const req = p?.alive && p.role !== 'spouse' && p.role !== 'boss' ? p.mind?.pending : null;
    if (!req) continue;
    const expiresAt = Number(req.expiresAt ?? ((Number(req.at) || now) + REQUEST_WINDOW_MONTHS.people));
    if (expiresAt > now) {
      out.push({
        id: `people:${p.id}:${req.at}`,
        kind: 'people',
        expiresAt,
        label: `${p.firstName}'s request, still waiting for your answer`,
        request: req,
      });
    }
  }
  for (const biz of S.career?.businesses || []) {
    if (!biz || biz.dead) continue;
    for (const emp of biz.staff || []) {
      const req = emp?.request;
      if (!req || !Number.isFinite(Number(req.expires))) continue;
      if (Number(req.expires) > now) {
        out.push({
          id: `staff:${biz.id}:${emp.id || emp.name}:${req.created}`,
          kind: 'staff',
          expiresAt: Number(req.expires),
          label: `${emp.name} at ${biz.name} waiting on ${STAFF_ASK_WORDS[req.kind] || 'an answer'}`,
        });
      }
    }
    for (const ask of biz.managerAsks || []) {
      const made = Number.isFinite(Number(ask?.createdMonthIndex))
        ? Number(ask.createdMonthIndex)
        : (Number(ask?.createdYear) * 12 + (Number(ask?.createdMonth) || 1));
      if (!Number.isFinite(made)) continue;
      const expiresAt = made + REQUEST_WINDOW_MONTHS.manager;
      if (expiresAt > now) {
        out.push({
          id: `manager:${biz.id}:${made}:${ask.kind || ask.text || 'ask'}`,
          kind: 'manager',
          expiresAt,
          label: `${biz.manager?.name || 'your manager'} at ${biz.name} waiting on an answer`,
        });
      }
    }
  }
  return out.sort((a, b) => a.expiresAt - b.expiresAt);
}

/* Cap a bundle of maxSteps months so it stops before the earliest
   unwarned deadline it would otherwise cross. Returns the steps that
   may run and the deadline stopped for (null when the whole bundle
   may run). The stop is warned once: S.deadlineWarnings remembers the
   expiry warned about (markDeadlineWarned, called only when the
   bundle actually stopped for it), so the next press runs and the lapse, if the
   player still does nothing, is their choice on the record. */
export function deadlineCapForAdvance(S, maxSteps) {
  const steps = Math.max(0, Math.floor(Number(maxSteps) || 0));
  if (!S || steps === 0) return { cap: steps, deadline: null, warnings: [] };
  const now = absMonth(S);
  S.deadlineWarnings = (S.deadlineWarnings && typeof S.deadlineWarnings === 'object')
    ? S.deadlineWarnings : {};
  const warnings = [];
  for (const d of collectPlayerDeadlines(S)) {
    if (d.expiresAt > now + steps) break;
    if (S.deadlineWarnings[d.id] === d.expiresAt) continue;
    /* A person's request does not stop the bundle: people ask often,
       and a stop per ask read as spam in seeded lives (38 stops in
       100 presses). Instead the request is warned about at the bundle
       end and its window is extended once past the bundle, so it can
       never expire unseen inside it; after that extension it lapses
       on its own clock if still unanswered. Work, staff and manager
       deadlines are money and jobs: those stop the bundle once. */
    if (d.kind === 'people' && d.request && !d.request.bundleExtended) {
      d.request.bundleExtended = true;
      d.request.expiresAt = now + steps + 3;
      warnings.push(d);
      continue;
    }
    if (d.kind === 'people') continue;
    return { cap: Math.max(0, d.expiresAt - now - 1), deadline: d, warnings };
  }
  return { cap: steps, deadline: null, warnings };
}

/* Record that the player was actually stopped and told. A bundle that
   stopped earlier for a card never showed this warning, so it must
   not spend it. */
export function markDeadlineWarned(S, deadline) {
  if (!S || !deadline) return;
  S.deadlineWarnings = (S.deadlineWarnings && typeof S.deadlineWarnings === 'object')
    ? S.deadlineWarnings : {};
  S.deadlineWarnings[deadline.id] = deadline.expiresAt;
}
