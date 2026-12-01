// w485: render-time copy only. A part-time business that lost money last month does not tell the player to hire; everything else keeps its words.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogCardHtml } from '../src/systems/businessCatalog.js';
const S = { country: 'usa', year: 2026, month: 3 };
const line = 'Short of barista hours: 440 h of work this month, 238 h available. About 202 h more, so hire a barista.';
const mk = (mode, profit) => ({ typeId: 'cafe', staff: [], mode, lastPL: { revenue: 1000, profit, items: [], capacity: [{ role: 'barista', line }] } });
const lossPT = catalogCardHtml(S, mk('part_time', -50));
assert.ok(lossPT.includes('About 202 h more, but this month is already losing money, so fix the month before you hire.'), 'part-time loss copy');
assert.ok(lossPT.includes('440 h of work this month, 238 h available'), 'numbers kept');
assert.ok(!lossPT.includes('so hire a barista'), 'no hire advice in a losing part-time month');
for (const [mode, profit] of [['part_time', 50], ['full_time', -50], ['full_time', 50]]) assert.ok(catalogCardHtml(S, mk(mode, profit)).includes('About 202 h more, so hire a barista.'), mode + ' ' + profit + ' unchanged');
/* the Next review card: the new branch exists once, only for part-time owners who are losing, and the old cases keep their words */
const v = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const PT = "(!biz.tech&&!biz.enterprise&&biz.mode==='part_time'&&(biz.monthsLosing||0)>0)";
assert.equal(v.split(PT).length - 1, 4, 'branch in heading, text, area and label');
for (const w of ["'Run it full-time, or cut staff'", "'Open Team'", "Switch to full-time under Company facts, or cut staff on the Team tab. Prices alone will not close a gap this size.", "'Review your costs'", "'See costs'", "'Review your product prices'", "'Set prices'"]) assert.ok(v.includes(w), w);
assert.ok(v.includes('data-action="biz-mode"') && v.includes('Switch to ${biz.mode===\'full_time\'?\'part-time\':\'full-time\'}'), 'the full-time switch exists under Company facts');
console.log('w485 ok');
