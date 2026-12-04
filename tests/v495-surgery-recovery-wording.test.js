// A recovery time reads as a count with its own plural: "1 month", "2 months", never "1 months" or "0 months".
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';

const S = createNewLifeState({ country: 'egy', seed: 42 });
ensureExtendedState(S);
S.year = 1997; S.month = 4; S.player.age = 30; S.money.cash = 6000000;
const text = renderMedicalAndSurgeriesSubtabHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(/ 1 month recovery/.test(text), 'one month is singular');
assert.ok(/ 2 months recovery/.test(text), 'two months is plural');
assert.ok(!/\b1 months\b/.test(text), 'never "1 months"');
assert.ok(!/\b0 months recovery/.test(text) && !/0\.5 months/.test(text), 'a zero or half month has its own wording');
assert.ok(/no recovery time/.test(text), 'no recovery says so');
assert.ok(/half a month recovery/.test(text), 'half a month says so');
console.log('v495 surgery recovery wording: all cases pass');
