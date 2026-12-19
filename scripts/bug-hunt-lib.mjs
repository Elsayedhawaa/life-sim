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
const { COUNTRY_IDS, cityBelongsToCountry } = await import('../src/data/countries.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const estate = await import('../src/systems/estateShares.js');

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
  'action-refusal-silent': 'low', 'scene-repeat': 'low',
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

export function runLife(spec, { maxAge = 105, maxSteps = 4000 } = {}) {
  const findings = [];
  const seen = new Set();
  const record = (kind, detail, S) => {
    const fp = kind + '|' + detail.replace(/-?\d[\d,.]*/g, '#').slice(0, 120);
    if (seen.has(fp)) return;
    seen.add(fp);
    findings.push({ kind, severity: severityOf(kind), detail, country: spec.country, wealthClass: spec.wealthClass, birthYear: spec.birthYear, seed: spec.seed, age: S?.player?.age ?? null, year: S?.year ?? null });
  };
  let S;
  try {
    S = createNewLifeState(spec);
    ensureExtendedState(S);
  } catch (e) { record('crash', `createNewLifeState threw: ${e.message}`, null); return { spec, findings, diedAge: null, steps: 0, scenes: 0 }; }
  let steps = 0, scenes = 0, lastSceneKey = '', repeatRun = 0;
  while (!S.gameOver && S.player.age < maxAge && steps < maxSteps) {
    try {
      if (S.activeScene) {
        scenes++;
        const key = S.activeScene.id || S.activeScene.title || '';
        repeatRun = key && key === lastSceneKey ? repeatRun + 1 : 0;
        lastSceneKey = key;
        if (repeatRun >= 6) { record('scene-repeat', `scene "${key}" dealt ${repeatRun + 1} times in a row`, S); repeatRun = 0; }
        const n = Math.max(1, (S.activeScene.choices || []).length);
        resolveActiveSceneChoice(S, scenes % n); /* varied, never always first; cycles every choice so an unaffordable one cannot softlock the life */
      } else {
        advanceSingleTurn(S);
        for (const f of checkInvariants(S)) record(f.kind, f.detail, S);
      }
    } catch (e) {
      record('crash', `${e.message} at age ${S.player.age}`, S);
      break;
    }
    steps++;
  }
  for (const f of checkInvariants(S)) record(f.kind, f.detail, S);
  return { spec, findings, diedAge: S.gameOver ? S.player.age : null, steps, scenes, netWorth: Math.round(computeNetWorthLocal(S) || 0) };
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
  /* save / reload round trip preserves money + invariants */
  probe('save-reload', 'json-round-trip', () => {
    const S = adultState('egy', 123456); S.money.savings = 7890;
    const C = clone(S);
    return { pass: C.money.cash === 123456 && C.money.savings === 7890 && checkInvariants(C).length === 0,
      detail: `cash ${C.money.cash} savings ${C.money.savings} invariant findings ${checkInvariants(C).length}` };
  });
  return probes;
}

/* ---------------- bug ledger ----------------
   Dedupe by kind + normalised detail; severity, occurrence count,
   lives affected, first evidence, regression-test slot. */
export function buildLedger(allFindings, probes = []) {
  const map = new Map();
  const add = f => {
    const key = f.kind + '|' + String(f.detail).replace(/-?\d[\d,.]*/g, '#').slice(0, 120);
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
