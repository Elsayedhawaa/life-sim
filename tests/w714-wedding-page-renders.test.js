/* v714 THE WEDDING PAGE RENDERS. The marriage sub-tab threw ReferenceError: money is not
   defined for any engagement with a deferred Mahr or a Qa'ima, because the helper was
   defined in a different closure. The page he opens the moment a wedding is on could not
   render at all. This test renders it and holds the second rule: the amounts printed are
   the engine's own, not a second computation. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';
import { qaimaQuote } from '../src/systems/marriageFamilyEngine.js';

const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970 });
ensureExtendedState(S);
S.player.age = 27; S.year = 1997; S.player.gender = 'm';
S.people.p_w = { id: 'p_w', fullName: 'Nour Hassan', age: 24, alive: true, gender: 'f', traits: {} };
S.relations.partnerId = 'p_w'; S.relations.spouseIds = [];
S.money.cash = 500000;
S.marriage = { status: 'engaged', contracts: [], engagement: { partnerId: 'p_w', tier: 'standard', mahrPrompt: 120000, mahrDeferred: 260000, prenupSigned: false } };

const html = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
assert.ok(html.length > 2000, 'the marriage page must render');
const line = (html.match(/Also agreed:[^<]{0,300}/) || [''])[0];
assert.ok(/deferred Mahr 260,000/.test(line), 'the deferred Mahr on the page is the contract figure: ' + line);
const q = qaimaQuote(S, 'standard', true);
const printed = q.value.toLocaleString('en-US').replace(/\u00a0/g, '&nbsp;');
assert.ok(line.includes(printed), 'the Qa\'ima on the page is qaimaQuote\'s own number: ' + line);
console.log('w714 ok');
