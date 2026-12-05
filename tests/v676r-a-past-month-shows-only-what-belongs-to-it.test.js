/* v676r: under a past month the Finance tab keeps the select and the held statement, and hides what is about now: the live
   businesses line, the living standard and its caption, the support controls. Under the latest month nothing changes. */
import assert from 'node:assert/strict';
import { gl, openSave, closeScene } from './fixtures/v676o-his-save.mjs';
const views = await import('../src/ui/views.js');
const S = openSave(); for (let i = 0; i < 3; i++) { gl.advanceSingleTurn(S); closeScene(S); }
const live = ['Businesses last month', 'Lifestyle Standard', 'data-action="set-lifestyle"', 'data-action="set-remit"', "the statement above shows last month's settled numbers", 'Monthly support you send your parents'];
const latest = views.renderFinanceTabHtml(S, { finSub: 'cashflow' });
/* the support row prints only when his parents need it, which they do not on this save */
for (const m of live.filter(x => !/set-remit|Monthly support/.test(x))) assert.ok(latest.toLowerCase().includes(m.toLowerCase()), `the latest month still shows: ${m}`);
const past = views.renderFinanceTabHtml(S, { finSub: 'cashflow', stmtMonth: '6/1998' });
for (const m of live) assert.ok(!past.toLowerCase().includes(m.toLowerCase()), `a past month hides: ${m}`);
assert.ok(past.includes('data-filter="stmtMonth"'), 'the select stays so he can get back');
assert.ok(past.includes('<span class="figs">6/1998</span>') && !past.includes('Net worth, all of it'), 'the held statement, without the live net worth block');
/* a month no longer held falls back to the latest, controls and all */
const gone = views.renderFinanceTabHtml(S, { finSub: 'cashflow', stmtMonth: '3/1990' });
assert.equal(gone, latest, 'an unheld month is the latest');
console.log('v676r a past month shows only what belongs to it: ok');
