// v223: a degree prints once on the Education tab, under the one name degreeProgramFor gives it; and the Military card never says
// "deferred student" about a graduate (the same studentDefermentLapsed question the education tick and the marriage list ask).
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const { degreeProgramFor } = await import('../src/data/degreePrograms.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 27;
S.education.stage = 'completed'; S.education.degrees = ['business']; S.education.degreeCountries = { business: 'gbr' };
S.legal.military.applicable = true; S.legal.military.status = 'deferred_student';
const text = renderEducationTabHtml(S, {}).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const name = degreeProgramFor('egy', 'business').label;
assert.equal(text.split(name).length - 1, 1, `the degree name prints once: ${name}`);
assert.ok(!/Finance, Accounting & Business/.test(text), 'the catalog wording is gone');
assert.ok(!/deferred student/.test(text), 'no deferred-student status for a graduate');
assert.ok(/student deferment ended with your degree/.test(text), 'the card says the deferment ended');
S.education.degrees = []; S.education.stage = 'university'; S.player.age = 20;
assert.ok(/Status: deferred student/.test(renderEducationTabHtml(S, {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')), 'a student keeps the deferred-student status');
console.log('v223 degree once one name - OK');
