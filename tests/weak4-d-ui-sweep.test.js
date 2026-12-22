/* Weak4-D UI sampled-play sweep (headless). Denominator in the log line:
   every country x three era/age points x every tab/subtab, plus chrome.
   Checks the defects a player reads: missing values, doubled words inside
   one text node, singular counts, duplicate exact buttons, duplicate ids,
   dead controls (rendered data-action with no handler in main.js, enabled
   buttons wired to nothing), unlabelled search fields, empty folded
   panels and duplicate section headings. Named regressions below pin the
   defects this sweep found. Headless only: it cannot prove layout,
   overlap, tap targets or that a handler's outcome is right. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as v from '../src/ui/views.js';
import { renderPortraitSvg } from '../src/ui/portraits.js';
import { assignStage } from '../src/systems/mortalityModel.js';
import { CIVIL_LAWSUITS } from '../src/data/megaCareerEduMedical.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

/* ---- dead controls, statically: every literal data-action the UI can
   render must have a handler in main.js (the DEV_CLOSED_ACTIONS array is
   dispatched as a group there). ---- */
const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
const handled = new Set([...mainSrc.matchAll(/action\s*===\s*'([^']+)'/g)].map(m => m[1]));
for (const m of mainSrc.matchAll(/\[([^\]]*)\]\.includes\(action\)/g))
  for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
const devView = fs.readFileSync(path.join(ROOT, 'src/ui/propertyDevView.js'), 'utf8');
for (const a of (devView.match(/DEV_CLOSED_ACTIONS = \[([^\]]*)\]/) || [])[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
assert.ok(mainSrc.includes('DEV_CLOSED_ACTIONS.includes(action)'), 'main.js dispatches the closed-builder actions as a group');
const literalActions = new Set();
for (const dir of ['src/ui', 'src/systems']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    if (!f.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(ROOT, dir, f), 'utf8');
    for (const m of src.matchAll(/data-action="([^"$]+)"/g)) {
      literalActions.add(m[1]);
      assert.ok(handled.has(m[1]), `${dir}/${f} renders data-action="${m[1]}" with no handler in main.js`);
    }
  }
}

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
/* Doubled words that are the real name, not a stutter: the Mazda3's full
   name, and 'Baccalauréat at' split by the ASCII word scan. */
const DOUBLED_OK = new Set(['mazda mazda', 'at at']);
/* Exact-duplicate buttons that are one control per story line / per plan,
   each acting on its own neighbour (switch-tab Why, zoom-floorplan). */
const DUP_BUTTON_OK = new Set(['switch-tab', 'zoom-floorplan']);

let renders = 0, buttons = 0;
function inspect(html, ctx) {
  renders++;
  assert.ok(typeof html === 'string' && html.trim().length > 30, `${ctx}: empty render`);
  for (const bad of ['undefined', 'NaN', '[object Object]', 'Invalid Date'])
    assert.ok(!new RegExp(`\\b${bad.replace(/[[\]]/g, '\\$&')}\\b`).test(html), `${ctx}: renders ${bad}`);
  for (const node of html.matchAll(/>([^<]+)</g)) {
    const t = node[1];
    const words = [...t.matchAll(/[A-Za-z][A-Za-z'-]*/g)];
    for (let i = 1; i < words.length; i++) {
      const a = words[i - 1][0].toLowerCase(), b = words[i][0].toLowerCase();
      if (a === b && a.length > 1 && /^\s+$/.test(t.slice(words[i - 1].index + words[i - 1][0].length, words[i].index)))
        assert.ok(DOUBLED_OK.has(`${a} ${b}`), `${ctx}: doubled word "${a} ${b}" in "${t.trim().slice(0, 120)}"`);
    }
    const sing = t.match(/(?<![\d.])1 (hours|minutes|months|years|days|weeks|rooms|bedrooms|bathrooms)\b/);
    assert.ok(!sing, `${ctx}: singular count "${sing && sing[0]}" in "${t.trim().slice(0, 120)}"`);
  }
  const seenBtn = new Set();
  for (const [, attrs, inner] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    buttons++;
    const label = strip(inner);
    const act = (attrs.match(/data-action="([^"]*)"/) || [])[1];
    if (act) assert.ok(handled.has(act), `${ctx}: button "${label.slice(0, 50)}" action ${act} has no handler`);
    if (!/\bdisabled\b/.test(attrs))
      assert.ok(act || /data-save=/.test(attrs) || /type="submit"/.test(attrs),
        `${ctx}: enabled button "${label.slice(0, 50)}" is wired to nothing (${attrs.slice(0, 100)})`);
    assert.ok(label || /aria-label=/.test(attrs), `${ctx}: button with no label (${attrs.slice(0, 100)})`);
    const key = attrs.replace(/\s+/g, ' ').trim() + '||' + label;
    if (seenBtn.has(key)) assert.ok(DUP_BUTTON_OK.has(act), `${ctx}: duplicate button ${act} "${label.slice(0, 60)}"`);
    seenBtn.add(key);
  }
  const ids = [...html.matchAll(/(?<![-\w])id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length,
    `${ctx}: duplicate ids ${ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 5).join(', ')}`);
  for (const m of html.matchAll(/<input\b[^>]*type="search"[^>]*>/g))
    assert.ok(/aria-label=/.test(m[0]), `${ctx}: search field with no aria-label (${m[0].slice(0, 120)})`);
  for (const m of html.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)) {
    const body = m[2].replace(/<summary[\s\S]*?<\/summary>/, '');
    assert.ok(strip(body).length >= 3 || /<button|<input|<select/.test(body),
      `${ctx}: empty folded panel ${(m[1].match(/data-panel="([^"]+)"/) || [])[1] || strip(m[2]).slice(0, 60)}`);
  }
  const heads = [...html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].map(m => strip(m[1])).filter(Boolean);
  assert.equal(new Set(heads).size, heads.length,
    `${ctx}: duplicate section heading ${heads.filter((x, i) => heads.indexOf(x) !== i).join(', ')}`);
}

for (const country of COUNTRY_IDS) {
  for (const [year, age] of [[1970, 30], [2026, 15], [2026, 30]]) {
    const s = createNewLifeState({ country, seed: 77, birthYear: year - age });
    ensureExtendedState(s);
    s.player.age = age; s.year = year;
    s.education.stage = age < 18 ? 'high' : 'completed';
    s.education.highSchoolScore = age >= 18 ? 85 : null;
    for (const [tab, fn, key, subs] of TABS)
      for (const sub of subs) inspect(v[fn](s, key ? { [key]: sub } : {}), `${country}/${year}/age${age}/${tab}${sub ? ':' + sub : ''}`);
    inspect(v.renderHudHtml(s), `${country}/${year}/age${age}/hud`);
    inspect(v.renderNavTabsHtml(s, 'life'), `${country}/${year}/age${age}/nav`);
    inspect(v.renderBottomDockHtml(s, 'life', {}), `${country}/${year}/age${age}/dock`);
    inspect(v.renderStorybookHeroHtml(s), `${country}/${year}/age${age}/hero`);
    inspect(v.renderYearReviewHtml(s, year - 1), `${country}/${year}/age${age}/year-review`);
  }
  inspect(v.renderNewLifeModalHtml({ country, birthYear: 1990 }), `${country}/new-life`);
}

/* ---- named regressions ---- */
const state = (country, year, age) => {
  const s = createNewLifeState({ country, seed: 77, birthYear: year - age });
  ensureExtendedState(s); s.player.age = age; s.year = year;
  s.education.stage = 'completed'; s.education.highSchoolScore = 85;
  return s;
};
/* Education: the service/postgrad card no longer duplicates the
   credentials wall's "Certificates" heading, and is not empty when the
   player has neither service duty nor a degree. */
{
  const text = strip(v.renderEducationTabHtml(state('sau', 2026, 30), {}));
  assert.equal((text.match(/\bCertificates\b/g) || []).length, 1, 'one Certificates heading (the wall)');
  assert.ok(text.includes('Further study & professional standing Studies completed No service duty applies to you and no degree is on record yet, so there is nothing to arrange here. This card fills in after a first degree.'),
    'empty service/postgrad card names itself and says why it is empty');
  const egy = strip(v.renderEducationTabHtml(state('egy', 2026, 30), {}));
  assert.ok(egy.includes('National service'), 'Egyptian with service duty and no degree sees the National service card');
}
/* Finance cards: the tier line does not restate a tier already in the name. */
{
  const text = strip(v.renderFinanceTabHtml(state('can', 2026, 30), { finSub: 'cards' }));
  assert.ok(text.includes('RBC Visa Gold'), 'gold card listed');
  assert.ok(!/Gold gold tier/.test(text), 'no "Gold gold tier" doubling');
  assert.ok(text.includes('Scotiabank Value Visa classic tier'), 'tier still shown when the name does not carry it');
}
/* Empty finance panels say so instead of opening onto nothing. */
{
  const cards = strip(v.renderFinanceTabHtml(state('egy', 1970, 30), { finSub: 'cards' }));
  assert.ok(cards.includes('No credit cards are issued in Egypt in 1970 yet, so there is nothing to apply for here.'),
    '1970 card panel explains itself');
  const banks = strip(v.renderFinanceTabHtml(state('jpn', 1970, 30), { finSub: 'banks' }));
  assert.ok(banks.includes('No banks are listed for Japan in 1970 yet, so there is no bank to switch to.'),
    '1970 Japan bank panel explains itself');
}
/* "stage stage 3": stored value and old-save display both read once. */
{
  const cond = { id: 'ckd' };
  assert.equal(assignStage(state('gbr', 2026, 70), cond), '3', 'ckd stage stored without the word stage');
  const s = state('gbr', 2026, 70);
  s.medical.conditions = [{ id: 'ckd', label: 'Long-lasting kidney disease', stage: 'stage 3', sinceYear: 2024, severity: 'moderate', managed: false }];
  const text = strip(v.renderMedicineCabinetHtml(s));
  assert.ok(text.includes('stage 3 · since 2024'), 'old save stage reads "stage 3 · since 2024"');
  assert.ok(!text.includes('stage stage'), 'no stage stage');
}
/* People: a pending ask prints once on Circle (inside the open person
   card) and still once on Marriage, where there are no person cards. */
{
  const s = state('egy', 2026, 30);
  const person = Object.values(s.people).find(p => p && p.alive && ['sibling', 'friend', 'mother', 'father'].includes(p.role));
  assert.ok(person, 'fixture person exists');
  person.mind = { ...(person.mind || {}), pending: { kind: 'call', at: s.year * 12 + s.month } };
  const count = h => (h.match(new RegExp(`data-action="people-decision" data-id="${person.id}"`, 'g')) || []).length;
  assert.equal(count(v.renderPeopleTabHtml(s, { peopleSub: 'circle' })), 2, 'circle: one yes + one no for the pending ask');
  assert.equal(count(v.renderPeopleTabHtml(s, { peopleSub: 'marriage' })), 2, 'marriage: the ask strip still shows the pending ask');
}
/* Same portrait drawn twice: no duplicate SVG ids. */
{
  const s = state('egy', 2026, 30);
  const html = renderPortraitSvg(s.player, 64) + renderPortraitSvg(s.player, 64);
  const ids = [...html.matchAll(/(?<![-\w])id="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids.length >= 2 && new Set(ids).size === ids.length, 'portrait ids unique per draw');
}
/* Labour-court label carries end-of-service once. */
assert.equal(CIVIL_LAWSUITS.find(x => x.id === 'sue_employer_wages').label,
  'Labour Court Claim (Unpaid Wages / End-of-service money)');

console.log(`weak4-d ui sweep: ${renders} renders, ${buttons} buttons, ${literalActions.size} distinct literal data-actions all handled, across ${COUNTRY_IDS.length} countries x 3 era/age points x ${TABS.reduce((a, t) => a + t[3].length, 0)} tab/subtabs + chrome. Headless render coverage only.`);
