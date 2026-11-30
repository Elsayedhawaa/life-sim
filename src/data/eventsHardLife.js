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
import { recordJournalCapped, walletMove } from '../core/schema.js';
import { getCountry, formatMoney } from './countries.js';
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
  return { score: sum, top };
}
export const EXPOSURE_MIN = 0.3; /* tuning */
const REASONS = {
  burglary: { area: 'The lock on that door was the landlord\'s cheapest.', wealth: 'You had been keeping cash at home for weeks.', debt: 'You had been scraping to cover rent, and it showed in how you kept things.' },
  mugging: { habits: 'You were on foot, and it was late.', area: 'It was not a street you felt easy on.', wealth: 'You were carrying more than usual.', vuln: 'You were tired and not walking fast.' },
};
export function exposureReason(S, kind) { const t = exposureFor(S, kind).top; return REASONS[kind][t] || ''; }

export const EVENTS_HARD_LIFE = [
  {
    id: 'ev_hard_burglary', category: 'life', repeatable: true, cooldownYears: 8,
    gates: { minAge: 18, hardLife: true, housingModes: ['rent', 'owned'], cashRentMonths: 1, locksUpgraded: false, exposure: 'burglary' },
    build(S) {
      const loss = hardLifeLoss(S);
      const cost = Math.round(standardRentLocal(S) * 0.1);
      return {
        key: 'ev_hard_burglary', category: 'life', title: 'Someone Was in Your Home',
        text: `You come home and the door has been forced. Drawers are open and ${formatMoney(loss, S.country)} in cash is gone. Nothing else of value was left where it was.`,
        choices: [
          { label: 'Report it to the police', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); hurt(st, 'stress', 8);
            recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2); recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You reported it. The report is on file and nothing has come back.`, `A second break-in. ${formatMoney(loss, st.country)} gone. You reported it again.`], 'life', 2);
          } },
          { label: `Fit a better lock (${formatMoney(cost, S.country)})`, available: () => S.money.cash >= cost + loss, effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); walletMove(st, -cost, 'New door lock', 'general');
            st.safety ??= {}; st.safety.locksUpgradedAt = st.year; hurt(st, 'stress', 5);
            recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2); recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You paid ${formatMoney(cost, st.country)} for a better lock.`, `Another break-in. ${formatMoney(loss, st.country)} gone. You changed the lock again.`], 'life', 2);
          } },
          { label: 'Say nothing and tidy up', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); hurt(st, 'stress', 12); hurt(st, 'happiness', -4);
            recordJournalCapped(st, 'hard_reason_burglary', [exposureReason(st, 'burglary')], 'life', 2); recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You did not report it.`, `Another break-in. You told no one.`], 'life', 2);
          } },
        ],
      };
    },
  },
  {
    id: 'ev_hard_mugging', category: 'life', repeatable: true, cooldownYears: 8,
    gates: { minAge: 16, hardLife: true, hasCar: false, cashRentMonths: 0.25, exposure: 'mugging' },
    build(S) {
      const loss = hardLifeLoss(S);
      const bill = Math.round(standardRentLocal(S) * 0.08);
      return {
        key: 'ev_hard_mugging', category: 'life', title: 'Stopped on the Street',
        text: `Walking home, two men block your way and one pushes you against a wall. They take ${formatMoney(loss, S.country)} from your pockets and leave you shaken and bruised.`,
        choices: [
          { label: 'Report it and get checked over', available: () => S.money.cash >= bill + loss, effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); walletMove(st, -bill, 'Check-up after the attack', 'medical');
            hurt(st, 'health', -4); hurt(st, 'stress', 10);
            recordJournalCapped(st, 'hard_reason_mugging', [exposureReason(st, 'mugging')], 'life', 2); recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You reported it and had the bruises looked at.`, `Robbed again. You reported it and had yourself checked over.`], 'life', 2);
          } },
          { label: 'Go home and rest', effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); hurt(st, 'health', -6); hurt(st, 'stress', 14); hurt(st, 'happiness', -5);
            recordJournalCapped(st, 'hard_reason_mugging', [exposureReason(st, 'mugging')], 'life', 2); recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You told no one and stayed in for days.`, `Robbed again. You stayed in and told no one.`], 'life', 2);
          } },
        ],
      };
    },
  },
];
