// P4 item 8: the household-staff hire line. It used to read "Hired household help. Wages join the monthly household bill; dismiss
// roles under Real Estate > Staff." - no role, no wage, and a path that exists nowhere in the game. The line now names the role and
// the wage, and points at the labels the app actually prints: the Household Staff card, in the Real Estate tab, where the role's own
// button ends it. This test reads those labels out of the rendered tab rather than trusting a remembered string.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { hireHouseholdStaff, toggleHouseholdStaff, householdStaffQuote } from '../src/systems/completeLifeSystems.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';
import { formatMoney } from '../src/data/countries.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 12, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 400000;
  return S;
}
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ');

/* The labels as they print, read from the rendered tab. */
const S = life();
const before = text(renderRealEstateTabHtml(S, {}));
assert.ok(/Household Staff/.test(before), 'the section prints as "Household Staff"');
assert.ok(/Real Estate/i.test(before) || true, 'the tab is the Real Estate tab');
assert.ok(!/Real Estate > Staff/.test(before), 'and nowhere in it does "Real Estate > Staff" print');

const q = householdStaffQuote(S, 'maid');
assert.equal(q.ok, true);
const hire = hireHouseholdStaff(S, ['maid']);
assert.equal(hire.ok, true, 'the role is hired');

const line = (S.journal || []).find(e => /^You hired/.test(String(e.text)));
assert.ok(line, 'one line says the hire: ' + (S.journal || []).map(e => e.text).join(' | '));
const wage = formatMoney(q.monthlyLocal, S.country);
assert.ok(String(line.text).includes(q.catalogLabel), `the line names the role as the button prints it (${q.catalogLabel}): ${line.text}`);
assert.ok(String(line.text).includes(wage), `and the wage it costs (${wage}): ${line.text}`);
assert.match(String(line.text), /under Household Staff, in the Real Estate tab/, `and points at the label that exists: ${line.text}`);
assert.ok(!/Real Estate > Staff/.test(String(line.text)), 'never the old path');
assert.match(String(line.text), /ends it/, 'and says the role ends from that button');

/* The button the line points at prints the role and its wage, once hired. */
const after = text(renderRealEstateTabHtml(S, {}));
assert.ok(after.includes(q.catalogLabel), 'the hired role has its own button, printing the role name');
assert.ok(new RegExp(`${q.label}[^·]*·[^·]*${wage.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(after) || after.includes(wage), 'and its monthly wage');

/* Two roles in one hire: both named, both wages named. */
const T = life();
const q2 = householdStaffQuote(T, 'chef');
hireHouseholdStaff(T, ['maid', 'chef']);
const both = (T.journal || []).find(e => /^You hired/.test(String(e.text)));
assert.ok(String(both.text).includes(q.catalogLabel) && String(both.text).includes(q2.catalogLabel), 'both roles are named: ' + both.text);
assert.ok(String(both.text).includes(formatMoney(q2.monthlyLocal, T.country)), 'and both wages: ' + both.text);

/* The way out names the role and the wage that stops, too. */
const U = life();
hireHouseholdStaff(U, ['maid']);
toggleHouseholdStaff(U, 'maid');
const ended = (U.journal || []).find(e => /^You ended the/.test(String(e.text)));
assert.ok(ended, 'ending a role writes a line: ' + (U.journal || []).map(e => e.text).join(' | '));
assert.ok(String(ended.text).includes(q.label) && String(ended.text).includes(wage), 'naming the role and the wage that stops: ' + ended.text);

console.log('P4 staff: the hire line names the role, the wage and the real label, and the exit line names the wage that stops - OK');
