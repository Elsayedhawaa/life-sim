// A hire row on a shop whose door is already the limit says what the
// extra person costs and what they add: their wage and no trade.
import assert from 'node:assert/strict';
import { hireFigures } from '../src/systems/businessCatalog.js';

const chain = (limit) => ({ limit, frontage: true, staffOnService: 2, rushUnits: 4985, doorUnits: 4985, itemsPerPersonMonth: 5916, unitsMonth: 4985, shelfUnits: 6000 });
const biz = (limit) => ({ typeId: 'cafe', staff: [{ role: 'barista', wageLocal: 7416 }], lastPL: { chain: chain(limit), revenue: 176050, goods: 40000 } });

// The door binds: one more person is a wage and nothing else.
{
  const f = hireFigures(biz('people'), 'barista', 7416);
  assert.ok(f.why && /another person adds/.test(f.why), 'the row says what the hire costs: ' + f.why);
  assert.ok(/no trade/.test(f.why), 'and that it adds no trade: ' + f.why);
}

// The team binds: the row keeps its own words, because a hire there serves.
{
  const f = hireFigures(biz('service'), 'barista', 7416);
  assert.ok(!/no trade/.test(f.why || ''), 'no "no trade" line where the team is the limit: ' + f.why);
}

console.log('PASS a-hire-beyond-the-door-adds-wage-and-no-trade');
