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

export const EVENTS_HARD_LIFE = [
  {
    id: 'ev_hard_burglary', category: 'life', repeatable: true, cooldownYears: 8,
    gates: { minAge: 18, hardLife: true, housingModes: ['rent', 'owned'], cashRentMonths: 1, locksUpgraded: false },
    build(S) {
      const loss = hardLifeLoss(S);
      const cost = Math.round(standardRentLocal(S) * 0.1);
      return {
        key: 'ev_hard_burglary', category: 'life', title: 'Someone Was in Your Home',
        text: `You come home and the door has been forced. Drawers are open and ${formatMoney(loss, S.country)} in cash is gone. Nothing else of value was left where it was.`,
        choices: [
          { label: 'Report it to the police', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); hurt(st, 'stress', 8);
            recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You reported it. The report is on file and nothing has come back.`, `A second break-in. ${formatMoney(loss, st.country)} gone. You reported it again.`], 'life', 2);
          } },
          { label: `Fit a better lock (${formatMoney(cost, S.country)})`, available: () => S.money.cash >= cost + loss, effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); walletMove(st, -cost, 'New door lock', 'general');
            st.safety ??= {}; st.safety.locksUpgradedAt = st.year; hurt(st, 'stress', 5);
            recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You paid ${formatMoney(cost, st.country)} for a better lock.`, `Another break-in. ${formatMoney(loss, st.country)} gone. You changed the lock again.`], 'life', 2);
          } },
          { label: 'Say nothing and tidy up', effect(st) {
            walletMove(st, -loss, 'Burglary: cash taken', 'general'); hurt(st, 'stress', 12); hurt(st, 'happiness', -4);
            recordJournalCapped(st, 'hard_burglary', [`Your home was broken into and ${formatMoney(loss, st.country)} was taken. You did not report it.`, `Another break-in. You told no one.`], 'life', 2);
          } },
        ],
      };
    },
  },
  {
    id: 'ev_hard_mugging', category: 'life', repeatable: true, cooldownYears: 8,
    gates: { minAge: 16, hardLife: true, hasCar: false, cashRentMonths: 0.25 },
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
            recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You reported it and had the bruises looked at.`, `Robbed again. You reported it and had yourself checked over.`], 'life', 2);
          } },
          { label: 'Go home and rest', effect(st) {
            walletMove(st, -loss, 'Street robbery: cash taken', 'general'); hurt(st, 'health', -6); hurt(st, 'stress', 14); hurt(st, 'happiness', -5);
            recordJournalCapped(st, 'hard_mugging', [`You were robbed on the street and lost ${formatMoney(loss, st.country)}. You told no one and stayed in for days.`, `Robbed again. You stayed in and told no one.`], 'life', 2);
          } },
        ],
      };
    },
  },
];
