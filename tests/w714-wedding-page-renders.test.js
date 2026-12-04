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
/* v533: the page prints the Qa'ima the engagement RECORDED (qaimaSigned and qaimaValueLocal, written when it was proposed); the fixture now carries them, as every real engagement does. It used to re-quote one even for an engagement that refused the list. */
const q0 = qaimaQuote(S, 'standard', true);
S.marriage = { status: 'engaged', contracts: [], engagement: { partnerId: 'p_w', tier: 'standard', mahrPrompt: 120000, mahrDeferred: 260000, prenupSigned: false, qaimaSigned: true, qaimaValueLocal: q0.value } };

const html = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
assert.ok(html.length > 2000, 'the marriage page must render');
const line = (html.match(/Also agreed:[^<]{0,300}/) || [''])[0];
assert.ok(/deferred Mahr 260,000/.test(line), 'the deferred Mahr on the page is the contract figure: ' + line);
const q = qaimaQuote(S, 'standard', true);
const printed = q.value.toLocaleString('en-US').replace(/\u00a0/g, '&nbsp;');
assert.ok(line.includes(printed), 'the Qa\'ima on the page is qaimaQuote\'s own number: ' + line);
/* an engagement that refused the Qa'ima list prints no Qa'ima (a fresh life: the first render writes the couple record) */
const R = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970 });
ensureExtendedState(R);
R.player.age = 27; R.year = 1997; R.player.gender = 'm';
R.people.p_w = { id: 'p_w', fullName: 'Nour Hassan', age: 24, alive: true, gender: 'f', traits: {} };
R.relations.partnerId = 'p_w'; R.relations.spouseIds = []; R.money.cash = 500000;
R.marriage = { status: 'engaged', contracts: [], engagement: { partnerId: 'p_w', tier: 'standard', mahrPrompt: 120000, mahrDeferred: 260000, prenupSigned: false, qaimaSigned: false, qaimaValueLocal: 0 } };
const refused = (renderPeopleTabHtml(R, { peopleSub: 'marriage' }).match(/Also agreed:[^<]{0,400}/) || [''])[0];
assert.ok(/deferred Mahr/.test(refused) && !/Qa'ima/.test(refused), 'a refused Qa\'ima is not printed as signed: ' + refused);
console.log('w714 ok');
