// P0-2/3 (390px): the university and major pickers folded most of their
// options inside a closed "All other options" details, so most buttons
// were not on screen at all; and the fixed bottom dock (113px at 390px,
// 180px with the skip receipt) was taller than the 148px body padding,
// so the last options sat under the sticky footer at full scroll.
// Navigation pickers now show every option, and the page clears the dock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { presentPostHighSchoolCrossroads, presentUniversityMajorPicker } =
  await import('../src/systems/careerEducationEngine.js');
const { getUniversitiesFor } = await import('../src/data/institutions.js');
const { renderLifeTabHtml } = await import('../src/ui/views.js');

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 2008 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 9; S.player.age = 18;
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 85;
  S.money.cash = 0;
  return S;
}
function choiceButtons(html) {
  return [...html.matchAll(/<button type="button" class="choice-btn" data-action="choose-scene" data-idx="(\d+)"[^>]*>([\s\S]*?)<\/button>/g)]
    .map(m => ({ idx: Number(m[1]), text: m[2].replace(/<[^>]+>/g, '').trim() }));
}

/* 1. University picker: every university button is on screen, labelled,
      none folded away. */
{
  const S = life();
  presentPostHighSchoolCrossroads(S);
  if (!S.activeScene && S.sceneQueue.length) S.activeScene = S.sceneQueue.shift();
  const html = renderLifeTabHtml(S, {});
  const btns = choiceButtons(html);
  assert.equal(btns.length, S.activeScene.choices.length,
    'one button per university choice');
  assert.ok(!html.includes('scene-more-choices'),
    'university options are not folded inside a closed details');
  assert.ok(btns.every(b => b.text.length > 0), 'no blank university button');
  assert.ok(btns[0].text.startsWith('Cairo University, Public'),
    'first university button carries its whole label');
  assert.equal(btns[btns.length - 1].text, 'Skip university and start work now',
    'the way out is the last button, whole');
  console.log(`university picker OK: ${btns.length} buttons, none folded, none blank`);
}

/* 2. Major picker: same — every major button on screen and labelled. */
{
  const S = life();
  presentUniversityMajorPicker(S, getUniversitiesFor(S.country, S.year)[0]);
  if (!S.activeScene && S.sceneQueue.length) S.activeScene = S.sceneQueue.shift();
  const html = renderLifeTabHtml(S, {});
  const btns = choiceButtons(html);
  assert.equal(btns.length, S.activeScene.choices.length,
    'one button per major choice');
  assert.ok(!html.includes('scene-more-choices'),
    'major options are not folded inside a closed details');
  assert.ok(btns.every(b => b.text.length > 0), 'no blank major button');
  assert.ok(btns.some(b => b.text.startsWith('Computer Science (Bachelor, 4 years')),
    'a major button carries its whole label');
  assert.equal(btns[btns.length - 1].text, 'Decide later, leave university for now',
    'the way out is the last button, whole');
  console.log(`major picker OK: ${btns.length} buttons, none folded, none blank`);
}

/* 3. Sticky footer clearance: at phone width the page padding and the
      scroll padding clear the tallest dock (180px measured at 390px
      with the skip receipt, before the safe-area inset). */
{
  const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  const phone = css.match(/@media \(max-width: 600px\) \{[^}]*body \{ padding-bottom: (\d+)px; \}/);
  assert.ok(phone, 'phone body padding rule exists');
  assert.ok(Number(phone[1]) >= 196,
    `phone body padding ${phone[1]}px clears the 180px dock plus safe area`);
  assert.ok(/html \{ scroll-padding-bottom: \d+px; \}/.test(css),
    'anchored scrolls stop above the dock');
  assert.ok(/\.choice-label \{ min-width: 0; overflow-wrap: anywhere; \}/.test(css),
    'choice label can wrap inside the flex button at 390px');
  console.log(`footer clearance OK: phone padding-bottom ${phone[1]}px`);
}
console.log('p0-uni-buttons-footer OK');
