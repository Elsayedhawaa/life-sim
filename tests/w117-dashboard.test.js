import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

/* W117 — life-at-a-glance dashboard header + decision slot. */

const S = createNewLifeState({ seed: 777, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);

/* Child life: no work/visa/licence items; card present with chapter + beat. */
let html = renderLifeTabHtml(S);
assert.ok(html.includes('glance-card'), 'dashboard card renders');
/* Opening pass: a child at birth has nothing waiting, so the slot is not drawn
   at all rather than drawn empty with "Nothing waiting" under it. */
assert.ok(!html.includes('Needs your decision'), 'no decision slot when nothing waits');
assert.ok(html.includes('glance-solo'), 'the card collapses to one column when nothing waits');
assert.ok(html.includes('Next:'), 'next beat shown');
assert.ok(!html.includes('undefined') && !html.includes('NaN'), 'no undefined/NaN');

/* Adult unemployed life: the no-work item points at the job market. */
S.player.age = 25; S.year = 2015; S.education.stage = 'completed'; S.education.degrees = ['cs'];
S.career.employed = false; S.career.job = null;
html = renderLifeTabHtml(S);
assert.ok(html.includes('No work right now'), 'no-work item');
assert.ok(html.includes('data-tab="work"'), 'job market link');

/* Employed with an overdue licence check: the licence item appears. */
S.career.employed = true;
S.career.job = { id: 'egy_bpo_0', track: 'bpo', level: 0, title: 'Customer Advisor', employer: 'Vodafone Egypt', monthlyGross: 1182, monthsInRole: 14, performance: 80, leave: { annualDays: 21, usedDays: 0, year: S.year, extraDays: 0 } };
html = renderLifeTabHtml(S); /* first render lets licenceStatus create actionState */
S.career.job.actionState.licence.medicalDueYear = S.year - 1;
html = renderLifeTabHtml(S);
assert.ok(html.includes('Licence check overdue'), 'licence item: ' + (html.match(/glance-decision[\s\S]{0,200}/) || ['none'])[0]);

/* Muslim adult with zakat due gets a pay-zakat action. */
S.career.job.actionState.licence.medicalDueYear = null;
S.player.religion = 'muslim';
S.money.cash = 500000; S.credentials.zakatLastYearPaid = S.year - 5;
html = renderLifeTabHtml(S);
assert.ok(html.includes('Zakat for'), 'zakat item');
assert.ok(html.includes('data-action="pay-zakat"'), 'zakat pay action');

/* Game over: no dashboard card. */
S.gameOver = true;
html = renderLifeTabHtml(S);
assert.ok(!html.includes('glance-card'), 'no card after game over');

console.log('Passed W117 dashboard checks.');
