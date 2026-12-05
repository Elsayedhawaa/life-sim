import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js'); const bs = await import('../src/ui/businessScreens.js');
/* v222: one word, one meaning. The combined figure (wages plus benefits) is "Payroll"; the breakdown rows on the Overview stay "Wages charged last month" and "Benefits". The launch card's month preview prints the combined figure, so it says Payroll. */
const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); sc.ensureExtendedState(S);
S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 9e7;
const html = bs.renderLaunchScreen(S, be.findVentureRow(S, 'cafe'), { bizLaunchDistrict_cafe: 'Heliopolis' });
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(text, /Payroll\s+\d+ on the payroll\s+[\d,]+ EGP/, 'the month preview row is Payroll');
assert.ok(!/(^|\s)Wages\s+\d+ on the payroll/.test(text), 'no preview row still says Wages for the combined figure');
assert.ok(/Payroll below is all/.test(text), 'the hiring note points at the Payroll row: ' + (text.match(/Hiring the team[^.]*\.[^.]*\./) || [''])[0]);
/* v676cw - THE ROW IS PINNED BY ITS RELATIONSHIPS, NOT BY ITS SENTENCE: a Payroll row exists, it says how many people that money
   pays, and its figure is what the month charged the roster. The sentence may be rewritten; those three facts may not move. */
const { businessCostLines } = await import('../src/systems/businessCostLines.js');
const q = bs.launchPreviewMonth(S, 'cafe', 'Heliopolis', { mode: 'full_time', runBy: 'self' });
const roster = Math.round(businessCostLines(q.pl).find(l => l.id === 'wages').amount);
const row = text.match(/Payroll\s+(\d+) on the payroll\s+([\d,]+) EGP/);
assert.ok(row, 'a Payroll row names how many people it pays: ' + (text.match(/Payroll[^|]{0,60}/) || [''])[0]);
assert.ok(Number(row[1]) > 0, 'the headcount is a real count, not a zero');
assert.equal(Number(row[2].replace(/,/g, '')), roster, 'and its figure is what the month charged the roster (' + row[2] + ' against ' + roster + ')');
console.log('Passed v222 payroll label');
