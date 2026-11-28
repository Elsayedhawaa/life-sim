#!/usr/bin/env node
/* v2.34 manager-run survival probe (measurement, not a gate).
   Reviewer queue item: "manager-run small-business failure (14 of 22
   types die on some seed)" and "accounting_firm seed 23 still dies
   (month 22 vs 20)". For every launchable venture type, N seeded
   manager-run launches in Egypt (the calibration country for the
   venture table), 24 months each, mid-skill manager, cheapest rented
   premises, no owner meddling. Prints per-type deaths and death months.
   Scene cards are resolved like a player (try options until one takes;
   a card with no resolvable option stops that life and is counted). */
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { createBusiness, listAllBusinessVentures, evaluateBusinessLaunch, BUSINESS_PART_TIME_REV_MULT } from '../src/systems/businessEngine.js';
import { roleWageLocal, staffRolesForType } from '../src/systems/businessStaff.js';
import { listCommercialPremises, rentBusinessPremises } from '../src/systems/businessPremises.js';
import { hireManager, goingRateForSkill } from '../src/systems/businessManager.js';

const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34];
const MONTHS = 24;

function resolveCard(S) {
  for (let c = 0; c < (S.activeScene?.choices || []).length && S.activeScene; c++) {
    if (resolveActiveSceneChoice(S, c).ok) return true;
  }
  return !S.activeScene;
}

function adultLife(seed, country) {
  const S = createNewLifeState({ seed, country, birthYear: 1994, familyTier: 'middle', gender: seed % 2 ? 'm' : 'f', ambition: 'entrepreneur' });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2024; S.month = 1; S.pacing = 'monthly';
  S.money.cash = 5000000;
  S.money.creditScore = 700;
  return S;
}

const S0 = adultLife(1, 'egy');
const ventures = listAllBusinessVentures(S0);
console.log(`venture types: ${ventures.length}, seeds: ${SEEDS.length}, months: ${MONTHS}`);

const rows = [];
for (const v of ventures) {
  const deaths = [];
  let stalls = 0, launches = 0, launchFails = 0;
  for (const seed of SEEDS) {
    const S = adultLife(seed * 101 + 7, 'egy');
    /* Professional firms are degree-gated in real life too: grant the
       founder the required qualification so the launch is measured,
       not the gate. */
    if (v.reqMajor) S.education.degrees = [v.reqMajor];
    const ev = evaluateBusinessLaunch(S, v);
    if (!ev.ok) { launchFails++; continue; }
    const launched = createBusiness(S, v.id, '', { mode: 'full_time' });
    if (!launched.ok) { launchFails++; continue; }
    launches++;
    const biz = launched.biz;
    const mgrSkill = Number(process.argv[2]) || 60;
    /* v2.35: pay the going rate for that skill at that venture, the
       wage the shortlist would actually quote (was a flat 8000, which
       over-pays a micro stall's helper and under-pays a senior). */
    hireManager(S, biz, { name: 'Manager', skill: mgrSkill, wage: goingRateForSkill(S, biz, mgrSkill), loyalty: 40 + mgrSkill / 3 });
    try {
      const units = listCommercialPremises(S).filter((u) => u.kind === 'rented').sort((a, b) => (Number(a.monthlyRentLocal) || 0) - (Number(b.monthlyRentLocal) || 0));
      if (units.length) rentBusinessPremises(S, biz, units[0].unitId);
    } catch {}
    let deathMonth = null;
    for (let m = 0; m < MONTHS && !S.gameOver; m++) {
      if (S.activeScene && !resolveCard(S)) { stalls++; break; }
      advanceSingleTurn(S);
      if (S.activeScene) resolveCard(S);
      const cur = (S.career.businesses || []).find((b) => b.id === biz.id);
      if (!cur || cur.dead) { deathMonth = m + 1; break; }
    }
    if (deathMonth != null) deaths.push(deathMonth);
  }
  rows.push({ id: v.id, launches, launchFails, deaths: deaths.length, deathMonths: deaths, stalls });
  console.log(`${v.id}: launched ${launches}/${SEEDS.length}, died ${deaths.length}${deaths.length ? ' months ' + deaths.join(',') : ''}${launchFails ? ' (launch refused ' + launchFails + ')' : ''}${stalls ? ' STALLS ' + stalls : ''}`);
}
const dying = rows.filter((r) => r.deaths > 0);
console.log(`\ntypes with at least one death: ${dying.length} of ${rows.length}`);
console.log('PROBE_DONE');
