import assert from 'node:assert/strict';
/* v525 - A STARTUP'S UNPAID BILLS ARE DRAWN WHENEVER THEY ARE OWED. The money tab printed "X of its bills are unpaid so far" only inside
   the no-runway warning, so a month that made money, or a reserve that covered a month, removed the sentence while t.arrears was still
   owed. It now reads t.arrears on its own. Three states: losing with no reserve (the warning, sentence once), profitable with arrears
   (sentence, no warning), profitable with none (no sentence). */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const bs = await import('../src/ui/businessScreens.js');
const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
const r = ce.launchSmallBusiness(S, 'tech_founder', '', { mode: 'full_time', runBy: 'self' });
assert.ok(r.ok, r.msg);
const biz = S.career.businesses[0];
const text = () => bs.renderBusinessWorkspace(S, biz, 'money').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const sentence = /[\d,]+ EGP of its bills are unpaid so far/g;
biz.lastPL = { ...(biz.lastPL || {}), net: 50000, year: 2025, month: 3 };
biz.tech.reserve = 900000; biz.tech.arrears = 0; biz.fundingStage = 0;
assert.equal((text().match(sentence) || []).length, 0, 'no arrears, no sentence');
biz.tech.arrears = 12112;
const good = text();
assert.equal((good.match(sentence) || []).length, 1, 'a good month with arrears still owed prints the debt: ' + good.slice(0, 300));
assert.ok(good.includes('12,112 EGP of its bills are unpaid so far'));
assert.ok(!/does not cover a month|No runway left/.test(good), 'and no warning');
biz.lastPL.net = -300000; biz.tech.reserve = 0;
const bad = text();
assert.equal((bad.match(sentence) || []).length, 1, 'the warning prints the debt once, not twice');
assert.match(bad, /Fund it/);
console.log('v525 ok');
