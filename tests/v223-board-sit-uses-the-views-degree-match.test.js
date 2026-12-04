// v223: a board the Education tab offers is a board sitting accepts. CFA/CPA needs "business"; a player holding business_finance
// is shown the button and used to be refused after the click ("Requires a completed ... degree").
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { sitExamOrLicensingBoard } = await import('../src/systems/completeLifeSystems.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const { holdsDegree } = await import('../src/systems/qualifications.js');
const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S); S.year = 2010; S.month = 5; S.player.age = 40; S.money.cash = 50000000; S.player.vitals.smarts = 100;
S.education.degrees = ['business_finance'];
assert.ok(holdsDegree(S, 'business'), 'the view treats business_finance as business');
const offered = /data-action="sit-exam" data-kind="board" data-id="lic_cfa_cpa"/.test(renderEducationTabHtml(S, {}));
assert.ok(offered, 'the tab offers the CFA/CPA button');
const before = S.money.cash;
const r = sitExamOrLicensingBoard(S, 'board', 'lic_cfa_cpa');
assert.ok(!/Requires a completed/.test(r.msg || ''), 'sitting is not refused for the degree: ' + r.msg);
assert.ok(S.money.cash < before, 'the fee was charged, so the sitting happened');
const T = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(T); T.year = 2010; T.month = 5; T.player.age = 40; T.money.cash = 50000000; T.education.degrees = ['law'];
assert.match(sitExamOrLicensingBoard(T, 'board', 'lic_cfa_cpa').msg, /Requires a completed/, 'a player without the degree is still refused');
console.log('v223 board sit uses the views degree match - OK');
