/* v391 HARD LIFE, workplace set: credit taken, wages withheld, harassment, favouritism.
   DESIGN CALLS (mine, none is sourced law):
   - Triggers read the recorded job (performance, pay, a named boss). No dice decides whether it happens.
   - Outcomes of speaking up depend on your recorded performance (75+ or 60+), never on a random roll.
   - The wage dispute reuses the existing documented-loss claim path, so a claim only exists with an amount on record.
   - No complaint body, deadline or legal duty is named. HR "writes it down" and nothing more is promised.
   - Timers play out in tickWorkplaceHard: yearly effort drop after silence, dread after harassment, late pay arriving.
   - Everything is switched off by the "Hard life events" setting. Repeat: once per 6 years, diary lines capped at 2. */
import { clamp } from '../core/rng.js';
import { recordJournalCapped, walletMove } from '../core/schema.js';
import { recordCivilLoss } from '../systems/civilClaims.js';
import { recordJobEnd } from '../systems/deedRecords.js';
import { rememberDeed } from '../systems/soulEngine.js';
import { formatMoney } from './countries.js';

const nowM = S => S.year * 12 + S.month;
function addTimer(st, t) { st.hardLife ??= { timers: [] }; st.hardLife.timers.push({ from: nowM(st), ...t }); }
const perf = S => Number(S.career?.job?.performance) || 0;
function bump(st, d) { if (st.career?.job) st.career.job.performance = clamp((Number(st.career.job.performance) || 0) + d); }
function stress(st, d) { st.player.vitals.stress = clamp(st.player.vitals.stress + d); }

export function tickWorkplaceHard(S) {
  const list = S.hardLife?.timers; if (!list?.length) return;
  const now = nowM(S), keep = [];
  for (const t of list) {
    const age = now - t.from;
    if (t.kind === 'silent_year') {
      if (age >= 12) { bump(S, -6); recordJournalCapped(S, 'hard_silent_year', ['A year of saying nothing. Nothing about your role changed.'], 'career', 2); } else keep.push(t);
    } else if (t.kind === 'dread') {
      if (age >= 1 && age <= t.months) stress(S, 1);
      if (age < t.months) keep.push(t); else recordJournalCapped(S, 'hard_dread_end', ['Going in on Monday got easier. You still sit where you can see the door.'], 'career', 2);
    } else if (t.kind === 'late_pay') {
      if (age >= 3) { walletMove(S, t.amount, 'Late pay received', 'career'); recordJournalCapped(S, 'hard_late_pay', [`The late pay finally came, ${formatMoney(t.amount, S.country)}, three months after it was due. No explanation came with it.`], 'career', 2); } else keep.push(t);
    } else keep.push(t);
  }
  S.hardLife.timers = keep;
}

const gate = { minAge: 20, hardLife: true, hasJob: true, requiredPeople: ['boss'] };
export const EVENTS_WORKPLACE_HARD = [
  {
    id: 'ev_hard_credit_theft', category: 'career', repeatable: true, cooldownYears: 6,
    gates: { ...gate, minJobPerformance: 55 },
    build(S, ctx) {
      const boss = ctx.boss.firstName;
      return {
        key: 'ev_hard_credit_theft', category: 'career', title: 'Whose Work Was That?',
        text: `You spent six weeks on the report. In Monday's meeting ${boss} presents it to the directors as ${boss}'s own work, and says "we" only when it is time to thank the team. Afterwards a colleague catches your eye and looks away.`,
        choices: [
          { label: `Ask ${boss} for a straight answer`, effect(st) {
            const strong = perf(st) >= 75;
            if (strong) { rememberDeed(st, ctx.boss, 'stepped_up', `You asked ${boss} plainly about the report.`, { respect: 3 }); stress(st, -2); }
            else { rememberDeed(st, ctx.boss, 'insulted', `You questioned ${boss} in front of the directors.`, { respect: -3, resentment: 4 }); stress(st, 6); }
            recordJournalCapped(st, 'hard_credit', [strong ? `${boss} took the credit for your report. You asked ${boss} about it and your name was on the next report.` : `${boss} took the credit for your report. You asked ${boss} about it. It was called a team effort, and things between you cooled.`, `Another report credited to ${boss}. You asked again.`], 'career', 2);
          } },
          { label: 'Write down what you did and when, and start looking elsewhere', effect(st) {
            bump(st, -2); stress(st, 2);
            recordJournalCapped(st, 'hard_credit', [`${boss} took the credit for your report. You wrote down your part with dates and started looking for another job.`, `More work credited to ${boss}. You updated your notes.`], 'career', 2);
          } },
          { label: 'Say nothing and keep your head down', effect(st) {
            bump(st, -3); stress(st, 8); st.player.vitals.happiness = clamp(st.player.vitals.happiness - 4);
            addTimer(st, { kind: 'silent_year' });
            recordJournalCapped(st, 'hard_credit', [`${boss} took the credit for your report. You said nothing.`, `Another report credited to ${boss}. You said nothing again.`], 'career', 2);
          } },
        ],
      };
    },
  },
  {
    id: 'ev_hard_wage_theft', category: 'career', repeatable: true, cooldownYears: 6,
    gates: { minAge: 18, hardLife: true, hasJob: true, familyPost: false },
    build(S) {
      const amount = Math.max(1, Math.round(Number(S.career?.job?.monthlyGross) || 0));
      const employer = String(S.career?.job?.employer || 'your employer');
      return {
        key: 'ev_hard_wage_theft', category: 'career', title: 'The Pay That Did Not Arrive',
        text: `Payday comes and goes. Nothing lands in your account, and the office says "next week" in the same voice as last time. A month's pay is owed, ${formatMoney(amount, S.country)} before tax, and you have the payslips to show it.`,
        choices: [
          { label: 'Keep working and wait', effect(st) {
            stress(st, 8); addTimer(st, { kind: 'late_pay', amount });
            recordJournalCapped(st, 'hard_wage', [`${employer} did not pay you on time. You kept working and waited.`, `Pay was late again at ${employer}. You waited again.`], 'career', 2);
          } },
          { label: 'Keep the payslips and open a claim', effect(st) {
            const loss = recordCivilLoss(st, 'unpaid_wages', amount, employer, { frozenLocal: amount, defendantName: employer });
            if (loss) loss.evidence = { kind: 'payslips', model: 'amount owed only; no award beyond the unpaid pay' };
            stress(st, 5);
            recordJournalCapped(st, 'hard_wage', [`${employer} did not pay a month's wages (${formatMoney(amount, st.country)} before tax). You kept your payslips. A claim can be filed from the Courts tab.`, `Wages withheld again at ${employer}. The payslips are in the folder.`], 'career', 2);
          } },
          { label: 'Leave and take the claim with you', effect(st) {
            const loss = recordCivilLoss(st, 'unpaid_wages', amount, employer, { frozenLocal: amount, defendantName: employer });
            if (loss) loss.evidence = { kind: 'payslips', model: 'amount owed only; no award beyond the unpaid pay' };
            recordJobEnd(st, 'unpaid_wages');
            st.career.job = null; st.career.employed = false; st.career.unemployedMonths = 0; stress(st, 10);
            recordJournalCapped(st, 'hard_wage', [`${employer} did not pay a month's wages (${formatMoney(amount, st.country)} before tax). You left and kept the payslips. The money stays owed.`, `You left ${employer} again over unpaid wages.`], 'career', 2);
          } },
        ],
      };
    },
  },
  {
    id: 'ev_hard_harassment', category: 'career', repeatable: true, cooldownYears: 6,
    gates: { ...gate },
    build(S, ctx) {
      const boss = ctx.boss.firstName;
      return {
        key: 'ev_hard_harassment', category: 'career', title: 'Not a Joke Anymore',
        text: `${boss} has started making remarks about you in front of the team. Then come messages late at night that you do not answer. Everyone laughs a little too quickly, and nobody says anything to ${boss}. You are the one dreading Monday.`,
        choices: [
          { label: 'Report it to HR or the owner', effect(st) {
            /* v392 DESIGN CALL (mine, tuning): a report is heard when there is evidence kept (messages and dates written down, here or in an earlier case) or when your standing is strong (75+). A weak performer who documented it is still heard. Firm size is not recorded for the life's job, so it is not used. */
            const documented = !!st.hardLife?.harassRecords;
            const heard = documented || perf(st) >= 75;
            if (heard) { rememberDeed(st, ctx.boss, 'insulted', `You reported ${boss}.`, { respect: -8, resentment: 10 }); stress(st, 3); }
            else { stress(st, 8); }
            recordJournalCapped(st, 'hard_harass', [heard ? `${boss} kept making remarks and sending late messages. You reported it. It was written down and ${boss} was spoken to. The messages stopped.` : `${boss} kept making remarks and sending late messages. You reported it with nothing written down. It was noted and nothing changed.`, `Another report about ${boss}.`], 'career', 2);
          } },
          { label: 'Ask to move to another team, or start looking', effect(st) {
            bump(st, -3); stress(st, -3);
            recordJournalCapped(st, 'hard_harass', [`${boss} kept making remarks and sending late messages. You asked to move teams, and it cost you some standing.`, `You moved away from ${boss} again.`], 'career', 2);
          } },
          { label: 'Put up with it and keep records', effect(st) {
            st.player.vitals.health = clamp(st.player.vitals.health - 2); stress(st, 10); addTimer(st, { kind: 'dread', months: 12 }); st.hardLife.harassRecords = true;
            recordJournalCapped(st, 'hard_harass', [`${boss} kept making remarks and sending late messages. You kept every message and told no one.`, `${boss} again. You kept the messages.`], 'career', 2);
          } },
          { label: 'Write it all down with dates, then report it', effect(st) {
            st.hardLife ??= { timers: [] }; st.hardLife.harassRecords = true; stress(st, 5);
            rememberDeed(st, ctx.boss, 'insulted', `You reported ${boss} with the messages and dates.`, { respect: -6, resentment: 8 });
            recordJournalCapped(st, 'hard_harass', [`${boss} kept making remarks and sending late messages. You wrote down the dates, kept the messages and reported it. It was taken seriously and ${boss} was spoken to.`, `You reported ${boss} again, with the messages.`], 'career', 2);
          } },
        ],
      };
    },
  },
  {
    id: 'ev_hard_favouritism', category: 'career', repeatable: true, cooldownYears: 6,
    gates: { ...gate, minAge: 24, minJobPerformance: 60 },
    build(S, ctx) {
      const boss = ctx.boss.firstName;
      return {
        key: 'ev_hard_favouritism', category: 'career', title: 'Passed Over',
        text: `This morning ${boss} announces a new team lead, someone ${boss} has known for years. Your recent reviews have been good. Nobody asked you.`,
        choices: [
          { label: `Ask ${boss} why`, effect(st) {
            const strong = perf(st) >= 75;
            if (strong) rememberDeed(st, ctx.boss, 'stepped_up', 'You asked about the promotion directly.', { respect: 2 });
            stress(st, strong ? 2 : 6);
            recordJournalCapped(st, 'hard_fav', [strong ? `You were passed over for team lead. You asked ${boss} why. ${boss} said "next round", and meant something by it.` : `You were passed over for team lead. You asked ${boss} why and got a vague answer.`, `Passed over again. You asked again.`], 'career', 2);
          } },
          { label: 'Start applying elsewhere', effect(st) {
            stress(st, -3); bump(st, -2);
            recordJournalCapped(st, 'hard_fav', [`You were passed over for team lead. You updated your CV that night.`, `Passed over again. You went back to the job boards.`], 'career', 2);
          } },
          { label: 'Keep your head down', effect(st) {
            stress(st, 6); addTimer(st, { kind: 'silent_year' });
            recordJournalCapped(st, 'hard_fav', [`You were passed over for team lead. You said nothing and kept working.`, `Passed over again. You said nothing.`], 'career', 2);
          } },
        ],
      };
    },
  },
];
