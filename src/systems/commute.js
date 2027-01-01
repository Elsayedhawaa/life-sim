import { carUsable } from './carBreakdowns.js';
/* ============================================================================
   v393 GETTING TO WORK
   A one-time choice per job: walk, bus, your own car, or taxis. The choice and the
   minutes each way are stored on the job record (job.commute) and then only read.

   DESIGN CALLS (mine, disclosed, tuning numbers and not statistics about any country):
   - Minutes each way depend on where you live (S.housing.settlement) and the mode,
     from the table COMMUTE_MIN below. They are the life's own made-up figures and the
     screen says "about", it never claims them for a real country.
   - Walking is only offered in a city centre or a small town. A village has few buses,
     so the bus there is the slowest way to get to work.
   - A car is offered only if you own one and hold a valid licence.
   - Taxis cost a monthly sum: 2.5 times the country's monthly transport basket for the
     year (my number). The bus is already inside the basket the monthly bill charges.
   - A long day on the road wears on you: when the two ways add up to 90 minutes or more,
     stress rises by 1 a month. A short day (40 minutes or less) takes 1 off. Both small.
   - If the car is sold or the licence lapses, the choice is cleared and asked again.
   ========================================================================== */
import { clamp } from '../core/rng.js';
import { queueScene, recordJournalCapped, walletMove } from '../core/schema.js';
import { eraLocalCost } from '../data/economy.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { climateMonth } from '../data/seasonCalendar.js';
import { canCommuteMotorcycle, canCommuteCycle, canCommuteCompanyCar } from './vehiclesCommute.js'; /* Weak34-B */

export const COMMUTE_MIN = {
  city_centre: { walk: 15, bus: 30, car: 30, taxi: 25, motorcycle: 20, cycle: 20, company_car: 30 },
  suburb: { walk: null, bus: 40, car: 25, taxi: 25, motorcycle: 20, cycle: 35, company_car: 25 },
  small_town: { walk: 20, bus: 35, car: 15, taxi: 15, motorcycle: 15, cycle: 25, company_car: 15 },
  village: { walk: null, bus: 55, car: 25, taxi: 25, motorcycle: 20, cycle: null, company_car: 25 },
};
export const COMMUTE_LABEL = { walk: 'on foot', bus: 'by bus or train', car: 'in your own car', taxi: 'by taxi',
  /* Weak34-B: the motorcycle, the cycle-to-work bicycle and the
     company car are ways to work too, gated by vehiclesCommute. */
  motorcycle: 'on your motorcycle', cycle: 'by bicycle', company_car: 'in your company car' };
const SETTLEMENTS = ['city_centre', 'suburb', 'small_town', 'village'];
const settlementOf = S => {
  const raw = SETTLEMENTS.includes(S.housing?.settlement) ? S.housing.settlement : 'suburb';
  /* Weak15-D: Singapore is one city; a legacy village/small-town
     settlement there must not cut the life off from city work. */
  if (S.country === 'sgp' && (raw === 'village' || raw === 'small_town')) return 'suburb';
  return raw;
};
/* Weak15-D: one owner for "a car you can actually drive to work
   here" — not stored abroad, not left broken in the drive, and not
   sitting in another country. The mode list, the monthly tick and
   job reach all read this; they used to disagree. */
export function hasUsableCarHere(S) {
  return (S.cars || []).some(c => c && c.moveDecision !== 'store'
    && (!c.country || c.country === S.country) && carUsable(S, c));
}
export function validCommute(c) {
  return !!(c && COMMUTE_LABEL[c.mode] && Number.isFinite(Number(c.minutesEach)) && Number(c.minutesEach) > 0);
}
/* v394 PER-LIFE SPREAD. DESIGN CALLS (mine, tuning numbers, not statistics about any country):
   - The table above is the middle of a range. Each life and each job gets its own spread of -20% to +20% per mode, from a hash of
     the life's seed, the job's id, the place type and the mode. It is a hash, so no draw is taken from the life's random stream
     and no other outcome shifts. The same life and job always give the same minutes.
   - Roads and buses slow with the decades: car and bus minutes grow 0.3% a year after 1960, capped at +20%. Walking and taxi
     are not changed by it. */
function spread(S, mode, job) {
  const key = `${S.seed}|${job?.id || job?.employer || ''}|${settlementOf(S)}|${mode}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return 0.8 + (h % 1000) / 2500;
}
function eraTraffic(S, mode) {
  /* Weak15-D: taxis sit in the same traffic as cars. */
  if (mode !== 'car' && mode !== 'bus' && mode !== 'taxi' && mode !== 'motorcycle' && mode !== 'company_car') return 1; /* Weak34-B */
  return 1 + Math.min(0.2, Math.max(0, (S.year - 1960) * 0.003));
}
export function commuteMinutes(S, mode, job = S.career?.job) {
  const base = (COMMUTE_MIN[settlementOf(S)] || COMMUTE_MIN.suburb)[mode];
  if (base == null) return null;
  return Math.max(5, Math.round(base * spread(S, mode, job) * eraTraffic(S, mode)));
}
export function licenceOk(S) {
  const lic = S.drivingLicence || {};
  /* Weak32-D: banned, or owing a retest after a ban, is not a way to work. */
  if ((Number(S.drivingRecord?.banUntilIdx) || 0) > (Number(S.year) || 0) * 12 + (Number(S.month) || 1)) return false;
  if (S.drivingRecord?.retestRequired) return false;
  return !!(lic.valid && lic.expiresYear > S.year
    && (lic.country || S.homeCountry || S.country) === S.country);
}
export function commuteModes(S) {
  const out = [];
  for (const m of ['walk', 'bus', 'car', 'taxi', 'motorcycle', 'cycle', 'company_car']) {
    if (commuteMinutes(S, m) == null) continue;
    if (m === 'car' && !(hasUsableCarHere(S) && licenceOk(S))) continue; /* a car left broken in the drive is not a way to work this month */
    /* Weak34-B: each vehicle mode needs its own gate — licence and
       a bike on the road, a scheme or owned bicycle, a company car
       with private use. A classic car is never a commute mode. */
    if (m === 'motorcycle' && !canCommuteMotorcycle(S)) continue;
    if (m === 'cycle' && !canCommuteCycle(S)) continue;
    if (m === 'company_car' && !canCommuteCompanyCar(S)) continue;
    out.push(m);
  }
  return out;
}
export function taxiMonthly(S) {
  const basket = Number(getCountry(S.country)?.monthlyBasket2026?.transport) || 0;
  /* Weak15-D: a part-time contract rides about half the days. */
  const frac = S.career?.job?.employmentFraction === 0.45 ? 0.45 : 1;
  return Math.round(eraLocalCost(basket, S.country, S.year) * 2.5 * frac);
}

export function buildCommuteScene(S) {
  const modes = commuteModes(S);
  const line = m => `${COMMUTE_LABEL[m]}, about ${commuteMinutes(S, m)} minutes each way${m === 'taxi' ? `, ${formatMoney(taxiMonthly(S), S.country)} a month` : ''}`;
  /* Minutes fall back to suburb for an unknown settlement, but the
     words must not invent one: name the city instead. */
  const where = { city_centre: 'in the city centre', suburb: 'in a suburb', small_town: 'in a small town', village: 'in a village' }[S.housing?.settlement]
    || (S.city ? `in ${S.city}` : 'where you live');
  const choose = m => st => {
    const j = st.career?.job; if (!j) return;
    const min = commuteMinutes(st, m);
    j.commute = { mode: m, minutesEach: min, since: st.year };
    recordJournalCapped(st, 'commute_choice', [`You decided to get to work ${COMMUTE_LABEL[m]}. It takes about ${min} minutes each way.`, `You settled on going to work ${COMMUTE_LABEL[m]}, about ${min} minutes each way.`, `Work is ${min} minutes away ${COMMUTE_LABEL[m]}, and that is how you go.`], 'career', 3);
  };
  return {
    key: 'commute_choice', baseId: 'commute_choice', maxPerLife: 12, category: 'career', title: 'Getting to Work',
    text: `You live ${where}; the job is not next door. Getting there takes part of every day. Times below are rough, hold until you change jobs or move, and add to how tired you are.`,
    choices: modes.map(m => ({ label: line(m)[0].toUpperCase() + line(m).slice(1), effect: choose(m) })),
  };
}

export function tickCommute(S) {
  const j = S.career?.job;
  if (!S.career?.employed || !j) return;
  const c = j.commute;
  /* A stored commute with no mode or no minutes (an old save shape)
     printed "undefined" wherever it was read; it is cleared and asked
     again instead. */
  if (c && !validCommute(c)) j.commute = null;
  if (j.commute && j.commute.mode === 'car' && !(hasUsableCarHere(S) && licenceOk(S))) { j.commute = null; }
  /* Weak34-B: a sold or laid-up motorcycle, a returned company car
     or a finished scheme clears the choice the same way. */
  if (j.commute && j.commute.mode === 'motorcycle' && !canCommuteMotorcycle(S)) { j.commute = null; }
  if (j.commute && j.commute.mode === 'cycle' && !canCommuteCycle(S)) { j.commute = null; }
  if (j.commute && j.commute.mode === 'company_car' && !canCommuteCompanyCar(S)) { j.commute = null; }
  if (!j.commute) {
    const pending = S.activeScene?.key === 'commute_choice' || (S.sceneQueue || []).some(x => x && x.key === 'commute_choice');
    if (!pending && S.player.age >= 16) queueScene(S, buildCommuteScene(S));
    return;
  }
  const total = j.commute.minutesEach * 2;
  if (j.commute.mode === 'taxi') {
    /* Weak13-E: the fare was skipped whole when cash fell short,
       so a broke month rode free and the quoted monthly sum was
       not the charge. It is a bill like any other: charged, and
       the overdraft is the record of not covering it. */
    /* Weak15-D: in the real turn the settlement already carried the
       fare inside the basket and marked the month; charging here too
       took it twice. A tick standing alone still charges in full. */
    if (S.money?._taxiCommuteChargedAt !== S.year * 12 + S.month)
      walletMove(S, -taxiMonthly(S), 'Taxi to work', 'general');
  }
  /* Weak15-D: standing wear adapts — a long day stops adding once
     stress is already high, and a short day is not a monthly stress
     cure down to zero. */
  if (total >= 90 && S.player.vitals.stress < 85) S.player.vitals.stress = clamp(S.player.vitals.stress + 1);
  else if (total <= 40 && S.player.vitals.stress > 30) S.player.vitals.stress = clamp(S.player.vitals.stress - 1);
  /* Weak16-D: the way to work is weather-exposed by mode. Walking or
     waiting for a bus through a heat wave, dust storm, snow or
     monsoon month wears; a car or taxi mostly does not. Bounded:
     one stress point, and never past the same 85 the long day uses. */
  if ((j.commute.mode === 'walk' || j.commute.mode === 'bus' || j.commute.mode === 'cycle' || j.commute.mode === 'motorcycle') /* Weak34-B: exposed modes */
    && climateMonth(S, 'commute') && S.player.vitals.stress < 85)
    S.player.vitals.stress = clamp(S.player.vitals.stress + 1);
}

/* v393 JOB REACH. DESIGN CALL (mine, disclosed): the life holds no map and no per-job address, so reach is read from two recorded
   things only: where you live (S.housing.settlement) and the job's industry. Work in these industries is mostly found in cities,
   so from a village or a small town you need a car to take it (the bus is too slow to do every day). Everything else, retail,
   hospitality, teaching, health care and the rest, is treated as available locally. The list is my judgement, not a statistic.
   Living in a city centre or a suburb, or owning a car with a valid licence, removes the limit. */
export const CITY_INDUSTRIES = ['tech', 'software', 'finance', 'banking', 'law', 'consulting', 'media'];
/* v393 DESIGN CALL (mine, tuning, not statistics): real job records carry a track id, and the industry field is a loose bucket
   ('consulting' covers many unrelated tracks), so job reach reads the track. These are the tracks whose work is mostly in cities. */
export const CITY_TRACKS = new Set(['software', 'finance', 'accounting', 'law', 'prosecutor', 'business', 'investment', 'consulting', 'product', 'tech', 'analytics', 'data_science', 'data_analyst', 'cybersecurity', 'cybersecurity_analyst', 'product_design', 'qa_engineering', 'web_development', 'mobile_app_development', 'cloud_devops_engineer', 'ai_automation', 'ai_ml', 'ecommerce_operations', 'ecommerce_growth', 'social_media_management', 'digital_content_creator', 'media', 'media_film', 'islamic_finance', 'sovereign_pe', 'fintech_product', 'quant_risk', 'international_arb', 'diplomacy_policy', 'legacy_mainframe', 'legacy_pc_support']);
export function jobReach(S, job) {
  const where = settlementOf(S);
  /* design call (parent, v393): only villages are cut off from city work; small towns reach it by bus. */
  const far = where === 'village';
  const cityWork = CITY_TRACKS.has(String(job?.track || '').toLowerCase());
  const hasCar = (hasUsableCarHere(S) && licenceOk(S)) || canCommuteMotorcycle(S) || canCommuteCompanyCar(S); /* Weak34-B */
  if (!far || !cityWork) return { met: true, reason: far ? 'Work like this is found near where you live' : 'Within reach of where you live' };
  if (hasCar) return { met: true, reason: 'Work like this is in the city, and your car gets you there' };
  return { met: false, reason: `Work like this is mostly in the city. From a village you would need a car to reach it` };
}

/* v393 MOVING HOME. DESIGN CALL (mine, disclosed): when the life moves to another country, the player picks the kind of place
   to live in (city centre, suburb, small town, village). Rents and prices are not changed by this choice. Only job reach and
   the commute read it. Moving clears the job's saved commute so the question is asked again. */
const SETTLE_LABEL = { city_centre: 'In the city centre', suburb: 'In a suburb', small_town: 'In a small town', village: 'In a village' };
export function buildSettleScene(S) {
  const pick = k => st => {
    st.housing.settlement = k;
    if (st.career?.job) st.career.job.commute = null;
    recordJournalCapped(st, 'settle_choice', [`You chose to live ${SETTLE_LABEL[k].replace('In', 'in')}.`, `You settled ${SETTLE_LABEL[k].replace('In', 'in')}.`], 'milestone', 3);
  };
  return {
    key: 'settle_choice', baseId: 'settle_choice', maxPerLife: 6, category: 'housing', title: 'Where to Live',
    text: `You have moved to ${/^(United|Netherlands)/.test(getCountry(S.country).name) ? 'the ' : ''}${getCountry(S.country).name}. Before you look for work, you decide what kind of place to live in. ${S.country === 'sgp' ? 'Singapore is one city, so the choice is the centre or a suburb.' : 'A village has few buses and few city jobs. The city centre is busy and closer to work.'}`,
    choices: Object.keys(SETTLE_LABEL).filter(k => S.country !== 'sgp' || k === 'city_centre' || k === 'suburb').map(k => ({ label: SETTLE_LABEL[k], effect: pick(k) })),
  };
}
