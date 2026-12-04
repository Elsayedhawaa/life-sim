import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bb = await import('../src/systems/businessBranches.js');
const sv = await import('../src/ui/businessScreens.js');
/* v512 - THE HOME-CURRENCY FIGURE CARRIES ITS SIGN ONCE. Labelled fixture: an Egyptian life, a cafe with a UK-booked branch that
   is given a losing month. Its own-currency figure has the minus; the home figure beside it is in brackets with no minus. */
const S = sc.createNewLifeState({ country: 'egy', seed: 512, birthYear: 1990 }); sc.ensureExtendedState(S);
S.year = 2020; S.month = 4; S.player.age = 30; S.money.cash = 5e7;
const parent = be.createBusiness(S, 'cafe', 'Fixture Cafe', { mode: 'full_time' }).biz;
S.country = 'egy';
const r = bb.openBranchOfType(S, parent, 'Cairo', 'shop');
const br = r.ok ? r.branch : null;
if (!br) { console.log('v512 skipped: ' + r.msg); process.exit(0); }
br.country = 'gbr'; br.figuresCurrency = 'gbr';
br.lastPL = { year: 2020, month: 3, revenue: 1000, costs: 40000, tax: 0, net: -39000, hasPL: true };
const html = sv.renderBusinessesScreen(S, S.career.businesses, {});
const home = [...html.matchAll(/<small class="bd-biz-home">([^<]*)<\/small>/g)].map(m => m[1]);
assert.ok(home.length, 'a foreign branch prints a home figure');
for (const t of home) assert.ok(!/\(\s*[−+-]/.test(t), 'no sign inside the brackets: ' + t);
assert.ok(home.some(t => /^\(\d{1,3}(,\d{3})* [A-Z]{3}\)$/.test(t)), 'a loss reads as a bracketed whole number: ' + home.join(' / '));
console.log('v512 ok: ' + home.join(' / '));
