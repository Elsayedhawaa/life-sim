// Audit item 2: "Find a home" led to the purchase market while rentals
// satisfy the wedding home rule. The engagement panel now leads with the
// cheapest rental, deep-links the open Rental leases fold, and buying is
// the secondary button. Extracted from audit E 0341a3a3 rentals hunks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');

const s = createNewLifeState({ country: 'egy', seed: 77, birthYear: 1996 });
ensureExtendedState(s);
s.player.age = 27; s.year = 2026; s.money.cash = 719588;
const proto = Object.values(s.people).find(p => p && p.role === 'mother');
const id = 'npc_partner_test';
s.people[id] = { ...JSON.parse(JSON.stringify(proto)), id, role: 'stranger', firstName: 'Malak', fullName: 'Malak Test', alive: true, age: 26, maritalStatus: 'engaged' };
s.relations.partnerId = id;
s.marriage.engagement = { partnerId: id, year: s.year, tier: 'standard' };
s.housing.mode = 'parents';

const panel = v.renderPeopleTabHtml(s, { peopleSub: 'marriage' });
assert.ok(panel.includes('Renting satisfies the wedding home rule; you do not have to buy.'),
  'renting named as satisfying the gate');
assert.ok(/data-tab="realestate" data-sub="myhome" data-panel="home-rentals">Rent a home first · cheapest [\d,]+ EGP\/mo</.test(panel),
  'primary button deep-links the open rental fold with cheapest rent');
assert.ok(panel.includes('data-sub="compounds">Buy instead'), 'purchase is secondary');
assert.ok(!panel.includes('>Find a home</button>'), 'old wrong-destination button gone');

const re = v.renderRealEstateTabHtml(s, { reSub: 'myhome' });
assert.ok(re.includes('data-panel="home-rentals"') && re.includes('Rental leases'),
  'destination fold exists on My home');
assert.ok(re.includes('Sign Lease'), 'rentals signable at destination');

/* The deep link opens the named fold: switch-tab records data-panel and
   renderApp opens and scrolls to it. */
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.ok(main.includes('if (btn.dataset.panel) uiState.pendingPanel = btn.dataset.panel;'),
  'switch-tab records the named fold');
assert.ok(main.includes('details[data-panel="${uiState.pendingPanel}"]'),
  'renderApp opens the named fold');

console.log('audit find-home rentals - OK');
