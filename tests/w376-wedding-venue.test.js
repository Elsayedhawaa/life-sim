// v376: the wedding venue card shows the price the tap actually charges.
// Before this, each venue was a bare primary button reading "Label (~64,865 EGP)"
// and that number was venue + prompt Mahr only — the Gehaz home setup the same
// tap charges was missing. weddingCostQuote() is now the single source: the
// cards render its parts and celebrateWedding() charges the same parts, so the
// screen and the ledger cannot drift apart.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { introducePartnerProspect, proposeEngagement, celebrateWedding, weddingCostQuote } from '../src/systems/marriageFamilyEngine.js';
import { rentHousingUnit } from '../src/systems/economyEngine.js';
import { getHousingFor } from '../src/data/institutions.js';

const S = createNewLifeState({ seed: 5150, country: 'egy', birthYear: 1998, gender: 'm' });
ensureExtendedState(S); S.prefs.hardLifeEvents = false; /* v392: this test is about weddings, so the street-crime events (whose choices move cash) stay out of its simulated years */ S.prefs.hardLifeEvents = false; /* v392: this test is about weddings, so the street-crime events (whose choices move cash) stay out of its simulated years */
S.pacing = 'monthly';

let guard = 0;
while (S.player.age < 28 && guard < 900 && !S.gameOver) {
  if (S.activeScene) resolveActiveSceneChoice(S, 0); else advanceSingleTurn(S);
  guard++;
}

// Independent marital housing is a real prerequisite in Egypt, so rent one the
// way the game rents one.
const cheapest = [...getHousingFor(S.country, S.year)].sort((a, b) => a.monthlyRent2026 - b.monthlyRent2026);
let rented = false;
for (const item of cheapest.slice(0, 6)) { if (rentHousingUnit(S, item.id).ok) { rented = true; break; } }
assert.ok(rented, 'the fixture could rent a home');

assert.ok(introducePartnerProspect(S, 'family_intro').ok, 'met a prospect');
assert.ok(proposeEngagement(S, 'modest', true).ok, 'got engaged');

const quote = weddingCostQuote(S, 'family_home');
assert.ok(quote, 'the engaged state has a wedding quote');

// 1. The quote's total is the sum of the parts it prints.
assert.equal(
  quote.totalDue,
  quote.venueCost + quote.mahrPromptDue + quote.furnishCost,
  'total = venue + prompt Mahr + Gehaz setup'
);
assert.ok(quote.mahrPromptDue > 0 && quote.furnishCost > 0, 'this fixture charges all three parts');

// 2. Every venue card carries its own total, and the parts still add up.
for (const v of quote.venues) {
  assert.equal(v.totalDue, v.venueCost + quote.mahrPromptDue + quote.furnishCost, `venue ${v.id} total is its parts`);
  assert.equal(v.cashNeeded, Math.max(0, v.totalDue - v.familyShare), `venue ${v.id} cash need is total minus family share`);
}

// 3. What celebrateWedding() charges is exactly those parts, on their own
//    ledger lines — read the ledger, not the net cash, because the Noqta
//    gift envelopes also land in the wallet on the same turn.
let turns = 0;
while (S.money.cash < 95000 && S.player.age < 40 && turns < 240 && !S.gameOver) {
  if (S.activeScene) resolveActiveSceneChoice(S, 0); else advanceSingleTurn(S);
  turns++;
}
assert.ok(S.money.cash >= 95000, 'the fixture could save up for the ceremony');
// Prices are era-indexed, so the quote is re-taken on the month of the
// ceremony — that is the number the tap must match.
const due = weddingCostQuote(S, 'family_home');
assert.ok(S.money.cash >= due.cashNeeded, 'the saved cash covers the ceremony');
const venue = due.venue;
const res = celebrateWedding(S, venue.id);
assert.ok(res.ok, 'the wedding went through: ' + res.msg);

const line = (prefix) => (S.ledger || []).filter(e => typeof e.label === 'string' && e.label.startsWith(prefix)).pop();
const venueLine = line('Wedding venue: ');
assert.ok(venueLine, 'the venue was charged on its own ledger line');
assert.equal(-venueLine.delta, Math.round(due.venueCost), 'venue line charges the quoted venue cost');
if (due.mahrPromptDue > 0) {
  const mahrLine = line('Prompt Mahr paid to ');
  assert.ok(mahrLine, 'the prompt Mahr was charged on its own line');
  assert.equal(-mahrLine.delta, Math.round(due.mahrPromptDue), 'mahr line charges the quoted prompt Mahr');
}
if (due.furnishCost > 0) {
  const gehazLine = line('Marital home setup (Gehaz)');
  assert.ok(gehazLine, 'the Gehaz setup was charged on its own line');
  assert.equal(-gehazLine.delta, Math.round(due.furnishCost), 'Gehaz line charges the quoted setup');
}

// 4. The cards replaced the bare buttons, and no venue claims to be primary.
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.ok(/class="wed-venue" data-action="celebrate-wedding"/.test(views), 'venues render as cards');
assert.ok(!/btn-primary btn-sm" data-action="celebrate-wedding"/.test(views), 'no venue is styled as the recommended button');
assert.ok(/weddingCostQuote\(S\)\.venues\.map/.test(views), 'the cards read their numbers from the quote');
assert.ok(/wed-venue-parts/.test(views), 'each card itemises the parts of its total');
const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.wed-venue \{/.test(css), 'the card has its own styles');
assert.ok(!/\.prestige/.test(views), 'venue prestige is not printed anywhere (no engine code reads it)');

console.log('w376 ok');
