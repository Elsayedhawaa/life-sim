/* ============================================================================
   World Life 2.0 — v2.47 Persistent employer companies (NPC firms).

   Before this module an employer was a NAME picked from a static list
   (careerEducationEngine pickRealCompanyForTrack): nothing else in the game
   could see it, so work was disconnected from the economy around it. Now a
   job is a post at a company that EXISTS in the save: it has a sector, a
   size, a headcount and a health that moves with the world's events
   (worldEventEffects, the same multipliers that already move the player's
   salary and business revenue). A struggling company sheds staff — the
   player's role can be one of them, through the same redundancy machinery a
   crisis uses (severance, notice pay, unemployment benefit all unchanged).
   A collapsed company stops appearing in job searches and headhunter offers.

   DESIGN CALLS (game design, not real-world figures — disclosed per our
   convention):
   - Health is a 0-100 number seeded per company (stable hash of name +
     country, so a rebuilt roster matches), drifting 15% a month toward a
     baseline of 55-79 scaled by the live world-event business multiplier.
   - A company under 35 health can shed the player's role: monthly chance
     (35 - health) / 35 * 25%. Under 18 for 6 straight months it folds.
   - Headcount and size class are seeded flavour (small 12-51, mid 60-559,
     large 600-4599), era-naive on purpose in v1.
   - Player-owned businesses keep their own detailed model (companyLifecycle
     and friends); this roster is for firms the player does NOT own.
   ========================================================================== */

import { clamp, hashSeed, rand } from '../core/rng.js';
import { recordJournal } from '../core/schema.js';
import { getCountry, countryNameInSentence } from '../data/countries.js';
import { CAREER_TRACKS, getEmployersFor, EMPLOYERS } from '../data/institutions.js';
import { V1_COMPANIES_BY_COUNTRY, EXTRA_REAL_COMPANIES } from '../data/megaCareerEduMedical.js';
import { employerFoundedYear } from '../data/employerFounded.js';
import { worldEventEffects } from './worldEvents.js';
import { makeRedundant } from './careerConsequences.js';

const ROSTER_VERSION = 1;

function nameHash(name, country) {
  return hashSeed(`${country}|${String(name || '').toLowerCase()}`);
}

export function ensureCompanies(S) {
  if (!S.companies || S.companies.version !== ROSTER_VERSION) {
    S.companies = { version: ROSTER_VERSION, byCountry: {} };
  }
  return S.companies;
}

/* The seed map for one country: employer display-name -> sector id, from the
   same data sources pickRealCompanyForTrack composes (catalogue tracks, the
   V1 per-country pools, the curated extras), era-gated at the save's year.
   Kept here (data imports only) so careerEducationEngine can import this
   module without a cycle. */
export function employerSeedMap(country, year) {
  const map = {};
  for (const trackId of Object.keys(CAREER_TRACKS)) {
    for (const n of getEmployersFor(country, trackId) || []) {
      const founded = employerFoundedYear(n);
      if (founded && founded > year) continue; /* Phase 6: seed map is era-gated as its comment claims */
      if (n && !map[n]) map[n] = trackId;
    }
  }
  const pools = V1_COMPANIES_BY_COUNTRY?.[country] || {};
  for (const [sector, list] of Object.entries(pools)) {
    for (const c of list || []) {
      const nm = typeof c === 'string' ? c : c?.name;
      if (!nm) continue;
      if (c.founded && c.founded > year) continue;
      if (c.availableFrom && c.availableFrom > year) continue;
      const founded = employerFoundedYear(nm);
      if (founded && founded > year) continue;
      if (!map[nm]) map[nm] = sector;
    }
  }
  for (const c of EXTRA_REAL_COMPANIES || []) {
    if (c.country !== country || !c.name) continue;
    if (c.founded && c.founded > year) continue;
    const founded = employerFoundedYear(c.name);
    if (founded && founded > year) continue;
    if (!map[c.name]) map[c.name] = c.industry || 'business';
  }
  return map;
}

/* v2.47.1 — brand-scale floor: a name the data itself calls large never
   seeds as a 15-person shop (the "Barclays, about 15 staff" nit). Signals,
   in order: the V1 pool entry's own culture/prestige/pay fields; the name
   appearing in 3+ career-track employer lists (a firm that hires across
   tracks is not small). v395: the headcount is a hash roll, not data, so no player-facing text shows it any more. DESIGN CALL (game heuristic, not real headcounts):
   floored firms get large-class ranges; everyone else keeps the seeded roll. */
function employerScaleHints(country, year) {
  const hints = {};
  const pools = V1_COMPANIES_BY_COUNTRY?.[country] || {};
  for (const list of Object.values(pools)) {
    for (const c of list || []) {
      const nm = typeof c === 'string' ? c : c?.name;
      if (!nm || typeof c === 'string') continue;
      if (c.founded && c.founded > year) continue;
      if (/large|multinational|global/i.test(c.culture || '') || (c.prestige || 0) >= 3 || (c.payMult || 1) >= 1.3 || (c.salaryMult || 1) >= 1.3) {
        hints[nm] = 'large';
      } else if ((c.stability || 0) >= 0.85) {
        hints[nm] = hints[nm] || 'mid';
      }
    }
  }
  const freq = {};
  for (const list of Object.values(EMPLOYERS?.[country] || {})) {
    for (const n of list || []) freq[n] = (freq[n] || 0) + 1;
  }
  for (const [n, k] of Object.entries(freq)) {
    if (k >= 3) hints[n] = 'large';
  }
  return hints;
}

function seedCountryRoster(S, country) {
  const store = ensureCompanies(S);
  if (store.byCountry[country]) {
    /* v2.47.1 — rosters seeded before the brand-scale floor get upgraded in
       place (ids and health untouched, so job links survive). */
    if (!store.scaleFloorV1) {
      store.scaleFloorV1 = true;
      for (const [cc, ros] of Object.entries(store.byCountry)) {
        const h2 = employerScaleHints(cc, S.year);
        for (const c of ros) {
          const floor = h2[c.name];
          if (!floor) continue;
          const h = nameHash(c.name, cc);
          if (floor === 'large' && c.sizeClass !== 'large') { c.sizeClass = 'large'; c.headcount = 800 + (h % 7200); }
          else if (floor === 'mid' && c.sizeClass === 'small') { c.sizeClass = 'mid'; c.headcount = 60 + (h % 500); }
        }
      }
    }
    return store.byCountry[country];
  }
  const roster = [];
  const hints = employerScaleHints(country, S.year);
  for (const [name, sector] of Object.entries(employerSeedMap(country, S.year))) {
    const h = nameHash(name, country);
    const seededClass = ['small', 'mid', 'large'][h % 3];
    const floor = hints[name];
    const sizeClass = floor === 'large' ? 'large' : floor === 'mid' && seededClass === 'small' ? 'mid' : seededClass;
    const headcount = sizeClass === 'small' ? 12 + (h % 40)
      : sizeClass === 'mid' ? 60 + (h % 500)
      : 800 + (h % 7200); /* large: 800-7,999 — clearly a big employer next to a 15-person shop */
    const baselineHealth = 55 + (h % 25); /* 55-79 */
    roster.push({
      id: `co_${country}_${(h % 46656).toString(36)}_${roster.length}`,
      name, sector, country,
      sizeClass, headcount,
      baselineHealth,
      health: baselineHealth,
      monthsLow: 0,
      warned: false,
      dead: false, deathYear: null
    });
  }
  store.byCountry[country] = roster;
  return roster;
}

export function rosterFor(S, country) {
  return seedCountryRoster(S, country || S.country);
}

export function companyById(S, id) {
  if (!id) return null;
  const store = ensureCompanies(S);
  for (const roster of Object.values(store.byCountry)) {
    const found = roster.find(c => c.id === id);
    if (found) return found;
  }
  return null;
}

/* The company a job is at, by stored link or by name (old saves before the
   migration ran). Creates a roster entry for a name the seed lists miss
   (a hired-through-event employer, a renamed firm). */
export function findOrCreateCompany(S, name, sector) {
  if (!name) return null;
  const roster = seedCountryRoster(S, S.country);
  const lower = String(name).toLowerCase();
  let c = roster.find(x => x.name.toLowerCase() === lower);
  if (!c) {
    const h = nameHash(name, S.country);
    c = {
      id: `co_${S.country}_${(h % 46656).toString(36)}_x${roster.length}`,
      name: String(name), sector: sector || 'business', country: S.country,
      sizeClass: 'mid', headcount: 60 + (h % 500),
      baselineHealth: 55 + (h % 25), health: 55 + (h % 25),
      monthsLow: 0, warned: false, dead: false, deathYear: null
    };
    roster.push(c);
  }
  return c;
}

export function companyOfJob(S) {
  const job = S?.career?.job;
  if (!job) return null;
  if (job.companyId) return companyById(S, job.companyId);
  if (job.id === 'family_company_post') return null; /* the family firm is not a roster company */
  return job.employer ? findOrCreateCompany(S, job.employer, job.track) : null;
}

/* Names the world can still offer: dead firms hire nobody. */
export function liveEmployerNames(S, country, names) {
  const roster = seedCountryRoster(S, country);
  return (names || []).filter(n => {
    const c = roster.find(x => x.name.toLowerCase() === String(n).toLowerCase());
    return !c || !c.dead;
  });
}

export function companyStatusLabel(health) {
  if (health >= 70) return 'Doing well';
  if (health >= 50) return 'Steady';
  if (health >= 35) return 'Under pressure';
  if (health >= 18) return 'Shedding staff';
  return 'Near collapse';
}

/* The tap-to-see-the-chain rows behind the standing number on the Career
   tab: every input that moved health this month, in plain words. */
export function companyCauseRows(S, c) {
  const rows = [];
  rows.push({ label: 'The firm itself', detail: `${/^[aeiou]/i.test(sectorWords(c.sector)) ? 'An' : 'A'} ${sectorWords(c.sector)} employer. Left alone, it would carry on at its usual footing.` });
  const wEff = worldEventEffects(S, c.country);
  const active = (wEff.activeNames || []);
  if (active.length && Math.abs((wEff.businessRevenue || 1) - 1) > 0.001) {
    for (const n of active) {
      rows.push({ label: n, detail: `Business conditions ×${Number(wEff.businessRevenue).toFixed(2)} while it lasts. The same event moves your pay and any business you own.` });
    }
  } else if (active.length) {
    for (const n of active) rows.push({ label: n, detail: 'Active in the news; it does not touch business conditions.' });
  } else {
    rows.push({ label: 'The world around it', detail: 'No world event is moving business conditions right now.' });
  }
  rows.push({ label: 'Direction of travel', detail: `Each month the firm's standing moves about 15% of the way toward what current conditions support. Today it is ${companyStatusLabel(c.health).toLowerCase()}.` });
  /* v396: say plainly what the firm's condition does to the player's own job (the rules in tickCompaniesMonthly below). */
  if (!c.dead) {
    const h = c.health;
    const risk = h < 35 ? Math.round(((35 - h) / 35) * 25) : 0;
    rows.push({ label: 'What it means for your job', detail: h >= 45
      ? 'Nothing to worry about now. A firm in this shape does not cut staff.'
      : h >= 35
      ? 'You get a warning in the journal, but no one is being let go yet.'
      : `Each month there is about a ${risk}% chance the firm cuts your role (once you have been there 3 months). If it stays in serious trouble for six months in a row it folds and everyone is let go.` });
  }
  if (c.monthsLow > 0 && !c.dead) rows.push({ label: 'How close to the edge', detail: `${c.monthsLow} month${c.monthsLow === 1 ? '' : 's'} in serious trouble. Six straight months like that and the firm folds.` });
  if (c.dead) rows.push({ label: 'Folded', detail: `The firm shut down in ${c.deathYear}. It no longer appears in job searches.` });
  return rows;
}

/* Monthly drift, warnings, layoffs, collapse. Called from the monthly tick
   after the household settlement, so the month's world events are already
   active. */
export function tickCompaniesMonthly(S) {
  if (!S || (S.player?.age ?? 0) < 16) return;
  const store = ensureCompanies(S);
  if (S.career?.employed) S.career.jobLoss ??= {}; /* makeRedundant writes here; very old saves may lack it */
  const playerCo = companyOfJob(S);
  for (const [country, roster] of Object.entries(store.byCountry)) {
    const wEff = worldEventEffects(S, country);
    const mult = clamp(Number(wEff.businessRevenue) || 1, 0.5, 1.5);
    for (const c of roster) {
      if (c.dead) continue;
      const target = clamp(c.baselineHealth * mult, 5, 95);
      const noise = (nameHash(c.id, `${S.year}*${S.month}`) % 5) - 2; /* -2..+2, stable per month */
      c.health = clamp(c.health + (target - c.health) * 0.15 + noise, 0, 100);
      if (c.health < 18) c.monthsLow = (c.monthsLow || 0) + 1;
      else c.monthsLow = 0;
      if (c.health >= 55) c.warned = false;

      /* One plain warning when a firm the player works for turns sour. */
      if (playerCo && c.id === playerCo.id && c.health < 45 && !c.warned) {
        c.warned = true;
        recordJournal(S, `Trouble at ${c.name}: orders are down and people talk about cuts. Your role is not immediately at risk, but the firm is ${companyStatusLabel(c.health).toLowerCase()}.`, 'career');
      }

      /* Layoff pressure on the player's own role. */
      if (playerCo && c.id === playerCo.id && !c.dead && c.health < 35 && (S.career.job?.monthsInRole || 0) >= 3) {
        const p = ((35 - c.health) / 35) * 0.25;
        if (rand(S) < p) {
          recordJournal(S, `${c.name} cannot carry its wage bill any more. The firm is cutting staff, and your role is one of them.`, 'career');
          makeRedundant(S, { force: true });
          continue;
        }
      }

      /* Collapse: six straight months below 18 and the firm folds. */
      if (c.monthsLow >= 6) {
        c.dead = true;
        c.deathYear = S.year;
        if (playerCo && c.id === playerCo.id && S.career?.employed) {
          recordJournal(S, `${c.name} has folded. The doors are shut and everyone is let go, you included.`, 'career');
          makeRedundant(S, { force: true });
        } else if (country === S.country) {
          recordJournal(S, `${c.name} has folded in ${countryNameInSentence(country) || country}.`, 'world');
        }
      }
    }
  }
}

/* Batch29 playtest: the sector is a record id (emerging_pc_support),
   never player words. Print it plain, in both places it shows. */
export function sectorWords(sector) {
  const words = String(sector || 'business').replace(/^(emerging|legacy)_/, '').replace(/_/g, ' ')
    .replace(/\bpc\b/g, 'computer').replace(/\bai\b/g, 'AI').replace(/\bev\b/g, 'electric car');
  return words || 'business';
}

/* Career-tab block: the employer as a real firm, with the cause chain behind
   the standing number one tap away. */
export function renderEmployerCompanyHtml(S) {
  const job = S?.career?.job;
  if (!job) return '';
  const c = companyOfJob(S);
  if (!c) return '';
  const esc = x => String(x ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const rows = companyCauseRows(S, c);
  return `<div class="item-row employer-company">
    <div class="item-row-main">
      <span><strong>${esc(c.name)}</strong> · ${esc(sectorWords(c.sector))}</span>
      <details class="company-cause"><summary>What is behind this</summary>
        ${rows.map(r => `<div class="cause-row"><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</div>`).join('')}
        <p class="muted">The firm's standing is an estimate: seeded per firm, moved by the same world events that move your pay and any business you own. Not a real company's finances.</p>
      </details>
    </div>
  </div>`;
}
