/* The brand screen's break-out list printed "Level 1" with "needs 6" beside it: 6 of what. It is the business level. */
import assert from 'node:assert/strict';
import { renderBrandHtml, BREAKOUT_MIN_LEVEL } from '../src/systems/businessGrowth.js';
const S = { country: 'egy', year: 1998, month: 5 };
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000, repeatRate: 0.5, staff: [], history: [] };
const html = renderBrandHtml(S, biz);
const row = (html.match(/<div>[·✓] Level 1[^<]*<\/div>/) || [])[0] || '';
assert.ok(row, 'the level row is on the list: ' + html.slice(0, 200));
assert.ok(row.includes(`(needs level ${BREAKOUT_MIN_LEVEL})`), 'the level row says what the number counts: ' + row);
console.log('v223 T6: the break-out level row names what it counts - OK');
