// The father's card quotes the pension share and the pledge share from one constant, so the sentence and the figure cannot part.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const s = createNewLifeState({ country: 'egy', seed: 11, birthYear: 1995, gender: 'male' }); ensureExtendedState(s); s.player.age = 35; s.year = 2030; s.month = 3;
const f = s.people[s.relations.fatherId]; f.alive = true; f.age = 59; f.residenceCountry = s.country; f.career = { ...(f.career || {}), title: 'Department Manager', monthlyIncomeNative: 6019, savingsLocal: 1000 }; delete f.career.retiredYear; delete f.career.retirementSupport;
const text = renderPeopleTabHtml(s, {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const m = /The pension would pay (\d+)%; you can pledge the other (\d+)%, ([\d,]+) [A-Z]{3}\/month/.exec(text);
assert.ok(m, 'the pledge sentence is on the card: ' + text.slice(text.indexOf('Still working') - 40, text.indexOf('Still working') + 300));
const [pension, pledge, figure] = [Number(m[1]), Number(m[2]), Number(m[3].replace(/,/g, ''))];
assert.equal(pension + pledge, 100, 'the two shares make the whole salary');
assert.equal(figure, Math.round(6019 * pledge / 100), 'the figure is the stated share of the salary');
console.log('PASS v222-pledge-sentence-agrees');
