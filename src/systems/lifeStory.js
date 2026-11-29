/* ==========================================================================
   v3 slice S2 — THIS MONTH IN YOUR LIFE (lifeStory.js)

   The main screen opens with the story, not a dashboard. This module turns
   what actually happened and what is actually true right now into a few
   plain sentences, each with a "Why" path to the card that carries its
   cause chain.

   DESIGN CALLS (disclosed):
   - Lines are honest derivations only. A journal line is something that
     happened (the journal wrote it when it happened); a state line is a
     live fact the game already computes (your bank's rate, your school's
     growth, your employer's health, your landlord's rent). Nothing here
     invents narrative events.
   - Journal lines win; state lines fill what is left, so the strip is
     never empty and never repeats the journal.
   - At most three lines. More is a dashboard.
   ========================================================================== */
import { formatMoney } from '../data/countries.js';
import { companyOfJob, companyStatusLabel } from './npcCompanies.js';
import { schoolYearlyBoost } from './careerEducationEngine.js';
import { bankEffectiveSavingsRate } from './economyEngine.js';
import { entityFor } from './worldRoster.js';
import { getSchoolsFor, getBanksFor } from '../data/institutions.js';

const CATEGORY_TAB = {
  money: 'finance', career: 'work', relationship: 'people', family: 'people',
  visa: 'passport', health: 'life', world: 'life', milestone: 'life', life: 'life',
};

export function storyLines(S) {
  const lines = [];
  const seen = new Set();

  // 1. What happened this year, latest first (two at most).
  const recent = (S.journal || []).filter(j => j && j.year === S.year && j.text);
  for (const j of recent) {
    if (lines.length >= 2) break;
    if (seen.has(j.text)) continue;
    seen.add(j.text);
    lines.push({ text: j.text, tab: CATEGORY_TAB[j.category] || 'life' });
  }

  // 2. Live state lines from the roster, so the strip is never empty.
  if (lines.length < 3) {
    const company = S.career?.employed ? companyOfJob(S) : null;
    if (company) {
      const status = companyStatusLabel(company.health);
      const boss = S.people?.[S.career?.job?.bossId || S.relations?.bossId];
      const bossBit = boss?.alive !== false && boss ? ` Your boss ${boss.firstName} runs the floor.` : '';
      lines.push({
        text: `At ${company.name}, where you work, things are ${status.toLowerCase()} — the firm is at ${Math.round(company.health)}/100 health.${bossBit}`,
        tab: 'work',
      });
    }
  }
  if (lines.length < 3 && S.education?.schoolId && (S.player.age ?? 99) < 18) {
    const school = getSchoolsFor(S.country, S.year).find(sc => sc.id === S.education.schoolId);
    if (school) {
      lines.push({
        text: `At ${school.name} your studies are growing about +${schoolYearlyBoost(S, school)} a year before effort and tutoring.`,
        tab: 'education',
      });
    }
  }
  if (lines.length < 3 && (S.money?.savings || 0) > 0 && S.money.bankName) {
    const myBankRow = getBanksFor(S.country, S.year).find(b => b.name === S.money.bankName) || null;
    const rate = bankEffectiveSavingsRate(S, myBankRow);
    lines.push({
      text: `${S.money.bankName} is paying ${(rate * 100).toFixed(1)}% on your ${formatMoney(S.money.savings, S.country)} of savings.`,
      tab: 'finance',
    });
  }
  if (lines.length < 3 && S.housing?.mode === 'rent' && (S.housing.monthlyRent || 0) > 0) {
    const homeKey = S.housing.currentHomeId || S.housing.currentHomeName || 'home';
    const landlord = entityFor(S, `person:landlord:${homeKey}`);
    if (landlord) {
      lines.push({
        text: `Your landlord ${landlord.name} collects ${formatMoney(S.housing.monthlyRent, S.country)} a month for ${S.housing.currentHomeName || 'your home'}.`,
        tab: 'realestate',
      });
    }
  }

  return lines.slice(0, 3);
}
