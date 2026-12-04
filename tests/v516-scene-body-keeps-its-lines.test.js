import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');
/* v516 — A SCENE BODY THAT IS A LIST KEEPS ITS LINES.
   The two comparison cards (shop and trip) put a newline between the label, each item and the
   verdict. HTML collapsed them, so the card printed "Side by side: • Sony ... • JBL ... Sony is
   the cheaper of the two." as one paragraph. A newline in a scene body is now a line break. */
function mk(text) {
  const S = sc.createNewLifeState({ country: 'egy', seed: 516, birthYear: 1970 }); sc.ensureExtendedState(S);
  S.year = 1997; S.month = 4; S.player.age = 27;
  S.activeScene = { key: 't', baseId: 't', title: 'Compare: Sony vs JBL', text, category: 'lifestyle', choices: [{ label: 'Done comparing', effect() {} }] };
  return views.renderLifeTabHtml(S, {});
}
const list = mk('Side by side:\n\u2022 Sony WH-1000XM4 at 8,400 EGP\n\u2022 JBL Tune 510 at 2,150 EGP\nSony is the cheaper of the two.');
const body = list.match(/<p class="scene-body[^"]*">([\s\S]*?)<\/p>/)[1];
assert.equal((body.match(/<br>/g) || []).length, 3, 'each newline is a line break: the label, both items and the verdict on their own lines');
assert.ok(body.startsWith('Side by side:<br>\u2022 Sony'), 'the label keeps its own line, so the list is not one paragraph');
/* Single-line prose is untouched: no break is added where there was none. */
const prose = mk('School starts in September, and the mornings are already cold.');
assert.ok(!/<br>/.test(prose.match(/<p class="scene-body[^"]*">([\s\S]*?)<\/p>/)[1]), 'a single-line body gets no break');
console.log('v516 ok');
