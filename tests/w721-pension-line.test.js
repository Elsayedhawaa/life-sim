// v721 - the "Next pension" line prints the pension he is actually paid.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v)=>store.set(k,String(v)), removeItem: k=>store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const V = await import('../src/ui/views.js');
const S = createNewLifeState({ seed: 4242, country: 'egy', birthYear: 1991, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2061; S.month = 6; S.player.age = 70;
S.career.retired = true; S.career.employed = false; S.career.job = null;
S.career.retirementCountry = 'egy';
S.career.monthlyPension = 4200;
S.career.statePensionMonthly = 3600;
S.career.pensionIndexedYear = 2056;
const text = String(V.renderWorkTabHtml ? V.renderWorkTabHtml(S) : '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const line = (text.match(/Next pension:[^|]{0,120}/) || [''])[0];
assert.ok(/Next pension:\s*4,200/.test(line), 'the line prints the pension he is paid, 4,200: got ' + line);
assert.ok(/600/.test(line), 'the state part is named in words when it differs: got ' + line);
console.log('v721 pension line: all checks passed');
