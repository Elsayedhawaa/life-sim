// w452: People rows carding. Each person is their own card on the page canvas, never a card inside another card.
// The wrapper used to be one big elevated card, so the person cards were nested and the list read as flat rows.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');

/* Walk only div and section tags: every other tag (svg, path, span, button) is irrelevant to card nesting,
   and svg children are not reliably self-closed, so tracking them would corrupt the stack. */
function walkBlocks(html) {
  const re = /<(\/?)(div|section)\b([^>]*)>/g;
  const stack = [];
  const blocks = [];
  let m;
  while ((m = re.exec(html))) {
    const closing = m[1] === '/';
    const tag = m[2];
    const cls = (m[3].match(/class="([^"]*)"/) || [])[1] || '';
    if (closing) {
      let found = -1;
      for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === tag) { found = i; break; }
      assert.notEqual(found, -1, `stray </${tag}> in the People tab`);
      stack.length = found;
    } else {
      blocks.push({ tag, cls, ancestors: stack.map(s => s.cls) });
      stack.push({ tag, cls });
    }
  }
  return { blocks, unclosed: stack };
}

const CASES = [['usa', 30, 'Owen'], ['egy', 34, 'Walid'], ['deu', 32, 'Lena'], ['jpn', 27, 'Haruto'], ['gbr', 41, 'Oliver']];
let peopleChecked = 0;
for (const [country, age, name] of CASES) {
  const S = createNewLifeState({ country, seed: 9, birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = age; S.year = 2026; S.player.name = name;
  const html = renderPeopleTabHtml(S, {});
  const { blocks, unclosed } = walkBlocks(html);
  assert.deepEqual(unclosed, [], `${country}: unclosed block tags in the People tab`);
  /* the section that holds the rows */
  const life = blocks.filter(b => b.cls.split(/\s+/).includes('people-life'));
  assert.equal(life.length, 1, `${country}: expected one people-life section, got ${life.length}`);
  /* every person card sits in that section and in no other card */
  const cards = blocks.filter(b => b.cls.split(/\s+/).includes('npc-card'));
  assert.ok(cards.length > 0, `${country}: no person cards rendered`);
  for (const c of cards) {
    const inLife = c.ancestors.some(a => a.split(/\s+/).includes('people-life'));
    assert.ok(inLife, `${country}: a person card is outside the people-life section`);
    const cardAncestor = c.ancestors.find(a => a.split(/\s+/).includes('card'));
    assert.equal(cardAncestor, undefined, `${country}: a person card is nested inside another card ("${cardAncestor}")`);
    const elevatedAncestor = c.ancestors.find(a => a.split(/\s+/).includes('card-elevated'));
    assert.equal(elevatedAncestor, undefined, `${country}: a person card is nested inside an elevated card`);
  }
  peopleChecked += cards.length;
  /* the heading counts exactly the people the tab drew a card for */
  const heading = html.match(/People in Your Life \((\d+)\)/);
  assert.ok(heading, `${country}: no People in Your Life heading`);
  assert.equal(Number(heading[1]), cards.length, `${country}: heading says ${heading[1]} people, ${cards.length} cards drawn`);
  assert.ok(cards.length >= 2, `${country}: only ${cards.length} person cards`);
  /* the dropped empty placeholder span stays dropped */
  assert.ok(!/<span class="muted"><\/span>/.test(html), `${country}: empty muted placeholder is back in the People heading`);
}
assert.ok(peopleChecked >= 8, `only ${peopleChecked} person cards checked`);
console.log(`w452 people rows: ok (${peopleChecked} person cards over ${CASES.length} countries)`);
