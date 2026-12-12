/* Batch 12: choices match the record. No dead button anywhere in src
   (no exemptions), a licence is not offered to a child or to empty
   pockets, migration desks state their lock with figures instead of
   refusing after the tap, and medical choices respect age and era. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderBranchesHtml } from '../src/systems/businessBranches.js';
import { undergoSurgeryOrFertility } from '../src/systems/completeLifeSystems.js';
import { renderCarShowroomSubtabHtml, renderWorldTabHtml, renderMedicalTabHtml,
  renderEducationTabHtml, renderFinanceTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const life = (birthYear, age, cash = 2000000, country = 'egy') => {
  const S = createNewLifeState({ country, birthYear, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  return S;
};
const btn = (html, action) => {
  const m = html.match(new RegExp(`<button[^>]*data-action="${action}"([^>]*)>`));
  return m ? { disabled: /disabled/.test(m[1]), attrs: m[1] } : null;
};
const allBtns = (html, action) =>
  [...html.matchAll(new RegExp(`<button[^>]*data-action="${action}"([^>]*)>`, 'g'))]
    .map(m => ({ disabled: /disabled/.test(m[1]), attrs: m[1] }));

/* ---- no dead buttons, no exemptions ---- */
{
  const walk = d => readdirSync(new URL(d, import.meta.url), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? walk(`${d}${e.name}/`) : e.name.endsWith('.js') ? [`${d}${e.name}`] : []);
  const ui = new Set();
  for (const f of walk('../src/')) {
    const t = readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const m of t.matchAll(/data-action=(?:\\?"([^"$]+)"|'([^'$]+)')/g)) ui.add(m[1] || m[2]);
  }
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const handled = new Set([...main.matchAll(/action\s*===?\s*'([a-z0-9-]+)'/g)].map(m => m[1]));
  for (const m of main.matchAll(/\[((?:'[^']+',?\s*)+)\]\.includes\(action\)/g))
    for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
  const dev = readFileSync(new URL('../src/ui/propertyDevView.js', import.meta.url), 'utf8');
  for (const a of dev.match(/DEV_CLOSED_ACTIONS = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
  ok(main.includes('DEV_CLOSED_ACTIONS.includes(action)'), 'dev actions dispatch through their list');
  const dead = [...ui].filter(a => !handled.has(a));
  ok(dead.length === 0, `no dead buttons (dead: ${dead.join(', ') || 'none'})`);
}

/* ---- branch row hires a real manager, or says the money is short ---- */
{
  const S = life(1990, 36, 5000000);
  const parent = { id: 'p1', name: 'Cafe', city: 'Cairo', country: 'egy', staff: [] };
  const branch = { id: 'br1', name: 'Cafe Giza', city: 'Giza', country: 'egy', staff: [],
    isBranch: true, parentBusinessId: 'p1', manager: null, capitalInvested: 100000 };
  S.career.businesses = [parent, branch];
  const html = renderBranchesHtml(S, parent);
  ok(!html.includes('biz-branch-hire-manager'), 'branch row carries no dead signpost button');
  const hires = allBtns(html, 'biz-hire-manager');
  ok(hires.length >= 2 && hires.every(h => h.attrs.includes('data-biz="br1"') && !h.disabled),
    'branch row offers real manager candidates for that branch');
  S.money.cash = 0;
  const broke = renderBranchesHtml(S, parent);
  ok(allBtns(broke, 'biz-hire-manager').every(h => h.disabled) && /Need [\d,]+ EGP more/.test(broke),
    'broke owner: manager buttons locked with the figure needed');
}

/* ---- licence matches age and cash, per country ---- */
{
  const child = renderCarShowroomSubtabHtml(life(2016, 10, 5000), {});
  ok(btn(child, 'get-licence')?.disabled && /18/.test(child) && /You are 10/.test(child),
    'child is not offered a driving licence; lock names 18 and his age');
  const broke = renderCarShowroomSubtabHtml(life(1990, 36, 0), {});
  ok(btn(broke, 'get-licence')?.disabled && /Need [\d,]+ EGP more/.test(broke),
    'broke adult: licence locked with the figure needed');
  const rich = renderCarShowroomSubtabHtml(life(1990, 36, 500000), {});
  ok(btn(rich, 'get-licence') && !btn(rich, 'get-licence').disabled,
    'adult with the fee can sit the licence test');
}

/* ---- migration desks lock with plain figures ---- */
{
  const S = life(1990, 36, 0); // no degree, no experience, passport long expired
  const global = renderWorldTabHtml(S, { worldSub: 'global' });
  const skilled = allBtns(global, 'apply-skilled-abroad');
  ok(skilled.length >= 5 && skilled.every(b => b.disabled),
    'no degree/experience/passport: skilled routes are locked, not tap-and-refuse');
  ok(/passport is expired/.test(global), 'skilled lock names the expired passport first');
  const P = life(1990, 36, 5000000);
  P.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  const noDeg = renderWorldTabHtml(P, { worldSub: 'global' });
  ok(allBtns(noDeg, 'apply-skilled-abroad').every(b => b.disabled)
    && /degree/.test(noDeg) && /2 years/.test(noDeg),
    'valid passport, no degree: skilled lock names degree + 2 years');
  ok(btn(global, 'apply-overseas-scholarship')?.disabled && /85/.test(global),
    'scholarship locked with its marks figure on the card');
  const gulf = renderWorldTabHtml(P, { worldSub: 'gulf' });
  const headhunt = gulf.match(/data-action="apply-gulf"[^>]*data-channel="headhunt"([^>]*)>/);
  ok(headhunt && /disabled/.test(headhunt[1]) && /degree/.test(gulf),
    'gulf headhunt locked without a degree, reason printed');
  // eligible record: degree, experience, cash, valid passport
  const E = life(1990, 36, 5000000);
  E.education.degrees = ['cs']; E.education.stage = 'completed';
  E.career.yearsExperience = 5;
  E.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  const open = renderWorldTabHtml(E, { worldSub: 'global' });
  ok(allBtns(open, 'apply-skilled-abroad').some(b => !b.disabled),
    'degree + 5 years + valid passport: a skilled route is open');
}

/* ---- medical choices respect age and era ---- */
{
  const child = renderMedicalTabHtml(life(2016, 10, 5000));
  for (const id of ['semen_analysis', 'colonoscopy', 'stress', 'bone_marrow']) {
    const b = child.match(new RegExp(`data-action="med-diag" data-kind="test" data-id="${id}"([^>]*)>`));
    ok(b && /disabled/.test(b[1]), `child is not offered ${id}`);
  }
  ok(/Starts at age 18, you are 10/.test(child), 'medical age lock names the age and his age');
  const era = renderMedicalTabHtml(life(1940, 30, 50000)); // 1970
  for (const id of ['ct_brain', 'mri_brain', 'hba1c']) {
    const b = era.match(new RegExp(`data-action="med-diag" data-kind="test" data-id="${id}"([^>]*)>`));
    ok(b && /disabled/.test(b[1]), `1970 is not offered ${id}`);
  }
  ok(/Not in 1970|from 19\d\d/.test(era), 'era lock names the year the test arrives');
  const adult = renderMedicalTabHtml(life(1990, 36, 500000));
  const semen = adult.match(/data-action="med-diag" data-kind="test" data-id="semen_analysis"([^>]*)>/);
  ok(semen && !/disabled/.test(semen[1]), 'adult man in 2026 can book semen analysis');
  // IVF did not exist in 1970, engine and screen agree
  const S = life(1940, 30, 500000);
  const spouse = { id: 'sp1', firstName: 'Mona', alive: true, gender: 'f', age: 28, residenceCountry: 'egy' };
  S.people[spouse.id] = spouse; S.relations.spouseIds = ['sp1'];
  const r = undergoSurgeryOrFertility(S, 'ivf', 'ivf_cycle');
  ok(!r.ok && /1978|not.*1970/i.test(r.msg), 'engine refuses IVF in 1970: ' + r.msg);
  const med = renderMedicalTabHtml(S);
  const ivf = med.match(/data-action="surgery-ivf" data-kind="ivf" data-id="ivf_cycle"([^>]*)>/);
  ok(ivf && /disabled/.test(ivf[1]) && /1978/.test(med), 'screen locks IVF in 1970 and names 1978');
}

/* ---- association / postgrad locks carry figures ---- */
{
  const S = life(1990, 36, 0);
  S.education.degrees = ['cs'];
  const html = renderEducationTabHtml(S, {});
  const synd = btn(html, 'register-syndicate');
  if (synd) ok(synd.disabled && /Need [\d,]+ EGP more/.test(html),
    'association join locked with the figure needed');
  const masters = html.match(/data-action="enroll-postgrad" data-tier="masters_mba"([^>]*)>/);
  if (masters) ok(/disabled/.test(masters[1]) && /Need [\d,]+ EGP more/.test(html),
    'master’s locked with the figure needed');
  ok(!!synd || !!masters, 'association/postgrad card rendered for a graduate');
}
/* ---- savings circle locks with figures ---- */
{
  const broke = renderFinanceTabHtml(life(1990, 36, 0), { finSub: 'cashflow' });
  const circles = allBtns(broke, 'join-gamiya');
  ok(circles.length === 4 && circles.every(b => b.disabled) && /Need [\d,]+ EGP more/.test(broke),
    'broke adult: savings circles locked with the first-share figure');
  const rich = renderFinanceTabHtml(life(1990, 36, 5000000), { finSub: 'cashflow' });
  ok(allBtns(rich, 'join-gamiya').every(b => !b.disabled), 'adult with cash can join a circle');
}
console.log('batch12 logical choices: all ok');
