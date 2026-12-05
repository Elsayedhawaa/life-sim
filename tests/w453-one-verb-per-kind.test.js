// w453: one verb per kind on a person card. The card used to offer two button systems at once, so a player
// saw "Visit & Talk" beside "Visit", "Gift" beside "Give a Gift" and "Ask for Financial Help" beside
// "Ask for Help". Each kind of act now has exactly one button, and the five Circle verbs are all still there.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');

/* Which kind of act a button performs. npc-interact carries its kind in data-kind; the Circle verbs are
   their own actions. Two buttons of the same kind on one card is the defect this guards. */
const INTERACT_KIND = {
  talk_visit: 'visit', gift: 'gift', ask_for_help: 'ask', family_meal: 'meal',
  financial_support: 'support', wasta_referral: 'wasta', mentor_child: 'mentor', reconcile: 'apologize',
};
const ACTION_KIND = { 'npc-visit': 'visit', 'npc-call': 'call', 'npc-gift': 'gift', 'npc-ask-help': 'ask', 'npc-talk': 'conversation' };

function buttonsOf(cardHtml) {
  const out = [];
  const re = /<button[^>]*data-action="([^"]+)"([^>]*)>/g;
  let m;
  while ((m = re.exec(cardHtml))) {
    const action = m[1];
    const kind = (m[2].match(/data-kind="([^"]+)"/) || [])[1] || '';
    const label = (cardHtml.slice(m.index).match(/>([^<]{1,60})</) || [])[1] || '';
    const family = action === 'npc-interact' ? INTERACT_KIND[kind] : ACTION_KIND[action];
    if (family) out.push({ action, kind, family, label: label.trim() });
  }
  return out;
}

const CASES = [['usa', 30], ['egy', 34], ['deu', 32], ['jpn', 27], ['gbr', 41], ['usa', 17]];
const seen = new Set();
let cardsChecked = 0;
for (const [country, age] of CASES) {
  const S = createNewLifeState({ country, seed: 11, birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = age; S.year = 2026;
  /* funded, so the gift, visit and ask verbs are offered as buttons rather than as "you cannot afford it" pills */
  S.money.cash = Math.max(Number(S.money.cash) || 0, 500000);
  const html = renderPeopleTabHtml(S, {});
  /* test updated for the card's id anchor, not a fault fixed: the card opens `<div class="npc-card" id="person-...">` now, so splitting on the bare tag found no cards. */
  const cards = html.split(/<div class="npc-card"[^>]*>/).slice(1);
  assert.ok(cards.length > 0, `${country} ${age}: no person cards`);
  for (const card of cards) {
    cardsChecked++;
    const btns = buttonsOf(card);
    const byFamily = new Map();
    for (const b of btns) {
      if (!byFamily.has(b.family)) byFamily.set(b.family, []);
      byFamily.get(b.family).push(b.label);
    }
    for (const [family, labels] of byFamily) {
      assert.equal(labels.length, 1, `${country} ${age}: two "${family}" verbs on one card (${labels.join(' | ')})`);
      seen.add(family);
    }
  }
  /* the three duplicate buttons are gone by name too, so a re-added twin cannot hide behind a new label */
  assert.ok(!/data-kind="talk_visit"/.test(html), `${country} ${age}: "Visit & Talk" twin is back`);
  assert.ok(!/data-kind="gift"/.test(html), `${country} ${age}: instant "Gift" twin is back`);
  assert.ok(!/data-kind="ask_for_help"/.test(html), `${country} ${age}: instant "Ask for Financial Help" twin is back`);
}
/* nothing was lost: the five Circle verbs and the two kept npc-interact kinds still reach the screen */
for (const family of ['call', 'visit', 'gift', 'ask', 'conversation', 'support', 'meal']) {
  assert.ok(seen.has(family), `no "${family}" verb was offered anywhere across ${CASES.length} saves`);
}
console.log(`w453 one verb per kind: ok (${cardsChecked} person cards, ${seen.size} kinds)`);
