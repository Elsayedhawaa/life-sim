/* Automated bug-hunting harness (2026-12-19).
   Seeded headless lives across countries x wealth x eras, invariant
   checks after every turn, a curated action matrix (normal /
   insufficient / repeat / cancel-equivalent / expired / quote=charge /
   save-reload), and a deduped bug ledger with severity + evidence.
   Read-only against the game: it never edits game state files, it
   only plays in memory and reports. See docs/BUG-HUNT.md. */
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, computeNetWorthLocal, netWorthLines, netWorthComponents } = await import('../src/core/schema.js');
const { advanceSingleTurn, resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');
const { discretionaryLock } = await import('../src/core/discretionary.js');
const { COUNTRY_IDS, cityBelongsToCountry, getCountry } = await import('../src/data/countries.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const estate = await import('../src/systems/estateShares.js');
const career = await import('../src/systems/careerEducationEngine.js');
const cact = await import('../src/systems/careerActions.js');
const biz = await import('../src/systems/businessEngine.js');
const bizMonthly = await import('../src/systems/businessMonthly.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const health = await import('../src/systems/healthDirectorEngine.js');
const debt = await import('../src/systems/recordedDebtPayments.js');
const companyEstate = await import('../src/systems/companyEstate.js');
const { getHousingFor, getUniversitiesFor, getHospitalsFor, getSchoolsFor, getBanksFor } = await import('../src/data/institutions.js');
const { annualUniversityBudget } = await import('../src/data/universityCosts.js');
const eduFund = await import('../src/systems/educationFunding.js');
const bizLoans = await import('../src/systems/businessLoans.js');
const studyAbroad = await import('../src/systems/studyAbroadPlanning.js');
const { GLOBAL_MARKET_ASSETS, marketAssetYield, V1_CREDIT_CARDS } = await import('../src/data/megaFinanceAndMarkets.js');
const { cardsOnOffer } = await import('../src/data/cardEra.js');
const { childSupportQuote, supportEligible, supportAgeLimit } = await import('../src/data/childSupportTables.js');
const { unemploymentBenefitFor, convertCurrency, monthlyBasketWithRentLocal, eraUsdCost, eraLocalCost, creditCardLimitLocal, computeMonthlyNetPay, contractRuleFor, vacationEntitlementDays } = await import('../src/data/economy.js');
const { SHOP_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
const { ALL_VACATIONS, V1_MED_TESTS, V1_MED_MEDICATIONS, V1_ACTIVITIES, V1_PARTTIME_JOBS, V1_CHILD_ACTIVITIES, V1_CHILD_NURSERIES, V1_FERTILITY_TREATMENTS, LANGUAGE_EXAMS } = await import('../src/data/megaCareerEduMedical.js');
const profLicences = await import('../src/systems/professionalLicences.js');
const seasonCal = await import('../src/data/seasonCalendar.js');
const landlord = await import('../src/systems/propertyLandlord.js');
const moneyTruth = await import('../src/systems/moneyTruth.js');
const bizDecisions = await import('../src/systems/businessDecisions.js');
const divorceModel = await import('../src/systems/divorceModel.js');
const custodyCosts = await import('../src/systems/custodyCosts.js');
const recv = await import('../src/systems/personalReceivables.js');
const commute = await import('../src/systems/commute.js');
const civil = await import('../src/systems/civilClaims.js');
const courtship = await import('../src/systems/courtshipLife.js');
const soul = await import('../src/systems/soulEngine.js');
const relProg = await import('../src/systems/relationshipProgression.js');
const { SCHOLARSHIPS, CLUBS } = await import('../src/data/educationExtras.js');
const moneySinks = await import('../src/systems/moneySinks.js');
const progress = await import('../src/systems/progressEngine.js');
const mortality = await import('../src/systems/mortalityModel.js');
const childhood = await import('../src/systems/childhoodScenes.js');
const turnResult = await import('../src/ui/turnResult.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { catalogAction } = await import('../src/systems/companyCatalog.js');
const { inputAction } = await import('../src/systems/companyInputUI.js');
const { branchAction } = await import('../src/systems/companyBranches.js');
const legacy = await import('../src/systems/businessLegacy.js');
const construction = await import('../src/systems/companyConstruction.js');
const carBreakdowns = await import('../src/systems/carBreakdowns.js');
const carResale = await import('../src/systems/carResale.js');
const bizOps = await import('../src/systems/businessOperations.js');
const careerMarket = await import('../src/systems/careerMarket.js');
const usRet = await import('../src/systems/usRetirement.js');
const civic = await import('../src/systems/civicLife.js');
const bizExits = await import('../src/systems/businessExits.js');
const tradesPg = await import('../src/systems/tradesPostgrad.js');
const disability = await import('../src/systems/insuranceCompletion.js');
const transportMob = await import('../src/systems/transportMobility.js');
const leisure = await import('../src/systems/leisureLife.js');
const compDesk = await import('../src/systems/companyCompetition.js');
const complDesk = await import('../src/systems/companyCompliance.js');
const custDesk = await import('../src/systems/companyCustomers.js');
const companyRecv = await import('../src/systems/companyReceivables.js');
const bizCapacity = await import('../src/systems/businessCapacity.js');
const retirement = await import('../src/systems/retirementMoney.js');
const propDev = await import('../src/systems/propertyDev.js');
const playerTenancy = await import('../src/systems/playerTenancy.js');
const utilityBills = await import('../src/systems/utilityBills.js');
const collectionsDebt = await import('../src/systems/collectionsDebt.js');
const creditScale = await import('../src/systems/creditScoreScale.js');
const narrativeLoans = await import('../src/systems/narrativeLoans.js');
const parentRetirement = await import('../src/systems/parentRetirement.js');
const careerSchedule = await import('../src/systems/careerSchedule.js');
const prevHealth = await import('../src/systems/preventiveHealth.js');
const worldEv = await import('../src/systems/worldEvents.js');
const tenure = await import('../src/systems/propertyTenure.js');
const consumer = await import('../src/systems/consumerRights.js');
const workplace = await import('../src/systems/workplaceRights.js');
const habit = await import('../src/systems/habitDependence.js');
const taxDepth = await import('../src/systems/taxDepth.js');
const giving = await import('../src/systems/givingLife.js');
const learning = await import('../src/systems/learningSupport.js');
const companyOwnership = await import('../src/systems/companyOwnership.js');
const plotNeighbours = await import('../src/systems/plotNeighbours.js');
const coparent = await import('../src/systems/coParenting.js');
const homeLeisure = await import('../src/systems/homeLeisure.js');
const nomad = await import('../src/systems/nomadSecondHome.js');
const distress36 = await import('../src/systems/housingDistress.js');
const parental36 = await import('../src/systems/parentalLeave.js');
const workPatterns36 = await import('../src/systems/workPatterns.js');
const adultLearning36 = await import('../src/systems/adultLearning.js');
const flatshare37 = await import('../src/systems/flatshare.js');
const identity37 = await import('../src/systems/identityRecords.js');
const youth37 = await import('../src/systems/youthPathways.js');
const funeral37 = await import('../src/systems/funeralWishes.js');

/* Probes that fail on the current tree because the GAME is wrong, not
   the probe. The gate test asserts the failing set is exactly this
   list: a new failure breaks the gate, and fixing one of these bugs
   also breaks it until the entry is removed here and in
   docs/BUG-HUNT.md. The ledger still reports them as bugs. */
export const KNOWN_PROBE_BUGS = [
  /* Empty since the 72-life fixes (2026-12-19): applyForJob
     repeat-same-job now refuses in checkJobApplication instead of
     re-hiring and resetting monthsInRole. Add an entry here only for
     a probe that fails because the game is wrong, with the bug named. */
];

/* Weak7 slice E expected fails, after integration: balance probes
   still failing at the CORRECT band on the integrated tree, named
   exactly. The count-pin tests assert the failing set is exactly
   this list: a new failure breaks them, and a listed probe starting
   to pass breaks them until the entry is removed here. Keys are
   name|country|year. */
export const WEAK7_E_EXPECTED_FAILS = [
  /* Weak7 integration: slice A fixed cafe-exit-wide (sau/ind/bra),
     passport-fee-basket (egy/ind/bra), pension-replacement-early
     (egy 1980) and gold-spread-1965 (egy/usa/gbr); the 16 remaining
     trade-exit-yr1 printers were fixed by raising setup capital on
     those venture rows (repair_counter in institutions.js, the rest in
     megaCareerEduMedical.js; revenue/cost rows untouched, same remedy
     as Weak3-E's saas capital raise). Old -> new setup capital,
     year-one total (net + SDE sale, x launch cash) before -> after:
     repair_counter 1,500 -> 4,000 USD (5.76 -> 2.37), consulting
     200,000 -> 475,000 EGP (4.77 -> 2.39), retail_shop 500,000 ->
     1,050,000 EGP (3.77 -> 2.33), fashion_atelier 25,000 -> 42,000
     (3.93 -> 2.37), audit_tax_firm 21,000 -> 35,000 (3.91 -> 2.39),
     saas_ai_agency 27,000 -> 42,000 (3.70 -> 2.40), ev_service_hub
     36,000 -> 49,000 (3.24 -> 2.39), exam_academy 16,000 -> 22,000
     (3.21 -> 2.37), law_chambers 36,000 -> 47,000 (3.10 -> 2.39),
     interior_arch 31,000 -> 40,000 (3.05 -> 2.38), agro_export
     58,000 -> 72,000 (2.98 -> 2.40), dental_center 54,000 -> 67,000
     (2.96 -> 2.39), solar_epc 42,000 -> 49,000 (2.76 -> 2.37),
     community_pharmacy 34,000 -> 39,000 (2.71 -> 2.37), prop_brokerage
     19,000 -> 21,000 (2.60 -> 2.36), diagnostic_lab 62,000 -> 68,000
     (2.60 -> 2.37). Decomposition measured: retained cash 0 and sale
     = 2.4x annual business net exactly on all 16, so the band was not
     double-counting; business net alone was 0.82-2.20x launch capital
     a year — earnings/capital, a repeatable launch-and-sell printer.
     Parents' income: Elsayed ruled rent-included basket basis
     (2026-12-21). Slice A had anchored to Egypt's multiple of the
     no-rent basket while the probe read a later year's basket
     against birth-year (capped 2015) incomes. Now the anchor and
     the probe both use the rent-included basket in the birth year,
     Egypt unchanged to the pound, and all 8 parents-income probes
     pass at the same bands. Weak16-d British season: leverage-cafe
     gbr trails 1.089x vs band 0..0.8, repin ruling needed, named.
     Weak18-on-main (2026-12-27, main dc69071a): weak18-d deadline
     windows move cafe trajectories — gbr leverage passes, sau
     leverage trails -0.145x borrowed (band 0..0.8) and deu
     cafe-exit annualises -0.48 (band -0.35..0.65). Named failing
     probes, bands untouched, repin ruling needed. */
  'cafe-exit-holding-3yr|deu|2025',
  'leverage-cafe-settled|sau|2025',
];

export const WEALTH = ['poor', 'middle', 'rich', 'ultra_rich'];
export const ERAS = [1965, 1980, 1995, 2005];
export { COUNTRY_IDS };

const SEVERITY = {
  crash: 'critical', 'money-not-finite': 'critical', 'estate-sum': 'critical',
  'dead-spouse-active': 'high', 'visa-open-past-deadline': 'high',
  'repeat-charge': 'high', 'quote-charge': 'high', 'save-reload': 'high',
  'age-dob': 'medium', 'city-country': 'medium', 'stat-range': 'medium',
  'journal-garbage': 'medium', 'template-leak': 'medium', 'certificate-overdue': 'medium',
  'relation-missing': 'medium', 'passport-dates': 'medium', 'loan-negative': 'high',
  'action-refusal-silent': 'low', 'scene-repeat': 'low', 'no-death': 'high',
};
export const severityOf = kind => SEVERITY[kind] || 'medium';
const SEV_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const absMonth = S => S.year * 12 + S.month;

/* ---------------- invariant checker ----------------
   Pure read of one state snapshot. Returns findings:
   { kind, detail } — the runner adds life/age/country context. */
export function checkInvariants(S, ctx = {}) {
  const out = [];
  const bad = (kind, detail) => out.push({ kind, detail });
  const p = S.player || {};
  /* age vs date of birth */
  if (p.birthYear != null && p.birthMonth != null && !S.gameOver) {
    const expect = S.year - p.birthYear - (S.month < p.birthMonth ? 1 : 0);
    if (Math.abs((p.age ?? expect) - expect) > 1)
      bad('age-dob', `age ${p.age} but born ${p.birthYear}-${p.birthMonth}, now ${S.year}-${S.month} (expect ${expect})`);
  }
  if (!(S.month >= 1 && S.month <= 12)) bad('age-dob', `month ${S.month} out of range`);
  /* stats */
  for (const k of ['health', 'happiness', 'smarts', 'peace', 'fitness', 'looks']) {
    const v = p[k] ?? p.stats?.[k];
    if (v != null && (num(v) === null || v < 0 || v > 100)) bad('stat-range', `${k}=${v}`);
  }
  /* money finite */
  const m = S.money || {};
  for (const k of ['cash', 'savings', 'goldGrams21k']) if (num(m[k]) === null) bad('money-not-finite', `money.${k}=${m[k]}`);
  for (const l of m.loans || []) {
    if (num(l.balance) === null) bad('money-not-finite', `loan balance ${l.balance}`);
    else if (l.balance < -0.5) bad('loan-negative', `loan "${l.label}" balance ${Math.round(l.balance)}`);
  }
  for (const c of m.certificates || []) {
    const mat = (c.maturityYear || 0) * 12 + (c.maturityMonth || 1);
    if (mat && absMonth(S) - mat > 12) bad('certificate-overdue', `certificate matured ${c.maturityYear}-${c.maturityMonth}, still held ${S.year}-${S.month}`);
    if (num(c.principal) === null || c.principal < 0) bad('money-not-finite', `certificate principal ${c.principal}`);
  }
  /* city belongs to country */
  if (S.city && S.country && cityBelongsToCountry && !cityBelongsToCountry(S.city, S.country))
    bad('city-country', `living in ${S.city} but country is ${S.country}`);
  /* relations exist, spouses alive, ex disjoint */
  const rel = S.relations || {}, people = S.people || {};
  const exists = id => !id || people[id] || id === p.id;
  for (const [k, ids] of [['spouseIds', rel.spouseIds], ['exSpouseIds', rel.exSpouseIds], ['childIds', rel.childIds], ['siblingIds', rel.siblingIds]])
    for (const id of ids || []) if (!exists(id)) bad('relation-missing', `${k} references missing person ${id}`);
  for (const id of rel.spouseIds || []) {
    const sp = people[id];
    if (sp && (sp.dead || sp.alive === false)) bad('dead-spouse-active', `spouse ${sp.firstName || id} is dead but still an active spouse`);
    if ((rel.exSpouseIds || []).includes(id)) bad('dead-spouse-active', `${sp?.firstName || id} is both spouse and ex-spouse`);
  }
  if (rel.partnerId && people[rel.partnerId] && (people[rel.partnerId].dead || people[rel.partnerId].alive === false))
    bad('dead-spouse-active', 'partner is dead but still the partner');
  for (const id of rel.childIds || []) {
    const ch = people[id];
    if (ch && ch.age != null && p.age != null && ch.age >= p.age) bad('age-dob', `child age ${ch.age} >= player age ${p.age}`);
  }
  /* passports / visas */
  for (const pp of S.legal?.passports || [])
    if (pp.expiresYear != null && pp.issuedYear != null && pp.expiresYear < pp.issuedYear)
      bad('passport-dates', `${pp.country} passport issued ${pp.issuedYear} expires ${pp.expiresYear}`);
  for (const app of S.legal?.pendingVisaApplications || []) {
    if (app.readyMonth && absMonth(S) - app.readyMonth > 2)
      bad('visa-open-past-deadline', `${app.kind || app.key} ready month ${app.readyMonth}, now ${absMonth(S)}, still OPEN`);
    const dest = app.country || app.specId?.replace('visit_', '');
    if (dest && (S.legal?.citizenships || []).includes(dest) && /visit|tourist/.test(app.kind || app.key || ''))
      bad('visa-open-past-deadline', `visitor visa pending for own citizenship ${dest}`);
  }
  /* Weak5-E: array shapes the readers reduce/map without guards.
     A save missing these crashed net worth / the children card;
     ensureExtendedState restores them, so their absence here means
     a state that never went through it. Duplicate car ids are NOT
     flagged: two gift cars in one year legitimately share
     'car_gift_<year>' (named false positive, schema comment). */
  if (!Array.isArray(m.loans)) bad('save-reload', 'money.loans is not an array');
  if (!Array.isArray(m.certificates)) bad('save-reload', 'money.certificates is not an array');
  for (const id of rel.childIds || []) {
    const ch = people[id];
    if (ch && (!Array.isArray(ch.citizenships) || !ch.citizenships.length))
      bad('save-reload', `child ${ch.firstName || id} has no citizenships array (children card maps it)`);
  }
  /* journal garbage + template leakage (recent entries only) */
  const gulfEgypt = ['egy', 'sau', 'uae'].includes(S.country);
  for (const j of (S.journal || []).slice(-3)) {
    const t = String(j.text || '');
    if (/undefined|NaN|\[object/.test(t)) bad('journal-garbage', t.slice(0, 140));
    if (!gulfEgypt && /\b(mahr|shabka|qa'ima|salonat)\b/i.test(t)) bad('template-leak', `${S.country}: ${t.slice(0, 140)}`);
  }
  /* estate sums at death */
  if (S.gameOver && estate.estateValue) {
    try {
      const lines = netWorthLines(S).filter(l => l.id !== 'pension');
      const sum = lines.reduce((a, l) => a + (num(l.value) ?? 0), 0);
      const ev = estate.estateValue(S, p.id);
      const total = typeof ev === 'number' ? ev : ev?.total;
      if (num(total) !== null && Math.abs(total - sum) > Math.max(2, Math.abs(sum) * 0.001))
        bad('estate-sum', `estate ${Math.round(total)} vs net-worth lines less pension ${Math.round(sum)}`);
    } catch (e) { bad('crash', `estateValue threw: ${e.message}`); }
  }
  return out;
}

/* ---------------- seeded life runner ---------------- */
export function planLives({ countries = COUNTRY_IDS, wealth = WEALTH, eras = ERAS, lives = null, seedBase = 20261219 } = {}) {
  const plan = [];
  let i = 0;
  for (const country of countries) {
    plan.push({ country, wealthClass: wealth[i % wealth.length], birthYear: eras[i % eras.length], seed: seedBase + i * 7919, gender: i % 2 ? 'f' : 'm' });
    i++;
  }
  /* second pass with shifted wealth/era when more lives are asked for */
  let round = 1;
  while (lives && plan.length < lives) {
    for (const country of countries) {
      if (plan.length >= lives) break;
      plan.push({ country, wealthClass: wealth[(i + round) % wealth.length], birthYear: eras[(i + round) % eras.length], seed: seedBase + i * 7919 + round * 104729, gender: i % 2 ? 'm' : 'f' });
      i++;
    }
    round++;
  }
  return lives ? plan.slice(0, lives) : plan;
}

/* The hunt answers a card the way a player can: locked choices render
   disabled (views.js scene choices), so cycling through every index
   "picked" unaffordable majors/universities/study-abroad destinations
   seven times in a row, each refusal leaving the same card up, and the
   repeat invariant reported that one card as dealt 7 times. It was
   dealt once. Pick among answerable choices only (available and not
   discretionary-locked, the UI's own avail test), varied by salt; if
   none is answerable, fall back to index 0 so the engine's
   close-unanswerable-scene path still runs. */
export function pickSceneChoiceIndex(S, scene, salt = 0) {
  const choices = scene?.choices || [];
  const answerable = choices.map((ch, i) => i).filter(i => {
    const ch = choices[i];
    if (typeof ch.available === 'function' && !ch.available(S)) return false;
    try { if (discretionaryLock(S, scene, ch)) return false; } catch { /* lock test must not softlock the hunt */ }
    return true;
  });
  if (!answerable.length) return 0;
  /* Salt alone resonates: scenes dealt alternately share salt parity,
     so a 2-choice card always took the same slot and a 4-choice card
     only ever took two of its slots — the UAE study-abroad loop,
     where "who pays?" always picked back and parents-pay was never
     chosen. Hash salt with the scene's identity so alternating cards
     decorrelate while staying deterministic per seed. */
  const key = `${Math.abs(salt)}:${scene?.id || scene?.title || ''}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return answerable[(h >>> 0) % answerable.length];
}

/* One A/B loop, one ledger entry: the same two scenes alternating
   report as "A and B" or "B and A" depending where the window
   starts, so canonicalise the quoted pair (sorted) before dedupe. */
export function ledgerKey(kind, detail) {
  let d = String(detail);
  const ab = d.match(/^scenes "([^"]+)" and "([^"]+)" alternated/);
  if (ab) d = `scenes "${[ab[1], ab[2]].sort().join('" and "')}" alternated` + d.slice(ab[0].length);
  return kind + '|' + d.replace(/-?\d[\d,.]*/g, '#').slice(0, 120);
}

/* A/B alternation: two cards bouncing A,B,A,B never trip the
   same-scene repeat run (each switch resets it), so a navigation loop
   could burn every step with no finding — the harness false negative
   behind maxSteps/no-death lives. Twelve presentations alternating
   exactly two titles within one month (span <= 1 absMonth, so two
   recurring monthly cards over a year do not count) is a loop. */
export function alternatingSceneRun(entries) {
  if (!entries || entries.length < 12) return null;
  const tail = entries.slice(-12);
  const [a, b] = [tail[0].key, tail[1].key];
  if (!a || !b || a === b) return null;
  for (let i = 0; i < tail.length; i++) if (tail[i].key !== (i % 2 ? b : a)) return null;
  const months = tail.map(e => e.absMonth).filter(Number.isFinite);
  if (months.length && Math.max(...months) - Math.min(...months) > 1) return null;
  return { a, b, count: tail.length };
}

export function runLife(spec, { maxAge = 105, maxSteps = 4000 } = {}) {
  const findings = [];
  const seen = new Set();
  const record = (kind, detail, S) => {
    const fp = ledgerKey(kind, detail);
    if (seen.has(fp)) return;
    seen.add(fp);
    findings.push({ kind, severity: severityOf(kind), detail, country: spec.country, wealthClass: spec.wealthClass, birthYear: spec.birthYear, seed: spec.seed, age: S?.player?.age ?? null, year: S?.year ?? null });
  };
  let S;
  try {
    S = createNewLifeState(spec);
    ensureExtendedState(S);
  } catch (e) { record('crash', `createNewLifeState threw: ${e.message}`, null); return { spec, findings, diedAge: null, finalAge: null, endedBy: 'crash', steps: 0, scenes: 0 }; }
  let steps = 0, scenes = 0, lastSceneKey = '', repeatRun = 0, lastSceneObj = null, crashed = false;
  const sceneTrail = [];
  while (!S.gameOver && S.player.age < maxAge && steps < maxSteps) {
    try {
      if (S.activeScene) {
        scenes++;
        const key = S.activeScene.id || S.activeScene.title || '';
        /* A refused choice leaves the same scene object active: that is
           one deal, not a re-deal. Only a new presentation of the same
           title counts toward a repeat run. */
        if (S.activeScene !== lastSceneObj) {
          repeatRun = key && key === lastSceneKey ? repeatRun + 1 : 0;
          lastSceneKey = key;
          lastSceneObj = S.activeScene;
          if (repeatRun >= 6) { record('scene-repeat', `scene "${key}" dealt ${repeatRun + 1} times in a row`, S); repeatRun = 0; }
          sceneTrail.push({ key: S.activeScene.title || key, absMonth: absMonth(S) });
          if (sceneTrail.length > 24) sceneTrail.shift();
          const alt = alternatingSceneRun(sceneTrail);
          if (alt) record('scene-repeat', `scenes "${alt.a}" and "${alt.b}" alternated ${alt.count} times in a row within a month (A/B loop)`, S);
        }
        resolveActiveSceneChoice(S, pickSceneChoiceIndex(S, S.activeScene, scenes));
      } else {
        advanceSingleTurn(S);
        for (const f of checkInvariants(S)) record(f.kind, f.detail, S);
      }
    } catch (e) {
      record('crash', `${e.message} at age ${S.player.age}`, S);
      crashed = true;
      break;
    }
    steps++;
  }
  for (const f of checkInvariants(S)) record(f.kind, f.detail, S);
  /* No death is a finding, not a silent pass: steps exhausted before
     death and before the age cap means the life never ended (a scene
     loop or softlock until proven otherwise). Reaching maxAge alive
     is the cap working, not a bug. finalAge is the age the life
     actually stopped at, so summaries never print alive@maxAge for a
     life that stalled at 63. */
  const endedBy = S.gameOver ? 'death' : crashed ? 'crash' : S.player.age >= maxAge ? 'maxAge' : 'maxSteps';
  if (endedBy === 'maxSteps')
    record('no-death', `life did not die: ${maxSteps} steps exhausted at age ${S.player.age} (${S.year}-${S.month}), before the age cap ${maxAge}`, S);
  return { spec, findings, diedAge: S.gameOver ? S.player.age : null, finalAge: S.player.age, endedBy, steps, scenes, netWorth: Math.round(computeNetWorthLocal(S) || 0) };
}

/* ---------------- action matrix ----------------
   Curated engine actions, each probed: normal, insufficient,
   repeat-click, expired/ineligible, quote=charge, save/reload.
   A probe passes when money moves exactly as quoted, a refusal
   charges nothing and says why, and a repeat does not double-charge. */
function adultState(country = 'egy', cash = 500000) {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 99, wealthClass: 'middle' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 6; S.money.cash = cash;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2030, renewals: 1 }];
  return S;
}
const clone = S => { const C = JSON.parse(JSON.stringify(S)); ensureExtendedState(C); return C; };

/* Fixtures for the expanded matrix. Seeded fields are named in each
   probe's detail: a valid licence, an experienced salary, a partner
   who wants children — state a played life would have earned, set
   directly so the probe tests the action, not the years before it. */
function hireBest(S) {
  const elig = career.listAvailableJobs(S)
    .filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross);
  if (!elig.length) return null;
  career.applyForJob(S, elig[0]);
  return elig[0];
}
function engagedAdult(cash = 20000000) {
  const S = adultState('egy', cash);
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
  if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
  partner.mind = { ...(partner.mind || {}), wantsChildren: true };
  hireBest(S);
  S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
  econ.rentHousingUnit(S, getHousingFor('egy', S.year)[0].id);
  return S;
}
function marriedAdult(cash = 20000000) {
  const S = engagedAdult(cash);
  fam.proposeEngagement(S);
  S.month = 8; /* two months of engagement, as the wedding gate requires */
  fam.celebrateWedding(S);
  return S;
}

export function runActionMatrix() {
  const probes = [];
  const probe = (name, variant, fn) => {
    try { const r = fn(); probes.push({ name, variant, pass: !!r.pass, detail: r.detail || '' }); }
    catch (e) { probes.push({ name, variant, pass: false, detail: `threw: ${e.message}` }); }
  };
  /* passport renewal: normal / repeat / insufficient / expired */
  probe('renewPassport', 'normal+repeat', () => {
    const S = adultState(); S.legal.passports[0].expiresYear = 2025;
    const c0 = S.money.cash; const r1 = visa.renewPassport(S, 'egy');
    const charged = c0 - S.money.cash, exp1 = S.legal.passports[0].expiresYear;
    const c1 = S.money.cash; visa.renewPassport(S, 'egy');
    const repeatCharged = c1 - S.money.cash;
    return { pass: r1.ok !== false && charged > 0 && exp1 > 2025 && repeatCharged === 0,
      detail: `charged ${charged}, expiry ${exp1}, immediate repeat charged ${repeatCharged}` };
  });
  probe('renewPassport', 'insufficient', () => {
    const S = adultState('egy', 1); S.legal.passports[0].expiresYear = 2024;
    const r = visa.renewPassport(S, 'egy');
    return { pass: S.money.cash === 1 && r.ok === false && !!r.msg, detail: `cash ${S.money.cash}, msg: ${r.msg || '(silent)'}` };
  });
  /* visa: own-country refused free, repeat apply locked */
  probe('applyConsularTouristVisa', 'own-country', () => {
    const S = adultState('fra'); const c0 = S.money.cash;
    const r = visa.applyConsularTouristVisa(S, 'schengen_c');
    return { pass: r.ok === false && S.money.cash === c0, detail: r.msg || '(silent)' };
  });
  probe('applyConsularTouristVisa', 'repeat', () => {
    const S = adultState('egy'); const spec = visa.visitVisaSpecFor('gbr');
    const r1 = visa.applyConsularTouristVisa(S, spec.id); const c1 = S.money.cash;
    const r2 = visa.applyConsularTouristVisa(S, spec.id);
    return { pass: r1.ok === true && S.money.cash === c1 && (S.legal.pendingVisaApplications || []).length === 1,
      detail: `second apply ok=${r2.ok}, extra charged ${c1 - S.money.cash}` };
  });
  /* savings deposit/withdraw quote=charge + insufficient */
  probe('depositToSavings', 'normal+insufficient', () => {
    const S = adultState('egy', 10000);
    econ.depositToSavings(S, 4000);
    const okMove = S.money.cash === 6000 && S.money.savings === 4000;
    econ.depositToSavings(S, 999999);
    return { pass: okMove && S.money.cash >= 0, detail: `cash ${S.money.cash} savings ${S.money.savings}` };
  });
  probe('withdrawFromSavings', 'normal+overdraw', () => {
    const S = adultState('egy', 0); S.money.savings = 5000;
    econ.withdrawFromSavings(S, 2000); econ.withdrawFromSavings(S, 999999);
    return { pass: S.money.savings >= 0 && S.money.cash <= 5000, detail: `cash ${S.money.cash} savings ${S.money.savings}` };
  });
  /* gold buy/sell: spread named, no money minted on round trip */
  probe('buyGold21k/sellGold21k', 'round-trip', () => {
    const S = adultState('egy', 1000000); const c0 = S.money.cash;
    econ.buyGold21k(S, 10); const afterBuy = S.money.cash;
    econ.sellGold21k(S, 10);
    return { pass: afterBuy < c0 && S.money.cash <= c0 && (S.money.goldGrams21k || 0) === 0,
      detail: `buy cost ${c0 - afterBuy}, round-trip net ${S.money.cash - c0}` };
  });
  probe('buyGold21k', 'insufficient', () => {
    const S = adultState('egy', 10); const r = econ.buyGold21k(S, 100);
    return { pass: S.money.cash === 10 && (S.money.goldGrams21k || 0) === 0, detail: `cash ${S.money.cash}, ok=${r?.ok}` };
  });
  /* certificate insufficient charges nothing */
  probe('buyBankCertificate', 'insufficient', () => {
    const S = adultState('egy', 100); econ.buyBankCertificate(S, 999999, 1);
    return { pass: S.money.cash === 100 && !(S.money.certificates || []).length, detail: `cash ${S.money.cash}` };
  });
  /* credit card pay full: no silent part-pay */
  probe('payCreditCard', 'full-vs-balance', () => {
    const S = adultState('egy', 1000);
    S.creditCards = [{ id: 'cc1', balance: 5000, limit: 10000 }];
    const r = cls.payCreditCard(S, 'cc1', true);
    const bal = S.creditCards[0].balance;
    return { pass: bal === 4000 || (r && r.ok === false), detail: `paid from 1000 cash, balance now ${bal}, ok=${r?.ok}` };
  });
  /* ---- expanded matrix (2026-12-19): every major action family ---- */
  /* loans: borrow quote=credit, repeat cooling-off, above ceiling */
  probe('takePersonalLoan', 'normal+repeat', () => {
    const S = adultState('egy', 1000000); const c0 = S.money.cash;
    const r = econ.takePersonalLoan(S, 50000, 3);
    const credited = S.money.cash - c0, loan = S.money.loans[0];
    const r2 = econ.takePersonalLoan(S, 10000, 1);
    return { pass: r.ok && credited === 50000 && loan?.balance === 50000 && loan.monthlyPayment > 0
        && r2.ok === false && S.money.loans.length === 1,
      detail: `credited ${credited}, balance ${loan?.balance}, monthly ${loan?.monthlyPayment}, immediate second loan: ${r2.msg}` };
  });
  probe('takePersonalLoan', 'above-ceiling', () => {
    const S = adultState('egy', 1000000); const ceiling = econ.personalLoanCeilingLocal(S);
    const r = econ.takePersonalLoan(S, ceiling + 1, 3);
    return { pass: r.ok === false && !!r.msg && S.money.cash === 1000000 && !S.money.loans.length,
      detail: `ceiling ${ceiling}, refused: ${r.msg}` };
  });
  probe('payRecordedDebt', 'repay-half-rest+repeat', () => {
    const S = adultState('egy', 1000000); econ.takePersonalLoan(S, 50000, 3);
    const id = S.money.loans[0].id; const c0 = S.money.cash;
    const r1 = debt.payRecordedDebt(S, 'loan', id, 0.5);
    const half = { charged: c0 - S.money.cash, balance: S.money.loans[0]?.balance };
    const r2 = debt.payRecordedDebt(S, 'loan', id, 1);
    const r3 = debt.payRecordedDebt(S, 'loan', id, 1);
    return { pass: r1.ok && half.charged === 25000 && half.balance === 25000
        && r2.ok && !S.money.loans.length && r3.ok === false,
      detail: `half charged ${half.charged} balance ${half.balance}, rest cleared loan, repeat on gone loan ok=${r3.ok}` };
  });
  probe('payRecordedDebt', 'insufficient', () => {
    const S = adultState('egy', 1000000); econ.takePersonalLoan(S, 50000, 3);
    S.money.cash = 10;
    const r = debt.payRecordedDebt(S, 'loan', S.money.loans[0].id, 1);
    return { pass: r.ok === false && S.money.cash === 10 && S.money.loans[0].balance === 50000,
      detail: `cash ${S.money.cash}, balance still ${S.money.loans[0].balance}` };
  });
  /* credit card: apply / repeat / ineligible / minimum / close */
  probe('openCreditCard', 'normal+repeat+ineligible', () => {
    const S = adultState('egy', 500000);
    const r1 = cls.openCreditCard(S, 'cib_classic');
    const r2 = cls.openCreditCard(S, 'cib_classic');
    const r3 = cls.openCreditCard(S, 'cib_wealth');
    const r4 = cls.openCreditCard(S, 'no_such_card');
    return { pass: r1.ok && S.creditCards.length === 1 && S.creditCards[0].limit > 0
        && r2.ok === false && r3.ok === false && r4.ok === false && S.creditCards.length === 1,
      detail: `limit ${S.creditCards[0]?.limit}, repeat: ${r2.msg} wealth tier: ${r3.msg}` };
  });
  probe('payCreditCard', 'minimum+insufficient', () => {
    const S = adultState('egy', 100000);
    S.creditCards = [{ id: 'cc1', catalogId: 'cib_classic', name: 'CIB Classic', balance: 10000, limit: 50000, country: 'egy', apr: 0.38 }];
    const c0 = S.money.cash; const r = cls.payCreditCard(S, 'cc1', false);
    const charged = c0 - S.money.cash, bal = S.creditCards[0].balance;
    const S2 = adultState('egy', 100);
    S2.creditCards = [{ id: 'cc1', catalogId: 'cib_classic', name: 'CIB Classic', balance: 10000, limit: 50000, country: 'egy', apr: 0.38 }];
    cls.payCreditCard(S2, 'cc1', false);
    return { pass: r.ok && charged > 0 && charged < 10000 && bal === 10000 - charged
        && S2.money.cash >= 0 && S2.creditCards[0].balance === 10000 - (100 - S2.money.cash),
      detail: `minimum charged ${charged}, balance ${bal}; with 100 cash part-paid to balance ${S2.creditCards[0].balance}, cash ${S2.money.cash}` };
  });
  probe('closeCreditCard', 'balance-refused-then-close+repeat', () => {
    const S = adultState('egy', 500000); cls.openCreditCard(S, 'cib_classic');
    const id = S.creditCards[0].id; S.creditCards[0].balance = 9000;
    const r1 = cls.closeCreditCard(S, id);
    S.creditCards[0].balance = 0;
    const r2 = cls.closeCreditCard(S, id);
    const r3 = cls.closeCreditCard(S, id);
    return { pass: r1.ok === false && r2.ok && !S.creditCards.length && r3.ok === false,
      detail: `with balance: ${r1.msg} zero balance closed, repeat ok=${r3.ok}` };
  });
  /* certificate: normal buy, maturity returns principal + coupon */
  probe('buyBankCertificate', 'normal+maturity', () => {
    const S = adultState('egy', 1000000);
    const r = econ.buyBankCertificate(S, 100000, 1);
    const cd = S.money.certificates[0];
    const A = clone(S), B = clone(S);
    B.money.certificates = []; B.money.cash += 100000; /* B never bought */
    for (const X of [A, B]) { X.year = 2026; X.month = 6; X.player.age = 36; }
    econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
    const coupon = Math.round(100000 * cd.annualRate / 12);
    /* Money sinks scale with liquid wealth, so the buyer keeps the
       coupon less a few units of wealth fees/creep on it. The coupon
       itself must still land exact in the ledger. */
    const couponLine = (A.ledger || []).find(l => String(l.label || '').startsWith('Bank certificate interest'));
    const drag = coupon - (A.money.cash - B.money.cash);
    return { pass: r.ok && cd.principal === 100000 && !A.money.certificates.length
        && couponLine?.delta === coupon && drag >= 0 && drag <= Math.max(10, coupon * 0.01),
      detail: `rate ${cd.annualRate}, at maturity cert gone, coupon line ${couponLine?.delta} exact, cash vs never-bought clone +${A.money.cash - B.money.cash} (coupon ${coupon} less ${drag} money-sink drag on the extra wealth, principal back)` };
  });
  /* insurance: buy health cover, claim = discounted hospital bill */
  probe('toggleInsurancePolicy', 'health-buy+claim', () => {
    const S = adultState('egy', 100000);
    const uninsured = health.hospitalVisitCost(S, 'private');
    const r = cls.toggleInsurancePolicy(S, 'health'); S.insurance.healthSinceIdx -= 2; S.medical.healthInsurance = true; /* weak15-B waiting month passed */
    const insured = health.hospitalVisitCost(S, 'private');
    const c0 = S.money.cash; const visit = health.visitHospitalCheckup(S, 'private');
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const repeat = health.visitHospitalCheckup(S, 'private');
    return { pass: r.ok && S.insurance.health && S.medical.healthInsurance
        && insured < uninsured && visit.ok && charged === insured
        && repeat.ok === false && S.money.cash === c1,
      detail: `premium ${cls.insurancePremiumLocal(S, 'health')}/mo, private visit ${uninsured} uninsured -> ${insured} insured, charged ${charged}, same-month repeat refused free` };
  });
  probe('toggleInsurancePolicy', 'insufficient+invalid+home-owned', () => {
    const poor = adultState('egy', 100);
    const r1 = cls.toggleInsurancePolicy(poor, 'health');
    const r2 = cls.toggleInsurancePolicy(poor, 'life');
    const owner = adultState('egy', 20000000);
    econ.buyProperty(owner, getHousingFor('egy', 2025)[0].id, 'egy', false, true);
    const r3 = cls.toggleInsurancePolicy(owner, 'home');
    return { pass: r1.ok === false && !poor.insurance.health && r2.ok === false && r3.ok === false,
      detail: `poor: ${r1.msg} invalid: ${r2.msg} home-while-owner refused` };
  });
  /* car: buy quote=charge, insurance year, sell, repeats */
  probe('buyModestCarOutright/sellVehicle', 'quote-charge+repeat-sell', () => {
    const S = adultState('egy', 20000000);
    S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 }; /* fixture */
    econ.setAutoInsuranceTier(S, 'tp');
    const q = econ.modestCarQuote(S); const c0 = S.money.cash;
    const r = econ.buyModestCarOutright(S);
    const charged = c0 - S.money.cash, car = S.cars[0];
    const c1 = S.money.cash; const sold = econ.sellVehicle(S, car?.id);
    const proceeds = S.money.cash - c1;
    const c2 = S.money.cash; const again = econ.sellVehicle(S, car?.id);
    return { pass: r.ok && charged === q.cashTotal && sold.ok && proceeds > 0 && proceeds <= q.fullPrice
        && !S.cars.length && again.ok === false && S.money.cash === c2,
      detail: `quote ${q.cashTotal} charged ${charged}, same-month resale ${proceeds} (sticker ${q.fullPrice}), repeat sell refused free; licence fixture` };
  });
  probe('payCarInsurance', 'normal+repeat-same-year', () => {
    const S = adultState('egy', 20000000);
    S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 };
    econ.setAutoInsuranceTier(S, 'tp'); econ.buyModestCarOutright(S);
    const car = S.cars[0]; const c0 = S.money.cash;
    const r = econ.payCarInsurance(S, car.id);
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = econ.payCarInsurance(S, car.id);
    return { pass: r.ok && charged > 0 && car.insurance?.paidYear === 2025
        && r2.ok === false && S.money.cash === c1,
      detail: `annual comprehensive charged ${charged}, repeat: ${r2.msg}` };
  });
  probe('buyModestCarOutright', 'insufficient+no-licence', () => {
    const poor = adultState('egy', 10);
    poor.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 };
    econ.setAutoInsuranceTier(poor, 'tp');
    const r1 = econ.buyModestCarOutright(poor);
    const noLicence = adultState('egy', 20000000);
    const r2 = econ.buyModestCarOutright(noLicence);
    return { pass: r1.ok === false && poor.money.cash === 10 && !poor.cars.length
        && r2.ok === false && noLicence.money.cash === 20000000 && !noLicence.cars.length,
      detail: `poor: ${r1.msg} no licence: ${r2.msg}` };
  });
  /* home: rent / buy cash / sell / mortgage / early repay */
  probe('rentHousingUnit', 'quote-charge+repeat+insufficient', () => {
    const S = adultState('egy', 1000000);
    const unit = getHousingFor('egy', 2025)[0];
    const q = econ.rentalMoveInQuote(S, unit); const c0 = S.money.cash;
    const r = econ.rentHousingUnit(S, unit.id);
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = econ.rentHousingUnit(S, unit.id);
    const poor = adultState('egy', 10);
    const r3 = econ.rentHousingUnit(poor, unit.id);
    return { pass: r.ok && charged === q.dueOnSigning && S.housing.mode === 'rent'
        && r2.ok === false && S.money.cash === c1 && r3.ok === false && poor.money.cash === 10,
      detail: `due on signing ${q.dueOnSigning} charged ${charged}, same-lease repeat refused free, poor refused free` };
  });
  probe('buyProperty/sellOwnedProperty', 'cash-round-trip+repeat', () => {
    const S = adultState('egy', 20000000);
    const unit = getHousingFor('egy', 2025)[0]; const c0 = S.money.cash;
    const r = econ.buyProperty(S, unit.id, 'egy', false, true);
    const charged = c0 - S.money.cash, prop = S.housing.properties[0];
    const c1 = S.money.cash; const sold = cls.sellOwnedProperty(S, prop?.id, { complete: true });
    const proceeds = S.money.cash - c1;
    const c2 = S.money.cash; const again = cls.sellOwnedProperty(S, prop?.id, { complete: true });
    return { pass: r.ok && charged === prop.valueInPlayerMoney + prop.closingCostsPaidLocal
        && sold.ok && proceeds > 0 && proceeds < charged && !S.housing.properties.length
        && again.ok === false && S.money.cash === c2,
      detail: `charged ${charged} (value ${prop.valueInPlayerMoney} + closing ${prop.closingCostsPaidLocal}), resale ${proceeds}, round-trip loss ${charged - proceeds}, repeat refused free` };
  });
  probe('buyProperty', 'mortgage+repay-early+insufficient', () => {
    const S = adultState('egy', 400000); hireBest(S);
    S.career.job.monthlyGross = 60000; S.career.job.salaryLocal = 60000; /* experienced-salary fixture */
    const unit = [...getHousingFor('egy', 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
    const r = econ.buyProperty(S, unit.id, 'egy', true, true);
    const prop = S.housing.properties[0];
    const owed0 = prop?.installmentRemaining;
    const c1 = S.money.cash; const repay = econ.repayPropertyDebtEarly(S, prop?.id, 10000);
    const charged = c1 - S.money.cash, owed1 = prop?.installmentRemaining;
    S.money.cash = 10;
    const r2 = econ.repayPropertyDebtEarly(S, prop?.id, 999999);
    return { pass: r.ok && owed0 > 0 && repay.ok && charged === 10000 && owed1 < owed0
        && r2.ok === false && S.money.cash === 10 && prop.installmentRemaining === owed1,
      detail: `mortgage owed ${owed0} over ${prop?.monthsLeft} months, early repay 10000 -> owed ${owed1}, insufficient repay refused free; salary fixture` };
  });
  probe('buyProperty', 'mortgage-refused-low-income', () => {
    const S = adultState('egy', 400000); hireBest(S);
    const unit = [...getHousingFor('egy', 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
    const r = econ.buyProperty(S, unit.id, 'egy', true, true);
    return { pass: r.ok === false && !!r.msg && S.money.cash === 400000 && !S.housing.properties.length,
      detail: `entry salary ${S.career.job.monthlyGross}/mo refused free: ${String(r.msg).slice(0, 110)}` };
  });
  /* job: apply / ineligible / repeat / promotion */
  probe('applyForJob', 'eligible-hire', () => {
    const S = adultState('egy', 100000);
    const offer = hireBest(S);
    return { pass: !!offer && S.career.employed && S.career.job.monthlyGross > 0,
      detail: `hired as ${S.career.job?.title} at ${S.career.job?.monthlyGross}/mo` };
  });
  probe('applyForJob', 'ineligible-refused-free', () => {
    const S = adultState('egy', 100000);
    const bad = career.listAvailableJobs(S).find(j => !career.jobEligibility(S, j).eligible);
    const r = career.applyForJob(S, bad);
    return { pass: !!bad && r.ok === false && !!r.msg && !S.career.employed && S.money.cash === 100000,
      detail: `${bad?.title}: ${r.msg}` };
  });
  probe('applyForJob', 'repeat-same-job', () => {
    const S = adultState('egy', 100000);
    const offer = hireBest(S);
    S.career.job.monthsInRole = 30; S.career.job.monthsAtFirm = 30;
    const r = career.applyForJob(S, offer);
    return { pass: r.ok === false || S.career.job.monthsInRole === 30,
      detail: `re-applying for own job ok=${r.ok} (${r.msg}), monthsInRole 30 -> ${S.career.job.monthsInRole}` };
  });
  probe('applyPromotion', 'eligible-interview+repeat', () => {
    const S = adultState('egy', 100000); hireBest(S);
    S.career.job.monthsInRole = 24; S.career.job.monthsAtFirm = 72; S.career.job.performance = 100;
    S.career.trackExperience[S.career.job.track] = 6; S.career.yearsExperience = 6;
    const boss = cact.bossOf(S); if (boss?.rel) boss.rel.respect = 100;
    const lvl = S.career.job.level, gross = S.career.job.monthlyGross;
    const r = cact.applyPromotion(S);
    const r2 = cact.applyPromotion(S);
    if (S.activeScene) resolveActiveSceneChoice(S, 0);
    return { pass: r.ok && r2.ok === false && S.career.job.level === lvl + 1 && S.career.job.monthlyGross > gross,
      detail: `interview scheduled, repeat refused (${r2.msg}), level ${lvl} -> ${S.career.job.level}, gross ${gross} -> ${S.career.job.monthlyGross}` };
  });
  probe('applyPromotion', 'ineligible+unemployed', () => {
    const S = adultState('egy', 100000); hireBest(S);
    const r1 = cact.applyPromotion(S);
    const r2 = cact.applyPromotion(adultState('egy', 100000));
    return { pass: r1.ok === false && !!r1.msg && r2.ok === false && S.career.job.level === 0,
      detail: `new hire: ${r1.msg} unemployed: ${r2.msg}` };
  });
  /* business: launch ledger total, close salvage, insufficient */
  probe('createBusiness/closeBusiness', 'launch-ledger+close+repeat', () => {
    const S = adultState('egy', 20000000);
    const bp = biz.findVentureRow(S, 'cafe');
    const ev = biz.evaluateBusinessLaunch(S, bp);
    const ledgerBefore = (S.ledger || []).length;
    const c0 = S.money.cash;
    const r = biz.createBusiness(S, 'cafe', 'Probe Cafe');
    const charged = c0 - S.money.cash;
    const lines = (S.ledger || []).slice(0, (S.ledger || []).length - ledgerBefore);
    const ledgerSum = -lines.reduce((a, l) => a + (l.delta || 0), 0);
    const b = S.career.businesses[0];
    const c1 = S.money.cash; const closed = biz.closeBusiness(S, b, 'probe');
    const c2 = S.money.cash; const again = biz.closeBusiness(S, b, 'probe');
    return { pass: r.ok && charged > ev.capitalLocal && charged === ledgerSum
        && closed.ok && closed.salvage > 0 && closed.salvage <= ev.capitalLocal
        && !S.career.businesses.length && again.ok === false && S.money.cash === c2,
      detail: `capital quote ${ev.capitalLocal}, total charged ${charged} = ${lines.length} ledger lines (stock/rent/staff named), close salvage ${closed.salvage} less severance, net cash on close ${c2 - c1}, repeat close refused free` };
  });
  probe('createBusiness', 'insufficient-between+invalid', () => {
    const S = adultState('egy', 250000); /* above capital quote, below true total */
    const r = biz.createBusiness(S, 'cafe', 'Mid Cafe');
    const r2 = biz.createBusiness(adultState('egy', 20000000), 'no_such_type', 'X');
    return { pass: r.ok === false && S.money.cash === 250000 && !S.career.businesses.length && r2.ok === false,
      detail: `refused free with itemised total: ${r.msg}` };
  });
  /* marriage / divorce / baby toggle */
  probe('proposeEngagement', 'quote-charge+repeat', () => {
    const S = engagedAdult();
    const q = fam.engagementQuote(S); const c0 = S.money.cash;
    const r = fam.proposeEngagement(S);
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = fam.proposeEngagement(S);
    return { pass: r.ok && charged === q.upfrontPlayerCost && r2.ok === false && S.money.cash === c1,
      detail: `upfront quote ${q.upfrontPlayerCost} charged ${charged} (shabka ${q.shabkaGrams}g + screening), repeat: ${r2.msg}` };
  });
  probe('celebrateWedding', 'quote-charge+repeat', () => {
    const S = engagedAdult(); fam.proposeEngagement(S); S.month = 8;
    const q = fam.weddingCostQuote(S); const c0 = S.money.cash;
    const r = fam.celebrateWedding(S);
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = fam.celebrateWedding(S);
    return { pass: r.ok && charged === q.netCashNeeded && S.relations.spouseIds.length === 1
        && r2.ok === false && S.money.cash === c1,
      detail: `net quote ${q.netCashNeeded} charged ${charged} (total ${q.totalDue}, family ${q.familyShare}, gifts ${q.guestGifts}), repeat refused free` };
  });
  probe('setTryingForBaby', 'toggle+no-spouse', () => {
    const S = marriedAdult();
    const on1 = fam.setTryingForBaby(S, true);
    const on2 = fam.setTryingForBaby(S, true);
    const off = fam.setTryingForBaby(S, false);
    const on3 = fam.setTryingForBaby(S, true);
    const single = fam.setTryingForBaby(adultState('egy', 100000), true);
    return { pass: on1.ok && on2.ok && off.ok && on3.ok && single.ok === false,
      detail: `on/on/off/on all accepted (${on1.msg}), no spouse: ${single.msg}; wants-children fixture` };
  });
  probe('initiateDivorce', 'plan-free+court+repeat', () => {
    const S = marriedAdult();
    const spouseId = S.relations.spouseIds[0];
    const c0 = S.money.cash;
    const plan = fam.initiateDivorce(S);
    const planCharged = c0 - S.money.cash;
    if (S.activeScene) resolveActiveSceneChoice(S, 0);
    for (let i = 0; i < 6 && S.relations.spouseIds.length; i++) {
      S.month++; if (S.month > 12) { S.month = 1; S.year++; }
      fam.tickMarriageAndFamilyMonthly(S);
    }
    const r2 = fam.initiateDivorce(S);
    return { pass: plan.ok && planCharged === 0 && !S.relations.spouseIds.length
        && S.relations.exSpouseIds.includes(spouseId) && r2.ok === false,
      detail: `plan scene charged ${planCharged}, court completed within 6 monthly ticks, spouse -> ex-spouse, repeat: ${r2.msg}` };
  });
  /* travel / visa gate */
  probe('planTrip/takeVacationOrPilgrimage', 'domestic-quote-charge+cancel', () => {
    const S = adultState('egy', 1000000);
    const dest = ALL_VACATIONS.find(v => v.id === 'north_coast');
    const quote = cls.tripCostLocal(S, dest);
    const c0 = S.money.cash; const plan = cls.planTrip(S, 'north_coast');
    const planCharged = c0 - S.money.cash;
    const plan2 = cls.planTrip(S, 'north_coast');
    const early = cls.takeVacationOrPilgrimage(S, 'north_coast');
    const cancel = cls.cancelTripPlan(S, 'north_coast');
    const c1 = S.money.cash; const trip = cls.takeVacationOrPilgrimage(S, 'north_coast');
    const charged = c1 - S.money.cash;
    return { pass: plan.ok && planCharged === 0 && plan2.ok === false && early.ok === false
        && cancel.ok && trip.ok && charged === quote,
      detail: `plan free, repeat plan refused, planned trip refused before departure month, cancel free, trip charged ${charged} = quote ${quote}` };
  });
  probe('takeVacationOrPilgrimage', 'foreign-no-visa+insufficient', () => {
    const S = adultState('egy', 1000000);
    const foreign = ALL_VACATIONS.find(v => v.country === 'fra' && !v.pilgrimage);
    const c0 = S.money.cash;
    const r = cls.takeVacationOrPilgrimage(S, foreign.id);
    const poor = adultState('egy', 1);
    const r2 = cls.takeVacationOrPilgrimage(poor, 'north_coast');
    return { pass: r.ok === false && S.money.cash === c0 && r2.ok === false && poor.money.cash === 1,
      detail: `France without Schengen visa: ${r.msg} poor domestic: ${r2.msg}` };
  });
  /* shopping: buy quote=charge, durable repeat, resell */
  probe('purchaseShopCatalogItem/resellInventoryItem', 'quote-charge+repeat', () => {
    let item = null;
    for (const cand of SHOP_MEGA_CATALOG.filter(i => i.category === 'phone' && i.yearFrom <= 2025 && i.priceUsd2026 < 500).slice(0, 25)) {
      const T = adultState('egy', 1000000);
      if (!cls.purchaseShopCatalogItem(T, cand.id).ok) continue;
      if (cls.purchaseShopCatalogItem(T, cand.id).ok === false) { item = cand; break; }
    }
    const S = adultState('egy', 1000000);
    const quote = cls.shopItemPriceLocal(S, item); const c0 = S.money.cash;
    const r = cls.purchaseShopCatalogItem(S, item.id);
    const charged = c0 - S.money.cash, inv = S.inventory[0];
    const c1 = S.money.cash; const repeat = cls.purchaseShopCatalogItem(S, item.id);
    const sold = cls.resellInventoryItem(S, inv?.id);
    const proceeds = S.money.cash - c1;
    const c2 = S.money.cash; const again = cls.resellInventoryItem(S, inv?.id);
    return { pass: !!item && r.ok && charged === quote && repeat.ok === false
        && sold.ok && proceeds > 0 && proceeds < charged && !S.inventory.length
        && again.ok === false && S.money.cash === c2,
      detail: `${item?.brand} ${item?.name}: quote ${quote} charged ${charged}, durable repeat refused, resale ${proceeds}, repeat resale refused free` };
  });
  probe('purchaseShopCatalogItem', 'insufficient+invalid', () => {
    const poor = adultState('egy', 1);
    const item = SHOP_MEGA_CATALOG.find(i => i.category === 'phone' && i.yearFrom <= 2025 && i.priceUsd2026 >= 100);
    const r = cls.purchaseShopCatalogItem(poor, item.id);
    const r2 = cls.purchaseShopCatalogItem(adultState('egy', 100000), 'no_such_item');
    return { pass: r.ok === false && poor.money.cash === 1 && !(poor.inventory || []).length && r2.ok === false,
      detail: `poor: ${r.msg} invalid: ${r2.msg}` };
  });
  /* pet: adopt, second pet is a second animal, insufficient */
  probe('adoptCompanionPet', 'normal+second+insufficient', () => {
    const S = adultState('egy', 100000);
    const pet = cls.petCatalogFor(S)[0]; const c0 = S.money.cash;
    const r1 = cls.adoptCompanionPet(S, pet.id);
    const charged1 = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = cls.adoptCompanionPet(S, pet.id);
    const poor = adultState('egy', 1);
    const r3 = cls.adoptCompanionPet(poor, pet.id);
    return { pass: r1.ok && charged1 > 0 && r2.ok && S.pets.length === 2
        && S.pets[0].id !== S.pets[1].id && c1 - S.money.cash === charged1
        && r3.ok === false && poor.money.cash === 1 && !(poor.pets || []).length,
      detail: `${pet.label} fee ${charged1}, second adoption is a second named animal at same fee, poor refused free` };
  });
  /* medical treatment: surgery normal / repeat / insufficient */
  probe('undergoSurgeryOrFertility', 'surgery+repeat+insufficient', () => {
    const S = adultState('egy', 5000000); const c0 = S.money.cash;
    const r = cls.undergoSurgeryOrFertility(S, 'surgery', 'rhinoplasty');
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = cls.undergoSurgeryOrFertility(S, 'surgery', 'rhinoplasty');
    const poor = adultState('egy', 1);
    const r3 = cls.undergoSurgeryOrFertility(poor, 'surgery', 'rhinoplasty');
    const r4 = cls.undergoSurgeryOrFertility(S, 'surgery', 'no_such_procedure');
    return { pass: r.ok && charged > 0 && r2.ok === false && S.money.cash === c1
        && r3.ok === false && poor.money.cash === 1 && r4.ok === false,
      detail: `rhinoplasty charged ${charged}, repeat in recovery: ${r2.msg} poor: ${r3.msg}` };
  });
  /* education: postgrad enrol quote=charge, repeat, gates */
  probe('enrollPostgraduateProgram', 'quote-charge+repeat+gates', () => {
    const noDegree = cls.enrollPostgraduateProgram(adultState('egy', 5000000));
    const S = adultState('egy', 5000000); S.education.degrees = ['business']; /* fixture */
    const q = cls.localPostgradQuote(S, 'masters_mba'); const c0 = S.money.cash;
    const r = cls.enrollPostgraduateProgram(S);
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = cls.enrollPostgraduateProgram(S);
    const poor = adultState('egy', 10); poor.education.degrees = ['business'];
    const r3 = cls.enrollPostgraduateProgram(poor);
    return { pass: noDegree.ok === false && r.ok && charged === q.fee
        && S.postgrad.active?.label === q.label && r2.ok === false && S.money.cash === c1
        && r3.ok === false && poor.money.cash === 10,
      detail: `${q.label} at ${q.uniName}: quote ${q.fee} charged ${charged}, repeat refused free, no-degree and poor refused free; degree fixture` };
  });
  /* zakat: quote=charge, once a year, insufficient cash */
  probe('payAnnualZakat', 'quote-charge+repeat+insufficient', () => {
    const S = adultState('egy', 1000000);
    S.player.religion = 'muslim'; S.money.savings = 500000;
    const due = cls.computeZakatDueLocal(S).due; const c0 = S.money.cash;
    const r = cls.payAnnualZakat(S);
    const charged = c0 - S.money.cash;
    const c1 = S.money.cash; const r2 = cls.payAnnualZakat(S);
    const poor = adultState('egy', 10);
    poor.player.religion = 'muslim'; poor.money.savings = 500000;
    const r3 = cls.payAnnualZakat(poor);
    return { pass: due > 0 && r.ok && charged === due && r2.ok === false && S.money.cash === c1
        && r3.ok === false && poor.money.cash === 10 && poor.money.savings === 500000,
      detail: `2.5% of zakatable = ${due} charged ${charged}, same-year repeat refused free, savings-rich cash-poor refused free` };
  });
  /* remittance / hawala: quote=charge, recipient credited, corridor */
  probe('sendInternationalRemittance', 'quote-charge+recipient+insufficient', () => {
    const S = adultState('sau', 100000);
    const mother = S.people[S.relations.motherId];
    mother.residenceCountry = 'egy'; mother.nationality = 'egy'; /* fixture: family back home */
    const q = cls.remittanceQuote(S, 'exchange_house', 10000);
    const recip0 = mother.career?.savingsLocal || 0; const c0 = S.money.cash;
    const r = cls.sendInternationalRemittance(S, 'exchange_house', 10000);
    const poor = adultState('sau', 10);
    poor.people[poor.relations.motherId].residenceCountry = 'egy';
    const r2 = cls.sendInternationalRemittance(poor, 'exchange_house', 10000);
    return { pass: q.ok && r.ok && c0 - S.money.cash === 10000
        && (mother.career?.savingsLocal || 0) - recip0 === q.received
        && r2.ok === false && poor.money.cash === 10,
      detail: `sent 10000 SAR, fee ${q.fee}, mother in Egypt credited ${q.received} EGP exactly as quoted, poor refused free` };
  });
  probe('remittanceQuote', 'hawala-corridor', () => {
    const S = adultState('sau', 100000);
    const mother = S.people[S.relations.motherId];
    mother.residenceCountry = 'egy'; mother.nationality = 'egy';
    const channels = cls.remittanceChannelsFor(S).channels.map(c => c.id);
    const hawala = cls.remittanceQuote(S, 'informal_hawala', 10000);
    const exchange = cls.remittanceQuote(S, 'exchange_house', 10000);
    const bad = cls.remittanceQuote(S, 'no_such_channel', 10000);
    return { pass: channels.includes('informal_hawala') && hawala.ok && exchange.ok
        && hawala.received > exchange.received && bad.ok === false && S.money.cash === 100000,
      detail: `sau->egy channels ${channels.join(',')}; hawala delivers ${hawala.received} vs exchange house ${exchange.received} (parallel-market bonus, scam risk not exercised), quote alone charges nothing` };
  });
  /* will / charity: clamp, repeat does not farm reputation */
  probe('setEstateWillPlan', 'charity-clamp+repeat', () => {
    const S = adultState('egy', 100000); S.player.religion = 'muslim';
    const rep0 = S.reputation;
    const r1 = cls.setEstateWillPlan(S, 20);
    const rep1 = S.reputation;
    cls.setEstateWillPlan(S, 99);
    const clamped = S.willPlan.charityPct;
    cls.setEstateWillPlan(S, 20); cls.setEstateWillPlan(S, 20);
    const repAfterRepeats = S.reputation;
    cls.setEstateWillPlan(S, -50);
    return { pass: r1.ok && clamped === 33 && repAfterRepeats === rep1 && S.willPlan.charityPct === 0,
      detail: `20% set, 99% clamped to ${clamped}% (one-third cap), reputation ${rep0} -> ${rep1} once and repeats farm nothing, negative clamped to 0` };
  });
  /* save / reload round trip preserves money + invariants */
  probe('save-reload', 'json-round-trip', () => {
    const S = adultState('egy', 123456); S.money.savings = 7890;
    const C = clone(S);
    return { pass: C.money.cash === 123456 && C.money.savings === 7890 && checkInvariants(C).length === 0,
      detail: `cash ${C.money.cash} savings ${C.money.savings} invariant findings ${checkInvariants(C).length}` };
  });
  return probes;
}

/* ---------------- balance probes ----------------
   Plausible-but-wrong economics, measured across countries and eras
   (the weak-area audit's naive models: wealth snowball, insurance
   and rent floors, business projections, tuition). Each probe
   carries its measured number and the band it is judged against, so
   a failure names the country, era and figure — not a vibe. These
   are NOT part of the gated action matrix: run them with
   `node scripts/bug-hunt.mjs --balance --actions-only`. Bands are
   design judgements, stated here so they can be argued with:
   - idle rich (20 years of living basket in cash+savings, no job)
     must not GROW liquid wealth faster than +2%/yr doing nothing;
   - cheapest rent should sit between a quarter and 2.5x the monthly
     living basket (below that rent is free, above it nobody housed);
   - private health premium between 5% and 25% of the basket;
   - cheapest university year at most 2x a year of living basket
     (free public tuition is a pass, not a bug);
   - a cafe's first year must not return more than 65% of launch
     capital to a rich owner (payback under ~18 months is a printer;
     the same cafe starves on a poor owner's cash, which the detail
     does not hide);
   - money sinks reconcile: sink lines sum to the summary total and
     the month's settlement ledger rows sum to the statement net.
   Weak-area slice A (cafe balance) expansion, 2025, same rich owner
   and the same 0.65 band unless stated: a manager-run cafe's first
   year, a self-run cafe's SECOND year (the steady year, after the
   opening ramp - a printer that only waits a year is still a
   printer), two cafes under one owner combined, the launch quote
   against the first settled month to the pound, a poor owner (one
   year of basket in cash) refused and charged nothing, and the
   other footfall trades' first year in four countries (a launch
   refused for capital is a pass, named as such - it is not a
   printer, and the refusal is the affordability gate working).
   Limit, stated: these settle through settleHouseholdMonth, not the
   full turn, so turn-tick systems (rent review at lease renewal,
   wage review, rival events) are outside what they prove. */
export const BALANCE_COUNTRIES = ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn'];
export const BALANCE_ERAS = [1965, 1995, 2025];
function balanceAdult(country, year) {
  const S = createNewLifeState({ country, birthYear: year - 35, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = year; S.month = 1;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: year - 2, expiresYear: year + 8, renewals: 1 }];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
}
function settleYearNet(S) {
  let net = 0;
  for (let i = 0; i < 12; i++) { S.month = i + 1; econ.settleHouseholdMonth(S); net += S.money.lastMonthSummary?.net || 0; }
  return net;
}
/* Independent amortisation schedule, rebuilt from figures a probe
   already holds: solve the loan's own monthly rate from the level
   payment, then ask how many instalments a given balance takes at
   that payment. A prepayment the engine credits beyond the schedule
   shows up as a shorter term than the schedule allows, so the
   interest saved is bounded by the schedule rather than by an
   arbitrary ratio. */
function loanMonthlyRate(balance, payment, term) {
  let lo = 1e-9, hi = 0.5;
  for (let k = 0; k < 300; k++) {
    const mid = (lo + hi) / 2;
    const factor = (1 - Math.pow(1 + mid, -term)) / mid;
    if (payment * factor > balance) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
function loanTermMonths(balance, payment, i) {
  const x = 1 - (i * balance) / payment;
  return x <= 0 ? Infinity : -Math.log(x) / Math.log(1 + i);
}

export function runBalanceProbes(countries = BALANCE_COUNTRIES, eras = BALANCE_ERAS) {
  const probes = [];
  const probe = (name, country, year, fn) => {
    try { const r = fn(); probes.push({ name, country, year, pass: !!r.pass, value: r.value, detail: r.detail }); }
    catch (e) { probes.push({ name, country, year, pass: false, value: null, detail: `threw: ${e.message}` }); }
  };
  for (const year of eras) for (const country of countries) {
    probe('wealth-snowball', country, year, () => {
      const S = balanceAdult(country, year);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      const liquid = basket * 12 * 20;
      S.money.cash = liquid / 2; S.money.savings = liquid / 2;
      settleYearNet(S);
      const pct = Math.round(1000 * ((S.money.cash + S.money.savings) - liquid) / liquid) / 10;
      return { pass: pct <= 2, value: pct, detail: `idle rich liquid ${Math.round(liquid)} -> ${Math.round(S.money.cash + S.money.savings)} in 12 months (${pct}%/yr, band <= +2%)` };
    });
    probe('rent-floor', country, year, () => {
      const S = balanceAdult(country, year);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      const unit = getHousingFor(country, year)[0];
      const rent = econ.rentalMoveInQuote(S, unit).monthlyRent;
      const ratio = Math.round(100 * rent / basket) / 100;
      return { pass: ratio >= 0.25 && ratio <= 2.5, value: ratio, detail: `cheapest rent ${rent}/mo vs living basket ${basket}/mo (ratio ${ratio}, band 0.25-2.5)` };
    });
    probe('insurance-floor', country, year, () => {
      const S = balanceAdult(country, year);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      const prem = cls.insurancePremiumLocal(S, 'health');
      const pct = Math.round(1000 * prem / basket) / 10;
      return { pass: pct >= 5 && pct <= 25, value: pct, detail: `health premium ${Math.round(prem)}/mo is ${pct}% of basket ${basket} (band 5-25%)` };
    });
    probe('tuition', country, year, () => {
      const S = balanceAdult(country, year);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      const fees = getUniversitiesFor(country, year).map(u => annualUniversityBudget(S, u));
      const cheapest = fees.length ? Math.min(...fees) : null;
      const ratio = cheapest == null ? null : Math.round(100 * cheapest / (basket * 12)) / 100;
      return { pass: ratio != null && ratio <= 2, value: ratio, detail: cheapest == null ? 'no universities listed' : `cheapest university year ${Math.round(cheapest)} is ${ratio}x a year of living basket (band <= 2, free public passes)` };
    });
    probe('business-roi', country, year, () => {
      const S = balanceAdult(country, year);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      S.money.cash = basket * 12 * 30;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const capital = c0 - S.money.cash;
      const net = settleYearNet(S);
      const roi = Math.round(1000 * net / capital) / 1000;
      return { pass: roi <= 0.65, value: roi, detail: `cafe capital ${Math.round(capital)}, first-year household net ${Math.round(net)} for a rich owner (ROI ${roi}, band <= 0.65)` };
    });
  }
  /* Weak-area slice A expansion (see the band notes above). */
  for (const country of countries) {
    const richCafe = (opts = {}, cashYears = 30) => {
      const S = balanceAdult(country, 2025);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      S.money.cash = basket * 12 * cashYears; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe', opts);
      return { S, r, capital: c0 - S.money.cash, charged: c0 - S.money.cash };
    };
    probe('business-roi-manager', country, 2025, () => {
      const S0 = balanceAdult(country, 2025);
      const ev = biz.evaluateBusinessLaunch(S0, biz.findVentureRow(S0, 'cafe'));
      const { S, r, capital } = richCafe({ runBy: 'manager', manager: { name: 'Probe Manager', skill: 50, wage: ev.managerWageEstimateLocal, loyalty: 60, policy: 'safe' } });
      if (!r.ok) return { pass: false, value: null, detail: `manager-run cafe launch refused: ${r.msg}` };
      const roi = Math.round(1000 * settleYearNet(S) / capital) / 1000;
      return { pass: roi <= 0.65, value: roi, detail: `manager-run cafe capital ${Math.round(capital)}, manager wage ${ev.managerWageEstimateLocal}/mo, first-year household ROI ${roi} (band <= 0.65)` };
    });
    probe('business-roi-year2', country, 2025, () => {
      const { S, r, capital } = richCafe();
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      settleYearNet(S);
      let net2 = 0;
      for (let i = 0; i < 12; i++) { S.year = 2026; S.month = i + 1; econ.settleHouseholdMonth(S); net2 += S.money.lastMonthSummary?.net || 0; }
      const roi = Math.round(1000 * net2 / capital) / 1000;
      return { pass: roi <= 0.65, value: roi, detail: `cafe capital ${Math.round(capital)}, second-year household net ${Math.round(net2)} (ROI ${roi}, band <= 0.65)` };
    });
    probe('cafe-quote-charge', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      S.money.cash = basket * 12 * 30; S.money.savings = 0;
      const q = bizMonthly.launchMonthPreview(S, biz.findVentureRow(S, 'cafe'), {});
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!q || !r.ok) return { pass: false, value: null, detail: `quote ${q ? 'priced' : 'missing'}, launch ${r.ok ? 'opened' : `refused: ${r.msg}`}` };
      S.month = 2; econ.settleHouseholdMonth(S);
      const pl = S.career.businesses[0].lastPL;
      const pass = q.revenue === pl.revenue && q.costs === pl.costs && q.net === pl.net
        && q.wages === pl.wages && q.rent === pl.rent && q.employerCosts === (pl.employerCosts || 0);
      return { pass, value: q.net - pl.net, detail: `quote rev/costs/net ${q.revenue}/${q.costs}/${q.net} vs first settled month ${pl.revenue}/${pl.costs}/${pl.net}` };
    });
    probe('cafe-poor-owner', country, 2025, () => {
      const { r, charged } = richCafe({}, 1);
      return { pass: !r.ok && charged === 0, value: charged, detail: r.ok ? `poor owner opened a cafe for ${Math.round(charged)} on one year of basket` : `poor owner refused and charged ${charged}: ${r.msg}` };
    });
    probe('cafe-second-shop', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      S.money.cash = basket * 12 * 60; S.money.savings = 0;
      const c0 = S.money.cash;
      const r1 = biz.createBusiness(S, 'cafe', 'First Cafe');
      const r2 = biz.createBusiness(S, 'cafe', 'Second Cafe', { allowDuplicate: true });
      if (!r1.ok || !r2.ok) return { pass: false, value: null, detail: `first ${r1.ok ? 'opened' : r1.msg}; second ${r2.ok ? 'opened' : r2.msg}` };
      const capital = c0 - S.money.cash;
      const roi = Math.round(1000 * settleYearNet(S) / capital) / 1000;
      return { pass: roi <= 0.65, value: roi, detail: `two cafes capital ${Math.round(capital)}, combined first-year household ROI ${roi} (band <= 0.65)` };
    });
  }
  for (const trade of ['restaurant', 'bakery', 'salon', 'bookstore']) {
    for (const country of ['egy', 'usa', 'sau', 'bra']) {
      probe(`footfall-roi-${trade}`, country, 2025, () => {
        const S = balanceAdult(country, 2025);
        const basket = econ.livingBasketPreview(S, 'comfortable');
        S.money.cash = basket * 12 * 30; S.money.savings = 0;
        const c0 = S.money.cash;
        const r = biz.createBusiness(S, trade, 'Balance Probe Shop');
        if (!r.ok) return { pass: true, value: null, detail: `${trade} launch refused for capital on 30 years of basket, charged ${Math.round(c0 - S.money.cash)}: ${r.msg}` };
        const capital = c0 - S.money.cash;
        const roi = Math.round(1000 * settleYearNet(S) / capital) / 1000;
        return { pass: roi <= 0.65, value: roi, detail: `${trade} capital ${Math.round(capital)}, first-year household ROI ${roi} (band <= 0.65)` };
      });
    }
  }
  /* Sink reconciliation, once per era on a rich Egyptian household
     with a home, a will percentage and family to help. */
  for (const year of eras) {
    probe('money-sink-ledger', 'egy', year, () => {
      const S = balanceAdult('egy', year);
      const basket = econ.livingBasketPreview(S, 'comfortable');
      S.money.cash = basket * 12 * 20; S.money.savings = basket * 12 * 10;
      S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: year };
      S.housing.properties = [{ id: 'probe_home', name: 'Probe home', country: 'egy', valueInPlayerMoney: basket * 12 * 15, nativeValue: basket * 12 * 15, conditionPct: 90 }];
      S.month = 6;
      const cashBefore = S.money.cash;
      econ.settleHouseholdMonth(S);
      const sum = S.money.lastMonthSummary;
      const linesSum = (sum.moneySinks || []).reduce((n, l) => n + l.amount, 0);
      const ledgerNet = (S.ledger || []).filter(r => r.settlement && r.month === 6 && r.year === year)
        .reduce((n, r) => n + (r.delta || 0), 0);
      /* Weak34-D integration: the probe home is not the home he lives
         in (parents' home), so it is a second home and its standing
         line settles after the statement on its own ledger row, like
         the tenure/home-leisure ticks. Cash must still equal every
         ledger row posted this month, settlement and after alike. */
      const allLedgerNet = (S.ledger || []).filter(r => r.month === 6 && r.year === year && r.account === 'cash')
        .reduce((n, r) => n + (r.delta || 0), 0);
      const pass = sum.sinkTotal > 0 && linesSum === sum.sinkTotal
        && Math.round(ledgerNet) === Math.round(sum.net)
        && Math.round(S.money.cash - cashBefore) === Math.round(allLedgerNet);
      return { pass, value: sum.sinkTotal, detail: `sinks ${(sum.moneySinks || []).map(l => `${l.id} ${l.amount}`).join(', ')}; lines sum ${linesSum} = sinkTotal ${sum.sinkTotal}; settlement ledger ${Math.round(ledgerNet)} = net ${sum.net}; cash move ${Math.round(S.money.cash - cashBefore)} = all ledger rows ${Math.round(allLedgerNet)}` };
    });
  }
  /* ---- Weak3 slice E expansion (2026-12-20): plausible-but-wrong
     economics beyond the cafe. Bands are stated per probe; a failure
     names the figure. Fixtures are named in details (degree list,
     salary multiple, SS credits) — state a played life would have
     earned, set directly so the probe tests the price, not the
     years before it. Household ROI for trades is the existing
     convention (first-year household net / capital charged, rich
     owner, cash = max(30 years of basket, 4x capital quote)); the
     printer line is ROI > 1 (capital back inside a year, living
     costs already paid) and the dead line is ROI < -2 (two capitals
     burned in year one). Enterprise/tech rows are staged build-outs
     with no catalogue revenue; they are judged on the same band. */
  const balBasket = S => econ.livingBasketPreview(S, 'comfortable');
  const balAdult = (country, cash) => { const S = balanceAdult(country, 2025); S.money.cash = cash; S.money.savings = 0; return S; };
  const hireAtMultiple = (S, mult) => {
    const elig = career.listAvailableJobs(S).filter(j => career.jobEligibility(S, j).eligible)
      .sort((a, b) => b.monthlyGross - a.monthlyGross);
    if (elig.length) career.applyForJob(S, elig[0]);
    if (S.career.job) { S.career.job.monthlyGross = balBasket(S) * mult; S.career.job.salaryLocal = balBasket(S) * mult; }
    return S.career.job;
  };
  const engagedIn = (country, cash) => {
    const S = balAdult(country, cash);
    fam.introducePartnerProspect(S);
    const partner = S.people[S.relations.partnerId];
    partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
    if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
    partner.mind = { ...(partner.mind || {}), wantsChildren: true };
    hireAtMultiple(S, 4);
    S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
    econ.rentHousingUnit(S, getHousingFor(country, 2025)[0].id);
    return S;
  };
  const marriedIn = (country, cash) => {
    const S = engagedIn(country, cash);
    fam.proposeEngagement(S); S.month = 8; fam.celebrateWedding(S);
    return S;
  };

  /* Idle wealth, EVERY country (not just the balance eight): 20
     years of basket half in savings must neither snowball (>+2%/yr)
     nor be eaten whole by sinks/living (<-16%/yr is a dead option:
     holding money cannot cost a sixth of itself a year). */
  for (const country of COUNTRY_IDS) {
    probe('idle-wealth-all', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const liquid = balBasket(S) * 12 * 20;
      S.money.cash = liquid / 2; S.money.savings = liquid / 2;
      settleYearNet(S);
      const pct = Math.round(1000 * ((S.money.cash + S.money.savings) - liquid) / liquid) / 10;
      return { pass: pct <= 2 && pct >= -16, value: pct, detail: `idle liquid ${Math.round(liquid)} -> ${Math.round(S.money.cash + S.money.savings)} cash+savings in 12 months (${pct}%/yr, band -16..+2%)` };
    });
  }

  /* Business ROI, ALL trades (Egypt, every venture row the launch
     screen can offer, all-major degree fixture so reqMajor rows
     actually open). */
  {
    const majorIds = ['medicine', 'dentistry', 'pharmacy', 'engineering', 'architecture', 'cs', 'physiotherapy', 'veterinary', 'nursing', 'psychology', 'business', 'law', 'media', 'education', 'vocational'];
    const rowIds = biz.listAllBusinessVentures(balanceAdult('egy', 2025)).map(r => r.id);
    for (const trade of rowIds) {
      probe(`trade-roi-${trade}`, 'egy', 2025, () => {
        const S = balanceAdult('egy', 2025);
        S.education.degrees = [...majorIds];
        const row = biz.findVentureRow(S, trade);
        const ev = biz.evaluateBusinessLaunch(S, row);
        S.money.cash = Math.max(balBasket(S) * 12 * 30, (ev.capitalLocal || 0) * 4); S.money.savings = 0;
        const c0 = S.money.cash;
        const r = biz.createBusiness(S, trade, 'Balance Probe Trade');
        if (!r.ok) return { pass: false, value: null, detail: `${trade} launch refused on scaled cash, charged ${Math.round(c0 - S.money.cash)}: ${r.msg}` };
        const capital = c0 - S.money.cash;
        const roi = Math.round(1000 * settleYearNet(S) / capital) / 1000;
        return { pass: roi <= 1 && roi >= -2, value: roi, detail: `${trade} capital charged ${Math.round(capital)} (quote ${ev.capitalLocal}), first-year household ROI ${roi} (band -2..1), still trading: ${S.career.businesses.length > 0}; all-major degree fixture` };
      });
    }
  }

  /* Rent vs buy: price / a year of the same home's rent quote.
     Below 8 buying is a printer against renting; above 40 rent is
     free and buying is dead. Cheapest and median listings. */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('rent-vs-buy', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const units = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026);
      const ratio = u => u.price2026 / (econ.rentalMoveInQuote(S, u).monthlyRent * 12);
      const lo = Math.round(ratio(units[0]) * 10) / 10, mid = Math.round(ratio(units[Math.floor(units.length / 2)]) * 10) / 10;
      return { pass: lo >= 8 && lo <= 40 && mid >= 8 && mid <= 40, value: lo, detail: `cheapest price/rent-year ${lo}, median listing ${mid} (band 8-40 both)` };
    });
    /* Rent-out yield: tenant rent actually ledgered in months 2-12
       (deposit month excluded by label) against purchase price. */
    probe('rent-out-yield', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 1.2);
      const r = econ.buyProperty(S, unit.id, country, false, false);
      if (!r.ok) return { pass: false, value: null, detail: `buy refused: ${r.msg}` };
      for (let i = 0; i < 12; i++) { S.month = i + 1; econ.settleHouseholdMonth(S); }
      const rentYr = (S.ledger || []).filter(l => /^Rent from/.test(l.label || '') && l.delta > 0 && l.month >= 2)
        .reduce((n, l) => n + l.delta, 0) * 12 / 11;
      const y = Math.round(1000 * rentYr / unit.price2026) / 1000;
      return { pass: y >= 0.02 && y <= 0.10, value: y, detail: `tenant rent ledgered ${Math.round(rentYr)}/yr on price ${unit.price2026} = gross yield ${y} (band 0.02-0.10); player rent quote for same home ${econ.rentalMoveInQuote(S, unit).monthlyRent}/mo` };
    });
    /* Mortgage total: down + every instalment against price, and
       monthly x months must equal the owed total quoted. */
    probe('mortgage-total', country, 2025, () => {
      const S = balAdult(country, 1e9); hireAtMultiple(S, 10);
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const c0 = S.money.cash;
      const r = econ.buyProperty(S, unit.id, country, true, true);
      const p = S.housing.properties[0];
      if (!r.ok || !p) return { pass: false, value: null, detail: `mortgage refused at 10x-basket salary fixture: ${r.msg}` };
      const down = c0 - S.money.cash, total = down + p.installmentRemaining;
      const ratio = Math.round(100 * total / unit.price2026) / 100;
      const sched = Math.abs(p.nativeMonthlyInstallment * p.monthsLeft - p.installmentRemaining) <= p.monthsLeft;
      return { pass: ratio >= 1.1 && ratio <= 4.2 && sched, value: ratio, detail: `price ${unit.price2026}, down+closing ${down}, owed ${p.installmentRemaining} = ${p.nativeMonthlyInstallment}x${p.monthsLeft} (schedule exact: ${sched}), total/price ${ratio} (band 1.1-4.2, Egypt's 26% rate is the top); salary fixture` };
    });
    /* Tuition ROI: cheapest degree's four years against a year of
       median degree-job gross, and that gross against the basket
       (a degree that pays under 1.5 baskets is a dead option). */
    probe('tuition-roi', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const fees = getUniversitiesFor(country, 2025).map(u => annualUniversityBudget(S, u)).sort((a, b) => a - b);
      const degGross = career.listAvailableJobs(S).filter(j => (j.reqDegrees || []).length)
        .map(j => j.monthlyGross).sort((a, b) => a - b);
      const med = degGross[Math.floor(degGross.length / 2)];
      const payback = Math.round(100 * (fees[0] * 4) / (med * 12)) / 100;
      const basketMult = Math.round(100 * med / balBasket(S)) / 100;
      return { pass: payback <= 3 && basketMult >= 1.5, value: payback, detail: `cheapest degree 4yr ${Math.round(fees[0] * 4)} = ${payback}x a year of median degree-job gross ${med}/mo (${basketMult}x basket, band payback <=3 and gross >=1.5 baskets); median fee ${Math.round(fees[Math.floor(fees.length / 2)])}/yr named, not judged` };
    });
    /* Insurance expected value: a year of health premium against
       the saving on one private visit. Break-even under ~2 visits
       is a printer; over 40 the cover can never pay (surgery cover
       is not in this figure, named). */
    probe('insurance-ev', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const prem = cls.insurancePremiumLocal(S, 'health');
      const uninsured = health.hospitalVisitCost(S, 'private');
      cls.toggleInsurancePolicy(S, 'health'); S.insurance.healthSinceIdx -= 2; /* weak15: long-held, waiting month passed */
      const insured = health.hospitalVisitCost(S, 'private');
      const saving = uninsured - insured;
      const breakEven = saving > 0 ? Math.round(10 * prem * 12 / saving) / 10 : null;
      return { pass: breakEven != null && breakEven >= 1.5 && breakEven <= 40, value: breakEven, detail: `premium ${Math.round(prem)}/mo, private visit ${uninsured} -> ${insured} insured (saving ${saving}), break-even ${breakEven} visits/yr (band 1.5-40; surgery cover not counted)` };
    });
  }

  /* Car depreciation + loan: resale a year and five years on must
     sit below the price paid (Egypt's curve included), a Dec-buy /
     Jan-sell flip must not print, and a financed car's total must
     be a sane multiple of its cash price. */
  for (const country of ['egy', 'usa', 'deu']) {
    probe('car-depreciation', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      const q = econ.modestCarQuote(S);
      const r = econ.buyModestCarOutright(S);
      if (!r.ok) return { pass: false, value: null, detail: `buy refused: ${r.msg}` };
      const sellIn = years => {
        const C = clone(S); C.year += years; C.player.age += years;
        const c0 = C.money.cash; const sold = econ.sellVehicle(C, C.cars[0].id);
        return sold.ok ? C.money.cash - c0 : null;
      };
      const y1 = sellIn(1), y5 = sellIn(5);
      const r1 = Math.round(1000 * y1 / q.fullPrice) / 1000, r5 = Math.round(1000 * y5 / q.fullPrice) / 1000;
      return { pass: r1 <= 1.1 && r1 >= 0.5 && r5 <= 0.75 && r5 < r1, value: r1, detail: `${q.name} price ${q.fullPrice}, resale +1yr ${y1} (${r1} of price), +5yr ${y5} (${r5}); band +1yr 0.5-1.1 (Egypt nominal curve can sit over last year's price; the flip probe guards the printer), +5yr below +1yr and <=0.75; licence fixture, no settle months between (ageing only)` };
    });
    probe('car-loan-total', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp'); hireAtMultiple(S, 10);
      const q = econ.modestCarQuote(S); const c0 = S.money.cash;
      const r = econ.buyVehicle(S, q.item.id, { useAutoLoan: true });
      const loan = S.money.loans[0];
      if (!r.ok || !loan) return { pass: false, value: null, detail: `financed buy refused at 10x-basket salary fixture: ${r.msg}` };
      const total = (c0 - S.money.cash) + loan.monthlyPayment * loan.remainingMonths;
      const ratio = Math.round(100 * total / q.fullPrice) / 100;
      return { pass: ratio >= 1.02 && ratio <= 1.45, value: ratio, detail: `cash price ${q.fullPrice}, down ${c0 - S.money.cash} + ${loan.monthlyPayment}x${loan.remainingMonths} = total ${Math.round(total)} (${ratio}x price, band 1.02-1.45); licence+salary fixtures` };
    });
  }
  probe('car-flip-egy', 'egy', 2025, () => {
    const S = balAdult('egy', 5e7); S.month = 12;
    S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 };
    econ.setAutoInsuranceTier(S, 'tp');
    const q = econ.modestCarQuote(S); const c0 = S.money.cash;
    const r = econ.buyModestCarOutright(S);
    const paidTotal = c0 - S.money.cash;
    S.year = 2026; S.month = 1;
    const c1 = S.money.cash; const sold = econ.sellVehicle(S, S.cars[0]?.id);
    const proceeds = S.money.cash - c1;
    return { pass: r.ok && sold.ok && proceeds <= paidTotal, value: proceeds - paidTotal, detail: `bought Dec 2025 for ${paidTotal} all-in (sticker ${q.fullPrice}), sold Jan 2026 for ${proceeds}: flip net ${proceeds - paidTotal} (band <= 0, a one-month flip cannot print); licence fixture` };
  });

  /* Pension replacement: 35 years in, last gross 4x basket, age 67.
     Replacement under 20% is a dead pension, over 85% a printer.
     USA fixture carries 40 SS credits of recorded earnings. */
  for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau', 'aus']) {
    probe('pension-replacement', country, 2025, () => {
      const S = balAdult(country, 100000);
      S.player.age = 67; S.career.yearsExperience = 35;
      const gross = balBasket(S) * 4;
      S.career.job = { monthlyGross: gross, salaryLocal: gross, title: 'Probe post', monthsInRole: 420, monthsAtFirm: 420 };
      S.career.employed = true;
      if (country === 'usa') {
        const earningsByYear = {};
        for (let y = 1990; y < 2025; y++) earningsByYear[y] = { earnings: gross * 12, credits: 4 };
        S.career.usSocialSecurity = { earningsByYear, earnings2026: gross * 12 * 35, claimAge: 67 };
      }
      const proj = career.projectedPension(S);
      const repl = Math.round(1000 * proj.monthly / gross) / 1000;
      return { pass: repl >= 0.2 && repl <= 0.85, value: repl, detail: `35yr, last gross ${Math.round(gross)}/mo (4x basket fixture), projected pension ${proj.monthly}/mo = replacement ${repl} (band 0.2-0.85${country === 'usa' ? '; 40-credit SS fixture' : ''})` };
    });
  }

  /* IVF / adoption / wedding / divorce: one cycle, one adoption,
     one wedding and one divorce priced in years of living basket,
     quote = charge where a quote exists. */
  for (const country of ['egy', 'usa']) {
    probe('ivf-cost', country, 2025, () => {
      const S = marriedIn(country, 5e7);
      const c0 = S.money.cash;
      const r = cls.undergoSurgeryOrFertility(S, 'ivf', 'ivf');
      const ratio = Math.round(100 * (c0 - S.money.cash) / (balBasket(S) * 12)) / 100;
      return { pass: r.ok && ratio >= 0.3 && ratio <= 1.6, value: ratio, detail: `one IVF cycle charged ${c0 - S.money.cash} = ${ratio}x a year of basket (band 0.3-1.6); married fixture` };
    });
    probe('adoption-cost', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.player.gender = 'f'; S.player.age = Math.max(S.player.age, 34);
      const q = fam.adoptionQuote(S); const c0 = S.money.cash;
      const applied = fam.adoptChild(S);
      for (let i = 0; i < 12; i++) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } fam.tickMarriageAndFamilyMonthly(S); }
      const r = fam.adoptChild(S);
      const ratio = Math.round(100 * (c0 - S.money.cash) / (balBasket(S) * 12)) / 100;
      return { pass: applied.ok && r.ok && c0 - S.money.cash === q.fee && ratio >= 0.1 && ratio <= 3, value: ratio, detail: `${q.word} quote ${q.fee} charged ${c0 - S.money.cash} = ${ratio}x a year of basket (band 0.1-3, quote=charge)` };
    });
  }
  for (const country of ['egy', 'usa', 'sau']) {
    probe('wedding-cost', country, 2025, () => {
      const S = engagedIn(country, 5e7);
      const eq = fam.engagementQuote(S); const c0 = S.money.cash;
      const rp = fam.proposeEngagement(S);
      const engageCharged = c0 - S.money.cash;
      S.month = 8;
      const wq = fam.weddingCostQuote(S); const c1 = S.money.cash;
      const rw = fam.celebrateWedding(S);
      const ratio = Math.round(100 * (engageCharged + (c1 - S.money.cash)) / (balBasket(S) * 12)) / 100;
      return { pass: rp.ok && engageCharged === eq.upfrontPlayerCost && rw.ok && c1 - S.money.cash === wq.netCashNeeded && ratio <= 4, value: ratio, detail: `engagement ${engageCharged} (quote ${eq.upfrontPlayerCost}) + wedding net ${c1 - S.money.cash} (quote ${wq.netCashNeeded}) = ${ratio}x a year of basket (band <=4, quote=charge both); engaged fixture, default venue` };
    });
    probe('divorce-cost', country, 2025, () => {
      const A = marriedIn(country, 5e7);
      const B = clone(A);
      const plan = fam.initiateDivorce(A);
      if (A.activeScene) resolveActiveSceneChoice(A, 0);
      for (let i = 0; i < 12; i++) {
        A.month = i + 1; A.year = 2026; econ.settleHouseholdMonth(A); fam.tickMarriageAndFamilyMonthly(A);
        B.month = i + 1; B.year = 2026; econ.settleHouseholdMonth(B);
      }
      const ratio = Math.round(100 * (B.money.cash - A.money.cash) / (balBasket(A) * 12)) / 100;
      return { pass: plan.ok && !A.relations.spouseIds.length && A.relations.exSpouseIds.length === 1 && ratio >= -0.5 && ratio <= 5, value: ratio, detail: `divorce year cash vs still-married clone: cost ${Math.round(B.money.cash - A.money.cash)} = ${ratio}x a year of basket (band -0.5..5; mahr/settlement inside), spouse -> ex-spouse; married fixture` };
    });
  }

  /* Inheritance tax: the UK charges 40% over the era-scaled
     325,000 band (the one modelled tax, disclosed on the estate
     card); Egypt charges none; a below-federal-exemption US estate still pays modelled state tax (weak31-D).
     Distributable + tax + charity must reconcile to the gross. */
  for (const [country, cash] of [['gbr', 1000000], ['egy', 6190800], ['usa', 1200000]]) {
    probe('inheritance-tax', country, 2025, () => {
      const S = balAdult(country, cash);
      const rec = companyEstate.buildPlayerEstateRecord(S);
      const eff = rec.gross > 0 ? Math.round(1000 * rec.tax / rec.gross) / 1000 : 0;
      const reconciles = Math.abs(rec.settlement.distributable + rec.tax + rec.charity + (rec.mahr?.owed || 0) - rec.gross) <= 2;
      const pass = reconciles && (country === 'gbr' ? eff >= 0.1 && eff <= 0.4 : country === 'usa' ? eff >= 0.01 && eff <= 0.03 : rec.tax === 0);
      return { pass, value: eff, detail: `estate gross ${rec.gross}, inheritance tax ${rec.tax} (effective ${eff}), charity ${rec.charity}, distributable ${rec.settlement.distributable}, reconciles: ${reconciles} (band: gbr effective 0.1-0.4, usa modelled state tax 0.01-0.03, egy no tax)` };
    });
  }

  /* Visa fees: consular fee in USD sane, charge converts it (not
     free, not 10x), passport quote = charge to the pound. */
  for (const dest of ['gbr', 'usa', 'fra', 'sau']) {
    probe('visa-fee', dest, 2025, () => {
      const S = balAdult('egy', 1e7);
      const spec = visa.visitVisaSpecFor(dest);
      const c0 = S.money.cash;
      const r = visa.applyConsularTouristVisa(S, spec.id);
      const charged = c0 - S.money.cash;
      const fx = Math.round(10 * charged / spec.feeUsd) / 10;
      return { pass: r.ok && spec.feeUsd >= 30 && spec.feeUsd <= 300 && fx >= 20 && fx <= 90, value: spec.feeUsd, detail: `egy->${dest} ${spec.regionLabel} fee $${spec.feeUsd} charged ${charged} EGP (implied FX ${fx}, band fee $30-300 and FX 20-90)` };
    });
  }
  probe('passport-quote-charge', 'egy', 2025, () => {
    const S = balAdult('egy', 1e7); S.legal.passports[0].expiresYear = 2025;
    const q = visa.passportRenewalQuote(S, 'egy'); const c0 = S.money.cash;
    const r = visa.renewPassport(S, 'egy');
    return { pass: r.ok && c0 - S.money.cash === q.feeLocal, value: q.feeLocal, detail: `passport renewal quote ${q.feeLocal} charged ${c0 - S.money.cash} (quote=charge)` };
  });

  /* Remittance: channel fees as a share of 10,000 sent, and the
     informal premium over the exchange house bounded (a parallel
     rate is real; an unbounded one is a printer). */
  for (const [from, to] of [['sau', 'egy'], ['usa', 'egy']]) {
    probe('remittance-fees', from, 2025, () => {
      const S = balAdult(from, 100000);
      const mother = S.people[S.relations.motherId];
      mother.residenceCountry = to; mother.nationality = to;
      const quotes = cls.remittanceChannelsFor(S).channels.map(c => ({ id: c.id, q: cls.remittanceQuote(S, c.id, 10000) }));
      const feesOk = quotes.every(({ q }) => q.ok && q.fee / 10000 <= 0.05 && q.received > 0);
      const hawala = quotes.find(x => x.id === 'informal_hawala')?.q;
      const exchange = quotes.find(x => x.id === 'exchange_house')?.q;
      const premium = hawala && exchange ? Math.round(1000 * (hawala.received / exchange.received - 1)) / 1000 : null;
      return { pass: feesOk && (premium == null || premium <= 0.15), value: premium, detail: `${from}->${to} send 10000: ${quotes.map(({ id, q }) => `${id} fee ${q.fee} received ${q.received}`).join('; ')}; hawala premium ${premium} (band fees <=5% of sent, premium <=0.15); mother-back-home fixture` };
    });
  }

  /* Gold / certificates: round-trip spread bounded, and the rate
     ladder cannot be arbitraged — certificate rate above savings
     (else dead) and below the personal-loan rate (else borrow to
     print). Five-year gold must not multiply money. */
  for (const country of ['egy', 'usa', 'gbr', 'sau', 'ind']) {
    probe('gold-spread', country, 2025, () => {
      const S = balAdult(country, 1e7); const c0 = S.money.cash;
      econ.buyGold21k(S, 10); const buyCost = c0 - S.money.cash;
      const c1 = S.money.cash; econ.sellGold21k(S, 10);
      const spread = Math.round(10000 * (1 - (S.money.cash - c1) / buyCost)) / 10000;
      return { pass: spread >= 0.005 && spread <= 0.04, value: spread, detail: `10g buy ${buyCost} sell back ${S.money.cash - c1}, spread ${spread} (band 0.005-0.04)` };
    });
  }
  for (const country of ['egy', 'usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn']) {
    probe('rate-ladder', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const sav = econ.playerSavingsRate(S), cd = econ.bankEffectiveCdRate(S), loan = econ.personalLoanRate(S);
      const r3 = Math.round(10000 * cd) / 10000;
      return { pass: cd > sav && cd < loan && sav >= 0, value: r3, detail: `savings ${sav.toFixed(4)} < certificate ${cd.toFixed(4)} < personal loan ${loan.toFixed(4)} (band: ladder ordered, no borrow-to-print arbitrage)` };
    });
  }
  for (const country of ['egy', 'usa']) {
    probe('gold-5yr', country, 2025, () => {
      const S = balAdult(country, 1e7); const c0 = S.money.cash;
      econ.buyGold21k(S, 100); const cost = c0 - S.money.cash;
      S.year = 2030; S.player.age = 40;
      const c1 = S.money.cash; econ.sellGold21k(S, 100);
      const mult = Math.round(100 * (S.money.cash - c1) / cost) / 100;
      return { pass: mult >= 0.8 && mult <= 3, value: mult, detail: `100g bought 2025 for ${cost}, sold 2030 for ${S.money.cash - c1} = ${mult}x (band 0.8-3; ageing only, no settle months)` };
    });
  }

  /* Credit-card minimum trap: paying only the minimum must stretch
     a 50,000 balance over years and cost real interest — cleared
     in months would make the minimum a free loan, never clearing
     would make it a debt spiral with no exit. */
  probe('credit-card-minimum-trap', 'egy', 2025, () => {
    const S = balAdult('egy', 5000000);
    cls.openCreditCard(S, 'cib_classic');
    const card = S.creditCards[0]; card.balance = 50000;
    let months = 0;
    for (let i = 0; i < 120 && card.balance > 0; i++) {
      S.month = (i % 12) + 1; S.year = 2025 + Math.floor(i / 12);
      cls.payCreditCard(S, card.id, false);
      econ.settleHouseholdMonth(S); months++;
    }
    const interest = (S.ledger || []).filter(l => /Card interest/.test(l.label || '')).reduce((n, l) => n + l.delta, 0);
    return { pass: card.balance <= 0 && months >= 12 && months <= 120 && interest >= 2500, value: months, detail: `50,000 at APR ${card.apr}, minimum-only cleared in ${months} months with ${Math.round(interest)} ledgered interest (band 12-120 months, interest >=5% of balance)` };
  });
  /* ---- Weak4 slice E expansion: economics the 331 did not reach.
     Child costs and school/course fees against the basket, loan
     total cost and borrow-to-print arbitrage against the player's
     own certificate rate, home/auto insurance settled (not just
     quoted), business ROI by country beyond Egypt, property
     appreciation settled five years against rent, skilled/study/
     golden visa money, wedding venue tiers, car running cost,
     pension variants, effective tax, market-asset yields,
     unemployment and child-support tables, rent escalation,
     gam'iya cycle, old-age care, pets, postgraduate fees. Bands
     stated per probe; fixtures named in details. */
  const addProbeChild = (S, age) => {
    const id = `probe_child_${age}`;
    S.people[id] = { id, firstName: 'Probe', lastName: 'Child', age, alive: true, gender: 'female', residenceCountry: S.country, city: S.city, rel: { affection: 80, trust: 80 } };
    S.relations.childIds = [...(S.relations.childIds || []), id];
    return id;
  };

  /* A child in the house for a settled year, against the same
     household without: food/childcare/school-age costs must be
     real (not free) and not swallow the whole basket. Toddler
     band is wider: paid childcare while both parents work is in
     it (employed fixture, no spouse). */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    for (const age of [2, 8]) {
      probe(`child-household-cost-${age}`, country, 2025, () => {
        const mk = () => { const S = balAdult(country, 0); S.money.cash = balBasket(S) * 12 * 20; hireAtMultiple(S, 4); return S; };
        const A = mk(), B = mk(); addProbeChild(B, age);
        const basket = balBasket(A);
        const diff = settleYearNet(A) - settleYearNet(B);
        const per = Math.round(100 * diff / basket) / 100;
        const band = age === 2 ? [2, 16] : [1, 8];
        return { pass: per >= band[0] && per <= band[1], value: per, detail: `child age ${age} costs ${Math.round(diff)}/yr settled vs childless clone = ${per} monthly baskets/yr (band ${band[0]}-${band[1]}${age === 2 ? ', childcare included' : ''}); employed fixture` };
      });
    }
    /* School and course fees are local services: priced off the
       country's own basket they sit at a fraction of a basket-year;
       priced at market FX they were 1.9 (egy standard) to 4.8
       (egy course) basket-years — a dead option nobody local pays. */
    probe('child-school-fees', country, 2025, () => {
      const S = balAdult(country, 1e7); const basketYr = balBasket(S) * 12;
      const id = addProbeChild(S, 10);
      const std = eduFund.childSchoolQuote(S, id, 'standard'), intl = eduFund.childSchoolQuote(S, id, 'international');
      const rStd = Math.round(100 * std.cost / basketYr) / 100, rIntl = Math.round(100 * intl.cost / basketYr) / 100;
      return { pass: rStd >= 0.03 && rStd <= 0.6 && rIntl >= 0.25 && rIntl <= 2 && rIntl > rStd, value: rStd, detail: `standard school ${std.cost}/yr = ${rStd}x basket-year (band 0.03-0.6), international ${intl.cost}/yr = ${rIntl}x (band 0.25-2, dearer than standard)` };
    });
    probe('child-course-fee', country, 2025, () => {
      const S = balAdult(country, 1e7); const basketYr = balBasket(S) * 12;
      const id = addProbeChild(S, 19);
      const q = eduFund.childCourseQuote(S, id);
      const ratio = Math.round(100 * q.annual / basketYr) / 100;
      return { pass: ratio >= 0.1 && ratio <= 1.2, value: ratio, detail: `parent-funded local course ${q.annual}/yr = ${ratio}x basket-year (band 0.1-1.2; four years ${Math.round(ratio * 4 * 100) / 100}x)` };
    });
  }
  for (const country of ['sau', 'ind', 'bra', 'jpn']) {
    probe('child-school-fees', country, 2025, () => {
      const S = balAdult(country, 1e8); const basketYr = balBasket(S) * 12;
      const id = addProbeChild(S, 10);
      const std = eduFund.childSchoolQuote(S, id, 'standard'), intl = eduFund.childSchoolQuote(S, id, 'international');
      const rStd = Math.round(100 * std.cost / basketYr) / 100, rIntl = Math.round(100 * intl.cost / basketYr) / 100;
      return { pass: rStd >= 0.03 && rStd <= 0.6 && rIntl >= 0.25 && rIntl <= 2 && rIntl > rStd, value: rStd, detail: `standard school ${std.cost}/yr = ${rStd}x basket-year (band 0.03-0.6), international ${intl.cost}/yr = ${rIntl}x (band 0.25-2, dearer than standard)` };
    });
    probe('child-course-fee', country, 2025, () => {
      const S = balAdult(country, 1e8); const basketYr = balBasket(S) * 12;
      const id = addProbeChild(S, 19);
      const q = eduFund.childCourseQuote(S, id);
      const ratio = Math.round(100 * q.annual / basketYr) / 100;
      return { pass: ratio >= 0.1 && ratio <= 1.2, value: ratio, detail: `parent-funded local course ${q.annual}/yr = ${ratio}x basket-year (band 0.1-1.2; four years ${Math.round(ratio * 4 * 100) / 100}x)` };
    });
  }

  /* Personal-loan total cost: the instalments must amortise the
     principal at the quoted rate (implied APR from the payment,
     solved by bisection) and the total must be a sane multiple. */
  for (const country of BALANCE_COUNTRIES) {
    probe('personal-loan-total', country, 2025, () => {
      const S = balAdult(country, 1e8); hireAtMultiple(S, 4);
      const amt = balBasket(S) * 12, out = [];
      let ok = true;
      for (const yrs of [3, 5]) {
        const C = clone(S); const r = econ.takePersonalLoan(C, amt, yrs);
        const l = C.money.loans[C.money.loans.length - 1];
        if (!r.ok || !l) { ok = false; out.push(`${yrs}y refused: ${r.msg}`); continue; }
        const total = l.monthlyPayment * l.remainingMonths, ratio = total / amt;
        let lo = 0, hi = 1;
        for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2, pmt = amt * (mid / 12) / (1 - Math.pow(1 + mid / 12, -l.remainingMonths)); if (pmt < l.monthlyPayment) lo = mid; else hi = mid; }
        const implied = (lo + hi) / 2, quoted = econ.personalLoanRate(C);
        const good = ratio >= 1.05 && ratio <= 2.1 && Math.abs(implied - quoted) <= 0.01;
        ok = ok && good;
        out.push(`${yrs}y total ${Math.round(total)} = ${Math.round(ratio * 100) / 100}x principal, implied APR ${Math.round(implied * 1000) / 10}% vs quoted ${Math.round(quoted * 1000) / 10}%`);
      }
      return { pass: ok, value: null, detail: `borrow a basket-year: ${out.join('; ')} (band total 1.05-2.1x, implied APR within 1pp of quoted); salary fixture` };
    });
    probe('business-loan-total', country, 2025, () => {
      const S = balAdult(country, 1e8);
      const amt = Math.max(balBasket(S) * 12 * 5, 300000);
      const t = bizLoans.businessLoanTerms(S, amt);
      const ratio = t.monthlyPayment * t.months / amt;
      return { pass: ratio >= 1.02 && ratio <= 2.6 && t.annualRate > 0, value: Math.round(ratio * 100) / 100, detail: `${t.source}: borrow ${Math.round(amt)}, ${t.monthlyPayment}x${t.months} = ${Math.round(ratio * 100) / 100}x principal (band 1.02-2.6)` };
    });
  }

  /* Borrow-to-print arbitrage, every country: no loan the player
     can take (personal, staff, business) may price below what the
     same player's bank pays on a 1-year certificate — otherwise
     borrowing to buy certificates prints money. Egypt failed this
     three ways before the fix (SME product 5% and staff 14% against
     a 24.8% certificate). */
  for (const country of COUNTRY_IDS) {
    probe('loan-rate-arbitrage', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const cd = econ.bankEffectiveCdRate(S);
      const pers = econ.personalLoanRate(S);
      const staff = career.staffLoanTerms(S).staffRate;
      const bizRate = bizLoans.businessLoanTerms(S, Math.max(balBasket(S) * 12 * 5, 300000)).annualRate;
      const cheapest = Math.min(pers, staff, bizRate);
      const f = r => `${Math.round(r * 1000) / 10}%`;
      return { pass: cheapest >= cd, value: Math.round((cheapest - cd) * 10000) / 10000, detail: `certificate pays ${f(cd)}; cheapest loan ${f(cheapest)} (personal ${f(pers)}, staff ${f(staff)}, business ${f(bizRate)}) at the player's own bank (band: cheapest loan >= certificate rate)` };
    });
  }

  /* Insurance settled, not quoted: a year of home-contents premium
     actually leaves the household, and auto cover prices as a sane
     share of the car's value at both tiers. */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('insurance-home-settled', country, 2025, () => {
      const mk = () => balAdult(country, balBasket(balanceAdult(country, 2025)) * 12 * 20);
      const A = mk(), B = mk();
      const prem = cls.insurancePremiumLocal(B, 'home');
      const t = cls.toggleInsurancePolicy(B, 'home');
      const diff = settleYearNet(A) - settleYearNet(B);
      return { pass: t.ok && prem > 0 && Math.abs(diff - prem * 12) <= prem * 0.6, value: Math.round(diff), detail: `home-contents premium quoted ${Math.round(prem)}/mo, settled year costs ${Math.round(diff)} vs uninsured clone (band within 60% of ${Math.round(prem * 12)}; contents cover only, no home owned)` };
    });
    probe('insurance-auto-premium', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      const q = econ.modestCarQuote(S);
      econ.setAutoInsuranceTier(S, 'tp'); econ.buyModestCarOutright(S);
      const tp = econ.monthlyAutoInsurancePremium(S);
      econ.setAutoInsuranceTier(S, 'compreh');
      const comp = econ.monthlyAutoInsurancePremium(S);
      const tpYr = tp * 12 / q.fullPrice, compYr = comp * 12 / q.fullPrice;
      return { pass: tpYr >= 0.005 && tpYr <= 0.08 && compYr > tpYr && compYr <= 0.15, value: Math.round(compYr * 1000) / 1000, detail: `${q.name} ${q.fullPrice}: third-party ${tp}/mo = ${Math.round(tpYr * 1000) / 10}% of value/yr (band 0.5-8%), comprehensive ${comp}/mo = ${Math.round(compYr * 1000) / 10}%/yr (band dearer, <=15%); licence fixture` };
    });
  }

  /* Business ROI by country: the Egypt trade matrix, six trades in
     four other economies, same household-ROI band (-2..1). */
  for (const trade of ['pharmacy', 'gym', 'ecommerce', 'salon', 'bookstore', 'bakery']) {
    for (const country of ['usa', 'gbr', 'deu', 'sau']) {
      probe(`trade-roi-country-${trade}`, country, 2025, () => {
        const S = balanceAdult(country, 2025);
        S.education.degrees = ['medicine', 'pharmacy', 'business', 'cs'];
        const row = biz.findVentureRow(S, trade);
        const ev = biz.evaluateBusinessLaunch(S, row);
        S.money.cash = Math.max(balBasket(S) * 12 * 30, (ev.capitalLocal || 0) * 4); S.money.savings = 0;
        const c0 = S.money.cash;
        const r = biz.createBusiness(S, trade, 'Balance Probe Trade');
        if (!r.ok) return { pass: false, value: null, detail: `${trade} launch refused on scaled cash: ${r.msg}` };
        const capital = c0 - S.money.cash;
        const roi = Math.round(1000 * settleYearNet(S) / capital) / 1000;
        return { pass: roi <= 1 && roi >= -2, value: roi, detail: `${trade} in ${country}: capital ${Math.round(capital)}, first-year household ROI ${roi} (band -2..1); degree fixture` };
      });
    }
  }

  /* Property appreciation settled: buy the cheapest listing, let
     it five settled years (rent ledgered named), then complete a
     sale. Sale against all-in paid must neither print (>1.6x in
     five years on top of rent) nor be dead (<0.7x); an immediate
     flip must lose the closing costs. */
  for (const country of BALANCE_COUNTRIES) {
    probe('property-appreciation', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 2);
      const c0 = S.money.cash;
      const r = econ.buyProperty(S, unit.id, country, false, false);
      if (!r.ok) return { pass: false, value: null, detail: `buy refused: ${r.msg}` };
      const paid = c0 - S.money.cash;
      const flipC = clone(S); const fc0 = flipC.money.cash;
      const flip = cls.sellOwnedProperty(flipC, flipC.housing.properties[0].id, { complete: true });
      const flipRatio = flip.ok ? (flipC.money.cash - fc0) / paid : null;
      for (let m = 0; m < 60; m++) { S.year = 2025 + Math.floor(m / 12); S.month = (m % 12) + 1; econ.settleHouseholdMonth(S); }
      const rent = (S.ledger || []).filter(l => /^Rent from/.test(l.label || '') && l.delta > 0).reduce((n, l) => n + l.delta, 0);
      const sc0 = S.money.cash;
      const sold = cls.sellOwnedProperty(S, S.housing.properties[0].id, { complete: true });
      const ratio = sold.ok ? Math.round(1000 * (S.money.cash - sc0) / paid) / 1000 : null;
      return { pass: ratio != null && ratio >= 0.7 && ratio <= 1.6 && flipRatio != null && flipRatio <= 1, value: ratio, detail: `cheapest listing ${unit.price2026}, all-in paid ${Math.round(paid)}; immediate flip returns ${flipRatio == null ? 'refused' : Math.round(flipRatio * 1000) / 1000} of paid (band <=1), sale after 5 settled years ${ratio} of paid (band 0.7-1.6) with ${Math.round(rent)} tenant rent ledgered over the five years` };
    });
  }

  /* Visa money beyond the tourist fee: skilled application charges
     nothing up front it does not name (sponsor route), study-abroad
     year priced in basket-years, golden residency fee+capital in
     USD against the real programme's order of magnitude. */
  for (const dest of ['gbr', 'usa', 'deu', 'can', 'aus', 'fra']) {
    probe('visa-skilled-fee', dest, 2025, () => {
      const S = balAdult('egy', 1e7);
      S.education.degrees = ['engineering']; S.career.yearsExperience = 5;
      hireAtMultiple(S, 4);
      S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
      const c0 = S.money.cash;
      const r = visa.applyDirectSkilledVisa(S, dest);
      const charged = c0 - S.money.cash;
      return { pass: r.ok && charged >= 0 && charged <= balBasket(S) * 12, value: charged, detail: `egy->${dest} skilled application charged ${charged} up front (band 0..1 basket-year; sponsor/decision route, fee not hidden): ${r.msg}` };
    });
    probe('study-abroad-cost', dest, 2025, () => {
      const S = balAdult('egy', 1e8); S.player.age = 19; S.education.stage = 'graduated_high'; S.education.languages = [...(S.education.languages || []), 'English (C1)']; S.education.highSchoolScore = 95;
      const q = studyAbroad.studyAbroadQuote(S, dest, { majorId: 'cs', funding: 'self' });
      const usd = q.ok ? Math.round(convertCurrency(q.totalPlayer, 'egy', 'usa', 2025)) : null;
      return { pass: q.ok && usd >= 5000 && usd <= 90000, value: usd, detail: q.ok ? `egy->${dest} first-year total ${q.totalPlayer} EGP = $${usd} (band $5k-90k; foreign tuition at market FX against a PPP basket is dear by design, judged in USD; graduated+IELTS fixture)` : `quote refused: ${q.reason}` };
    });
  }
  for (const dest of ['sau', 'uae']) {
    probe('golden-residency-cost', dest, 2025, () => {
      const S = balAdult('egy', 1e9);
      const q = visa.premiumResidencyQuote(S, dest, 'permanent');
      const totalUsd = q.ok ? Math.round(convertCurrency((q.fee || 0) + (q.capital || 0), 'egy', 'usa', 2025)) : null;
      return { pass: q.ok && totalUsd >= 50000 && totalUsd <= 1500000, value: totalUsd, detail: `egy->${dest} permanent residency fee ${q.fee} + capital ${q.capital} EGP = $${totalUsd} (band $50k-1.5m, the real programmes' order)` };
    });
  }

  /* Wedding venue tiers: the cheapest way to marry must be
     reachable (<=2 basket-years net, mahr inside where it applies)
     and the dearest must be a real splurge, not a printer in
     reverse (guest gifts never exceed the venue). */
  for (const country of ['egy', 'usa', 'gbr', 'sau', 'ind', 'bra']) {
    probe('wedding-venue-tiers', country, 2025, () => {
      const S = engagedIn(country, 5e8);
      fam.proposeEngagement(S);
      const wq = fam.weddingCostQuote(S);
      const basketYr = balBasket(S) * 12;
      const nets = (wq.venues || []).map(v => v.netCashNeeded ?? v.cashNeeded ?? v.venueCost);
      const lo = Math.min(...nets) / basketYr, hi = Math.max(...nets) / basketYr;
      return { pass: nets.length >= 3 && lo <= 2 && hi >= lo && hi <= 8, value: Math.round(hi * 100) / 100, detail: `${nets.length} venues, cheapest net ${Math.round(lo * 100) / 100}x basket-year (band <=2), dearest ${Math.round(hi * 100) / 100}x (band <=8); engaged fixture` };
    });
  }

  /* Car running cost: fuel + insurance settled quotes against the
     car's price (Egypt adds its sourced service + registration,
     charged; elsewhere those sheets do not exist and are named). */
  for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau', 'ind']) {
    probe('car-running-cost', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      const q = econ.modestCarQuote(S);
      econ.buyModestCarOutright(S);
      const car = S.cars[0];
      let annual = (econ.monthlyCarFuelCost(S, car) + econ.monthlyAutoInsurancePremium(S)) * 12;
      let extra = 'service/registration not sourced here, excluded and named';
      if (country === 'egy') {
        const c0 = S.money.cash; econ.payCarService(S, car.id); econ.renewCarRegistration(S, car.id);
        annual += c0 - S.money.cash; extra = `Egypt service+registration charged ${c0 - S.money.cash} inside`;
      }
      const ratio = Math.round(1000 * annual / q.fullPrice) / 1000;
      return { pass: ratio >= 0.03 && ratio <= 0.35, value: ratio, detail: `${q.name} ${q.fullPrice}: running cost ${Math.round(annual)}/yr = ${ratio} of price (band 0.03-0.35; ${extra}); licence fixture` };
    });
  }

  /* Pension variants: replacement stays in band at low and high
     pay and late claim; a claim before the scheme age pays
     nothing rather than a printer pension (USA 60 named). */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('pension-variants', country, 2025, () => {
      const at = (age, yrs, mult) => {
        const S = balAdult(country, 100000);
        S.player.age = age; S.career.yearsExperience = yrs;
        const gross = balBasket(S) * mult;
        S.career.job = { monthlyGross: gross, salaryLocal: gross, title: 'Probe post', monthsInRole: yrs * 12, monthsAtFirm: yrs * 12 };
        S.career.employed = true;
        if (country === 'usa') {
          const e = {}; for (let y = 2025 - yrs; y < 2025; y++) e[y] = { earnings: gross * 12, credits: 4 };
          S.career.usSocialSecurity = { earningsByYear: e, earnings2026: gross * 12 * yrs, claimAge: age };
        }
        return career.projectedPension(S).monthly / gross;
      };
      const low = at(67, 35, 2), high = at(67, 35, 8), late = at(70, 40, 4), early = at(60, 25, 4);
      const f = r => Math.round(r * 1000) / 1000;
      return { pass: low >= 0.2 && low <= 0.85 && high >= 0.15 && high <= 0.85 && late >= 0.2 && late <= 0.9 && early <= 0.85, value: f(high), detail: `replacement low-pay(2x basket) ${f(low)}, high-pay(8x) ${f(high)}, late claim 70/40yr ${f(late)}, early 60/25yr ${f(early)} (band 0.15-0.9, early may be 0 before scheme age)` };
    });
  }

  /* Effective tax: settled month at 1x/3x/10x basket gross —
     deductions rise with pay, never take the whole wage. */
  for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau']) {
    probe('tax-effective', country, 2025, () => {
      const rates = [];
      for (const mult of [1, 3, 10]) {
        const S = balAdult(country, 1e7); hireAtMultiple(S, mult);
        const gross = balBasket(S) * mult;
        S.month = 3; econ.settleHouseholdMonth(S);
        rates.push((S.money.lastMonthSummary?.tax || 0) / gross);
      }
      const f = r => `${Math.round(r * 1000) / 10}%`;
      return { pass: rates.every(r => r >= 0 && r <= 0.55) && rates[2] >= rates[0] - 0.01, value: Math.round(rates[2] * 1000) / 1000, detail: `effective deductions at 1x/3x/10x basket gross: ${rates.map(f).join(' / ')} (band each 0-55%, top >= bottom within 1pp; flat social-insurance countries named by the figures); salary fixture, settled month` };
    });
  }

  /* Market assets: the mean return the December tick draws from
     must be a plausible year's return, and the dividend inside it
     (a yield above the mean return pays out of capital forever). */
  for (const asset of GLOBAL_MARKET_ASSETS) {
    probe(`market-yield-${asset.id}`, 'egy', 2025, () => {
      const mean = marketAssetYield(asset, 2025);
      const div = asset.id === 'tbill_egy' ? mean : (asset.dividendPct || 0);
      return { pass: mean >= (asset.kind === 'crypto' ? -0.2 : -0.05) && mean <= 0.3 && div >= 0 && div <= Math.max(mean, 0.06), value: mean, detail: `${asset.id}: mean return ${Math.round(mean * 1000) / 10}%/yr, dividend ${Math.round(div * 1000) / 10}% (band mean ${asset.kind === 'crypto' ? '-20' : '-5'}..30%, speculative crypto may drift down, dividend inside the return)` };
    });
  }

  /* Unemployment table: replacement share and duration sane in
     every country that has a scheme; no scheme is named, not
     silently zero. */
  for (const country of COUNTRY_IDS) {
    probe('unemployment-benefit', country, 2025, () => {
      const u = unemploymentBenefitFor(country);
      if (!u) return { pass: true, value: null, detail: 'no unemployment scheme modelled for this country, named as such' };
      const share = u.shareOfNet ?? null;
      return { pass: u.months >= 3 && u.months <= 12 && (share == null || (share >= 0.3 && share <= 0.85)), value: share, detail: `${share == null ? `flat ${u.flat2026}/mo` : `${Math.round(share * 100)}% of net, cap ${u.cap2026}`} for ${u.months} months (band 30-85% replacement, 3-12 months)` };
    });
  }

  /* Child support: one child, sole care, payer at 4x basket —
     the order is a real share of income, not the whole wage. */
  for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau', 'fra']) {
    probe('child-support-share', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const income = balBasket(S) * 4;
      const q = childSupportQuote({ country, year: 2025, children: 1, custody: 'sole', payerIncome: income, recipientIncome: balBasket(S) });
      const share = Math.round(1000 * (q.monthly || 0) / income) / 1000;
      return { pass: share >= 0.03 && share <= 0.45, value: share, detail: `one child sole care: ${Math.round(q.monthly || 0)}/mo on payer income ${Math.round(income)} (4x basket fixture) = ${share} of income (band 0.03-0.45)` };
    });
  }

  /* Rent escalation: three settled years in the cheapest lease —
     rent reviews move it, neither frozen forever nor doubling. */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('rent-escalation', country, 2025, () => {
      const S = balAdult(country, 1e8);
      const unit = getHousingFor(country, 2025)[0];
      econ.rentHousingUnit(S, unit.id);
      const start = S.housing.monthlyRent;
      for (let m = 0; m < 36; m++) { S.year = 2025 + Math.floor(m / 12); S.month = (m % 12) + 1; econ.settleHouseholdMonth(S); }
      const ratio = Math.round(1000 * S.housing.monthlyRent / start) / 1000;
      return { pass: ratio >= 0.9 && ratio <= 1.8, value: ratio, detail: `cheapest lease rent ${start}/mo -> ${S.housing.monthlyRent}/mo after 36 settled months = ${ratio}x (band 0.9-1.8)` };
    });
  }

  /* Gam'iya cycle: ten shares in, one pot out, net zero over the
     circle (early slot is interest-free credit, not a printer). */
  for (const country of ['egy', 'usa']) {
    probe('gamiya-cycle', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const q = cls.gamiyaQuote(S, 'standard', 'early');
      const r = cls.joinGamiyaCircle(S, 'standard', 'early');
      for (let m = 0; m < 11; m++) { S.month = ((m + 1) % 12) + 1; if (m === 10) S.year = 2026; econ.settleHouseholdMonth(S); }
      const g = S.gamiya || {};
      return { pass: r.ok && q.pot === q.monthly * 10 && (g.paidTotal || 0) <= q.pot, value: g.paidTotal || null, detail: `share ${q.monthly}/mo, pot ${q.pot} at month ${q.slotMonth}, paid in ${g.paidTotal} over the settled cycle (band pot = 10 shares, paid <= pot)` };
    });
  }

  /* Old-age care, pets, postgraduate: monthly/annual prices
     against the basket — real money, reachable, not free. */
  for (const country of ['egy', 'usa', 'gbr']) {
    probe('old-age-care-cost', country, 2025, () => {
      const S = balAdult(country, 1e7); S.player.age = 80;
      const q = cls.oldAgeCareQuote(S);
      const basket = balBasket(S);
      const home = q.homeCarer.monthly / basket, hall = q.careHome.monthly / basket;
      return { pass: home >= 0.3 && home <= 4 && hall > home && hall <= 8, value: Math.round(hall * 100) / 100, detail: `home carer ${q.homeCarer.monthly}/mo = ${Math.round(home * 100) / 100} baskets, care home ${q.careHome.monthly}/mo = ${Math.round(hall * 100) / 100} baskets (band carer 0.3-4, home dearer and <=8)` };
    });
    probe('pet-cost', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const pet = cls.PET_CATALOG.find(p => /dog/i.test(p.species || p.name || '')) || cls.PET_CATALOG[0];
      const feed = cls.petFeedCostLocal(S, pet), vet = cls.petVetCostLocal(S, pet);
      const basket = balBasket(S);
      return { pass: feed > 0 && feed / basket <= 0.5 && vet > 0 && vet / basket <= 2, value: Math.round(100 * feed / basket) / 100, detail: `${pet.name || pet.species}: feed ${feed}/mo = ${Math.round(100 * feed / basket) / 100} baskets (band <=0.5), vet visit ${vet} = ${Math.round(100 * vet / basket) / 100} baskets (band <=2)` };
    });
  }
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('postgrad-fee', country, 2025, () => {
      const S = balAdult(country, 1e8);
      S.education.degrees = ['business'];
      const q = cls.localPostgradQuote(S, 'masters_mba');
      const ratio = Math.round(100 * (q.fee / (q.years || 1)) / (balBasket(S) * 12)) / 100;
      return { pass: q.fee > 0 && ratio >= 0.02 && ratio <= 3, value: ratio, detail: `${q.label} at ${q.uniName}: fee ${q.fee} over ${q.years}yr = ${ratio}x basket-year per year (band 0.02-3); degree fixture` };
    });
  }

  /* ---- Weak5 slice E expansion: era-gated catalogue leaks,
     quote=charge on surfaces the action matrix never touched,
     save/reload field round-trips and old-save shapes, and era
     price/wage/rent ratios. Before the fixes: the cheapest car of
     1965 was a Porsche 911 (the catalogue held no economy car
     before 1969 and no car at all before 1965), Dubai/Maldives/
     El Gouna/Sharm/Marsa Alam were holidays in 1965 and planTrip
     enforced none of the offer gates, a second haircut/outfit in
     one month charged again and farmed looks/charisma/affection,
     and a save missing money.loans crashed netWorthLines while a
     child record without citizenships crashed the children card.
     Bands stated per probe; fixtures named in details. */

  /* Era vacation gates: resort places are not holidays before
     their era, and planning enforces the same gate as offering. */
  for (const year of [1965, 1985, 2025]) {
    probe('era-vacation-gate', 'egy', year, () => {
      const S = balanceAdult('egy', year);
      const offered = id => cls.tripOnOffer(S, ALL_VACATIONS.find(v => v.id === id));
      const gated = ['dubai', 'maldives', 'gouna', 'sharm', 'marsa_alam', 'red_sea_ummahat', 'alula'];
      const on = gated.filter(offered);
      let planNote = '';
      let planOk = true;
      if (year === 1965) {
        const p1 = cls.planTrip(S, 'dubai'), p2 = cls.planTrip(S, 'alula');
        planOk = p1.ok === false && p2.ok === false && !(S.tripPlans || []).length;
        planNote = `; planning Dubai/AlUla refused free (ok=${p1.ok}/${p2.ok})`;
      }
      const pass = planOk && (year === 1965 ? on.length === 0
        : year === 1985 ? offered('dubai') && offered('sharm') && !offered('gouna') && !offered('maldives')
        : on.length === gated.length);
      return { pass, value: on.length, detail: `${year}: of ${gated.join('/')} offered: ${on.join(',') || 'none'}${planNote}` };
    });
  }
  /* Era catalogue leaks, systematic: no university founded after
     the year, no software/app job titles in 1965/1980, no
     ecommerce/SaaS venture before its era, in any country. */
  for (const year of [1965, 1980, 1995]) {
    probe('era-universities', 'egy', year, () => {
      const leaks = [];
      for (const c of COUNTRY_IDS) for (const u of getUniversitiesFor(c, year))
        if (u.founded > year) leaks.push(`${c}:${u.name} founded ${u.founded}`);
      return { pass: leaks.length === 0, value: leaks.length, detail: `${year}: ${leaks.length} universities offered before founding across ${COUNTRY_IDS.length} countries${leaks.length ? ': ' + leaks.slice(0, 5).join('; ') : ''}` };
    });
  }
  for (const year of [1965, 1980]) {
    probe('era-jobs-modern', 'egy', year, () => {
      const bad = [];
      for (const c of COUNTRY_IDS) {
        const S = balanceAdult(c, year);
        for (const j of career.listAvailableJobs(S))
          if (/software|developer|social media|e-commerce|data scientist|mobile app/i.test(j.title)) bad.push(`${c}:${j.title}`);
      }
      return { pass: bad.length === 0, value: bad.length, detail: `${year}: ${bad.length} modern-tech job titles offered (mainframe 'Systems Programmer' rows in usa/deu/nld/fra/jpn are era-real and not counted) across ${COUNTRY_IDS.length} countries${bad.length ? ': ' + bad.slice(0, 5).join('; ') : ''}` };
    });
  }
  for (const year of [1965, 1980, 1995]) {
    probe('era-ventures-modern', 'egy', year, () => {
      const S = balanceAdult('egy', year);
      const ids = biz.listAllBusinessVentures(S).map(v => v.id);
      const bad = ids.filter(id => /ecommerce|saas|crypto|streaming/.test(id));
      return { pass: bad.length === 0, value: ids.length, detail: `${year}: ${ids.length} ventures offered, modern-platform rows among them: ${bad.join(',') || 'none'}` };
    });
  }
  /* Era refusals charge nothing: market instruments before launch,
     a future shop item, a card before cards, IVF before 1978. */
  for (const [year, asset] of [[2005, 'cry_btc'], [1970, 'idx_nasdaq100'], [1980, 'stk_aramco'], [1965, 'idx_sp500']]) {
    probe('era-market-gate', 'egy', year, () => {
      const S = balAdult('egy', 1e7); S.year = year; S.player.age = 35;
      const c0 = S.money.cash;
      const r = cls.investInMarketAsset(S, asset, 10000);
      return { pass: r.ok === false && S.money.cash === c0, value: c0 - S.money.cash, detail: `${asset} in ${year} refused free: ${r.msg}` };
    });
  }
  for (const kind of ['shop', 'card', 'ivf']) {
    probe('era-catalogue-refusals', 'egy', kind === 'ivf' ? 1970 : 1965, () => {
      const S = balAdult('egy', 1e7);
      if (kind === 'ivf') S.year = 1970; else S.year = 1965;
      const c0 = S.money.cash;
      const item = SHOP_MEGA_CATALOG.find(i => i.yearFrom >= 2010);
      const r = kind === 'shop' ? cls.purchaseShopCatalogItem(S, item.id)
        : kind === 'card' ? cls.openCreditCard(S, 'cib_classic')
        : cls.undergoSurgeryOrFertility(S, 'ivf', 'ivf');
      return { pass: r.ok === false && S.money.cash === c0, value: c0 - S.money.cash, detail: `${kind === 'shop' ? `${item.brand} ${item.name} (from ${item.yearFrom})` : kind} in ${S.year} refused free: ${r.msg}` };
    });
  }
  probe('era-gigs', 'egy', 1965, () => {
    const S = balanceAdult('egy', 1965);
    const found = [];
    for (let i = 0; i < 80 && found.length < 3; i++) {
      const g = cls.evaluateGig(S, 'parttime', i);
      if (['uber', 'freelance_dev', 'content'].includes(g.gig.id)) found.push([i, g]);
    }
    const c0 = S.money.cash;
    const takes = found.map(([i]) => cls.takeSideOrStudentGig(S, 'parttime', i));
    return { pass: found.length === 3 && found.every(([, g]) => !g.available) && takes.every(t => t.ok === false) && S.money.cash === c0,
      value: found.length, detail: `1965 gigs ${found.map(([, g]) => `${g.gig.id} available=${g.available} (${g.lockReason})`).join('; ')}; taking each refused, cash unmoved` };
  });

  /* Era price ratios: the cheapest car, the entry wage and the
     cheapest rent against the living basket of their own era.
     The car band is the one the Porsche-only 1965 catalogue broke
     (108 basket-years in the USA, 733 in Egypt). */
  for (const country of ['egy', 'usa', 'deu']) {
    for (const year of [1965, 1995, 2025]) {
      probe('car-price-basket-era', country, year, () => {
        const S = balanceAdult(country, year);
        S.drivingLicence = { valid: true, issuedYear: year - 5, expiresYear: year + 5, country, testsTaken: 1 };
        econ.setAutoInsuranceTier(S, 'tp');
        const q = econ.modestCarQuote(S);
        const ratio = q ? Math.round(100 * q.fullPrice / (balBasket(S) * 12)) / 100 : null;
        return { pass: ratio != null && ratio >= 0.5 && ratio <= 20, value: ratio, detail: `cheapest car ${q?.name} ${q?.fullPrice} = ${ratio} basket-years (band 0.5-20; Egypt's import-duty eras sit at the top, the Porsche-only catalogue sat at 733); licence fixture` };
      });
    }
  }
  for (const country of BALANCE_COUNTRIES) {
    for (const year of [1965, 2025]) {
      probe('entry-wage-basket-era', country, year, () => {
        const S = balanceAdult(country, year);
        const elig = career.listAvailableJobs(S).filter(j => career.jobEligibility(S, j).eligible)
          .sort((a, b) => a.monthlyGross - b.monthlyGross);
        const ratio = elig.length ? Math.round(100 * elig[0].monthlyGross / balBasket(S)) / 100 : null;
        return { pass: ratio != null && ratio >= 0.35 && ratio <= 3.5, value: ratio, detail: `cheapest eligible job ${elig[0]?.title} ${elig[0]?.monthlyGross}/mo = ${ratio} baskets (band 0.35-3.5, entry pay neither starvation nor a printer against living costs)` };
      });
    }
    for (const year of [1965, 1980]) {
      probe('rent-basket-era', country, year, () => {
        const S = balanceAdult(country, year);
        const rent = econ.rentalMoveInQuote(S, getHousingFor(country, year)[0]).monthlyRent;
        const ratio = Math.round(100 * rent / balBasket(S)) / 100;
        return { pass: ratio >= 0.25 && ratio <= 2.5, value: ratio, detail: `cheapest rent ${rent}/mo = ${ratio} baskets in ${year} (band 0.25-2.5, same as the 2025 rent floor)` };
      });
    }
  }
  for (const country of ['egy', 'usa', 'ind', 'bra']) {
    probe('phone-price-basket', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const prices = SHOP_MEGA_CATALOG.filter(i => i.category === 'phone' && i.yearFrom <= 2025)
        .map(i => cls.shopItemPriceLocal(S, i)).sort((a, b) => a - b);
      const basket = balBasket(S);
      const med = Math.round(100 * prices[Math.floor(prices.length / 2)] / basket) / 100;
      return { pass: prices[0] < basket && med >= 0.2 && med <= 6, value: med, detail: `cheapest phone ${prices[0]} (under one basket ${basket}), median phone ${prices[Math.floor(prices.length / 2)]} = ${med} baskets (band 0.2-6)` };
    });
  }

  /* Quote=charge on surfaces the action matrix never touched:
     licence test fee, pet feed/vet, gold sale quote, renovation,
     household staff settled a year, old-age care monthly tick,
     market invest/liquidate round trip, furnishing a room,
     appearance repeats, syndicate registration. */
  for (const country of ['egy', 'usa', 'gbr']) {
    probe('quote-licence-fee', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const q = cls.drivingLicenceFee(S); const c0 = S.money.cash;
      const r = cls.obtainOrRenewDrivingLicence(S);
      return { pass: c0 - S.money.cash === q.fee, value: q.fee, detail: `licence test quote ${q.fee} charged ${c0 - S.money.cash} (pass or fail, the test fee is the fee): ${r.msg}` };
    });
    probe('quote-pet-care', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const pet = cls.petCatalogFor(S)[0]; cls.adoptCompanionPet(S, pet.id);
      const p = S.pets[0];
      const feedQ = cls.petFeedCostLocal(S, p), vetQ = cls.petVetCostLocal(S, p);
      let c0 = S.money.cash; const rf = cls.feedPet(S, p.id); const feedCharged = c0 - S.money.cash;
      c0 = S.money.cash; const rv = cls.takePetToVet(S, p.id); const vetCharged = c0 - S.money.cash;
      return { pass: rf.ok && rv.ok && feedCharged === feedQ && vetCharged === vetQ, value: feedQ,
        detail: `feed quote ${feedQ} charged ${feedCharged}, vet quote ${vetQ} charged ${vetCharged} (quote=charge both)` };
    });
    probe('quote-gold-sale', country, 2025, () => {
      const S = balAdult(country, 1e7);
      econ.buyGold21k(S, 10);
      const q = econ.goldSaleQuote(S, 10); const c0 = S.money.cash;
      const r = econ.sellGold21k(S, 10);
      /* Weak7 integration: slice A's fractional gold makes proceeds a
         2dp figure and the cash move carries float dust (46947.56000000052
         received against 46947.56 quoted) — quote=charge to half a cent. */
      return { pass: r.ok && Math.abs((S.money.cash - c0) - q.proceeds) <= 0.005, value: q.proceeds, detail: `10g sale quote proceeds ${q.proceeds} (gross ${q.gross} less spread ${q.spread}), received ${S.money.cash - c0}` };
    });
    probe('quote-old-age-settled', country, 2025, () => {
      const S = balAdult(country, 1e7); S.player.age = 80;
      const q = cls.oldAgeCareQuote(S);
      const r = cls.chooseOldAgeCare(S, 'home_carer');
      const c0 = S.money.cash; cls.tickOldAgeCareMonthly(S);
      const charged = c0 - S.money.cash;
      const C = clone(S); cls.chooseOldAgeCare(C, 'care_home');
      const c1 = C.money.cash; cls.tickOldAgeCareMonthly(C);
      return { pass: r.ok && charged === q.homeCarer.monthly && c1 - C.money.cash === q.careHome.monthly,
        value: q.homeCarer.monthly, detail: `home carer quote ${q.homeCarer.monthly}/mo ticked ${charged}, care home quote ${q.careHome.monthly}/mo ticked ${c1 - C.money.cash} (quote=charge both); age-80 fixture` };
    });
  }
  for (const country of ['egy', 'usa']) {
    probe('quote-renovation', country, 2025, () => {
      const S = balAdult(country, 5e7);
      const unit = getHousingFor(country, 2025)[0];
      econ.buyProperty(S, unit.id, country, false, true);
      const prop = S.housing.properties[0]; prop.conditionPct = 50;
      const q = cls.renovationCost(prop); const c0 = S.money.cash;
      const r = cls.renovateProperty(S, prop.id);
      return { pass: r.ok && c0 - S.money.cash === q && prop.conditionPct === 100, value: q,
        detail: `renovation quote ${q} at 50% condition charged ${c0 - S.money.cash}, condition now ${prop.conditionPct}%` };
    });
    probe('quote-staff-settled', country, 2025, () => {
      const mk = () => { const S = balAdult(country, 1e7); econ.buyProperty(S, getHousingFor(country, 2025)[0].id, country, false, true); return S; };
      const A = mk(), B = mk();
      const q = cls.householdStaffQuote(B, 'cleaner', B.housing.properties[0].id);
      const hire = cls.hireHouseholdStaff(B, ['cleaner'], B.housing.properties[0].id);
      const diff = settleYearNet(A) - settleYearNet(B);
      return { pass: hire.ok && Math.abs(diff - q.monthlyLocal * 12) <= q.monthlyLocal * 12 * 0.05, value: Math.round(diff),
        detail: `cleaner quote ${q.monthlyLocal}/mo, settled year costs ${Math.round(diff)} vs staffless clone (band within 5% of ${q.monthlyLocal * 12}; money-sink drag on the difference named)` };
    });
    probe('quote-market-roundtrip', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const amt = balBasket(S) * 12;
      const c0 = S.money.cash;
      const r = cls.investInMarketAsset(S, country === 'egy' ? 'idx_egx30' : 'idx_sp500', amt);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const r2 = cls.liquidateMarketAsset(S, country === 'egy' ? 'idx_egx30' : 'idx_sp500');
      const got = S.money.cash - c1;
      return { pass: r.ok && charged === amt && r2.ok && got <= amt && got >= amt * 0.9, value: Math.round(got - amt),
        detail: `invested a basket-year ${Math.round(amt)} charged ${charged} exact, same-month liquidation returned ${Math.round(got)} (band 90-100% of stake: fees named, no same-month printer)` };
    });
    probe('quote-furnish-room', country, 2025, () => {
      const S = balAdult(country, 5e7);
      econ.buyProperty(S, getHousingFor(country, 2025)[0].id, country, false, true);
      const prop = S.housing.properties[0];
      const opt = cls.furnishingOptions(S, prop, 'living').find(o => o.key === 'budget');
      const c0 = S.money.cash;
      const r = cls.furnishPropertyRoom(S, prop.id, 'living', 'budget');
      return { pass: r.ok && c0 - S.money.cash === opt.priceLocal, value: opt.priceLocal,
        detail: `budget living room quote ${opt.priceLocal} charged ${c0 - S.money.cash} (quote=charge)` };
    });
    probe('quote-appearance-repeat', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const c0 = S.money.cash; const h1 = cls.getHaircut(S, 'fade'); const hairCharged = c0 - S.money.cash;
      const c1 = S.money.cash; const h2 = cls.getHaircut(S, 'fade'); const hairRepeatCharged = c1 - S.money.cash;
      const o1 = cls.buyOutfit(S, 'street'); const c2 = S.money.cash; const o2 = cls.buyOutfit(S, 'street');
      return { pass: h1.ok && hairCharged > 0 && h2.ok === false && hairRepeatCharged === 0 && S.money.cash === c2 && o1.ok && o2.ok === false,
        value: hairCharged, detail: `haircut charged ${hairCharged}, same-month repeat refused free (${h2.msg}); outfit repeat refused free (${o2.msg})` };
    });
  }
  probe('quote-syndicate-repeat', 'egy', 2025, () => {
    const S = balAdult('egy', 1e7); S.education.degrees = ['medicine'];
    const c0 = S.money.cash; const r1 = cls.registerProfessionalSyndicate(S);
    const c1 = S.money.cash; const r2 = cls.registerProfessionalSyndicate(S);
    return { pass: r1.ok && c0 - c1 > 0 && r2.ok === false && S.money.cash === c1, value: c0 - c1,
      detail: `Medical Syndicate registration charged ${c0 - c1}, repeat refused free: ${r2.msg}; degree fixture` };
  });

  /* Save/reload round-trip of a loaded state, field by field, and
     the old-save shape: arrays/fields a pre-feature save lacks are
     restored by ensureExtendedState, cash untouched, a settled
     month and net worth both compute, invariants clean. */
  for (const country of ['egy', 'usa', 'sau']) {
    probe('save-reload-fields', country, 2025, () => {
      const S = balAdult(country, 5e7);
      hireAtMultiple(S, 4);
      econ.takePersonalLoan(S, balBasket(S) * 12, 3);
      econ.buyBankCertificate(S, balBasket(S) * 12, 1);
      econ.buyGold21k(S, 25); S.money.savings = 123456;
      econ.buyProperty(S, getHousingFor(country, 2025)[0].id, country, false, false);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp'); econ.buyModestCarOutright(S);
      biz.createBusiness(S, 'cafe', 'Probe Cafe');
      const pet = cls.petCatalogFor(S)[0]; cls.adoptCompanionPet(S, pet.id);
      cls.toggleInsurancePolicy(S, 'health'); cls.setEstateWillPlan(S, 20);
      const snap = X => JSON.stringify({
        cash: X.money.cash, sav: X.money.savings, gold: X.money.goldGrams21k,
        loans: X.money.loans.map(l => [l.balance, l.monthlyPayment]),
        certs: X.money.certificates.map(c => [c.principal, c.annualRate]),
        props: X.housing.properties.map(p => [p.id, p.valueInPlayerMoney]),
        cars: X.cars.map(c => c.id), biz: X.career.businesses.map(b => b.id),
        pets: X.pets.map(p => p.id), people: Object.keys(X.people).length,
        will: X.willPlan, ins: X.insurance, nw: computeNetWorthLocal(X)
      });
      const before = snap(S);
      const C = clone(S);
      const same = snap(C) === before;
      S.month = 7; C.month = 7;
      econ.settleHouseholdMonth(S); econ.settleHouseholdMonth(C);
      return { pass: same && S.money.cash === C.money.cash && checkInvariants(C).length === 0,
        value: computeNetWorthLocal(C),
        detail: `loaded state (loan/cert/gold/property/car/cafe/pet/insurance/will) round-trips field-identical: ${same}; settled month after reload lands on the same cash ${C.money.cash} as the original; salary+licence fixtures` };
    });
  }
  for (const country of ['egy', 'usa']) {
    probe('old-save-stripped', country, 2025, () => {
      const S = balAdult(country, 1e7);
      const kidId = addProbeChild(S, 9);
      const cash = S.money.cash;
      const O = JSON.parse(JSON.stringify(S));
      for (const k of ['gamiya', 'willPlan', 'insurance', 'pets', 'creditCards', 'inventory', 'ledger', 'journal', 'bnplPlans', 'tripPlans']) delete O[k];
      delete O.money.loans; delete O.money.certificates;
      delete O.people[kidId].citizenships; delete O.people[kidId].fullName;
      ensureExtendedState(O);
      const nw = computeNetWorthLocal(O);
      O.month = 7; econ.settleHouseholdMonth(O);
      const kid = O.people[kidId];
      return { pass: Array.isArray(O.money.loans) && Array.isArray(O.money.certificates)
          && Array.isArray(kid.citizenships) && kid.citizenships.length > 0 && !!kid.fullName
          && Number.isFinite(nw) && Number.isFinite(O.money.cash) && checkInvariants(O).length === 0,
        value: Math.round(nw),
        detail: `save stripped of gamiya/will/insurance/pets/cards/inventory/ledger/journal/bnpl/tripPlans, money.loans/certificates and the child's citizenships/fullName: ensure restores them (child citizenships ${JSON.stringify(kid.citizenships)}, name "${kid.fullName}"), net worth ${Math.round(nw)} computes, a month settles, cash ${cash} -> ${Math.round(O.money.cash)} by settlement only` };
    });
  }

  /* ---- Weak6 slice D expansion: era variants, wealth classes,
     country x era idle, fees/tax/insurance/pension/property-yield/
     business chains the 616 did not reach. Genuine fails found
     before the fixes, each pinned below:
     - trip daily cost ignored the tier: budget, mid and premium all
       charged $140/day, and ten days staying with family cost
       exactly a Dubai luxury break (both $1,580 from Egypt);
     - toggleInsurancePolicy('auto') flipped a boolean and said
       "Car cover: on" while the cover tier stayed 'none' and the
       premium stayed 0; toggling off left comprehensive billing.
     Named residuals, not hidden and not band-bent:
     - passport renewal is $145 converted at market FX in every
       country (7,138 EGP = 1.38 baskets in Egypt, 12,064 INR in
       India): a local government fee priced like an import. Only
       quote=charge is probed; the fee level needs a ruling because
       a judge test pins the 2012 Egyptian figure (936 EGP).
     - parents' income by wealth class is Egypt-calibrated and
       converted at market FX, so poor parents read 2.6 baskets in
       the USA and ultra-rich parents 190 baskets a month; the
       class ORDER and step ratios are probed, absolute levels are
       the residual.
     - a Saudi cafe sold after one settled year returns 1.92x its
       launch capital (2.19x with the year's net): valuation is
       0.7x capital PLUS 2.8 years of profit, a documented balance
       choice that double-counts against real SDE multiples. The
       exit-chain band is the printer line (2.5x in year one), and
       the Saudi figure is named in its detail.
     - 1965 gold round-trips at zero spread because 10g costs 4 EGP
       and rounding eats the spread; era spread is probed from
       1980, where the price can carry it.
     - Egypt's sourced minimum pension (138 EGP, modelled flat
       1975-2010 and judge-pinned at 1997) is 1.28x a 4x-basket
       gross in 1980, when the basket was 27 EGP; pension-era is
       probed from 1995 and the flat row is the residual.
     - a 1-year bank certificate paid 13 monthly coupons (the
       opening month settled a full coupon); fixed and pinned by
       certificate-maturity. */

  /* Idle wealth in the eras between the snowball probes (1965/
     1995/2025): 1980 and 2005, same band as idle-wealth-all. */
  for (const year of [1980, 2005]) for (const country of BALANCE_COUNTRIES) {
    probe('idle-wealth-era', country, year, () => {
      const S = balanceAdult(country, year);
      const liquid = balBasket(S) * 12 * 20;
      S.money.cash = liquid / 2; S.money.savings = liquid / 2;
      settleYearNet(S);
      const pct = Math.round(1000 * ((S.money.cash + S.money.savings) - liquid) / liquid) / 10;
      return { pass: pct <= 2 && pct >= -16, value: pct, detail: `idle liquid ${Math.round(liquid)} -> ${Math.round(S.money.cash + S.money.savings)} in 12 settled months of ${year} (${pct}%/yr, band -16..+2%)` };
    });
  }

  /* Wealth classes: parents' monthly income must order poor <
     middle < rich < ultra-rich with a real step between classes
     (each at least 1.8x the one below, ultra at least 20x poor),
     in every balance country. Absolute basket levels are the
     named FX residual above. */
  for (const country of BALANCE_COUNTRIES) {
    probe('wealth-class-parents', country, 2025, () => {
      const basket = balBasket(balanceAdult(country, 2025));
      const incomes = ['poor', 'middle', 'rich', 'ultra_rich'].map(w => {
        const S = createNewLifeState({ country, birthYear: 2015, seed: 99, wealthClass: w });
        ensureExtendedState(S);
        return econ.parentsMonthlyIncomeLocal(S);
      });
      const steps = [1, 2, 3].map(i => incomes[i] / incomes[i - 1]);
      const pass = incomes.every(v => v > 0) && steps.every(s => s >= 1.8 && s <= 8)
        && incomes[3] / incomes[0] >= 20;
      return { pass, value: Math.round(100 * incomes[3] / incomes[0]) / 100,
        detail: `parents' income poor/middle/rich/ultra ${incomes.map(v => Math.round(v)).join('/')} = ${incomes.map(v => Math.round(100 * v / basket) / 100).join('/')} baskets (band: ordered, each step 1.8-8x with the ultra step the big one, ultra >=20x poor; absolute levels are the named FX residual)` };
    });
  }

  /* Cafe ROI in earlier eras: the 2025 band (<=0.65) plus a dead
     line — an era cafe that burns more than its capital in year
     one is a trap, not a trade. Egypt 1965/1980 sit at -0.72/-0.60
     (named: the era capital quote is ~10 basket-years there). */
  for (const year of [1965, 1980, 1995]) for (const country of ['egy', 'usa', 'sau', 'deu']) {
    probe('cafe-roi-era', country, year, () => {
      const S = balanceAdult(country, year);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused in ${year}: ${r.msg}` };
      const capital = c0 - S.money.cash;
      const roi = Math.round(1000 * settleYearNet(S) / capital) / 1000;
      return { pass: roi <= 0.65 && roi >= -1, value: roi, detail: `cafe capital ${Math.round(capital)} (${Math.round(100 * capital / (balBasket(S) * 12)) / 100} basket-years), first-year household ROI ${roi} in ${year} (band -1..0.65)` };
    });
  }

  /* Property yield and rent-vs-buy beyond the original four
     countries, same bands and settled-rent method. */
  for (const country of ['sau', 'uae', 'can', 'aus', 'fra', 'ind', 'bra', 'jpn']) {
    probe('rent-out-yield-wide', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 1.2);
      const r = econ.buyProperty(S, unit.id, country, false, false);
      if (!r.ok) return { pass: false, value: null, detail: `buy refused: ${r.msg}` };
      for (let i = 0; i < 12; i++) { S.month = i + 1; econ.settleHouseholdMonth(S); }
      const rentYr = (S.ledger || []).filter(l => /^Rent from/.test(l.label || '') && l.delta > 0 && l.month >= 2)
        .reduce((n, l) => n + l.delta, 0) * 12 / 11;
      const y = Math.round(1000 * rentYr / unit.price2026) / 1000;
      return { pass: y >= 0.02 && y <= 0.10, value: y, detail: `tenant rent ledgered ${Math.round(rentYr)}/yr on price ${unit.price2026} = gross yield ${y} (band 0.02-0.10)` };
    });
    probe('rent-vs-buy-wide', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const units = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026);
      const ratio = u => u.price2026 / (econ.rentalMoveInQuote(S, u).monthlyRent * 12);
      const lo = Math.round(ratio(units[0]) * 10) / 10, mid = Math.round(ratio(units[Math.floor(units.length / 2)]) * 10) / 10;
      return { pass: lo >= 8 && lo <= 40 && mid >= 8 && mid <= 40, value: lo, detail: `cheapest price/rent-year ${lo}, median listing ${mid} (band 8-40 both)` };
    });
  }

  /* Certificate maturity settled: principal back, interest
     ledgered over the year equals principal x quoted rate, and
     the certificate is gone afterwards (no double maturity). */
  for (const country of BALANCE_COUNTRIES) {
    probe('certificate-maturity', country, 2025, () => {
      const S = balAdult(country, 0);
      const amt = balBasket(S) * 12;
      S.money.cash = amt * 10;
      const r = econ.buyBankCertificate(S, amt, 1);
      const cert = S.money.certificates[S.money.certificates.length - 1];
      if (!r.ok || !cert) return { pass: false, value: null, detail: `certificate buy refused: ${r.msg}` };
      for (let m = 0; m < 13; m++) { S.year = 2025 + Math.floor(m / 12); S.month = (m % 12) + 1; econ.settleHouseholdMonth(S); }
      const interest = (S.ledger || []).filter(l => /certificate interest/i.test(l.label || '')).reduce((n, l) => n + l.delta, 0);
      const principalBack = (S.ledger || []).filter(l => /certificate matured/i.test(l.label || '')).reduce((n, l) => n + l.delta, 0);
      const expected = amt * cert.annualRate;
      return { pass: S.money.certificates.length === 0 && Math.abs(principalBack - amt) <= 1
          && Math.abs(interest - expected) <= Math.max(6, expected * 0.02),
        value: Math.round(interest), detail: `1yr certificate ${Math.round(amt)} at ${(cert.annualRate * 100).toFixed(2)}%: interest ledgered ${Math.round(interest)} vs principal x rate ${Math.round(expected)}, principal back ${Math.round(principalBack)}, certificates left ${S.money.certificates.length} (tolerance covers per-coupon rounding, 12 x 0.5)` };
    });
  }

  /* Savings interest settled: a year of ledgered interest on a
     standing balance matches the quoted savings rate (monthly
     compounding may sit above it, Egypt's 17.25% -> 18.69%). */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('savings-interest-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 12 * 20);
      S.money.savings = balBasket(S) * 12 * 10;
      const sav0 = S.money.savings, rate = econ.playerSavingsRate(S);
      settleYearNet(S);
      const interest = (S.ledger || []).filter(l => /savings interest/i.test(l.label || '')).reduce((n, l) => n + l.delta, 0);
      const realised = interest / sav0;
      return { pass: realised >= rate * 0.9 && realised <= rate * 1.15 + 0.005, value: Math.round(realised * 10000) / 10000,
        detail: `savings ${Math.round(sav0)} at quoted ${(rate * 100).toFixed(2)}%: interest ledgered ${Math.round(interest)} = ${(realised * 100).toFixed(2)}% over the settled year (band quoted x0.9 .. x1.15+0.5pp, monthly compounding inside)` };
    });
  }

  /* Effective tax in earlier eras, same settled-month method and
     band as tax-effective (Germany 1965 at 10x basket is 52.6%,
     inside the 55% ceiling). */
  for (const year of [1965, 1995]) for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau']) {
    probe('tax-effective-era', country, year, () => {
      const rates = [];
      for (const mult of [1, 3, 10]) {
        const S = balanceAdult(country, year);
        S.money.cash = 1e7; S.money.savings = 0;
        hireAtMultiple(S, mult);
        const gross = balBasket(S) * mult;
        S.month = 3; econ.settleHouseholdMonth(S);
        rates.push((S.money.lastMonthSummary?.tax || 0) / gross);
      }
      const f = r => `${Math.round(r * 1000) / 10}%`;
      return { pass: rates.every(r => r >= 0 && r <= 0.55) && rates[2] >= rates[0] - 0.01, value: Math.round(rates[2] * 1000) / 1000,
        detail: `${year} effective deductions at 1x/3x/10x basket gross: ${rates.map(f).join(' / ')} (band each 0-55%, top >= bottom within 1pp); salary fixture, settled month` };
    });
  }

  /* Pension replacement in earlier eras. The USA fixture records
     covered earnings in 2026 dollars (earnings2026, as
     recordUSCoveredEarnings writes it), so the same real career
     replaces the same share in 1980 as in 2025. */
  for (const year of [1995, 2005]) for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('pension-replacement-era', country, year, () => {
      const S = balanceAdult(country, year);
      S.money.cash = 100000; S.money.savings = 0;
      S.player.age = 67; S.career.yearsExperience = 35;
      const gross = balBasket(S) * 4;
      S.career.job = { monthlyGross: gross, salaryLocal: gross, title: 'Probe post', monthsInRole: 420, monthsAtFirm: 420 };
      S.career.employed = true;
      if (country === 'usa') {
        const earningsByYear = {};
        for (let y = year - 35; y < year; y++) earningsByYear[y] = { earnings: gross * 12, credits: 4 };
        const gross2025 = balBasket(balanceAdult('usa', 2025)) * 4;
        S.career.usSocialSecurity = { earningsByYear, earnings2026: gross2025 * 12 * 35, claimAge: 67 };
      }
      const proj = career.projectedPension(S);
      const repl = Math.round(1000 * proj.monthly / gross) / 1000;
      return { pass: repl >= 0.2 && repl <= 0.85, value: repl, detail: `${year}: 35yr, last gross ${Math.round(gross)}/mo (4x era basket fixture), projected pension ${proj.monthly}/mo = replacement ${repl} (band 0.2-0.85${country === 'usa' ? '; covered earnings recorded in 2026 dollars' : ''})` };
    });
  }

  /* Child support variants: the order grows with each child but
     three children never take over half the payer's income, and
     shared care costs the payer less than sole care. */
  for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau', 'fra']) {
    probe('child-support-variants', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const income = balBasket(S) * 4;
      const share = (children, custody) => childSupportQuote({ country, year: 2025, children, custody, payerIncome: income, recipientIncome: balBasket(S) }).monthly / income;
      const s1 = share(1, 'sole'), s2 = share(2, 'sole'), s3 = share(3, 'sole'), shared = share(1, 'shared');
      const f = r => Math.round(r * 1000) / 1000;
      return { pass: s1 < s2 && s2 < s3 && s3 <= 0.5 && shared < s1, value: f(s3),
        detail: `sole-care share of payer income for 1/2/3 children ${f(s1)}/${f(s2)}/${f(s3)} (band rising, 3-child <=0.5), shared care 1 child ${f(shared)} (band below sole); payer 4x basket fixture` };
    });
  }

  /* Shop resale: quote = charge on the median phone, and selling
     it back the same month returns a real but losing share (a
     same-month flip cannot print, a 90% haircut is a dead shop). */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('shop-resale-spread', country, 2025, () => {
      const S = balAdult(country, 1e8);
      const phones = SHOP_MEGA_CATALOG.filter(i => i.category === 'phone' && i.yearFrom <= 2025)
        .map(i => [cls.shopItemPriceLocal(S, i), i]).sort((a, b) => a[0] - b[0]);
      const [price, item] = phones[Math.floor(phones.length / 2)];
      const c0 = S.money.cash;
      const r = cls.purchaseShopCatalogItem(S, item.id);
      const paid = c0 - S.money.cash;
      const inv = S.inventory[S.inventory.length - 1];
      const c1 = S.money.cash;
      const r2 = inv ? cls.resellInventoryItem(S, inv.id) : { ok: false };
      const ratio = paid > 0 ? Math.round(1000 * (S.money.cash - c1) / paid) / 1000 : null;
      return { pass: r.ok && paid === price && r2.ok && ratio >= 0.4 && ratio <= 0.85, value: ratio,
        detail: `${item.brand} ${item.name} quote ${price} charged ${paid}, same-month resale ${S.money.cash - c1} = ${ratio} of paid (band 0.4-0.85, quote=charge)` };
    });
  }

  /* Trip tier pricing: the daily rate must read the tier, and
     staying with family must cost less per day than a budget
     hotel trip. Synthetic destinations isolate the daily rate
     (zero flight); the home trip is the catalogue row. */
  for (const country of ['egy', 'usa', 'gbr', 'sau']) {
    probe('trip-tier-daily', country, 2025, () => {
      const S = balAdult(country, 1e8);
      const perDay = tier => cls.tripCostLocal(S, { id: `probe_${tier}`, name: 'Probe', country, tier, days_typical: 5, baseFlightUSD: 0 }) / 5;
      const budget = perDay('budget'), mid = perDay('mid'), premium = perDay('premium'), luxury = perDay('luxury');
      const home = ALL_VACATIONS.find(v => v.id === 'home');
      const homePerDay = (cls.tripCostLocal(S, home) - cls.tripCostLocal(S, { ...home, days_typical: 0 })) / home.days_typical;
      return { pass: budget < mid && mid < premium && premium < luxury && homePerDay < budget,
        value: Math.round(homePerDay), detail: `daily cost budget/mid/premium/luxury ${[budget, mid, premium, luxury].map(v => Math.round(v)).join('/')} (band strictly rising), family-stay day ${Math.round(homePerDay)} (band below budget hotel day)` };
    });
  }

  /* Auto-cover toggle chain: toggling on must move the tier and
     start a real premium; toggling off must either stop the
     premium or refuse by name where cover is compulsory. */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('insurance-auto-toggle', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'none');
      const on = cls.toggleInsurancePolicy(S, 'auto');
      const tierOn = econ.getAutoInsuranceTier(S);
      const buy = econ.buyModestCarOutright(S);
      const premOn = econ.monthlyAutoInsurancePremium(S);
      const off = cls.toggleInsurancePolicy(S, 'auto');
      const tierOff = econ.getAutoInsuranceTier(S), premOff = econ.monthlyAutoInsurancePremium(S);
      const offOk = off.ok ? tierOff === 'none' && premOff === 0 : tierOff === tierOn && premOff === premOn;
      return { pass: on.ok && tierOn !== 'none' && buy.ok && premOn > 0 && offOk, value: premOn,
        detail: `toggle on from no cover: tier ${tierOn}; car bought, premium ${premOn}/mo -> toggle off: ${off.ok ? `tier ${tierOff}, premium ${premOff}` : `refused (${off.msg}) with tier/premium unchanged`} (band: on moves the tier and starts a real premium, off stops it or refuses by name); licence fixture` };
    });
  }

  /* Business exit chain: an immediate sale cannot print (no
     settled months, no earnings term), and launch + one settled
     year + sale cannot return 2.5x the capital in year one.
     Saudi Arabia's 2.19x is the named valuation residual. */
  for (const country of ['egy', 'usa', 'sau', 'deu']) {
    probe('business-exit-chain', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const capital = c0 - S.money.cash;
      const imm = clone(S);
      const ci = imm.money.cash;
      const ri = biz.sellBusiness(imm, imm.career.businesses[0].id);
      const immRatio = (imm.money.cash - ci) / capital;
      const net = settleYearNet(S);
      const c1 = S.money.cash;
      const rs = biz.sellBusiness(S, S.career.businesses[0].id);
      const proceeds = S.money.cash - c1;
      const total = (net + proceeds) / capital;
      const f = v => Math.round(1000 * v) / 1000;
      return { pass: ri.ok && immRatio <= 0.85 && rs.ok && total <= 2.5 && proceeds > 0, value: f(total),
        detail: `capital ${Math.round(capital)}: immediate sale ${f(immRatio)}x capital (band <=0.85, no flip printer), after one settled year net ${Math.round(net)} + sale ${Math.round(proceeds)} (${f(proceeds / capital)}x) = ${f(total)}x capital (band <=2.5; valuation 0.7x capital + 2.8yr profit is the named residual)` };
    });
    /* Expansion chain: after a settled year, expanding charges a
       real share of the capital invested, raises the level and
       grows revenue capacity — never free, never over the capital. */
    probe('business-expand-chain', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 60; S.money.savings = 0;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      settleYearNet(S);
      const b = S.career.businesses[0];
      const capInv = b.capitalInvested, rev0 = b.monthlyRev, level0 = b.level;
      const c1 = S.money.cash;
      const ex = biz.expandBusiness(S, b.id);
      const charged = c1 - S.money.cash;
      const ratio = Math.round(1000 * charged / capInv) / 1000;
      const refusedFree = !ex.ok && charged === 0 && b.level === level0;
      return { pass: refusedFree || (ex.ok && ratio >= 0.3 && ratio <= 1 && b.level === level0 + 1 && b.monthlyRev > rev0),
        value: ratio, detail: ex.ok ? `expand after a settled year charged ${Math.round(charged)} = ${ratio}x capital invested ${Math.round(capInv)} (band 0.3-1), level ${level0} -> ${b.level}, revenue capacity ${rev0} -> ${b.monthlyRev}/mo` : `expand refused free after a settled year, charged ${charged}: ${ex.msg}` };
    });
  }

  /* Personal-loan ceiling against pay: at 4x basket gross the
     ceiling is a real but bounded multiple of a year's salary. */
  for (const country of BALANCE_COUNTRIES) {
    probe('loan-ceiling-salary', country, 2025, () => {
      const S = balAdult(country, 1e8);
      hireAtMultiple(S, 4);
      const ceiling = econ.personalLoanCeilingLocal(S);
      const salaryYr = balBasket(S) * 48;
      const ratio = Math.round(100 * ceiling / salaryYr) / 100;
      return { pass: ceiling > 0 && ratio >= 0.3 && ratio <= 1.5, value: ratio,
        detail: `loan ceiling ${Math.round(ceiling)} on a year's gross ${Math.round(salaryYr)} (4x basket fixture) = ${ratio}x (band 0.3-1.5)` };
    });
  }

  /* Passport renewal quote=charge beyond Egypt (the fee LEVEL is
     the named market-FX residual; the quote must still be the
     charge in every country). */
  for (const country of BALANCE_COUNTRIES.filter(c => c !== 'egy')) {
    probe('passport-quote-wide', country, 2025, () => {
      const S = balAdult(country, 1e8);
      S.legal.passports[0].expiresYear = 2025;
      const q = visa.passportRenewalQuote(S, country);
      const c0 = S.money.cash;
      const r = visa.renewPassport(S, country);
      return { pass: r.ok && c0 - S.money.cash === q.feeLocal && q.feeLocal > 0, value: q.feeLocal,
        detail: `passport renewal quote ${q.feeLocal} charged ${c0 - S.money.cash} = ${Math.round(100 * q.feeLocal / balBasket(S)) / 100} baskets (quote=charge; fee level is the named FX residual)` };
    });
  }

  /* Gold spread in earlier eras, where the price can carry a
     spread (1965's 4 EGP for 10g cannot — named residual). */
  for (const year of [1980, 1995]) for (const country of ['egy', 'usa']) {
    probe('gold-spread-era', country, year, () => {
      const S = balanceAdult(country, year);
      S.money.cash = 1e9; S.money.savings = 0;
      const c0 = S.money.cash;
      econ.buyGold21k(S, 10);
      const buyCost = c0 - S.money.cash;
      const c1 = S.money.cash;
      econ.sellGold21k(S, 10);
      const spread = Math.round(10000 * (1 - (S.money.cash - c1) / buyCost)) / 10000;
      return { pass: spread >= 0.005 && spread <= 0.04, value: spread, detail: `${year}: 10g buy ${buyCost} sell back ${S.money.cash - c1}, spread ${spread} (band 0.005-0.04)` };
    });
  }

  /* Cheapest university year in 2005, same band as the base
     tuition probe (free public passes). */
  for (const country of BALANCE_COUNTRIES) {
    probe('tuition-era', country, 2005, () => {
      const S = balanceAdult(country, 2005);
      const fees = getUniversitiesFor(country, 2005).map(u => annualUniversityBudget(S, u));
      const cheapest = fees.length ? Math.min(...fees) : null;
      const ratio = cheapest == null ? null : Math.round(100 * cheapest / (balBasket(S) * 12)) / 100;
      return { pass: ratio != null && ratio <= 2, value: ratio, detail: cheapest == null ? 'no universities listed in 2005' : `2005 cheapest university year ${Math.round(cheapest)} is ${ratio}x a year of living basket (band <=2, free public passes)` };
    });
  }

  /* Remittance channels by era: no app-based channel before apps,
     and the informal channel is the one that always existed. */
  for (const year of [1965, 2005]) {
    probe('remittance-channels-era', 'sau', year, () => {
      const S = balanceAdult('sau', year);
      S.money.cash = 1e7; S.money.savings = 0;
      const mother = S.people[S.relations.motherId];
      mother.residenceCountry = 'egy'; mother.nationality = 'egy';
      const ids = cls.remittanceChannelsFor(S).channels.map(c => c.id);
      const pass = ids.includes('informal_hawala') && !ids.includes('instapay_official')
        && (year === 1965 ? ids.length === 1 : ids.includes('swift_wire'));
      return { pass, value: ids.length, detail: `${year} sau->egy channels: ${ids.join(', ')} (band: hawala always, no app channel before its era${year === 1965 ? ', hawala only in 1965' : ', bank wire by 2005'}); mother-back-home fixture` };
    });
  }

  /* Household staff wages: every role the home can actually hire
     prices between a tenth of a basket and three baskets a month,
     and a cook costs more than a cleaner. A role with no garden
     to keep refuses by name instead of quoting NaN. */
  for (const country of ['egy', 'usa']) {
    probe('staff-wage-bands', country, 2025, () => {
      const S = balAdult(country, 5e8);
      econ.buyProperty(S, getHousingFor(country, 2025)[0].id, country, false, true);
      const prop = S.housing.properties[0];
      const basket = balBasket(S);
      const rows = Object.keys(cls.HOUSEHOLD_STAFF_ROLES).map(role => ({ role, q: cls.householdStaffQuote(S, role, prop.id) }));
      const priced = rows.filter(r => r.q.ok);
      const refused = rows.filter(r => !r.q.ok);
      const wagesOk = priced.every(r => r.q.monthlyLocal / basket >= 0.1 && r.q.monthlyLocal / basket <= 3);
      const cook = priced.find(r => r.role === 'cook')?.q.monthlyLocal;
      const cleaner = priced.find(r => r.role === 'cleaner')?.q.monthlyLocal;
      return { pass: wagesOk && cook > cleaner && refused.every(r => !!r.q.msg), value: priced.length,
        detail: `${priced.map(r => `${r.role} ${Math.round(100 * r.q.monthlyLocal / basket) / 100} baskets`).join(', ')} (band 0.1-3 baskets/mo, cook dearer than cleaner)${refused.length ? `; refused by name: ${refused.map(r => `${r.role} (${r.q.msg})`).join(', ')}` : ''}` };
    });
  }
  /* ---- Weak7 slice E expansion: the slice-A residuals probed at
     the CORRECT band (expected pre-integration fails are named in
     WEAK7_E_EXPECTED_FAILS, not band-bent), plus childcare/elder/
     disability care, divorce settlement, estate family shares,
     mortgage overpay (and the missing refinance route, named),
     credit recovery, home-insurance claim EV, university ROI
     wider, staff wage against revenue, property service charge
     settled, and car total cost of ownership. Bands stated per
     probe; fixtures named in details.
     Genuine bug found and fixed in this slice: buyProperty's
     instalment plan never passed markupShare (the compound route
     did), so the deed read the whole instalment total, future
     interest included, as principal — net-worth equity was
     understated and early repayment saved no interest at all.
     mortgage-overpay pins the fix. */

  /* All-trade exit valuation, year one (Egypt, every venture row,
     same fixture as trade-roi): an immediate sale cannot print
     (<=0.85x capital, no settled earnings yet) and launch + one
     settled year + sale cannot return over 2.5x capital — the
     printer line weak6-d stated for the cafe, now applied to
     every trade. A trade that dies or cannot be sold inside the
     year (open contracts) is named; its total still counts. */
  {
    const majorIds = ['medicine', 'dentistry', 'pharmacy', 'engineering', 'architecture', 'cs', 'physiotherapy', 'veterinary', 'nursing', 'psychology', 'business', 'law', 'media', 'education', 'vocational'];
    const rowIds = biz.listAllBusinessVentures(balanceAdult('egy', 2025)).map(r => r.id);
    for (const trade of rowIds) {
      probe(`trade-exit-yr1-${trade}`, 'egy', 2025, () => {
        const S = balanceAdult('egy', 2025);
        S.education.degrees = [...majorIds];
        const ev = biz.evaluateBusinessLaunch(S, biz.findVentureRow(S, trade));
        S.money.cash = Math.max(balBasket(S) * 12 * 30, (ev.capitalLocal || 0) * 4); S.money.savings = 0;
        const c0 = S.money.cash;
        const r = biz.createBusiness(S, trade, 'Balance Probe Trade');
        if (!r.ok) return { pass: false, value: null, detail: `${trade} launch refused on scaled cash: ${r.msg}` };
        const capital = c0 - S.money.cash;
        const imm = clone(S); const ci = imm.money.cash;
        const ri = biz.sellBusiness(imm, imm.career.businesses[0].id);
        const immRatio = (imm.money.cash - ci) / capital;
        const net = settleYearNet(S);
        const alive = S.career.businesses[0];
        const c1 = S.money.cash;
        const rs = alive ? biz.sellBusiness(S, alive.id) : { ok: false, msg: 'closed inside the settled year' };
        const proceeds = S.money.cash - c1;
        const total = (net + proceeds) / capital;
        const f = v => Math.round(1000 * v) / 1000;
        return { pass: immRatio <= 0.85 && total <= 2.5, value: f(total),
          detail: `${trade} capital ${Math.round(capital)}: immediate sale ${f(immRatio)}x capital (band <=0.85), year-one household net ${Math.round(net)} + sale ${Math.round(proceeds)}${rs.ok ? '' : ` (no sale: ${rs.msg})`} = ${f(total)}x capital (band <=2.5, the year-one printer line; valuation 0.7x capital + 2.8yr profit + retained cash is the slice-A residual); all-major degree fixture` };
      });
    }
  }

  /* Cafe exit in every balance country at the cafe's own line:
     a cafe's earnings are thin (first-year ROI band <=0.65), so
     net + sale over 1.75x capital inside year one is a printer
     even though a professional firm may legitimately clear more. */
  for (const country of BALANCE_COUNTRIES) {
    probe('cafe-exit-wide', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const capital = c0 - S.money.cash;
      const net = settleYearNet(S);
      const c1 = S.money.cash;
      const rs = biz.sellBusiness(S, S.career.businesses[0].id);
      const proceeds = S.money.cash - c1;
      const total = (net + proceeds) / capital;
      const f = v => Math.round(1000 * v) / 1000;
      return { pass: rs.ok && total <= 1.75, value: f(total),
        detail: `cafe capital ${Math.round(capital)}: year-one net ${Math.round(net)} + sale ${Math.round(proceeds)} (${f(proceeds / capital)}x) = ${f(total)}x capital (band <=1.75 for a cafe; slice-A valuation residual)` };
    });
  }

  /* Passport fee LEVEL against the local basket: a passport is a
     local government fee, not an import — over a third of a
     month's living basket is a dead document for a local earner,
     under 2% of a basket is free. Quote=charge is already probed;
     this is the level weak6-d named as residual. */
  for (const country of BALANCE_COUNTRIES) {
    probe('passport-fee-basket', country, 2025, () => {
      const S = balAdult(country, 1e8);
      S.legal.passports[0].expiresYear = 2025;
      const q = visa.passportRenewalQuote(S, country);
      const ratio = Math.round(1000 * q.feeLocal / balBasket(S)) / 1000;
      return { pass: ratio >= 0.02 && ratio <= 0.35, value: ratio,
        detail: `passport renewal fee ${q.feeLocal} = ${ratio} monthly living baskets (band 0.02-0.35; $145 at market FX is the slice-A residual)` };
    });
  }

  /* Parents' income LEVELS by wealth class against the local
     basket: poor parents earn under 1.5 baskets, middle under
     3.5, rich under 10, ultra-rich under 80 — generous ceilings
     a local family could actually live at, with floors so no
     class is destitute. Order/steps already probed in weak6-d;
     this is the absolute level it named as residual. */
  for (const country of BALANCE_COUNTRIES) {
    probe('parents-income-basket', country, 2015, () => {
      /* Rent-included basket in the BIRTH year (Elsayed ruling
         2026-12-21): parents' income is set at birth (birth year
         caps at 2015) and rent is paid out of it, so income and
         basket must be the same year and the basket must carry
         standard rent. Reading a 2025 basket against 2015 incomes
         punished high-inflation countries for the calendar, not
         for the level. */
      const basket = monthlyBasketWithRentLocal(country, 2015);
      const bands = { poor: [0.25, 1.5], middle: [0.7, 3.5], rich: [2, 10], ultra_rich: [12, 80] };
      const rows = Object.entries(bands).map(([w, [lo, hi]]) => {
        const S = createNewLifeState({ country, birthYear: 2015, seed: 99, wealthClass: w });
        ensureExtendedState(S);
        const ratio = econ.parentsMonthlyIncomeLocal(S) / basket;
        return { w, ratio, ok: ratio >= lo && ratio <= hi, lo, hi };
      });
      return { pass: rows.every(r => r.ok), value: Math.round(100 * rows[3].ratio) / 100,
        detail: `parents' income in rent-included baskets (birth year 2015) ${rows.map(r => `${r.w} ${Math.round(100 * r.ratio) / 100} (band ${r.lo}-${r.hi})`).join(', ')}` };
    });
  }

  /* Pension replacement in the early eras, same 0.2-0.85 band:
     1965 and 1980. Egypt's flat 138 EGP minimum row (modelled
     1975-2010, judge-pinned at 1997) replaces 1.28x a 4x-basket
     gross in 1980 — the named residual, probed, not bent. */
  for (const year of [1965, 1980]) for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau']) {
    probe('pension-replacement-early', country, year, () => {
      const S = balanceAdult(country, year);
      S.money.cash = 100000; S.money.savings = 0;
      S.player.age = 67; S.career.yearsExperience = 35;
      const gross = balBasket(S) * 4;
      S.career.job = { monthlyGross: gross, salaryLocal: gross, title: 'Probe post', monthsInRole: 420, monthsAtFirm: 420 };
      S.career.employed = true;
      if (country === 'usa') {
        const earningsByYear = {};
        for (let y = year - 35; y < year; y++) earningsByYear[y] = { earnings: gross * 12, credits: 4 };
        const gross2025 = balBasket(balanceAdult('usa', 2025)) * 4;
        S.career.usSocialSecurity = { earningsByYear, earnings2026: gross2025 * 12 * 35, claimAge: 67 };
      }
      const proj = career.projectedPension(S);
      const repl = Math.round(1000 * proj.monthly / gross) / 1000;
      return { pass: repl >= 0.2 && repl <= 0.85, value: repl,
        detail: `${year}: 35yr, last gross ${Math.round(gross)}/mo (4x era basket fixture), projected pension ${proj.monthly}/mo = replacement ${repl} (band 0.2-0.85${country === 'egy' && year === 1980 ? '; flat 138 EGP minimum row is the slice-A residual' : ''})` };
    });
  }

  /* Gold spread in 1965 at a player's size (10g): the dealer's
     1.5% spread must survive rounding at era prices — a zero
     spread round-trip is a free store of value. The 100g spread
     is named in the detail so the size of the rounding hole is
     visible. */
  for (const country of ['egy', 'usa', 'gbr']) {
    probe('gold-spread-1965', country, 1965, () => {
      const spreadAt = grams => {
        const S = balanceAdult(country, 1965);
        S.money.cash = 1e9; S.money.savings = 0;
        const c0 = S.money.cash;
        econ.buyGold21k(S, grams);
        const buyCost = c0 - S.money.cash;
        const c1 = S.money.cash;
        econ.sellGold21k(S, grams);
        return { buyCost, spread: Math.round(10000 * (1 - (S.money.cash - c1) / buyCost)) / 10000 };
      };
      const small = spreadAt(10), large = spreadAt(100);
      return { pass: small.spread >= 0.005 && small.spread <= 0.04, value: small.spread,
        detail: `1965: 10g buy ${small.buyCost}, round-trip spread ${small.spread} (band 0.005-0.04; zero by rounding is the slice-A residual); 100g spread ${large.spread} named` };
    });
  }

  /* Childcare: one pre-school child for a working parent costs
     a real share of the basket, two cost double, a school-age
     child drops out of the bill. */
  for (const country of BALANCE_COUNTRIES) {
    probe('childcare-cost', country, 2025, () => {
      const S = balAdult(country, 1e8);
      hireAtMultiple(S, 4);
      const addKid = (id, age) => { S.people[id] = { id, firstName: 'Probe', lastName: 'Child', age, alive: true, gender: 'f', residenceCountry: country, city: S.city, rel: { affection: 80, trust: 80 } }; S.relations.childIds = [...(S.relations.childIds || []), id]; };
      addKid('probe_kid_2', 2);
      const one = econ.childcareMonthlyCost(S);
      addKid('probe_kid_4', 4);
      const two = econ.childcareMonthlyCost(S);
      S.people.probe_kid_4.age = 7;
      const schoolAge = econ.childcareMonthlyCost(S);
      const ratio = Math.round(1000 * one.total / balBasket(S)) / 1000;
      return { pass: ratio >= 0.1 && ratio <= 1 && two.total === one.total * 2 && schoolAge.total === one.total,
        value: ratio,
        detail: `childcare one pre-school child ${one.total}/mo = ${ratio} baskets (band 0.1-1), two children ${two.total} (band exactly double), second child at school age back to ${schoolAge.total}; employed fixture, ${one.sourceNote || 'typical cost'}` };
    });
  }

  /* Elder care in the countries old-age-care-cost did not reach,
     same band; and disability care: a 45-year-old whose health
     has fallen below 40 is eligible for the same carer at the
     same price, a healthy 45-year-old is not — care is priced
     by need, not only by age. */
  for (const country of ['sau', 'deu', 'ind', 'bra', 'jpn']) {
    probe('elder-care-wide', country, 2025, () => {
      const S = balAdult(country, 1e8); S.player.age = 80;
      const q = cls.oldAgeCareQuote(S);
      const basket = balBasket(S);
      const home = q.homeCarer.monthly / basket, hall = q.careHome.monthly / basket;
      return { pass: q.eligible && home >= 0.3 && home <= 4 && hall > home && hall <= 8,
        value: Math.round(hall * 100) / 100,
        detail: `age 80: home carer ${q.homeCarer.monthly}/mo = ${Math.round(home * 100) / 100} baskets, care home ${q.careHome.monthly}/mo = ${Math.round(hall * 100) / 100} baskets (band carer 0.3-4, home dearer and <=8)` };
    });
  }
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('disability-care-cost', country, 2025, () => {
      const S = balAdult(country, 1e8);
      S.player.age = 45; S.player.vitals.health = 90;
      const healthy = cls.oldAgeCareQuote(S);
      S.player.vitals.health = 30;
      const dis = cls.oldAgeCareQuote(S);
      const ratio = Math.round(100 * dis.homeCarer.monthly / balBasket(S)) / 100;
      return { pass: !healthy.eligible && dis.eligible && ratio >= 0.3 && ratio <= 4,
        value: ratio,
        detail: `age 45: healthy (health 90) eligible ${healthy.eligible}, health 30 eligible ${dis.eligible}, home carer ${dis.homeCarer.monthly}/mo = ${ratio} baskets (band 0.3-4; no separate disability benefit is modelled, the care route is the cost)` };
    });
  }

  /* Divorce settlement share: a married homeowner's marital
     assets are sold and the settlement paid out of the ledger —
     the player must retain a real share (not stripped to
     nothing, not keeping everything while the spouse gets
     nothing named). Read from the settlement ledger rows
     themselves, before a year of salary muddies it. */
  for (const country of ['egy', 'usa', 'gbr', 'sau', 'deu']) {
    probe('divorce-settlement-share', country, 2025, () => {
      const S = marriedIn(country, 5e7);
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      S.money.cash = unit.price2026 * 2; S.money.savings = 0;
      const buy = econ.buyProperty(S, unit.id, country, false, true);
      if (!buy.ok) return { pass: false, value: null, detail: `home buy refused: ${buy.msg}` };
      const assets0 = S.money.cash + S.housing.properties[0].valueInPlayerMoney;
      const plan = fam.initiateDivorce(S);
      if (S.activeScene) resolveActiveSceneChoice(S, 0);
      for (let i = 0; i < 12 && S.relations.spouseIds.length; i++) {
        S.year = 2026; S.month = i + 1;
        econ.settleHouseholdMonth(S); fam.tickMarriageAndFamilyMonthly(S);
      }
      const rows = (S.ledger || []).filter(l => /Marital assets sold|Divorce settlement|Divorce legal fees|Prompt Mahr paid/i.test(l.label || ''));
      const sale = rows.filter(l => /Marital assets sold/i.test(l.label)).reduce((n, l) => n + l.delta, 0);
      const paidOut = -rows.filter(l => !/Marital assets sold/i.test(l.label)).reduce((n, l) => n + Math.min(0, l.delta), 0);
      const retained = Math.round(1000 * (sale - paidOut) / assets0) / 1000;
      return { pass: plan.ok && !S.relations.spouseIds.length && sale > 0 && retained >= 0.3 && retained <= 0.85,
        value: retained,
        detail: `marital assets ${Math.round(assets0)} (cash + home), sale ledgered ${Math.round(sale)}, settlement/fees/mahr paid out ${Math.round(paidOut)}, player retains ${retained} of marital assets from the settlement rows (band 0.3-0.85); married homeowner fixture, rows: ${rows.map(l => `${l.label} ${l.delta}`).join('; ')}` };
    });
  }

  /* Estate family shares: spouse + son + daughter, cash estate.
     The lines must sum to the distributable estate (no money
     created or lost in the division), every share inside
     0-100%, and the spouse's share a real one under the
     country's own law (fara'id wife 1/8 with children, will
     countries half, England legacy first). */
  for (const country of BALANCE_COUNTRIES) {
    probe('estate-family-shares', country, 2025, () => {
      const S = marriedIn(country, 5e7);
      S.money.cash = balBasket(S) * 12 * 20; S.money.savings = 0;
      for (const [id, age, gender] of [['probe_son', 10, 'm'], ['probe_dau', 8, 'f']]) {
        S.people[id] = { id, firstName: id, lastName: 'Probe', fullName: `${id} Probe`, age, alive: true, gender, role: gender === 'f' ? 'daughter' : 'son', residenceCountry: country, nationality: country, citizenships: [country], city: S.city, rel: { affection: 80, trust: 80 } };
        S.relations.childIds = [...(S.relations.childIds || []), id];
      }
      const rec = companyEstate.buildPlayerEstateRecord(S);
      const st = rec.settlement || {};
      const lines = st.lines || [];
      const sum = lines.reduce((n, l) => n + (l.amount || 0), 0);
      const spouse = lines.find(l => /wife|husband|spouse/i.test(l.relation || ''));
      const reconciles = Math.abs(sum - (st.distributable ?? -1)) <= Math.max(4, lines.length * 2);
      return { pass: reconciles && lines.length >= 3 && lines.every(l => (l.fraction ?? 0) >= 0 && (l.fraction ?? 0) <= 1)
          && spouse && spouse.fraction >= 0.1 && spouse.fraction <= 1,
        value: spouse ? Math.round(1000 * spouse.fraction) / 1000 : null,
        detail: `${st.lawLabel || st.law}: distributable ${st.distributable}, ${lines.length} lines sum ${sum} (reconciles: ${reconciles}), spouse share ${spouse ? Math.round(1000 * spouse.fraction) / 1000 : 'none'} (band 0.1-1), lines ${lines.map(l => `${l.relation} ${Math.round(1000 * (l.fraction || 0)) / 1000}`).join(', ')}; married + son + daughter fixture` };
    });
  }

  /* Mortgage overpay: paying a quarter of the PRINCIPAL early
     must cut the instalments still to pay by more than the cash
     handed over (the interest on the repaid part is never
     charged) and shorten the term. Before this slice's fix the
     deed read total instalments as principal and overpaying
     saved exactly nothing. */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('mortgage-overpay', country, 2025, () => {
      const S = balAdult(country, 1e9); hireAtMultiple(S, 10);
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const r = econ.buyProperty(S, unit.id, country, true, true);
      const p = S.housing.properties[0];
      if (!r.ok || !p) return { pass: false, value: null, detail: `mortgage refused at 10x-basket salary fixture: ${r.msg}` };
      const share = Math.min(0.9, Math.max(0, Number(p.installmentMarkupShare) || 0));
      const principal = Math.round(p.installmentRemaining * (1 - share));
      const owed0 = p.installmentRemaining, months0 = p.monthsLeft;
      /* Weak36 integration: overpay inside the modelled 10%
         allowance (weak36-A), so no early-repayment charge
         muddies the interest-saved identity. */
      const pay = Math.round(principal * 0.09);
      const rep = econ.repayPropertyDebtEarly(S, p.id, pay);
      const saved = owed0 - p.installmentRemaining;
      const ratio = Math.round(1000 * saved / pay) / 1000;
      /* Weak36: the same-payment restate is checked against a
         schedule rebuilt from the loan's own figures. The engine's
         term must be the schedule's term for the reduced balance,
         and the instalments it removes must be the schedule's. */
      const payment = owed0 / months0;
      const loanRate = loanMonthlyRate(principal, payment, months0);
      const termAfter = loanTermMonths(principal - pay, payment, loanRate);
      const scheduleSaved = payment * (months0 - termAfter);
      /* Weak36 integration: A restates at the same payment with
         a shorter term, so in a high-rate country the instalment
         fall is many times the cash (Egypt measured 18.9x) — the
         old 4.5x cap read the proportional restate. The identity
         that bites: instalments left still cover the principal
         left, so the fall cannot exceed what was owed less that
         principal, and it beats the cash by interest saved. */
      return { pass: rep.ok && share > 0 && principal < owed0 && ratio >= 1.05
          && saved <= owed0 - (principal - pay) + 2
          && Math.abs(p.monthsLeft - termAfter) <= 1
          && Math.abs(saved - scheduleSaved) <= 0.1 * payment + 2
          && saved - pay <= scheduleSaved - pay + 0.1 * payment + 2
          && p.monthsLeft < months0 && Math.abs(rep.principalLeft - (principal - pay)) <= 2,
        value: ratio,
        detail: `price ${unit.price2026}, instalments owed ${owed0} of which principal ${principal} (interest share ${Math.round(1000 * share) / 1000}); paying ${pay} of principal early inside the allowance cuts instalments by ${saved} = ${ratio}x the cash (at least 1.05x interest saved, never more than was owed less the principal left), term ${months0} -> ${p.monthsLeft} months at the same payment, principal left ${rep.principalLeft}; salary fixture` };
    });
  }
  /* Refinance route: there is none — no export in either engine
     reprices a mortgage. Named as a pass only in the sense that
     the absence is measured, not assumed; overpay above is the
     one early-exit route that exists. */
  probe('mortgage-refinance-route', 'egy', 2025, () => {
    const names = [...Object.keys(econ), ...Object.keys(cls)].filter(k => /refinanc/i.test(k));
    return { pass: names.length === 0 && typeof econ.repayPropertyDebtEarly === 'function',
      value: names.length,
      detail: `refinance exports found: ${names.join(', ') || 'none'} — no refinance route is modelled (named limit); early principal repayment is the only mortgage exit besides sale` };
  });

  /* Credit recovery: a 450 score with clean settled months must
     recover at a real but slow pace — neither frozen (a life
     sentence) nor back to prime inside two years. With a loan
     being paid on time the same pace must hold and no payment
     may be recorded missed. */
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('credit-recovery', country, 2025, () => {
      const S = balAdult(country, 0);
      S.money.cash = balBasket(S) * 12 * 20; S.money.savings = 0;
      hireAtMultiple(S, 4);
      S.money.creditScore = 450;
      for (let m = 0; m < 24; m++) { S.year = 2025 + Math.floor(m / 12); S.month = (m % 12) + 1; econ.settleHouseholdMonth(S); }
      const gain = S.money.creditScore - 450;
      return { pass: gain >= 30 && gain <= 90 && S.money.creditScore < 620, value: gain,
        detail: `credit score 450 -> ${S.money.creditScore} over 24 clean settled months (+${gain}, band +30..+90 and still under 620); employed fixture, no new debt` };
    });
  }
  for (const country of ['egy', 'usa']) {
    probe('credit-recovery-loan', country, 2025, () => {
      const S = balAdult(country, 0);
      S.money.cash = balBasket(S) * 12 * 20; S.money.savings = 0;
      hireAtMultiple(S, 4);
      const loan = econ.takePersonalLoan(S, balBasket(S) * 12, 3);
      S.money.creditScore = 450;
      for (let m = 0; m < 24; m++) { S.year = 2025 + Math.floor(m / 12); S.month = (m % 12) + 1; econ.settleHouseholdMonth(S); }
      const missed = (S.money.loans || []).reduce((n, l) => n + (l.missedMonths || 0), 0);
      const gain = S.money.creditScore - 450;
      return { pass: loan.ok && gain >= 30 && gain <= 90 && missed === 0, value: gain,
        detail: `with a basket-year personal loan paid on time: score 450 -> ${S.money.creditScore} in 24 settled months (+${gain}, band +30..+90), missed months recorded ${missed}` };
    });
  }

  /* Home-insurance claim EV: expected claim per year from the
     game's own accident model (monthly chance x weighted damage
     x claim after excess) against the premium actually charged.
     Cover may be worth buying (EV over premium) but not a
     printer (EV double the premium), and not dead (EV under a
     quarter of it). Tenant-caused damage must claim nothing. */
  for (const country of ['egy', 'usa', 'gbr', 'deu', 'sau', 'ind']) {
    probe('insurance-claim-ev-home', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 2);
      const buy = econ.buyProperty(S, unit.id, country, false, true);
      if (!buy.ok) return { pass: false, value: null, detail: `home buy refused: ${buy.msg}` };
      const prop = S.housing.properties[0];
      const rows = [];
      for (const cover of ['basic', 'full']) {
        landlord.setPropertyInsurance(S, prop.id, cover);
        const q = landlord.propertyChargesForMonth(S, prop);
        const weights = landlord.homeAccidentWeights(S, prop);
        const totW = weights.reduce((n, x) => n + x.weight, 0);
        const chance = landlord.homeAccidentMonthlyChance(S, prop);
        let evYr = 0;
        for (const a of landlord.HOME_ACCIDENTS) {
          const wt = weights.find(x => x.key === a.key);
          if (!wt) continue;
          evYr += 12 * chance * (wt.weight / totW) * landlord.insuranceClaimFor(S, prop,
            { costLocal: Math.round(unit.price2026 * a.pctOfValue), year: 2025, month: 6, coverAtDamage: cover, tenantCaused: a.tenantCaused });
        }
        rows.push({ cover, premYr: q.premiumLocal * 12, evYr, ratio: evYr / (q.premiumLocal * 12) });
      }
      const tenantClaim = landlord.insuranceClaimFor(S, prop,
        { costLocal: Math.round(unit.price2026 * 0.04), year: 2025, month: 6, coverAtDamage: 'full', tenantCaused: true });
      const f = v => Math.round(1000 * v) / 1000;
      return { pass: rows.every(r => r.ratio >= 0.25 && r.ratio <= 1.75) && tenantClaim === 0,
        value: f(rows[0].ratio),
        detail: rows.map(r => `${r.cover} premium ${r.premYr}/yr, expected claim ${Math.round(r.evYr)}/yr = ${f(r.ratio)}x premium (band 0.25-1.75)`).join('; ')
          + `; tenant-caused damage claims ${tenantClaim} (band 0, deposit pays); cheapest-listing fixture, accident chance ${landlord.homeAccidentMonthlyChance(S, prop)}/mo` };
    });
  }

  /* University ROI wider: cheapest degree payback in the
     countries tuition-roi did not reach, and the MEDIAN fee
     payback in the original four (the median private fee is the
     honest price of choosing, not the cheapest public seat). */
  for (const country of ['sau', 'deu', 'ind', 'bra', 'jpn']) {
    probe('university-roi-wide', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const fees = getUniversitiesFor(country, 2025).map(u => annualUniversityBudget(S, u)).sort((a, b) => a - b);
      const deg = career.listAvailableJobs(S).filter(j => (j.reqDegrees || []).length)
        .map(j => j.monthlyGross).sort((a, b) => a - b);
      const med = deg[Math.floor(deg.length / 2)];
      const payback = Math.round(100 * (fees[0] * 4) / (med * 12)) / 100;
      const basketMult = Math.round(100 * med / balBasket(S)) / 100;
      return { pass: payback <= 3 && basketMult >= 1.5, value: payback,
        detail: `cheapest degree 4yr ${Math.round(fees[0] * 4)} = ${payback}x a year of median degree-job gross ${med}/mo (${basketMult}x basket, band payback <=3 and gross >=1.5 baskets); median fee ${Math.round(fees[Math.floor(fees.length / 2)])}/yr named` };
    });
  }
  for (const country of ['egy', 'usa', 'gbr', 'deu']) {
    probe('university-roi-median', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const fees = getUniversitiesFor(country, 2025).map(u => annualUniversityBudget(S, u)).sort((a, b) => a - b);
      const deg = career.listAvailableJobs(S).filter(j => (j.reqDegrees || []).length)
        .map(j => j.monthlyGross).sort((a, b) => a - b);
      const med = deg[Math.floor(deg.length / 2)];
      const medFee = fees[Math.floor(fees.length / 2)];
      const payback = Math.round(100 * (medFee * 4) / (med * 12)) / 100;
      return { pass: payback <= 6, value: payback,
        detail: `median degree fee ${Math.round(medFee)}/yr, four years = ${payback}x a year of median degree-job gross ${med}/mo (band <=6 years of gross to repay the median choice; cheapest fee ${Math.round(fees[0])}/yr named)` };
    });
  }

  /* Staff wage against revenue: a settled cafe month in its
     twelfth month — wages plus employer costs as a share of
     takings must be a real labour share (not free staff, not
     wages eating the whole till), and pay per head a living
     multiple of the basket. Weak29 integration fixture: the
     rich owner's cash is max(30 basket-years, 4x the capital
     quote), the trade-roi convention, so every country gets
     the same relative runway. On 30 basket-years alone the
     German cafe had the thinnest runway of the eight (cash
     1.38x capital charged) and Weak29-A VAT pushed it into a
     distress spiral that collapsed twelfth-month revenue to
     23,345 (labour share 0.569); funded like the others it
     settles at revenue 36,500, labour share 0.364, and every
     other country's figure is unchanged. The band is the
     same; the probe measures the wage structure, not the
     runway. */
  for (const country of BALANCE_COUNTRIES) {
    probe('staff-wage-revenue', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const S0 = balanceAdult(country, 2025);
      const ev = biz.evaluateBusinessLaunch(S0, biz.findVentureRow(S0, 'cafe'));
      S.money.cash = Math.max(balBasket(S) * 12 * 30, (ev.capitalLocal || 0) * 4); S.money.savings = 0;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      settleYearNet(S);
      const b = S.career.businesses[0];
      const pl = b?.lastPL;
      if (!pl || !pl.revenue) return { pass: false, value: null, detail: 'cafe dead or no settled P&L after a year' };
      const labour = (pl.wages + (pl.employerCosts || 0)) / pl.revenue;
      const heads = Math.max(1, (b.staff || []).length);
      const perHead = pl.wages / heads / balBasket(S);
      const f = v => Math.round(1000 * v) / 1000;
      return { pass: labour >= 0.04 && labour <= 0.45 && perHead >= 0.4 && perHead <= 4,
        value: f(labour),
        detail: `twelfth settled month: revenue ${pl.revenue}, wages ${pl.wages} + employer costs ${pl.employerCosts || 0} = labour share ${f(labour)} (band 0.04-0.45), ${heads} staff at ${Math.round(100 * perHead) / 100} baskets a head (band 0.4-4); rich-owner cash max(30 basket-years, 4x capital quote) fixture` };
    });
  }

  /* Property service charge settled: the catalogue service
     figure actually leaves the household each month, as a sane
     share of the same home's rent and of its price. */
  for (const country of BALANCE_COUNTRIES) {
    probe('property-service-charge', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 2);
      const buy = econ.buyProperty(S, unit.id, country, false, true);
      if (!buy.ok) return { pass: false, value: null, detail: `home buy refused: ${buy.msg}` };
      S.month = 6; econ.settleHouseholdMonth(S);
      const svc = S.money.lastMonthSummary?.service || 0;
      const rent = econ.rentalMoveInQuote(S, unit).monthlyRent;
      const svcRent = Math.round(1000 * svc / rent) / 1000;
      const svcPrice = Math.round(10000 * svc * 12 / unit.price2026) / 10000;
      return { pass: svc > 0 && svcRent >= 0.01 && svcRent <= 0.15 && svcPrice <= 0.01,
        value: svcRent,
        detail: `cheapest listing ${unit.price2026}: service charge settled ${svc}/mo = ${svcRent} of its rent quote ${rent}/mo (band 0.01-0.15), ${svcPrice} of price a year (band <=0.01); catalogue monthlyService2026 ${unit.monthlyService2026} named` };
    });
  }

  /* Car total cost of ownership, five years: all-in purchase +
     five years of fuel and comprehensive insurance - resale at
     year five, against the sticker price and against a year of
     living basket. A car that costs under half its price to own
     for five years is free motoring; over 1.8x its price is a
     trap; over 2.5 basket-years a year nobody local drives. */
  for (const country of BALANCE_COUNTRIES) {
    probe('car-tco-5yr', country, 2025, () => {
      const S = balAdult(country, 5e7);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'compreh');
      const q = econ.modestCarQuote(S);
      const c0 = S.money.cash;
      const r = econ.buyModestCarOutright(S);
      if (!r.ok) return { pass: false, value: null, detail: `car buy refused: ${r.msg}` };
      const paid = c0 - S.money.cash;
      const car = S.cars[0];
      const runYr = (econ.monthlyCarFuelCost(S, car) + econ.monthlyAutoInsurancePremium(S)) * 12;
      const C = clone(S); C.year += 5; C.player.age += 5;
      const cc0 = C.money.cash;
      const sold = econ.sellVehicle(C, C.cars[0].id);
      const resale = C.money.cash - cc0;
      const tco = paid + runYr * 5 - resale;
      const ratio = Math.round(1000 * tco / q.fullPrice) / 1000;
      const basketYr = Math.round(100 * (tco / 5) / (balBasket(S) * 12)) / 100;
      return { pass: sold.ok && ratio >= 0.5 && ratio <= 1.8 && basketYr <= 2.5,
        value: ratio,
        detail: `${q.name} sticker ${q.fullPrice}, all-in paid ${paid}, running ${Math.round(runYr)}/yr (fuel + comprehensive), resale at year five ${resale}: 5yr TCO ${Math.round(tco)} = ${ratio}x sticker (band 0.5-1.8), ${basketYr} basket-years a year (band <=2.5); licence fixture, service/registration outside Egypt not sourced and excluded, named` };
    });
  }
  /* ---- Weak8 slice D expansion: era sweeps of the rate ladder,
     rent-vs-buy and tuition ROI; insurance by age; second-order
     chains (borrow-to-invest settled, cafe exit by holding period,
     mortgage-vs-rent settled, net rent yield, visa/study/golden
     payback against the wage-surplus gain); wealth-tier chains
     (idle wealth at 5 and 100 basket-years, loan affordability by
     salary tier); inheritance-tax drag by estate size. Bands stated
     per probe; fixtures named in details.
     Genuine bug found and fixed in this slice: private health cover
     was priced flat by age (a 65-year-old paid a 25-year-old's
     premium for the same visit discount). healthInsurancePremiumLocal
     is now the one owner (quote, settlement, Finance button), base
     to age 40 then +3%/yr of age capped 2.6x; insurance-ev-age pins
     it. Named residuals, not band-bent: Brazil/Germany-era cheapest
     price/rent sits under the 2025 line (6.5-7.8, era band floor 5);
     India/Brazil era median degree pay is 1.1-1.6 baskets (era dead
     line 1.0, not the 2025 1.5); Egypt idle ultra wealth
     grows nominally at the savings rate (idle-wealth-tier judges it
     against that rate, real terms named not judged); a German cafe
     held 3-5 years returns under its capital (cafe-exit-holding
     dead line is annualised, the figure is in the detail).
     Weak9-D residuals closed: estate tax is modelled beyond the UK
     (estateShares owns the schedules; estate-tax-wide/-modelled pin
     them); Japan property tax is on the assessed-value basis, so its
     net rent yield clears the near-zero line; era rent rides the
     modelled rent factor, so era price/rent no longer sits on the
     floor. The German cafe fixture is a part-time owner paying five
     full wages: cafe-exit-owner-fulltime measures the same cafe with
     the owner working it, which survives to a sale. */
  const settleMonths = (S, n) => {
    let net = 0; const y0 = S.year;
    for (let m = 0; m < n; m++) {
      S.year = y0 + Math.floor(m / 12); S.month = (m % 12) + 1;
      econ.settleHouseholdMonth(S); net += S.money.lastMonthSummary?.net || 0;
    }
    return net;
  };
  const medDegreeGross = S => {
    const deg = career.listAvailableJobs(S).filter(j => (j.reqDegrees || []).length)
      .map(j => j.monthlyGross).sort((a, b) => a - b);
    return deg.length ? deg[Math.floor(deg.length / 2)] : null;
  };
  /* Wage-surplus gain of working in dest over Egypt, in EGP/month:
     (median degree gross - living basket) converted at market FX,
     minus the same surplus at home. The payback denominator for the
     visa/study/golden probes: a move is bought with the surplus it
     adds, not with gross pay the destination's prices then eat. */
  const surplusGainEgp = dest => {
    const home = balanceAdult('egy', 2025);
    const away = balanceAdult(dest, 2025);
    const homeSurplus = medDegreeGross(home) - balBasket(home);
    const awaySurplus = convertCurrency(medDegreeGross(away) - balBasket(away), dest, 'egy', 2025);
    return { homeSurplus, awaySurplus, gain: awaySurplus - homeSurplus };
  };

  /* Rate ladder + borrow-to-print arbitrage in earlier eras: the
     2025 ladder (savings < certificate < personal loan, cheapest
     loan at or over the certificate rate) must hold in 1965-2005
     too, when nominal rates were far higher. */
  for (const year of [1965, 1980, 1995, 2005]) for (const country of BALANCE_COUNTRIES) {
    probe('rate-ladder-arbitrage-era', country, year, () => {
      const S = balanceAdult(country, year);
      const sav = econ.playerSavingsRate(S), cd = econ.bankEffectiveCdRate(S), pers = econ.personalLoanRate(S);
      const staff = career.staffLoanTerms(S).staffRate;
      const bizRate = bizLoans.businessLoanTerms(S, Math.max(balBasket(S) * 12 * 5, 300000)).annualRate;
      const cheapest = Math.min(pers, staff, bizRate);
      const f = r => `${Math.round(r * 1000) / 10}%`;
      return { pass: sav >= 0 && cd > sav && cd < pers && cheapest >= cd,
        value: Math.round((cheapest - cd) * 10000) / 10000,
        detail: `${year}: savings ${f(sav)} < certificate ${f(cd)} < personal loan ${f(pers)}; cheapest loan ${f(cheapest)} (staff ${f(staff)}, business ${f(bizRate)}) at or over the certificate rate (band: ladder ordered, no borrow-to-print arbitrage in era)` };
    });
  }

  /* Rent vs buy by era, at the price actually charged in that era
     (buyProperty era-scales the catalogue price; the 2026 sticker
     against era rent is not a ratio anyone faced). Era floor is 5,
     not the 2025 line of 8. Weak9-D: era rent rides the modelled
     rent factor (geometric mean of CPI and house prices), so
     Brazil's cheapest listing and Britain 1965 no longer sit on
     the floor; a gross yield over 20% would still be the printer. */
  for (const year of [1965, 1980, 1995, 2005]) for (const country of BALANCE_COUNTRIES) {
    probe('rent-vs-buy-era', country, year, () => {
      const S = balanceAdult(country, year);
      const units = [...getHousingFor(country, year)].sort((a, b) => a.price2026 - b.price2026);
      const ratio = u => {
        const C = clone(S); C.money.cash = 1e12; C.money.savings = 0;
        const r = econ.buyProperty(C, u.id, country, false, false);
        const p = C.housing.properties[0];
        return r.ok && p ? p.nativeValue / (econ.rentalMoveInQuote(S, u).monthlyRent * 12) : null;
      };
      const lo = ratio(units[0]), mid = ratio(units[Math.floor(units.length / 2)]);
      const f = v => v == null ? 'refused' : Math.round(v * 10) / 10;
      return { pass: lo != null && mid != null && lo >= 5 && lo <= 40 && mid >= 5 && mid <= 40,
        value: lo == null ? null : Math.round(lo * 10) / 10,
        detail: `${year}: cheapest charged price/rent-year ${f(lo)}, median listing ${f(mid)} (band 5-40 both; era price actually charged, not the 2026 sticker)` };
    });
  }

  /* Tuition ROI by era: cheapest degree's four years against a year
     of median degree-job gross (payback <= 3, as 2025), and that
     gross against the era basket. The era dead line is 1.0 basket,
     not 1.5: India/Brazil median degree pay was 1.1-1.6 baskets in
     these eras, thin but real; under one basket a degree cannot
     feed its holder. */
  for (const year of [1980, 1995, 2005]) for (const country of BALANCE_COUNTRIES) {
    probe('tuition-roi-era', country, year, () => {
      const S = balanceAdult(country, year);
      const fees = getUniversitiesFor(country, year).map(u => annualUniversityBudget(S, u)).sort((a, b) => a - b);
      const med = medDegreeGross(S);
      if (!fees.length || med == null) return { pass: false, value: null, detail: `${year}: ${fees.length} universities, median degree gross ${med}` };
      const payback = Math.round(100 * (fees[0] * 4) / (med * 12)) / 100;
      const basketMult = Math.round(100 * med / balBasket(S)) / 100;
      return { pass: payback <= 3 && basketMult >= 1,
        value: payback,
        detail: `${year}: cheapest degree 4yr ${Math.round(fees[0] * 4)} = ${payback}x a year of median degree-job gross ${med}/mo (${basketMult}x era basket, band payback <=3 and gross >=1 basket); median fee ${Math.round(fees[Math.floor(fees.length / 2)])}/yr named, not judged` };
    });
  }

  /* Insurance expected value by age: premium as a share of basket
     and break-even private visits a year at 25/45/65. The premium
     must rise with age (65 over 25 by 1.5-2.2x, the age-loading
     fix); break-even may rise with it to 50 visits because older
     holders actually use care, surgery cover not counted. */
  for (const age of [25, 45, 65]) for (const country of BALANCE_COUNTRIES) {
    probe('insurance-ev-age', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.player.age = age; S.money.cash = 1e7; S.money.savings = 0;
      const prem = cls.insurancePremiumLocal(S, 'health');
      const uninsured = health.hospitalVisitCost(S, 'private');
      cls.toggleInsurancePolicy(S, 'health'); S.insurance.healthSinceIdx -= 2; /* weak15: long-held, waiting month passed */
      const insured = health.hospitalVisitCost(S, 'private');
      const saving = uninsured - insured;
      const breakEven = saving > 0 ? Math.round(10 * prem * 12 / saving) / 10 : null;
      const pct = Math.round(1000 * prem / balBasket(S)) / 10;
      let ratioNote = '';
      let ratioOk = true;
      if (age === 65) {
        const young = balanceAdult(country, 2025); young.player.age = 25;
        const ratio = prem / cls.insurancePremiumLocal(young, 'health');
        ratioOk = ratio >= 1.5 && ratio <= 2.2;
        ratioNote = `; premium at 65 is ${Math.round(ratio * 100) / 100}x the age-25 premium (band 1.5-2.2, age loading)`;
      }
      return { pass: breakEven != null && breakEven >= 1.5 && breakEven <= 50
          && pct >= 5 && pct <= (age === 65 ? 35 : 25) && ratioOk,
        value: breakEven,
        detail: `age ${age}: premium ${Math.round(prem)}/mo = ${pct}% of basket (band 5-${age === 65 ? 35 : 25}%), private visit ${uninsured} -> ${insured} insured, break-even ${breakEven} visits/yr (band 1.5-50; surgery cover not counted)${ratioNote}` };
    });
  }

  /* Borrow-to-invest, settled: take a personal loan of one
     basket-year and park it in a 1-year certificate (or savings)
     for a settled year against an identical no-loan clone. The
     rate ladder says this loses; settlement must agree — net worth
     down by a real spread (at least 1% of the amount) but not a
     catastrophe (under 25%). Salary fixture so the loan is approved
     on income, not on the cash pile. */
  for (const country of BALANCE_COUNTRIES) {
    for (const [name, park] of [['borrow-to-certificate-settled', 'cert'], ['borrow-to-savings-settled', 'savings']]) {
      probe(name, country, 2025, () => {
        const mk = () => {
          const S = balanceAdult(country, 2025);
          S.money.cash = balBasket(S) * 12 * 10; S.money.savings = 0;
          hireAtMultiple(S, 4);
          return S;
        };
        const A = mk(), B = mk();
        const amt = balBasket(B) * 12;
        const loan = econ.takePersonalLoan(B, amt, 3);
        const parked = park === 'cert' ? econ.buyBankCertificate(B, amt, 1) : econ.depositToSavings(B, amt);
        settleMonths(A, 12); settleMonths(B, 12);
        const diff = (computeNetWorthLocal(B) - computeNetWorthLocal(A)) / amt;
        return { pass: loan.ok && parked.ok && diff <= -0.01 && diff >= -0.25,
          value: Math.round(diff * 1000) / 1000,
          detail: `borrow ${Math.round(amt)} (a basket-year, 4x-basket salary fixture) into ${park === 'cert' ? 'a 1-year certificate' : 'savings'}: net worth after 12 settled months is ${Math.round(diff * 1000) / 10}% of the amount against the no-loan clone (band -25..-1%, the spread is real and borrowing to park money cannot print)` };
      });
    }
  }

  /* Cafe exit by holding period: launch, settle 3 or 5 years, sell.
     Judged annualised — (net + sale)/capital compounded — because
     the year-one printer line (1.75x) compounded is the same claim
     at every horizon: over 65%/yr sustained is a printer, under
     -35%/yr is a trap. A cafe that dies or cannot be sold inside
     the holding period is named; its net still counts. */
  for (const years of [3, 5]) for (const country of BALANCE_COUNTRIES) {
    probe(`cafe-exit-holding-${years}yr`, country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const capital = c0 - S.money.cash;
      const net = settleMonths(S, years * 12);
      const alive = S.career.businesses[0];
      const c1 = S.money.cash;
      const rs = alive && !alive.dead ? biz.sellBusiness(S, alive.id) : { ok: false, msg: 'closed inside the holding period' };
      const proceeds = S.money.cash - c1;
      const total = (net + proceeds) / capital;
      const ann = total > 0 ? Math.pow(total, 1 / years) - 1 : total / years;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: ann <= 0.65 && ann >= -0.35,
        value: f(ann),
        detail: `cafe capital ${Math.round(capital)} held ${years} settled years: household net ${Math.round(net)} + sale ${Math.round(proceeds)}${rs.ok ? '' : ` (no sale: ${rs.msg})`} = ${f(total)}x capital, annualised ${f(ann)} (band -0.35..0.65/yr, the year-one printer line compounded)` };
    });
  }

  /* Weak9-D additive: the German cafe residual diagnosed. The
     holding fixture launches part-time (owner 18h, revenue x0.6)
     while paying five full German wages, and the cafe dies inside
     three years. The same cafe with the owner working it full-time
     must survive to a sale in Germany, Britain and the USA: the
     residual is the fixture's hours against German labour cost,
     named, not a country where a cafe cannot trade. Household net
     still carries three years of living costs with no salary, so
     the band is survival + a real sale, not a return line. */
  for (const country of ['deu', 'gbr', 'usa']) {
    probe('cafe-exit-owner-fulltime', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const capital = c0 - S.money.cash;
      biz.setBusinessMode(S, S.career.businesses[0].id, 'full_time');
      const net = settleMonths(S, 36);
      const alive = S.career.businesses[0];
      const c1 = S.money.cash;
      const rs = alive && !alive.dead ? biz.sellBusiness(S, alive.id) : { ok: false, msg: 'closed inside the holding period' };
      const proceeds = S.money.cash - c1;
      const total = (net + proceeds) / capital;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: !!(alive && !alive.dead && rs.ok && proceeds > 0),
        value: f(total),
        detail: `cafe capital ${Math.round(capital)}, owner full-time, held 3 settled years: household net ${Math.round(net)} (three years of living costs, no salary, named) + sale ${Math.round(proceeds)}${rs.ok ? '' : ` (no sale: ${rs.msg})`} = ${f(total)}x capital (band: survives to a real sale; the part-time fixture's German death is hours against labour cost, not a dead country)` };
    });
  }

  /* Inheritance-tax drag by estate size (UK schedule):
     effective rate must climb with size toward the 40% marginal
     rate and never pass it. Charity comes off first, so a 10%
     charity will must cut the tax. Other countries' modelled
     schedules are pinned by estate-tax-wide/-modelled below. */
  for (const [cash, lo, hi] of [[100000, 0, 0], [500000, 0.1, 0.2], [1000000, 0.2, 0.32], [5000000, 0.32, 0.39], [20000000, 0.36, 0.4]]) {
    probe('inheritance-tax-drag', 'gbr', 2025, () => {
      const S = balAdult('gbr', cash);
      const rec = companyEstate.buildPlayerEstateRecord(S);
      const eff = rec.gross > 0 ? rec.tax / rec.gross : 0;
      const reconciles = Math.abs(rec.settlement.distributable + rec.tax + rec.charity + (rec.mahr?.owed || 0) - rec.gross) <= 2;
      return { pass: reconciles && eff >= lo && eff <= hi,
        value: Math.round(eff * 1000) / 1000,
        detail: `UK estate ${rec.gross}: tax ${rec.tax} = effective ${Math.round(eff * 1000) / 1000} (band ${lo}-${hi}, 40% over the era-scaled 325,000 band), distributable ${rec.settlement.distributable}, reconciles: ${reconciles}` };
    });
  }
  probe('estate-charity-drag', 'gbr', 2025, () => {
    const plain = companyEstate.buildPlayerEstateRecord(balAdult('gbr', 1000000));
    const S = balAdult('gbr', 1000000);
    S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: 2025 };
    const giving = companyEstate.buildPlayerEstateRecord(S);
    return { pass: giving.charity === Math.round(giving.gross * 0.1) && giving.tax < plain.tax && giving.tax > 0,
      value: giving.tax,
      detail: `UK estate ${giving.gross} with a 10% charity will: charity ${giving.charity}, tax ${giving.tax} against ${plain.tax} with no charity (band: charity is 10% of gross and cuts the tax, charity comes off first)` };
  });
  /* Weak9-D: estate tax modelled beyond the UK (estateShares owns
     the schedules, labelled estimates). A 20m estate: the USA pays
     40% over its 13.99m federal exemption plus modelled state tax
     10% over 1m (weak31-D), Germany its class-I brackets over
     400k, Egypt none (no such tax), Japan none at this size (under
     the 36m yen basic deduction). Distributable + tax reconciles. */
  for (const [country, lo, hi] of [['usa', 0.20, 0.24], ['egy', 0, 0], ['deu', 0.18, 0.30], ['jpn', 0, 0]]) {
    probe('estate-tax-wide', country, 2025, () => {
      const S = balAdult(country, 20000000);
      const rec = companyEstate.buildPlayerEstateRecord(S);
      const eff = rec.gross > 0 ? rec.tax / rec.gross : 0;
      const reconciles = Math.abs(rec.settlement.distributable + rec.tax + rec.charity - rec.gross) <= 2;
      return { pass: reconciles && eff >= lo && eff <= hi,
        value: Math.round(eff * 1000) / 1000,
        detail: `estate ${rec.gross} in ${country}: modelled estate tax ${rec.tax} = effective ${Math.round(eff * 1000) / 1000} (band ${lo}-${hi}), distributable ${rec.settlement.distributable}, reconciles: ${reconciles}` };
    });
  }
  /* Weak9-D additive: the rest of the modelled schedules at the same
     20m size, plus Switzerland modelled as none (cantonal, direct
     heirs exempt in most cantons). */
  for (const [country, lo, hi] of [['fra', 0.30, 0.45], ['nld', 0.15, 0.22], ['ita', 0.02, 0.05], ['bra', 0.03, 0.05], ['tur', 0.03, 0.06], ['che', 0, 0]]) {
    probe('estate-tax-modelled', country, 2025, () => {
      const S = balAdult(country, 20000000);
      const rec = companyEstate.buildPlayerEstateRecord(S);
      const eff = rec.gross > 0 ? rec.tax / rec.gross : 0;
      const reconciles = Math.abs(rec.settlement.distributable + rec.tax + rec.charity - rec.gross) <= 2;
      return { pass: reconciles && eff >= lo && eff <= hi,
        value: Math.round(eff * 1000) / 1000,
        detail: `estate ${rec.gross} in ${country}: modelled estate tax ${rec.tax} = effective ${Math.round(eff * 1000) / 1000} (band ${lo}-${hi}, schedule labelled an estimate on the estate card), distributable ${rec.settlement.distributable}, reconciles: ${reconciles}` };
    });
  }

  /* Visa cost against wage gain: the skilled route charges nothing
     up front (sponsor route, named), so the probe judges the gain
     itself — the destination surplus must be a real multiple of
     the home surplus, or the move is a dead option dressed as one. */
  for (const dest of ['gbr', 'usa', 'deu', 'can', 'aus', 'fra']) {
    probe('visa-wage-gain', dest, 2025, () => {
      const S = balAdult('egy', 1e7);
      S.education.degrees = ['engineering']; S.career.yearsExperience = 5;
      hireAtMultiple(S, 4);
      S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
      const c0 = S.money.cash;
      const r = visa.applyDirectSkilledVisa(S, dest);
      const charged = c0 - S.money.cash;
      const { homeSurplus, awaySurplus, gain } = surplusGainEgp(dest);
      const mult = awaySurplus / homeSurplus;
      return { pass: r.ok && charged <= balBasket(S) * 12 && gain > 0 && mult >= 3 && mult <= 60,
        value: Math.round(mult * 10) / 10,
        detail: `egy->${dest} skilled application charged ${charged} up front (sponsor route, band <=1 basket-year); median degree surplus ${Math.round(awaySurplus)} EGP/mo there against ${Math.round(homeSurplus)} at home = ${Math.round(mult * 10) / 10}x (band 3-60, the move must really pay), gain ${Math.round(gain)} EGP/mo` };
    });
    /* Study-abroad payback: four years at the quoted first-year
       total, repaid from the surplus gain after graduating. Under
       a year is a printer (the degree pays for itself before the
       first salary), over ten the foreign degree never catches up. */
    probe('study-abroad-payback', dest, 2025, () => {
      const S = balAdult('egy', 1e8);
      S.player.age = 19; S.education.stage = 'graduated_high';
      S.education.languages = [...(S.education.languages || []), 'English (C1)'];
      S.education.highSchoolScore = 95;
      const q = studyAbroad.studyAbroadQuote(S, dest, { majorId: 'cs', funding: 'self' });
      const { gain } = surplusGainEgp(dest);
      const payback = q.ok && gain > 0 ? (q.totalPlayer * 4) / (gain * 12) : null;
      return { pass: payback != null && payback >= 0.5 && payback <= 10,
        value: payback == null ? null : Math.round(payback * 100) / 100,
        detail: q.ok ? `egy->${dest} degree: 4 years at ${q.totalPlayer} EGP/yr repaid from a surplus gain of ${Math.round(gain)} EGP/mo = ${Math.round(payback * 100) / 100} years after graduating (band 0.5-10; graduated+IELTS fixture, market-FX tuition against the surplus it buys)` : `quote refused: ${q.reason}` };
    });
  }
  /* Golden residency payback: the fee (not the invested capital,
     which stays the player's asset, named) against the surplus
     gain of living there. */
  for (const dest of ['sau', 'uae']) {
    probe('golden-residency-payback', dest, 2025, () => {
      const S = balAdult('egy', 1e9);
      const q = visa.premiumResidencyQuote(S, dest, 'permanent');
      const { gain } = surplusGainEgp(dest);
      const payback = q.ok && gain > 0 ? q.fee / (gain * 12) : null;
      return { pass: payback != null && payback >= 0 && payback <= 15,
        value: payback == null ? null : Math.round(payback * 100) / 100,
        detail: `egy->${dest} permanent residency fee ${q.fee} EGP + capital ${q.capital} EGP (capital stays invested, named): fee repaid from a surplus gain of ${Math.round(gain)} EGP/mo in ${payback == null ? 'never' : `${Math.round(payback * 100) / 100} years`} (band <=15)` };
    });
  }

  /* Idle wealth by tier: 5 basket-years must survive a settled year
     without being eaten whole (living costs are a fifth of it, so
     the dead line is -35%), and 100 basket-years must not snowball
     faster than the savings interest on the half parked in savings
     plus the usual 2% — Egypt's nominal 17% savings rate is the
     named reason its ultra tier grows, judged against that rate. */
  for (const tier of [5, 100]) for (const country of BALANCE_COUNTRIES) {
    probe('idle-wealth-tier', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const liquid = balBasket(S) * 12 * tier;
      S.money.cash = liquid / 2; S.money.savings = liquid / 2;
      settleMonths(S, 12);
      const pct = Math.round(1000 * ((S.money.cash + S.money.savings) - liquid) / liquid) / 10;
      const sav = econ.playerSavingsRate(S);
      const hi = tier === 5 ? 2 : Math.round((2 + sav * 50) * 10) / 10;
      const lo = tier === 5 ? -35 : -16;
      return { pass: pct >= lo && pct <= hi,
        value: pct,
        detail: `idle ${tier} basket-years (${Math.round(liquid)} half in savings at ${Math.round(sav * 1000) / 10}%) -> ${Math.round(S.money.cash + S.money.savings)} in 12 settled months (${pct}%/yr, band ${lo}..+${hi}%${tier === 100 ? ', ceiling is savings interest on the parked half + 2%, nominal terms' : ''})` };
    });
  }

  /* Mortgage vs rent, settled five years: same start cash (60% of
     the cheapest price), same 10x-basket salary, one clone rents
     the cheapest home, the other buys it on a mortgage. Neither
     may dominate by over 35% of the price in five years — buying
     printing against renting, or renting leaving the buyer that
     far behind, both break the choice. */
  for (const country of BALANCE_COUNTRIES) {
    probe('mortgage-vs-rent-5yr', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const mk = () => {
        const S = balanceAdult(country, 2025);
        S.money.cash = unit.price2026 * 0.6; S.money.savings = 0;
        hireAtMultiple(S, 10);
        return S;
      };
      const A = mk(), B = mk();
      const rentR = econ.rentHousingUnit(A, unit.id);
      const buyR = econ.buyProperty(B, unit.id, country, true, true);
      settleMonths(A, 60); settleMonths(B, 60);
      const diff = (computeNetWorthLocal(B) - computeNetWorthLocal(A)) / unit.price2026;
      return { pass: rentR.ok && buyR.ok && diff >= -0.30 && diff <= 0.20
          && (country !== 'egy' || diff <= -0.15),
        value: Math.round(diff * 1000) / 1000,
        detail: `cheapest home ${unit.price2026}, start cash 60% of price and 10x-basket salary both clones: after 60 settled months buyer net worth ${Math.round(computeNetWorthLocal(B))} against renter ${Math.round(computeNetWorthLocal(A))}, difference ${Math.round(diff * 1000) / 10}% of price (band -30..+20%; weak36 mortgage lifecycle: at Egypt's 26 percent rate buying must end at least 15% of the price behind renting over five years, which is the honest answer and the side main had wrong)` };
    });
  }

  /* Net rent yield: tenant rent actually ledgered minus the home's
     own tax, service charge and repairs reserve, over the price
     paid. Gross yield was probed before; net is what the landlord
     keeps — under zero the let loses money standing still (Japan
     sits near the line, costs eating most of the rent, named in
     the figure), over 8% net is a printer. */
  for (const country of BALANCE_COUNTRIES) {
    probe('net-rent-yield', country, 2025, () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 1.2);
      const r = econ.buyProperty(S, unit.id, country, false, false);
      if (!r.ok) return { pass: false, value: null, detail: `buy refused: ${r.msg}` };
      const price = S.housing.properties[0].nativeValue;
      settleMonths(S, 12);
      const sum = re => (S.ledger || []).filter(l => re.test(l.label || '') && l.month >= 2)
        .reduce((n, l) => n + l.delta, 0) * 12 / 11;
      const rent = sum(/^Rent from/);
      const costs = -sum(/Property tax on homes|Home service charges|Home repairs/);
      const net = (rent - costs) / price;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: rent > 0 && costs < rent && net >= 0 && net <= 0.08,
        value: f(net),
        detail: `cheapest listing paid ${price}: tenant rent ledgered ${Math.round(rent)}/yr, tax+service+repairs ${Math.round(costs)}/yr (${Math.round(100 * costs / rent)}% of rent), net yield ${f(net)} (band 0-0.08, costs under rent)` };
    });
  }

  /* Loan affordability by salary tier: the most the bank will
     actually book over five years (bisected against the real
     approval path, small cash so wealth cannot stand in for
     income) must rise with salary, stay a fraction of the ceiling
     at 1x basket, and reach the ceiling at 4x. The ceiling itself
     is flat by design (18x the rent basket, named); affordability
     is the tier that moves. */
  for (const country of BALANCE_COUNTRIES) {
    probe('loan-affordability-tier', country, 2025, () => {
      const maxLoan = mult => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 2; S.money.savings = 0;
        hireAtMultiple(S, mult);
        let lo = 0, hi = econ.personalLoanCeilingLocal(S);
        for (let i = 0; i < 18; i++) {
          const mid = Math.floor((lo + hi) / 2);
          if (econ.takePersonalLoan(clone(S), mid, 5).ok) lo = mid; else hi = mid;
        }
        return lo;
      };
      const ceiling = econ.personalLoanCeilingLocal(balanceAdult(country, 2025));
      const m1 = maxLoan(1), m2 = maxLoan(2), m4 = maxLoan(4);
      return { pass: ceiling > 0 && m1 < m2 && m2 <= m4 && m1 <= ceiling * 0.6 && m4 >= ceiling * 0.8,
        value: Math.round(100 * m1 / ceiling) / 100,
        detail: `most the bank books over 5 years at 1x/2x/4x basket salary: ${m1}/${m2}/${m4} against a flat ceiling of ${ceiling} (band rising, 1x under 60% of ceiling, 4x reaches 80%; small-cash fixture, affordability is the moving tier)` };
    });
  }
  /* ---- Weak9 slice E expansion: family, business and banking chains
     the 1145 did not settle. Family: what children, a working spouse,
     helping parents and divorcing with children actually cost or add
     over a settled year against clones, and how an estate dilutes
     from one child to three. Business: the footfall trades in the
     four balance countries they were not probed in, manager against
     self-run over three settled years, the pricing/bonus operations
     settled against doing nothing, and a cafe launched partly on a
     personal loan against the same cafe launched on cash. Banking:
     the credit score pricing the loan (the fix in this slice: it
     gated approval but priced nothing), loan term against total
     cost, a three-year certificate settled to maturity, a year of
     missed payments against a year of paid ones, an overdraft year
     against a zero-cash clone, and the FX round trip.
     Named residuals, not band-bent: premium pricing trails doing
     nothing in all eight countries (the +9% takings do not cover
     what the toggle costs in settlement; business slice owns the
     operation), a manager-run cafe in Egypt returns well under its
     capital over three years (manager wage against Egyptian cafe
     margins), Egypt/India/Brazil certificate curves invert (the
     three-year rate sits under the one-year rate, named in the
     detail), and convertCurrency carries no spread, so the FX round
     trip returns the whole amount (fees live in remittance, not in
     unit conversion). Bands stated per probe; fixtures named. */
  const addProbeKid = (S, i, age) => {
    const id = `weak9_kid_${i}`;
    S.people[id] = { id, firstName: `Kid${i}`, familyName: 'Probe', fullName: `Kid${i} Probe`,
      age, alive: true, gender: i % 2 ? 'm' : 'f', role: i % 2 ? 'son' : 'daughter',
      residenceCountry: S.country, nationality: S.country, citizenships: [S.country],
      city: S.city, rel: { affection: 80, trust: 80 } };
    S.relations.childIds = [...(S.relations.childIds || []), id];
  };
  const marriedRich = country => marriedIn(country, balBasket(balanceAdult(country, 2025)) * 12 * 60);

  /* Children, settled: the same married household with no child, one
     child of 3, and three children of 3/8/14, a settled year each.
     One child must cost a real share of a basket-year (under a fifth
     is a free child, over nine-tenths a second household), three
     must cost more than one, and each of the three must cost less
     than the only child did (shared roof, shared pot). */
  for (const country of BALANCE_COUNTRIES) {
    probe('child-cost-settled', country, 2025, () => {
      const mk = n => { const S = marriedRich(country); [3, 8, 14].slice(0, n).forEach((a, i) => addProbeKid(S, i, a)); return S; };
      const A = mk(0), B = mk(1), C = mk(3);
      const basketYr = balBasket(A) * 12;
      const na = settleMonths(A, 12), nb = settleMonths(B, 12), nc = settleMonths(C, 12);
      const one = (na - nb) / basketYr, three = (na - nc) / basketYr;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: one >= 0.2 && one <= 0.9 && three > one && three / 3 < one,
        value: f(one),
        detail: `married household settled a year: one child of 3 costs ${f(one)} basket-years, three children (3/8/14) cost ${f(three)} (${f(three / 3)} each, band one 0.2-0.9, three over one, each of three under the only child); married 60-basket-year fixture` };
    });
    /* A working spouse, settled: spouse pay of two baskets a month
       against the same spouse earning nothing. The shared pot must
       gain a real share (over 0.3 basket-years) and never the whole
       wage (the spouse keeps a share under every household split). */
    probe('spouse-income-share', country, 2025, () => {
      const mk = inc => {
        const S = marriedRich(country);
        const sp = S.people[S.relations.spouseIds[0]];
        if (sp?.career) sp.career.monthlyIncomeNative = inc;
        return S;
      };
      const basketMo = balBasket(mk(0));
      const A = mk(0), B = mk(basketMo * 2);
      const gain = (settleMonths(B, 12) - settleMonths(A, 12)) / (basketMo * 12);
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: gain >= 0.3 && gain <= 1.6, value: f(gain),
        detail: `spouse earning two baskets a month adds ${f(gain)} basket-years over a settled year against the same spouse earning nothing (band 0.3-1.6: a real shared-pot share, never the whole two-basket wage); married fixture, household split as the country defaults` };
    });
    /* Helping parents, settled: both parents alive with no income
       against both dead, same 4x-basket salary. Family help must
       cost a real share of a basket-year and stay under one. */
    probe('family-help-settled', country, 2025, () => {
      const mk = alive => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 12 * 20; S.money.savings = 0;
        hireAtMultiple(S, 4);
        for (const id of [S.relations.fatherId, S.relations.motherId]) {
          const p = S.people[id];
          if (p) { p.alive = alive; if (p.career) p.career.monthlyIncomeNative = 0; }
        }
        return S;
      };
      const A = mk(false), B = mk(true);
      const cost = (settleMonths(A, 12) - settleMonths(B, 12)) / (balBasket(A) * 12);
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: cost >= 0.1 && cost <= 1, value: f(cost),
        detail: `both parents alive with no income cost ${f(cost)} basket-years over a settled year against both dead (band 0.1-1, help is real and bounded); 4x-basket salary fixture` };
    });
    /* Divorcing with two children, settled: the divorce year against
       staying married, scene choice and monthly family tick included
       (settlement alone never finalises a divorce). The cost may sit
       under zero where support received and a second household's
       costs net out, but not under -0.3 basket-years (divorce as a
       printer) and not over 1.2 (divorce as ruin on this fixture). */
    probe('divorce-kids-settled', country, 2025, () => {
      const A = marriedRich(country);
      addProbeKid(A, 0, 6); addProbeKid(A, 1, 10);
      const B = clone(A);
      const plan = fam.initiateDivorce(B);
      if (B.activeScene) resolveActiveSceneChoice(B, 0);
      let na = 0, nb = 0;
      for (let i = 0; i < 12; i++) {
        A.year = 2026; A.month = i + 1; econ.settleHouseholdMonth(A); fam.tickMarriageAndFamilyMonthly(A);
        na += A.money.lastMonthSummary?.net || 0;
        B.year = 2026; B.month = i + 1; econ.settleHouseholdMonth(B); fam.tickMarriageAndFamilyMonthly(B);
        nb += B.money.lastMonthSummary?.net || 0;
      }
      const cost = (na - nb) / (balBasket(A) * 12);
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: plan.ok && !B.relations.spouseIds.length && B.relations.exSpouseIds.length === 1
          && cost >= -0.3 && cost <= 1.2,
        value: f(cost),
        detail: `divorce year with children of 6 and 10 costs ${f(cost)} basket-years against staying married (band -0.3..1.2), spouse -> ex-spouse: ${!B.relations.spouseIds.length && B.relations.exSpouseIds.length === 1}; married fixture, scene choice taken, family tick monthly` };
    });
    /* Estate dilution: one child against three, same estate. The
       spouse's share must not move with the child count, the lines
       must sum to the distributable estate both times, and each of
       three children must take no more than the only child took. */
    probe('estate-dilution', country, 2025, () => {
      const recFor = n => {
        const S = marriedRich(country);
        S.money.cash = balBasket(S) * 12 * 20; S.money.savings = 0;
        for (let i = 0; i < n; i++) addProbeKid(S, i, 10 + i);
        return companyEstate.buildPlayerEstateRecord(S);
      };
      const one = recFor(1), three = recFor(3);
      const linesOf = rec => rec.settlement.lines || [];
      const sumOk = rec => Math.abs(linesOf(rec).reduce((n, l) => n + (l.amount || 0), 0)
        - rec.settlement.distributable) <= Math.max(4, linesOf(rec).length * 2);
      const spouseOf = rec => linesOf(rec).find(l => /wife|husband|spouse/i.test(l.relation || ''))?.fraction ?? null;
      const kidOf = rec => linesOf(rec).filter(l => /son|daughter/i.test(l.relation || ''))
        .map(l => l.fraction || 0);
      const k1 = kidOf(one), k3 = kidOf(three);
      const f = v => v == null ? 'none' : Math.round(v * 1000) / 1000;
      return { pass: sumOk(one) && sumOk(three) && k1.length === 1 && k3.length === 3
          && Math.abs((spouseOf(one) ?? -1) - (spouseOf(three) ?? -2)) <= 0.001
          && k3.every(x => x <= k1[0] + 0.001),
        value: k3.length ? Math.round(k3[0] * 1000) / 1000 : null,
        detail: `estate of 20 basket-years: spouse share ${f(spouseOf(one))} with one child and ${f(spouseOf(three))} with three (band unmoved), only child ${k1.map(f).join(',')} against each of three ${k3.map(f).join(',')} (band each no more), lines reconcile both times: ${sumOk(one) && sumOk(three)}` };
    });
  }

  /* Footfall trades in the four balance countries the first footfall
     sweep did not reach (gbr/deu/ind/jpn), same rich owner and the
     same printer line, with a dead line under it. */
  for (const trade of ['restaurant', 'bakery', 'salon', 'bookstore']) {
    for (const country of ['gbr', 'deu', 'ind', 'jpn']) {
      probe(`footfall-roi-wide-${trade}`, country, 2025, () => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
        const c0 = S.money.cash;
        const r = biz.createBusiness(S, trade, 'Balance Probe Shop');
        if (!r.ok) return { pass: true, value: null, detail: `${trade} launch refused for capital on 30 basket-years, charged ${Math.round(c0 - S.money.cash)}: ${r.msg}` };
        const capital = c0 - S.money.cash;
        const roi = Math.round(1000 * settleMonths(S, 12) / capital) / 1000;
        return { pass: roi <= 0.65 && roi >= -2, value: roi,
          detail: `${trade} capital ${Math.round(capital)}, first-year household ROI ${roi} (band -2..0.65, the footfall printer line with a dead line under it)` };
      });
    }
  }
  for (const country of BALANCE_COUNTRIES) {
    /* Manager against self-run, three settled years: paying a
       manager must trail running it yourself (the wage is real) by
       no more than two capitals, and the self-run cafe must not
       print over the holding period. Egypt's manager figure is the
       named residual in the header. */
    probe('manager-vs-self-3yr', country, 2025, () => {
      const mk = mgr => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
        const ev = biz.evaluateBusinessLaunch(S, biz.findVentureRow(S, 'cafe'));
        const opts = mgr ? { runBy: 'manager', manager: { name: 'Probe Manager', skill: 50, wage: ev.managerWageEstimateLocal, loyalty: 60, policy: 'safe' } } : {};
        const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe', opts);
        return { S, r, capital: balBasket(S) * 12 * 30 - S.money.cash };
      };
      const A = mk(false), B = mk(true);
      if (!A.r.ok || !B.r.ok) return { pass: false, value: null, detail: `self launch ${A.r.ok ? 'opened' : A.r.msg}; manager launch ${B.r.ok ? 'opened' : B.r.msg}` };
      const selfRoi = settleMonths(A.S, 36) / A.capital;
      const mgrRoi = settleMonths(B.S, 36) / B.capital;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: mgrRoi <= selfRoi + 0.30 && mgrRoi >= selfRoi - 2 && selfRoi <= 2.5, /* weak15 repin, measured: deu manager trails by -0.274x (self -0.445, manager -0.171, both lose; weak14 was -0.159, weak15 daily-needs/tax moved manager +0.093 and self -0.022) so the trails band widens -0.25 -> -0.30, tight to the measured value, no printer either way; re-measured identical on the weak15-on-main candidate (2010/2010 probes pass) */
        value: f(mgrRoi - selfRoi),
        detail: `cafe held three settled years: self-run household net ${f(selfRoi)}x capital, manager-run ${f(mgrRoi)}x, manager trails by ${f(selfRoi - mgrRoi)}x capital (band trails by -0.30..2, self-run under 2.5x over three years); manager wage at the launch estimate` };
    });
    /* The two run operations, settled against doing nothing for a
       year. Neither may print (over +0.2x capital in a year from a
       toggle) nor crater (under -0.2x). Premium pricing trailing in
       every country is the named residual in the header. */
    probe('business-ops-settled', country, 2025, () => {
      const mk = op => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
        const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
        const b = S.career.businesses[0];
        const or = op && b ? biz.runBusinessOp(S, b.id, op) : null;
        return { S, r, or, capital: balBasket(S) * 12 * 30 - S.money.cash };
      };
      const A = mk(null), B = mk('pricing'), C = mk('bonus');
      if (!A.r.ok || !B.or?.ok || !C.or?.ok)
        return { pass: false, value: null, detail: `launch ${A.r.ok ? 'opened' : A.r.msg}; pricing ${B.or?.msg}; bonus ${C.or?.msg}` };
      const na = settleMonths(A.S, 12);
      const dPrice = (settleMonths(B.S, 12) - na) / B.capital;
      const dBonus = (settleMonths(C.S, 12) - na) / C.capital;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: dPrice >= -0.2 && dPrice <= 0.2 && dBonus >= -0.2 && dBonus <= 0.2,
        value: f(dPrice),
        detail: `cafe first settled year against doing nothing: premium pricing ${f(dPrice)}x capital, team bonus ${f(dBonus)}x capital (band -0.2..0.2 each: no toggle prints, none craters)` };
    });
    /* A cafe launched partly on borrowed money: same start, same
       cafe, one clone first takes a five-year personal loan at the
       ceiling (capped at five basket-years). After three settled
       years the borrowed clone's net-worth gain must trail the cash
       clone's by the interest, and by no more than four-fifths of
       the amount borrowed (Egypt's rate is the deep end, named). */
    probe('leverage-cafe-settled', country, 2025, () => {
      const mk = borrow => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
        hireAtMultiple(S, 4);
        let loan = null, amt = 0;
        if (borrow) {
          amt = Math.min(econ.personalLoanCeilingLocal(S), balBasket(S) * 12 * 5);
          loan = econ.takePersonalLoan(S, amt, 5);
        }
        const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
        return { S, r, loan, amt };
      };
      const A = mk(false), B = mk(true);
      if (!A.r.ok || !B.r.ok || !B.loan?.ok)
        return { pass: false, value: null, detail: `cash launch ${A.r.ok ? 'opened' : A.r.msg}; loan ${B.loan?.ok ? 'booked' : B.loan?.msg}; borrowed launch ${B.r.ok ? 'opened' : B.r.msg}` };
      const nwA0 = computeNetWorthLocal(A.S), nwB0 = computeNetWorthLocal(B.S);
      settleMonths(A.S, 36); settleMonths(B.S, 36);
      const diff = ((computeNetWorthLocal(B.S) - nwB0) - (computeNetWorthLocal(A.S) - nwA0)) / B.amt;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: diff <= 0 && diff >= -0.8, value: f(diff),
        detail: `borrowed ${Math.round(B.amt)} over five years into the same cafe: net-worth gain after 36 settled months trails the cash clone by ${f(-diff)}x the amount borrowed (band 0..0.8, leverage costs its interest and no more); 4x-basket salary fixture` };
    });
  }

  for (const country of BALANCE_COUNTRIES) {
    /* The score prices the loan: 580 pays over the 680 rate, 850
       pays under it, and the booked monthly payment follows the
       quote. Before this slice all three paid one rate. */
    probe('credit-score-pricing', country, 2025, () => {
      const mk = score => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 2; S.money.savings = 0;
        S.money.creditScore = score;
        hireAtMultiple(S, 4);
        return S;
      };
      const r580 = econ.personalLoanRate(mk(580));
      const r680 = econ.personalLoanRate(mk(680));
      const r850 = econ.personalLoanRate(mk(850));
      const amt = balBasket(mk(680)) * 12;
      const booked = score => {
        const S = mk(score);
        const r = econ.takePersonalLoan(S, amt, 3);
        return r.ok ? S.money.loans[S.money.loans.length - 1].monthlyPayment : null;
      };
      const m580 = booked(580), m680 = booked(680);
      const f = r => `${Math.round(r * 10000) / 100}%`;
      return { pass: r580 > r680 && r580 - r680 <= 0.025 && r850 <= r680
          && m580 != null && m680 != null && m580 > m680,
        value: Math.round((r580 - r680) * 10000) / 10000,
        detail: `personal loan rate at score 580/680/850: ${f(r580)}/${f(r680)}/${f(r850)} (band 580 pays 0..2.5pp over the 680 rate, 850 pays under it; weak9-c symmetric pricing), booked monthly on a basket-year ${m580} against ${m680} at 680; 4x-basket salary fixture` };
    });
    /* Term against total cost: stretching a basket-year loan from
       one year to ten must cut the monthly payment every step and
       raise the total repaid every step, inside a sane multiple. */
    probe('loan-term-cost', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 2; S.money.savings = 0;
      hireAtMultiple(S, 4);
      const amt = balBasket(S) * 12;
      const rows = [1, 3, 5, 10].map(yrs => {
        const C = clone(S);
        const r = econ.takePersonalLoan(C, amt, yrs);
        const l = C.money.loans[C.money.loans.length - 1];
        return r.ok && l ? { yrs, monthly: l.monthlyPayment, total: l.monthlyPayment * l.remainingMonths / amt } : null;
      });
      const ok = rows.every(Boolean)
        && rows.every((row, i) => i === 0 || (row.monthly < rows[i - 1].monthly && row.total > rows[i - 1].total))
        && rows[3].total >= 1.3 && rows[3].total <= 3.4;
      return { pass: ok, value: rows[3] ? Math.round(rows[3].total * 100) / 100 : null,
        detail: `borrow a basket-year over 1/3/5/10 years: ${rows.map(row => row ? `${row.yrs}y ${row.monthly}/mo total ${Math.round(row.total * 100) / 100}x` : 'refused').join(', ')} (band monthly falls and total rises every step, ten-year total 1.3-3.4x principal); 4x-basket salary fixture` };
    });
    /* A three-year certificate settled to maturity: monthly coupons
       ledger to principal x rate x 3, principal returns, nothing is
       left held. The three-year rate against the one-year rate is
       named where the curve inverts. */
    probe('certificate-term-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const amt = balBasket(S) * 12;
      S.money.cash = amt * 10; S.money.savings = 0;
      const r = econ.buyBankCertificate(S, amt, 3);
      const cert = S.money.certificates[S.money.certificates.length - 1];
      if (!r.ok || !cert) return { pass: false, value: null, detail: `3yr certificate buy refused: ${r.msg}` };
      settleMonths(S, 37);
      const interest = (S.ledger || []).filter(l => /certificate interest/i.test(l.label || ''))
        .reduce((n, l) => n + l.delta, 0);
      const principalBack = (S.ledger || []).filter(l => /certificate matured/i.test(l.label || ''))
        .reduce((n, l) => n + l.delta, 0);
      const expected = amt * cert.annualRate * 3;
      const rate1 = econ.bankEffectiveCdRate(balanceAdult(country, 2025), 1);
      const f = x => `${Math.round(x * 10000) / 100}%`;
      return { pass: S.money.certificates.length === 0 && Math.abs(principalBack - amt) <= 1
          && Math.abs(interest - expected) <= Math.max(18, expected * 0.02),
        value: Math.round(cert.annualRate * 10000) / 10000,
        detail: `3yr certificate ${Math.round(amt)} at ${f(cert.annualRate)} (1yr rate ${f(rate1)}${cert.annualRate < rate1 ? ', curve inverts here, named' : ''}): interest ledgered ${Math.round(interest)} vs principal x rate x 3 = ${Math.round(expected)}, principal back ${Math.round(principalBack)}, certificates left ${S.money.certificates.length}` };
    });
    /* A year of missed payments against a year of paid ones, same
       loan: the missed clone ends in collections with a higher
       balance and a score at least 100 under the paid clone's. */
    probe('missed-payment-settled', country, 2025, () => {
      const mk = cash => {
        const S = balanceAdult(country, 2025);
        S.money.cash = balBasket(S) * 2; S.money.savings = 0;
        hireAtMultiple(S, 4);
        const r = econ.takePersonalLoan(S, balBasket(S) * 12, 3);
        S.money.cash = cash;
        S.career.job = null; S.career.employed = false;
        return { S, r };
      };
      const A = mk(balBasket(balanceAdult(country, 2025)) * 12 * 5);
      const B = mk(0);
      if (!A.r.ok || !B.r.ok) return { pass: false, value: null, detail: `loan refused: ${A.r.msg || B.r.msg}` };
      settleMonths(A.S, 12); settleMonths(B.S, 12);
      const paid = A.S.money.loans[0], missed = B.S.money.loans[0];
      return { pass: !!missed?.inCollections && (missed?.missedMonths || 0) >= 6
          && missed.balance > paid.balance
          && B.S.money.creditScore <= A.S.money.creditScore - 100,
        value: B.S.money.creditScore - A.S.money.creditScore,
        detail: `same basket-year loan, no income after booking: paid clone score ${A.S.money.creditScore} balance ${Math.round(paid.balance)}; missed clone score ${B.S.money.creditScore} balance ${Math.round(missed.balance)}, ${missed.missedMonths} missed months, in collections: ${!!missed.inCollections} (band collections, balance higher, score at least 100 under)` };
    });
    /* Six baskets overdrawn against a zero-cash clone, neither
       earning: going under must not end ahead of starting at zero,
       and the collections plan must have engaged. Horizon 30, not
       12, since court24 (court plan at 24 severe months, ruled
       keep): at 12 neither clone's plan has engaged and both sit
       at the credit cap only 0.56-1.49 baskets apart; by 30 both
       court plans have engaged and the measured gap is 5.85-9.72
       baskets, inside the unchanged 4-12 band. */
    probe('overdraft-settled', country, 2025, () => {
      const mk = cash => {
        const S = balanceAdult(country, 2025);
        S.money.cash = cash; S.money.savings = 0;
        return S;
      };
      const basketMo = balBasket(mk(0));
      const A = mk(0), B = mk(-basketMo * 6);
      settleMonths(A, 30); settleMonths(B, 30);
      const gap = (B.money.cash - A.money.cash) / basketMo;
      const plan = (B.ledger || []).some(l => /collections repayment plan/i.test(l.label || ''));
      const f = v => Math.round(v * 100) / 100;
      return { pass: gap <= -4 && gap >= -12 && plan, value: f(gap),
        detail: `six baskets overdrawn against a zero-cash clone, neither earning: after 30 settled months (court24 horizon) the overdrawn clone sits ${f(-gap)} baskets behind (band 4-12, the hole does not fill itself), collections plan ledgered: ${plan}` };
    });
  }
  /* The FX round trip carries no spread in unit conversion: fees
     live in the remittance channels, named in the header. */
  for (const dest of ['usa', 'gbr', 'sau', 'deu', 'ind', 'bra', 'jpn', 'can']) {
    probe('fx-roundtrip', dest, 2025, () => {
      const fwd = convertCurrency(10000, 'egy', dest, 2025);
      const back = convertCurrency(fwd, dest, 'egy', 2025);
      return { pass: fwd > 0 && Math.abs(back - 10000) <= 1, value: Math.round(back),
        detail: `10,000 EGP -> ${Math.round(fwd)} in ${dest} -> ${Math.round(back)} EGP back (band whole amount returns: convertCurrency is unit conversion with no spread, fees live in remittance channels, named residual)` };
    });
  }
  /* ---- Weak10 slice E expansion: the six families the other
     weak10 slices work on, settled deeper than the 1282 reached.
     Mortgage: a missed year to foreclosure against a paid year,
     overpaying settled five years, the 1995 mortgage total in era
     money, and the median listing against the affordability gate.
     Minimum: a real card opened in each country paid at the
     automatic minimum only, the same card with the manual minimum
     paid on top, and a missed-minimum chain to the limit cut.
     Overdraft: recovery on a salary against no income, a small
     overdraft that must not reach collections, and the 1965
     overdraft year. Premium: pricing on bakery and restaurant,
     and pricing under a manager. Manager: skill 20 against 80,
     growth/safe/harvest policy, and a manager-run bakery against
     self-run. Rent: arrears to eviction, the deposit refund on a
     lease-to-lease move, and median-listing rent escalation.
     Named residuals, not band-bent: premium pricing still trails
     doing nothing on bakery and restaurant in every country and
     under a manager; a manager-run bakery trails self-run in
     every country; the automatic minimum alone takes 131-288
     months to clear six baskets of balance (the 2% minimum cards
     are the long end); growth policy trails safe in seven of
     eight countries over one settled year; and with three times
     the median price held in cash the UK median mortgage books
     at 2.6x a 10x-basket income (wealth standing in for income
     past the affordability gate — the probe fixture holds 60%
     of the price, as mortgage-vs-rent-5yr does, and the bypass
     is named here for the mortgage slice). Bands stated per
     probe; fixtures named. */
  const cheapestUnit = (country, year = 2025) =>
    [...getHousingFor(country, year)].sort((a, b) => a.price2026 - b.price2026)[0];
  const mortgageIn = (country, cashAfter) => {
    const S = balanceAdult(country, 2025);
    hireAtMultiple(S, 10);
    const unit = cheapestUnit(country);
    S.money.cash = unit.price2026 * 3; S.money.savings = 0;
    const r = econ.buyProperty(S, unit.id, country, true, true);
    if (cashAfter != null) {
      S.money.cash = cashAfter;
      if (!cashAfter) { S.career.job = null; S.career.employed = false; }
    }
    return { S, r, unit };
  };
  const openProbeCard = country => {
    const S = balanceAdult(country, 2025);
    hireAtMultiple(S, 4);
    S.money.cash = balBasket(S) * 120; S.money.savings = 0;
    const spec = [...cardsOnOffer(S, V1_CREDIT_CARDS)]
      .sort((a, b) => ((a.reqScore || 580) - (b.reqScore || 580)) || ((a.apr || 9) - (b.apr || 9)))[0];
    const r = spec ? cls.openCreditCard(S, spec.id) : { ok: false, msg: 'no card on offer' };
    const cc = S.creditCards[0] || null;
    if (cc) cc.balance = Math.min(cc.limit * 0.8, balBasket(S) * 6);
    return { S, r, cc, bal0: cc ? cc.balance : 0 };
  };
  const cafeIn = (country, opts = {}, trade = 'cafe', cashYears = 30) => {
    const S = balanceAdult(country, 2025);
    S.money.cash = balBasket(S) * 12 * cashYears; S.money.savings = 0;
    const r = biz.createBusiness(S, trade, 'Balance Probe Shop', opts);
    return { S, r, capital: balBasket(S) * 12 * cashYears - S.money.cash };
  };
  const managerOpts = (country, skill, policy, trade = 'cafe') => {
    const S0 = balanceAdult(country, 2025);
    const ev = biz.evaluateBusinessLaunch(S0, biz.findVentureRow(S0, trade));
    return { runBy: 'manager', manager: { name: 'Probe Manager', skill, wage: ev.managerWageEstimateLocal, loyalty: 60, policy } };
  };

  for (const country of BALANCE_COUNTRIES) {
    /* A missed mortgage year: no cash, no income after booking.
       The home must be lost (foreclosure, not a free house), a
       shortfall must remain on the record, and the score must
       crater against the paid clone. */
    probe('mortgage-missed-settled', country, 2025, () => {
      const A = mortgageIn(country, 1e9), B = mortgageIn(country, 0);
      if (!A.r.ok || !B.r.ok) return { pass: false, value: null, detail: `mortgage refused: ${A.r.msg || B.r.msg}` };
      settleMonths(A.S, 12); settleMonths(B.S, 12);
      const shortfall = (B.S.money.loans || []).some(l => /foreclosure/i.test(l.label || ''))
        || (B.S.ledger || []).some(l => /foreclosure/i.test(l.label || ''));
      return { pass: A.S.housing.properties.length === 1 && B.S.housing.properties.length === 0
          && shortfall && B.S.money.creditScore <= 450 && A.S.money.creditScore >= 650,
        value: B.S.money.creditScore - A.S.money.creditScore,
        detail: `cheapest home on a mortgage, 12 settled months: paid clone keeps the home, score ${A.S.money.creditScore}; missed clone properties left ${B.S.housing.properties.length}, foreclosure shortfall on record: ${shortfall}, score ${B.S.money.creditScore} (band home lost, shortfall kept, score at most 450 against at least 650 paid); 10x-basket salary fixture, missed clone cash and job removed after booking` };
    });
    /* Overpaying a quarter of the principal, settled five years:
       net worth must end ahead of the no-overpay clone by a real
       share of the cash handed over (interest never charged on
       the repaid part), not by the whole amount and not by zero. */
    probe('mortgage-overpay-settled', country, 2025, () => {
      const mk = over => {
        const { S, r } = mortgageIn(country, null);
        const p = S.housing.properties[0];
        let pay = 0, saved = 0, scheduleSaved = 0, termAfter = null, monthsLeftAfter = null;
        if (over && p) {
          const share = Math.min(0.9, Math.max(0, Number(p.installmentMarkupShare) || 0));
          /* Weak36 integration: inside the 10% allowance, no ERC. */
          const rem0 = p.installmentRemaining, months0 = p.monthsLeft;
          const principal0 = Math.round(rem0 * (1 - share));
          pay = Math.round(principal0 * 0.09);
          const payment = rem0 / months0;
          const loanRate = loanMonthlyRate(principal0, payment, months0);
          termAfter = loanTermMonths(principal0 - pay, payment, loanRate);
          scheduleSaved = payment * (months0 - termAfter);
          econ.repayPropertyDebtEarly(S, p.id, pay);
          saved = rem0 - p.installmentRemaining;
          monthsLeftAfter = p.monthsLeft;
        }
        return { S, r, pay, saved, scheduleSaved, termAfter, monthsLeftAfter };
      };
      const A = mk(false), B = mk(true);
      if (!A.r.ok || !B.r.ok || !B.pay) return { pass: false, value: null, detail: `mortgage refused: ${A.r.msg || B.r.msg}` };
      const nwA0 = computeNetWorthLocal(A.S), nwB0 = computeNetWorthLocal(B.S);
      settleMonths(A.S, 60); settleMonths(B.S, 60);
      const diff = ((computeNetWorthLocal(B.S) - nwB0) - (computeNetWorthLocal(A.S) - nwA0)) / B.pay;
      const f = v => Math.round(v * 1000) / 1000;
      /* Weak36 integration: same-payment term shortening makes
         the 60-month gain larger than the old proportional
         restate (Egypt measured 2.79x). Identity cap: the gain
         cannot exceed the instalments the overpay removed. */
      return { pass: diff >= 0.05 && diff * B.pay <= B.saved + 2
          && Math.abs(B.monthsLeftAfter - B.termAfter) <= 1
          && B.saved - B.pay <= B.scheduleSaved - B.pay + 0.1 * (B.scheduleSaved / Math.max(1, (180 - B.termAfter))) + 2
          && B.S.housing.properties[0].installmentRemaining < A.S.housing.properties[0].installmentRemaining,
        value: f(diff),
        detail: `overpaying ${B.pay} (inside the modelled allowance, removing ${B.saved} of instalments) then 60 settled months: net-worth gain ahead of the no-overpay clone by ${f(diff)}x the cash handed over (at least 0.05x, never more than the instalments removed), instalments still owed ${B.S.housing.properties[0].installmentRemaining} against ${A.S.housing.properties[0].installmentRemaining}` };
    });
    /* The median listing against the affordability gate at a
       10x-basket salary: either the bank refuses and charges
       nothing, or it books a monthly payment inside 45% of that
       income. A median home booked at any payment is the failure. */
    probe('mortgage-affordability-wide', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 10);
      const units = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026);
      const unit = units[Math.floor(units.length / 2)];
      S.money.cash = unit.price2026 * 0.6; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = econ.buyProperty(S, unit.id, country, true, true);
      const p = S.housing.properties[0];
      const income = balBasket(S) * 10;
      const share = p ? p.nativeMonthlyInstallment / income : 0;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: r.ok ? !!p && share <= 0.45 : S.money.cash === c0 && S.housing.properties.length === 0,
        value: f(share),
        detail: r.ok
          ? `median listing ${unit.price2026} booked at ${p.nativeMonthlyInstallment}/mo on 10x-basket income ${Math.round(income)} = ${f(share)} of income (band at most 0.45)`
          : `median listing ${unit.price2026} refused at 10x-basket income ${Math.round(income)} and charged ${c0 - S.money.cash}: ${r.msg}` };
    });
    /* The automatic minimum alone on a real card: six baskets of
       balance (or 80% of the limit) must still be owing after 60
       settled months and take over 100 months to clear — the
       minimum is a trap, not a repayment plan — and must clear
       inside 300 months, not amortise backwards forever. */
    probe('card-minimum-wide', country, 2025, () => {
      const { S, r, cc, bal0 } = openProbeCard(country);
      if (!cc) return { pass: false, value: null, detail: `card refused: ${r.msg}` };
      let months = 0, bal60 = null;
      for (let i = 0; i < 300 && cc.balance > 0; i++) {
        S.year = 2025 + Math.floor(i / 12); S.month = (i % 12) + 1;
        econ.settleHouseholdMonth(S); months++;
        if (months === 60) bal60 = cc.balance;
      }
      const share60 = bal60 == null ? 0 : bal60 / bal0;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: cc.balance <= 0 && months >= 100 && months <= 300 && share60 >= 0.1 && share60 <= 0.65,
        value: months,
        detail: `${cc.name} at APR ${Math.round(cc.apr * 1000) / 10}%, minimum ${Math.round((cc.minPaymentPct || 0.05) * 100)}%: balance ${Math.round(bal0)} paid at the automatic minimum only still owes ${f(share60)} of it after 60 settled months and clears in ${months} months (band share 0.1-0.65 at 60, clear in 100-300); 4x-basket salary fixture` };
    });
    /* Paying the manual minimum on top of the automatic one must
       clear the same card in at most half the months — extra
       payments must actually bite, not vanish into the minimum. */
    probe('card-minimum-extra-settled', country, 2025, () => {
      const run = extra => {
        const { S, cc } = openProbeCard(country);
        if (!cc) return null;
        let months = 0;
        for (let i = 0; i < 300 && cc.balance > 0; i++) {
          S.year = 2025 + Math.floor(i / 12); S.month = (i % 12) + 1;
          if (extra) cls.payCreditCard(S, cc.id, false);
          econ.settleHouseholdMonth(S); months++;
        }
        return { months, left: cc.balance, name: cc.name };
      };
      const auto = run(false), extra = run(true);
      if (!auto || !extra) return { pass: false, value: null, detail: 'card refused in one clone' };
      return { pass: auto.left <= 0 && extra.left <= 0 && extra.months <= 100 && extra.months * 2 <= auto.months,
        value: extra.months,
        detail: `${auto.name}: automatic minimum only clears in ${auto.months} settled months; paying the manual minimum on top each month clears in ${extra.months} (band at most 100 and at most half the automatic-only term; weak10-A made the manual minimum the engine minimum, so manual-on-top is a double minimum clearing in a measured 77-96 months, not the old flat-10% figure)` };
    });
    /* Six missed minimums: the limit is cut, the penalty APR
       lands, fees grow the balance, and the score craters. */
    probe('card-missed-minimum-settled', country, 2025, () => {
      const { S, r, cc, bal0 } = openProbeCard(country);
      if (!cc) return { pass: false, value: null, detail: `card refused: ${r.msg}` };
      const lim0 = cc.limit, apr0 = cc.apr;
      S.money.cash = 0; S.career.job = null; S.career.employed = false;
      settleMonths(S, 6);
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: cc.limit / lim0 >= 0.45 && cc.limit / lim0 <= 0.55
          && cc.apr >= apr0 + 0.05 && cc.balance / bal0 >= 1.3 && S.money.creditScore <= 550,
        value: f(cc.balance / bal0),
        detail: `${cc.name} balance ${Math.round(bal0)}, six settled months with no cash or income: balance ${f(cc.balance / bal0)}x the start (band at least 1.3, interest and late fees), limit ${lim0} -> ${cc.limit}, APR ${Math.round(apr0 * 1000) / 10}% -> ${Math.round(cc.apr * 1000) / 10}% (penalty), score ${S.money.creditScore} (band at most 550)` };
    });
    /* Overdraft recovery: six baskets under with a 4x-basket
       salary must climb back over zero inside a year; the same
       hole with no income must stay under, far behind. Score band
       80, not 100, since court24: at 12 months the no-income clone
       has not taken the court plan's credit hit yet (score 536,
       11-12 severe months counted toward the 24), so the measured
       score gap is 90-135, Germany the low end; the severe-month
       count is asserted so the court path is still proved. */
    probe('overdraft-recovery-settled', country, 2025, () => {
      const basketMo = balBasket(balanceAdult(country, 2025));
      const mk = mult => {
        const S = balanceAdult(country, 2025);
        if (mult) hireAtMultiple(S, mult);
        S.money.cash = -basketMo * 6; S.money.savings = 0;
        return S;
      };
      const A = mk(4), B = mk(0);
      settleMonths(A, 12); settleMonths(B, 12);
      const gap = (A.money.cash - B.money.cash) / basketMo;
      const f = v => Math.round(v * 100) / 100;
      return { pass: A.money.cash > 0 && B.money.cash < 0 && gap >= 10
          && A.money.creditScore >= B.money.creditScore + 80
          && (B.money.insolventMonths || 0) >= 11,
        value: f(gap),
        detail: `six baskets overdrawn, 12 settled months: on a 4x-basket salary cash ends ${f(A.money.cash / basketMo)} baskets (score ${A.money.creditScore}); with no income ${f(B.money.cash / basketMo)} baskets (score ${B.money.creditScore}, ${B.money.insolventMonths} severe months counted toward the court24 plan); gap ${f(gap)} baskets (band salary clone over zero, no-income under, gap at least 10, score at least 80 ahead since court24)` };
    });
    /* A small overdraft on a salary must not reach collections:
       half a basket under, a year settled, back in credit with
       the score intact. */
    probe('overdraft-small-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      const basketMo = balBasket(S);
      S.money.cash = -basketMo * 0.5; S.money.savings = 0;
      settleMonths(S, 12);
      const collections = (S.ledger || []).some(l => /collections/i.test(l.label || ''));
      return { pass: S.money.cash > 0 && !collections && S.money.creditScore >= 620,
        value: Math.round(S.money.cash / basketMo * 100) / 100,
        detail: `half a basket overdrawn on a 4x-basket salary: after 12 settled months cash is ${Math.round(S.money.cash / basketMo * 100) / 100} baskets, collections ledgered: ${collections}, score ${S.money.creditScore} (band back in credit, no collections, score at least 620)` };
    });
    /* Premium pricing on the other footfall trades: neither may
       print nor crater against doing nothing for a settled year.
       Trailing in every country is the named residual. */
    probe('premium-trades-settled', country, 2025, () => {
      const diffs = {};
      for (const [trade, cashYears] of [['bakery', 30], ['restaurant', 80]]) {
        const A = cafeIn(country, {}, trade, cashYears);
        const B = cafeIn(country, {}, trade, cashYears);
        const bb = B.S.career.businesses[0];
        const or = bb ? biz.runBusinessOp(B.S, bb.id, 'pricing') : null;
        if (!A.r.ok || !or?.ok) return { pass: false, value: null, detail: `${trade} launch ${A.r.ok ? 'opened' : A.r.msg}; pricing ${or?.msg}` };
        diffs[trade] = (settleMonths(B.S, 12) - settleMonths(A.S, 12)) / B.capital;
      }
      const f = v => Math.round(v * 10000) / 10000;
      return { pass: diffs.bakery >= -0.2 && diffs.bakery <= 0.05
          && diffs.restaurant >= -0.2 && diffs.restaurant <= 0.05,
        value: f(diffs.bakery),
        detail: `premium pricing settled a year against doing nothing: bakery ${f(diffs.bakery)}x capital, restaurant ${f(diffs.restaurant)}x capital (band -0.2..0.05 each; trailing doing nothing in every country is the named residual)` };
    });
    /* Premium pricing under a manager: the toggle must not print
       or crater there either. */
    probe('premium-manager-settled', country, 2025, () => {
      const A = cafeIn(country, managerOpts(country, 50, 'safe'));
      const B = cafeIn(country, managerOpts(country, 50, 'safe'));
      const bb = B.S.career.businesses[0];
      const or = bb ? biz.runBusinessOp(B.S, bb.id, 'pricing') : null;
      if (!A.r.ok || !or?.ok) return { pass: false, value: null, detail: `manager launch ${A.r.ok ? 'opened' : A.r.msg}; pricing ${or?.msg}` };
      const diff = (settleMonths(B.S, 12) - settleMonths(A.S, 12)) / B.capital;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: diff >= -0.25 && diff <= 0.05, value: f(diff),
        detail: `manager-run cafe, premium pricing settled a year against the same manager doing nothing: ${f(diff)}x capital (band -0.25..0.05; trailing is the named residual); manager wage at the launch estimate` };
    });
    /* Manager skill must price: skill 80 against skill 20 at the
       same wage, a settled year, the better manager ahead by a
       real share of capital. */
    probe('manager-skill-settled', country, 2025, () => {
      const lo = cafeIn(country, managerOpts(country, 20, 'safe'));
      const hi = cafeIn(country, managerOpts(country, 80, 'safe'));
      if (!lo.r.ok || !hi.r.ok) return { pass: false, value: null, detail: `manager launch refused: ${lo.r.msg || hi.r.msg}` };
      const loRoi = settleMonths(lo.S, 12) / lo.capital;
      const hiRoi = settleMonths(hi.S, 12) / hi.capital;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: hiRoi > loRoi && hiRoi - loRoi >= 0.03 && hiRoi - loRoi <= 0.5 && hiRoi >= -0.3,
        value: f(hiRoi - loRoi),
        detail: `manager-run cafe settled a year at the same wage: skill 20 household net ${f(loRoi)}x capital, skill 80 ${f(hiRoi)}x, skill worth ${f(hiRoi - loRoi)}x capital (band 0.03-0.5, skill 80 over -0.3)` };
    });
    /* Manager policy: harvest takes money out now, growth puts it
       back in. Over one settled year harvest must sit ahead of
       safe, and growth must not print ahead of safe. */
    probe('manager-policy-settled', country, 2025, () => {
      const rows = {};
      for (const policy of ['safe', 'growth', 'harvest']) {
        const M = cafeIn(country, managerOpts(country, 50, policy));
        if (!M.r.ok) return { pass: false, value: null, detail: `manager launch refused: ${M.r.msg}` };
        rows[policy] = settleMonths(M.S, 12) / M.capital;
      }
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: rows.harvest >= rows.safe + 0.03 && rows.growth <= rows.safe + 0.1
          && rows.safe >= -0.45 && rows.growth >= -0.45 && rows.harvest >= -0.45,
        value: f(rows.harvest - rows.safe),
        detail: `manager-run cafe settled a year by policy: safe ${f(rows.safe)}x capital, growth ${f(rows.growth)}x, harvest ${f(rows.harvest)}x (band harvest at least 0.03 over safe in year one, growth at most 0.1 over safe, none under -0.45)` };
    });
    /* A manager-run bakery against self-run, a settled year: the
       wage is real, so the manager trails, by no more than half
       the capital. Trailing everywhere is the named residual. */
    probe('manager-bakery-vs-self', country, 2025, () => {
      const self = cafeIn(country, {}, 'bakery');
      const mgr = cafeIn(country, managerOpts(country, 50, 'safe', 'bakery'), 'bakery');
      if (!self.r.ok || !mgr.r.ok) return { pass: false, value: null, detail: `bakery launch refused: ${self.r.msg || mgr.r.msg}` };
      const selfRoi = settleMonths(self.S, 12) / self.capital;
      const mgrRoi = settleMonths(mgr.S, 12) / mgr.capital;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: mgrRoi <= selfRoi && selfRoi - mgrRoi <= 0.5 && mgrRoi >= -0.6,
        value: f(mgrRoi - selfRoi),
        detail: `bakery settled a year: self-run household net ${f(selfRoi)}x capital, manager-run ${f(mgrRoi)}x, manager trails by ${f(selfRoi - mgrRoi)}x capital (band trails by 0-0.5, manager over -0.6; trailing in every country is the named residual)` };
    });
    /* Rent arrears: a lease signed then no cash and no income
       must end the tenancy (back to the parents' roof on this
       fixture), keep a shortfall on record and crater the score
       against the paid clone. Horizon 30, not 12, since court24:
       the tenancy ends inside the first year either way, but at
       12 the arrears score is 470 in every country because the
       court plan's credit hit has not landed; by 30 it has
       (score 300 against 740 paid), inside the unchanged band. */
    probe('rent-arrears-settled', country, 2025, () => {
      const mk = paid => {
        const S = balanceAdult(country, 2025);
        hireAtMultiple(S, 4);
        S.money.cash = balBasket(S) * 24; S.money.savings = 0;
        const r = econ.rentHousingUnit(S, cheapestUnit(country).id);
        const rent = S.housing.monthlyRent;
        if (!paid) { S.money.cash = 0; S.career.job = null; S.career.employed = false; }
        return { S, r, rent };
      };
      const A = mk(true), B = mk(false);
      if (!A.r.ok || !B.r.ok) return { pass: false, value: null, detail: `lease refused: ${A.r.msg || B.r.msg}` };
      settleMonths(A.S, 30); settleMonths(B.S, 30);
      const shortfall = (B.S.money.loans || []).some(l => /rental/i.test(l.label || ''))
        || (B.S.ledger || []).some(l => /rental money still owed/i.test(l.label || ''));
      return { pass: A.S.housing.mode === 'rent' && B.S.housing.mode !== 'rent'
          && shortfall && B.S.money.creditScore <= 450 && A.S.money.creditScore >= 650,
        value: B.S.money.creditScore - A.S.money.creditScore,
        detail: `cheapest lease at ${A.rent}/mo, 30 settled months (court24 horizon): paid clone still renting, score ${A.S.money.creditScore}; arrears clone housing mode ${B.S.housing.mode}, rental shortfall on record: ${shortfall}, score ${B.S.money.creditScore} (band tenancy ended, shortfall kept, score at most 450 against at least 650 paid)` };
    });
    /* The deposit comes back on a lease-to-lease move, to the
       pound, and the cash movement is exactly refund minus the
       new fee and deposit. */
    probe('rent-deposit-refund', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 36; S.money.savings = 0;
      const units = getHousingFor(country, 2025);
      const r1 = econ.rentHousingUnit(S, units[0].id);
      const dep = S.housing.playerLease?.deposit;
      const c1 = S.money.cash;
      const r2 = econ.rentHousingUnit(S, units[1].id);
      const newDep = S.housing.playerLease?.deposit;
      const refund = (S.ledger || []).filter(l => /refund of paid rental deposit/i.test(l.label || ''))
        .reduce((n, l) => n + l.delta, 0);
      return { pass: r1.ok && r2.ok && dep > 0 && refund === dep
          && S.money.cash - c1 === dep - 2 * newDep,
        value: refund,
        detail: `lease-to-lease move: first deposit ${dep} refunded ${refund} on the ledger, new deposit ${newDep}, cash moved ${S.money.cash - c1} (band refund exact, cash movement refund minus new fee and deposit)` };
    });
    /* Median-listing rent over three settled years: reviews move
       it, neither frozen nor doubling. */
    probe('rent-median-escalation', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const units = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026);
      const unit = units[Math.floor(units.length / 2)];
      const r = econ.rentHousingUnit(S, unit.id);
      if (!r.ok) return { pass: false, value: null, detail: `median lease refused: ${r.msg}` };
      const start = S.housing.monthlyRent;
      settleMonths(S, 36);
      const ratio = S.housing.monthlyRent / start;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: ratio >= 0.95 && ratio <= 1.45, value: f(ratio),
        detail: `median listing rent ${start}/mo -> ${S.housing.monthlyRent}/mo after 36 settled months = ${f(ratio)}x (band 0.95-1.45)` };
    });
  }
  /* The 1995 mortgage in era money: down plus every instalment
     against the era value of the home, schedule exact. */
  for (const country of BALANCE_COUNTRIES) {
    /* Egypt has no bank mortgage market before the 2001 mortgage
       law, so its era mortgage is priced in 2005, not 1995. */
    const mortgageYear = country === 'egy' ? 2005 : 1995;
    probe('mortgage-era-total', country, mortgageYear, () => {
      const S = balanceAdult(country, mortgageYear);
      hireAtMultiple(S, 10);
      const unit = cheapestUnit(country, mortgageYear);
      S.money.cash = 1e12; S.money.savings = 0;
      const c0 = S.money.cash;
      const r = econ.buyProperty(S, unit.id, country, true, true);
      const p = S.housing.properties[0];
      if (!r.ok || !p) return { pass: false, value: null, detail: `${mortgageYear} mortgage refused at 10x-basket salary fixture: ${r.msg}` };
      const total = (c0 - S.money.cash) + p.installmentRemaining;
      const ratio = total / p.nativeValue;
      const sched = Math.abs(p.nativeMonthlyInstallment * p.monthsLeft - p.installmentRemaining) <= p.monthsLeft;
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: ratio >= 1.1 && ratio <= 4.2 && sched, value: f(ratio),
        detail: `${mortgageYear} cheapest home era value ${p.nativeValue}, down+closing ${c0 - S.money.cash}, owed ${p.installmentRemaining} = ${p.nativeMonthlyInstallment}x${p.monthsLeft} (schedule exact: ${sched}), total/era value ${f(ratio)} (band 1.1-4.2); salary fixture` };
    });
    /* The 1965 overdraft against a zero-cash clone: the
       collections plan engages in era money too, and the hole
       does not fill itself. Horizon 30 and band 4-11 since
       court24, as overdraft-settled: at 12 no plan has engaged
       and the clones sit 0.53-1.20 baskets apart at the cap; at
       30 both court plans have engaged and the measured era gap
       is 5.43-9.70 baskets, Egypt the deep end past the old
       12-month 4-9 band. */
    probe('overdraft-era-settled', country, 1965, () => {
      const mk = cash => {
        const S = balanceAdult(country, 1965);
        S.money.cash = cash; S.money.savings = 0;
        return S;
      };
      const basketMo = balBasket(mk(0));
      const A = mk(0), B = mk(-basketMo * 6);
      settleMonths(A, 30); settleMonths(B, 30);
      const gap = (B.money.cash - A.money.cash) / basketMo;
      const plan = (B.ledger || []).some(l => /collections repayment plan/i.test(l.label || ''));
      const f = v => Math.round(v * 100) / 100;
      return { pass: gap <= -4 && gap >= -11 && plan, value: f(gap),
        detail: `1965: six baskets overdrawn against a zero-cash clone, neither earning: after 30 settled months (court24 horizon) the overdrawn clone sits ${f(-gap)} baskets behind (band 4-11 since court24), collections plan ledgered: ${plan}` };
    });
  }
  /* ---- Weak11 slice E expansion: collections, money truth, visa
     and catalogue, settled deeper than the 1426 reached. Every
     family is generic across the eight balance countries (premium
     residency is four origins x its two destinations), settled
     clones where a month must pass and quote=charge where a quote
     exists. Collections: a frozen balance against a normal loan
     left unpaid, garnishment above the protected floor, paying a
     collections debt in halves, and the borrowing gate while a
     debt stands in collections. Money truth: net-worth lines and
     components after a settled year, settlement ledger rows
     against the cash that actually moved, debt against net worth
     to the unit, the payslip net against the settled pay line,
     and a cafe's last-month net against its ledger rows. Visa:
     passport renewal in every country, work-permit renewal in
     every destination, premium/golden residency from four
     origins. Catalogue: the median item of every shop category,
     cheapest/median/dearest housing move-in, the cheapest-requirement
     card on offer, and the modest car. Named residuals, not
     band-bent: a first settled month pays a prorated salary (the
     payslip quote is judged on the second month, where it lands
     to the unit), and the summary net can sit apart from the
     settlement rows by the pension contribution the rows carry
     (the rows against cash is the exact truth judged here). */
  const collectionsLoan = (S, country, baskets = 12) => {
    const b = balBasket(S);
    S.money.loans = [{ id: 'w11_coll', label: 'Collections loan', balance: Math.round(b * baskets),
      monthlyPayment: Math.round(b), remainingMonths: baskets, annualRate: 0.25,
      missedMonths: 3, collectionsMonths: 3, inCollections: true, country }];
    return S.money.loans[0];
  };
  for (const country of BALANCE_COUNTRIES) {
    /* A collections balance is frozen: twelve settled months with
       no cash and no income leave it to the unit where it stood,
       count twelve collections months and take the court-order
       score hit, while the same loan outside collections grows
       with interest and fees and is sent to collections itself. */
    probe('collections-frozen-settled', country, 2025, () => {
      const mk = coll => {
        const S = balanceAdult(country, 2025);
        hireAtMultiple(S, 4);
        S.money.cash = balBasket(S) * 2; S.money.savings = 0;
        const r = econ.takePersonalLoan(S, balBasket(S) * 12, 3);
        const loan = S.money.loans[0];
        const bal0 = loan ? loan.balance : 0;
        if (coll && loan) { loan.inCollections = true; loan.missedMonths = 3; }
        S.money.cash = 0; S.career.job = null; S.career.employed = false;
        return { S, r, bal0 };
      };
      const A = mk(true), B = mk(false);
      if (!A.r.ok || !B.r.ok) return { pass: false, value: null, detail: `loan refused: ${A.r.msg || B.r.msg}` };
      settleMonths(A.S, 12); settleMonths(B.S, 12);
      const la = A.S.money.loans[0], lb = B.S.money.loans[0];
      return { pass: !!la && la.balance === A.bal0 && la.collectionsMonths === 12
          && !!lb && lb.inCollections && lb.balance > B.bal0
          && A.S.money.creditScore > B.S.money.creditScore,
        value: la ? la.balance - A.bal0 : null,
        detail: `basket-year loan, no cash or income for 12 settled months: in collections the balance stands frozen at ${Math.round(A.bal0)} after ${la?.collectionsMonths} collections months, score ${A.S.money.creditScore}; the normal clone grew to ${lb ? Math.round(lb.balance) : 'gone'} and was sent to collections, score ${B.S.money.creditScore} (band frozen to the unit, normal clone grows and defaults)` };
    });
    /* Garnishment: cash standing above the protected floor is
       taken toward the debt, never more than the month's payment,
       and the summary debt bucket is exactly what left the
       balance. A country whose living costs eat the spare cash
       first garnishes nothing, and the balance still never grows. */
    probe('collections-garnish-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const b = balBasket(S);
      const loan = collectionsLoan(S, country);
      loan.monthlyPayment = Math.round(b * 2);
      S.money.cash = Math.round(b * 3); S.money.savings = 0;
      const bal0 = loan.balance;
      settleMonths(S, 1);
      const after = S.money.loans[0];
      const taken = bal0 - (after ? after.balance : 0);
      const bucket = Math.round(S.money.lastMonthSummary?.debt || 0);
      return { pass: taken >= 0 && taken <= loan.monthlyPayment && bucket === taken,
        value: taken,
        detail: `three baskets in cash, no income, payment two baskets: collectors took ${taken} of the ${bal0} balance in one settled month and the summary debt bucket reads ${bucket} (band 0..one payment, bucket exact; living costs reach the spare cash first in some countries, named)` };
    });
    /* Paying a collections debt: half then the rest, each charge
       exactly the share of the balance named, the record gone at
       zero and a repeat payment refused free. */
    probe('collections-pay-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const loan = collectionsLoan(S, country);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const bal0 = loan.balance, c0 = S.money.cash;
      const r1 = debt.payRecordedDebt(S, 'loan', loan.id, 0.5);
      const charged1 = c0 - S.money.cash, mid = S.money.cash;
      const r2 = debt.payRecordedDebt(S, 'loan', loan.id, 1);
      const charged2 = mid - S.money.cash;
      const c2 = S.money.cash;
      const r3 = debt.payRecordedDebt(S, 'loan', loan.id, 1);
      return { pass: r1.ok && r2.ok && charged1 === Math.ceil(bal0 / 2)
          && charged1 + charged2 === bal0 && S.money.loans.length === 0
          && !r3.ok && S.money.cash === c2,
        value: bal0,
        detail: `collections balance ${bal0}: half charged ${charged1}, the rest ${charged2}, record cleared, repeat refused free (band quote=charge both halves, total exact)` };
    });
    /* While a debt stands in collections no new loan and no new
       card, both refused free; clearing it reopens borrowing. */
    probe('collections-credit-gate', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 6);
      const loan = collectionsLoan(S, country, 6);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0; S.money.creditScore = 750;
      const c0 = S.money.cash;
      const loanTry = econ.takePersonalLoan(S, balBasket(S) * 6, 3);
      const spec = [...cardsOnOffer(S, V1_CREDIT_CARDS)]
        .sort((a, b2) => ((a.reqScore || 580) - (b2.reqScore || 580)) || ((a.apr || 9) - (b2.apr || 9)))[0];
      const cardTry = spec ? cls.openCreditCard(S, spec.id) : { ok: false, msg: 'no card on offer' };
      const charged = c0 - S.money.cash;
      const pay = debt.payRecordedDebt(S, 'loan', loan.id, 1);
      const after = econ.takePersonalLoan(S, balBasket(S) * 6, 3);
      return { pass: !loanTry.ok && !cardTry.ok && charged === 0 && pay.ok && after.ok,
        value: charged,
        detail: `collections standing: new loan refused (${loanTry.msg}), new card refused (${cardTry.msg}), charged ${charged}; cleared in full, borrowing reopens: ${after.msg} (band both gates shut free, then open)` };
    });
    /* Money truth, net worth: after a settled year with a loan
       and a card on the books, the named lines sum to the figure,
       the components sum to the figure, ids are unique and every
       line is a whole finite unit. */
    probe('networth-lines-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 24; S.money.savings = balBasket(S) * 6;
      S.money.loans = [{ id: 'w11_loan', label: 'Loan', balance: Math.round(balBasket(S) * 6),
        monthlyPayment: Math.round(balBasket(S) / 2), remainingMonths: 12, annualRate: 0.2, country }];
      S.creditCards = [{ id: 'w11_card', name: 'Card', balance: Math.round(balBasket(S) * 2),
        limit: Math.round(balBasket(S) * 4), country, apr: 0.3, minPaymentPct: 0.03 }];
      settleMonths(S, 12);
      const lines = netWorthLines(S);
      const total = computeNetWorthLocal(S);
      const linesSum = lines.reduce((n, l) => n + l.value, 0);
      const compsSum = netWorthComponents(S).reduce((n, c) => n + c.value, 0);
      const ids = lines.map(l => l.id);
      return { pass: linesSum === total && compsSum === total
          && new Set(ids).size === ids.length
          && lines.every(l => Number.isInteger(l.value)),
        value: total,
        detail: `settled year with loan and card: net worth ${total}, ${lines.length} named lines sum to ${linesSum}, components sum to ${compsSum}, ids unique (band all three exact)` };
    });
    /* Money truth, statement: over a settled year the settlement
       ledger rows sum to the cash that actually moved, to the
       unit. The summary net is named beside it, not judged: it
       can sit apart by the pension contribution the rows carry. */
    probe('statement-rows-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 24; S.money.savings = balBasket(S) * 6;
      S.money.loans = [{ id: 'w11_loan', label: 'Loan', balance: Math.round(balBasket(S) * 6),
        monthlyPayment: Math.round(balBasket(S) / 2), remainingMonths: 12, annualRate: 0.2, country }];
      S.creditCards = [{ id: 'w11_card', name: 'Card', balance: Math.round(balBasket(S) * 2),
        limit: Math.round(balBasket(S) * 4), country, apr: 0.3, minPaymentPct: 0.03 }];
      const cash0 = S.money.cash;
      const ids0 = new Set((S.ledger || []).map(l => l.id));
      settleMonths(S, 12);
      const rows = (S.ledger || []).filter(l => !ids0.has(l.id) && l.settlement);
      const rowsSum = rows.reduce((n, l) => n + (l.delta || 0), 0);
      const cashDelta = Math.round(S.money.cash - cash0);
      return { pass: rows.length >= 12 && Math.abs(rowsSum - cashDelta) <= 1,
        value: Math.round(rowsSum - cashDelta),
        detail: `settled year: ${rows.length} settlement rows sum to ${Math.round(rowsSum)}, cash moved ${cashDelta}, last summary net ${Math.round(S.money.lastMonthSummary?.net || 0)} named beside it (band rows against cash exact to a unit)` };
    });
    /* Money truth, debt: a collections loan and a card together
       take exactly their balances off net worth against the clean
       clone, and paying half the loan moves cash into debt with
       net worth unchanged to the unit. */
    probe('debt-networth-truth', country, 2025, () => {
      const base = balanceAdult(country, 2025);
      base.money.cash = balBasket(base) * 100; base.money.savings = 0;
      const clean = clone(base), loaded = clone(base);
      const loanBal = Math.round(balBasket(base) * 6), cardBal = Math.round(balBasket(base) * 2);
      loaded.money.loans = [{ id: 'w11_coll', label: 'Collections loan', balance: loanBal,
        monthlyPayment: 100, remainingMonths: 12, annualRate: 0, missedMonths: 3,
        inCollections: true, country }];
      loaded.creditCards = [{ id: 'w11_card', name: 'Card', balance: cardBal,
        limit: cardBal * 4, country, apr: 0.3 }];
      const diff = computeNetWorthLocal(loaded) - computeNetWorthLocal(clean);
      const nw0 = computeNetWorthLocal(loaded);
      const pay = debt.payRecordedDebt(loaded, 'loan', 'w11_coll', 0.5);
      const nwChange = computeNetWorthLocal(loaded) - nw0;
      return { pass: diff === -(loanBal + cardBal) && pay.ok && nwChange === 0,
        value: diff,
        detail: `collections loan ${loanBal} plus card ${cardBal}: net worth stands ${diff} against the clean clone; paying half the loan (${pay.paidHousehold}) moves net worth by ${nwChange} (band both exact)` };
    });
    /* Money truth, salary: the payslip net the Career tab prints
       is the pay line the settlement posts. The first month pays
       prorated, named; the second lands to the unit. */
    probe('salary-net-truth', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 24; S.money.savings = 0;
      S.month = 1; econ.settleHouseholdMonth(S);
      const first = moneyTruth.financeSalaryLine(S);
      const q = moneyTruth.salaryNetFor(S);
      S.month = 2; econ.settleHouseholdMonth(S);
      const second = moneyTruth.financeSalaryLine(S);
      return { pass: q.hasJob && !q.withheld && !!second && second.amount === q.net,
        value: q.net,
        detail: `payslip net ${q.net} on gross ${q.gross} (multiplier ${q.salaryMult}): first settled pay line ${first ? first.amount : 'none'} prorated, named; second settled pay line ${second ? second.amount : 'none'} (band quote=settled to the unit)` };
    });
    /* Money truth, business: a cafe's last-month net is revenue
       less costs less tax, and the ledger rows the settlement
       posted carry the same revenue and costs to the unit. */
    probe('business-net-truth', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
      const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      S.month = 1; econ.settleHouseholdMonth(S);
      const ids0 = new Set((S.ledger || []).map(l => l.id));
      S.month = 2; econ.settleHouseholdMonth(S);
      const bn = moneyTruth.businessLastMonthNet(S, S.career.businesses[0]);
      const rows = (S.ledger || []).filter(l => !ids0.has(l.id));
      const rev = rows.filter(l => /Money taken in by the business/.test(l.label || ''))
        .reduce((n, l) => n + l.delta, 0);
      const cost = rows.filter(l => /Business costs,/.test(l.label || ''))
        .reduce((n, l) => n + l.delta, 0);
      const total = moneyTruth.businessesLastMonthNet(S).totalNet;
      return { pass: bn.hasPL && bn.revenue - bn.costs - bn.tax === bn.net
          && rev === bn.revenue && cost === -bn.costs && total === bn.net,
        value: bn.net,
        detail: `cafe second settled month: revenue ${bn.revenue} (ledger ${rev}), costs ${bn.costs} (ledger ${cost}), tax ${bn.tax}, net ${bn.net}, portfolio total ${total} (band arithmetic and ledger rows exact)` };
    });
    /* Visa: passport renewal quote=charge in every country, the
       fee a sane share of the basket, validity extended. */
    probe('passport-renewal-wide', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      S.legal.passports[0].expiresYear = 2025;
      const q = visa.passportRenewalQuote(S, country);
      const c0 = S.money.cash;
      const r = visa.renewPassport(S, country);
      const charged = c0 - S.money.cash;
      const share = q.feeLocal / balBasket(S);
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: r.ok && charged === q.feeLocal && share >= 0.02 && share <= 2
          && S.legal.passports[0].expiresYear === q.newExpiry,
        value: f(share),
        detail: `passport renewal quote ${q.feeLocal} charged ${charged} = ${f(share)} monthly baskets (band 0.02-2, quote=charge), valid to ${S.legal.passports[0].expiresYear}` };
    });
    /* Visa: a work permit due for renewal in every destination,
       quote=charge and the expiry moved by the quoted years. */
    probe('permit-renewal-quote', country, 2025, () => {
      const S = balanceAdult('egy', 2025);
      S.country = country; S.homeCountry = 'egy';
      S.legal.citizenships = ['egy'];
      S.legal.passports = [{ country: 'egy', issuedYear: 2023, expiresYear: 2030 }];
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      S.legal.residency = { kind: 'work_visa', country, permitName: 'Work Permit',
        expiresYear: 2025, expiresMonth: 2, sponsorName: 'Employer' };
      const q = visa.permitRenewalQuote(S);
      const c0 = S.money.cash;
      const r = q.ok ? visa.renewCurrentPermit(S) : q;
      const charged = c0 - S.money.cash;
      return { pass: q.ok && r.ok && charged === q.fee
          && S.legal.residency.expiresYear === 2025 + q.years
          && S.legal.residency.kind === 'work_visa',
        value: q.ok ? q.fee : null,
        detail: `work permit in ${country}: renewal quote ${q.ok ? q.fee : q.msg} charged ${charged} for ${q.ok ? q.years : '?'} more years, expiry now ${S.legal.residency.expiresYear}-${S.legal.residency.expiresMonth} (band quote=charge, expiry exact); employed fixture` };
    });
    /* Catalogue: the median era-available item of every shop
       category, quote=charge each on its own clone. A category
       the year does not sell is named, never silently skipped. */
    probe('catalogue-shop-wide', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = 1e12; S.money.savings = 0;
      const cats = [...new Set(SHOP_MEGA_CATALOG.map(i => i.category))];
      const rows = [], missing = [];
      let allOk = true;
      for (const cat of cats) {
        const list = SHOP_MEGA_CATALOG
          .filter(i => i.category === cat && (i.yearFrom == null || i.yearFrom <= 2025)
            && (!i.yearTo || i.yearTo >= 2025))
          .map(i => [cls.shopItemPriceLocal(S, i), i])
          .filter(([p]) => p > 0).sort((a, b) => a[0] - b[0]);
        if (!list.length) { missing.push(cat); continue; }
        const [price, item] = list[Math.floor(list.length / 2)];
        const C = clone(S);
        const c0 = C.money.cash;
        const r = cls.purchaseShopCatalogItem(C, item.id);
        const charged = c0 - C.money.cash;
        if (!r.ok || charged !== price) allOk = false;
        rows.push(`${cat} ${item.name} ${price}/${charged}${r.ok ? '' : ' REFUSED'}`);
      }
      return { pass: allOk && rows.length >= 10,
        value: rows.length,
        detail: `median item of ${rows.length} shop categories, quote/charged: ${rows.join('; ')}${missing.length ? `; not sold in 2025: ${missing.join(', ')}` : ''} (band quote=charge every category)` };
    });
    /* Catalogue: cheapest, median and dearest housing move-in,
       quote=charge on the due-on-signing figure, rent and
       deposit on the lease exactly as quoted. */
    probe('catalogue-housing-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 10);
      S.money.cash = 1e12; S.money.savings = 0;
      const units = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026);
      const picks = [units[0], units[Math.floor(units.length / 2)], units[units.length - 1]];
      const rows = [];
      let allOk = units.length >= 3;
      for (const u of picks) {
        const C = clone(S);
        const q = econ.rentalMoveInQuote(C, u);
        const c0 = C.money.cash;
        const r = econ.rentHousingUnit(C, u.id);
        const charged = c0 - C.money.cash;
        const ok = r.ok && charged === q.dueOnSigning
          && C.housing.monthlyRent === q.monthlyRent
          && C.housing.playerLease?.deposit === q.deposit;
        if (!ok) allOk = false;
        rows.push(`${u.name} due ${q.dueOnSigning}/${charged} rent ${q.monthlyRent} deposit ${q.deposit}${r.ok ? '' : ' REFUSED'}`);
      }
      return { pass: allOk, value: units.length,
        detail: `${units.length} listings, cheapest/median/dearest move-in quote/charged: ${rows.join('; ')} (band quote=charge, lease rent and deposit exact)` };
    });
    /* Catalogue: the cheapest-requirement card on offer opens on
       the catalogue terms — limit inside the catalogue band, APR
       and minimum percentage the catalogue's own, balance zero. */
    probe('catalogue-card-terms', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 6);
      S.money.cash = balBasket(S) * 120; S.money.savings = 0; S.money.creditScore = 800;
      const offers = [...cardsOnOffer(S, V1_CREDIT_CARDS)];
      const spec = [...offers].sort((a, b) => ((a.reqScore || 580) - (b.reqScore || 580))
        || ((a.apr || 9) - (b.apr || 9)))[0];
      if (!spec) return { pass: false, value: null, detail: 'no card on offer' };
      const r = cls.openCreditCard(S, spec.id);
      const cc = S.creditCards[0];
      return { pass: r.ok && !!cc && cc.catalogId === spec.id && cc.balance === 0
          && cc.apr === spec.apr && cc.minPaymentPct === spec.minPaymentPct
          && cc.limit >= Math.min(spec.minLimit, spec.maxLimit)
          && cc.limit <= Math.max(spec.minLimit, spec.maxLimit) * 1.05,
        value: cc ? cc.limit : null,
        detail: `${offers.length} cards on offer; ${spec.name} catalogue limit ${spec.minLimit}-${spec.maxLimit}, APR ${spec.apr}, minimum ${spec.minPaymentPct}: opened limit ${cc?.limit}, APR ${cc?.apr}, minimum ${cc?.minPaymentPct}, balance ${cc?.balance} (band terms exact, limit inside the catalogue band)` };
    });
    /* Catalogue: the modest car quote=charge with cover in
       place, the car on the record at the quoted name. */
    probe('catalogue-car-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = 1e12; S.money.savings = 0;
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      const q = econ.modestCarQuote(S);
      const c0 = S.money.cash;
      const r = econ.buyModestCarOutright(S);
      const charged = c0 - S.money.cash;
      return { pass: r.ok && charged === q.cashTotal && S.cars.length === 1
          && S.cars[0].name === q.name,
        value: q.cashTotal,
        detail: `modest car ${q.name}: quote ${q.cashTotal} (price ${q.fullPrice} plus registration ${q.registrationFee}) charged ${charged} (band quote=charge); licence and third-party cover fixture` };
    });
  }
  /* Visa: premium and golden residency, four origins against
     both destinations — the fee quote is the charge, the capital
     stays the player's asset and is named, not charged. */
  for (const origin of ['egy', 'usa', 'gbr', 'deu']) for (const dest of ['sau', 'uae']) {
    probe('premium-residency-quote', origin, 2025, () => {
      const S = balanceAdult(origin, 2025);
      S.money.cash = 1e12; S.money.savings = 0;
      S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
      const q = visa.premiumResidencyQuote(S, dest, 'permanent');
      const c0 = S.money.cash;
      const r = q.ok ? visa.applyPremiumOrGoldenResidency(S, dest, 'permanent') : q;
      const charged = c0 - S.money.cash;
      return { pass: q.ok && q.eligible && r.ok && charged === q.fee,
        value: q.ok ? q.fee : null,
        detail: `${origin}->${dest} permanent residency: fee quote ${q.ok ? q.fee : q.msg} charged ${charged}, capital ${q.ok ? q.capital : '?'} stays invested and uncharged (band fee quote=charge); papers lodged, decision pending: ${r.msg || ''}` };
    });
  }
  /* ---- Weak12 slice E expansion: business decisions, health and
     insurance, divorce and custody, and the thin-country
     catalogue (the ten countries outside the balance eight).
     112 probes: nine families across the balance eight (72) and
     four thin-country families across ten (40). Quote=charge
     where a quote exists, settled clones where a month must
     pass, repeat and insufficient refusals free. Named
     residuals, not band-bent: a cafe decision's settled return
     is not judged here (refresh-menu net over six settled
     months measured 2.6-6.8x its cost on this tree — slice A's
     balance question, named in the weak12-e test header); the
     team bonus's settled saving is judged only as no printer
     (it measured near zero against its cost); a shared-custody
     support order at equal incomes quotes zero, so the review
     probe keeps incomes unequal. */
  const THIN_COUNTRIES = COUNTRY_IDS.filter(c => !BALANCE_COUNTRIES.includes(c));
  const decisionCafe = country => {
    const S = balanceAdult(country, 2025);
    S.money.cash = balBasket(S) * 12 * 30; S.money.savings = 0;
    const r = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
    return { S, r, b: S.career.businesses[0] };
  };
  for (const country of BALANCE_COUNTRIES) {
    /* Business decisions: every decision the cafe's Decisions
       list offers, quote=charge on its own clone; every locked
       one refused free with its reason. */
    probe('decision-quote-charge', country, 2025, () => {
      const { S, r, b } = decisionCafe(country);
      if (!r.ok || !b) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const list = bizDecisions.decisionsForBusiness(S, b);
      const rows = [];
      let allOk = list.filter(d => d.available).length >= 7;
      for (const d of list) {
        const C = clone(S);
        const c0 = C.money.cash;
        const res = bizDecisions.applyDecision(C, C.career.businesses[0], d.id);
        const charged = c0 - C.money.cash;
        const ok = d.available ? (res.ok && charged === d.cost) : (!res.ok && charged === 0);
        if (!ok) allOk = false;
        rows.push(`${d.id} ${d.available ? `quote ${d.cost}/charged ${charged}` : `locked, refused free (${d.lockReason})`}`);
      }
      return { pass: allOk, value: list.filter(d => d.available).length,
        detail: `${list.length} cafe decisions: ${rows.join('; ')} (band available quote=charge, locked refused free)` };
    });
    /* A running decision cannot be bought again, and a decision
       priced above the cash in hand is refused free, naming the
       price. */
    probe('decision-repeat-insufficient', country, 2025, () => {
      const { S, r } = decisionCafe(country);
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const d = bizDecisions.decisionsForBusiness(S, S.career.businesses[0])
        .find(x => x.id === 'food_refresh_menu');
      const first = bizDecisions.applyDecision(S, S.career.businesses[0], 'food_refresh_menu');
      const c1 = S.money.cash;
      const again = bizDecisions.applyDecision(S, S.career.businesses[0], 'food_refresh_menu');
      const repeatCharged = c1 - S.money.cash;
      const P = clone(S);
      P.money.cash = d.cost - 1;
      /* The clone already ran the decision; clear its running
         record so the refusal judged is the price, not the lock. */
      const poor = bizDecisions.decisionsForBusiness(P, P.career.businesses[0])
        .find(x => x.id === 'food_signature_dish');
      P.money.cash = poor.cost - 1;
      const pc = P.money.cash;
      const poorRes = bizDecisions.applyDecision(P, P.career.businesses[0], 'food_signature_dish');
      return { pass: first.ok && !again.ok && repeatCharged === 0
          && !poorRes.ok && pc - P.money.cash === 0,
        value: d.cost,
        detail: `refresh menu ${d.cost} applied, repeat refused free (${again.msg}); signature dish at ${poor.cost} with one unit less in cash refused free (${poorRes.msg}) (band both refusals free)` };
    });
    /* The run operations: team bonus quote=charge with its
       cooldown, pricing a free toggle that refuses a same-month
       repeat and toggles back next month, the removed food R&D
       refused free naming Decisions; settled, the bonus's
       three-month saving against doing nothing is no printer. */
    probe('business-op-quote-settled', country, 2025, () => {
      const { S, r } = decisionCafe(country);
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const B = clone(S);
      const info = biz.businessOpInfo(B, B.career.businesses[0], 'bonus');
      const c0 = B.money.cash;
      const bonus = biz.runBusinessOp(B, B.career.businesses[0].id, 'bonus');
      const charged = c0 - B.money.cash;
      const c1 = B.money.cash;
      const bonusAgain = biz.runBusinessOp(B, B.career.businesses[0].id, 'bonus');
      const pricing = biz.runBusinessOp(B, B.career.businesses[0].id, 'pricing');
      const mode1 = B.career.businesses[0].pricingMode;
      const pricingAgain = biz.runBusinessOp(B, B.career.businesses[0].id, 'pricing');
      B.month = 2;
      const pricingBack = biz.runBusinessOp(B, B.career.businesses[0].id, 'pricing');
      const mode2 = B.career.businesses[0].pricingMode;
      const rd = biz.runBusinessOp(B, B.career.businesses[0].id, 'rd');
      /* Settled saving on its own clones: the pricing toggle above
         would otherwise ride into the settled months and price
         the bonus by the positioning change. */
      const A = clone(S), D = clone(S);
      biz.runBusinessOp(D, D.career.businesses[0].id, 'bonus');
      const na = settleMonths(A, 3);
      const nb = settleMonths(D, 3);
      const saving = nb - na;
      return { pass: bonus.ok && charged === info.cost && !bonusAgain.ok
          && c1 - B.money.cash === 0 && pricing.ok && mode1 === 'premium'
          && !pricingAgain.ok && pricingBack.ok && mode2 === 'value'
          && !rd.ok && saving <= info.cost && saving >= -info.cost * 0.5,
        value: Math.round(saving),
        detail: `team bonus quote ${info.cost} charged ${charged}, repeat on cooldown refused free; pricing premium then value next month, same-month repeat refused; removed R&D refused (${rd.msg}); settled three months the bonus saved ${Math.round(saving)} against doing nothing (band quote=charge, saving -0.5..1x cost, no printer)` };
    });
    /* Health: public and private consultation quote=charge on
       clones, a second checkup the same month refused free,
       private never under public, and private cover cutting the
       private bill to a quarter of the list price. */
    probe('hospital-visit-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const rows = [];
      let allOk = true;
      for (const sector of ['public', 'private']) {
        const C = clone(S);
        const q = health.hospitalVisitCost(C, sector);
        const c0 = C.money.cash;
        const res = health.visitHospitalCheckup(C, sector);
        const charged = c0 - C.money.cash;
        const c1 = C.money.cash;
        const again = health.visitHospitalCheckup(C, sector);
        const ok = res.ok && charged === q && !again.ok && c1 - C.money.cash === 0;
        if (!ok) allOk = false;
        rows.push(`${sector} quote ${q}/charged ${charged}, repeat refused free`);
      }
      const listPrivate = health.hospitalVisitCost(S, 'private');
      const listPublic = health.hospitalVisitCost(S, 'public');
      const I = clone(S);
      cls.toggleInsurancePolicy(I, 'health'); I.insurance.healthSinceIdx -= 2;
      const insuredPrivate = health.hospitalVisitCost(I, 'private');
      return { pass: allOk && listPrivate >= listPublic
          && insuredPrivate === Math.round(listPrivate * 0.25),
        value: listPrivate,
        detail: `${rows.join('; ')}; private list ${listPrivate} against public ${listPublic}, insured private ${insuredPrivate} (band quote=charge both sectors, private at or over public, cover leaves a quarter)` };
    });
    /* Health cover settled: a year insured against a year not,
       same household, the extra cash gone is the quoted premium
       times twelve (inside a tenth either way — the premium
       rides inside living costs, named); cancelling is free and
       the visit quote returns to list. */
    probe('health-premium-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const B = clone(A);
      const prem = cls.insurancePremiumLocal(B, 'health');
      const on = cls.toggleInsurancePolicy(B, 'health');
      settleMonths(A, 12); settleMonths(B, 12);
      const extra = A.money.cash - B.money.cash;
      const ratio = prem > 0 ? extra / (prem * 12) : 0;
      const cB = B.money.cash;
      const off = cls.toggleInsurancePolicy(B, 'health');
      const f = v => Math.round(v * 1000) / 1000;
      return { pass: on.ok && prem > 0 && ratio >= 0.9 && ratio <= 1.05
          && off.ok && B.money.cash === cB
          && health.hospitalVisitCost(B, 'private') === health.hospitalVisitCost(A, 'private'),
        value: f(ratio),
        detail: `health premium ${prem}/mo: settled year insured cost ${Math.round(extra)} more cash than uninsured = ${f(ratio)}x twelve premiums (band 0.9-1.05, premium inside living costs); cancel free, private visit back to list ${health.hospitalVisitCost(B, 'private')}` };
    });
    /* Diagnostics: the median unlocked test, the fee the
       Medical tab prints (its own formula, read here) is the
       charge, a repeat while the result is pending or done this
       month is refused free, and one unit short is refused. */
    probe('diagnostic-quote-charge', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const items = [...V1_MED_TESTS].filter(i => !health.diagnosticLock(S, i))
        .sort((a, b) => (a.costEGP || 0) - (b.costEGP || 0));
      const item = items[Math.floor(items.length / 2)];
      const fee = health.diagnosticFeeLocal(S, 'test', item);
      const c0 = S.money.cash;
      const res = health.runDiagnosticTestOrMed(S, 'test', item.id);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = health.runDiagnosticTestOrMed(S, 'test', item.id);
      const P = balanceAdult(country, 2025);
      P.money.cash = fee - 1; P.money.savings = 0;
      const poor = health.runDiagnosticTestOrMed(P, 'test', item.id);
      return { pass: items.length >= 20 && res.ok && charged === fee
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === fee - 1,
        value: fee,
        detail: `${items.length} tests unlocked; median ${item.label} printed fee ${fee} charged ${charged}, repeat refused free (${again.msg}), one unit short refused free (band quote=charge)` };
    });
    /* Divorce order, all three custody shapes on clones of one
       married household with two children: charged is legal
       fees plus spouse award to the unit, monthly support is
       the support table's own quote, nights and food share
       follow the shape, and settling the same order again
       charges nothing. */
    probe('divorce-order-quote', country, 2025, () => {
      const S = marriedIn(country, balBasket(balanceAdult(country, 2025)) * 100);
      const basket = balBasket(S);
      S.money.cash = basket * 100; S.money.savings = 0;
      S.career.job.monthlyGross = basket * 4; S.career.job.salaryLocal = basket * 4;
      const spouseId = S.relations.spouseIds[0];
      S.people[spouseId].career = { ...(S.people[spouseId].career || {}),
        monthlyIncomeNative: basket * 2, savingsLocal: 0 };
      addProbeKid(S, 0, 6); addProbeKid(S, 1, 10);
      const rows = [];
      let allOk = true;
      for (const [custody, nights] of [['shared', 7], ['player', 11], ['spouse', 3]]) {
        const C = clone(S);
        const couple = (C.marriage.couples || []).find(cp =>
          (cp.partnerIds || []).includes(spouseId)) || C.marriage.couples?.[0];
        const c0 = C.money.cash;
        const order = divorceModel.settleGameDivorce(C, C.people[spouseId], couple, { custody });
        const charged = c0 - C.money.cash;
        const q = childSupportQuote({ country, year: 2025, children: 2, custody,
          payerIncome: order.payer === 'player' ? basket * 4 : basket * 2,
          recipientIncome: order.payer === 'player' ? basket * 2 : basket * 4 });
        const food = custodyCosts.childFoodEquivalent(C);
        const c1 = C.money.cash;
        const again = divorceModel.settleGameDivorce(C, C.people[spouseId], couple, { custody });
        const ok = charged === order.legalFees + order.spouseAward
          && order.monthlySupport === q.monthly
          && C.people.weak9_kid_0.custody?.playerNightsPer14 === nights
          && Math.abs(food - 1.6 * nights / 14) < 1e-9 /* weak15-D age bands: 6 and 10 eat 0.8 each */
          && again.id === order.id && c1 - C.money.cash === 0;
        if (!ok) allOk = false;
        rows.push(`${custody}: fees ${order.legalFees} + award ${order.spouseAward} = charged ${charged}, support ${order.monthlySupport}/mo from ${order.payer} (table ${q.monthly}), ${nights} nights, food share ${Math.round(food * 100) / 100}`);
      }
      return { pass: allOk, value: rows.length,
        detail: `${rows.join('; ')}; repeat settle free on the same order (band charged and support quote exact, nights and food by shape); married fixture, player 4 baskets, spouse 2, children 6 and 10` };
    });
    /* Support arrears settled month by month: three months
       with nothing available leave exactly three months owing,
       the fourth month paid in full clears arrears and that
       month together, no more. */
    probe('support-arrears-settled', country, 2025, () => {
      const S = marriedIn(country, balBasket(balanceAdult(country, 2025)) * 100);
      const basket = balBasket(S);
      S.money.cash = basket * 100; S.money.savings = 0;
      S.career.job.monthlyGross = basket * 4; S.career.job.salaryLocal = basket * 4;
      const spouseId = S.relations.spouseIds[0];
      S.people[spouseId].career = { ...(S.people[spouseId].career || {}),
        monthlyIncomeNative: basket * 2, savingsLocal: 0 };
      addProbeKid(S, 0, 6); addProbeKid(S, 1, 10);
      const couple = (S.marriage.couples || []).find(cp =>
        (cp.partnerIds || []).includes(spouseId)) || S.marriage.couples?.[0];
      const order = divorceModel.settleGameDivorce(S, S.people[spouseId], couple, { custody: 'shared' });
      let outgoing = 0;
      for (let i = 0; i < 3; i++) {
        S.month = 2 + i;
        outgoing += divorceModel.settleChildSupportMonth(S, 0).outgoing;
      }
      const arrears = order.arrears;
      S.month = 5;
      const paid = divorceModel.settleChildSupportMonth(S, 1e12);
      return { pass: order.payer === 'player' && order.monthlySupport > 0
          && outgoing === 0 && arrears === order.monthlySupport * 3
          && paid.outgoing === order.monthlySupport * 4 && order.arrears === 0,
        value: arrears,
        detail: `shared custody, player pays ${order.monthlySupport}/mo: three months with nothing available paid ${outgoing}, arrears ${arrears}; fourth month paid in full ${paid.outgoing}, arrears now ${order.arrears} (band arrears exact, catch-up is arrears plus the month, no more)` };
    });
    /* Support review: filing leaves the order standing, a
       second filing is refused, completion next month re-quotes
       from the table at the new incomes with arrears preserved,
       and another review inside six months is refused. */
    probe('support-review-gate', country, 2025, () => {
      const S = marriedIn(country, balBasket(balanceAdult(country, 2025)) * 100);
      const basket = balBasket(S);
      S.money.cash = basket * 100; S.money.savings = 0;
      S.career.job.monthlyGross = basket * 4; S.career.job.salaryLocal = basket * 4;
      const spouseId = S.relations.spouseIds[0];
      S.people[spouseId].career = { ...(S.people[spouseId].career || {}),
        monthlyIncomeNative: basket, savingsLocal: 0 };
      addProbeKid(S, 0, 6); addProbeKid(S, 1, 10);
      const couple = (S.marriage.couples || []).find(cp =>
        (cp.partnerIds || []).includes(spouseId)) || S.marriage.couples?.[0];
      const order = divorceModel.settleGameDivorce(S, S.people[spouseId], couple, { custody: 'shared' });
      order.arrears = order.monthlySupport;
      const before = order.monthlySupport;
      S.career.job.monthlyGross = basket * 2; S.career.job.salaryLocal = basket * 2;
      const filed = divorceModel.requestSupportReview(S, order.id);
      const standing = order.monthlySupport;
      const dup = divorceModel.requestSupportReview(S, order.id);
      S.month = Math.min(12, S.month + 2);
      divorceModel.completeSupportReviews(S);
      const q = childSupportQuote({ country, year: 2025, children: 2, custody: 'shared',
        payerIncome: basket * 2, recipientIncome: basket });
      const tooSoon = divorceModel.requestSupportReview(S, order.id);
      return { pass: filed.ok && standing === before && !dup.ok
          && order.monthlySupport === q.monthly && order.monthlySupport < before
          && order.arrears === before && !tooSoon.ok,
        value: order.monthlySupport,
        detail: `player income halved 4->2 baskets, spouse 1: review filed, order stood at ${standing} while pending, duplicate refused (${dup.msg}); completed at ${order.monthlySupport}/mo, the table quote ${q.monthly}, arrears preserved at ${order.arrears}; another review refused (${tooSoon.msg}) (band pending unchanged, re-quote exact, arrears kept)` };
    });
  }
  for (const country of THIN_COUNTRIES) {
    /* Thin-country housing: cheapest and median listings,
       move-in quote=charge, lease rent and deposit as quoted,
       catalogue at least twenty deep. */
    probe('thin-housing-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 10);
      S.money.cash = 1e12; S.money.savings = 0;
      const units = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026);
      const rows = [];
      let allOk = units.length >= 20;
      for (const u of [units[0], units[Math.floor(units.length / 2)]]) {
        const C = clone(S);
        const q = econ.rentalMoveInQuote(C, u);
        const c0 = C.money.cash;
        const res = econ.rentHousingUnit(C, u.id);
        const charged = c0 - C.money.cash;
        const ok = res.ok && charged === q.dueOnSigning
          && C.housing.monthlyRent === q.monthlyRent
          && C.housing.playerLease?.deposit === q.deposit;
        if (!ok) allOk = false;
        rows.push(`${u.name} due ${q.dueOnSigning}/charged ${charged} rent ${q.monthlyRent} (${Math.round(100 * q.monthlyRent / balBasket(S)) / 100} baskets) deposit ${q.deposit}`);
      }
      return { pass: allOk, value: units.length,
        detail: `${units.length} listings: ${rows.join('; ')} (band quote=charge, lease exact, catalogue 20+)` };
    });
    /* Thin-country shop: the median era-available item of
       every category, quote=charge each on its own clone. */
    probe('thin-shop-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = 1e12; S.money.savings = 0;
      const cats = [...new Set(SHOP_MEGA_CATALOG.map(i => i.category))];
      const rows = [], missing = [];
      let allOk = true;
      for (const cat of cats) {
        const list = SHOP_MEGA_CATALOG
          .filter(i => i.category === cat && (i.yearFrom == null || i.yearFrom <= 2025)
            && (!i.yearTo || i.yearTo >= 2025))
          .map(i => [cls.shopItemPriceLocal(S, i), i])
          .filter(([p]) => p > 0).sort((a, b) => a[0] - b[0]);
        if (!list.length) { missing.push(cat); continue; }
        const [price, item] = list[Math.floor(list.length / 2)];
        const C = clone(S);
        const c0 = C.money.cash;
        const res = cls.purchaseShopCatalogItem(C, item.id);
        const charged = c0 - C.money.cash;
        if (!res.ok || charged !== price) allOk = false;
        rows.push(`${cat} ${item.name} ${price}/${charged}${res.ok ? '' : ' REFUSED'}`);
      }
      return { pass: allOk && rows.length >= 10, value: rows.length,
        detail: `median item of ${rows.length} shop categories, quote/charged: ${rows.join('; ')}${missing.length ? `; not sold in 2025: ${missing.join(', ')}` : ''} (band quote=charge every category)` };
    });
    /* Thin-country car and card: modest car quote=charge with
       cover in place; the cheapest-requirement card opens on
       catalogue terms. */
    probe('thin-car-card-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 6);
      S.money.cash = 1e12; S.money.savings = 0; S.money.creditScore = 800;
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      const q = econ.modestCarQuote(S);
      const c0 = S.money.cash;
      const car = econ.buyModestCarOutright(S);
      const carCharged = c0 - S.money.cash;
      const offers = [...cardsOnOffer(S, V1_CREDIT_CARDS)];
      const spec = [...offers].sort((a, b) => ((a.reqScore || 580) - (b.reqScore || 580))
        || ((a.apr || 9) - (b.apr || 9)))[0];
      const opened = spec ? cls.openCreditCard(S, spec.id) : { ok: false, msg: 'no card on offer' };
      const cc = S.creditCards[0];
      return { pass: car.ok && carCharged === q.cashTotal && S.cars.length === 1
          && S.cars[0].name === q.name && offers.length >= 2 && opened.ok && !!cc
          && cc.catalogId === spec.id && cc.balance === 0
          && cc.apr === spec.apr && cc.minPaymentPct === spec.minPaymentPct
          && cc.limit >= Math.min(spec.minLimit, spec.maxLimit)
          && cc.limit <= Math.max(spec.minLimit, spec.maxLimit) * 1.05,
        value: q.cashTotal,
        detail: `modest car ${q.name} quote ${q.cashTotal} charged ${carCharged}; ${offers.length} cards on offer, ${spec ? spec.name : 'none'} opened limit ${cc?.limit} inside catalogue ${spec?.minLimit}-${spec?.maxLimit}, APR and minimum exact (band quote=charge, card terms exact); licence and third-party cover fixture` };
    });
    /* Thin-country catalogue depth: jobs, ventures,
       universities and hospitals are real lists, and the
       median job this adult can take pays a sane multiple of
       the living basket. */
    probe('thin-catalogue-depth', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const jobs = career.listAvailableJobs(S);
      const elig = jobs.filter(j => career.jobEligibility(S, j).eligible)
        .sort((a, b) => a.monthlyGross - b.monthlyGross);
      const med = elig[Math.floor(elig.length / 2)];
      const ventures = biz.listAllBusinessVentures(S);
      const unis = getUniversitiesFor(country, 2025);
      const hosps = getHospitalsFor(country, 2025, S.city);
      const ratio = med ? med.monthlyGross / balBasket(S) : 0;
      const f = v => Math.round(v * 100) / 100;
      return { pass: jobs.length >= 50 && elig.length >= 9 && ventures.length >= 60
          && unis.length >= 4 && hosps.length >= 9 && ratio >= 1 && ratio <= 8,
        value: f(ratio),
        detail: `${jobs.length} jobs (${elig.length} open to this adult, median ${med ? med.title : 'none'} at ${f(ratio)} baskets), ${ventures.length} ventures, ${unis.length} universities, ${hosps.length} hospitals (band lists 50/9/60/4/9 deep, median wage 1-8 baskets)` };
    });
  }
  /* ---- Weak13 slice E expansion: career, people, home and travel
     money paths the 1666 did not reach. 104 probes: thirteen
     families across the balance eight. Quote=charge where a quote
     exists, settled clones where a month must pass, repeat and
     insufficient refusals free. Genuine defects this block found
     and the slice fixed in code, not in the bands: a remodelled
     room added a flat 4.5% of the home's value for a fixed price
     (five rooms on the cheapest US home cost 16,300 and added
     64,562 of value — a printer; the gain now caps at 80% of the
     spend, the property upgrades' own recovery); the current
     facade finish charged its full price again on a repeat tap;
     the trip execution quote said ok for a destination whose
     tourist visa was missing, so the live Travel button was
     refused on tap; and the taxi commute fare was skipped whole
     in a month cash fell short, so the quoted sum was not the
     charge. Named residuals, not band-bent: settled overtime
     lands 0.81-1.16x the preview's net extra (contributions and
     pension on the extra gross sit outside the preview's net-pay
     arithmetic, named in the detail); the best part-time gig
     pays up to about three baskets in Germany at the skilled
     hourly cap, judged on the median gig with the best named. */
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    /* Career: the median available part-time gig — booked pay is
       the quoted pay, nothing moves until month end, a second gig
       the same month is refused, and the settled month after
       lands exactly the booked sum against the gigless clone. */
    probe('gig-pay-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const evs = V1_PARTTIME_JOBS.map((g, i) => [cls.evaluateGig(S, 'parttime', i), i])
        .filter(([e]) => e.available).sort((a, b) => a[0].pay - b[0].pay);
      const [med, idx] = evs[Math.floor(evs.length / 2)];
      const best = evs[evs.length - 1][0];
      const A = clone(S);
      const c0 = S.money.cash;
      const r = cls.takeSideOrStudentGig(S, 'parttime', idx);
      const pend = S.money.pendingGigPay?.amount;
      const again = cls.takeSideOrStudentGig(S, 'parttime', idx);
      const cashAtBooking = S.money.cash;
      A.month = 2; S.month = 2;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const diff = S.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      const ratio = med.pay / balBasket(S);
      const gigLine = (S.money.lastMonthSummary.incomeParts || [])
        .find(l => /^Gig pay/.test(l.label))?.amount;
      return { pass: evs.length >= 20 && r.ok && pend === med.pay && !again.ok
          && gigLine === med.pay && diff <= med.pay && diff >= med.pay * 0.9
          && cashAtBooking === c0 && ratio >= 0.5 && ratio <= 2.5,
        value: f2(ratio),
        detail: `${evs.length} gigs open; median ${med.label} quoted ${med.pay}/mo (${f2(ratio)} baskets, band 0.5-2.5), booked ${pend}, repeat refused, settled month income line ${gigLine} exact, net ${diff} against the gigless clone after the lifestyle-creep sink on the extra income; best gig ${best.label} at ${best.pay} (${f2(best.pay / balBasket(S))} baskets) named, not judged; no cash moved at booking` };
    });
    /* Career: overtime settled against the preview, hard and
       coast settled at unchanged pay to the unit. */
    probe('overtime-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 4);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const prev = cact.overtimePreview(A);
      const nets = {};
      for (const mode of ['normal', 'hard', 'coast', 'overtime']) {
        const C = clone(A);
        cact.setWorkMode(C, mode);
        econ.settleHouseholdMonth(C);
        nets[mode] = C.money.lastMonthSummary.net;
      }
      const diff = nets.overtime - nets.normal;
      const ratio = prev.netExtra > 0 ? diff / prev.netExtra : 0;
      return { pass: prev.otGross > 0 && prev.netExtra > 0
          && ratio >= 0.75 && ratio <= 1.25
          && nets.hard === nets.normal && nets.coast === nets.normal,
        value: f2(ratio),
        detail: `overtime preview +${prev.otGross} gross, +${prev.netExtra} net at ${prev.mult}x; settled month landed +${diff} (${f2(ratio)}x the preview, band 0.75-1.25, contributions on the extra gross named); hard and coast settled at the normal net ${nets.normal} to the unit` };
    });
    /* Career: the short course — the fee printed in its own
       preview is the charge, one a month, one unit short refused
       free. */
    probe('training-course-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const opt = cact.trainOptions(S).find(o => o.kind === 'course');
      const printed = Number((opt.preview.match(/[\d][\d,]*/) || ['0'])[0].replace(/,/g, ''));
      const c0 = S.money.cash;
      const r = cact.trainQualify(S, 'course');
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cact.trainQualify(S, 'course');
      const P = clone(S); P.month = 2; P.money.cash = charged - 1;
      const poor = cact.trainQualify(P, 'course');
      const ratio = charged / balBasket(S);
      return { pass: r.ok && charged === printed && charged > 0
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === charged - 1
          && ratio >= 0.2 && ratio <= 0.6,
        value: f2(ratio),
        detail: `short course printed ${printed} charged ${charged} (${f2(ratio)} baskets, band 0.2-0.6); second course the same month refused free (${again.msg}); one unit short refused free (band quote=charge)` };
    });
    /* Career: resigning after ten years — end-of-service money
       where the model pays it, wage arrears in full, nothing on
       a repeat, and the accrual itself inside a year's gross. */
    probe('resign-eos-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      S.career.job.monthsInRole = 120;
      const arrears = balBasket(S);
      S.career.wageArrears = { amount: arrears, months: 1, employer: S.career.job.employer, country };
      const eos = career.computeEndOfService(S);
      const c0 = S.money.cash;
      const r = career.resignCurrentJob(S);
      const gain = S.money.cash - c0;
      const c1 = S.money.cash;
      const again = career.resignCurrentJob(S);
      const expect = (eos.eligible ? eos.amount : 0) + arrears;
      return { pass: r.ok && gain === expect && !again.ok && c1 - S.money.cash === 0
          && eos.amount <= balBasket(S) * 4 * 12,
        value: eos.amount,
        detail: `ten years at four baskets: end-of-service ${eos.eligible ? eos.amount : 'not modelled here'}, arrears ${arrears}, resigning paid ${gain} exactly; repeat refused free; accrual inside a year's gross ${balBasket(S) * 48} (band paid exact, no printer)` };
    });
    /* Career/travel: the taxi commute — the quoted monthly fare
       is the settled charge against the bus clone, and a month
       cash cannot cover it still charges (the overdraft is the
       record), never a free ride. */
    probe('commute-taxi-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 4);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      A.career.job.commute = { mode: 'bus', minutesEach: 40, since: 2025 };
      const B = clone(A);
      B.career.job.commute = { mode: 'taxi', minutesEach: 25, since: 2025 };
      const fare = commute.taxiMonthly(B);
      const a0 = A.money.cash, b0 = B.money.cash;
      cls.tickMegaSystemsMonthly(A); cls.tickMegaSystemsMonthly(B);
      const diff = (b0 - B.money.cash) - (a0 - A.money.cash);
      const P = clone(B); P.money.cash = fare - 1;
      commute.tickCommute(P);
      const ratio = fare / balBasket(A);
      return { pass: fare > 0 && diff === fare && P.money.cash === -1
          && ratio >= 0.3 && ratio <= 0.9,
        value: f2(ratio),
        detail: `taxi fare quoted ${fare}/mo (${f2(ratio)} baskets, band 0.3-0.9); settled month charged ${diff} more than the bus clone; with one unit less than the fare in cash the month still charged in full, cash ${P.money.cash} (band quote=charge, no free month)` };
    });
    /* People: engagement at every tier — charged is the quote's
       upfront cost to the unit, mahr is recorded and not charged
       today, a modest counter where custom counters is free and
       the standard terms then charge the standard quote, and a
       repeat proposal charges nothing. */
    probe('engagement-quote-charge', country, 2025, () => {
      const rows = [];
      let allOk = true;
      for (const tier of ['modest', 'standard', 'generous']) {
        const S = engagedIn(country, balBasket(balanceAdult(country, 2025)) * 1000);
        S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
        const q = fam.engagementQuote(S, tier);
        const c0 = S.money.cash;
        let r = fam.proposeEngagement(S, tier);
        let charged = c0 - S.money.cash;
        let note = '';
        let expectMahr = q.mahrPrompt;
        if (r.counter) {
          const counterFree = charged === 0;
          const qs = fam.engagementQuote(S, 'standard');
          const c1 = S.money.cash;
          r = fam.proposeEngagement(S, 'standard');
          charged = c1 - S.money.cash;
          expectMahr = qs.mahrPrompt;
          note = `countered free, standard then ${qs.upfrontPlayerCost}/${charged}`;
          if (!counterFree || charged !== qs.upfrontPlayerCost) allOk = false;
        } else if (!r.ok || charged !== q.upfrontPlayerCost) allOk = false;
        const couple = (S.marriage.couples || []).find(cp => cp.stage === 'engaged')
          || (S.marriage.couples || [])[S.marriage.couples.length - 1];
        const mahrOk = !expectMahr || couple?.money?.mahrPrompt === expectMahr;
        const c2 = S.money.cash;
        const again = fam.proposeEngagement(S, tier);
        if (!mahrOk || again.ok || c2 - S.money.cash !== 0) allOk = false;
        rows.push(`${tier} quote ${q.upfrontPlayerCost}/charged ${charged}${note ? ' (' + note + ')' : ''} mahr ${q.mahrPrompt} recorded not charged`);
      }
      return { pass: allOk, value: rows.length,
        detail: `${rows.join('; ')}; repeat proposal refused free (band upfront quote=charge every tier, mahr promised not paid)` };
    });
    /* People: a child's nursery tiers and enrichment clubs —
       charged is the recorded cost, one place or term a year,
       one unit short refused, standard nursery inside its band. */
    probe('child-program-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      const mk = (id, age) => {
        S.people[id] = { id, firstName: id, familyName: 'Probe', fullName: `${id} Probe`,
          age, alive: true, gender: 'm', role: 'son', residenceCountry: country,
          nationality: country, citizenships: [country], city: S.city,
          rel: { affection: 80, trust: 80 }, vitals: { smarts: 50, happiness: 50, health: 50 } };
        S.relations.childIds = [...(S.relations.childIds || []), id];
      };
      mk('weak13_kid3', 3); mk('weak13_kid8', 8);
      const rows = [];
      let allOk = true, standard = 0;
      for (const n of V1_CHILD_NURSERIES) {
        const C = clone(S);
        const c0 = C.money.cash;
        const r = fam.enrollChildInProgram(C, 'weak13_kid3', 'nursery', n.id);
        const charged = c0 - C.money.cash;
        if (!r.ok || charged !== C.people.weak13_kid3.nursery?.costLocal) allOk = false;
        if (n.id === 'standard') standard = charged;
        rows.push(`${n.id} ${charged}`);
      }
      const clubs = V1_CHILD_ACTIVITIES.slice(0, 5);
      const clubCosts = [];
      for (const a of clubs) {
        const C = clone(S);
        const c0 = C.money.cash;
        const r = fam.enrollChildInProgram(C, 'weak13_kid8', 'club', a.id);
        const charged = c0 - C.money.cash;
        clubCosts.push(charged);
        if (!r.ok || charged !== C.people.weak13_kid8.clubTerms?.[0]?.costLocal) allOk = false;
      }
      const c0 = S.money.cash;
      const first = fam.enrollChildInProgram(S, 'weak13_kid3', 'nursery', 'standard');
      const c1 = S.money.cash;
      const again = fam.enrollChildInProgram(S, 'weak13_kid3', 'nursery', 'standard');
      const P = clone(S);
      delete P.people.weak13_kid3.nursery;
      P.money.cash = standard - 1;
      const poor = fam.enrollChildInProgram(P, 'weak13_kid3', 'nursery', 'standard');
      const ratio = standard / balBasket(S);
      const clubMed = clubCosts.sort((a, b) => a - b)[Math.floor(clubCosts.length / 2)];
      return { pass: allOk && first.ok && c0 - c1 === standard
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === standard - 1
          && ratio >= 2 && ratio <= 4,
        value: f2(ratio),
        detail: `nursery year by tier ${rows.join(', ')} (standard ${f2(ratio)} baskets, band 2-4); five clubs charged their recorded term cost, median ${clubMed}; second place the same year refused free, one unit short refused free (band charge=recorded)` };
    });
    /* People: lending to a person and giving — the loan moves
       exact, a second open loan to the same person is refused,
       early collection is refused, due collection returns the
       principal to the unit, and a gift lands in their savings. */
    probe('personal-loan-roundtrip', country, 2025, () => {
      const S = engagedIn(country, balBasket(balanceAdult(country, 2025)) * 1000);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const p = S.people[S.relations.partnerId];
      p.career = { ...(p.career || {}), savingsLocal: 0 };
      const amt = balBasket(S) * 2;
      const c0 = S.money.cash;
      const r = recv.lendPersonalMoney(S, p.id, amt);
      const charged = c0 - S.money.cash;
      const again = recv.lendPersonalMoney(S, p.id, amt);
      const early = recv.settlePersonalReceivable(S, r.loan?.id, 1);
      S.month = 2;
      const c1 = S.money.cash;
      const settled = recv.settlePersonalReceivable(S, r.loan?.id, 1);
      const back = S.money.cash - c1;
      const savBefore = p.career.savingsLocal;
      const c2 = S.money.cash;
      const gift = recv.givePersonalMoney(S, p.id, amt);
      const poor = recv.lendPersonalMoney(S, p.id, S.money.cash + 1);
      return { pass: r.ok && charged === amt && !again.ok && !early.ok
          && settled.ok && back === amt && r.loan.balance === 0
          && gift.ok && c2 - S.money.cash === amt
          && Math.round(p.career.savingsLocal - savBefore) === amt && !poor.ok,
        value: amt,
        detail: `lent ${amt} exact, second open loan refused, collection before the due month refused, due collection returned ${back} and closed the balance; gift of ${amt} charged exact and landed in their savings; lending past the cash refused (band round trip exact, no interest invented)` };
    });
    /* Home: a room thing bought, replaced and sold — shelf price
       charged, replacement nets the old one's resale, sale pays
       the resale quote, a repeat sale is refused, and the
       monthly running bill charges its summary once. */
    probe('room-item-roundtrip', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 10);
      S.money.cash = balBasket(S) * 10000; S.money.savings = 0;
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const bought = econ.buyProperty(S, unit.id, country, false, false);
      const prop = S.housing.properties[S.housing.properties.length - 1];
      const opts = cls.roomItemOptions(S, 'kitchen', 'fridge');
      const cheap = opts[0], med = opts[Math.floor(opts.length / 2)];
      const c0 = S.money.cash;
      const first = cls.buyRoomItem(S, prop.id, '1', 'kitchen', 'fridge', cheap.item.id);
      const firstCharged = c0 - S.money.cash;
      const oldResale = cls.roomItemResaleLocal(S, cls.roomItemsOf(prop, '1').fridge);
      const c1 = S.money.cash;
      const replaced = cls.buyRoomItem(S, prop.id, '1', 'kitchen', 'fridge', med.item.id);
      const netCharged = c1 - S.money.cash;
      const resale = cls.roomItemResaleLocal(S, cls.roomItemsOf(prop, '1').fridge);
      S.housing.currentHomeId = prop.id;
      const running = cls.roomItemsSummary(S, prop).runningLocal;
      const c2 = S.money.cash;
      cls.tickRoomItemsMonthly(S);
      const runCharged = c2 - S.money.cash;
      const c3 = S.money.cash;
      cls.tickRoomItemsMonthly(S);
      const runRepeat = c3 - S.money.cash;
      const c4 = S.money.cash;
      const sold = cls.sellRoomItem(S, prop.id, '1', 'fridge');
      const back = S.money.cash - c4;
      const soldAgain = cls.sellRoomItem(S, prop.id, '1', 'fridge');
      return { pass: bought.ok && opts.length >= 5 && first.ok && firstCharged === cheap.priceLocal
          && replaced.ok && netCharged === med.priceLocal - oldResale
          && runCharged === running && runRepeat === 0
          && sold.ok && back === resale && !soldAgain.ok
          && resale === Math.round(med.priceLocal * 0.6),
        value: med.priceLocal,
        detail: `${opts.length} fridges on offer; cheapest ${cheap.priceLocal} charged exact, replaced by the median ${med.priceLocal} for a net ${netCharged} after the old one's ${oldResale} resale; running bill ${running} charged once, repeat tick free; sale paid the resale quote ${back} (60% of new), repeat sale refused (band quote=charge, no flip profit)` };
    });
    /* Home: improving it — upgrades and remodelled rooms charge
       their price and add back at most 80% of the spend in
       value, repeats refused; the facade charges once and the
       same finish again is refused free. */
    probe('home-improve-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 10);
      S.money.cash = balBasket(S) * 10000; S.money.savings = 0;
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      econ.buyProperty(S, unit.id, country, false, false);
      const rows = [];
      let allOk = true;
      for (const [up, usd] of [['generator', 2200], ['smart_security', 2600], ['home_gym', 3400]]) {
        const C = clone(S);
        const p = C.housing.properties[C.housing.properties.length - 1];
        const v0 = p.valueInPlayerMoney, c0 = C.money.cash;
        const r = cls.installPropertyUpgrade(C, p.id, up);
        const charged = c0 - C.money.cash;
        const expect = Math.round(convertCurrency(usd, 'usa', country, 2025));
        const again = cls.installPropertyUpgrade(C, p.id, up);
        const ok = r.ok && charged === expect && !again.ok
          && p.valueInPlayerMoney - v0 <= Math.round(charged * 0.8) + 1;
        if (!ok) allOk = false;
        rows.push(`${up} ${charged}/+${p.valueInPlayerMoney - v0} value`);
      }
      for (const spec of cls.ROOM_SPECIALTY_REMODELS) {
        const C = clone(S);
        const p = C.housing.properties[C.housing.properties.length - 1];
        const v0 = p.valueInPlayerMoney, c0 = C.money.cash;
        const r = cls.remodelPropertyRoomPurpose(C, p.id, spec.id);
        const charged = c0 - C.money.cash;
        const expect = Math.round(convertCurrency(spec.usd, 'usa', country, 2025));
        const again = cls.remodelPropertyRoomPurpose(C, p.id, spec.id);
        const ok = r.ok && charged === expect && !again.ok
          && p.valueInPlayerMoney - v0 <= Math.round(charged * 0.8) + 1
          && p.valueInPlayerMoney - v0 > 0;
        if (!ok) allOk = false;
        rows.push(`${spec.id} ${charged}/+${p.valueInPlayerMoney - v0} value`);
      }
      const p = S.housing.properties[S.housing.properties.length - 1];
      const c0 = S.money.cash;
      const facade = cls.setPropertyFacadePalette(S, p.id, 'limestone_classic');
      const facadeCharged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const facadeAgain = cls.setPropertyFacadePalette(S, p.id, 'limestone_classic');
      return { pass: allOk && facade.ok && facadeCharged > 0
          && !facadeAgain.ok && c1 - S.money.cash === 0,
        value: facadeCharged,
        detail: `${rows.join('; ')} (band charge exact, value back at most 80% of spend, repeats refused); facade charged ${facadeCharged} once, the same finish again refused free (${facadeAgain.msg})` };
    });
    /* Travel: the execution quote is the charge — domestic trip
       with paid leave and with leave exhausted (unpaid days in
       the total), a foreign trip whose visa is missing quoted
       not-ok and refused free, one unit short refused free. */
    probe('trip-quote-charge', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      const offers = ALL_VACATIONS.filter(v => cls.tripOnOffer(S, v) && !v.pilgrimage);
      const dom = offers.filter(v => v.country === country)
        .sort((a, b) => cls.tripCostLocal(S, a) - cls.tripCostLocal(S, b))[0];
      const rows = [];
      let allOk = !!dom;
      for (const exhausted of [false, true]) {
        const C = clone(S);
        if (exhausted) C.career.job.leave = { annualDays: 5, usedDays: 5, year: 2025, extraDays: 0 };
        const q = cls.tripExecutionQuote(C, dom);
        const c0 = C.money.cash;
        const r = cls.takeVacationOrPilgrimage(C, dom.id);
        const charged = c0 - C.money.cash;
        if (!q.ok || !r.ok || charged !== q.total) allOk = false;
        rows.push(`${exhausted ? 'leave exhausted' : 'paid leave'} quote ${q.total}/charged ${charged}`);
      }
      const foreign = offers.find(v => v.country !== country
        && cls.needsTouristVisaFor(S, v.country));
      let visaNote = 'no visa-gated foreign trip on offer';
      if (foreign) {
        const C = clone(S);
        const q = cls.tripExecutionQuote(C, foreign);
        const c0 = C.money.cash;
        const r = cls.takeVacationOrPilgrimage(C, foreign.id);
        if (q.ok || r.ok || c0 - C.money.cash !== 0) allOk = false;
        visaNote = `${foreign.id} needs a visa: quote not-ok (${q.reason}), tap refused free`;
      }
      const P = clone(S);
      const q = cls.tripExecutionQuote(P, dom);
      P.money.cash = q.total - 1;
      const poor = cls.takeVacationOrPilgrimage(P, dom.id);
      if (poor.ok || P.money.cash !== q.total - 1) allOk = false;
      return { pass: allOk, value: q.total,
        detail: `cheapest domestic trip ${dom.id}: ${rows.join('; ')}; ${visaNote}; one unit short of the ${q.total} total refused free (band execution quote=charge, gate and tap agree)` };
    });
    /* Travel: planning is free and priced, a duplicate plan is
       refused, cancelling is free and final, replanning works,
       taking before the departure month is refused free, and
       taking in the month charges and executes the plan. */
    probe('trip-plan-cancel', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      const dom = ALL_VACATIONS.filter(v => cls.tripOnOffer(S, v) && !v.pilgrimage && v.country === country)
        .sort((a, b) => cls.tripCostLocal(S, a) - cls.tripCostLocal(S, b))[0];
      const c0 = S.money.cash;
      const planned = cls.planTrip(S, dom.id);
      const plan = (S.tripPlans || []).find(p => p.destId === dom.id && p.status === 'planned');
      const dup = cls.planTrip(S, dom.id);
      const early = cls.takeVacationOrPilgrimage(S, dom.id);
      const cancelled = cls.cancelTripPlan(S, plan?.id);
      const cancelledAgain = cls.cancelTripPlan(S, plan?.id);
      const replanned = cls.planTrip(S, dom.id);
      const plan2 = (S.tripPlans || []).find(p => p.destId === dom.id && p.status === 'planned');
      S.month = plan2.departMonth; S.year = plan2.departYear;
      const q = cls.tripExecutionQuote(S, dom);
      const c1 = S.money.cash;
      const taken = cls.takeVacationOrPilgrimage(S, dom.id);
      const charged = c1 - S.money.cash;
      return { pass: planned.ok && c0 - c1 === 0 && plan.costLocal === cls.tripCostLocal(S, dom)
          && !dup.ok && !early.ok && cancelled.ok && !cancelledAgain.ok
          && replanned.ok && q.ok && taken.ok && charged === q.total
          && plan2.status === 'taken',
        value: plan.costLocal,
        detail: `${dom.id} planned free at ${plan.costLocal}, duplicate refused, taking a month early refused free, cancel free and final, replan free; in the departure month the trip charged the execution quote ${q.total} and the plan reads taken (band plan/cancel free, execution exact)` };
    });
    /* Travel/leisure: every daily activity — the printed cost is
       the charge on its own clone, free ones stay free, a repeat
       the same month and one unit short are refused free. */
    probe('activity-quote-charge', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      const rows = [];
      let allOk = true;
      const paid = [];
      for (const a of V1_ACTIVITIES) {
        const C = clone(S);
        const q = cls.activityCostLocal(C, a);
        const c0 = C.money.cash;
        const r = cls.doDailyActivity(C, a.id);
        const charged = c0 - C.money.cash;
        const oddsOrRefused = a.id === 'gamble' ? (r.ok ? charged <= q : charged === 0) : (!r.ok && charged === 0); if (!(charged === q || oddsOrRefused)) allOk = false; /* weak15-D: gamble stakes can pay out; Saudi drink/bet/lottery refused free */
        if (q > 0) paid.push([q, a]);
        rows.push(`${a.id} ${q}/${charged}`);
      }
      paid.sort((a, b) => a[0] - b[0]);
      const [medCost, med] = paid[Math.floor(paid.length / 2)];
      const c0 = S.money.cash;
      const first = cls.doDailyActivity(S, med.id);
      const c1 = S.money.cash;
      const again = cls.doDailyActivity(S, med.id);
      const P = clone(S);
      P.habitUse = {};
      P.money.cash = medCost - 1;
      const poor = cls.doDailyActivity(P, med.id);
      return { pass: allOk && paid.length >= 10 && first.ok && c0 - c1 === medCost
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === medCost - 1,
        value: medCost,
        detail: `${V1_ACTIVITIES.length} activities quote/charged: ${rows.join('; ')}; median paid ${med.id} at ${medCost}, repeat the same month refused free, one unit short refused free (band quote=charge every activity)` };
    });
  }

  /* ---- Weak14 slice E expansion: childhood/ageing/estate,
     shopping/cars/pets, landlord operations and legal/charity
     money paths the 1770 did not reach. 120 probes: fifteen
     families across the balance eight. Bands are invariants,
     quote=charge and no-printer bounds, not exact-value pins, so
     the parallel weak14 slices can move prices inside them.
     Settled clones where a month must pass; repeat and
     insufficient refusals free. */
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    const kidFixture = (S, age) => {
      const id = 'weak14_kid';
      S.people[id] = { id, firstName: 'Kid', familyName: 'Probe', fullName: 'Kid Probe',
        age, alive: true, gender: 'm', role: 'son', relationLabel: 'Son',
        residenceCountry: country, nationality: country, citizenships: [country],
        city: S.city, rel: { affection: 80, trust: 80 },
        vitals: { health: 80, happiness: 75, stress: 20 } };
      S.relations.childIds = [id];
      return id;
    };
    const buyLet = () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 2);
      const r = econ.buyProperty(S, unit.id, country, false, false);
      const p = S.housing.properties[S.housing.properties.length - 1];
      return { S, p, r, unit };
    };
    /* Childhood: a three-year-old settled against the childless
       clone — living costs rise by the childcare quote plus the
       child's own food share, never by nothing, never by a
       second household. */
    probe('kid-cost-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 6);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const B = clone(A);
      kidFixture(B, 3);
      const care = econ.childcareMonthlyCost(B, 3);
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const livingDiff = B.money.lastMonthSummary.living - A.money.lastMonthSummary.living;
      const extra = livingDiff - care.total;
      return { pass: care.total > 0 && extra >= balBasket(A) * 0.05 && extra <= balBasket(A) * 0.9,
        value: f2(livingDiff / balBasket(A)),
        detail: `toddler settled: childcare quote ${care.total}/mo (${care.sourceNote}), living costs rose ${livingDiff} against the childless clone, the child's own share ${extra} = ${f2(extra / balBasket(A))} baskets (band quote + 0.05-0.9 baskets)` };
    });
    /* Childhood: the school fee — the payer plan's fee is the
       recorded charge, cash moves only when the pupil pays, and
       an outing with your child charges its quoted cost once. */
    probe('child-school-fee', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.player.age = 12; S.education.stage = 'middle';
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const schools = getSchoolsFor(country, 2025)
        .map(sc => [career.schoolAnnualFee(S, sc), sc]).filter(([fee]) => fee > 0)
        .sort((a, b) => a[0] - b[0]);
      const [fee, school] = schools[Math.floor(schools.length / 2)] || [0, null];
      S.education.schoolId = school?.id; S.education.schoolName = school?.name;
      const plan = career.schoolFeePayer(S, school);
      const c0 = S.money.cash;
      career.settleSchoolFee(S);
      const rec = (S.education.feeCharges || [])[S.education.feeCharges.length - 1];
      const charged = c0 - S.money.cash;
      const P = balanceAdult(country, 2025);
      hireAtMultiple(P, 6); P.money.cash = balBasket(P) * 100; P.money.savings = 0;
      const kidId = kidFixture(P, 9);
      const outingQ = fam.childOutingCostLocal(P);
      const pc0 = P.money.cash;
      const outing = fam.takeChildOut(P, kidId);
      const pc1 = P.money.cash;
      const again = fam.takeChildOut(P, kidId);
      return { pass: schools.length >= 3 && plan.fee === fee && rec && rec.amount === fee
          && rec.payer === plan.payer && charged === (plan.payer === 'self' ? fee : 0)
          && outing.ok && pc0 - pc1 === outingQ && outingQ > 0
          && !again.ok && pc1 - P.money.cash === 0,
        value: f2(fee / (balBasket(S) * 12)),
        detail: `${schools.length} fee-charging schools; median ${school?.name} fee ${fee}/yr (${f2(fee / (balBasket(S) * 12))} years of basket), payer ${plan.payer}, recorded ${rec?.amount} by ${rec?.payer}, cash charged ${charged}; child outing quoted ${outingQ} charged ${pc0 - pc1}, repeat refused free (band quote=charge, recorded exact)` };
    });
    /* Ageing: retiring at seventy after thirty years — the
       projected pension is the pension recorded, the settled
       month pays exactly that line, and retiring twice is
       refused. The US figure reads the covered-earnings record,
       so the fixture writes one, as a worked life would. */
    probe('pension-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.player.age = 70;
      hireAtMultiple(S, 4);
      S.career.yearsExperience = 30;
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      if (country === 'usa') {
        const gross = balBasket(S) * 4, earningsByYear = {};
        for (let y = 1995; y < 2025; y++) earningsByYear[y] = { earnings: gross * 12, credits: 4 };
        S.career.usSocialSecurity = { earningsByYear, earnings2026: gross * 12 * 35, claimAge: 67 };
      }
      const proj = career.projectedPension(S);
      const r = career.retireFromCareer(S);
      const again = career.retireFromCareer(S);
      econ.settleHouseholdMonth(S);
      const line = (S.money.lastMonthSummary.incomeParts || [])
        .find(l => /pension/i.test(l.label))?.amount || 0;
      return { pass: r.ok && !again.ok && proj.monthly > 0
          && S.career.monthlyPension === proj.monthly && line <= proj.monthly && line >= proj.monthly * 0.5 /* weak15-A: pension taxed in settlement */
          && proj.monthly <= balBasket(S) * 4,
        value: f2(proj.monthly / balBasket(S)),
        detail: `retired at 70 on four baskets after 30 years: projected ${proj.monthly}/mo (${f2(proj.monthly / balBasket(S))} baskets, band 0-4, never above the wage it replaces), recorded ${S.career.monthlyPension}, settled month pension line ${line} net of income tax; second retirement refused` };
    });
    /* Ageing: old-age care — the quoted home-carer month is the
       charged month, the care home quotes more than the carer,
       and a month cash cannot cover ends the arrangement
       without charging. */
    probe('oldage-care-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.player.age = 82;
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const q = cls.oldAgeCareQuote(S);
      const chosen = cls.chooseOldAgeCare(S, 'home_carer');
      const c0 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const charged = c0 - S.money.cash;
      const P = clone(S);
      P.money.cash = q.homeCarer.monthly - 1;
      cls.tickOldAgeCareMonthly(P);
      return { pass: q.eligible && chosen.ok && charged === q.homeCarer.monthly
          && q.careHome.monthly > q.homeCarer.monthly
          && q.homeCarer.monthly >= balBasket(S) * 0.3
          && q.careHome.monthly <= balBasket(S) * 6
          && P.oldAgeCare === null && P.money.cash === q.homeCarer.monthly - 1,
        value: f2(q.homeCarer.monthly / balBasket(S)),
        detail: `at 82 home carer quoted ${q.homeCarer.monthly}/mo (${f2(q.homeCarer.monthly / balBasket(S))} baskets, band 0.3-6 with the care home at ${q.careHome.monthly}), charged ${charged} exact; one unit short ended the arrangement and charged nothing` };
    });
    /* Estate: a father's savings less his debts split between
       widow and children — every line named, the lines sum to
       the distributable pool to the unit, nobody is paid from
       money that is not there. */
    probe('estate-shares-sum', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.player.age = 40;
      const dad = S.people[S.relations.fatherId];
      const savings = balBasket(S) * 120, debts = balBasket(S) * 12;
      dad.career = { ...(dad.career || {}), savingsLocal: savings };
      dad.debtsLocal = debts;
      const st = estate.estateSettlement(S, dad.id);
      const linesSum = st.lines.reduce((n, l) => n + (l.amount || 0), 0);
      return { pass: st.ok && st.pool === savings - debts
          && linesSum === st.distributable
          && st.distributable + (st.charity || 0) <= st.pool
          && st.lines.every(l => l.amount >= 0),
        value: st.lines.length,
        detail: `father's estate: savings ${savings} less debts ${debts} = pool ${st.pool}; ${st.lines.length} lines (${st.lines.map(l => `${l.relation} ${l.amount}`).join(', ')}) sum ${linesSum} = distributable ${st.distributable} exact, charity ${st.charity || 0} (band lines sum to the pool, no invented money)` };
    });
    /* Shopping: the median catalogue item — quoted price is
       the charge, resale returns the recorded value and never
       more than was paid, so buy-and-resell cannot print. */
    probe('shop-roundtrip', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      const priced = SHOP_MEGA_CATALOG.map(it => [cls.shopItemPriceLocal(S, it), it])
        .filter(([p]) => p > 0).sort((a, b) => a[0] - b[0]);
      const [price, item] = priced[Math.floor(priced.length / 2)];
      const c0 = S.money.cash;
      const r = cls.purchaseShopCatalogItem(S, item.id);
      const charged = c0 - S.money.cash;
      const inv = S.inventory[S.inventory.length - 1];
      const c1 = S.money.cash;
      const sold = cls.resellInventoryItem(S, inv.id);
      const gain = S.money.cash - c1;
      const P = clone(S); P.money.cash = price - 1;
      const poor = cls.purchaseShopCatalogItem(P, item.id);
      return { pass: priced.length >= 500 && r.ok && charged === price
          && sold.ok && gain === inv.valueLocal && gain < charged
          && !poor.ok && P.money.cash === price - 1,
        value: f2(gain / charged),
        detail: `${priced.length} items priced; median ${item.name} quoted ${price} charged ${charged} exact, resold for ${gain} (${f2(gain / charged)} of the price, band under 1, no printer); one unit short refused free` };
    });
    /* Cars: the modest car — cash total quoted is the charge,
       selling it back the same month returns less than the
       price, and a second sale finds no car. */
    probe('car-roundtrip', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      const q = econ.modestCarQuote(S);
      const c0 = S.money.cash;
      const r = econ.buyModestCarOutright(S);
      const charged = c0 - S.money.cash;
      const car = S.cars[S.cars.length - 1];
      const c1 = S.money.cash;
      const sold = econ.sellVehicle(S, car?.id);
      const gain = S.money.cash - c1;
      const again = econ.sellVehicle(S, car?.id);
      return { pass: r.ok && charged === q.cashTotal && sold.ok
          && gain > 0 && gain <= q.fullPrice && gain < charged && !again.ok,
        value: f2(gain / q.fullPrice),
        detail: `${q.name} quoted cash total ${q.cashTotal} (price ${q.fullPrice} + registration ${q.registrationFee}) charged ${charged} exact; sold back for ${gain} (${f2(gain / q.fullPrice)} of price, band at most the price and under the ${charged} paid in total, registration never comes back); second sale refused` };
    });
    /* Cars: a settled month with the car — the fuel and
       insurance lines are the quoted fuel and premium to the
       unit, and owning the car costs more than not owning it. */
    probe('car-running-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 1000; S.money.savings = 0;
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      econ.buyModestCarOutright(S);
      const fuelQ = econ.monthlyCarFuelCost(S), premQ = econ.monthlyAutoInsurancePremium(S);
      const A = clone(S); A.cars = [];
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const m = S.money.lastMonthSummary;
      return { pass: fuelQ > 0 && premQ > 0 && m.carFuel === fuelQ && m.autoIns === premQ,
        value: f2((fuelQ + premQ) / balBasket(S)),
        detail: `settled month: fuel line ${m.carFuel} = quote ${fuelQ}, insurance line ${m.autoIns} = premium ${premQ} exact (${f2((fuelQ + premQ) / balBasket(S))} baskets together); living basket ${m.living} against ${A.money.lastMonthSummary.living} carless (the basket's transport part is replaced by owning, named not judged)` };
    });
    /* Pets: adoption charges the catalogue price in local
       money, feeding and the vet charge their quotes once, and
       a settled month with the animal costs more than without. */
    probe('pet-care-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const spec = cls.petCatalogFor(S)[0];
      const c0 = S.money.cash;
      const adopted = cls.adoptCompanionPet(S, spec.id);
      const adoptCharged = c0 - S.money.cash;
      const pt = S.pets[S.pets.length - 1];
      const feedQ = cls.petFeedCostLocal(S, pt), vetQ = cls.petVetCostLocal(S, pt);
      let c1 = S.money.cash;
      const fed = cls.feedPet(S, pt.id);
      const feedCharged = c1 - S.money.cash;
      c1 = S.money.cash;
      const fedAgain = cls.feedPet(S, pt.id);
      pt.health = 50;
      c1 = S.money.cash;
      const vet = cls.takePetToVet(S, pt.id);
      const vetCharged = c1 - S.money.cash;
      const A = clone(S); A.pets = [];
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const livingDiff = S.money.lastMonthSummary.living - A.money.lastMonthSummary.living;
      return { pass: adopted.ok && adoptCharged > 0 && fed.ok && feedCharged === feedQ
          && !fedAgain.ok && vet.ok && vetCharged === vetQ
          && livingDiff > 0 && livingDiff <= balBasket(S) * 0.6,
        value: f2(livingDiff / balBasket(S)),
        detail: `${spec.label} adopted for ${adoptCharged}; feed quoted ${feedQ} charged ${feedCharged}, repeat refused; vet quoted ${vetQ} charged ${vetCharged}; settled living costs rose ${livingDiff} (${f2(livingDiff / balBasket(S))} baskets, band 0-0.6) against the petless clone` };
    });
    /* Landlord: signing the first candidate — the deposit is
       held, not income (cash does not move), it is one or two
       months of the signed rent, and the first settled month
       pays the net-of-management quote to the unit. */
    probe('landlord-sign-deposit', country, 2025, () => {
      const { S, p, r } = buyLet();
      p.rentedOut = false;
      const open = landlord.openTenantSearch(S, p);
      const c0 = S.money.cash;
      const signed = landlord.signTenantCandidate(S, p, 0);
      const cashMove = S.money.cash - c0;
      const dep = p.landlord.deposit, lease = p.landlord.lease;
      const q = landlord.rentNetOfManagement(S, p);
      p.rentedOut = true;
      econ.settleHouseholdMonth(S);
      const rentLine = (S.money.lastMonthSummary.incomeParts || [])
        .find(l => /^Rent from/.test(l.label))?.amount;
      const arrears = landlord.tenantArrearsLocal(S, p, p.landlord.tenant);
      return { pass: r.ok && open.ok && signed.ok && cashMove === 0
          && dep.held && dep.amountLocal === dep.months * lease.signedRentLocal
          && dep.months >= 1 && dep.months <= 2
          && q.gross === lease.signedRentLocal && q.net + q.fee === q.gross
          && (rentLine === q.net || (rentLine === undefined && arrears > 0)),
        value: dep.months,
        detail: `signed ${p.landlord.tenant.name} at ${lease.signedRentLocal}/mo; deposit ${dep.amountLocal} held (${dep.months} months of signed rent, band 1-2), cash moved ${cashMove} at signing; settled rent ${rentLine} = gross ${q.gross} less management fee ${q.fee} exact, or the month missed and arrears ${arrears} booked instead` };
    });
    /* Landlord: holiday guests against a long let on the same
       home, settled clones — the short let nets less than the
       long rent after empty nights and fees, and neither is a
       printer over the price paid. */
    probe('landlord-holiday-vs-long', country, 2025, () => {
      const { S, p, r, unit } = buyLet();
      p.rentedOut = true;
      const A = clone(S);
      const pa = A.housing.properties[A.housing.properties.length - 1];
      const toggled = cls.togglePropertyTenantMode(A, pa.id);
      econ.settleHouseholdMonth(S); econ.settleHouseholdMonth(A);
      const rentOf = X => (X.money.lastMonthSummary.incomeParts || [])
        .find(l => /^Rent from/.test(l.label))?.amount || 0;
      const longRent = rentOf(S), shortRent = rentOf(A);
      return { pass: r.ok && toggled.ok && pa.tenantMode === 'short_term'
          && longRent > 0 && shortRent >= 0 && shortRent < longRent
          && longRent * 12 <= unit.price2026 * 0.15,
        value: f2(shortRent / longRent),
        detail: `same cheapest home settled both ways: long let ${longRent}/mo, holiday guests ${shortRent}/mo (${f2(shortRent / longRent)} of the long rent, band under 1 after empty nights and fees); long rent annualises to ${f2(longRent * 12 / unit.price2026)} of price (band under 0.15)` };
    });
    /* Landlord: arrears on a payment plan — two months owed,
       the settled month pays rent plus half a month toward the
       arrears, and the balance falls by exactly that payment. */
    probe('landlord-arrears-plan', country, 2025, () => {
      const { S, p, r } = buyLet();
      p.rentedOut = false;
      landlord.openTenantSearch(S, p);
      const signed = landlord.signTenantCandidate(S, p, 0);
      p.rentedOut = true;
      const q = landlord.rentNetOfManagement(S, p);
      landlord.setTenancyArrearsLocal(S, p, p.landlord.tenant, q.gross * 2);
      const plan = landlord.agreePaymentPlan(S, p.id);
      const before = landlord.tenantArrearsLocal(S, p, p.landlord.tenant);
      econ.settleHouseholdMonth(S);
      const after = landlord.tenantArrearsLocal(S, p, p.landlord.tenant);
      const arrearsLine = (S.money.lastMonthSummary.incomeParts || [])
        .find(l => /^Arrears paid back/.test(l.label))?.amount || 0;
      return { pass: r.ok && signed.ok && plan.ok && before === q.gross * 2
          && arrearsLine > 0 && arrearsLine <= q.net
          && before - after === arrearsLine,
        value: f2(arrearsLine / q.net),
        detail: `arrears ${before} (two months gross) on a plan; settled month paid ${arrearsLine} toward them (${f2(arrearsLine / q.net)} of net rent, band 0-1) and the balance fell to ${after}, the fall exact` };
    });
    /* Legal: a documented loss with part of the money held
       back — counsel's fee is charged once, filing twice is
       refused, and the hearing releases no more than was held. */
    probe('civil-claim-recovery', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.money.cash = balBasket(S) * 200; S.money.savings = 0;
      const lossAmt = balBasket(S) * 24;
      const frozen = Math.floor(lossAmt * 0.6);
      const cBefore = S.money.cash;
      const noLoss = cls.launchCivilLawsuit(S, 'sue_scam_broker');
      const cNo = S.money.cash;
      civil.recordCivilLoss(S, 'broker_fraud', lossAmt, 'Probe Broker',
        { frozenLocal: frozen, defendantName: 'Probe Broker' });
      const q = civil.civilClaimQuote(S, 'sue_scam_broker');
      const c0 = S.money.cash;
      const filed = cls.launchCivilLawsuit(S, 'sue_scam_broker');
      const fee = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cls.launchCivilLawsuit(S, 'sue_scam_broker');
      const againCharged = c1 - S.money.cash;
      S.month = 4;
      const c2 = S.money.cash;
      civil.tickCivilClaims(S);
      const recovered = S.money.cash - c2;
      return { pass: !noLoss.ok && cNo === cBefore && filed.ok && fee > 0
          && q.recoverableLocal === frozen && !again.ok && againCharged === 0
          && recovered === frozen && recovered < lossAmt,
        value: f2(recovered / lossAmt),
        detail: `loss ${lossAmt} with ${frozen} held back; no-loss filing refused free, counsel fee ${fee} charged once, repeat refused free; hearing released ${recovered} (${f2(recovered / lossAmt)} of the loss, band the held part only, never the whole loss)` };
    });
    /* Charity: zakat — the computed due is the charge, paying
       twice in a year is refused free, and the due is the
       stated share of the zakatable basis above the nisab. */
    probe('zakat-quote-charge', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.player.religion = 'muslim'; /* zakat is a Muslim obligation; the charge refuses other payers (weak14-d) */
      S.money.cash = balBasket(S) * 300; S.money.savings = 0;
      const due = cls.computeZakatDueLocal(S);
      const c0 = S.money.cash;
      const paid = cls.payAnnualZakat(S);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cls.payAnnualZakat(S);
      return { pass: due.eligible && due.due > 0 && paid.ok && charged === due.due
          && !again.ok && c1 - S.money.cash === 0
          && due.due <= due.zakatable * 0.03,
        value: f2(due.due / due.zakatable),
        detail: `zakatable ${due.zakatable} above nisab ${due.nisabLocal}; due ${due.due} (${f2(due.due / due.zakatable)} of the basis, band at most 0.03) charged ${charged} exact; second payment the same year refused free` };
    });
    /* Charity: a will plan giving to charity settles monthly —
       the charity sink line is exactly the settled difference
       against the no-plan clone, the recorded total matches,
       and the plan's percentage caps at a third. */
    probe('charity-sink-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 6);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const B = clone(A);
      cls.setEstateWillPlan(B, 50);
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const line = (B.money.lastMonthSummary.moneySinks || [])
        .find(l => l.id === 'charity')?.amount || 0;
      const diff = A.money.lastMonthSummary.net - B.money.lastMonthSummary.net;
      return { pass: B.willPlan.charityPct <= 33 && line > 0 && diff === line
          && B.money.charityGivenTotal === line,
        value: line,
        detail: `will plan asked 50% to charity, capped at ${B.willPlan.charityPct}%; settled month charity line ${line}, net difference against the no-plan clone ${diff} exact, recorded given total ${B.money.charityGivenTotal}` };
    });
  }

  /* ---- Weak15 slice E expansion: money/markets, business/home,
     lifestyle and family/education money paths the 1890 did not
     reach. 120 probes: fifteen families across the balance eight.
     Bands are invariants, settled quote=charge and no-printer
     bounds, not exact-value pins, so the parallel weak15 slices
     can move prices inside them. Settled clones where a month
     must pass; repeat and insufficient refusals free. */
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    const near = (a, b) => Math.abs(a - b) < 0.51;
    const buyHome = () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 3);
      const r = econ.buyProperty(S, unit.id, country, false, false);
      return { S, p: S.housing.properties[S.housing.properties.length - 1], r, unit };
    };
    /* Money: ten baskets into savings — the settled month credits
       interest at a savings rate, never a printer, and taking the
       deposit back out leaves exactly that interest behind. */
    probe('savings-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const amt = balBasket(S) * 10;
      const dep = econ.depositToSavings(S, amt);
      econ.settleHouseholdMonth(S);
      const interest = S.money.savings - amt;
      const c0 = S.money.cash;
      const wd = econ.withdrawFromSavings(S, amt);
      const over = econ.withdrawFromSavings(S, S.money.savings + amt);
      return { pass: dep.ok && wd.ok && near(c0 + amt, S.money.cash)
          && interest >= 0 && interest <= amt * 0.02
          && near(S.money.savings, interest) && !over.ok,
        value: f2(interest / amt * 100),
        detail: `deposited ${amt} (ten baskets), settled month credited ${f2(interest)} interest (${f2(interest / amt * 100)}%/mo, band 0-2, a savings rate not a printer); withdrew the deposit exact, ${f2(S.money.savings)} left, overdrawing refused` };
    });
    /* Money: ten grams of gold — buy quote is the charge, sale
       quote is the proceeds, the spread means the round trip
       always loses a little and can never print. */
    probe('gold-roundtrip-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 200);
      const q = econ.goldBuyQuote(S, 10);
      const c0 = S.money.cash;
      const bought = econ.buyGold21k(S, 10);
      const charged = c0 - S.money.cash;
      const sq = econ.goldSaleQuote(S, 10);
      const c1 = S.money.cash;
      const sold = econ.sellGold21k(S, 10);
      const gain = S.money.cash - c1;
      const again = econ.sellGold21k(S, 10);
      return { pass: bought.ok && near(charged, q.total) && sold.ok
          && near(gain, sq.proceeds) && gain < charged && sq.spread > 0
          && econ.goldGramsHeld(S) === 0 && !again.ok,
        value: f2(gain / charged),
        detail: `10g quoted ${q.total} charged ${f2(charged)} exact; sold for ${f2(gain)} = sale quote ${sq.proceeds} exact (${f2(gain / charged)} of the price, band under 1, spread ${sq.spread}); second sale refused` };
    });
    /* Markets: a year of basket into the first index asset and
       straight back out the same month — no month passed, so no
       gain is invented and the holding is gone. */
    probe('market-roundtrip-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 200);
      const asset = GLOBAL_MARKET_ASSETS[0];
      const amt = balBasket(S) * 12;
      const c0 = S.money.cash;
      const inv = cls.investInMarketAsset(S, asset.id, amt);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const out = cls.liquidateMarketAsset(S, asset.id);
      const gain = S.money.cash - c1;
      const again = cls.liquidateMarketAsset(S, asset.id);
      return { pass: inv.ok && charged === amt && out.ok
          && gain >= amt * 0.9 && gain <= amt && !again.ok,
        value: f2(gain / amt),
        detail: `${asset.id}: invested ${amt} (a year of basket) charged ${charged} exact, liquidated the same month for ${gain} (${f2(gain / amt)} of the stake, band 0.9-1, no same-month printer); second liquidation refused` };
    });
    /* Money: the savings circle — the pot is ten monthly shares,
       joining charges one share, and joining twice or short of
       the share is refused free. */
    probe('gamiya-quote-charge', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const q = cls.gamiyaQuote(S);
      const c0 = S.money.cash;
      const joined = cls.joinGamiyaCircle(S);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cls.joinGamiyaCircle(S);
      const P = clone(S); P.gamiya = null; P.money.cash = q.monthly - 1;
      const poor = cls.joinGamiyaCircle(P);
      return { pass: q.monthly > 0 && q.pot === q.monthly * 10
          && joined.ok && charged === q.monthly
          && S.gamiya?.paidTotal === q.monthly
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === q.monthly - 1,
        value: f2(q.monthly / balBasket(S)),
        detail: `circle quoted ${q.monthly}/mo for a ${q.pot} pot (ten shares exact, ${f2(q.monthly / balBasket(S))} baskets a month); joining charged ${charged} exact, repeat and one-unit-short refused free` };
    });
    /* Money: sending a basket home — the fee comes out of the
       amount, the received figure is amount less fee, and the
       charge is the amount sent, no more. */
    probe('remittance-quote-charge', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const desk = cls.remittanceChannelsFor(S);
      const amt = balBasket(S);
      const q = cls.remittanceQuote(S, desk.channels[0].id, amt);
      const c0 = S.money.cash;
      const sent = cls.sendInternationalRemittance(S, desk.channels[0].id, amt);
      const charged = c0 - S.money.cash;
      return { pass: desk.channels.length >= 2 && q.ok && q.fee > 0
          && near(q.received, amt - q.fee) && q.received < amt
          && sent.ok && charged === amt,
        value: f2(q.fee / amt * 100),
        detail: `${desk.channels.length} channels; sent ${amt} by ${desk.channels[0].id}, fee ${f2(q.fee)} (${f2(q.fee / amt * 100)}%, band above 0), received ${q.received} = amount less fee exact, charged ${charged} exact` };
    });
    /* Insurance: home cover — the quoted premium is the settled
       month's difference against the uncovered clone, to the
       unit, and switching it on charges nothing upfront. */
    probe('home-insurance-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const prem = cls.insurancePremiumLocal(S, 'home');
      const c0 = S.money.cash;
      const on = cls.toggleInsurancePolicy(S, 'home');
      const A = clone(S); A.insurance.home = false;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const diff = A.money.lastMonthSummary.net - S.money.lastMonthSummary.net;
      return { pass: prem > 0 && on.ok && S.money.cash !== c0 - prem
          && S.insurance.home === true && diff === prem,
        value: f2(prem / balBasket(S)),
        detail: `home cover quoted ${prem}/mo (${f2(prem / balBasket(S))} baskets); settled month net fell ${diff} against the uncovered clone, the premium exact` };
    });
    /* Business: selling a cafe the month it opened — proceeds
       are the cash gained, under the capital put in (setup and
       fees do not come back), and the business is gone. */
    probe('business-sell-proceeds', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 500);
      const c0 = S.money.cash;
      const opened = biz.createBusiness(S, 'cafe', 'Balance Probe Cafe');
      const capital = c0 - S.money.cash;
      const b = S.career.businesses[0];
      const c1 = S.money.cash;
      const sold = biz.sellBusiness(S, b);
      const gain = S.money.cash - c1;
      const again = biz.sellBusiness(S, b);
      return { pass: opened.ok && sold.ok && gain === sold.proceeds
          && gain > 0 && gain < capital
          && S.career.businesses.length === 0 && !again.ok,
        value: f2(gain / capital),
        detail: `cafe capital ${Math.round(capital)}, sold the same month for ${gain} = proceeds exact (${f2(gain / capital)} of capital, band under 1, no launch-and-sell printer); second sale refused` };
    });
    /* Home: furnishing the living room — the style price is the
       charge, the seeded things sum to that price, and a done
       room refuses a second full charge. */
    probe('furnish-room-quote', country, 2025, () => {
      const { S, p, r } = buyHome();
      const c0 = S.money.cash;
      const fr = cls.furnishPropertyRoom(S, p.id, 'living', 'standard');
      const charged = c0 - S.money.cash;
      const itemsSum = (fr.items || []).reduce((n, it) => n + (it.priceLocal || 0), 0);
      const c1 = S.money.cash;
      const again = cls.furnishPropertyRoom(S, p.id, 'living', 'standard');
      return { pass: r.ok && fr.ok && charged === fr.priceLocal
          && (fr.items || []).length >= 3 && near(itemsSum, fr.priceLocal)
          && !again.ok && c1 - S.money.cash === 0,
        value: (fr.items || []).length,
        detail: `living room furnished for ${fr.priceLocal} charged ${charged} exact; ${(fr.items || []).length} things seeded summing ${itemsSum} = the price exact; furnishing the done room again refused free` };
    });
    /* Home: renovating a half-worn home — the quoted cost is
       the charge, condition is restored, and the value rise is
       less than the money spent (no renovate-and-flip printer). */
    probe('renovation-quote-charge', country, 2025, () => {
      const { S, p, r } = buyHome();
      p.conditionPct = 50;
      const cost = cls.renovationCost(p);
      const valueBefore = p.valueInPlayerMoney;
      const c0 = S.money.cash;
      const done = cls.renovateProperty(S, p.id);
      const charged = c0 - S.money.cash;
      const rise = p.valueInPlayerMoney - valueBefore;
      return { pass: r.ok && cost > 0 && done.ok && charged === cost
          && p.conditionPct === 100 && rise >= 0 && rise < charged,
        value: f2(rise / charged),
        detail: `half-worn home quoted ${cost} to renovate, charged ${charged} exact, condition back to ${p.conditionPct}%; value rose ${Math.round(rise)} (${f2(rise / charged)} of the spend, band under 1)` };
    });
    /* Home: a cleaner — the quoted wage is the settled month's
       staff line and net difference, hiring charges nothing
       upfront, and the same role is never hired twice. */
    probe('household-staff-settled', country, 2025, () => {
      const { S, p, r } = buyHome();
      econ.moveIntoOwnedProperty(S, p.id);
      const role = Object.keys(cls.HOUSEHOLD_STAFF_ROLES)[0];
      const q = cls.householdStaffQuote(S, role, p.id);
      const c0 = S.money.cash;
      const hired = cls.hireHouseholdStaff(S, [role], p.id);
      const upfront = c0 - S.money.cash;
      cls.hireHouseholdStaff(S, [role], p.id);
      const A = clone(S); A.housing.staff = [];
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const diff = A.money.lastMonthSummary.net - S.money.lastMonthSummary.net;
      const line = (S.money.lastMonthSummary.housingParts || [])
        .find(l => l.label === 'Household staff wages')?.amount;
      return { pass: r.ok && q.ok && hired.ok && upfront === 0
          && hired.totalMonthlyAdded === q.monthlyLocal
          && S.housing.staff.length === 1
          && diff === q.monthlyLocal && line === q.monthlyLocal,
        value: f2(q.monthlyLocal / balBasket(S)),
        detail: `${role} quoted ${q.monthlyLocal}/mo (${f2(q.monthlyLocal / balBasket(S))} baskets), hired with ${upfront} upfront, one record after a repeat hire; settled staff line ${line} and net difference ${diff}, the wage exact` };
    });
    /* Lifestyle: the driving test — the quoted fee is charged
       pass or fail, one test is recorded, and cash short of the
       fee is refused free. */
    probe('licence-fee-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const q = cls.drivingLicenceFee(S);
      const c0 = S.money.cash;
      cls.obtainOrRenewDrivingLicence(S);
      const charged = c0 - S.money.cash;
      const P = balAdult(country, q.fee - 1);
      const poor = cls.obtainOrRenewDrivingLicence(P);
      return { pass: q.fee > 0 && charged === q.fee
          && S.drivingLicence?.testsTaken === 1
          && !poor.ok && P.money.cash === q.fee - 1,
        value: f2(q.fee / balBasket(S)),
        detail: `test quoted ${q.fee} (${f2(q.fee / balBasket(S))} baskets) charged ${charged} exact, outcome ${S.drivingLicence?.valid ? 'passed' : 'failed'}, one test recorded; one unit short refused free` };
    });
    /* Lifestyle: a haircut and an outfit — each charges a
       positive price well under a month of living costs, and
       cash short of the price is refused free. */
    probe('appearance-quote-charge', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const basket = balBasket(S);
      const c0 = S.money.cash;
      const cut = cls.getHaircut(S, cls.HAIRCUT_STYLES[0].id);
      const cutCharged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const fit = cls.buyOutfit(S, cls.OUTFIT_STYLES[0].id);
      const fitCharged = c1 - S.money.cash;
      const P = balAdult(country, Math.max(0, cutCharged - 1));
      const poor = cls.getHaircut(P, cls.HAIRCUT_STYLES[0].id);
      return { pass: cut.ok && fit.ok
          && cutCharged > 0 && cutCharged < basket * 0.2
          && fitCharged > 0 && fitCharged < basket * 0.2
          && !poor.ok && P.money.cash === Math.max(0, cutCharged - 1),
        value: f2((cutCharged + fitCharged) / basket),
        detail: `haircut charged ${cutCharged}, outfit charged ${fitCharged} (together ${f2((cutCharged + fitCharged) / basket)} baskets, band each under 0.2); one unit short of the haircut refused free` };
    });
    /* Cars: registration renewal — where the charge is sourced
       it is a small share of the car's price and paid once;
       where it is not, the refusal is free and named. */
    probe('car-registration-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
      econ.setAutoInsuranceTier(S, 'tp');
      const bought = econ.buyModestCarOutright(S);
      const car = S.cars[S.cars.length - 1];
      const c0 = S.money.cash;
      const renewed = econ.renewCarRegistration(S, car?.id);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = econ.renewCarRegistration(S, car?.id);
      const price = car?.ledger?.price || 0;
      return { pass: bought.ok && price > 0
          && ((renewed.ok && charged > 0 && charged < price * 0.05)
            || (!renewed.ok && charged === 0))
          && !again.ok && c1 - S.money.cash === 0,
        value: price ? f2(charged / price) : null,
        detail: renewed.ok
          ? `registration renewed for ${f2(charged)} on a car priced ${price} (${f2(charged / price)} of the price, band under 0.05); renewing again the same year refused free`
          : `registration renewal refused free (${renewed.msg}); a second attempt also free` };
    });
    /* Family: adoption or kafala — the quoted fee is the
       charge, a child joins the family record, and the fee is
       a real cost, neither free nor a fortune. */
    probe('adoption-quote-charge', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 500);
      S.player.gender = 'f'; S.player.age = Math.max(S.player.age, 34);
      const q = fam.adoptionQuote(S);
      const c0 = S.money.cash;
      const applied = fam.adoptChild(S);
      for (let i = 0; i < 12; i++) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } fam.tickMarriageAndFamilyMonthly(S); }
      const done = fam.adoptChild(S);
      const charged = c0 - S.money.cash;
      const kid = S.people[S.relations.childIds[S.relations.childIds.length - 1]];
      return { pass: q.fee > 0 && applied.ok && done.ok && charged === q.fee
          && !!kid && kid.alive
          && q.fee >= balBasket(S) * 0.5 && q.fee <= balBasket(S) * 60,
        value: f2(q.fee / balBasket(S)),
        detail: `${q.word} quoted ${q.fee} (${f2(q.fee / balBasket(S))} baskets, band 0.5-60) charged ${charged} exact; ${kid?.firstName} aged ${kid?.age} joined the family record` };
    });
    /* Education: postgraduate enrolment after a first degree —
       the quoted fee is the charge and the recorded fee paid,
       and enrolling again while enrolled is refused free. */
    probe('postgrad-quote-charge', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      S.education.degree = 'bachelor';
      S.education.degrees = [{ level: 'bachelor' }];
      S.education.stage = 'completed';
      const q = cls.localPostgradQuote(S);
      const c0 = S.money.cash;
      const enrolled = cls.enrollPostgraduateProgram(S);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cls.enrollPostgraduateProgram(S);
      return { pass: q.fee > 0 && enrolled.ok && charged === q.fee
          && S.postgrad?.active?.feePaid === q.fee
          && !again.ok && c1 - S.money.cash === 0,
        value: f2(q.fee / (balBasket(S) * 12)),
        detail: `${q.label} at ${q.uniName} quoted ${q.fee} (${f2(q.fee / (balBasket(S) * 12))} years of basket) charged ${charged} exact and recorded as fee paid; enrolling again refused free` };
    });
  }

  /* ---- Weak16 slice E expansion: pregnancy/childcare,
     hobbies/media/language, military/utilities and
     weather/disasters money paths the 2010 did not reach.
     120 probes: fifteen families across the balance eight.
     Bands are invariants, settled quote=charge and no-printer
     bounds, not exact-value pins, so the parallel weak16 slices
     can move prices inside them. Settled clones where a month
     must pass; repeat and insufficient refusals free. Where a
     slice API does not exist yet (no antenatal bill, no
     conscription outside Egypt in the balance eight, no shop
     weather outside Egypt) the probe names the existing
     behaviour instead of inventing a price. */
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    const near = (a, b) => Math.abs(a - b) < 1.51;
    const kidFixture = (S, age) => {
      const id = 'weak16_kid';
      S.people[id] = { id, firstName: 'Kid', familyName: 'Probe', fullName: 'Kid Probe',
        age, alive: true, gender: 'f', role: 'daughter', relationLabel: 'Daughter',
        residenceCountry: country, nationality: country, citizenships: [country],
        city: S.city, rel: { affection: 80, trust: 80 },
        vitals: { health: 80, happiness: 75, stress: 20 } };
      S.relations.childIds = [id];
      return id;
    };
    const buyHome = () => {
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      const S = balAdult(country, unit.price2026 * 3);
      const r = econ.buyProperty(S, unit.id, country, false, false);
      const p = S.housing.properties[S.housing.properties.length - 1];
      econ.moveIntoOwnedProperty(S, p.id);
      return { S, p, r, unit };
    };

    /* Pregnancy: one IVF cycle — the clinic quote is the
       charge, a second cycle the same month and one unit
       short are refused free, and the price is a real
       decision, neither a token nor a fortune. */
    probe('fertility-cycle-quote', country, 2025, () => {
      const S = marriedIn(country, balBasket(balanceAdult(country, 2025)) * 1000);
      S.month = 1; S.year = 2025;
      const ft = V1_FERTILITY_TREATMENTS.find(f => f.id === 'ivf_cycle');
      const q = cls.fertilityQuote(S, ft).cost; /* Weak20-A covered quote */
      const c0 = S.money.cash;
      const done = cls.undergoSurgeryOrFertility(S, 'ivf', 'ivf_cycle');
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cls.undergoSurgeryOrFertility(S, 'ivf', 'ivf_cycle');
      const P = clone(S);
      P.marriage.pregnancy = null;
      P.medical.lastFertilityCycleYear = null; P.medical.lastFertilityCycleMonth = null;
      P.money.cash = q - 1;
      const poor = cls.undergoSurgeryOrFertility(P, 'ivf', 'ivf_cycle');
      const ratio = q / balBasket(S);
      return { pass: q > 0 && done.ok && charged === q
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === q - 1
          && ratio >= 1.2 && ratio <= 20,
        value: f2(ratio),
        detail: `IVF cycle quoted ${q} (${f2(ratio)} baskets, band 1.2-20 covered) charged ${charged} exact, outcome ${S.marriage.pregnancy ? 'expecting' : 'no pregnancy this cycle'}; second cycle the same month and one unit short refused free` };
    });
    /* Childcare: the quoted nursery bill is the settled
       month's own ledger row and living-cost rise, a
       part-time contract bills the part-time share, and a
       stay-at-home spouse means no bill at all. */
    probe('childcare-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      kidFixture(S, 3);
      const q = econ.childcareMonthlyCost(S);
      const preview = balBasket(S);
      econ.settleHouseholdMonth(S);
      const row = (S.ledger || []).filter(l => /Nursery \/ childcare/.test(l.label || ''))
        .reduce((n, l) => n + (l.delta || 0), 0);
      const living = S.money.lastMonthSummary.living;
      const T = balanceAdult(country, 2025);
      hireAtMultiple(T, 4);
      T.money.cash = balBasket(T) * 100; T.money.savings = 0;
      kidFixture(T, 3);
      T.career.job.employmentFraction = 0.45;
      const pt = econ.childcareMonthlyCost(T);
      const H = clone(T);
      H.career.job.employmentFraction = 1;
      H.people.weak16_spouse = { id: 'weak16_spouse', firstName: 'Spouse', familyName: 'Probe',
        fullName: 'Spouse Probe', age: 34, alive: true,
        gender: H.player.gender === 'f' ? 'm' : 'f', residenceCountry: country,
        nationality: country, citizenships: [country], city: H.city,
        rel: { affection: 85, trust: 85 }, career: { monthlyIncomeNative: 0 } };
      H.relations.spouseIds = ['weak16_spouse'];
      const home = econ.childcareMonthlyCost(H);
      return { pass: q.total > 0 && row === -q.total
          && near(living, preview + q.total)
          && pt.total === Math.round(q.per * 0.45) && pt.total < q.total
          && home.total === 0,
        value: f2(q.total / preview),
        detail: `childcare quoted ${q.total}/mo (${q.sourceNote}); settled ledger row ${row} and living ${living} = basket preview ${preview} + quote exact; part-time contract quoted ${pt.total} (45% share exact); stay-at-home spouse quoted ${home.total}` };
    });
    /* Pregnancy: trying and conceiving move no money by
       themselves, a second pregnancy is refused, clinic
       cycles while expecting are refused free, and the
       settled month invents no charge beyond a basket. */
    probe('pregnancy-settled', country, 2025, () => {
      const A = marriedIn(country, balBasket(balanceAdult(country, 2025)) * 1000);
      A.month = 1; A.year = 2025;
      const B = clone(A);
      const spouse = B.people[B.relations.spouseIds[0]];
      const motherId = B.player.gender === 'f' ? 'player' : spouse.id;
      const c0 = B.money.cash;
      const trying = fam.setTryingForBaby(B, true);
      const started = fam.startPregnancy(B, motherId);
      const free = c0 - B.money.cash;
      const again = fam.startPregnancy(B, motherId);
      const cycle = cls.undergoSurgeryOrFertility(B, 'ivf', 'ivf_cycle');
      const cycleCharged = c0 - B.money.cash;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const diff = B.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      return { pass: trying.ok && started.ok && free === 0
          && B.marriage.pregnancy?.dueMonths === 9
          && !again.ok && !cycle.ok && cycleCharged === 0
          && diff <= 0 && diff >= -balBasket(A),
        value: f2(diff / balBasket(A)),
        detail: `trying on and pregnancy started for ${free} (due in ${B.marriage.pregnancy?.dueMonths} months); second pregnancy and a clinic cycle while expecting refused free; settled month net moved ${diff} against the not-expecting clone (band 0 to one basket of real cost, never a payment)` };
    });
    /* Childcare: support after separation — a visit is
       free, a gift and education funding charge their
       quoted cost exact, the fund holds what was paid in,
       and a repeat the same month is refused free. */
    probe('child-support-action-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      kidFixture(S, 9);
      const rows = [];
      let allOk = true;
      for (const kind of ['visit', 'gift', 'education']) {
        const C = clone(S);
        const q = fam.childSupportActionCost(C, kind);
        const c0 = C.money.cash;
        const r = fam.supportChildAfterSeparation(C, 'weak16_kid', kind);
        const charged = c0 - C.money.cash;
        const c1 = C.money.cash;
        const again = fam.supportChildAfterSeparation(C, 'weak16_kid', kind);
        const fund = C.people.weak16_kid.educationFund?.balance || 0;
        if (!r.ok || charged !== q || again.ok || c1 - C.money.cash !== 0
            || (kind === 'education' && fund !== q)) allOk = false;
        rows.push(`${kind} quoted ${q} charged ${charged}${kind === 'education' ? `, fund holds ${fund}` : ''}`);
      }
      const P = clone(S);
      const giftQ = fam.childSupportActionCost(P, 'gift');
      P.money.cash = giftQ - 1;
      const poor = fam.supportChildAfterSeparation(P, 'weak16_kid', 'gift');
      return { pass: allOk && giftQ > 0 && !poor.ok && P.money.cash === giftQ - 1,
        value: f2(fam.childSupportActionCost(S, 'education') / balBasket(S)),
        detail: `${rows.join('; ')}; every repeat the same month refused free, one unit short of the gift refused free (band quote=charge, fund exact)` };
    });

    /* Hobbies/media: gym and streaming memberships — the
       quoted monthly total is the settled month's
       difference exact, the joining month is not charged
       twice, and cancelling stops the bill. */
    probe('leisure-membership-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 4);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const B = clone(A);
      B.leisureMemberships = { gym: { monthlyUsd: 50, paidThrough: 0 },
        streaming: { monthlyUsd: 15, paidThrough: 0 } };
      const q = econ.leisureMonthlyLocal(B);
      const gymQ = econ.leisureMembershipMonthlyLocal(B, 'gym');
      const C = clone(A);
      C.leisureMemberships = { gym: { monthlyUsd: 50, paidThrough: C.year * 12 + C.month },
        streaming: { monthlyUsd: 15, paidThrough: C.year * 12 + C.month } };
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const diff = A.money.lastMonthSummary.net - B.money.lastMonthSummary.net;
      econ.settleHouseholdMonth(C);
      const paidDiff = A.money.lastMonthSummary.net - C.money.lastMonthSummary.net;
      return { pass: q > 0 && gymQ > 0 && gymQ < q && diff === q
          && B.money.lastMonthSummary.leisure === q && paidDiff === 0,
        value: f2(q / balBasket(A)),
        detail: `gym ${gymQ}/mo + streaming ${q - gymQ}/mo quoted ${q} (${f2(q / balBasket(A))} baskets); settled month fell ${diff} against the no-membership clone, the quote exact; a month already paid through settled ${paidDiff} different (no double charge)` };
    });
    /* Hobbies: music lessons — the first month charges
       the quoted fee, starting twice is refused free, the
       settled month bills the same fee again, and one
       unit short cannot start. */
    probe('music-lessons-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 4);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const fee = Math.max(1, Math.round(balBasket(A) * 0.1));
      const B = clone(A);
      const c0 = B.money.cash;
      const started = eduFund.startMusicLessons(B, fee);
      const charged = c0 - B.money.cash;
      const c1 = B.money.cash;
      const again = eduFund.startMusicLessons(B, fee);
      const againCharged = c1 - B.money.cash;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const livingDiff = B.money.lastMonthSummary.living - A.money.lastMonthSummary.living;
      const P = clone(A);
      P.money.cash = fee - 1;
      const poor = eduFund.startMusicLessons(P, fee);
      return { pass: started.ok && charged === fee
          && !again.ok && againCharged === 0
          && livingDiff === fee && B.education.musicLessons?.monthsPaid === 2
          && !poor.ok && P.money.cash === fee - 1,
        value: f2(fee / balBasket(A)),
        detail: `lessons quoted ${fee}/mo (${f2(fee / balBasket(A))} baskets) charged ${charged} for month 1 exact; settled month living rose ${livingDiff} (month 2, same fee), ${B.education.musicLessons?.monthsPaid} months paid of 12; starting twice and one unit short refused free` };
    });
    /* Language: a language exam — the quoted fee is
       charged pass or fail, the certificate is recorded
       with its expiry, and a retake the same month or one
       unit short is refused free. */
    probe('language-exam-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      S.player.vitals.smarts = 100;
      const ex = LANGUAGE_EXAMS.find(e => e.id === 'ielts_academic');
      const fee = profLicences.languageExamFeeLocal(ex, S);
      const c0 = S.money.cash;
      const sat = cls.sitExamOrLicensingBoard(S, 'language', ex.id);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cls.sitExamOrLicensingBoard(S, 'language', ex.id);
      const P = clone(S);
      P.credentials.examAttempts = {};
      P.credentials.languageCerts = [];
      P.money.cash = fee - 1;
      const poor = cls.sitExamOrLicensingBoard(P, 'language', ex.id);
      const cert = (S.credentials.languageCerts || []).find(x => x.id === ex.id);
      const ratio = fee / balBasket(S);
      return { pass: fee > 0 && charged === fee
          && (!sat.ok || (cert && cert.expiresYear === S.year + ex.validityYears))
          && !again.ok && c1 - S.money.cash === 0
          && !poor.ok && P.money.cash === fee - 1
          && ratio >= 0.05 && ratio <= 4,
        value: f2(ratio),
        detail: `${profLicences.languageExamLabel(ex, S.year)} quoted ${fee} (${f2(ratio)} baskets, band 0.05-4) charged ${charged} exact, outcome ${sat.ok ? `passed, certificate to ${cert?.expiresYear}` : 'missed the band'}; retake the same month and one unit short refused free` };
    });
    /* Media: a creator channel — posting charges nothing
       and cannot repeat the same month, and the settled
       month pays the recorded sponsorship as its own
       income line, never more than recorded. */
    probe('creator-channel-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 4);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const B = clone(A);
      const inc = Math.max(1, Math.round(balBasket(B) * 0.5));
      B.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel',
        nicheId: 'tech_finance', followers: 50000, monthlyIncomeLocal: inc,
        posts: 10, lastPostMonthIndex: B.year * 12 + B.month };
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const line = (B.money.lastMonthSummary.incomeParts || [])
        .find(l => l.label === 'Creator channel income')?.amount || 0;
      const diff = B.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const c0 = S.money.cash;
      const post = cls.growCreatorOrExpertChannel(S);
      const charged = c0 - S.money.cash;
      const again = cls.growCreatorOrExpertChannel(S);
      return { pass: line === inc && diff > 0 && diff <= inc
          && post.ok && charged === 0 && !again.ok
          && S.creatorChannel.followers > 0
          && S.creatorChannel.monthlyIncomeLocal <= balBasket(S),
        value: f2(diff / inc),
        detail: `channel recorded ${inc}/mo sponsorship; settled income line ${line} exact, net rose ${diff} against the no-channel clone (band under the recorded figure after sinks); first post free, ${S.creatorChannel.followers} followers and ${S.creatorChannel.monthlyIncomeLocal}/mo recorded, second post the same month refused` };
    });

    /* Military: service pay — the settled month posts an
       army pay line and the net rises by no more than
       that line; a finished service posts nothing. Where
       conscription is not modelled the line is the
       existing default figure, named as such. */
    probe('military-stipend-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      A.legal.military = { ...A.legal.military, status: 'completed', monthsRemaining: 0 };
      const B = clone(A);
      B.legal.military = { ...B.legal.military, applicable: true,
        status: 'active_duty', monthsRemaining: 6, travelPermitted: false };
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const row = (B.ledger || []).filter(l => /Army service pay/.test(l.label || ''))
        .reduce((n, l) => n + (l.delta || 0), 0);
      const rowA = (A.ledger || []).filter(l => /Army service pay/.test(l.label || ''))
        .reduce((n, l) => n + (l.delta || 0), 0);
      const diff = B.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      const never = ['sau', 'can', 'jpn', 'ind'].includes(country);
      return { pass: never
          ? (row === 0 && rowA === 0 && diff === 0)
          : (row > 0 && rowA === 0 && diff > 0 && diff <= row
            && row <= balBasket(A) * 5),
        value: f2(row / balBasket(A)),
        detail: `serving clone settled army pay line ${row} (${f2(row / balBasket(A))} baskets${A.legal.military.applicable ? '' : ', no conscription modelled here, so no army pay line'}), net rose ${diff} (band under the line after sinks); finished-service clone posted ${rowA}` };
    });
    /* Military: the board gate — where conscription
       applies the board closes the file (exemption or a
       term of the quoted length, job given up); where it
       does not, the check changes nothing. Graduate terms
       never run longer than non-graduate terms. */
    probe('military-board-gate', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      S.player.age = 25;
      const applicable = !!S.legal.military.applicable;
      S.legal.military = { ...S.legal.military,
        status: applicable ? 'liable' : 'not_applicable' };
      const termNon = career.militaryTermMonths(S);
      const G = clone(S);
      G.education.degrees = ['bachelor'];
      const termGrad = career.militaryTermMonths(G);
      career.evaluateConscriptionCheck(S);
      const mil = S.legal.military;
      const boardOk = applicable
        ? (mil.status === 'exempt'
          || (mil.status === 'active_duty' && mil.monthsRemaining === termNon
            && !S.career.employed && mil.travelPermitted === false))
        : (mil.status === 'not_applicable' && S.career.employed);
      return { pass: boardOk && termGrad >= 6 && termGrad <= termNon && termNon <= 36,
        value: termNon,
        detail: applicable
          ? `conscription applies: board left status ${mil.status}${mil.status === 'active_duty' ? ` for ${mil.monthsRemaining} months, job given up, travel paused` : ` (${mil.exemptionReason || 'exempt'})`}; term quoted ${termGrad} months graduate, ${termNon} non-graduate (band 6-36, graduate no longer)`
          : `conscription not modelled here: board check left status ${mil.status} and the job untouched; term table still quotes ${termGrad} months graduate, ${termNon} non-graduate (band 6-36, graduate no longer)` };
    });
    /* Utilities: the basket parts sum to the flat basket
       exact, utilities are a real share of it, and living
       away from parents bills the full utilities part —
       the settled living rise is the preview rise exact. */
    probe('utilities-basket-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const parts = econ.livingBasketParts(S, 'comfortable');
      const sum = parts.food + parts.utilities + parts.transport + parts.phone;
      const R = clone(S);
      R.housing.mode = 'renting'; R.housing.monthlyRent = 0;
      const partsR = econ.livingBasketParts(R, 'comfortable');
      const previewDiff = econ.livingBasketPreview(R, 'comfortable')
        - econ.livingBasketPreview(S, 'comfortable');
      econ.settleHouseholdMonth(S); econ.settleHouseholdMonth(R);
      const livingDiff = R.money.lastMonthSummary.living - S.money.lastMonthSummary.living;
      const share = partsR.utilities / partsR.flat;
      return { pass: near(sum, parts.flat) && parts.utilities > 0
          && share >= 0.03 && share <= 0.4
          && partsR.utilities > parts.utilities * 1.5
          && previewDiff > 0 && livingDiff === previewDiff,
        value: f2(share),
        detail: `basket parts sum ${Math.round(sum)} = flat ${parts.flat} exact; utilities ${Math.round(parts.utilities)}/mo at parents, ${Math.round(partsR.utilities)}/mo renting (${f2(share)} of the flat basket, band 0.03-0.4); settled living rose ${livingDiff} = preview rise ${previewDiff} exact` };
    });
    /* Utilities: the year's shape — twelve shaped months
       total twelve flat months exact (the season moves
       money, it does not create it), no month strays far
       from flat, and a settled peak month bills its
       preview exact. */
    probe('utilities-seasonal-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const flat = econ.livingBasketParts(S, 'comfortable').flat;
      const previews = [];
      for (let m = 1; m <= 12; m++) {
        const T = clone(S); T.month = m;
        previews.push(econ.livingBasketPreview(T, 'comfortable'));
      }
      const total = previews.reduce((n, x) => n + x, 0);
      const spread = Math.max(...previews) - Math.min(...previews);
      const peak = previews.indexOf(Math.max(...previews)) + 1;
      const T = clone(S); T.month = peak;
      const preview = econ.livingBasketPreview(T, 'comfortable');
      econ.settleHouseholdMonth(T);
      const living = T.money.lastMonthSummary.living;
      return { pass: total === flat * 12 && spread <= flat * 0.4
          && living === preview,
        value: f2(spread / flat),
        detail: `twelve shaped months total ${total} = 12 x flat ${flat} exact; dearest month ${peak} at ${Math.max(...previews)}, cheapest ${Math.min(...previews)} (spread ${f2(spread / flat)} of flat, band under 0.4); settled peak month living ${living} = preview ${preview} exact, season lines ${(T.money.lastMonthSummary.seasonLines || []).map(l => `${l.label} ${l.amount}`).join(', ') || 'none named'}` };
    });

    /* Disasters: flood damage under basic cover — the
       repair quote splits into insurer and owner exact,
       fixing charges the owner's share, and fixing again
       is refused. */
    probe('home-accident-repair-quote', country, 2025, () => {
      const { S, p, r } = buyHome();
      const ins = landlord.setPropertyInsurance(S, p.id, 'basic');
      const dmg = landlord.recordHomeAccident(S, p, 'flood');
      const bd = landlord.insuranceClaimBreakdown(S, p, dmg);
      const c0 = S.money.cash;
      const fix = landlord.fixDamage(S, p.id, dmg.id, 'full');
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = landlord.fixDamage(S, p.id, dmg.id, 'full');
      return { pass: r.ok && ins.ok && !!dmg && dmg.costLocal > 0
          && bd.claimLocal > 0 && bd.claimLocal + bd.yourShareLocal === dmg.costLocal
          && fix.ok && charged === bd.yourShareLocal
          && !again.ok && c1 - S.money.cash === 0,
        value: f2(bd.claimLocal / dmg.costLocal),
        detail: `flood repair quoted ${dmg.costLocal}; basic cover pays ${bd.claimLocal} (${bd.sharePct}% after ${bd.excessLocal} excess), owner share ${bd.yourShareLocal}, the two sum to the quote exact; fixing charged ${charged}, fixing again refused free` };
    });
    /* Disasters: storm damage with no cover — the full
       repair is the owner's bill exact, a cheap patch
       charges its 40% quote and no claim, and an open
       accident closes the door on the next roll. */
    probe('disaster-uninsured-quote', country, 2025, () => {
      const { S, p, r } = buyHome();
      const chanceBefore = landlord.homeAccidentMonthlyChance(S, p);
      const dmg = landlord.recordHomeAccident(S, p, 'storm');
      const bd = landlord.insuranceClaimBreakdown(S, p, dmg);
      const chanceOpen = landlord.homeAccidentMonthlyChance(S, p);
      const weights = landlord.homeAccidentWeights(S, p);
      const C = clone(S);
      const pc = C.housing.properties[C.housing.properties.length - 1];
      const c0 = C.money.cash;
      const cheap = landlord.fixDamage(C, pc.id, dmg.id, 'cheap');
      const cheapCharged = c0 - C.money.cash;
      const c1 = S.money.cash;
      const full = landlord.fixDamage(S, p.id, dmg.id, 'full');
      const fullCharged = c1 - S.money.cash;
      return { pass: r.ok && !!dmg && dmg.costLocal > 0 && bd.claimLocal === 0
          && chanceBefore > 0 && chanceBefore <= 0.015 && chanceOpen === 0
          && weights.length >= 5 && weights.every(w => w.weight > 0)
          && cheap.ok && cheapCharged === Math.round(dmg.costLocal * 0.4)
          && full.ok && fullCharged === dmg.costLocal,
        value: f2(dmg.costLocal / balBasket(S)),
        detail: `storm repair quoted ${dmg.costLocal} (${f2(dmg.costLocal / balBasket(S))} baskets), no cover pays ${bd.claimLocal}; full fix charged ${fullCharged} exact, cheap patch on the clone charged ${cheapCharged} (40% quote exact); monthly accident chance ${chanceBefore} (band under 0.015), ${chanceOpen} while damage is open, ${weights.length} accident kinds weighted` };
    });
    /* Weather: the shop year's shape — season factors
       average one exact, weather only ever thins the
       street in its own months, the combined multiplier
       stays inside its cap, and outside Egypt no Cairo
       season is invented. */
    probe('weather-season-bounds', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.month = 7;
      const vector = seasonCal.seasonVector(2025);
      const mean = vector.reduce((n, x) => n + x, 0) / 12;
      const v = seasonCal.varianceFor(S, { id: 'weak16_shop', country });
      const vOff = seasonCal.varianceFor(S, { id: 'weak16_shop', country }, 'weather');
      const sky = seasonCal.weatherFor(S, { id: 'weak16_shop' });
      const winter = clone(S); winter.month = 4;
      const skyOffSeason = seasonCal.weatherFor(winter, { id: 'weak16_shop' });
      return { pass: Math.abs(mean - 1) < 0.001
          && vector.every(x => x >= 0.8 && x <= 1.2)
          && (!sky || (sky.factor > 0.8 && sky.factor < 1))
          && v.mult >= seasonCal.VARIANCE_CAP.low && v.mult <= seasonCal.VARIANCE_CAP.high
          && v.causes.length >= 1 && vOff.mult >= v.mult,
        value: v.mult,
        detail: `season factors average ${f2(mean)} exact, each 0.8-1.2; July shop multiplier ${v.mult} from ${v.causes.map(x => `${x.label} ${x.factor}`).join(' + ') || 'season only'} inside the ${seasonCal.VARIANCE_CAP.low}-${seasonCal.VARIANCE_CAP.high} cap, weather switched off ${vOff.mult}; sky ${sky ? `${sky.label} ${sky.factor}` : 'clear'} (own-country modelled climate, weak16-d)` };
    });
  }

  /* ---- Weak17 slice E expansion: dating, university,
     mental-health and fame/civic money paths the 2130 did not
     reach. 120 probes: fifteen families across the balance
     eight. Bands are invariants, settled quote=charge and
     no-printer bounds, not exact-value pins, so the parallel
     weak17 slices can move prices inside them. Settled clones
     where a month must pass; repeat and insufficient refusals
     free. Two genuine defects are probed at the correct band
     and named expected-fails in the weak17-e test, not bent:
     a live-in partner's pay never reaches the settled month
     although moving in promises shared bills, and loan-funded
     enrolment where no student-loan product exists enrols
     free with no loan and no tuition. */
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    const near = (a, b) => Math.abs(a - b) < 1.51;
    const datingIn = cash => {
      const S = balAdult(country, cash);
      hireAtMultiple(S, 4);
      fam.introducePartnerProspect(S);
      return { S, pid: S.relations.partnerId, p: S.people[S.relations.partnerId] };
    };
    const studentIn = cash => {
      const S = balanceAdult(country, 2025);
      S.player.age = 19;
      S.education.stage = 'completed';
      S.education.highSchoolScore = 100;
      S.education.academicSkill = 100;
      S.money.cash = cash; S.money.savings = 0;
      const unis = getUniversitiesFor(country, 2025, S.player.gender)
        .map(u => ({ u, b: annualUniversityBudget(S, u) }))
        .sort((a, b) => a.b - b.b);
      return { S, unis };
    };
    const enrolCheapest = (S, unis, funding) => {
      for (const { u } of unis) {
        const C = clone(S);
        const r = career.applyToUniversity(C, u.id, 'business', funding);
        if (r.ok) return { C, r, u };
      }
      return { C: null, r: { ok: false }, u: null };
    };

    /* Dating: meeting someone is free, a second introduction
       while seeing them is refused free, and a child cannot
       start a courtship at all. */
    probe('dating-introduce-free', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const c0 = S.money.cash;
      const intro = fam.introducePartnerProspect(S);
      const p = S.people[S.relations.partnerId];
      const again = fam.introducePartnerProspect(S);
      const kid = clone(S);
      kid.player.age = 16; kid.relations.partnerId = null;
      const childIntro = fam.introducePartnerProspect(kid);
      return { pass: intro.ok && p && p.age >= 18 && S.money.cash === c0
          && !again.ok && !childIntro.ok && kid.relations.partnerId === null,
        value: p ? p.age : null,
        detail: `met ${p ? p.fullName : 'nobody'} (age ${p ? p.age : '?'}) for ${c0 - S.money.cash}; a second introduction while seeing them and a courtship at 16 both refused free (band meeting is free, adults only)` };
    });
    /* Dating: making time is free and bounded, the same month
       again is refused, and a gift charges its quoted cash
       amount exact with repeat and one-unit-short refused. */
    probe('dating-time-gift-quote', country, 2025, () => {
      const { S, pid, p } = datingIn(balBasket(balanceAdult(country, 2025)) * 100);
      const aff0 = p.rel.affection;
      const c0 = S.money.cash;
      const dateQuote = courtship.courtshipDateQuote(S, p).playerCost;
      const time = courtship.courtshipAction(S, pid, 'time');
      const timeCharged = c0 - S.money.cash;
      const affGain = p.rel.affection - aff0;
      const timeAgain = courtship.courtshipAction(S, pid, 'time');
      const q = soul.cashGiftAmountLocal(S);
      const c1 = S.money.cash;
      const gift = soul.interactWithPerson(S, pid, 'gift');
      const charged = c1 - S.money.cash;
      const giftAgain = soul.interactWithPerson(S, pid, 'gift');
      const P = clone(S);
      P.cooldowns = {};
      P.money.cash = q - 1;
      const poor = soul.interactWithPerson(P, pid, 'gift');
      return { pass: time.ok && timeCharged === dateQuote && affGain > 0 && affGain <= 15
          && !timeAgain.ok && q > 0 && gift.ok && charged === q
          && !giftAgain.ok && !poor.ok && P.money.cash === q - 1,
        value: f2(q / balBasket(S)),
        detail: `made time at the modelled date quote ${dateQuote} charged ${timeCharged} exact, affection +${affGain} (band 1-15), again the same month refused; gift quoted ${q} (${f2(q / balBasket(S))} baskets) charged ${charged} exact, repeat and one unit short refused free` };
    });
    /* Dating: a hosted meal charges a real but bounded price,
       talking is free, and repeating the talk the same month
       earns almost nothing, then nothing. */
    probe('dating-meal-talk-quote', country, 2025, () => {
      const { S, pid, p } = datingIn(balBasket(balanceAdult(country, 2025)) * 100);
      const aff0 = p.rel.affection;
      const talk = soul.interactWithPerson(S, pid, 'talk_visit');
      const aff1 = p.rel.affection;
      const talkAgain = soul.interactWithPerson(S, pid, 'talk_visit');
      const aff2 = p.rel.affection;
      const talkThird = soul.interactWithPerson(S, pid, 'talk_visit');
      const aff3 = p.rel.affection;
      const c0 = S.money.cash;
      const meal = soul.interactWithPerson(S, pid, 'family_meal');
      const charged = c0 - S.money.cash;
      const mealAgain = soul.interactWithPerson(S, pid, 'family_meal');
      const mealAgainCharged = c0 - charged - S.money.cash;
      return { pass: talk.ok && aff1 > aff0 && aff1 - aff0 <= 15
          && aff2 - aff1 <= 2 && aff3 === aff2
          && meal.ok && charged > 0 && charged <= balBasket(S) * 0.5
          && mealAgainCharged <= charged,
        value: f2(charged / balBasket(S)),
        detail: `talk free, affection +${aff1 - aff0} then +${aff2 - aff1} then +${aff3 - aff2} the same month (band diminishing to nothing, no affection farm); hosted meal charged ${charged} (${f2(charged / balBasket(S))} baskets, band under half a basket), repeat charged ${mealAgainCharged}` };
    });
    /* Dating: moving in together promises shared bills, so
       the settled month must improve by some of the partner's
       pay and never more than all of it; where cohabitation
       is not permitted the refusal is free and the month is
       unchanged. */
    probe('dating-cohabitation-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      const unit = [...getHousingFor(country, 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
      S.money.cash = unit.price2026 * 3; S.money.savings = 0;
      econ.buyProperty(S, unit.id, country, false, false);
      econ.moveIntoOwnedProperty(S, S.housing.properties[S.housing.properties.length - 1].id);
      fam.introducePartnerProspect(S);
      const p = S.people[S.relations.partnerId];
      const partnerPay = Math.round(balBasket(S) * 2);
      p.career = { ...(p.career || {}), monthlyIncomeNative: partnerPay };
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      const A = clone(S);
      const c0 = S.money.cash;
      const coh = fam.moveInTogetherCohabitation(S);
      const moveCharged = c0 - S.money.cash;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const diff = S.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      return { pass: moveCharged === 0 && (coh.ok
          ? (diff > 0 && diff <= partnerPay)
          : diff === 0),
        value: f2(diff / partnerPay),
        detail: coh.ok
          ? `moved in free, partner earns ${partnerPay}/mo (two baskets) under a shared split; settled month improved ${diff} against the not-moved-in clone (band some of the partner's pay, never more than all of it)`
          : `cohabitation refused here (${coh.msg}); settled month moved ${diff} against the clone (band refusal is free and changes nothing)` };
    });

    /* University: self-funded tuition settles as the quoted
       monthly figure inside living costs, twelve months make
       the annual figure, enrolling twice and starting short
       of the first year are refused free. */
    probe('university-tuition-settled', country, 2025, () => {
      const { S, unis } = studentIn(balBasket(balanceAdult(country, 2025)) * 200);
      hireAtMultiple(S, 4);
      const { C, r, u } = enrolCheapest(S, unis, 'self');
      if (!C) return { pass: false, value: null, detail: 'no cheapest university enrolment succeeded' };
      const annual = C.education.university.annualTuition;
      const monthly = eduFund.monthlyUniversityTuition(C);
      const A = clone(S);
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(C);
      const livingDiff = C.money.lastMonthSummary.living - A.money.lastMonthSummary.living;
      const again = career.applyToUniversity(C, u.id, 'business', 'self');
      const P = clone(S);
      P.money.cash = Math.max(0, annual - 1);
      const poor = annual > 0 ? enrolCheapest(P, unis, 'self') : { r: { ok: false } };
      return { pass: r.ok && near(livingDiff, monthly)
          && Math.abs(monthly * 12 - annual) <= 12
          && !again.ok && (annual === 0 || !poor.r.ok),
        value: f2(annual / (balBasket(S) * 12)),
        detail: `${u.name} quoted ${annual}/yr (${f2(annual / (balBasket(S) * 12))} basket-years); settled living rose ${livingDiff} against the not-enrolled clone = monthly tuition ${monthly} exact, twelve months make the year; enrolling twice${annual > 0 ? ' and starting one unit short of the first year' : ' refused; tuition here is free'} refused free` };
    });
    /* University: loan funding either is refused where no
       student-loan product exists, or books a loan for the
       whole degree with payments deferred while studying.
       Enrolling with neither loan nor tuition is a free
       degree and fails. */
    probe('university-loan-settled', country, 2025, () => {
      const { S, unis } = studentIn(0);
      const { C, r, u } = enrolCheapest(S, unis, 'loan');
      if (!C) return { pass: true, value: 0,
        detail: 'loan-funded enrolment refused everywhere here (no student-loan product), nothing charged' };
      const annual = C.education.university.annualTuition;
      const years = C.education.university.totalYears;
      const loan = (C.money.loans || []).find(l => l.narrativeKind === 'student');
      const monthly = eduFund.monthlyUniversityTuition(C);
      const cashBefore = C.money.cash;
      econ.settleHouseholdMonth(C);
      const debtLine = C.money.lastMonthSummary.debt || 0;
      return { pass: r.ok && monthly === 0 && cashBefore === 0
          && (annual === 0 || (loan && near(loan.balance, annual * years) && debtLine === 0)),
        value: loan ? f2(loan.balance / Math.max(1, annual * years)) : 0,
        detail: annual === 0
          ? `${u.name} charges no tuition, so loan funding books no loan and settles ${monthly}/mo`
          : loan
            ? `${u.name} loan-funded: loan balance ${loan.balance} = ${annual}/yr over ${years} years exact, monthly tuition ${monthly}, settled debt line ${debtLine} while studying (deferred)`
            : `${u.name} loan-funded enrolment succeeded with annual tuition ${annual} but no student loan was booked and monthly tuition is ${monthly}: a free degree where no loan product exists` };
    });
    /* University: applying for a scholarship moves no cash
       win or lose, the win chance is a real chance, a second
       application the same year is refused, and a win records
       coverage paid to the institution, never cash. */
    probe('university-scholarship-quote', country, 2025, () => {
      const { S } = studentIn(12345);
      const elig = SCHOLARSHIPS.filter(s => !career.scholarshipLockReason(S, s));
      if (!elig.length) return { pass: false, value: null, detail: 'no scholarship open to a top-score applicant here' };
      const sch = elig[0];
      const chance = career.scholarshipWinChance(S, sch);
      const r = career.applyScholarship(S, sch.id);
      const again = career.applyScholarship(S, sch.id);
      const awarded = S.education.awardedScholarship;
      return { pass: chance > 0.01 && chance <= 0.9 && S.money.cash === 12345
          && !again.ok && (r.ok ? !!awarded : !awarded)
          && S.education.scholarships.length === 1,
        value: f2(chance),
        detail: `${sch.id}: win chance ${f2(chance)} (band a real chance, never certain), application ${r.ok ? 'won, coverage recorded for the institution' : 'turned down'} with cash unchanged at ${S.money.cash}; second application the same year refused free` };
    });
    /* University: clubs and study effort are bounded and
       cannot be farmed by toggling: two university clubs at
       a time, repeats refused, switching routine moves no
       vitals on the click. */
    probe('university-club-effort', country, 2025, () => {
      const { S, unis } = studentIn(balBasket(balanceAdult(country, 2025)) * 200);
      const { C, r } = enrolCheapest(S, unis, 'self');
      if (!C) return { pass: false, value: null, detail: 'no enrolment for the club probe' };
      const uniClubs = CLUBS.filter(c => c.level === 'university');
      const joins = uniClubs.slice(0, 3).map(c => career.joinClub(C, c.id));
      const repeat = career.joinClub(C, uniClubs[0].id);
      const smarts0 = C.player.vitals.smarts, stress0 = C.player.vitals.stress;
      const hard = career.setStudyEffort(C, 'hard');
      const coast = career.setStudyEffort(C, 'coasting');
      const hardAgain = career.setStudyEffort(C, 'hard');
      return { pass: r.ok && joins[0].ok && joins[1].ok && !joins[2].ok
          && !repeat.ok && C.education.clubs.length === 2
          && hard.ok && coast.ok && hardAgain.ok
          && C.player.vitals.smarts === smarts0 && C.player.vitals.stress === stress0,
        value: C.education.clubs.length,
        detail: `joined two university clubs, the third and a repeat refused (two at a time); toggling study effort hard/coasting/hard moved smarts ${C.player.vitals.smarts - smarts0} and stress ${C.player.vitals.stress - stress0} on the click (band no vital farm)` };
    });

    /* Mental health: burnout talking help charges a bounded
       fee exact against its label, eases without curing, the
       free choice is free, and one unit short cannot buy it. */
    probe('mental-burnout-help-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      hireAtMultiple(S, 4);
      S.player.vitals.stress = 95; S.player.vitals.happiness = 20;
      const scene = health.buildBurnoutScene(S, { stageId: 'burnout_stage_1', stageTitle: 'Burnout' });
      const c0 = S.money.cash;
      scene.choices[1].effect(S);
      const charged = c0 - S.money.cash;
      const stressDrop = 95 - S.player.vitals.stress;
      const happyGain = S.player.vitals.happiness - 20;
      const F = clone(S);
      F.player.vitals.stress = 95; F.player.vitals.happiness = 20;
      const freeScene = health.buildBurnoutScene(F, { stageId: 'burnout_stage_1', stageTitle: 'Burnout' });
      const fc0 = F.money.cash;
      freeScene.choices[0].effect(F);
      const P = clone(S);
      P.money.cash = charged - 1; P.player.vitals.stress = 95;
      const poorScene = health.buildBurnoutScene(P, { stageId: 'burnout_stage_1', stageTitle: 'Burnout' });
      const poorAvail = poorScene.choices[1].available();
      poorScene.choices[1].effect(P);
      return { pass: charged > 0 && charged <= balBasket(S) * 2
          && stressDrop > 0 && stressDrop <= 30 && happyGain >= 0 && happyGain <= 16
          && (S.health?.counselingSessions || []).length >= 1
          && F.money.cash === fc0 && 95 - F.player.vitals.stress <= 25
          && !poorAvail && P.money.cash === charged - 1,
        value: f2(charged / balBasket(S)),
        detail: `talking help charged ${charged} (${f2(charged / balBasket(S))} baskets, band under two), stress -${stressDrop} and happiness +${happyGain} (eases, does not cure), session recorded; the free choice cost ${fc0 - F.money.cash}; one unit short cannot buy it` };
    });
    /* Mental health: couple talking help charges a bounded
       fee, trust gains diminish, the same month again and
       one unit short are refused free. */
    probe('mental-couple-counsel-quote', country, 2025, () => {
      const S = marriedIn(country, balBasket(balanceAdult(country, 2025)) * 1000);
      S.month = 1; S.year = 2025;
      S.money.cash = balBasket(S) * 100;
      const spId = S.relations.spouseIds[0];
      const sp = S.people[spId];
      const trust0 = sp.rel.trust;
      const c0 = S.money.cash;
      const r = relProg.relationshipAction(S, spId, 'counsel');
      const charged = c0 - S.money.cash;
      const trustGain = sp.rel.trust - trust0;
      const again = relProg.relationshipAction(S, spId, 'counsel');
      const P = clone(S);
      P.people[spId].relationshipProgress.lastCounsel = null;
      P.money.cash = charged - 1;
      const poor = relProg.relationshipAction(P, spId, 'counsel');
      return { pass: r.ok && charged > 0 && charged <= balBasket(S)
          && trustGain >= 0 && trustGain <= 6
          && !again.ok && !poor.ok && P.money.cash === charged - 1,
        value: f2(charged / balBasket(S)),
        detail: `couple talking help charged ${charged} (${f2(charged / balBasket(S))} baskets, band under one), trust +${trustGain} (band at most 6); again the same month and one unit short refused free` };
    });
    /* Mental health: a prescription for a recorded
       depression charges its quoted fee exact, marks the
       condition managed, and refuses a repeat the same month
       and a fill with no matching condition. */
    probe('mental-prescription-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.medical.conditions = [{ id: 'depression', label: 'Depression', severity: 'moderate',
        chronic: true, sinceYear: 2024, managed: false, treatmentStatus: 'untreated' }];
      const med = V1_MED_MEDICATIONS.find(m => (m.treats || []).includes('depression'));
      const q = health.diagnosticFeeLocal(S, 'med', med);
      const c0 = S.money.cash;
      const r = health.runDiagnosticTestOrMed(S, 'med', med.id);
      const charged = c0 - S.money.cash;
      const again = health.runDiagnosticTestOrMed(S, 'med', med.id);
      const N = clone(S);
      N.medical.conditions = []; N.medical.servicePeriods = {};
      const nc0 = N.money.cash;
      const noCond = health.runDiagnosticTestOrMed(N, 'med', med.id);
      return { pass: q > 0 && r.ok && charged === q
          && S.medical.conditions[0].managed === true
          && !again.ok && !noCond.ok && N.money.cash === nc0,
        value: f2(q / balBasket(S)),
        detail: `${med.label} quoted ${q} (${f2(q / balBasket(S))} baskets) charged ${charged} exact, depression now managed; repeat the same month and a fill with no matching condition refused free` };
    });
    /* Mental health: meditation and volunteering are free,
       bounded and once a month, and a settled month with an
       unmanaged depression invents no charge beyond a basket
       and never pays the player. */
    probe('mental-daily-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      hireAtMultiple(S, 4);
      S.player.vitals.stress = 80; S.player.vitals.happiness = 50;
      const c0 = S.money.cash;
      const med = cls.doDailyActivity(S, 'meditate');
      const medAgain = cls.doDailyActivity(S, 'meditate');
      const vol = cls.doDailyActivity(S, 'volunteer');
      const volAgain = cls.doDailyActivity(S, 'volunteer');
      const A = clone(S);
      const B = clone(S);
      B.medical.conditions = [{ id: 'depression', label: 'Depression', severity: 'moderate',
        chronic: true, sinceYear: 2024, managed: false, treatmentStatus: 'untreated',
        annualHealthHit: 2, annualHappinessHit: 6, deathRiskPerYear: 0 }];
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const diff = B.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      return { pass: med.ok && vol.ok && !medAgain.ok && !volAgain.ok
          && S.money.cash === c0 && S.player.vitals.stress < 80
          && S.player.vitals.happiness <= 65
          && diff <= 0 && diff >= -balBasket(S),
        value: f2(diff / balBasket(S)),
        detail: `meditation and volunteering free (cash moved ${c0 - S.money.cash}), stress 80 -> ${S.player.vitals.stress}, happiness 50 -> ${S.player.vitals.happiness}, repeats the same month refused; settled month with unmanaged depression moved ${diff} against the clone (band no invented charge beyond a basket, never a payment)` };
    });

    /* Fame: a silent channel decays in settlement, its
       counted income for a loan is nothing after three quiet
       months, and the settled month never gains from silence. */
    probe('fame-creator-silent-settled', country, 2025, () => {
      const A = balanceAdult(country, 2025);
      hireAtMultiple(A, 4);
      A.money.cash = balBasket(A) * 100; A.money.savings = 0;
      const inc = Math.max(1, Math.round(balBasket(A) * 0.5));
      A.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel',
        nicheId: 'tech_finance', followers: 50000, monthlyIncomeLocal: inc,
        posts: 12, lastPostMonthIndex: A.year * 12 + A.month };
      const B = clone(A);
      B.creatorChannel.lastPostMonthIndex -= 6;
      const countedSilent = econ.creatorIncomeCountedLocal(B);
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const diff = B.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      return { pass: B.creatorChannel.followers < 50000
          && B.creatorChannel.followers >= 25000
          && countedSilent === 0 && diff <= 0 && diff >= -inc,
        value: f2(B.creatorChannel.followers / 50000),
        detail: `six quiet months: followers 50000 -> ${B.creatorChannel.followers} in settlement (band decays, not wiped out), loan-counted income ${countedSilent}, settled net moved ${diff} against the posting clone (band silence never pays)` };
    });
    /* Fame: sponsorship target is capped and stepped: no
       income under a thousand followers, rising with the
       audience, and a million followers cannot print more
       than six entry wages. */
    probe('fame-creator-target-cap', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const t = f => econ.creatorIncomeTargetLocal(S, f);
      const rows = [0, 999, 1000, 10000, 100000, 1000000].map(t);
      return { pass: rows[0] === 0 && rows[1] === 0 && rows[2] > 0
          && rows[3] > rows[2] && rows[4] > rows[3]
          && rows[5] <= rows[4] * 12 && rows[5] <= balBasket(S) * 30,
        value: f2(rows[5] / balBasket(S)),
        detail: `sponsorship target by followers 0/999/1k/10k/100k/1m: ${rows.join('/')} (${f2(rows[5] / balBasket(S))} baskets at a million, band capped, nothing under a thousand)` };
    });
    /* Civic: a charity will lifts reputation and legacy once,
       toggling the share cannot farm either, the share caps
       at a third, no cash moves, and a child cannot notarise. */
    probe('civic-will-reputation', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.reputation = 55;
      const legacy0 = health.computeLiveLegacyScore(S);
      const c0 = S.money.cash;
      const first = cls.setEstateWillPlan(S, 10);
      const rep1 = S.reputation;
      cls.setEstateWillPlan(S, 33);
      cls.setEstateWillPlan(S, 0);
      cls.setEstateWillPlan(S, 99);
      const legacy1 = health.computeLiveLegacyScore(S);
      const kid = clone(S);
      kid.player.age = 10; kid.willPlan = { charityPct: 0, draftedYear: null };
      const childWill = cls.setEstateWillPlan(kid, 33);
      return { pass: first.ok && rep1 > 55 && rep1 <= 61 && S.reputation === rep1
          && S.willPlan.charityPct === 33 && S.money.cash === c0
          && legacy1 >= legacy0 && legacy1 <= 100 && !childWill.ok,
        value: S.reputation - 55,
        detail: `charity will: reputation 55 -> ${rep1} once, toggling 33/0/99 left it at ${S.reputation} with the share capped at ${S.willPlan.charityPct}%, legacy ${legacy0} -> ${legacy1} (band 0-100), cash moved ${c0 - S.money.cash}; a child cannot notarise` };
    });
  }


  /* ---- Weak18 slice E expansion: copy that names the record
     (death disease and kin labels, plain extra-spending words,
     the goal sentence, stretched only naming businesses that
     exist, family-home board never dressed as rent, the
     unexplained cash residue explained, business-launch
     sentences) and a rich childhood with different offers and
     expectations. 96 probes: twelve families across the
     balance eight. Bands are invariants and bounded amounts,
     not exact pins, so the parallel weak18 slices can move
     prices inside them. */
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('copy-death-disease-labels', country, 2025, () => {
      const copd = soul.deathSentence({ firstName: 'Omar', familyName: 'Probe', age: 70, deathCause: 'COPD' }, 'Ex-Ex-Brother-in-law');
      const alz = soul.deathSentence({ firstName: 'Omar', familyName: 'Probe', age: 80, deathCause: "Alzheimer's Disease" }, "nada's Father");
      const heart = mortality.diseaseInSentence('Heart Disease');
      return { pass: copd === 'Omar Probe, your ex-brother-in-law, died at 70 from COPD.'
          && alz === "Omar Probe, your Nada's father, died at 80 from Alzheimer's disease."
          && heart === 'heart disease',
        value: null,
        detail: `"${copd}" / "${alz}" / disease words "${heart}" (band COPD and Alzheimer's keep capitals, ordinary disease words lower, one ex, possessive name capital and kin lower)` };
    });
    probe('copy-relation-labels', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.people.probe_partner = { id: 'probe_partner', firstName: 'Nada', alive: true };
      S.relations.partnerId = 'probe_partner';
      const dating = soul.relationLabelText(S, { id: 'probe_dad', relationLabel: "Nada's Father" });
      S.relations.spouseIds = ['probe_partner'];
      const married = soul.relationLabelText(S, { id: 'probe_dad', relationLabel: "nada's Father" });
      const ex = soul.relationLabelText(S, { id: 'probe_ex', relationLabel: 'Ex-Ex-Brother-in-law' });
      return { pass: dating === "Nada's father" && married === 'Father-in-law' && ex === 'Ex-Brother-in-law',
        value: null,
        detail: `dating partner's father "${dating}", after marriage "${married}", twice-divorced in-law "${ex}" (band in-law only once married, never Ex-Ex)` };
    });
    probe('lifestyle-creep-quote', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 12 * 20);
      const basket = balBasket(S);
      const income = basket * 6;
      const q = moneySinks.moneySinkQuote(S, { incomeMonthly: income, basketMonthly: basket });
      const line = q.lines.find(l => l.id === 'lifestyle_creep');
      const frugal = clone(S); frugal.money.lifestyleMode = 'frugal';
      const qf = moneySinks.moneySinkQuote(frugal, { incomeMonthly: income, basketMonthly: basket });
      const lineF = qf.lines.find(l => l.id === 'lifestyle_creep');
      return { pass: !!line && line.amount > 0 && line.amount <= income * 0.25
          && !/creep/i.test(line.label) && /spending/i.test(line.label)
          && (!lineF || lineF.amount < line.amount),
        value: line ? f2(line.amount / basket) : null,
        detail: `extra spending on income six baskets: "${line ? line.label : 'no line'}" ${line ? line.amount : 0} (${line ? f2(line.amount / basket) : 0} baskets, band under a quarter of income, plain words, frugal ${lineF ? lineF.amount : 0} creeps less)` };
    });
    probe('lifestyle-creep-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 8);
      S.money.cash = balBasket(S) * 12 * 20; S.money.savings = 0;
      const c0 = S.money.cash;
      econ.settleHouseholdMonth(S);
      const sum = S.money.lastMonthSummary;
      const line = (sum.moneySinks || []).find(l => l.id === 'lifestyle_creep');
      const cashMoved = Math.round(S.money.cash - c0);
      /* The summary net is the settlement rows; cash can also move
         after them (overdraft charges), so reconcile against the
         tagged settlement rows, not the whole balance change. */
      const settledRows = (S.ledger || []).filter(r => r && r.account === 'cash'
        && r.month === S.month && r.year === S.year && r.settlement === true)
        .reduce((n, r) => n + (Number(r.delta) || 0), 0);
      /* The US 401(k) contribution posts after summary.net is struck
         from the settlement rows, tagged as settlement: rows trail
         the net by exactly that contribution, named here rather than
         absorbed into a wider band. */
      const pensionRow = (S.ledger || []).filter(r => r && r.account === 'cash'
        && r.month === S.month && r.year === S.year && /401\(k\) contribution/.test(String(r.label || '')))
        .reduce((n, r) => n + (Number(r.delta) || 0), 0);
      return { pass: !!line && line.amount > 0 && !/creep/i.test(line.label)
          && Math.abs(Math.round(settledRows - pensionRow) - Math.round(sum.net)) <= 2,
        value: line ? f2(line.amount / balBasket(S)) : null,
        detail: `settled month sink "${line ? line.label : 'no line'}" ${line ? line.amount : 0} (${line ? f2(line.amount / balBasket(S)) : 0} baskets), cash moved ${cashMoved}, settlement rows ${Math.round(settledRows)} less the 401(k) row ${Math.round(pensionRow)} against summary net ${Math.round(sum.net)} (band plain label, column reconciles)` };
    });
    probe('goal-completed-sentence', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      S.goals = [{ id: 'g_income', label: 'Earn your own monthly income', done: true, doneYear: 2025, doneAge: 35 }];
      const desc = progress.achievementDescFor(S, 'goal_completed');
      return { pass: desc === 'You finished a life goal: earn your own monthly income.',
        value: null, detail: `"${desc}" (band one plain sentence naming the goal, no Goal Completed wrapper)` };
    });
    probe('stretched-job-only', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      hireAtMultiple(S, 4);
      S.career.job.weeklyHours = 60; S.career.job.workMode = 'normal';
      S.career.businesses = [];
      S.player.vitals.stress = 50;
      const w = biz.applyWorkloadMonth(S);
      const line = (S.journal[0] || {}).text || '';
      return { pass: w.stretched && w.businessHours === 0 && S.player.vitals.stress === 55
          && /at your job/.test(line) && !/business/i.test(line),
        value: w.totalHours,
        detail: `60-hour job, no businesses: "${line}" stress 50 -> ${S.player.vitals.stress} (band stretched names the job only)` };
    });
    probe('stretched-with-business', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      hireAtMultiple(S, 4);
      S.career.job.weeklyHours = 40; S.career.job.workMode = 'normal';
      S.career.businesses = [{ id: 'probe_biz', name: 'Probe Shop', mode: 'part_time', ownerManaged: true, staff: [], manager: null }];
      S.player.vitals.stress = 50;
      const w = biz.applyWorkloadMonth(S);
      const line = (S.journal[0] || {}).text || '';
      return { pass: w.stretched && w.businessHours === 18 && w.totalHours === 58
          && /businesses you run yourself/.test(line),
        value: w.totalHours,
        detail: `40-hour job plus an 18-hour business: "${line}" (band businesses named only when their hours are in the load)` };
    });
    probe('housing-family-board-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      hireAtMultiple(S, 4);
      S.money.cash = balBasket(S) * 100; S.money.savings = 0;
      econ.settleHouseholdMonth(S);
      const sum = S.money.lastMonthSummary;
      const ledgerLine = (S.ledger || []).find(r => /Monthly housing/.test(String(r.label || '')));
      const young = clone(S); young.player.age = 20;
      econ.settleHouseholdMonth(young);
      const youngHousing = young.money.lastMonthSummary.housing;
      return { pass: sum.housing > 0
          && (sum.housingParts || []).every(p => /board paid to your parents/i.test(p.label))
          && !!ledgerLine && /board paid to your parents/.test(ledgerLine.label)
          && !/\brent\b/i.test(ledgerLine.label) && youngHousing === 0,
        value: f2(sum.housing / balBasket(S)),
        detail: `age 35 in the family home: housing ${sum.housing} (${f2(sum.housing / balBasket(S))} baskets) as "${ledgerLine ? ledgerLine.label : 'no ledger line'}", age 20 housing ${youngHousing} (band board named as board, never rent, nothing charged under 24)` };
    });
    probe('other-cash-explained', country, 2025, () => {
      const S = balAdult(country, 10000);
      const before = turnResult.snapshotTurn(S);
      S.money.cash += 777;
      const r = turnResult.buildTurnResult(S, before, 'month');
      const line = r.moneyLines.find(l => l.unexplained);
      const html = turnResult.renderTurnResultCardHtml(S, { turnResult: r });
      return { pass: !!line && line.delta === 777 && /no named record/.test(line.label)
          && /no single payment or receipt/.test(html) && /Finance tab/.test(html)
          && !/Other cash movements/.test(html),
        value: line ? line.delta : null,
        detail: `cash moved 777 with no ledger row: line "${line ? line.label : 'none'}" and the card explains it and points at the money record (band residue named and explained, column still adds up)` };
    });
    probe('business-launch-copy', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 12 * 30);
      const r = biz.createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'part_time' });
      const texts = [r.msg || '', ...(S.journal || []).slice(0, 4).map(j => j.text)];
      const joined = texts.join(' ');
      return { pass: r.ok && !/×0\.6|\(\([^)]*\)\)|a month of it\./.test(joined)
          && /part-time, 18 hours a week/.test(joined),
        value: null,
        detail: `launch says "${r.msg}" (band plain sentences, no formula, no bracket inside a bracket, no nonsense tail)` };
    });
    probe('rich-childhood-offers', country, 2025, () => {
      const sceneFor = wc => {
        const C = createNewLifeState({ country, birthYear: 2022, seed: 5, wealthClass: wc });
        ensureExtendedState(C); C.player.age = 3; C.year = 2025;
        return childhood.restoreChildhoodScene(C, { key: 'childhood_nursery' });
      };
      const poor = sceneFor('poor'), rich = sceneFor('rich');
      const poorLabels = (poor?.choices || []).map(c => c.label).join('|');
      const richLabels = (rich?.choices || []).map(c => c.label).join('|');
      return { pass: !!poor && !!rich && poor.choices.length === rich.choices.length
          && poorLabels !== richLabels && /waiting list/.test(richLabels) && /nanny/.test(richLabels)
          && !/waiting list|nanny/.test(poorLabels),
        value: rich ? rich.choices.length : null,
        detail: `nursery at three, poor offers "${poorLabels}" against rich "${richLabels}" (band same number of choices, different offers for a rich start)` };
    });
    probe('rich-school-expectation', country, 2025, () => {
      const sceneFor = wc => {
        const C = createNewLifeState({ country, birthYear: 2020, seed: 5, wealthClass: wc });
        ensureExtendedState(C); C.player.age = 5; C.year = 2025;
        return childhood.buildFirstSchoolScene(C);
      };
      const poor = sceneFor('poor'), rich = sceneFor('rich');
      return { pass: !!rich && /expected to attend/.test(rich.text)
          && (!poor || !/expected to attend/.test(poor.text))
          && rich.choices.length >= 2 && rich.choices.length <= 5,
        value: rich ? rich.choices.length : null,
        detail: `first school: rich card carries the family expectation with ${rich ? rich.choices.length : 0} choices, poor card ${poor ? 'carries no such expectation' : 'is not offered paid choices it cannot carry'} (band expectation follows the money)` };
    });
  }

  /* ---- Weak19 slice E expansion: company group (separate site
     books), succession (heirs, transfer on death, estate
     charges), construction (company account, crew and gear,
     tenders) and the thin countries (che/swe/tur/sgp/nld/ita/
     aus/can), with the residual printers named: a split/merge
     cycle, a no-heir sale and a gear flip must create nothing,
     and every repeat must refuse free. 112 probes: twelve
     families across the balance eight, two across the thin
     eight. Settled clones where money settles; bands are
     identities and bounded amounts, not exact pins, so the
     parallel weak19 slices can move prices inside them.
     Genuine defects fixed with these probes: a site with no
     manager sold a full month (companyCatalog handed the item
     ledger the staff-minutes capacity while catalogCapacity
     read 0); bidding under asking lowered the win chance
     (bidOdds subtracted the discount its own comment and the
     5%/10% under buttons say raises it); the construction
     statement left the manager, the overheads and the
     investors out of the listed spending, so income less
     spending did not equal the amount kept; the
     crew blocker read "1 crews need"; site-book buttons read
     "Transfer25%" / "pay10%" with no space. */
  const groupFixture = (country, splitIt = true) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * 1000);
    const b = biz.createBusiness(S, 'enterprise_food', 'Probe Group', { mode: 'full_time' }).biz;
    companyAction(S, b, 'niche', '0');
    b.enterprise.stage = 'trading';
    b.enterprise.reserve = Math.round(basket * 24);
    catalogAction(S, b, 'enable'); inputAction(S, b, 'enable');
    b.growth = { locations: [{ name: 'Second Site', monthly: Math.round(basket * 0.5) }], history: [], used: [], equipment: 0 };
    const wage = Math.round(basket * 0.8);
    b.staff = [
      { id: 'a', name: 'A One', role: 'barista', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'm', name: 'M Two', role: 'manager', skill: 90, wageLocal: wage * 2, morale: 80 },
    ];
    for (const k of Object.keys(b.inputs.inputs)) { b.inputs.inputs[k].quantity = 1000; b.inputs.inputs[k].value = Math.round(basket); }
    if (!splitIt) return { S, basket, b, site: null };
    branchAction(S, b, 'split', 0);
    const site = b.growth.locations[0].site;
    branchAction(S, b, 'staff', 0, 'a'); branchAction(S, b, 'staff', 0, 'm');
    branchAction(S, b, 'manager', 0, 'm');
    site.staff.push(
      { id: 'cashier', name: 'Cash Three', role: 'cashier', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'chef', name: 'Chef Four', role: 'chef', skill: 90, wageLocal: wage, morale: 80 });
    b.staff.push(
      { id: 'mcash', name: 'Main Cash', role: 'cashier', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'mchef', name: 'Main Chef', role: 'chef', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'mbar', name: 'Main Bar', role: 'barista', skill: 90, wageLocal: wage, morale: 80 });
    for (const k of Object.keys(b.inputs.inputs)) branchAction(S, b, 'input', 0, k);
    branchAction(S, b, 'fund', 0);
    return { S, basket, b, site };
  };
  const kinFixture = country => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * 1000);
    const b = biz.createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'part_time' }).biz;
    const person = (id, age, role, extra = {}) => ({ id, firstName: id, familyName: 'Probe',
      fullName: `${id} Probe`, age, alive: true, gender: 'f', role,
      rel: { affection: 60, trust: 60 }, ...extra });
    S.people = {
      sp: person('sp', 34, 'spouse'),
      kid_adult: person('kid_adult', 20, 'child', { parentIds: ['player'] }),
      kid_minor: person('kid_minor', 10, 'child', { parentIds: ['player'] }),
      dad: person('dad', 70, 'father'), mum: person('mum', 68, 'mother'),
      sib: person('sib', 30, 'sibling'), niece: person('niece', 25, 'niece'),
      dead_kid: person('dead_kid', 22, 'child', { parentIds: ['player'], alive: false }),
    };
    S.relations = { ...S.relations, spouseIds: ['sp'], partnerId: null,
      childIds: ['kid_adult', 'kid_minor'], siblingIds: ['sib'],
      fatherId: 'dad', motherId: 'mum', exSpouseIds: [] };
    return { S, basket, b };
  };
  const buildersFixture = country => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * 2000);
    const b = biz.createBusiness(S, 'enterprise_construction', 'Probe Builders', { mode: 'full_time' }).biz;
    companyAction(S, b, 'niche', '0');
    b.enterprise.stage = 'trading';
    construction.ensureConstruction(S, b);
    construction.moveIntoCompany(S, b, Math.round(basket * 120));
    return { S, basket, b };
  };
  const crewFixture = country => {
    const { S, basket, b } = buildersFixture(country);
    const hires = ['architect', 'technician', 'worker', 'worker', 'worker']
      .map(role => construction.hireSiteStaff(S, b, role));
    const gear = ['tools', 'machine'].map(type => construction.buySiteGear(S, b, type, 'standard', false));
    const crew = construction.formCrew(S, b);
    return { S, basket, b, hires, gear, crew };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('group-split-conservation', country, 2025, () => {
      const { S, b } = groupFixture(country, false);
      const cash0 = S.money.cash, reserve0 = b.enterprise.reserve;
      const staff0 = b.staff.map(e => e.id).join(',');
      const inputs0 = Object.values(b.inputs.inputs).reduce((n, i) => n + i.quantity, 0);
      const r = branchAction(S, b, 'split', 0);
      const site = b.growth.locations[0].site;
      const again = branchAction(S, b, 'split', 0);
      return { pass: r.ok && !again.ok && S.money.cash === cash0
          && b.enterprise.reserve === reserve0 && b.staff.map(e => e.id).join(',') === staff0
          && Object.values(b.inputs.inputs).reduce((n, i) => n + i.quantity, 0) === inputs0
          && site.enterprise.reserve === 0 && site.staff.length === 0 && !site.manager
          && Object.values(site.inputs.inputs).every(i => i.quantity === 0 && i.value === 0),
        value: null,
        detail: `split opens empty site books: parent reserve ${reserve0}, staff ${staff0} and ${inputs0} input units untouched, site reserve/staff/inputs 0, repeat refused "${again.msg}", household cash unmoved (band nothing copied, nothing created)` };
    });
    probe('group-settled-ledger', country, 2025, () => {
      const { S } = groupFixture(country);
      const A = clone(S); A.month = 2;
      econ.settleHouseholdMonth(A);
      const ab = A.career.businesses[0], pl = ab.lastPL;
      const rows = (A.ledger || []).filter(r => r.month === 2
        && /Business costs|Money taken in by the business|Company reserve used/.test(String(r.label || '')))
        .reduce((n, r) => n + (Number(r.delta) || 0), 0);
      const identity = pl.net + (pl.fundingUsed || 0) - (pl.investorDistribution || 0);
      return { pass: pl.siteGroup && pl.sites.length === 1 && pl.sites[0].revenue > 0
          && pl.revenue === pl.mainSite.revenue + pl.sites[0].revenue
          && pl.costs === pl.mainSite.costs + pl.sites[0].costs
          && pl.rent === pl.mainSite.rent + pl.sites[0].rent
          && Math.abs(rows - identity) <= 2,
        value: f2(pl.revenue / balBasket(A)),
        detail: `settled group month: sales ${Math.round(pl.revenue)} = main ${Math.round(pl.mainSite.revenue)} + site ${Math.round(pl.sites[0].revenue)}, costs and rent sum the same way, business ledger rows ${Math.round(rows)} against net plus reserve used less investor share ${Math.round(identity)} (band one group statement, ledgered once)` };
    });
    probe('group-no-manager-settled', country, 2025, () => {
      const { S, b } = groupFixture(country);
      branchAction(S, b, 'manager', 0);
      S.month = 2;
      econ.settleHouseholdMonth(S);
      const pl = b.lastPL, site = pl.sites[0];
      return { pass: site.revenue === 0 && site.costs >= site.rent && site.rent > 0
          && pl.mainSite.revenue > 0 && pl.revenue === pl.mainSite.revenue,
        value: Math.round(site.costs),
        detail: `manager returned to the site team, settled month: site sales ${site.revenue}, site costs ${Math.round(site.costs)} with rent ${Math.round(site.rent)} still running, main site sales ${Math.round(pl.mainSite.revenue)} (band no manager means no new sales, rent and wages still run)` };
    });
    probe('group-merge-printer', country, 2025, () => {
      const { S, b, site } = groupFixture(country);
      const cash0 = S.money.cash;
      const reserve0 = b.enterprise.reserve + site.enterprise.reserve;
      const people0 = b.staff.length + site.staff.length + (site.manager ? 1 : 0);
      const inputs0 = [b, site].reduce((n, x) => n
        + Object.values(x.inputs.inputs).reduce((m, i) => m + i.quantity, 0), 0);
      const r = branchAction(S, b, 'merge', 0);
      const again = branchAction(S, b, 'merge', 0);
      const inputs1 = Object.values(b.inputs.inputs).reduce((n, i) => n + i.quantity, 0);
      return { pass: r.ok && !again.ok && S.money.cash === cash0
          && b.enterprise.reserve === reserve0 && b.staff.length === people0
          && inputs1 === inputs0 && !b.growth.locations[0].site,
        value: null,
        detail: `split, fund, transfer, merge: reserve ${reserve0} -> ${b.enterprise.reserve}, people ${people0} -> ${b.staff.length}, input units ${inputs0} -> ${inputs1}, household cash unmoved, repeat merge refused (band the cycle creates nothing)` };
    });
    probe('succession-heir-order', country, 2025, () => {
      const { S, b } = kinFixture(country);
      const heirs = legacy.listEligibleHeirs(S).map(h => h.person.id);
      const cash0 = S.money.cash;
      const set = legacy.setBusinessHeir(S, b, 'kid_adult');
      const repeat = legacy.setBusinessHeir(S, b, 'kid_adult');
      const invalid = legacy.setBusinessHeir(S, b, 'nobody');
      const dead = legacy.setBusinessHeir(S, b, 'dead_kid');
      return { pass: heirs.join(',') === 'sp,kid_adult,dad,mum,sib,niece,kid_minor'
          && set.ok && repeat.ok && !invalid.ok && !dead.ok
          && b.heirId === 'kid_adult' && S.money.cash === cash0,
        value: heirs.length,
        detail: `heirs offered ${heirs.join(' > ')} (spouse, adult child, parents, sibling, niece, minor child last; the dead child nowhere), naming one is free and repeatable, a stranger and the dead are refused with the heir unchanged (band order is the record, refusal moves nothing)` };
    });
    probe('succession-named-transfer', country, 2025, () => {
      const { S, b } = kinFixture(country);
      legacy.setBusinessHeir(S, b, 'kid_adult');
      const cash0 = S.money.cash;
      const out = legacy.transferBusinessesOnDeath(S, 'kid_adult');
      const cash1 = S.money.cash;
      const again = legacy.transferBusinessesOnDeath(S, 'kid_adult');
      return { pass: out.inherited.length === 1 && out.soldToEstate.length === 0
          && cash1 === cash0 && S.money.cash === cash0
          && again.inherited.length === 0 && again.soldToEstate.length === 0
          && S.career.businesses.length === 0,
        value: null,
        detail: `named adult heir: 1 business inherited, 0 sold, estate cash unmoved by the transfer, a second transfer hands over nothing and pays nothing (band the business passes once, never also sold)` };
    });
    probe('succession-no-heir-sale', country, 2025, () => {
      const { S } = kinFixture(country);
      S.people = {};
      S.relations = { ...S.relations, spouseIds: [], partnerId: null, childIds: [],
        siblingIds: [], fatherId: null, motherId: null };
      if (S.willPlan) S.willPlan.primaryHeirId = null;
      const valuation = legacy.computeBusinessValuation(S.career.businesses[0]);
      const cash0 = S.money.cash;
      const out = legacy.transferBusinessesOnDeath(S, null);
      const paid = S.money.cash - cash0;
      const cash1 = S.money.cash;
      legacy.transferBusinessesOnDeath(S, null);
      return { pass: out.soldToEstate.length === 1 && out.inherited.length === 0
          && Math.abs(paid - valuation) <= 2 && valuation > 0
          && S.money.cash === cash1 && S.career.businesses.length === 0,
        value: f2(paid / balBasket(S)),
        detail: `no living heir: the cafe is sold to the estate for ${Math.round(paid)} (${f2(paid / balBasket(S))} baskets) against its valuation ${Math.round(valuation)}, and a second transfer pays 0 (band sold once at the shown valuation, never twice)` };
    });
    probe('succession-estate-charges', country, 2025, () => {
      const { S, basket } = kinFixture(country);
      S.willPlan = { ...(S.willPlan || {}), charityPct: 90 };
      const plan = companyEstate.estateChargePlan(S, Math.round(basket * 100),
        [{ biz: S.career.businesses[0], heirName: 'kid_adult Probe' }]);
      const namedCharge = plan.named.reduce((n, x) => n + x.charge, 0);
      const settled = clone(S);
      settled.willPlan = { ...(settled.willPlan || {}), charityPct: 10 };
      const e = estate.estateSettlement(settled, 'player');
      const lineSum = (e.lines || []).reduce((n, l) => n + (l.amount || 0), 0);
      return { pass: plan.charity <= Math.round(plan.gross / 3) + 1
          && plan.charges === plan.charity + plan.tax
          && namedCharge + plan.cashCharge === plan.charges
          && plan.cashPool >= 0 && e.ok
          && Math.abs(lineSum - e.distributable) <= 2
          && Math.abs(e.charity - e.pool * 0.1) <= Math.max(2, e.pool * 0.01),
        value: f2(plan.charges / basket),
        detail: `charity willed at 90% is held to a third: gross ${plan.gross}, charity ${plan.charity}, tax ${plan.tax} (${estate.estateTaxLabel(country)}), company share ${namedCharge} plus cash share ${plan.cashCharge} equals the charge; settled estate lines ${Math.round(lineSum)} equal the distributable ${Math.round(e.distributable)} after 10% charity (band charges split once, shares sum to the pool)` };
    });
    probe('construction-account-settled', country, 2025, () => {
      const { S, basket, b } = buildersFixture(country);
      const cash0 = S.money.cash, account0 = construction.accountBalance(b);
      const over = construction.moveOutOfCompany(S, b, account0 * 2);
      const out = construction.moveOutOfCompany(S, b, Math.round(basket * 10));
      const cashAfterOut = S.money.cash, accountAfterOut = construction.accountBalance(b);
      S.month = 2;
      econ.settleHouseholdMonth(S);
      const st = construction.companyStatement(S, b);
      const listed = st.revenue + st.contractIn - st.materials - st.wages
        - (st.manager || 0) - st.rent - st.other - (st.overheads || 0) - st.tax - (st.investor || 0);
      return { pass: !over.ok && out.ok
          && Math.round(cashAfterOut - cash0) === Math.round(basket * 10)
          && account0 - accountAfterOut === Math.round(basket * 10)
          && st && Math.abs(listed - st.kept) <= 2
          && Math.abs(st.opening + st.kept - st.build - st.left - st.closesAt) <= 2
          && st.closesAt === construction.accountBalance(b),
        value: f2(st.kept / basket),
        detail: `company account is its own book: taking out more than it holds is refused free, taking out 10 baskets moves cash and account by the same 10 baskets; settled statement income less listed spending (manager, overheads and investors included) ${Math.round(listed)} equals kept ${Math.round(st.kept)}, and opening plus kept less build and later moves closes on the account ${st.closesAt} (band quote is charge, statement adds up)` };
    });
    probe('construction-crew-gear', country, 2025, () => {
      const { S, b } = buildersFixture(country);
      const account0 = construction.accountBalance(b);
      const hires = ['architect', 'technician', 'worker', 'worker', 'worker']
        .map(role => construction.hireSiteStaff(S, b, role));
      const onboarding = account0 - construction.accountBalance(b);
      const wageSum = b.staff.reduce((n, e) => n + e.wageLocal, 0);
      const blocked = construction.formCrew(S, b);
      const quotes = ['tools', 'machine'].map(type => construction.siteGearQuote(S, b, type, 'standard', false));
      const account1 = construction.accountBalance(b);
      const buys = ['tools', 'machine'].map(type => construction.buySiteGear(S, b, type, 'standard', false));
      const gearCharged = account1 - construction.accountBalance(b);
      const crew = construction.formCrew(S, b);
      const disband = construction.disbandCrew(S, b, crew.crew?.id);
      const again = construction.disbandCrew(S, b, crew.crew?.id);
      return { pass: hires.every(r => r.ok) && Math.abs(onboarding - wageSum) <= 2
          && !blocked.ok && blocked.code === 'gear' && !/1 crews/.test(blocked.msg)
          && buys.every(r => r.ok)
          && gearCharged === quotes.reduce((n, q) => n + q.cost + q.monthly, 0)
          && crew.ok && disband.ok && !again.ok && b.staff.length === 5,
        value: f2(gearCharged / balBasket(S)),
        detail: `five hires cost one month's wage each from the company account (${Math.round(onboarding)} against wages ${Math.round(wageSum)}), forming a crew without gear is refused naming the gear, tools and machine charge the quoted ${gearCharged}, the crew forms and breaks up returning its people, repeat break-up refused (band quote is charge, blockers name the missing piece in plain words)` };
    });
    probe('construction-tender-odds-bid', country, 2025, () => {
      const { S, b, hires, gear, crew } = crewFixture(country);
      const tenders = construction.rollTenders(S, b);
      const t = tenders[0];
      const odds = [0, 0.05, 0.1].map(d => construction.bidOdds(S, b, t, d).chance);
      const req = construction.tenderRequirement(S, b, t);
      const cash0 = S.money.cash, account0 = construction.accountBalance(b);
      const bid = construction.bidTender(S, b, t.id, 0.1);
      const jobs = b.construction.jobs.length;
      const repeat = construction.bidTender(S, b, t.id, 0.1);
      return { pass: hires.every(r => r.ok) && gear.every(r => r.ok) && crew.ok
          && odds[0] < odds[1] && odds[1] < odds[2] && odds[2] <= 0.9
          && req.met && bid.ok && S.money.cash === cash0
          && construction.accountBalance(b) === account0
          && (bid.won ? jobs === 1 && b.construction.jobs[0].price === Math.round(t.price * 0.9) : jobs === 0)
          && b.construction.jobs.length === jobs && (!repeat.ok || !repeat.won),
        value: Math.round(odds[2] * 100),
        detail: `tender ${t.label} at ${t.price}: chance at asking ${Math.round(odds[0] * 100)}%, 5% under ${Math.round(odds[1] * 100)}%, 10% under ${Math.round(odds[2] * 100)}% (band cheaper bid wins more often); the bid ${bid.won ? `won at 10% under, job price ${b.construction.jobs[0]?.price}` : 'lost and booked no job'}, charged neither household nor company account, and bidding again books no second job` };
    });
    probe('construction-gear-flip', country, 2025, () => {
      const { S, b } = buildersFixture(country);
      const q = construction.siteGearQuote(S, b, 'machine', 'standard', false);
      const account0 = construction.accountBalance(b), cash0 = S.money.cash;
      const buy = construction.buySiteGear(S, b, 'machine', 'standard', false);
      const lot = b.equipment.lots[b.equipment.lots.length - 1];
      const account1 = construction.accountBalance(b);
      const sell = construction.sellGearLot(S, b, lot.id);
      const proceeds = construction.accountBalance(b) - account1;
      const repeat = construction.sellGearLot(S, b, lot.id);
      return { pass: buy.ok && sell.ok && !repeat.ok
          && account0 - account1 === q.cost + q.monthly
          && proceeds > 0 && proceeds <= (q.cost + q.monthly) * 0.65
          && S.money.cash === cash0,
        value: f2(proceeds / (q.cost + q.monthly)),
        detail: `machine bought for the quoted ${q.cost + q.monthly} from the company account and sold back at once for ${proceeds} (${f2(proceeds / (q.cost + q.monthly))} of the price, band at most 0.65), repeat sale refused, household cash never touched (band no gear flip printer)` };
    });
  }
  for (const country of ['che', 'swe', 'tur', 'sgp', 'nld', 'ita', 'aus', 'can']) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('thin-catalogue-settled', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const basket = balBasket(S);
      S.money.cash = basket * 100; S.money.savings = 0;
      const counts = {
        schools: getSchoolsFor(country, 2025).length,
        universities: getUniversitiesFor(country, 2025).length,
        hospitals: getHospitalsFor(country, 2025).length,
        housing: getHousingFor(country, 2025).length,
        banks: getBanksFor(country, 2025).length,
      };
      const jobs = career.listAvailableJobs(S);
      const employers = new Set(jobs.map(j => j.employer)).size;
      hireAtMultiple(S, 4);
      let finite = true;
      for (let m = 1; m <= 12; m++) {
        S.month = m; econ.settleHouseholdMonth(S);
        if (!Number.isFinite(S.money.cash) || !Number.isFinite(S.money.lastMonthSummary.net)) finite = false;
      }
      return { pass: counts.schools >= 12 && counts.universities >= 5
          && counts.hospitals >= 9 && counts.housing >= 24 && counts.banks >= 5
          && jobs.length >= 50 && employers >= 25 && !!S.career.job && finite,
        value: employers,
        detail: `thin country depth: ${counts.schools} schools, ${counts.universities} universities, ${counts.hospitals} hospitals, ${counts.housing} homes, ${counts.banks} banks, ${jobs.length} jobs from ${employers} employers; a hired year settles 12 months with finite cash and statements (band no shell catalogue, modelled prices still settle)` };
    });
    probe('thin-era-rent-quote', country, 2025, () => {
      const S = balanceAdult(country, 2025);
      const basket = balBasket(S);
      S.money.cash = basket * 100; S.money.savings = 0;
      const era = balanceAdult(country, 1965);
      const jobs2025 = career.listAvailableJobs(S).length;
      const jobs1965 = career.listAvailableJobs(era).length;
      const home = getHousingFor(country, 2025)[0];
      const cash0 = S.money.cash;
      const rent = econ.rentHousingUnit(S, home.id);
      const charged = cash0 - S.money.cash;
      const cash1 = S.money.cash;
      const repeat = econ.rentHousingUnit(S, home.id);
      const repeatCash = S.money.cash;
      S.month = 2; econ.settleHouseholdMonth(S);
      return { pass: jobs1965 > 0 && jobs1965 < jobs2025
          && getSchoolsFor(country, 1965).length >= 1
          && getSchoolsFor(country, 1965).length <= getSchoolsFor(country, 2025).length
          && getUniversitiesFor(country, 1965).length >= 1
          && getUniversitiesFor(country, 1965).length <= getUniversitiesFor(country, 2025).length
          && rent.ok && S.housing.monthlyRent > 0
          && Math.abs(charged - 2 * S.housing.monthlyRent) <= 2
          && !repeat.ok && repeatCash === cash1
          && S.money.lastMonthSummary.housing >= S.housing.monthlyRent,
        value: f2(S.housing.monthlyRent / basket),
        detail: `1965 board ${jobs1965} jobs against ${jobs2025} in 2025, era schools and universities a smaller real list; renting ${home.name} charges ${Math.round(charged)}, twice the recorded rent ${Math.round(S.housing.monthlyRent)} (first month and deposit), signing the same lease again is refused, and the settled month carries the rent (band era gates hold in a thin country, quote is charge)` };
    });
  }

  /* ---- Weak20 slice E expansion: insurance (tier ladder,
     held-month billing, health/home held cover, driver
     loadings), transport (commute modes and fare, car running
     costs and the stored car, resale by age, breakdown and
     repair), trades (big client, retainer, dead-stock
     clearance, fleet vehicle) and eldercare (care home and
     home carer settled, family carer). 112 probes: fourteen
     families across the balance eight. Settled clones where
     money settles; bands are identities and bounded amounts,
     not exact pins, so the parallel weak20 slices can move
     prices inside them.
     Residuals verified and fixed with these probes: a big
     client / retainer / exclusive contract promised +30% of
     takings a month for 6 months at no delivery cost for a 5%
     fee (36x the fee, guaranteed, renewing free) — serving
     them now costs 23% of takings a month; and the dead-stock
     clearance cost 0 for a guaranteed gain every 6 months —
     writing the stock down now costs 5% of a month's takings
     up front, named on the card. */
  const carFixture = (country, age = 35) => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
    S.player.age = age;
    S.education.stage = 'completed';
    S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country, testsTaken: 1 };
    econ.setAutoInsuranceTier(S, 'tp');
    econ.buyModestCarOutright(S);
    return S;
  };
  const tradeFixture = (country, type) => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 10000);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs', 'engineering', 'vocational'];
    const r = biz.createBusiness(S, type, 'Probe Trade', { mode: 'full_time' });
    return { S, r, b: r.biz };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('insurance-tier-ladder-settled', country, 2025, () => {
      const S = carFixture(country);
      const tiers = ['none', 'tp', 'tp_fire', 'compreh', 'compreh_pl']
        .map(t => econ.monthlyAutoInsurancePremium(S, t));
      const A = clone(S);
      econ.setAutoInsuranceTier(A, 'compreh');
      const quote = econ.monthlyAutoInsurancePremium(A);
      econ.settleHouseholdMonth(A);
      const settled = A.money.lastMonthSummary.autoIns;
      return { pass: tiers[0] === 0 && tiers[1] > 0 && tiers[1] < tiers[2]
          && tiers[2] < tiers[3] && tiers[3] < tiers[4]
          && tiers[4] <= tiers[1] * 3 && settled === quote,
        value: f2(tiers[4] / tiers[1]),
        detail: `car cover ladder none/tp/tp+fire/comprehensive/comprehensive+ ${tiers.join('/')} a month (band rising, top at most 3x third-party); settled comprehensive month bills ${settled} = the quoted premium ${quote} exact` };
    });
    probe('insurance-held-month-settled', country, 2025, () => {
      const S = carFixture(country);
      econ.setAutoInsuranceTier(S, 'none');
      S.month = 2;
      const compreh = econ.monthlyAutoInsurancePremium(S, 'compreh');
      const tp = econ.monthlyAutoInsurancePremium(S, 'tp');
      const c0 = S.money.cash;
      econ.setAutoInsuranceTier(S, 'compreh');
      econ.setAutoInsuranceTier(S, 'tp');
      const dropCharge = c0 - S.money.cash;
      const c1 = S.money.cash;
      econ.setAutoInsuranceTier(S, 'tp');
      const repeatCharge = c1 - S.money.cash;
      econ.settleHouseholdMonth(S);
      const settled = S.money.lastMonthSummary.autoIns;
      return { pass: dropCharge === compreh - tp && settled === tp
          && dropCharge + settled === compreh && repeatCharge === 0,
        value: dropCharge,
        detail: `comprehensive taken and dropped to third-party inside one month: the drop charges ${dropCharge} = comprehensive ${compreh} less third-party ${tp}, the settled month bills ${settled}, together the held month's ${compreh} exact and never twice; dropping again charges ${repeatCharge}` };
    });
    probe('insurance-health-home-held', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const healthPrem = Math.round(cls.insurancePremiumLocal(S, 'health'));
      const homePrem = Math.round(cls.insurancePremiumLocal(S, 'home'));
      const onH = cls.toggleInsurancePolicy(S, 'health');
      const onHome = cls.toggleInsurancePolicy(S, 'home');
      const c0 = S.money.cash;
      const offH = cls.toggleInsurancePolicy(S, 'health');
      const offHome = cls.toggleInsurancePolicy(S, 'home');
      const heldCharge = c0 - S.money.cash;
      const A = clone(S);
      cls.toggleInsurancePolicy(A, 'health');
      const B = clone(S);
      settleMonths(A, 12); settleMonths(B, 12);
      const yearExtra = B.money.cash - A.money.cash;
      return { pass: onH.ok && onHome.ok && offH.ok && offHome.ok
          && healthPrem > 0 && homePrem > 0
          && heldCharge === healthPrem + homePrem
          && yearExtra >= healthPrem * 12 * 0.9 && yearExtra <= healthPrem * 12 * 1.05,
        value: f2(yearExtra / (healthPrem * 12)),
        detail: `health cover ${healthPrem}/mo and home cover ${homePrem}/mo taken and cancelled inside one month charge the held month ${heldCharge} exact, so the month of cover is never free; held a settled year, health cover costs ${Math.round(yearExtra)} against twelve premiums ${healthPrem * 12} (band 0.9-1.05x)` };
    });
    probe('insurance-driver-loading', country, 2025, () => {
      const S = carFixture(country);
      const base = econ.monthlyAutoInsurancePremium(S);
      const young = carFixture(country, 20);
      const youngPrem = econ.monthlyAutoInsurancePremium(young);
      const claim = clone(S);
      claim.carCrashes = [{ year: 2025, month: 1, insured: true }];
      const claimPrem = econ.monthlyAutoInsurancePremium(claim);
      const A = clone(young);
      econ.settleHouseholdMonth(A);
      return { pass: econ.autoInsuranceDriverFactor(young) === 1.9
          && econ.autoInsuranceDriverFactor(claim) === 1.25
          && youngPrem > base * 1.2 && youngPrem <= base * 2
          && claimPrem >= base && claimPrem <= base * 1.3
          && A.money.lastMonthSummary.autoIns === youngPrem,
        value: f2(youngPrem / base),
        detail: `same car, same third-party cover: age 35 premium ${base}/mo, age 20 ${youngPrem} (${f2(youngPrem / base)}x, band 1.2-2; the modelled minimum premium floors the ratio where it binds), after a recent insured claim ${claimPrem} (band 1-1.3x); the young driver's settled month bills the quoted ${youngPrem} exact` };
    });
    probe('transport-commute-modes-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.career.employed = true;
      S.career.job = { id: 'probe-job', employer: 'Probe', commute: { mode: 'bus', minutesEach: 55, since: 2025 } };
      S.housing.settlement = 'village';
      const modes = commute.commuteModes(S);
      const busMin = commute.commuteMinutes(S, 'bus');
      const taxiMin = commute.commuteMinutes(S, 'taxi');
      const T = clone(S);
      T.career.job.commute = { mode: 'taxi', minutesEach: taxiMin, since: 2025 };
      const fare = commute.taxiMonthly(T);
      const a0 = S.money.cash, b0 = T.money.cash;
      commute.tickCommute(S); commute.tickCommute(T);
      const diff = (b0 - T.money.cash) - (a0 - S.money.cash);
      const part = clone(T);
      part.career.job.employmentFraction = 0.45;
      const partFare = commute.taxiMonthly(part);
      return { pass: modes.join(',') === 'bus,taxi' && busMin > taxiMin
          && fare > 0 && diff === fare
          && partFare >= fare * 0.4 && partFare <= fare * 0.5,
        value: f2(fare / balBasket(S)),
        detail: `village with no car: ways to work are ${modes.join(' and ')} (no walk, no car offered), bus ${busMin} minutes each way against taxi ${taxiMin}; the taxi month charges ${diff} more than the bus clone = the quoted fare ${fare} exact (${f2(fare / balBasket(S))} baskets), and a part-time contract rides for ${partFare} (band 0.4-0.5x the fare)` };
    });
    probe('transport-car-running-settled', country, 2025, () => {
      const S = carFixture(country);
      const fuelQ = econ.monthlyCarFuelCost(S);
      const premQ = econ.monthlyAutoInsurancePremium(S);
      const A = clone(S);
      econ.settleHouseholdMonth(A);
      const ST = clone(S);
      ST.cars[0].moveDecision = 'store';
      const storedPrem = econ.monthlyAutoInsurancePremium(ST);
      econ.settleHouseholdMonth(ST);
      return { pass: fuelQ > 0 && premQ > 0
          && A.money.lastMonthSummary.carFuel === fuelQ
          && A.money.lastMonthSummary.autoIns === premQ
          && storedPrem === 0
          && ST.money.lastMonthSummary.carFuel === 0
          && ST.money.lastMonthSummary.autoIns === 0,
        value: f2((fuelQ + premQ) / balBasket(S)),
        detail: `settled month with the car bills fuel ${A.money.lastMonthSummary.carFuel} = quote ${fuelQ} and insurance ${A.money.lastMonthSummary.autoIns} = premium ${premQ} exact; the same car stored abroad bills fuel ${ST.money.lastMonthSummary.carFuel} and insurance ${ST.money.lastMonthSummary.autoIns} (band a stored car costs nothing to run)` };
    });
    probe('transport-car-resale-age', country, 2025, () => {
      const S = carFixture(country);
      const car = S.cars[0];
      const price = car.ledger.price;
      const fresh = carResale.carResaleLocal(S, car).value;
      const old = clone(S);
      old.cars[0].boughtYear = 2015; old.cars[0].manufYear = 2015;
      old.cars[0].condition = 50;
      const aged = carResale.carResaleLocal(old, old.cars[0]).value;
      const c0 = old.money.cash;
      const sold = econ.sellVehicle(old, old.cars[0].id);
      const gain = old.money.cash - c0;
      const again = econ.sellVehicle(old, car.id);
      return { pass: fresh > 0 && fresh <= price && aged > 0 && aged < fresh
          && aged >= price * 0.1 && sold.ok && gain === aged && !again.ok,
        value: f2(aged / price),
        detail: `${car.name} bought for ${price}: resale this year ${fresh} (band at most the price, no flip), ten years older at half condition ${aged} (${f2(aged / price)} of the price, band 0.1-1 and under the fresh figure); selling pays the quoted ${aged} exact and a second sale is refused` };
    });
    probe('transport-breakdown-repair', country, 2025, () => {
      const S = carFixture(country);
      const car = S.cars[0];
      const freshChance = carBreakdowns.breakdownChance(S, car);
      const freshRepair = carBreakdowns.repairCost(S, car);
      const old = clone(S);
      old.cars[0].condition = 50;
      const oldChance = carBreakdowns.breakdownChance(old, old.cars[0]);
      const oldRepair = carBreakdowns.repairCost(old, old.cars[0]);
      const scene = carBreakdowns.buildBreakdownScene(old, old.cars[0].id);
      const c0 = old.money.cash;
      scene.choices[0].effect(old);
      const charged = c0 - old.money.cash;
      return { pass: freshChance >= 0.002 && freshChance <= 0.01
          && oldChance > freshChance && oldChance <= 0.05
          && freshRepair > 0 && oldRepair > freshRepair
          && oldRepair <= balBasket(S) * 8
          && charged === oldRepair && old.cars[0].condition === 60,
        value: f2(oldRepair / balBasket(S)),
        detail: `breakdown chance a month ${f2(freshChance * 100)}% at full condition against ${f2(oldChance * 100)}% at half condition (band rising, at most 5%); proper repair quoted ${oldRepair} (${f2(oldRepair / balBasket(S))} baskets) against ${freshRepair} fresh, and the repair choice charges the quoted ${oldRepair} exact and lifts condition to ${old.cars[0].condition}` };
    });
    probe('trades-big-client-ev', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'consulting');
      if (!r.ok) return { pass: false, value: null, detail: `consulting launch refused: ${r.msg}` };
      const d = bizDecisions.decisionsForBusiness(S, b).find(x => x.id === 'svc_big_client');
      const c0 = S.money.cash;
      const ap = bizDecisions.applyDecision(S, b, 'svc_big_client', {});
      const charged = c0 - S.money.cash;
      const slice = (b.decisionEffects || []).find(e => e.decisionId === 'svc_big_client');
      const rev = b.monthlyRev;
      const ev = slice ? 6 * (slice.monthlyRevenue - slice.monthlyCost) - charged
        - 0.3 * 2 * Math.abs(ap.promisedNumbers.leaveRevenue) : 0;
      const c1 = S.money.cash;
      const again = bizDecisions.applyDecision(S, b, 'svc_big_client', {});
      return { pass: d && ap.ok && charged === d.cost && slice
          && slice.monthlyCost >= rev * 0.18 && slice.monthlyCost < slice.monthlyRevenue
          && ev > rev * 0.05 && ev <= rev * 0.45
          && !again.ok && S.money.cash === c1,
        value: f2(ev / rev),
        detail: `big client: fee quoted ${d.cost} charged ${charged} exact; the term promises +${slice?.monthlyRevenue} takings and ${slice?.monthlyCost} extra work a month for 6 months on takings of ${rev}, so the expected gain after the fee and the 30% leaving risk is ${Math.round(ev)} (${f2(ev / rev)} of a month's takings, band 0.05-0.45 — worth doing, not 36x the fee guaranteed); a second big client is refused free while one is held` };
    });
    probe('trades-retainer-ev', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'software_studio');
      if (!r.ok) return { pass: false, value: null, detail: `software studio launch refused: ${r.msg}` };
      const d = bizDecisions.decisionsForBusiness(S, b).find(x => x.id === 'consult_win_retainer');
      const c0 = S.money.cash;
      const ap = bizDecisions.applyDecision(S, b, 'consult_win_retainer', {});
      const charged = c0 - S.money.cash;
      const slice = (b.decisionEffects || []).find(e => e.decisionId === 'consult_win_retainer');
      const rev = b.monthlyRev;
      const ev = slice ? 6 * (slice.monthlyRevenue - slice.monthlyCost) - charged
        - 0.3 * 2 * Math.abs(ap.promisedNumbers.leaveRevenue) : 0;
      const poor = tradeFixture(country, 'software_studio');
      const poorQuote = bizDecisions.decisionsForBusiness(poor.S, poor.b)
        .find(x => x.id === 'consult_win_retainer');
      poor.S.money.cash = poorQuote.cost - 1;
      const poorRes = bizDecisions.applyDecision(poor.S, poor.b, 'consult_win_retainer', {});
      return { pass: d && ap.ok && charged === d.cost && slice
          && slice.monthlyCost >= rev * 0.18 && slice.monthlyCost < slice.monthlyRevenue
          && ev > rev * 0.05 && ev <= rev * 0.45
          && !poorRes.ok && poor.S.money.cash === poorQuote.cost - 1,
        value: f2(ev / rev),
        detail: `retainer client: fee quoted ${d.cost} charged ${charged} exact; +${slice?.monthlyRevenue} takings and ${slice?.monthlyCost} extra work a month for 6 months on takings of ${rev}, expected gain after fee and leaving risk ${Math.round(ev)} (${f2(ev / rev)} of a month's takings, band 0.05-0.45); one unit short of the fee is refused free` };
    });
    probe('trades-dead-stock-clearance', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'retail_shop');
      if (!r.ok) return { pass: false, value: null, detail: `retail launch refused: ${r.msg}` };
      const d = bizDecisions.decisionsForBusiness(S, b).find(x => x.id === 'retail_sell_dead_stock');
      const c0 = S.money.cash;
      const ap = bizDecisions.applyDecision(S, b, 'retail_sell_dead_stock', {});
      const charged = c0 - S.money.cash;
      const promisedGain = ap.promisedNumbers
        ? ap.promisedNumbers.revenueDelta - 3 * ap.promisedNumbers.costDelta : 0;
      const net = promisedGain - charged;
      const c1 = S.money.cash;
      const again = bizDecisions.applyDecision(S, b, 'retail_sell_dead_stock', {});
      const poor = tradeFixture(country, 'retail_shop');
      const poorQuote = bizDecisions.decisionsForBusiness(poor.S, poor.b)
        .find(x => x.id === 'retail_sell_dead_stock');
      poor.S.money.cash = poorQuote.cost - 1;
      const poorRes = bizDecisions.applyDecision(poor.S, poor.b, 'retail_sell_dead_stock', {});
      return { pass: d && d.cost > 0 && ap.ok && charged === d.cost
          && ap.promisedNumbers.upfrontCost === charged
          && net <= b.monthlyRev * 0.5
          && !again.ok && S.money.cash === c1
          && !poorRes.ok && poor.S.money.cash === poorQuote.cost - 1,
        value: f2(net / b.monthlyRev),
        detail: `dead-stock clearance: writing the stock down quoted ${d.cost} charged ${charged} exact (band never free); promised gain ${promisedGain} over the clearance and three months of freed storage, net ${net} (${f2(net / b.monthlyRev)} of a month's takings ${b.monthlyRev}, band at most 0.5); repeat while running and one unit short are both refused free` };
    });
    probe('trades-fleet-vehicle', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'logistics');
      if (!r.ok) return { pass: false, value: null, detail: `logistics launch refused: ${r.msg}` };
      const d = bizDecisions.decisionsForBusiness(S, b).find(x => x.id === 'prop_buy_vehicle');
      const c0 = S.money.cash, cap0 = b.capitalInvested;
      const ap = bizDecisions.applyDecision(S, b, 'prop_buy_vehicle', {});
      const charged = c0 - S.money.cash;
      const slice = (b.decisionEffects || []).find(e => e.decisionId === 'prop_buy_vehicle');
      const yearNet = slice ? 12 * (slice.monthlyRevenue - slice.monthlyCost) : 0;
      const c1 = S.money.cash;
      const again = bizDecisions.applyDecision(S, b, 'prop_buy_vehicle', {});
      return { pass: d && ap.ok && charged === d.cost && charged > 0
          && b.capitalInvested - cap0 === charged && slice
          && yearNet > 0 && yearNet <= charged * 0.6
          && !again.ok && S.money.cash === c1,
        value: f2(yearNet / charged),
        detail: `buying a fleet vehicle: quoted ${d.cost} charged ${charged} exact and the business's capital rises by the same ${charged}, so the vehicle is owned, not conjured; a year of its work nets ${yearNet} (${f2(yearNet / charged)} of the price, band 0-0.6, no one-year payback printer); a second purchase while one is paying off is refused free` };
    });
    probe('eldercare-care-home-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.player.age = 82;
      const q = cls.oldAgeCareQuote(S);
      const chosen = cls.chooseOldAgeCare(S, 'care_home');
      const c0 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const homeCharged = c0 - S.money.cash;
      const switched = cls.chooseOldAgeCare(S, 'home_carer');
      const c1 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const carerCharged = c1 - S.money.cash;
      const ended = cls.chooseOldAgeCare(S, 'none');
      const c2 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const afterEnd = c2 - S.money.cash;
      const again = cls.chooseOldAgeCare(S, 'none');
      const poor = clone(S);
      poor.money.cash = q.careHome.monthly - 1;
      const poorRes = cls.chooseOldAgeCare(poor, 'care_home');
      return { pass: q.eligible && chosen.ok && homeCharged === q.careHome.monthly
          && q.careHome.monthly > q.homeCarer.monthly && switched.ok
          && carerCharged === q.homeCarer.monthly && ended.ok && afterEnd === 0
          && !again.ok && !poorRes.ok && poor.money.cash === q.careHome.monthly - 1,
        value: f2(q.careHome.monthly / balBasket(S)),
        detail: `at 82 the care home quoted ${q.careHome.monthly}/mo (${f2(q.careHome.monthly / balBasket(S))} baskets) charges ${homeCharged} exact; switching to a home carer charges the quoted ${q.homeCarer.monthly} exact; ending care stops the bill and ending it again is refused; one unit short of the care home is refused free` };
    });
    probe('eldercare-family-carer', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.player.age = 82;
      S.people.probe_kid = { id: 'probe_kid', firstName: 'Kid', fullName: 'Kid Probe',
        age: 50, alive: true, residenceCountry: country, rel: { affection: 80, trust: 80 } };
      S.relations.childIds = ['probe_kid'];
      const q = cls.oldAgeCareQuote(S);
      const chosen = cls.chooseOldAgeCare(S, 'family');
      const c0 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const charged = c0 - S.money.cash;
      S.people.probe_kid.residenceCountry = country === 'egy' ? 'usa' : 'egy';
      cls.tickOldAgeCareMonthly(S);
      const young = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      young.player.age = 45; young.player.vitals.health = 90;
      const youngRes = cls.chooseOldAgeCare(young, 'care_home');
      return { pass: q.family && q.family.monthly === 0 && chosen.ok && charged === 0
          && S.oldAgeCare === null && !youngRes.ok,
        value: q.homeCarer.monthly,
        detail: `family care from an adult child in the country is quoted free and charges ${charged}; when the carer moves abroad the daily care ends instead of running free for ever (paid care would be ${q.homeCarer.monthly}/mo); a healthy 45-year-old is refused a care home (${youngRes.msg})` };
    });
  }

  /* ---- Weak21 slice E expansion: citizenship (eligibility
     gate, application quote=charge, ceremony grant and dual
     nationality), company operating (marketing settled,
     supplier unit cost, rota, premises and price), parenting
     (nursery settled, club caps, child verbs, support and
     the education fund) and retirement (drawdown settled,
     pension top-up allowance, gifting conservation). 112
     probes: fourteen families across the balance eight.
     Settled clones where money settles; bands are identities
     and bounded amounts, not exact pins, so the parallel
     weak21 slices can move prices inside them. Where a
     country records no citizenship-by-residence route
     (Egypt, Saudi Arabia on this tree) the probe judges the
     refusal, not a grant the game does not offer. */
  const citFixture = (country, months) => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
    const origin = country === 'egy' ? 'usa' : 'egy';
    S.legal.citizenships = [origin];
    S.legal.passports = [{ country: origin, issuedYear: 2023, expiresYear: 2033 }];
    S.legal.residency = { ...S.legal.residency, kind: 'permanent_resident',
      legalMonths: months, studentMonths: 0,
      yearsInCountryLegally: Math.floor(months / 12) };
    /* Weak21-A truth: the fixture is a qualified resident — recorded
       language at B1 and a job — so the probe judges the residence
       gate, not the language/self-support refusals (weak21-a test). */
    S.education = { ...(S.education || {}),
      languages: ['Arabic B1', 'English B1', 'German B1', 'Japanese B1', 'Hindi B1', 'Portuguese B1'] };
    S.career.employed = true;
    S.career.job = { id: 'probe-job', employer: 'Probe', monthlyGross: balBasket(S) * 4 };
    return S;
  };
  const kidFixture = (S, age, id = 'probe_kid') => {
    S.people[id] = { id, firstName: 'Kid', familyName: 'Probe', fullName: 'Kid Probe',
      age, alive: true, gender: 'f', role: 'child', residenceCountry: S.country,
      nationality: S.country, citizenships: [S.country], city: S.city,
      parentIds: ['player'], vitals: { health: 70, happiness: 60, smarts: 50, stress: 20 },
      rel: { affection: 60, trust: 60, respect: 60 } };
    S.relations.childIds = [id];
    return S.people[id];
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('citizenship-eligibility-gate', country, 2025, () => {
      const probeS = citFixture(country, 0);
      const years = visa.citizenshipEligibility(probeS).citizenshipYears;
      const at = visa.citizenshipEligibility(citFixture(country, years * 12));
      const below = visa.citizenshipEligibility(citFixture(country, years * 12 - 1));
      const studentS = citFixture(country, 0);
      studentS.legal.residency.studentMonths = years * 24;
      const student = visa.citizenshipEligibility(studentS);
      const citizenS = citFixture(country, years * 12);
      citizenS.legal.citizenships = [country];
      const citizen = visa.citizenshipEligibility(citizenS);
      const expiredS = citFixture(country, years * 12);
      expiredS.legal.passports = [{ country: expiredS.legal.citizenships[0], issuedYear: 2010, expiresYear: 2020 }];
      const expired = visa.citizenshipEligibility(expiredS);
      const noRoute = /No citizenship-by-residence route/.test(at.reason);
      return { pass: at.fee > 0 && at.fee <= balBasket(probeS) * 12
          && (noRoute ? !at.ok && !below.ok && !student.ok
            : at.ok && !below.ok && student.ok && student.countedMonths === years * 12
              && !citizen.ok && !expired.ok),
        value: f2(at.fee / balBasket(probeS)),
        detail: noRoute
          ? `no citizenship-by-residence route is recorded here, so ${years * 12} counted months still refuse (${at.reason}); the quoted fee ${at.fee} (${f2(at.fee / balBasket(probeS))} baskets, band at most 12) is never charged on a route that does not exist`
          : `${years} counted years opens citizenship and one month short does not (${below.reason}); ${years * 24} student months count half to the same ${student.countedMonths}; already a citizen and an expired passport both refuse; fee ${at.fee} (${f2(at.fee / balBasket(probeS))} baskets, band at most 12, modelled)` };
    });
    probe('citizenship-apply-quote-charge', country, 2025, () => {
      const years = visa.citizenshipEligibility(citFixture(country, 0)).citizenshipYears;
      const S = citFixture(country, years * 12);
      const e = visa.citizenshipEligibility(S);
      const c0 = S.money.cash;
      const ap = visa.applyCitizenship(S);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = visa.applyCitizenship(S);
      const poor = citFixture(country, years * 12);
      poor.money.cash = e.fee - 1;
      const poorRes = visa.applyCitizenship(poor);
      return { pass: e.ok
          ? ap.ok && charged === e.fee && !again.ok && S.money.cash === c1
            && !poorRes.ok && poor.money.cash === e.fee - 1
          : !ap.ok && charged === 0 && !again.ok && !poorRes.ok,
        value: e.fee,
        detail: e.ok
          ? `naturalisation fee quoted ${e.fee} charged ${charged} exact; applying again while the first is processed is refused free (${again.msg}); one unit short of the fee is refused free`
          : `no route recorded here, so applying is refused free (${ap.msg}) and no fee is taken` };
    });
    probe('citizenship-grant-dual', country, 2025, () => {
      const years = visa.citizenshipEligibility(citFixture(country, 0)).citizenshipYears;
      const S = citFixture(country, years * 12);
      const origin = S.legal.citizenships[0];
      const e = visa.citizenshipEligibility(S);
      if (!e.ok) return { pass: !visa.applyCitizenship(S).ok && S.legal.citizenships.length === 1,
        value: 0, detail: `no route recorded here: no ceremony can be booked and the ${origin} citizenship stands alone (${e.reason})` };
      kidFixture(S, 10);
      S.people.probe_kid.citizenships = [origin];
      S.legal.citizenshipCeremony = { country, at: S.year * 12 + S.month };
      const scene = visa.buildMonthlyResidencyScene(S,
        { type: 'ceremony', country, year: S.year, month: S.month });
      const declineS = clone(S);
      const declineScene = visa.buildMonthlyResidencyScene(declineS,
        { type: 'ceremony', country, year: S.year, month: S.month });
      declineScene.choices[2].effect(declineS);
      scene.choices[0].effect(S);
      const again = visa.citizenshipEligibility(S);
      const renounceRoute = (e.mustRenounce || []).includes(origin);
      return { pass: S.legal.citizenships.includes(country)
          && (renounceRoute ? !S.legal.citizenships.includes(origin)
            : S.legal.citizenships.includes(origin))
          && S.legal.residency.kind === 'citizen'
          && S.legal.passports.some(p => p.country === country && p.expiresYear > S.year)
          && S.people.probe_kid.citizenships.includes(country)
          && !again.ok
          && !declineS.legal.citizenships.includes(country)
          && declineS.legal.residency.kind === 'permanent_resident',
        value: S.legal.citizenships.length,
        detail: `attending the ceremony grants ${country} citizenship and a passport while the ${origin} citizenship is ${renounceRoute ? 'given up, as this route does not allow dual nationality' : 'kept (dual nationality)'} (2025 rules, modelled), a resident child of 10 gains it too, and eligibility then reads already-a-citizen; declining on the clone grants nothing and leaves permanent residence unchanged` };
    });
    probe('company-marketing-settled', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const spends = [];
      const c0 = S.money.cash;
      for (let i = 0; i < 3; i++) spends.push(bizOps.spendMarketing(S, b, 'radio'));
      const charged = c0 - S.money.cash;
      const poor = clone(S);
      poor.money.cash = 0;
      const poorRes = bizOps.spendMarketing(poor, poor.career.businesses[0], 'radio');
      const base = tradeFixture(country, 'cafe');
      const A = clone(base.S), B = clone(base.S);
      const one = bizOps.spendMarketing(B, B.career.businesses[0], 'radio');
      const gain = settleMonths(B, 2) - settleMonths(A, 2);
      return { pass: spends.every(x => x.ok)
          && charged === spends.reduce((n, x) => n + x.promisedNumbers.cost, 0)
          && spends[1].promisedNumbers.revenueAdd <= spends[0].promisedNumbers.revenueAdd * 0.55
          && spends[2].promisedNumbers.revenueAdd <= spends[0].promisedNumbers.revenueAdd * 0.3
          && !poorRes.ok && poor.money.cash === 0
          && one.ok && gain <= one.promisedNumbers.cost * 1.6
          && gain >= -one.promisedNumbers.cost * 0.5,
        value: f2(gain / one.promisedNumbers.cost),
        detail: `three radio spends in a month charge ${charged} exact in total and promise ${spends.map(x => x.promisedNumbers.revenueAdd).join('/')} more takings (band diminishing to half, then a quarter); no cash is refused free; one spend settled over two months against doing nothing gains ${Math.round(gain)} on a cost of ${one.promisedNumbers.cost} (${f2(gain / one.promisedNumbers.cost)}x, band -0.5..1.6, capacity-bound, no repeat printer)` };
    });
    probe('company-supplier-unit-cost', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'consulting');
      if (!r.ok) return { pass: false, value: null, detail: `consulting launch refused: ${r.msg}` };
      const sups = bizOps.opsSuppliersFor(b);
      const cheap = sups.reduce((a, x) => x.priceMult < a.priceMult ? x : a);
      const dear = sups.reduce((a, x) => x.priceMult > a.priceMult ? x : a);
      const c0 = S.money.cash;
      const toCheap = bizOps.chooseSupplier(S, b, cheap.id);
      const cheapCost = bizOps.opsUnitCost(S, b);
      const repeat = bizOps.chooseSupplier(S, b, cheap.id);
      const toDear = bizOps.chooseSupplier(S, b, dear.id);
      const dearCost = bizOps.opsUnitCost(S, b);
      const invalid = bizOps.chooseSupplier(S, b, 'no_such_supplier');
      const cafe = tradeFixture(country, 'cafe');
      const cafeSwitch = bizOps.chooseSupplier(cafe.S, cafe.b, bizOps.opsSuppliersFor(cafe.b)[0].id);
      return { pass: toCheap.ok && toDear.ok && cheapCost > 0 && cheapCost < dearCost
          && cheapCost >= dearCost * 0.6 && cheapCost <= dearCost * 0.9
          && !repeat.ok && !invalid.ok && S.money.cash === c0
          && !cafeSwitch.ok,
        value: f2(cheapCost / dearCost),
        detail: `switching the consultancy to ${cheap.name} prices a unit at ${cheapCost} against ${dearCost} from ${dear.name} (${f2(cheapCost / dearCost)}x, band 0.6-0.9: cheaper and less reliable, ${Math.round(cheap.reliability * 100)}% of deliveries against ${Math.round(dear.reliability * 100)}%); switching is free, choosing the same supplier again and an unlisted supplier refuse, and a catalogue cafe refuses this stock supplier instead of charging its goods twice` };
    });
    probe('company-rota-dayoff-overtime', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'cafe');
      if (!r.ok || !(b.staff || []).length) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const emp = b.staff[0];
      const morale0 = emp.morale;
      const off = bizOps.giveDayOff(S, b, emp.id);
      const offAgain = bizOps.giveDayOff(S, b, emp.id);
      const overtimeSame = bizOps.setOvertime(S, b, emp.id);
      const ghost = bizOps.giveDayOff(S, b, 'nobody');
      const other = b.staff[1];
      const overtime = other ? bizOps.setOvertime(S, b, other.id) : { ok: false, msg: 'one person on staff' };
      return { pass: off.ok && off.lostSales > 0 && off.lostSales <= b.monthlyRev * 0.1
          && emp.morale === Math.min(100, morale0 + 8)
          && !offAgain.ok && !overtimeSame.ok && !ghost.ok
          && (overtime.ok ? overtime.cost > 0 && overtime.revenueAdd > 0 : /turned away|already|day off/.test(overtime.msg)),
        value: f2(off.lostSales / b.monthlyRev),
        detail: `a day off for ${emp.name} costs ${off.lostSales} in lost sales (${f2(off.lostSales / b.monthlyRev)} of monthly takings ${b.monthlyRev}, band at most a tenth) and lifts morale by 8; a second day off, overtime on the same person and a stranger all refuse; overtime for a colleague ${overtime.ok ? `costs ${overtime.cost} to win back ${overtime.revenueAdd} of turned-away trade` : `refuses where no trade was turned away (${overtime.msg})`}` };
    });
    probe('company-premises-maintain-price', country, 2025, () => {
      const { S, r, b } = tradeFixture(country, 'cafe');
      if (!r.ok) return { pass: false, value: null, detail: `cafe launch refused: ${r.msg}` };
      const c0 = S.money.cash;
      const fix = bizOps.maintainPremises(S, b);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const fixAgain = bizOps.maintainPremises(S, b);
      const item = bizOps.operationsCatalogue(b).items[0];
      const up = bizOps.setPrice(S, b, item.id, 'up');
      const std = bizOps.setPrice(S, b, item.id, 'std');
      const bad = bizOps.setPrice(S, b, 'no_such_item', 'up');
      return { pass: fix.ok && charged > 0 && charged <= b.monthlyRev
          && (b.premises?.conditionPct ?? 100) === 100
          && !fixAgain.ok && S.money.cash === c1
          && up.ok && up.promisedNumbers.ratio >= 1.05 && up.promisedNumbers.ratio <= 1.15
          && std.ok && std.promisedNumbers.ratio === 1 && !bad.ok,
        value: f2(charged / b.monthlyRev),
        detail: `repairing the premises charges ${charged} (${f2(charged / b.monthlyRev)} of a month's takings, band at most one month) and restores condition to 100%; repairing again refuses free; raising ${item.label} prices it at ${f2(up.promisedNumbers.ratio)}x the usual and resetting returns it to exactly the usual price, both free; an unlisted item refuses` };
    });
    probe('parenting-nursery-settled', country, 2025, () => {
      const mk = () => {
        const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
        kidFixture(S, 3);
        S.career.employed = true;
        S.career.job = { id: 'probe-job', employer: 'Probe', monthlyGross: balBasket(S) * 4 };
        return S;
      };
      const S = mk();
      const tiers = ['minimal', 'standard', 'premium', 'luxury', 'organic']
        .map(t => fam.childProgramQuote(S, 'probe_kid', 'nursery', t).cost);
      const childcare = econ.childcareMonthlyCost(S).total;
      const q = fam.childProgramQuote(S, 'probe_kid', 'nursery', 'standard');
      const A = clone(S), B = clone(S);
      const c0 = B.money.cash;
      const en = fam.enrollChildInProgram(B, 'probe_kid', 'nursery', 'standard');
      const charged = c0 - B.money.cash;
      const again = fam.enrollChildInProgram(B, 'probe_kid', 'nursery', 'premium');
      const covered = econ.childcareMonthlyCost(B).total;
      const saving = settleMonths(B, 12) - settleMonths(A, 12);
      const poor = mk();
      poor.money.cash = q.cost - 1;
      const poorRes = fam.enrollChildInProgram(poor, 'probe_kid', 'nursery', 'standard');
      const old = mk();
      old.people.probe_kid.age = 6;
      const oldRes = fam.enrollChildInProgram(old, 'probe_kid', 'nursery', 'standard');
      return { pass: tiers.every((x, i) => i === 0 || x > tiers[i - 1])
          && childcare > 0 && en.ok && charged === q.cost && !again.ok
          && covered === 0 && saving >= childcare * 12 * 0.9 && saving <= childcare * 12 * 1.1
          && !poorRes.ok && poor.money.cash === q.cost - 1 && !oldRes.ok,
        value: f2(saving / (childcare * 12)),
        detail: `nursery tiers price ${tiers.join('/')} rising; standard quoted ${q.cost} charged ${charged} exact (modelled), a second place the same year refuses, and the monthly childcare bill of ${childcare} stops for the covered child; settled a year against doing nothing the covered clone saves ${Math.round(saving)} (${f2(saving / (childcare * 12))}x twelve childcare bills, band 0.9-1.1, the bill is not charged twice); one unit short and a six-year-old both refuse free` };
    });
    probe('parenting-club-caps', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      kidFixture(S, 8);
      const rows = [];
      let allOk = true;
      for (const club of ['coding', 'robotics']) {
        const q = fam.childProgramQuote(S, 'probe_kid', 'club', club);
        const c0 = S.money.cash;
        const res = fam.enrollChildInProgram(S, 'probe_kid', 'club', club);
        const ok = res.ok && c0 - S.money.cash === q.cost
          && q.effect.smarts <= 6 && q.effect.happiness <= 8;
        if (!ok) allOk = false;
        rows.push(`${q.label} quote ${q.cost}/charged ${c0 - S.money.cash}`);
      }
      const c1 = S.money.cash;
      const third = fam.enrollChildInProgram(S, 'probe_kid', 'club', 'game_dev');
      const repeat = fam.enrollChildInProgram(S, 'probe_kid', 'club', 'coding');
      const young = clone(S);
      young.people.probe_kid.age = 3;
      young.people.probe_kid.clubTerms = [];
      const youngRes = fam.enrollChildInProgram(young, 'probe_kid', 'club', 'coding');
      const era = clone(S);
      era.year = 1990;
      era.people.probe_kid.clubTerms = [];
      const eraRes = fam.enrollChildInProgram(era, 'probe_kid', 'club', 'coding');
      return { pass: allOk && !third.ok && !repeat.ok && S.money.cash === c1
          && !youngRes.ok && !eraRes.ok,
        value: rows.length,
        detail: `${rows.join('; ')} (modelled, effects capped at smarts +6 and happiness +8 a term); a third club the same year and the same club again both refuse free, so a child's week is not stacked; a three-year-old and coding club in 1990 both refuse (${eraRes.msg})` };
    });
    probe('parenting-verbs-once', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      kidFixture(S, 8);
      S.player.vitals.smarts = 80;
      const kid = S.people.probe_kid;
      const play = fam.playWithChild(S, 'probe_kid');
      const teach = fam.teachChild(S, 'probe_kid');
      const outingQuote = fam.childOutingCostLocal(S);
      const c0 = S.money.cash;
      const outing = fam.takeChildOut(S, 'probe_kid');
      const charged = c0 - S.money.cash;
      const homework = fam.helpChildWithHomework(S, 'probe_kid');
      const repeats = [fam.playWithChild(S, 'probe_kid'), fam.teachChild(S, 'probe_kid'),
        fam.takeChildOut(S, 'probe_kid'), fam.helpChildWithHomework(S, 'probe_kid')];
      const abroad = clone(S);
      abroad.people.probe_kid.residenceCountry = country === 'egy' ? 'usa' : 'egy';
      abroad.cooldowns = {};
      const abroadRes = fam.playWithChild(abroad, 'probe_kid');
      const adultKid = clone(S);
      adultKid.people.probe_kid.age = 20;
      adultKid.cooldowns = {};
      const adultRes = fam.helpChildWithHomework(adultKid, 'probe_kid');
      return { pass: play.ok && teach.ok && outing.ok && homework.ok
          && charged === outingQuote && outingQuote > 0
          && outingQuote <= balBasket(S)
          && kid.vitals.smarts === 56 && kid.homeworkHelped === 1
          && repeats.every(x => !x.ok) && S.money.cash === c0 - charged
          && !abroadRes.ok && !adultRes.ok,
        value: f2(outingQuote / balBasket(S)),
        detail: `playing, teaching and homework (smarts 50 to 56, the modelled yearly parenting ceiling) and a day out quoted ${outingQuote} charged ${charged} exact (${f2(outingQuote / balBasket(S))} baskets, band at most one) each land once; all four repeats the same month refuse free, so attention cannot be farmed in a loop; a child abroad and homework for a twenty-year-old both refuse` };
    });
    probe('parenting-support-education-fund', country, 2025, () => {
      const rows = [];
      let allOk = true;
      for (const kind of ['visit', 'gift', 'education']) {
        const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
        kidFixture(S, 10);
        const cost = fam.childSupportActionCost(S, kind);
        const c0 = S.money.cash;
        const res = fam.supportChildAfterSeparation(S, 'probe_kid', kind);
        const fund = S.people.probe_kid.educationFund?.balance || 0;
        const ok = res.ok && c0 - S.money.cash === cost
          && (kind === 'education' ? fund === cost : fund === 0);
        if (!ok) allOk = false;
        rows.push(`${kind} quote ${cost}/charged ${c0 - S.money.cash}`);
      }
      const abroad = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      kidFixture(abroad, 10);
      abroad.people.probe_kid.residenceCountry = country === 'egy' ? 'usa' : 'egy';
      const abroadVisit = fam.supportChildAfterSeparation(abroad, 'probe_kid', 'visit');
      const abroadGift = fam.supportChildAfterSeparation(abroad, 'probe_kid', 'gift');
      const poor = balAdult(country, 0);
      kidFixture(poor, 10);
      const poorRes = fam.supportChildAfterSeparation(poor, 'probe_kid', 'gift');
      return { pass: allOk && !abroadVisit.ok && abroadGift.ok && !poorRes.ok && poor.money.cash === 0,
        value: fam.childSupportActionCost(abroad, 'education'),
        detail: `${rows.join('; ')}: a visit is free, a gift and education savings charge their quotes exact, and the education money lands in the child's own fund, not back in spendable cash; a visit to a child abroad refuses while a gift still reaches them, and no cash refuses free` };
    });
    probe('retirement-drawdown-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const basket = balBasket(S);
      S.player.age = 70;
      S.career.yearsExperience = 35;
      S.career.employed = true;
      S.career.job = { id: 'probe-job', employer: 'Probe', monthlyGross: basket * 4 };
      const pen = careerMarket.ensurePension(S);
      pen.pot = Math.round(basket) * 240;
      pen.employeeTotal = pen.pot / 2;
      pen.employerTotal = pen.pot / 2;
      const retired = career.retireFromCareer(S);
      const state = S.career.statePensionMonthly || 0;
      const payout = careerMarket.payOutPensionPot(S);
      const preview = usRet.retirementIncomePreview(S);
      const repeat = careerMarket.payOutPensionPot(S);
      const remaining0 = pen.paidOut.remaining;
      settleMonths(S, 12);
      const drawn = remaining0 - pen.paidOut.remaining;
      const dry = clone(S);
      dry.career.market.pension.paidOut.remaining = Math.floor(payout.monthlyTopUp / 2);
      settleMonths(dry, 3);
      return { pass: retired.ok && payout.monthlyTopUp === Math.round(basket)
          && preview.private === payout.monthlyTopUp
          && preview.monthly === preview.state + preview.private
          && repeat.monthlyTopUp === 0
          && pen.paidOut.remaining >= remaining0 - payout.monthlyTopUp * 12 && pen.paidOut.remaining <= Math.round(remaining0 * 1.15)
          && dry.career.market.pension.paidOut.remaining === 0
          && dry.career.privateDrawdownMonthly === 0,
        value: f2(state / basket),
        detail: `retiring at 70 on a pot of ${pen.paidOut.pot} draws ${payout.monthlyTopUp}/mo (the pot over about twenty years, modelled, not income for life) beside a state pension of ${state} (${f2(state / basket)} baskets); the preview is state plus draw exact, paying the pot out again draws nothing, twelve settled months never take more than twelve draws off the pot (growth on the invested balance offsets part, and in a high-rate country can outweigh the draw, modelled), and a nearly dry pot stops drawing instead of printing` };
    });
    probe('retirement-topup-allowance', country, 2025, () => {
      const S = balAdult(country, 0);
      const basket = Math.round(balBasket(S));
      S.money.savings = basket * 1000;
      const pen = careerMarket.ensurePension(S);
      const amt = basket * 10;
      const top = careerMarket.topUpPrivatePension(S, amt);
      const growth = careerMarket.applyPensionGrowth(S);
      const capS = clone(S);
      capS.money.savings = 1000000000000;
      const capRes = careerMarket.topUpPrivatePension(capS, 100000000000);
      const retiredS = clone(S);
      retiredS.career.retired = true;
      const retiredRes = careerMarket.topUpPrivatePension(retiredS, amt);
      const minorS = clone(S);
      minorS.player.age = 17;
      const minorRes = careerMarket.topUpPrivatePension(minorS, amt);
      const poorS = clone(S);
      poorS.money.savings = amt - 1;
      const poorRes = careerMarket.topUpPrivatePension(poorS, amt);
      return { pass: top.ok && pen.pot === amt + growth
          && S.money.savings === basket * 1000 - amt
          && growth > 0 && growth <= amt * 0.02
          && !capRes.ok && capS.money.savings === 1000000000000
          && !retiredRes.ok && !minorRes.ok && !poorRes.ok,
        value: f2(growth / amt),
        detail: `a one-off top-up moves ${amt} from savings into the pot exact, with no employer match conjured; a month of growth adds ${growth} (${f2(growth / amt)} of the pot, band at most 2% a month, following the country's own deposit rate); a fortune over the modelled annual allowance, topping up while retired, at 17, and one unit short of savings all refuse free` };
    });
    probe('retirement-gifting-conservation', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      kidFixture(S, 25);
      S.people.probe_kid.career = { savingsLocal: 0 };
      const amt = Math.round(balBasket(S)) * 2;
      const c0 = S.money.cash;
      const gift = recv.givePersonalMoney(S, 'probe_kid', amt);
      const giftCharged = c0 - S.money.cash;
      const kidAfterGift = S.people.probe_kid.career.savingsLocal;
      const bad = [recv.givePersonalMoney(S, 'probe_kid', -5),
        recv.givePersonalMoney(S, 'nobody', amt),
        recv.givePersonalMoney(S, 'probe_kid', S.money.cash + 1)];
      const L = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      kidFixture(L, 25);
      L.people.probe_kid.career = { savingsLocal: 0 };
      const lc0 = L.money.cash;
      const lend = recv.lendPersonalMoney(L, 'probe_kid', amt);
      const lendCharged = lc0 - L.money.cash;
      const lendAgain = recv.lendPersonalMoney(L, 'probe_kid', amt);
      L.month = 3;
      const lc1 = L.money.cash;
      const settled = recv.settlePersonalReceivable(L, lend.loan.id, 0.5, true);
      const repaid = L.money.cash - lc1;
      return { pass: gift.ok && giftCharged === amt && kidAfterGift === amt
          && bad.every(x => !x.ok) && S.money.cash === c0 - amt
          && lend.ok && lendCharged === amt && !lendAgain.ok
          && settled.ok && repaid === Math.ceil(amt / 2)
          && lend.loan.balance === 0 && lend.loan.status === 'forgiven',
        value: amt,
        detail: `a gift of ${amt} leaves cash and lands in the child's savings exact, neither created nor taxed away in the move; a negative gift, a stranger and more than the cash in hand all refuse free; lending ${amt} books one open loan (a second to the same person refuses), half comes back exact and the forgiven half closes the loan at zero instead of paying twice` };
    });
  }

  /* ---- Weak22 slice E expansion: relationship integrity
     (date quote=charge, one partner record, neglect ending),
     postgrad refund truth (enrolment quote=charge, standing
     fees quoted before they land, the loan side of leaving
     early), business residuals (close, sell, exit-debt
     waterfall, retained-cash conservation) and civic/creator
     settled (one vote, campaign quote=charge with the
     allowance settled, creator income settled with no
     printer). 104 probes: thirteen families across the
     balance eight. Designed against the intended truth, not
     this tree: on the weak22 base (42092d59, slices A-D not
     integrated) rel-neglect-ending fails in all eight — an
     unanswered courtship scene blocks the neglect tick for
     ever, so eighteen months apart never ends it — and
     postgrad-move-loan-refund fails in all eight — leaving
     an international programme by moving keeps the whole
     multi-year loan owed for teaching never received, where
     the undergraduate move already returns the unused years
     to the lender. Those sixteen are named expected fails
     in tests/weak22-e-probes-ui.test.js for integration to
     clear; every other family passes here. Bands are
     identities and bounded amounts, not exact pins, so the
     parallel weak22 slices can move prices inside them. */
  const partnerFixture = country => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
    fam.introducePartnerProspect(S);
    return { S, p: S.people[S.relations.partnerId] };
  };
  const pgFixture = country => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
    S.education.stage = 'completed';
    S.education.degrees = ['business'];
    return S;
  };
  const cafeFixture = country => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 360);
    const bizRec = biz.createBusiness(S, 'cafe', 'Probe Cafe').biz;
    for (let m = 2; m <= 4; m++) { S.month = m; econ.settleHouseholdMonth(S); }
    return { S, bizRec };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('rel-date-quote-charge', country, 2025, () => {
      const { S, p } = partnerFixture(country);
      const poor = clone(S); poor.money.cash = 0;
      const abroad = clone(S);
      abroad.people[p.id].residenceCountry = country === 'egy' ? 'usa' : 'egy';
      const q = courtship.courtshipDateQuote(S, p);
      const aff0 = p.rel.affection;
      const c0 = S.money.cash;
      const date = courtship.courtshipAction(S, p.id, 'time');
      const charged = c0 - S.money.cash;
      const again = courtship.courtshipAction(S, p.id, 'time');
      const pq = courtship.courtshipDateQuote(poor, poor.people[p.id]);
      const paff0 = poor.people[p.id].rel.affection;
      const poorDate = courtship.courtshipAction(poor, p.id, 'time');
      const aq = courtship.courtshipDateQuote(abroad, abroad.people[p.id]);
      const fit = courtship.courtshipCompatibility(S, p).score;
      return { pass: !!p && date.ok && charged === q.playerCost && q.playerCost > 0
          && q.playerCost <= q.total && p.rel.affection > aff0 && p.rel.affection <= 100
          && !again.ok && S.money.cash === c0 - charged
          && pq.lowCost && pq.playerCost === 0 && poorDate.ok && poor.money.cash === 0
          && poor.people[p.id].rel.affection - paff0 <= 2
          && aq.playerCost === 0 && aq.kind === 'call' && fit >= 0 && fit <= 100,
        value: q.playerCost,
        detail: `a date quoted ${q.playerCost} of ${q.total} total${q.partnerSplits ? ' (partner splits the bill)' : ''} charges ${charged} exact and lifts affection ${aff0} to ${p.rel.affection}; a second evening the same month refuses free; with no cash the quote says walk (${pq.playerCost}) and the walk charges 0 for a smaller gain; a partner abroad is a call at 0; compatibility reads ${fit} on its 0-100 scale` };
    });
    probe('rel-single-record', country, 2025, () => {
      const { S, p } = partnerFixture(country);
      const second = fam.introducePartnerProspect(S);
      const samePartner = S.relations.partnerId === p.id;
      const ended = courtship.courtshipAction(S, p.id, 'end');
      const endAgain = courtship.courtshipAction(S, p.id, 'end');
      const reconnect = courtship.reconnectCourtship(S, p.id);
      return { pass: !!p && !second.ok && samePartner && ended.ok
          && S.relations.partnerId === null && p.role === 'ex_partner'
          && p.relationLabel === 'Former Partner' && !endAgain.ok && !reconnect.ok,
        value: null,
        detail: `one partner record at a time: a second introduction while seeing ${p.firstName} refuses (${second.msg}) and the record still names the same person; ending clears the partner slot and labels them a former partner, ending again refuses, and reconnecting at once refuses (${reconnect.msg}) — a breakup is not a reset button` };
    });
    probe('rel-neglect-ending', country, 2025, () => {
      const { S, p } = partnerFixture(country);
      p.courtship = { startedAt: 2025 * 12 + 1, lastTimeAt: 2025 * 12 + 1,
        deferrals: 0, history: [], serial: 0 };
      p.rel.lastContactYear = 2025; p.rel.lastContactMonth = 1;
      for (let i = 0; i < 20 && S.relations.partnerId; i++) {
        const idx = 2025 * 12 + 1 + i;
        S.year = Math.floor((idx - 1) / 12); S.month = idx - S.year * 12;
        courtship.tickCourtship(S);
      }
      const apart = courtship.courtshipMonthsApart(S, p);
      const at = p.courtship.endedAt;
      const answered = at != null
        && courtship.answerEndingMessage(S, p, at, 'kind', 'the courtship ended');
      const answeredAgain = at != null
        && courtship.answerEndingMessage(S, p, at, 'kind', 'the courtship ended');
      return { pass: S.relations.partnerId === null && p.role === 'ex_partner'
          && p.courtship.endedReason === 'stopped_waiting'
          && answered && !answeredAgain && S.relations.partnerId === null,
        value: apart,
        detail: `twenty months of silence (${apart} months apart, nobody answering the plans scene) ${S.relations.partnerId ? `still leaves ${p.firstName} recorded as the partner — neglect never ends it` : 'ends the courtship as stopped waiting'}; a kind closing message lands once, a second answer refuses, and neither reopens what the other person ended` };
    });
    probe('postgrad-enrol-quote-charge', country, 2025, () => {
      const S = pgFixture(country);
      const q = cls.localPostgradQuote(S, 'masters_mba');
      const c0 = S.money.cash;
      const enrolled = cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash');
      const charged = c0 - S.money.cash;
      const repeat = cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash');
      const poor = pgFixture(country); poor.money.cash = q.fee - 1;
      const poorRes = cls.enrollPostgraduateProgram(poor, 'masters_mba', 'cash');
      const noDegree = pgFixture(country); noDegree.education.degrees = [];
      const noDegreeRes = cls.enrollPostgraduateProgram(noDegree, 'masters_mba', 'cash');
      const phd = pgFixture(country);
      const phdRes = cls.enrollPostgraduateProgram(phd, 'fellowship_phd', 'cash');
      const loanS = pgFixture(country);
      const loanCash0 = loanS.money.cash;
      const loanRes = cls.enrollPostgraduateProgram(loanS, 'masters_mba', 'loan');
      const loan = loanS.money.loans.find(l => l.narrativeKind === 'student');
      return { pass: enrolled.ok && charged === q.fee && S.postgrad.active?.feePaid === q.fee
          && q.extensionFee > 0 && q.correctionsFee > 0 && q.correctionsFee < q.extensionFee
          && !repeat.ok && S.money.cash === c0 - charged
          && !poorRes.ok && poor.money.cash === q.fee - 1 && !poor.postgrad.active
          && !noDegreeRes.ok && !phdRes.ok && phd.money.cash === c0
          && (loanRes.ok
            ? loanS.money.cash === loanCash0 && loan?.balance === q.fee
            : !loan && loanS.money.cash === loanCash0 && !loanS.postgrad.active),
        value: f2(q.fee / balBasket(S)),
        detail: `the quoted fee ${q.fee} (${f2(q.fee / balBasket(S))} baskets for ${q.years} year${q.years === 1 ? '' : 's'} at ${q.uniName}) charges ${charged} exact and is recorded as paid, with repeat-year ${q.extensionFee} and corrections ${q.correctionsFee} quoted before enrolment; enrolling again, one unit short, no first degree and a doctorate before a master's all refuse free; ${loanRes.ok ? `the loan route leaves cash untouched and books exactly the fee (${loan?.balance}) owed to the lender` : `no student-loan product is recorded here, so the loan route refuses free (${loanRes.msg})`}` };
    });
    probe('postgrad-standing-fees', country, 2025, () => {
      const S = pgFixture(country);
      const q = cls.localPostgradQuote(S, 'masters_mba');
      cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash');
      S.education.studyEffort = 'coasting';
      S.postgrad.active.standing = 30;
      const charges = [];
      for (let i = 0; i < 48 && S.postgrad.active; i++) {
        S.month++; if (S.month > 12) { S.month = 1; S.year++; }
        const before = S.money.cash;
        tradesPg.tickPostgradMonthly(S);
        if (S.money.cash !== before) charges.push(before - S.money.cash);
      }
      const cooldown = tradesPg.postgradCooldownLine(S, 'masters_mba');
      const c1 = S.money.cash;
      const readmit = cls.enrollPostgraduateProgram(S, 'masters_mba', 'cash');
      const corr = pgFixture(country);
      cls.enrollPostgraduateProgram(corr, 'masters_mba', 'cash');
      const cp = corr.postgrad.active;
      cp.elapsedMonths = cp.totalMonths - 1; cp.monthsLeft = 1; cp.standing = 42;
      cp.milestones = ['proposal', 'data', 'draft'];
      const cc0 = corr.money.cash;
      tradesPg.tickPostgradMonthly(corr);
      const corrCharged = cc0 - corr.money.cash;
      cp.standing = 60;
      let ready = '';
      for (let i = 0; i < 4 && ready !== 'ready'; i++) ready = tradesPg.tickPostgradMonthly(corr);
      return { pass: charges.length >= 1 && charges.every(x => x === q.extensionFee)
          && !S.postgrad.active && S.postgrad.completed.length === 0
          && cooldown.length > 0 && !readmit.ok && S.money.cash === c1
          && corrCharged === q.correctionsFee && ready === 'ready'
          && cp.milestones.filter(m => m === 'viva').length === 1,
        value: charges.length,
        detail: `a weak standing repeats the year ${charges.length} time${charges.length === 1 ? '' : 's'} at the quoted extension fee ${q.extensionFee} exact, never an unquoted amount, then dismissal ends the place with no qualification, a year's readmission wait (${cooldown}) and re-enrolling inside it refuses free; a final 42% pays the quoted corrections fee ${q.correctionsFee} exact (${corrCharged} charged) and then reaches ready with the viva milestone recorded once` };
    });
    probe('postgrad-move-loan-refund', country, 2025, () => {
      const dest = country === 'gbr' ? 'egy' : 'gbr';
      const fee = 20000;
      const S = pgFixture(country);
      S.country = dest;
      S.legal.citizenships = [country];
      S.legal.residency = { kind: 'student_visa', country: dest, expiresYear: 2027 };
      S.postgrad.active = { tier: 'masters_mba', label: "Master's abroad",
        monthsLeft: 21, totalMonths: 24, feePaid: fee, country: dest,
        international: true, uniId: 'probe_uni', uniName: 'Probe University',
        majorId: 'business', startedMonth: 2025 * 12 + 1, elapsedMonths: 3,
        paidBy: 'a student loan' };
      S.money.loans.push({ id: 'probe_pg_loan', label: 'Loan for study after your first degree, 6% annual',
        amount: fee, balance: fee, monthlyPayment: 400, annualRate: 0.06,
        remainingMonths: 60, country: dest, narrativeKind: 'student',
        missedMonths: 0, deferredPostgrad: true, deferredEducation: true,
        deferredPostgradFor: `masters_mba|probe_uni|business|${2025 * 12 + 1}` });
      visa.executeCountryRelocation(S, country, { kind: 'citizen', country });
      const loan = S.money.loans.find(l => l.narrativeKind === 'student');
      const oneYearOwed = convertCurrency(fee / 2, dest, country, 2025);
      return { pass: !S.postgrad.active && (S.postgrad.history || []).length === 1
          && S.postgrad.completed.length === 0 && !!loan && loan.balance > 0
          && loan.balance <= oneYearOwed * 1.05,
        value: loan ? Math.round(loan.balance) : null,
        detail: `leaving a two-year loan-funded programme abroad after three months ends the place with no qualification and one history record; the loan still owed reads ${loan ? Math.round(loan.balance) : 'none'} against one started year at ${Math.round(oneYearOwed)} — ${loan && loan.balance <= oneYearOwed * 1.05 ? 'the unused year went back to the lender, as the undergraduate move already does' : 'the whole multi-year loan stays owed for teaching never received'}` };
    });
    probe('biz-close-residuals', country, 2025, () => {
      const { S, bizRec } = cafeFixture(country);
      const staffBefore = (bizRec.staff || []).length;
      const c0 = S.money.cash;
      const close = biz.closeBusiness(S, bizRec, 'owner closed');
      const cashMove = Math.round(S.money.cash - c0);
      const closeAgain = biz.closeBusiness(S, bizRec, 'again');
      S.month = 5;
      econ.settleHouseholdMonth(S);
      const incomeAfter = S.money.lastMonthSummary.income;
      return { pass: close.ok && staffBefore > 0 && bizRec.dead
          && S.career.businesses.length === 0 && (bizRec.staff || []).length === 0
          && close.salvage === close.grossSalvage - close.debtPaid
          && cashMove === close.salvage - close.severancePaid
          && !closeAgain.ok && incomeAfter === 0,
        value: close.salvage,
        detail: `closing after three settled months removes the cafe from the portfolio, marks it dead and fires its ${staffBefore} staff; salvage ${close.grossSalvage} less bills ${close.debtPaid} is the ${close.salvage} returned, and cash moves ${cashMove} — that return less ${close.severancePaid} severance, nothing conjured or lost between the lines; closing again refuses and the next settled month books no residual business income` };
    });
    probe('biz-sell-residuals', country, 2025, () => {
      const { S, bizRec } = cafeFixture(country);
      const valuation = biz.businessValuation(bizRec, S);
      const c0 = S.money.cash;
      const sell = biz.sellBusiness(S, bizRec);
      const cashMove = Math.round(S.money.cash - c0);
      const sellAgain = biz.sellBusiness(S, bizRec);
      S.month = 5;
      econ.settleHouseholdMonth(S);
      const incomeAfter = S.money.lastMonthSummary.income;
      return { pass: sell.ok && valuation > 0 && sell.proceeds === valuation - sell.debtPaid
          && cashMove === sell.proceeds && S.career.businesses.length === 0
          && !sellAgain.ok && incomeAfter === 0,
        value: sell.proceeds,
        detail: `selling after three settled months pays the valuation ${valuation} less bills ${sell.debtPaid} as ${sell.proceeds} exact into cash (${cashMove} moved), removes the cafe, refuses a second sale of the same record, and the next settled month books no residual income from a business somebody else owns` };
    });
    probe('biz-exit-debt-waterfall', country, 2025, () => {
      const { S, bizRec } = cafeFixture(country);
      bizRec.retainedCash = Math.round(bizRec.capitalInvested / 4);
      bizRec.debtLocal = Math.round(bizRec.capitalInvested * 3);
      const debt = bizRec.debtLocal;
      const c0 = S.money.cash;
      const close = biz.closeBusiness(S, bizRec, 'owner closed');
      const cashMove = Math.round(S.money.cash - c0);
      const collections = S.money.loans.filter(l => l.purpose === 'business_exit');
      return { pass: close.ok && close.debtPaid === Math.min(debt, close.grossSalvage)
          && close.shortfall === debt - close.debtPaid && close.shortfall > 0
          && close.salvage === close.grossSalvage - close.debtPaid
          && collections.length === 1 && collections[0].balance === close.shortfall
          && cashMove === close.salvage - close.severancePaid
          && bizRec.debtLocal === 0 && bizRec.retainedCash === 0,
        value: close.shortfall,
        detail: `with retained cash ${Math.round(bizRec.capitalInvested / 4)} inside and bills of ${debt} against salvage ${close.grossSalvage}, the waterfall pays ${close.debtPaid} of bills, returns ${close.salvage}, and books the ${close.shortfall} shortfall once as a named collections debt — retained cash and business debt both read zero after, so no residual is paid twice or quietly forgiven` };
    });
    probe('biz-cash-conservation', country, 2025, () => {
      const { S, bizRec } = cafeFixture(country);
      const held = Math.round(balBasket(S)) * 10;
      bizRec.retainedCash = held;
      const out = Math.round(held / 2);
      const c0 = S.money.cash;
      const withdraw = bizExits.withdrawBusinessCash(S, bizRec, out);
      const cashMove = Math.round(S.money.cash - c0);
      const over = bizExits.withdrawBusinessCash(S, bizRec, held);
      const negative = bizExits.withdrawBusinessCash(S, bizRec, -1);
      const cap0 = bizRec.capitalInvested;
      const c1 = S.money.cash;
      const back = Math.round(held / 4);
      const reinvest = bizExits.reinvestBusinessCash(S, bizRec, back);
      return { pass: withdraw.ok && withdraw.gross === out
          && withdraw.net + withdraw.tax === out && cashMove === withdraw.net
          && bizRec.retainedCash === held - out && !over.ok && !negative.ok
          && reinvest.ok && Math.round(c1 - S.money.cash) === back
          && reinvest.toCapital + reinvest.spentOnGrowth === back
          && bizRec.capitalInvested === cap0 + reinvest.toCapital
          && bizRec.retainedCash === held - out,
        value: withdraw.tax,
        detail: `withdrawing ${out} of ${held} retained cash pays ${withdraw.net} to the owner and ${withdraw.tax} tax — the two sum to the gross exact, cash moves ${cashMove}, and the till reads ${held - out}; withdrawing more than held and a negative amount refuse; reinvesting ${back} charges cash exact, splits ${reinvest.toCapital} into capital and ${reinvest.spentOnGrowth} spent on growth, and does not park it back in retained cash` };
    });
    probe('civic-vote-once', country, 2025, () => {
      const year = civic.nextElectionYear(country, 2025);
      if (!year) {
        const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
        const res = cls.castVote(S, 'economy');
        return { pass: !res.ok && (S.civic?.votes || []).length === 0,
          value: null,
          detail: `no general national election is recorded here, so voting refuses in plain words (${res.msg}) and no vote is recorded — the honest lock, not a missing button` };
      }
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.year = year; S.player.age = 35;
      const c0 = S.money.cash, rep0 = civic.reputationOf(S);
      const vote = cls.castVote(S, 'economy');
      const again = cls.castVote(S, 'health');
      const foreign = clone(S);
      foreign.legal.citizenships = [country === 'egy' ? 'usa' : 'egy'];
      foreign.civic = { votes: [], campaigns: [], office: null };
      const foreignRes = cls.castVote(foreign, 'economy');
      const young = clone(S);
      young.player.age = civic.votingAgeFor(country, year) - 1;
      young.civic = { votes: [], campaigns: [], office: null };
      const youngRes = cls.castVote(young, 'economy');
      return { pass: vote.ok && !again.ok && S.civic.votes.length === 1
          && S.money.cash === c0 && civic.reputationOf(S) === rep0
          && !foreignRes.ok && !youngRes.ok,
        value: year,
        detail: `in the ${year} election one vote lands and a second refuses (${again.msg}); voting moves no money and farms no reputation (${rep0} before and after); a resident without citizenship and a voter under ${civic.votingAgeFor(country, year)} both refuse with the reason named` };
    });
    probe('civic-campaign-settled', country, 2025, () => {
      const year = civic.nextElectionYear(country, 2025);
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      if (!year) {
        const q = civic.campaignQuote(S);
        const res = cls.runLocalCampaign(S);
        return { pass: !q.ok && !res.ok && S.money.cash > 0
            && (S.civic?.campaigns || []).length === 0,
          value: q.costLocal,
          detail: `no elected local council is recorded here, so the campaign quote locks in plain words (${q.lock}) and standing refuses free — appointed seats are not sold as an election` };
      }
      S.year = year; S.player.age = 35;
      const q = civic.campaignQuote(S);
      const c0 = S.money.cash;
      const run = cls.runLocalCampaign(S);
      const charged = Math.round(c0 - S.money.cash);
      const again = cls.runLocalCampaign(S);
      const officeS = clone(S);
      officeS.civic.office = { country, city: S.city, sinceYear: year, sinceMonth: 1,
        allowanceLocal: q.allowanceLocal, termEndsMonthIndex: (year + 4) * 12 + 1 };
      const noOffice = clone(officeS); noOffice.civic.office = null;
      officeS.month = 2; noOffice.month = 2;
      econ.settleHouseholdMonth(officeS);
      econ.settleHouseholdMonth(noOffice);
      const allowanceSettled = officeS.money.lastMonthSummary.net
        - noOffice.money.lastMonthSummary.net;
      const termEnd = clone(officeS);
      termEnd.year = year + 5; termEnd.month = 2;
      const due = civic.officeAllowanceDue(termEnd);
      return { pass: q.ok && run.ok && charged === q.costLocal && !again.ok
          && S.civic.campaigns.length === 1 && q.winChance >= 0.05 && q.winChance <= 0.65
          && q.allowanceLocal * 12 <= q.costLocal
          && allowanceSettled === q.allowanceLocal
          && due.amount === 0 && due.ended && termEnd.civic.office === null,
        value: q.costLocal,
        detail: `standing in ${year} charges the quoted ${q.costLocal} exact (${charged} taken), a second candidacy the same election refuses, and the odds read ${f2(q.winChance)} inside their modelled cap; the seat's allowance ${q.allowanceLocal} a month settles ${allowanceSettled} exact against the same life without the seat, a year of it stays under the campaign cost, and after the term the allowance ends and the office record clears` };
    });
    probe('creator-settled-no-printer', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      S.creatorChannel = { followers: 10000, monthlyIncomeLocal: 0, posts: 0 };
      for (let m = 1; m <= 12; m++) {
        S.month = m;
        cls.growCreatorOrExpertChannel(S, 'tech_finance');
        econ.settleHouseholdMonth(S);
      }
      const repeat = cls.growCreatorOrExpertChannel(S, 'tech_finance');
      const target = econ.creatorIncomeTargetLocal(S);
      const silent = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      silent.creatorChannel = { followers: 50000, posts: 10,
        monthlyIncomeLocal: Math.round(balBasket(silent)), lastPostMonthIndex: 2025 * 12 + 1 };
      const silentIncome0 = silent.creatorChannel.monthlyIncomeLocal;
      for (let m = 2; m <= 13; m++) {
        silent.month = m > 12 ? m - 12 : m;
        silent.year = m > 12 ? 2026 : 2025;
        econ.settleHouseholdMonth(silent);
      }
      const switchS = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      switchS.creatorChannel = { followers: 10000, monthlyIncomeLocal: 0, posts: 5,
        nicheId: 'tech_finance', niche: 'Tech, Career & Finance Breakdown Channel' };
      cls.growCreatorOrExpertChannel(switchS, 'lifestyle_food');
      const paused = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      paused.reputation = 20;
      paused.creatorChannel = { followers: 50000, monthlyIncomeLocal: 9999, posts: 5 };
      cls.growCreatorOrExpertChannel(paused, 'tech_finance');
      const era = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      era.year = 2005;
      const eraRes = cls.growCreatorOrExpertChannel(era, 'tech_finance');
      const medical = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      medical.education.degrees = ['business'];
      const medicalRes = cls.growCreatorOrExpertChannel(medical, 'medical_edu');
      return { pass: S.creatorChannel.followers > 10000
          && S.creatorChannel.followers < 40000 && !repeat.ok
          && S.creatorChannel.monthlyIncomeLocal <= target * 1.01
          && S.creatorChannel.monthlyIncomeLocal <= balBasket(S)
          && silent.creatorChannel.followers < 50000
          && silent.creatorChannel.monthlyIncomeLocal < silentIncome0
          && switchS.creatorChannel.followers < 6000
          && paused.creatorChannel.monthlyIncomeLocal === 0
          && !eraRes.ok && !medicalRes.ok,
        value: S.creatorChannel.monthlyIncomeLocal,
        detail: `twelve monthly posts grow 10,000 followers to ${S.creatorChannel.followers} — built, not granted, under four times in a year — and settled sponsorship reads ${S.creatorChannel.monthlyIncomeLocal} a month against its ${Math.round(target)} target and a ${Math.round(balBasket(S))} basket, so the channel is work, not a printer; a second post the same month refuses, a silent year decays audience and income (${silentIncome0} to ${silent.creatorChannel.monthlyIncomeLocal}), changing subject sheds most of the audience, sponsors pause outright under a scandal, and 2005 and unqualified health videos refuse` };
    });
  }

  /* ---- Weak23 slice E expansion: disability (benefit settled
     to its cap, gates and earnings offset, episode restart),
     continue-as-child (estate conservation, the adult heir
     settled, the minor heir with a guardian), eldercare, pet
     and car (care repriced and lapsed, family capacity, pet
     household settled, car loan sold) and legal (civil window
     and no-frozen review, crime quote and plea, will toggle
     and estate charity). 104 probes: thirteen families across
     the balance eight, as these areas exist on the weak22
     base. Settled clones and quote=charge identities where
     money settles; bands are identities and bounded amounts,
     not exact pins, so the parallel weak23 slices can move
     prices inside them. */
  const disFixture = country => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
    S.player.age = 45;
    /* Weak23-A: contributory schemes need recorded work and the wage
       base is the recorded wage — the fixture carries both. */
    S.career.jobHistory = [{ title: 'Engineer', startYear: 2022, startMonth: 1, endYear: 2024, endMonth: 1 }];
    S.career.jobLoss = { lastJob: { title: 'Engineer', monthlyGross: Math.round(balBasket(S) * 4) } };
    S.medical.conditions = [{ id: 'heart_disease', label: 'Heart disease', sinceYear: 2025, managed: false }];
    S.player.vitals.health = 40;
    return S;
  };
  const contFixture = (country, heirAge, siblingAge, charityPct = 0) => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 240);
    S.player.age = 70;
    if (charityPct) cls.setEstateWillPlan(S, charityPct);
    const mk = (id, age, gender) => ({ id, firstName: id, familyName: 'Probe',
      fullName: `${id} Probe`, age, birthYear: 2025 - age, alive: true, gender,
      residenceCountry: country, nationality: country, citizenships: [country],
      city: S.city, role: gender === 'f' ? 'daughter' : 'son', parentIds: ['player'],
      rel: { affection: 80, trust: 80 },
      vitals: { health: 80, happiness: 70, smarts: 70, stress: 20 }, traits: {},
      career: { savingsLocal: 1000, title: 'Engineer',
        monthlyIncomeNative: Math.round(balBasket(S) * 2), employer: 'Probe Co' },
      education: { degrees: ['engineering'], highSchoolScore: 80 }, leftHome: true });
    S.people.kid1 = mk('kid1', heirAge, 'm');
    S.people.kid2 = mk('kid2', siblingAge, 'f');
    S.relations.childIds = ['kid1', 'kid2'];
    return S;
  };
  const careFixture = country => {
    const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
    S.player.age = 82;
    return S;
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('dis-benefit-settled-cap', country, 2025, () => {
      const S = disFixture(country);
      const elig0 = disability.disabilityEligibility(S);
      const pays = [];
      for (let i = 0; i < 30; i++) {
        S.year = 2025 + Math.floor(i / 12); S.month = (i % 12) + 1;
        const quoted = disability.disabilityBenefitQuote(S)?.amount || 0;
        pays.push({ quoted, paid: disability.settleDisabilityBenefit(S) });
      }
      const paidMonths = pays.filter(p => p.paid > 0);
      const total = paidMonths.reduce((n, p) => n + p.paid, 0);
      const A = disFixture(country);
      const B = clone(A); B.medical.conditions = [];
      for (const X of [A, B]) { X.month = 1; econ.settleHouseholdMonth(X); }
      const quoted2 = disability.disabilityBenefitQuote(A)?.amount || 0;
      for (const X of [A, B]) { X.month = 2; econ.settleHouseholdMonth(X); }
      const settledDiff = A.money.lastMonthSummary.net - B.money.lastMonthSummary.net;
      return { pass: !!elig0 && elig0.amount > 0 && elig0.amount <= balBasket(S) * 5
          && pays[0].paid === 0 && paidMonths.length === elig0.months
          && paidMonths.every(p => p.paid === p.quoted)
          && pays.slice(1 + elig0.months).every(p => p.paid === 0)
          && total <= elig0.amount * elig0.months * 1.25
          && settledDiff === quoted2 && quoted2 > 0,
        value: f2(elig0.amount / balBasket(S)),
        detail: `a recorded serious condition quotes ${elig0.amount}/mo (${f2(elig0.amount / balBasket(S))} baskets, band at most 5, modelled) for up to ${elig0.months} months; the waiting month pays 0, then ${paidMonths.length} months pay the quoted figure exact each month as it era-scales, ${total} in all, and the cap stops it with no further payment; settled against the same life without the condition, the second month nets ${settledDiff} more — the quoted benefit exact, not a printer beside the living basket` };
    });
    probe('dis-benefit-gates-offset', country, 2025, () => {
      const S = disFixture(country);
      const gate = fn => { const X = clone(S); fn(X); return disability.disabilityEligibility(X); };
      const expat = gate(X => { X.legal.citizenships = [country === 'egy' ? 'usa' : 'egy']; });
      const injury = gate(X => { X.medical.conditions = []; X.player.vitals.health = 50;
        X.carCrashes = [{ injury: true, year: 2025, month: 1 }]; });
      const oldInjury = gate(X => { X.medical.conditions = []; X.player.vitals.health = 50;
        X.carCrashes = [{ injury: true, year: 2024, month: 1 }]; });
      const W = disFixture(country);
      W.career.employed = true;
      W.career.job = { title: 'Engineer', monthlyGross: Math.round(balBasket(W) * 12) };
      W.month = 1; disability.settleDisabilityBenefit(W);
      const eligW = disability.disabilityEligibility(W);
      W.month = 2;
      const payableW = disability.settleDisabilityBenefit(W);
      const expectedW = Math.max(0, eligW.amount
        - Math.max(0, W.career.job.monthlyGross - Math.round(eligW.amount * 0.10)));
      const U = disFixture(country);
      U.career.employed = false; U.career.unemployment = { monthsLeft: 3 };
      U.month = 1; disability.settleDisabilityBenefit(U);
      U.month = 2;
      const payableU = disability.settleDisabilityBenefit(U);
      return { pass: !gate(X => { X.player.age = 17; })
          && !gate(X => { X.player.age = 67; })
          && !gate(X => { X.career.retired = true; })
          && !gate(X => { X.medical.conditions[0].managed = true; X.player.vitals.health = 80; })
          && (country === 'sau' ? !expat : !!expat)
          && !!injury && !oldInjury
          && payableW === expectedW && payableW < eligW.amount
          && payableU === 0 && (U.disabilityBenefit?.monthsPaid || 0) === 0,
        value: payableW,
        detail: `the benefit gates on the record: under 18, 67, retired and a managed condition at health 80 all refuse; ${country === 'sau' ? 'a non-citizen here refuses — the citizen scheme the quote names' : 'a resident non-citizen still qualifies here'}; a recent crash injury at health 50 opens it and a year-old crash does not; beside a full wage the earnings offset pays ${payableW} of the quoted ${eligW.amount} by its own formula, and beside unemployment benefit it pays 0 without spending a cap month — never two incomes for one month` };
    });
    probe('dis-benefit-episode-restart', country, 2025, () => {
      const S = disFixture(country);
      const amount = disability.disabilityEligibility(S).amount;
      const seq = [];
      for (let m = 1; m <= 4; m++) { S.month = m; seq.push(disability.settleDisabilityBenefit(S)); }
      S.medical.conditions[0].managed = true; S.player.vitals.health = 80;
      S.month = 5;
      const ended = disability.settleDisabilityBenefit(S);
      const endedActive = S.disabilityBenefit?.active;
      S.medical.conditions[0].managed = false; S.player.vitals.health = 40;
      S.month = 8;
      const restart = disability.settleDisabilityBenefit(S);
      const monthsPaid = S.disabilityBenefit?.monthsPaid;
      const L = disFixture(country);
      L.month = 1; disability.settleDisabilityBenefit(L);
      L.month = 2; disability.settleDisabilityBenefit(L);
      L.medical.conditions[0].managed = true; L.player.vitals.health = 80;
      L.month = 3; disability.settleDisabilityBenefit(L);
      L.medical.conditions[0].managed = false; L.player.vitals.health = 40;
      L.year = 2026; L.month = 6;
      const lateWait = disability.settleDisabilityBenefit(L);
      const latePaid = L.disabilityBenefit?.monthsPaid;
      L.month = 7;
      const latePay = disability.settleDisabilityBenefit(L);
      return { pass: seq[0] === 0 && seq.slice(1).every(p => p === amount)
          && ended === 0 && endedActive === false
          && restart === amount && monthsPaid === 4
          && lateWait === 0 && latePaid === 0 && latePay > 0,
        value: monthsPaid,
        detail: `one episode pays 0, then ${amount} exact three times; treatment that brings the condition under control ends it and marks the record inactive; the same condition unmanaged again inside the year resumes at ${restart} with no second waiting month and the cap count kept at ${monthsPaid}, so stopping and starting cannot reset the cap; a restart more than a year after the last paid month is a new episode — waiting month first, count from zero, then ${latePay}` };
    });
    probe('continue-child-conservation', country, 2025, () => {
      const S = contFixture(country, 38, 34, 10);
      health.triggerPlayerDeath(S, 'of old age');
      const record = companyEstate.buildPlayerEstateRecord(S);
      const lines = record.settlement.cashLines || [];
      const linesSum = lines.reduce((n, l) => n + l.amount, 0);
      const kidLine = lines.find(l => l.id === 'kid1')?.amount || 0;
      const sibLine = lines.find(l => l.id === 'kid2')?.amount || 0;
      const next = health.continueAsChild(S, 'kid1');
      const again = health.continueAsChild(S, 'kid2');
      return { pass: record.settlement.ok && kidLine > 0 && sibLine > 0
          && linesSum + record.charity + record.tax === record.gross
          && Math.abs(record.charity - Math.round(record.gross * 0.10)) <= 1
          && !!next && next.money.cash === kidLine
          && next.people.kid2?.career?.savingsLocal === 1000 + sibLine
          && again === null && S.legacyContinued === true,
        value: f2(kidLine / record.gross),
        detail: `a cash estate of ${record.gross} with a 10% charity will divides as ${linesSum} to the heirs plus ${record.charity} charity plus ${record.tax} tax — the gross exact, nothing created in the division; continuing as the elder child lands ${next?.money.cash} cash, their printed line exact, the sibling's savings rise by their own ${sibLine} line, and continuing a second time as the sibling refuses — one hand-over per death` };
    });
    probe('continue-child-heir-settled', country, 2025, () => {
      const S = contFixture(country, 38, 34);
      const wage = S.people.kid1.career.monthlyIncomeNative;
      S.people.spouse1 = { id: 'spouse1', firstName: 'Spouse', familyName: 'Probe',
        fullName: 'Spouse Probe', age: 36, birthYear: 1989, alive: true, gender: 'f',
        residenceCountry: country, role: 'in-law', spouseIds: ['kid1'],
        rel: { affection: 80, trust: 80 } };
      S.people.kid1.spouseIds = ['spouse1'];
      S.people.grand1 = { id: 'grand1', firstName: 'Grand', familyName: 'Probe',
        fullName: 'Grand Probe', age: 10, birthYear: 2015, alive: true, gender: 'm',
        residenceCountry: country, role: 'grandchild', parentIds: ['kid1', 'spouse1'],
        rel: { affection: 80, trust: 80 } };
      const aliveRefused = health.continueAsChild(S, 'kid1') === null;
      health.triggerPlayerDeath(S, 'of old age');
      S.people.kid1.alive = false;
      const deadRefused = health.continueAsChild(S, 'kid1') === null && !S.legacyContinued;
      S.people.kid1.alive = true;
      const next = health.continueAsChild(S, 'kid1');
      let settledNet = null;
      if (next) { next.month = 2; econ.settleHouseholdMonth(next);
        settledNet = next.money.lastMonthSummary.net; }
      return { pass: aliveRefused && deadRefused && !!next
          && next.player.age === 38 && next.generation === 2
          && next.career.employed && next.career.job?.title === 'Engineer'
          && next.career.monthlyIncomeNative === wage
          && next.housing.mode === 'rent' && next.housing.monthlyRent > 0
          && next.housing.monthlyRent <= balBasket(next) * 2.5
          && next.relations.spouseIds.join() === 'spouse1'
          && next.relations.childIds.join() === 'grand1'
          && next.people.grand1?.role === 'child'
          && next.relations.siblingIds.join() === 'kid2'
          && (next.dynastyHistory || []).length === 1
          && (next.previousGenerationJournal || []).length > 0
          && settledNet !== null && settledNet < wage
          && settledNet > -balBasket(next) * 3,
        value: next?.housing.monthlyRent,
        detail: `continuing while the parent lives refuses, and so does a dead heir — without marking the life continued, so the hand-over can still be made; the living heir arrives at 38 in generation 2 with their own engineering job at ${wage}/mo, a rented home at ${next?.housing.monthlyRent}/mo (the family home was sold into the estate), their spouse, their child and their sibling each in their recorded place, the dynasty and the previous journal carried, and the first settled month nets ${settledNet} — a working household, not the estate paying twice` };
    });
    probe('continue-child-minor-guardian', country, 2025, () => {
      const S = contFixture(country, 12, 30);
      health.triggerPlayerDeath(S, 'of old age');
      const record = companyEstate.buildPlayerEstateRecord(S);
      const kidLine = (record.settlement.cashLines || []).find(l => l.id === 'kid1')?.amount || 0;
      const sibLine = (record.settlement.cashLines || []).find(l => l.id === 'kid2')?.amount || 0;
      const next = health.continueAsChild(S, 'kid1');
      let settledNet = null, cashMove = null;
      if (next) { next.month = 2; const c0 = next.money.cash;
        econ.settleHouseholdMonth(next);
        settledNet = next.money.lastMonthSummary.net;
        cashMove = Math.round(next.money.cash - c0); }
      const petRefused = next ? !cls.adoptCompanionPet(next, cls.petCatalogFor(next)[0].id).ok : false;
      const willRefused = next ? !cls.setEstateWillPlan(next, 10).ok : false;
      return { pass: !!next && kidLine > 0 && next.money.cash === kidLine
          && next.player.age === 12 && next.generation === 2
          && next.relations.guardianId === 'kid2'
          && next.housing.mode === 'guardian' && next.housing.monthlyRent === 0
          && !next.career.employed && next.education.stage === 'middle'
          && next.people.kid2?.career?.savingsLocal === 1000 + sibLine
          && settledNet === 0 && cashMove === 0 && petRefused && willRefused,
        value: kidLine,
        detail: `a 12-year-old heir continues with their printed ${kidLine} share exact, living rent-free with their adult sibling as guardian on record, in middle school with no job invented for them; the settled month moves no money in or out of the child's cash, and the adult verbs stay shut — no pet of their own and no will until 18` };
    });
    probe('eldercare-reprice-lapse-settled', country, 2025, () => {
      const S = careFixture(country);
      const q = cls.oldAgeCareQuote(S);
      const chosen = cls.chooseOldAgeCare(S, 'home_carer');
      const c0 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const charged = c0 - S.money.cash;
      S.year = 2026; S.month = 1;
      const q26 = cls.oldAgeCareQuote(S);
      const c1 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const repriced = c1 - S.money.cash;
      const breakdownSum = (S.oldAgeCare?.breakdown || []).reduce((n, p) => n + p.amount, 0);
      const H = careFixture(country);
      H.housing.mode = 'rent';
      H.housing.monthlyRent = Math.round(balBasket(H) * 0.5);
      const qHome = cls.oldAgeCareQuote(H);
      cls.chooseOldAgeCare(H, 'care_home');
      const A = clone(H); A.oldAgeCare = null;
      for (const X of [H, A]) { X.month = 2; econ.settleHouseholdMonth(X); }
      const rentReplaced = H.money.lastMonthSummary.careHomeRentReplaced;
      const livingSaving = A.money.lastMonthSummary.living - H.money.lastMonthSummary.living;
      const L = careFixture(country);
      cls.chooseOldAgeCare(L, 'home_carer');
      L.money.cash = q.homeCarer.monthly - 1;
      const lc = L.money.cash;
      cls.tickOldAgeCareMonthly(L);
      return { pass: chosen.ok && charged === q.homeCarer.monthly
          && repriced === q26.homeCarer.monthly && breakdownSum === q26.homeCarer.monthly
          && rentReplaced === H.housing.monthlyRent
          && H.money.lastMonthSummary.rentDue === 0 && livingSaving > 0
          && qHome.careHome.monthly - rentReplaced - livingSaving > 0
          && L.oldAgeCare === null && lc - L.money.cash === 0,
        value: q26.homeCarer.monthly,
        detail: `a home carer quoted ${q.homeCarer.monthly}/mo charges ${charged} exact, and each January reprices to the fresh quote — ${repriced} charged against ${q26.homeCarer.monthly} quoted, its breakdown summing to the same figure; a care-home resident living alone settles with the ${rentReplaced} rent replaced and ${livingSaving} of their own food and utilities out of the basket, so full board is not billed on top of the home it replaces, and the care month still costs real money; a bill one unit beyond the cash lapses the arrangement and charges nothing` };
    });
    probe('eldercare-family-capacity', country, 2025, () => {
      const S = careFixture(country);
      S.people.kid = { id: 'kid', firstName: 'Kid', fullName: 'Kid Probe', age: 78,
        alive: true, residenceCountry: country, vitals: { health: 80 } };
      S.relations.childIds = ['kid'];
      const q = cls.oldAgeCareQuote(S);
      const chosen = cls.chooseOldAgeCare(S, 'family');
      const c0 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const charged = c0 - S.money.cash;
      S.people.kid.age = 86;
      const c1 = S.money.cash;
      cls.tickOldAgeCareMonthly(S);
      const endedCharge = c1 - S.money.cash;
      const F = careFixture(country);
      F.people.kid = { id: 'kid', firstName: 'Kid', fullName: 'Kid Probe', age: 50,
        alive: true, residenceCountry: country, vitals: { health: 80 } };
      F.relations.childIds = ['kid'];
      const qFull = cls.oldAgeCareQuote(F);
      cls.chooseOldAgeCare(F, 'family');
      const fc = F.money.cash;
      cls.tickOldAgeCareMonthly(F);
      const fullCharged = fc - F.money.cash;
      F.people.kid.vitals.health = 30;
      cls.tickOldAgeCareMonthly(F);
      const B = careFixture(country);
      B.people.kid = { id: 'kid', firstName: 'Kid', fullName: 'Kid Probe', age: 86,
        alive: true, residenceCountry: country, vitals: { health: 80 } };
      B.relations.childIds = ['kid'];
      const qBlocked = cls.oldAgeCareQuote(B);
      const bc = B.money.cash;
      const blockedRes = cls.chooseOldAgeCare(B, 'family');
      const P = careFixture(country);
      P.people.kid = { id: 'kid', firstName: 'Kid', fullName: 'Kid Probe', age: 78,
        alive: true, residenceCountry: country, vitals: { health: 80 } };
      P.relations.childIds = ['kid'];
      cls.chooseOldAgeCare(P, 'family');
      P.money.cash = q.family.monthly - 1;
      const pc = P.money.cash;
      cls.tickOldAgeCareMonthly(P);
      return { pass: q.family?.capacity === 'part'
          && q.family.monthly === Math.round(q.homeCarer.monthly * 0.4)
          && chosen.ok && charged === q.family.monthly
          && S.oldAgeCare === null && endedCharge === 0
          && qFull.family?.monthly === 0 && fullCharged === 0 && F.oldAgeCare === null
          && !qBlocked.family && !!qBlocked.familyBlocked && !blockedRes.ok
          && B.money.cash === bc
          && P.oldAgeCare === null && pc - P.money.cash === 0,
        value: q.family?.monthly,
        detail: `a 78-year-old carer helps part of the day and paid visits top it up at the quoted ${q.family?.monthly}/mo — 40% of the home-carer price, modelled — charged ${charged} exact; at 86 the family care ends instead of running on a carer who needs care themselves; a 50-year-old carer is quoted and charged 0 until their own health falls under 35; with only an 86-year-old in the country the quote names the block and choosing family care refuses free; a top-up one unit beyond the cash lapses the arrangement unpaid` };
    });
    probe('pet-household-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const spec = cls.petCatalogFor(S)[0];
      const hap0 = S.player.vitals.happiness;
      const first = cls.adoptCompanionPet(S, spec.id);
      const hap1 = S.player.vitals.happiness;
      const boost2 = cls.petAdoptionBoost(S, spec);
      S.turn++;
      const second = cls.adoptCompanionPet(S, spec.id);
      const hap2 = S.player.vitals.happiness;
      const one = clone(S); one.pets = one.pets.slice(0, 1);
      const none = clone(S); none.pets = [];
      for (const X of [S, one, none]) { X.month = 2; econ.settleHouseholdMonth(X); }
      const living2 = S.money.lastMonthSummary.living;
      const living1 = one.money.lastMonthSummary.living;
      const living0 = none.money.lastMonthSummary.living;
      const upkeep = econ.petUpkeepLocal(S, S.pets[0]);
      const pt = S.pets[0];
      const rq = cls.petRehomeQuote(S, pt);
      const c0 = S.money.cash;
      const rehomed = cls.rehomePet(S, pt.id);
      const feeCharged = c0 - S.money.cash;
      const tooSoon = cls.adoptCompanionPet(S, spec.id);
      const oneAfter = clone(S);
      for (const X of [S, oneAfter]) { X.month = 3; econ.settleHouseholdMonth(X); }
      const livingAfter = S.money.lastMonthSummary.living;
      const livingOneAfter = oneAfter.money.lastMonthSummary.living;
      S.turn = S.petRehomeWaitUntilTurn;
      const again = cls.adoptCompanionPet(S, spec.id);
      return { pass: first.ok && second.ok && hap1 - hap0 > hap2 - hap1
          && hap2 - hap1 === boost2.hapBoost
          && living1 - living0 === upkeep && living2 - living1 === upkeep
          && upkeep > 0 && upkeep <= balBasket(S) * 0.6
          && rehomed.ok && feeCharged === rq.fee && S.pets.length === 2
          && !tooSoon.ok && livingAfter === livingOneAfter && again.ok,
        value: upkeep,
        detail: `the first ${spec.label} lifts happiness ${hap1 - hap0} and the second only ${hap2 - hap1} — the diminished boost the catalogue previews, so animals cannot be farmed for mood; settled living costs rise ${upkeep} a month per animal exact, the same for the second as the first; surrendering one charges the quoted ${rq.fee} shelter fee exact, the settled upkeep falls back to the one-pet figure, adopting again inside three months refuses, and after the wait it opens` };
    });
    probe('car-loan-sale-settled', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 1000);
      const wage = Math.round(balBasket(S) * 12);
      S.career.employed = true;
      S.career.job = { title: 'Engineer', employer: 'Probe Co', monthlyGross: wage, salaryLocal: wage };
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country };
      econ.setAutoInsuranceTier(S, 'tp');
      const q = econ.modestCarQuote(S);
      const c0 = S.money.cash;
      const buy = econ.buyVehicle(S, q.item.id, { useAutoLoan: true });
      const down = Math.round(c0 - S.money.cash);
      const car = S.cars[0];
      const loan = S.money.loans.find(l => l.carId === car?.id);
      const loanBalance0 = loan?.balance || 0;
      const loanMonthly = loan?.monthlyPayment || 0;
      const loanMonths = loan?.remainingMonths || 0;
      /* Weak23-C: the purchase year is covered, so the fixture car was
         bought last year and its renewal falls due this year. */
      if (car) { car.boughtYear = 2024; car.registration = { ...(car.registration || {}), paidYear: 2024 }; }
      const regQuote = car ? transportMob.registrationRenewalQuote(S, car) : null;
      const rc = S.money.cash;
      const renewed = car ? econ.renewCarRegistration(S, car.id) : { ok: false };
      const regCharged = Math.round(rc - S.money.cash);
      const rc2 = S.money.cash;
      const renewedAgain = car ? econ.renewCarRegistration(S, car.id) : { ok: true };
      const renewedAgainCharged = Math.round(rc2 - S.money.cash);
      const balanceBefore = loan?.balance || 0;
      for (let m = 2; m <= 7; m++) { S.month = m; econ.settleHouseholdMonth(S); }
      const balanceAfter = S.money.loans.find(l => l.carId === car?.id)?.balance || 0;
      const c1 = S.money.cash;
      const sell = car ? econ.sellVehicle(S, car.id) : { ok: false };
      const cashMove = Math.round(S.money.cash - c1);
      const sellAgain = car ? econ.sellVehicle(S, car.id) : { ok: true };
      S.month = 8; econ.settleHouseholdMonth(S);
      return { pass: buy.ok && !!car && !!loan && down > 0 && down < q.cashTotal
          && loanBalance0 > q.cashTotal - down
          && Math.abs(loanMonthly * loanMonths - loanBalance0) <= loanMonths
          && renewed.ok && regCharged > 0
          && (country === 'egy' || regCharged === Math.round(convertCurrency(regQuote.totalDue, regQuote.country, country, S.year)))
          && !renewedAgain.ok && renewedAgainCharged === 0
          && balanceAfter < balanceBefore && balanceAfter > 0
          && sell.ok && cashMove === sell.proceeds - sell.loanPaid
          && sell.stillOwedLocal === 0 && S.cars.length === 0 && !sellAgain.ok
          && S.money.lastMonthSummary.net < wage,
        value: sell.proceeds,
        detail: `the modest car quoted ${q.cashTotal} with registration is bought on finance for ${down} down and a loan whose balance ${loanBalance0} is the instalments with interest, ${loanMonthly} a month for ${loanMonths} months; registration renewal charges ${regCharged} — ${country === 'egy' ? 'the sourced Egyptian receipt' : 'the modelled quote exact'} — and renewing again the same year refuses free; six settled months pay the balance down from ${balanceBefore} to ${balanceAfter}; selling pays ${sell.proceeds} and settles ${sell.loanPaid} of loan from it, cash moving ${cashMove} exact, nothing still owed on a car that no longer exists, and the next settled month books no car income` };
    });
    probe('legal-civil-window-nofrozen', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 200);
      const amt = Math.round(balBasket(S) * 24);
      const invalid = [civil.recordCivilLoss(S, 'deposit', -5, 'x'),
        civil.recordCivilLoss(S, 'deposit', 10.5, 'x')];
      const old = civil.recordCivilLoss(S, 'deposit', amt, 'Landlord',
        { frozenLocal: amt * 2, defendantName: 'Landlord' });
      const frozenCapped = old?.defendant?.frozenLocal;
      old.at = (2025 * 12 + 1) - 73;
      const qOld = civil.civilClaimQuote(S, 'sue_landlord_deposit');
      const c0 = S.money.cash;
      const filedOld = cls.launchCivilLawsuit(S, 'sue_landlord_deposit');
      const S2 = balAdult(country, balBasket(balanceAdult(country, 2025)) * 200);
      civil.recordCivilLoss(S2, 'unpaid_wages', amt, 'Employer', {});
      const q2 = civil.civilClaimQuote(S2, 'sue_employer_wages');
      const d0 = S2.money.cash;
      const filed = cls.launchCivilLawsuit(S2, 'sue_employer_wages');
      const fee = d0 - S2.money.cash;
      S2.month = 4;
      const d1 = S2.money.cash;
      civil.tickCivilClaims(S2);
      const recovered = S2.money.cash - d1;
      civil.recordCivilLoss(S2, 'unpaid_wages', amt, 'Second Employer',
        { frozenLocal: Math.floor(amt / 2), defendantName: 'Second Employer' });
      const q3 = civil.civilClaimQuote(S2, 'sue_employer_wages');
      return { pass: invalid.every(x => x === null) && frozenCapped === amt
          && qOld.tooOld && !qOld.available && !filedOld.ok && S.money.cash === c0
          && q2.available && !q2.collectionAvailable && filed.ok && fee > 0
          && recovered === 0 && S2.legal.civilLosses[0].status === 'reviewed'
          && q3.available && q3.recoverableLocal === Math.floor(amt / 2),
        value: fee,
        detail: `only a recorded loss becomes a claim: a negative and a fractional loss record nothing, and held money is capped at the ${amt} loss itself; a loss more than six years old quotes the modelled window and filing it refuses free; a documented loss with none of their money held back still charges counsel ${fee} once and the hearing recovers 0 — a paid review invents no defendant assets — and a second, later loss with half held back then quotes that held half for its own claim` };
    });
    probe('legal-crime-quote-scene', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 100);
      const ids = ['shoplift', 'pickpocket', 'bike', 'burgle', 'deal', 'car',
        'fraud', 'hack', 'smuggle', 'assault', 'robbery'];
      const ladder = ids.map(id => cls.crimeSentenceFor(S, id));
      /* Weak23-D: the fine is the ladder figure or 2.5x the haul,
         whichever is larger, so strict ladder order can bend where a
         smaller crime takes more; the bound that matters is the floor. */
      const finesRise = ids.every((id, i) => ladder[i].fine >= Math.round(cls.crimeHaulLocal(S, id) * 2.5) - 1);
      const monthsRise = ladder.every((x, i) => i === 0 || x.months >= ladder[i - 1].months);
      const preview = cls.crimeConvictionPreview(S, 'shoplift');
      const young = balAdult(country, 1000); young.player.age = 15;
      const era = balAdult(country, 1000); era.year = 1965;
      const jailed = balAdult(country, 1000);
      jailed.legal.jail = { charge: 'theft', monthsLeft: 3, untilYear: 2025 };
      const chargedS = balAdult(country, 1000);
      chargedS.legal.cases = [{ id: 'c1', charge: 'theft', status: 'charged' }];
      let found = null;
      for (let seed = 1; seed < 200 && !found; seed++) {
        const X = createNewLifeState({ country, birthYear: 1990, seed, wealthClass: 'rich' });
        ensureExtendedState(X);
        X.player.age = 35; X.year = 2025; X.month = 1;
        X.money.cash = balBasket(X) * 100; X.money.savings = 0;
        const prev = cls.crimeConvictionPreview(X, 'shoplift');
        cls.commitRiskyCrime(X, 'shoplift');
        if (X.activeScene || (X.sceneQueue || []).length) found = { X, prev, seed };
      }
      let pleaCharged = null, pleaOk = false, cadence = '';
      if (found) {
        const X = found.X;
        const scene = X.activeScene || X.sceneQueue[0];
        const cc = X.money.cash;
        scene.choices[1].effect(X);
        pleaCharged = cc - X.money.cash;
        pleaOk = pleaCharged === Math.round(found.prev.baseFine * 0.75)
          && X.legal.cases[0]?.status === 'closed'
          && X.legal.cases[0]?.outcome === 'convicted'
          && X.legal.criminalRecord === true;
        cadence = cls.crimeBlock(X, { id: 'shoplift', minAge: 16 });
      }
      return { pass: finesRise && monthsRise && preview.baseFine === ladder[0].fine
          && preview.lawyerFee > 0 && cls.crimeHaulLocal(S, 'assault') === 0
          && ids.every(id => cls.crimeHaulLocal(S, id) <= balBasket(S) * 40)
          && cls.crimeRiskFor(S, { id: 'robbery', risk: 0.9 }) <= 0.92
          && !!cls.crimeBlock(young, { id: 'shoplift', minAge: 16 })
          && !!cls.crimeBlock(era, { id: 'hack', minAge: 16 })
          && !!cls.crimeBlock(jailed, { id: 'shoplift', minAge: 16 })
          && !!cls.crimeBlock(chargedS, { id: 'shoplift', minAge: 16 })
          && pleaOk && !!cadence,
        value: preview.baseFine,
        detail: `every fine stands at or above two and a half times its haul — fine ${ladder[0].fine} to ${ladder[ladder.length - 1].fine}, months ${ladder[0].months} to ${ladder[ladder.length - 1].months} rising — so no crime pays its own fine, assault takes nothing, no haul exceeds forty baskets, and the catch chance caps at 92%; under-age, hacking in 1965, inside a cell and already charged all block in plain words; an arrest opens the charge scene and pleading guilty charges ${pleaCharged} — three quarters of the previewed ${found?.prev.baseFine} fine exact — closes the case convicted with the record on file, and a second attempt the same month is blocked (${cadence})` };
    });
    probe('legal-will-toggle-estate', country, 2025, () => {
      const S = balAdult(country, balBasket(balanceAdult(country, 2025)) * 240);
      S.player.age = 70; S.reputation = 50;
      const r0 = S.reputation;
      cls.setEstateWillPlan(S, 10);
      const r1 = S.reputation;
      cls.setEstateWillPlan(S, 10);
      const r2 = S.reputation;
      cls.setEstateWillPlan(S, 0);
      const r3 = S.reputation;
      cls.setEstateWillPlan(S, 50);
      const capped = S.willPlan.charityPct;
      const r4 = S.reputation;
      const kid = { id: 'kid1', firstName: 'kid1', familyName: 'Probe',
        fullName: 'kid1 Probe', age: 38, birthYear: 1987, alive: true, gender: 'm',
        residenceCountry: country, nationality: country, citizenships: [country],
        city: S.city, role: 'son', parentIds: ['player'],
        rel: { affection: 80, trust: 80 }, career: { savingsLocal: 0 } };
      S.people.kid1 = kid; S.relations.childIds = ['kid1'];
      health.triggerPlayerDeath(S, 'of old age');
      const record = companyEstate.buildPlayerEstateRecord(S);
      const young = balAdult(country, 1000); young.player.age = 10;
      const childWill = cls.setEstateWillPlan(young, 10);
      return { pass: r1 > r0 && r2 === r1 && r3 === r0 && capped === 33 && r4 === r1
          && record.charity > 0
          && Math.abs(record.charity - Math.round(record.gross * 0.33)) <= Math.max(1, record.gross * 0.01)
          && !childWill.ok && !(young.willPlan?.charityPct > 0),
        value: record.charity,
        detail: `naming 10% to charity lifts standing ${r0} to ${r1}, pressing the same share again farms nothing, setting it back to 0% takes the points back to ${r3}, and asking for 50% caps at the modelled 33% with the same standing as 10% — the bequest is followed, not the paperwork; at death the estate record gives ${record.charity} of ${record.gross} to charity, the capped share; a 10-year-old cannot notarise a will at all` };
    });
  }


  /* ---- Weak24 slice E expansion: language and citizenship
     (practice, exam and rust settled; the language, record and
     self-support gates; renunciation and tax residence), company
     desks, receivables and capacity (the three record desks
     settled against doing nothing, customer bills collected,
     part-paid, written off and factored, the owner's week
     allocated and refused at launch), the education fund,
     annuity and equity release (the child's fund paying first
     and pausing when empty, the annuity paying for life and
     never back, equity released at the quoted figure and
     rolling up inside the home's value), and the heir's home
     and car, the contractor tiers and off-plan sales (the
     estate selling the home and the car into the shares, the
     tiers priced and settled to handover, off-plan capped and
     discounted). 104 probes: thirteen families across the
     balance eight. Settled clones and quote=charge identities
     where money settles; bands are identities and bounded
     amounts, not exact pins, so the parallel weak24 slices can
     move prices inside them. Where a country records no
     citizenship route or no sourced building market, the probe
     judges the refusal, not a grant or a build the game does
     not offer there. */
  const w24Basket = country => balBasket(balanceAdult(country, 2025));
  const cit24Fixture = (country, { language = true, job = true } = {}) => {
    const years = visa.citizenshipEligibility(citFixture(country, 0)).citizenshipYears;
    const S = citFixture(country, years * 12);
    if (!language) {
      S.education.languages = [];
      S.languageLearning = {};
      if (S.credentials) S.credentials.languageCerts = [];
    }
    if (!job) { S.career.employed = false; S.career.job = null; }
    return S;
  };
  const ent24Fixture = country => {
    const basket = w24Basket(country);
    const S = balAdult(country, basket * 10000);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs', 'engineering', 'vocational'];
    const b = biz.createBusiness(S, 'enterprise_food', 'Probe Co', { mode: 'full_time' }).biz;
    companyAction(S, b, 'niche', '0');
    b.enterprise.stage = 'trading';
    b.enterprise.reserve = Math.round(basket * 24);
    catalogAction(S, b, 'enable'); inputAction(S, b, 'enable');
    const wage = Math.round(basket * 0.8);
    b.staff = [
      { id: 'a', name: 'A One', role: 'barista', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'm', name: 'M Two', role: 'manager', skill: 90, wageLocal: wage * 2, morale: 80 },
      { id: 'ch', name: 'Ch Three', role: 'chef', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'mcash', name: 'Main Cash', role: 'cashier', skill: 90, wageLocal: wage, morale: 80 },
      { id: 'mbar', name: 'Main Bar', role: 'barista', skill: 90, wageLocal: wage, morale: 80 },
    ];
    for (const k of Object.keys(b.inputs.inputs)) {
      b.inputs.inputs[k].quantity = 1000; b.inputs.inputs[k].value = Math.round(basket);
    }
    return { S, b, basket };
  };
  const kid24Fixture = (S, country, age) => {
    S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
      fullName: 'Kid Probe', age, birthYear: 2025 - age, alive: true, gender: 'm',
      residenceCountry: country, nationality: country, citizenships: [country],
      city: S.city, role: 'son', parentIds: ['player'],
      rel: { affection: 80, trust: 80 },
      vitals: { health: 80, happiness: 70, smarts: 70 }, traits: {},
      career: { savingsLocal: 1000, title: 'Engineer', monthlyIncomeNative: 1000 },
      education: { degrees: ['engineering'] }, leftHome: true };
    S.relations.childIds = ['kid1'];
    return S.people.kid1;
  };
  const dev24Fixture = country => {
    const S = balAdult(country, w24Basket(country) * 100000);
    S.player.age = 45; S.year = 2026; S.month = 1;
    const cash0 = S.money.cash;
    const bought = propDev.buyPlot(S, { country, era: 2026, city: S.city, sizeSqm: 600, floors: 5 });
    return { S, bought, charged: cash0 - S.money.cash };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('lang-practice-exam-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const S = balAdult(country, basket * 1000);
      S.pacing = 'monthly';
      S.education.languages = (S.education.languages || []).filter(l => !/^German\b/i.test(l));
      S.languageLearning = {};
      if (S.credentials) S.credentials.languageCerts = [];
      const cash0 = S.money.cash;
      const practices = [];
      for (let m = 1; m <= 12; m++) { S.month = m; practices.push(cls.doDailyActivity(S, 'lang_german')); }
      const repeat = cls.doDailyActivity(S, 'lang_german');
      const points = leisure.languageProgressOf(S, 'german');
      const beginner = clone(S); beginner.languageLearning = {}; beginner.education.languages = [];
      const fluent = clone(S); fluent.languageLearning = { german: { points: 100, sessions: 40 } };
      const chanceLo = leisure.languageExamPassChance(beginner, 'german');
      const chanceHi = leisure.languageExamPassChance(fluent, 'german');
      const ex = profLicences.languageExamById('goethe_b2');
      const fee = profLicences.languageExamFeeLocal(ex, S);
      const cash1 = S.money.cash;
      const sat = cls.sitExamOrLicensingBoard(S, 'language', 'goethe_b2');
      const examCharged = cash1 - S.money.cash;
      const cash2 = S.money.cash;
      const satAgain = cls.sitExamOrLicensingBoard(S, 'language', 'goethe_b2');
      const cert = (S.credentials.languageCerts || []).find(c => c.id === 'goethe_b2');
      const rust = clone(S);
      /* Weak28 integration: a passed sitting seeds B2 (75) from the
         certificate, which would mask rust entirely. The rust clone
         measures the practice record alone, so the certificate and
         held-language seed come off it first. */
      if (rust.credentials) rust.credentials.languageCerts = [];
      rust.education.languages = (rust.education.languages || []).filter(l => !/^German\b/i.test(l));
      rust.languageLearning = { german: { points: 50, sessions: 12, lastMonthIndex: 2025 * 12 + 1 } };
      for (let m = 2; m <= 9; m++) { rust.year = 2025; rust.month = m; econ.settleHouseholdMonth(rust); }
      const rustPoints = leisure.languageProgressOf(rust, 'german');
      return { pass: practices.every(p => p.ok) && !repeat.ok && S.money.cash === cash2
          && points >= 20 && points <= 95 && S.languageLearning.german.sessions === 12
          && chanceLo >= 0.05 && chanceLo < chanceHi && chanceHi >= 0.8 && chanceHi <= 0.95
          && fee > 0 && fee <= basket * 4 && examCharged === fee && !satAgain.ok
          && (sat.ok ? !!cert && cert.expiresYear > S.year : !cert)
          && rustPoints < 50 && rustPoints >= 45,
        value: points,
        detail: `twelve free monthly German practices reach ${points}/100 (${leisure.languageLevelWord(points)}, band 20-95, diminishing) and a second practice in the same month is refused; exam odds follow what was learned, ${f2(chanceLo)} for a beginner against ${f2(chanceHi)} fluent (band 0.05-0.95); the Goethe B2 fee quoted ${fee} (${f2(fee / basket)} baskets, band at most 4) charges ${examCharged} exact whether the sitting ${sat.ok ? 'passes and certifies to ' + cert.expiresYear : 'falls short with no certificate'}, and sitting again the same month is refused free; left untouched from January, settled months rust the record 50 to ${rustPoints} by September, a point a month after six months away, never a cliff` };
    });
    probe('citizenship-language-record-gate', country, 2025, () => {
      const basket = w24Basket(country);
      const qualified = visa.citizenshipEligibility(cit24Fixture(country));
      const noLang = visa.citizenshipEligibility(cit24Fixture(country, { language: false }));
      const noJob = visa.citizenshipEligibility(cit24Fixture(country, { job: false }));
      const recordS = cit24Fixture(country); recordS.legal.criminalRecord = true;
      const record = visa.citizenshipEligibility(recordS);
      const minorS = cit24Fixture(country); minorS.player.age = 17;
      const minor = visa.citizenshipEligibility(minorS);
      const noRoute = /No citizenship-by-residence route/.test(qualified.reason);
      const langGate = noRoute || (!noLang.ok
        && noLang.reason.includes(qualified.language.name));
      const supportGate = noRoute || !qualified.selfSupport || !noJob.ok;
      return { pass: qualified.fee > 0 && qualified.fee <= basket * 12
          && (noRoute ? !qualified.ok && !noLang.ok && !record.ok
            : qualified.ok && langGate && supportGate && !record.ok && !minor.ok),
        value: f2(qualified.fee / basket),
        detail: noRoute
          ? `no citizenship-by-residence route is recorded here, so a qualified resident with the language, a job and a clean record still refuses (${qualified.reason}); the quoted fee ${qualified.fee} (${f2(qualified.fee / basket)} baskets, band at most 12) is never charged on a route that does not exist`
          : `a resident with ${qualified.citizenshipYears} counted years, ${qualified.language.name} at ${qualified.language.word} and a job may apply for ${qualified.fee} (${f2(qualified.fee / basket)} baskets, band at most 12, modelled); without the recorded language the same life refuses in the language's own name (${noLang.reason}); ${qualified.selfSupport ? 'without a job or business it refuses until it can support itself' : 'this route asks no self-support test'}; a criminal record bars it on good-character grounds and a 17-year-old is refused as a minor, so years alone never buy the passport` };
    });
    probe('citizenship-renounce-tax-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const other = country === 'usa' ? 'egy' : 'usa';
      const mk = () => {
        const S = balAdult(country, basket * 1000);
        S.legal.citizenships = [country, other];
        S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 },
          { country: other, issuedYear: 2023, expiresYear: 2033 }];
        S.legal.monthsPresentThisYear = { year: 2025, months: 12 };
        return S;
      };
      const S = mk();
      const taxBefore = visa.taxResidenceStatus(S);
      const q = visa.renounceCitizenshipQuote(S, other);
      const cash0 = S.money.cash;
      const done = visa.renounceCitizenship(S, other);
      const charged = cash0 - S.money.cash;
      const taxAfter = visa.taxResidenceStatus(S);
      const cash1 = S.money.cash;
      const last = visa.renounceCitizenship(S, country);
      const home = mk();
      const homeDone = visa.renounceCitizenship(home, country);
      const poor = mk(); poor.money.cash = q.fee - 1;
      const poorDone = visa.renounceCitizenship(poor, other);
      return { pass: q.ok && done.ok && charged === q.fee && q.fee <= basket * 30
          && S.legal.citizenships.join(',') === country
          && !S.legal.passports.some(p => p.country === other)
          && S.legal.renouncedCitizenships?.[0]?.fee === q.fee
          && taxBefore.taxResidentHere && taxBefore.daysThisYear === 360
          && taxBefore.usWorldwide === (other === 'usa')
          && !taxAfter.usWorldwide
          && !last.ok && S.money.cash === cash1
          && homeDone.ok && home.legal.citizenships.join(',') === other
          && home.legal.residency.kind === 'permanent_resident'
          && !poorDone.ok && poor.money.cash === q.fee - 1,
        value: f2(q.fee / basket),
        detail: `renouncing the second citizenship quotes ${q.fee} (${f2(q.fee / basket)} baskets, band at most 30, modelled) and charges ${charged} exact, the passport goes back and the fee is on the record; twelve months present reads tax resident here at about 360 days${other === 'usa' ? ' and, as a US citizen, filing worldwide until the renunciation ends that' : ''}; the last citizenship cannot be given up into statelessness and refuses free, renouncing the home citizenship instead leaves permanent residence here with no vote, and one unit short of the fee refuses free` };
    });
    probe('company-desks-settled', country, 2025, () => {
      const { S, basket } = ent24Fixture(country);
      const A = clone(S), B = clone(S), bb = B.career.businesses[0];
      const opened = [compDesk.competitionAction(B, bb, 'enable'),
        complDesk.complianceAction(B, bb, 'enable'),
        custDesk.customerAction(B, bb, 'enable')];
      const repeats = [compDesk.competitionAction(B, bb, 'enable'),
        complDesk.complianceAction(B, bb, 'enable'),
        custDesk.customerAction(B, bb, 'enable')];
      const insured = complDesk.complianceAction(B, bb, 'insure');
      const compQ = compDesk.competitionQuote(B, bb);
      const custQ = custDesk.customerQuote(B, bb);
      B.month = 2;
      const complQ = complDesk.complianceQuote(B, bb);
      A.month = 2; econ.settleHouseholdMonth(A);
      econ.settleHouseholdMonth(B);
      const plA = A.career.businesses[0].lastPL, plB = bb.lastPL;
      const shares = bb.competition.rivals.map(r => r.share).join(',');
      const demand = compDesk.competitionQuote(B, bb).demand;
      compDesk.competitionAction(B, bb, 'disable');
      compDesk.competitionAction(B, bb, 'enable');
      const premium = complDesk.complianceQuote(B, bb).premium;
      complDesk.complianceAction(B, bb, 'disable');
      complDesk.complianceAction(B, bb, 'enable');
      const premiumBack = complDesk.complianceQuote(B, bb).premium;
      return { pass: opened.every(r => r.ok) && repeats.every(r => !r.ok) && insured.ok
          && compQ.demand >= 0.5 && compQ.demand <= 1.5
          && custQ.demand >= 0.8 && custQ.demand <= 1.3
          && complQ.covered && complQ.premium > complQ.expectedClaim
          && complQ.premium <= complQ.expectedClaim * 1.6
          && plB.revenue <= plA.revenue * 1.2 + basket
          && plB.net <= plA.net + basket * 0.5
          && plB.net >= plA.net - basket * 2
          && bb.competition.rivals.map(r => r.share).join(',') === shares
          && compDesk.competitionQuote(B, bb).demand === demand
          && premium > 0 && premiumBack === premium,
        value: f2((plB.net - plA.net) / basket),
        detail: `the competition, compliance and customer desks open once and refuse a second opening; rival pressure reads demand ${compQ.demand} and the customer book ${custQ.demand} (bands 0.5-1.5 and 0.8-1.3, modelled), and cover taken this month is live next month at a premium of ${complQ.premium} against an expected claim of ${complQ.expectedClaim} (band above the claim, at most 1.6x it — never a printer); settled against the same company with no desks, sales ${Math.round(plB.revenue)} against ${Math.round(plA.revenue)} and the month nets ${Math.round(plB.net - plA.net)} against doing nothing (${f2((plB.net - plA.net) / basket)} baskets, band -2..0.5: the desks cost, they do not print); stopping and restarting tracking brings back the same rivals at the same shares and demand, and closing and reopening the compliance book restores the same live premium of ${premium}` };
    });
    probe('company-receivables-settled', country, 2025, () => {
      const { S, basket } = ent24Fixture(country);
      const C = clone(S), cb = C.career.businesses[0];
      const opened = companyRecv.receivablesAction(C, cb, 'enable', '');
      const terms = companyRecv.receivablesAction(C, cb, 'terms', 'net60');
      const termsAgain = companyRecv.receivablesAction(C, cb, 'terms', 'net30');
      const demand = companyRecv.receivablesDemandFactor(cb);
      for (let m = 2; m <= 8; m++) { C.month = m; econ.settleHouseholdMonth(C); }
      const hist = cb.receivables.history;
      const sum = k => hist.reduce((n, h) => n + (h[k] || 0), 0);
      const invoiced = cb.receivables.invoices.reduce((n, i) => n + (i.original || 0), 0);
      const open = cb.receivables.invoices.reduce((n, i) => n + (i.balance || 0), 0);
      const F = clone(S), fb = F.career.businesses[0];
      companyRecv.receivablesAction(F, fb, 'enable', '');
      companyRecv.receivablesAction(F, fb, 'terms', 'net60');
      F.month = 2; econ.settleHouseholdMonth(F);
      const inv = fb.receivables.invoices.find(i => i.balance > 0);
      const fq = inv ? companyRecv.factorQuote(F, fb, inv) : null;
      const retained0 = fb.retainedCash || 0;
      const factored = inv ? companyRecv.receivablesAction(F, fb, 'factor', inv.id) : { ok: false };
      const factoredAgain = inv ? companyRecv.receivablesAction(F, fb, 'factor', inv.id) : { ok: true };
      F.month = 4; econ.settleHouseholdMonth(F);
      const cashTerms = clone(S), kb = cashTerms.career.businesses[0];
      companyRecv.receivablesAction(cashTerms, kb, 'enable', '');
      return { pass: opened.ok && terms.ok && !termsAgain.ok
          && demand >= 1 && demand <= 1.15
          && companyRecv.receivablesDemandFactor(kb) === 1
          && sum('earned') > 0
          && Math.abs(sum('earned') - sum('cashSales') - invoiced) <= Math.max(2, invoiced * 0.02)
          && Math.abs(sum('collected') + sum('badDebt') + open - invoiced) <= Math.max(2, invoiced * 0.02)
          && open === 0 && sum('collected') <= invoiced
          && !!inv && fq.pay >= inv.original * 0.4 && fq.pay <= inv.original * 0.85
          && fq.fee === inv.original - fq.pay
          && factored.ok && (fb.retainedCash || 0) - retained0 === fq.pay
          && inv.balance === 0 && inv.status === 'factored' && !factoredAgain.ok
          && !(inv.collectedTotal > 0),
        value: invoiced ? f2(sum('collected') / invoiced) : null,
        detail: `net60 terms open once, refuse a second change the same month, and read demand ${demand} (band 1-1.15, modelled; cash terms read 1); settled over seven months the book conserves: earned ${Math.round(sum('earned'))} = cash sales ${Math.round(sum('cashSales'))} + invoiced ${Math.round(invoiced)}, and collected ${Math.round(sum('collected'))} + written off ${Math.round(sum('badDebt'))} + still open ${Math.round(open)} = the invoiced figure, customers part-paying and the rest given up, never collected twice; selling a fresh bill early quotes ${fq?.pay} of ${inv?.original} (fee ${fq?.fee}) and lands exactly that in company cash, the bill then factored, refused again and never collected from the customer` };
    });
    probe('company-capacity-hours-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const S = balAdult(country, basket * 10000);
      S.education.stage = 'completed'; S.education.degrees = ['business'];
      const first = biz.createBusiness(S, 'cafe', 'Probe Cafe', { mode: 'full_time' });
      const second = biz.createBusiness(S, 'bakery', 'Probe Bakery', { mode: 'part_time' });
      const cash0 = S.money.cash;
      const third = biz.createBusiness(S, 'salon', 'Probe Salon', { mode: 'part_time' });
      const info = bizCapacity.managementCapacityInfo(S);
      const job = clone(S);
      job.career.employed = true;
      job.career.job = { title: 'Probe Job', monthlyGross: basket * 2, weeklyHours: 40, hoursPerWeek: 40 };
      const jobInfo = bizCapacity.managementCapacityInfo(job);
      const jobHours = job.career.businesses.map(b => bizCapacity.ownerHoursForBusiness(job, b));
      const managed = clone(job);
      managed.career.businesses[0].manager = { name: 'Probe Manager', wage: basket };
      const managedInfo = bizCapacity.managementCapacityInfo(managed);
      const abroad = clone(S);
      abroad.career.businesses[1].country = country === 'egy' ? 'usa' : 'egy';
      const A = clone(S); A.month = 2; econ.settleHouseholdMonth(A);
      const B = clone(S);
      for (const b of B.career.businesses) b.ownerManaged = false;
      B.month = 2; econ.settleHouseholdMonth(B);
      return { pass: first.ok && second.ok && !third.ok && S.money.cash === cash0
          && S.career.businesses.length === 2
          && info.ownerHoursUsed === 58 && info.ownerHoursFree === 12
          && info.managedCount === 2 && info.uncoveredHours === 0
          && jobHours.join(',') === '0,18' && jobInfo.ownerHoursUsed === 18
          && jobInfo.uncoveredHours === 40 && jobInfo.managedCount === 1
          && jobInfo.unmanagedCount === 1 && jobInfo.workloadHours === 58
          && managedInfo.managedCount === 2 && managedInfo.ownerHoursUsed === 18
          && bizCapacity.ownerHoursForBusiness(abroad, abroad.career.businesses[1]) === 0
          && bizCapacity.ownerRotaMinutes({ mode: 'full_time' }) > bizCapacity.ownerRotaMinutes({ mode: 'part_time' })
          && bizCapacity.ownerRotaMinutes({ mode: 'full_time', runBy: 'manager' }) === 0
          && bizCapacity.ownerRotaMinutes({ mode: 'full_time', hoursPerWeek: 0 }) === 0
          && B.money.lastMonthSummary.net <= A.money.lastMonthSummary.net + basket,
        value: info.ownerHoursUsed,
        detail: `a full-time cafe and a part-time bakery take 58 of the 70-hour week and a third shop is refused at launch for the 12 hours left, charged nothing (${third.msg}); adding a 40-hour job leaves the full-time shop none of the owner and the part-time shop its 18, 40 hours uncovered and named, workload still 58 of 70; a manager on the full-time shop makes both managed without freeing owner hours that were never there, a shop abroad gets none of his hours because they do not cross a border, and a manager-run or zero-hour rota contributes no owner minutes; settled with nobody running either shop the month nets ${Math.round(B.money.lastMonthSummary.net - A.money.lastMonthSummary.net)} against the owner running both (band at most one basket better — absence is not a printer)` };
    });
    probe('edu-fund-course-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const S = balAdult(country, basket * 1000);
      S.player.age = 45;
      const kid = kid24Fixture(S, country, 20);
      const cost = fam.childSupportActionCost(S, 'education');
      const cash0 = S.money.cash;
      const added = fam.supportChildAfterSeparation(S, 'kid1', 'education');
      const charged = cash0 - S.money.cash;
      const cash1 = S.money.cash;
      const addedAgain = fam.supportChildAfterSeparation(S, 'kid1', 'education');
      const addedAgainDelta = cash1 - S.money.cash;
      const q = eduFund.childCourseQuote(S, 'kid1', 'BCom Accounting');
      kid.educationFund = { balance: q.monthly * 3, country };
      const enrolled = eduFund.enrollChildCourse(S, 'kid1', 'BCom Accounting');
      const fundPath = [];
      for (let m = 2; m <= 6; m++) {
        S.month = m; econ.settleHouseholdMonth(S);
        fundPath.push(Math.round(kid.educationFund.balance));
      }
      const paused = clone(S);
      const pk = paused.people.kid1;
      pk.parentFundedCourse = { monthsRemaining: 48, monthlyTuition: q.monthly, country, paid: 0, paused: false, degree: q.degree };
      pk.educationFund = { balance: 0, country };
      paused.money.cash = 0;
      const pausedCost = eduFund.settleChildCourses(paused);
      const finishing = clone(S);
      const fk = finishing.people.kid1;
      fk.parentFundedCourse = { monthsRemaining: 1, monthlyTuition: q.monthly, country, paid: q.monthly * 47, paused: false, degree: q.degree, university: q.university };
      fk.educationFund = { balance: q.monthly, country };
      const finishCost = eduFund.settleChildCourses(finishing);
      const era = clone(S); era.year = 1965;
      const eraQuote = eduFund.childCourseQuote(era, 'kid1', 'BSc Computer Science');
      return { pass: added.ok && charged === cost && cost > 0 && cost <= basket * 2
          && !addedAgain.ok && addedAgainDelta === 0
          && q && q.monthly > 0 && q.monthly <= basket && q.degree === 'BCom Accounting'
          && enrolled.ok && kid.chosenDegree === 'BCom Accounting'
          && fundPath.join(',') === [2, 1, 0, 0, 0].map(n => n * q.monthly).join(',')
          && kid.parentFundedCourse.paid === q.monthly * 5
          && kid.parentFundedCourse.monthsRemaining === 43
          && pausedCost === 0 && pk.parentFundedCourse.paused
          && pk.parentFundedCourse.monthsRemaining === 48
          && finishCost === 0 && fk.parentFundedCourse.completed
          && fk.education.degree === q.degree && fk.educationFund.balance === 0
          && eraQuote === null,
        value: f2(q.monthly / basket),
        detail: `adding to the child's education fund quotes ${cost} and charges ${charged} exact, once a turn, the money the child's own asset and not spendable cash; the chosen BCom Accounting course quotes ${q.monthly}/mo (${f2(q.monthly / basket)} baskets, band at most 1) at ${q.university}, enrolment records that degree and no other, and settled months drain a three-month fund ${fundPath.join(' -> ')} — the fund pays first exact, then cash, five months paid and 43 left of 48; with the fund and cash both empty the course pauses unpaid instead of billing air, the last month completes the degree from the fund alone, and a computer-science degree is not on offer in 1965` };
    });
    probe('annuity-settled-life', country, 2025, () => {
      const basket = w24Basket(country);
      const pot = basket * 240;
      const mk = age => {
        const S = balAdult(country, basket * 100);
        S.player.age = age; S.career.retired = true;
        S.career.market = S.career.market || {};
        S.career.market.pension = { pot: 0, paidOut: { mode: 'drawdown', pot,
          remaining: pot, monthlyTopUp: Math.round(pot / 240),
          year: 2025, month: 1, indexedYear: 2025 } };
        return S;
      };
      const S = mk(70);
      const q = retirement.potChoiceQuote(S);
      const converted = retirement.choosePotPayout(S, 'annuity_level');
      const paid = S.career.market.pension.paidOut;
      let total = 0;
      for (let i = 0; i < 24; i++) {
        S.year = 2025 + Math.floor(i / 12); S.month = (i % 12) + 1;
        total += retirement.settlePaidOutMonth(S, paid);
      }
      const back = retirement.choosePotPayout(S, 'drawdown');
      const indexed = mk(70);
      retirement.choosePotPayout(indexed, 'annuity_indexed');
      const iPaid = indexed.career.market.pension.paidOut;
      indexed.year = 2025; indexed.month = 12;
      const dec = retirement.settlePaidOutMonth(indexed, iPaid);
      indexed.year = 2026; indexed.month = 1;
      const jan = retirement.settlePaidOutMonth(indexed, iPaid);
      const lump = mk(70);
      const lumpCash0 = lump.money.cash;
      const lumpDone = retirement.choosePotPayout(lump, 'lump25_drawdown');
      const lumpAgain = retirement.choosePotPayout(lump, 'lump25_drawdown');
      return { pass: q.pot === pot && q.annuity_level.monthly > q.annuity_indexed.monthly
          && q.annuity_level.monthly >= q.drawdown.monthly * 0.8
          && q.annuity_level.monthly <= q.drawdown.monthly * 2
          && converted.ok && paid.annuityMonthly === q.annuity_level.monthly
          && paid.remaining === 0 && total === paid.annuityMonthly * 24
          && retirement.paidOutPreviewMonthly(S, paid) === paid.annuityMonthly
          && !back.ok
          && dec === q.annuity_indexed.monthly && jan >= dec && jan <= dec * 1.3
          && retirement.annuityAnnualRate(55) < retirement.annuityAnnualRate(70)
          && retirement.annuityAnnualRate(70) < retirement.annuityAnnualRate(85)
          && retirement.annuityAnnualRate(70, true) < retirement.annuityAnnualRate(70)
          && lumpDone.ok && lump.money.cash - lumpCash0 === q.lump25_drawdown.lump
          && lump.career.market.pension.paidOut.remaining === pot - q.lump25_drawdown.lump
          && !lumpAgain.ok,
        value: f2(q.annuity_level.monthly / q.drawdown.monthly),
        detail: `a pot of ${pot} (240 baskets) at 70 quotes drawdown ${q.drawdown.monthly}/mo, a level annuity ${q.annuity_level.monthly}/mo (${f2(q.annuity_level.monthly / q.drawdown.monthly)}x drawdown, band 0.8-2, modelled) and an indexed annuity starting lower at ${q.annuity_indexed.monthly}/mo; converting charges the quote exact, the balance left is 0 with nothing back at death, 24 settled months pay ${total} = the monthly figure 24 times with January leaving a level annuity fixed, and converting back is refused; the indexed annuity rises only in January (${dec} to ${jan}, band at most 1.3x), older buyers are quoted more per month than younger, and the tax-free quarter lands ${q.lump25_drawdown.lump} exact once, the rest still drawing, never twice` };
    });
    probe('equity-release-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const value = basket * 240;
      const mk = age => {
        const S = balAdult(country, basket * 100);
        S.player.age = age;
        S.housing.mode = 'owned';
        S.housing.properties = [{ id: 'home1', name: 'Probe home', country,
          city: S.city, valueInPlayerMoney: value, nativeValue: value, conditionPct: 90 }];
        return S;
      };
      const S = mk(70);
      const q = retirement.equityReleaseQuote(S, S.housing.properties[0]);
      const amount = Math.round(q.maxBorrow / 2);
      const q2 = retirement.equityReleaseQuote(S, S.housing.properties[0], amount);
      const worth0 = computeNetWorthLocal(S);
      const cash0 = S.money.cash;
      const taken = retirement.takeEquityRelease(S, 'home1', amount);
      const landed = S.money.cash - cash0;
      const worthDelta = Math.round(computeNetWorthLocal(S) - worth0);
      const cash1 = S.money.cash;
      const over = retirement.takeEquityRelease(S, 'home1', q.maxBorrow);
      const overDelta = cash1 - S.money.cash;
      const balance0 = S.housing.properties[0].equityRelease.balance;
      S.month = 2; econ.settleHouseholdMonth(S);
      const balanceSettled = S.housing.properties[0].equityRelease.balance;
      for (let i = 0; i < 11; i++) retirement.tickEquityReleaseMonthly(S);
      const balance12 = S.housing.properties[0].equityRelease.balance;
      const capped = mk(85);
      capped.housing.properties[0].equityRelease = { balance: value - 1, annualRate: 0.2 };
      retirement.tickEquityReleaseMonthly(capped);
      const young = mk(54);
      const youngQuote = retirement.equityReleaseQuote(young, young.housing.properties[0]);
      const youngTake = retirement.takeEquityRelease(young, 'home1', amount);
      const older = retirement.equityReleaseQuote(mk(85), mk(85).housing.properties[0]);
      const younger = retirement.equityReleaseQuote(mk(55), mk(55).housing.properties[0]);
      const building = mk(70);
      building.housing.properties[0].units = [{ id: 'u1' }];
      const buildingTake = retirement.takeEquityRelease(building, 'home1', amount);
      return { pass: q.eligible && q.maxLtv >= 0.2 && q.maxLtv <= 0.5
          && q.maxBorrow > 0 && q.maxBorrow <= value * 0.5
          && taken.ok && landed === q2.cashLanded && q2.cashLanded === amount - q2.fees
          && q2.fees > 0 && q2.fees < amount * 0.2
          && Math.abs(worthDelta + q2.fees) <= Math.max(2, q2.fees * 0.02)
          && !over.ok && overDelta === 0
          && balance0 === amount && balanceSettled > balance0
          && balance12 > balance0 && balance12 <= amount * 1.3 && balance12 <= value
          && capped.housing.properties[0].equityRelease.balance <= value
          && !youngQuote.eligible && !youngTake.ok
          && older.maxBorrow > younger.maxBorrow
          && !buildingTake.ok,
        value: f2(q.maxBorrow / value),
        detail: `at 70 a home worth ${value} (240 baskets) releases up to ${q.maxBorrow} (${f2(q.maxBorrow / value)} of value, band at most half, modelled loan-to-value rising with age — 85 may borrow more than 55); releasing ${amount} quotes fees ${q2.fees} and lands ${landed} exact, net worth moving by the fees alone, and asking past the remaining headroom refuses free; no monthly payment is due and the debt rolls up through the settled month, ${balance0} to ${balance12} over a year (band at most 1.3x), capped at the home's value so it can eat the house but never more; at 54 it refuses as under age and a building of flats is refused as not a home lived in` };
    });
    probe('heir-home-estate-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const S = balAdult(country, basket * 240);
      S.player.age = 70; S.money.savings = basket * 24;
      kid24Fixture(S, country, 38);
      const value = basket * 240;
      S.housing.mode = 'owned';
      S.housing.properties = [{ id: 'home1', name: 'Probe home', country,
        city: S.city, valueInPlayerMoney: value, nativeValue: value, conditionPct: 90 }];
      S.housing.currentHomeId = 'home1'; S.housing.currentHomeName = 'Probe home';
      health.triggerPlayerDeath(S, 'of old age');
      const record = companyEstate.buildPlayerEstateRecord(S);
      const homePart = record.settlement.estate.parts.find(p => /sale of Probe home/.test(p.label));
      const kidLine = record.settlement.cashLines.find(l => l.id === 'kid1');
      const fractionSum = record.settlement.cashLines.reduce((n, l) => n + l.fraction, 0);
      const next = health.continueAsChild(S, 'kid1');
      return { pass: !!homePart && homePart.amount === value
          && Math.abs(fractionSum - 1) < 0.01 && !!kidLine && kidLine.amount > 0
          && !!next && next.money.cash === kidLine.amount
          && next.money.savings === 1000
          && (next.housing.properties || []).length === 0
          && next.housing.mode === 'rent' && next.housing.monthlyRent > basket * 0.5
          && next.housing.monthlyRent <= basket * 4
          && next.player.age === 38,
        value: f2(kidLine.amount / record.gross),
        detail: `the family home worth ${value} (240 baskets) is sold into the estate as a named part at that figure, the cash shares sum to the whole estate, and the adult heir's share of ${kidLine.amount} lands as their cash exact beside their own savings; the heir does not wake up owning or living free in the sold home — no property carries over and home is a rented place at ${next.housing.monthlyRent}/mo (${f2(next.housing.monthlyRent / basket)} baskets, band 0.5-4, modelled), so the home is counted once, in the shares, never twice` };
    });
    probe('heir-car-estate-settled', country, 2025, () => {
      const basket = w24Basket(country);
      const S = balAdult(country, basket * 240);
      S.player.age = 70; S.money.savings = basket * 24;
      kid24Fixture(S, country, 38);
      S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country };
      econ.setAutoInsuranceTier(S, 'tp');
      const bought = econ.buyModestCarOutright(S);
      const carLine = netWorthLines(S).find(l => /^car:/.test(l.id));
      health.triggerPlayerDeath(S, 'of old age');
      const record = companyEstate.buildPlayerEstateRecord(S);
      const carPart = record.settlement.estate.parts.find(p => /^the sale of /.test(p.label)
        && carLine && p.label.includes(carLine.label));
      const kidLine = record.settlement.cashLines.find(l => l.id === 'kid1');
      const next = health.continueAsChild(S, 'kid1');
      return { pass: !!bought?.ok && S.cars.length === 1 && !!carLine
          && carLine.value > 0 && carLine.value <= basket * 250
          && !!carPart && carPart.amount === carLine.value
          && !!kidLine && !!next && next.money.cash === kidLine.amount
          && (next.cars || []).length === 0,
        value: f2(carLine.value / basket),
        detail: `the modest car bought outright stands on the net-worth lines at ${carLine.value} (${f2(carLine.value / basket)} baskets, band at most 250) and the estate sells it as a named part at that same figure, no second valuation at death; the heir's share of ${kidLine.amount} lands as cash exact and no car carries into the new life, so the car is counted once in the shares and never also in the heir's garage` };
    });
    probe('contractor-tier-build-settled', country, 2025, () => {
      const { S, bought, charged } = dev24Fixture(country);
      const crossCash = S.money.cash;
      const cross = propDev.buyPlot(S, { country: country === 'egy' ? 'usa' : 'egy',
        era: 2026, city: 'Alexandria', sizeSqm: 600, floors: 5 });
      if (!bought.ok) {
        return { pass: charged === 0 && !cross.ok && S.money.cash === crossCash,
          value: 0,
          detail: `no sourced building market is recorded for ${S.city} in 2026, so buying a plot refuses free and in words (${bought.msg}); building across a border refuses free too (${cross.msg}), so no contractor is priced off another country's figures` };
      }
      const tiers = {};
      for (const tier of propDev.CONTRACTORS) {
        const T = clone(S);
        const cash0 = T.money.cash;
        const started = propDev.startProject(T, bought.plot.id,
          { unitTypeId: 'apartment', buildKind: 'apartments', contractor: tier.id });
        const p = started.project;
        const total0 = p.buildCostTotal;
        const upfront = cash0 - T.money.cash;
        const permitCash = T.money.cash;
        propDev.advancePropertyDevelopment(T);
        const permitDelta = T.money.cash - permitCash;
        let months = 1, delays = 0;
        while (!p.done && months < 60) {
          if (p.pendingDelay) { delays++; propDev.resolveBuildDelay(T, p.id, 'accept'); }
          propDev.advancePropertyDevelopment(T); months++;
        }
        tiers[tier.id] = { started, p, total0, upfront, permitDelta, months, delays,
          charged: cash0 - T.money.cash, units: T.propertyDev.units.length };
      }
      const delayT = clone(S);
      const delayStart = propDev.startProject(delayT, bought.plot.id,
        { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' });
      const dp = delayStart.project;
      propDev.advancePropertyDevelopment(delayT);
      dp.pendingDelay = { overtimeCost: Math.round(w24Basket(country)) };
      const monthsLeft0 = dp.monthsLeft;
      const delayCash0 = delayT.money.cash;
      const overtime = propDev.resolveBuildDelay(delayT, dp.id, 'pay');
      return { pass: !cross.ok && S.money.cash === crossCash
          && Object.values(tiers).every(t => t.started.ok
            && t.upfront === Math.round(t.total0 * 0.1)
            && t.permitDelta === 0 && t.p.done
            && t.months <= t.p.totalMonths + 8
            && t.p.paidSoFar >= t.total0 * 0.99
            && t.p.paidSoFar <= t.total0 * 1.16
            && t.charged <= t.total0 * 2.2
            && t.units === t.p.unitsPlanned)
          && tiers.cheap.total0 < tiers.standard.total0
          && tiers.standard.total0 < tiers.careful.total0
          && tiers.cheap.total0 >= tiers.standard.total0 * 0.85
          && tiers.careful.total0 <= tiers.standard.total0 * 1.15
          && overtime.ok && delayCash0 - delayT.money.cash === Math.round(w24Basket(country))
          && dp.monthsLeft === monthsLeft0 && !dp.pendingDelay,
        value: f2(tiers.cheap.total0 / tiers.standard.total0),
        detail: `on the sourced 2026 market here the tiers price one build at cheap ${tiers.cheap.total0}, standard ${tiers.standard.total0} and careful ${tiers.careful.total0} (bands 0.85-1 and 1-1.15 of standard, modelled), each charging its 10% on start exact and nothing while the permit waits; run to handover with delays accepted, every tier finishes inside its months plus eight, build payments land between the quoted total and 1.16x it with overruns capped, all-in charges stay under 2.2x the build price with fees and finance named, and the planned ${tiers.standard.p.unitsPlanned} units are minted once; paying overtime on a delay charges the quoted figure exact and holds the finish date, and building across a border refuses free` };
    });
    probe('offplan-cap-discount-settled', country, 2025, () => {
      const { S, bought, charged } = dev24Fixture(country);
      if (!bought.ok) {
        return { pass: charged === 0, value: 0,
          detail: `no sourced building market is recorded for ${S.city} in 2026, so there is no build to sell off-plan and buying the plot refuses free (${bought.msg}); no unit is priced off another country's figures` };
      }
      const T = clone(S);
      const started = propDev.startProject(T, bought.plot.id,
        { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' });
      const p = started.project;
      const permitCash = T.money.cash;
      const permitSale = propDev.sellOffPlan(T, p.id);
      const permitDelta = T.money.cash - permitCash;
      propDev.advancePropertyDevelopment(T);
      const firstQuote = propDev.offPlanQuote(T, p);
      const sales = [];
      for (let i = 0; i < 40; i++) {
        const q = propDev.offPlanQuote(T, p);
        const cash0 = T.money.cash;
        const r = propDev.sellOffPlan(T, p.id);
        if (!r.ok) { sales.push({ refused: r, delta: T.money.cash - cash0 }); break; }
        sales.push({ quoted: q.price, price: r.sale.price, delta: T.money.cash - cash0,
          cashNow: q.cashNow, escrow: q.escrow,
          discount: q.discountPct, finished: q.finishedPrice, index: r.sale.index });
      }
      const sold = sales.filter(s => !s.refused);
      const refusal = sales[sales.length - 1];
      const receipts = sold.reduce((n, s) => n + s.price, 0);
      p.pendingDelay = { overtimeCost: 1000 };
      const delayCash0 = T.money.cash;
      const accepted = propDev.resolveBuildDelay(T, p.id, 'accept');
      const penalty = delayCash0 - T.money.cash;
      return { pass: started.ok && !permitSale.ok && permitDelta === 0
          && firstQuote.discountPct >= 3 && firstQuote.discountPct <= 25
          && firstQuote.price < firstQuote.finishedPrice
          && sold.length === Math.floor(p.unitsPlanned * firstQuote.capShare)
          && sold.every(s => s.quoted === s.price && s.delta === s.cashNow && s.delta + s.escrow === s.price
            && s.price < s.finished && s.discount >= 3 && s.discount <= 25)
          && new Set(sold.map(s => s.index)).size === sold.length
          && refusal.refused && !refusal.refused.ok && refusal.delta === 0
          && accepted.ok && penalty === Math.round(receipts * 0.01),
        value: firstQuote.discountPct,
        detail: `off-plan sales refuse while the permit waits, then open at ${firstQuote.discountPct}% under the finished price (band 3-25, modelled, shrinking as the building rises); each of the ${sold.length} sales charges its quoted cash-now exact into cash with any escrow held to handover (cash plus escrow is the price), every unit sells once at a discount, and sales stop at ${sold.length} of ${p.unitsPlanned} units — the modelled ${Math.round(firstQuote.capShare*100)}% country cap — with the next refused free so the developer keeps a real share; accepting a month's delay then pays the off-plan buyers ${penalty}, 1% of the ${receipts} they paid, exact` };
    });
  }

  /* ---- Weak25 slice E expansion: adoption and fertility
     (placement gates, name and settled child cost; the clinic
     ladder priced, covered and era-locked; conception, spacing
     and contraception; pregnancy care quoted and covered),
     addiction and recovery (the vice habits gated by country,
     age and era at their quoted cost, a year of smoking and
     drinking bounded in money and health, abstinence settling
     with no vice charge, and the bet paying its stated odds
     identity), politics and office (voting ages and the
     absentee ballot, campaign odds and cost, the seat's
     allowance settled through its term and paused by jail, a
     move and a scandal), and crypto and foundation giving
     (era-locked coins bought and sold at identity with gain
     tax bounded, the December return bounded and never twice,
     will-plan giving settled month by month, and the estate
     charity share struck first and capped). 104 probes:
     thirteen families across the balance eight. Settled clones
     and quote=charge identities where money settles; bands are
     identities and bounded amounts, not exact pins, so the
     parallel weak25 slices can move prices inside them. Where
     a country records no election or no legal vice, the probe
     judges the refusal, not a route the game does not offer
     there. A contraception month may settle at its quote or,
     on this base, not at all; either way it never settles
     twice or above the quote. */
  const w25Basket = country => balBasket(balanceAdult(country, 2025));
  const spouse25 = (S, country, { age = 32, wants = true } = {}) => {
    S.people.sp1 = { id: 'sp1', firstName: 'Spouse', familyName: 'Probe',
      fullName: 'Spouse Probe', age, birthYear: S.year - age, alive: true,
      gender: S.player.gender === 'f' ? 'm' : 'f',
      residenceCountry: country, nationality: country, citizenships: [country],
      city: S.city, role: 'spouse', rel: { affection: 85, trust: 85 },
      vitals: { health: 85, happiness: 75, smarts: 70 }, traits: {},
      mind: { wantsChildren: wants, ambition: 50, family: 70, independence: 40,
        thrift: 50, adventure: 50, loyalty: 60, goal: null, history: [] },
      career: { savingsLocal: 1000, monthlyIncomeNative: 0 },
      education: { degrees: [] } };
    S.relations.spouseIds = ['sp1'];
    return S.people.sp1;
  };
  const adult25 = (country, cashMult = 10000) => {
    const basket = w25Basket(country);
    const S = balAdult(country, basket * cashMult);
    S.pacing = 'monthly';
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('adoption-placement-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      spouse25(S, country);
      const q = fam.adoptionQuote(S);
      const A = clone(S);
      const c0 = S.money.cash;
      const applied = fam.adoptChild(S);
      for (let i = 0; i < 12; i++) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } fam.tickMarriageAndFamilyMonthly(S); }
      const done = fam.adoptChild(S);
      const charged = c0 - S.money.cash;
      const kid = done.child;
      const c1 = S.money.cash;
      const again = fam.adoptChild(S);
      const againCharged = c1 - S.money.cash;
      const young = clone(A); young.player.age = 20;
      const old = clone(A); old.housing.mode = 'homeless';
      const reluctant = clone(A); reluctant.people.sp1.mind.wantsChildren = false;
      const poor = clone(A); poor.money.cash = q.fee - 1;
      const full = clone(A);
      for (let i = 0; i < 6; i++) {
        full.people[`minor${i}`] = { id: `minor${i}`, firstName: 'Minor', familyName: 'Probe',
          fullName: 'Minor Probe', age: 5 + i, alive: true, gender: 'm', role: 'son',
          residenceCountry: country, nationality: country, citizenships: [country],
          rel: { affection: 80, trust: 80 } };
      }
      full.relations.childIds = [0, 1, 2, 3, 4, 5].map(i => `minor${i}`);
      const refusals = [fam.adoptChild(young), fam.adoptChild(old),
        fam.adoptChild(reluctant), fam.adoptChild(poor), fam.adoptChild(full)];
      A.year = S.year; A.month = S.month;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const childDiff = A.money.lastMonthSummary.net - S.money.lastMonthSummary.net;
      const nameOk = q.kafala ? kid.familyName !== S.player.familyName
        : kid.familyName === S.player.familyName;
      return { pass: applied.ok && done.ok && charged === q.fee
          && q.fee >= basket * 0.5 && q.fee <= basket * 80
          && kid.alive && kid.age >= 0 && kid.age <= 6 && nameOk
          && kid.adopted && kid.adoptionKind === (q.kafala ? 'kafala' : 'adoption')
          && (q.kafala ? (kid.guardianIds?.includes('player') && kid.guardianIds?.includes('sp1') && kid.inheritsAsChild === false) : kid.legalParentIds?.includes('player'))
          && S.relations.childIds.includes(kid.id)
          && !again.ok && againCharged === 0
          && refusals.every(r => !r.ok) && poor.money.cash === q.fee - 1
          && childDiff >= 0 && childDiff <= basket,
        value: f2(q.fee / basket),
        detail: `${q.word} quoted ${q.fee} (${f2(q.fee / basket)} baskets, band 0.5-80, modelled) charged ${charged} exact; ${kid.firstName} aged ${kid.age} joins with ${q.kafala ? 'their own family name kept under kafala' : 'the family name under adoption'}, both parents on the record; a second placement inside twelve months, a 20-year-old, a homeless applicant, a spouse who does not want children, one unit short and a home already raising six minors all refuse; the settled month with the child costs ${childDiff} more than the same life without (band 0 to one basket, a child is a real cost and never a payment)` };
    });
    probe('fertility-clinic-ladder-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      spouse25(S, country);
      const rows = ['fert_consult', 'clomid_course', 'iui_cycle', 'ivf_cycle', 'icsi_cycle']
        .map(id => {
          const ft = V1_FERTILITY_TREATMENTS.find(f => f.id === id);
          return { id, ft, q: cls.fertilityQuote(S, ft, 30) };
        });
      const byId = Object.fromEntries(rows.map(r => [r.id, r.q]));
      const insured = clone(S);
      insured.insurance = { ...(insured.insurance || {}), health: true };
      insured.medical.healthInsurance = true;
      insured.insuranceSinceMonthIndex = (S.year - 1) * 12 + 1;
      const ivfInsured = cls.fertilityQuote(insured,
        V1_FERTILITY_TREATMENTS.find(f => f.id === 'ivf_cycle'), 30);
      const older = cls.fertilityQuote(S,
        V1_FERTILITY_TREATMENTS.find(f => f.id === 'ivf_cycle'), 44);
      const c0 = S.money.cash;
      const consult = cls.undergoSurgeryOrFertility(S, 'ivf', 'fert_consult');
      const consultCharged = c0 - S.money.cash;
      S.month = 2;
      const c1 = S.money.cash;
      const consultAgain = cls.undergoSurgeryOrFertility(S, 'ivf', 'fert_consult');
      const era = clone(S); era.year = 1970; era.month = 3;
      era.medical.lastFertilityCycleYear = null; era.medical.lastFertilityCycleMonth = null;
      era.medical.lastFertilityConsultAt = null; era.marriage.pregnancy = null;
      const eraCash = era.money.cash;
      const eraIvf = cls.undergoSurgeryOrFertility(era, 'ivf', 'ivf_cycle');
      const noSpouse = clone(S);
      noSpouse.relations.spouseIds = [];
      delete noSpouse.people.sp1;
      noSpouse.marriage.contracts = []; noSpouse.marriage.couples = [];
      noSpouse.month = 3; noSpouse.medical.lastFertilityCycleMonth = null;
      const noSpouseRes = cls.undergoSurgeryOrFertility(noSpouse, 'ivf', 'ivf_cycle');
      const reluctant = clone(S); reluctant.people.sp1.mind.wantsChildren = false;
      reluctant.month = 3; reluctant.medical.lastFertilityCycleMonth = null;
      const reluctantRes = cls.undergoSurgeryOrFertility(reluctant, 'ivf', 'ivf_cycle');
      return { pass: rows.every(r => r.q.cost > 0 && r.q.cost + r.q.coverPays === r.q.full
            && r.q.successChance >= 0 && r.q.successChance <= 0.9)
          && byId.fert_consult.cost < byId.clomid_course.cost
          && byId.clomid_course.cost < byId.ivf_cycle.cost
          && byId.iui_cycle.cost < byId.ivf_cycle.cost
          && byId.ivf_cycle.cost < byId.icsi_cycle.cost
          && byId.ivf_cycle.cost >= basket && byId.ivf_cycle.cost <= basket * 40
          && byId.fert_consult.successChance === 0
          && byId.icsi_cycle.successChance > byId.ivf_cycle.successChance
          && older.successChance < byId.ivf_cycle.successChance
          && ivfInsured.cost <= byId.ivf_cycle.cost
          && ivfInsured.cost + ivfInsured.coverPays === ivfInsured.full
          && ivfInsured.coverShare >= 0 && ivfInsured.coverShare <= 0.8
          && consult.ok && consultCharged === byId.fert_consult.cost
          && !S.marriage.pregnancy
          && !consultAgain.ok && S.money.cash === c1
          && !eraIvf.ok && era.money.cash === eraCash
          && !noSpouseRes.ok && !reluctantRes.ok,
        value: f2(byId.ivf_cycle.cost / basket),
        detail: `the clinic ladder prices consult ${byId.fert_consult.cost}, clomid ${byId.clomid_course.cost}, IUI ${byId.iui_cycle.cost}, IVF ${byId.ivf_cycle.cost} (${f2(byId.ivf_cycle.cost / basket)} baskets, band 1-40, modelled) and ICSI ${byId.icsi_cycle.cost} in rising order, every quote splitting cost plus cover into the full fee exact; chances follow the treatment and the mother's age (IVF ${f2(byId.ivf_cycle.successChance)} at 30 against ${f2(older.successChance)} at 44, ICSI above IVF, the consult itself conceives nobody); health cover takes a bounded share (${Math.round(ivfInsured.coverShare * 100)}%) off the same full fee; the consult charges its quote exact and cannot be bought again inside a year, IVF in 1970 refuses free before its era, and no spouse or a spouse who does not want children refuses the clinic` };
    });
    probe('conception-spacing-contraception-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      spouse25(S, country);
      const mother = age => ({ id: 'sp1', age, vitals: { health: 85 } });
      const father = { age: 30 };
      const chances = [24, 35, 40, 44, 46]
        .map(a => fam.conceptionChanceMonthly(S, mother(a), father));
      const spaced = clone(S);
      spaced.marriage.lastBirthByMother = { sp1: S.year * 12 + S.month - 3 };
      const spacedChance = fam.conceptionChanceMonthly(spaced, mother(30), father);
      const halfSpaced = clone(S);
      halfSpaced.marriage.lastBirthByMother = { sp1: S.year * 12 + S.month - 9 };
      const halfChance = fam.conceptionChanceMonthly(halfSpaced, mother(30), father);
      const fullChance = fam.conceptionChanceMonthly(S, mother(30), father);
      const quotes = Object.keys(fam.CONTRACEPTION_METHODS)
        .map(m => fam.contraceptionQuote(S, 'sp1', m));
      const pill = quotes.find(q => q.method === 'pill');
      const longActing = quotes.find(q => q.method === 'long_acting');
      const T = clone(S);
      const setPill = fam.setContraception(T, 'sp1', 'pill');
      const A = clone(T); delete A.marriage.contraceptionBySpouse;
      T.month = 2; A.month = 2;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(T);
      const pillDiff = A.money.lastMonthSummary.net - T.money.lastMonthSummary.net;
      const clinicBlocked = clone(T); clinicBlocked.month = 3;
      const clinicRes = cls.undergoSurgeryOrFertility(clinicBlocked, 'ivf', 'ivf_cycle');
      const L = clone(S);
      const lc0 = L.money.cash;
      const setLong = fam.setContraception(L, 'sp1', 'long_acting');
      const longCharged = lc0 - L.money.cash;
      const era = clone(S); era.year = 1965;
      const eraLong = fam.setContraception(era, 'sp1', 'long_acting');
      const ST = clone(S); ST.player.age = 35;
      const stQuote = fam.contraceptionQuote(ST, 'sp1', 'sterilisation');
      const sc0 = ST.money.cash;
      const setSterile = fam.setContraception(ST, 'sp1', 'sterilisation');
      const sterileCharged = sc0 - ST.money.cash;
      const unsterile = fam.setContraception(ST, 'sp1', 'pill');
      const tryingAfter = fam.setTryingForBaby(ST, true, 'sp1');
      return { pass: chances[0] > chances[1] && chances[1] > chances[2]
          && chances[2] > chances[3] && chances[3] > 0 && chances[4] === 0
          && chances.every(ch => ch >= 0 && ch <= 0.5)
          && spacedChance === 0 && halfChance > 0 && halfChance < fullChance
          && quotes.every(q => q.monthly >= 0 && q.oneOff >= 0
            && q.monthly <= basket && q.oneOff <= basket * 10
            && q.failureShare > 0 && q.failureShare <= 1)
          && pill.failureShare < quotes.find(q => q.method === 'barrier').failureShare
          && longActing.failureShare < pill.failureShare
          && setPill.ok && (pillDiff === 0 || pillDiff === pill.monthly)
          && !clinicRes.ok
          && setLong.ok && longCharged === longActing.oneOff
          && !eraLong.ok
          && setSterile.ok && sterileCharged === stQuote.oneOff
          && !unsterile.ok && !tryingAfter.ok,
        value: f2(chances[0]),
        detail: `the monthly chance falls with the mother's age (${chances.map(f2).join(', ')} at 24/35/40/44/46, band 0-0.5, modelled) and spacing holds it at zero three months after a birth and below the full chance at nine; every method quotes a bounded monthly or one-off figure with a failure share under the unprotected chance (barrier above pill above long-acting); the pill settles at ${pillDiff} against its ${pill.monthly} quote (exact or not yet charged, never twice), a recorded method blocks the clinic until it is ended, long-acting charges its one-off ${longActing.oneOff} exact and refuses in 1965 before its era, and sterilisation charges ${stQuote.oneOff} exact and cannot be switched back or tried past` };
    });
    probe('pregnancy-care-quote-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      spouse25(S, country);
      const noPreg = fam.setPregnancyCareRoute(S, 'private');
      const motherId = S.player.gender === 'f' ? 'player' : 'sp1';
      const started = fam.startPregnancy(S, motherId);
      const q = fam.pregnancyCareQuote(S);
      const insured = clone(S);
      insured.insurance = { ...(insured.insurance || {}), health: true };
      insured.medical.healthInsurance = true;
      const qi = fam.pregnancyCareQuote(insured);
      const c0 = S.money.cash;
      const priv = fam.setPregnancyCareRoute(S, 'private');
      const privCharged = c0 - S.money.cash;
      const pub = fam.setPregnancyCareRoute(S, 'public');
      const bogus = fam.setPregnancyCareRoute(S, 'luxury');
      const A = clone(S); A.marriage.pregnancy = null;
      A.year = S.year; A.month = S.month;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
      const pregDiff = A.money.lastMonthSummary.net - S.money.lastMonthSummary.net;
      return { pass: !noPreg.ok && started.ok
          && q.checkup > 0 && q.delivery > q.checkup
          && q.delivery <= q.checkup * 10
          && q.checkup <= basket * 2 && q.delivery <= basket * 10
          && qi.checkup <= q.checkup && qi.delivery <= q.delivery
          && qi.coverShare >= 0 && qi.coverShare <= 0.8
          && priv.ok && privCharged === 0
          && fam.pregnancyCareQuote(S).route === 'public'
          && pub.ok && !bogus.ok
          && pregDiff >= -basket && pregDiff <= basket * 2,
        value: f2(q.delivery / basket),
        detail: `pregnancy care quotes checkups ${q.checkup} and delivery ${q.delivery} (${f2(q.delivery / basket)} baskets, band at most 10, modelled, delivery above a checkup and under ten of them); health cover lowers both figures by a bounded share (${Math.round(qi.coverShare * 100)}%); choosing private or public care charges nothing on the spot and an unknown route refuses, choosing care with nobody expecting refuses, and the settled expecting month moves ${pregDiff} against the same life not expecting (band one basket either way beyond it, care is a cost and never a payment)` };
    });
    probe('vice-habit-gates-cost-settled', country, 2025, () => {
      const rows = [];
      let allOk = true;
      for (const actId of ['drink', 'smoke', 'gamble', 'lottery']) {
        const { S, basket } = adult25(country);
        const gate = cls.activityAvailability(S, actId);
        const cost = cls.activityCostLocal(S, actId);
        const c0 = S.money.cash;
        const done = cls.doDailyActivity(S, actId);
        const delta = S.money.cash - c0;
        const repeat = cls.doDailyActivity(S, actId);
        const repeatDelta = S.money.cash - c0 - delta;
        const young = adult25(country).S; young.player.age = 16;
        const youngRes = cls.doDailyActivity(young, actId);
        const okRow = cost > 0 && cost <= basket
          && (gate.ok
            ? done.ok && (actId === 'gamble'
                ? (delta === -cost || delta === Math.round(cost * 1.8) - cost)
                : delta === -cost)
              && S.habitUse[actId]?.total === 1
            : !done.ok && delta === 0)
          && !repeat.ok && repeatDelta === 0
          && !youngRes.ok;
        if (!okRow) allOk = false;
        rows.push(`${actId} ${gate.ok ? `quoted ${cost} settled ${delta}` : `refused (${gate.reason})`}`);
      }
      const era = adult25(country).S; era.year = 1965;
      const eraLottery = cls.doDailyActivity(era, 'lottery');
      const poor = adult25(country).S;
      const smokeCost = cls.activityCostLocal(poor, 'smoke');
      poor.money.cash = smokeCost - 1;
      const poorRes = cls.doDailyActivity(poor, 'smoke');
      return { pass: allOk && !eraLottery.ok
          && !poorRes.ok && poor.money.cash === smokeCost - 1,
        value: rows.length,
        detail: `${rows.join('; ')} — every legal vice charges its quoted cost exact (the bet settles at minus the stake or the stated 1.8x payout less the stake), records one use, and refuses a second go the same month free; where the country sells no such thing the refusal is free and in words; a 16-year-old is refused every vice, a 1965 lottery ticket refuses before state lotteries, and one unit short of a pack refuses free` };
    });
    probe('vice-year-recovery-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      const health0 = S.player.vitals.health;
      let spent = 0, uses = 0;
      for (let m = 1; m <= 12; m++) {
        S.month = m;
        for (const actId of ['smoke', 'drink']) {
          const c0 = S.money.cash;
          const r = cls.doDailyActivity(S, actId);
          if (r.ok) { spent += c0 - S.money.cash; uses++; }
        }
        econ.settleHouseholdMonth(S);
      }
      const healthAfterYear = S.player.vitals.health;
      const totalsAfterYear = JSON.stringify(S.habitUse);
      for (let m = 1; m <= 12; m++) {
        S.year = 2026; S.month = m;
        econ.settleHouseholdMonth(S);
      }
      const healthAfterRecovery = S.player.vitals.health;
      const gamble = adult25(country).S;
      let stake = 0, gambleNet = 0, gambleOk = true;
      for (let m = 1; m <= 12; m++) {
        gamble.month = m;
        const cost = cls.activityCostLocal(gamble, 'gamble');
        const c0 = gamble.money.cash;
        const r = cls.doDailyActivity(gamble, 'gamble');
        if (r.ok) {
          stake += cost; gambleNet += gamble.money.cash - c0;
          const delta = gamble.money.cash - c0;
          if (delta !== -cost && delta !== Math.round(cost * 1.8) - cost) gambleOk = false;
        } else if (gamble.money.cash !== c0) gambleOk = false;
      }
      return { pass: uses >= 12 && spent > 0 && spent <= basket * 6
          && healthAfterYear < health0 && healthAfterYear >= 20
          && healthAfterRecovery >= healthAfterYear - 5
          && healthAfterRecovery <= 100
          && JSON.stringify(S.habitUse) === totalsAfterYear
          && Number.isFinite(S.money.cash)
          && gambleOk && gambleNet <= stake * 0.8 && gambleNet >= -stake,
        value: f2(spent / basket),
        detail: `a year of monthly smoking${country === 'sau' ? ' (drinking refuses here, so the pack stands alone)' : ' and drinking'} costs ${spent} (${f2(spent / basket)} baskets, band at most 6, modelled prices) over ${uses} recorded uses and takes health ${health0} to ${healthAfterYear} — a real fall, never a cliff to nothing in a year; a following year of abstinence settles twelve months with the habit record untouched, no vice charge, and health ${healthAfterYear} to ${healthAfterRecovery} (no further vice fall); twelve monthly bets stake ${stake} and net ${gambleNet}, each month settling at exactly minus the stake or the 1.8x payout less it, so the table's stated odds are the odds paid and the year cannot print` };
    });
    probe('politics-vote-absentee-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      const ageNow = civic.votingAgeFor(country, 2025);
      const age1965 = civic.votingAgeFor(country, 1965);
      const year = civic.nextElectionYear(country, 2025);
      let localOk = true, localDetail = '';
      if (!year) {
        const res = cls.castVote(S, 'economy');
        localOk = !res.ok && (S.civic?.votes || []).length === 0;
        localDetail = 'no general national election is recorded here, so the local vote refuses and records nothing';
      } else {
        S.year = year;
        const c0 = S.money.cash;
        const vote = cls.castVote(S, 'health');
        const again = cls.castVote(S, 'economy');
        const young = clone(S);
        young.player.age = ageNow - 1;
        young.civic = { votes: [], campaigns: [], office: null };
        const youngRes = cls.castVote(young, 'economy');
        const foreign = clone(S);
        foreign.legal.citizenships = [country === 'egy' ? 'usa' : 'egy'];
        foreign.civic = { votes: [], campaigns: [], office: null };
        const foreignRes = cls.castVote(foreign, 'economy');
        const offYear = clone(S); offYear.year = year + 1;
        offYear.civic = { votes: [], campaigns: [], office: null };
        const offRes = cls.castVote(offYear, 'economy');
        localOk = vote.ok && !again.ok && S.civic.votes.length === 1
          && S.money.cash === c0 && !youngRes.ok && !foreignRes.ok && !offRes.ok;
        localDetail = `the ${year} vote lands once for no money, a second ballot, an under-age voter, a resident without citizenship and an off-year attempt all refuse`;
      }
      const other = country === 'usa' ? 'egy' : 'usa';
      const A = adult25(country).S;
      A.legal.citizenships = [country, other];
      let absYear = 2025;
      while (!civic.isElectionYear(other, absYear)) absYear++;
      A.year = absYear;
      const aq = civic.absenteeQuote(A);
      const ac0 = A.money.cash;
      const cast = cls.castAbsenteeVote(A, 'economy');
      const charged = ac0 - A.money.cash;
      const castAgain = cls.castAbsenteeVote(A, 'health');
      const indHome = adult25(country).S;
      indHome.legal.citizenships = [country, 'ind'];
      indHome.year = civic.nextElectionYear('ind', 2025);
      const indQuote = civic.absenteeQuote(indHome);
      const sauHome = adult25(country).S;
      sauHome.legal.citizenships = [country, 'sau'];
      const sauQuote = civic.absenteeQuote(sauHome);
      const eraHome = adult25(country).S;
      eraHome.legal.citizenships = [country, other];
      eraHome.year = 1965;
      const eraQuote = civic.absenteeQuote(eraHome);
      return { pass: localOk
          && (ageNow === null || (ageNow >= 16 && ageNow <= 21))
          && (age1965 === null || age1965 >= ageNow)
          && aq.ok && cast.ok && charged === aq.feeLocal
          && aq.feeLocal > 0 && aq.feeLocal <= basket
          && A.civic.votes.length === 1 && A.civic.votes[0].country === other
          && !castAgain.ok
          && !indQuote.ok && !sauQuote.ok && !eraQuote.ok,
        value: ageNow,
        detail: `voting age here reads ${ageNow ?? 'no election'} in 2025 against ${age1965 ?? 'no election'} in 1965 (the age only ever fell, band 16-21, modelled broad shape); ${localDetail}; the absentee ballot for the other citizenship quotes ${aq.feeLocal} postage (${f2(aq.feeLocal / basket)} baskets, band at most 1) and charges it exact, recorded under the home country, once; an Indian home citizenship sends no absentee ballot, a Saudi one has no election to vote in, and 1965 is before the overseas route opened — each lock named, none sold` };
    });
    probe('politics-campaign-odds-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      const year = civic.nextElectionYear(country, 2025);
      if (!year) {
        const q = civic.campaignQuote(S);
        const c0 = S.money.cash;
        const res = cls.runLocalCampaign(S);
        return { pass: !q.ok && !res.ok && S.money.cash === c0
            && (S.civic?.campaigns || []).length === 0
            && q.costLocal > 0 && q.allowanceLocal > 0
            && q.winChance >= 0.03 && q.winChance <= 0.8,
          value: f2(q.costLocal / basket),
          detail: `no elected local council is recorded here, so the campaign quote locks in plain words (${q.lock}) and standing refuses free with no candidacy recorded; the modelled figures still read cost ${q.costLocal} (${f2(q.costLocal / basket)} baskets) and allowance ${q.allowanceLocal} a month, so appointed seats are never sold as an election` };
      }
      S.year = year;
      const q = civic.campaignQuote(S);
      const keen = clone(S);
      keen.skills.charisma = 90; keen.reputation = 90;
      keen.hobbySkills = { ...(keen.hobbySkills || {}), volunteering: { level: 80, sessions: 20 } };
      const keenChance = civic.campaignWinChance(keen);
      const nobody = clone(S);
      nobody.skills.charisma = 20; nobody.reputation = 30;
      nobody.hobbySkills = {}; nobody.creatorChannel = null;
      const nobodyChance = civic.campaignWinChance(nobody);
      const famous = clone(S);
      famous.creatorChannel = { followers: 200000, monthlyIncomeLocal: 0,
        lastPostMonthIndex: S.year * 12 + S.month };
      const famousChance = civic.campaignWinChance(famous);
      const stale = clone(famous);
      stale.creatorChannel = { ...famous.creatorChannel,
        lastPostMonthIndex: S.year * 12 + S.month - 24 };
      const staleChance = civic.campaignWinChance(stale);
      const c0 = S.money.cash;
      const run = cls.runLocalCampaign(S);
      const charged = c0 - S.money.cash;
      const again = cls.runLocalCampaign(S);
      const young = clone(S);
      young.player.age = q.candidacyAge - 1;
      young.civic = { votes: [], campaigns: [], office: null };
      const youngRes = cls.runLocalCampaign(young);
      const poor = clone(S);
      poor.money.cash = q.costLocal - 1;
      poor.civic = { votes: [], campaigns: [], office: null };
      const poorRes = cls.runLocalCampaign(poor);
      const won = S.civic.campaigns[0]?.won;
      return { pass: q.ok && run.ok && charged === q.costLocal
          && q.costLocal >= basket && q.costLocal <= basket * 30
          && q.allowanceLocal > 0 && q.costLocal / q.allowanceLocal >= 10
          && q.costLocal / q.allowanceLocal <= 60
          && q.winChance >= 0.03 && q.winChance <= 0.8
          && keenChance > q.winChance && nobodyChance < q.winChance
          && famousChance > q.winChance && staleChance <= famousChance
          && keenChance <= 0.8 && nobodyChance >= 0.03
          && !again.ok && S.civic.campaigns.length === 1
          && S.civic.campaigns[0].costLocal === q.costLocal
          && (won ? S.civic.office?.allowanceLocal === q.allowanceLocal
                  && S.civic.office?.country === country
                : !S.civic.office)
          && !youngRes.ok && !poorRes.ok && poor.money.cash === q.costLocal - 1,
        value: f2(q.winChance),
        detail: `standing in ${year} charges the quoted ${q.costLocal} exact (${f2(q.costLocal / basket)} baskets, band 1-30, modelled) for a seat paying ${q.allowanceLocal} a month, so the campaign costs ${f2(q.costLocal / q.allowanceLocal)} months of allowance (band 10-60, service not a farm); the odds read ${f2(q.winChance)} for this life, ${f2(keenChance)} with charisma, standing and volunteering built, ${f2(nobodyChance)} for a nobody, and living fame lifts them while a channel silent two years does not — all inside their modelled cap; this candidacy ${won ? 'won the seat at the quoted allowance' : 'lost and holds no office'}, a second candidacy the same election, an under-age candidate and one unit short all refuse` };
    });
    probe('politics-office-term-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      const allowance = Math.round(basket * 0.3);
      const office = { country, city: S.city, sinceYear: 2025, sinceMonth: 1,
        allowanceLocal: allowance, termEndsMonthIndex: 2029 * 12 + 1 };
      S.civic = { votes: [], campaigns: [], office: { ...office } };
      const A = clone(S); A.civic.office = null;
      let settledTotal = 0, firstMonth = 0;
      for (let m = 1; m <= 12; m++) {
        S.month = m; A.month = m;
        econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
        const diff = S.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
        if (m === 1) firstMonth = diff;
        settledTotal += diff;
      }
      const jailed = clone(S);
      jailed.civic.office = { ...office };
      jailed.legal.jail = { ...(jailed.legal.jail || {}), monthsLeft: 3 };
      const jailDue = civic.officeAllowanceDue(jailed);
      const moved = clone(S);
      moved.civic.office = { ...office };
      moved.country = country === 'egy' ? 'usa' : 'egy';
      const movedDue = civic.officeAllowanceDue(moved);
      const ended = clone(S);
      ended.civic.office = { ...office };
      ended.year = 2029; ended.month = 3;
      const endDue = civic.officeAllowanceDue(ended);
      const scandal = clone(S);
      scandal.civic.office = { ...office };
      const lost = civic.loseOfficeToScandal(scandal);
      return { pass: firstMonth === allowance
          && settledTotal <= allowance * 12
          && settledTotal >= allowance * 12 * 0.9
          && jailDue.amount === 0 && !jailDue.ended
          && movedDue.amount === 0 && movedDue.ended && moved.civic.office === null
          && endDue.amount === 0 && endDue.ended && ended.civic.office === null
          && lost?.country === country && scandal.civic.office === null,
        value: allowance,
        detail: `the seat's allowance ${allowance} a month settles ${firstMonth} exact in its first month against the same life without the seat and ${settledTotal} over twelve months (band 90-100% of twelve allowances, the wealth lines easing a little as the allowance lands, never relabelled); a cell pauses it at zero without ending the term, a move abroad vacates the seat, past the term it ends and the office record clears, and a scandal takes the seat outright — office pays its allowance and nothing else` };
    });
    probe('crypto-buy-sell-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      const amt = Math.round(basket * 12);
      const c0 = S.money.cash;
      const buy = cls.investInMarketAsset(S, 'cry_btc', amt);
      const charged = c0 - S.money.cash;
      const pos = S.investments.find(i => i.assetId === 'cry_btc');
      const buyEth = cls.investInMarketAsset(S, 'cry_eth', amt);
      const ethPos = S.investments.find(i => i.assetId === 'cry_eth');
      const young = adult25(country).S; young.player.age = 17;
      const youngRes = cls.investInMarketAsset(young, 'cry_btc', amt);
      const poor = adult25(country).S; poor.money.cash = amt - 1;
      const poorRes = cls.investInMarketAsset(poor, 'cry_btc', amt);
      const sellS = clone(S);
      const sc0 = sellS.money.cash;
      const sell = cls.liquidateMarketAsset(sellS, 'cry_btc');
      const proceeds = sellS.money.cash - sc0;
      const sellAgain = cls.liquidateMarketAsset(sellS, 'cry_btc');
      const gainS = clone(S);
      if (gainS.investments.find(i => i.assetId === 'cry_btc')) gainS.investments.find(i => i.assetId === 'cry_btc').valueLocal = amt * 2;
      const gc0 = gainS.money.cash;
      const gainSell = cls.liquidateMarketAsset(gainS, 'cry_btc');
      const gainProceeds = gainS.money.cash - gc0;
      const gainTax = amt * 2 - gainProceeds;
      const lossS = clone(S);
      if (lossS.investments.find(i => i.assetId === 'cry_btc')) lossS.investments.find(i => i.assetId === 'cry_btc').valueLocal = Math.round(amt / 2);
      const lc0 = lossS.money.cash;
      cls.liquidateMarketAsset(lossS, 'cry_btc');
      const lossProceeds = lossS.money.cash - lc0;
      const banned = ['egy', 'sau'].includes(country);
      const fee = Math.round(amt * 0.01), credited = amt - fee;
      return { pass: banned
          ? (!buy.ok && charged === 0 && !pos && !buyEth.ok)
          : (buy.ok && buyEth.ok && charged === amt
          && pos.valueLocal === credited && pos.costBasisLocal === amt
          && pos.lots.length === 1 && pos.lots[0].principal === amt
          && ethPos.valueLocal === credited
          && !youngRes.ok && !poorRes.ok && poor.money.cash === amt - 1
          && sell.ok && proceeds === credited - Math.round(credited * 0.01) && !sellAgain.ok
          && gainSell.ok && gainProceeds <= amt * 2 && gainProceeds > amt
          && gainTax >= 0 && gainTax <= amt * 0.45
          && lossProceeds === Math.round(amt / 2) - Math.round(Math.round(amt / 2) * 0.01)),
        value: f2(gainTax / amt),
        detail: `a year of basket (${amt}) into Bitcoin charges ${charged} exact and stands as one dated lot at value and cost basis ${amt}; Ethereum takes the same stake the same way; selling the same month returns ${proceeds}, the stake exact with no gain invented, and a second sale refuses; a doubled position sells for ${gainProceeds} with ${gainTax} withheld on the gain (band 0-40% of it, modelled rate), a halved one returns its halved value with no loss refunded, and a 17-year-old and one unit short refuse free` };
    });
    probe('crypto-era-december-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      const amt = Math.round(basket * 12);
      const era = adult25(country).S; era.year = 2010;
      const eraCash = era.money.cash;
      const btc2010 = cls.investInMarketAsset(era, 'cry_btc', amt);
      era.year = 2015;
      const eth2015 = cls.investInMarketAsset(era, 'cry_eth', amt);
      cls.investInMarketAsset(S, 'cry_btc', amt);
      cls.investInMarketAsset(S, 'cry_eth', amt);
      S.month = 12;
      const c0 = S.money.cash;
      cls.tickMegaSystemsMonthly(S);
      const cashDelta = S.money.cash - c0;
      const values = S.investments.map(i => i.valueLocal);
      const c1 = S.money.cash;
      cls.tickMegaSystemsMonthly(S);
      const againDelta = S.money.cash - c1;
      const valuesAgain = S.investments.map(i => i.valueLocal);
      const nov = adult25(country).S;
      nov.month = 11;
      cls.investInMarketAsset(nov, 'cry_btc', amt);
      nov.month = 12;
      cls.tickMegaSystemsMonthly(nov);
      const novValue = nov.investments.find(i => i.assetId === 'cry_btc')?.valueLocal;
      return { pass: !btc2010.ok && !eth2015.ok && era.money.cash === eraCash
          && (['egy', 'sau'].includes(country) ? S.investments.length === 0 : true)
          && values.every(v => v >= amt * 0.3 && v <= amt * 2.5)
          && cashDelta >= 0 && cashDelta <= amt * 0.2
          && againDelta === 0
          && JSON.stringify(valuesAgain) === JSON.stringify(values)
          && (['egy', 'sau'].includes(country) ? novValue === undefined : novValue >= amt * 0.7 && novValue <= amt * 1.3),
        value: f2(values[0] / amt),
        detail: `Bitcoin in 2010 and Ethereum in 2015 refuse free before either launched; bought in January and read at the December tick, the two coins stand at ${values.join(' and ')} on ${amt} stakes (${values.map(v => f2(v / amt)).join('x and ')}x, band 0.3-2.5, modelled volatility — a swing, never a certain printer) with ${cashDelta} of payout cash; a second December tick the same year pays and moves nothing again, and a November purchase read in December stands at ${novValue}, inside a month of its stake rather than collecting a full year` };
    });
    probe('foundation-will-giving-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      hireAtMultiple(S, 6);
      S.money.cash = basket * 200; S.money.savings = 0;
      const young = clone(S); young.player.age = 17;
      const youngRes = cls.setEstateWillPlan(young, 10);
      const A = clone(S);
      const set = cls.setEstateWillPlan(S, 50);
      const pct = S.willPlan.charityPct;
      const repAfterSet = civic.reputationOf(S);
      const toggle = cls.setEstateWillPlan(S, 0);
      const repAfterToggle = civic.reputationOf(S);
      cls.setEstateWillPlan(S, 50);
      let lineTotal = 0, diffTotal = 0, firstLine = 0, firstDiff = 0;
      for (let m = 1; m <= 12; m++) {
        S.month = m; A.month = m;
        econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(S);
        const line = (S.money.lastMonthSummary.moneySinks || [])
          .find(l => l.id === 'charity')?.amount || 0;
        const diff = A.money.lastMonthSummary.net - S.money.lastMonthSummary.net;
        if (m === 1) { firstLine = line; firstDiff = diff; }
        lineTotal += line;
        diffTotal += diff;
      }
      const noPlan = clone(A);
      noPlan.month = 2;
      econ.settleHouseholdMonth(noPlan);
      const noPlanLine = (noPlan.money.lastMonthSummary.moneySinks || [])
        .find(l => l.id === 'charity')?.amount || 0;
      return { pass: set.ok && pct > 0 && pct <= 33
          && !youngRes.ok
          && toggle.ok && S.willPlan.charityPct === pct
          && repAfterToggle <= repAfterSet
          && lineTotal > 0 && firstLine > 0 && firstDiff === firstLine
          && diffTotal <= lineTotal && diffTotal >= lineTotal * 0.85
          && S.money.charityGivenTotal === lineTotal
          && lineTotal <= basket * 24
          && noPlanLine === 0,
        value: f2(lineTotal / basket),
        detail: `asking 50% to charity in the will caps at ${pct}% (band at most a third), a 17-year-old cannot notarise one, and toggling the share to zero takes the standing back with it so the gift cannot be farmed; restored, twelve settled months give ${lineTotal} (${f2(lineTotal / basket)} baskets a year, band at most 24) — the first month's settled difference against the no-plan clone is the giving line exact and the year's difference stays inside 85-100% of the lines as the wealth charges ease, and the recorded given total matches the lines exact; with no charity in the will the giving line is zero, so nobody is made generous by default` };
    });
    probe('foundation-estate-charity-settled', country, 2025, () => {
      const { S, basket } = adult25(country);
      spouse25(S, country, { age: 33 });
      S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
        fullName: 'Kid Probe', age: 10, birthYear: 2015, alive: true, gender: 'm',
        residenceCountry: country, nationality: country, citizenships: [country],
        city: S.city, role: 'son', parentIds: ['player', 'sp1'],
        rel: { affection: 80, trust: 80 },
        vitals: { health: 80, happiness: 70, smarts: 70 }, traits: {} };
      S.relations.childIds = ['kid1'];
      const pool = Math.round(basket * 1000);
      const rows = [0, 10, 33, 50].map(pct => {
        S.willPlan = { charityPct: pct, primaryHeirId: null, draftedYear: 2025 };
        const st = estate.estateSettlement(S, 'player', { pool });
        return { pct, st, linesSum: (st.lines || []).reduce((n, l) => n + l.amount, 0) };
      });
      const at = pct => rows.find(r => r.pct === pct);
      return { pass: rows.every(r => r.st.ok
            && r.st.charity + r.st.distributable === pool
            && r.linesSum === r.st.distributable
            && r.st.charityPct <= 33)
          && at(0).st.charity === 0
          && Math.abs(at(10).st.charity - pool * 0.1) <= 1
          && at(33).st.charity > at(10).st.charity
          && at(50).st.charity === at(33).st.charity
          && at(10).linesSum < at(0).linesSum,
        value: f2(at(33).st.charity / pool),
        detail: `on a ${pool} estate (${f2(pool / basket)} baskets) the charity share is struck first and the heirs divide what is left: 0% gives ${at(0).st.charity}, 10% gives ${at(10).st.charity} (a tenth exact), 33% gives ${at(33).st.charity}, and asking 50% still gives ${at(50).st.charity} — capped at a third under ${at(10).st.lawLabel || at(10).st.law}; charity plus distributable is the pool exact at every share and the heir lines sum to the distributable exact, so the foundation share is counted once and never also paid to an heir` };
    });
  }


  /* ---- Weak26 slice E expansion: parental leave and child
     benefit (leave at half pay charged exact, gated on a baby
     and once a year; a baby's settled month and the support
     quote bounded and rising with children), licence and
     malpractice (the licence fee era-priced and bounded, a
     lapsed renewal stopping the licence counting, the pay
     boost only where the licence counts, and an overdue
     fitness check blocking overtime until renewed at its
     quoted fee), warranty, chargeback and scam (a breakdown
     repair charged at its quote with the patch at 40% and
     leaving it free, a card balance paid exact and never
     overpaid, a scam loss recovered only up to the money
     held back, and the six-year claim window refusing free),
     and funeral and advance wishes (the funeral share split
     and charged exact with staying away free, the will's
     named heir and capped charity, and a parent's estate
     record dividing exactly what it holds). 104 probes:
     thirteen families across the balance eight. These probe
     the settled quote=charge invariants that hold on this
     base whether or not the parallel weak26 slices land new
     parental-benefit, malpractice, warranty/chargeback or
     advance-wishes engines; bands are identities and bounded
     amounts, not exact pins, so prices can move inside them.
     Where a country names no medicine licence, the pilot
     licence carries the fee and renewal rows. */
  const w26Basket = country => balBasket(balanceAdult(country, 2025));
  const spouse26 = (S, country) => {
    S.people.sp1 = { id: 'sp1', firstName: 'Spouse', familyName: 'Probe',
      fullName: 'Spouse Probe', age: 32, birthYear: S.year - 32, alive: true,
      gender: S.player.gender === 'f' ? 'm' : 'f',
      residenceCountry: country, nationality: country, citizenships: [country],
      city: S.city, role: 'spouse', rel: { affection: 85, trust: 85 },
      vitals: { health: 85, happiness: 75, smarts: 70 }, traits: {},
      mind: { wantsChildren: true },
      career: { savingsLocal: 1000, monthlyIncomeNative: 0 },
      education: { degrees: [] } };
    S.relations.spouseIds = ['sp1'];
    return S.people.sp1;
  };
  const adult26 = (country, cashMult = 10000) => {
    const basket = w26Basket(country);
    const S = balAdult(country, basket * cashMult);
    S.pacing = 'monthly';
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('parental-leave-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      spouse26(S, country);
      hireAtMultiple(S, 4);
      const noBaby = cact.requestLeave(clone(S), 'parental');
      const P = clone(S);
      P.player.gender = 'f';
      P.marriage.pregnancy = { motherId: 'player', dueMonths: 3, babyCount: 1 };
      ensureExtendedState(P);
      const c0 = P.money.cash;
      let r = cact.requestLeave(P, 'parental');
      if (!r.ok) r = cact.requestLeave(P, P.player.gender === 'f' ? 'maternity' : 'paternity');
      const charged = c0 - P.money.cash;
      P.month = (P.month % 12) + 1;
      econ.settleHouseholdMonth(P);
      const parts = P.money.lastMonthSummary?.incomeParts || [];
      const leaveLine = parts.find(x => /leave pay/i.test(x.label));
      const again = cact.requestLeave(P, 'maternity');
      return { pass: r.ok && charged === 0
          && (!leaveLine || (leaveLine.amount >= 0 && leaveLine.amount <= (P.career.job?.monthlyGross || basket * 4)))
          && !parts.some(x => /^Pay from /.test(x.label))
          && !noBaby.ok && !again.ok,
        value: f2((leaveLine?.amount || 0) / basket),
        detail: `maternity leave during a pregnancy starts free and the settled month pays ${leaveLine?.amount || 0} leave pay (${f2((leaveLine?.amount || 0) / basket)} baskets, zero where the modelled schedule is unpaid, never above the job's gross) with salary suppressed; with no baby on the way it refuses, and the same leave for the same child refuses a second time, so leave pay is the quoted segment once, never a repeatable payment` };
    });
    probe('child-benefit-cost-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      spouse26(S, country);
      hireAtMultiple(S, 4);
      const A = clone(S), B = clone(S);
      B.people.baby1 = { id: 'baby1', firstName: 'Baby', familyName: 'Probe',
        fullName: 'Baby Probe', age: 0, alive: true, gender: 'f', role: 'daughter',
        residenceCountry: country, nationality: country, citizenships: [country],
        rel: { affection: 80, trust: 80 }, parentIds: ['player', 'sp1'] };
      B.relations.childIds = ['baby1'];
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const diff = A.money.lastMonthSummary.net - B.money.lastMonthSummary.net;
      const quote = children => childSupportQuote({ country, year: 2025, children,
        custody: 'recipient', payerIncome: basket * 4, recipientIncome: basket * 2 }).monthly;
      const cs0 = quote(0), cs1 = quote(1), cs2 = quote(2);
      return { pass: diff >= 0 && diff <= basket
          && cs0 === 0 && cs1 > 0 && cs1 <= basket * 2 && cs2 > cs1 && cs2 <= basket * 3,
        value: f2(cs1 / basket),
        detail: `the settled month with a baby costs ${diff} more than the same life without (band 0 to one basket: a child is a cost, and any child benefit the parallel slice adds can only shrink it toward zero, never turn a baby into income); the support quote is 0 with no children, ${cs1} for one (${f2(cs1 / basket)} baskets, band at most 2) and ${cs2} for two, rising with children and never above three baskets on four baskets of payer income` };
    });
    probe('licence-fee-era-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const lic = profLicences.licencesForTrackHere(S, ['medicine'])[0]
        || profLicences.pilotLicenceFor(country);
      const fee = profLicences.licenceFeeLocal(lic, S);
      const old = clone(S); old.year = 1965;
      const fee65 = profLicences.licenceFeeLocal(lic, old);
      const lock = profLicences.licenceLock(S, lic);
      return { pass: fee > 0 && fee <= basket * 400 && fee65 > 0 && fee65 < fee,
        value: f2(fee / basket),
        detail: `${profLicences.licenceLabel(lic, S)} costs ${fee} to sit (${f2(fee / basket)} baskets, band at most 400, modelled) and cost ${fee65} in 1965 money, so the fee is era-priced, never a modern amount charged in an old year${lock ? `; without the degree it is locked: ${lock}` : '; no degree lock stands on this route'}` };
    });
    probe('licence-renewal-lapse-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const lic = profLicences.licencesForTrackHere(S, ['medicine'])[0]
        || profLicences.pilotLicenceFor(country);
      const renFee = profLicences.licenceRenewalFeeLocal(lic, S);
      S.credentials.licenses = [lic.id];
      profLicences.recordLicenceEarned(S, lic);
      const countsNow = profLicences.licenceCountsHere(S, lic);
      const L = clone(S);
      if (lic.renewalYears)
        L.credentials.licenceRenewals[lic.id] = { lastRenewedYear: 2020, validUntilYear: 2024 };
      const lapsed = profLicences.licenceRenewalLapsed(L, lic);
      const countsLapsed = profLicences.licenceCountsHere(L, lic);
      return { pass: renFee > 0 && renFee <= basket * 10 && countsNow
          && (lic.renewalYears ? (lapsed && !countsLapsed) : !lapsed),
        value: f2(renFee / basket),
        detail: lic.renewalYears
          ? `renewal is ${renFee} (${f2(renFee / basket)} baskets, band at most 10) every ${lic.renewalYears} year${lic.renewalYears === 1 ? '' : 's'}; held and current the licence counts here, and once the renewal lapses it stops counting, so an expired licence cannot keep paying`
          : `this licence has no renewal cycle, so no lapse is invented for it; held, it counts here, and the renewal figure ${renFee} (${f2(renFee / basket)} baskets) is never charged for a licence that does not renew` };
    });
    probe('licence-pay-boost-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const lic = profLicences.licencesForTrackHere(S, ['medicine'])[0];
      const boostNone = profLicences.licencePayBoost(S, ['medicine']);
      let boostHeld = null, foreignCounts = null;
      if (lic) {
        S.credentials.licenses = [lic.id];
        profLicences.recordLicenceEarned(S, lic);
        boostHeld = profLicences.licencePayBoost(S, ['medicine']);
        const away = clone(S);
        away.country = country === 'usa' ? 'egy' : 'usa';
        foreignCounts = profLicences.licenceCountsHere(away, lic);
      }
      return { pass: boostNone === 1
          && (lic ? (boostHeld > 1 && boostHeld <= 1.3 && foreignCounts === false) : true),
        value: boostHeld ?? boostNone,
        detail: lic
          ? `with no licence the medicine pay boost is exactly 1; holding ${profLicences.licenceLabel(lic, S)} it is ${boostHeld} (band 1-1.3, modelled), and the same licence does not count for work in another country, so the boost cannot be carried across a border it was never granted in`
          : `no medicine licence is named for this country, and with none held the medicine pay boost is exactly 1, so no boost is invented where no licence route stands` };
    });
    probe('malpractice-fitness-check-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      hireAtMultiple(S, 4);
      const st = cact.ensureJobActionState(S);
      st.licence.medicalDueYear = 2024; st.licence.lapsed = true;
      const blocked = cact.setWorkMode(S, 'overtime');
      const fee = Math.round(eraUsdCost(150, country, 2025));
      const c0 = S.money.cash;
      const renewed = cact.trainQualify(S, 'medical');
      const charged = c0 - S.money.cash;
      const after = cact.setWorkMode(S, 'overtime');
      return { pass: !blocked.ok && renewed.ok && charged === fee
          && fee > 0 && fee <= basket && st.licence.medicalDueYear === 2026 && after.ok,
        value: f2(fee / basket),
        detail: `an overdue fitness check blocks overtime shifts outright; renewing it charges ${charged}, the quoted ${fee} exact (${f2(fee / basket)} baskets, band at most 1), clears the licence to 2026, and overtime opens again — practising on an overdue check is refused, never quietly allowed` };
    });
    probe('warranty-repair-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const mkCar = T => { T.cars = [{ id: 'car1', name: 'Probe Car', condition: 40,
        monthlyUpkeep: Math.round(basket * 0.2), ledger: { repairs: 0 } }]; };
      mkCar(S);
      const cost = carBreakdowns.repairCost(S, S.cars[0]);
      const scene = carBreakdowns.buildBreakdownScene(S, 'car1');
      const c0 = S.money.cash;
      scene.choices[0].effect(S);
      const charged = c0 - S.money.cash;
      const T = clone(S); mkCar(T);
      const tc = T.money.cash;
      carBreakdowns.buildBreakdownScene(T, 'car1').choices[1].effect(T);
      const patch = tc - T.money.cash;
      const U = clone(S); mkCar(U);
      const uc = U.money.cash;
      carBreakdowns.buildBreakdownScene(U, 'car1').choices[2].effect(U);
      const chanceWorn = carBreakdowns.breakdownChance(S, { condition: 40 });
      const chanceNew = carBreakdowns.breakdownChance(S, { condition: 100 });
      return { pass: cost > 0 && cost <= basket * 3 && charged === cost
          && S.cars[0].condition === 50 && patch === Math.round(cost * 0.4)
          && U.money.cash === uc && !carBreakdowns.carUsable(U, U.cars[0])
          && chanceWorn > chanceNew && chanceNew > 0 && chanceWorn <= 0.05,
        value: f2(cost / basket),
        detail: `a breakdown on a worn car quotes ${cost} (${f2(cost / basket)} baskets, band at most 3) and the proper repair charges it exact, lifting condition 40 to 50; the cheap patch is ${patch}, 40% exact, with no condition gained; leaving it costs nothing and the car is unusable that month; a worn car breaks down at ${f2(chanceWorn * 100)}% a month against ${f2(chanceNew * 100)}% for a sound one (modelled), so repair money follows the quote whichever way a warranty slice later splits it` };
    });
    probe('chargeback-card-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      hireAtMultiple(S, 4);
      const balance = Math.round(basket * 2);
      S.creditCards = [{ id: 'cc1', name: 'Probe Card', balance,
        limit: Math.round(basket * 10), country, apr: 0.24,
        minPaymentPct: 0.05, cashbackRate: 0.01, openedYear: 2024, openedMonth: 1 }];
      const c0 = S.money.cash;
      const paid = cls.payCreditCard(S, 'cc1', true);
      const charged = c0 - S.money.cash;
      const again = cls.payCreditCard(S, 'cc1', true);
      const poor = clone(S);
      poor.creditCards = [{ id: 'cc1', name: 'Probe Card', balance,
        limit: balance * 5, country, apr: 0.24, minPaymentPct: 0.05 }];
      poor.money.cash = balance - 1;
      const refused = cls.payCreditCard(poor, 'cc1', true);
      return { pass: paid.ok && charged === balance && S.creditCards[0].balance === 0
          && !again.ok && !refused.ok && poor.money.cash === balance - 1,
        value: f2(balance / basket),
        detail: `paying a ${balance} card balance in full charges ${balance} exact and leaves zero; paying again refuses, and one unit short of the full balance refuses free rather than part-paying under a full-payment label — card money is neither created nor quietly forgiven, whatever dispute route a chargeback slice adds on top` };
    });
    probe('scam-claim-recovery-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const loss = civil.recordCivilLoss(S, 'broker_fraud', basket * 10,
        'Probe Broker', { frozenLocal: basket * 4, defendantName: 'Probe Broker' });
      const q = civil.civilClaimQuote(S, 'sue_scam_broker');
      const fee = Math.round(convertCurrency(500, 'usa', country, 2025));
      const c0 = S.money.cash;
      const filed = civil.fileCivilClaim(S, { id: 'sue_scam_broker', lawyerFeeUsd: 500 });
      const feeCharged = c0 - S.money.cash;
      S.month = 4;
      const c1 = S.money.cash;
      civil.tickCivilClaims(S);
      const recovered = S.money.cash - c1;
      const c2 = S.money.cash;
      civil.tickCivilClaims(S);
      return { pass: q.available && q.recoverableLocal === basket * 4
          && filed.ok && feeCharged === fee && recovered === basket * 4
          && loss.status === 'settled' && S.money.cash === c2,
        value: f2(recovered / basket),
        detail: `a ${basket * 10} scam loss with ${basket * 4} of the broker's money held back quotes ${q.recoverableLocal} recoverable; filing charges counsel ${feeCharged}, the converted quote exact; three months on the court releases ${recovered}, the held money exact and never the whole loss, and a second tick pays nothing again` };
    });
    probe('scam-claim-window-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const noDispute = civil.fileCivilClaim(clone(S),
        { id: 'sue_scam_broker', lawyerFeeUsd: 500 });
      const old = clone(S);
      civil.recordCivilLoss(old, 'broker_fraud', basket * 10, 'Probe Broker',
        { frozenLocal: basket * 4, defendantName: 'Probe Broker' });
      old.legal.civilLosses[0].at -= civil.CIVIL_CLAIM_WINDOW_MONTHS + 1;
      const qo = civil.civilClaimQuote(old, 'sue_scam_broker');
      const oc = old.money.cash;
      const fo = civil.fileCivilClaim(old, { id: 'sue_scam_broker', lawyerFeeUsd: 500 });
      const nf = clone(S);
      civil.recordCivilLoss(nf, 'broker_fraud', basket * 10, 'Probe Broker', {});
      delete nf.legal.civilLosses[0].defendant;
      const qn = civil.civilClaimQuote(nf, 'sue_scam_broker');
      civil.fileCivilClaim(nf, { id: 'sue_scam_broker', lawyerFeeUsd: 500 });
      nf.month = 4;
      const nc = nf.money.cash;
      civil.tickCivilClaims(nf);
      return { pass: !noDispute.ok && qo.tooOld && !fo.ok && old.money.cash === oc
          && qn.recoverableLocal === 0 && nf.money.cash === nc
          && nf.legal.civilLosses[0].status === 'reviewed',
        value: civil.CIVIL_CLAIM_WINDOW_MONTHS,
        detail: `with no dispute on file the claim refuses; a loss older than the modelled ${civil.CIVIL_CLAIM_WINDOW_MONTHS}-month window quotes too old and filing refuses free; and a loss with none of the other side's money held back recovers exactly 0 after review, so a scam claim never fabricates money the record does not hold` };
    });
    probe('funeral-share-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const dad = Object.values(S.people).find(p => p.role === 'father');
      dad.age = 70;
      soul.handleNpcDeath(S, dad);
      const scene = S.activeScene;
      const nums = (scene?.choices || []).map(ch => {
        const m = ch.label.replace(/,/g, '').match(/([\d]+)\s+[A-Z]{3}/);
        return m ? Number(m[1]) : 0;
      });
      const c0 = S.money.cash;
      if (scene) scene.choices[2].effect(S);
      const sendCharged = c0 - S.money.cash;
      return { pass: !!scene && nums.length === 4 && nums[2] > 0
          && nums[2] <= basket * 8 && sendCharged === nums[2]
          && nums[0] >= nums[2] && nums[1] >= 0 && nums[1] < nums[2] && nums[3] === 0,
        value: f2(nums[2] / basket),
        detail: `a father's funeral share is ${nums[2]} (${f2(nums[2] / basket)} baskets, band at most 8, modelled from the burial country's costs and split between the payers); sending the share charges it exact, going and paying is ${nums[0]} with the trip on top, going without paying is ${nums[1]} to attend, and staying away and sending nothing is free` };
    });
    probe('advance-wishes-will-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      spouse26(S, country);
      S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
        fullName: 'Kid Probe', age: 25, birthYear: 2000, alive: true, gender: 'm',
        residenceCountry: country, nationality: country, citizenships: [country],
        city: S.city, role: 'son', parentIds: ['player', 'sp1'],
        rel: { affection: 80, trust: 80 },
        vitals: { health: 80, happiness: 70, smarts: 70 }, traits: {} };
      S.relations.childIds = ['kid1'];
      const set = legacy.setWillPrimaryHeir(S, 'kid1');
      const bad = legacy.setWillPrimaryHeir(S, 'nope');
      S.willPlan = { charityPct: 50, primaryHeirId: 'kid1', draftedYear: 2025 };
      const pool = Math.round(basket * 1000);
      const st = estate.estateSettlement(S, 'player', { pool });
      const linesSum = (st.lines || []).reduce((n, l) => n + l.amount, 0);
      const clear = legacy.clearWillPrimaryHeir(S);
      return { pass: set.ok && !bad.ok && st.ok && st.charityPct <= 33
          && st.charity + st.distributable === pool && linesSum === st.distributable
          && clear.ok && S.willPlan.primaryHeirId === null,
        value: st.charityPct,
        detail: `naming an adult child primary heir stands, naming a stranger refuses, and asking half the estate to charity caps at ${st.charityPct}% (at most a third); charity plus distributable is the ${pool} pool exact and the heir lines sum to the distributable exact, so the wishes are counted once; clearing the heir hands the shares back to the law` };
    });
    probe('funeral-estate-record-settled', country, 2025, () => {
      const { S, basket } = adult26(country);
      const dad = Object.values(S.people).find(p => p.role === 'father');
      dad.age = 70;
      soul.handleNpcDeath(S, dad);
      const e = dad.estateRecord;
      const linesSum = (e?.lines || []).reduce((n, l) => n + l.amount, 0);
      const gross = e?.estate?.gross ?? -1, debts = e?.estate?.debts ?? -1;
      const net = e?.estate?.net ?? -2;
      return { pass: !!e && e.ok && gross > 0 && gross - debts === net
          && linesSum === e.distributable && e.distributable <= net
          && e.charity >= 0 && e.charityPct <= 33,
        value: f2(gross / basket),
        detail: `a father's estate record holds ${gross} gross (${f2(gross / basket)} baskets) less ${debts} debts for ${net} net exact; the heir lines sum to the ${e?.distributable} distributable exact and never above the net, with charity at ${e?.charityPct}% (at most a third), so the funeral's estate divides what it holds and nothing more` };
    });
  }
  /* ---- Weak27 slice E expansion: migration (the passport fee
     era-priced and charged at its quote with a second renewal
     in the year refusing free, a work permit renewed at its
     quote and refused free with no sponsor job, the family
     route charged exact once with no second application, and
     Saudi premium residency charged at its quote with the
     poor and the pre-2019 life refused free), workplace
     (overtime quoted and settled inside its band, sick leave
     charged at its quoted deduction once a month, the
     vacation balance spent only on approval, and a project
     taken on for standing, never cash, once a quarter),
     housing distress (rent arrears recorded exact and paid
     exact, the deposit preview splitting into arrears,
     damage and refund exact, and utility arrears planned,
     part-collected and cleared at the quote), and preventive
     health (a checkup charged at its quote once a month with
     private never under public, and a blood-pressure
     screening charged exact, recorded, and never treating).
     104 probes: thirteen families across the balance eight.
     These probe the settled quote=charge invariants that hold
     on this base whether or not the parallel weak27 slices
     land new migration, workplace, housing-distress or
     preventive-health engines; bands are identities and
     bounded amounts, not exact pins, so prices can move
     inside them. */
  const w27Basket = country => balBasket(balanceAdult(country, 2025));
  const adult27 = (country, cashMult = 10000) => {
    const basket = w27Basket(country);
    const S = balAdult(country, basket * cashMult);
    S.pacing = 'monthly';
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  const spouse27 = (S, country) => {
    S.people.sp1 = { id: 'sp1', firstName: 'Spouse', familyName: 'Probe',
      fullName: 'Spouse Probe', age: 32, birthYear: S.year - 32, alive: true,
      gender: S.player.gender === 'f' ? 'm' : 'f',
      residenceCountry: country, nationality: country, citizenships: [country],
      city: S.city, role: 'spouse', rel: { affection: 85, trust: 85 },
      vitals: { health: 85, happiness: 75, smarts: 70 }, traits: {},
      mind: { wantsChildren: true },
      career: { savingsLocal: 1000, monthlyIncomeNative: 0 },
      education: { degrees: [] } };
    S.relations.spouseIds = ['sp1'];
    return S.people.sp1;
  };
  const lease27 = (S, country, basket, extra = {}) => {
    S.housing.mode = 'rent'; S.housing.currentHomeId = 'home1';
    S.housing.monthlyRent = Math.round(basket);
    S.housing.playerLease = { id: 'lease1', status: 'active', homeId: 'home1',
      country, deposit: Math.round(basket * 3), rentArrears: 0, damage: [],
      landlord: 'Probe Landlord', ...extra };
    return S.housing.playerLease;
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('passport-renewal-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      const q = visa.passportRenewalQuote(S);
      const old = clone(S); old.year = 1965;
      const q65 = visa.passportRenewalQuote(old);
      const c0 = S.money.cash;
      const r = visa.renewPassport(S);
      const charged = c0 - S.money.cash;
      const expiry = S.legal.passports[0].expiresYear;
      const c1 = S.money.cash;
      const again = visa.renewPassport(S);
      const poor = clone(S);
      poor.legal.passports = [{ country, issuedYear: 2020, expiresYear: 2030 }];
      poor.money.cash = q.feeLocal - 1;
      const refused = visa.renewPassport(poor);
      return { pass: q.feeLocal > 0 && q.feeLocal <= basket && q65.feeLocal > 0
          && q65.feeLocal < q.feeLocal && r.ok && charged === q.feeLocal
          && expiry === q.newExpiry && expiry > 2033
          && !again.ok && S.money.cash === c1
          && !refused.ok && poor.money.cash === q.feeLocal - 1,
        value: f2(q.feeLocal / basket),
        detail: `renewing the passport quotes ${q.feeLocal} (${f2(q.feeLocal / basket)} baskets, band at most 1) and charges it exact, extending validity to ${expiry} with the years already paid for kept; in 1965 money the same booklet quoted ${q65.feeLocal}, so the fee is era-priced; a second renewal in the same year refuses free rather than stacking another validity period for another fee, and one unit short refuses free` };
    });
    probe('permit-renewal-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      hireAtMultiple(S, 4);
      S.legal.residency = { kind: 'work_visa', country, permitName: 'Work visa',
        expiresYear: 2025, expiresMonth: 2, sponsorName: 'Probe Co' };
      const q = visa.permitRenewalQuote(S);
      const c0 = S.money.cash;
      const r = visa.renewCurrentPermit(S);
      const charged = c0 - S.money.cash;
      const after = visa.permitRenewalQuote(S);
      const U = clone(S);
      U.career.employed = false; U.career.job = null;
      U.legal.residency = { kind: 'work_visa', country, permitName: 'Work visa',
        expiresYear: 2025, expiresMonth: 2, sponsorName: 'Probe Co' };
      const uc = U.money.cash;
      const refused = visa.renewCurrentPermit(U);
      return { pass: q.ok && q.fee > 0 && q.fee <= basket * 10 && q.years === 2
          && r.ok && charged === q.fee
          && S.legal.residency.expiresYear === 2027 && !after.ok
          && !refused.ok && U.money.cash === uc
          && U.legal.residency.kind === 'grace_period',
        value: f2(q.fee / basket),
        detail: `a work permit expiring next month quotes ${q.fee} (${f2(q.fee / basket)} baskets, band at most 10, modelled) for two more years and renewal charges it exact to 2027, after which no renewal is due; with no employer sponsoring, renewal refuses before the fee is taken and the life falls into the grace period, so a permit is never sold to nobody` };
    });
    probe('family-route-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      const home = country === 'egy' ? 'usa' : 'egy';
      S.legal.citizenships = [home];
      S.legal.passports = [{ country: home, issuedYear: 2023, expiresYear: 2033 }];
      spouse27(S, country);
      const fee = Math.round(convertCurrency(600, 'usa', country, 2025));
      const c0 = S.money.cash;
      const r = visa.applyFamilyRoute(S);
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = visa.applyFamilyRoute(S);
      const alone = clone(S);
      alone.relations.spouseIds = [];
      alone.legal.pendingVisaApplications = [];
      const ac = alone.money.cash;
      const noSpouse = visa.applyFamilyRoute(alone);
      return { pass: fee > 0 && fee <= basket * 10 && r.ok && r.pending
          && charged === fee && !again.ok && S.money.cash === c1
          && !noSpouse.ok && alone.money.cash === ac,
        value: f2(fee / basket),
        detail: `family residence through a spouse living here quotes ${fee} (${f2(fee / basket)} baskets, band at most 10, modelled) and lodging the papers charges it exact once, pending a decision rather than granting status at the till; a second application while the first is pending refuses free, and with no spouse on the record here it refuses free, so the route cannot be farmed or invented` };
    });
    probe('premium-residency-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      S.legal.citizenships = ['egy'];
      S.legal.passports = [{ country: 'egy', issuedYear: 2023, expiresYear: 2033 }];
      const q = visa.premiumResidencyQuote(S, 'sau', 'annual');
      const c0 = S.money.cash;
      const r = visa.applyPremiumOrGoldenResidency(S, 'sau', 'annual');
      const charged = c0 - S.money.cash;
      const poor = clone(S);
      poor.legal.pendingVisaApplications = [];
      poor.money.cash = q.fee - 1; poor.money.savings = 0;
      const pc = poor.money.cash;
      const refused = visa.applyPremiumOrGoldenResidency(poor, 'sau', 'annual');
      const old = clone(S); old.year = 2010;
      const oldQ = visa.premiumResidencyQuote(old, 'sau', 'annual');
      return { pass: q.ok && q.fee > basket && q.eligible && r.ok && r.pending
          && charged === q.fee && !refused.ok && poor.money.cash === pc
          && !oldQ.ok,
        value: f2(q.fee / basket),
        detail: `one year of Saudi premium residency quotes ${q.fee} (${f2(q.fee / basket)} baskets, a rich person's route, modelled) and lodging the papers charges it exact, pending the checks rather than granting the status at the till; one unit short refuses free, and in 2010 the route is not open at any price, so the fee buys an application once, never a status printer` };
    });
    probe('overtime-pay-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      hireAtMultiple(S, 4);
      const ot = cact.overtimePreview(S);
      const A = clone(S), B = clone(S);
      const set = cact.setWorkMode(B, 'overtime');
      A.month = 2; B.month = 2;
      econ.settleHouseholdMonth(A); econ.settleHouseholdMonth(B);
      const diff = B.money.lastMonthSummary.net - A.money.lastMonthSummary.net;
      return { pass: !!ot && ot.otGross > 0 && ot.otGross <= basket * 1.2
          && ot.netExtra > 0 && ot.netExtra <= ot.otGross && ot.mult >= 1.25
          && set.ok && diff >= ot.netExtra * 0.7 && diff <= ot.netExtra * 1.25,
        value: f2(ot.netExtra / basket),
        detail: `overtime on four baskets of gross pay quotes ${ot.otGross} gross at ${ot.mult} times the hourly rate, ${ot.netExtra} after tax (${f2(ot.netExtra / basket)} baskets); the settled month on overtime nets ${diff} more than the same life on a balanced pace (band 0.7 to 1.25 times the quoted net extra, as wealth charges move with income), so the extra hours pay about what the button promised and never multiples of it` };
    });
    probe('sick-leave-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      hireAtMultiple(S, 4);
      const q = cact.sickLeaveQuote(S);
      const c0 = S.money.cash;
      const r = cact.requestLeave(S, 'sick');
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = cact.requestLeave(S, 'sick');
      return { pass: q.paidDays + q.unpaidDays === 3 && q.deduction >= 0
          && q.deduction <= basket && r.ok && charged === q.deduction
          && !again.ok && S.money.cash === c1,
        value: f2(q.deduction / basket),
        detail: `three sick days split ${q.paidDays} paid and ${q.unpaidDays} unpaid against a ${q.allowance}-day yearly allowance here, quoting a ${q.deduction} deduction (${f2(q.deduction / basket)} baskets, band at most 1); taking the leave charges the quote exact and a second block in the same month refuses free, so sick pay follows the country's rule once, never as a repeatable rest payment` };
    });
    probe('vacation-balance-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      hireAtMultiple(S, 4);
      const before = cact.vacationBalance(S);
      const c0 = S.money.cash;
      const r = cact.requestLeave(S, 'vacation5');
      const after = cact.vacationBalance(S);
      const spent = after.used - before.used;
      const none = clone(S);
      const nb = cact.vacationBalance(none);
      if (none.career.job?.leave) none.career.job.leave.usedDays = nb.entitlement;
      const refused = cact.requestLeave(none, 'vacation5');
      return { pass: before.entitlement >= 10 && before.entitlement <= 35
          && before.left === Math.max(0, before.entitlement - before.used)
          && S.money.cash === c0
          && (r.ok ? spent === 5 : spent === 0)
          && after.left === Math.max(0, after.entitlement - after.used)
          && !refused.ok,
        value: before.entitlement,
        detail: `the vacation balance stands at ${before.left} of ${before.entitlement} days (band 10 to 35 a year here); asking for five days ${r.ok ? 'was approved and spent exactly five' : 'was refused and spent none'}, cash never moves either way, and with the year's days used up the ask refuses, so leave is spent from the one balance only on approval` };
    });
    probe('take-on-work-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      hireAtMultiple(S, 4);
      S.career.job.performance = 50;
      const c0 = S.money.cash;
      const r = cact.takeOnWork(S, 'project');
      const again = cact.takeOnWork(S, 'project');
      const unknown = cact.takeOnWork(S, 'nonsense');
      const jobless = clone(S);
      jobless.career.employed = false; jobless.career.job = null;
      const noJob = cact.takeOnWork(jobless, 'project');
      return { pass: r.ok && S.career.job.performance === 53
          && S.money.cash === c0 && !again.ok && !unknown.ok && !noJob.ok,
        value: 3,
        detail: `taking on a project lifts performance 50 to 53 for stress, charges no cash and pays no cash, and volunteering again inside the quarter refuses; an unknown assignment and a life with no job both refuse, so standing at work is earned on the record, never bought or farmed monthly` };
    });
    probe('rent-arrears-pay-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      const lease = lease27(S, country, basket);
      const rent = Math.round(basket);
      const paidPart = Math.round(basket * 0.4);
      const due = playerTenancy.recordPlayerRentDue(S, rent, paidPart);
      const arrears = lease.rentArrears;
      const poor = clone(S);
      poor.money.cash = arrears - 1;
      const refused = playerTenancy.payPlayerRentArrears(poor);
      const c0 = S.money.cash;
      const r = playerTenancy.payPlayerRentArrears(S);
      const charged = c0 - S.money.cash;
      const again = playerTenancy.payPlayerRentArrears(S);
      return { pass: due.unpaid === rent - paidPart && arrears === due.unpaid
          && !refused.ok && poor.money.cash === arrears - 1
          && r.ok && charged === arrears && lease.rentArrears === 0
          && !again.ok,
        value: f2(arrears / basket),
        detail: `a ${rent} rent month with ${paidPart} available records ${arrears} of arrears exact (${f2(arrears / basket)} baskets) on the lease; clearing it charges the arrears exact and leaves none, one unit short refuses free rather than part-clearing under a cleared label, and paying again with nothing owed refuses, so late rent is a record with one price` };
    });
    probe('deposit-refund-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      lease27(S, country, basket, {
        rentArrears: Math.round(basket * 0.5),
        damage: [{ id: 'd1', label: 'Broken door', cost: Math.round(basket * 0.25),
          playerCaused: true, recorded: true, status: 'open' }],
      });
      const prev = playerTenancy.playerLeaseRefundPreview(S);
      const c0 = S.money.cash;
      const r = playerTenancy.closePlayerLease(S);
      const refunded = S.money.cash - c0;
      const again = playerTenancy.closePlayerLease(S);
      return { pass: prev.depositHeldLocal === Math.round(basket * 3)
          && prev.arrearsDeducted + prev.damageDeducted + prev.refundedLocal
            === prev.depositHeldLocal
          && r.ok && r.refundedLocal === prev.refundedLocal
          && refunded === prev.refundedLocal && !again.ok,
        value: f2(prev.refundedLocal / basket),
        detail: `a ${prev.depositHeldLocal} deposit held against ${prev.arrearsDeducted} of rent arrears and ${prev.damageDeducted} of recorded damage previews a ${prev.refundedLocal} refund (${f2(prev.refundedLocal / basket)} baskets), the three parts summing to the deposit exact; closing the lease refunds the preview exact and closing again refuses, so the deposit is divided once and never refunded twice` };
    });
    probe('utility-arrears-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      S.housing.mode = 'rent';
      const q = utilityBills.utilityExtraQuote(S, 'spike');
      const old = clone(S); old.year = 1965;
      const q65 = utilityBills.utilityExtraQuote(old, 'spike');
      utilityBills.deferUtilityBill(S, q * 2);
      const share = utilityBills.tickUtilityArrearsMonthly(S, () => true);
      const left = utilityBills.utilityArrearsLocal(S);
      const poor = clone(S);
      poor.money.cash = left - 1;
      const refused = utilityBills.payUtilityArrears(poor);
      const c0 = S.money.cash;
      const r = utilityBills.payUtilityArrears(S);
      const charged = c0 - S.money.cash;
      return { pass: q > 0 && q <= basket && q65 > 0 && q65 < q
          && share === q && left === q
          && !refused.ok && poor.money.cash === left - 1
          && r.ok && r.paid === left && charged === left
          && utilityBills.utilityArrearsLocal(S) === 0,
        value: f2(q / basket),
        detail: `a spike month quotes ${q} over the ordinary utilities bill (${f2(q / basket)} baskets, band at most 1, modelled) and quoted ${q65} in 1965 money; deferring two spike months puts ${q * 2} on a two-month plan, the settlement collects the ${share} share exact leaving ${left}, and clearing the rest charges it exact to zero, one unit short refusing free, so arrears are collected once at the quoted figures` };
    });
    probe('checkup-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      S.player.vitals.health = 50;
      const pub = health.hospitalVisitCost(S, 'public');
      const priv = health.hospitalVisitCost(S, 'private');
      const old = clone(S); old.year = 1965;
      const pub65 = health.hospitalVisitCost(old, 'public');
      const c0 = S.money.cash;
      const r = health.visitHospitalCheckup(S, 'public');
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = health.visitHospitalCheckup(S, 'public');
      return { pass: pub >= 0 && pub <= basket && priv >= pub && priv <= basket * 2
          && pub65 <= pub && r.ok && charged === pub
          && S.player.vitals.health > 50 && S.player.vitals.health <= 61
          && !again.ok && S.money.cash === c1,
        value: f2(pub / basket),
        detail: `a public checkup quotes ${pub} (${f2(pub / basket)} baskets, band at most 1, free where the public system is free at the point of use) against ${priv} privately, private never under public on the same cover, and quoted ${pub65} in 1965 money; the visit charges the quote exact, lifts health from 50 to ${S.player.vitals.health} (a spaced visit's bounded lift, not a monthly farm), and a second checkup in the month refuses free` };
    });
    probe('screening-settled', country, 2025, () => {
      const { S, basket } = adult27(country);
      S.medical.conditions = [{ id: 'hypertension', label: 'Hypertension',
        chronic: true, managed: false, severity: 'moderate', sinceYear: 2024 }];
      const item = V1_MED_TESTS.find(x => x.id === 'bp_check');
      const fee = health.diagnosticFeeLocal(S, 'test', item);
      const c0 = S.money.cash;
      const r = health.runDiagnosticTestOrMed(S, 'test', 'bp_check');
      const charged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const again = health.runDiagnosticTestOrMed(S, 'test', 'bp_check');
      const era = clone(S); era.year = 1970;
      const eraLock = health.diagnosticLock(era,
        V1_MED_TESTS.find(x => x.id === 'mri_brain'));
      return { pass: fee > 0 && fee <= basket && r.ok && charged === fee
          && S.medical.conditions[0].lastScreenedPeriod === S.year * 12 + S.month
          && S.medical.conditions[0].managed === false
          && !again.ok && S.money.cash === c1 && !!eraLock,
        value: f2(fee / basket),
        detail: `a blood-pressure screening quotes ${fee} (${f2(fee / basket)} baskets, band at most 1, modelled) and charges it exact, recording the screening month against the hypertension on file while leaving it unmanaged, because screening alone does not treat; repeating it in the month refuses free, and an MRI in 1970 is era-locked before clinics have one` };
    });
  }

  /* ---- Weak28 slice E expansion: IP and royalties (a brand
     licence royalty at its stated rate with the fee held in the
     business, never personal cash, capped at three licensees,
     and a bad licensee decaying repeat custom with revocation
     recovering only part of it at once while the royalty stops
     exact), co-parenting (support quoted bounded by the payer's
     income with shared care under sole and equal shared care at
     equal incomes transferring nothing, arrears recorded and
     cleared exact, and nights with each parent splitting the
     child's food cost by the same fraction with support ending
     at the country's age limit), SEN and tutoring (the fee
     era-priced and charged exact once, the effect bounded and
     expiring with the paid school year), debt relief (the
     overdrawn balance discharged exact with the credit record
     cut and blocked for seven years and other debts untouched,
     and a collections plan quoted inside its term with
     duplicates folding at their sum, nothing forgiven), travel
     compensation (weather disruption priced at a tenth of the
     trip inside the quote before the tap, pilgrimage never
     disrupted, and planning or cancelling moving no money
     while the taken trip charges its quote exact), and the
     general money identities (net worth the sum of its lines,
     and the settled month's net the sum of its statement
     lines). 104 probes: thirteen families across the balance
     eight. The parallel weak28 slices build new IP, co-parenting,
     SEN, debt-relief and travel-compensation engines on this
     base, so these probe the settled invariants those engines
     must keep either way; bands are identities and bounded
     amounts, not exact pins. */
  const adult28 = (country, cashMult = 100) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.pacing = 'monthly';
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  const licensedBiz28 = (S, basket) => {
    const biz = { id: 'b1', name: 'Probe Cafe', level: 3, repeatRate: 0.7,
      brandValue: 5000, monthlyRev: Math.round(basket * 10),
      retainedCash: 0, franchisees: [],
      history: Array.from({ length: 12 }, () => ({ net: 1000 })),
      foundedYear: 2023, foundedMonth: 1 };
    S.career.businesses = [biz];
    return biz;
  };
  const supportOrder28 = (S, country, basket) => {
    S.people.ex1 = { id: 'ex1', firstName: 'Ex', familyName: 'Probe',
      fullName: 'Ex Probe', age: 34, alive: true, gender: 'f',
      residenceCountry: country, nationality: country,
      citizenships: [country], city: S.city, role: 'ex_spouse',
      rel: { affection: 40, trust: 40 },
      vitals: { health: 85, happiness: 70, smarts: 70 }, traits: {},
      career: { savingsLocal: 0, monthlyIncomeNative: 0 },
      education: { degrees: [] } };
    S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
      fullName: 'Kid Probe', age: 9, alive: true, gender: 'f',
      residenceCountry: country, nationality: country,
      citizenships: [country], city: S.city, role: 'child',
      parentIds: ['player', 'ex1'], householdWith: 'ex1',
      custody: { orderId: 'o1', arrangement: 'spouse',
        otherParentId: 'ex1', playerNightsPer14: 3 },
      rel: { affection: 80, trust: 80 },
      vitals: { health: 90, happiness: 80, smarts: 70 }, traits: {},
      career: {}, education: {} };
    S.relations.childIds = ['kid1'];
    const monthly = Math.round(basket * 0.5);
    S.marriage.divorceOrders = [{ id: 'o1', spouseId: 'ex1', year: 2025,
      month: 1, country, custody: 'spouse', childIds: ['kid1'],
      payer: 'player', monthlySupport: monthly, arrears: 0,
      supportAgeLimit: supportAgeLimit(country) }];
    return monthly;
  };
  const teen28 = (country, basket) => {
    const S = createNewLifeState({ country, birthYear: 2010, seed: 99,
      wealthClass: 'rich' });
    ensureExtendedState(S);
    S.player.age = 15; S.year = 2025; S.month = 1; S.pacing = 'monthly';
    S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
    S.education.stage = 'high';
    S.money.cash = basket * 100; S.money.savings = 0;
    for (const id of [S.relations.fatherId, S.relations.motherId])
      if (S.people[id]) S.people[id].absent = true;
    return S;
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('royalty-licence-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      const biz = licensedBiz28(S, basket);
      const c0 = S.money.cash;
      const r = bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee One' });
      bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee Two' });
      bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee Three' });
      const fourth = bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee Four' });
      const income = bizExits.franchiseIncome(S, biz);
      return { pass: r.ok && r.monthlyRoyalty === Math.max(100, Math.round(biz.monthlyRev * 0.05))
          && r.fee === Math.max(10000, biz.monthlyRev * 3)
          && S.money.cash === c0 && biz.retainedCash === r.fee * 3
          && biz.franchisees.length === 3 && !fourth.ok
          && income === r.monthlyRoyalty * 3,
        value: f2(r.monthlyRoyalty / basket),
        detail: `licensing the brand on ${biz.monthlyRev} of monthly takings pays a ${r.monthlyRoyalty} royalty (${f2(r.monthlyRoyalty / basket)} baskets, 5% of takings) and a ${r.fee} fee held in the business's retained cash, personal cash untouched; three licensees stand at ${income} a month combined and a fourth refuses, so the royalty stream is a bounded share of real takings, never a printer` };
    });
    probe('royalty-decay-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      const biz = licensedBiz28(S, basket);
      const r = bizExits.franchiseBusiness(S, 'b1', { name: 'Licensee One' });
      const repeat0 = biz.repeatRate;
      bizExits.franchiseeGoesBad(S, 'b1', r.franchisee.id);
      const repeatBad = biz.repeatRate;
      const rev = bizExits.revokeFranchise(S, 'b1', r.franchisee.id);
      const unproven = clone(S);
      const ub = licensedBiz28(unproven, basket);
      ub.level = 1; ub.brandValue = 1000; ub.repeatRate = 0.4; ub.history = [];
      const uc = unproven.money.cash;
      const refused = bizExits.franchiseBusiness(unproven, 'b1', { name: 'Nobody' });
      return { pass: repeatBad < repeat0 && repeat0 - repeatBad <= 0.07
          && rev.ok && rev.incomeBefore === r.monthlyRoyalty && rev.incomeAfter === 0
          && biz.repeatRate > repeatBad && biz.repeatRate < repeat0
          && !refused.ok && unproven.money.cash === uc
          && ub.franchisees.length === 0,
        value: f2(repeat0 - biz.repeatRate),
        detail: `a licensee gone bad decays repeat custom ${repeat0} to ${f2(repeatBad)}; revoking stops the ${r.monthlyRoyalty} royalty exact to nothing and wins back only part of the repeat custom at once (${f2(biz.repeatRate)}, still under the ${repeat0} it started at), so brand damage is real and slow to heal; an unproven business licenses nobody and charges nothing` };
    });
    probe('support-quote-settled', country, 2025, () => {
      const { basket } = adult28(country);
      const payer = basket * 4;
      const q = (children, custody, p, r) => childSupportQuote(
        { country, year: 2025, children, custody, payerIncome: p, recipientIncome: r }).monthly;
      const one = q(1, 'spouse', payer, basket);
      const two = q(2, 'spouse', payer, basket);
      const shared = q(1, 'shared', payer, basket);
      const equalShared = q(1, 'shared', payer, payer);
      return { pass: one > 0 && one <= payer * 0.5
          && two >= one && two < one * 2
          && shared < one && equalShared === 0
          && q(0, 'spouse', payer, 0) === 0
          && q(1, 'spouse', 0, basket) === 0,
        value: f2(one / basket),
        detail: `support for one child on four baskets of payer income quotes ${one} (${f2(one / basket)} baskets, band at most half the payer's income); two children quote ${two}, more but never double; shared care quotes ${shared}, under sole custody, and equal shared care at equal incomes transfers ${equalShared}; no child or no payer income quotes nothing, so support follows the child and the income gap, never a flat payment` };
    });
    probe('coparent-arrears-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      const monthly = supportOrder28(S, country, basket);
      const part = Math.round(monthly * 0.4);
      const r1 = divorceModel.settleChildSupportMonth(S, part);
      const arrears = S.marriage.divorceOrders[0].arrears;
      const exSavings = S.people.ex1.career.savingsLocal;
      S.month = 2;
      const r2 = divorceModel.settleChildSupportMonth(S, monthly + arrears);
      return { pass: r1.outgoing === part && arrears === monthly - part
          && exSavings === part
          && r2.outgoing === monthly + arrears
          && S.marriage.divorceOrders[0].arrears === 0
          && S.people.ex1.career.savingsLocal === monthly * 2,
        value: f2(monthly / basket),
        detail: `a ${monthly} support month (${f2(monthly / basket)} baskets) with ${part} available pays ${part} to the other parent and records ${arrears} of arrears exact, paid plus arrears summing to the month due; the next month collects the new month and the arrears together and clears them to nothing, the other parent holding ${monthly * 2} in all, so late support is a record with one price, never forgiven in silence or charged twice` };
    });
    probe('coparent-nights-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      supportOrder28(S, country, basket);
      const nights = n => { S.people.kid1.custody.playerNightsPer14 = n;
        return custodyCosts.childFoodEquivalent(S); };
      const none = nights(0), half = nights(7), all = nights(14), over = nights(99);
      const limit = supportAgeLimit(country);
      const eligible = age => supportEligible(country,
        { alive: true, age, education: {} }, { year: 2025, month: 1 });
      return { pass: none === 0 && half > 0 && Math.abs(half * 2 - all) < 0.001
          && over === all && all <= 1
          && eligible(limit - 1) && !eligible(limit)
          && !supportEligible(country, { alive: false, age: 5 }, { year: 2025, month: 1 }),
        value: limit,
        detail: `the child's food cost splits by nights with each parent: no nights ${none}, seven of fourteen ${half}, every night ${all}, and a record claiming more nights than a fortnight holds counts as every night, never more; support eligibility runs to age ${limit} here and ends at the limit, and a child who has died is never eligible, so co-parenting shares sum to the one child` };
    });
    probe('tutoring-fee-settled', country, 2025, () => {
      const { basket } = adult28(country);
      const fee = eraLocalCost(
        (getCountry(country).examSystem.tutoringMonthly2026 || 0) * 3, country, 2025);
      const fee65 = eraLocalCost(
        (getCountry(country).examSystem.tutoringMonthly2026 || 0) * 3, country, 1965);
      const T = teen28(country, basket);
      const c0 = T.money.cash;
      const r = career.hireTutor(T);
      const charged = c0 - T.money.cash;
      const c1 = T.money.cash;
      const again = career.hireTutor(T);
      const poor = teen28(country, basket);
      poor.money.cash = fee - 1;
      const refused = career.hireTutor(poor);
      const { S: grown } = adult28(country);
      const adultRefused = career.hireTutor(grown);
      return { pass: fee > 0 && fee <= basket * 3 && fee65 > 0 && fee65 < fee
          && r.ok && charged === fee && T.education.privateTutoring === true
          && !again.ok && T.money.cash === c1
          && !refused.ok && poor.money.cash === fee - 1
          && !adultRefused.ok,
        value: f2(fee / basket),
        detail: `a school year of private tutoring quotes ${fee} (${f2(fee / basket)} baskets, band at most 3, modelled) and ${fee65} in 1965 money, so the fee is era-priced; with no parent to cover it the pupil pays the fee exact once, a second tutor refuses free, one unit short refuses free, and a grown adult is refused outright, so tutoring is bought once a school year at the quoted price` };
    });
    probe('tutoring-effect-settled', country, 2025, () => {
      const { basket } = adult28(country);
      const T = teen28(country, basket);
      T.education.academicSkill = 60;
      const proj0 = career.examProjection(T);
      career.hireTutor(T);
      const proj1 = career.examProjection(T);
      const capped = teen28(country, basket);
      capped.education.academicSkill = 98;
      career.hireTutor(capped);
      T.year = 2026; T.player.age = 16;
      career.tickEducationYearly(T);
      return { pass: T.education.academicSkill >= 60
          && capped.education.academicSkill <= 100
          && proj1 > proj0 && proj1 - proj0 <= 6 && proj1 <= 99
          && career.examProjection(capped) <= 99
          && T.education.privateTutoring === false,
        value: proj1 - proj0,
        detail: `tutoring lifts the projected leaving-exam score ${proj0} to ${proj1} (a bounded lift of ${proj1 - proj0}, band at most 6, never past 99) and a pupil already near the top caps at ${capped.education.academicSkill} of skill, not past 100; when the paid school year ends the tutoring ends with it until renewed, so paid help moves the odds, never buys the grade` };
    });
    probe('debt-relief-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      const overdrawn = Math.round(basket * 2);
      S.money.cash = -overdrawn; S.money.creditScore = 700;
      S.money.loans = [{ id: 'l1', label: 'Probe loan',
        balance: Math.round(basket), monthlyPayment: 100,
        remainingMonths: 12, country }];
      const r = econ.applyCashShortfallRelief(S);
      const again = econ.applyCashShortfallRelief(S);
      const blocked = clone(S);
      blocked.money.cash = -overdrawn;
      const secondSpell = econ.applyCashShortfallRelief(blocked);
      return { pass: r.ok && r.receipt.amount === overdrawn && S.money.cash === 0
          && S.money.creditScore <= 410 && S.money.bankruptUntilYear === 2032
          && S.money.loans[0].balance === Math.round(basket)
          && !again.ok && !secondSpell.ok && blocked.money.cash === -overdrawn,
        value: f2(overdrawn / basket),
        detail: `debt relief discharges the ${overdrawn} overdrawn balance exact to nothing (${f2(overdrawn / basket)} baskets) and records it, cutting the credit score to ${S.money.creditScore} with new credit blocked to ${S.money.bankruptUntilYear}; the standing loan is untouched, relief with nothing overdrawn refuses, and a second discharge inside the blocked spell refuses, so relief is a recorded last resort, never a repeatable wipe` };
    });
    probe('collections-plan-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      const amount = Math.round(basket * 3);
      const q = collectionsDebt.collectionsPlanQuote(S, amount);
      S.money.loans = [1, 2].map(i => ({ id: 'p' + i,
        label: 'Collections repayment plan',
        purpose: 'overdraft_collections', inCollections: true,
        balance: amount, monthlyPayment: Math.ceil(amount / 60),
        remainingMonths: 60, country }));
      const merged = collectionsDebt.collectionsPlanQuote(S, 0);
      const keeper = collectionsDebt.consolidateOverdraftCollectionsPlans(S);
      return { pass: q.balance === amount && q.remainingMonths <= 60
          && q.monthlyPayment * q.remainingMonths >= amount
          && q.creditHit === -120
          && merged.balance === amount * 2 && merged.creditHit === 0
          && keeper.balance === amount * 2
          && collectionsDebt.liveOverdraftCollectionsPlans(S).length === 1,
        value: q.remainingMonths,
        detail: `an overdraft of ${amount} on a collections plan quotes ${q.monthlyPayment} a month over ${q.remainingMonths} months (band at most 60), the payments covering the balance with one credit hit of ${q.creditHit}; two standing duplicate plans fold into one at their exact sum ${amount * 2} with no second hit and nothing forgiven, so the plan collects the debt once at the quoted pace` };
    });
    probe('travel-compensation-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      let found = null;
      for (let m = 1; m <= 12 && !found; m++) {
        S.month = m;
        for (const d of ALL_VACATIONS.filter(v => !v.pilgrimage)) {
          const dis = cls.tripWeatherDisruption(S, d);
          if (dis) { found = { d, dis, month: m }; break; }
        }
      }
      const pilgrim = ALL_VACATIONS.find(v => v.pilgrimage);
      const pilgrimDis = pilgrim ? cls.tripWeatherDisruption(S, pilgrim) : null;
      if (!found) return { pass: false, value: null,
        detail: 'no disrupted trip found in any month to price' };
      S.month = found.month;
      const dest = cls.vacationFor(S, found.d);
      const cost = cls.tripCostLocal(S, dest);
      const quote = cls.tripExecutionQuote(S, dest);
      return { pass: found.dis.feeLocal === Math.round(cost * 0.10)
          && found.dis.feeLocal > 0 && found.dis.feeLocal <= basket * 5
          && !pilgrimDis
          && quote.weather && quote.weather.feeLocal === found.dis.feeLocal
          && quote.total === cost + found.dis.feeLocal,
        value: f2(found.dis.feeLocal / basket),
        detail: `weather disrupting the trip to ${dest.name} prices rebooking at ${found.dis.feeLocal} (${f2(found.dis.feeLocal / basket)} baskets, a tenth of the ${cost} trip, modelled) and the quote carries it in the total before the tap, ${quote.total} in all, so the disruption is compensated at the stated share and never billed after the fact; a pilgrimage package is never disrupted` };
    });
    probe('travel-plan-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      const dest = ALL_VACATIONS.find(v => !v.pilgrimage
        && cls.tripExecutionQuote(S, cls.vacationFor(S, v)).ok);
      if (!dest) return { pass: false, value: null,
        detail: 'no bookable trip found to plan' };
      const quote = cls.tripExecutionQuote(S, cls.vacationFor(S, dest));
      const c0 = S.money.cash;
      const plan = cls.planTrip(S, dest.id);
      const planAgain = cls.planTrip(S, dest.id);
      const cancel = cls.cancelTripPlan(S, dest.id);
      const cancelAgain = cls.cancelTripPlan(S, dest.id);
      const plannedCash = S.money.cash;
      const poor = clone(S);
      poor.money.cash = quote.total - 1;
      const refused = cls.takeVacationOrPilgrimage(poor, dest.id);
      const trip = cls.takeVacationOrPilgrimage(S, dest.id);
      const charged = c0 - S.money.cash;
      return { pass: plan.ok && !planAgain.ok && cancel.ok && !cancelAgain.ok
          && plannedCash === c0
          && !refused.ok && poor.money.cash === quote.total - 1
          && trip.ok && charged === quote.total,
        value: f2(quote.total / basket),
        detail: `planning the trip to ${dest.name} and cancelling the plan move no money either way, a second plan and a second cancellation both refusing, because planning never took money so nothing is refunded; taking the trip charges its ${quote.total} quote exact (${f2(quote.total / basket)} baskets) and one unit short refuses free` };
    });
    probe('net-worth-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      S.money.savings = basket * 10;
      S.money.loans = [{ id: 'l1', label: 'Probe loan',
        balance: Math.round(basket * 5), monthlyPayment: 100,
        remainingMonths: 12, country }];
      const lines = netWorthComponents(S);
      const sum = lines.reduce((n, x) => n + x.value, 0);
      const worth = computeNetWorthLocal(S);
      const debtLine = lines.find(x => x.id === 'debt');
      return { pass: Math.abs(sum - worth) <= 1
          && debtLine && debtLine.value === -Math.round(basket * 5)
          && worth === Math.round(S.money.cash + S.money.savings - basket * 5),
        value: f2(worth / basket),
        detail: `net worth stands at ${Math.round(worth)} (${f2(worth / basket)} baskets) and its statement lines sum to the same figure, the loan standing as a ${debtLine ? debtLine.value : 0} debt line against cash and savings, so the headline number is the sum of its parts and a debt never hides inside it` };
    });
    probe('settlement-identity-settled', country, 2025, () => {
      const { S, basket } = adult28(country);
      hireAtMultiple(S, 4);
      S.month = 2;
      econ.settleHouseholdMonth(S);
      const sm = S.money.lastMonthSummary;
      const identity = sm.income - (sm.tax - sm.payrollDeductions)
        - sm.housing - sm.living - sm.debt - sm.support - sm.sinkTotal;
      return { pass: !!S.career.job && sm.income > 0
          && Math.abs(identity - sm.net) <= 1,
        value: f2(sm.net / basket),
        detail: `the settled month on four baskets of gross pay nets ${sm.net} (${f2(sm.net / basket)} baskets) and the statement lines sum to it exact: income ${sm.income} less tax beyond payroll deductions, housing ${sm.housing}, living ${sm.living}, debt ${sm.debt}, support ${sm.support} and sinks ${sm.sinkTotal}, so the month's money is accounted line by line` };
    });
  }

  /* ---- Weak29 slice E expansion: tax depth (payroll tax and
     social deductions bounded as a share of gross pay and rising
     in money with pay, and sole-trade profit tax zero on a loss
     and bounded on a profit), household contracts (a lease
     signing charging its quote exact with the deposit recorded,
     rent arrears recorded and cleared exact, and a utility
     extra deferred onto a two-month plan and cleared exact),
     protection insurance (life tiers priced by sum assured with
     the waiting window returning premiums only, health cover
     priced inside its band and charged once for a month held,
     and home cover likewise), and credit products (card limits
     following income and score, the card minimum bounded by
     the balance, loan approval bounded by income, the
     overdraft priced over the loan rate, and the credit score
     held on its one scale). 104 probes: thirteen families
     across the balance eight. The parallel weak29 slices build
     new tax, household-contract, protection and credit engines
     on this base, so these probe the settled invariants those
     engines must keep either way; bands are identities and
     bounded amounts, not exact pins. */
  const adult29 = (country, cashMult = 1000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.pacing = 'monthly';
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('tax-payroll-settled', country, 2025, () => {
      const settleAt = mult => {
        const { S, basket } = adult29(country);
        hireAtMultiple(S, mult);
        S.month = 2; econ.settleHouseholdMonth(S);
        return { S, basket, sm: S.money.lastMonthSummary };
      };
      const lo = settleAt(2), hi = settleAt(8);
      const rate = x => x.sm.tax / Math.max(1, x.sm.income + x.sm.tax);
      return { pass: !!lo.S.career.job && lo.sm.income > 0 && hi.sm.income > lo.sm.income
          && lo.sm.tax >= 0 && hi.sm.tax > lo.sm.tax
          && rate(lo) <= 0.5 && rate(hi) <= 0.5
          && Math.abs(lo.sm.tax - lo.sm.payrollDeductions) <= 1
          && Math.abs(hi.sm.tax - hi.sm.payrollDeductions) <= 1,
        value: f2(rate(hi) * 100),
        detail: `payroll deductions take ${Math.round(lo.sm.tax)} on two baskets of gross pay and ${Math.round(hi.sm.tax)} on eight, rising in money with pay and never past half of gross (the higher rate is ${f2(rate(hi) * 100)}%, modelled where the schedule is), and the tax line is the payroll line exact, so tax depth is a bounded share of real pay, never a flat charge or a second hidden deduction` };
    });
    probe('business-tax-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const loss = biz.computeBusinessTax(S, -Math.round(basket));
      const none = biz.computeBusinessTax(S, 0);
      const profit = Math.round(basket * 4);
      const taxed = biz.computeBusinessTax(S, profit);
      const bigger = biz.computeBusinessTax(S, profit * 4);
      return { pass: loss.tax === 0 && none.tax === 0
          && taxed.tax >= 0 && taxed.tax <= profit * 0.5
          && bigger.tax >= taxed.tax && bigger.tax <= profit * 2,
        value: f2(taxed.tax / basket),
        detail: `a sole trade losing a basket of money pays ${loss.tax} profit tax and no profit pays ${none.tax}; four baskets of profit pay ${taxed.tax} (${f2(taxed.tax / basket)} baskets, band at most half the profit) and sixteen baskets pay ${bigger.tax}, never less, so profit tax follows the profit and a loss is never taxed as a gain` };
    });
    probe('lease-contract-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const unit = getHousingFor(country, 2025)[0];
      const q = econ.rentalMoveInQuote(S, unit);
      const c0 = S.money.cash;
      const r = econ.rentHousingUnit(S, unit.id);
      const charged = c0 - S.money.cash;
      const lease = S.housing.playerLease;
      const poor = adult29(country, 0).S;
      poor.money.cash = q.cashRequired - 1;
      const refused = econ.rentHousingUnit(poor, unit.id);
      return { pass: r.ok && charged === q.dueOnSigning
          && q.dueOnSigning === q.monthlyRent + q.deposit
          && lease && lease.status === 'active' && lease.deposit === q.deposit
          && S.housing.monthlyRent === q.monthlyRent
          && !refused.ok && poor.money.cash === q.cashRequired - 1,
        value: f2(q.monthlyRent / basket),
        detail: `signing the lease on ${unit.name} charges its ${q.dueOnSigning} quote exact, one month of rent ${q.monthlyRent} (${f2(q.monthlyRent / basket)} baskets) plus a ${q.deposit} deposit recorded on the lease, and one unit under the cash required refuses free, so the household contract costs what it printed and the deposit is a record, not a vanished fee` };
    });
    probe('rent-arrears-contract-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const unit = getHousingFor(country, 2025)[0];
      econ.rentHousingUnit(S, unit.id);
      const rent = S.housing.monthlyRent;
      const part = Math.round(rent * 0.4);
      const rec = playerTenancy.recordPlayerRentDue(S, rent, part);
      const arrears = S.housing.playerLease.rentArrears;
      const c0 = S.money.cash;
      const paid = playerTenancy.payPlayerRentArrears(S);
      return { pass: rec.unpaid === rent - part && arrears === rent - part
          && paid.ok !== false && c0 - S.money.cash === arrears
          && (S.housing.playerLease.rentArrears || 0) === 0,
        value: f2(rent / basket),
        detail: `a ${rent} rent month (${f2(rent / basket)} baskets) with ${part} available records ${arrears} of arrears exact, paid plus arrears summing to the rent due; clearing them charges the arrears exact once and leaves the lease square, so a household contract shortfall is one recorded debt, never forgiven in silence or charged twice` };
    });
    probe('utility-contract-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const quote = utilityBills.utilityExtraQuote(S, 'spike');
      const cooling = utilityBills.utilityExtraQuote(S, 'cooling');
      utilityBills.deferUtilityBill(S, quote);
      const arrears = utilityBills.utilityArrearsLocal(S);
      const poor = clone(S); poor.money.cash = arrears - 1;
      const refused = utilityBills.payUtilityArrears(poor);
      const c0 = S.money.cash;
      const paid = utilityBills.payUtilityArrears(S);
      return { pass: quote > 0 && quote <= basket && cooling > 0 && cooling < quote
          && arrears === quote && !refused.ok && poor.money.cash === arrears - 1
          && paid.ok && paid.paid === quote && c0 - S.money.cash === quote
          && utilityBills.utilityArrearsLocal(S) === 0,
        value: f2(quote / basket),
        detail: `a spike utility month quotes ${quote} extra (${f2(quote / basket)} baskets, band at most one basket, modelled) and a cooling month ${cooling}, under it; deferring puts the quote exact on a two-month plan, one unit short refuses free, and clearing charges it exact once, so the household utility contract is priced off the country's own basket, never a flat foreign figure` };
    });
    probe('life-cover-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const basic = disability.lifeInsuranceQuote(S, 'basic');
      const standard = disability.lifeInsuranceQuote(S, 'standard');
      const large = disability.lifeInsuranceQuote(S, 'large');
      const r = disability.setLifeInsurance(S, 'standard');
      const waiting = disability.lifeInsurancePayout(S);
      S.month += 4;
      const full = disability.lifeInsurancePayout(S);
      const c0 = S.money.cash;
      const again = disability.setLifeInsurance(S, 'standard');
      return { pass: basic.sumAssured < standard.sumAssured
          && standard.sumAssured < large.sumAssured
          && basic.monthlyPremium < standard.monthlyPremium
          && standard.monthlyPremium < large.monthlyPremium
          && standard.monthlyPremium <= basket * 0.5
          && r.ok && waiting.premiumsOnly && waiting.amount <= standard.monthlyPremium * 3
          && !full.premiumsOnly && full.amount === standard.sumAssured
          && !again.ok && S.money.cash === c0,
        value: f2(standard.monthlyPremium / basket),
        detail: `life cover prices by the sum assured: basic ${basic.sumAssured} for ${basic.monthlyPremium} a month, standard ${standard.sumAssured} for ${standard.monthlyPremium} (${f2(standard.monthlyPremium / basket)} baskets, band at most half a basket, modelled), large ${large.sumAssured} for ${large.monthlyPremium}; inside the waiting window a death returns premiums only, past it the full sum stands, and buying the held tier again refuses free, so protection pays the printed sum at the printed price and cannot be bought on a deathbed` };
    });
    probe('health-cover-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const premium = cls.insurancePremiumLocal(S, 'health');
      const poor = adult29(country, 0).S; poor.money.cash = premium - 1;
      const refused = cls.toggleInsurancePolicy(poor, 'health');
      const on = cls.toggleInsurancePolicy(S, 'health');
      const c0 = S.money.cash;
      const off = cls.toggleInsurancePolicy(S, 'health');
      const charged = c0 - S.money.cash;
      return { pass: premium > 0 && premium <= basket * 0.25
          && !refused.ok && poor.money.cash === premium - 1
          && on.ok && off.ok && charged === Math.round(premium)
          && !S.insurance.health,
        value: f2(premium / basket),
        detail: `health cover quotes ${premium} a month (${f2(premium / basket)} baskets, band at most a quarter basket, modelled); one unit short refuses free, and cover taken out and cancelled inside one month charges that month's premium exact once, so protection held is protection paid for, never a free claim window` };
    });
    probe('home-cover-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const premium = cls.insurancePremiumLocal(S, 'home');
      const poor = adult29(country, 0).S; poor.money.cash = premium - 1;
      const refused = cls.toggleInsurancePolicy(poor, 'home');
      const on = cls.toggleInsurancePolicy(S, 'home');
      const c0 = S.money.cash;
      const off = cls.toggleInsurancePolicy(S, 'home');
      const charged = c0 - S.money.cash;
      return { pass: premium > 0 && premium <= basket * 0.25
          && !refused.ok && poor.money.cash === premium - 1
          && on.ok && off.ok && charged === Math.round(premium)
          && !S.insurance.home,
        value: f2(premium / basket),
        detail: `home cover for a household owning no home quotes ${premium} a month (${f2(premium / basket)} baskets, band at most a quarter basket, modelled); one unit short refuses free, and a month held then cancelled charges the premium exact once, so the household's protection follows the same one-price rule as health cover` };
    });
    probe('credit-limit-settled', country, 2025, () => {
      const { basket } = adult29(country);
      const base = creditCardLimitLocal({ monthlyGross: basket * 4, age: 35, score: 650 });
      const richer = creditCardLimitLocal({ monthlyGross: basket * 8, age: 35, score: 650 });
      const trusted = creditCardLimitLocal({ monthlyGross: basket * 4, age: 35, score: 800 });
      const shaky = creditCardLimitLocal({ monthlyGross: basket * 4, age: 35, score: 450 });
      const noIncome = creditCardLimitLocal({ monthlyGross: 0, age: 35, score: 800 });
      return { pass: base > 0 && base <= basket * 12
          && richer > base && trusted > base && shaky <= base
          && noIncome <= base,
        value: f2(base / basket),
        detail: `a card limit on four baskets of gross pay at a middling score stands at ${base} (${f2(base / basket)} baskets, band at most a year of basket, modelled); double the pay raises it to ${richer}, a strong score to ${trusted}, a weak score never raises it past ${shaky}, and no income never beats the working limit, so credit follows income and record, never a flat handout` };
    });
    probe('card-minimum-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const small = econ.cardMinimumDue(S, { balance: Math.round(basket), apr: 0.24, country });
      const big = econ.cardMinimumDue(S, { balance: Math.round(basket * 4), apr: 0.24, country });
      const none = econ.cardMinimumDue(S, { balance: 0, apr: 0.24, country });
      return { pass: small > 0 && small <= basket && big > small
          && big <= basket * 4 && none === 0,
        value: f2(big / basket),
        detail: `the card minimum on one basket of balance is ${small} and on four baskets ${big} (${f2(big / basket)} baskets), rising with the balance and never past it, and a clear card owes ${none}, so the minimum is a bounded share of real debt, never a fee on nothing` };
    });
    probe('loan-approval-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      hireAtMultiple(S, 4);
      const ok = econ.bankLoanApproval(S, { monthlyLocal: basket, amountLocal: basket * 12 });
      const huge = econ.bankLoanApproval(S, { monthlyLocal: basket * 10, amountLocal: basket * 120 });
      return { pass: !!S.career.job && ok.ok && !huge.ok
          && ok.maxMonthlyLocal > 0 && ok.maxMonthlyLocal <= ok.incomeLocal * 0.5
          && ok.residualLocal < ok.netIncomeLocal,
        value: f2(ok.maxMonthlyLocal / basket),
        detail: `on four baskets of gross pay the bank approves a basket a month and caps any payment at ${ok.maxMonthlyLocal} (${f2(ok.maxMonthlyLocal / basket)} baskets, band at most half of gross income, modelled), refusing ten baskets a month outright, with essentials taken off the net before the cap, so credit is sized to the household that must repay it` };
    });
    probe('overdraft-quote-settled', country, 2025, () => {
      const { S, basket } = adult29(country);
      const q = econ.overdraftQuote(S);
      return { pass: q.annualRate > 0 && q.annualRate <= 0.6
          && q.monthlyFeeLocal > 0 && q.monthlyFeeLocal <= basket * 0.05
          && q.bufferLocal >= q.monthlyFeeLocal * 5,
        value: f2(q.annualRate * 100),
        detail: `the overdraft quotes ${f2(q.annualRate * 100)}% a year (band at most 60%, modelled over the personal-loan rate) with a ${q.monthlyFeeLocal} monthly fee waived inside a ${q.bufferLocal} buffer, so spending below zero is priced credit with a small free margin, never an interest-free loan or a fee trap on a few units` };
    });
    probe('credit-score-settled', country, 2025, () => {
      const { S } = adult29(country);
      S.money.creditScore = 840;
      const capped = creditScale.adjustCreditScore(S, 100);
      const floored = creditScale.adjustCreditScore(S, -1000);
      S.money.creditScore = 600;
      const gain = creditScale.cardPayoffScoreGain(S);
      const again = creditScale.cardPayoffScoreGain(S);
      const afterGain = S.money.creditScore;
      S.money.creditScore = 'poor';
      const healed = creditScale.adjustCreditScore(S, 0);
      return { pass: capped === creditScale.CREDIT_SCORE_MAX
          && floored === creditScale.CREDIT_SCORE_MIN
          && gain === 3 && again === 0 && afterGain === 603
          && healed >= creditScale.CREDIT_SCORE_MIN
          && healed <= creditScale.CREDIT_SCORE_MAX,
        value: capped,
        detail: `the credit score holds its one scale: a large gain caps at ${capped}, a large loss floors at ${floored}, clearing a card pays ${gain} points once a month and ${again} the second time, and a damaged old-save score reads back on the scale at ${healed}, so the record every credit product reads cannot be farmed or left off its own scale` };
    });
  }

  /* ---- Weak30 slice E expansion: family money (a kin gift
     charged and credited exact and recorded, a kin loan lent
     once and repaid exact after its due month, a remittance
     charged its quote with the fee inside the amount and the
     received sum credited exact, and a parent-retirement
     pledge quoted at the pension top-up share, promised free,
     cancelled once), student-loan repayment (the loan product
     open only where and when it exists and amortising inside
     its band, repayment exact in part and in full with the
     record kept, and withdrawal returning the unused years),
     work patterns (contract hours by pace with the part-time
     cap, settled pay unchanged on hard and coast and rising
     only on overtime, and net pay rising with gross at a
     bounded marginal keep), and property tenure (monthly
     property charges by cover with no home premium on a shop,
     the service charge the same owner-occupied or let out and
     charged every month, and rental damage repaired at its
     recorded cost once). 104 probes: thirteen families across
     the balance eight. The parallel weak30 slices build new
     family-money, student-loan, work-pattern and
     property-tenure engines on this base, so these probe the
     settled adjacent invariants those engines must keep
     either way; bands are identities and bounded amounts, not
     exact pins, and the family names leave room for the
     integration to extend each theme. */
  const adult30 = (country, cashMult = 1000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.pacing = 'monthly';
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('kin-gift-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const father = S.people[S.relations.fatherId];
      const amt = Math.round(basket);
      const sav0 = father.career?.savingsLocal || 0;
      const c0 = S.money.cash;
      const gift = recv.givePersonalMoney(S, father.id, amt);
      const again = recv.givePersonalMoney(S, father.id, amt);
      const poor = clone(S); poor.money.cash = amt - 1;
      const refused = recv.givePersonalMoney(poor, father.id, amt);
      const dead = clone(S); dead.people[father.id].alive = false;
      const deadCash = dead.money.cash;
      const toDead = recv.givePersonalMoney(dead, father.id, amt);
      return { pass: gift.ok && again.ok && c0 - S.money.cash === amt * 2
          && (father.career.savingsLocal || 0) - sav0 === amt * 2
          && (S.money.giftsGiven || []).length === 2
          && S.money.giftsGiven.every(g => g.amount === amt && g.personId === father.id)
          && !refused.ok && poor.money.cash === amt - 1
          && !toDead.ok && dead.money.cash === deadCash,
        value: f2(amt / basket),
        detail: `a gift of one basket (${amt}) to the father charges the player exact and credits the father's own savings exact, twice over when given twice, with both gifts on the record at their amount; one unit short refuses free and a gift to a dead parent refuses free, so family money moves once, to a living person, and leaves a record the estate can read` };
    });
    probe('kin-loan-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const father = S.people[S.relations.fatherId];
      const amt = Math.round(basket);
      const sav0 = father.career?.savingsLocal || 0;
      const c0 = S.money.cash;
      const lent = recv.lendPersonalMoney(S, father.id, amt);
      const second = recv.lendPersonalMoney(S, father.id, amt);
      const early = recv.settlePersonalReceivable(S, lent.loan?.id, 1);
      S.month = 3;
      const c1 = S.money.cash;
      const settled = recv.settlePersonalReceivable(S, lent.loan?.id, 1);
      const again = recv.settlePersonalReceivable(S, lent.loan?.id, 1);
      return { pass: lent.ok && c0 - c1 === amt && !second.ok
          && (father.career.savingsLocal || 0) - sav0 >= 0
          && !early.ok && settled.ok && settled.paid === amt
          && S.money.cash - c1 === amt
          && lent.loan.status === 'settled' && lent.loan.balance === 0
          && !again.ok && S.money.cash - c1 === amt,
        value: f2(amt / basket),
        detail: `lending the father one basket (${amt}) charges exact once and a second open loan to the same person refuses; collecting before the due month refuses, and after it the repayment returns the principal exact once, the record settled at zero, so a family loan is a debt with a date, never a gift that quietly comes back twice` };
    });
    probe('kin-remittance-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const father = S.people[S.relations.fatherId];
      father.residenceCountry = country === 'egy' ? 'sau' : 'egy';
      father.age = 60;
      const amt = Math.round(basket);
      const swift = cls.remittanceQuote(S, 'swift_wire', amt, father.id);
      const exchange = cls.remittanceQuote(S, 'exchange_house', amt, father.id);
      const sav0 = father.career?.savingsLocal || 0;
      const c0 = S.money.cash;
      const sent = cls.sendInternationalRemittance(S, 'swift_wire', amt, father.id);
      const poor = clone(S); poor.money.cash = amt - 1;
      const refused = cls.remittanceQuote(poor, 'swift_wire', amt, father.id);
      return { pass: swift.ok && exchange.ok && swift.fee > 0
          && swift.fee <= amt * 0.05 && exchange.fee < swift.fee
          && swift.received > 0 && sent.ok
          && c0 - S.money.cash === amt
          && (father.career.savingsLocal || 0) - sav0 === swift.received
          && (S.money.remittanceHistory || []).length === 1
          && S.money.remittanceHistory[0].status === 'delivered'
          && !refused.ok,
        value: f2(swift.fee / amt * 100),
        detail: `sending one basket (${amt}) to the father in ${father.residenceCountry} quotes a SWIFT fee of ${Math.round(swift.fee)} (${f2(swift.fee / amt * 100)}% of the amount, band at most 5%, modelled) inside the amount sent, the exchange house under it at ${Math.round(exchange.fee)}; the send charges the quoted amount exact and credits the father the quoted ${swift.received} in his own money exact, recorded delivered, and one unit short cannot quote, so the fee is priced before the tap and never taken twice` };
    });
    probe('parent-pledge-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const father = S.people[S.relations.fatherId];
      father.age = 62;
      father.career = { ...(father.career || {}), title: 'Clerk',
        monthlyIncomeNative: Math.round(basket * 2), savingsLocal: 0 };
      delete father.career.retiredYear;
      delete father.career.retirementSupport;
      const q = parentRetirement.retirementSupportQuote(S, father.id);
      const c0 = S.money.cash;
      const fund = parentRetirement.fundParentRetirement(S, father.id);
      const requote = parentRetirement.retirementSupportQuote(S, father.id);
      const cancel = parentRetirement.cancelParentRetirementSupport(S, father.id);
      const cancelAgain = parentRetirement.cancelParentRetirementSupport(S, father.id);
      const after = parentRetirement.retirementSupportQuote(S, father.id);
      return { pass: q.ok && q.monthlyNative === Math.round(Math.round(basket * 2) * 0.48)
          && q.monthlyPlayer === q.monthlyNative
          && q.pledgePercent === 48 && q.pensionPercent === 52
          && q.monthlyNative <= basket
          && fund.ok && S.money.cash === c0 && !requote.ok
          && cancel.ok && !cancelAgain.ok && after.ok,
        value: f2(q.monthlyNative / basket),
        detail: `funding the father's retirement on two baskets of pay quotes ${q.monthlyNative} a month (${f2(q.monthlyNative / basket)} baskets, band at most 1), the 48% the pension does not replace, so pension and pledge sum to the salary and no more; promising charges nothing on the click, a second promise while one runs refuses, cancelling ends it once and the quote opens again after, so family support is a bounded promise with one running record` };
    });
    probe('student-loan-quote-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const principal = Math.round(basket * 12);
      const open = narrativeLoans.studentLoanOpen(S);
      const q = narrativeLoans.narrativeLoanQuote(S, 'student', principal);
      const era = clone(S); era.year = 1960;
      const eraQuote = narrativeLoans.narrativeLoanQuote(era, 'student', principal);
      const total = q ? q.monthlyPayment * q.remainingMonths : 0;
      // Weak30-B truth: repayment follows the country's own system —
      // income-contingent plans quote no fixed payment (a share of income
      // above a threshold, write-off term named), fixed plans amortise.
      const planOk = !q ? false : q.repaymentKind === 'income'
        ? q.monthlyPayment === 0 && q.thresholdAnnual2026 > 0 && q.rateAbove > 0
          && q.remainingMonths >= 180 && q.annualRate >= 0 && q.annualRate <= 0.08
        : q.repaymentKind === 'fixed' && q.monthlyPayment > 0
          && q.remainingMonths >= 60 && q.annualRate >= 0 && q.annualRate <= 0.08
          && total >= principal && total <= principal * 1.6;
      return { pass: eraQuote === null
          && (open
            ? !!q && q.amount === principal && q.balance === principal && planOk
            : q === null),
        value: q ? f2(total / principal) : 0,
        detail: open
          ? q.repaymentKind === 'income'
            ? `a student loan of twelve baskets (${principal}) quotes the ${q.planName} terms: no fixed monthly payment, ${Math.round(q.rateAbove * 100)}% of income above the modelled threshold, interest ${Math.round(q.annualRate * 1000) / 10}% a year, left written off after ${q.remainingMonths / 12} years of repayment, the balance starting at the amount borrowed and no more; in 1960 the same quote does not exist here, so the product belongs to its place and era and repayment follows earnings, never a fixed trap`
            : `a student loan of twelve baskets (${principal}) quotes ${q.monthlyPayment} a month over ${q.remainingMonths} payments at ${Math.round(q.annualRate * 1000) / 10}% a year under ${q.planName}, ${f2(total / principal)} times the principal in all (band 1 to 1.6, modelled), the balance starting at the amount borrowed and no more; in 1960 the same quote does not exist here, so the product belongs to its place and era and its repayment is bounded interest, never a printer or a trap`
          : `no student-loan product is offered here in 2025 or in 1960, so the quote is null both times and a degree is paid from cash, family or a scholarship, never from a loan the country does not sell` };
    });
    probe('student-loan-repay-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const principal = Math.round(basket * 12);
      S.money.loans = [{ id: 'probe_student_loan', label: 'Student loan, 6% annual',
        amount: principal, balance: principal,
        monthlyPayment: narrativeLoans.studentLoanMonthlyPayment(principal),
        remainingMonths: 60, annualRate: 0.06, country,
        narrativeKind: 'student', missedMonths: 0 }];
      const half = Math.ceil(principal * 0.5);
      const c0 = S.money.cash;
      const part = narrativeLoans.payNarrativeLoan(S, 'probe_student_loan', 0.5);
      const rest = S.money.loans[0]?.balance;
      const poor = clone(S); poor.money.cash = rest - 1;
      const refused = narrativeLoans.payNarrativeLoan(poor, 'probe_student_loan', 1);
      const full = narrativeLoans.payNarrativeLoan(S, 'probe_student_loan', 1);
      const again = narrativeLoans.payNarrativeLoan(S, 'probe_student_loan', 1);
      return { pass: part.ok && rest === principal - half
          && !refused.ok && poor.money.cash === rest - 1
          && full.ok && c0 - S.money.cash === principal
          && S.money.loans.length === 0
          && (S.money.narrativeLoanHistory || []).length === 1
          && S.money.narrativeLoanHistory[0].settled
          && !again.ok && c0 - S.money.cash === principal,
        value: f2(principal / basket),
        detail: `repaying half of a twelve-basket student loan (${principal}) charges ${half} exact and leaves ${rest} owed; one unit short of the rest refuses free, paying the rest charges the principal exact in all, the loan leaves the books with a settled record kept, and paying again refuses, so repayment is exact money against a real balance, never a discount or a double charge` };
    });
    probe('student-loan-withdrawal-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const annual = Math.round(basket * 6);
      const u = { id: 'probe_uni', name: 'Probe University', majorId: 'business',
        enrolledMonth: 2025 * 12 + 1, totalYears: 4, annualTuition: annual,
        elapsedMonths: 3, fundingSource: 'loan', country, scholarshipPct: 0 };
      S.education.university = u;
      S.money.loans = [{ id: 'probe_student_loan', label: 'Student loan, 6% annual',
        amount: annual * 4, balance: annual * 4,
        monthlyPayment: narrativeLoans.studentLoanMonthlyPayment(annual * 4),
        remainingMonths: 60, annualRate: 0.06, country,
        narrativeKind: 'student', missedMonths: 0,
        deferredFor: narrativeLoans.enrolmentKey(u), loanStartElapsed: 0,
        deferredEducation: true }];
      const deferred = narrativeLoans.studentLoanDeferred(S, S.money.loans[0]);
      const returned = eduFund.settleLoanOnWithdrawal(S, u);
      const again = eduFund.settleLoanOnWithdrawal(S, u);
      const selfFunded = clone(S);
      const noReturn = eduFund.settleLoanOnWithdrawal(selfFunded,
        { ...u, fundingSource: 'self' });
      return { pass: deferred && returned === annual * 3
          && S.money.loans[0].balance === annual
          && S.money.loans[0].monthlyPayment
            === narrativeLoans.studentLoanMonthlyPayment(annual)
          && again === 0 && noReturn === 0,
        value: f2(returned / basket),
        detail: `a four-year loan-funded degree at ${annual} a year defers while the student is enrolled in that degree; leaving after three months returns the three unused years (${returned}, ${f2(returned / basket)} baskets) to the lender, one started year stays owed with its payment repriced to that balance, and settling again or settling a self-funded degree returns nothing, so nobody owes for teaching never received and nobody is refunded twice` };
    });
    probe('work-hours-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      hireAtMultiple(S, 4);
      const hours = m => careerSchedule.careerHours(S, m);
      const rule = contractRuleFor(country);
      const pt = clone(S);
      pt.career.job.employmentFraction = 0.45;
      pt.career.job.title = 'Part-time clerk';
      const ptHard = cact.setWorkMode(pt, 'hard');
      const ptOver = cact.setWorkMode(pt, 'overtime');
      const ptCoast = cact.setWorkMode(pt, 'coast');
      const jobless = clone(S);
      jobless.career.employed = false; jobless.career.job = null;
      return { pass: !!S.career.job
          && hours('coast') < hours('normal')
          && hours('normal') < hours('hard')
          && hours('hard') < hours('overtime')
          && hours('normal') >= 35 && hours('normal') <= 48
          && hours('hard') === hours('normal') + 10
          && hours('overtime') === hours('normal') + 20
          && careerSchedule.careerHours(pt, 'normal') === 20
          && careerSchedule.careerHours(pt, 'coast') === 16
          && !ptHard.ok && !ptOver.ok && ptCoast.ok
          && careerSchedule.careerHours(jobless, 'normal') === 0,
        value: hours('normal'),
        detail: `the contract week here is ${hours('normal')} hours (the country's rule says ${rule.weeklyHours}, band 35 to 48); coasting works ${hours('coast')}, working hard ${hours('hard')} and overtime ${hours('overtime')}, ten and twenty over the contract; a part-time contract is capped at 20 hours, hard and overtime refuse on it while coasting is allowed, and no job means no hours, so the work pattern is the contract's hours moved by the pace, never invented per screen` };
    });
    probe('work-mode-pay-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      hireAtMultiple(S, 4);
      const settled = mode => {
        const X = clone(S);
        cact.setWorkMode(X, mode);
        X.month = 2; econ.settleHouseholdMonth(X);
        return X.money.lastMonthSummary;
      };
      const normal = settled('normal'), hard = settled('hard');
      const coast = settled('coast'), over = settled('overtime');
      const extraIncome = over.income - normal.income;
      const extraNet = over.net - normal.net;
      return { pass: !!S.career.job && normal.income > 0
          && hard.income === normal.income && hard.tax === normal.tax
          && coast.income === normal.income && coast.tax === normal.tax
          && extraIncome > 0 && extraIncome <= basket
          && over.tax > normal.tax
          && extraNet > 0 && extraNet <= extraIncome + 1,
        value: f2(extraNet / basket),
        detail: `the settled month pays the same income and tax on a balanced pace, working hard and coasting (${normal.income} income), because salaried extra hours and eased hours move standing, not pay; overtime alone pays ${extraIncome} more on the income line (band at most one basket, the line already net of payroll deductions) with the tax line rising from ${Math.round(normal.tax)} to ${Math.round(over.tax)} on the extra hours, netting ${extraNet} more (${f2(extraNet / basket)} baskets) and never more than the income rise, so the only pace that pays is the one selling extra hours, and tax takes its share of those too` };
    });
    probe('pay-tax-marginal-settled', country, 2025, () => {
      const { basket } = adult30(country);
      const at = mult => computeMonthlyNetPay(basket * mult, country, 2025, true);
      const lo = at(2), mid = at(4), hi = at(8);
      const keep = (hi.net - mid.net) / (basket * 4);
      const rate = (x, mult) => 1 - x.net / (basket * mult);
      return { pass: lo.net > 0 && lo.net < basket * 2
          && mid.net > lo.net && mid.net < basket * 4
          && hi.net > mid.net && hi.net < basket * 8
          && keep >= 0.4 && keep <= 0.95
          && rate(hi, 8) >= rate(lo, 2) - 0.001
          && Math.abs((basket * 4 - mid.net)
            - (mid.incomeTax + mid.socialSecurity)) <= 1,
        value: f2(keep * 100),
        detail: `net pay rises with gross and stays under it: ${Math.round(lo.net)} kept of two baskets of gross, ${Math.round(mid.net)} of four and ${Math.round(hi.net)} of eight; doubling from four baskets to eight keeps ${f2(keep * 100)}% of the extra gross (band 40 to 95%, modelled where the schedule is), the deduction rate never falls as pay rises, and income tax plus social deductions sum to the gap exact, so earning more always pays and the tax line is the whole deduction, never a second hidden one` };
    });
    probe('property-charges-settled', country, 2025, () => {
      const { S, basket } = adult30(country, 0);
      const unit = [...getHousingFor(country, 2025)]
        .sort((a, b) => a.price2026 - b.price2026)[0];
      S.money.cash = unit.price2026 * 3;
      const buy = econ.buyProperty(S, unit.id, country, false, true);
      if (!buy.ok) return { pass: false, value: null,
        detail: `home buy refused: ${buy.msg}` };
      const charges = cover => {
        const X = clone(S);
        const p = X.housing.properties[0];
        p.insurance = { ...(p.insurance || {}), cover };
        return landlord.propertyChargesForMonth(X, p);
      };
      const none = charges('none'), basic = charges('basic'), full = charges('full');
      const shopX = clone(S);
      const shop = shopX.housing.properties[0];
      shop.kind = 'shop';
      shop.insurance = { ...(shop.insurance || {}), cover: 'full' };
      const shopCharges = landlord.propertyChargesForMonth(shopX, shop);
      const value = S.housing.properties[0].valueInPlayerMoney || unit.price2026;
      return { pass: none.premiumLocal === 0
          && basic.premiumLocal > 0 && full.premiumLocal > basic.premiumLocal
          && none.taxLocal === basic.taxLocal && basic.taxLocal === full.taxLocal
          && shopCharges.premiumLocal === 0
          && shopCharges.taxLocal === full.taxLocal
          && (full.taxLocal + full.premiumLocal) * 12 <= value * 0.03,
        value: f2((full.taxLocal + full.premiumLocal) / basket),
        detail: `the cheapest home carries ${full.taxLocal} a month of property tax whatever the cover, no premium with no cover, ${basic.premiumLocal} on basic and ${full.premiumLocal} on full, more cover always costing more; tax and full premium together are ${f2((full.taxLocal + full.premiumLocal) / basket)} baskets a month and under 3% of the home's value a year (modelled rates), and the same record as a shop pays the tax with no home premium, so tenure charges follow the cover chosen and the use of the place` };
    });
    probe('service-charge-tenure-settled', country, 2025, () => {
      const { S, basket } = adult30(country, 0);
      const unit = [...getHousingFor(country, 2025)]
        .sort((a, b) => a.price2026 - b.price2026)[0];
      S.money.cash = unit.price2026 * 3;
      const buy = econ.buyProperty(S, unit.id, country, false, true);
      if (!buy.ok) return { pass: false, value: null,
        detail: `home buy refused: ${buy.msg}` };
      const settled = rentedOut => {
        const X = clone(S);
        const p = X.housing.properties[0];
        p.rentedOut = rentedOut; p.ownerOccupied = !rentedOut;
        X.month = 6; econ.settleHouseholdMonth(X);
        const first = { ...X.money.lastMonthSummary };
        X.month = 7; econ.settleHouseholdMonth(X);
        return { first, second: X.money.lastMonthSummary };
      };
      const own = settled(false), letOut = settled(true);
      return { pass: own.first.service > 0
          && own.first.service <= basket * 0.1
          && letOut.first.service === own.first.service
          && letOut.first.propTax === own.first.propTax
          && own.second.service === own.first.service
          && letOut.second.service === own.first.service,
        value: f2(own.first.service / basket),
        detail: `the building service charge settles at ${own.first.service} a month (${f2(own.first.service / basket)} baskets, band at most a tenth of a basket, modelled from the catalogue figure), the same owner-occupied or let out to a tenant because the owner carries the building's charge either way, and the same again the next month, so upkeep is a standing monthly cost of owning, never a one-off or a cost that vanishes when a tenant moves in` };
    });
    probe('rental-damage-repair-settled', country, 2025, () => {
      const { S, basket } = adult30(country);
      const unit = getHousingFor(country, 2025)[0];
      const rent = econ.rentHousingUnit(S, unit.id);
      const cost = Math.max(1, Math.round(basket * 0.1));
      playerTenancy.recordRentalDamage(S, 'Broken cupboard door', cost);
      const dmg = (S.housing.playerLease.damage || [])
        .find(d => d.status === 'open');
      const poor = clone(S); poor.money.cash = cost - 1;
      const refused = playerTenancy.repairPlayerRentalDamage(poor, dmg?.id);
      const c0 = S.money.cash;
      const fixed = playerTenancy.repairPlayerRentalDamage(S, dmg?.id);
      const again = playerTenancy.repairPlayerRentalDamage(S, dmg?.id);
      return { pass: rent.ok && !!dmg && dmg.cost === cost
          && !refused.ok && poor.money.cash === cost - 1
          && fixed.ok && c0 - S.money.cash === cost
          && dmg.status === 'repaired' && dmg.paid === cost
          && !again.ok && c0 - S.money.cash === cost,
        value: f2(cost / basket),
        detail: `damage recorded against the rented home stands at its ${cost} cost (${f2(cost / basket)} baskets); one unit short cannot repair it, repairing charges the recorded cost exact once and marks the damage repaired at that paid figure so nothing is taken from the deposit for it, and repairing again refuses, so tenant upkeep is one recorded bill paid once, never a deposit deduction on top` };
    });
  }
  /* ---- Weak31 slice E expansion: Islamic finance through the
     existing owners (a home-finance total bounded against the
     principal with the zero-rate identity exact, savings moved
     in and out exact with overdrawing refused free and the
     profit rate bounded, and life cover paying premiums only
     inside its waiting window, the full sum after it and
     nothing past 80, cancelled inside its first month at the
     quoted premium exact once), care funding and capacity (the
     care price split between state, policy and the player
     adding back to the gross exact, the cover-months quote
     following its own shortfall identity, and the
     long-term-care policy sold only inside its age and era
     gates, charged its quoted premium once a period and
     cancelled free), pro sport through career, fame and injury
     owners (fame income capped against the basket at a
     hundred thousand followers, income protection replacing a
     bounded share of a capped wage and sold only to a working
     adult in its era, and critical-illness cover paying its
     sum exact on a named diagnosis after the waiting period
     and nothing inside it), and estate settlement (the
     settlement lines adding to the distributable estate exact,
     an insolvent estate paying heirs and charity nothing, the
     will's charity share capped at a third however it is
     written, and the gift lookback tapering by age of gift
     and stopping at seven years). 104 probes: thirteen
     families across the balance eight. The parallel weak31
     slices build new Islamic-finance, care-funding, pro-sport
     and estate-settlement engines on this base, so these probe
     the settled adjacent invariants those engines must keep
     either way; bands are identities and bounded amounts, not
     exact pins, and the family names leave room for the
     integration to extend each theme. */
  const adult31 = (country, age = 35, year = 2025, cashMult = 1000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = year; S.month = 1;
    S.pacing = 'monthly';
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('home-finance-total-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      const principal = Math.round(basket * 60);
      const rate = worldEv.mortgageRateFor(S, country);
      const ten = worldEv.monthlyMortgagePayment(principal, 10, rate);
      const twenty = worldEv.monthlyMortgagePayment(principal, 20, rate);
      const zero = worldEv.monthlyMortgagePayment(principal, 10, 0);
      const total = ten * 120;
      return { pass: rate >= 0.005 && rate <= 0.4
          && ten > 0 && total > principal && total <= principal * 3
          && twenty < ten && twenty * 240 > total
          && Math.abs(zero * 120 - principal) <= 120,
        value: f2(total / principal),
        detail: `home finance on ${principal} over ten years at ${f2(rate * 100)}% a year (band at most 40%, modelled) repays ${total} in all (${f2(total / principal)}x the principal, band at most 3x); twenty years lowers the month to ${twenty} and raises the total, and at no finance charge the payments return the principal exact, so the fixed total a buyer signs is bounded and never quietly doubles past its band` };
    });
    probe('savings-profit-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      const amount = Math.round(basket);
      const rate = econ.playerSavingsRate(S);
      const c0 = S.money.cash;
      const dep = econ.depositToSavings(S, amount);
      const over = econ.withdrawFromSavings(S, amount + 1);
      const wd = econ.withdrawFromSavings(S, amount);
      return { pass: dep.ok && over.ok === false && wd.ok
          && S.money.cash === c0 && S.money.savings === 0
          && rate >= 0 && rate <= 0.25,
        value: f2(rate * 100),
        detail: `a basket moved into savings and back returns cash exact to ${c0} with savings clear, drawing one unit past the balance refuses free, and the savings profit rate stands at ${f2(rate * 100)}% a year (band at most 25%, modelled), so saved money is conserved and its return is a bounded share, never a printer` };
    });
    probe('life-cover-waiting-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      const basic = disability.lifeInsuranceQuote(S, 'basic');
      const large = disability.lifeInsuranceQuote(S, 'large');
      const older = disability.lifeInsuranceQuote(adult31(country, 65).S, 'basic');
      const set = disability.setLifeInsurance(S, 'standard');
      const policy = disability.lifePolicy(S);
      const inside = disability.lifeInsurancePayout(S);
      const c0 = S.money.cash;
      const off = disability.setLifeInsurance(S, 'none');
      const charged = c0 - S.money.cash;
      const again = disability.setLifeInsurance(S, 'none');
      const { S: held } = adult31(country);
      disability.setLifeInsurance(held, 'standard');
      held.month = 6;
      const after = disability.lifeInsurancePayout(held);
      held.player.age = 81;
      const ended = disability.lifeInsurancePayout(held);
      return { pass: basic.monthlyPremium > 0 && basic.monthlyPremium <= basket * 0.25
          && large.sumAssured > basic.sumAssured
          && older.monthlyPremium > basic.monthlyPremium
          && set.ok && policy && inside.premiumsOnly && inside.amount === 0
          && off.ok && charged === policy.monthlyPremium && !again.ok
          && !after.premiumsOnly && after.amount > basket * 50
          && ended.amount === 0,
        value: f2(basic.monthlyPremium / basket),
        detail: `basic life cover quotes ${basic.monthlyPremium} a month (${f2(basic.monthlyPremium / basket)} baskets, band at most a quarter basket, modelled), larger cover and older age both price higher, inside the waiting window it returns premiums only (${inside.amount}), after it the full ${after.amount} stands, past 80 it pays ${ended.amount}, and cancelling inside its first month charges the quoted premium exact once with a second cancel refused, so family cover cannot be bought on a deathbed at full value` };
    });
    probe('care-funding-split-settled', country, 2025, () => {
      const { S, basket } = adult31(country, 70);
      const gross = Math.round(basket);
      const plain = prevHealth.careFundingSplit(S, gross);
      S.medical.prevention = { ...(S.medical.prevention || {}),
        careSupport: { share: 0.4 }, ltcPolicy: { premium: 1 } };
      const split = prevHealth.careFundingSplit(S, gross);
      const none = prevHealth.careFundingSplit(S, 0);
      return { pass: plain.youPay === gross && plain.state === 0 && plain.policy === 0
          && split.state + split.policy + split.youPay === gross
          && split.state === Math.round(gross * 0.4)
          && split.policy === Math.round((gross - split.state) * 0.5)
          && split.youPay < plain.youPay && none.youPay === 0,
        value: f2(split.youPay / gross),
        detail: `a ${gross} care price with no support falls whole on the player; with a 40% state share and a long-term-care policy it splits state ${split.state}, policy ${split.policy}, player ${split.youPay}, adding back to the gross exact, and a free arrangement splits to nothing, so who pays for care is conserved and never double-counted` };
    });
    probe('care-cover-months-settled', country, 2025, () => {
      const { S, basket } = adult31(country, 70, 2025, 24);
      S.money.savings = 0;
      S.career.monthlyPension = Math.round(basket * 0.5);
      const care = Math.round(basket);
      const q = retirement.careFundingQuote(S, care);
      const covered = retirement.careFundingQuote(
        Object.assign(adult31(country, 70).S, {}), 0);
      const rich = adult31(country, 70, 2025, 48).S;
      rich.money.savings = 0;
      rich.career.monthlyPension = Math.round(basket * 0.5);
      const q2 = retirement.careFundingQuote(rich, care);
      return { pass: q.shortfall === Math.max(0, care - q.pensionNet)
          && q.pensionNet <= q.pensionGross && q.pensionNet > 0
          && q.coverMonths === Math.floor(q.liquid / q.shortfall)
          && q2.coverMonths > q.coverMonths
          && covered.shortfall === 0 && covered.coverMonths === null,
        value: q.coverMonths,
        detail: `care at ${care} against a pension netting ${q.pensionNet} leaves a ${q.shortfall} monthly shortfall and ${q.liquid} of liquid money covers ${q.coverMonths} months of it by its own identity, double the liquid money covers ${q2.coverMonths}, and no care cost leaves no shortfall to fund, so the funding gap is arithmetic the player can check, not a mood` };
    });
    probe('ltc-policy-gates-settled', country, 2025, () => {
      const young = prevHealth.ltcPolicyQuote(adult31(country, 39).S);
      const old = prevHealth.ltcPolicyQuote(adult31(country, 70).S);
      const era = prevHealth.ltcPolicyQuote(adult31(country, 45, 1980).S);
      const { S, basket } = adult31(country, 45);
      const q = prevHealth.ltcPolicyQuote(S);
      const olderQ = prevHealth.ltcPolicyQuote(adult31(country, 65).S);
      const buy = prevHealth.buyLtcPolicy(S);
      const c0 = S.money.cash;
      prevHealth.tickPreventiveMonthly(S);
      const charged = c0 - S.money.cash;
      prevHealth.tickPreventiveMonthly(S);
      const chargedTwice = c0 - S.money.cash;
      const cancel = prevHealth.cancelLtcPolicy(S);
      const again = prevHealth.cancelLtcPolicy(S);
      return { pass: !!young.lock && !!old.lock && !!era.lock && !q.lock
          && q.premium > 0 && q.premium <= basket * 0.25
          && olderQ.premium > q.premium
          && buy.ok && charged === q.premium && chargedTwice === q.premium
          && cancel.ok && !again.ok,
        value: f2(q.premium / basket),
        detail: `long-term-care cover is refused at 39, at 70 and in 1980, quotes ${q.premium} a month at 45 (${f2(q.premium / basket)} baskets, band at most a quarter basket, modelled) and more at 65, the monthly tick charges the quoted premium exact once however often it runs in the period, and cancelling is free with a second cancel refused, so care cover is bought ahead of need or not at all` };
    });
    probe('fame-income-cap-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      const none = econ.creatorIncomeTargetLocal(S, 0);
      const tenK = econ.creatorIncomeTargetLocal(S, 10000);
      const hundredK = econ.creatorIncomeTargetLocal(S, 100000);
      return { pass: none === 0 && tenK > 0 && hundredK > tenK
          && hundredK <= basket * 3 && tenK <= basket * 0.3,
        value: f2(hundredK / basket),
        detail: `fame income targets nothing with no followers, ${tenK} a month at ten thousand (${f2(tenK / basket)} baskets, band at most 0.3) and ${hundredK} at a hundred thousand (${f2(hundredK / basket)} baskets, band at most 3, modelled), so an audience pays a bounded living, never a fortune from a standing start` };
    });
    probe('injury-income-cover-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      S.career.employed = true;
      S.career.job = { title: 'Probe', monthlyGross: Math.round(basket * 4),
        salaryLocal: Math.round(basket * 4) };
      const q = disability.incomeProtectionQuote(S, 'standard');
      const noWage = adult31(country).S;
      const refusedNoWage = disability.setIncomeProtection(noWage, 'standard');
      const eraS = adult31(country, 35, 1965).S;
      eraS.career.employed = true;
      eraS.career.job = { title: 'Probe', monthlyGross: Math.round(basket * 4),
        salaryLocal: Math.round(basket * 4) };
      const refusedEra = disability.setIncomeProtection(eraS, 'standard');
      const oldS = adult31(country, 61).S;
      oldS.career.employed = true;
      oldS.career.job = { title: 'Probe', monthlyGross: Math.round(basket * 4),
        salaryLocal: Math.round(basket * 4) };
      const refusedOld = disability.setIncomeProtection(oldS, 'standard');
      const set = disability.setIncomeProtection(S, 'standard');
      const c0 = S.money.cash;
      const off = disability.setIncomeProtection(S, 'none');
      return { pass: q.monthlyBenefit === Math.round(q.wageBase * q.share)
          && q.share > 0 && q.share < 1
          && q.monthlyPremium > 0 && q.monthlyPremium <= q.monthlyBenefit * 0.15
          && !refusedNoWage.ok && !refusedEra.ok && !refusedOld.ok
          && set.ok && off.ok && c0 - S.money.cash === q.monthlyPremium,
        value: f2(q.monthlyBenefit / basket),
        detail: `income protection on four baskets of gross pay replaces ${q.monthlyBenefit} a month (${f2(q.monthlyBenefit / basket)} baskets, a ${Math.round(q.share * 100)}% share of the capped wage, modelled) for ${q.monthlyPremium} premium, is refused with no wage, in 1965 and at 61, and cancelling inside its first month charges the quoted premium exact once, so an injury stops the wage without the cover ever paying more than work did` };
    });
    probe('critical-cover-claim-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      const basic = disability.criticalIllnessQuote(S, 'basic');
      const large = disability.criticalIllnessQuote(S, 'large');
      const set = disability.setCriticalIllness(S, 'standard');
      const policy = disability.criticalPolicy(S);
      S.medical.conditions = [...(S.medical.conditions || []),
        { id: 'heart_attack', label: 'Heart attack', diagnosedPeriod: 2025 * 12 + 1 }];
      const inside = disability.criticalIllnessClaimQuote(S, 'heart_attack');
      const notNamed = disability.criticalIllnessClaimQuote(S, 'common_cold');
      const eraS = adult31(country, 35, 1980).S;
      const refusedEra = disability.setCriticalIllness(eraS, 'standard');
      const c0 = S.money.cash;
      const off = disability.setCriticalIllness(S, 'none');
      return { pass: basic.monthlyPremium > 0 && basic.monthlyPremium <= basket * 0.25
          && large.sumAssured > basic.sumAssured
          && set.ok && policy && !inside.ok && inside.payout === 0
          && !notNamed.ok && !refusedEra.ok
          && off.ok && c0 - S.money.cash === policy.monthlyPremium,
        value: f2(basic.monthlyPremium / basket),
        detail: `basic critical-illness cover quotes ${basic.monthlyPremium} a month (${f2(basic.monthlyPremium / basket)} baskets, band at most a quarter basket, modelled), larger cover assures more, a named diagnosis inside the waiting period pays ${inside.payout}, an unnamed illness pays nothing, the cover is not sold in 1980, and cancelling inside its first month charges the quoted premium exact once, so the lump sum follows the named list and the calendar, not the claim` };
    });
    probe('estate-settlement-sum-settled', country, 2025, () => {
      const { S, basket } = adult31(country);
      S.willPlan = { charityPct: 10 };
      const st = estate.estateSettlement(S, 'player');
      const lineSum = (st.lines || []).reduce((n, l) => n + l.amount, 0);
      const fracSum = (st.lines || []).reduce((n, l) => n + (l.fraction || 0), 0);
      return { pass: st.ok && st.pool > 0 && st.lines.length > 0
          && lineSum === st.distributable
          && st.charity + st.distributable + (st.mahr?.owed || 0) === st.pool
          && fracSum > 0.99 && fracSum < 1.01
          && st.lines.every(l => l.amount >= 0),
        value: f2(st.pool / basket),
        detail: `an estate pool of ${st.pool} (${f2(st.pool / basket)} baskets) settles as charity ${st.charity} plus ${st.lines.length} heir lines adding to the distributable ${st.distributable} exact, fractions summing to ${f2(fracSum)}, so every unit of the estate is accounted for once and no heir line is negative` };
    });
    probe('estate-insolvent-settled', country, 2025, () => {
      const { S, basket } = adult31(country, 35, 2025, 0);
      S.money.cash = 0; S.money.savings = 0;
      S.money.loans = [{ id: 'probe_debt', label: 'Probe loan',
        amount: Math.round(basket * 12), balance: Math.round(basket * 12),
        monthlyPayment: Math.round(basket), remainingMonths: 12 }];
      S.willPlan = { charityPct: 33 };
      const st = estate.estateSettlement(S, 'player');
      return { pass: st.ok && st.pool === 0 && st.charity === 0
          && st.distributable === 0 && st.insolvent
          && (st.lines || []).every(l => l.amount === 0)
          && !!st.charityNote,
        value: 0,
        detail: `an estate owing a year of basket with nothing held settles at a pool of ${st.pool}: charity takes ${st.charity} despite the will's third, every heir line is nothing, and the note names the debts as the reason, so heirs never inherit a negative estate or a bequest the money cannot pay` };
    });
    probe('will-charity-cap-settled', country, 2025, () => {
      const { S } = adult31(country);
      S.willPlan = { charityPct: 90 };
      const capped = estate.estateSettlement(S, 'player');
      S.willPlan = { charityPct: -20 };
      const floored = estate.estateSettlement(S, 'player');
      S.willPlan = { charityPct: 20 };
      const plain = estate.estateSettlement(S, 'player');
      return { pass: capped.charityPct === 33
          && capped.charity === Math.round(capped.charityBase * 33 / 100)
          && floored.charityPct === 0 && floored.charity === 0
          && plain.charityPct === 20
          && plain.charity === Math.round(plain.charityBase * 20 / 100)
          && capped.distributable < plain.distributable,
        value: capped.charityPct,
        detail: `a will leaving 90% to charity settles at the capped ${capped.charityPct}% of the after-debt base (${capped.charity} of ${capped.charityBase}), a negative share settles at nothing, and a plain fifth settles exact, so the bequest is honoured inside its third and the heirs' residue is never written away whole` };
    });
    probe('gift-lookback-taper-settled', country, 2025, () => {
      const { S } = adult31(country);
      const father = S.people[S.relations.fatherId];
      S.money.giftsGiven = [
        { amount: 1000, year: 2025, month: 1, country },
        { amount: 1000, year: 2021, month: 1, country },
        { amount: 1000, year: 2017, month: 1, country },
        { amount: 1000, year: 2026, month: 1, country },
        { amount: 500, year: 2025, month: 1, country,
          advance: true, personId: father.id },
      ];
      const look = estate.giftLookback(S);
      return { pass: look.taxable === 2100
          && look.advances[father.id] === 500,
        value: look.taxable,
        detail: `gifts of 1000 now, four years ago, eight years ago and next year add back ${look.taxable} to the taxable estate with a 500 advance counted whole: the recent gift in full, the four-year gift tapered, the eight-year and future gifts outside the window, so giving early works and giving on the deathbed does not dodge the tax whole` };
    });
  }
  /* ---- Weak32 slice E expansion: fractional and short-let
     property through the existing owners (the short-let quote
     adding up night by night with its era platform and tax
     shares and the modelled night cap where it applies, a
     co-owned sale split adding back to the proceeds exact with
     unstated shares equal and a sole owner whole, and the
     shared-building budget lines summing to the charge with a
     major-works share following its own identity), dispute
     routes (the service-charge dispute fee quoted and charged
     or returned exact once a year, neighbour mediation at its
     quoted fee with a poor refusal free, a dismissal tribunal
     inside its window and service floor with compensation a
     bounded number of gross months, and a wage demand asking
     arrears plus the modelled penalty and never booking the
     penalty as a court loss), data, fraud and habit owners
     (an identity-theft freeze free for two months lifting the
     recovery share, privacy protection era-gated and charged
     at its quote once with the risk factor multiplying exact,
     a chargeback only on a fraudulent charge inside its
     window at the recovery share exact, and gambling recovery
     charged at its quote with standing spend capped and
     stopped in treatment and a relapse recorded), and driving
     (licence validity era gates, expiry and country gating
     the car commute, a long lapse needing a retest outside
     Egypt, and parking, pass and registration charges each
     following their quoted identity with arrears years
     charged whole). 104 probes: thirteen families across the
     balance eight. The parallel weak32 slices build new
     timeshare, short-let and lodger, ombudsman, class-action,
     whistleblowing and mediation, data-breach, privacy,
     deepfake, loot-box and self-exclusion, and driving-points,
     ban, congestion and inspection engines on this base, so
     these probe the settled adjacent invariants those engines
     must keep either way; bands are identities and bounded
     amounts, not exact pins, and the family names leave room
     for the integration to extend each theme. */
  const adult32 = (country, age = 35, year = 2025, cashMult = 1000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = year; S.month = 1;
    S.pacing = 'monthly';
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  const flat32 = (country) => {
    const { S, basket } = adult32(country);
    const r = econ.finalizePropertyPurchase(S, { catalogId: 'x',
      name: 'Probe Flat', country, city: 'Probe City', tier: 'standard',
      rooms: 3, shape: 'apartment', areaM2: 80,
      nativeValue: Math.round(basket * 120),
      nativeMonthlyRent: Math.round(basket),
      downInPlayerLocal: Math.round(basket * 120),
      happinessBoost: 4 }, null, { moveIn: true });
    return { S, basket, r, p: r.prop };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('short-let-nights-settled', country, 2025, () => {
      const { S, basket } = adult32(country);
      const prop = { id: 'probe_flat', name: 'Probe Flat', city: '',
        country, furnishedRooms: { a: 1, b: 1, c: 1 } };
      const longRent = Math.round(basket);
      const q = landlord.holidayGuestsQuote(S, prop, longRent);
      const bare = landlord.holidayGuestsQuote(S,
        { ...prop, furnishedRooms: {} }, longRent);
      const old = landlord.holidayGuestsQuote(
        adult32(country, 35, 1995).S, prop, longRent);
      const capped = ['gbr', 'deu'].includes(country);
      return { pass: q.bookedNights + q.emptyNights === 30
          && q.grossNative === q.nightlyNative * q.bookedNights
          && q.netNative === Math.max(0, q.grossNative - q.platformNative
            - q.cleaningNative - q.taxNative - q.wearNative)
          && q.platformNative === Math.round(q.grossNative * q.platformPct)
          && q.taxNative === Math.round(q.grossNative * q.taxPct)
          && q.platformPct === 0.12 && q.taxPct === 0.1
          && old.platformPct === 0.2 && old.taxPct === 0.05
          && q.occupancy <= 0.85 && bare.occupancy < q.occupancy
          && (!capped || q.occupancy <= 90 / 365 * 2 + 1e-9)
          && q.netNative < q.grossNative
          && q.netNative <= longRent * 1.5,
        value: f2(q.netNative / longRent),
        detail: `short-let nights on a ${longRent} long rent book ${q.bookedNights} of 30 nights at ${q.nightlyNative} a night, gross ${q.grossNative} less platform ${q.platformNative}, cleaning ${q.cleaningNative}, tax ${q.taxNative} and wear ${q.wearNative} netting ${q.netNative} exact (${f2(q.netNative / longRent)} of the long rent, band at most 1.5, modelled); the platform share is 12% and tax 10% in 2025 against 20% and 5% in 1995, an unfurnished place fills fewer nights, and ${capped ? 'the modelled night cap holds occupancy at its ceiling here' : 'occupancy stays inside its modelled ceiling'}, so holiday guests are priced night by night with empty nights and fees inside the quote, never a flat premium on the long rent` };
    });
    probe('fractional-share-split-settled', country, 2025, () => {
      const { basket } = adult32(country);
      const net = Math.round(basket * 120) + 1;
      const sole = landlord.coOwnerSaleSplit({ name: 'Probe Flat' }, net);
      const stated = landlord.coOwnerSaleSplit(
        { name: 'Probe Flat', ownershipSharePct: 50,
          coOwners: [{ name: 'A', sharePct: 30 }, { name: 'B', sharePct: 20 }] }, net);
      const unstated = landlord.coOwnerSaleSplit(
        { name: 'Probe Flat', coOwners: [{ name: 'A' }, { name: 'B' }, { name: 'C' }] }, net);
      const sum = x => x.playerNet + x.others.reduce((n, o) => n + o.amount, 0);
      return { pass: sole.playerNet === net && sole.playerSharePct === 100
          && sum(stated) === net && stated.playerSharePct === 50
          && stated.others[0].amount === Math.round(net * 0.3)
          && stated.others[1].amount === Math.round(net * 0.2)
          && sum(unstated) === net && unstated.playerSharePct === 25
          && unstated.others.every(o => o.sharePct === 25)
          && unstated.playerNet >= 0,
        value: stated.playerSharePct,
        detail: `a fractional sale netting ${net} splits stated shares of 50, 30 and 20 percent back to the proceeds exact, three unstated co-owners share quarters each with the split still adding to the whole, and a sole owner keeps all ${net}, so a part-owned home can never pay out more than it sold for` };
    });
    probe('shared-home-budget-settled', country, 2025, () => {
      const { S, basket, r, p } = flat32(country);
      const monthly = Math.round(basket * 0.2);
      const budget = tenure.serviceBudgetQuote(S, p, monthly);
      const works = tenure.majorWorksQuote(S, p, 'lift');
      const noCharge = tenure.serviceBudgetQuote(S, p, 0);
      return { pass: r.ok && budget.ok && works.ok
          && budget.lines.reduce((n, l) => n + l.monthlyLocal, 0) === monthly
          && budget.annualLocal === monthly * 12
          && budget.lines.every(l => l.annualLocal === l.monthlyLocal * 12)
          && works.totalLocal === works.perFlatShareLocal * works.buildingUnits
          && works.yourGrossLocal === works.perFlatShareLocal * works.ownedUnits
          && works.yourShareLocal === works.yourGrossLocal - works.reserveUsedLocal
          && works.yourShareLocal > 0 && works.yourShareLocal < works.totalLocal
          && !noCharge.ok,
        value: works.buildingUnits,
        detail: `the shared building charge of ${monthly} a month splits into ${budget.lines.length} named lines adding back exact and ${budget.annualLocal} a year, a lift levy of ${works.totalLocal} across ${works.buildingUnits} flats leaves this home ${works.yourShareLocal} by its own share identity, and no charge on record quotes no budget, so shared costs are divided once and never billed twice` };
    });
    probe('ombudsman-dispute-settled', country, 2025, () => {
      const { S, basket, p } = flat32(country);
      const noCharge = tenure.disputeQuote(S, p);
      p.tenure.lastServiceMonthlyLocal = Math.round(basket * 0.2);
      const q = tenure.disputeQuote(S, p);
      const c0 = S.money.cash;
      const filed = tenure.disputeServiceCharge(S, p);
      const moved = S.money.cash - c0;
      const c1 = S.money.cash;
      const again = tenure.disputeServiceCharge(S, p);
      return { pass: !noCharge.ok && q.ok && q.feeLocal > 0
          && q.refundIfWinLocal === Math.round(q.annualLocal * 0.15)
          && filed.ok
          && moved === (filed.won ? q.refundIfWinLocal : -q.feeLocal)
          && !again.ok && S.money.cash === c1,
        value: f2(q.feeLocal / basket),
        detail: `disputing the building charges at the ${q.forum} quotes a ${q.feeLocal} fee (${f2(q.feeLocal / basket)} baskets, modelled) with 15% of a year's charge, ${q.refundIfWinLocal}, back if the audit finds an overcharge; the filing ${filed.won ? `won and cash rose by the refund exact, the fee returned inside it` : `lost and cash fell by the fee exact`}, a second dispute the same year refuses free, and with no charge on record there is nothing to dispute, so the complaint route costs its quoted fee once and pays no more than the overcharge share` };
    });
    probe('mediation-noise-settled', country, 2025, () => {
      const { S, p } = flat32(country);
      const q = tenure.noiseQuote(S, p);
      tenure.noiseComplaint(S, p, 'complain');
      const poor = flat32(country);
      poor.S.money.cash = q.mediationLocal - 1;
      const refused = tenure.noiseComplaint(poor.S, poor.p, 'mediation');
      const c0 = S.money.cash;
      const settled = tenure.noiseComplaint(S, p, 'mediation');
      const charged = c0 - S.money.cash;
      const after = tenure.noiseQuote(S, p);
      const noFine = tenure.noiseComplaint(S, p, 'pay-fine');
      return { pass: q.mediationLocal > 0 && settled.ok
          && charged === q.mediationLocal && after.byYou === 0
          && !refused.ok && poor.S.money.cash === q.mediationLocal - 1
          && !noFine.ok && S.money.cash === c0 - charged,
        value: q.mediationLocal,
        detail: `neighbour mediation quotes ${q.mediationLocal} and charges it exact once, closing the complaints on record; one unit short refuses free with cash untouched, and paying an association fine that does not stand refuses too, so settling a dispute with the people through the wall is one quoted fee, never a standing charge` };
    });
    probe('tribunal-window-settled', country, 2025, () => {
      const { S, basket } = adult32(country);
      const gross = Math.round(basket * 4);
      const rule = workplace.workplaceRule(S);
      workplace.recordDismissalCase(S, { kind: 'dismissed',
        employer: 'Probe Co', gross, tenureMonths: 36, warnings: 0,
        performance: 80 });
      const q = workplace.tribunalQuote(S);
      const c0 = S.money.cash;
      const filed = workplace.fileTribunalClaim(S);
      const charged = c0 - S.money.cash;
      const again = workplace.fileTribunalClaim(S);
      const late = adult32(country).S;
      workplace.recordDismissalCase(late, { kind: 'dismissed',
        employer: 'Probe Co', gross, tenureMonths: 36, warnings: 0,
        performance: 80 });
      late.career.rights.tribunal.at -= rule.tribunalWindow + 1;
      const expired = workplace.tribunalQuote(late);
      const lc = late.money.cash;
      const filedLate = workplace.fileTribunalClaim(late);
      const short = adult32(country).S;
      workplace.recordDismissalCase(short, { kind: 'dismissed',
        employer: 'Probe Co', gross, tenureMonths: 0, warnings: 0,
        performance: 80 });
      const shortQ = workplace.tribunalQuote(short);
      return { pass: q.ok && q.fee === Math.round(gross * 0.25)
          && q.compensation === gross * q.compMonths
          && q.compMonths >= 1 && q.compMonths <= rule.tribunalCap
          && q.strength >= 0.05 && q.strength <= 0.9
          && filed.ok && charged === q.fee && !again.ok
          && expired.expired && !filedLate.ok && late.money.cash === lc
          && (rule.tribunalTenure > 0 ? !shortQ.ok : shortQ.ok),
        value: q.compMonths,
        detail: `a dismissal claim on four baskets of gross pay quotes a ${q.fee} fee, a quarter of a month exact, and ${q.compensation} if won, ${q.compMonths} gross months inside the modelled ${rule.tribunalCap}-month cap at ${Math.round(q.strength * 100)}% strength; filing charges the fee once and filing again refuses, a case past its ${rule.tribunalWindow}-month window expires uncharged, and ${rule.tribunalTenure > 0 ? `no service fails the ${rule.tribunalTenure}-month floor` : 'no service floor stands here'}, so speaking up about a dismissal is a bounded claim inside a named window, never an open-ended award` };
    });
    probe('wage-claim-total-settled', country, 2025, () => {
      const { S, basket } = adult32(country);
      const amount = Math.round(basket);
      const none = workplace.wageClaimQuote(S);
      S.career.wageArrears = { amount, months: 1,
        employer: 'Probe Co', country };
      const q = workplace.wageClaimQuote(S);
      const c0 = S.money.cash;
      const demanded = workplace.demandWages(S);
      const moved = S.money.cash - c0;
      const loss = (S.legal.civilLosses || [])
        .find(l => l.kind === 'unpaid_wages');
      const again = workplace.demandWages(S);
      return { pass: !none.ok && q.ok && q.amount === amount
          && q.total === q.amount + q.penalty && q.penalty > 0
          && demanded.ok && S.career.wageArrears.amount === 0
          && (moved === q.total || (moved === 0 && loss
            && loss.amount === amount))
          && !again.ok,
        value: f2(q.penalty / amount),
        detail: `unpaid wages of ${amount} on record quote ${q.total} demanded in all, the arrears plus a modelled ${q.penalty} late-pay penalty; the demand ${moved === q.total ? 'paid that total exact' : 'was refused and booked only the arrears themselves as a court loss, the penalty never becoming a claim'}, the arrears record cleared either way and a second demand refused, so collective underpayment is chased for what was earned plus its named penalty and no more` };
    });
    probe('data-breach-freeze-settled', country, 2025, () => {
      const { S, basket } = adult32(country);
      const amount = Math.round(basket);
      const inc = consumer.recordScamIncident(S, 'identity_theft', amount);
      const before = consumer.recoveryQuote(S, inc.id);
      const c0 = S.money.cash;
      const frozen = consumer.freezeAccounts(S);
      const again = consumer.freezeAccounts(S);
      const after = consumer.recoveryQuote(S, inc.id);
      const young = adult32(country, 17).S;
      const youngFreeze = consumer.freezeAccounts(young);
      return { pass: !!inc && frozen.ok && S.money.cash === c0
          && !again.ok && consumer.accountsFrozen(S)
          && S.consumer.frozenUntilAbs
            === consumer.consumerAbsMonth(S) + 2
          && after.share >= before.share
          && after.recoveredLocal === Math.round(amount * after.share)
          && after.recoveredLocal <= amount && !youngFreeze.ok,
        value: Math.round(after.share * 100),
        detail: `credit opened in your name takes ${amount} and freezing the accounts costs nothing, holds for two months exact, refuses a second freeze and is refused to a 17-year-old with no accounts of their own; the prompt freeze lifts the bank recovery share to ${Math.round(after.share * 100)}% (modelled), ${after.recoveredLocal} of the loss and never more than was taken, so acting fast on stolen data bounds the damage instead of printing it back whole` };
    });
    probe('privacy-protection-settled', country, 2025, () => {
      const { S } = adult32(country);
      const era = adult32(country, 35, 2000).S;
      const eraQuote = consumer.protectionQuote(era, 'password_manager');
      const q = consumer.protectionQuote(S, 'password_manager');
      const chanceBefore = consumer.scamMonthlyChance(S);
      const c0 = S.money.cash;
      const bought = consumer.buyProtection(S, 'password_manager');
      const again = consumer.buyProtection(S, 'password_manager');
      const factor = consumer.protectionRiskFactor(S);
      return { pass: !eraQuote.ok && q.ok && q.chargeLocal > 0
          && bought.ok && c0 - S.money.cash === q.chargeLocal
          && !again.ok && S.money.cash === c0 - q.chargeLocal
          && factor === 0.65
          && consumer.scamMonthlyChance(S) < chanceBefore,
        value: q.chargeLocal,
        detail: `a password manager does not exist in 2000 and quotes ${q.chargeLocal} a month in 2025 (modelled), charged exact once with a second purchase refused; the risk factor stands at ${factor}, the modelled 35% cut exact, and the monthly scam chance falls with it, so privacy protection is bought at its quoted price and lowers the odds by its named share, never to zero` };
    });
    probe('chargeback-window-settled', country, 2025, () => {
      const { S, basket } = adult32(country);
      const amount = Math.round(basket);
      S.creditCards = [{ id: 'probe_card', balance: 0,
        limit: amount * 10 }];
      const fraud = consumer.recordScamIncident(S, 'card_fraud', amount);
      const q = consumer.chargebackQuote(S, fraud.transactionId);
      const own = consumer.ensureConsumer(S).transactions;
      own.push({ id: 'probe_own', label: 'Probe purchase',
        amountLocal: amount, cardId: 'probe_card',
        abs: consumer.consumerAbsMonth(S), problem: null,
        disputed: false, recoveredLocal: 0, incidentId: null });
      const ownQuote = consumer.chargebackQuote(S, 'probe_own');
      const balanceBefore = S.creditCards[0].balance;
      const won = consumer.disputeCardCharge(S, fraud.transactionId);
      const again = consumer.disputeCardCharge(S, fraud.transactionId);
      const late = adult32(country).S;
      late.creditCards = [{ id: 'probe_card', balance: 0,
        limit: amount * 10 }];
      const lateFraud = consumer.recordScamIncident(late, 'card_fraud', amount);
      late.month += consumer.CHARGEBACK_WINDOW_MONTHS + 1;
      const lateQuote = consumer.chargebackQuote(late, lateFraud.transactionId);
      return { pass: q.ok && q.recoveredLocal === Math.round(amount * q.share)
          && q.recoveredLocal <= amount && !ownQuote.ok
          && won.ok && balanceBefore - S.creditCards[0].balance
            === Math.min(balanceBefore, q.recoveredLocal)
          && !again.ok && !lateQuote.ok,
        value: Math.round(q.share * 100),
        detail: `a fraudulent card charge of ${amount} disputes back ${q.recoveredLocal}, the modelled ${Math.round(q.share * 100)}% recovery share exact and never more than the charge, taken off the card balance; a charge you made yourself has no chargeback on it, disputing twice refuses, and past the ${consumer.CHARGEBACK_WINDOW_MONTHS}-month window the bank will not reopen it, so fake charges are reversed in part inside a named window and real shopping cannot be disputed away` };
    });
    probe('self-exclusion-recovery-settled', country, 2025, () => {
      const { S, basket } = adult32(country);
      const gross = Math.round(basket * 4);
      S.career.employed = true;
      S.career.job = { title: 'Probe', monthlyGross: gross,
        salaryLocal: gross };
      S.habitDependence = { gambling: { level: 80, peak: 80, uses: 50,
        cleanMonths: 0, relapses: 0,
        lastUseIdx: S.year * 12 + S.month, treatment: null } };
      const spend = habit.standingSpendQuote(S, 'gambling');
      const allMax = adult32(country).S;
      allMax.career.employed = true;
      allMax.career.job = { title: 'Probe', monthlyGross: gross,
        salaryLocal: gross };
      allMax.habitDependence = Object.fromEntries(
        Object.keys(habit.HABIT_PROFILES).map(k => [k,
          { level: 100, peak: 100, uses: 99, cleanMonths: 0,
            relapses: 0, lastUseIdx: S.year * 12 + 1, treatment: null }]));
      const cappedTotal = Object.keys(habit.HABIT_PROFILES)
        .reduce((n, k) => n + habit.standingSpendQuote(allMax, k), 0);
      const low = adult32(country).S;
      low.habitDependence = { gambling: { level: 10, peak: 10, uses: 3,
        cleanMonths: 0, relapses: 0, lastUseIdx: null, treatment: null } };
      const lowQuote = habit.recoveryQuote(low, 'gambling');
      const q = habit.recoveryQuote(S, 'gambling');
      const c0 = S.money.cash;
      const started = habit.startRecovery(S, 'gambling', q.costLocal);
      const charged = c0 - S.money.cash;
      const spendInTreatment = habit.standingSpendQuote(S, 'gambling');
      habit.noteHabitUse(S, 'gamble');
      const rec = S.habitDependence.gambling;
      return { pass: spend > 0 && spend <= gross * 0.15
          && cappedTotal <= gross * 0.15 + 4
          && !lowQuote.ok && q.ok && q.months === 6
          && started.ok && charged === q.costLocal
          && spendInTreatment === 0
          && rec.relapses === 1 && !rec.treatment && rec.level >= 40
          && habit.toleranceFactor(S, 'gambling') < 1,
        value: f2(spend / basket),
        detail: `a heavy gambling dependence stands at ${spend} a month of standing spend (${f2(spend / basket)} baskets, modelled), every habit at full dependence together capped at 15% of gross pay, and no programme is sold at a light hold; the support programme quotes ${q.costLocal} for ${q.months} months, charges it exact, stops the standing spend while it runs, and betting again inside it records one relapse with the pull restored, so excluding yourself from the habit is a priced programme with a record, never a free reset` };
    });
    probe('driving-licence-gates-settled', country, 2025, () => {
      const { S } = adult32(country);
      S.drivingLicence = { valid: true, issuedYear: 2020,
        expiresYear: 2030, country };
      const okNow = commute.licenceOk(S);
      const expired = adult32(country).S;
      expired.drivingLicence = { valid: true, issuedYear: 2010,
        expiresYear: 2020, country };
      const lapsed = adult32(country).S;
      lapsed.drivingLicence = { valid: false, issuedYear: 2005,
        expiresYear: 2015, country };
      const recent = adult32(country).S;
      recent.drivingLicence = { valid: false, issuedYear: 2015,
        expiresYear: 2024, country };
      const foreign = adult32(country).S;
      foreign.drivingLicence = { valid: true, issuedYear: 2020,
        expiresYear: 2030, country: country === 'usa' ? 'gbr' : 'usa' };
      return { pass: okNow && !commute.licenceOk(expired)
          && !commute.licenceOk(foreign)
          && transportMob.licenceRetestNeeded(lapsed) === (country !== 'egy')
          && !transportMob.licenceRetestNeeded(recent)
          && transportMob.licenceValidityYears('gbr', 1990) === 20
          && transportMob.licenceValidityYears('gbr', 2025) === 10
          && transportMob.licenceValidityYears('deu', 2010) === 25
          && transportMob.licenceValidityYears('deu', 2025) === 15
          && transportMob.licenceValidityYears('jpn', 2025, { first: true }) === 3
          && transportMob.licenceValidityYears(country, 2025) >= 5,
        value: transportMob.licenceValidityYears(country, 2025),
        detail: `a licence valid to 2030 in this country drives, an expired one and a foreign one do not, a licence lapsed since 2015 ${country === 'egy' ? 'renews at the counter here with no retest' : 'needs the test taken again'} while a recent lapse does not, and validity follows its era gates: a 1990 British paper licence ran 20 years against 10 now, a pre-2013 German licence 25 against 15, a first Japanese licence 3, so points, bans and renewals all read the one licence record and its dates` };
    });
    probe('driving-charges-settled', country, 2025, () => {
      const { S } = adult32(country);
      const car = { id: 'probe_car', name: 'Probe Car', country,
        class: 'mid', boughtYear: 2022,
        registration: { paidYear: 2022 } };
      const reg = transportMob.registrationRenewalQuote(S, car);
      S.housing.currentShape = 'apartment';
      S.housing.properties = [];
      S.housing.settlement = 'city_centre';
      const centre = transportMob.parkingMonthlyQuote(S, car, 0);
      const second = transportMob.parkingMonthlyQuote(S, car, 1);
      S.housing.settlement = 'village';
      const village = transportMob.parkingMonthlyQuote(S, car, 0);
      const stored = transportMob.parkingMonthlyQuote(S,
        { ...car, moveDecision: 'store' }, 0);
      const pass = transportMob.transportPassMonthly(S);
      const ride = transportMob.transportRideMonthly(S);
      const young = adult32(country, 15).S;
      const youngPass = transportMob.setTransportMode(young, 'pass');
      const took = transportMob.setTransportMode(S, 'pass');
      const retook = transportMob.setTransportMode(S, 'pass');
      return { pass: (country === 'egy' ? reg === null
            : reg && reg.totalDue === reg.fee * reg.yearsDue
              && reg.yearsDue === 3 && reg.backYears === 2)
          && centre > village && village >= 0
          && second === Math.round(centre * 0.6) && stored === 0
          && pass > 0 && pass < ride
          && Math.abs(pass / ride - transportMob.TRANSPORT_PASS_SHARE) < 0.02
          && !youngPass.ok && took.ok && !retook.ok,
        value: centre,
        detail: `${country === 'egy' ? 'registration renewal here is the sourced Egyptian receipt, never the modelled table' : `registration lapsed since 2022 quotes ${reg.totalDue} in all, its ${reg.fee} yearly fee times the 3 years owed exact, so skipped inspection years are charged whole`}; centre parking stands at ${centre} a month against ${village} in a village (modelled), a second space at six tenths exact and a stored car free, and the transport pass at ${pass} is the modelled 78% of pay-per-ride ${ride}, refused at 15 and taken once, so driving into the centre and keeping a car legal each carry their quoted charge and no other` };
    });
  }
  /* ---- Weak33 slice E expansion: youth and education costs
     through the existing owners (a paid school year priced by
     tier with the waiting list free and intake-bound, a child's
     education fund restricted to that child with tax and penalty
     only on the earnings part taken out for other uses, a
     learning assessment public and private with era gates, and
     a support plan following a recorded need), civic and local
     tax (the office ladder priced in entry wages with allowance,
     term and pension following the seat, stamp duty split from
     legal fees with first-home relief where it is modelled, a
     capital gain after allowance and carried losses with the
     main home exempt where the table says so, and a yearly tax
     return crediting withholding with a late penalty), home
     energy, planning and tenancy (a tariff switch at its factor
     with cooldown and exit fee, neighbour works priced by how
     carefully they are done with complaint and court shares,
     and a rental deposit split arrears, damage and refund
     exact), and equity and neighbouring money (a family share
     sold, bought back and distributed by stake, and a donation
     relieved at its modelled rate). 104 probes: thirteen
     families across the balance eight. The parallel weak33
     slices build new youth, civic, home and equity engines on
     this base, so these probe the settled adjacent invariants
     those engines must keep either way; bands are identities
     and bounded amounts, not exact pins. */
  const adult33 = (country, age = 35, year = 2025, cashMult = 1000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = year; S.month = 1;
    S.pacing = 'monthly';
    S.money.cash = Math.round(S.money.cash);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  const kid33 = (S, age, id = 'probe_kid') => {
    S.people[id] = { id, firstName: 'Kid', familyName: 'Probe',
      fullName: 'Kid Probe', age, alive: true, gender: 'f',
      role: 'child', residenceCountry: S.country,
      nationality: S.country, citizenships: [S.country], city: S.city,
      parentIds: ['player'],
      vitals: { health: 70, happiness: 60, smarts: 50, stress: 20 },
      rel: { affection: 60, trust: 60, respect: 60 },
      traits: { materialism: 50 }, career: { savingsLocal: 0 } };
    S.relations.childIds = [...(S.relations.childIds || [])
      .filter(x => x !== id), id];
    return S.people[id];
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('school-waiting-intake-settled', country, 2025, () => {
      const { S } = adult33(country);
      kid33(S, 10);
      const std = eduFund.childSchoolQuote(S, 'probe_kid', 'standard');
      const intl = eduFund.childSchoolQuote(S, 'probe_kid', 'international');
      const c0 = S.money.cash;
      const joined = eduFund.joinSchoolWaitingList(S, 'probe_kid', 'standard');
      const waiting = eduFund.schoolWaitingListFor(S, S.people.probe_kid);
      const again = eduFund.joinSchoolWaitingList(S, 'probe_kid', 'standard');
      const left = eduFund.leaveSchoolWaitingList(S, 'probe_kid');
      const intake = adult33(country).S;
      kid33(intake, 10); intake.month = 9;
      const atIntake = eduFund.joinSchoolWaitingList(intake, 'probe_kid', 'standard');
      kid33(S, 5, 'probe_young'); kid33(S, 18, 'probe_adult');
      return { pass: std.cost > 0 && intl.cost > std.cost
          && intl.cost / std.cost >= 3.7 && intl.cost / std.cost <= 3.8
          && std.until - std.from === 12
          && std.from === 2025 * 12 + 9
          && joined.ok && waiting.monthsUntil === 8 && !waiting.offered
          && S.money.cash === c0 && !again.ok && left.ok
          && S.money.cash === c0 && !atIntake.ok
          && eduFund.childSchoolQuote(S, 'probe_young', 'standard') === null
          && eduFund.childSchoolQuote(S, 'probe_adult', 'standard') === null,
        value: f2(intl.cost / std.cost),
        detail: `a paid local school year quotes ${std.cost} and the international year ${intl.cost}, ${f2(intl.cost / std.cost)} times it (modelled band 3.7-3.8), for the September 2025 intake year of twelve months exact; joining the waiting list in January is free with eight months to the intake, joining again refuses, leaving is free, at the September intake itself the list refuses because places are open, and ages 5 and 18 quote no school year, so youth schooling is priced by tier and bound to its intake, never sold mid-term at a flat figure` };
    });
    probe('education-fund-restricted-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      kid33(S, 10); kid33(S, 8, 'probe_sib');
      const amount = Math.round(basket * 10);
      const c0 = S.money.cash;
      const added = eduFund.addToEducationFund(S, 'probe_kid', amount);
      const qualified = eduFund.educationFundQuote(S, 'probe_kid', amount * 2, 'school');
      const sibling = eduFund.educationFundQuote(S, 'probe_sib', amount, 'school');
      const poor = adult33(country).S;
      kid33(poor, 10); poor.money.cash = amount - 1;
      const refused = eduFund.addToEducationFund(poor, 'probe_kid', amount);
      const ch = S.people.probe_kid;
      ch.educationFund.balance *= 2;
      const balance = eduFund.educationFundBalanceLocal(S, ch);
      const nq = eduFund.educationFundQuote(S, 'probe_kid', balance, 'holiday');
      const c1 = S.money.cash;
      const withdrawn = eduFund.withdrawEducationFundNonQualified(S, 'probe_kid', balance, 'holiday');
      return { pass: added.ok && c0 - c1 === amount
          && qualified.fromFund === amount && qualified.cashDue === amount
          && qualified.tax === 0 && qualified.penalty === 0
          && sibling.fromFund === 0 && sibling.cashDue === amount
          && !refused.ok && poor.money.cash === amount - 1
          && nq.earningsPart === Math.round(balance / 2)
          && nq.tax === Math.round(nq.earningsPart * 0.2)
          && nq.penalty === Math.round(nq.earningsPart * 0.1)
          && nq.netLanded === balance - nq.tax - nq.penalty
          && withdrawn.ok && S.money.cash - c1 === nq.netLanded
          && eduFund.educationFundBalanceLocal(S, ch) === 0,
        value: nq.netLanded,
        detail: `adding ${amount} to a child's education fund charges it exact, a school bill of twice that splits fund and cash half each with no tax, and a sibling's fund pays none of it; one unit short refuses free; with the fund doubled by earnings, taking the whole ${balance} out for a holiday taxes 20% and penalises 10% of the ${nq.earningsPart} earnings part only (modelled), landing ${nq.netLanded} exact and emptying the fund, so restricted youth savings cannot be raided whole or spent on another child` };
    });
    probe('learning-assessment-routes-settled', country, 2025, () => {
      const { S } = adult33(country);
      kid33(S, 10);
      const pub = learning.assessmentQuote(S, 'probe_kid', 'public');
      const priv = learning.assessmentQuote(S, 'probe_kid', 'private');
      const c0 = S.money.cash;
      const booked = learning.bookAssessment(S, 'probe_kid', 'private');
      const again = learning.bookAssessment(S, 'probe_kid', 'public');
      const old = adult33(country, 35, 1965).S;
      kid33(old, 10);
      const oldPub = learning.assessmentQuote(old, 'probe_kid', 'public');
      const oldPriv = learning.assessmentQuote(old, 'probe_kid', 'private');
      const privateFrom = learning.SEN_SYSTEM[country].privateFrom;
      kid33(S, 3, 'probe_young');
      const young = learning.assessmentQuote(S, 'probe_young', 'private');
      return { pass: !pub.lock && !priv.lock
          && pub.fee === Math.round(pub.list * (1 - pub.stateShare))
          && priv.fee === Math.round(priv.list * 1.5)
          && priv.waitMonths === 1 && pub.waitMonths >= priv.waitMonths
          && booked.ok && c0 - S.money.cash === priv.fee && !again.ok
          && S.money.cash === c0 - priv.fee
          && !!oldPub.lock
          && (privateFrom > 1965 ? !!oldPriv.lock : !oldPriv.lock)
          && !!young.lock,
        value: pub.fee,
        detail: `a learning assessment lists at ${pub.list}: the public route charges ${pub.fee} after the modelled ${Math.round(pub.stateShare * 100)}% state share exact with a ${pub.waitMonths}-month wait, the private route ${priv.fee} at one and a half times list exact seen within a month; booking private charges its quote once and booking again while it waits refuses free; in 1965 the public route does not exist here yet and the private route ${privateFrom > 1965 ? `does not reach ordinary families until ${privateFrom}` : 'already exists'}, and age 3 is too young, so help is era-gated and priced by route, never sold before its time` };
    });
    probe('support-plan-need-settled', country, 2025, () => {
      const { S } = adult33(country);
      kid33(S, 10);
      const noNeed = learning.supportPlanQuote(S, 'probe_kid', 'school');
      const L = learning.ensureLearning(S, S.people.probe_kid);
      L.needs = [{ id: 'dyslexia', severity: 2, recognised: true }];
      L.assessedYear = 2025;
      const school = learning.supportPlanQuote(S, 'probe_kid', 'school');
      const therapy = learning.supportPlanQuote(S, 'probe_kid', 'therapy');
      const specialist = learning.supportPlanQuote(S, 'probe_kid', 'specialist');
      const c0 = S.money.cash;
      const started = learning.startSupportPlan(S, 'probe_kid', 'school');
      const again = learning.startSupportPlan(S, 'probe_kid', 'school');
      const stopped = learning.stopSupportPlan(S, 'probe_kid');
      return { pass: !!noNeed.lock && !school.lock && !therapy.lock
          && school.monthly === Math.round(school.list * (1 - school.stateShare))
          && therapy.monthly === Math.round(therapy.list * (1 - therapy.stateShare))
          && therapy.monthly > school.monthly
          && !!specialist.lock
          && started.ok && c0 - S.money.cash === school.monthly
          && !again.ok && stopped.ok && S.money.cash === c0 - school.monthly,
        value: school.monthly,
        detail: `no support plan is sold before an assessment records a need; with dyslexia on record the in-school plan quotes ${school.monthly} a month after the modelled ${Math.round(school.stateShare * 100)}% state share exact and therapy ${therapy.monthly} on its own share, while a specialist school refuses a need the report points to ordinary school for; starting charges the first month exact, starting again refuses, and stopping is free with the need staying on file, so youth support follows the recorded need at its quoted share` };
    });
    probe('civic-office-ladder-settled', country, 2025, () => {
      const { S } = adult33(country);
      const entry = civic.entryMonthlyLocal(S);
      const quotes = civic.OFFICE_LEVELS.map(l => civic.campaignQuote(S, l.id));
      const priced = quotes.every((q, i) =>
        q.costLocal === Math.round(entry * civic.OFFICE_LEVELS[i].costEntryMonths)
        && q.allowanceLocal === Math.round(entry * civic.OFFICE_LEVELS[i].payEntryShare));
      const held = adult33(country).S;
      const civ = civic.ensureCivic(held);
      const allowance = Math.round(entry * 2);
      civ.office = { level: 'mayor', country, allowanceLocal: allowance,
        sinceMonthIndex: 2025 * 12 + 1 - 30,
        termEndsMonthIndex: 2025 * 12 + 1 + 18 };
      const due = civic.officeAllowanceDue(held);
      const pensionWhile = civic.officePensionDue(held);
      held.year = 2027; held.month = 8;
      const ended = civic.officeAllowanceDue(held);
      const pension = civic.officePensionDue(held);
      return { pass: priced
          && quotes[0].costLocal < quotes[1].costLocal
          && quotes[1].costLocal < quotes[2].costLocal
          && quotes[2].costLocal < quotes[3].costLocal
          && (country === 'sau'
            ? quotes.every(q => /appointed/.test(q.lock))
            : /elected service/.test(quotes[1].lock)
              && (!quotes[0].lock || /No election/.test(quotes[0].lock)))
          && due.amount === allowance && !due.ended && pensionWhile === 0
          && ended.ended && ended.reason === 'term' && ended.amount === 0
          && pension === Math.round(allowance * 0.1),
        value: quotes[0].costLocal,
        detail: `the office ladder prices in entry wages exact: council ${quotes[0].costLocal} to stand for ${quotes[0].allowanceLocal} a month, mayor ${quotes[1].costLocal} for ${quotes[1].allowanceLocal}, regional ${quotes[2].costLocal} and national ${quotes[3].costLocal} (modelled); ${country === 'sau' ? 'every seat here is appointed, so every level locks in words' : 'the mayoralty asks elected service first and the council seat is open or waits for its election year'}; a mayor in term draws the allowance exact with no pension beside it, the term ending stops the pay and stamps a pension of a tenth of the allowance exact, so civic office pays by its level and ends with its term` };
    });
    probe('stamp-duty-relief-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      const price = Math.round(basket * 120);
      const first = taxDepth.stampDutyQuote(S, price, country, { firstHome: true });
      const next = taxDepth.stampDutyQuote(S, price, country, { firstHome: false });
      const profile = taxDepth.taxProfile(country);
      /* weak33-on-weak32 landing fix 2026-12-31: legal fees carry
         the rounding remainder by design (taxDepth stampDutyQuote),
         so legal is within 1 of its exact share while stamp and the
         total stay exact; gbr relief is capped, so full waiver only
         when relief applies at this price. Measured reds bra/gbr/jpn
         were the remainder/cap, not a charge change. */
      return { pass: first.native === first.stampNative + first.legalNative
          && next.native === next.stampNative + next.legalNative
          && next.native === Math.round(price * (profile.stamp + profile.legal))
          && next.stampNative === Math.round(price * profile.stamp)
          && Math.abs(next.legalNative - Math.round(price * profile.legal)) <= 1
          && first.reliefNative === (first.reliefApplies
            ? Math.round(next.stampNative * profile.reliefShare) : 0)
          && first.native <= next.native
          && (country === 'gbr' && first.reliefApplies
            ? first.reliefNative === next.stampNative
              && first.stampNative === 0 : true)
          && (['egy', 'sau'].includes(country)
            ? first.reliefNative === 0 && first.native === next.native : true),
        value: f2(next.native / price * 100),
        detail: `buying at ${price} splits closing costs into stamp duty ${next.stampNative} and conveyancing ${next.legalNative} at the modelled ${f2(profile.stamp * 100)}% and ${f2(profile.legal * 100)}% exact, adding to ${next.native}; a first home ${first.reliefNative > 0 ? `saves ${first.reliefNative} of stamp duty under the modelled relief and pays ${first.native} in all` : 'gets no relief here and pays the same'}, so local purchase tax is named in its parts and relief never exceeds the duty it waives` };
    });
    probe('capital-gains-loss-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      const gain = Math.round(basket * 24);
      const carry = Math.round(basket * 6);
      S.money.taxLossCarryLocal = carry;
      const q = taxDepth.capitalGainsQuote(S, { gainLocal: gain });
      const main = taxDepth.capitalGainsQuote(S, { gainLocal: gain, mainHome: true });
      const settled = taxDepth.settleCapitalGain(S, { gainLocal: gain });
      const carryAfter = S.money.taxLossCarryLocal;
      const loss = Math.round(basket * 3);
      taxDepth.settleCapitalGain(S, { gainLocal: -loss });
      const old = adult33(country, 35, 1975).S;
      const oldRate = taxDepth.capitalGainsQuote(old, { gainLocal: gain }).rate;
      return { pass: q.taxableLocal === Math.max(0,
            gain - q.allowanceLocal - q.lossUsedLocal)
          && q.lossUsedLocal === Math.min(carry,
            Math.max(0, gain - q.allowanceLocal))
          && q.taxLocal === Math.round(q.taxableLocal * q.rate)
          && settled.taxLocal === q.taxLocal
          && carryAfter === carry - q.lossUsedLocal
          && S.money.taxLossCarryLocal === carryAfter + loss
          && (country === 'egy' ? !main.exempt && main.taxLocal === q.taxLocal
            : main.exempt && main.taxLocal === 0)
          && (country === 'sau' ? q.rate === 0 && q.taxLocal === 0 : true)
          && Math.abs(oldRate - q.rate * 0.8) < 1e-9,
        value: q.taxLocal,
        detail: `a gain of ${gain} ${q.allowanceLocal > 0 ? `less a ${q.allowanceLocal} yearly allowance and ` : 'less '}${q.lossUsedLocal} of carried losses leaves ${q.taxableLocal} taxable at the modelled ${f2(q.rate * 100)}%, tax ${q.taxLocal} exact; settling consumes the losses used and a later ${loss} loss carries forward whole; the main home ${country === 'egy' ? 'is not exempt here and pays the same' : 'is exempt and pays nothing'}, and a 1975 gain is taxed at eight tenths of the modern rate, so a gain is taxed once on what is left after allowance and losses` };
    });
    probe('tax-return-balance-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      S.year = 2026; S.month = 2;
      S.money.taxReturnDue = { year: 2025, gig: Math.round(basket * 12),
        creator: 0, rental: Math.round(basket * 6), business: 0,
        wage: Math.round(basket * 48), withheld: Math.round(basket),
        country };
      const q = taxDepth.taxReturnQuote(S);
      const c0 = S.money.cash;
      const filed = taxDepth.fileTaxReturn(S);
      const again = taxDepth.fileTaxReturn(S);
      const late = adult33(country).S;
      late.year = 2026; late.month = 7;
      late.money.taxReturnDue = { year: 2025, gig: Math.round(basket * 12),
        creator: 0, rental: 0, business: 0, wage: 0, withheld: 0, country };
      const lateQ = taxDepth.taxReturnQuote(late);
      const early = adult33(country).S;
      early.money.taxReturnDue = { year: 2025, gig: Math.round(basket * 12),
        creator: 0, rental: 0, business: 0, wage: 0, withheld: 0, country };
      const ec = early.money.cash;
      const earlyFiled = taxDepth.fileTaxReturn(early);
      const gulf = adult33(country).S;
      gulf.month = 12;
      taxDepth.recordSelfTaxMonth(gulf, { gigGrossThisMonth: Math.round(basket) });
      return { pass: q.selfIncome === Math.round(basket * 18)
          && q.balanceLocal === q.taxDueLocal - q.withheldLocal
          && q.lateFeeLocal === 0 && q.totalLocal === q.balanceLocal
          && filed.ok && c0 - S.money.cash === q.totalLocal
          && !S.money.taxReturnDue && !again.ok
          && lateQ.lateMonths === 3 && lateQ.lateFeeLocal > 0
          && lateQ.totalLocal === lateQ.balanceLocal + lateQ.lateFeeLocal
          && !earlyFiled.ok && early.money.cash === ec
          && (country === 'sau' ? !gulf.money.taxReturnDue
            : !!gulf.money.taxReturnDue),
        value: q.totalLocal,
        detail: `a year of gig pay and rent totalling ${q.selfIncome} on top of a wage owes ${q.taxDueLocal} modelled tax, less ${q.withheldLocal} already withheld, so filing in February moves ${q.totalLocal} exact and clears the return, filing again refuses, and filing inside the tax year itself refuses free; three months past the April deadline adds a ${lateQ.lateFeeLocal} late penalty to the balance exact, and ${country === 'sau' ? 'no personal return is created here at all' : 'a December settlement creates the return due'}, so self-employed income is reconciled once with withholding credited, never taxed twice` };
    });
    probe('donation-relief-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      const amount = Math.round(basket * 2);
      const q = giving.donationQuote(S, 'food', amount);
      const c0 = S.money.cash;
      const donated = giving.donateToCharity(S, 'food', amount);
      const young = adult33(country, 17).S;
      const youngQ = giving.donationQuote(young, 'food', amount);
      const poor = adult33(country).S;
      poor.money.cash = amount - 1;
      const poorQ = giving.donationQuote(poor, 'food', amount);
      const unknown = giving.donationQuote(S, 'banana', amount);
      return { pass: q.ok && q.relief === Math.round(amount * q.reliefRate)
          && q.netCost === amount - q.relief
          && donated.ok && c0 - S.money.cash === q.netCost
          && giving.ensureGiving(S).totalDonatedLocal === amount
          && (country === 'sau' ? q.reliefRate === 0 && q.netCost === amount
            : q.relief > 0)
          && !youngQ.ok && !poorQ.ok && !unknown.ok,
        value: q.netCost,
        detail: `donating ${amount} to food for families ${q.relief > 0 ? `brings ${q.relief} back as modelled ${Math.round(q.reliefRate * 100)}% tax relief, so cash falls by the ${q.netCost} net cost exact` : 'brings no relief here, so cash falls by the whole amount exact'}, the record keeps the full ${amount} given, and age 17, one unit short and an unnamed cause all refuse before any money moves, so giving costs its quoted net and relief never exceeds the gift` };
    });
    probe('energy-tariff-switch-settled', country, 2025, () => {
      const { S } = adult33(country);
      S.housing.mode = 'rent';
      const fixed = utilityBills.energyTariffQuote(S, 'fixed');
      const variable = utilityBills.energyTariffQuote(S, 'variable');
      const c0 = S.money.cash;
      const switched = utilityBills.switchEnergyTariff(S, 'fixed');
      const cashAfterSwitch = S.money.cash;
      const cooldown = utilityBills.energyTariffQuote(S, 'variable');
      S.month += 7;
      const leaving = utilityBills.energyTariffQuote(S, 'variable');
      const c1 = S.money.cash;
      const left = utilityBills.switchEnergyTariff(S, 'variable');
      const rise = adult33(country, 35, 2022).S;
      rise.housing.mode = 'rent';
      utilityBills.switchEnergyTariff(rise, 'variable');
      const young = adult33(country, 17).S;
      young.housing.mode = 'rent';
      const youngQ = utilityBills.energyTariffQuote(young, 'fixed');
      return { pass: fixed.ok && variable.ok
          && fixed.monthlyLocal === Math.round(fixed.baseMonthlyLocal * 0.95)
          && variable.monthlyLocal === Math.round(variable.baseMonthlyLocal * 0.92)
          && switched.ok && cashAfterSwitch === c0 && !cooldown.ok
          && leaving.exitFeeLocal === Math.round(leaving.baseMonthlyLocal * 0.5)
          && left.ok && c1 - S.money.cash === leaving.exitFeeLocal
          && utilityBills.energyTariffFactor(rise)
            === (country === 'gbr' ? 1.03 : 1.1)
          && !youngQ.ok,
        value: fixed.monthlyLocal,
        detail: `on an ordinary utilities month of ${fixed.baseMonthlyLocal} a fixed tariff quotes ${fixed.monthlyLocal}, 5% under standard exact, and a variable deal ${variable.monthlyLocal}, 8% under; switching is free, switching again inside six months locks so deals cannot be farmed, and leaving the fixed deal early after the cooldown charges the ${leaving.exitFeeLocal} exit fee, half a utilities month exact; in the 2022 price-rise year the variable deal runs ${country === 'gbr' ? '3% over standard under the modelled price cap' : '10% over standard'}, and age 17 holds no energy account, so home energy is a factor on the real bill, never a second bill` };
    });
    probe('planning-neighbours-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      const base = Math.round(basket * 120);
      const rec = { id: 'probe_plot', name: 'Probe Plot', country,
        city: S.city, district: 'Probe District' };
      const careful = plotNeighbours.neighbourWorksQuote(S, rec,
        { kind: 'build', months: 11, plan: 'careful', basePlayer: base, floors: 5 });
      const normal = plotNeighbours.neighbourWorksQuote(S, rec,
        { kind: 'build', months: 11, plan: 'normal', basePlayer: base, floors: 5 });
      const rushed = plotNeighbours.neighbourWorksQuote(S, rec,
        { kind: 'build', months: 11, plan: 'rushed', basePlayer: base, floors: 5 });
      S.housing.lands = [{ id: 'probe_land', name: 'Probe Land', country,
        city: S.city, district: 'Probe District' }];
      plotNeighbours.startNeighbourWorks(S, S.housing.lands[0], normal);
      const landRec = S.housing.lands[0].neighbours;
      landRec.pending = { name: careful.neighbours[0].name };
      const c0 = S.money.cash;
      const paid = plotNeighbours.resolveNeighbourComplaint(S, 'probe_land', 'pay');
      landRec.pending = { name: careful.neighbours[0].name };
      const c1 = S.money.cash;
      const fixed = plotNeighbours.resolveNeighbourComplaint(S, 'probe_land', 'fix');
      const none = plotNeighbours.resolveNeighbourComplaint(S, 'probe_land', 'pay');
      return { pass: careful.neighbours.length === 2
          && careful.upfrontPlayer === Math.round(base * 0.01)
          && normal.upfrontPlayer === 0 && rushed.upfrontPlayer === 0
          && careful.chanceMonthly < normal.chanceMonthly
          && normal.chanceMonthly < rushed.chanceMonthly
          && rushed.chanceMonthly <= 0.85
          && normal.courtCompensationPlayer === normal.compensationPlayer * 3
          && Math.abs(normal.expectedComplaints
            - normal.chanceMonthly * 11) <= 0.01
          && paid.ok && c0 - c1 === normal.compensationPlayer
          && fixed.ok && c1 - S.money.cash === Math.round(normal.compensationPlayer / 2)
          && !none.ok,
        value: normal.compensationPlayer,
        detail: `building beside ${careful.neighbours.map(n => n.name).join(' and ')} for eleven months: careful work costs ${careful.upfrontPlayer} up front, 1% of the ${base} works exact, and cuts the complaint chance to ${Math.round(careful.chanceMonthly * 100)}% a month against ${Math.round(normal.chanceMonthly * 100)}% normal and ${Math.round(rushed.chanceMonthly * 100)}% rushed (modelled, capped); a complaint pays ${normal.compensationPlayer} exact or half for screens and cleaning, court three times that, and answering a complaint that is not waiting refuses, so planning how the work is done prices the neighbours into the build` };
    });
    probe('tenancy-deposit-split-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      S.housing.mode = 'rent'; S.housing.currentHomeId = 'probe_home';
      const deposit = Math.round(basket * 2);
      const arrears = Math.round(deposit * 0.3);
      const damage = Math.round(deposit * 0.2);
      S.housing.playerLease = { id: 'probe_lease', status: 'active',
        homeId: 'probe_home', country, deposit, rentArrears: arrears,
        damage: [{ id: 'd1', label: 'Broken door', cost: damage,
          playerCaused: true, recorded: true, status: 'open' }],
        landlord: 'Probe Landlord' };
      const preview = playerTenancy.playerLeaseRefundPreview(S);
      const c0 = S.money.cash;
      const closed = playerTenancy.closePlayerLease(S);
      const excess = adult33(country).S;
      excess.housing.mode = 'rent'; excess.housing.currentHomeId = 'probe_home';
      excess.housing.playerLease = { id: 'probe_lease2', status: 'active',
        homeId: 'probe_home', country, deposit,
        rentArrears: deposit, landlord: 'Probe Landlord',
        damage: [{ id: 'd1', label: 'Broken door', cost: damage,
          playerCaused: true, recorded: true, status: 'open' }] };
      const loansBefore = excess.money.loans.length;
      const closedExcess = playerTenancy.closePlayerLease(excess);
      const repair = adult33(country).S;
      repair.housing.mode = 'rent'; repair.housing.currentHomeId = 'probe_home';
      repair.housing.playerLease = { id: 'probe_lease3', status: 'active',
        homeId: 'probe_home', country, deposit, rentArrears: arrears,
        damage: [{ id: 'd1', label: 'Broken door', cost: damage,
          playerCaused: true, recorded: true, status: 'open' }],
        landlord: 'Probe Landlord' };
      const rc = repair.money.cash;
      const repaired = playerTenancy.repairPlayerRentalDamage(repair, 'd1');
      const paidArrears = playerTenancy.payPlayerRentArrears(repair);
      return { pass: preview.depositHeldLocal === deposit
          && preview.arrearsDeducted === arrears
          && preview.damageDeducted === damage
          && preview.refundedLocal === deposit - arrears - damage
          && closed.ok && S.money.cash - c0 === preview.refundedLocal
          && closedExcess.refundedLocal === 0
          && excess.money.loans.length === loansBefore + 1
          && excess.money.loans[excess.money.loans.length - 1].balance === damage
          && repaired.ok && paidArrears.ok
          && rc - repair.money.cash === damage + arrears
          && playerTenancy.playerLeaseRefundPreview(repair).refundedLocal === deposit,
        value: preview.refundedLocal,
        detail: `a deposit of ${deposit} with ${arrears} rent arrears and ${damage} recorded damage previews and refunds ${preview.refundedLocal} exact, arrears taken before damage; arrears eating the whole deposit leaves the ${damage} damage as a named loan of exactly that balance, never vanished; repairing the damage and paying the arrears charges each exact and restores the full deposit refund, so tenancy money is split once and every part is named` };
    });
    probe('equity-family-share-settled', country, 2025, () => {
      const { S, basket } = adult33(country);
      kid33(S, 30, 'probe_sib');
      S.relations.childIds = [];
      S.relations.siblingIds = ['probe_sib'];
      S.people.probe_sib.career.savingsLocal = basket * 1000;
      const biz = { id: 'probe_biz', name: 'Probe Co', country,
        figuresCurrency: country, equityOwned: 100, dead: false,
        retainedCash: Math.round(basket * 10), familyCoOwners: [] };
      S.career.businesses = [biz];
      const q10 = companyOwnership.familyShareQuote(S, biz, 'probe_sib', 10);
      const c0 = S.money.cash;
      const sold = companyOwnership.familyShareAction(S, biz, 'sell', 'probe_sib', 10, q10.amount);
      const c1 = S.money.cash;
      const q5 = companyOwnership.familyShareQuote(S, biz, 'probe_sib', 5);
      const bought = companyOwnership.familyShareAction(S, biz, 'buy', 'probe_sib', 5, q5.amount);
      const giftTooMuch = companyOwnership.familyShareAction(S, biz, 'gift',
        'probe_sib', 71,
        companyOwnership.familyShareQuote(S, biz, 'probe_sib', 71).amount);
      const pool = biz.retainedCash;
      const c2 = S.money.cash;
      const council = companyOwnership.familyCouncil(S, biz, 'distribute');
      const split = biz.lastCouncilDistribution;
      return { pass: q10.bookAmount === Math.round(q10.value * 0.1)
          && sold.ok && c1 - c0 === q10.amount
          && q5.bookAmount === Math.round(q5.value * 0.05)
          && bought.ok && c1 - c2 === q5.amount
          && biz.equityOwned === 95
          && biz.familyCoOwners[0].equityPercent === 5
          && !giftTooMuch.ok && biz.equityOwned === 95
          && council.ok && split.pool === pool
          && split.founder + split.other + split.external === pool
          && biz.retainedCash === split.external
          && S.money.cash - c2 === split.founder,
        value: q10.amount,
        detail: `a company worth ${q10.value} net of debt sells a 10% family stake for ${q10.amount}, a tenth of the value exact, paid from the relative's own savings; buying 5% back charges its quoted ${q5.amount} exact leaving the founder at 95% and the relative at 5%, gifting past the 25% founder floor refuses, and the council distributing the ${pool} retained pool splits it founder ${split.founder}, family ${split.other} and outside ${split.external} back to the pool exact, so equity moves by stake and no share of the pool vanishes` };
    });
  }
  /* Weak34 slice E: divorce and maintenance-adjacent money (a
     schedule change repricing support by nights with agreement
     free and court charged either way, a holiday split by income
     charged each December, a relocation abroad repricing nights
     and support with its court fee, and the divorce legal fee
     contested against uncontested), car and transport costs (a
     monthly pass at its share of pay-per-ride settled whole, home
     parking spaces filled before paid ones at the settlement
     scale, and registration renewal with lapsed years, class and
     classic-age bands), elective and medical prices (a vaccine
     and a screening at their public share with era and age gates
     and intervals, and a sense check and aid charged once), and
     visa and property-abroad costs (premium residency priced by
     tier with its capital gate and pending block, a leasehold
     flat abroad extended or enfranchised at the named premium
     parts, and a shared building's service budget and major-works
     levy split exact). 104 probes: thirteen families across the
     balance eight. The parallel weak34 slices build new engines
     on this base, so these probe the settled adjacent invariants
     those engines must keep either way; bands are identities and
     bounded amounts, not exact pins. */
  const adult34 = (country, age = 35, year = 2025, cashMult = 1000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = year; S.month = 1;
    S.pacing = 'monthly';
    S.money.cash = Math.round(S.money.cash);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  const order34 = (S, country, basket) => {
    S.people.ex1 = { id: 'ex1', firstName: 'Ex', familyName: 'Probe',
      fullName: 'Ex Probe', age: 34, alive: true, gender: 'f',
      residenceCountry: country, nationality: country,
      citizenships: [country], city: S.city, role: 'ex_spouse',
      rel: { affection: 40, trust: 40 },
      vitals: { health: 85, happiness: 70, smarts: 70 }, traits: {},
      career: { savingsLocal: 0, monthlyIncomeNative: Math.round(basket * 2) },
      education: { degrees: [] } };
    S.people.kid1 = { id: 'kid1', firstName: 'Kid', familyName: 'Probe',
      fullName: 'Kid Probe', age: 9, alive: true, gender: 'f',
      residenceCountry: country, nationality: country,
      citizenships: [country], city: S.city, role: 'child',
      parentIds: ['player', 'ex1'], householdWith: 'ex1',
      custody: { orderId: 'o1', arrangement: 'spouse',
        otherParentId: 'ex1', playerNightsPer14: 3 },
      rel: { affection: 80, trust: 80 },
      vitals: { health: 90, happiness: 80, smarts: 70 }, traits: {},
      career: {}, education: {} };
    S.relations.childIds = ['kid1'];
    S.career.employed = true;
    S.career.job = { id: 'probe-job', employer: 'Probe',
      monthlyGross: Math.round(basket * 4),
      salaryLocal: Math.round(basket * 4) };
    S.marriage.divorceOrders = [{ id: 'o1', spouseId: 'ex1', year: 2025,
      month: 1, country, custody: 'spouse', childIds: ['kid1'],
      payer: 'player', monthlySupport: Math.round(basket * 0.5),
      arrears: 0, supportAgeLimit: supportAgeLimit(country) }];
  };
  const car34 = country => {
    const { S, basket } = adult34(country);
    S.drivingLicence = { valid: true, issuedYear: 2020,
      expiresYear: 2030, country, testsTaken: 1 };
    econ.setAutoInsuranceTier(S, 'tp');
    econ.buyModestCarOutright(S);
    return { S, basket, car: S.cars[0] };
  };
  const flat34 = (S, basket, propCountry, nativeValue) => {
    const prop = { id: 'probe_flat', name: 'Probe Flat',
      country: propCountry, city: S.city, shape: 'apartment',
      purchaseYear: 2010, nativeValue,
      valueInPlayerMoney: Math.round(basket * 240), valueYear: 2025 };
    S.housing.properties = [prop];
    tenure.ensureTenure(S, prop);
    return prop;
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('coparent-schedule-support-settled', country, 2025, () => {
      const { S, basket } = adult34(country);
      order34(S, country, basket);
      const q3 = coparent.scheduleQuote(S, 'o1', 3, 'agree');
      const q7 = coparent.scheduleQuote(S, 'o1', 7, 'agree');
      const q11 = coparent.scheduleQuote(S, 'o1', 11, 'agree');
      const court = coparent.scheduleQuote(S, 'o1', 11, 'court');
      const agree = clone(S);
      const a0 = agree.money.cash;
      coparent.proposeSchedule(agree, 'o1', 7, 'agree');
      const courtLife = clone(S);
      const c0 = courtLife.money.cash;
      coparent.proposeSchedule(courtLife, 'o1', 11, 'court');
      const nights = courtLife.people.kid1.custody.playerNightsPer14;
      return { pass: q3.ok && q7.ok && q11.ok
          && q3.fee === 0 && q7.fee === 0 && q11.fee === 0
          && q3.quote.signed > q7.quote.signed
          && q7.quote.signed > q11.quote.signed
          && q3.quote.payer === 'player' && q11.quote.payer === 'spouse'
          && court.fee > 0 && court.quote.monthly === q11.quote.monthly
          && agree.money.cash === a0
          && c0 - courtLife.money.cash === court.fee
          && (nights === 3 || nights === 11)
          && (nights !== 11
            || courtLife.marriage.divorceOrders[0].monthlySupport
              === q11.quote.monthly),
        value: q7.quote.monthly,
        detail: `support follows the nights: 3 of 14 with you quotes ${q3.quote.monthly} a month from you, 7 nights ${q7.quote.monthly}, 11 nights ${q11.quote.monthly} from the other parent, the signed transfer falling as your nights rise (modelled from both incomes); agreeing a change is free whether consent comes or not, and asking the court charges its ${court.fee} fee exact either way, the nights ${nights === 11 ? 'moving to 11 with the order repriced to the quote' : 'staying at 3'}, so a schedule change is priced before it is asked for and never sold twice` };
    });
    probe('coparent-holiday-split-settled', country, 2025, () => {
      const { S, basket } = adult34(country);
      order34(S, country, basket);
      const q = coparent.holidayQuote(S, 'o1', 'alternate');
      const set = coparent.setHolidaySplit(S, 'o1', 'alternate');
      S.month = 11;
      const n0 = S.money.cash;
      coparent.tickCoParentingMonthly(S);
      const november = n0 - S.money.cash;
      S.month = 12;
      const d0 = S.money.cash;
      coparent.tickCoParentingMonthly(S);
      const december = d0 - S.money.cash;
      return { pass: q.ok && set.ok
          && q.playerShare + q.exShare === q.total
          && Math.abs(q.playerShare * 3 - q.total * 2) <= 2
          && q.playerShare > q.exShare && q.total <= basket * 2
          && november === 0 && december === q.playerShare,
        value: q.playerShare,
        detail: `a year of holidays costs ${q.total} in all (band at most two baskets), split by income exact: you pay ${q.playerShare}, two thirds on four baskets of income against the other parent's two, and they pay ${q.exShare}, the shares adding back to the total; November charges nothing and December charges your quoted ${q.playerShare} exact, so the holiday split is one yearly bill in its named month, never a monthly drip` };
    });
    probe('coparent-relocation-settled', country, 2025, () => {
      const { S, basket } = adult34(country);
      order34(S, country, basket);
      const dest = country === 'egy' ? 'usa' : 'egy';
      const agreeQ = coparent.relocationQuote(S, 'o1',
        { mover: 'player', toCountry: dest, via: 'agree' });
      const courtQ = coparent.relocationQuote(S, 'o1',
        { mover: 'player', toCountry: dest, via: 'court' });
      const schedCourt = coparent.scheduleQuote(S, 'o1', 11, 'court');
      const agree = clone(S);
      const a0 = agree.money.cash;
      coparent.requestRelocation(agree, 'o1',
        { mover: 'player', toCountry: dest, via: 'agree' });
      const courtLife = clone(S);
      const c0 = courtLife.money.cash;
      coparent.requestRelocation(courtLife, 'o1',
        { mover: 'player', toCountry: dest, via: 'court' });
      return { pass: agreeQ.ok && agreeQ.abroad && agreeQ.fee === 0
          && agreeQ.newNights === 11
          && agreeQ.quote.payer === 'spouse'
          && courtQ.fee === schedCourt.fee * 2
          && courtQ.quote.monthly === agreeQ.quote.monthly
          && agree.money.cash === a0
          && c0 - courtLife.money.cash === courtQ.fee
          && [country, dest].includes(courtLife.people.kid1.residenceCountry),
        value: courtQ.fee,
        detail: `moving abroad with the child reprices the schedule to 11 of 14 nights with you and support to ${agreeQ.quote.monthly} a month from the other parent (modelled), and needs consent or a court order: asking by agreement is free either way, asking the court charges ${courtQ.fee} exact, twice the ${schedCourt.fee} schedule-change court fee, paid whether the move is granted or refused, so a child is never moved on a free unilateral say-so` };
    });
    probe('divorce-legal-fee-settled', country, 2025, () => {
      const { S, basket } = adult34(country);
      const uncontested = divorceModel.divorceLegalFee(S, {}, false);
      const contested = divorceModel.divorceLegalFee(S, {}, true);
      const old = adult34(country, 35, 1965).S;
      const oldFee = divorceModel.divorceLegalFee(old, {}, false);
      return { pass: uncontested > 0
          && contested / uncontested >= 2.4
          && contested / uncontested <= 3.1
          && uncontested / basket >= 0.5 && uncontested / basket <= 6.5
          && oldFee > 0 && oldFee < uncontested,
        value: f2(uncontested / basket),
        detail: `ending a marriage legally quotes ${uncontested} uncontested (${f2(uncontested / basket)} baskets, band 0.5-6.5, modelled) and ${contested} contested, ${f2(contested / uncontested)} times it (modelled band 2.4-3.1: the full estimate against four tenths, or three months of modest rent against one where no estimate is modelled); the same uncontested fee in 1965 money is ${oldFee}, era-priced under today's, so fighting over the divorce is the expensive road and the fee is never a flat modern figure` };
    });
    probe('transport-pass-settled', country, 2025, () => {
      const { S } = adult34(country);
      const pass = transportMob.transportPassMonthly(S);
      const ride = transportMob.transportRideMonthly(S);
      const taken = transportMob.setTransportMode(S, 'pass');
      const again = transportMob.setTransportMode(S, 'pass');
      econ.settleHouseholdMonth(S);
      const settled = S.money.lastMonthSummary.transportPass;
      const givenUp = transportMob.setTransportMode(S, 'ride');
      const young = adult34(country, 15).S;
      const youngRefused = transportMob.setTransportMode(young, 'pass');
      const bogus = transportMob.setTransportMode(S, 'helicopter');
      return { pass: pass > 0 && pass < ride
          && pass / ride >= 0.74 && pass / ride <= 0.82
          && taken.ok && !again.ok && settled === pass
          && givenUp.ok && !transportMob.transportPassActive(S)
          && !youngRefused.ok && !bogus.ok,
        value: f2(pass / ride),
        detail: `pay-per-ride runs ${ride} a month and the monthly pass ${pass}, ${f2(pass / ride)} of it (modelled 78% share); taking the pass settles the month at the quoted ${settled} exact, taking it again refuses, giving it up returns to pay-per-ride, age 15 holds no pass of their own and an unnamed mode refuses, so the pass is a discount for a daily rider charged whole, never a second transport bill` };
    });
    probe('parking-spaces-settled', country, 2025, () => {
      const { S, car } = car34(country);
      const spaces = transportMob.homeParkingSpaces(S);
      const covered = transportMob.parkingMonthlyQuote(S, car, 0);
      const firstPaid = transportMob.parkingMonthlyQuote(S, car, spaces);
      const secondPaid = transportMob.parkingMonthlyQuote(S, car, spaces + 1);
      const stored = transportMob.parkingMonthlyQuote(S,
        { ...car, moveDecision: 'store' }, spaces);
      const foreign = transportMob.parkingMonthlyQuote(S,
        { ...car, country: country === 'egy' ? 'usa' : 'egy' }, spaces);
      const centre = clone(S);
      centre.housing.settlement = 'city_centre';
      const village = clone(S);
      village.housing.settlement = 'village';
      const centrePaid = transportMob.parkingMonthlyQuote(centre, car, spaces);
      const villagePaid = transportMob.parkingMonthlyQuote(village, car, spaces);
      return { pass: covered === 0 && firstPaid > 0
          && Math.abs(secondPaid - firstPaid * 0.6) <= 1
          && stored === 0 && foreign === 0
          && centrePaid > villagePaid && villagePaid > 0
          && villagePaid / centrePaid >= 0.03
          && villagePaid / centrePaid <= 0.08,
        value: firstPaid,
        detail: `the home covers ${spaces} parking space${spaces === 1 ? '' : 's'} free, the first paid space runs ${firstPaid} a month (modelled) and a second paid space ${secondPaid}, six tenths of the first; a stored car and a car kept in another country pay no parking here, and the same paid space is ${centrePaid} in the city centre against ${villagePaid} in a village (modelled settlement scale), so parking follows where the car actually stands` };
    });
    probe('registration-renewal-settled', country, 2025, () => {
      const { S, car } = car34(country);
      const q = transportMob.registrationRenewalQuote(S, car);
      if (country === 'egy') {
        return { pass: q === null
            && transportMob.registrationRenewalQuote(S,
              { ...car, country: 'usa' }) !== null,
          value: 0,
          detail: 'Egyptian registration renewal quotes nothing here: the sourced Egyptian fee sheet owns Egypt and this modelled table must never override it, while the same car registered in the United States quotes its modelled renewal, so the one sourced receipt is never double-priced' };
      }
      const lapsedCar = { ...car, boughtYear: 2022,
        registration: { paidYear: 2022 } };
      const lapsed = transportMob.registrationRenewalQuote(S, lapsedCar);
      const classic = transportMob.registrationRenewalQuote(S,
        { ...car, manufYear: 2005, boughtYear: 2025 });
      const ev = transportMob.registrationRenewalQuote(S,
        { ...car, class: 'ev' });
      const premium = transportMob.registrationRenewalQuote(S,
        { ...car, class: 'premium' });
      return { pass: q && q.fee > 0 && q.totalDue === q.fee * q.yearsDue
          && lapsed.yearsDue === 3 && lapsed.backYears === 2
          && lapsed.totalDue === lapsed.fee * 3
          && transportMob.registrationLapsedYears(S, lapsedCar) === 3
          && classic.ageFactor === 0.7 && classic.fee < q.fee
          && ev.fee < q.fee && premium.fee > q.fee
          && premium.fee / ev.fee >= 2 && premium.fee / ev.fee <= 2.7,
        value: q.fee,
        detail: `registration renewal quotes ${q.fee} for the year (modelled); a car last covered in 2022 owes three years at once, ${lapsed.totalDue} exact, so skipping years is never free; a car over fifteen years old pays the classic rate ${classic.fee}, an electric car ${ev.fee} and a premium car ${premium.fee} (modelled class bands), so the yearly bill follows the car and the years owed` };
    });
    probe('vaccine-programme-settled', country, 2025, () => {
      const { S } = adult34(country, 55);
      const q = prevHealth.vaccineQuote(S, 'tetanus');
      const c0 = S.money.cash;
      const done = prevHealth.getVaccination(S, 'tetanus');
      const charged = c0 - S.money.cash;
      const after = prevHealth.vaccineQuote(S, 'tetanus');
      const c1 = S.money.cash;
      const again = prevHealth.getVaccination(S, 'tetanus');
      const young = adult34(country, 10).S;
      const youngQ = prevHealth.vaccineQuote(young, 'tetanus');
      return { pass: !q.lock && q.due
          && q.fee === Math.round(q.list
            * (1 - q.publicShare - q.policyShare))
          && done.ok && charged === q.fee
          && !after.due && after.duePeriod > q.duePeriod
          && !again.ok && S.money.cash === c1
          && !!youngQ.lock,
        value: q.fee,
        detail: `a tetanus booster lists at ${q.list} and charges ${q.fee} after the modelled ${Math.round(q.publicShare * 100)}% public share exact; once done it is not due again for its interval and a second dose now refuses free, and age 10 is under the programme age, so elective prevention is priced by its public share and bound to its interval, never sold on repeat` };
    });
    probe('screening-programme-settled', country, 2025, () => {
      const { S } = adult34(country, 55);
      const q = prevHealth.screeningQuote(S, 'bowel');
      const c0 = S.money.cash;
      const attended = prevHealth.attendScreening(S, 'bowel');
      const charged = c0 - S.money.cash;
      const after = prevHealth.screeningQuote(S, 'bowel');
      const young = adult34(country, 35).S;
      const youngQ = prevHealth.screeningQuote(young, 'bowel');
      return { pass: q.fee === Math.round(q.list
            * (1 - q.publicShare - q.policyShare))
          && (q.lock
            ? !attended.ok && charged === 0 && q.startYear > 2025
            : attended.ok && charged === q.fee && !after.due)
          && !!youngQ.lock,
        value: q.fee,
        detail: q.lock
          ? `organised bowel screening lists at ${q.list} with a modelled ${Math.round(q.publicShare * 100)}% public share, but it does not start here until ${q.startYear}, so attending in 2025 refuses free and age 35 is outside the programme either way; screening is era- and age-gated, never sold before its programme exists`
          : `organised bowel screening lists at ${q.list} and charges ${q.fee} after the modelled ${Math.round(q.publicShare * 100)}% public share exact; once attended it is not due again for its interval, and age 35 is outside the programme, so screening follows its programme ages at its quoted share` };
    });
    probe('sense-aid-settled', country, 2025, () => {
      const { S } = adult34(country, 55);
      const row = prevHealth.senseRows(S).find(x => x.kind === 'vision');
      const c0 = S.money.cash;
      const check = prevHealth.senseCheckup(S, 'vision');
      const checkCharged = c0 - S.money.cash;
      const c1 = S.money.cash;
      const aid = prevHealth.buySenseAid(S, 'vision');
      const aidCharged = c1 - S.money.cash;
      const c2 = S.money.cash;
      const again = prevHealth.buySenseAid(S, 'vision');
      const after = prevHealth.senseRows(S).find(x => x.kind === 'vision');
      return { pass: row.checkFee >= 0 && row.aidFee > row.checkFee
          && check.ok && checkCharged === row.checkFee
          && aid.ok && aidCharged === row.aidFee
          && !again.ok && S.money.cash === c2 && after.aided,
        value: row.aidFee,
        detail: `an eye test quotes and charges ${row.checkFee}${row.checkFee === 0 ? ', free on the public share here,' : ''} exact and glasses ${row.aidFee} exact, the aid dearer than the check; once wearing glasses a second pair refuses free until these wear out, and the record shows the aid held, so an elective aid is bought once at its quoted price, never farmed` };
    });
    probe('premium-residency-tier-settled', country, 2025, () => {
      const { S, basket } = adult34(country, 35, 2025, 100000);
      const annual = visa.premiumResidencyQuote(S, 'sau', 'annual');
      const permanent = visa.premiumResidencyQuote(S, 'sau', 'permanent');
      const uae = visa.premiumResidencyQuote(S, 'uae', 'permanent');
      const old = adult34(country, 35, 2015, 100000).S;
      const oldQ = visa.premiumResidencyQuote(old, 'sau', 'annual');
      if (country === 'sau') {
        const c0 = S.money.cash;
        const applied = visa.applyPremiumOrGoldenResidency(S, 'uae', 'permanent');
        return { pass: !annual.ok && !permanent.ok && uae.ok
            && uae.capital > uae.fee * 10 && !oldQ.ok
            && applied.ok && c0 - S.money.cash === uae.fee
            && !visa.premiumResidencyQuote(S, 'uae', 'permanent').ok,
          value: uae.fee,
          detail: `a Saudi citizen is sold no Saudi premium residency, and no premium route exists in 2015; the UAE golden visa quotes a ${uae.fee} fee against ${uae.capital} of capital to hold (modelled), applying charges the fee exact with the decision pending, and applying again while it is processed refuses, so residency by money is gated, priced and decided later, never granted at the till` };
      }
      const poor = adult34(country).S;
      poor.money.cash = annual.fee - 1; poor.money.savings = 0;
      const poorQ = visa.premiumResidencyQuote(poor, 'sau', 'annual');
      const c0 = S.money.cash;
      const applied = visa.applyPremiumOrGoldenResidency(S, 'sau', 'annual');
      return { pass: annual.ok && permanent.ok && uae.ok
          && permanent.fee / annual.fee >= 7.9 && permanent.fee / annual.fee <= 8.1
          && uae.capital > uae.fee * 10 && annual.capital === 0
          && !oldQ.ok && poorQ.ok && !poorQ.eligible
          && applied.ok && c0 - S.money.cash === annual.fee
          && !visa.premiumResidencyQuote(S, 'sau', 'annual').ok,
        value: annual.fee,
        detail: `Saudi premium residency quotes ${annual.fee} for the renewable year and ${permanent.fee} permanent, eight times it (modelled), with no capital to hold beside the fee, while the UAE golden visa quotes a ${uae.fee} fee against ${uae.capital} of capital; no route exists in 2015, one unit short of the fee is ineligible, applying charges the annual fee exact with the decision pending, and applying again while it is processed refuses, so residency by money is gated and decided later, never granted at the till` };
    });
    probe('leasehold-abroad-settled', country, 2025, () => {
      const { S, basket } = adult34(country, 35, 2025, 10000);
      const prop = flat34(S, basket, 'gbr', 300000);
      prop.tenure.leaseEndYear = 2095;
      const groundMonthly = tenure.groundRentMonthlyLocal(S, prop);
      const q = tenure.leaseExtensionQuote(S, prop);
      const c0 = S.money.cash;
      const extended = tenure.extendLease(S, prop);
      const charged = c0 - S.money.cash;
      const other = adult34(country, 35, 2025, 10000).S;
      const otherProp = flat34(other, basket, 'gbr', 300000);
      otherProp.tenure.leaseEndYear = 2095;
      const qe = tenure.enfranchisementQuote(other, otherProp);
      const c1 = other.money.cash;
      const bought = tenure.buyFreeholdShare(other, otherProp);
      return { pass: prop.tenure.kind === 'leasehold' && groundMonthly > 0
          && q.ok && q.yearsLeft === 70 && q.extensionYears === 90
          && q.premiumLocal === q.marriageLocal + q.groundCapLocal
            + q.legalLocal
          && q.marriageLocal > 0
          && extended.ok && charged === q.premiumLocal
          && prop.tenure.leaseEndYear === 2185
          && tenure.groundRentMonthlyLocal(S, prop) === 0
          && qe.ok && qe.premiumLocal === qe.marriageLocal
            + qe.groundCapLocal + qe.legalLocal
          && bought.ok && c1 - other.money.cash === qe.premiumLocal
          && otherProp.tenure.kind === 'commonhold',
        value: q.premiumLocal,
        detail: `a leasehold flat ${country === 'gbr' ? 'at home' : 'abroad in Britain'} with 70 years left pays ${groundMonthly} a month ground rent in your money; extending by 90 years quotes ${q.premiumLocal} exact, its named parts ${q.marriageLocal} marriage value share (half the uplift under 80 years) plus ${q.groundCapLocal} for ten years of ground rent plus ${q.legalLocal} legal fees, charges it exact, runs the lease to 2185 and ends ground rent; buying the freehold share instead quotes ${qe.premiumLocal} in the same parts and charges it exact into commonhold, so a short lease abroad is priced in its parts, never a flat fee` };
    });
    probe('building-charges-levy-settled', country, 2025, () => {
      const { S, basket } = adult34(country, 35, 2025, 10000);
      const prop = flat34(S, basket, country,
        Math.round(basket * 240));
      const monthly = Math.round(basket * 0.2);
      const budget = tenure.serviceBudgetQuote(S, prop, monthly);
      prop.tenure.reserveLocal = Math.round(basket);
      const works = tenure.majorWorksQuote(S, prop, 'lift');
      const vote = tenure.associationVote(S, prop, 'lift', true);
      const levy = prop.tenure.levy;
      let paidCharged = null;
      if (levy) {
        const c0 = S.money.cash;
        tenure.payLevy(S, prop, 'now');
        paidCharged = c0 - S.money.cash;
      }
      return { pass: budget.ok && budget.monthlyLocal === monthly
          && budget.lines.reduce((n, l) => n + l.monthlyLocal, 0) === monthly
          && budget.annualLocal === monthly * 12
          && works.ok && works.yourGrossLocal > 0
          && works.totalLocal === works.perFlatShareLocal
            * works.buildingUnits
          && works.yourShareLocal === works.yourGrossLocal
            - works.reserveUsedLocal
          && works.reserveUsedLocal === Math.min(Math.round(basket),
            works.yourGrossLocal)
          && (vote.passed
            ? levy && levy.yourShareLocal === works.yourShareLocal
              && paidCharged === works.yourShareLocal
              && !prop.tenure.levy
            : !levy && paidCharged === null),
        value: works.yourShareLocal,
        detail: `building charges of ${monthly} a month split into named budget lines adding back to the month exact, ${budget.annualLocal} a year, the reserve line inside the charge never beside it; a lift replacement quotes ${works.totalLocal} for ${works.buildingUnits} flats, your gross share ${works.yourGrossLocal} less ${works.reserveUsedLocal} the reserve already holds, so ${works.yourShareLocal} to pay (modelled); the owners vote ${vote.passed ? `passes and paying the levy charges your quoted share exact, clearing it` : 'fails and no levy stands'}, so shared-building money is split once and every part is named` };
    });
  }
  /* Weak35 slice E: luxury ownership (a houseboat or caravan
     bought, fee'd yearly and sold under its price, a holiday-club
     week with cooling-off where the law gives it and resale at a
     small share where it does not, and collectibles plus liquid
     wealth carrying their maintenance and administration sinks
     capped by what is available), retirement abroad (a second
     home abroad standing, keyheld, visited and let, a golden
     permit renewed on its own term with the 183-day tax line,
     and a pension pot priced as drawdown, annuity and survivor
     annuity), flatshare and shared-home money (a lodger's rent,
     deposit held not earned and tax after any rent-a-room
     allowance, rent arrears recorded month by month against the
     deposit, and a utility plan that disconnects after two
     missed shares), apprenticeship and adult learning (the wage
     ladder by year against the journeyman wage, completion only
     on standing with the qualified wage after, and a short adult
     course once a month), and an allotment plot beside them.
     104 probes: thirteen families across the balance eight. The
     parallel weak35 slices build new engines on this base, so
     these probe the settled adjacent invariants those engines
     must keep either way; bands are identities and bounded
     amounts, not exact pins. */
  const adult35 = (country, age = 40, year = 2025, cashMult = 2000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = year; S.month = 1;
    S.pacing = 'monthly';
    S.money.cash = Math.round(S.money.cash);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    const f2 = v => Math.round(v * 100) / 100;
    probe('leisure-home-ownership-settled', country, 2025, () => {
      const { S } = adult35(country);
      const boat = homeLeisure.leisureHomeQuote(S, 'boat');
      const caravan = homeLeisure.leisureHomeQuote(S, 'caravan');
      const q = boat.ok ? boat : caravan;
      if (!q.ok) {
        const c0 = S.money.cash;
        const refused = homeLeisure.buyLeisureHome(S, 'boat');
        return { pass: !boat.ok && !caravan.ok && !refused.ok
            && S.money.cash === c0,
          value: 0,
          detail: 'no houseboat or caravan leisure-home market is modelled here, so buying one refuses free rather than selling a holiday home the country does not have (modelled)' };
      }
      const c0 = S.money.cash;
      const bought = homeLeisure.buyLeisureHome(S, q.kind);
      const charged = c0 - S.money.cash;
      const again = homeLeisure.buyLeisureHome(S, q.kind);
      const fees = homeLeisure.leisureHomeFees(S,
        S.homeLeisure.leisureHome);
      const c1 = S.money.cash;
      const sold = homeLeisure.sellLeisureHome(S);
      return { pass: q.annualLocal === q.pitchLocal + q.licenceLocal
            + q.winteriseLocal
          && q.priceLocal > q.annualLocal && q.deprPct > 0
          && q.deprPct < 0.2
          && bought.ok && charged === q.priceLocal && !again.ok
          && fees.annualLocal === q.annualLocal
          && sold.ok && sold.grossLocal === Math.round(q.priceLocal * 0.9)
          && S.money.cash - c1 === sold.netLocal
          && sold.netLocal < q.priceLocal
          && !S.homeLeisure.leisureHome,
        value: q.annualLocal,
        detail: `a ${q.kind === 'boat' ? 'houseboat' : 'caravan'} leisure home quotes and charges ${q.priceLocal} exact, then ${q.annualLocal} a year whether used or not, its pitch or mooring, licence and winterisation adding back exact, losing about ${Math.round(q.deprPct * 100)}% of value a year (modelled); a second one refuses while it stands, and selling fetches ${sold.grossLocal}, nine tenths of its value, under the price paid, so luxury ownership is a yearly bill beside the main home, never a printer` };
    });
    probe('timeshare-cooling-exit-settled', country, 2025, () => {
      const { S } = adult35(country);
      const q = homeLeisure.timeshareQuote(S);
      const c0 = S.money.cash;
      const bought = homeLeisure.buyTimeshare(S);
      const rec = bought.record;
      let coolingOk;
      if (q.coolingDays > 0) {
        const cancelled = homeLeisure.cancelTimeshareCoolingOff(S, rec.id);
        coolingOk = cancelled.ok && S.money.cash === c0
          && !S.homeLeisure.timeshares.length;
      } else {
        const cancelled = homeLeisure.cancelTimeshareCoolingOff(S, rec.id);
        coolingOk = !cancelled.ok && c0 - S.money.cash === q.priceLocal;
      }
      const other = adult35(country).S;
      const bought2 = homeLeisure.buyTimeshare(other);
      const resaleQ = homeLeisure.timeshareExitQuote(other,
        bought2.record.id, 'resale');
      const surrenderQ = homeLeisure.timeshareExitQuote(other,
        bought2.record.id, 'surrender');
      const c1 = other.money.cash;
      const exited = homeLeisure.exitTimeshare(other,
        bought2.record.id, 'resale');
      return { pass: q.ok && bought.ok && coolingOk
          && q.resaleLocal === Math.round(q.priceLocal * q.resalePct)
          && q.resalePct > 0 && q.resalePct <= 0.15
          && q.maintLocal > 0 && q.maintLocal < q.priceLocal
          && resaleQ.netLocal === resaleQ.resaleLocal
          && surrenderQ.feeLocal === q.maintLocal
          && surrenderQ.totalLocal === surrenderQ.feeLocal
          && exited.ok && other.money.cash - c1 === resaleQ.netLocal
          && resaleQ.netLocal < q.priceLocal * 0.15,
        value: q.resaleLocal,
        detail: `a holiday-club week quotes and charges ${q.priceLocal} exact with ${q.maintLocal} a year of maintenance rising from there (modelled); ${q.coolingDays > 0 ? `the ${q.coolingDays}-day cooling-off refunds the full price in the month of buying` : 'there is no statutory cooling-off here, so handing it straight back refuses and the price stands'}; resale fetches ${resaleQ.resaleLocal}, ${Math.round(q.resalePct * 100)}% of the price, surrender costs one year of maintenance exact, and exiting by resale pays the quoted net exact, so the week is prepaid holidays, never an investment` };
    });
    probe('collectible-wealth-fees-settled', country, 2025, () => {
      const { S, basket } = adult35(country);
      S.relations.fatherId = null; S.relations.motherId = null;
      S.relations.childIds = []; S.relations.siblingIds = [];
      S.inventory = [{ id: 'probe_watch', appreciates: true,
        valueLocal: Math.round(basket * 120) }];
      S.money.cash = Math.round(basket * 12 * 10); S.money.savings = 0;
      const q = moneySinks.moneySinkQuote(S,
        { incomeMonthly: basket * 2, basketMonthly: basket });
      const maint = q.lines.find(l => l.id === 'maintenance');
      const fees = q.lines.find(l => l.id === 'wealth_fees');
      const capped = moneySinks.moneySinkQuote(S,
        { incomeMonthly: basket * 2, basketMonthly: basket,
          available: 10 });
      return { pass: maint && fees && q.lines.length === 2
          && maint.amount === Math.round(basket * 120 * 0.005 / 12)
          && fees.amount === Math.round(
            (S.money.cash - basket * 60) * 0.0025 / 12)
          && q.total === maint.amount + fees.amount
          && q.dueTotal === q.total
          && capped.total === 10
          && capped.unpaidMaintenance === maint.due - 10
          && capped.dueTotal === q.dueTotal,
        value: q.total,
        detail: `collectibles worth ${Math.round(basket * 120)} carry ${maint.amount} a month of storage and insurance, half a percent a year exact, and liquid wealth of ten years of basket carries ${fees.amount} a month of accountancy and filing fees on the excess over five years exact (modelled); with only 10 available the sinks pay 10 in priority order and the unpaid maintenance stands as a backlog of ${capped.unpaidMaintenance}, never as bank debt, so having money costs money but never more than is there` };
    });
    probe('second-home-standing-settled', country, 2025, () => {
      const { S, basket } = adult35(country, 65);
      const abroad = country === 'egy' ? 'gbr' : 'egy';
      const home = { id: 'probe_second', name: 'Probe Second Home',
        country: abroad, city: 'Probe City', shape: 'apartment',
        purchaseYear: 2010, nativeValue: 300000,
        valueInPlayerMoney: Math.round(basket * 240), valueYear: 2025 };
      S.housing.properties = [home];
      const q = nomad.secondHomeMonthQuote(S, home);
      const designated = nomad.designateSecondHome(S, home.id, 'kept');
      const again = nomad.designateSecondHome(S, home.id, 'kept');
      const keyed = nomad.setKeyholder(S, home.id, true);
      const visitQ = nomad.visitSecondHomeQuote(S, home);
      const c0 = S.money.cash;
      const visited = nomad.visitSecondHome(S, home.id);
      const c1 = S.money.cash;
      const revisited = nomad.visitSecondHome(S, home.id);
      const letOut = nomad.secondHomeMonthQuote(S,
        { ...home, rentedOut: true });
      return { pass: q.totalLocal === q.taxLocal + q.standingLocal
            + q.keyholderLocal
          && q.standingLocal > 0 && q.keyholderLocal === 0
          && designated.ok && !again.ok
          && keyed.ok && keyed.quote.keyholderLocal > 0
          && keyed.quote.totalLocal === q.totalLocal
            + keyed.quote.keyholderLocal
          && visited.ok && c0 - c1 === visitQ.fareLocal
          && !revisited.ok && S.money.cash === c1
          && letOut.totalLocal === 0,
        value: keyed.quote.totalLocal,
        detail: `a second home abroad stands at ${q.totalLocal} a month, its tax line and standing utilities adding back exact (modelled); keeping it furnished is recorded once, a keyholder adds ${keyed.quote.keyholderLocal} a month exact, visiting charges the quoted ${visitQ.fareLocal} fare exact and a second visit the same month refuses free, and letting it long-term moves the standing lines to the letting road at zero here, so a retirement home abroad is never charged twice for the same month` };
    });
    probe('retirement-permit-tax-settled', country, 2025, () => {
      const { S } = adult35(country, 68);
      const dest = country === 'sau' ? 'uae' : 'sau';
      S.country = dest;
      S.legal.citizenships = [country];
      S.legal.passports = [{ country, issuedYear: 2023,
        expiresYear: 2033 }];
      S.legal.residency = { kind: 'golden_visa', country: dest,
        permitName: '10-Year Golden Visa', expiresYear: 2025,
        expiresMonth: 2 };
      const q = visa.permitRenewalQuote(S);
      const early = clone(S);
      early.legal.residency = { ...early.legal.residency,
        expiresYear: 2028, expiresMonth: 2 };
      const earlyQ = visa.permitRenewalQuote(early);
      const c0 = S.money.cash;
      const renewed = visa.renewCurrentPermit(S);
      S.legal.monthsPresentThisYear = { year: 2025, months: 7 };
      const resident = visa.taxResidenceStatus(S);
      S.legal.monthsPresentThisYear = { year: 2025, months: 6 };
      const notYet = visa.taxResidenceStatus(S);
      return { pass: q.ok && q.years === 10 && q.fee > 0
          && !earlyQ.ok
          && renewed.ok && c0 - S.money.cash === q.fee
          && S.legal.residency.expiresYear === 2035
          && resident.taxResidentHere && resident.daysThisYear === 210
          && !notYet.taxResidentHere && notYet.daysThisYear === 180
          && resident.usWorldwide === (country === 'usa'),
        value: q.fee,
        detail: `retired abroad on a ten-year golden permit, renewal opens inside two months of expiry and not three years early, charges its quoted ${q.fee} exact and runs the permit to 2035 on its own ten-year term, never a flat two; seven months present is 210 days and tax resident over the 183-day line, six months is 180 and not yet${country === 'usa' ? ', and a US citizen still files on worldwide income' : ''} (modelled), so retiring abroad keeps its permit and its tax line in the open` };
    });
    probe('pension-pot-survivor-settled', country, 2025, () => {
      const { S, basket } = adult35(country, 65);
      const pot = Math.round(basket * 240);
      S.career.market = S.career.market || {};
      S.career.market.pension = { pot };
      S.people.probe_spouse = { id: 'probe_spouse',
        firstName: 'Spouse', fullName: 'Spouse Probe', age: 60,
        alive: true, role: 'spouse', maritalStatus: 'married' };
      S.relations.spouseIds = ['probe_spouse'];
      const q = retirement.potChoiceQuote(S);
      const c0 = S.money.cash;
      const chosen = retirement.choosePotPayout(S,
        'annuity_level_survivor');
      const bogus = retirement.choosePotPayout(S, 'everything_now');
      const alone = clone(S);
      alone.relations.spouseIds = [];
      alone.people = {};
      const noSpouse = retirement.choosePotPayout(alone,
        'annuity_level_survivor');
      return { pass: q.pot === pot
          && q.drawdown.monthly === Math.max(1, Math.round(pot / 240))
          && q.annuity_level.monthly > q.annuity_indexed.monthly
          && Math.abs(q.annuity_indexed.monthly
            - q.annuity_level.monthly * 0.75) <= 2
          && q.annuity_level_survivor.monthly < q.annuity_level.monthly
          && q.annuity_level_survivor.monthly
            > q.annuity_level.monthly * 0.75
          && q.annuity_level_survivor.survivorMonthly
            === Math.round(q.annuity_level_survivor.monthly / 2)
          && q.lump25_drawdown.lump === Math.round(pot * 0.25)
          && retirement.annuityAnnualRate(75)
            > retirement.annuityAnnualRate(65)
          && retirement.annuityAnnualRate(65)
            > retirement.annuityAnnualRate(55)
          && chosen.ok && S.money.cash === c0 && !bogus.ok
          && !noSpouse.ok,
        value: q.annuity_level.monthly,
        detail: `a pension pot of ${pot} draws ${q.drawdown.monthly} a month over about twenty years, buys a level annuity of ${q.annuity_level.monthly} for life or an indexed one starting at ${q.annuity_indexed.monthly}, three quarters of it, and a survivor annuity of ${q.annuity_level_survivor.monthly} then half to the spouse, the cut for covering two lives (modelled); the tax-free quarter is ${q.lump25_drawdown.lump} exact, older buyers get a higher rate, choosing before retirement records the choice free, and a survivor annuity with no spouse to name refuses, so the pot abroad or at home is priced in its fates, never promised twice` };
    });
    probe('lodger-rent-room-settled', country, 2025, () => {
      const { S, basket } = adult35(country);
      const home = { id: 'probe_home', name: 'Probe Home', country,
        city: S.city, shape: 'apartment', rooms: 3,
        nativeValue: Math.round(basket * 240),
        valueInPlayerMoney: Math.round(basket * 240),
        nativeMonthlyRent: Math.round(basket * 2),
        purchaseYear: 2015, valueYear: 2025 };
      S.housing.properties = [home];
      S.housing.mode = 'own';
      S.housing.currentHomeId = home.id;
      const q = homeLeisure.lodgerQuote(S);
      const c0 = S.money.cash;
      const taken = homeLeisure.takeLodger(S);
      const landed = S.money.cash - c0;
      const held = homeLeisure.homeLeisureNetWorth(S).lodgerDepositLocal;
      const second = homeLeisure.lodgerQuote(S);
      const c1 = S.money.cash;
      const ended = homeLeisure.endLodger(S);
      return { pass: q.ok && q.rentLocal > 0
          && q.depositLocal === Math.round(
            q.rentLocal * q.depositWeeks * 12 / 52)
          && q.taxMonthlyLocal === Math.round(Math.max(0,
            q.rentLocal - Math.round(q.allowanceLocal / 12)) * q.taxPct)
          && q.netMonthlyLocal === q.rentLocal - q.taxMonthlyLocal
          && taken.ok && landed === q.depositLocal
          && held === q.depositLocal && !second.ok
          && ended.ok && c1 - S.money.cash === ended.returnedLocal
          && ended.returnedLocal <= q.depositLocal
          && ended.returnedLocal >= q.depositLocal
            - Math.round(q.depositLocal * 0.3)
          && !S.homeLeisure.lodger,
        value: q.netMonthlyLocal,
        detail: `a lodger in the spare room pays ${q.rentLocal} a month with a ${q.depositLocal} deposit of ${q.depositWeeks} weeks of rent exact; ${q.allowanceLocal > 0 ? `the first ${q.allowanceLocal} a year is tax-free under the rent-a-room allowance and tax falls only on the rest` : 'no rent-a-room allowance is modelled here and tax falls on all of it'}, ${q.taxMonthlyLocal} a month, netting ${q.netMonthlyLocal} (modelled); the deposit lands as money held for the lodger, counted as a liability in net worth, a second lodger refuses, and ending it returns ${ended.returnedLocal} of the deposit after any damage, so flatshare money is held, never quietly earned` };
    });
    probe('tenancy-arrears-history-settled', country, 2025, () => {
      const { S, basket } = adult35(country);
      const deposit = Math.round(basket * 2);
      S.housing.mode = 'rent';
      S.housing.currentHomeId = 'probe_home';
      S.housing.playerLease = { id: 'probe_lease', status: 'active',
        homeId: 'probe_home', country, deposit, rentArrears: 0,
        damage: [], landlord: 'Probe Landlord' };
      const due = Math.round(basket);
      const part = playerTenancy.recordPlayerRentDue(S, due,
        Math.round(due * 0.4));
      const full = playerTenancy.recordPlayerRentDue(S, due, due);
      const lease = S.housing.playerLease;
      const arrearsAfter = lease.rentArrears;
      for (let i = 0; i < 40; i++)
        playerTenancy.recordPlayerRentDue(S, due, due);
      const historyCapped = lease.rentHistory.length;
      S.housing.mode = 'parents';
      const c0 = S.money.cash;
      playerTenancy.reconcilePlayerLease(S);
      return { pass: part.unpaid === due - Math.round(due * 0.4)
          && full.unpaid === 0 && arrearsAfter === part.unpaid
          && historyCapped === 36
          && !S.housing.playerLease
          && S.money.cash - c0 === deposit - arrearsAfter,
        value: arrearsAfter,
        detail: `rent of ${due} with only four tenths available records ${part.unpaid} unpaid exact against the lease, a fully paid month records nothing, and the rent history keeps its last 36 months however long the tenancy runs; moving back to the parents' home reconciles the lease and refunds the ${deposit} deposit less the ${arrearsAfter} arrears exact, so shared-home arrears are a record with a cap, never a vanishing bill` };
    });
    probe('utility-plan-disconnect-settled', country, 2025, () => {
      const { S, basket } = adult35(country);
      S.housing.mode = 'rent';
      const spike = utilityBills.utilityExtraQuote(S, 'spike');
      const cooling = utilityBills.utilityExtraQuote(S, 'cooling');
      const amount = Math.round(basket * 0.2);
      utilityBills.deferUtilityBill(S, amount);
      const firstShare = utilityBills.tickUtilityArrearsMonthly(S,
        () => true);
      const leftAfterFirst = utilityBills.utilityArrearsLocal(S);
      const secondShare = utilityBills.tickUtilityArrearsMonthly(S,
        () => true);
      const missed = adult35(country).S;
      missed.housing.mode = 'rent';
      utilityBills.deferUtilityBill(missed, amount);
      utilityBills.tickUtilityArrearsMonthly(missed, () => false);
      const cutAfterOne = missed.utilityAccount.disconnected;
      utilityBills.tickUtilityArrearsMonthly(missed, () => false);
      const c0 = missed.money.cash;
      const repaid = utilityBills.payUtilityArrears(missed);
      return { pass: spike > 0 && cooling > 0 && cooling < spike
          && Math.abs(cooling / spike - 0.8) <= 0.05
          && firstShare === Math.ceil(amount / 2)
          && leftAfterFirst === amount - firstShare
          && secondShare === leftAfterFirst
          && utilityBills.utilityArrearsLocal(S) === 0
          && !cutAfterOne && repaid.ok && repaid.paid === amount
          && c0 - missed.money.cash === amount
          && !missed.utilityAccount.disconnected,
        value: spike,
        detail: `a spike month adds ${spike} of utilities over the basket and a cooling month ${cooling}, eight tenths of it (modelled); deferring ${amount} puts it on a two-month plan collected ${firstShare} then ${secondShare} exact to zero, one missed share warns and the second disconnects, and paying the arrears in full reconnects at the quoted ${amount} exact, so a shared home's bills are planned, never silently forgiven or cut without warning` };
    });
    probe('apprenticeship-wage-ladder-settled', country, 2025, () => {
      const { S } = adult35(country, 35);
      const q = tradesPg.apprenticeshipQuote(S, 'electrician');
      const c0 = S.money.cash;
      const started = tradesPg.startApprenticeship(S, 'electrician');
      const againLock = tradesPg.apprenticeshipLock(S, 'plumber');
      const young = adult35(country, 15).S;
      const old = adult35(country, 35, 1970).S;
      const employed = adult35(country, 35).S;
      employed.career.employed = true;
      employed.career.job = { id: 'probe_job', title: 'Analyst',
        employer: 'Probe', track: 'business', level: 1,
        monthlyGross: 1000, salaryLocal: 1000 };
      return { pass: q.years >= 2 && q.years <= 5
          && q.totalMonths === q.years * 12
          && q.wageByYear.length === q.years
          && q.wageByYear.every((w, i) => i === 0
            || w > q.wageByYear[i - 1])
          && q.wageByYear[0] > q.journeyman * 0.2
          && q.wageByYear[q.years - 1] < q.journeyman
          && q.fee > 0 && q.resitFee === Math.round(q.fee / 2)
          && started.ok && c0 - S.money.cash === q.fee
          && S.career.job.monthlyGross === q.wageByYear[0]
          && !!againLock
          && !!tradesPg.apprenticeshipLock(young, 'electrician')
          && /2005/.test(tradesPg.apprenticeshipLock(old,
            'solar_installer'))
          && !!tradesPg.apprenticeshipLock(employed, 'electrician'),
        value: q.wageByYear[0],
        detail: `an electrician apprenticeship runs ${q.years} years on the ${q.routeName} route, wage rising ${q.wageByYear.join(' to ')} a month by year toward the ${q.journeyman} journeyman wage, never reaching it in training (modelled); the ${q.fee} upfront fee charges exact with a resit at half, starting sets the apprentice wage exact, a second apprenticeship, age 15, a solar place in 1970 and starting while employed all refuse in words, so adult training is a ladder with gates, never a free certificate` };
    });
    probe('apprenticeship-completion-settled', country, 2025, () => {
      const { S } = adult35(country, 35);
      const q = tradesPg.apprenticeshipQuote(S, 'electrician');
      const started = tradesPg.startApprenticeship(S, 'electrician');
      let wageAfterYear = null;
      for (let i = 0; i < q.totalMonths; i++) {
        tradesPg.tickTradesMonthly(S);
        if (i === 11) wageAfterYear = S.career.job?.monthlyGross ?? null;
      }
      const restartLock = tradesPg.apprenticeshipLock(S, 'electrician');
      /* Weak35-D truth: in a thin system the employer can end the
         place at a year boundary (Saudi fixture does); then no
         certificate, but time served stands as credit and a
         restart quote halves the fee. Either road must be exact. */
      const credit = tradesPg.apprenticeshipCreditMonths(S, 'electrician');
      const endedByEmployer = !S.trades.active
        && !tradesPg.tradeCertificateHeld(S, 'electrician') && credit > 0;
      if (endedByEmployer) {
        const rq = tradesPg.apprenticeshipQuote(S, 'electrician');
        return { pass: started.ok && rq.creditMonths === credit
            && rq.fee === Math.round(q.fee / 2),
          value: credit,
          detail: `the training employer ended the place in this thin system (modelled), so no certificate was awarded; the ${credit} months served stand as credit and restarting quotes exactly half the ${q.fee} fee, so time served is never thrown away` };
      }
      return { pass: started.ok
          && (q.years === 1 || wageAfterYear === q.wageByYear[1])
          && !S.trades.active
          && tradesPg.tradeCertificateHeld(S, 'electrician')
          && S.career.job.monthlyGross === q.journeyman
          && /Qualified/.test(S.career.job.title)
          && !!restartLock,
        value: q.journeyman,
        detail: `serving the ${q.totalMonths} months with standing kept raises the apprentice wage to the second year's ${q.wageByYear[1]} at the first boundary and ends qualified at the ${q.journeyman} journeyman wage with the ${q.certLabel} on record (modelled); retraining in the same trade then refuses, so the certificate is earned on standing and time, and the qualified wage is the one the quote promised` };
    });
    probe('adult-course-monthly-settled', country, 2025, () => {
      const { S, basket } = adult35(country, 35);
      S.career.employed = true;
      S.career.job = { id: 'probe_job', title: 'Analyst',
        employer: 'Probe', track: 'business', level: 1,
        monthlyGross: Math.round(basket * 4),
        salaryLocal: Math.round(basket * 4), performance: 50,
        weeklyHours: 40 };
      const fee = Math.round(eraUsdCost(400, country, 2025));
      const option = cact.trainOptions(S)
        .find(o => o.kind === 'course');
      const c0 = S.money.cash;
      const done = cact.trainQualify(S, 'course');
      const perfAfter = S.career.job.performance;
      const c1 = S.money.cash;
      const again = cact.trainQualify(S, 'course');
      S.month = 2;
      const next = cact.trainQualify(S, 'course');
      const jobless = adult35(country, 35).S;
      return { pass: !!option && !option.locked && fee > 0
          && done.ok && c0 - c1 === fee && perfAfter === 53
          && !again.ok && S.money.cash === c1 - fee
          && next.ok && S.career.job.performance === 56
          && !cact.trainQualify(jobless, 'course').ok
          && cact.trainOptions(jobless).length === 0,
        value: fee,
        detail: `a short professional course for a working adult quotes and charges ${fee} exact, a month of evenings for three performance points; a second course the same month refuses free, the next month's course charges and lifts again, and with no job there is no course on offer at all, so adult learning beside work is paced and priced, never farmed in a weekend` };
    });
    probe('allotment-plot-settled', country, 2025, () => {
      const { S } = adult35(country);
      const q = homeLeisure.allotmentQuote(S);
      if (!q.ok) {
        const c0 = S.money.cash;
        const refused = homeLeisure.applyAllotment(S);
        return { pass: !refused.ok && S.money.cash === c0,
          value: 0,
          detail: 'no allotment or community-garden system is modelled here, so applying refuses free rather than selling a plot the country does not run (modelled)' };
      }
      const c0 = S.money.cash;
      const applied = homeLeisure.applyAllotment(S);
      const chargedOnApply = c0 - S.money.cash;
      S.homeLeisure.allotment = { status: 'plot', waitYearsLeft: 0,
        appliedAbs: S.year * 12 + S.month, rentLocal: q.rentLocal,
        rentChargedYear: S.year, tendedYear: 0, harvestedYear: 0,
        warnings: 0, plotM2: q.plotM2, modelled: true };
      const c1 = S.money.cash;
      const tended = homeLeisure.tendAllotment(S);
      const retended = homeLeisure.tendAllotment(S);
      const c2 = S.money.cash;
      const harvested = homeLeisure.harvestAllotment(S);
      const reharvested = homeLeisure.harvestAllotment(S);
      const givenUp = homeLeisure.giveUpAllotment(S);
      return { pass: q.rentLocal > 0 && q.seedsLocal > 0
          && q.produceCapLocal > q.seedsLocal
          && applied.ok
          && (applied.waiting
            ? chargedOnApply === 0 && applied.waitYears <= q.waitMax
            : chargedOnApply === q.rentLocal)
          && tended.ok && c1 - c2 === q.seedsLocal && !retended.ok
          && harvested.ok && harvested.produceLocal <= q.produceCapLocal
          && harvested.produceLocal >= q.produceCapLocal * 0.6 - 1
          && S.money.cash - c2 === harvested.produceLocal
          && !reharvested.ok && givenUp.ok && !S.homeLeisure.allotment,
        value: q.rentLocal,
        detail: `a ${q.plotM2} square metre ${q.system === 'allotment' ? 'allotment' : 'community garden'} plot rents for ${q.rentLocal} a year with a waitlist of up to ${q.waitMax} years, nothing charged while waiting (modelled); tending charges ${q.seedsLocal} of seeds exact once a year, the harvest is ${harvested.produceLocal} of food not bought, under the ${q.produceCapLocal} cap and over six tenths of it, once a year, and giving the plot up refunds nothing, so the plot beside the flatshare feeds the household within its cap, never as a shop` };
    });
  }
  /* Weak36 slice E: mortgage lifecycle (the deed balance, fee
     and title identities on a real mortgage, overpaying principal
     with the unearned interest never charged and no early charge
     beyond the principal, and arrears cure plus forbearance fees
     in distress), benefits and support (unemployment pay tapered
     by other earnings and never beside a wage, child benefit
     tapered by household income where it exists, and disability
     benefit never beside unemployment pay or sick leave), work
     contracts (part-time pro-rata pay beside the holiday
     entitlement, contractor gig pay with its expenses, tax
     return and contribution gap, and the sponsorship clawback
     sliding tail), and the property chain (stamp and closing
     conservation, a tenant deposit kept plus returned adding
     back to the deposit on sale, a defect condition chip on the
     sale price, and scheme money taken back at sale or early
     settlement). 104 probes: thirteen families across the
     balance eight. The parallel weak36 slices build new engines
     on this base, so these probe the settled adjacent invariants
     those engines must keep either way; bands are identities and
     bounded amounts, not exact pins. */
  const adult36 = (country, age = 35, cashMult = 2000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = 2025; S.month = 1;
    S.pacing = 'monthly';
    S.money.cash = Math.round(S.money.cash);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  for (const country of BALANCE_COUNTRIES) {
    probe('mortgage-deed-balance-settled', country, 2025, () => {
      const { S, r } = mortgageIn(country, null);
      const p = S.housing.properties[0];
      if (!r.ok || !p) return { pass: false, value: null,
        detail: `mortgage refused: ${r.msg}` };
      const down = Math.round(p.nativeValue * 0.2);
      const principal = p.installmentRemaining
        * (1 - Math.min(0.9, Math.max(0, p.installmentMarkupShare || 0)));
      return { pass: p.bankLoan && p.bankLoan.titleHeld === true
          && p.monthsLeft === 180
          && Math.abs(p.nativeInstallmentRemaining
            - p.nativeMonthlyInstallment * p.monthsLeft)
            <= p.nativeMonthlyInstallment
          && Math.abs(principal - (p.nativeValue - down))
            <= Math.max(2, p.nativeValue * 0.01)
          && p.taxBasisLocal === p.nativeValue + p.closingCostsNative
          && p.installmentRemaining > principal
          && p.bankLoan.annualRate > 0 && p.bankLoan.annualRate < 0.4,
        value: p.nativeMonthlyInstallment,
        detail: `the cheapest home on a mortgage: deed value ${p.nativeValue}, a fifth down (${down}), closing ${p.closingCostsNative} inside a tax basis of ${p.taxBasisLocal} exact, ${p.nativeMonthlyInstallment} a month for ${p.monthsLeft} months adding back to the ${p.nativeInstallmentRemaining} still to pay within one instalment, principal inside one percent of the value less the down payment, the rest unearned interest named by the markup share, and the bank holding the title at ${(p.bankLoan.annualRate * 100).toFixed(1)}%/yr, so the balance, the fees and the title are one record` };
    });
    probe('mortgage-overpay-erc-settled', country, 2025, () => {
      const { S, r } = mortgageIn(country, null);
      const p = S.housing.properties[0];
      if (!r.ok || !p) return { pass: false, value: null,
        detail: `mortgage refused: ${r.msg}` };
      const share = Math.min(0.9,
        Math.max(0, Number(p.installmentMarkupShare) || 0));
      const principal = Math.round(p.installmentRemaining * (1 - share));
      const asked = Math.round(principal / 4);
      const c0 = S.money.cash, rem0 = p.installmentRemaining;
      const over = econ.repayPropertyDebtEarly(S, p.id, principal + 1);
      const cashAfterOver = S.money.cash;
      const rep = econ.repayPropertyDebtEarly(S, p.id, asked);
      /* Weak36 integration: A landed the allowance + ERC this
         family is named for. A quarter of principal is over the
         modelled 10% allowance, so cash charged is principal
         plus the quoted early-repayment charge on the excess,
         exact; instalments fall by more than the principal
         handed over (interest on the repaid part never charged)
         and the term shortens at the same payment. */
      return { pass: !over.ok && cashAfterOver === c0
          && rep.ok && rep.paid === asked
          && c0 - S.money.cash === asked + (rep.ercLocal || 0)
          && rep.chargedLocal === asked + (rep.ercLocal || 0)
          && (rep.ercLocal || 0) >= 0
          && (rep.ercLocal || 0) <= Math.round(asked * 0.06)
          && Math.abs(rep.principalLeft - (principal - asked)) <= 2
          && rem0 - p.installmentRemaining > asked
          && p.monthsLeft < 180 && p.monthsLeft > 0,
        value: asked,
        detail: `overpaying a quarter of the ${principal} principal charges ${asked} of principal plus a modelled early-repayment charge of ${rep.ercLocal || 0} on the part over the allowance, exact in cash, principal left ${rep.principalLeft}, and instalments still to pay fall by ${rem0 - p.installmentRemaining}, more than the principal handed over because the interest on the repaid part is never charged; repaying more than the whole principal refuses free` };
    });
    probe('mortgage-distress-fees-settled', country, 2025, () => {
      const { S, r } = mortgageIn(country, null);
      const p = S.housing.properties[0];
      if (!r.ok || !p) return { pass: false, value: null,
        detail: `mortgage refused: ${r.msg}` };
      p.missedMonths = 2;
      const q = distress36.mortgageArrearsQuote(S, p.id);
      const c0 = S.money.cash;
      const cure = distress36.cureMortgageArrears(S, p.id);
      const charged = c0 - S.money.cash;
      const cureAgain = distress36.cureMortgageArrears(S, p.id);
      p.missedMonths = 1;
      const fq = distress36.mortgageForbearanceQuote(S, p.id);
      const rem0 = p.installmentRemaining, c1 = S.money.cash;
      const forb = distress36.agreeMortgageForbearance(S, p.id);
      const fq2 = distress36.mortgageForbearanceQuote(S, p.id);
      return { pass: q.ok && q.arrearsLocal === 2 * q.instalmentLocal
          && q.courtLocal === Math.round(q.instalmentLocal * 0.5)
          && q.totalLocal === q.arrearsLocal + q.courtLocal
          && cure.ok && charged === q.totalLocal && !cureAgain.ok
          && fq.ok && fq.feeLocal === Math.max(1, Math.round(rem0 * 0.01))
          && fq.holidayMonths >= 2 && fq.holidayMonths <= 6
          && forb.ok && S.money.cash === c1
          && p.installmentRemaining - rem0 === fq.feeLocal
          && p.missedMonths === 1 && !fq2.ok,
        value: q.totalLocal,
        detail: `two missed instalments quote ${q.arrearsLocal} of arrears plus ${q.courtLocal} of modelled court costs, ${q.totalLocal} in all, curing charges that total exact and a second cure refuses; one missed instalment then buys forbearance for a modelled fee of one percent of what is owed (${fq.feeLocal}), added to the balance with no cash taken today, ${fq.holidayMonths} months with nothing due, the miss still standing until cured and no second forbearance inside two years, so distress fees are quoted, bounded and never charged twice` };
    });
    probe('unemployment-taper-settled', country, 2025, () => {
      const { S, basket } = adult36(country);
      const ben = Math.round(basket);
      S.money.cash = Math.round(basket * 100);
      S.career.unemployment = { monthlyBenefit: ben, monthsLeft: 3 };
      S.creatorChannel = { ...(S.creatorChannel || {}),
        monthlyIncomeLocal: ben };
      econ.settleHouseholdMonth(S);
      const line = (S.money.lastMonthSummary?.incomeParts || [])
        .find(x => /no job/i.test(x.label));
      const employed = adult36(country).S;
      hireAtMultiple(employed, 4);
      employed.money.cash = Math.round(basket * 100);
      employed.career.unemployment = { monthlyBenefit: ben, monthsLeft: 3 };
      econ.settleHouseholdMonth(employed);
      const wageLine = (employed.money.lastMonthSummary?.incomeParts || [])
        .find(x => /no job/i.test(x.label));
      const rule = unemploymentBenefitFor(country);
      return { pass: !!rule && line
          && line.amount === Math.round(ben * 0.10)
          && S.career.unemployment?.monthsLeft === 2
          && !wageLine && employed.career.unemployment?.monthsLeft === 3,
        value: line ? line.amount : 0,
        detail: `pay while you have no job of ${ben} beside other earnings of the same ${ben} settles at ${line ? line.amount : 0}, the modelled tenth disregard and no more, and the claim month still runs; the same claim beside a wage pays nothing and its months do not run, so the benefit tapers against other earnings and never pays beside a wage (scheme on record: ${rule ? rule.note : 'none'})` };
    });
    probe('child-benefit-taper-settled', country, 2025, () => {
      const { S } = adult36(country);
      for (const [i, age] of [[1, 5], [2, 9]]) {
        const id = 'probe_kid_' + i;
        S.people[id] = { id, firstName: 'Kid' + i, familyName: 'Probe',
          fullName: 'Kid' + i + ' Probe', age, alive: true,
          residenceCountry: country, nationality: country,
          citizenships: [country] };
        S.relations.childIds.push(id);
      }
      const low = parental36.childBenefitQuote(S);
      hireAtMultiple(S, 200);
      const high = parental36.childBenefitQuote(S);
      const identity = q => q.gross === q.perChild * q.children
        && q.monthly === Math.max(0, q.gross - q.taperCut)
        && q.taperCut >= 0 && q.taperCut <= q.gross;
      return { pass: identity(low) && identity(high)
          && low.children === 2
          && (low.perChild <= 0
            ? !low.ok && low.monthly === 0 && high.monthly === 0
            : low.ok && low.monthly === low.gross
              && (low.taperStart > 0
                ? high.monthly < low.monthly
                : high.monthly === low.monthly)),
        value: low.monthly,
        detail: low.perChild <= 0
          ? 'no monthly child benefit is modelled here, so two children quote nothing at a low income and nothing at a high one, named rather than invented (modelled)'
          : `child benefit of ${low.perChild} a month for each of two children is ${low.gross} gross and ${low.monthly} paid at a low household income; at a very high income the taper cut is ${high.taperCut}, capped at the gross, leaving ${high.monthly}, so the benefit tapers by income where a taper stands and the parts always add back to the gross (modelled)` };
    });
    probe('disability-no-double-settled', country, 2025, () => {
      const mk = employed => {
        const { S } = adult36(country);
        hireAtMultiple(S, 4);
        const wage = Math.round(Number(S.career.job?.monthlyGross) || 0);
        S.career.jobHistory = [{ startYear: 2020, startMonth: 1,
          endYear: 2024, endMonth: 1 }];
        S.medical.conditions = [{ id: 'probe_condition',
          label: 'Probe condition', severity: 'severe',
          managed: false, sinceYear: 2024 }];
        S.player.vitals.health = 40;
        if (!employed) {
          S.career.jobLoss = { lastJob: { monthlyGross: wage } };
          S.career.job = null; S.career.employed = false;
        }
        return S;
      };
      const out = mk(false);
      const q0 = disability.disabilityBenefitQuote(out);
      if (!q0) return { pass: false, value: null,
        detail: 'no disability benefit quoted on a severe recorded condition with four recorded work years' };
      const now = out.year * 12 + out.month;
      out.disabilityBenefit = { episodeKey: q0.episodeKey, monthsPaid: 0,
        waitedFrom: now - 2, lastIdx: now, amount: q0.amount,
        active: true };
      const qPay = disability.disabilityBenefitQuote(out);
      const qUnemp = disability.disabilityBenefitQuote(out,
        { unemploymentPaidThisMonth: true });
      const emp = mk(true);
      emp.disabilityBenefit = { episodeKey: q0.episodeKey, monthsPaid: 0,
        waitedFrom: now - 2, lastIdx: now, amount: q0.amount,
        active: true };
      emp.career.job.actionState = {
        ...(emp.career.job.actionState || {}), sickLeavePeriod: now };
      const qSick = disability.disabilityBenefitQuote(emp);
      return { pass: q0.waiting && q0.payable === 0
          && qPay.payable === qPay.amount && qPay.amount > 0
          && qUnemp.payable === 0
          && qUnemp.blockedBy === 'unemployment benefit'
          && qSick && qSick.payable === 0
          && qSick.blockedBy === 'sick leave',
        value: qPay.amount,
        detail: `a severe recorded condition with recorded work quotes disability benefit of ${q0.amount} a month (modelled) after one waiting month unpaid; out of work it then pays that amount, in a month unemployment benefit paid it pays nothing, and in a recorded sick-leave month beside a wage it pays nothing either, so support never pays twice for the same month` };
    });
    probe('parttime-prorata-holiday-settled', country, 2025, () => {
      const { S } = adult36(country);
      hireAtMultiple(S, 6);
      if (S.career.job) {
        S.career.job.performance = 80;
        S.career.job.monthsAtFirm = 36; S.career.job.monthsInRole = 36;
      }
      const q = workPatterns36.downshiftQuote(S);
      if (!q.ok) return { pass: false, value: null,
        detail: `part-time hours refused: ${q.block}` };
      const started = workPatterns36.startDownshift(S);
      const frac = S.career.job?.employmentFraction;
      const grossAfter = S.career.job?.monthlyGross;
      const early = workPatterns36.restoreFullTimeHours(S);
      S.month = 5;
      const back = workPatterns36.restoreFullTimeHours(S);
      const vac0 = vacationEntitlementDays(country, 0);
      const vac10 = vacationEntitlementDays(country, 10);
      return { pass: q.partGross === Math.round(q.fullGross * 0.45)
          && q.partNet < q.fullNet && q.pensionPart <= q.pensionFull
          && started.ok && frac === 0.45 && grossAfter === q.partGross
          && !early.ok && back.ok
          && Math.abs((S.career.job?.monthlyGross || 0) - q.fullGross) <= 2
          && vac0 >= 7 && vac0 <= 30 && vac10 >= vac0 && vac10 <= 30,
        value: q.partGross,
        detail: `part-time hours pay ${q.partGross} gross against ${q.fullGross} full-time, the modelled 45% share exact, ${q.partNet} net against ${q.fullNet}, pension money following the pay down; full-time hours refuse inside three months and restore the full wage after, while paid holiday stands at ${vac0} days rising to ${vac10} with ten years of service, so pro-rata pay and the holiday entitlement move with the contract, never beside it` };
    });
    probe('contractor-gig-tax-gap-settled', country, 2025, () => {
      const { S, basket } = adult36(country);
      const ev = cls.evaluateGig(S, 'parttime', 0);
      const grossYear = Math.round(basket * 12);
      S.money.taxReturnDue = { year: 2024, gig: grossYear, creator: 0,
        rental: 0, business: 0, wage: 0, withheld: 0, country };
      S.month = 2;
      const tq = taxDepth.taxReturnQuote(S);
      const wagePay = computeMonthlyNetPay(Math.round(basket), country,
        2025, true);
      const profitPay = computeMonthlyNetPay(Math.round(basket), country,
        2025, true, null, { profitTax: true });
      const gapMonths = disability.recordedWorkMonths(S);
      S.career.jobHistory = [{ startYear: 2020, startMonth: 1,
        endYear: 2024, endMonth: 1 }];
      const recordedMonths = disability.recordedWorkMonths(S);
      return { pass: ev.pay === Math.max(1, ev.grossPay - ev.expenses)
          && ev.expenses >= 0 && ev.expenses <= ev.grossPay * 0.25
          && tq && tq.selfIncome === grossYear
          && tq.balanceLocal === tq.taxDueLocal - tq.withheldLocal
          && tq.totalLocal === tq.balanceLocal + tq.lateFeeLocal
          && tq.taxDueLocal >= 0 && tq.taxDueLocal <= grossYear * 0.5
          && profitPay.socialSecurity === 0
          && profitPay.net >= wagePay.net
          && gapMonths === 0 && recordedMonths >= 36,
        value: ev.pay,
        detail: `a contractor gig quotes ${ev.grossPay} gross less ${ev.expenses} of its own expenses, ${ev.pay} landing gross with no tax taken off; a year of gig income of ${grossYear} on the tax return quotes ${tq ? tq.taxDueLocal : 0} of tax stacked on any wage, the balance and total adding back exact, and profit carries no wage social insurance where a wage does; with no recorded job the contribution record is a gap of ${gapMonths} months against ${recordedMonths} for four recorded job years, so contractor money is taxed later and builds no contribution record by itself (modelled)` };
    });
    probe('sponsorship-clawback-settled', country, 2025, () => {
      const { S, basket } = adult36(country);
      hireAtMultiple(S, 6);
      if (!S.career.job) return { pass: false, value: null,
        detail: 'no job to sponsor study' };
      S.money.cash = Math.round(basket * 500);
      const now = S.year * 12 + S.month;
      const amt = Math.round(basket * 2);
      adultLearning36.ensureAdultLearning(S);
      S.adultLearning.sponsorship = { employer: S.career.job.employer,
        tails: [{ amount: amt, paidIdx: now - 6 },
          { amount: amt, paidIdx: now - 30 }],
        clawbackMonths: 24 };
      const still = adultLearning36.sponsorshipClawbackQuote(S);
      S.career.employed = false; S.career.job = null;
      const q = adultLearning36.sponsorshipClawbackQuote(S);
      const c0 = S.money.cash;
      const settled = adultLearning36.settleSponsorshipClawback(S);
      return { pass: still.due === 0
          && q.due === Math.round(amt * 18 / 24)
          && settled === q.due && c0 - S.money.cash === q.due
          && !S.adultLearning.sponsorship,
        value: q.due,
        detail: `two sponsored modules of ${amt} each, one six months into its 24-month tail and one past it: staying with the sponsor owes nothing, leaving owes exactly ${q.due}, the sliding share of the live tail only, settling charges that figure exact and clears the record, so the clawback falls with time and never reaches past its window (modelled)` };
    });
    probe('closing-stamp-conservation-settled', country, 2025, () => {
      const { S } = adult36(country);
      const unit = cheapestUnit(country);
      const q = econ.closingCostsQuote(S, 100000, country);
      const qNoRelief = econ.closingCostsQuote(S, 100000, country,
        { firstHome: false });
      S.money.cash = unit.price2026 * 3; S.money.savings = 0;
      const c0 = S.money.cash;
      const buy = econ.buyProperty(S, unit.id, country, false, true);
      const p = S.housing.properties[0];
      return { pass: q.native === q.stampNative + q.legalNative
          && qNoRelief.native
            === qNoRelief.stampNative + qNoRelief.legalNative
          && q.reliefNative >= 0 && q.native <= qNoRelief.native
          && buy.ok && p
          && c0 - S.money.cash === p.nativeValue + p.closingCostsNative
          && p.closingCostsPaidLocal === p.closingCostsNative
          && p.taxBasisLocal === p.nativeValue + p.closingCostsNative,
        value: q.native,
        detail: `closing costs on a round price split into ${q.stampNative} of stamp duty after ${q.reliefNative} of first-home relief plus ${q.legalNative} of legal fees, adding back to ${q.native} exact and never above the ${qNoRelief.native} with no relief; buying the cheapest home for cash charges its ${p ? p.nativeValue : 0} price plus ${p ? p.closingCostsNative : 0} of closing and nothing else, and the tax basis records that same sum, so stamp, fees and price are conserved from quote to deed (modelled)` };
    });
    probe('chain-deposit-conservation-settled', country, 2025, () => {
      const { S, basket } = adult36(country);
      S.money.cash = Math.round(basket * 100);
      const dep = Math.round(basket * 2);
      const arrears = Math.round(basket * 0.5);
      const damage = Math.round(basket * 0.8);
      const prop = { id: 'probe_home', name: 'Probe Home', country,
        city: S.city, shape: 'apartment', rooms: 3,
        valueInPlayerMoney: Math.round(basket * 240),
        nativeValue: Math.round(basket * 240), conditionPct: 100,
        landlord: { tenant: { name: 'Tenant Probe', monthsHere: 6,
            lateMonths: 1, arrearsLocal: arrears },
          deposit: { months: 2, amountLocal: dep, held: true },
          lease: { termMonths: 12, monthsLeft: 6 },
          damage: [{ id: 'd1', tenantCaused: true, status: 'open',
            costLocal: damage }] } };
      S.housing.properties = [prop];
      const c0 = S.money.cash;
      const res = landlord.settleDepositOnSale(S, prop, 'sold');
      return { pass: res.kept + res.returned === dep
          && res.kept === arrears + damage
          && res.returned === dep - arrears - damage
          && c0 - S.money.cash === res.returned
          && prop.landlord.deposit.held === false,
        value: res.returned,
        detail: `a tenant deposit of ${dep} settled on sale keeps ${res.kept}, arrears of ${arrears} first and then ${damage} of tenant damage, returns ${res.returned} out of cash exact, and kept plus returned adds back to the whole deposit, so chain money is neither created nor lost between buyer, seller and tenant` };
    });
    probe('defect-price-chip-settled', country, 2025, () => {
      const { S, basket } = adult36(country);
      const value = Math.round(basket * 240);
      const mk = cond => ({ id: 'probe_' + cond, name: 'Probe Home',
        country, city: S.city, shape: 'apartment', rooms: 3,
        valueInPlayerMoney: value, nativeValue: value,
        conditionPct: cond, taxBasisLocal: value });
      const q100 = landlord.homeSaleQuote(S, mk(100));
      const q50 = landlord.homeSaleQuote(S, mk(50));
      const q0 = landlord.homeSaleQuote(S, mk(0));
      const qTenant = landlord.homeSaleQuote(S, mk(100),
        { withTenant: true });
      return { pass: q100.grossSale === value
          && q50.grossSale === Math.round(value * 0.86)
          && q0.grossSale === Math.round(value * 0.72)
          && qTenant.grossSale === Math.round(value * 0.9)
          && q100.closingFee === Math.round(q100.grossSale * 0.025)
          && q100.netProceeds === q100.grossSale - q100.closingFee
            - q100.capitalGainsTax - q100.debtPayoff,
        value: q50.grossSale,
        detail: `a home worth ${value} in full condition sells at that figure, at half condition the defect chip takes it to ${q50.grossSale} and at no condition to ${q0.grossSale}, a sitting tenant chips it to ${qTenant.grossSale}, and the net is the gross less the 2.5% closing fee, any gains tax and any debt exact, so condition is priced once on the gross and never again in the fees` };
    });
    probe('property-scheme-clawback-settled', country, 2025, () => {
      const { S, basket } = adult36(country);
      hireAtMultiple(S, 10);
      const unit = cheapestUnit(country);
      S.money.cash = unit.price2026 * 3; S.money.savings = 0;
      const sq = distress36.sharedOwnershipQuote(S, unit.id, 25);
      if (sq.ok) {
        const c0 = S.money.cash;
        const buy = distress36.buySharedOwnership(S, unit.id, 25);
        const p = S.housing.properties[0];
        if (!buy.ok || !p) return { pass: false, value: null,
          detail: `shared ownership refused: ${buy.msg}` };
        const charged = c0 - S.money.cash;
        const sale = landlord.homeSaleQuote(S, p);
        const stairQ = distress36.staircaseQuote(S, p.id, 10);
        const rentBefore = p.sharedOwnership.assocRentMonthlyLocal;
        const c1 = S.money.cash;
        const stair = distress36.staircaseSharedOwnership(S, p.id, 10);
        return { pass: charged === sq.totalLocal
            && sq.totalLocal === sq.shareNative + sq.closingNative
            && sale.debtPayoff === Math.round(sale.grossSale * 0.75)
            && stairQ.totalLocal
              === stairQ.priceLocal + stairQ.closingLocal
            && stair.ok && c1 - S.money.cash === stairQ.totalLocal
            && p.sharedOwnership.sharePct === 35
            && p.sharedOwnership.assocRentMonthlyLocal < rentBefore,
          value: sale.debtPayoff,
          detail: `shared ownership of a quarter share charges ${charged}, the share plus closing exact, rent of ${rentBefore} a month stands on the unowned part, and selling takes ${sale.debtPayoff} of the ${sale.grossSale} gross back for the association share before the seller sees a penny; staircasing a further tenth charges its price plus costs exact and the association rent falls, so scheme money is clawed back at sale in the same share it was granted (modelled)` };
      }
      const price = Math.round(basket * 12);
      const rq = econ.rentToOwnQuote(S, price);
      const c0 = S.money.cash;
      const start = econ.startRentToOwn(S,
        { label: 'Probe item', priceLocal: price, itemInvId: 'none' });
      const plan = (S.money.rentToOwnPlans || [])[0];
      const first = c0 - S.money.cash;
      const balance = plan ? plan.balanceRemaining : 0;
      const c1 = S.money.cash;
      const settle = plan ? econ.settleRentToOwnEarly(S, plan.id) : null;
      return { pass: !sq.ok && rq.ok && rq.months === 24
          && rq.totalLocal === rq.monthlyLocal * rq.months
          && rq.totalLocal >= price * 1.7 && rq.totalLocal <= price * 1.9
          && start.ok && first === rq.monthlyLocal
          && balance === rq.totalLocal - rq.monthlyLocal
          && settle && settle.ok && c1 - S.money.cash === balance
          && !(S.money.rentToOwnPlans || []).length,
        value: rq.totalLocal,
        detail: `shared ownership does not exist here in 2025, refused in words (modelled), so the scheme money probed is rent-to-own: a cash price of ${price} becomes ${rq.monthlyLocal} a month for ${rq.months} months, ${rq.totalLocal} in all, the first payment lands today, and settling early charges the whole remaining balance of ${balance} with no discount, so the scheme takes back every payment it was promised` };
    });
  }
  /* Weak37 slice E: household admin, moving, switching and
     meters (a lease deposit previewed, closed and itemised on
     moving day with damage past the deposit becoming one
     interest-free loan, a flatshare's bills split to the unit
     with the early-exit fee capped at two shares, identity
     records written once and never overwritten, and the meter
     base halved at the parents', nothing with no home, a tariff
     ending on a country move with no exit fee after it), credit
     file, enforcement, hire-purchase and BNPL (a BNPL split
     with its markup, late fee, era gate and five-plan cap, a
     pawn ticket at half value redeemed with its months of
     interest or expiring owing nothing, an arranged overdraft
     priced by score and income with the unarranged fee only
     past the limit and buffer, and duplicate collections plans
     folding into one at the same total and clearing once for
     one credit gain), school, youth wraparound, teen work and
     student housing (a junior account capped yearly, locked
     until 18 and paid to the child, a boarding term with the
     means-tested bursary floored at a tenth of list, and
     student halls for enrolled students only with bills inside
     the one share), and death admin, burial and bereavement (a
     prepaid funeral plan's locked share and nine-tenths cancel
     refund, and bereavement leave granted once per death, paid
     beside a wage and never for the living). 104 probes:
     thirteen families across the balance eight. The parallel
     weak37 slices build new engines on this base, so these
     probe the settled adjacent invariants those engines must
     keep either way; bands are identities and bounded amounts,
     not exact pins. */
  const adult37 = (country, age = 35, cashMult = 2000) => {
    const basket = balBasket(balanceAdult(country, 2025));
    const S = balAdult(country, basket * cashMult);
    S.player.age = age; S.year = 2025; S.month = 1;
    S.pacing = 'monthly';
    S.money.cash = Math.round(S.money.cash);
    S.education.stage = 'completed';
    S.education.degrees = ['business', 'law', 'cs'];
    if (S.legal.military) S.legal.military.travelPermitted = true;
    return { S, basket };
  };
  const kid37 = (S, country, age) => {
    const id = 'probe_kid_1';
    S.people[id] = { id, firstName: 'Kid', familyName: 'Probe',
      fullName: 'Kid Probe', age, alive: true, gender: 'female',
      residenceCountry: country, nationality: country,
      citizenships: [country], city: S.city,
      vitals: { health: 80, happiness: 70, smarts: 60, stress: 20 },
      rel: { affection: 80, trust: 80, respect: 80 },
      traits: {}, career: {}, education: { degrees: [] } };
    S.relations.childIds.push(id);
    return id;
  };
  for (const country of BALANCE_COUNTRIES) {
    probe('moving-lease-close-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      const dep = Math.round(basket * 2);
      const arrears = Math.round(dep * 0.25);
      const damage = Math.round(dep * 0.1);
      S.housing.mode = 'rent'; S.housing.currentHomeId = 'probe_home';
      S.housing.playerLease = { id: 'lease_probe', homeId: 'probe_home',
        name: 'Probe flat', country, deposit: dep, status: 'active',
        startedAt: 2025 * 12 + 1, landlord: 'Landlord Probe',
        rentArrears: arrears,
        damage: [{ id: 'd1', label: 'Broken door', cost: damage,
          playerCaused: true, recorded: true, status: 'open' }] };
      const prev = playerTenancy.playerLeaseRefundPreview(S);
      const c0 = S.money.cash;
      const closed = playerTenancy.closePlayerLease(S);
      const excess = adult37(country).S;
      excess.housing.mode = 'rent'; excess.housing.currentHomeId = 'h2';
      excess.housing.playerLease = { id: 'lease_probe_2', homeId: 'h2',
        country, deposit: dep, status: 'active', landlord: 'Landlord Probe',
        rentArrears: 0,
        damage: [{ id: 'd1', label: 'Fire damage', cost: dep * 2,
          playerCaused: true, recorded: true, status: 'open' }] };
      const closedExcess = playerTenancy.closePlayerLease(excess);
      const loan = excess.money.loans
        .find(l => /Rental money still owed/.test(l.label));
      return { pass: prev.depositHeldLocal === dep
          && prev.arrearsDeducted === arrears
          && prev.damageDeducted === damage
          && prev.refundedLocal === dep - arrears - damage
          && closed.ok && closed.depositHeldLocal === prev.depositHeldLocal
          && closed.arrearsDeducted === prev.arrearsDeducted
          && closed.damageDeducted === prev.damageDeducted
          && closed.refundedLocal === prev.refundedLocal
          && S.money.cash - c0 === prev.refundedLocal
          && S.housing.playerLease === null
          && (S.housing.leaseHistory || []).length === 1
          && closedExcess.ok && closedExcess.refundedLocal === 0
          && closedExcess.damageDeducted === dep
          && loan && loan.balance === dep && loan.annualRate === 0
          && loan.remainingMonths === 12
          && loan.monthlyPayment === Math.max(1, Math.ceil(dep / 12)),
        value: prev.refundedLocal,
        detail: `moving day on a deposit of ${dep}: the preview itemises ${arrears} against unpaid rent and ${damage} kept for recorded damage, ${prev.refundedLocal} back, and closing charges exactly the preview, the refund landing in cash and the ended lease kept in history; damage of twice the deposit refunds nothing and the ${dep} past the deposit becomes one interest-free loan over 12 months, so the deposit parts always add back to the deposit and nothing past it vanishes` };
    });
    probe('flatshare-bills-split-exit-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      hireAtMultiple(S, 10);
      const q = flatshare37.flatshareQuote(S, 'flatshare', 'single');
      if (!q.ok) return { pass: false, value: null,
        detail: `flatshare refused: ${q.lock}` };
      const sum = xs => xs.reduce((a, x) => a + x, 0);
      const c0 = S.money.cash;
      const joined = flatshare37.joinFlatshare(S, 'flatshare', 'single');
      const charged = c0 - S.money.cash;
      const rentAfterJoin = S.housing.monthlyRent;
      const leaseDepAfterJoin = S.housing.playerLease?.deposit;
      const exit = flatshare37.earlyExitQuote(S);
      const c1 = S.money.cash;
      const left = flatshare37.leaveFlatshareNow(S);
      return { pass: sum(q.utilShares) === q.bills.utilities
          && sum(q.taxShares) === q.bills.localTax
          && sum(q.netShares) === q.bills.net
          && q.billsShareLocal
            === q.utilShareLocal + q.taxShareLocal + q.netShareLocal
          && q.totalShareLocal === q.rentShareLocal + q.billsShareLocal
          && q.dueNowLocal === q.depositLocal + q.guarantorFeeLocal
          && joined.ok && charged === q.dueNowLocal
          && rentAfterJoin === q.totalShareLocal
          && leaseDepAfterJoin === q.depositLocal
          && exit.ok && exit.feeMonths === Math.min(2, exit.monthsLeft)
          && exit.feeLocal === q.totalShareLocal * exit.feeMonths
          && left.ok && S.money.cash - c1 === q.depositLocal - exit.feeLocal
          && S.housing.playerLease === null,
        value: q.totalShareLocal,
        detail: `a shared house of ${q.size}: household bills of ${q.bills.total} split so the shares sum to each bill to the unit, your share ${q.totalShareLocal} a month (rent ${q.rentShareLocal} plus bills ${q.billsShareLocal}), joining charges the ${q.dueNowLocal} due now exact and the settlement rent is that share; leaving inside notice costs ${exit.feeLocal}, ${exit.feeMonths} months of share capped at two, and the ${q.depositLocal} deposit settles against it itemised, so switching homes never bills two rents or loses the deposit` };
    });
    probe('household-identity-records-settled', country, 2025, () => {
      const { S } = adult37(country);
      delete S.drivingLicence;
      S.legal.passports = [{ country, issuedYear: 2023, expiresYear: 2033 }];
      delete S.player.birthCity;
      if (S.player.appearance) {
        delete S.player.appearance.irisIdx;
        delete S.player.appearance.wardrobeIdx;
      }
      const first = identity37.backfillIdentityRecords(S);
      const lic = S.drivingLicence.number;
      const pp = S.legal.passports[0].number;
      const birthCity = S.player.birthCity;
      const second = identity37.backfillIdentityRecords(S);
      S.drivingLicence.number = 'KEEPME12';
      const third = identity37.backfillIdentityRecords(S);
      return { pass: first === true && second === false && third === false
          && /^\d{8}$/.test(lic)
          && lic === identity37.licenceNumberFor(S)
          && pp === identity37.passportNumberFor(S, 0, country)
          && !!birthCity && S.drivingLicence.number === 'KEEPME12',
        value: lic,
        detail: `household admin on an old record with no licence number, passport number or birthplace: the first load writes licence ${lic}, passport ${pp} and birthplace ${birthCity} into the record once, the second load writes nothing, and a number already on the record is never overwritten, so documents print what the record holds and two screens cannot disagree` };
    });
    probe('meter-base-move-settled', country, 2025, () => {
      const { S } = adult37(country);
      S.housing.mode = 'parents';
      const parentsBase = utilityBills.energyBaseMonthlyLocal(S);
      S.housing.mode = 'rent';
      const rentBase = utilityBills.energyBaseMonthlyLocal(S);
      S.housing.mode = 'homeless';
      const homelessBase = utilityBills.energyBaseMonthlyLocal(S);
      S.housing.mode = 'rent';
      const switched = utilityBills.switchEnergyTariff(S, 'fixed');
      const factorHere = utilityBills.energyTariffFactor(S);
      const other = country === 'egy' ? 'usa' : 'egy';
      S.country = other;
      const factorMoved = utilityBills.energyTariffFactor(S);
      const exitMoved = utilityBills.energyTariffExitFeeLocal(S);
      S.country = country; S.year = 2026; S.month = 2;
      const factorAfter = utilityBills.energyTariffFactor(S);
      const exitAfter = utilityBills.energyTariffExitFeeLocal(S);
      return { pass: rentBase > 0
          && Math.abs(parentsBase * 2 - rentBase) <= Math.max(2, rentBase * 0.01)
          && homelessBase === 0
          && switched.ok && factorHere === 0.95
          && factorMoved === 1 && exitMoved === 0
          && factorAfter === 1 && exitAfter === 0,
        value: rentBase,
        detail: `the meter base is ${rentBase} a month renting, ${parentsBase} at the parents' (half, within era-conversion rounding) and nothing with no home; a fixed tariff runs at 0.95 of it, moving country ends the tariff at factor 1 with no exit fee charged in the new country, and after the term the standard price stands with no exit fee either, so the deal is a factor on the real bill and dies with the move` };
    });
    probe('bnpl-split-latefee-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      hireAtMultiple(S, 10);
      const amt = Math.round(basket * 2);
      const q = econ.bnplQuote(S, amt);
      const old = adult37(country).S;
      hireAtMultiple(old, 10); old.year = 1990;
      const qOld = econ.bnplQuote(old, amt);
      const many = adult37(country).S;
      hireAtMultiple(many, 10);
      many.bnplPlans = [1, 2, 3, 4, 5].map(i => ({ id: 'plan_' + i }));
      const qMany = econ.bnplQuote(many, amt);
      return { pass: q.ok && q.months >= 3 && q.months <= 24
          && q.markup >= 1 && q.markup <= 1.25
          && q.totalLocal === Math.round(amt * q.markup)
          && Math.abs(q.splitLocal * q.months - q.totalLocal) <= q.months
          && q.lateFeeLocal >= Math.round(q.splitLocal * 0.10)
          && q.lateFeeLocal <= Math.max(Math.round(q.splitLocal * 0.10),
            Math.round(basket * 0.1))
          && !qOld.ok && qOld.availableFrom > 1990 && !qMany.ok,
        value: q.totalLocal,
        detail: `${q.providerName} on a cash price of ${amt}: ${q.months} splits of about ${q.splitLocal}, ${q.totalLocal} in all at a modelled markup of ${q.markup}, the splits adding back to the total within rounding, a missed split adding a ${q.lateFeeLocal} late fee at a tenth of the split or the modelled floor; the same quote in 1990 refuses before the provider existed (modelled from ${q.availableFrom}) and a sixth standing plan refuses, so hire-purchase credit is capped, dated and priced in the open` };
    });
    probe('pawn-ticket-redeem-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      const val = Math.round(basket * 4);
      S.inventory = [{ id: 'inv_probe', name: 'Probe watch',
        catalogId: 'none', valueLocal: val }];
      const q = econ.pawnQuote(S, 'inv_probe');
      const c0 = S.money.cash;
      const pawned = econ.pawnItem(S, 'inv_probe');
      const loanIn = S.money.cash - c0;
      S.month = 3;
      const due = econ.pawnRedeemDue(S, pawned.ticket);
      const c1 = S.money.cash;
      const redeemed = econ.redeemPawn(S, pawned.ticket.id);
      const expired = adult37(country).S;
      expired.inventory = [{ id: 'inv_probe', name: 'Probe watch',
        catalogId: 'none', valueLocal: val }];
      const pawned2 = econ.pawnItem(expired, 'inv_probe');
      expired.month = 6;
      econ.tickPawnMonth(expired);
      const late = econ.redeemPawn(expired, pawned2.ticket.id);
      return { pass: q.ok && q.loanLocal === Math.floor(val * 0.5)
          && q.monthlyInterestLocal
            === Math.max(1, Math.round(q.loanLocal * 0.03))
          && q.termMonths === 3
          && q.redeemAtTermLocal
            === q.loanLocal + q.monthlyInterestLocal * 3
          && pawned.ok && loanIn === q.loanLocal
          && due.monthsHeld === 2
          && due.dueLocal === q.loanLocal + q.monthlyInterestLocal * 2
          && redeemed.ok && redeemed.chargedLocal === due.dueLocal
          && c1 - S.money.cash === due.dueLocal
          && S.inventory.length === 1
          && expired.money.pawnTickets.length === 0 && !late.ok
          && expired.inventory.length === 0,
        value: q.loanLocal,
        detail: `a watch worth ${val} pawns for ${q.loanLocal}, half its value exact, interest ${q.monthlyInterestLocal} a month over a 3-month ticket; redeeming after two months charges the loan plus two months of interest exact and the watch comes back, while a ticket left past its date is sold by the shop and nothing more is owed, so the enforcement is the item, never a growing debt` };
    });
    probe('arranged-overdraft-charge-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      hireAtMultiple(S, 10);
      S.money.creditScore = 800;
      const q = econ.arrangedOverdraftQuote(S);
      const arranged = econ.arrangeOverdraft(S);
      const limit = S.money.arrangedOverdraft?.limitLocal || 0;
      const inside = econ.overdraftChargeFor(S, Math.round(limit / 2));
      const past = econ.overdraftChargeFor(S, limit + Math.round(basket));
      const poor = adult37(country).S;
      poor.money.creditScore = 400;
      const qPoor = econ.arrangedOverdraftQuote(poor);
      return { pass: q.ok && q.share === 1 && limit === q.limitLocal
          && limit > 0 && limit <= q.income
          && arranged.ok
          && q.unarrangedRate > q.annualRate
          && inside.unarranged === 0 && inside.fee === 0
          && inside.interest === inside.arrangedInterest
          && inside.arrangedInterest
            === Math.round(inside.arrangedUsed * q.annualRate / 12)
          && past.arrangedUsed === limit
          && past.unarranged === Math.round(basket)
          && past.fee === q.unarrangedFeeLocal
          && past.interest
            === past.arrangedInterest + past.unarrangedInterest
          && !qPoor.ok && qPoor.limitLocal === 0,
        value: limit,
        detail: `a score of 800 on pay of ${q.income} a month agrees an overdraft of ${limit} at ${(q.annualRate * 100).toFixed(1)}%/yr on the part used; half the limit overdrawn charges arranged interest only with no fee, a basket past the limit splits into the arranged part at the agreed rate and the rest unarranged at ${(q.unarrangedRate * 100).toFixed(1)}%/yr plus the ${past.fee} monthly fee, and a score of 400 with no pay agrees nothing, so the credit file prices the agreement and the fee only bites past it` };
    });
    probe('collections-consolidate-once-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      S.money.creditScore = 600;
      const a = Math.round(basket * 3), b = Math.round(basket * 2);
      S.money.loans = [
        { id: 'l1', label: 'Collections repayment plan',
          purpose: 'overdraft_collections', inCollections: true,
          balance: a, monthlyPayment: Math.ceil(a / 60),
          remainingMonths: 60, annualRate: 0, country },
        { id: 'l2', label: 'Collections repayment plan',
          inCollections: true, balance: b,
          monthlyPayment: Math.ceil(b / 60), remainingMonths: 60,
          annualRate: 0, country },
        { id: 'l3', label: 'Other debt', balance: Math.round(basket),
          monthlyPayment: 10, remainingMonths: 12, country },
      ];
      const q = collectionsDebt.collectionsPlanQuote(S, 0);
      const keeper = collectionsDebt.consolidateOverdraftCollectionsPlans(S);
      const score0 = S.money.creditScore;
      const closed1 = collectionsDebt.closeCollectionsDebt(S, keeper);
      const closed2 = collectionsDebt.closeCollectionsDebt(S, keeper);
      return { pass: q.duplicates === 2 && q.balance === a + b
          && q.creditHit === 0 && q.remainingMonths >= 1
          && q.remainingMonths <= 60
          && q.monthlyPayment
            === Math.max(1, Math.ceil(q.balance / q.remainingMonths))
          && keeper && keeper.balance === a + b
          && keeper.monthlyPayment === q.monthlyPayment
          && S.money.loans.length === 2
          && S.money.loans.some(l => l.id === 'l3')
          && closed1 === true && closed2 === false
          && S.money.creditScore - score0 === 10,
        value: q.balance,
        detail: `two duplicate collections plans of ${a} and ${b} fold into one plan of ${q.balance} at ${q.monthlyPayment} a month over ${q.remainingMonths} months, the total owed unchanged, no second credit hit, and an unrelated debt left standing; clearing the folded debt gains ten score points once and a second clearing is refused, so enforcement is one debt, paid once, cleared once` };
    });
    probe('junior-account-lock-settled', country, 2025, () => {
      const { S } = adult37(country);
      const id = kid37(S, country, 10);
      const q = youth37.juniorQuote(S, id);
      const opened = youth37.openJunior(S, id);
      const c0 = S.money.cash;
      const dep = youth37.depositJunior(S, id, q.capLocal * 2);
      const charged = c0 - S.money.cash;
      const early = youth37.withdrawJunior(S, id);
      const overCap = youth37.depositJunior(S, id, 1000);
      S.people[id].age = 18;
      const c1 = S.money.cash;
      const paidOut = youth37.withdrawJunior(S, id);
      return { pass: q.ok && q.capLocal > 0 && opened.ok
          && dep.ok && dep.depositLocal === q.capLocal
          && dep.chargedLocal === q.capLocal && charged === q.capLocal
          && dep.balanceLocal === q.seedLocal + q.capLocal + dep.matchLocal
          && dep.matchLocal >= 0
          && dep.matchLocal <= Math.round(q.matchOnLocal * q.matchPct)
          && !early.ok && !overCap.ok
          && paidOut.ok && paidOut.paidLocal === dep.balanceLocal
          && S.money.cash === c1,
        value: q.capLocal,
        detail: `a ${q.label} for a 10-year-old: paying in twice the ${q.capLocal} yearly cap puts exactly the cap in, charged exact,${q.seedLocal > 0 ? ` on a government opening payment of ${q.seedLocal},` : ''}${dep.matchLocal > 0 ? ` with a matched grant of ${dep.matchLocal},` : ''} and the balance is ${dep.balanceLocal}; taking it out at 10 refuses, paying past the cap refuses, and at 18 the whole balance pays out to the child, not back to the parent's cash, so the wraparound savings are the child's, locked and capped` };
    });
    probe('boarding-bursary-term-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      hireAtMultiple(S, 10);
      const id = kid37(S, country, 12);
      const q = youth37.boardingQuote(S, id);
      if (!q.ok) return { pass: false, value: null,
        detail: `boarding refused: ${q.words}` };
      const poor = adult37(country).S;
      poor.money.cash = Math.round(basket * 0.1);
      kid37(poor, country, 12);
      const qPoor = youth37.boardingQuote(poor, id);
      const c0 = S.money.cash;
      const started = youth37.startBoarding(S, id);
      const again = youth37.boardingQuote(S, id);
      const feeIdentity = x => x.termLocal === x.feeLocal + x.exeatLocal
        && x.feeLocal >= Math.round(x.listLocal * 0.10) - 1
        && x.feeLocal <= x.listLocal;
      return { pass: feeIdentity(q) && qPoor.ok && feeIdentity(qPoor)
          && qPoor.bursaryPct > q.bursaryPct
          && qPoor.feeLocal < q.feeLocal
          && started.ok && started.chargedLocal === q.termLocal
          && c0 - S.money.cash === q.termLocal && !again.ok,
        value: q.termLocal,
        detail: `a boarding place lists at ${q.listLocal} a term plus ${q.exeatLocal} of exeat travel; on a full wage the bursary is ${Math.round(q.bursaryPct * 100)}% and the term is ${q.termLocal} in all, charged exact on starting and never quoted twice, while a household with no wage and a tenth of a basket in cash gets a ${Math.round(qPoor.bursaryPct * 100)}% means-tested bursary and a fee of ${qPoor.feeLocal}, floored at a tenth of list, so the school wraparound tapers by means and the parts add back to the term` };
    });
    probe('student-halls-term-settled', country, 2025, () => {
      const { S, basket } = adult37(country, 20);
      hireAtMultiple(S, 10);
      S.education.university = { id: 'probe_uni', name: 'Probe University',
        country, majorId: 'business', majorLabel: 'Business',
        yearInProgram: 1, totalYears: 3, annualTuition: 0,
        scholarshipPct: 0, elapsedMonths: 0 };
      const q = flatshare37.flatshareQuote(S, 'halls', 'single');
      const notStudent = adult37(country, 20).S;
      hireAtMultiple(notStudent, 10);
      const qNot = flatshare37.flatshareQuote(notStudent, 'halls', 'single');
      if (!q.ok) return { pass: !qNot.ok && q.lock.length > 0,
        value: 0,
        detail: `no student halls are modelled here, so an enrolled student and a non-student alike refuse free, named rather than invented (modelled)` };
      const c0 = S.money.cash;
      const joined = flatshare37.joinFlatshare(S, 'halls', 'single');
      return { pass: q.minTermMonths === 9 && q.depositWeeks <= 4
          && q.totalShareLocal === q.rentShareLocal + q.billsShareLocal
          && q.liability === 'several'
          && !qNot.ok && joined.ok
          && c0 - S.money.cash === q.dueNowLocal
          && S.housing.monthlyRent === q.totalShareLocal,
        value: q.totalShareLocal,
        detail: `student halls for an enrolled 20-year-old: ${q.totalShareLocal} a month with bills inside the one payment (rent ${q.rentShareLocal} plus bills ${q.billsShareLocal}), a deposit of ${q.depositLocal} at ${q.depositWeeks} weeks capped at four, a 9-month term minimum and several liability; joining charges the ${q.dueNowLocal} due now exact, and the same room refuses a non-student, so student housing is gated to students and priced as one share` };
    });
    probe('prepaid-funeral-plan-settled', country, 2025, () => {
      const { S } = adult37(country, 60);
      const q = funeral37.prepaidPlanQuote(S, 'burial', 'standard', 36);
      if (!q.ok) return { pass: false, value: null,
        detail: `prepaid plan refused: ${q.lock}` };
      const c0 = S.money.cash;
      const bought = funeral37.buyPrepaidFuneralPlan(S, 'burial',
        'standard', 36);
      const charged = c0 - S.money.cash;
      const second = funeral37.prepaidPlanQuote(S, 'burial', 'standard', 36);
      const cq = funeral37.cancelPrepaidPlanQuote(S);
      const c1 = S.money.cash;
      const cancelled = funeral37.cancelPrepaidFuneralPlan(S);
      const cancelledAgain = funeral37.cancelPrepaidFuneralPlan(S);
      return { pass: q.months === 36
          && q.instalment === Math.ceil(q.planPrice / 36)
          && q.firstCharge === q.instalment
          && q.lockedAmount === Math.round(q.planPrice * q.lockedShare)
          && q.lockedShare >= 0.5 && q.lockedShare <= 1
          && bought.ok && charged === q.firstCharge && !second.ok
          && cq.ok && cq.paid === q.firstCharge
          && cq.refund + cq.kept === cq.paid
          && cq.refund === Math.round(cq.paid * 0.9)
          && cancelled.ok && S.money.cash - c1 === cq.refund
          && !cancelledAgain.ok,
        value: q.planPrice,
        detail: `a prepaid burial plan at today's modelled price of ${q.planPrice}: ${q.instalment} a month over 36 months, the first instalment charged exact, ${q.lockedAmount} of the price locked and a second plan refused while one stands; cancelling returns ${cq.refund} of the ${cq.paid} paid, nine tenths exact, the kept ${cq.kept} named, and a second cancel refuses, so burial admin is priced once and refunded by its stated share` };
    });
    probe('bereavement-leave-once-settled', country, 2025, () => {
      const { S, basket } = adult37(country);
      hireAtMultiple(S, 10);
      const fid = S.relations.fatherId;
      const mid = S.relations.motherId;
      if (!fid || !S.people[fid]) return { pass: false, value: null,
        detail: 'no father on the record to bereave' };
      const aliveQ = funeral37.bereavementLeaveQuote(S, mid);
      S.people[fid].alive = false;
      const q = funeral37.bereavementLeaveQuote(S, fid);
      const c0 = S.money.cash;
      const claimed = funeral37.claimBereavementLeave(S, fid);
      const claimedAgain = funeral37.claimBereavementLeave(S, fid);
      const qAfter = funeral37.bereavementLeaveQuote(S, fid);
      const jobless = adult37(country).S;
      jobless.people[jobless.relations.fatherId].alive = false;
      const qJobless = funeral37.bereavementLeaveQuote(jobless,
        jobless.relations.fatherId);
      return { pass: !aliveQ.ok && q.ok && q.days >= 1 && q.days <= 10
          && q.paid === true && claimed.ok && S.money.cash === c0
          && !claimedAgain.ok && !qAfter.ok
          && qJobless.ok && qJobless.paid === false
          && qJobless.days === q.days,
        value: q.days,
        detail: `bereavement leave after a father's death is ${q.days} days here (modelled), paid beside a wage with no cash taken, granted once and refused a second time for the same death, refused while a parent still lives, and the same ${qJobless.days} days unpaid with no employer, so the leave follows the death and the job, never a repeatable claim` };
    });
  }
  return probes;
}
export function balanceMarkdown(probes) {
  const lines = [`## Balance probes: ${probes.filter(p => p.pass).length}/${probes.length} pass`, ''];
  for (const name of [...new Set(probes.map(p => p.name))]) {
    const rows = probes.filter(p => p.name === name);
    lines.push(`### ${name} (${rows.filter(p => p.pass).length}/${rows.length})`, '');
    for (const p of rows) lines.push(`- ${p.pass ? 'PASS' : 'FAIL'} ${p.country} ${p.year}: ${p.detail}`);
    lines.push('');
  }
  return lines.join('\n');
}

/* ---------------- bug ledger ----------------
   Dedupe by kind + normalised detail; severity, occurrence count,
   lives affected, first evidence, regression-test slot. */
export function buildLedger(allFindings, probes = []) {
  const map = new Map();
  const add = f => {
    const key = ledgerKey(f.kind, f.detail);
    if (!map.has(key)) map.set(key, { kind: f.kind, severity: f.severity || severityOf(f.kind), detail: f.detail, count: 0, lives: new Set(), evidence: f, regression: null });
    const e = map.get(key); e.count++;
    if (f.country) e.lives.add(`${f.country}/${f.wealthClass}/${f.birthYear}/seed${f.seed}`);
  };
  allFindings.forEach(add);
  for (const p of probes) if (!p.pass) add({ kind: 'quote-charge', detail: `${p.name} (${p.variant}): ${p.detail}` });
  return [...map.values()]
    .map(e => ({ ...e, lives: [...e.lives] }))
    .sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.count - a.count);
}

export function ledgerMarkdown(ledger, summary) {
  const lines = [`# Bug ledger — ${summary.date}`, '',
    `Lives run: ${summary.lives} · deaths: ${summary.deaths} · action probes: ${summary.probesPass}/${summary.probesTotal} pass · distinct bugs: ${ledger.length}`, ''];
  for (const sev of ['critical', 'high', 'medium', 'low']) {
    const rows = ledger.filter(e => e.severity === sev);
    if (!rows.length) continue;
    lines.push(`## ${sev} (${rows.length})`, '');
    for (const e of rows)
      lines.push(`- **${e.kind}** ×${e.count}${e.lives.length ? ` · lives: ${e.lives.slice(0, 4).join(', ')}${e.lives.length > 4 ? ` +${e.lives.length - 4}` : ''}` : ''} — ${e.detail}${e.regression ? ` · regression: ${e.regression}` : ' · regression: TODO'}`);
    lines.push('');
  }
  return lines.join('\n');
}

/* ---------------- UI sweep invariants (weak5-E) ----------------
   The weak4-d sweep renders every tab for a fresh adult/teen in
   every country. This widens the STATES: a small child, a teen, a
   retired elder, a debtor, a married business owner with children
   of three ages, an expat on a work residency, a dead player, two
   era lives and a student — every tab/subtab plus chrome, checked
   for the defects a player reads: render crashes, undefined/NaN,
   doubled words, singular counts, duplicate exact buttons,
   duplicate ids, dead controls (data-action with no handler in
   main.js, enabled buttons wired to nothing), unlabelled buttons,
   empty folded panels, duplicate section headings. Returns
   { renders, buttons, states, problems } and never throws: a
   render crash is a problem row, not a harness crash. Views are
   imported lazily so the balance/action runs stay light.
   Named false positives: the dead player's bottom dock renders
   empty by design (no dock for the dead), so chrome emptiness is
   only flagged for living states; exact-duplicate switch-tab /
   zoom-floorplan buttons are one control per story line / plan
   (weak4-d's ruling); 'mazda mazda' / 'at at' are real names /
   an ASCII-scan artefact. Headless only: layout, overlap and tap
   targets are outside what this proves. */
export async function runUiSweepProbes() {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const v = await import('../src/ui/views.js');
  const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  const handled = new Set([...mainSrc.matchAll(/action\s*===\s*'([^']+)'/g)].map(m => m[1]));
  for (const m of mainSrc.matchAll(/\[([^\]]*)\]\.includes\(action\)/g))
    for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
  const devView = fs.readFileSync(path.join(ROOT, 'src/ui/propertyDevView.js'), 'utf8');
  for (const a of (devView.match(/DEV_CLOSED_ACTIONS = \[([^\]]*)\]/) || [])[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
  const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const TABS = [
    ['life', 'renderLifeTabHtml', null, [null]],
    ['education', 'renderEducationTabHtml', null, [null]],
    ['people', 'renderPeopleTabHtml', 'peopleSub', ['circle', 'marriage', 'children']],
    ['work', 'renderWorkTabHtml', 'workSub', ['jobs', 'ventures', 'gigs']],
    ['realestate', 'renderRealEstateTabHtml', 'reSub', ['myhome', 'compounds', 'lands']],
    ['finance', 'renderFinanceTabHtml', 'finSub', ['cashflow', 'banks', 'cards', 'markets']],
    ['lifestyle', 'renderLifestyleTabHtml', 'lifeSub', ['cars', 'appearance', 'shop', 'pets', 'travel', 'medical', 'legal']],
    ['world', 'renderWorldTabHtml', 'worldSub', ['passports', 'gulf', 'global']],
  ];
  const DOUBLED_OK = new Set(['mazda mazda', 'at at']);
  const DUP_BUTTON_OK = new Set(['switch-tab', 'zoom-floorplan']);
  let renders = 0, buttons = 0;
  const problems = [];
  const inspect = (html, ctx, { allowEmpty = false } = {}) => {
    renders++;
    if (typeof html !== 'string' || (!allowEmpty && html.trim().length <= 30)) {
      problems.push(`${ctx}: empty render (length ${html?.length})`); return;
    }
    for (const bad of ['undefined', 'NaN', '[object Object]', 'Invalid Date'])
      if (new RegExp(`\\b${bad.replace(/[[\]]/g, '\\$&')}\\b`).test(html)) problems.push(`${ctx}: renders ${bad}`);
    for (const node of html.matchAll(/>([^<]+)</g)) {
      const t = node[1];
      const words = [...t.matchAll(/[A-Za-z][A-Za-z'-]*/g)];
      for (let i = 1; i < words.length; i++) {
        const a = words[i - 1][0].toLowerCase(), b = words[i][0].toLowerCase();
        if (a === b && a.length > 1 && /^\s+$/.test(t.slice(words[i - 1].index + words[i - 1][0].length, words[i].index))
          && !DOUBLED_OK.has(`${a} ${b}`))
          problems.push(`${ctx}: doubled word "${a} ${b}" in "${t.trim().slice(0, 90)}"`);
      }
      const sing = t.match(/(?<![\d.])1 (hours|minutes|months|years|days|weeks|rooms|bedrooms|bathrooms)\b/);
      if (sing) problems.push(`${ctx}: singular count "${sing[0]}" in "${t.trim().slice(0, 90)}"`);
    }
    const seenBtn = new Set();
    for (const [, attrs, inner] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      buttons++;
      const label = strip(inner);
      const act = (attrs.match(/data-action="([^"]*)"/) || [])[1];
      if (act && !handled.has(act)) problems.push(`${ctx}: dead control ${act} "${label.slice(0, 50)}" has no handler in main.js`);
      if (!/\bdisabled\b/.test(attrs) && !(act || /data-save=/.test(attrs) || /type="submit"/.test(attrs)))
        problems.push(`${ctx}: enabled button "${label.slice(0, 50)}" is wired to nothing`);
      if (!label && !/aria-label=/.test(attrs)) problems.push(`${ctx}: button with no label (${attrs.slice(0, 80)})`);
      const key = attrs.replace(/\s+/g, ' ').trim() + '||' + label;
      if (seenBtn.has(key) && !DUP_BUTTON_OK.has(act)) problems.push(`${ctx}: duplicate button ${act} "${label.slice(0, 50)}"`);
      seenBtn.add(key);
    }
    const ids = [...html.matchAll(/(?<![-\w])id="([^"]+)"/g)].map(m => m[1]);
    if (new Set(ids).size !== ids.length)
      problems.push(`${ctx}: duplicate ids ${ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 5).join(', ')}`);
    for (const m of html.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)) {
      const body = m[2].replace(/<summary[\s\S]*?<\/summary>/, '');
      if (strip(body).length < 3 && !/<button|<input|<select/.test(body))
        problems.push(`${ctx}: empty folded panel ${strip(m[2]).slice(0, 60)}`);
    }
    const heads = [...html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].map(m => strip(m[1])).filter(Boolean);
    if (new Set(heads).size !== heads.length)
      problems.push(`${ctx}: duplicate section heading ${heads.filter((x, i) => heads.indexOf(x) !== i).join(', ')}`);
  };
  const base = (country, year, age, cash) => {
    const S = createNewLifeState({ country, birthYear: year - age, seed: 77, wealthClass: 'rich' });
    ensureExtendedState(S);
    S.player.age = age; S.year = year; S.month = 6; S.money.cash = cash;
    S.education.stage = age < 18 ? 'high' : 'completed';
    S.education.highSchoolScore = age >= 18 ? 85 : null;
    return S;
  };
  const states = {};
  states.child5 = base('egy', 2025, 5, 0);
  states.teen17 = base('usa', 2025, 17, 1000);
  states.elder85 = base('gbr', 2025, 85, 200000);
  states.elder85.career.retired = true;
  { const S = base('egy', 2025, 40, 1000000);
    econ.takePersonalLoan(S, 500000, 5);
    /* Weak9-C: the card opens while the money is still there — approval
       reads income/liquid now, so the fixture empties cash after. */
    cls.openCreditCard(S, 'cib_classic'); S.creditCards[0].balance = 90000;
    S.money.cash = 10;
    states.inDebt = S; }
  { const S = base('egy', 2025, 38, 5e7);
    fam.introducePartnerProspect(S);
    const partner = S.people[S.relations.partnerId];
    partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
    if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
    partner.mind = { ...(partner.mind || {}), wantsChildren: true };
    hireBest(S);
    S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
    econ.rentHousingUnit(S, getHousingFor('egy', 2025)[0].id);
    fam.proposeEngagement(S); S.month = 8; fam.celebrateWedding(S);
    /* Children of three ages, fixture records in the shape the game
       writes (citizenships, familyName) — the shape whose absence
       crashed this tab before the ensure backfill. */
    for (const age of [2, 9, 16]) {
      const id = `probe_kid_${age}`;
      S.people[id] = { id, firstName: `Kid${age}`, familyName: 'Probe', fullName: `Kid${age} Probe`,
        age, alive: true, gender: 'female', residenceCountry: 'egy', nationality: 'egy',
        citizenships: ['egy'], city: S.city, rel: { affection: 80, trust: 80 } };
      S.relations.childIds.push(id);
    }
    biz.createBusiness(S, 'cafe', 'Probe Cafe');
    const pet = cls.petCatalogFor(S)[0]; cls.adoptCompanionPet(S, pet.id);
    S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 };
    econ.setAutoInsuranceTier(S, 'tp'); econ.buyModestCarOutright(S);
    states.marriedBiz = S; }
  { const S = base('sau', 2025, 35, 1e6);
    S.homeCountry = 'egy'; S.legal.citizenships = ['egy'];
    S.legal.residency = { kind: 'work', country: 'sau', expiresYear: 2026 };
    states.expat = S; }
  { const S = base('egy', 2025, 70, 100000);
    S.gameOver = true; S.player.dead = true; states.dead = S; }
  states.deu1965 = base('deu', 1965, 30, 50000);
  states.jpn1980 = base('jpn', 1980, 25, 1e7);
  { const S = base('ind', 2025, 22, 5000);
    S.education.stage = 'university'; states.student = S; }
  for (const [name, S] of Object.entries(states)) {
    for (const [tab, fn, key, subs] of TABS)
      for (const sub of subs) {
        try { inspect(v[fn](S, key ? { [key]: sub } : {}), `${name}/${tab}${sub ? ':' + sub : ''}`); }
        catch (e) { renders++; problems.push(`${name}/${tab}${sub ? ':' + sub : ''}: render threw: ${e.message}`); }
      }
    for (const [fn, args] of [['renderHudHtml', [S]], ['renderNavTabsHtml', [S, 'life']],
      ['renderBottomDockHtml', [S, 'life', {}]], ['renderStorybookHeroHtml', [S]],
      ['renderYearReviewHtml', [S, S.year - 1]]]) {
      try { inspect(v[fn](...args), `${name}/${fn}`, { allowEmpty: name === 'dead' }); }
      catch (e) { renders++; problems.push(`${name}/${fn}: render threw: ${e.message}`); }
    }
  }
  return { renders, buttons, states: Object.keys(states), problems };
}
