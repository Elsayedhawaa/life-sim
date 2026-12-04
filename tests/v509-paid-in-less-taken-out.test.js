import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const v = await import('../src/ui/companyConstructionView.js');
/* v509 - THE OWNER'S STAKE LINE SAYS WHAT THE FIGURE IS: money paid in, less money taken out. Labelled fixture: Egypt 1997. */
const S = sc.createNewLifeState({ country: 'egy', seed: 509 }); sc.ensureExtendedState(S);
S.year = 1997; S.month = 4; S.player.age = 26; S.money.cash = 882425;
const b = be.createBusiness(S, 'enterprise_construction', 'Fixture Construction', { mode: 'full_time' }).biz;
b.enterprise.stage = 'trading';
const html = v.renderSiteTabHtml(S, b);
assert.ok(html.includes('Paid in, less taken out'), 'the stake line carries its true label');
assert.ok(!html.includes('Your capital in it'), 'the old label is gone');
console.log('v509 ok');
