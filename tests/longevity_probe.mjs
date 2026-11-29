/* ============================================================================
   World Life — Longevity Probe (diagnostic, does not touch shipped tests).
   Runs full lives headless the way the browser autoplay plays them:
   advance a turn, resolve any scene by trying each choice until one takes.
   Past 58 it retires through the live retireFromCareer path and verifies the
   pension actually arrives monthly. Flags: unresolvable scenes (stuck cards),
   non-finite money, cash anomalies, zero-pension retirements.
   Run: node tests/longevity_probe.mjs [country ...]
   ========================================================================== */

import { createNewLifeState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { retireFromCareer } from '../src/systems/careerEducationEngine.js';

const countries = process.argv.slice(2).length ? process.argv.slice(2) : ['egy', 'usa', 'deu'];

function finiteCheck(S) {
  const bad = [];
  const walk = (obj, path, depth) => {
    if (depth > 3 || obj === null || typeof obj !== 'object') return;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'number' && !Number.isFinite(v)) bad.push(path + '.' + k);
      else if (typeof v === 'object' && ['money', 'career', 'player'].includes(k)) walk(v, path + '.' + k, depth + 1);
    }
  };
  walk(S, 'S', 0);
  return bad;
}

function runLife(seed, country, gender) {
  const S = createNewLifeState({ seed, country, birthYear: 1960, familyTier: 'middle', gender });
  const stuck = [];
  const nanHits = [];
  let retired = null;
  const pensionSamples = [];
  let minSavings = Infinity;
  let steps = 0;
  while (!S.gameOver && S.player.age < 68 && steps < 3000) {
    advanceSingleTurn(S);
    steps++;
    if (S.activeScene) {
      const scene = S.activeScene;
      const label = (scene.title || scene.baseId || 'unknown') + ' @' + S.player.age;
      let ok = false;
      for (let c = 0; c < scene.choices.length && !ok; c++) {
        ok = resolveActiveSceneChoice(S, c).ok;
      }
      if (!ok) {
        stuck.push(label);
        if (stuck.length > 3) return { S, stuck, nanHits, retired, pensionSamples, fatal: 'stuck-loop' };
        S.activeScene = null; // force past to keep probing
      }
    }
    const bad = finiteCheck(S);
    if (bad.length && nanHits.length < 5) nanHits.push(S.player.age + ': ' + bad.slice(0, 3).join(','));
    if (Number.isFinite(S.money?.savings)) minSavings = Math.min(minSavings, S.money.savings);
    if (!S.career.retired && S.player.age >= 58 && (S.career.yearsExperience || 0) > 0) {
      const r = retireFromCareer(S);
      retired = { ok: r.ok, msg: r.msg, age: S.player.age, monthly: S.career.monthlyPension, stateMonthly: S.career.statePensionMonthly, yearsExp: S.career.yearsExperience };
    }
    if (S.career.retired && pensionSamples.length < 8) {
      pensionSamples.push({ age: S.player.age, y: S.year, monthly: S.career.monthlyPension, savings: S.money.savings });
    }
  }
  return { S, stuck, nanHits, retired, pensionSamples, minSavings, steps };
}

for (const country of countries) {
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const seed = 31000 + i * 733 + country.length * 91;
    const r = runLife(seed, country, i % 2 ? 'f' : 'm');
    const S = r.S;
    rows.push({
      seed,
      outcome: S.gameOver ? `died ${S.player.age} (${S.player.deathCause || '?'})` : `alive at ${S.player.age}`,
      stuck: r.stuck,
      nan: r.nanHits,
      retired: r.retired ? `${r.retired.ok ? 'ok' : 'REFUSED:' + r.retired.msg} @${r.retired.age}, ${r.retired.yearsExp}y exp, pension ${r.retired.monthly}/mo (state ${r.retired.stateMonthly})` : 'never retired (no work years?)',
      pensionLater: r.pensionSamples.slice(-3).map(p => `${p.age}:${p.monthly}/mo cash${Math.round((p.savings || 0) / 1000)}k`),
      minSavings: r.minSavings === Infinity ? 'n/a' : Math.round(r.minSavings)
    });
  }
  console.log('=== ' + country.toUpperCase() + ' ===');
  for (const row of rows) console.log(JSON.stringify(row));
}
