import { monthIndex } from '../core/monthIndex.js';
/* ============================================================================
   World Life 2.0 — v2.15 Worker 4: Era World Events (system)
   The world economy is no longer static. Era-locked world events (the
   table in src/data/worldEvents.js) fire when the calendar reaches them,
   move house prices, interest rates, salaries and business revenue in the
   countries they hit, and tell the player in a news scene — never a silent
   number change.

   HOW IT WIRES IN (each anchor is marked /* v2.15 W4 *\/ where it lands):
   - gameLoop advanceSingleTurn calls tickWorldEvents(S) every turn, so an
     event fires the month its date range starts.
   - economyEngine settleHouseholdMonth reads worldEventEffects(S) for the
     salary multiplier, the business revenue factor (passed into
     computeBusinessMonthFull as an input) and the rate shift on savings.
   - economyEngine buyProperty prices a house through worldHousePrice and
     prices a bank mortgage at the real era rate (monthlyMortgagePayment);
     takePersonalLoan / buyBankCertificate add the event rate shift.
   - businessMonthly computeBusinessMonthFull takes an optional
     opts.worldRevenueMult — the one multiplier input, nothing more.

   STATE (all on S.worldEvents, created lazily so old saves just work):
   fired: { eventId: { year, month } } — an event fires once per life.
   history: [{ eventId, name, start/end, firedYear/Month, housePrice,
     businessRevenue, salary, rateShift }] — the record Worker 1's
   property market states read through getMarketState().

   EXPORT FOR WORKER 1 (property market states):
   getMarketState(S, countryId) -> { state: 'Stable' | 'Rising' |
   'Falling', housePriceMult, businessRevenueMult, salaryMult, rateShift,
   policyRate, mortgageRate, savingsRate, activeEvents: [{ id, name,
   startYear, endYear, housePrice, businessRevenue, salary, rateShift }],
   history: [...] } — the market state is the property market's state
   right now, from the events active this month; history is every world
   event this life has lived through.
   ========================================================================== */

import { eraLocalCost, eraLocalHouseCost } from '../data/economy.js';
import { getCountry, formatMoney, unknownCountryStrict, warnUnknownCountryOnce } from '../data/countries.js';
import { queueScene, recordJournal, ensureExtendedState } from '../core/schema.js';
import { playerSavingsRate } from './economyEngine.js';
import { WORLD_EVENTS, POLICY_RATE_ANCHORS, eventHeadline, eventMeaning } from '../data/worldEvents.js';
import { creditScore } from './familyName.js';

export { WORLD_EVENTS };

/* --------------------------------------------------------------------------
   Rates: the country's real central-bank rate for the era, interpolated
   linearly between the table's anchors. A mortgage costs the policy rate
   + 2 points, a personal loan + 5.5 points, savings pay 60% of the
   policy rate (banks always pay less than the central bank charges).
   -------------------------------------------------------------------------- */

export function eraPolicyRate(countryId, year) {
  /* Named gap: POLICY_RATE_ANCHORS carries all 18 countries. A missing code
     keeps the pre-choice USA read; a wrong code is strict outside the
     browser and warns once in play instead of silently pricing US rates. */
  let anchors = POLICY_RATE_ANCHORS[countryId];
  if (!anchors) {
    const key = countryId == null ? '' : String(countryId).toLowerCase();
    if (key && unknownCountryStrict()) throw new Error(`POLICY_RATE_ANCHORS: no row for country code "${countryId}".`);
    if (key) warnUnknownCountryOnce(key, `POLICY_RATE_ANCHORS: no row for country code "${countryId}": reading the USA anchors so play keeps running, but this is a bug.`);
    anchors = POLICY_RATE_ANCHORS.usa;
  }
  const y = Math.floor(Number(year) || 2026);
  if (y <= anchors[0][0]) return anchors[0][1];
  const last = anchors[anchors.length - 1];
  if (y >= last[0]) return last[1];
  for (let i = 1; i < anchors.length; i++) {
    if (y <= anchors[i][0]) {
      const [y0, r0] = anchors[i - 1];
      const [y1, r1] = anchors[i];
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    }
  }
  return last[1];
}

export function eraLoanRates(countryId, year) {
  const policy = eraPolicyRate(countryId, year);
  return {
    policyRate: Number(policy.toFixed(4)),
    mortgageRate: Number(Math.max(0.005, policy + 0.02).toFixed(4)),
    personalLoanRate: Number(Math.max(0.01, policy + 0.055).toFixed(4)),
  };
}

/* Weak10-A: the mortgage rate THIS applicant is charged, one owner for
   every quote and every booking (compound plan, catalogue home,
   construction loan, market panel). The era/country base is
   eraLoanRates (policy anchor + 2 points) plus any plan add-on (FHA
   insurance); on top of it the score the lender reads prices the risk
   the way Weak9-C priced cards and personal loans — 700 is the pivot,
   roughly 1 point per 100 score points, clamped to -1.5/+2 points
   (secured lending, so narrower than the card spread). The world
   events' rate shift is deliberately not added: the policy anchor
   already carries the era's crisis rate, and adding the shift on top
   priced a 2025 Egyptian mortgage (34%) over the same borrower's
   unsecured personal loan (29.2%) and a 2009 American one at the
   0.5% floor. MODELLED spread, disclosed; no source claimed. A caller with no applicant gets the era base. */
export function mortgageRateFor(S, countryId, plan = null) {
  const cid = countryId || S?.country;
  const base = eraLoanRates(cid, S?.year).mortgageRate + ((Number(plan?.aprAdd) || 0) / 100);
  if (!S || !S.money) return Number(Math.max(0.005, base).toFixed(4));
  const scoreSpread = Math.max(-0.015, Math.min(0.02, (700 - (creditScore(S) || 650)) * 0.0001));
  return Number(Math.max(0.005, base + scoreSpread).toFixed(4));
}

/* Standard amortisation: the monthly payment on a loan of `principal`
   over `years` at `annualRate`. A 0% rate pays the principal straight. */
export function monthlyMortgagePayment(principal, years, annualRate) {
  const p = Math.max(0, Math.round(Number(principal) || 0));
  const months = Math.max(1, Math.round((Number(years) || 1) * 12));
  if (p <= 0) return 0;
  const r = (Number(annualRate) || 0) / 12;
  if (r <= 0) return Math.round(p / months);
  return Math.round((p * r) / (1 - Math.pow(1 + r, -months)));
}

/* --------------------------------------------------------------------------
   State + effects
   -------------------------------------------------------------------------- */

export function ensureWorldState(S) {
  if (!S) return null;
  ensureExtendedState(S);
  if (!S.worldEvents || typeof S.worldEvents !== 'object') {
    S.worldEvents = { fired: {}, history: [] };
  }
  if (!S.worldEvents.fired) S.worldEvents.fired = {};
  if (!Array.isArray(S.worldEvents.history)) S.worldEvents.history = [];
  return S.worldEvents;
}

/* The effect of one event on one country, or null when it does not touch
   that country. A per-country block wins; otherwise the `all` block. */
export function eventAffectsCountry(ev, countryId) {
  if (!ev || !ev.effects) return null;
  if (ev.effects.countries && ev.effects.countries[countryId]) {
    return ev.effects.countries[countryId];
  }
  if (ev.effects.all) return ev.effects.all;
  return null;
}

/* v3.4 (GAME DESIGN, not a sourced figure): a downturn's salary effect
   differs by line of work. Until now one salary multiplier hit every job
   in the country the same — a nurse and a mortgage trader took the same
   95%. The shape is real (2008 hit finance and construction hardest
   while health and education held up); the numbers are game design for
   play. Exposed tracks feel the event half again as much, sheltered
   tracks half as much, everything else unchanged. */
export const TRACK_CRISIS_EXPOSURE = {
  finance: 1.5, trades: 1.5,
  medicine: 0.5, pharma: 0.5, teaching: 0.5
};
export function crisisSalaryMultForTrack(baseMult, track) {
  const f = TRACK_CRISIS_EXPOSURE[track] ?? 1;
  return 1 + (baseMult - 1) * f;
}
/* One function feeds the payslip's "pay at N%" and the Gazette's crisis warning: the share of base pay this job gets this month. */
export function payMultiplierFor(S, job) {
  return crisisSalaryMultForTrack(worldEventEffects(S, S && S.country).salary, job && job.track);
}
export function payPercentFor(S, job) {
  return Math.round(payMultiplierFor(S, job) * 100);
}
/* The payslip note's add-on when a job's line of work moves the cut. */
export function crisisExposureNote(baseMult, track) {
  const f = TRACK_CRISIS_EXPOSURE[track] ?? 1;
  if (f === 1 || baseMult === 1) return '';
  return f > 1 ? ', your line of work feels it harder than most' : ', your line of work is sheltered from the worst of it';
}

/* monthIndex: one helper, core/monthIndex.js (Phase 5) */

export function eventIsActive(ev, year, month) {
  const now = monthIndex(year, month);
  return now >= monthIndex(ev.startYear, ev.startMonth) && now <= monthIndex(ev.endYear, ev.endMonth);
}

/* Every event active right now for this country, with its effect. */
export function activeWorldEvents(S, countryId, year, month) {
  const cid = countryId || (S && S.country);
  const y = year !== undefined ? year : (S && S.year);
  const m = month !== undefined ? month : (S && S.month) || 1;
  const out = [];
  for (const ev of WORLD_EVENTS) {
    if (!eventIsActive(ev, y, m)) continue;
    const effect = eventAffectsCountry(ev, cid);
    if (effect) out.push({ event: ev, effect });
  }
  return out;
}

/* The combined effect of everything active right now for this country:
   multipliers multiply, rate shifts add. With nothing active every
   multiplier is 1 and the shift is 0 — the game is untouched. */
export function worldEventEffects(S, countryId) {
  const active = activeWorldEvents(S, countryId);
  let housePrice = 1;
  let businessRevenue = 1;
  let salary = 1;
  let rateShift = 0;
  const activeNames = [];
  for (const { event, effect } of active) {
    if (effect.house !== undefined) housePrice *= effect.house;
    if (effect.business !== undefined) businessRevenue *= effect.business;
    if (effect.salary !== undefined) salary *= effect.salary;
    if (effect.rate !== undefined) rateShift += effect.rate;
    activeNames.push(event.name);
  }
  return { housePrice, businessRevenue, salary, rateShift, activeNames };
}

/* Just the rate shift, for the savings / loan / certificate wires. */
export function worldRateShift(S, countryId) {
  return worldEventEffects(S, countryId).rateShift;
}

/* A house priced from its 2026 catalogue price, moved by the world:
   the 2008 crisis really does make the same house cheaper. */
export function worldHousePrice(S, countryId, price2026) {
  const cid = countryId || (S && S.country);
  const base = eraLocalHouseCost(price2026, cid, S ? S.year : 2026); // v2.45: house-price factor, not CPI
  const mult = worldEventEffects(S, cid).housePrice;
  return Math.round(base * mult);
}

/* --------------------------------------------------------------------------
   The market-state getter (Worker 1 reads this for property market
   states). The state is the property market's state right now: Rising
   when events have pushed house prices 3% or more above their era
   price, Falling when they have pushed them 3% or more below, Stable
   in between. History is every world event this life has lived through.
   -------------------------------------------------------------------------- */

/* v676bi - THE BAND IS THE STATE'S OWN NUMBER, EXPORTED. The panel's sentence and this threshold are the same measure, and the
   screen printed "nothing in the world is pushing them either way" over a figure 2% below the era price because the words did
   not know where the band sat. One constant, read by both, so the words cannot drift from the rule. */
export const HOUSE_PRICE_STATE_BAND = 0.03;

export function getMarketState(S, countryId) {
  const cid = countryId || (S && S.country);
  ensureWorldState(S);
  const eff = worldEventEffects(S, cid);
  const rates = eraLoanRates(cid, S ? S.year : 2026);
  const state = eff.housePrice >= 1 + HOUSE_PRICE_STATE_BAND ? 'Rising'
    : eff.housePrice <= 1 - HOUSE_PRICE_STATE_BAND ? 'Falling' : 'Stable';
  const activeEvents = activeWorldEvents(S, cid).map(({ event, effect }) => ({
    id: event.id,
    name: event.name,
    startYear: event.startYear,
    startMonth: event.startMonth,
    endYear: event.endYear,
    endMonth: event.endMonth,
    housePrice: effect.house !== undefined ? effect.house : 1,
    businessRevenue: effect.business !== undefined ? effect.business : 1,
    salary: effect.salary !== undefined ? effect.salary : 1,
    rateShift: effect.rate !== undefined ? effect.rate : 0,
  }));
  return {
    state,
    housePriceMult: Number(eff.housePrice.toFixed(4)),
    businessRevenueMult: Number(eff.businessRevenue.toFixed(4)),
    salaryMult: Number(eff.salary.toFixed(4)),
    rateShift: Number(eff.rateShift.toFixed(4)),
    policyRate: rates.policyRate,
    /* Weak10-A: the panel prints the rate this player would be charged
       (mortgageRateFor), not the flat era base nobody is booked at. */
    mortgageRate: mortgageRateFor(S, cid),
    savingsRate: playerSavingsRate(S),
    activeEvents,
    history: (S.worldEvents.history || []).map((h) => ({ ...h })),
  };
}

/* --------------------------------------------------------------------------
   The news scene: the player reads about the event, with its name and
   what it means for them in their country — never a silent number change.
   -------------------------------------------------------------------------- */

export function buildWorldEventScene(S, ev, effect) {
  const cObj = getCountry(S.country);
  const bits = [];
  const house = effect.house !== undefined ? effect.house : 1;
  const business = effect.business !== undefined ? effect.business : 1;
  const salary = effect.salary !== undefined ? effect.salary : 1;
  const rate = effect.rate !== undefined ? effect.rate : 0;
  if (house < 1) bits.push(`house prices in ${cObj.name} fall about ${Math.round((1 - house) * 100)}%`);
  if (house > 1) bits.push(`house prices in ${cObj.name} rise about ${Math.round((house - 1) * 100)}%`);
  if (business < 1) bits.push(`businesses earn about ${Math.round((1 - business) * 100)}% less`);
  if (business > 1) bits.push(`businesses earn about ${Math.round((business - 1) * 100)}% more`);
  if (salary < 1) bits.push(`pay is squeezed by about ${Math.round((1 - salary) * 100)}%`);
  if (salary > 1) bits.push(`pay rises by about ${Math.round((salary - 1) * 100)}%`);
  if (rate < 0) bits.push(`interest rates fall by ${Math.abs(Math.round(rate * 100))} ${Math.abs(Math.round(rate * 100)) === 1 ? 'point' : 'points'}, so borrowing gets cheaper`);
  if (rate > 0) bits.push(`interest rates rise by ${Math.round(rate * 100)} ${Math.round(rate * 100) === 1 ? 'point' : 'points'}, so borrowing gets dearer`);
  const meansLine = bits.length
    ? `For you, in ${cObj.name}, that means ${bits.join(', ')}.`
    : `For you, in ${cObj.name}, daily life carries on much as before.`;
  return {
    key: `world_${ev.id}`,
    worldEffectSnapshot:{...effect},
    baseId: `world_${ev.id}`,
    maxPerLife: 1,
    category: 'world',
    title: ev.name,
    text: `${eventHeadline(ev, S.country)} ${meansLine}`,
    choices: [
      /* Slice E: acknowledging world news the player did nothing about is a
         non-event and is not journalled. The event itself was already
         recorded when it fired; "you changed no plans" added nothing. */
      { label: 'Carry on', effect: (st) => { st.__quietChoice = true; } },
    ],
  };
}

/* --------------------------------------------------------------------------
   The monthly tick (called from gameLoop advanceSingleTurn). Fires every
   event whose date range covers this month and touches the player's
   country, once per life. Deterministic: no random roll, only the date.
   A child under 14 still lives through the event (prices move) but is
   not handed the news scene.
   -------------------------------------------------------------------------- */

export function tickWorldEvents(S) {
  if (!S) return [];
  ensureWorldState(S);
  const now = monthIndex(S.year, S.month || 1);
  const firedNow = [];
  /* A childhood year is one card for the whole year, so the year's news is the
     news of the year: on a yearly (child) turn an event counts if its range
     overlaps the calendar year, whatever month the turn lands in. Without this,
     a child only ever heard about events that happened to be running in their
     birth month, which is why an October earthquake or a November flood never
     reached a Cairo childhood at all. (Opening pass, audit item 100.) */
  const childTurn = S.pacing === 'yearly';
  for (const ev of WORLD_EVENTS) {
    if (childTurn) {
      if (Number(ev.startYear) > S.year || Number(ev.endYear) < S.year) continue;
    } else {
      if (now < monthIndex(ev.startYear, ev.startMonth)) continue;
      if (now > monthIndex(ev.endYear, ev.endMonth)) continue;
    }
    if (S.worldEvents.fired[ev.id]) continue;
    const effect = eventAffectsCountry(ev, S.country);
    if (!effect) continue;
    S.worldEvents.fired[ev.id] = { year: S.year, month: S.month || 1 };
    S.worldEvents.history.push({
      eventId: ev.id,
      name: ev.name,
      startYear: ev.startYear,
      startMonth: ev.startMonth,
      endYear: ev.endYear,
      endMonth: ev.endMonth,
      firedYear: S.year,
      firedMonth: S.month || 1,
      housePrice: effect.house !== undefined ? effect.house : 1,
      businessRevenue: effect.business !== undefined ? effect.business : 1,
      salary: effect.salary !== undefined ? effect.salary : 1,
      rateShift: effect.rate !== undefined ? effect.rate : 0,
    });
    /* A child reads the line, not the news scene (that starts at fourteen), so
       the meaning travels with the line. The month is the month the event
       happened, not null: an October earthquake is not a bare "1992". */
    const childLine = S.pacing === 'yearly';
    const headlineSaidIt = !!(S.cooldowns && S.cooldowns[`hist_${S.country}_${S.year}`]);
    if ((S.player?.age || 0) >= 10 && !headlineSaidIt) recordJournal(S, childLine
      ? `${S.year}, ${ev.name}: ${eventHeadline(ev, S.country)} ${eventMeaning(ev, S.country)}`
      : `${S.year}, ${ev.name}: ${eventHeadline(ev, S.country)}`, 'world', { month: Number(ev.startMonth) || null });
    if (S.player && S.player.age >= 14) {
      const scene = buildWorldEventScene(S, ev, effect);
      if (queueScene(S, scene)) firedNow.push(ev.id);
    }
  }
  /* Bridge to Worker 1's property market states: their
     computeMarketState reads S.worldEvents.marketShock, so keep that one
     live record in step with the events active right now (combined
     multipliers, expiring at the last active event's end year). When
     nothing is active the record is cleared, so their cycle stands alone. */
  const live = activeWorldEvents(S, S.country);
  if (live.length) {
    const eff = worldEventEffects(S, S.country);
    S.worldEvents.marketShock = {
      country: S.country,
      priceMult: Number(eff.housePrice.toFixed(4)),
      rentMult: Number(eff.housePrice.toFixed(4)),
      label: live.map(({ event }) => event.name).join(', '),
      untilYear: Math.max(...live.map(({ event }) => event.endYear)),
    };
  } else if (S.worldEvents.marketShock) {
    delete S.worldEvents.marketShock;
  }
  return firedNow;
}

/* Plain-words one-liner for the UI panel: what the world is doing to the
   player's money right now. */
export function worldSummaryLine(S, countryId) {
  const cid = countryId || (S && S.country);
  const st = getMarketState(S, cid);
  const cObj = getCountry(cid);
  const ratePct = (st.policyRate * 100).toFixed(1);
  if (!st.activeEvents.length) {
    return `The world is quiet for ${cObj.name} right now. The property market is ${st.state}, and the central bank rate is ${ratePct}%.`;
  }
  const names = st.activeEvents.map((e) => e.name).join(', ');
  /* v676bi - the subject is house prices, not "the property market": the Rental Market card names rents, and one word for both
     read as two screens disagreeing. */
  return `${names}, house prices in ${cObj.name} are ${st.state}, and the central bank rate is ${ratePct}%.`;
}

export function formatWorldRate(rate) {
  return `${(Number(rate) * 100).toFixed(1)}%`;
}

export function restoreWorldNewsScene(S,saved){const id=(saved?.key||'').replace(/^world_/,'');const ev=WORLD_EVENTS.find(x=>x.id===id);if(!ev)return null;const effect=saved.worldEffectSnapshot||eventAffectsCountry(ev,S.country);if(!effect)return null;return buildWorldEventScene(S,ev,effect);}
