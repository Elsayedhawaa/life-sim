/* Batch29 slice C menus: seeded lives played headless (8 lives, every
   tab and subtab rendered in the lived-in state), visible words and
   buttons counted before and after. Worst remaining pages before:
   My Home about 1,009 words / 31 buttons, Life about 837, Shop about
   750 / 53, People about 417, Jobs about 362, Passports about 346.
   Roots found and fixed:
   - Life printed four charts straight (every point label on the page),
     the cast chips that repeat the People tab, and Looking back.
     Each is a tap card: age span and net worth about today on the
     chart head, cast count on its head. Life opens at about 386-408.
   - People printed the drawn closeness map straight above the cards,
     repeating every name, and the memorial stones straight. Both
     fold with counts on the heads; a pending ask still opens its own
     person's card. People opens at about 349 (was about 417).
   - Passports printed the drawn world map and legend straight. It
     folds with visited / not-yet counts on the head. About 215
     visible words (was about 346).
   - My Home printed the plan's room buttons straight under the plan,
     repeating every label the plan draws, and one tax row per home
     straight under the sticky total. Room buttons fold with count
     and area on the head; tax rows fold under the sticky total, and
     damage waiting or stopped cover opens that fold so the fix
     buttons stay in sight. About 976 words / 23 buttons (was about
     1,009 / 31).
   Left, named: the shop's first shelf stays open (catalogue pin;
   its cash, search and category bar is already sticky), the owned
   home plan drawing and the first furnish room stay open (plan and
   furnish-compact pins), a pending ask and damage waiting stay open,
   exact prices the player pays on the tap inside the folds. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderRealEstateTabHtml,
  renderLifestyleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function visibleHtml(h) {
  const tokens = h.split(/(<details\b[^>]*>|<\/details>|<summary\b[^>]*>|<\/summary>)/g);
  let out = ''; const stack = [];
  const hidden = () => stack.some(d => !d.open && !d.inSummary);
  for (const t of tokens) {
    if (/^<details/.test(t)) { const open = /\sopen[\s>]/.test(t); if (!hidden()) out += t; stack.push({ open, inSummary: false }); }
    else if (t === '</details>') { stack.pop(); if (!hidden()) out += t; }
    else if (/^<summary/.test(t)) { if (stack.length) stack[stack.length - 1].inSummary = true; if (!hidden()) out += t; }
    else if (t === '</summary>') { if (!hidden()) out += t; if (stack.length) stack[stack.length - 1].inSummary = false; }
    else if (!hidden()) out += t;
  }
  return out;
}
const visibleWords = h => strip(visibleHtml(h)).trim().split(' ').filter(Boolean).length;
const visibleButtons = h => (visibleHtml(h).match(/<button/g) || []).length;
function play(country, birth, tier, seed, stopYear) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'yearly';
  for (let i = 0; i < 90 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Life: charts, cast and looking back fold with facts on heads. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderLifeTabHtml(S, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(html.includes('data-panel="life-by-age"') && /Your life by age \(\d+ to \d+\)/.test(vis)
    && /Worth about .* now/.test(vis),
    'life charts fold, age span and net worth about today on the head');
  ok(!vis.includes('Age along the bottom') && txt.includes('Age along the bottom'),
    'chart rows inside the fold, still on the page');
  ok(html.includes('data-panel="life-world"') && /Your world \d+ in your life/.test(vis),
    'cast folds with its count on the head');
  ok(visibleWords(html) < 500,
    `life page opens shorter: ${visibleWords(html)} visible words (was about 760 for this life)`);
  for (const panel of ['life-by-age', 'life-world']) {
    ok((html.match(new RegExp(`data-panel="${panel}"`, 'g')) || []).length === 1,
      `${panel} named once, so the open card is the one remembered`);
  }
}

/* People: closeness map and memorial fold; pending asks stay open. */
{
  const S = play('deu', 1995, 'middle', 19, 2025);
  const html = renderPeopleTabHtml(S, { peopleSub: 'circle' });
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(html.includes('data-panel="people-closeness"') && vis.includes('How close you are, drawn'),
    'closeness map is a tap card');
  ok(!vis.includes('YOUR HOUSEHOLD') && txt.includes('YOUR HOUSEHOLD'),
    'map labels inside the fold, still on the page');
  ok(html.includes('data-panel="people-died"') && /People who have died \d+ remembered/.test(vis)
    && txt.includes('died at'),
    'memorial folds with remembered count, stones inside');
  ok(vis.includes('Could you help me with something?'),
    'a pending ask still opens on the person card');
  ok(visibleWords(html) < 400,
    `people page opens shorter: ${visibleWords(html)} visible words (was about 417)`);
}

/* Passports: drawn map folds with visited counts on the head. */
{
  const S = play('uae', 1980, 'rich', 21, 2025);
  const html = renderWorldTabHtml(S, { worldSub: 'passports' });
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(html.includes('data-panel="world-map"')
    && /Where you have been, drawn map \d+ visited · \d+ not yet/.test(vis),
    'world map folds, visited and not-yet counts on the head');
  ok(!vis.includes('Drawn diagram') && txt.includes('Drawn diagram'),
    'map and legend inside the fold, still on the page');
  ok(visibleWords(html) < 260,
    `passports page opens shorter: ${visibleWords(html)} visible words (was about 346)`);
}

/* My Home: plan room buttons and tax rows fold; damage opens tax. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(/data-panel="plan-rooms-0"/.test(html) && /Rooms in this plan \(\d+\)/.test(vis),
    'plan room buttons fold with count on the head');
  ok(!vis.includes('across listed rooms') && txt.includes('across listed rooms')
    && html.includes('data-action="room-info"'),
    'room buttons inside the fold, still wired');
  ok(/data-panel="home-tax-list" open/.test(html) && vis.includes('Damage waiting')
    && vis.includes('Fix properly'),
    'damage waiting opens the tax fold, fix buttons in sight');
  ok(vis.includes('Total') && vis.includes('1 with no cover'),
    'sticky tax total and no-cover count stay on the open page');
  ok(visibleWords(html) < 990 && visibleButtons(html) < 28,
    `my home opens shorter: ${visibleWords(html)} visible words, ${visibleButtons(html)} buttons (was about 1,009 and 31)`);
  /* No damage, no stopped cover: the tax rows fold shut. */
  for (const p of S.housing.properties) {
    if (p.landlord) p.landlord.damage = [];
    if (p.insurance) p.insurance.lapsed = false;
    for (const u of p.units || []) {
      if (u.landlord) u.landlord.damage = [];
      if (u.insurance) u.insurance.lapsed = false;
    }
  }
  const calm = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  ok(/data-panel="home-tax-list">/.test(calm)
    && !strip(visibleHtml(calm)).includes('Basic cover')
    && strip(calm).includes('Basic cover'),
    'with nothing waiting, cover choices fold under the total');
}

/* Shop: sticky cash/search bar already owns the long list. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop' });
  ok(html.includes('catalog-filter-bar tap-bar') && html.includes('data-filter="shopQuery"'),
    'shop list keeps its sticky cash and search bar');
}
console.log('batch29 menus ok');
