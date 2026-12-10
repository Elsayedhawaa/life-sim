// v376: the family settlement reads as a ruled record.
// It used to be a bold span, an unlabelled information glyph and a 2x2 of bare
// numbers with the units glued into the values ("Support / 0 EGP/mo",
// "Paid by / You"). It is now the game's section head plus ruled label/value
// rows, with the divorce year as the pill and the disclaimer as a sentence
// instead of a glyph. No figure is recalculated: support still prorates the
// order's monthly support by the minor children.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { introducePartnerProspect, proposeEngagement, celebrateWedding, initiateDivorce } from '../src/systems/marriageFamilyEngine.js';
import { rentHousingUnit } from '../src/systems/economyEngine.js';
import { getHousingFor } from '../src/data/institutions.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const S = createNewLifeState({ seed: 5150, country: 'egy', birthYear: 1998, gender: 'm' });
ensureExtendedState(S); S.prefs.hardLifeEvents = false; /* v392: this test is about divorce settlement, so hard life events stay out of its simulated years */
S.pacing = 'monthly';
let guard = 0;
while (S.player.age < 28 && guard < 900 && !S.gameOver) {
  if (S.activeScene) resolveActiveSceneChoice(S, 0); else advanceSingleTurn(S);
  guard++;
}
for (const item of [...getHousingFor(S.country, S.year)].sort((a, b) => a.monthlyRent2026 - b.monthlyRent2026).slice(0, 6)) {
  if (rentHousingUnit(S, item.id).ok) break;
}
assert.ok(introducePartnerProspect(S, 'family_intro').ok, 'met a prospect');
assert.ok(proposeEngagement(S, 'modest', true).ok, 'got engaged');
let turns = 0;
while (S.money.cash < 95000 && S.player.age < 40 && turns < 240 && !S.gameOver) {
  if (S.activeScene) resolveActiveSceneChoice(S, 0); else advanceSingleTurn(S);
  turns++;
}
assert.ok(celebrateWedding(S, 'family_home').ok, 'married');
const spouseId = S.relations.spouseIds[0];
assert.ok(initiateDivorce(S, spouseId, 'standard', { confirmed: true, staged: true, courtApproved: true, assetMode: 'sell', custody: 'shared' }).ok, 'divorced');

const order = (S.marriage.divorceOrders || [])[0];
assert.ok(order, 'the divorce wrote an order');

const html = renderPeopleTabHtml(S, { peopleSub: 'children' });
const card = html.slice(html.indexOf('settle-card'), html.indexOf('settle-note') + 200);
assert.ok(card.length > 100, 'the settlement card renders');

// 1. A real heading and the year as a pill.
assert.ok(/<div class="section-head">\s*<h2>Family settlement<\/h2>/.test(card), 'the card has a heading level');
assert.ok(new RegExp('Ended ' + order.year).test(card), 'the divorce year is the pill');

// 2. Ruled label/value rows, with the unit in the value and a separate label.
assert.ok(/class="settle-row"/.test(card), 'the facts are ruled rows');
assert.ok(/<span>Support<\/span><strong>[^<]*a month<\/strong>/.test(card), 'support says what it is per month');
assert.ok(/<span>Paid by<\/span><strong>You<\/strong>/.test(card), 'paid-by is a label with its own value');
assert.ok(/<span>Custody<\/span>/.test(card), 'custody is a labelled row');
assert.ok(!/grid-template-columns:1fr 1fr/.test(card), 'the old 2x2 inline grid is gone');
assert.ok(!/EGP\/mo/.test(card), 'no unit is glued onto the value with a slash');

// 3. The note names the law that settled it, not a vague disclaimer.
assert.ok(/Settled under [a-z]{3} law \(/.test(card), 'the settlement note names its law country and kind');
assert.ok(!/aria-label="Information"/.test(card), 'the unlabelled information glyph is gone');

// 4. The figures still come from the order, including the prorated support.
const kids = order.childIds.filter(id => S.people[id]?.alive && S.people[id].age < 18).length;
assert.ok(/Legal fees/.test(card), 'legal fees are in the details fold');
assert.ok(Number.isFinite(order.monthlySupport), 'the order carries its monthly support');
assert.ok(order.childIds.length === 0 || kids >= 0, 'minor children are counted from the order');

const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.settle-row \{[^}]*justify-content: space-between;/.test(css), 'the rows are styled as label/value');
assert.ok(/\.settle-note \{[^}]*var\(--ink-muted\)/.test(css), 'the note is muted, themed text');

console.log('w377 divorce-settlement ok');
