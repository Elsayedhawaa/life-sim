// The Start desk is a venture list: each row prints the venture, its sector, what it costs to start, and either a first-month profit or the degree it needs.
// The earlier card design (a "Startup capital" line, a scenario check, an assumptions panel, "profit is unknown" text) was replaced by this list, so those strings are gone and must not come back as bare predictions.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 4242, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' }); ensureExtendedState(S);
S.player.age = 34; S.year = 2024; S.month = 6; S.money.cash = 2000000;
const h = renderWorkTabHtml(S, { workSub: 'ventures', bizDesk: 'start' });
const text = h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
assert.match(text, /Specialty Café & Bakery Food [\d,]+ EGP [+−][\d,]+ EGP first month/, 'a shop row: name, sector, cost to start, first-month profit');
assert.match(text, /Software & Digital Consultancy Tech [\d,]+ EGP Needs a Computer Science degree\./, 'a row the player cannot open yet names the degree and prints no profit');
assert.match(text, /Pharmacy Health [\d,]+ EGP Needs a Pharmacy degree\./);
assert.ok(!/Est\. loss|Est\. profit|Scenario check|Assumptions and costs/.test(text), 'no bare prediction wording on the list');
console.log('start-desk-wording OK');
