// The plan screen opens for a business he already runs as well as for one he has not opened. On the first it said "To open ... paid
// when it opens" over a choice of districts, which is the plan for a shop that is already trading: the frame told the player about a
// state they are not in. A record that has settled a month now says what it did last month and where it trades, and the opening
// choices and opening notes are not printed over it.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const B = await import('../src/ui/businessScreens.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const S = openSave();
const traded = S.career.businesses.find(b => b.id === 'biz_591');
assert.ok(traded && traded.lastPL, 'the fixture holds a business that has traded');
const html = B.renderBusinessPlanScreen(S, traded);
const text = flat(html);
assert.ok(!/To open/.test(text), 'a running business does not offer to open itself: ' + text.slice(0, 300));
/* v786e - the word follows the record against the calendar (the fixture clock is May 1998, so the May record is this month; it used to be called last month) */
const idx = traded.lastPL.year * 12 + traded.lastPL.month, now = S.year * 12 + S.month;
const tense = idx === now ? 'This month' : idx === now - 1 ? 'Last month' : 'Last settled month';
assert.ok(text.includes(tense + ', May 1998'), 'the top of its screen says which month it did: ' + tense);
assert.match(text, /Trading · /, 'and that it is trading, where');
assert.ok(!/First month's rent|Hiring the team|First stock/.test(text), 'no opening costs are named over a business that is open');
assert.ok(!/Where it trades/.test(text), 'and no district is offered for a door it has already taken');
const hero = (html.match(new RegExp(tense + ', May 1998</span><strong>([^<]*)')) || [])[1];
const total = (html.match(/A month<\/span><span class="bd-row-value">([^<]*)/) || [])[1];
const n = t => Number(String(t).replace(/[^\d−-]/g, '').replace('−', '-'));
assert.equal(n(hero), n(total), 'the headline is the month the table settles: ' + hero + ' against ' + total);

// a business he has not opened still reads as a plan
const fresh = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
ensureExtendedState(fresh); fresh.year = 2025; fresh.month = 3; fresh.player.age = 35; fresh.money.cash = 9e8;
const planText = flat(B.renderLaunchScreen(fresh, be.findVentureRow(fresh, 'cafe'), {}));
assert.match(planText, /To open/, 'a business he has not opened still says what opening costs');
assert.match(planText, /Where it trades/, 'and still offers the districts');
console.log('PASS v676cr-a-running-business-plan-says-so');
