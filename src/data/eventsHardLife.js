/* v389 slice 1, HARD LIFE: things done to you. Burglary and mugging.
   DESIGN CALLS (mine, disclosed to the parent, none is sourced law):
   - Triggers read recorded state only. Burglary needs a home you rent or own, cash worth at least one
     month of standard rent on hand, and no lock upgrade already done. Mugging needs adulthood plus cash on hand
     and no car (you travel on foot or public transport). No area or crime-rate data exists in the game, so none is claimed.
   - Loss is a share of cash on hand (15%, capped at two months of standard rent). The share is a game balance choice.
   - No police outcome is invented: a report is "on file", nothing is recovered, no statute or deadline is stated.
   - Insurance is not claimed to cover theft: no policy in the game says so.
   - Everything is switched off by the "Hard life events" setting (S.prefs.hardLifeEvents, default on).
   - Repeat control: once per 8 years each, and the journal lines are capped at 2 per life. */
import { clamp } from '../core/rng.js';
import { recordJournalCapped, recordJournal, walletMove } from '../core/schema.js';
import { getCountry, formatMoney, aboutMoney } from './countries.js';
import { eraLocalCost } from './economy.js';

export function standardRentLocal(S) {
  return Math.round(eraLocalCost(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year));
}
export function hardLifeLoss(S) {
  const cash = Math.max(0, Number(S.money?.cash) || 0);
  return Math.round(Math.min(cash * 0.15, standardRentLocal(S) * 2));
}
function hurt(st, vital, amount) { st.player.vitals[vital] = clamp((Number(st.player.vitals[vital]) || 0) + amount); }

/* EXPOSURE (v390 design call, mine). Scores 0..1, higher means more exposed. They are READ from state that already
   changes slowly (home, cash, car, health, age, arrears, record), never stored, never random. Nothing here is real
   crime data: "area" is a proxy from the rent you pay against the country's standard rent, and is disclosed as such.
   Each event reads 2 to 4 of them. The top contributor becomes the one-line reason shown after the event. */
export function exposureOf(S) {
  const std = Math.max(1, standardRentLocal(S));
  const rent = Number(S.housing?.monthlyRent) || 0;
  const owner = (S.housing?.properties || []).length > 0 || S.housing?.mode === 'owned';
  const ratio = rent / std;
  const area = owner ? 0.2 : Math.max(0.2, Math.min(0.7, 1.0 - ratio * 0.5));
  const cash = Math.max(0, Number(S.money?.cash) || 0);
  const wealth = Math.min(1, cash / (std * 6)) * 0.8 + ((S.cars || []).length ? 0.2 : 0);
  const arrears = Math.max(0, Number(S.housing?.playerLease?.rentArrears) || 0);
  const debt = arrears > 0 ? 0.6 : (Number(S.money?.cash) < 0 ? 0.5 : 0);
  const onFoot = (S.cars || []).length === 0 ? 0.5 : 0.1;
  const age = Number(S.player?.age) || 30, health = Number(S.player?.vitals?.health) || 60;
  const vuln = (age < 22 || age > 65 ? 0.5 : 0.1) + (health < 50 ? 0.2 : 0);
  return { area, wealth, debt, habits: onFoot, vuln, legal: S.legal?.criminalRecord ? 0.5 : 0 };
}
const BURGLARY_W = { area: 0.4, wealth: 0.4, debt: 0.2 };
const MUGGING_W = { habits: 0.4, area: 0.3, wealth: 0.2, vuln: 0.1 };
export function exposureFor(S, kind) {
  const w = kind === 'burglary' ? BURGLARY_W : MUGGING_W, e = exposureOf(S);
  let sum = 0, top = null, topv = -1;
  for (const [k, wt] of Object.entries(w)) { const v = e[k] * wt; sum += v; if (v > topv) { topv = v; top = k; } }
  if(kind==='burglary'&&(S.housing?.staff||[]).some(x=>['guard','security'].includes(x.roleKey)&&(!x.homeId||x.homeId===S.housing.currentHomeId||x.homeId===S.housing.currentHomeUnitId)))sum*=0.45;
  return { score: sum, top };
}
export const EXPOSURE_MIN = { burglary: 0.2, mugging: 0.6 }; /* tuning, v391: burglary loosened and the family home counts, robbery tightened so the two are not 20-to-1 */
const REASONS = {
  burglary: {
    area: ['The lock on that door was the landlord\'s cheapest.', 'The building has a door anyone can lean on.'],
    wealth: ['You had been keeping cash at home for weeks.', 'There was more cash in that flat than you would have left out if you had thought about it.'],
    debt: ['You had been scraping to cover rent, and it showed in how you kept things.', 'Money was tight enough that you kept it close, and close was in a drawer.'],
  },
  mugging: {
    habits: ['You were on foot, and it was late.', 'You take the same walk home most nights, and someone noticed.'],
    area: ['It was not a street you felt easy on.', 'The street was quiet and badly lit.'],
    wealth: ['You were carrying more than usual.', 'Your pockets were fuller than most nights.'],
    vuln: ['You were tired and not walking fast.', 'You looked like someone who would not run.'],
  },
};
/* the cause is the top contributor, but any cause within half of it can be named, picked by the date, so the same line does not repeat */
export function exposureReason(S, kind) {
  const w = kind === 'burglary' ? BURGLARY_W : MUGGING_W, e = exposureOf(S);
  const parts = Object.entries(w).map(([k, wt]) => [k, e[k] * wt]).sort((x, y) => y[1] - x[1]);
  const near = parts.filter(([, v]) => v >= parts[0][1] * 0.5 && v > 0);
  const pick = near[((S.year * 12 + S.month) + (S.turn || 0)) % near.length] || parts[0];
  const lines = REASONS[kind][pick[0]] || []; return lines[((S.year + (S.turn || 0)) >> 1) % lines.length] || '';
}

/* v391 AFTERMATH (design calls, mine, tuning not law): a choice can leave a timer that plays out over months.
   S.hardLife.timers = [{kind, from, months, ...}] in calendar months. tickHardLife runs once a month. */
const nowM = S => S.year * 12 + S.month;
function addTimer(st, t) { st.hardLife ??= { timers: [] }; st.hardLife.timers.push({ from: nowM(st), ...t }); }
export function tickHardLife(S) {
  const list = S.hardLife?.timers; if (!list?.length) return;
  const now = nowM(S), keep = [];
  for (const t of list) {
    const age = now - t.from;
    if (t.kind === 'fear_tail') {            /* extra stress for a few months after saying nothing */
      if (age >= 1 && age <= t.months) S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
      if (age === 1) recordJournalCapped(S, 'hard_fear_lock', ['You lock the door twice now, and check it once more.'], 'life', 2);
      if (age < t.months) keep.push(t); else recordJournalCapped(S, 'hard_fear_end', ['It has been a while since the break-in. You sleep through most nights again.'], 'life', 2);
    } else if (t.kind === 'report_letter') {
      if (age >= 2) recordJournalCapped(S, 'hard_report_letter', [`A letter about the ${t.what} report came. It held a reference number and nothing more.`], 'life', 2); else keep.push(t);
    } else if (t.kind === 'taxi_home') {      /* paid rides instead of walking, for a year */
      if (age >= 1 && age <= t.months && S.money.cash >= t.cost) walletMove(S, -t.cost, 'Taxi home', 'general');
      if (age < t.months) keep.push(t); else { S.safety ??= {}; S.safety.taxiUntil = 0; recordJournalCapped(S, 'hard_taxi_end', [`You went back to walking home. A year of taxis had cost about ${aboutMoney(t.cost * t.months, S.country)}.`], 'life', 2); }
    } else if (t.kind === 'counseling_eases') {
      if (age >= 3) { S.player.vitals.stress = clamp(S.player.vitals.stress - 4); recordJournalCapped(S, 'hard_counsel_end', ['The talking help helped. The street still feels different, but you walk it.'], 'life', 2); } else keep.push(t);
    } else if (t.kind === 'rest_tail') {
      if (age >= 1 && age <= t.months) S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
      if (age < t.months) keep.push(t); else recordJournalCapped(S, 'hard_rest_end', ['The nerves from that night wore off slowly. You still take another route.'], 'life', 2);
    } else keep.push(t);
  }
  S.hardLife.timers = keep;
}
function reasonOnTop(S, kind) { return exposureFor(S, kind).top; }

export const EVENTS_HARD_LIFE = [
  {
    id: 'ev_hard_burglary', category: 'life', repeatable: true, cooldownYears: 8,
    gates: { minAge: 18, hardLife: true, housingModes: ['rent', 'owned', 'parents'], cashRentMonths: 0.3, locksUpgraded: false, exposure: 'burglary' },
    build(S) {
      const loss = hardLifeLoss(S);
      const cost = Math.round(standardRentLocal(S) * 0.1);
      const top = reasonOnTop(S, 'burglary'), renting = S.housing?.mode === 'rent';
      const opening = top === 'wealth'
        ? `You come home and the door is open a hand's width. The drawer where you kept cash is on the floor, and ${formatMoney(loss, S.country)} is gone.`
        : top === 'debt'
          ? `You come home to a forced door. Whoever it was went straight for the places people hide money, and took ${formatMoney(loss, S.country)}. You had been counting every note lately, and now you have fewer to count.`
          : `You come home and the lock is hanging off the frame. Drawers are pulled out and ${formatMoney(loss, S.country)} in cash is gone.`;
      const parentsHome = S.housing?.mode === 'parents';
      const who = renting ? 'The lock was the landlord\'s, so who pays for a better one is a question.' : parentsHome ? 'It is your parents\' door, and they are shaken too.' : 'The lock was yours, and so is the bill.';
      return {
        key: 'ev_hard_burglary', category: 'life', title: 'Someone Was in Your Home',
        text: `${opening} Nothing else is smashed, which is somehow worse: it means they knew what they wanted. ${who}`,
        choices: [
          { label: 'Report it to the police and keep the reference', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); hurt(st, 'stress', 6);
            addTimer(st, { kind: 'report_letter', what: 'break-in' });
            recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You reported it. The report is on file and nothing has come back.`, `A second break-in. ${formatMoney(loss, st.country)} gone. You reported it again.`], 'life', 2); recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2);
          } },
          { label: `Fit a better lock (${formatMoney(cost, S.country)})`, available: () => S.money.cash >= cost + loss, lockReason: () => `You need ${formatMoney(cost + loss, S.country)} in cash: the stolen cash and the new lock. You have ${formatMoney(S.money.cash, S.country)}`, effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); walletMove(st, -cost, 'New door lock', 'general');
            st.safety ??= {}; st.safety.locksUpgradedAt = st.year; hurt(st, 'stress', 5);
            recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You paid ${formatMoney(cost, st.country)} for a better lock.`, `Another break-in. ${formatMoney(loss, st.country)} gone. You changed the lock again.`], 'life', 2); recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2);
          } },
          ...(renting ? [{ label: 'Ask the landlord to pay for the lock', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general');
            const arrears = Math.max(0, Number(st.housing?.playerLease?.rentArrears) || 0);
            if (arrears > 0) { hurt(st, 'stress', 10); recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You asked the landlord to pay for the lock. He answered by bringing up the rent you owe.`, `Another break-in. The landlord did not budge.`], 'life', 2); }
            else { st.safety ??= {}; st.safety.locksUpgradedAt = st.year; hurt(st, 'stress', 4); recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. Your rent is paid up, so the landlord fitted a better lock at his own cost.`, `Another break-in. The landlord changed the lock again.`], 'life', 2); }
            recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2);
          } }] : []),
          { label: 'Say nothing and tidy up', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); hurt(st, 'stress', 12); hurt(st, 'happiness', -4);
            addTimer(st, { kind: 'fear_tail', months: 6 });
            recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You did not report it.`, `Another break-in. You told no one.`], 'life', 2); recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2);
          } },
        ],
      };
    },
  },
  {
    id: 'ev_hard_mugging', category: 'life', repeatable: true, cooldownYears: 12,
    gates: { minAge: 16, hardLife: true, hasCar: false, cashRentMonths: 0.25, exposure: 'mugging', travelSafe: true },
    build(S) {
      const loss = hardLifeLoss(S);
      const bill = Math.round(standardRentLocal(S) * 0.08);
      const fee = Math.round(standardRentLocal(S) * 0.25);
      const taxi = Math.max(1, Math.round(standardRentLocal(S) * 0.04));
      const top = reasonOnTop(S, 'mugging');
      const opening = top === 'habits'
        ? `It is late and you are on foot. At the corner by the shuttered shop, two men block your way and one pushes you against the wall.`
        : top === 'vuln'
          ? `You are walking slower than you used to, and they see it. Two men step in front of you and one takes hold of your arm.`
          : `Two men block your way on a street you do not usually take, and one pushes you against the wall.`;
      return {
        key: 'ev_hard_mugging', category: 'life', title: 'Stopped on the Street',
        text: `${opening} They take ${formatMoney(loss, S.country)} from your pockets and leave you shaken and bruised. It takes a few minutes for your hands to stop shaking.`,
        choices: [
          { label: 'Report it and get checked over', available: () => S.money.cash >= bill + loss, lockReason: () => `You need ${formatMoney(bill + loss, S.country)} in cash: the stolen cash and the check-up. You have ${formatMoney(S.money.cash, S.country)}`, effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); walletMove(st, -bill, 'Check-up after the attack', 'medical');
            hurt(st, 'health', -4); hurt(st, 'stress', 10); addTimer(st, { kind: 'report_letter', what: 'street robbery' });
            recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You reported it and had the bruises looked at.`, `Robbed again. You reported it and had yourself checked over.`], 'life', 2); recordJournalCapped(st, 'hard_reason_mugging', [exposureReason(st, 'mugging')], 'life', 2);
          } },
          { label: `See a counsellor (${formatMoney(fee, S.country)})`, available: () => S.money.cash >= fee + loss, lockReason: () => `You need ${formatMoney(fee + loss, S.country)} in cash: the stolen cash and the session. You have ${formatMoney(S.money.cash, S.country)}`, effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); walletMove(st, -fee, 'Talking help session', 'medical');
            st.health ??= {}; st.health.counselingSessions ??= []; st.health.counselingSessions.push({ stageId: 'street_robbery', year: st.year, month: st.month, fee, country: st.country });
            hurt(st, 'health', -3); hurt(st, 'stress', 3); addTimer(st, { kind: 'counseling_eases' });
            recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You booked a counsellor the same week.`, `Robbed again. You went back to the counsellor.`], 'life', 2); recordJournalCapped(st, 'hard_reason_mugging', [exposureReason(st, 'mugging')], 'life', 2);
          } },
          { label: `Take taxis home from now on (${formatMoney(taxi, S.country)} a month)`, effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); hurt(st, 'health', -4); hurt(st, 'stress', 6);
            st.safety ??= {}; st.safety.taxiUntil = nowM(st) + 12; addTimer(st, { kind: 'taxi_home', months: 12, cost: taxi });
            recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You decided to stop walking home at night.`, `Robbed again. You kept taking taxis.`], 'life', 2); recordJournalCapped(st, 'hard_reason_mugging', [exposureReason(st, 'mugging')], 'life', 2);
          } },
          { label: 'Go home and rest', effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); hurt(st, 'health', -6); hurt(st, 'stress', 14); hurt(st, 'happiness', -5);
            addTimer(st, { kind: 'rest_tail', months: 4 });
            recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You told no one and stayed in for days.`, `Robbed again. You stayed in and told no one.`], 'life', 2); recordJournalCapped(st, 'hard_reason_mugging', [exposureReason(st, 'mugging')], 'life', 2);
          } },
        ],
      };
    },
  },
];
