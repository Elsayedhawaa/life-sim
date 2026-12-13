/* Batch18 slice B: simple English + logical choices on People, Career,
   Education, Finance, Lifestyle, Medical, Passport. Choices match the
   record (age/country/era/money/job/family); a button the engine would
   refuse is locked on its face with the plain reason and figures.
   Judge-pinned words kept and named: "Passports & Legal Status" (w425),
   REQ SCORE + SCORE SHORT/CAN APPLY/IN WALLET/UNDER 21 chips
   (credit-score-one-owner, w415), "Dimmed gigs open at" (w379), the school
   intake line (school-calendar), "Early years" for a child (w362),
   Rhinoplasty/Mastectomy names (v224), "Exempt" + "Liable for service, not
   yet called up" (c10), "the bar is" (w372), Gam'iya/Nisab/shabka and
   shemagh/agal/ghutra/kandura/galabeya (real names), passport document, MONTHLY loan figure (w381), Lifestyle Standard + statement sentence (v676r), Insurance Policies + Estate: label (w448),
   words (GLOBAL MOBILITY/BIOMETRIC ICAO). Numbers/logic otherwise untouched:
   every lock reads the engine's own amount or gate. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { sitExamOrLicensingBoard, customizePlayerAppearance,
  toggleInsurancePolicy, insurancePremiumLocal } from '../src/systems/completeLifeSystems.js';
import { hospitalVisitCost } from '../src/systems/healthDirectorEngine.js';
import { marriageReadinessChecks } from '../src/systems/marriageFamilyEngine.js';
import { renderPeopleTabHtml, renderEducationTabHtml, renderWorkTabHtml,
  renderFinanceTabHtml, renderLifestyleTabHtml, renderMedicalTabHtml,
  renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const life = (birthYear, age, cash = 0, gender) => {
  const S = createNewLifeState({ country: 'egy', birthYear, seed: 3, familyTier: 'middle', ...(gender ? { gender } : {}) });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  return S;
};
const btns = (html, action) =>
  [...html.matchAll(new RegExp(`<button[^>]*data-action="${action}"([^>]*)>`, 'g'))]
    .map(m => ({ disabled: /disabled/.test(m[1]) }));

/* ---- Education: language exams match the era, screen and engine ---- */
{
  const html = renderEducationTabHtml(life(1940, 30, 50000), {});
  ok(html.includes('Not in 1970. This exam starts in 1989'), '1970: IELTS locked, start year named');
  ok(html.includes('Not in 1970. This exam starts in 2005'), '1970: TOEFL iBT locked, start year named');
  ok(btns(html, 'sit-exam').length === 0, '1970: no live exam button to refuse after the tap');
  const S = life(1940, 30, 50000);
  const r = sitExamOrLicensingBoard(S, 'language', 'ielts_academic');
  ok(!r.ok && /does not exist in 1970/.test(r.msg) && /1989/.test(r.msg), 'engine refuses IELTS in 1970: ' + r.msg);
  ok(S.money.cash === 50000, 'refused exam charges nothing');
  const now = renderEducationTabHtml(life(1990, 36, 5000000), {});
  ok(btns(now, 'sit-exam').length === 5, '2026 rich: all five language exams open');
  ok(now.includes('Language exams') && now.includes('Proves your English (C1)')
    && !now.includes('Certifies') && !now.includes('VALID FOR'), 'exam words read plain');
  ok(!now.includes('university university'), 'doubled word gone');
  const adult = renderEducationTabHtml(life(1990, 36, 0), {});
  ok(!adult.includes('Exam at 18') && !adult.includes('a guess from today'),
    'adult with no result is not told his exam is at 18');
  const teen = renderEducationTabHtml(life(2010, 16, 0), {});
  ok(teen.includes('a guess from today (not a result)'), '16-year-old still gets the plain guess card');
  ok(adult.includes('No degree yet') && !adult.includes('Early years'),
    'adult stage does not read Early years');
  ok(adult.includes('put off while you are under 18') === false
    && adult.includes('your name is on the list, not yet called up'),
    'adult military status is not "deferred minor"');
  ok(adult.includes('You may travel') && !adult.includes('Travel Cleared'), 'travel pill reads plain');
}

/* ---- Education: a girls' school is not offered to a boy ---- */
{
  const boy = renderEducationTabHtml(life(2016, 10, 0, 'm'), {});
  ok(!boy.includes('Ramses College for Girls'), 'boy is not offered a girls school');
  const girl = renderEducationTabHtml(life(2016, 10, 0, 'f'), {});
  ok(girl.includes('Ramses College for Girls'), 'girl still sees it');
  ok(boy.includes('Early years'), 'child stage keeps its pinned words');
}

/* ---- Career: a child gets one plain card, not the locked catalogue ---- */
{
  const child = renderWorkTabHtml(life(2016, 10, 0), { workSub: 'gigs' });
  ok(child.includes('No part-time work yet. The first jobs open at 15. You are 10.'),
    'child gigs: one card names the age and his age');
  ok(!child.includes('Barista'), 'child gigs: no locked catalogue to scroll');
  const teen = renderWorkTabHtml(life(2010, 16, 0), { workSub: 'gigs' });
  const reasons = (teen.match(/You are 16: this gig needs 18\+/g) || []).length;
  const chips = (teen.match(/AT 18/g) || []).length;
  ok(reasons > 0 && reasons === chips, `age reason printed once per gig (${reasons} reasons, ${chips} chips)`);
  ok(teen.includes('Dimmed gigs open at') && teen.includes('What it needs'),
    'pinned dimmed note kept, requirements read plain');
}

/* ---- People: meal and support name the price and lock when short ---- */
{
  const broke = renderPeopleTabHtml(life(1990, 36, 0), {});
  ok(!/data-kind="financial_support"/.test(broke) && /Send support needs [\d,]+ EGP in cash\. You hold 0 EGP/.test(broke),
    'broke: send support locked with both figures');
  ok(!/data-kind="family_meal"/.test(broke) && /Friday meal costs [\d,]+ EGP/.test(broke),
    'broke: Friday meal locked with its price');
  const rich = renderPeopleTabHtml(life(1990, 36, 5000000), {});
  ok(/Send Support · [\d,]+ EGP/.test(rich) && /Friday Meal · [\d,]+ EGP/.test(rich),
    'rich: both buttons open and name the price');
  const marriage = renderPeopleTabHtml(life(1990, 36, 0), { peopleSub: 'marriage' });
  ok(marriage.includes('a home in your name') && !marriage.includes('home deed')
    && marriage.includes('the bar is') && marriage.includes('Good name 60 of 100')
    && marriage.includes('Liable for service, not yet called up'),
    'marriage readiness reads plain, pinned lines kept');
  const S = life(1990, 36, 0);
  const row = marriageReadinessChecks(S).find(c => c.id === 'military');
  ok(row.ok === true, 'man of 36 is not blocked as a deferred minor');
  const children = renderPeopleTabHtml(life(1990, 36, 0), { peopleSub: 'children' });
  ok(!children.includes('own-egg') && !children.includes('strongest band'),
    'children card words read plain');
}

/* ---- Finance: cards lock on score, cover locks on cash, words plain ---- */
{
  const broke = renderFinanceTabHtml(life(1990, 36, 0), { finSub: 'cards' });
  const applies = btns(broke, 'open-card');
  ok(applies.length === 9 && applies.some(b => b.disabled) && applies.some(b => !b.disabled),
    'score-short cards locked, cards his score clears stay open');
  ok(/Score too low for this card/.test(broke) && /It needs 750\. Yours is 680/.test(broke),
    'card lock names both scores');
  ok(broke.includes('REQ SCORE') && broke.includes('SCORE SHORT'), 'pinned card words kept');
  const fin = renderFinanceTabHtml(life(1990, 36, 0), {});
  ok(fin.includes('Prices rising') && !fin.includes('CPI Inflation')
    && fin.includes('Careful') && fin.includes('Big spending') && !fin.includes('>Lavish<')
    && fin.includes('Pay Zakat') && !fin.includes('Fulfill Zakat')
    && fin.includes('One big payment, no interest') && !fin.includes('Lump Sum'),
    'money screen words read plain');
  const cover = btns(fin, 'toggle-insurance');
  ok(cover.length === 2 && cover.every(b => b.disabled), 'broke: cover buttons locked');
  ok(/Not enough cash to start this cover/.test(fin), 'cover lock says why, with figures');
  const S = life(1990, 36, 0);
  const r = toggleInsurancePolicy(S, 'health');
  ok(!r.ok && /a month/.test(r.msg) && !S.insurance.health, 'engine refuses cover he cannot start: ' + r.msg);
  const rich = life(1990, 36, 5000000);
  ok(toggleInsurancePolicy(rich, 'health').ok && rich.insurance.health, 'rich: cover starts');
  ok(insurancePremiumLocal(rich, 'health') > 0, 'premium has one owner');
  const banks = renderFinanceTabHtml(life(1990, 36, 0), { finSub: 'banks' });
  ok(!banks.includes('APY') && !banks.includes('PRINCIPAL') && !banks.includes('unsecured')
    && banks.includes('INTEREST A YEAR') && banks.includes('YOU BORROW')
    && banks.includes('No house or car held against it')
    && banks.includes('paid back over 36 months'),
    'bank words read plain');
}

/* ---- Lifestyle: drawings fit age and sex, engine agrees ---- */
{
  const child = renderLifestyleTabHtml(life(2016, 10, 0), { lifeSub: 'appearance' });
  ok(child.includes('Match my age') && child.includes('Teenage boy'), 'child boy keeps fitting drawings');
  ok(!child.includes('Young mother with baby') && !child.includes('Grandfather')
    && !child.includes('Young woman') && !child.includes('Beard and blazer'),
    'child boy is not offered adult or female drawings');
  const S = life(2016, 10, 0);
  ok(!customizePlayerAppearance(S, 'inkArchetype', 'p_elder_grandfather').ok,
    'engine refuses a grandfather drawing for a 10-year-old');
  ok(customizePlayerAppearance(S, 'inkArchetype', 'p_teen_boy').ok, 'engine accepts a fitting drawing');
  const woman = renderLifestyleTabHtml(life(1990, 36, 0, 'f'), { lifeSub: 'appearance' });
  ok(woman.includes('Young mother with baby') && !woman.includes('Grandfather'),
    'adult woman sees her drawings, not his');
}

/* ---- Medical: visit price on the button, locked when short ---- */
{
  const broke = renderMedicalTabHtml(life(1990, 36, 0));
  const visits = btns(broke, 'visit-hospital');
  ok(visits.length === 2 && visits.every(b => b.disabled), 'broke: both hospital visits locked');
  ok(/Public hospital \(.+\) · [\d,]+ EGP/.test(broke) && /Not enough cash for this visit/.test(broke),
    'visit button names its price and the shortfall');
  const richS = life(1990, 36, 5000000);
  const rich = renderMedicalTabHtml(richS);
  ok(btns(rich, 'visit-hospital').every(b => !b.disabled), 'rich: visits open');
  ok(rich.includes(hospitalVisitCost(richS, 'private').toLocaleString('en-US') + ' EGP'),
    'button price is the engine price');
  const child = renderMedicalTabHtml(life(2016, 10, 0));
  ok(btns(child, 'visit-hospital').every(b => !b.disabled) && child.includes('Free under 18'),
    'child visit stays free and open');
  ok(rich.includes('No illness on record') && !rich.includes('Clear Bill of Health')
    && !rich.includes('Diagnostic Lab') && !rich.includes('conception chance')
    && !rich.includes('Est. Fee'), 'medical words read plain');
  ok(rich.includes('Rhinoplasty') && rich.includes('Mastectomy'), 'pinned operation names kept');
}

/* ---- Passport: plain words, pinned subtab kept ---- */
{
  const world = renderWorldTabHtml(life(1990, 36, 0), {});
  ok(world.includes('Work visas in the Gulf') && !world.includes('Kafala Work Visas'),
    'gulf subtab reads plain');
  ok(world.includes('Passports &amp; Legal Status'), 'pinned subtab words kept');
  ok(/valid passports?/.test(world) && !world.includes('valid booklet'), 'booklet word gone');
  ok(world.includes('new citizenship or passport'), 'citizenship word plain');
  const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  for (const id of ['open-card', 'toggle-insurance', 'visit-hospital', 'sit-exam',
    'npc-interact', 'edit-appearance', 'side-gig', 'renew-passport']) {
    ok(views.includes(`data-action="${id}"`), 'action id untouched: ' + id);
  }
}
console.log('batch18 simple logical: all ok');
