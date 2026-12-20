/* Automated bug-hunting harness (2026-12-19).
   Seeded headless lives across countries x wealth x eras, invariant
   checks after every turn, a curated action matrix (normal /
   insufficient / repeat / cancel-equivalent / expired / quote=charge /
   save-reload), and a deduped bug ledger with severity + evidence.
   Read-only against the game: it never edits game state files, it
   only plays in memory and reports. See docs/BUG-HUNT.md. */
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, computeNetWorthLocal, netWorthLines } = await import('../src/core/schema.js');
const { advanceSingleTurn, resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');
const { discretionaryLock } = await import('../src/core/discretionary.js');
const { COUNTRY_IDS, cityBelongsToCountry } = await import('../src/data/countries.js');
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
const { getHousingFor, getUniversitiesFor } = await import('../src/data/institutions.js');
const { annualUniversityBudget } = await import('../src/data/universityCosts.js');
const eduFund = await import('../src/systems/educationFunding.js');
const bizLoans = await import('../src/systems/businessLoans.js');
const studyAbroad = await import('../src/systems/studyAbroadPlanning.js');
const { GLOBAL_MARKET_ASSETS, marketAssetYield } = await import('../src/data/megaFinanceAndMarkets.js');
const { childSupportQuote } = await import('../src/data/childSupportTables.js');
const { unemploymentBenefitFor, convertCurrency } = await import('../src/data/economy.js');
const { SHOP_MEGA_CATALOG } = await import('../src/data/megaCarsAndShop.js');
const { ALL_VACATIONS } = await import('../src/data/megaCareerEduMedical.js');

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
    const r = cls.toggleInsurancePolicy(S, 'health');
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
      const pass = sum.sinkTotal > 0 && linesSum === sum.sinkTotal
        && Math.round(ledgerNet) === Math.round(sum.net)
        && Math.round(S.money.cash - cashBefore) === Math.round(sum.net);
      return { pass, value: sum.sinkTotal, detail: `sinks ${(sum.moneySinks || []).map(l => `${l.id} ${l.amount}`).join(', ')}; lines sum ${linesSum} = sinkTotal ${sum.sinkTotal}; settlement ledger ${Math.round(ledgerNet)} = net ${sum.net} = cash move ${Math.round(S.money.cash - cashBefore)}` };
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
      cls.toggleInsurancePolicy(S, 'health');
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
      const q = fam.adoptionQuote(S); const c0 = S.money.cash;
      const r = fam.adoptChild(S);
      const ratio = Math.round(100 * (c0 - S.money.cash) / (balBasket(S) * 12)) / 100;
      return { pass: r.ok && c0 - S.money.cash === q.fee && ratio >= 0.1 && ratio <= 3, value: ratio, detail: `${q.word} quote ${q.fee} charged ${c0 - S.money.cash} = ${ratio}x a year of basket (band 0.1-3, quote=charge)` };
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
     card); Egypt and a below-exemption US estate charge none.
     Distributable + tax + charity must reconcile to the gross. */
  for (const [country, cash] of [['gbr', 1000000], ['egy', 6190800], ['usa', 1200000]]) {
    probe('inheritance-tax', country, 2025, () => {
      const S = balAdult(country, cash);
      const rec = companyEstate.buildPlayerEstateRecord(S);
      const eff = rec.gross > 0 ? Math.round(1000 * rec.tax / rec.gross) / 1000 : 0;
      const reconciles = Math.abs(rec.settlement.distributable + rec.tax + rec.charity + (rec.mahr?.owed || 0) - rec.gross) <= 2;
      const pass = reconciles && (country === 'gbr' ? eff >= 0.1 && eff <= 0.4 : rec.tax === 0);
      return { pass, value: eff, detail: `estate gross ${rec.gross}, inheritance tax ${rec.tax} (effective ${eff}), charity ${rec.charity}, distributable ${rec.settlement.distributable}, reconciles: ${reconciles} (band: gbr effective 0.1-0.4, egy/usa no tax at this size)` };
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
      return { pass: mean >= -0.05 && mean <= 0.3 && div >= 0 && div <= Math.max(mean, 0.06), value: mean, detail: `${asset.id}: mean return ${Math.round(mean * 1000) / 10}%/yr, dividend ${Math.round(div * 1000) / 10}% (band mean -5..30%, dividend inside the return)` };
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
